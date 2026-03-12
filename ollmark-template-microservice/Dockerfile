# Step 1 : Build & Dependancies
FROM eclipse-temurin:21-jdk-jammy AS base
WORKDIR /app
COPY .mvn/ .mvn
COPY mvnw pom.xml ./
RUN ./mvnw dependency:resolve

# Step 2 : Developement
FROM base AS development
CMD ["./mvnw", "spring-boot:run"]

# Step 3 : Build production
FROM base AS build
COPY src ./src
RUN ./mvnw package -DskipTests

# Step 4 : Production Image
FROM eclipse-temurin:21-jre-jammy AS production
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]