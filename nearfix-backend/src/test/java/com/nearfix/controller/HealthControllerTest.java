package com.nearfix.controller;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class HealthControllerTest {

    @Test
    @SuppressWarnings("unchecked")
    void returnsUpWithDatabaseDetailsWhenQuerySucceeds() throws Exception {
        DataSource dataSource = mock(DataSource.class);
        Connection connection = mock(Connection.class);
        PreparedStatement statement = mock(PreparedStatement.class);
        ResultSet resultSet = mock(ResultSet.class);
        DatabaseMetaData metaData = mock(DatabaseMetaData.class);

        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.prepareStatement("SELECT 1")).thenReturn(statement);
        when(statement.executeQuery()).thenReturn(resultSet);
        when(resultSet.next()).thenReturn(true);
        when(connection.getMetaData()).thenReturn(metaData);
        when(metaData.getDatabaseProductName()).thenReturn("MySQL");
        when(metaData.getDatabaseProductVersion()).thenReturn("9.7.4");

        HealthController controller = new HealthController(dataSource);
        ResponseEntity<Map<String, Object>> response = controller.health();

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).containsEntry("status", "UP");
        Map<String, Object> db = (Map<String, Object>) response.getBody().get("database");
        assertThat(db).containsEntry("status", "UP");
        assertThat(db).containsEntry("product", "MySQL");
        assertThat(db).containsEntry("version", "9.7.4");
    }

    @Test
    @SuppressWarnings("unchecked")
    void returns503WithSanitizedErrorWhenDatabaseIsUnavailable() throws Exception {
        DataSource dataSource = mock(DataSource.class);
        when(dataSource.getConnection()).thenThrow(
                new SQLException("Connection refused for mysql://root:superSecret@hopper.proxy.rlwy.net:19881/railway"));

        HealthController controller = new HealthController(dataSource);
        ResponseEntity<Map<String, Object>> response = controller.health();

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
        assertThat(response.getBody()).containsEntry("status", "DOWN");
        Map<String, Object> db = (Map<String, Object>) response.getBody().get("database");
        assertThat(db).containsEntry("status", "DOWN");
        assertThat((String) db.get("error")).doesNotContain("superSecret");
        assertThat((String) db.get("error")).contains("SQLException");
    }
}
