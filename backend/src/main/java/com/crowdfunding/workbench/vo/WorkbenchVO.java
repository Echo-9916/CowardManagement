package com.crowdfunding.workbench.vo;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonFormat;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class WorkbenchVO {

    private KpiVO kpi;

    private List<QueueVO> queue;

    private List<RecentLogVO> recentLogs;

    private List<AttentionVO> attention;

    private Map<String, TrendVO> trend;

    @Data
    @Builder
    public static class KpiVO {
        private long pendingCount;
        private long longestWaitHours;
        private BigDecimal todayIntentAmount;
        private long fundingCount;
        private BigDecimal passRate7d;
    }

    @Data
    @Builder
    public static class QueueVO {
        private Long projectId;
        private String title;
        private String categoryName;
        private String creatorName;
        private BigDecimal targetAmount;
        @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
        private LocalDateTime submitTime;
        private long waitHours;
        private boolean overdue;
    }

    @Data
    @Builder
    public static class RecentLogVO {
        private Long logId;
        @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
        private LocalDateTime opertationTime;
        private String module;
        private Long bearId;
        private String bearTitle;
        private String operationTypr;
        private String operationResult;
    }

    @Data
    @Builder
    public static class AttentionVO {
        private String type;
        private long count;
        private String note;
    }

    @Data
    @Builder
    public static class TrendVO {
        private List<String> labels;
        private List<BigDecimal> current;
        private List<BigDecimal> previous;
    }
}
