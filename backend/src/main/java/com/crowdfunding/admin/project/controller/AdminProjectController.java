package com.crowdfunding.admin.project.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.crowdfunding.admin.project.dto.AdminProjectQuery;
import com.crowdfunding.admin.project.dto.AuditRequest;
import com.crowdfunding.admin.project.service.AdminProjectService;
import com.crowdfunding.admin.project.vo.AdminProjectDetailVO;
import com.crowdfunding.admin.project.vo.AdminProjectPageVO;
import com.crowdfunding.admin.project.vo.AuditResultVO;
import com.crowdfunding.common.ApiResponse;
import com.crowdfunding.common.SessionUtils;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/projects")
@RequiredArgsConstructor
public class AdminProjectController {

    private final AdminProjectService adminProjectService;

    @GetMapping
    public ApiResponse<AdminProjectPageVO> list(@ModelAttribute AdminProjectQuery query,
                                                HttpSession session) {
        SessionUtils.requireAdmin(session);
        return ApiResponse.ok(adminProjectService.list(query));
    }

    @GetMapping("/{id}")
    public ApiResponse<AdminProjectDetailVO> detail(@PathVariable Long id, HttpSession session) {
        SessionUtils.requireAdmin(session);
        return ApiResponse.ok(adminProjectService.detail(id));
    }

    @PostMapping("/{id}/audit")
    public ApiResponse<AuditResultVO> audit(@PathVariable Long id,
                                            @RequestBody AuditRequest request,
                                            HttpSession session) {
        SessionUtils.requireAdmin(session);
        return ApiResponse.of(200, "审核操作完成", adminProjectService.audit(id, request));
    }
}
