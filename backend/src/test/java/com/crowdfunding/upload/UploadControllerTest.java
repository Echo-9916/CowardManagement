package com.crowdfunding.upload;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
class UploadControllerTest {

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
    void uploadStoresAllowedFile() throws Exception {
        MockHttpSession session = login();
        MockMultipartFile file = new MockMultipartFile(
                "file", "plan.pdf", "application/pdf", "hello".getBytes());

        MvcResult result = mockMvc.perform(multipart("/api/uploads").file(file).session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.url").value(org.hamcrest.Matchers.startsWith("/uploads/")))
                .andReturn();

        String body = result.getResponse().getContentAsString();
        String url = body.substring(body.indexOf("/uploads/"), body.indexOf(".pdf") + 4);
        Path stored = Paths.get("uploads", url.substring("/uploads/".length()));
        assertTrue(Files.exists(stored));
        Files.deleteIfExists(stored);
    }

    @Test
    void uploadRejectsUnsupportedExtension() throws Exception {
        MockHttpSession session = login();
        MockMultipartFile file = new MockMultipartFile(
                "file", "virus.exe", "application/octet-stream", "x".getBytes());

        mockMvc.perform(multipart("/api/uploads").file(file).session(session))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(400));
    }

    @Test
    void uploadRequiresLogin() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file", "plan.pdf", "application/pdf", "hello".getBytes());

        mockMvc.perform(multipart("/api/uploads").file(file))
                .andExpect(status().isUnauthorized());
    }
}
