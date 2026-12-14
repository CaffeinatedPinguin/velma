# 0001 — Stack, repozytorium i wdrożenie

- Status: accepted
- Date: 2026-11-30
- Superseded-by: [0012](0012-nginx-edge.md) — sekcja „Wdrożenie” (dwa obrazy)

## Context

Velma to osobista aplikacja: notatki, tagi, zadania z listami i kanbanem oraz płatności. Obecna
wersja aplikacji ma backend i frontend w dwóch osobnych, prywatnych repozytoriach, ręcznie pisany
klient API i polskie teksty w kodzie. Właściciel chce napisać ją od zera w jednym publicznym
repozytorium, na architekturze publicznego projektu
[wakey](https://github.com/CaffeinatedPinguin/wakey): moduły według funkcji, reguły pilnowane
statycznie, kontrakt OpenAPI w repozytorium i generowany klient frontendu. Decyzje zapadły w
grill-me 2026-11-30 (D1, D2, D7, D8, D18, D22).

Zasada właściciela: rzeczy nietrywialne albo wrażliwe na bezpieczeństwo robi sprawdzona biblioteka
z długim wsparciem; rzeczy trywialne piszemy sami. Każda nowa zależność wymaga zgody właściciela.

## Decision

### Repozytorium i nazwy
- Jedno publiczne monorepo GitHub `CaffeinatedPinguin/velma`: `server/` (Maven + Maven Wrapper),
  `frontend/` (pnpm, jeden pakiet, bez workspace), `api/openapi/public.json` (kontrakt), `docs/`,
  `config/checkstyle/`.
- Ustawienia, ruleset i pliki społeczności z baseline publicznego repozytorium
  `CaffeinatedPinguin/templates`. Pull requesty tylko od współpracowników.
- Licencja **AGPL-3.0-or-later**.
- Nazwy: pakiet główny Javy i `groupId` `dev.velma`; konfiguracja `velma.*`, w zmiennych
  środowiska `VELMA_*`; obraz `ghcr.io/<owner>/velma`; prefiks tokenów API `vl_` (etap 6).
- Język: kod, commity, pull requesty i issue po angielsku; dokumentacja (ADR, specs) po polsku;
  interfejs PL + EN ([0008](0008-frontend.md)).
- Repozytorium jest publiczne: żadnych nazw innych projektów właściciela, ścieżek lokalnych, nazw
  hostów, loginów, e-maili ani danych osobowych. Zachowania z obecnej wersji aplikacji przepisujemy
  własnymi słowami.

### Zakres i dane
- Kolejność funkcji: zadania + tagi + listy + kanban → kanały powiadomień → notatki + wyszukiwanie → płatności
  ([roadmap.md](../specs/roadmap.md)). Kalendarz jest poza zakresem.
- Start od zera, **bez migracji danych** z obecnej wersji aplikacji. Schemat projektujemy swobodnie.
- Obecna wersja aplikacji działa do przełączenia (po etapie 5), potem tylko do odczytu, a na końcu
  trafia do archiwum.

### Serwer
- Java 25 LTS, Spring Boot 4.x, Spring MVC na Tomcacie z wątkami wirtualnymi. Dokładna wersja Boota:
  ta sama, której używa `main` wakey w dniu fali 0c. Bez WebFluxa.
- Persystencja: Spring Data JPA (Hibernate) + Liquibase, tylko PostgreSQL
  ([0003](0003-persistence-jpa.md), [0007](0007-postgresql-only.md)).
- Obserwowalność: Spring Boot Actuator, wystawiony tylko health (`/healthz` dla Dockera).

### Frontend
- React 19, Vite, TypeScript strict, Mantine 9, TanStack Router i Query, i18next. Szczegóły:
  [0008](0008-frontend.md).

### Wdrożenie
- **Dwa obrazy Dockera**: obraz serwera (distroless/nonroot) oraz obraz nginx
  (`nginxinc/nginx-unprivileged`, nonroot), który serwuje zbudowany frontend i proxuje API. Jeden
  origin nadal obowiązuje ([0012](0012-nginx-edge.md)).
- `ops/app/compose.yaml`: usługa velma + usługa nginx + usługa PostgreSQL. Publiczny jest tylko port nginx;
  serwer ufa wyłącznie loopbackowi i stałemu adresowi nginx ([0012](0012-nginx-edge.md)). Bez
  Kubernetesa i Helma.
- Jedna instancja. Zadania w tle są mimo to bezpieczne dla wielu instancji dzięki roszczeniom
  w bazie (`FOR UPDATE SKIP LOCKED`), **bez wyboru lidera** ([0010](0010-background-and-notifications.md)).

### Zależności (zatwierdzone 2026-11-30)

| Gdzie | Zależność | Uwagi |
|---|---|---|
| server | Spring Boot (web, security, oauth2-client, session-jdbc, data-jpa, validation, actuator), Liquibase, sterownik PostgreSQL, springdoc-openapi-starter-webmvc-api, Bucket4j (core + caffeine), Lombok, Error Prone, NullAway, JSpecify | wersje jak w wakey w dniu startu; `data-jpa` zamiast `data-jdbc` |
| server test | Testcontainers PostgreSQL, spring-boot-testcontainers, ArchUnit, spring-security-test, obraz `ghcr.io/navikt/mock-oauth2-server:7.0.1` | jak wakey |
| build | Spotless (palantir-java-format), Checkstyle | jak wakey |
| frontend | react, react-dom, @mantine/core, @mantine/hooks, @mantine/form, @mantine/notifications, @mantine/modals, @tabler/icons-react, @tanstack/react-router, @tanstack/react-query, axios, zod, i18next, react-i18next, @fontsource/* | jak wakey |
| frontend (nowe względem wakey) | @mantine/dates, dayjs (z wtyczkami utc i timezone), @dnd-kit/core, @dnd-kit/sortable, @dnd-kit/utilities | wybór daty i godziny, strefy czasowe, przeciąganie |
| frontend dev | vite, vitest, jsdom, Testing Library, openapi-typescript, eslint, typescript-eslint, eslint-plugin-import-x, eslint-plugin-react-hooks, eslint-plugin-react-refresh, prettier | jak wakey |

- Każda inna zależność, wersja albo plugin wymaga pytania właściciela przed dodaniem.
- Przed użyciem opcji konfiguracji, flagi czy API sprawdź ją w dokumentacji dokładnie tej wersji,
  która jest w `pom.xml` / `package.json`.
- Bez Spring Modulith, MapStruct, H2, zustand, oidc-client-ts.

## Consequences

- Jeden toolchain na stronę (Maven, pnpm) w jednym repozytorium; zmiana kontraktu API i ekranu to
  jeden pull request.
- Jeden origin upraszcza CSP, CSRF i ciasteczka ([0005](0005-auth-and-security.md)); za to wdrożenie
  buduje dwa obrazy ([0012](0012-nginx-edge.md)).
- Liquibase Community ma licencję FSL-1.1-ALv2 (nie OSI); zaakceptowana świadomie jak w wakey.
- AGPL może ograniczyć ponowne użycie kodu w firmach, które jej zakazują; to świadomy wybór.
- Brak migracji danych oznacza ręczne przeniesienie tego, co właściciel chce zachować.

## Links

- [0002-server-architecture.md](0002-server-architecture.md), [0003-persistence-jpa.md](0003-persistence-jpa.md), [0008-frontend.md](0008-frontend.md)
- [roadmap.md](../specs/roadmap.md)
