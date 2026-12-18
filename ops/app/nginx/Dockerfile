# syntax=docker/dockerfile:1
FROM node:26 AS build
WORKDIR /build/frontend
COPY frontend/package.json frontend/pnpm-lock.yaml frontend/pnpm-workspace.yaml ./
RUN --mount=type=cache,id=velma-pnpm,target=/pnpm/store,sharing=locked \
    npm install -g "$(node -p 'require("./package.json").packageManager')" && \
    pnpm install --frozen-lockfile --store-dir /pnpm/store
COPY api/openapi/public.json ../api/openapi/public.json
COPY frontend/ ./
RUN pnpm build

FROM nginxinc/nginx-unprivileged:1.30.6-alpine-slim@sha256:5d8bb9437d74a600ec5dbf90c035451c724dc33eac8d3a71078f6f8612c345f6

COPY ops/app/nginx/security-headers.conf /etc/nginx/security-headers.conf
COPY ops/app/nginx/proxy-params.conf /etc/nginx/proxy-params.conf
COPY ops/app/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /build/frontend/dist/ /usr/share/nginx/html/

# The base image already runs as the nginx user; the explicit UID makes the container user checkable.
USER 101
EXPOSE 8080
HEALTHCHECK --interval=15s --start-period=75s --start-interval=5s --timeout=4s --retries=3 \
    CMD ["wget", "-q", "-T", "3", "-O", "/dev/null", "http://127.0.0.1:8080/healthz"]
