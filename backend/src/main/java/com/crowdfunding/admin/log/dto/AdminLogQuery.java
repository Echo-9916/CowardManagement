package com.crowdfunding.admin.log.dto;

import lombok.Data;

@Data
public class AdminLogQuery {

    private String module;

    private String operationTypr;

    private String outcome;

    private Integer range;

    private String keyword;

    private int pageNum = 1;

    private int pageSize = 10;
}
