package com.crowdfunding.stats.vo;

import java.util.List;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class StatsSummaryVO {

    private StatsOverviewVO overview;

    private List<StatsCategoryVO> byCategory;

    private List<StatsPeriodVO> byPeriod;

    private List<StatsProjectVO> ranking;

    private List<StatsProjectVO> scatter;
}
