package com.crowdfunding.admin.workbench.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.crowdfunding.admin.workbench.service.WorkbenchService;
import com.crowdfunding.admin.workbench.vo.WorkbenchVO;
import com.crowdfunding.common.ApiResponse;
import com.crowdfunding.common.SessionUtils;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/workbench")
@RequiredArgsConstructor
public class WorkbenchController {

    private final WorkbenchService workbenchService;

    @GetMapping("/overview")
    public ApiResponse<WorkbenchVO> overview(HttpSession session) {
        SessionUtils.requireAdmin(session);
        return ApiResponse.ok(workbenchService.overview());
    }
}
