package com.task.announcementlibrary.controller;

import com.task.announcementlibrary.dto.CommentRequest;
import com.task.announcementlibrary.dto.CommentResponse;
import com.task.announcementlibrary.service.CommentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Reader comments for a news item. Any authenticated member may read and post;
 * a comment may be removed by its author or by an admin.
 */
@RestController
@RequestMapping("/api/news/{newsId}/comments")
public class CommentController {

    private final CommentService service;

    public CommentController(CommentService service) {
        this.service = service;
    }

    @GetMapping
    public List<CommentResponse> list(@PathVariable Long newsId) {
        return service.list(newsId);
    }

    @PostMapping
    public ResponseEntity<CommentResponse> add(@PathVariable Long newsId,
                                               @Valid @RequestBody CommentRequest request,
                                               Authentication authentication) {
        CommentResponse created = service.add(newsId, authentication.getName(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @DeleteMapping("/{commentId}")
    public ResponseEntity<Void> delete(@PathVariable Long newsId,
                                       @PathVariable Long commentId,
                                       Authentication authentication) {
        boolean isAdmin = authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch("ROLE_ADMIN"::equals);
        service.delete(newsId, commentId, authentication.getName(), isAdmin);
        return ResponseEntity.noContent().build();
    }
}
