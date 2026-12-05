# velma

Osobista aplikacja do notatek, tagów, zadań (listy, kanban, powtarzanie, przypomnienia) i płatności
(usługi, rozliczenia, prognoza). Każdy użytkownik widzi wyłącznie własne dane.

Status: **w budowie**. Repozytorium zawiera na razie dokumentację fundamentu; kod powstaje etapami
według [roadmapy](docs/specs/roadmap.md).

## Stack

- Serwer: Java 25, Spring Boot 4.x, Spring MVC, Spring Data JPA (Hibernate), Liquibase, PostgreSQL,
  Spring Security (OIDC + konta lokalne), Spring Session JDBC, springdoc-openapi.
- Frontend: React 19, Vite, TypeScript, Mantine 9, TanStack Router i Query, i18next (PL + EN),
  klient API generowany z kontraktu OpenAPI.
- Wdrożenie: dwa obrazy Dockera (serwer API i nginx z zbudowanym frontendem) i `docker compose`
  z PostgreSQL.

Szczegóły i uzasadnienia: [docs/index.md](docs/index.md).

## Licencja

[AGPL-3.0-or-later](LICENSE).
