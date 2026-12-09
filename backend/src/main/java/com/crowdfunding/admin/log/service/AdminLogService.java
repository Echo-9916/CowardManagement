package com.crowdfunding.admin.log.service;

import com.crowdfunding.admin.log.dto.AdminLogQuery;
import com.crowdfunding.admin.log.vo.AdminLogPageVO;

public interface AdminLogService {

    AdminLogPageVO list(AdminLogQuery query);
}
