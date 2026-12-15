FROM maven:3.9-eclipse-temurin-26 AS build

WORKDIR /app

COPY . .

RUN mvn clean package -DskipTests

FROM eclipse-temurin:26-jre

WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

# Run as a normal user instead of root
RUN useradd --system --create-home appuser
USER appuser

EXPOSE 8080

# Keep the JVM inside the container's memory limit (Render's small plans have 512 MB)
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
