package com.crowdfunding.admin.log.vo;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonFormat;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AdminLogVO {

    private Long logId;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime opertationTime;

    private String module;

    private String operationTypr;

    private String operationResult;

    private String outcome;

    private String detail;
}
