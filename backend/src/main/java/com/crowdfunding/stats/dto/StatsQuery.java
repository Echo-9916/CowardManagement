package com.crowdfunding.stats.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import org.springframework.format.annotation.DateTimeFormat;

import lombok.Data;

@Data
public class StatsQuery {

    private Long categoryId;

    @DateTimeFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime startTime;

    @DateTimeFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime endTime;

    private BigDecimal minAmount;

    private BigDecimal maxAmount;

    private BigDecimal minSuccessRate;

    private BigDecimal maxSuccessRate;
}
