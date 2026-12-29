package com.nearfix.service.otp;

import com.nearfix.config.AppProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Service;

@Slf4j
@Primary
@Service
@RequiredArgsConstructor
public class DelegatingOtpSender implements OtpSender {

    private final AppProperties appProperties;
    private final MockOtpSender mockOtpSender;
    private final Msg91OtpSender msg91OtpSender;
    private final TwilioOtpSender twilioOtpSender;

    @Override
    public void sendOtp(String phone, String otpCode) {
        if (appProperties.getOtp().isMock()) {
            mockOtpSender.sendOtp(phone, otpCode);
            return;
        }

        String provider = appProperties.getOtp().getProvider();
        if ("twilio".equalsIgnoreCase(provider != null ? provider.trim() : "")) {
            twilioOtpSender.sendOtp(phone, otpCode);
            return;
        }

        if (provider == null || provider.isBlank() || "msg91".equalsIgnoreCase(provider.trim())) {
            msg91OtpSender.sendOtp(phone, otpCode);
            return;
        }

        log.warn("Unknown app.otp.provider='{}'. Falling back to MSG91.", provider);
        msg91OtpSender.sendOtp(phone, otpCode);
    }
}
