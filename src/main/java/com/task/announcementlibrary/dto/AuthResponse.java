package com.task.announcementlibrary.dto;

/**
 * Authenticated principal returned after login, registration or session lookup.
 */
public record AuthResponse(
        String email,
        String role
) {
}
