package com.task.announcementlibrary.repository;

import com.task.announcementlibrary.entity.Comment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    List<Comment> findByEventIdOrderByCreatedAtDesc(Long eventId);
}
