package com.task.announcementlibrary.dto;

import com.task.announcementlibrary.entity.Comment;

import java.time.Instant;

/**
 * Read-only representation of a comment returned to the client.
 */
public record CommentResponse(
        Long id,
        String author,
        String text,
        Instant createdAt
) {
    public static CommentResponse from(Comment comment) {
        return new CommentResponse(
                comment.getId(),
                comment.getAuthor(),
                comment.getText(),
                comment.getCreatedAt()
        );
    }
}
