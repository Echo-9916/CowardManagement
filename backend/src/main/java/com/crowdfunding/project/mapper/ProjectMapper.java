package com.crowdfunding.project.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Options;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;
import org.apache.ibatis.mapping.StatementType;

import com.crowdfunding.project.dto.MyProjectRow;
import com.crowdfunding.project.dto.ProjectCardRow;
import com.crowdfunding.project.dto.ProjectDetailRow;
import com.crowdfunding.project.dto.ProjectQuery;
import com.crowdfunding.project.dto.PublishProjectRequest;
import com.crowdfunding.project.dto.ResubmitProjectRequest;

@Mapper
public interface ProjectMapper {

    long countProjects(@Param("q") ProjectQuery query);

    List<ProjectCardRow> selectProjects(@Param("q") ProjectQuery query,
                                        @Param("offset") int offset,
                                        @Param("pageSize") int pageSize);

    ProjectDetailRow selectProjectDetail(@Param("id") Long id);

    @Select("SELECT SEQ_PROJECT.NEXTVAL FROM DUAL")
    Long nextProjectId();

    @Select("SELECT COUNT(*) FROM PROJECT_CATEGORY WHERE CATEGORY_ID = #{categoryId}")
    long countCategory(@Param("categoryId") Long categoryId);

    @Insert("INSERT INTO CROWD_PROJECT (PROJECT_ID, USER_ID, CATEGORY_ID, TITLE, DESCRIPTION, "
            + "TARGET_AMOUNT, CURRENT_AMOUNT, LIMIT_AMOUNT, MATERIALS_URL, STATUS, DEADLINE, "
            + "PROJECT_CREATE_TIME, PROJECT_UPDATE_TIME) "
            + "VALUES (#{projectId}, #{userId}, #{p.categoryId}, #{p.title}, #{p.description}, "
            + "#{p.targetAmount}, 0, #{p.limitAmount}, #{p.materialsUrl}, 0, #{p.deadline}, "
            + "SYSTIMESTAMP, SYSTIMESTAMP)")
    int insertProject(@Param("projectId") Long projectId,
                      @Param("userId") Long userId,
                      @Param("p") PublishProjectRequest request);

    @Options(statementType = StatementType.CALLABLE)
    @Update("{CALL pkg_project.resubmit_project("
            + "#{id,jdbcType=NUMERIC}, #{userId,jdbcType=NUMERIC}, "
            + "#{p.title,jdbcType=VARCHAR}, #{p.categoryId,jdbcType=NUMERIC}, "
            + "#{p.description,jdbcType=VARCHAR}, #{p.targetAmount,jdbcType=NUMERIC}, "
            + "#{p.limitAmount,jdbcType=NUMERIC}, #{p.deadline,jdbcType=TIMESTAMP}, "
            + "#{p.materialsUrl,jdbcType=VARCHAR})}")
    void resubmitProject(@Param("id") Long id,
                         @Param("userId") Long userId,
                         @Param("p") ResubmitProjectRequest request);

    @Insert("INSERT INTO OPERATION_LOG (LOG_ID, MODULE, BEAR_ID, OPERATION_TYPR, OPERATION_RESULT, OPTERATION_TIME) "
            + "VALUES (SEQ_OPERATION_LOG.NEXTVAL, #{module}, #{bearId}, #{type}, #{result}, SYSTIMESTAMP)")
    int insertOperationLog(@Param("module") String module,
                           @Param("bearId") Long bearId,
                           @Param("type") String type,
                           @Param("result") String result);

    List<MyProjectRow> selectMyProjects(@Param("userId") Long userId);

    MyProjectRow selectMyProjectById(@Param("id") Long id);
}
