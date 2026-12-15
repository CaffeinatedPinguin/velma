# syntax=docker/dockerfile:1
FROM eclipse-temurin:25-jdk AS build
WORKDIR /build
# The wrapper checksum is for the zip distribution.
RUN apt-get update && apt-get install -y --no-install-recommends unzip ca-certificates && rm -rf /var/lib/apt/lists/*
COPY . .
RUN --mount=type=cache,id=velma-maven,target=/root/.m2,sharing=locked \
    CI=true sh mvnw -B -ntp -Dmaven.test.skip=true package
RUN jar tf server/target/velma-server.jar > /tmp/entries && \
    ! grep -E '^BOOT-INF/classes/((static|public|META-INF/resources|assets)/|.*\.(html|js|css)$)' /tmp/entries

FROM gcr.io/distroless/java25-debian13:nonroot@sha256:1824306a43ade0e23658a606e8b6bd4422778a5e5d437cfc7c4035dce32396ca

WORKDIR /app
COPY --from=build /build/server/target/velma-server.jar /app/velma-server.jar

USER nonroot
# The attachment volume is initialized from this image directory on first use. BuildKit creates a
# missing WORKDIR for the current user, and the placeholder file makes Docker copy the directory
# (with its nonroot owner) into the empty volume, so LocalDiskFileStorage can write there.
WORKDIR /data/files
COPY --chown=nonroot:nonroot <<EOF /data/files/.keep
This placeholder keeps the velma-files volume owned by the server user.
EOF
WORKDIR /app
# Production logs: one JSON line per entry in the Elastic Common Schema format.
ENV LOGGING_STRUCTURED_FORMAT_CONSOLE=ecs
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/velma-server.jar"]
