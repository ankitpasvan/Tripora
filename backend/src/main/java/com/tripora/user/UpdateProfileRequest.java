package com.tripora.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Editable profile fields. Email is not changeable via this endpoint. */
public record UpdateProfileRequest(
        @NotBlank(message = "Name is required")
        @Size(max = 100, message = "Name must be at most 100 characters")
        String name,

        @Pattern(regexp = "^[+0-9][0-9\\s-]{7,15}$",
                message = "Phone number is invalid")
        String phone) {
}
