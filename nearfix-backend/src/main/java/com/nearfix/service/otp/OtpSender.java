package com.nearfix.service.otp;

public interface OtpSender {

    void sendOtp(String phone, String otpCode);
}
