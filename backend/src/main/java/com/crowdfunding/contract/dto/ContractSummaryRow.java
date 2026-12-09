package com.crowdfunding.contract.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class ContractSummaryRow {

    private Long contractCount;

    private BigDecimal totalAmount;
}
