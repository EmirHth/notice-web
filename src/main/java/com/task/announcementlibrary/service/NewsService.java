package com.task.announcementlibrary.service;

import com.task.announcementlibrary.dto.EventResponse;
import com.task.announcementlibrary.dto.NewsRequest;
import com.task.announcementlibrary.entity.News;
import com.task.announcementlibrary.exception.ResourceNotFoundException;
import com.task.announcementlibrary.factory.EventFactory;
import com.task.announcementlibrary.repository.NewsRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Application service encapsulating the news use cases (list, read, create,
 * update, delete), including a unique slug and content-addressed image/video
 * uploads. Entities never leave this layer; callers receive DTOs.
 */
@Service
public class NewsService {

    private final NewsRepository repository;
    private final EventFactory eventFactory;
    private final FileStorageService fileStorageService;
    private final SlugService slugService;
    private final MediaCleanup mediaCleanup;

    public NewsService(NewsRepository repository,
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

    /** Resolves a news item by its slug, or by numeric id if the key is a number. */
    @Transactional(readOnly = true)
    public EventResponse getByKey(String key) {
        return repository.findBySlug(key)
                .or(() -> key.matches("\\d+") ? repository.findById(Long.valueOf(key)) : java.util.Optional.empty())
                .map(EventResponse::from)
                .orElseThrow(() -> new ResourceNotFoundException("News item not found: " + key + "."));
    }

    @Transactional
    public EventResponse create(NewsRequest request, MultipartFile image, MultipartFile video) {
        News news = eventFactory.createNews(request);
        news.setSlug(slugService.uniqueSlug(request.title(), null));
        if (isPresent(image)) {
            news.setImage(fileStorageService.store(image, request.title()));
        }
        if (isPresent(video)) {
            news.setVideo(fileStorageService.store(video, request.title()));
        }
        return EventResponse.from(repository.save(news));
    }

    @Transactional
    public EventResponse update(Long id, NewsRequest request, MultipartFile image, MultipartFile video) {
        News news = findOrThrow(id);
        String previousTitle = news.getTitle();
        String previousImage = news.getImage();
        String previousVideo = news.getVideo();

        news.setTitle(request.title());
        news.setContent(request.content());
        news.setValidUntil(request.validUntil());
        news.setLink(request.link());
        news.setLocation(request.location());
        if (news.getSlug() == null || !previousTitle.equals(request.title())) {
            news.setSlug(slugService.uniqueSlug(request.title(), id));
        }

        boolean imageReplaced = false;
        if (isPresent(image)) {
            news.setImage(fileStorageService.store(image, request.title()));
            imageReplaced = true;
        }
        boolean videoReplaced = false;
        if (isPresent(video)) {
            news.setVideo(fileStorageService.store(video, request.title()));
            videoReplaced = true;
        }

        EventResponse saved = EventResponse.from(repository.save(news));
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
        News news = findOrThrow(id);
        String image = news.getImage();
        String video = news.getVideo();
        repository.delete(news);
        mediaCleanup.releaseImage(image);
        mediaCleanup.releaseVideo(video);
    }

    private boolean isPresent(MultipartFile file) {
        return file != null && !file.isEmpty();
    }

    private News findOrThrow(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("News item not found with id " + id + "."));
    }
}
