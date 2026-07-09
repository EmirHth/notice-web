package com.task.announcementlibrary.service;

import com.task.announcementlibrary.repository.AnnouncementRepository;
import com.task.announcementlibrary.repository.NewsRepository;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

/**
 * Deletes an uploaded media file only when it is no longer referenced by any
 * event. Because {@link FileStorageService} is content-addressed, two items can
 * legitimately point at the very same file; deleting one must not remove media
 * still used by the other. External URLs (seeded http links) are never touched.
 *
 * <p>Callers must invoke these methods <b>after</b> the owning row has been
 * updated/deleted, so the reference count reflects the new state.
 */
@Service
public class MediaCleanup {

    private final NewsRepository newsRepository;
    private final AnnouncementRepository announcementRepository;
    private final FileStorageService fileStorageService;

    public MediaCleanup(NewsRepository newsRepository,
                        AnnouncementRepository announcementRepository,
                        FileStorageService fileStorageService) {
        this.newsRepository = newsRepository;
        this.announcementRepository = announcementRepository;
        this.fileStorageService = fileStorageService;
    }

    /** Remove the image file if no remaining news/announcement references it. */
    public void releaseImage(String fileName) {
        if (!isLocalFile(fileName)) {
            return;
        }
        long refs = newsRepository.countByImage(fileName) + announcementRepository.countByImage(fileName);
        if (refs == 0) {
            fileStorageService.delete(fileName);
        }
    }

    /** Remove the video file if no remaining news/announcement references it. */
    public void releaseVideo(String fileName) {
        if (!isLocalFile(fileName)) {
            return;
        }
        long refs = newsRepository.countByVideo(fileName) + announcementRepository.countByVideo(fileName);
        if (refs == 0) {
            fileStorageService.delete(fileName);
        }
    }

    private boolean isLocalFile(String value) {
        return StringUtils.hasText(value) && !value.regionMatches(true, 0, "http", 0, 4);
    }
}
