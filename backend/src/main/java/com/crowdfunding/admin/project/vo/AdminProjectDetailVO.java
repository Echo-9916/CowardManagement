package com.crowdfunding.admin.project.vo;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.crowdfunding.project.vo.ProjectDetailVO;
import com.fasterxml.jackson.annotation.JsonFormat;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AdminProjectDetailVO {

    private Long projectId;

    private String title;

    private Long categoryId;

    private String categoryName;

    private String creatorName;

    private String creatorEmail;

    private String description;

    private BigDecimal targetAmount;

    private BigDecimal intentAmount;

    private BigDecimal limitAmount;

    private BigDecimal successRate;

    private Long supporterCount;

    private Integer status;

    private String statusText;

    private String rejectReason;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime deadline;

    private Integer daysLeft;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime projectCreateTime;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime projectUpdateTime;

    private ProjectDetailVO.MaterialsVO materials;

    private List<CheckVO> checks;

    private List<HistoryVO> history;

    @Data
    @Builder
    public static class CheckVO {
        private String key;
        private String label;
        private boolean pass;
        private String note;
    }

    @Data
    @Builder
    public static class HistoryVO {
        private String action;
        @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
        private LocalDateTime time;
        private String note;
    }
}
