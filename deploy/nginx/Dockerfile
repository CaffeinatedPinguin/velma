# The edge of the deployment: the built frontend and the only published port.
# The server image remains the distroless one from the repository root.
FROM nginxinc/nginx-unprivileged:1.31.7-alpine-slim@sha256:a8cb0f33d51fa107c96fd2bd3a71aaf564ec131e9d2bdf8700944f0ed8b170d7

COPY deploy/nginx/security-headers.conf /etc/nginx/security-headers.conf
COPY deploy/nginx/proxy-params.conf /etc/nginx/proxy-params.conf
COPY deploy/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY frontend/dist/ /usr/share/nginx/html/

# The base image already runs as the nginx user; the explicit UID makes the container user checkable.
USER 101
EXPOSE 8080
