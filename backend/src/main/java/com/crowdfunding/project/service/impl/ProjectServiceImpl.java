package com.crowdfunding.project.service.impl;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.crowdfunding.common.BusinessException;
import com.crowdfunding.common.PageResult;
import com.crowdfunding.project.dto.MyProjectRow;
import com.crowdfunding.project.dto.ProjectCardRow;
import com.crowdfunding.project.dto.ProjectDetailRow;
import com.crowdfunding.project.dto.ProjectQuery;
import com.crowdfunding.project.dto.PublishProjectRequest;
import com.crowdfunding.project.dto.ResubmitProjectRequest;
import com.crowdfunding.project.mapper.ProjectMapper;
import com.crowdfunding.project.service.ProjectService;
import com.crowdfunding.project.vo.ProjectCardVO;
import com.crowdfunding.project.vo.ProjectDetailVO;
import com.crowdfunding.project.vo.ProjectStatusVO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProjectServiceImpl implements ProjectService {

    private static final Set<String> SORTS =
            Set.of("default", "latest", "ending", "amount", "rate");
    private static final int SUMMARY_LENGTH = 200;

    private final ProjectMapper projectMapper;

    @Override
    public PageResult<ProjectCardVO> list(ProjectQuery query) {
        normalize(query);

        long total = projectMapper.countProjects(query);
        if (total == 0) {
            return PageResult.<ProjectCardVO>builder().total(0).list(List.of()).build();
        }

        int offset = (query.getPageNum() - 1) * query.getPageSize();
        List<ProjectCardVO> list = projectMapper
                .selectProjects(query, offset, query.getPageSize())
                .stream()
                .map(this::toVO)
                .toList();
        return PageResult.<ProjectCardVO>builder().total(total).list(list).build();
    }

    @Override
    public ProjectDetailVO getById(Long id) {
        ProjectDetailRow row = projectMapper.selectProjectDetail(id);
        if (row == null) {
            throw new BusinessException(404, "项目不存在");
        }
        return toDetailVO(row);
    }

    @Override
    @Transactional
    public ProjectStatusVO publish(PublishProjectRequest request, Long userId) {
        if (projectMapper.countCategory(request.getCategoryId()) == 0) {
            throw new BusinessException(400, "项目分类不存在");
        }
        validateAmounts(request.getTargetAmount(), request.getLimitAmount(), request.getDeadline());

        Long projectId = projectMapper.nextProjectId();
        projectMapper.insertProject(projectId, userId, request);
        projectMapper.insertOperationLog("项目审核", projectId, "状态变更", "成功 · 提交待审核");
        return ProjectStatusVO.builder().projectId(projectId).status(0).build();
    }

    @Override
    @Transactional
    public ProjectStatusVO resubmit(Long projectId, ResubmitProjectRequest request, Long userId) {
        MyProjectRow row = projectMapper.selectMyProjectById(projectId);
        if (row == null) {
            throw new BusinessException(404, "项目不存在");
        }
        if (!row.getUserId().equals(userId)) {
            throw new BusinessException(403, "无权修改该项目");
        }
        if (row.getStatus() == null || row.getStatus() != 4) {
            throw new BusinessException(400, "只有已驳回的项目可以重新提交");
        }
        if (request.getCategoryId() != null && projectMapper.countCategory(request.getCategoryId()) == 0) {
            throw new BusinessException(400, "项目分类不存在");
        }

        BigDecimal target = request.getTargetAmount() != null
                ? request.getTargetAmount() : row.getTargetAmount();
        BigDecimal limit = request.getLimitAmount() != null
                ? request.getLimitAmount() : row.getLimitAmount();
        validateAmounts(target, limit, request.getDeadline());

        projectMapper.resubmitProject(projectId, userId, request);
        return ProjectStatusVO.builder().projectId(projectId).status(0).build();
    }

    private void validateAmounts(BigDecimal target, BigDecimal limit, LocalDateTime deadline) {
        if (target == null || target.signum() <= 0) {
            throw new BusinessException(400, "目标金额必须大于 0");
        }
        if (limit == null || limit.signum() <= 0) {
            throw new BusinessException(400, "个人限额必须大于 0");
        }
        if (limit.compareTo(target) > 0) {
            throw new BusinessException(400, "个人限额不能超过目标金额");
        }
        if (deadline != null && !deadline.isAfter(LocalDateTime.now())) {
            throw new BusinessException(400, "截止日期必须晚于当前时间");
        }
    }

    private void normalize(ProjectQuery query) {
        if (!SORTS.contains(query.getSort())) {
            query.setSort("default");
        }
        if (query.getPageNum() < 1) {
            query.setPageNum(1);
        }
        if (query.getPageSize() < 1 || query.getPageSize() > 100) {
            query.setPageSize(12);
        }
    }

    private ProjectCardVO toVO(ProjectCardRow row) {
        return ProjectCardVO.builder()
                .projectId(row.getProjectId())
                .title(row.getTitle())
                .categoryId(row.getCategoryId())
                .categoryName(row.getCategoryName())
                .summary(summary(row.getDescription()))
                .targetAmount(row.getTargetAmount())
                .intentAmount(row.getIntentAmount())
                .successRate(row.getSuccessRate())
                .supporterCount(row.getSupporterCount())
                .deadline(row.getDeadline())
                .daysLeft(row.getDaysLeft())
                .status(row.getStatus())
                .coverUrl(firstImage(row.getMaterialsUrl()))
                .projectCreateTime(row.getProjectCreateTime())
                .build();
    }

    private ProjectDetailVO toDetailVO(ProjectDetailRow row) {
        List<String> images = new ArrayList<>();
        List<ProjectDetailVO.VideoVO> videos = new ArrayList<>();
        List<ProjectDetailVO.DocVO> docs = new ArrayList<>();

        if (row.getMaterialsUrl() != null) {
            for (String line : row.getMaterialsUrl().split("\\R")) {
                String trimmed = line.trim();
                if (trimmed.isEmpty()) {
                    continue;
                }
                String[] parts = trimmed.split("\\|", -1);
                switch (parts[0]) {
                    case "IMG" -> {
                        if (parts.length >= 2) {
                            images.add(parts[1].trim());
                        }
                    }
                    case "VID" -> {
                        if (parts.length >= 4) {
                            videos.add(ProjectDetailVO.VideoVO.builder()
                                    .url(parts[1].trim())
                                    .name(parts[2].trim())
                                    .size(parts[3].trim())
                                    .build());
                        }
                    }
                    case "DOC" -> {
                        if (parts.length >= 5) {
                            docs.add(ProjectDetailVO.DocVO.builder()
                                    .format(parts[1].trim())
                                    .name(parts[2].trim())
                                    .size(parts[3].trim())
                                    .url(parts[4].trim())
                                    .build());
                        }
                    }
                    default -> {
                        /* ignore unknown material kinds */
                    }
                }
            }
        }

        return ProjectDetailVO.builder()
                .projectId(row.getProjectId())
                .title(row.getTitle())
                .description(row.getDescription())
                .categoryId(row.getCategoryId())
                .categoryName(row.getCategoryName())
                .creatorName(row.getCreatorName())
                .creatorEmail(row.getCreatorEmail())
                .targetAmount(row.getTargetAmount())
                .intentAmount(row.getIntentAmount())
                .limitAmount(row.getLimitAmount())
                .successRate(row.getSuccessRate())
                .supporterCount(row.getSupporterCount())
                .deadline(row.getDeadline())
                .daysLeft(row.getDaysLeft())
                .status(row.getStatus())
                .materials(ProjectDetailVO.MaterialsVO.builder()
                        .images(images)
                        .videos(videos)
                        .docs(docs)
                        .build())
                .projectCreateTime(row.getProjectCreateTime())
                .projectUpdateTime(row.getProjectUpdateTime())
                .build();
    }

    private String summary(String description) {
        if (description == null) {
            return "";
        }
        String text = description.trim();
        return text.length() > SUMMARY_LENGTH
                ? text.substring(0, SUMMARY_LENGTH) + "…"
                : text;
    }

    private String firstImage(String materialsUrl) {
        if (materialsUrl == null) {
            return null;
        }
        for (String line : materialsUrl.split("\\R")) {
            String trimmed = line.trim();
            if (trimmed.startsWith("IMG|")) {
                return trimmed.substring(4).trim();
            }
        }
        return null;
    }
}
