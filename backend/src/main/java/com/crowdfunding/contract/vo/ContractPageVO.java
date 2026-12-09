package com.crowdfunding.contract.vo;

import java.util.List;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ContractPageVO {

    private long total;

    private ContractSummaryVO summary;

    private List<ContractListVO> list;
}
