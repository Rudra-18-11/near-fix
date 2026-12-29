package com.nearfix.service.otp;

import com.nearfix.config.AppProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

@Slf4j
@Component
@ConditionalOnExpression("!${app.otp.mock:true} && '${app.otp.provider:msg91}'.equalsIgnoreCase('twilio')")
public class TwilioOtpSender implements OtpSender {

    private final AppProperties appProperties;
    private final RestClient restClient;

    public TwilioOtpSender(AppProperties appProperties, RestClient.Builder restClientBuilder) {
        this.appProperties = appProperties;
        this.restClient = restClientBuilder
                .baseUrl(appProperties.getOtp().getTwilio().getBaseUrl())
                .build();
    }

    @Override
    public void sendOtp(String phone, String otpCode) {
        AppProperties.Otp.Twilio cfg = appProperties.getOtp().getTwilio();
        if (!StringUtils.hasText(cfg.getAccountSid())
                || !StringUtils.hasText(cfg.getAuthToken())
                || !StringUtils.hasText(cfg.getFromNumber())) {
            throw new IllegalStateException("Twilio credentials (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER) are not configured.");
        }

        String rawAuth = cfg.getAccountSid() + ":" + cfg.getAuthToken();
        String basicAuth = "Basic " + Base64.getEncoder().encodeToString(rawAuth.getBytes(StandardCharsets.UTF_8));
        String e164Phone = phone.startsWith("+") ? phone : "+91" + phone;

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("To", e164Phone);
        form.add("From", cfg.getFromNumber());
        form.add("Body", "Your NearFix verification code is " + otpCode + ". Valid for "
                + appProperties.getOtp().getExpiryMinutes() + " minutes.");

        restClient.post()
                .uri("/Accounts/{sid}/Messages.json", cfg.getAccountSid())
                .header("Authorization", basicAuth)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve()
                .toBodilessEntity();

        log.info("Dispatched SMS OTP via Twilio for mobile ending {}", phone.substring(Math.max(0, phone.length() - 4)));
    }
}
