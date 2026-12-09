package com.crowdfunding.admin.workbench.service.impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.crowdfunding.admin.workbench.dto.DailyIntentRow;
import com.crowdfunding.admin.workbench.dto.PassRateRow;
import com.crowdfunding.admin.workbench.dto.QueueRow;
import com.crowdfunding.admin.workbench.dto.WorkbenchKpiRow;
import com.crowdfunding.admin.workbench.mapper.WorkbenchMapper;
import com.crowdfunding.admin.workbench.service.WorkbenchService;
import com.crowdfunding.admin.workbench.vo.WorkbenchVO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class WorkbenchServiceImpl implements WorkbenchService {

    private static final DateTimeFormatter LABEL = DateTimeFormatter.ofPattern("MM-dd");
    private static final long LATE_HOURS = 48;
    private static final int[] RANGES = {7, 30, 90};

    private final WorkbenchMapper workbenchMapper;

    @Override
    public WorkbenchVO overview() {
        WorkbenchKpiRow row = workbenchMapper.selectKpi();
        PassRateRow passRate = workbenchMapper.selectPassRate7d();
        List<QueueRow> queueRows = workbenchMapper.selectQueue();

        List<WorkbenchVO.QueueVO> queue = queueRows.stream()
                .map(item -> WorkbenchVO.QueueVO.builder()
                        .projectId(item.getProjectId())
                        .title(item.getTitle())
                        .categoryName(item.getCategoryName())
                        .creatorName(item.getCreatorName())
                        .targetAmount(item.getTargetAmount())
                        .submitTime(item.getSubmitTime())
                        .waitHours(item.getWaitHours() == null ? 0 : item.getWaitHours())
                        .overdue(item.getWaitHours() != null && item.getWaitHours() > LATE_HOURS)
                        .build())
                .toList();

        long success = passRate == null || passRate.getSuccessCount() == null
                ? 0 : passRate.getSuccessCount();
        long total = passRate == null || passRate.getTotalCount() == null
                ? 0 : passRate.getTotalCount();
        BigDecimal passRate7d = total == 0
                ? BigDecimal.ZERO.setScale(2)
                : BigDecimal.valueOf(success * 100)
                        .divide(BigDecimal.valueOf(total), 2, RoundingMode.HALF_UP);

        WorkbenchVO.KpiVO kpi = WorkbenchVO.KpiVO.builder()
                .pendingCount(row == null || row.getPendingCount() == null ? 0 : row.getPendingCount())
                .longestWaitHours(row == null || row.getLongestWaitHours() == null ? 0 : row.getLongestWaitHours())
                .todayIntentAmount(row == null || row.getTodayIntentAmount() == null
                        ? BigDecimal.ZERO : row.getTodayIntentAmount())
                .fundingCount(row == null || row.getFundingCount() == null ? 0 : row.getFundingCount())
                .passRate7d(passRate7d)
                .build();

        long overdue = queue.stream().filter(WorkbenchVO.QueueVO::isOverdue).count();
        String longestTitle = workbenchMapper.selectLongestPendingTitle();
        List<WorkbenchVO.AttentionVO> attention = new ArrayList<>();
        attention.add(WorkbenchVO.AttentionVO.builder()
                .type("OVERDUE_AUDIT")
                .count(overdue)
                .note(overdue > 0 && longestTitle != null
                        ? "最长等待项目：" + longestTitle
                        : "当前没有超过 48 小时的待审项目")
                .build());

        return WorkbenchVO.builder()
                .kpi(kpi)
                .queue(queue)
                .recentLogs(workbenchMapper.selectRecentLogs(5))
                .attention(attention)
                .trend(trend())
                .build();
    }

    private Map<String, WorkbenchVO.TrendVO> trend() {
        List<DailyIntentRow> rows = workbenchMapper.selectDailyIntents(180);
        Map<LocalDate, BigDecimal> daily = new LinkedHashMap<>();
        rows.forEach(item -> daily.put(item.getDay(), item.getAmount()));

        Map<String, WorkbenchVO.TrendVO> result = new LinkedHashMap<>();
        LocalDate today = LocalDate.now();
        for (int range : RANGES) {
            List<String> labels = new ArrayList<>();
            List<BigDecimal> current = new ArrayList<>();
            List<BigDecimal> previous = new ArrayList<>();
            for (int i = range - 1; i >= 0; i--) {
                LocalDate date = today.minusDays(i);
                LocalDate prev = date.minusDays(range);
                labels.add(date.format(LABEL));
                current.add(daily.getOrDefault(date, BigDecimal.ZERO));
                previous.add(daily.getOrDefault(prev, BigDecimal.ZERO));
            }
            result.put(String.valueOf(range), WorkbenchVO.TrendVO.builder()
                    .labels(labels)
                    .current(current)
                    .previous(previous)
                    .build());
        }
        return result;
    }
}
