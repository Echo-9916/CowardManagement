package com.crowdfunding.admin.project.vo;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonFormat;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AdminProjectVO {

    private Long projectId;

    private String title;

    private String creatorName;

    private Long categoryId;

    private String categoryName;

    private BigDecimal targetAmount;

    private BigDecimal intentAmount;

    private BigDecimal successRate;

    private Long supporterCount;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime deadline;

    private Integer daysLeft;

    private Integer status;

    private String statusText;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime projectCreateTime;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime projectUpdateTime;
}
