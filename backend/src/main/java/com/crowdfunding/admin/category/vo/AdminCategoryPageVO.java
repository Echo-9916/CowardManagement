package com.crowdfunding.admin.category.vo;

import java.util.List;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AdminCategoryPageVO {

    private long total;

    private List<AdminCategoryVO> list;
}
