package com.nearfix.service.otp;

import com.nearfix.config.AppProperties;
import com.nearfix.entity.OtpToken;
import com.nearfix.exception.BadRequestException;
import com.nearfix.exception.TooManyRequestsException;
import com.nearfix.repository.OtpTokenRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OtpServiceTest {

    @Mock
    private OtpTokenRepository otpTokenRepository;

    @Mock
    private OtpSender otpSender;

    private PasswordEncoder passwordEncoder;
    private AppProperties appProperties;
    private OtpService otpService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        appProperties = new AppProperties();
        appProperties.getOtp().setMock(false);
        appProperties.getOtp().setExpiryMinutes(5);
        appProperties.getOtp().setMaxAttempts(5);
        appProperties.getOtp().setResendCooldownSeconds(30);
        otpService = new OtpService(otpTokenRepository, passwordEncoder, appProperties, otpSender);
    }

    @Test
    void issueOtpGeneratesSixDigitsHashesItAndCallsSender() {
        when(otpTokenRepository.findTopByPhoneOrderByCreatedAtDesc("9845012345"))
                .thenReturn(Optional.empty());
        when(otpTokenRepository.save(any(OtpToken.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        otpService.issueOtp("9845012345");

        ArgumentCaptor<String> codeCaptor = ArgumentCaptor.forClass(String.class);
        verify(otpSender).sendOtp(eq("9845012345"), codeCaptor.capture());
        String sentOtp = codeCaptor.getValue();
        assertThat(sentOtp).matches("^\\d{6}$");

        ArgumentCaptor<OtpToken> tokenCaptor = ArgumentCaptor.forClass(OtpToken.class);
        verify(otpTokenRepository).save(tokenCaptor.capture());
        OtpToken saved = tokenCaptor.getValue();
        assertThat(saved.getCodeHash()).isNotEqualTo(sentOtp);
        assertThat(passwordEncoder.matches(sentOtp, saved.getCodeHash())).isTrue();
    }

    @Test
    void issueOtpEnforcesResendCooldown() {
        OtpToken recent = OtpToken.builder()
                .phone("9845012345")
                .codeHash("hash")
                .expiresAt(Instant.now().plus(5, ChronoUnit.MINUTES))
                .used(false)
                .createdAt(Instant.now().minus(5, ChronoUnit.SECONDS))
                .build();
        when(otpTokenRepository.findTopByPhoneOrderByCreatedAtDesc("9845012345"))
                .thenReturn(Optional.of(recent));

        assertThatThrownBy(() -> otpService.issueOtp("9845012345"))
                .isInstanceOf(TooManyRequestsException.class);
    }

    @Test
    void verifyOtpLocksAfterFiveWrongAttempts() {
        OtpToken token = OtpToken.builder()
                .phone("9845012345")
                .codeHash(passwordEncoder.encode("654321"))
                .expiresAt(Instant.now().plus(5, ChronoUnit.MINUTES))
                .attempts(4)
                .used(false)
                .build();
        when(otpTokenRepository.findTopByPhoneAndUsedFalseOrderByCreatedAtDesc("9845012345"))
                .thenReturn(Optional.of(token));

        assertThatThrownBy(() -> otpService.verifyOtp("9845012345", "111111"))
                .isInstanceOf(TooManyRequestsException.class);
        assertThat(token.isUsed()).isTrue();
        assertThat(token.getAttempts()).isEqualTo(5);
    }

    @Test
    void verifyOtpAcceptsMockCodeWhenMockEnabledAndRejectsOtherwise() {
        appProperties.getOtp().setMock(true);
        appProperties.getOtp().setMockCode("123456");

        when(otpTokenRepository.findTopByPhoneAndUsedFalseOrderByCreatedAtDesc("9845012345"))
                .thenReturn(Optional.empty());

        otpService.verifyOtp("9845012345", "123456");

        assertThatThrownBy(() -> otpService.verifyOtp("9845012345", "999999"))
                .isInstanceOf(BadRequestException.class);
    }
}
