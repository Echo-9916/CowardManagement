package com.crowdfunding.project.service;

import com.crowdfunding.project.dto.AdminProjectQuery;
import com.crowdfunding.project.dto.AuditRequest;
import com.crowdfunding.project.vo.AdminProjectDetailVO;
import com.crowdfunding.project.vo.AdminProjectPageVO;
import com.crowdfunding.project.vo.AuditResultVO;

public interface AdminProjectService {

    AdminProjectPageVO list(AdminProjectQuery query);

    AdminProjectDetailVO detail(Long id);

    AuditResultVO audit(Long id, AuditRequest request);
}
