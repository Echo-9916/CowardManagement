package com.crowdfunding.admin.stats.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.crowdfunding.admin.stats.service.AdminStatsService;
import com.crowdfunding.admin.stats.vo.AdminStatsSummaryVO;
import com.crowdfunding.common.ApiResponse;
import com.crowdfunding.common.SessionUtils;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/stats")
@RequiredArgsConstructor
public class AdminStatsController {

    private final AdminStatsService adminStatsService;

    @GetMapping("/summary")
    public ApiResponse<AdminStatsSummaryVO> summary(
            @RequestParam(defaultValue = "6") int range, HttpSession session) {
        SessionUtils.requireAdmin(session);
        return ApiResponse.ok(adminStatsService.summary(range));
    }
}
