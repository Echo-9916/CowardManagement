package com.crowdfunding.admin.project.service;

import com.crowdfunding.admin.project.dto.AdminProjectQuery;
import com.crowdfunding.admin.project.dto.AuditRequest;
import com.crowdfunding.admin.project.vo.AdminProjectDetailVO;
import com.crowdfunding.admin.project.vo.AdminProjectPageVO;
import com.crowdfunding.admin.project.vo.AuditResultVO;

public interface AdminProjectService {

    AdminProjectPageVO list(AdminProjectQuery query);

    AdminProjectDetailVO detail(Long id);

    AuditResultVO audit(Long id, AuditRequest request);
}
