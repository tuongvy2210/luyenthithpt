package com.dolthpt.service;

import com.dolthpt.exception.AppException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final String AVATAR_PREFIX = "/uploads/avatars/";
    private static final Map<String, String> ALLOWED_TYPES = Map.of(
            "image/jpeg", ".jpg",
            "image/png", ".png",
            "image/webp", ".webp");

    private final Path avatarDir;

    public FileStorageService(@Value("${app.upload.dir}") String uploadDir) throws IOException {
        this.avatarDir = Paths.get(uploadDir, "avatars").toAbsolutePath().normalize();
        Files.createDirectories(avatarDir);
    }

    /** Luu anh va tra ve URL tuong doi, vd: /uploads/avatars/abc.jpg */
    public String storeAvatar(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Vui lòng chọn ảnh");
        }
        String ext = ALLOWED_TYPES.get(file.getContentType());
        if (ext == null) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP");
        }

        String filename = UUID.randomUUID() + ext;
        try (InputStream in = file.getInputStream()) {
            Files.copy(in, avatarDir.resolve(filename), StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new AppException(HttpStatus.INTERNAL_SERVER_ERROR, "Không thể lưu ảnh");
        }
        return AVATAR_PREFIX + filename;
    }

    public void delete(String url) {
        if (url == null || !url.startsWith(AVATAR_PREFIX)) {
            return;
        }
        Path target = avatarDir.resolve(url.substring(AVATAR_PREFIX.length())).normalize();
        if (!target.startsWith(avatarDir)) {
            return;
        }
        try {
            Files.deleteIfExists(target);
        } catch (IOException ignored) {
            // Khong xoa duoc anh cu thi bo qua
        }
    }
}
