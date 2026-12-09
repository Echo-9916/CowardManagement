package com.crowdfunding.admin.project.service.impl;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.crowdfunding.admin.project.dto.AdminProjectQuery;
import com.crowdfunding.admin.project.dto.AdminProjectRow;
import com.crowdfunding.admin.project.dto.AuditRequest;
import com.crowdfunding.admin.project.mapper.AdminProjectMapper;
import com.crowdfunding.admin.project.service.AdminProjectService;
import com.crowdfunding.admin.project.vo.AdminProjectDetailVO;
import com.crowdfunding.admin.project.vo.AdminProjectPageVO;
import com.crowdfunding.admin.project.vo.AdminProjectVO;
import com.crowdfunding.admin.project.vo.AuditResultVO;
import com.crowdfunding.common.BusinessException;
import com.crowdfunding.project.vo.ProjectDetailVO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminProjectServiceImpl implements AdminProjectService {

    private final AdminProjectMapper adminProjectMapper;

    @Override
    public AdminProjectPageVO list(AdminProjectQuery query) {
        int page = Math.max(1, query.getPageNum());
        int size = query.getPageSize() < 1 || query.getPageSize() > 100 ? 10 : query.getPageSize();
        query.setPageNum(page);
        query.setPageSize(size);
        if (!"deadline".equals(query.getSort())) {
            query.setSort("createTime");
        }

        long total = adminProjectMapper.countProjects(query);
        List<AdminProjectVO> list = total == 0
                ? List.of()
                : adminProjectMapper.selectProjects(query, (page - 1) * size, size).stream()
                        .map(this::toVO)
                        .toList();
        return AdminProjectPageVO.builder().total(total).list(list).build();
    }

    @Override
    public AdminProjectDetailVO detail(Long id) {
        AdminProjectRow row = adminProjectMapper.selectProjectById(id);
        if (row == null) {
            throw new BusinessException(404, "项目不存在");
        }
        return toDetailVO(row);
    }

    @Override
    @Transactional
    public AuditResultVO audit(Long id, AuditRequest request) {
        AdminProjectRow row = adminProjectMapper.selectProjectById(id);
        if (row == null) {
            throw new BusinessException(404, "项目不存在");
        }
        if (row.getStatus() == null || row.getStatus() != 0) {
            throw new BusinessException(400, "该项目当前状态不可审核");
        }

        String action = request.getAction() == null
                ? "" : request.getAction().trim().toUpperCase(Locale.ROOT);
        String reason = request.getRejectReason() == null ? "" : request.getRejectReason().trim();
        if (!"APPROVE".equals(action) && !"REJECT".equals(action)) {
            throw new BusinessException(400, "审核动作不合法");
        }
        if ("REJECT".equals(action) && reason.isEmpty()) {
            throw new BusinessException(400, "驳回原因不能为空");
        }

        adminProjectMapper.auditProject(id, action, reason);
        AdminProjectRow updated = adminProjectMapper.selectProjectById(id);
        return AuditResultVO.builder()
                .projectId(id)
                .status(updated.getStatus())
                .rejectReason(updated.getRejectReason())
                .projectUpdateTime(updated.getProjectUpdateTime())
                .build();
    }

    private AdminProjectVO toVO(AdminProjectRow row) {
        return AdminProjectVO.builder()
                .projectId(row.getProjectId())
                .title(row.getTitle())
                .creatorName(row.getCreatorName())
                .categoryId(row.getCategoryId())
                .categoryName(row.getCategoryName())
                .targetAmount(row.getTargetAmount())
                .intentAmount(row.getIntentAmount())
                .successRate(row.getSuccessRate())
                .supporterCount(row.getSupporterCount())
                .deadline(row.getDeadline())
                .daysLeft(row.getDaysLeft())
                .status(row.getStatus())
                .statusText(statusText(row.getStatus()))
                .projectCreateTime(row.getProjectCreateTime())
                .projectUpdateTime(row.getProjectUpdateTime())
                .build();
    }

    private AdminProjectDetailVO toDetailVO(AdminProjectRow row) {
        ProjectDetailVO.MaterialsVO materials = parseMaterials(row.getMaterialsUrl());
        List<AdminProjectDetailVO.CheckVO> checks = new ArrayList<>();
        boolean descriptionOk = row.getDescription() != null && !row.getDescription().isBlank();
        checks.add(check("DESCRIPTION_FILLED", "项目介绍", descriptionOk,
                descriptionOk ? "已填写项目介绍" : "项目介绍为空"));
        checks.add(check("HAS_COVER", "封面与图片", !materials.getImages().isEmpty(),
                materials.getImages().size() + " 张图片"));
        checks.add(check("HAS_PLAN", "商业计划书", !materials.getDocs().isEmpty(),
                materials.getDocs().size() + " 份文档"));
        boolean amountOk = row.getTargetAmount() != null
                && row.getLimitAmount() != null
                && row.getTargetAmount().signum() > 0
                && row.getLimitAmount().signum() > 0
                && row.getLimitAmount().compareTo(row.getTargetAmount()) <= 0;
        checks.add(check("AMOUNT_VALID", "金额设置", amountOk,
                "目标 ¥" + row.getTargetAmount() + " · 单人限额 ¥" + row.getLimitAmount()));
        int materialCount = materials.getImages().size()
                + materials.getVideos().size() + materials.getDocs().size();
        checks.add(check("MATERIAL_COUNT", "材料数量", materialCount >= 2,
                "共 " + materialCount + " 项，建议不少于 2 项"));

        List<AdminProjectDetailVO.HistoryVO> history = new ArrayList<>();
        history.add(AdminProjectDetailVO.HistoryVO.builder()
                .action("提交审核")
                .time(row.getProjectCreateTime())
                .note("由" + row.getCreatorName() + "提交")
                .build());
        if (row.getStatus() != null && row.getStatus() == 1) {
            history.add(AdminProjectDetailVO.HistoryVO.builder()
                    .action("审核通过")
                    .time(row.getProjectUpdateTime())
                    .note("转入众筹中")
                    .build());
        } else if (row.getStatus() != null && row.getStatus() == 4) {
            history.add(AdminProjectDetailVO.HistoryVO.builder()
                    .action("审核驳回")
                    .time(row.getProjectUpdateTime())
                    .note(row.getRejectReason())
                    .build());
        } else if (row.getStatus() != null && (row.getStatus() == 2 || row.getStatus() == 3)) {
            history.add(AdminProjectDetailVO.HistoryVO.builder()
                    .action("项目结项")
                    .time(row.getProjectUpdateTime())
                    .note(row.getStatus() == 2 ? "筹款成功" : "筹款失败")
                    .build());
        }

        return AdminProjectDetailVO.builder()
                .projectId(row.getProjectId())
                .title(row.getTitle())
                .categoryId(row.getCategoryId())
                .categoryName(row.getCategoryName())
                .creatorName(row.getCreatorName())
                .creatorEmail(row.getCreatorEmail())
                .description(row.getDescription())
                .targetAmount(row.getTargetAmount())
                .intentAmount(row.getIntentAmount())
                .limitAmount(row.getLimitAmount())
                .successRate(row.getSuccessRate())
                .supporterCount(row.getSupporterCount())
                .status(row.getStatus())
                .statusText(statusText(row.getStatus()))
                .rejectReason(row.getRejectReason())
                .deadline(row.getDeadline())
                .daysLeft(row.getDaysLeft())
                .projectCreateTime(row.getProjectCreateTime())
                .projectUpdateTime(row.getProjectUpdateTime())
                .materials(materials)
                .checks(checks)
                .history(history)
                .build();
    }

    private AdminProjectDetailVO.CheckVO check(String key, String label, boolean pass, String note) {
        return AdminProjectDetailVO.CheckVO.builder()
                .key(key).label(label).pass(pass).note(note).build();
    }

    private ProjectDetailVO.MaterialsVO parseMaterials(String materialsUrl) {
        List<String> images = new ArrayList<>();
        List<ProjectDetailVO.VideoVO> videos = new ArrayList<>();
        List<ProjectDetailVO.DocVO> docs = new ArrayList<>();

        if (materialsUrl != null) {
            for (String line : materialsUrl.split("\\R")) {
                String trimmed = line.trim();
                if (trimmed.isEmpty()) continue;
                String[] parts = trimmed.split("\\|", -1);
                switch (parts[0]) {
                    case "IMG" -> {
                        if (parts.length >= 2) images.add(parts[1].trim());
                    }
                    case "VID" -> {
                        if (parts.length >= 4) {
                            videos.add(ProjectDetailVO.VideoVO.builder()
                                    .url(parts[1].trim()).name(parts[2].trim()).size(parts[3].trim()).build());
                        }
                    }
                    case "DOC" -> {
                        if (parts.length >= 5) {
                            docs.add(ProjectDetailVO.DocVO.builder()
                                    .format(parts[1].trim()).name(parts[2].trim())
                                    .size(parts[3].trim()).url(parts[4].trim()).build());
                        }
                    }
                    default -> {
                        /* ignore */
                    }
                }
            }
        }
        return ProjectDetailVO.MaterialsVO.builder()
                .images(images).videos(videos).docs(docs).build();
    }

    private String statusText(Integer status) {
        if (status == null) return "未知";
        return switch (status) {
            case 0 -> "审核中";
            case 1 -> "众筹中";
            case 2 -> "筹款成功";
            case 3 -> "筹款失败";
            case 4 -> "已驳回";
            default -> "未知";
        };
    }
}
