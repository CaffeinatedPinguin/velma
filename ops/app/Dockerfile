# syntax=docker/dockerfile:1
# The COPY heredoc and the WORKDIR ownership need BuildKit (Docker 20.10+ / BuildKit 0.9+).
FROM gcr.io/distroless/java25-debian13:nonroot@sha256:4618e7a1a1f5177222985347e1ffd503076f6be5837b89c8fd02800bd8551bde

WORKDIR /app
COPY server/target/velma-server.jar /app/velma-server.jar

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
