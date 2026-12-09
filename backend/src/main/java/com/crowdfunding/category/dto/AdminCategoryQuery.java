package com.crowdfunding.category.dto;

import lombok.Data;

@Data
public class AdminCategoryQuery {

    private String sort = "countDesc";

    private String usage = "all";

    private String keyword;
}
