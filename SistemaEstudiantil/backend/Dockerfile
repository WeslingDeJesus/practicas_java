# syntax=docker/dockerfile:1
# Imagen de un microservicio de SIGE. docker-compose.yml la construye una vez por servicio con MODULO=<módulo>;
# la etapa de compilación es la misma para todos, así que Docker la ejecuta una sola vez y la reutiliza.

FROM maven:3-eclipse-temurin-21 AS compilacion
WORKDIR /src
COPY . .
# La caché de ~/.m2 sobrevive entre compilaciones: solo la primera descarga las dependencias
RUN --mount=type=cache,target=/root/.m2 mvn -B -q -DskipTests install

FROM eclipse-temurin:21-jre
ARG MODULO
WORKDIR /app
COPY --from=compilacion /src/${MODULO}/target/${MODULO}-1.0.0.jar app.jar
# Mismas opciones que iniciar.ps1: SerialGC gasta menos memoria con heaps pequeños y el compilador C1 arranca más rápido
ENTRYPOINT ["java", "-Xms32m", "-Xmx256m", "-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1", "-jar", "app.jar"]
