package com.tripora.auth;

import com.tripora.user.UserProfileDto;

/** Returned on register/login: JWT + the authenticated user's profile. */
public record AuthResponse(
        String token,
        String tokenType,
        UserProfileDto user) {

    public static AuthResponse of(String token, UserProfileDto user) {
        return new AuthResponse(token, "Bearer", user);
    }
}
