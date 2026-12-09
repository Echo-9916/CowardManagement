package com.crowdfunding.contract.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Data;

@Data
public class ContractListRow {

    private Long contractId;

    private String contractNo;

    private Long projectId;

    private String projectTitle;

    private String materialsUrl;

    private BigDecimal supportAmount;

    private LocalDateTime signTime;
}
