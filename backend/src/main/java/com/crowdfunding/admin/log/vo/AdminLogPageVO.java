package com.crowdfunding.admin.log.vo;

import java.util.List;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AdminLogPageVO {

    private long total;

    private List<AdminLogVO> list;
}
