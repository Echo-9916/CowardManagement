package com.crowdfunding.auth.entity;

import java.time.LocalDateTime;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
@TableName("USER_INFO")
public class UserInfo {

    @TableId(value = "USER_ID", type = IdType.INPUT)
    private Long userId;

    private String username;

    private String password;

    private String email;

    private Integer role;

    private LocalDateTime userCreateTime;

    private LocalDateTime userUpdateTime;
}
