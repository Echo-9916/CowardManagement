package com.crowdfunding.common;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ApiResponse<T> {

    private int code;

    private String message;

    private T data;

    public static <T> ApiResponse<T> ok(T data) {
        return ApiResponse.<T>builder().code(200).message("操作成功").data(data).build();
    }

    public static <T> ApiResponse<T> created(T data) {
        return ApiResponse.<T>builder().code(201).message("创建成功").data(data).build();
    }

    public static <T> ApiResponse<T> of(int code, String message, T data) {
        return ApiResponse.<T>builder().code(code).message(message).data(data).build();
    }

    public static <T> ApiResponse<T> fail(int code, String message) {
        return ApiResponse.<T>builder().code(code).message(message).data(null).build();
    }
}
