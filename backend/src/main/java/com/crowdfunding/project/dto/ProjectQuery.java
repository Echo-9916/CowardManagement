package com.crowdfunding.project.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class ProjectQuery {

    private String keyword;

    private Long categoryId;

    private BigDecimal minAmount;

    private BigDecimal maxAmount;

    private BigDecimal minSuccessRate;

    private BigDecimal maxSuccessRate;

    private Integer createdWithinDays;

    private String sort = "default";

    private int pageNum = 1;

    private int pageSize = 12;
}
