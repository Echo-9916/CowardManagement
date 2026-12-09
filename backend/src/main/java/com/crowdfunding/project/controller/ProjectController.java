package com.crowdfunding.project.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.crowdfunding.common.ApiResponse;
import com.crowdfunding.common.PageResult;
import com.crowdfunding.common.SessionUtils;
import com.crowdfunding.project.dto.ProjectQuery;
import com.crowdfunding.project.dto.PublishProjectRequest;
import com.crowdfunding.project.dto.ResubmitProjectRequest;
import com.crowdfunding.project.service.ProjectService;
import com.crowdfunding.project.vo.ProjectCardVO;
import com.crowdfunding.project.vo.ProjectDetailVO;
import com.crowdfunding.project.vo.ProjectStatusVO;

import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/projects")
@RequiredArgsConstructor
public class ProjectController {

    private final ProjectService projectService;

    @GetMapping
    public ApiResponse<PageResult<ProjectCardVO>> list(@ModelAttribute ProjectQuery query) {
        return ApiResponse.ok(projectService.list(query));
    }

    @GetMapping("/{id}")
    public ApiResponse<ProjectDetailVO> detail(@PathVariable Long id) {
        return ApiResponse.ok(projectService.getById(id));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ProjectStatusVO>> publish(
            @Valid @RequestBody PublishProjectRequest request, HttpSession session) {
        Long userId = SessionUtils.requireUserId(session);
        ProjectStatusVO data = projectService.publish(request, userId);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.of(201, "项目已提交，等待审核", data));
    }

    @PostMapping("/{id}/resubmit")
    public ApiResponse<ProjectStatusVO> resubmit(@PathVariable Long id,
                                                 @RequestBody ResubmitProjectRequest request,
                                                 HttpSession session) {
        Long userId = SessionUtils.requireUserId(session);
        ProjectStatusVO data = projectService.resubmit(id, request, userId);
        return ApiResponse.of(200, "已重新提交，等待审核", data);
    }
}
