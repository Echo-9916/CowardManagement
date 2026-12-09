package com.crowdfunding.project.service;

import com.crowdfunding.common.PageResult;
import com.crowdfunding.project.dto.ProjectQuery;
import com.crowdfunding.project.dto.PublishProjectRequest;
import com.crowdfunding.project.dto.ResubmitProjectRequest;
import com.crowdfunding.project.vo.ProjectCardVO;
import com.crowdfunding.project.vo.ProjectDetailVO;
import com.crowdfunding.project.vo.ProjectStatusVO;

public interface ProjectService {

    PageResult<ProjectCardVO> list(ProjectQuery query);

    ProjectDetailVO getById(Long id);

    ProjectStatusVO publish(PublishProjectRequest request, Long userId);

    ProjectStatusVO resubmit(Long projectId, ResubmitProjectRequest request, Long userId);
}
