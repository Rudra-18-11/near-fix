package com.nearfix.service;

import com.nearfix.dto.auth.AuthResponse;
import com.nearfix.dto.auth.LoginRequest;
import com.nearfix.dto.auth.SignupRequest;
import com.nearfix.dto.auth.SignupResponse;
import com.nearfix.dto.auth.VerifyOtpRequest;
import com.nearfix.entity.User;
import com.nearfix.entity.UserRole;
import com.nearfix.exception.BadRequestException;
import com.nearfix.exception.ConflictException;
import com.nearfix.exception.UnauthorizedException;
import com.nearfix.mapper.UserMapper;
import com.nearfix.repository.UserRepository;
import com.nearfix.security.JwtService;
import com.nearfix.security.UserPrincipal;
import com.nearfix.service.otp.OtpService;
import com.nearfix.util.PhoneUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final OtpService otpService;
    private final JwtService jwtService;
    private final UserMapper userMapper;

    @Transactional
    public SignupResponse signup(SignupRequest request) {
        String phone = PhoneUtils.normalizeIndianPhone(request.phone());
        if (phone.length() != 10) {
            throw new BadRequestException("Enter a valid 10-digit Indian mobile number.");
        }
        String email = PhoneUtils.normalizeEmail(request.email());

        Optional<User> existingByPhone = userRepository.findByPhone(phone);
        if (existingByPhone.isPresent() && existingByPhone.get().isPhoneVerified()) {
            throw new ConflictException("An account with this mobile number already exists. Please sign in.");
        }

        if (email != null) {
            userRepository.findByEmailIgnoreCase(email).ifPresent(owner -> {
                if (existingByPhone.isEmpty() || !owner.getId().equals(existingByPhone.get().getId())) {
                    throw new ConflictException("An account with this email already exists.");
                }
            });
        }

        User user = existingByPhone.orElseGet(() -> User.builder()
                .phone(phone)
                .role(UserRole.CUSTOMER)
                .avatarColor("#4F46E5")
                .build());

        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setPhoneVerified(false);
        userRepository.save(user);

        otpService.issueOtp(phone);
        return new SignupResponse("OTP sent successfully", true);
    }

    public SignupResponse sendOtp(String rawPhone) {
        String phone = PhoneUtils.normalizeIndianPhone(rawPhone);
        if (phone.length() != 10) {
            throw new BadRequestException("Enter a valid 10-digit Indian mobile number.");
        }
        otpService.issueOtp(phone);
        return new SignupResponse("OTP sent successfully", true);
    }

    @Transactional
    public AuthResponse verifyOtp(VerifyOtpRequest request) {
        String phone = PhoneUtils.normalizeIndianPhone(request.phone());
        otpService.verifyOtp(phone, request.otp().trim());

        Optional<User> userOpt = userRepository.findByPhone(phone);
        if (userOpt.isEmpty()) {
            return new AuthResponse(null, null, true);
        }

        User user = userOpt.get();
        if (!user.isPhoneVerified()) {
            user.setPhoneVerified(true);
            user = userRepository.save(user);
        }

        String token = jwtService.generateToken(new UserPrincipal(user));
        return new AuthResponse(token, userMapper.toResponse(user), true);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String rawIdentifier = request.identifier().trim();
        Optional<User> userOpt = rawIdentifier.contains("@")
                ? userRepository.findByEmailIgnoreCase(rawIdentifier.toLowerCase())
                : userRepository.findByPhone(PhoneUtils.normalizeIndianPhone(rawIdentifier));

        User user = userOpt.orElseThrow(() ->
                new UnauthorizedException("Invalid mobile number/email or password."));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid mobile number/email or password.");
        }

        String token = jwtService.generateToken(new UserPrincipal(user));
        return new AuthResponse(token, userMapper.toResponse(user), true);
    }
}
