# 0008 — Frontend: układ kodu, granice funkcji, i18n i makiety

- Status: accepted
- Date: 2026-11-30
- Superseded-by: none

## Context

Obecny frontend ma polskie teksty w kodzie, ręczny klient API, ręczne schematy Zod bez sprawdzenia
z kontraktem, workspace pnpm z kilkoma pakietami i globalny store. Dobre elementy, które
przenosimy: jeden właściciel szkicu edytora nad przełącznikiem desktop/mobile, przeciąganie
uchwytem dla precyzyjnego wskaźnika i przytrzymaniem na telefonie, z menu jako alternatywą,
bezpieczne przekierowanie po logowaniu i data
biznesowa zmieniająca się o północy. Układ kodu pochodzi z ADR 0004, 0006 i 0009 wakey. Decyzje
zapadły w grill-me 2026-11-30 (D10, D15).

## Decision

### Układ kodu

```text
frontend/src/
  app/       main.tsx, providery, router.ts, queryClient.ts, i18n.ts,
             shell/ (sidebar desktop, dolny pasek mobile, nagłówek)
  routes/    definicje tras w kodzie (createRoute), walidacja search params, guard sesji
  features/  auth, settings, tags, notes, search, tasks, payments, vault
  shared/    api/ (axios, ApiException, formErrors, operationPath, generated/),
             config/ (appConfig), theme/ (tokeny), ui/ (neutralne komponenty)
  test/      renderApp, mockApi, builders, testy konwencji
```

- `app/` jest jedynym miejscem, które spina pozostałe katalogi.
- `routes/`: tylko trasy — walidacja parametrów (Zod), ochrona i render jednego widoku z funkcji.
- `features/<x>/`: publiczne wejście to wyłącznie `index.ts`. W środku: `api/<x>.schemas.ts`
  (Zod + `satisfies` z typem z kontraktu), `api/<x>.api.ts` (transport), `api/<x>.queries.ts`
  (klucze i `queryOptions`), komponenty, `i18n.ts`, testy.
- `shared/` nie importuje `app`, `routes` ani `features`; `features` nie importują `app`
  ani `routes`.
- `shared/config` eksportuje zamrożony `appConfig`. Tylko ten katalog może czytać `import.meta.env`
  (reguła ESLint); dziś aplikacja nie czyta żadnej zmiennej, a pierwsza taka zmienna dostaje
  walidację Zodem.
- Bez `zustand`, `oidc-client-ts` i workspace pnpm; stan serwera trzyma TanStack Query, stan
  nawigacji URL (TanStack Router), stan lokalny komponenty.

### Granice funkcji
- Zależności między funkcjami tylko przez `index.ts` i tylko z mapy `allowedFeatureDependencies`
  w `frontend/eslint.config.js`:

| Funkcja | Może importować |
|---|---|
| `notes` | `tags`, `vault` |
| `tasks` | `tags` |
| `payments` | `tags` |
| `search` | `notes`, `tasks`, `tags` |
| `settings` | `auth` |

- Wspólny komponent załączników (notatki, zadania, płatności) mieszka w `shared/ui`, a dane
  dostaje przez propsy; nie jest funkcją.
- Nowa krawędź to wpis w mapie i w tej tabeli w tym samym pull requeście.

### Klient API
- Generowany z `api/openapi/public.json` przez `scripts/generate-api.mjs`, z `--check` w `build`,
  `typecheck` i `test`. Szczegóły: [0004](0004-api-contract.md).

### Sesja i nawigacja
- Jedno źródło sesji: zapytanie `me` (TanStack Query). Trasy chronione sprawdzają je w
  `beforeLoad`; 401 → `redirect` na `/login?redirectTo=<ścieżka>`.
- Wygaśnięcie sesji w trakcie pracy obsługuje jeden `onError` w `QueryCache` i `MutationCache`
  (`app/queryClient.ts`); komponenty nie mają własnych efektów przekierowujących.
- `redirectTo` przechodzi przez `sanitizeInternalRedirect`: tylko ścieżka względna tego samego
  originu, inaczej `/` ([0005](0005-auth-and-security.md)).
- `useBusinessDate` w `shared`: data „dziś” w strefie osoby z profilu; zmienia się o północy i przy
  powrocie do karty. Ekrany Dziś, Nadchodzące i dashboard płatności biorą „dziś” tylko stąd.
  Odświeżanie robi TanStack Query: `refetchInterval` równy czasowi do najbliższej lokalnej północy
  w strefie osoby oraz odświeżenie przy powrocie fokusu. Bez `setTimeout` i `setInterval`.

### i18n (D10)
- **PL + EN od pierwszego ekranu** przez i18next + react-i18next. Język wybiera osoba w
  ustawieniach (zapisany na serwerze). Gdy osoba nie ma zapisanego języka, interfejs bierze język
  przeglądarki, gdy jest PL albo EN, inaczej PL; tej wartości domyślnej serwer nie zapisuje.
- Każda funkcja ma jeden plik `i18n.ts` z tekstami PL i EN; test konwencji sprawdza, że oba języki mają
  te same klucze.
- API zwraca kody błędów, nie teksty; frontend tłumaczy `code` i `params`
  ([0004](0004-api-contract.md)).
- Daty, liczby i kwoty formatuje `Intl` / dayjs według wybranego języka; kwota zawsze z walutą.

### Mobile i edytory
- Mobile < 768 px; cele dotyku 44 px. Mobile to osobny układ, nie ściśnięty desktop.
- Desktop: edycja w panelu inspektora po prawej stronie obszaru roboczego. Mobile: osobna strona
  edytora albo arkusz.
- Desktop i mobile mogą mieć osobne komponenty prezentacji, ale współdzielą logikę, walidację,
  zapytania i mutacje. **Szkic edytora ma jednego właściciela** nad przełącznikiem desktop/mobile,
  więc zmiana szerokości okna nie gubi wpisanych danych.
- Zamknięcie czystego edytora nie pyta o potwierdzenie; pyta tylko edytor ze zmianami.
- Przeciąganie (dnd-kit): precyzyjny wskaźnik (`(hover: hover) and (pointer: fine)`) przeciąga
  uchwytem ⋮⋮; na telefonie listy — a w przyszłości zadania w widoku listy — przeciąga się
  przytrzymaniem wiersza. W kanbanie na telefonie przenoszenia przeciąganiem nie ma. Menu
  („Przenieś wyżej/niżej”, „Przenieś do kolumny”) jest alternatywą zawsze.

### Makiety (D15)
- Każdy etap z ekranami zaczyna się falą makiet: statyczne pliki HTML w `docs/specs/screens/*.html`
  (format wakey), desktop i telefon, wszystkie stany (pusty, ładowanie, błąd, lista, edycja),
  oba motywy. Punktem wyjścia jest obecny UI aplikacji.
- Ekran powstaje dopiero z makiety zaakceptowanej przez właściciela. Zmiana zachowania ekranu
  zaczyna się od zmiany makiety.

## Consequences

- Dwa języki od początku podwajają pracę nad tekstami, ale nie wymagają później przeglądu każdego
  ekranu.
- Generowany klient i `satisfies` sprawiają, że zmiana kontraktu bez zmiany frontendu nie
  przechodzi kompilacji.
- Fala makiet opóźnia pierwszy ekran etapu, ale ekrany nie są przerabiane po fakcie.

## Links

- [0004-api-contract.md](0004-api-contract.md), [0005-auth-and-security.md](0005-auth-and-security.md), [0006-static-checks.md](0006-static-checks.md), [0009-theme.md](0009-theme.md)
- [roadmap.md](../specs/roadmap.md)
