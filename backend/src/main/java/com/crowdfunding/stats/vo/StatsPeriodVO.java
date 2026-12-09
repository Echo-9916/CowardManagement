package com.crowdfunding.stats.vo;

import java.math.BigDecimal;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class StatsPeriodVO {

    private String periodLabel;

    private long projectCount;

    private BigDecimal intentAmount;
}
