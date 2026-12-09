package com.crowdfunding.project.dto;

import lombok.Data;

@Data
public class AuditRequest {

    private String action;

    private String rejectReason;
}
