package com.crowdfunding.admin.stats.service;

import com.crowdfunding.admin.stats.vo.AdminStatsSummaryVO;

public interface AdminStatsService {

    AdminStatsSummaryVO summary(int range);
}
