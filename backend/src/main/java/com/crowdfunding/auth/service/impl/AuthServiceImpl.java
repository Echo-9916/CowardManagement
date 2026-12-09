package com.crowdfunding.auth.service.impl;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.crowdfunding.auth.dto.RegisterRequest;
import com.crowdfunding.auth.dto.ResetPasswordRequest;
import com.crowdfunding.auth.entity.UserInfo;
import com.crowdfunding.auth.mapper.UserInfoMapper;
import com.crowdfunding.auth.service.AuthService;
import com.crowdfunding.auth.vo.UserVO;
import com.crowdfunding.common.BusinessException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private static final String FIXED_VERIFY_CODE = "123456";

    private final UserInfoMapper userInfoMapper;
    private final PasswordEncoder passwordEncoder;

    @Override
    public UserVO login(String email, String rawPassword) {
        UserInfo user = findByEmail(email);
        if (user == null || !passwordEncoder.matches(rawPassword, user.getPassword())) {
            throw new BusinessException(401, "邮箱或密码错误");
        }
        return toVO(user);
    }

    @Override
    @Transactional
    public UserVO register(RegisterRequest request) {
        checkVerifyCode(request.getVerifyCode());
        if (findByEmail(request.getEmail()) != null) {
            throw new BusinessException(400, "邮箱已被注册");
        }

        UserInfo user = UserInfo.builder()
                .userId(userInfoMapper.nextUserId())
                .username(request.getUsername())
                .password(passwordEncoder.encode(request.getPassword()))
                .email(request.getEmail())
                .role(0)
                .build();
        userInfoMapper.insert(user);
        return toVO(user);
    }

    @Override
    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        checkVerifyCode(request.getVerifyCode());
        UserInfo user = findByEmail(request.getEmail());
        if (user == null) {
            throw new BusinessException(404, "邮箱未注册");
        }
        userInfoMapper.updatePassword(user.getUserId(), passwordEncoder.encode(request.getPassword()));
    }

    @Override
    public UserVO getUser(Long userId) {
        UserInfo user = userInfoMapper.selectById(userId);
        if (user == null) {
            throw new BusinessException(401, "登录状态已失效");
        }
        return toVO(user);
    }

    private UserInfo findByEmail(String email) {
        return userInfoMapper.selectOne(
                Wrappers.<UserInfo>lambdaQuery().eq(UserInfo::getEmail, email));
    }

    private void checkVerifyCode(String verifyCode) {
        if (!FIXED_VERIFY_CODE.equals(verifyCode)) {
            throw new BusinessException(400, "验证码错误");
        }
    }

    private UserVO toVO(UserInfo user) {
        return UserVO.builder()
                .userId(user.getUserId())
                .username(user.getUsername())
                .email(user.getEmail())
                .role(user.getRole())
                .userCreateTime(user.getUserCreateTime())
                .build();
    }
}
