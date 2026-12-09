package com.crowdfunding.log.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.crowdfunding.log.dto.AdminLogQuery;
import com.crowdfunding.log.service.AdminLogService;
import com.crowdfunding.log.vo.AdminLogPageVO;
import com.crowdfunding.common.ApiResponse;
import com.crowdfunding.common.SessionUtils;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/logs")
@RequiredArgsConstructor
public class AdminLogController {

    private final AdminLogService adminLogService;

    @GetMapping
    public ApiResponse<AdminLogPageVO> list(@ModelAttribute AdminLogQuery query,
                                            HttpSession session) {
        SessionUtils.requireAdmin(session);
        return ApiResponse.ok(adminLogService.list(query));
    }
}
