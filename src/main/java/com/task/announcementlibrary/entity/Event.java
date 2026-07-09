package com.task.announcementlibrary.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

/**
 * Abstract base of the content hierarchy. Both {@link News} and {@link Announcement}
 * are persisted into a single table using Hibernate's SINGLE_TABLE inheritance
 * strategy; the {@code event_type} discriminator column distinguishes each row.
 */
@Entity
@Table(name = "events")
@Inheritance(strategy = InheritanceType.SINGLE_TABLE)
@DiscriminatorColumn(name = "event_type", discriminatorType = DiscriminatorType.STRING)
@Getter
@Setter
public abstract class Event {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    /**
     * URL-friendly, globally unique identifier derived from the title (e.g.
     * {@code tokyo-climate-resilience-plan}). Shared across news and announcements
     * since both live in the single {@code events} table. Nullable so legacy rows
     * remain valid; {@code SlugService} backfills and guarantees uniqueness.
     */
    @Column(length = 300, unique = true)
    private String slug;

    @Column(length = 2000)
    private String content;

    /**
     * Cover image for the item. Either an uploaded file name served from the
     * upload directory, or an absolute external URL. Optional for all event types.
     */
    @Column(length = 1000)
    private String image;

    /**
     * Optional cover video (absolute URL). When present, the reels feed plays this
     * on loop with the {@link #image} used as its poster/fallback frame.
     */
    @Column(length = 1000)
    private String video;

    /** Optional external URL pointing to the full article/source. */
    @Column(length = 1000)
    private String link;

    /** Date until which the content remains valid/visible. */
    private LocalDate validUntil;

    /** Where the item is from — a place/region or source the item belongs to. Optional. */
    @Column(length = 255)
    private String location;

    /** Concrete type of this event, exposed to the API layer. */
    @Transient
    public abstract EventType getType();
}
