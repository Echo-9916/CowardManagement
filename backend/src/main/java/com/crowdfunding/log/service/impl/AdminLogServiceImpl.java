package com.crowdfunding.log.service.impl;

import java.util.List;

import org.springframework.stereotype.Service;

import com.crowdfunding.log.dto.AdminLogQuery;
import com.crowdfunding.log.dto.AdminLogRow;
import com.crowdfunding.log.mapper.AdminLogMapper;
import com.crowdfunding.log.service.AdminLogService;
import com.crowdfunding.log.vo.AdminLogPageVO;
import com.crowdfunding.log.vo.AdminLogVO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminLogServiceImpl implements AdminLogService {

    private final AdminLogMapper adminLogMapper;

    @Override
    public AdminLogPageVO list(AdminLogQuery query) {
        int page = Math.max(1, query.getPageNum());
        int size = query.getPageSize() < 1 || query.getPageSize() > 100 ? 10 : query.getPageSize();
        query.setPageNum(page);
        query.setPageSize(size);

        long total = adminLogMapper.countLogs(query);
        List<AdminLogVO> list = total == 0
                ? List.of()
                : adminLogMapper.selectLogs(query, (page - 1) * size, size).stream()
                        .map(this::toVO)
                        .toList();
        return AdminLogPageVO.builder().total(total).list(list).build();
    }

    private AdminLogVO toVO(AdminLogRow row) {
        String result = row.getOperationResult() == null ? "" : row.getOperationResult();
        String outcome = result.startsWith("失败") ? "FAIL"
                : result.startsWith("成功") ? "SUCCESS" : "INFO";
        int separator = result.indexOf(" · ");
        String detail = separator >= 0 ? result.substring(separator + 3) : result;
        return AdminLogVO.builder()
                .logId(row.getLogId())
                .opertationTime(row.getOpertationTime())
                .module(row.getModule())
                .bearId(row.getBearId())
                .bearTitle(row.getBearTitle())
                .operationTypr(row.getOperationTypr())
                .operationResult(result)
                .outcome(outcome)
                .detail(detail)
                .build();
    }
}
