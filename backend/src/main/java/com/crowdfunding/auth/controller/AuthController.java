package com.crowdfunding.auth.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.crowdfunding.auth.dto.LoginRequest;
import com.crowdfunding.auth.dto.RegisterRequest;
import com.crowdfunding.auth.dto.ResetPasswordRequest;
import com.crowdfunding.auth.service.AuthService;
import com.crowdfunding.auth.vo.UserVO;
import com.crowdfunding.common.ApiResponse;
import com.crowdfunding.common.BusinessException;

import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ApiResponse<UserVO> login(@Valid @RequestBody LoginRequest request, HttpSession session) {
        UserVO user = authService.login(request.getEmail(), request.getPassword());
        session.setAttribute("userId", user.getUserId());
        session.setAttribute("role", user.getRole());
        return ApiResponse.ok(user);
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<UserVO>> register(@Valid @RequestBody RegisterRequest request) {
        UserVO user = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created(user));
    }

    @PostMapping("/password/reset")
    public ApiResponse<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request);
        return ApiResponse.ok(null);
    }

    @GetMapping("/me")
    public ApiResponse<UserVO> me(HttpSession session) {
        Long userId = (Long) session.getAttribute("userId");
        if (userId == null) {
            throw new BusinessException(401, "未登录");
        }
        return ApiResponse.ok(authService.getUser(userId));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(HttpSession session) {
        session.invalidate();
        return ApiResponse.ok(null);
    }
}
