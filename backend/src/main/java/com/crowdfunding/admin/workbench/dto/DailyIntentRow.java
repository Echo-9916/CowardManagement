package com.crowdfunding.admin.workbench.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import lombok.Data;

@Data
public class DailyIntentRow {

    private LocalDate day;

    private BigDecimal amount;
}
