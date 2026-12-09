package com.crowdfunding.admin.log.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.crowdfunding.admin.log.dto.AdminLogQuery;
import com.crowdfunding.admin.log.dto.AdminLogRow;

@Mapper
public interface AdminLogMapper {

    long countLogs(@Param("q") AdminLogQuery query);

    List<AdminLogRow> selectLogs(@Param("q") AdminLogQuery query,
                                 @Param("offset") int offset,
                                 @Param("pageSize") int pageSize);
}
