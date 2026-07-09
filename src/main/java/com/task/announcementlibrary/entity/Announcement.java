package com.task.announcementlibrary.entity;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;

/**
 * An announcement. Uses the shared {@link Event} fields, including the optional
 * cover image, with no additional columns of its own.
 */
@Entity
@DiscriminatorValue("ANNOUNCEMENT")
public class Announcement extends Event {

    @Override
    public EventType getType() {
        return EventType.ANNOUNCEMENT;
    }
}
