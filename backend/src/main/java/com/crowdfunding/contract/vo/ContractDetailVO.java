package com.crowdfunding.contract.vo;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonFormat;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ContractDetailVO {

    private Long contractId;

    private String contractNo;

    private Long projectId;

    private String projectTitle;

    private BigDecimal targetAmount;

    private String creatorName;

    private String creatorEmail;

    private String investorName;

    private String investorEmail;

    private BigDecimal supportAmount;

    private String amountUpper;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime signTime;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime projectCreateTime;
}
