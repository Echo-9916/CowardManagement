package com.crowdfunding.admin.stats.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.crowdfunding.admin.stats.dto.AdminStatsRow;

@Mapper
public interface AdminStatsMapper {

    List<AdminStatsRow> selectProjects(@Param("months") int months);
}
