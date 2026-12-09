package com.crowdfunding.contract.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class SignContractRequest {

    @NotNull(message = "项目不能为空")
    private Long projectId;

    @NotNull(message = "认购金额不能为空")
    @DecimalMin(value = "0.01", message = "认购金额必须大于 0")
    private BigDecimal supportAmount;
}
