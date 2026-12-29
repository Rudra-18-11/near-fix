package com.nearfix.dto.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @Size(min = 2, max = 120, message = "Name must be between 2 and 120 characters")
        String name,

        @Pattern(regexp = "^(\\+?91|0)?[6-9]\\d{9}$", message = "Enter a valid 10-digit Indian mobile number")
        String phone,

        @Email(message = "Enter a valid email address")
        String email,

        @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "Avatar color must be a valid hex color")
        String avatarColor
) {
}
