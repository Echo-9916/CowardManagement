package com.crowdfunding.contract;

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
class ContractControllerTest {

    @Autowired
    private MockMvc mockMvc;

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
    void listReturnsUserContracts() throws Exception {
        MockHttpSession session = login("lin@backer.com", "123456");

        mockMvc.perform(get("/api/contracts").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.total").value(21))
                .andExpect(jsonPath("$.data.summary.contractCount").value(21))
                .andExpect(jsonPath("$.data.summary.totalAmount").value(41204.00))
                .andExpect(jsonPath("$.data.list.length()").value(10))
                .andExpect(jsonPath("$.data.list[0].contractNo").isString());
    }

    @Test
    void detailReturnsSeedContract() throws Exception {
        MockHttpSession session = login("lin@backer.com", "123456");

        mockMvc.perform(get("/api/contracts/2").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.contractNo").value("CF-20261201-0001"))
                .andExpect(jsonPath("$.data.investorName").value("林知远"))
                .andExpect(jsonPath("$.data.creatorName").value("星图教育科技"))
                .andExpect(jsonPath("$.data.amountUpper").value("伍仟元整"));
    }

    @Test
    void signCreatesContractAndUpdatesProject() throws Exception {
        MockHttpSession session = login("lin@backer.com", "123456");

        mockMvc.perform(post("/api/contracts/sign")
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"projectId":1,"supportAmount":1000.00}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value(201))
                .andExpect(jsonPath("$.data.projectId").value(1))
                .andExpect(jsonPath("$.data.amountUpper").value("壹仟元整"))
                .andExpect(jsonPath("$.data.contractNo").isString());

        mockMvc.perform(get("/api/contracts").session(session))
                .andExpect(jsonPath("$.data.total").value(22));

        mockMvc.perform(get("/api/projects/1"))
                .andExpect(jsonPath("$.data.intentAmount").value(217500.00));
    }

    @Test
    void signOverLimitReturns400() throws Exception {
        MockHttpSession session = login("lin@backer.com", "123456");

        mockMvc.perform(post("/api/contracts/sign")
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"projectId":1,"supportAmount":6000.00}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(400));
    }

    @Test
    void signWithoutSessionReturns401() throws Exception {
        mockMvc.perform(post("/api/contracts/sign")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"projectId":1,"supportAmount":1000.00}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value(401));
    }

    @Test
    void detailRejectsOtherUser() throws Exception {
        String email = "other" + System.nanoTime() + "@example.com";
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"其他用户","email":"%s","password":"123456","verifyCode":"123456"}
                                """.formatted(email)))
                .andExpect(status().isCreated());

        MockHttpSession session = login(email, "123456");

        mockMvc.perform(get("/api/contracts/2").session(session))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(403));
    }
}
