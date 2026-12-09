package com.crowdfunding.admin.project.dto;

import lombok.Data;

@Data
public class AdminProjectQuery {

    private Integer status;

    private Long categoryId;

    private String keyword;

    private String sort = "createTime";

    private int pageNum = 1;

    private int pageSize = 10;
}
