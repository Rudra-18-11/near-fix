package com.nearfix.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private Jwt jwt = new Jwt();
    private Cors cors = new Cors();
    private Otp otp = new Otp();

    @Getter
    @Setter
    public static class Jwt {
        private String secret;
        private long expirationMs = 604_800_000L;
    }

    @Getter
    @Setter
    public static class Cors {
        private List<String> allowedOrigins = new ArrayList<>();
    }

    @Getter
    @Setter
    public static class Otp {
        private boolean mock = true;
        private String mockCode = "123456";
        private int expiryMinutes = 5;
        private int maxAttempts = 5;
        private int resendCooldownSeconds = 30;
    }
}
