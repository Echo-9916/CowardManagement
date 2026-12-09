package com.crowdfunding.project;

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
class ProjectControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void listReturnsOnlyPublishedProjects() throws Exception {
        mockMvc.perform(get("/api/projects"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.total").value(28))
                .andExpect(jsonPath("$.data.list.length()").value(12))
                .andExpect(jsonPath("$.data.list[0].title").isString())
                .andExpect(jsonPath("$.data.list[0].coverUrl").isString());
    }

    @Test
    void filterByCategory() throws Exception {
        mockMvc.perform(get("/api/projects").param("categoryId", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.total").value(6))
                .andExpect(jsonPath("$.data.list[0].categoryId").value(1));
    }

    @Test
    void searchByKeyword() throws Exception {
        mockMvc.perform(get("/api/projects").param("keyword", "青禾"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.total").value(1))
                .andExpect(jsonPath("$.data.list[0].title").value("青禾智能温室控制终端"));
    }

    @Test
    void sortByAmount() throws Exception {
        mockMvc.perform(get("/api/projects").param("sort", "amount"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.list[0].title").value("城市共享厨房"));
    }

    @Test
    void pagination() throws Exception {
        mockMvc.perform(get("/api/projects")
                        .param("pageNum", "3")
                        .param("pageSize", "4"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.total").value(28))
                .andExpect(jsonPath("$.data.list.length()").value(4));
    }

    @Test
    void filterByMinSuccessRate() throws Exception {
        mockMvc.perform(get("/api/projects").param("minSuccessRate", "100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.total").value(8));
    }

    @Test
    void filterByMaxSuccessRate() throws Exception {
        mockMvc.perform(get("/api/projects").param("maxSuccessRate", "50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.total").value(9));
    }

    @Test
    void filterByCreatedWithinDays() throws Exception {
        mockMvc.perform(get("/api/projects").param("createdWithinDays", "30"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.total").value(2));
    }

    @Test
    void detailReturnsProjectWithMaterials() throws Exception {
        mockMvc.perform(get("/api/projects/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.title").value("青禾智能温室控制终端"))
                .andExpect(jsonPath("$.data.creatorName").value("青禾农业科技"))
                .andExpect(jsonPath("$.data.limitAmount").value(5000.00))
                .andExpect(jsonPath("$.data.materials.images.length()").value(3))
                .andExpect(jsonPath("$.data.materials.videos[0].name").value("项目宣传片.mp4"))
                .andExpect(jsonPath("$.data.materials.docs.length()").value(3));
    }

    @Test
    void detailReturns404ForUnknownProject() throws Exception {
        mockMvc.perform(get("/api/projects/9999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value(404));
    }

    @Test
    void detailReturns404ForUnpublishedProject() throws Exception {
        mockMvc.perform(get("/api/projects/10"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value(404));
    }
}
