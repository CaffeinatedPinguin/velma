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

## Konfiguracja

Zmienne środowiska operatora (wartości są tylko przykładowymi nazwami, nie sekretami):

- `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` — połączenie
  z PostgreSQL.
- `VELMA_NOTIFICATIONS_ENCRYPTION_PASSWORD`, `VELMA_NOTIFICATIONS_ENCRYPTION_SALT` — para klucza
  szyfrującego zapisane klucze Pushover; sól to wartość heksadecymalna (co najmniej 8 bajtów).
  Bez obu aplikacja wstaje, ale zapis kluczy Pushover jest odrzucany
  ([ADR 0013](docs/decisions/0013-notification-channels.md)).
- `VELMA_PUBLIC_URL` — publiczny adres aplikacji (http albo https); bez niego powiadomienia nie
  zawierają linku.

## Licencja

[AGPL-3.0-or-later](LICENSE).
