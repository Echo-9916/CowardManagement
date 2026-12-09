package com.crowdfunding.admin.category.service;

import com.crowdfunding.admin.category.dto.AdminCategoryQuery;
import com.crowdfunding.admin.category.dto.CategoryRequest;
import com.crowdfunding.admin.category.vo.AdminCategoryPageVO;
import com.crowdfunding.admin.category.vo.AdminCategoryVO;

public interface AdminCategoryService {

    AdminCategoryPageVO list(AdminCategoryQuery query);

    AdminCategoryVO create(CategoryRequest request);

    AdminCategoryVO update(Long id, CategoryRequest request);

    void delete(Long id);
}
