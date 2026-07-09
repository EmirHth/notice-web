package com.task.announcementlibrary.service;

import com.task.announcementlibrary.exception.BadRequestException;
import com.task.announcementlibrary.util.ContentHash;
import com.task.announcementlibrary.util.Slugify;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Set;

/**
 * Stores announcement/news images on the local file system. Only the generated
 * file name is persisted in the database; the binary lives under the configured
 * upload directory. Enforces content-type and size constraints and guards
 * against path traversal.
 *
 * <p>Files are <b>content-addressed</b>: the stored name is
 * {@code <title-slug>-<sha256-prefix>.<ext>}. The SHA-256 prefix is derived from
 * the file's bytes, so uploading the very same image (under the same title)
 * resolves to the same name and is de-duplicated instead of written twice. The
 * human-readable slug prefix keeps the name meaningful in the uploads folder and
 * in URLs.
 */
@Service
public class FileStorageService {

    private static final Set<String> ALLOWED_IMAGE_TYPES =
            Set.of("image/png", "image/jpeg", "image/jpg", "image/gif", "image/webp");
    private static final Set<String> ALLOWED_VIDEO_TYPES =
            Set.of("video/mp4", "video/webm", "video/ogg", "video/quicktime");
    private static final long MAX_IMAGE_BYTES = 5 * 1024 * 1024;    // 5 MB
    private static final long MAX_VIDEO_BYTES = 50 * 1024 * 1024;   // 50 MB
    /** Number of hex chars of the SHA-256 digest kept in the file name. */
    private static final int HASH_LENGTH = 12;

    private final Path uploadDir;

    public FileStorageService(@Value("${app.upload.dir:uploads}") String uploadDir) {
        this.uploadDir = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    @PostConstruct
    void init() {
        try {
            Files.createDirectories(uploadDir);
        } catch (IOException e) {
            throw new IllegalStateException("Could not initialize the upload directory.", e);
        }
    }

    /** Backwards-compatible entry point: stores media with no slug hint. */
    public String store(MultipartFile file) {
        return store(file, null);
    }

    /**
     * Validates and stores an uploaded image or video and returns the generated,
     * content-addressed file name ({@code <slug>-<hash>.<ext>}).
     *
     * <p>The bytes are fingerprinted with SHA-256; if a file with the resulting
     * name already exists it is <b>not written again</b> — the same content
     * (under the same slug hint) de-duplicates to the same file. {@code slugHint}
     * is typically the item's title and only shapes the readable prefix; when
     * blank the original file name is used.
     */
    public String store(MultipartFile file, String slugHint) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("The media file must not be empty.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new IllegalStateException("Failed to read the uploaded file.", e);
        }

        String contentType = file.getContentType();
        String ct = contentType == null ? "" : contentType.toLowerCase();
        boolean isImage = ALLOWED_IMAGE_TYPES.contains(ct);
        boolean isVideo = ALLOWED_VIDEO_TYPES.contains(ct);
        if (!isImage && !isVideo) {
            throw new BadRequestException(
                    "Only images (png, jpg, gif, webp) or videos (mp4, webm, ogg, mov) are allowed.");
        }
        long limit = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
        if (bytes.length > limit) {
            throw new BadRequestException(
                    isVideo ? "The video must not exceed 50 MB." : "The image must not exceed 5 MB.");
        }

        // Build a readable, unique, content-addressed name: <slug>-<sha256(12)>.<ext>
        String base = Slugify.slugify(StringUtils.hasText(slugHint) ? slugHint : file.getOriginalFilename());
        if (base.isBlank()) {
            base = isVideo ? "video" : "image";
        }
        String extension = normalizedExtension(file.getOriginalFilename(), isVideo);
        String hash = ContentHash.shortHash(bytes, HASH_LENGTH);
        String fileName = base + "-" + hash + (extension.isEmpty() ? "" : "." + extension);

        Path target = uploadDir.resolve(fileName).normalize();
        if (!target.startsWith(uploadDir)) {
            throw new BadRequestException("Invalid file path.");
        }

        // De-duplicate: identical bytes under the same slug already on disk.
        if (Files.exists(target)) {
            return fileName;
        }
        try {
            Files.write(target, bytes);
        } catch (IOException e) {
            throw new IllegalStateException("Failed to store the uploaded file.", e);
        }
        return fileName;
    }

    private static String normalizedExtension(String originalFilename, boolean isVideo) {
        String ext = StringUtils.getFilenameExtension(originalFilename);
        if (StringUtils.hasText(ext)) {
            return ext.toLowerCase().replaceAll("[^a-z0-9]", "");
        }
        return isVideo ? "mp4" : "jpg";
    }

    public void delete(String fileName) {
        if (!StringUtils.hasText(fileName)) {
            return;
        }
        try {
            Path target = uploadDir.resolve(fileName).normalize();
            if (target.startsWith(uploadDir)) {
                Files.deleteIfExists(target);
            }
        } catch (IOException ignored) {
            // A missing file during cleanup is not fatal.
        }
    }

    public Path getUploadDir() {
        return uploadDir;
    }
}
