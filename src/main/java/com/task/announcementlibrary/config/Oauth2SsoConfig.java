package com.task.announcementlibrary.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.oauth2.client.CommonOAuth2Provider;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;

/**
 * Registers the SSO (OAuth2) identity provider — but only when real credentials
 * are supplied via the {@code sso.client-id} / {@code sso.client-secret}
 * properties (or the matching {@code SSO_CLIENT_ID} / {@code SSO_CLIENT_SECRET}
 * environment variables). When they are absent the bean is not created, so the
 * application still starts and runs with session login only. As soon as the two
 * values are provided (and the app is restarted), the "Sign in with SSO" button
 * becomes fully functional — no code change required.
 *
 * Register this redirect URI with your provider (Google Cloud Console, etc.):
 *   http://localhost:8080/login/oauth2/code/google
 */
@Configuration
@ConditionalOnProperty(name = "sso.client-id")
public class Oauth2SsoConfig {

    @Bean
    public ClientRegistrationRepository clientRegistrationRepository(
            @Value("${sso.client-id}") String clientId,
            @Value("${sso.client-secret:}") String clientSecret) {

        ClientRegistration google = CommonOAuth2Provider.GOOGLE
                .getBuilder("google")
                .clientId(clientId)
                .clientSecret(clientSecret)
                .build();

        return new InMemoryClientRegistrationRepository(google);
    }
}
