package com.crowdfunding.contract.vo;

import java.math.BigDecimal;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ContractSummaryVO {

    private long contractCount;

    private BigDecimal totalAmount;
}
