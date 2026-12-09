package com.crowdfunding.admin.stats.vo;

import java.math.BigDecimal;
import java.util.List;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AdminStatsSummaryVO {

    private int range;

    private OverviewVO overview;

    private List<StatusVO> statusDistribution;

    private List<CategoryVO> byCategory;

    private List<PeriodVO> byPeriod;

    private List<BucketVO> targetBuckets;

    private List<BucketVO> rateBuckets;

    @Data
    @Builder
    public static class OverviewVO {
        private long totalProjects;
        private BigDecimal totalTargetAmount;
        private BigDecimal totalIntentAmount;
        private long endedCount;
        private long successCount;
        private long failedCount;
        private BigDecimal successRate;
    }

    @Data
    @Builder
    public static class StatusVO {
        private int status;
        private String statusText;
        private long count;
    }

    @Data
    @Builder
    public static class CategoryVO {
        private Long categoryId;
        private String categoryName;
        private long projectCount;
        private BigDecimal targetAmount;
        private BigDecimal intentAmount;
    }

    @Data
    @Builder
    public static class PeriodVO {
        private String periodLabel;
        private long projectCount;
        private BigDecimal intentAmount;
    }

    @Data
    @Builder
    public static class BucketVO {
        private String label;
        private long projectCount;
    }
}
