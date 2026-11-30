package com.tripora.complaint;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

/**
 * Stores complaint evidence images on local disk under
 * {@code uploads/complaints/} with random UUID names. Only images up to
 * 5&nbsp;MB each are accepted. A production deployment should move this to
 * object storage (e.g. S3) — the service boundary stays the same.
 */
@Service
public class FileStorageService {

    public static final long MAX_FILE_SIZE_BYTES = 5L * 1024 * 1024;

    private static final Set<String> ALLOWED_TYPES = Set.of(
            "image/jpeg", "image/png", "image/webp");

    private final Path root;

    public FileStorageService(
            @Value("${tripora.uploads.complaints:uploads/complaints}") String uploadDir) {
        this.root = Path.of(uploadDir);
    }

    /**
     * Validates and stores the given images, returning their relative paths.
     *
     * @throws ResponseStatusException 400 when a file is not an allowed image
     *                                 or exceeds 5 MB
     */
    public List<String> storeImages(List<MultipartFile> images) {
        if (images == null || images.isEmpty()) {
            return List.of();
        }
        if (images.size() > 5) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "At most 5 images can be attached to a complaint");
        }
        List<String> stored = new ArrayList<>();
        try {
            Files.createDirectories(root);
            for (MultipartFile file : images) {
                if (file == null || file.isEmpty()) {
                    continue;
                }
                validate(file);
                String extension = extensionOf(file.getOriginalFilename(),
                        file.getContentType());
                String name = UUID.randomUUID() + extension;
                Path target = root.resolve(name);
                Files.copy(file.getInputStream(), target,
                        StandardCopyOption.REPLACE_EXISTING);
                stored.add("uploads/complaints/" + name);
            }
        } catch (ResponseStatusException e) {
            throw e;
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Could not store uploaded image");
        }
        return stored;
    }

    private void validate(MultipartFile file) {
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_TYPES.contains(contentType.toLowerCase())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Only JPEG, PNG and WebP images are allowed (rejected: "
                            + contentType + ")");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Each image must be at most 5 MB");
        }
    }

    private String extensionOf(String originalFilename, String contentType) {
        if (originalFilename != null) {
            int dot = originalFilename.lastIndexOf('.');
            if (dot >= 0 && dot < originalFilename.length() - 1) {
                String ext = originalFilename.substring(dot).toLowerCase();
                if (ext.matches("\\.(jpg|jpeg|png|webp)")) {
                    return ext;
                }
            }
        }
        return switch (contentType) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> ".jpg";
        };
    }
}
