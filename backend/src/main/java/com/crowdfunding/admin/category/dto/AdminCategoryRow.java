package com.crowdfunding.admin.category.dto;

import java.time.LocalDateTime;

import lombok.Data;

@Data
public class AdminCategoryRow {

    private Long categoryId;

    private String categoryName;

    private Long projectCount;

    private LocalDateTime createTime;

    private LocalDateTime updateTime;
}
