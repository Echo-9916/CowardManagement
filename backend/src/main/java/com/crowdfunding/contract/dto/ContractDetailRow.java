package com.crowdfunding.contract.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Data;

@Data
public class ContractDetailRow {

    private Long contractId;

    private String contractNo;

    private Long projectId;

    private String projectTitle;

    private BigDecimal targetAmount;

    private String creatorName;

    private String creatorEmail;

    private Long userId;

    private String investorName;

    private String investorEmail;

    private BigDecimal supportAmount;

    private String amountUpper;

    private LocalDateTime signTime;

    private LocalDateTime projectCreateTime;
}
