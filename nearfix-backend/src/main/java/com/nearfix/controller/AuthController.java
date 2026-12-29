package com.nearfix.controller;

import com.nearfix.dto.auth.AuthResponse;
import com.nearfix.dto.auth.LoginRequest;
import com.nearfix.dto.auth.SendOtpRequest;
import com.nearfix.dto.auth.SignupRequest;
import com.nearfix.dto.auth.SignupResponse;
import com.nearfix.dto.auth.VerifyOtpRequest;
import com.nearfix.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "Customer registration, OTP verification, and login")
public class AuthController {

    private final AuthService authService;

    @PostMapping("/signup")
    @Operation(summary = "Register customer account and dispatch verification OTP")
    public ResponseEntity<SignupResponse> signup(@Valid @RequestBody SignupRequest request) {
        return ResponseEntity.ok(authService.signup(request));
    }

    @PostMapping("/send-otp")
    @Operation(summary = "Send or resend 6-digit OTP to a mobile number")
    public ResponseEntity<SignupResponse> sendOtp(@Valid @RequestBody SendOtpRequest request) {
        return ResponseEntity.ok(authService.sendOtp(request.phone()));
    }

    @PostMapping("/verify-otp")
    @Operation(summary = "Verify 6-digit OTP and issue JWT access token")
    public ResponseEntity<AuthResponse> verifyOtp(@Valid @RequestBody VerifyOtpRequest request) {
        return ResponseEntity.ok(authService.verifyOtp(request));
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate with phone number or email and password")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }
}
