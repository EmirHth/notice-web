package com.task.announcementlibrary.controller;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Reports whether SSO (OAuth2) is configured, so the login screen can present
 * the "Sign in with SSO" option gracefully instead of hitting a dead endpoint
 * when no identity-provider credentials are set.
 */
@RestController
@RequestMapping("/api/auth")
public class SsoController {

    private final ObjectProvider<ClientRegistrationRepository> clientRegistrationRepository;

    public SsoController(ObjectProvider<ClientRegistrationRepository> clientRegistrationRepository) {
        this.clientRegistrationRepository = clientRegistrationRepository;
    }

    @GetMapping("/sso-status")
    public Map<String, Boolean> ssoStatus() {
        boolean enabled = clientRegistrationRepository.getIfAvailable() != null;
        return Map.of("enabled", enabled);
    }
}
