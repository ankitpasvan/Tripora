package com.tripora.flight.service;

import jakarta.servlet.http.HttpServletRequest;
import java.lang.reflect.Method;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/**
 * Resolves the authenticated user id (UUID) for flight endpoints.
 *
 * <p>Resolution order:
 * <ol>
 *   <li>Request attribute {@code "userId"} (or {@code "principalId"}) set by
 *       an auth filter, as a UUID or UUID string.</li>
 *   <li>Spring Security principal from the {@link SecurityContextHolder} —
 *       the app's {@code UserPrincipal} carries the UUID via {@code getId()},
 *       read reflectively so this module has no compile-time dependency on
 *       the security package.</li>
 * </ol>
 * No user id is ever trusted from the request body — bookings are never
 * anonymous, and a missing principal means 401.
 */
@Component
public class CurrentUserResolver {

    public UUID resolveUserId(HttpServletRequest request) {
        Object attr = request.getAttribute("userId");
        if (attr == null) {
            attr = request.getAttribute("principalId");
        }
        UUID fromAttr = parseUuid(attr);
        if (fromAttr != null) {
            return fromAttr;
        }

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && auth.getPrincipal() != null) {
            Object principal = auth.getPrincipal();
            UUID fromPrincipal = parseUuid(principal);
            if (fromPrincipal != null) {
                return fromPrincipal;
            }
            try {
                Method getId = principal.getClass().getMethod("getId");
                fromPrincipal = parseUuid(getId.invoke(principal));
                if (fromPrincipal != null) {
                    return fromPrincipal;
                }
            } catch (Exception ignored) {
                // fall through to 401
            }
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                "Authentication required. Log in to manage flight bookings.");
    }

    private UUID parseUuid(Object value) {
        if (value instanceof UUID uuid) {
            return uuid;
        }
        if (value instanceof String s && !s.isBlank()) {
            try {
                return UUID.fromString(s.trim());
            } catch (IllegalArgumentException ignored) {
                return null;
            }
        }
        return null;
    }
}
