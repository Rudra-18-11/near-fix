package com.nearfix.dto.auth;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank(message = "Phone number or email is required")
        String identifier,

        @NotBlank(message = "Password is required")
        String password
) {
}
