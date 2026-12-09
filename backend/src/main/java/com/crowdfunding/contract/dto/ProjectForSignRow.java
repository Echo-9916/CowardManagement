package com.crowdfunding.contract.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class ProjectForSignRow {

    private Long projectId;

    private String title;

    private BigDecimal limitAmount;

    private Integer status;

    private String creatorName;

    private String creatorEmail;
}
