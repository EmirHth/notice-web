package com.task.announcementlibrary.entity;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;

/**
 * A news item. Uses the shared {@link Event} fields, including the optional
 * external {@code link}, with no additional columns of its own.
 */
@Entity
@DiscriminatorValue("NEWS")
public class News extends Event {

    @Override
    public EventType getType() {
        return EventType.NEWS;
    }
}
