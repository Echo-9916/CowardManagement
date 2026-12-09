package com.crowdfunding.project.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonFormat;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class PublishProjectRequest {

    @NotBlank(message = "项目标题不能为空")
    @Size(min = 2, max = 100, message = "项目标题长度为 2-100 个字符")
    private String title;

    @NotNull(message = "请选择项目分类")
    private Long categoryId;

    @NotBlank(message = "项目介绍不能为空")
    @Size(min = 20, max = 2000, message = "项目介绍不少于 20 个字符")
    private String description;

    @NotNull(message = "目标金额不能为空")
    @DecimalMin(value = "0.01", message = "目标金额必须大于 0")
    private BigDecimal targetAmount;

    @NotNull(message = "个人限额不能为空")
    @DecimalMin(value = "0.01", message = "个人限额必须大于 0")
    private BigDecimal limitAmount;

    @NotNull(message = "请选择截止日期")
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime deadline;

    @NotBlank(message = "请上传项目图片或材料")
    private String materialsUrl;
}
