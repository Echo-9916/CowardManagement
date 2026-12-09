package com.crowdfunding.stats.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.crowdfunding.common.ApiResponse;
import com.crowdfunding.stats.dto.StatsQuery;
import com.crowdfunding.stats.service.StatsService;
import com.crowdfunding.stats.vo.StatsSummaryVO;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/stats")
@RequiredArgsConstructor
public class StatsController {

    private final StatsService statsService;

    @GetMapping("/summary")
    public ApiResponse<StatsSummaryVO> summary(@ModelAttribute StatsQuery query) {
        return ApiResponse.ok(statsService.summary(query));
    }
}
