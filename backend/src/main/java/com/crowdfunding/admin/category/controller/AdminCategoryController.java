package com.crowdfunding.admin.category.controller;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.crowdfunding.admin.category.dto.AdminCategoryQuery;
import com.crowdfunding.admin.category.dto.CategoryRequest;
import com.crowdfunding.admin.category.service.AdminCategoryService;
import com.crowdfunding.admin.category.vo.AdminCategoryPageVO;
import com.crowdfunding.admin.category.vo.AdminCategoryVO;
import com.crowdfunding.common.ApiResponse;
import com.crowdfunding.common.SessionUtils;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/categories")
@RequiredArgsConstructor
public class AdminCategoryController {

    private final AdminCategoryService adminCategoryService;

    @GetMapping
    public ApiResponse<AdminCategoryPageVO> list(@ModelAttribute AdminCategoryQuery query,
                                                 HttpSession session) {
        SessionUtils.requireAdmin(session);
        return ApiResponse.ok(adminCategoryService.list(query));
    }

    @PostMapping
    public ApiResponse<AdminCategoryVO> create(@RequestBody CategoryRequest request,
                                               HttpSession session) {
        SessionUtils.requireAdmin(session);
        return ApiResponse.of(201, "分类已创建", adminCategoryService.create(request));
    }

    @PutMapping("/{id}")
    public ApiResponse<AdminCategoryVO> update(@PathVariable Long id,
                                               @RequestBody CategoryRequest request,
                                               HttpSession session) {
        SessionUtils.requireAdmin(session);
        return ApiResponse.of(200, "已保存", adminCategoryService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id, HttpSession session) {
        SessionUtils.requireAdmin(session);
        adminCategoryService.delete(id);
        return ApiResponse.of(204, "已删除", null);
    }
}
