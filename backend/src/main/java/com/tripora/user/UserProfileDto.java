package com.tripora.user;

import java.time.Instant;
import java.util.UUID;

/** Public profile view — never exposes the password hash. */
public record UserProfileDto(
        UUID id,
        String name,
        String email,
        String role,
        boolean emailVerified,
        String phone,
        Instant createdAt) {

    public static UserProfileDto from(User user) {
        return new UserProfileDto(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole().name(),
                user.isEmailVerified(),
                user.getPhone(),
                user.getCreatedAt());
    }
}
