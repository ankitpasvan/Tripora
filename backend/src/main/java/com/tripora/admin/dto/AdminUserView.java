package com.tripora.admin.dto;

import java.time.LocalDateTime;

/** Admin view of a user account. {@code id} is the UUID string from the users table. */
public record AdminUserView(
        String id,
        String name,
        String email,
        String role,
        boolean enabled,
        LocalDateTime createdAt
) {
}
