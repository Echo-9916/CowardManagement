package com.crowdfunding.project.service.impl;

import java.util.List;

import org.springframework.stereotype.Service;

import com.crowdfunding.common.MaterialsUtils;
import com.crowdfunding.project.dto.MyProjectRow;
import com.crowdfunding.project.mapper.ProjectMapper;
import com.crowdfunding.project.service.MyProjectService;
import com.crowdfunding.project.vo.MyProjectPageVO;
import com.crowdfunding.project.vo.MyProjectVO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MyProjectServiceImpl implements MyProjectService {

    private final ProjectMapper projectMapper;

    @Override
    public MyProjectPageVO list(Long userId) {
        List<MyProjectVO> list = projectMapper.selectMyProjects(userId).stream()
                .map(this::toVO)
                .toList();
        return MyProjectPageVO.builder()
                .total(list.size())
                .list(list)
                .build();
    }

    private MyProjectVO toVO(MyProjectRow row) {
        return MyProjectVO.builder()
                .projectId(row.getProjectId())
                .title(row.getTitle())
                .categoryId(row.getCategoryId())
                .categoryName(row.getCategoryName())
                .description(row.getDescription())
                .targetAmount(row.getTargetAmount())
                .intentAmount(row.getIntentAmount())
                .limitAmount(row.getLimitAmount())
                .successRate(row.getSuccessRate())
                .supporterCount(row.getSupporterCount())
                .status(row.getStatus())
                .rejectReason(row.getRejectReason())
                .deadline(row.getDeadline())
                .daysLeft(row.getDaysLeft())
                .materialsUrl(row.getMaterialsUrl())
                .coverUrl(MaterialsUtils.firstImage(row.getMaterialsUrl()))
                .projectCreateTime(row.getProjectCreateTime())
                .build();
    }
}
