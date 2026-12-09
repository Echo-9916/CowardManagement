package com.crowdfunding.project.service;

import com.crowdfunding.project.vo.MyProjectPageVO;

public interface MyProjectService {

    MyProjectPageVO list(Long userId);
}
