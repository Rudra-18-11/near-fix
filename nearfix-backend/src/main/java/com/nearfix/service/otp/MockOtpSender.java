package com.nearfix.service.otp;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@ConditionalOnProperty(name = "app.otp.mock", havingValue = "true", matchIfMissing = true)
public class MockOtpSender implements OtpSender {

    @Override
    public void sendOtp(String phone, String otpCode) {
        String masked = phone != null && phone.length() >= 4
                ? "******" + phone.substring(phone.length() - 4)
                : "****";
        log.info("[MOCK SMS] OTP={} for phone={} (dev otp.mock=true)", otpCode, masked);
    }
}
