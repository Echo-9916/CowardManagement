package com.crowdfunding.admin.stats.service.impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.crowdfunding.admin.stats.dto.AdminStatsRow;
import com.crowdfunding.admin.stats.mapper.AdminStatsMapper;
import com.crowdfunding.admin.stats.service.AdminStatsService;
import com.crowdfunding.admin.stats.vo.AdminStatsSummaryVO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminStatsServiceImpl implements AdminStatsService {

    private static final String[] STATUS_TEXT = {"审核中", "众筹中", "筹款成功", "筹款失败", "已驳回"};
    private static final String[] TARGET_LABELS =
            {"10 万以下", "10-20 万", "20-30 万", "30-50 万", "50 万以上"};
    private static final String[] RATE_LABELS =
            {"20% 以下", "20-40%", "40-60%", "60-80%", "80-100%", "100% 及以上"};

    private final AdminStatsMapper adminStatsMapper;

    @Override
    public AdminStatsSummaryVO summary(int range) {
        int months = range == 12 ? 12 : 6;
        List<AdminStatsRow> rows = adminStatsMapper.selectProjects(months);

        long success = rows.stream().filter(row -> Integer.valueOf(2).equals(row.getStatus())).count();
        long failed = rows.stream().filter(row -> Integer.valueOf(3).equals(row.getStatus())).count();
        long ended = success + failed;

        BigDecimal totalTarget = rows.stream().map(row -> nz(row.getTargetAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalIntent = rows.stream().map(row -> nz(row.getIntentAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
        BigDecimal successRate = ended == 0 ? BigDecimal.ZERO.setScale(2)
                : BigDecimal.valueOf(success * 100)
                        .divide(BigDecimal.valueOf(ended), 2, RoundingMode.HALF_UP);

        AdminStatsSummaryVO.OverviewVO overview = AdminStatsSummaryVO.OverviewVO.builder()
                .totalProjects(rows.size())
                .totalTargetAmount(totalTarget)
                .totalIntentAmount(totalIntent)
                .endedCount(ended)
                .successCount(success)
                .failedCount(failed)
                .successRate(successRate)
                .build();

        List<AdminStatsSummaryVO.StatusVO> statusDistribution = new ArrayList<>();
        for (int status = 0; status <= 4; status++) {
            int currentStatus = status;
            long count = rows.stream()
                    .filter(row -> Integer.valueOf(currentStatus).equals(row.getStatus()))
                    .count();
            statusDistribution.add(AdminStatsSummaryVO.StatusVO.builder()
                    .status(status).statusText(STATUS_TEXT[status]).count(count).build());
        }

        Map<Long, CategoryAgg> categoryMap = new LinkedHashMap<>();
        rows.forEach(row -> {
            Long id = row.getCategoryId() == null ? 0L : row.getCategoryId();
            CategoryAgg agg = categoryMap.computeIfAbsent(id, key -> new CategoryAgg(key, row.getCategoryName()));
            agg.count++;
            agg.target = agg.target.add(nz(row.getTargetAmount()));
            agg.intent = agg.intent.add(nz(row.getIntentAmount()));
        });
        List<AdminStatsSummaryVO.CategoryVO> byCategory = categoryMap.values().stream()
                .sorted(Comparator.comparingLong(agg -> agg.categoryId))
                .map(agg -> AdminStatsSummaryVO.CategoryVO.builder()
                        .categoryId(agg.categoryId)
                        .categoryName(agg.categoryName)
                        .projectCount(agg.count)
                        .targetAmount(agg.target.setScale(2, RoundingMode.HALF_UP))
                        .intentAmount(agg.intent.setScale(2, RoundingMode.HALF_UP))
                        .build())
                .toList();

        YearMonth now = YearMonth.now();
        Map<YearMonth, PeriodAgg> periodMap = new LinkedHashMap<>();
        for (int i = months - 1; i >= 0; i--) {
            periodMap.put(now.minusMonths(i), new PeriodAgg(now.minusMonths(i)));
        }
        rows.forEach(row -> {
            if (row.getProjectCreateTime() == null) return;
            YearMonth key = YearMonth.from(row.getProjectCreateTime());
            PeriodAgg agg = periodMap.get(key);
            if (agg != null) {
                agg.count++;
                agg.intent = agg.intent.add(nz(row.getIntentAmount()));
            }
        });
        List<AdminStatsSummaryVO.PeriodVO> byPeriod = periodMap.values().stream()
                .map(agg -> AdminStatsSummaryVO.PeriodVO.builder()
                        .periodLabel(agg.month.toString())
                        .projectCount(agg.count)
                        .intentAmount(agg.intent.setScale(2, RoundingMode.HALF_UP))
                        .build())
                .toList();

        long[] targetCounts = new long[TARGET_LABELS.length];
        long[] rateCounts = new long[RATE_LABELS.length];
        rows.forEach(row -> {
            double targetWan = nz(row.getTargetAmount()).doubleValue() / 10000.0;
            if (targetWan < 10) targetCounts[0]++;
            else if (targetWan < 20) targetCounts[1]++;
            else if (targetWan < 30) targetCounts[2]++;
            else if (targetWan < 50) targetCounts[3]++;
            else targetCounts[4]++;

            if (Integer.valueOf(1).equals(row.getStatus())
                    || Integer.valueOf(2).equals(row.getStatus())
                    || Integer.valueOf(3).equals(row.getStatus())) {
                BigDecimal target = nz(row.getTargetAmount());
                double rate = target.signum() == 0 ? 0
                        : nz(row.getIntentAmount()).doubleValue() / target.doubleValue() * 100;
                if (rate < 20) rateCounts[0]++;
                else if (rate < 40) rateCounts[1]++;
                else if (rate < 60) rateCounts[2]++;
                else if (rate < 80) rateCounts[3]++;
                else if (rate < 100) rateCounts[4]++;
                else rateCounts[5]++;
            }
        });

        List<AdminStatsSummaryVO.BucketVO> targetBuckets = new ArrayList<>();
        for (int i = 0; i < TARGET_LABELS.length; i++) {
            targetBuckets.add(AdminStatsSummaryVO.BucketVO.builder()
                    .label(TARGET_LABELS[i]).projectCount(targetCounts[i]).build());
        }
        List<AdminStatsSummaryVO.BucketVO> rateBuckets = new ArrayList<>();
        for (int i = 0; i < RATE_LABELS.length; i++) {
            rateBuckets.add(AdminStatsSummaryVO.BucketVO.builder()
                    .label(RATE_LABELS[i]).projectCount(rateCounts[i]).build());
        }

        return AdminStatsSummaryVO.builder()
                .range(months)
                .overview(overview)
                .statusDistribution(statusDistribution)
                .byCategory(byCategory)
                .byPeriod(byPeriod)
                .targetBuckets(targetBuckets)
                .rateBuckets(rateBuckets)
                .build();
    }

    private BigDecimal nz(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private static class CategoryAgg {
        private final Long categoryId;
        private final String categoryName;
        private long count;
        private BigDecimal target = BigDecimal.ZERO;
        private BigDecimal intent = BigDecimal.ZERO;

        private CategoryAgg(Long categoryId, String categoryName) {
            this.categoryId = categoryId;
            this.categoryName = categoryName;
        }
    }

    private static class PeriodAgg {
        private final YearMonth month;
        private long count;
        private BigDecimal intent = BigDecimal.ZERO;

        private PeriodAgg(YearMonth month) {
            this.month = month;
        }
    }
}
