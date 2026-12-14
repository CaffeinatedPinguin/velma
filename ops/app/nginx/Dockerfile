# The edge of the deployment: the built frontend and the only published port.
# The server image remains the distroless one from the repository root.
FROM nginxinc/nginx-unprivileged:1.30.6-alpine-slim@sha256:5d8bb9437d74a600ec5dbf90c035451c724dc33eac8d3a71078f6f8612c345f6

COPY ops/app/nginx/security-headers.conf /etc/nginx/security-headers.conf
COPY ops/app/nginx/proxy-params.conf /etc/nginx/proxy-params.conf
COPY ops/app/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY frontend/dist/ /usr/share/nginx/html/

# The base image already runs as the nginx user; the explicit UID makes the container user checkable.
USER 101
EXPOSE 8080
