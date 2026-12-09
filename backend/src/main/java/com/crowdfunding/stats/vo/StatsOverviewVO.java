package com.crowdfunding.stats.vo;

import java.math.BigDecimal;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class StatsOverviewVO {

    private long totalProjects;

    private BigDecimal totalIntentAmount;

    private long totalSupporters;

    private BigDecimal averageAmount;

    private BigDecimal overallSuccessRate;
}
