package com.crowdfunding.contract.service;

import com.crowdfunding.contract.dto.SignContractRequest;
import com.crowdfunding.contract.vo.ContractDetailVO;
import com.crowdfunding.contract.vo.ContractPageVO;

public interface ContractService {

    ContractDetailVO sign(SignContractRequest request, Long userId);

    ContractPageVO list(Long userId, int pageNum, int pageSize);

    ContractDetailVO getById(Long contractId, Long userId, int role);
}
