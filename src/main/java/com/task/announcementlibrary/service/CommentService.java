package com.task.announcementlibrary.service;

import com.task.announcementlibrary.dto.CommentRequest;
import com.task.announcementlibrary.dto.CommentResponse;
import com.task.announcementlibrary.entity.Comment;
import com.task.announcementlibrary.exception.BadRequestException;
import com.task.announcementlibrary.exception.ResourceNotFoundException;
import com.task.announcementlibrary.repository.CommentRepository;
import com.task.announcementlibrary.repository.NewsRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/**
 * Use cases for reader comments on news items. Validates that the target news
 * item exists before touching the comment store, and enforces that only the
 * author (or an admin) may delete a comment.
 */
@Service
public class CommentService {

    private final CommentRepository commentRepository;
    private final NewsRepository newsRepository;

    public CommentService(CommentRepository commentRepository, NewsRepository newsRepository) {
        this.commentRepository = commentRepository;
        this.newsRepository = newsRepository;
    }

    @Transactional(readOnly = true)
    public List<CommentResponse> list(Long newsId) {
        ensureNewsExists(newsId);
        return commentRepository.findByEventIdOrderByCreatedAtDesc(newsId).stream()
                .map(CommentResponse::from)
                .toList();
    }

    @Transactional
    public CommentResponse add(Long newsId, String author, CommentRequest request) {
        ensureNewsExists(newsId);
        Comment comment = new Comment();
        comment.setEventId(newsId);
        comment.setAuthor(author);
        comment.setText(request.text().trim());
        comment.setCreatedAt(Instant.now());
        return CommentResponse.from(commentRepository.save(comment));
    }

    @Transactional
    public void delete(Long newsId, Long commentId, String requester, boolean isAdmin) {
        Comment comment = commentRepository.findById(commentId)
                .filter(c -> c.getEventId().equals(newsId))
                .orElseThrow(() -> new ResourceNotFoundException("Comment not found with id " + commentId + "."));
        if (!isAdmin && !comment.getAuthor().equals(requester)) {
            throw new BadRequestException("You can only delete your own comment.");
        }
        commentRepository.delete(comment);
    }

    private void ensureNewsExists(Long newsId) {
        if (newsRepository.findById(newsId).isEmpty()) {
            throw new ResourceNotFoundException("News not found with id " + newsId + ".");
        }
    }
}
