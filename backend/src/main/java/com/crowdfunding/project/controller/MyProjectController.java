package com.crowdfunding.project.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.crowdfunding.common.ApiResponse;
import com.crowdfunding.common.SessionUtils;
import com.crowdfunding.project.service.MyProjectService;
import com.crowdfunding.project.vo.MyProjectPageVO;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/my/projects")
@RequiredArgsConstructor
public class MyProjectController {

    private final MyProjectService myProjectService;

    @GetMapping
    public ApiResponse<MyProjectPageVO> list(HttpSession session) {
        return ApiResponse.ok(myProjectService.list(SessionUtils.requireUserId(session)));
    }
}
