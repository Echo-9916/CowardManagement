package com.crowdfunding.admin.log.dto;

import java.time.LocalDateTime;

import lombok.Data;

@Data
public class AdminLogRow {

    private Long logId;

    private LocalDateTime opertationTime;

    private String module;

    private String operationTypr;

    private String operationResult;
}
