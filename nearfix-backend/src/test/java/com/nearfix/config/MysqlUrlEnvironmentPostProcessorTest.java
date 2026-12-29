package com.nearfix.config;

import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.mock.env.MockEnvironment;

import static org.assertj.core.api.Assertions.assertThat;

class MysqlUrlEnvironmentPostProcessorTest {

    private final MysqlUrlEnvironmentPostProcessor processor = new MysqlUrlEnvironmentPostProcessor();

    @Test
    void convertsMysqlUrlToJdbcAndCredentials() {
        MockEnvironment env = new MockEnvironment()
                .withProperty("MYSQL_URL", "mysql://root:s3cr3tPass@hopper.proxy.rlwy.net:19881/railway");

        processor.postProcessEnvironment(env, new SpringApplication());

        assertThat(env.getProperty("DB_URL"))
                .isEqualTo("jdbc:mysql://hopper.proxy.rlwy.net:19881/railway?sslMode=PREFERRED&allowPublicKeyRetrieval=true&serverTimezone=UTC");
        assertThat(env.getProperty("DB_USERNAME")).isEqualTo("root");
        assertThat(env.getProperty("DB_PASSWORD")).isEqualTo("s3cr3tPass");
    }

    @Test
    void keepsExplicitJdbcDbUrlUntouched() {
        MockEnvironment env = new MockEnvironment()
                .withProperty("DB_URL", "jdbc:mysql://localhost:3306/nearfix_dev")
                .withProperty("MYSQL_URL", "mysql://root:ignored@example.com:3306/other");

        processor.postProcessEnvironment(env, new SpringApplication());

        assertThat(env.getProperty("DB_URL")).isEqualTo("jdbc:mysql://localhost:3306/nearfix_dev");
        assertThat(env.getProperty("DB_USERNAME")).isNull();
    }

    @Test
    void recoversFromBlankDbUrlWhenMysqlHostIsProvided() {
        MockEnvironment env = new MockEnvironment()
                .withProperty("DB_URL", "")
                .withProperty("MYSQLHOST", "mysql.railway.internal")
                .withProperty("MYSQLPORT", "3306")
                .withProperty("MYSQLDATABASE", "railway");

        processor.postProcessEnvironment(env, new SpringApplication());

        assertThat(env.getProperty("DB_URL"))
                .isEqualTo("jdbc:mysql://mysql.railway.internal:3306/railway?sslMode=PREFERRED&allowPublicKeyRetrieval=true&serverTimezone=UTC");
    }

    @Test
    void prefersPlatformPortOverServerPortEnvVar() {
        MockEnvironment env = new MockEnvironment()
                .withProperty("DB_URL", "jdbc:mysql://localhost:3306/nearfix_dev")
                .withProperty("PORT", "18084")
                .withProperty("SERVER_PORT", "8080");

        processor.postProcessEnvironment(env, new SpringApplication());

        assertThat(env.getProperty("DB_URL")).isEqualTo("jdbc:mysql://localhost:3306/nearfix_dev");
        assertThat(env.getProperty("server.port")).isEqualTo("18084");
    }
}
