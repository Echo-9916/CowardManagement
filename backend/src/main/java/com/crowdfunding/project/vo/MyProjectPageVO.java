package com.crowdfunding.project.vo;

import java.util.List;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class MyProjectPageVO {

    private long total;

    private List<MyProjectVO> list;
}
