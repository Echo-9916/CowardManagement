package com.crowdfunding.admin.project.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Options;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Update;
import org.apache.ibatis.mapping.StatementType;

import com.crowdfunding.admin.project.dto.AdminProjectQuery;
import com.crowdfunding.admin.project.dto.AdminProjectRow;

@Mapper
public interface AdminProjectMapper {

    long countProjects(@Param("q") AdminProjectQuery query);

    List<AdminProjectRow> selectProjects(@Param("q") AdminProjectQuery query,
                                         @Param("offset") int offset,
                                         @Param("pageSize") int pageSize);

    AdminProjectRow selectProjectById(@Param("id") Long id);

    @Options(statementType = StatementType.CALLABLE)
    @Update("{CALL pkg_admin_project.audit_project("
            + "#{projectId,jdbcType=NUMERIC}, #{action,jdbcType=VARCHAR}, #{reason,jdbcType=VARCHAR})}")
    void auditProject(@Param("projectId") Long projectId,
                      @Param("action") String action,
                      @Param("reason") String reason);
}
