package com.crowdfunding.log.service;

import com.crowdfunding.log.dto.AdminLogQuery;
import com.crowdfunding.log.vo.AdminLogPageVO;

public interface AdminLogService {

    AdminLogPageVO list(AdminLogQuery query);
}
