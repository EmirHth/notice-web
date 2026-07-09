package com.task.announcementlibrary.entity;

/**
 * Discriminates the concrete kind of an {@link Event} in the single-table hierarchy.
 */
public enum EventType {
    NEWS,
    ANNOUNCEMENT
}
