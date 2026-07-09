package com.task.announcementlibrary.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/**
 * Inbound payload for creating or updating a news item.
 */
public record NewsRequest(
        @NotBlank(message = "Title is required.")
        @Size(max = 255, message = "Title must not exceed 255 characters.")
        String title,

        @Size(max = 2000, message = "Content must not exceed 2000 characters.")
        String content,

        LocalDate validUntil,

        @Size(max = 500, message = "Link must not exceed 500 characters.")
        String link,

        @Size(max = 255, message = "Location must not exceed 255 characters.")
        String location
) {
}
