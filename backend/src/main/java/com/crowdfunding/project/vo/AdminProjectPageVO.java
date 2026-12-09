package com.crowdfunding.project.vo;

import java.util.List;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AdminProjectPageVO {

    private long total;

    private List<AdminProjectVO> list;
}
