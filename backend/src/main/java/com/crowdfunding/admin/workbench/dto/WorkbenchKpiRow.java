package com.crowdfunding.admin.workbench.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class WorkbenchKpiRow {

    private Long pendingCount;

    private Long longestWaitHours;

    private BigDecimal todayIntentAmount;

    private Long fundingCount;
}
