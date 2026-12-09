package com.crowdfunding.contract.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.crowdfunding.common.ApiResponse;
import com.crowdfunding.common.SessionUtils;
import com.crowdfunding.contract.dto.SignContractRequest;
import com.crowdfunding.contract.service.ContractService;
import com.crowdfunding.contract.vo.ContractDetailVO;
import com.crowdfunding.contract.vo.ContractPageVO;

import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/contracts")
@RequiredArgsConstructor
public class ContractController {

    private final ContractService contractService;

    @PostMapping("/sign")
    public ResponseEntity<ApiResponse<ContractDetailVO>> sign(@Valid @RequestBody SignContractRequest request,
                                                              HttpSession session) {
        Long userId = SessionUtils.requireUserId(session);
        ContractDetailVO data = contractService.sign(request, userId);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.of(201, "电子认购协议签署成功", data));
    }

    @GetMapping
    public ApiResponse<ContractPageVO> list(@RequestParam(defaultValue = "1") int pageNum,
                                            @RequestParam(defaultValue = "10") int pageSize,
                                            HttpSession session) {
        return ApiResponse.ok(contractService.list(SessionUtils.requireUserId(session), pageNum, pageSize));
    }

    @GetMapping("/{id}")
    public ApiResponse<ContractDetailVO> detail(@PathVariable Long id, HttpSession session) {
        return ApiResponse.ok(contractService.getById(
                id, SessionUtils.requireUserId(session), SessionUtils.roleOf(session)));
    }
}
