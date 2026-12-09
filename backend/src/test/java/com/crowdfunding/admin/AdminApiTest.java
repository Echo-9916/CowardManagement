package com.crowdfunding.admin;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AdminApiTest {

    @Autowired
    private MockMvc mockMvc;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private MockHttpSession login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s"}
                                """.formatted(email, password)))
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }

    @Test
    void workbenchReturnsKpiQueueLogsAndTrend() throws Exception {
        MockHttpSession admin = login("zhoumin@admin.com", "123456");

        mockMvc.perform(get("/api/admin/workbench/overview").session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.kpi.pendingCount").value(3))
                .andExpect(jsonPath("$.data.queue.length()").value(3))
                .andExpect(jsonPath("$.data.recentLogs.length()").value(5))
                .andExpect(jsonPath("$.data.trend.7.labels.length()").value(7))
                .andExpect(jsonPath("$.data.trend.30.labels.length()").value(30))
                .andExpect(jsonPath("$.data.trend.90.labels.length()").value(90));
    }

    @Test
    void projectListAndDetailWork() throws Exception {
        MockHttpSession admin = login("zhoumin@admin.com", "123456");

        mockMvc.perform(get("/api/admin/projects").param("status", "0").session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.total").value(3))
                .andExpect(jsonPath("$.data.list.length()").value(3));

        mockMvc.perform(get("/api/admin/projects/10").session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.title").value("校园二手书循环计划"))
                .andExpect(jsonPath("$.data.status").value(0))
                .andExpect(jsonPath("$.data.checks.length()").value(5))
                .andExpect(jsonPath("$.data.history[0].action").value("提交审核"));
    }

    @Test
    void auditApproveAndValidateReject() throws Exception {
        MockHttpSession admin = login("zhoumin@admin.com", "123456");

        mockMvc.perform(post("/api/admin/projects/10/audit")
                        .session(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"action":"APPROVE","rejectReason":""}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value(1));

        mockMvc.perform(post("/api/admin/projects/31/audit")
                        .session(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"action":"REJECT","rejectReason":""}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(400));

        mockMvc.perform(post("/api/admin/projects/1/audit")
                        .session(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"action":"APPROVE","rejectReason":""}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void categoryCrudAndGuards() throws Exception {
        MockHttpSession admin = login("zhoumin@admin.com", "123456");

        mockMvc.perform(get("/api/admin/categories").session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.total").value(6));

        MvcResult created = mockMvc.perform(post("/api/admin/categories")
                        .session(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"categoryName":"教育"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(201))
                .andReturn();
        JsonNode createdJson = objectMapper.readTree(created.getResponse().getContentAsString());
        long id = createdJson.path("data").path("categoryId").asLong();

        mockMvc.perform(put("/api/admin/categories/" + id)
                        .session(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"categoryName":"教育科技"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.categoryName").value("教育科技"));

        mockMvc.perform(delete("/api/admin/categories/" + id).session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(204));

        mockMvc.perform(put("/api/admin/categories/1")
                        .session(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"categoryName":"数码"}
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(delete("/api/admin/categories/1").session(admin))
                .andExpect(status().isBadRequest());
    }

    @Test
    void statsAndLogsWork() throws Exception {
        MockHttpSession admin = login("zhoumin@admin.com", "123456");

        mockMvc.perform(get("/api/admin/stats/summary").param("range", "6").session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.range").value(6))
                .andExpect(jsonPath("$.data.statusDistribution.length()").value(5))
                .andExpect(jsonPath("$.data.byCategory.length()").value(6))
                .andExpect(jsonPath("$.data.targetBuckets.length()").value(5))
                .andExpect(jsonPath("$.data.rateBuckets.length()").value(6));

        mockMvc.perform(get("/api/admin/logs").session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.total").value(20))
                .andExpect(jsonPath("$.data.list.length()").value(10))
                .andExpect(jsonPath("$.data.list[0].outcome").isString());
    }

    @Test
    void adminEndpointsRejectGuestsAndNormalUsers() throws Exception {
        mockMvc.perform(get("/api/admin/projects"))
                .andExpect(status().isUnauthorized());

        MockHttpSession user = login("lin@backer.com", "123456");
        mockMvc.perform(get("/api/admin/projects").session(user))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(403));
    }
}
