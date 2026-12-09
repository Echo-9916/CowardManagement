package com.crowdfunding.stats.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.crowdfunding.stats.dto.AdminStatsRow;

@Mapper
public interface AdminStatsMapper {

    List<AdminStatsRow> selectProjects(@Param("months") int months);
}
