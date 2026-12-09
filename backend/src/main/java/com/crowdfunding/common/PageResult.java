package com.crowdfunding.common;

import java.util.List;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class PageResult<T> {

    private long total;

    private List<T> list;
}
