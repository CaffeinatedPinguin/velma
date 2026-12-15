# PowerShell may find WSL's bash.exe first. Use Git for Windows tools for Make only.
GIT_USR_BIN := $(subst /sh.exe,,$(shell git var GIT_SHELL_PATH))
ifneq ($(GIT_USR_BIN),)
export PATH := $(GIT_USR_BIN);$(PATH)
endif
SHELL := bash
export DEV_UID := 0
export DEV_GID := 0
export DEV_DOCKER_GID := 0
