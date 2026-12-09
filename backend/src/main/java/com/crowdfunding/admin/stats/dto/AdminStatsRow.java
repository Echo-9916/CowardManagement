package com.crowdfunding.admin.stats.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Data;

@Data
public class AdminStatsRow {

    private Long projectId;

    private Long categoryId;

    private String categoryName;

    private BigDecimal targetAmount;

    private BigDecimal intentAmount;

    private Integer status;

    private LocalDateTime projectCreateTime;
}
