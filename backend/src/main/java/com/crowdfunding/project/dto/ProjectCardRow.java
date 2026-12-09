package com.crowdfunding.project.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Data;

@Data
public class ProjectCardRow {

    private Long projectId;

    private String title;

    private Long categoryId;

    private String categoryName;

    private String description;

    private BigDecimal targetAmount;

    private BigDecimal intentAmount;

    private BigDecimal limitAmount;

    private BigDecimal successRate;

    private Long supporterCount;

    private LocalDateTime deadline;

    private Integer daysLeft;

    private Integer status;

    private String materialsUrl;

    private LocalDateTime projectCreateTime;
}
