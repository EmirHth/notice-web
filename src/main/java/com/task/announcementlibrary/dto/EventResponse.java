package com.task.announcementlibrary.dto;

import com.task.announcementlibrary.entity.Event;
import com.task.announcementlibrary.entity.EventType;

import java.time.LocalDate;

/**
 * Unified, read-only representation of any {@link Event} returned to the client.
 * Type-specific fields ({@code link}, {@code image}) are populated only for the
 * matching concrete type and are {@code null} otherwise.
 */
public record EventResponse(
        Long id,
        EventType type,
        String title,
        String slug,
        String content,
        LocalDate validUntil,
        String link,
        String image,
        String video,
        String location
) {
    public static EventResponse from(Event event) {
        return new EventResponse(
                event.getId(),
                event.getType(),
                event.getTitle(),
                event.getSlug(),
                event.getContent(),
                event.getValidUntil(),
                event.getLink(),
                event.getImage(),
                event.getVideo(),
                event.getLocation()
        );
    }
}
