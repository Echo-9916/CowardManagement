package com.crowdfunding.workbench.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.crowdfunding.workbench.dto.DailyIntentRow;
import com.crowdfunding.workbench.dto.PassRateRow;
import com.crowdfunding.workbench.dto.QueueRow;
import com.crowdfunding.workbench.dto.WorkbenchKpiRow;
import com.crowdfunding.workbench.vo.WorkbenchVO;

@Mapper
public interface WorkbenchMapper {

    WorkbenchKpiRow selectKpi();

    PassRateRow selectPassRate7d();

    List<QueueRow> selectQueue();

    List<WorkbenchVO.RecentLogVO> selectRecentLogs(@Param("limit") int limit);

    List<DailyIntentRow> selectDailyIntents(@Param("days") int days);

    String selectLongestPendingTitle();
}
