# syntax=docker/dockerfile:1
# Tripora backend — multi-stage: Maven build (Java 21) + slim JRE runtime.
# Build context is ./backend (see docker-compose.yml and render.yaml).
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
# curl is needed for the docker-compose healthcheck against /api/health.
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENV JAVA_OPTS=""
ENTRYPOINT ["sh", "-c", "java ${JAVA_OPTS} -jar app.jar"]
