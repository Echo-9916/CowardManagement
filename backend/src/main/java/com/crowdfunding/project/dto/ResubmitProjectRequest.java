package com.crowdfunding.project.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonFormat;

import lombok.Data;

@Data
public class ResubmitProjectRequest {

    private String title;

    private Long categoryId;

    private String description;

    private BigDecimal targetAmount;

    private BigDecimal limitAmount;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime deadline;

    private String materialsUrl;
}
