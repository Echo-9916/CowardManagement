package com.crowdfunding.stats.service.impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.crowdfunding.common.MaterialsUtils;
import com.crowdfunding.project.dto.ProjectCardRow;
import com.crowdfunding.stats.dto.StatsQuery;
import com.crowdfunding.stats.mapper.StatsMapper;
import com.crowdfunding.stats.service.StatsService;
import com.crowdfunding.stats.vo.StatsCategoryVO;
import com.crowdfunding.stats.vo.StatsOverviewVO;
import com.crowdfunding.stats.vo.StatsPeriodVO;
import com.crowdfunding.stats.vo.StatsProjectVO;
import com.crowdfunding.stats.vo.StatsSummaryVO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class StatsServiceImpl implements StatsService {

    private static final DateTimeFormatter PERIOD = DateTimeFormatter.ofPattern("yyyy-MM");
    private static final int RANKING_LIMIT = 5;

    private final StatsMapper statsMapper;

    @Override
    public StatsSummaryVO summary(StatsQuery query) {
        List<ProjectCardRow> rows = statsMapper.selectStatsProjects(query);

        return StatsSummaryVO.builder()
                .overview(overview(rows))
                .byCategory(byCategory(rows))
                .byPeriod(byPeriod(rows))
                .ranking(ranking(rows))
                .scatter(rows.stream().map(this::toProjectVO).toList())
                .build();
    }

    private StatsOverviewVO overview(List<ProjectCardRow> rows) {
        BigDecimal totalIntent = rows.stream()
                .map(row -> nz(row.getIntentAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long supporters = rows.stream().mapToLong(row -> nz(row.getSupporterCount())).sum();
        long success = rows.stream().filter(row -> Integer.valueOf(2).equals(row.getStatus())).count();
        long failed = rows.stream().filter(row -> Integer.valueOf(3).equals(row.getStatus())).count();
        long finished = success + failed;

        BigDecimal average = supporters > 0
                ? totalIntent.divide(BigDecimal.valueOf(supporters), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2);

        return StatsOverviewVO.builder()
                .totalProjects(rows.size())
                .totalIntentAmount(totalIntent.setScale(2, RoundingMode.HALF_UP))
                .totalSupporters(supporters)
                .averageAmount(average)
                .overallSuccessRate(rate(success, finished))
                .build();
    }

    private List<StatsCategoryVO> byCategory(List<ProjectCardRow> rows) {
        Map<Long, CategoryAgg> map = new LinkedHashMap<>();
        for (ProjectCardRow row : rows) {
            Long key = row.getCategoryId() == null ? 0L : row.getCategoryId();
            CategoryAgg agg = map.computeIfAbsent(key, id -> new CategoryAgg(
                    id, row.getCategoryName()));
            agg.count++;
            agg.targetAmount = agg.targetAmount.add(nz(row.getTargetAmount()));
            agg.intentAmount = agg.intentAmount.add(nz(row.getIntentAmount()));
            if (Integer.valueOf(2).equals(row.getStatus())) agg.success++;
            if (Integer.valueOf(3).equals(row.getStatus())) agg.failed++;
        }

        return map.values().stream()
                .sorted(Comparator.comparingLong((CategoryAgg agg) -> agg.count).reversed()
                        .thenComparingLong(agg -> agg.categoryId))
                .map(agg -> StatsCategoryVO.builder()
                        .categoryId(agg.categoryId)
                        .categoryName(agg.categoryName)
                        .projectCount(agg.count)
                        .targetAmount(agg.targetAmount.setScale(2, RoundingMode.HALF_UP))
                        .intentAmount(agg.intentAmount.setScale(2, RoundingMode.HALF_UP))
                        .successRate(rate(agg.success, agg.success + agg.failed))
                        .build())
                .toList();
    }

    private List<StatsPeriodVO> byPeriod(List<ProjectCardRow> rows) {
        Map<String, PeriodAgg> map = new LinkedHashMap<>();
        for (ProjectCardRow row : rows) {
            String label = row.getProjectCreateTime() == null
                    ? "未知" : row.getProjectCreateTime().format(PERIOD);
            PeriodAgg agg = map.computeIfAbsent(label, key -> new PeriodAgg(key));
            agg.count++;
            agg.intentAmount = agg.intentAmount.add(nz(row.getIntentAmount()));
        }
        return map.values().stream()
                .sorted(Comparator.comparing((PeriodAgg agg) -> agg.label))
                .map(agg -> StatsPeriodVO.builder()
                        .periodLabel(agg.label)
                        .projectCount(agg.count)
                        .intentAmount(agg.intentAmount.setScale(2, RoundingMode.HALF_UP))
                        .build())
                .toList();
    }

    private List<StatsProjectVO> ranking(List<ProjectCardRow> rows) {
        return rows.stream()
                .sorted(Comparator.comparing((ProjectCardRow row) -> nz(row.getIntentAmount())).reversed())
                .limit(RANKING_LIMIT)
                .map(this::toProjectVO)
                .toList();
    }

    private StatsProjectVO toProjectVO(ProjectCardRow row) {
        return StatsProjectVO.builder()
                .projectId(row.getProjectId())
                .title(row.getTitle())
                .categoryId(row.getCategoryId())
                .categoryName(row.getCategoryName())
                .targetAmount(row.getTargetAmount())
                .intentAmount(row.getIntentAmount())
                .successRate(row.getSuccessRate())
                .supporterCount(row.getSupporterCount())
                .status(row.getStatus())
                .limitAmount(row.getLimitAmount())
                .deadline(row.getDeadline())
                .daysLeft(row.getDaysLeft())
                .coverUrl(MaterialsUtils.firstImage(row.getMaterialsUrl()))
                .build();
    }

    private BigDecimal rate(long numerator, long denominator) {
        if (denominator == 0) {
            return BigDecimal.ZERO.setScale(2);
        }
        return BigDecimal.valueOf(numerator)
                .multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(denominator), 2, RoundingMode.HALF_UP);
    }

    private BigDecimal nz(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private long nz(Long value) {
        return value == null ? 0L : value;
    }

    private static class CategoryAgg {
        private final Long categoryId;
        private final String categoryName;
        private long count;
        private BigDecimal targetAmount = BigDecimal.ZERO;
        private BigDecimal intentAmount = BigDecimal.ZERO;
        private long success;
        private long failed;

        private CategoryAgg(Long categoryId, String categoryName) {
            this.categoryId = categoryId;
            this.categoryName = categoryName;
        }
    }

    private static class PeriodAgg {
        private final String label;
        private long count;
        private BigDecimal intentAmount = BigDecimal.ZERO;

        private PeriodAgg(String label) {
            this.label = label;
        }
    }
}
