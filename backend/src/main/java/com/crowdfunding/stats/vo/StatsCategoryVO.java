package com.crowdfunding.stats.vo;

import java.math.BigDecimal;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class StatsCategoryVO {

    private Long categoryId;

    private String categoryName;

    private long projectCount;

    private BigDecimal targetAmount;

    private BigDecimal intentAmount;

    private BigDecimal successRate;
}
