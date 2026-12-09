package com.crowdfunding.upload;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.crowdfunding.common.ApiResponse;
import com.crowdfunding.common.BusinessException;
import com.crowdfunding.common.SessionUtils;

import jakarta.servlet.http.HttpSession;
import lombok.Builder;
import lombok.Data;

@RestController
@RequestMapping("/api/uploads")
public class UploadController {

    private static final Set<String> ALLOWED = Set.of(
            "jpg", "jpeg", "png", "gif", "pdf", "doc", "docx", "ppt", "pptx", "mp3", "mp4", "mov");

    @Value("${app.upload-dir:uploads}")
    private String uploadDir;

    @PostMapping
    public ApiResponse<UploadVO> upload(@RequestParam("file") MultipartFile file, HttpSession session)
            throws IOException {
        SessionUtils.requireUserId(session);
        if (file == null || file.isEmpty()) {
            throw new BusinessException(400, "请选择要上传的文件");
        }

        String original = file.getOriginalFilename() == null ? "file" : file.getOriginalFilename();
        original = Paths.get(original).getFileName().toString();
        String ext = extensionOf(original);
        if (!ALLOWED.contains(ext)) {
            throw new BusinessException(400, "不支持的文件类型");
        }

        Path dir = Paths.get(uploadDir).toAbsolutePath().normalize();
        Files.createDirectories(dir);
        String stored = UUID.randomUUID() + "." + ext;
        Path target = dir.resolve(stored);
        try (var input = file.getInputStream()) {
            Files.copy(input, target);
        }

        return ApiResponse.ok(UploadVO.builder()
                .url("/uploads/" + stored)
                .name(original)
                .size(formatSize(file.getSize()))
                .build());
    }

    private String extensionOf(String filename) {
        int dot = filename.lastIndexOf('.');
        return dot < 0 ? "" : filename.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    private String formatSize(long bytes) {
        if (bytes >= 1024 * 1024) {
            return String.format(Locale.ROOT, "%.1f MB", bytes / 1024.0 / 1024.0);
        }
        return Math.max(1, Math.round(bytes / 1024.0)) + " KB";
    }

    @Data
    @Builder
    public static class UploadVO {
        private String url;
        private String name;
        private String size;
    }
}
