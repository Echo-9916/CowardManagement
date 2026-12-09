package com.crowdfunding.contract.service.impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.crowdfunding.common.BusinessException;
import com.crowdfunding.common.ChineseAmountUtils;
import com.crowdfunding.common.MaterialsUtils;
import com.crowdfunding.contract.dto.ContractDetailRow;
import com.crowdfunding.contract.dto.ContractListRow;
import com.crowdfunding.contract.dto.ContractSummaryRow;
import com.crowdfunding.contract.dto.ProjectForSignRow;
import com.crowdfunding.contract.dto.SignContractRequest;
import com.crowdfunding.contract.mapper.ContractMapper;
import com.crowdfunding.contract.service.ContractService;
import com.crowdfunding.contract.vo.ContractDetailVO;
import com.crowdfunding.contract.vo.ContractListVO;
import com.crowdfunding.contract.vo.ContractPageVO;
import com.crowdfunding.contract.vo.ContractSummaryVO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ContractServiceImpl implements ContractService {

    private static final DateTimeFormatter CONTRACT_DATE = DateTimeFormatter.BASIC_ISO_DATE;

    private final ContractMapper contractMapper;

    @Override
    @Transactional
    public ContractDetailVO sign(SignContractRequest request, Long userId) {
        ProjectForSignRow project = contractMapper.selectProjectForSign(request.getProjectId());
        if (project == null) {
            throw new BusinessException(404, "项目不存在");
        }
        if (project.getStatus() == null || project.getStatus() != 1) {
            throw new BusinessException(400, "项目当前不可认购");
        }

        BigDecimal amount = request.getSupportAmount().setScale(2, RoundingMode.HALF_UP);
        if (amount.signum() <= 0) {
            throw new BusinessException(400, "认购金额必须大于 0");
        }
        if (project.getLimitAmount() != null && amount.compareTo(project.getLimitAmount()) > 0) {
            throw new BusinessException(400, "认购金额超过单人限额");
        }

        Long contractId = contractMapper.nextContractId();
        String contractNo = String.format("CF-%s-%04d",
                LocalDate.now().format(CONTRACT_DATE), contractId % 10000);

        String amountUpper = ChineseAmountUtils.toChineseAmount(amount);
        contractMapper.signContract(project.getProjectId(), userId, contractId, contractNo, amount, amountUpper);

        return toDetailVO(contractMapper.selectContractDetail(contractId));
    }

    @Override
    public ContractPageVO list(Long userId, int pageNum, int pageSize) {
        int page = Math.max(1, pageNum);
        int size = pageSize < 1 || pageSize > 100 ? 10 : pageSize;
        int offset = (page - 1) * size;

        ContractSummaryRow summary = contractMapper.selectSummary(userId);
        long total = summary == null || summary.getContractCount() == null ? 0 : summary.getContractCount();
        BigDecimal totalAmount = summary == null || summary.getTotalAmount() == null
                ? BigDecimal.ZERO
                : summary.getTotalAmount();

        List<ContractListVO> list = total == 0
                ? List.of()
                : contractMapper.selectContracts(userId, offset, size).stream()
                        .map(this::toListVO)
                        .toList();

        return ContractPageVO.builder()
                .total(total)
                .summary(ContractSummaryVO.builder()
                        .contractCount(total)
                        .totalAmount(totalAmount)
                        .build())
                .list(list)
                .build();
    }

    @Override
    public ContractDetailVO getById(Long contractId, Long userId, int role) {
        ContractDetailRow row = contractMapper.selectContractDetail(contractId);
        if (row == null) {
            throw new BusinessException(404, "合同不存在");
        }
        if (role != 1 && !row.getUserId().equals(userId)) {
            throw new BusinessException(403, "无权查看该合同");
        }
        return toDetailVO(row);
    }

    private ContractListVO toListVO(ContractListRow row) {
        return ContractListVO.builder()
                .contractId(row.getContractId())
                .contractNo(row.getContractNo())
                .projectId(row.getProjectId())
                .projectTitle(row.getProjectTitle())
                .coverUrl(MaterialsUtils.firstImage(row.getMaterialsUrl()))
                .supportAmount(row.getSupportAmount())
                .signTime(row.getSignTime())
                .build();
    }

    private ContractDetailVO toDetailVO(ContractDetailRow row) {
        return ContractDetailVO.builder()
                .contractId(row.getContractId())
                .contractNo(row.getContractNo())
                .projectId(row.getProjectId())
                .projectTitle(row.getProjectTitle())
                .targetAmount(row.getTargetAmount())
                .creatorName(row.getCreatorName())
                .creatorEmail(row.getCreatorEmail())
                .investorName(row.getInvestorName())
                .investorEmail(row.getInvestorEmail())
                .supportAmount(row.getSupportAmount())
                .amountUpper(row.getAmountUpper())
                .signTime(row.getSignTime())
                .projectCreateTime(row.getProjectCreateTime())
                .build();
    }
}
