package com.crowdfunding.health;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class HealthVO {

    private String db;

    private long projectCount;

    private String serverTime;
}
