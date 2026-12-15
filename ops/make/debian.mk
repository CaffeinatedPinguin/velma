# Debian and other Linux hosts. Match ownership on bind mounts and the Docker socket.
SHELL := /bin/bash
export DEV_UID := $(shell id -u)
export DEV_GID := $(shell id -g)
export DEV_DOCKER_GID := $(shell stat -c '%g' /var/run/docker.sock 2>/dev/null || echo 0)
