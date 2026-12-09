package com.crowdfunding.admin.category.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import com.crowdfunding.admin.category.dto.AdminCategoryQuery;
import com.crowdfunding.admin.category.dto.AdminCategoryRow;

@Mapper
public interface AdminCategoryMapper {

    List<AdminCategoryRow> selectCategories(@Param("q") AdminCategoryQuery query);

    AdminCategoryRow selectById(@Param("id") Long id);

    @Select("SELECT COUNT(*) FROM PROJECT_CATEGORY WHERE CATEGORY_NAME = #{name} "
            + "AND (#{excludeId,jdbcType=NUMERIC} IS NULL OR CATEGORY_ID != #{excludeId,jdbcType=NUMERIC})")
    long countByName(@Param("name") String name, @Param("excludeId") Long excludeId);

    @Select("SELECT SEQ_CATEGORY.NEXTVAL FROM DUAL")
    Long nextCategoryId();

    @Insert("INSERT INTO PROJECT_CATEGORY (CATEGORY_ID, CATEGORY_NAME, CREATE_TIME, UPDATE_TIME) "
            + "VALUES (#{id}, #{name}, SYSTIMESTAMP, SYSTIMESTAMP)")
    int insertCategory(@Param("id") Long id, @Param("name") String name);

    @Update("UPDATE PROJECT_CATEGORY SET CATEGORY_NAME = #{name}, UPDATE_TIME = SYSTIMESTAMP "
            + "WHERE CATEGORY_ID = #{id}")
    int updateCategory(@Param("id") Long id, @Param("name") String name);

    @Update("DELETE FROM PROJECT_CATEGORY WHERE CATEGORY_ID = #{id}")
    int deleteCategory(@Param("id") Long id);

    @Insert("INSERT INTO OPERATION_LOG (LOG_ID, MODULE, OPERATION_TYPR, OPERATION_RESULT, OPTERATION_TIME) "
            + "VALUES (SEQ_OPERATION_LOG.NEXTVAL, '分类管理', #{type}, #{result}, SYSTIMESTAMP)")
    int insertOperationLog(@Param("type") String type, @Param("result") String result);
}
