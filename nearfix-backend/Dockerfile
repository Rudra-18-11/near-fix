# syntax=docker/dockerfile:1

# ---- Stage 1: Resolve dependencies and build Spring Boot fat JAR ----
FROM maven:3.9.9-eclipse-temurin-17-alpine AS builder
WORKDIR /build

COPY pom.xml ./
RUN mvn -B -q dependency:go-offline

COPY src/main ./src/main
RUN mvn -B -Dmaven.test.skip=true package

# ---- Stage 2: Lightweight non-root JRE runtime ----
FROM eclipse-temurin:17-jre-alpine AS runtime
WORKDIR /app

RUN addgroup -S nearfix && adduser -S nearfix -G nearfix

COPY --from=builder --chown=nearfix:nearfix /build/target/nearfix-backend-*.jar /app/app.jar

USER nearfix

EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=5s --start-period=90s --retries=6 \
  CMD sh -c 'wget -qO- "http://127.0.0.1:${PORT:-${SERVER_PORT:-8080}}/actuator/health" || exit 1'

ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", "-XX:+ExitOnOutOfMemoryError", "-jar", "/app/app.jar"]
