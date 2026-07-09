package com.task.announcementlibrary.repository;

import com.task.announcementlibrary.entity.Announcement;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Persistence gateway for {@link Announcement} rows. Backed by the shared
 * single table but only returns rows whose discriminator is ANNOUNCEMENT.
 */
public interface AnnouncementRepository extends JpaRepository<Announcement, Long> {

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, Long id);

    java.util.Optional<Announcement> findBySlug(String slug);

    long countByImage(String image);

    long countByVideo(String video);
}
