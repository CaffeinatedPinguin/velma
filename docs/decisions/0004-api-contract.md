# 0004 — Kontrakt HTTP API, błędy i klient frontendu

- Status: accepted
- Date: 2026-11-30
- Superseded-by: none

## Context

Obecna wersja aplikacji ma mieszane prefiksy ścieżek, ręcznie pisany klient API i schematy Zod
powielające typy bez sprawdzenia z kontraktem. Velma przejmuje kontrakt z ADR 0006 wakey: API-first,
kontrakt w repozytorium, błędy RFC 9457, generowany klient. Różnice: stronicowanie page/size
zamiast kursora (D12) i brak wersjonowania rekordów (D11). Decyzje zapadły w grill-me 2026-11-30
(D12, D21).

## Decision

### Styl
- REST zasobowy pod jednym prefiksem **`/api/v1`**. Akcje niebędące CRUD to podzasoby, np.
  `POST /api/v1/notes/{id}/append`, `PUT /api/v1/tasks/{id}/position`.
- Utworzenie: `201 Created` + nagłówek `Location`. Kasowanie: `204 No Content`. Akcje
  idempotentne z definicji (ukończenie ukończonego zadania daje 200 bez zmian).
- UI używa wyłącznie publicznego API; nie ma ukrytych endpointów.
- W ramach `v1` tylko zmiany addytywne; zmiana łamiąca oznacza `v2`.
- Prefiks `/api/v1` i ścieżki logowania są w jednym miejscu (`dev.velma.web.ApiPaths`); każdy
  moduł dokłada własne ścieżki w `<moduł>.web.<X>Paths`. Testy kontraktu używają literałów, żeby
  zmiana ścieżki w kodzie je wywróciła.

### Kontrakt OpenAPI
- Code-first przez **springdoc-openapi** (kontrolery, rekordy DTO, adnotacje Bean Validation).
- Kontrakt zapisany w `api/openapi/public.json`. `OpenApiContractTest` (MockMvc) pobiera dokument
  i porównuje go z plikiem; każda różnica to czerwony build. Test wymaga też, żeby każda operacja
  miała udokumentowane odpowiedzi błędów.
- Każda operacja ma unikalne, stabilne `operationId`. Adnotacje OpenAPI operacji siedzą w
  meta-adnotacji `*Operation` w `<moduł>.web` (jedna na endpoint), a nie bezpośrednio na metodzie.
- Zmieniony kontrakt trafia do `public.json` w tym samym pull requeście co kod.

### DTO i walidacja
- DTO API to zawsze osobne rekordy w `<moduł>.web` (`*Request`, `*Response`); mapowanie ręczne.
- `spring.jackson.deserialization.fail-on-unknown-properties=true`: nieznane pole w żądaniu = 400
  (ochrona przed mass assignment).
- Bean Validation sprawdza kształt danych; reguły biznesowe żyją w serwisie albo `domain` i zwracają
  błąd w tym samym formacie.

### Błędy (D21)
- Każdy błąd ma format **RFC 9457 Problem Details** (`application/problem+json`, Springowy
  `ProblemDetail`) z rozszerzeniami:
  - `code`: stabilny kod maszynowy;
  - `errors[]`: lista `{ pointer, code, params }` dla pól.
- Pole `detail` jest po angielsku. Frontend tłumaczy `code` i `params` na PL/EN.
- Moduł deklaruje kody w enumie `<Moduł>Error implements ErrorCode` (kod + `HttpStatus`) i rzuca
  jeden `ApiException`. Wspólne kody są w `CommonError`. Jeden `ApiExceptionHandler`
  (`@RestControllerAdvice`) w `dev.velma.web`.
- Odpowiedź nigdy nie zawiera stack trace'ów, nazw hostów ani SQL.
- Statusy:

| Status | Kiedy |
|---|---|
| 400 | walidacja, nieznane pole, nieznane pole sortowania, czas w luce DST |
| 401 | brak uwierzytelnienia |
| 403 | odrzucony CSRF, odmowa w filtrze bezpieczeństwa |
| 404 | brak zasobu, **także rekord innej osoby** |
| 409 | tylko konflikt biznesowy (duplikat nazwy tagu, ten sam `requestId` z inną treścią, archiwalna notatka, podwójne odnowienie, ręczne rozliczenie już rozliczonego wystąpienia — `OCCURRENCE_ALREADY_SETTLED`) |
| 413 | za duży plik |
| 429 | limit; zawsze z nagłówkiem `Retry-After` |

Aplikacja nie ma własnego limitera, więc kontrakt dokumentuje 401 dla operacji wymagających sesji oraz dla publicznego logowania, które samo odpowiada 401, 403 dla metod innych niż bezpieczne chronionych CSRF oraz dla listy kont wymagającej roli ADMIN, a 429 wyłącznie jako odpowiedź proxy.

- Testy: `ErrorCodeWireFormatTest` (kody na drucie), `ConstraintErrorCodesTest` (ograniczenia
  bazy mapowane na kody), `ControllersUseSpringHttpStatusTest`.

### Stronicowanie (D12)
- Lista: `GET …?page=0&size=50&sort=pole,asc`. Odpowiedź to własny rekord
  `PageResponse{items, page, size, totalElements, totalPages}`, nie Springowy `Page`.
- `size` domyślnie 50, maksymalnie 100; `page` od 0. Parametry w rekordzie `PageQuery` z `@Valid`.
- Sortowanie tylko po polach z białej listy danego endpointu; nieznane pole = 400.
- Filtry to jawne parametry per endpoint, bez RSQL i OData.
- Wyjątkiem jest `GET /api/v1/me/sessions`: lista własnych sesji jest z natury krótka, więc zwraca
  całą listę bez stronicowania.

### Idempotencja
- Frontend nie ponawia mutacji sam.
- Akcje są idempotentne z definicji albo niosą jawny klucz w treści, gdy ponowienie mogłoby
  zdublować dane (dopisywanie do notatki: `requestId`, [product-features.md](../specs/product-features.md)).
- Bez nagłówka `Idempotency-Key` i bez `version` w żądaniach.

### Klient API we frontendzie
- `openapi-typescript` plus skrypt `frontend/scripts/generate-api.mjs` (z wakey) generuje z
  `api/openapi/public.json`: `schema.ts`, `contract.ts` (ścieżki per `operationId`), `types.ts`,
  stałe enumów i limity pól. Tryb `--check` wykrywa dryf i jest podpięty pod `build`,
  `typecheck` i `test`.
- Schematy Zod w `features/*/api/*.schemas.ts` mają **zawsze** `satisfies z.ZodType<typ z kontraktu>`.
- `*.api.ts`: transport i `schema.parse`; `*.queries.ts`: klucze, cache, unieważnianie.
- Jeden klient **axios** w `shared/api`: 401 jako zdarzenie wygaśnięcia sesji, normalizacja
  Problem Details do `ApiException`, anulowanie żądań. axios sam przepisuje ciasteczko `XSRF-TOKEN`
  do nagłówka `X-XSRF-TOKEN`.
- Ścieżki tylko z `contract.<operacja>.path`, kody błędów tylko ze stałych kontraktu — lint
  odrzuca literały ([0006](0006-static-checks.md)).

## Consequences

- page/size daje numery stron i sumy kosztem `COUNT` przy każdej liście; przy danych jednej osoby
  to akceptowalne.
- Bez oasdiff zmianę łamiącą w `v1` wyłapie tylko review diffu `public.json`.
- Każda nowa operacja z `{id}` automatycznie wchodzi do `OwnerIsolationContractTest`
  ([0005](0005-auth-and-security.md)).

## Links

- [0002-server-architecture.md](0002-server-architecture.md), [0005-auth-and-security.md](0005-auth-and-security.md), [0006-static-checks.md](0006-static-checks.md), [0008-frontend.md](0008-frontend.md)
