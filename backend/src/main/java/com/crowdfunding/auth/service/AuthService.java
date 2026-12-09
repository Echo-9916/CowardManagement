package com.crowdfunding.auth.service;

import com.crowdfunding.auth.dto.RegisterRequest;
import com.crowdfunding.auth.dto.ResetPasswordRequest;
import com.crowdfunding.auth.vo.UserVO;

public interface AuthService {

    UserVO login(String email, String rawPassword);

    UserVO register(RegisterRequest request);

    void resetPassword(ResetPasswordRequest request);

    UserVO getUser(Long userId);
}
