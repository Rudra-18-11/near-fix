package com.nearfix.service.otp;

import com.nearfix.config.AppProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;

import java.util.Map;

@Slf4j
@Component
@ConditionalOnExpression("!${app.otp.mock:true} && '${app.otp.provider:msg91}'.equalsIgnoreCase('msg91')")
public class Msg91OtpSender implements OtpSender {

    private final AppProperties appProperties;
    private final RestClient restClient;

    public Msg91OtpSender(AppProperties appProperties, RestClient.Builder restClientBuilder) {
        this.appProperties = appProperties;
        this.restClient = restClientBuilder
                .baseUrl(appProperties.getOtp().getMsg91().getBaseUrl())
                .build();
    }

    @Override
    public void sendOtp(String phone, String otpCode) {
        AppProperties.Otp.Msg91 cfg = appProperties.getOtp().getMsg91();
        if (!StringUtils.hasText(cfg.getAuthKey()) || !StringUtils.hasText(cfg.getTemplateId())) {
            throw new IllegalStateException("MSG91 credentials (MSG91_AUTH_KEY, MSG91_TEMPLATE_ID) are not configured.");
        }

        String mobileWithCountry = phone.startsWith("91") ? phone : "91" + phone;
        Map<String, Object> body = Map.of(
                "template_id", cfg.getTemplateId(),
                "mobile", mobileWithCountry,
                "otp", otpCode,
                "sender", cfg.getSenderId()
        );

        restClient.post()
                .uri("/otp")
                .header("authkey", cfg.getAuthKey())
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .toBodilessEntity();

        log.info("Dispatched SMS OTP via MSG91 for mobile ending {}", phone.substring(Math.max(0, phone.length() - 4)));
    }
}
