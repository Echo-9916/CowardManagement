package com.crowdfunding.admin.category.service.impl;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.crowdfunding.admin.category.dto.AdminCategoryQuery;
import com.crowdfunding.admin.category.dto.AdminCategoryRow;
import com.crowdfunding.admin.category.dto.CategoryRequest;
import com.crowdfunding.admin.category.mapper.AdminCategoryMapper;
import com.crowdfunding.admin.category.service.AdminCategoryService;
import com.crowdfunding.admin.category.vo.AdminCategoryPageVO;
import com.crowdfunding.admin.category.vo.AdminCategoryVO;
import com.crowdfunding.common.BusinessException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminCategoryServiceImpl implements AdminCategoryService {

    private final AdminCategoryMapper adminCategoryMapper;

    @Override
    public AdminCategoryPageVO list(AdminCategoryQuery query) {
        if (!"countAsc".equals(query.getSort())) {
            query.setSort("countDesc");
        }
        if (!"used".equals(query.getUsage()) && !"empty".equals(query.getUsage())) {
            query.setUsage("all");
        }
        List<AdminCategoryVO> list = adminCategoryMapper.selectCategories(query).stream()
                .map(this::toVO)
                .toList();
        return AdminCategoryPageVO.builder().total(list.size()).list(list).build();
    }

    @Override
    @Transactional
    public AdminCategoryVO create(CategoryRequest request) {
        String name = normalizeName(request);
        if (adminCategoryMapper.countByName(name, null) > 0) {
            throw new BusinessException(400, "分类名称已存在");
        }
        Long id = adminCategoryMapper.nextCategoryId();
        adminCategoryMapper.insertCategory(id, name);
        adminCategoryMapper.insertOperationLog("新增分类", "成功 · 新增分类");
        return toVO(adminCategoryMapper.selectById(id));
    }

    @Override
    @Transactional
    public AdminCategoryVO update(Long id, CategoryRequest request) {
        AdminCategoryRow row = adminCategoryMapper.selectById(id);
        if (row == null) {
            throw new BusinessException(404, "分类不存在");
        }
        long count = row.getProjectCount() == null ? 0 : row.getProjectCount();
        if (count > 0) {
            throw new BusinessException(400, "该分类下还有 " + count + " 个关联项目，需先调整项目分类后再改名");
        }
        String name = normalizeName(request);
        if (adminCategoryMapper.countByName(name, id) > 0) {
            throw new BusinessException(400, "分类名称已存在");
        }
        adminCategoryMapper.updateCategory(id, name);
        adminCategoryMapper.insertOperationLog("修改分类", "成功 · 修改分类");
        return toVO(adminCategoryMapper.selectById(id));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        AdminCategoryRow row = adminCategoryMapper.selectById(id);
        if (row == null) {
            throw new BusinessException(404, "分类不存在");
        }
        long count = row.getProjectCount() == null ? 0 : row.getProjectCount();
        if (count > 0) {
            throw new BusinessException(400, "该分类下还有 " + count + " 个关联项目，无法删除");
        }
        adminCategoryMapper.deleteCategory(id);
        adminCategoryMapper.insertOperationLog("删除分类", "成功 · 删除分类");
    }

    private String normalizeName(CategoryRequest request) {
        String name = request == null || request.getCategoryName() == null
                ? "" : request.getCategoryName().trim();
        if (name.isEmpty()) {
            throw new BusinessException(400, "分类名称不能为空");
        }
        if (name.length() > 25) {
            throw new BusinessException(400, "分类名称不能超过 25 个字符");
        }
        return name;
    }

    private AdminCategoryVO toVO(AdminCategoryRow row) {
        long count = row.getProjectCount() == null ? 0 : row.getProjectCount();
        return AdminCategoryVO.builder()
                .categoryId(row.getCategoryId())
                .categoryName(row.getCategoryName())
                .projectCount(count)
                .createTime(row.getCreateTime())
                .updateTime(row.getUpdateTime())
                .editable(count == 0)
                .deletable(count == 0)
                .build();
    }
}
