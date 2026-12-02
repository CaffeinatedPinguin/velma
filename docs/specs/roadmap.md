# Roadmapa etapów 0–6

Ten dokument mówi, **w jakiej kolejności** powstają funkcje z
[product-features.md](product-features.md). Etapy i fale ustalono 2026-11-30. Każdy etap to issue
nadrzędne na tablicy GitHub Projects, każda fala to jego sub-issue.

## Reguły układania

1. **Najpierw to, co później jest drogie.** Elementy przekrojowe, które dotykają wszystkich tabel,
   zapisów albo ekranów (kontrakt błędów, i18n, motyw, izolacja właściciela, strefy czasowe,
   wzorzec roszczeń w tle, port plików), wchodzą do etapów 0–1. Dorobione później wymagałyby
   przepisania każdego modułu i ekranu.
2. **Bezpieczeństwo od pierwszego żądania**, a nie przed publikacją.
3. **Potem funkcje w kolejności właściciela:** notatki + tagi → zadania → płatności.
4. **Fala jest pionowa:** dowozi API razem z ekranem. Fala bez ekranu to wyjątek dla fundamentu.
5. **Etap jest skończony,** gdy jego zakres działa na PostgreSQL i przechodzi wszystkie sprawdzenia
   statyczne.

## Etapy

| Etap | Zakres | Po etapie |
|---|---|---|
| **0. Fundament techniczny** | Repo i baseline, ADR, szkielet serwera i frontendu ze wszystkimi regułami statycznymi, CI, obraz Dockera i compose. Bez funkcji. | `./mvnw verify` i `pnpm format:check lint typecheck test build` zielone w CI; obraz startuje z compose i odpowiada na `/healthz`. |
| **1. Fundament platformy** | Kontrakt API, logowanie OIDC i lokalne, sesje, audyt bezpieczeństwa, profil (strefa, język), motyw, i18n, szkielet UI, zadania w tle i powiadomienia, pliki. | Zalogowany użytkownik (OIDC i lokalny) widzi szkielet, zmienia strefę, język i motyw, widzi i kończy swoje sesje; wszystkie testy bezpieczeństwa zielone. |
| **2. Notatki, tagi, wyszukiwanie** | Katalog tagów, notatki z dopisywaniem i flagami, załączniki notatek, wyszukiwanie. | Notatki zastępują obecną wersję aplikacji w codziennym użyciu. |
| **3. Zadania, listy, kanban** | Listy i wirtualna Skrzynka, zadania z harmonogramem i strefą, powtarzanie i wystąpienia, przypomnienia, kanban, kolejność, załączniki i wyszukiwanie zadań. | Zadania zastępują obecną wersję aplikacji. |
| **4. Płatności** | Metody, ustawienia, usługi z harmonogramem, materializacja, wystąpienia i rozliczanie, dashboard i prognoza, sesja rozliczania, przypomnienia płatności. | Przełączenie: obraz wdrożony, obecna wersja aplikacji tylko do odczytu, potem archiwum (bez migracji danych). |
| **5. Kanały powiadomień** | Decyzja właściciela o kanałach, implementacje `NotificationChannel`, ekran konfiguracji kanału. | Przypomnienia trafiają poza log. |
| **6. Tokeny API (i decyzja o MCP)** | Tokeny `vl_` z zakresem, research i ADR o MCP. | Skrypty mają dostęp do API bez sesji przeglądarki. |

## Zasady dla etapów

- Kolejność fal w etapie jest obowiązująca (zależności).
- Makiety są osobną falą na początku każdego etapu z ekranami (1b, 2a, 3a, 4a): wszystkie ekrany
  etapu w `docs/specs/screens/`, desktop i telefon, wszystkie stany, oba motywy, na bazie obecnego
  UI aplikacji ([0008](../decisions/0008-frontend.md)). Fala z ekranem startuje po akceptacji makiet
  przez właściciela.
- Każde issue fali ma sekcje: Cel, Zakres, Architektura (moduł, pakiety, publiczne typy, zależności
  modułów), Bezpieczeństwo (zagrożenia + test, który je zamyka), Dowód (nazwane testy i komendy),
  Poza zakresem, oraz Definition of done poniżej.
- Reguły zachowań z obecnej wersji aplikacji autor issue przepisuje własnymi słowami, bez ścieżek
  i nazw prywatnych repozytoriów.

## Definition of done (każda fala)

- `./mvnw verify` zielone (Spotless, Error Prone + NullAway, Checkstyle, ArchUnit, testy jednostkowe
  i integracyjne na PostgreSQL).
- `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build` zielone; klient API
  wygenerowany z aktualnego `public.json` (`--check`).
- Zmieniony kontrakt API zapisany w `api/openapi/public.json` w tym samym pull requeście; każda nowa
  operacja ma `operationId`, opisane błędy i jest objęta `OwnerIsolationContractTest`.
- Każde nowe miejsce zależne od PostgreSQL ma marker `postgres-only` i wiersz w tabeli
  [0007](../decisions/0007-postgresql-only.md).
- Każdy nowy tekst UI w PL i EN; ekran zgodny z zaakceptowaną makietą, działa poniżej 768 px, cele
  dotyku 44 px.
- Nowa reguła ADR sprawdzalna statycznie jest regułą narzędzia, nie komentarzem.
- Brak nazw prywatnych projektów, ścieżek lokalnych i danych osobowych w zmianach.
- Pull request według konwencji, merge dopiero po zgodzie właściciela.

## Fale

| Fala | Zakres | Issue |
|---|---|---|
| 0a | Repo i baseline: publiczne repo według baseline `CaffeinatedPinguin/templates` (ustawienia, ruleset, `ci.yml`, Dependabot, pliki społeczności, AGPL), `AGENTS.md`, `docs/index.md` | |
| 0b | ADR 0001–0011, ta roadmapa, [product-features.md](product-features.md) | |
| 0c | Szkielet serwera: Maven + wrapper, `VelmaApplication`, Liquibase master, `application.yml` (wzorzec logów, limity sesji PostgreSQL w `connection-init-sql`, `fail-on-unknown-properties`, `open-in-view=false`), Actuator `/healthz`, wszystkie reguły statyczne i testy konwencji, `testsupport` | |
| 0d | Szkielet frontendu: Vite + TS strict + ESLint/Prettier, struktura `app/routes/features/shared/test`, `shared/config` z Zod, pusty router | |
| 0e | CI i obraz: `ci.yml` (server, frontend, linki w dokumentacji, konwencje, dependency-review, `ci-required`), `Dockerfile` (frontend w jarze, distroless/nonroot), `compose.yaml` (velma + postgres), test dymny `/healthz` | |
| 1a | Kontrakt API: moduł `web` (RFC 9457, `ErrorCode`, `CommonError`, `PageQuery`/`PageResponse`, OpenAPI z błędami), `public.json` + `OpenApiContractTest`, generator klienta + `shared/api`, `ErrorCodeWireFormatTest` | |
| 1b | Makiety etapu 1: logowanie (OIDC + lokalne), szkielet (sidebar i górny pasek desktop, dolny pasek mobile „Dziś / Dodaj / Więcej”), ustawienia (profil, strefa, język, motyw, moje sesje), stany błędu i pusty | |
| 1c | Tożsamość i logowanie: `identity`, `security`, `audit`, `GET /api/v1/me`, lista i unieważnianie sesji; `SecurityFilterChainTest`, flagi ciasteczka, `OwnerIsolationContractTest` (bez limitów żądań — wycofane z etapu 1) | |
| 1d | Czas i profil: `Clock` + `TestClock`, strefa czasowa osoby (`GET/PUT/DELETE /api/v1/profile/timezone`), język osoby | |
| 1e | Szkielet UI: motyw (tokeny, auto/jasny/ciemny, kontrast), i18n PL/EN z testem kompletności, shell desktop/mobile, ekrany logowania i ustawień, `useBusinessDate`, `sanitizeInternalRedirect` | |
| 1f | Zadania w tle i powiadomienia: moduł `background` (runner, `BackgroundTask`, wzorzec roszczeń z testem równoległych roszczeń), moduł `notifications` (port, `LogNotificationChannel`, dostawy, backoff, retencja, tłumaczenie treści) | |
| 1g | Pliki: moduł `files` (`FileStorage`, `LocalDiskFileStorage`, SHA-256, limit 20 MB, biała lista, pobieranie attachment + sandbox + nosniff), wspólny przebieg załącznika | |
| 2a | Makiety etapu 2: tagi, notatki (lista, filtry, szczegóły, dopisywanie, edycja, załączniki), wyszukiwanie z `#tag`, Dodaj → Notatka / Dopisz do notatki | |
| 2b | Tagi: CRUD `/api/v1/tags`, unikalna nazwa znormalizowana, kolor, liczniki użycia, kaskada | |
| 2c | Notatki: CRUD `/api/v1/notes`, flagi, archiwum, idempotentne dopisywanie, tagi jednym zapytaniem | |
| 2d | Załączniki notatek i wspólny komponent załączników | |
| 2e | Wyszukiwanie: `GET /api/v1/search`, `LikePattern`, indeksy `pg_trgm`, filtry `#tag` | |
| 3a | Makiety etapu 3: Dziś, Nadchodzące, lista (lista / kanban), edytor zadania, arkusz „Ustaw termin”, listy i kolumny | |
| 3b | Listy: `/api/v1/task-lists`, kolejność list, Skrzynka jako stała pierwsza pozycja i filtr pustego `listId` | |
| 3c | Zadania: rdzeń i harmonogram (kształty, strefy, DST, przeterminowanie), ukończenie, archiwizacja, ekrany Dziś i Nadchodzące | |
| 3d | Powtarzanie i wystąpienia | |
| 3e | Przypomnienia zadań | |
| 3f | Kanban | |
| 3g | Kolejność zadań i przeciąganie | |
| 3h | Załączniki zadań i wyszukiwanie zadań oraz list | |
| 4a | Makiety etapu 4: dashboard, sesja rozliczania, usługi, metody, ustawienia przypomnień, szczegóły wystąpienia | |
| 4b | Metody płatności i ustawienia przypomnień | |
| 4c | Usługi i harmonogram, materializacja just-in-time, zmiana rytmu, zakończenie i odnowienie | |
| 4d | Wystąpienia: rozliczenie, auto-rozliczenie, wznowienie, korekta, jednorazowe i dodatkowe | |
| 4e | Dashboard i prognoza | |
| 4f | Sesja rozliczania i załączniki płatności | |
| 4g | Przypomnienia płatności | |
| 5a | Decyzja właściciela (ADR): które kanały i gdzie osoba konfiguruje adres lub klucz; sekrety tylko do zapisu | |
| 5b | Pierwszy kanał `NotificationChannel`, ekran konfiguracji, test kanału | |
| 5c | Drugi kanał `NotificationChannel`, ekran konfiguracji, test kanału | |
| 6a | Tokeny API: `vl_` + 32 bajty, SHA-256 w bazie, `Bearer`, bezstanowy łańcuch, zakres, lista i unieważnianie, limit żądań na token (wymaga limitera — decyzja przed 6a), audyt; `OwnerIsolationContractTest` z tokenami | |
| 6b | Research + ADR: czy i jak wystawić MCP na tych samych serwisach modułów | |

## Linki

- [product-features.md](product-features.md)
- [0001-stack.md](../decisions/0001-stack.md), [0002-server-architecture.md](../decisions/0002-server-architecture.md), [0004-api-contract.md](../decisions/0004-api-contract.md), [0005-auth-and-security.md](../decisions/0005-auth-and-security.md), [0008-frontend.md](../decisions/0008-frontend.md), [0010-background-and-notifications.md](../decisions/0010-background-and-notifications.md)
