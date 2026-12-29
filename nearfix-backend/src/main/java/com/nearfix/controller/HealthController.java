package com.nearfix.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/health")
@Tag(name = "Health", description = "Service availability endpoints")
public class HealthController {

    private static final Logger log = LoggerFactory.getLogger(HealthController.class);
    private static final Pattern URI_CREDENTIAL_PATTERN =
            Pattern.compile("([a-zA-Z0-9+.-]+://)([^:@\\s]+):([^@\\s]+)@");

    private final DataSource dataSource;

    public HealthController(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @GetMapping
    @Operation(summary = "Check API and database readiness")
    public ResponseEntity<Map<String, Object>> health() {
        long startNanos = System.nanoTime();
        Map<String, Object> database = new LinkedHashMap<>();

        try (Connection connection = dataSource.getConnection();
             PreparedStatement statement = connection.prepareStatement("SELECT 1");
             ResultSet resultSet = statement.executeQuery()) {

            if (!resultSet.next()) {
                throw new IllegalStateException("Database validation query returned no result.");
            }

            long latencyMs = Math.max(0L, (System.nanoTime() - startNanos) / 1_000_000L);
            DatabaseMetaData metaData = connection.getMetaData();
            String product = metaData != null ? metaData.getDatabaseProductName() : null;
            String version = metaData != null ? metaData.getDatabaseProductVersion() : null;

            database.put("status", "UP");
            database.put("product", product != null ? product : "MySQL");
            if (version != null) {
                database.put("version", version);
            }
            database.put("latencyMs", latencyMs);

            Map<String, Object> body = new LinkedHashMap<>();
            body.put("status", "UP");
            body.put("service", "nearfix-backend");
            body.put("timestamp", Instant.now().toString());
            body.put("database", database);
            return ResponseEntity.ok(body);
        } catch (Exception ex) {
            String safeError = sanitizeMessage(ex.getMessage());
            log.warn("Health check database probe failed ({}): {}", ex.getClass().getSimpleName(), safeError);

            database.put("status", "DOWN");
            database.put("error", ex.getClass().getSimpleName()
                    + (safeError.isEmpty() ? "" : ": " + safeError));

            Map<String, Object> body = new LinkedHashMap<>();
            body.put("status", "DOWN");
            body.put("service", "nearfix-backend");
            body.put("timestamp", Instant.now().toString());
            body.put("database", database);
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(body);
        }
    }

    static String sanitizeMessage(String message) {
        if (message == null) {
            return "";
        }
        return URI_CREDENTIAL_PATTERN.matcher(message.trim()).replaceAll("$1***:***@");
    }
}
