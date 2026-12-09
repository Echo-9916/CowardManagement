package com.crowdfunding.health;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

import org.springframework.stereotype.Service;

@Service
public class HealthService {

    private static final DateTimeFormatter FORMATTER =
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final HealthMapper healthMapper;

    public HealthService(HealthMapper healthMapper) {
        this.healthMapper = healthMapper;
    }

    public HealthVO check() {
        long projectCount = healthMapper.countProjects();
        return HealthVO.builder()
                .db("UP")
                .projectCount(projectCount)
                .serverTime(LocalDateTime.now().format(FORMATTER))
                .build();
    }
}
