package com.crowdfunding.project;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
class MyProjectControllerTest {

    @Autowired
    private MockMvc mockMvc;

    private MockHttpSession login() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"lin@backer.com","password":"123456"}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }

    @Test
    void listReturnsRejectedDemoProject() throws Exception {
        MockHttpSession session = login();

        mockMvc.perform(get("/api/my/projects").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.total").value(5))
                .andExpect(jsonPath("$.data.list.length()").value(5))
                .andExpect(jsonPath("$.data.list[0].projectId").value(11))
                .andExpect(jsonPath("$.data.list[0].status").value(4))
                .andExpect(jsonPath("$.data.list[0].rejectReason").isString())
                .andExpect(jsonPath("$.data.list[0].materialsUrl").isString());
    }

    @Test
    void publishCreatesPendingProject() throws Exception {
        MockHttpSession session = login();

        mockMvc.perform(post("/api/projects")
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title":"校园二手书循环计划",
                                  "categoryId":5,
                                  "description":"校内每年毕业季会产生约 2 万册闲置教材，我们希望建立循环借阅与低价转让机制，让教材在校园内持续流转。",
                                  "targetAmount":60000.00,
                                  "limitAmount":600.00,
                                  "deadline":"2027-03-10 23:59:59",
                                  "materialsUrl":"IMG|./assets/images/project-01.jpg"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value(201))
                .andExpect(jsonPath("$.data.status").value(0))
                .andExpect(jsonPath("$.data.projectId").isNumber());

        mockMvc.perform(get("/api/my/projects").session(session))
                .andExpect(jsonPath("$.data.total").value(6));
    }

    @Test
    void publishRejectsLimitAboveTarget() throws Exception {
        MockHttpSession session = login();

        mockMvc.perform(post("/api/projects")
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title":"测试项目",
                                  "categoryId":5,
                                  "description":"这是一个用于验证限额校验的测试项目介绍，长度超过二十个字。",
                                  "targetAmount":60000.00,
                                  "limitAmount":70000.00,
                                  "deadline":"2027-03-10 23:59:59",
                                  "materialsUrl":"IMG|./assets/images/project-01.jpg"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(400));
    }

    @Test
    void resubmitMovesRejectedProjectToPending() throws Exception {
        MockHttpSession session = login();

        mockMvc.perform(post("/api/projects/11/resubmit")
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title":"AI 智能错题本（已补齐材料）",
                                  "materialsUrl":"IMG|./assets/images/project-01.jpg"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value(0));

        mockMvc.perform(get("/api/my/projects").session(session))
                .andExpect(jsonPath("$.data.list[0].status").value(0))
                .andExpect(jsonPath("$.data.list[0].rejectReason").doesNotExist());
    }

    @Test
    void publishWithoutSessionReturns401() throws Exception {
        mockMvc.perform(post("/api/projects")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title":"测试项目",
                                  "categoryId":5,
                                  "description":"这是一个用于验证未登录拦截的测试项目介绍，长度超过二十个字。",
                                  "targetAmount":60000.00,
                                  "limitAmount":600.00,
                                  "deadline":"2027-03-10 23:59:59",
                                  "materialsUrl":"IMG|./assets/images/project-01.jpg"
                                }
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value(401));
    }
}
