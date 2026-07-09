package com.task.announcementlibrary.service;

import com.task.announcementlibrary.dto.AnnouncementRequest;
import com.task.announcementlibrary.dto.EventResponse;
import com.task.announcementlibrary.entity.Announcement;
import com.task.announcementlibrary.exception.ResourceNotFoundException;
import com.task.announcementlibrary.factory.EventFactory;
import com.task.announcementlibrary.repository.AnnouncementRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Application service encapsulating the announcement use cases, including a
 * unique slug and content-addressed image/video uploads with orphan-safe
 * cleanup.
 */
@Service
public class AnnouncementService {

    private final AnnouncementRepository repository;
    private final EventFactory eventFactory;
    private final FileStorageService fileStorageService;
    private final SlugService slugService;
    private final MediaCleanup mediaCleanup;

    public AnnouncementService(AnnouncementRepository repository,
                               EventFactory eventFactory,
                               FileStorageService fileStorageService,
                               SlugService slugService,
                               MediaCleanup mediaCleanup) {
        this.repository = repository;
        this.eventFactory = eventFactory;
        this.fileStorageService = fileStorageService;
        this.slugService = slugService;
        this.mediaCleanup = mediaCleanup;
    }

    @Transactional(readOnly = true)
    public List<EventResponse> getAll() {
        return repository.findAll().stream().map(EventResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public EventResponse getById(Long id) {
        return EventResponse.from(findOrThrow(id));
    }

    @Transactional
    public EventResponse create(AnnouncementRequest request, MultipartFile image, MultipartFile video) {
        String imageFileName = isPresent(image) ? fileStorageService.store(image, request.title()) : null;
        Announcement announcement = eventFactory.createAnnouncement(request, imageFileName);
        announcement.setSlug(slugService.uniqueSlug(request.title(), null));
        if (isPresent(video)) {
            announcement.setVideo(fileStorageService.store(video, request.title()));
        }
        return EventResponse.from(repository.save(announcement));
    }

    @Transactional
    public EventResponse update(Long id, AnnouncementRequest request, MultipartFile image, MultipartFile video) {
        Announcement announcement = findOrThrow(id);
        String previousTitle = announcement.getTitle();
        String previousImage = announcement.getImage();
        String previousVideo = announcement.getVideo();

        announcement.setTitle(request.title());
        announcement.setContent(request.content());
        announcement.setValidUntil(request.validUntil());
        announcement.setLocation(request.location());
        if (announcement.getSlug() == null || !previousTitle.equals(request.title())) {
            announcement.setSlug(slugService.uniqueSlug(request.title(), id));
        }

        boolean imageReplaced = false;
        if (isPresent(image)) {
            announcement.setImage(fileStorageService.store(image, request.title()));
            imageReplaced = true;
        }
        boolean videoReplaced = false;
        if (isPresent(video)) {
            announcement.setVideo(fileStorageService.store(video, request.title()));
            videoReplaced = true;
        }

        EventResponse saved = EventResponse.from(repository.save(announcement));
        if (imageReplaced) {
            mediaCleanup.releaseImage(previousImage);
        }
        if (videoReplaced) {
            mediaCleanup.releaseVideo(previousVideo);
        }
        return saved;
    }

    @Transactional
    public void delete(Long id) {
        Announcement announcement = findOrThrow(id);
        String image = announcement.getImage();
        String video = announcement.getVideo();
        repository.delete(announcement);
        mediaCleanup.releaseImage(image);
        mediaCleanup.releaseVideo(video);
    }

    private boolean isPresent(MultipartFile file) {
        return file != null && !file.isEmpty();
    }

    private Announcement findOrThrow(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Announcement not found with id " + id + "."));
    }
}
