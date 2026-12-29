package com.nearfix.service.otp;

import com.nearfix.config.AppProperties;
import com.nearfix.entity.OtpToken;
import com.nearfix.exception.ApiException;
import com.nearfix.exception.BadRequestException;
import com.nearfix.exception.TooManyRequestsException;
import com.nearfix.repository.OtpTokenRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class OtpService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final OtpTokenRepository otpTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties appProperties;
    private final OtpSender otpSender;

    @Transactional
    public void issueOtp(String phone) {
        Instant now = Instant.now();
        int cooldown = appProperties.getOtp().getResendCooldownSeconds();

        Optional<OtpToken> latestOpt = otpTokenRepository.findTopByPhoneOrderByCreatedAtDesc(phone);
        if (latestOpt.isPresent()) {
            OtpToken latest = latestOpt.get();
            if (!latest.isUsed() && latest.getCreatedAt() != null) {
                long elapsedSeconds = Duration.between(latest.getCreatedAt(), now).getSeconds();
                if (elapsedSeconds < cooldown) {
                    long remaining = cooldown - elapsedSeconds;
                    throw new TooManyRequestsException(
                            "Please wait " + remaining + " seconds before requesting another OTP.");
                }
            }
            if (!latest.isUsed()) {
                latest.setUsed(true);
                otpTokenRepository.save(latest);
            }
        }

        String rawOtp = generateSixDigitOtp();
        OtpToken token = OtpToken.builder()
                .phone(phone)
                .codeHash(passwordEncoder.encode(rawOtp))
                .expiresAt(now.plus(Duration.ofMinutes(appProperties.getOtp().getExpiryMinutes())))
                .attempts(0)
                .used(false)
                .build();

        otpTokenRepository.save(token);
        otpSender.sendOtp(phone, rawOtp);
    }

    @Transactional(noRollbackFor = ApiException.class)
    public void verifyOtp(String phone, String code) {
        AppProperties.Otp otpCfg = appProperties.getOtp();
        OtpToken token = otpTokenRepository
                .findTopByPhoneAndUsedFalseOrderByCreatedAtDesc(phone)
                .orElse(null);

        if (otpCfg.isMock() && otpCfg.getMockCode().equals(code)) {
            if (token != null) {
                token.setUsed(true);
                otpTokenRepository.save(token);
            }
            return;
        }

        if (token == null) {
            throw new BadRequestException("Invalid or expired OTP. Please request a new code.");
        }

        if (Instant.now().isAfter(token.getExpiresAt())) {
            token.setUsed(true);
            otpTokenRepository.save(token);
            throw new BadRequestException("OTP has expired. Please request a new code.");
        }

        int maxAttempts = otpCfg.getMaxAttempts();
        if (token.getAttempts() >= maxAttempts) {
            token.setUsed(true);
            otpTokenRepository.save(token);
            throw new TooManyRequestsException("Too many incorrect OTP attempts. Please request a new OTP.");
        }

        boolean matches = passwordEncoder.matches(code, token.getCodeHash());
        if (!matches) {
            int nextAttempts = token.getAttempts() + 1;
            token.setAttempts(nextAttempts);
            if (nextAttempts >= maxAttempts) {
                token.setUsed(true);
                otpTokenRepository.save(token);
                throw new TooManyRequestsException("Maximum OTP attempts exceeded. Please request a new OTP.");
            }
            otpTokenRepository.save(token);
            throw new BadRequestException("Invalid OTP");
        }

        token.setUsed(true);
        otpTokenRepository.save(token);
    }

    private String generateSixDigitOtp() {
        int code = 100_000 + SECURE_RANDOM.nextInt(900_000);
        return String.valueOf(code);
    }
}
