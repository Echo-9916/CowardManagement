package com.crowdfunding.stats;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class StatsControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void summaryReturnsOverviewAndProjectLists() throws Exception {
        mockMvc.perform(get("/api/stats/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.overview.totalProjects").value(28))
                .andExpect(jsonPath("$.data.overview.totalIntentAmount").value(4220100.00))
                .andExpect(jsonPath("$.data.byCategory.length()").value(6))
                .andExpect(jsonPath("$.data.ranking.length()").value(5))
                .andExpect(jsonPath("$.data.scatter.length()").value(28));
    }

    @Test
    void filterByCategory() throws Exception {
        mockMvc.perform(get("/api/stats/summary").param("categoryId", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.overview.totalProjects").value(6));
    }

    @Test
    void filterByMinSuccessRate() throws Exception {
        mockMvc.perform(get("/api/stats/summary").param("minSuccessRate", "100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.overview.totalProjects").value(8));
    }

    @Test
    void filterByStartTime() throws Exception {
        mockMvc.perform(get("/api/stats/summary").param("startTime", "2026-11-01 00:00:00"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.overview.totalProjects").value(4));
    }
}
