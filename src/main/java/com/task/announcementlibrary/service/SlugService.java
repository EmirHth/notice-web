package com.task.announcementlibrary.service;

import com.task.announcementlibrary.repository.AnnouncementRepository;
import com.task.announcementlibrary.repository.NewsRepository;
import com.task.announcementlibrary.util.Slugify;
import org.springframework.stereotype.Service;

/**
 * Produces globally unique, URL-friendly slugs for content items. Uniqueness is
 * checked across BOTH news and announcements because they share the single
 * {@code events} table, so a news item and an announcement can never collide on
 * the same slug. Collisions are resolved by appending {@code -2}, {@code -3}, …
 */
@Service
public class SlugService {

    private final NewsRepository newsRepository;
    private final AnnouncementRepository announcementRepository;

    public SlugService(NewsRepository newsRepository, AnnouncementRepository announcementRepository) {
        this.newsRepository = newsRepository;
        this.announcementRepository = announcementRepository;
    }

    /**
     * Returns a unique slug for the given title. Pass the entity's own id when
     * updating so it does not count itself as a collision; pass {@code null} on
     * create.
     */
    public String uniqueSlug(String title, Long selfId) {
        String base = Slugify.slugify(title);
        if (base.isBlank()) {
            base = "item";
        }
        String candidate = base;
        int suffix = 2;
        while (taken(candidate, selfId)) {
            candidate = base + "-" + suffix++;
        }
        return candidate;
    }

    private boolean taken(String slug, Long selfId) {
        if (selfId == null) {
            return newsRepository.existsBySlug(slug) || announcementRepository.existsBySlug(slug);
        }
        return newsRepository.existsBySlugAndIdNot(slug, selfId)
                || announcementRepository.existsBySlugAndIdNot(slug, selfId);
    }
}
