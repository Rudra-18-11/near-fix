package com.nearfix.dto.auth;

public record SignupResponse(
        String message,
        boolean otpSent
) {
}
