# -------------------------------------------------------------
# Stage 1: Build the Spring Boot application using Maven & Java 21
# -------------------------------------------------------------
FROM maven:3.9-eclipse-temurin-21 AS builder
WORKDIR /build

# Copy project definition and pre-fetch dependencies for layer caching
COPY pom.xml .
RUN mvn dependency:go-offline -B || true

# Copy source code and build production jar
COPY src ./src
RUN mvn clean package -DskipTests

# -------------------------------------------------------------
# Stage 2: Minimal, secure runtime image optimized for Render (512MB RAM Free Tier)
# -------------------------------------------------------------
FROM eclipse-temurin:21-jre-jammy
WORKDIR /app

# Run as non-root user for security
RUN groupadd -r spring && useradd -r -g spring spring
USER spring:spring

# Copy packaged jar from builder stage
COPY --from=builder --chown=spring:spring /build/target/*.jar app.jar

# Render dynamically passes PORT (e.g. 10000); default to 8080 locally
ENV PORT=8080
# Limit heap memory to 350MB to safely run within Render's 512MB RAM Free Tier limit
ENV JAVA_OPTS="-Xms256m -Xmx350m -XX:+UseContainerSupport -XX:+ExitOnOutOfMemoryError -Djava.security.egd=file:/dev/./urandom"

EXPOSE 8080

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -Dserver.port=${PORT:-8080} -jar app.jar"]
