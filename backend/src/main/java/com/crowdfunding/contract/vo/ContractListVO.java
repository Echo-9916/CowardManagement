package com.crowdfunding.contract.vo;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonFormat;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ContractListVO {

    private Long contractId;

    private String contractNo;

    private Long projectId;

    private String projectTitle;

    private String coverUrl;

    private BigDecimal supportAmount;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime signTime;
}
