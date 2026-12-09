package com.crowdfunding.common;

import jakarta.servlet.http.HttpSession;

public final class SessionUtils {

    private SessionUtils() {
    }

    public static Long requireUserId(HttpSession session) {
        Object userId = session.getAttribute("userId");
        if (!(userId instanceof Long id)) {
            throw new BusinessException(401, "未登录");
        }
        return id;
    }

    public static int roleOf(HttpSession session) {
        Object role = session.getAttribute("role");
        return role instanceof Integer value ? value : 0;
    }

    public static Long requireAdmin(HttpSession session) {
        Long userId = requireUserId(session);
        if (roleOf(session) != 1) {
            throw new BusinessException(403, "无权限");
        }
        return userId;
    }
}
