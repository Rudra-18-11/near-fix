package com.nearfix.dto.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record SendOtpRequest(
        @NotBlank(message = "Mobile number is required")
        @Pattern(regexp = "^(\\+?91|0)?[6-9]\\d{9}$", message = "Enter a valid 10-digit Indian mobile number")
        String phone
) {
}
