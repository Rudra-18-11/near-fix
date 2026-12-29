package com.nearfix.config;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.context.config.ConfigDataEnvironmentPostProcessor;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;
import org.springframework.util.StringUtils;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Converts Railway / cloud-style {@code mysql://user:pass@host:port/db} connection URIs
 * (from {@code DB_URL}, {@code MYSQL_URL}, {@code MYSQL_PUBLIC_URL}, or {@code DATABASE_URL})
 * into JDBC {@code DB_URL}, {@code DB_USERNAME}, and {@code DB_PASSWORD} properties.
 */
public class MysqlUrlEnvironmentPostProcessor implements EnvironmentPostProcessor, Ordered {

    private static final String PROPERTY_SOURCE_NAME = "nearfixMysqlUri";
    private static final List<String> URI_KEYS = List.of(
            "DB_URL",
            "MYSQL_URL",
            "MYSQL_PUBLIC_URL",
            "DATABASE_URL"
    );

    @Override
    public int getOrder() {
        return ConfigDataEnvironmentPostProcessor.ORDER + 1;
    }

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        String existingDbUrl = environment.getProperty("DB_URL");
        if (StringUtils.hasText(existingDbUrl) && existingDbUrl.trim().startsWith("jdbc:")) {
            return;
        }

        String rawUri = findMysqlUri(environment);
        if (!StringUtils.hasText(rawUri)) {
            return;
        }

        ParsedMysqlUri parsed = parseMysqlUri(rawUri.trim());
        if (parsed == null) {
            return;
        }

        Map<String, Object> overrides = new LinkedHashMap<>();
        overrides.put("DB_URL", parsed.jdbcUrl());

        if (!StringUtils.hasText(environment.getProperty("DB_USERNAME")) && StringUtils.hasText(parsed.username())) {
            overrides.put("DB_USERNAME", parsed.username());
        }
        if (!StringUtils.hasText(environment.getProperty("DB_PASSWORD")) && parsed.password() != null) {
            overrides.put("DB_PASSWORD", parsed.password());
        }

        environment.getPropertySources().addFirst(new MapPropertySource(PROPERTY_SOURCE_NAME, overrides));
    }

    static String findMysqlUri(ConfigurableEnvironment environment) {
        for (String key : URI_KEYS) {
            String value = environment.getProperty(key);
            if (StringUtils.hasText(value)) {
                String trimmed = value.trim();
                if (trimmed.startsWith("mysql://") || trimmed.startsWith("mysql2://")) {
                    return trimmed;
                }
            }
        }
        return null;
    }

    static ParsedMysqlUri parseMysqlUri(String rawUri) {
        String normalized = rawUri.startsWith("mysql2://")
                ? "mysql://" + rawUri.substring("mysql2://".length())
                : rawUri;

        URI uri;
        try {
            uri = URI.create(normalized);
        } catch (IllegalArgumentException ex) {
            return null;
        }

        String host = uri.getHost();
        if (!StringUtils.hasText(host)) {
            return null;
        }

        int port = uri.getPort() > 0 ? uri.getPort() : 3306;
        String rawPath = uri.getPath();
        String database = StringUtils.hasText(rawPath) && rawPath.startsWith("/")
                ? rawPath.substring(1)
                : rawPath;
        if (!StringUtils.hasText(database)) {
            database = "railway";
        }

        String username = null;
        String password = null;
        String userInfo = uri.getRawUserInfo();
        if (StringUtils.hasText(userInfo)) {
            int colonIdx = userInfo.indexOf(':');
            if (colonIdx >= 0) {
                username = decode(userInfo.substring(0, colonIdx));
                password = decode(userInfo.substring(colonIdx + 1));
            } else {
                username = decode(userInfo);
            }
        }

        String query = buildJdbcQuery(uri.getRawQuery());
        String jdbcUrl = "jdbc:mysql://" + host + ":" + port + "/" + database + "?" + query;
        return new ParsedMysqlUri(jdbcUrl, username, password);
    }

    private static String buildJdbcQuery(String rawQuery) {
        StringBuilder query = new StringBuilder();
        if (StringUtils.hasText(rawQuery)) {
            query.append(rawQuery);
        }
        appendParamIfMissing(query, "sslMode", "PREFERRED");
        appendParamIfMissing(query, "allowPublicKeyRetrieval", "true");
        appendParamIfMissing(query, "serverTimezone", "UTC");
        return query.toString();
    }

    private static void appendParamIfMissing(StringBuilder query, String name, String defaultValue) {
        String current = query.toString();
        if (current.contains(name + "=")) {
            return;
        }
        if (!query.isEmpty()) {
            query.append('&');
        }
        query.append(name).append('=').append(defaultValue);
    }

    private static String decode(String value) {
        return URLDecoder.decode(value, StandardCharsets.UTF_8);
    }

    record ParsedMysqlUri(String jdbcUrl, String username, String password) {
    }
}
