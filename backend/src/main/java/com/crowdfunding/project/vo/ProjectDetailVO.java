package com.crowdfunding.project.vo;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonFormat;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ProjectDetailVO {

    private Long projectId;

    private String title;

    private String description;

    private Long categoryId;

    private String categoryName;

    private String creatorName;

    private String creatorEmail;

    private BigDecimal targetAmount;

    private BigDecimal intentAmount;

    private BigDecimal limitAmount;

    private BigDecimal successRate;

    private Long supporterCount;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime deadline;

    private Integer daysLeft;

    private Integer status;

    private MaterialsVO materials;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime projectCreateTime;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime projectUpdateTime;

    @Data
    @Builder
    public static class MaterialsVO {
        private List<String> images;
        private List<VideoVO> videos;
        private List<DocVO> docs;
    }

    @Data
    @Builder
    public static class VideoVO {
        private String url;
        private String name;
        private String size;
    }

    @Data
    @Builder
    public static class DocVO {
        private String format;
        private String name;
        private String size;
        private String url;
    }
}
