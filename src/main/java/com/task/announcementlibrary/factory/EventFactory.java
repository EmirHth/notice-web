package com.task.announcementlibrary.factory;

import com.task.announcementlibrary.dto.AnnouncementRequest;
import com.task.announcementlibrary.dto.NewsRequest;
import com.task.announcementlibrary.entity.Announcement;
import com.task.announcementlibrary.entity.News;
import org.springframework.stereotype.Component;

/**
 * Factory Pattern.
 * Centralizes the construction of {@link com.task.announcementlibrary.entity.Event}
 * subtypes so creation logic lives in one place instead of being duplicated
 * across the service layer.
 */
@Component
public class EventFactory {

    public News createNews(NewsRequest request) {
        News news = new News();
        news.setTitle(request.title());
        news.setContent(request.content());
        news.setValidUntil(request.validUntil());
        news.setLink(request.link());
        news.setLocation(request.location());
        return news;
    }

    public Announcement createAnnouncement(AnnouncementRequest request, String imageFileName) {
        Announcement announcement = new Announcement();
        announcement.setTitle(request.title());
        announcement.setContent(request.content());
        announcement.setValidUntil(request.validUntil());
        announcement.setLocation(request.location());
        announcement.setImage(imageFileName);
        return announcement;
    }
}
