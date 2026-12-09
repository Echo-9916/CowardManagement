package com.crowdfunding.project.vo;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ProjectStatusVO {

    private Long projectId;

    private Integer status;
}
