package com.crowdfunding.stats.service;

import com.crowdfunding.stats.dto.StatsQuery;
import com.crowdfunding.stats.vo.StatsSummaryVO;

public interface StatsService {

    StatsSummaryVO summary(StatsQuery query);
}
