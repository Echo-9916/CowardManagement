package com.crowdfunding.health;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface HealthMapper {

    @Select("SELECT COUNT(*) FROM CROWD_PROJECT")
    long countProjects();
}
