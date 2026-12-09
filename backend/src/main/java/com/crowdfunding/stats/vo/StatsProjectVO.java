package com.crowdfunding.stats.vo;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonFormat;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class StatsProjectVO {

    private Long projectId;

    private String title;

    private Long categoryId;

    private String categoryName;

    private BigDecimal targetAmount;

    private BigDecimal intentAmount;

    private BigDecimal successRate;

    private Long supporterCount;

    private Integer status;

    private BigDecimal limitAmount;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime deadline;

    private Integer daysLeft;

    private String coverUrl;
}
