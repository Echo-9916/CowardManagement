package com.crowdfunding.admin.workbench.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Data;

@Data
public class QueueRow {

    private Long projectId;

    private String title;

    private String categoryName;

    private String creatorName;

    private BigDecimal targetAmount;

    private LocalDateTime submitTime;

    private Long waitHours;
}
