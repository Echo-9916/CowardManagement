package com.crowdfunding.stats.service;

import com.crowdfunding.stats.vo.AdminStatsSummaryVO;

public interface AdminStatsService {

    AdminStatsSummaryVO summary(int range);
}
