package com.crowdfunding.category.service;

import com.crowdfunding.category.dto.AdminCategoryQuery;
import com.crowdfunding.category.dto.CategoryRequest;
import com.crowdfunding.category.vo.AdminCategoryPageVO;
import com.crowdfunding.category.vo.AdminCategoryVO;

public interface AdminCategoryService {

    AdminCategoryPageVO list(AdminCategoryQuery query);

    AdminCategoryVO create(CategoryRequest request);

    AdminCategoryVO update(Long id, CategoryRequest request);

    void delete(Long id);
}
