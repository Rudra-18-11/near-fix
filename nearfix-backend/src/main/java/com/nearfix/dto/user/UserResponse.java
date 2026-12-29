package com.nearfix.dto.user;

import com.nearfix.entity.UserRole;

import java.time.Instant;

public record UserResponse(
        Long id,
        String name,
        String phone,
        String email,
        String avatarColor,
        UserRole role,
        boolean phoneVerified,
        Instant createdAt
) {
}
