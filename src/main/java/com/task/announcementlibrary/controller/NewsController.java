package com.task.announcementlibrary.controller;

import com.task.announcementlibrary.dto.EventResponse;
import com.task.announcementlibrary.dto.NewsRequest;
import com.task.announcementlibrary.exception.BadRequestException;
import com.task.announcementlibrary.service.NewsService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;

/**
 * REST endpoints for news items. Writes accept {@code multipart/form-data} so an
 * optional cover image and/or video can be uploaded alongside the text fields.
 * Reads require an authenticated session; writes are restricted to the ADMIN role.
 */
@RestController
@RequestMapping("/api/news")
public class NewsController {

    private final NewsService service;

    public NewsController(NewsService service) {
        this.service = service;
    }

    @GetMapping
    public List<EventResponse> getAll() {
        return service.getAll();
    }

    @GetMapping("/{id}")
    public EventResponse getById(@PathVariable Long id) {
        return service.getById(id);
    }

    /** Resolve by slug (e.g. {@code /api/news/by/tokyo-climate-plan}) or numeric id. */
    @GetMapping("/by/{key}")
    public EventResponse getByKey(@PathVariable String key) {
        return service.getByKey(key);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<EventResponse> create(
            @RequestParam String title,
            @RequestParam(required = false) String content,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate validUntil,
            @RequestParam(required = false) String link,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) MultipartFile image,
            @RequestParam(required = false) MultipartFile video) {

        NewsRequest request = buildRequest(title, content, validUntil, link, location);
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request, image, video));
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public EventResponse update(
            @PathVariable Long id,
            @RequestParam String title,
            @RequestParam(required = false) String content,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate validUntil,
            @RequestParam(required = false) String link,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) MultipartFile image,
            @RequestParam(required = false) MultipartFile video) {

        NewsRequest request = buildRequest(title, content, validUntil, link, location);
        return service.update(id, request, image, video);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    private NewsRequest buildRequest(String title, String content, LocalDate validUntil, String link, String location) {
        if (!StringUtils.hasText(title)) {
            throw new BadRequestException("Title is required.");
        }
        return new NewsRequest(title, content, validUntil, link, location);
    }
}
