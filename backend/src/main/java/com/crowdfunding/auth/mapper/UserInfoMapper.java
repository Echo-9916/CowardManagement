package com.crowdfunding.auth.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.crowdfunding.auth.entity.UserInfo;

@Mapper
public interface UserInfoMapper extends BaseMapper<UserInfo> {

    @Select("SELECT SEQ_USER_INFO.NEXTVAL FROM DUAL")
    Long nextUserId();

    @Update("UPDATE USER_INFO SET PASSWORD = #{password} WHERE USER_ID = #{userId}")
    int updatePassword(@Param("userId") Long userId, @Param("password") String password);
}
