package com.task.announcementlibrary.repository;

import com.task.announcementlibrary.entity.News;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Persistence gateway for {@link News} rows. Backed by the shared single table
 * but only returns rows whose discriminator is NEWS.
 */
public interface NewsRepository extends JpaRepository<News, Long> {

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, Long id);

    java.util.Optional<News> findBySlug(String slug);

    long countByImage(String image);

    long countByVideo(String video);
}
