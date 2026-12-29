package com.nearfix.dto.auth;

import com.nearfix.dto.user.UserResponse;

public record AuthResponse(
        String token,
        UserResponse user,
        boolean verified
) {
}
