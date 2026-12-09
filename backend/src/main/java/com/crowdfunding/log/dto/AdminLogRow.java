package com.crowdfunding.log.dto;

import java.time.LocalDateTime;

import lombok.Data;

@Data
public class AdminLogRow {

    private Long logId;

    private LocalDateTime opertationTime;

    private String module;

    private Long bearId;

    private String bearTitle;

    private String operationTypr;

    private String operationResult;
}
