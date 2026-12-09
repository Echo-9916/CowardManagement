package com.crowdfunding.stats.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.crowdfunding.project.dto.ProjectCardRow;
import com.crowdfunding.stats.dto.StatsQuery;

@Mapper
public interface StatsMapper {

    List<ProjectCardRow> selectStatsProjects(@Param("q") StatsQuery query);
}
