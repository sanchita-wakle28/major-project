# Step 1: Build the application
FROM maven:3.8.5-openjdk-17 AS build
WORKDIR /app
# Copy the entire root contents so it can see our pre-built frontend in backend/src/main/resources/static
COPY . .
# Move into the backend folder to run the maven build
WORKDIR /app/backend
RUN mvn clean package -DskipTests

# Step 2: Run the application
FROM eclipse-temurin:17-jre-focal
WORKDIR /app
COPY --from=build /app/backend/target/ClassroomPlus-0.0.1-SNAPSHOT.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
