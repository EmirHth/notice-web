package com.task.announcementlibrary.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Inbound payload for posting a comment on a news item.
 */
public record CommentRequest(
        @NotBlank(message = "Comment must not be empty.")
        @Size(max = 2000, message = "Comment must not exceed 2000 characters.")
        String text
) {
}
