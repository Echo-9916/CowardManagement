package com.crowdfunding.project.vo;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonFormat;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ProjectCardVO {

    private Long projectId;

    private String title;

    private Long categoryId;

    private String categoryName;

    private String summary;

    private BigDecimal targetAmount;

    private BigDecimal intentAmount;

    private BigDecimal successRate;

    private Long supporterCount;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime deadline;

    private Integer daysLeft;

    private Integer status;

    private String coverUrl;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime projectCreateTime;
}
