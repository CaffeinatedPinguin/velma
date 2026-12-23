# 0005 — Logowanie, dostęp i bezpieczeństwo

- Status: accepted
- Date: 2026-11-30
- Superseded-by: none

## Context

Velma przechowuje prywatne notatki, zadania i dane płatności, a repozytorium jest publiczne.
Bezpieczeństwo ma działać od pierwszego żądania i być udowodnione testami, nie konfiguracją.
Model logowania pochodzi z ADR 0006 wakey (OIDC po stronie serwera, sesja w bazie, żadnych tokenów
w przeglądarce); velma dokłada konta lokalne w PostgreSQL, bo część instalacji nie ma dostawcy
OIDC. Rola ADMIN pozwala zarządzać kontami. Dane aplikacji nadal należą do jednej osoby. Decyzje zapadły
w grill-me 2026-11-30 (D4, D5, D16, D17, D20).

## Decision

### BARDZO WAŻNE: sprawdzone mechanizmy zamiast własnych
- Walidacja i parsowanie danych z zewnątrz (adresy URL, ścieżki, nagłówki, typy plików),
  kryptografia, escapowanie, sesje i dostęp opierają się na sprawdzonych mechanizmach: Spring
  Security, Spring Framework, JDK albo biblioteka z listy w [0001](0001-stack.md). Nie piszemy
  własnych parserów, regexów ani list zakazanych fragmentów (`contains`, `startsWith`) jako
  zabezpieczenia.
- Przed napisaniem czegokolwiek własnego sprawdź, co daje zainstalowana wersja, i potwierdź
  zachowanie w jej dokumentacji, źródłach albo teście; nazwa metody nie wystarcza (np.
  `UrlUtils.isValidRedirectUrl` ze Spring Security przyjmuje `//host` i adresy absolutne).
- Gdy gotowego mechanizmu nie ma albo trzeba nowej zależności, decyduje właściciel. Własny warunek,
  jeśli konieczny, jest najmniejszy, ma w komentarzu powód i tabelę testów z przypadkami ataku.
- Przeniesienie albo wydzielenie istniejącego kodu bezpieczeństwa nie zwalnia z tej oceny.

### Logowanie (D4)
- **OIDC po stronie serwera:** Spring Security `oauth2-client` z PKCE. Rejestracja ma identyfikator
  `oidc` (`/oauth2/authorization/oidc`) i jest konfigurowana wyłącznie właściwościami Springa
  (`spring.security.oauth2.client.registration.oidc.*`, `...provider.oidc.*`); w `application.yml`
  nie ma wartości dostawcy. Bez dostawcy aplikacja wstaje z samymi kontami lokalnymi. Jak włączyć
  PKCE w zainstalowanej wersji Spring Security, sprawdź w jej dokumentacji (w wakey: customizer
  rejestracji z `requireProofKey(true)`).
- **Konta lokalne** są w PostgreSQL. [Instrukcja operatora](../operations/local-accounts.md) opisuje
  import, pierwsze konto i nadanie ADMIN. Role USER i ADMIN należą do osoby i obowiązują
  po logowaniu lokalnym oraz OIDC. Velma rozstrzyga o dostępie do `/api/v1/admin/**` przez
  Spring Security i `hasRole("ADMIN")`. Każde żądanie administracyjne pobiera bieżące role osoby
  z bazy również dla już otwartych sesji. Nie ma publicznej rejestracji ani resetu przez e-mail.
- **Hasło tymczasowe** administrator nadaje przy utworzeniu konta i resecie. Po lokalnym logowaniu
  dostępne są wtedy tylko `GET /api/v1/me`, `POST /api/v1/me/change-password` i wylogowanie.
  Pozostałe operacje zwracają 403 z kodem `password_change_required`. Logowanie przez OIDC
  pozostaje niezależne. Zmiana własnego hasła wymaga aktualnego hasła i odmiennego nowego.
  Nowe hasła mają co najmniej 15 znaków. Reset kończy wszystkie sesje osoby, zmiana własnego
  hasła zachowuje bieżącą sesję po rotacji i kończy pozostałe.
- Hasła lokalne: hasło dłuższe niż 72 bajty w UTF-8 jest odrzucane; dla nieznanego loginu serwer
  porównuje hasło z atrapą bcrypt o koszcie 12. Ten sam koszt stosuje dla nowych haseł.
  Import również wymaga kosztu 12. Dla innego kosztu operator ustawia hasło tymczasowe.
- **Tożsamość OIDC:** osoba (`Person`) jest powiązana z parą `(issuer, wartość claimu)`. Domyślnie claim
  to `sub`, więc kluczem jest para `(iss, sub)`, którą OIDC gwarantuje jako stabilną i unikalną;
  `preferred_username` może się zmienić albo zostać przydzielony innej osobie. Claim jest
  konfigurowalny (`velma.security.identity-claim`); jawne ustawienie `preferred_username` jest
  możliwe, ale świadomie rezygnuje z tej gwarancji. Pierwsze
  logowanie zakłada tylko osobę. Skrzynka jest listą wirtualną, więc nie powstaje
  ([0002](0002-server-architecture.md)). Ustawień płatności nie zakładamy; brak wiersza oznacza
  ustawienia domyślne. Wyścig dwóch pierwszych logowań kończy się jedną osobą (unikalny klucz +
  ponowny odczyt).
- Żadnych tokenów w przeglądarce: przeglądarka dostaje tylko ciasteczko sesji, a frontend nic nie
  wie o OIDC.
- Po logowaniu serwer przekierowuje wyłącznie na ścieżkę względną tego samego originu: zaczyna się
  od `/`, drugi znak nie jest `/` ani `\`, bez znaków sterujących; inaczej na `/`. Reguła
  (`web.ApplicationRelativeUrl`) ma warunki `Url.IsLocalUrl` z ASP.NET Core, bo JDK i Spring nie
  dają takiego sprawdzenia. Frontend (`sanitizeInternalRedirect`) jest ostrzejszy. Błąd
  logowania: przekierowanie na `/login?error` bez szczegółów.

- Audyt zapisuje `LOCAL_USER_CREATED` i `LOCAL_PASSWORD_RESET` z powodem `ADMIN_ACTION`,
  a `LOCAL_PASSWORD_CHANGED` z `USER_ACTION`. Odrzucenie starej sesji daje `ACCESS_DENIED`
  z `STALE_CREDENTIALS`. Blokada przed zmianą hasła ma w logu powód `password-change-required`.

### Sesje
- **Spring Session JDBC** w PostgreSQL; tabele tworzy Liquibase. Ciasteczko `SESSION` ma
  `HttpOnly; Secure; SameSite=Lax`. Id sesji zmienia się przy logowaniu przez Springowe
  `SessionAuthenticationStrategy` (`ChangeSessionIdAuthenticationStrategy` + rotacja tokenu CSRF
  z tego samego repozytorium co `csrf.spa()`); logowanie lokalne używa tej samej strategii.
- Limity: 30 min bezczynności (`spring.session.timeout`) i 12 h całkowicie
  (`velma.security.session-max-age`, filtr `SessionMaxAgeFilter` jak w wakey, bo Spring Session nie
  ma bezwzględnego wieku).
- „Moje sesje”: osoba widzi listę własnych sesji (utworzenie, ostatnia aktywność, przeglądarka,
  bieżąca) i może unieważnić dowolną z nich albo wszystkie poza bieżącą.
- Wylogowanie: tylko `POST /logout` z tokenem CSRF; odpowiedź 200 z `Clear-Site-Data: "cookies"`,
  bez przekierowania. `GET /logout` nie istnieje.

### Łańcuchy filtrów
- `@Order(1)` — **bezstanowy łańcuch tokenów API** (`Authorization: Bearer vl_…`). Filtr
  wyciąga bearer, `AuthenticationProvider` weryfikuje token przez publiczną operację `tokens`
  (wyszukanie po SHA-256, nie po wartości jawnej), a `ApiTokenAuthorizationManager` stosuje
  jawną listę dozwolonych operacji READ/WRITE z odmową domyślną. Łańcuch nie tworzy sesji,
  nie używa CSRF i nigdy nie sięga do ciasteczka sesji. Zarządzanie tokenami, sesjami,
  kontami, administracja i sejf pozostają wyłącznie w sesji przeglądarki.
- `@Order(2)` — **użytkownik**: `/api/v1/**`, `/oauth2/**`, `/login/oauth2/**`, `/logout`. `csrf.spa()`
  (ciasteczko `XSRF-TOKEN`, nagłówek `X-XSRF-TOKEN`); `/api/v1/**` bez sesji dostaje 401 zamiast
  przekierowania.
- `@Order(3)` — **domyślny**: `/healthz` oraz odczyt (GET/HEAD) publiczne, reszta `denyAll`. Serwer
  nie serwuje statyków; ścieżka nie-API dostaje 404 w kontrakcie błędów, a frontend serwuje nginx
  ([0012](0012-nginx-edge.md)). CSRF jest tu wyłączony: łańcuch nie loguje, więc anonimowy POST nie
  zakłada sesji i nie zostawia wiersza sesji w bazie.
- Request cache wyłączony.

### Dostęp tylko właściciela (D5)
- Każdy rekord ma `person_id`. Każde zapytanie zawęża `person_id` aktora (`CurrentUser`); cudzy
  rekord = **404**, tak samo jak nieistniejący. Bez przestrzeni, ról i współdzielenia.
- `OwnerIsolationContractTest` przechodzi wszystkie operacje z `api/openapi/public.json` mające
  `{id}` i sprawdza: 401 bez sesji, 404 dla zasobu innej osoby. Nowa operacja wchodzi do testu
  automatycznie.

### Audyt (D16)
- W bazie zapisujemy **tylko zdarzenia bezpieczeństwa z rozpoznaną osobą**: logowanie udane,
  utworzenie konta lokalnego, reset i zmiana hasła, wylogowanie, unieważnienie sesji, odmowa dostępu (403, odrzucony CSRF). Wpis ma czas, osobę,
  rodzaj, powód z zamkniętej listy i adres klienta.
- Zdarzenie bez osoby (anonimowe 403/CSRF, nieudane logowanie lokalne lub OIDC, także
  `AnonymousAuthenticationToken`) **nie trafia do bazy**. Zostaje w logu jako WARN z powodem
  i adresem klienta, bez loginu, hasła i tokenów. Odrzucenie żądania (403) ma dokładnie jeden WARN
  `request rejected` z powodem (`missing-csrf-token`, `invalid-csrf-token`, `forbidden`), metodą,
  ścieżką i adresem klienta — także wtedy, gdy osobę rozpoznano i wpis trafia do bazy. Decyzję
  o zapisie podejmuje jedno miejsce, `SecurityEventRecorder`, więc to samo odrzucenie nie daje
  dwóch WARN-ów.
- Powody (`reason`): `OIDC` dla logowania OIDC — udanego i nieudanego (rodzaj zdarzenia mówi, czy
  się udało; lokalne odrzucenie callbacku i błąd dostawcy mają ten sam powód), `LOCAL` i
  `BAD_CREDENTIALS` dla logowania kontem lokalnym, `USER_REQUEST` dla wylogowania, `ONE_SESSION`
  i `OTHER_SESSIONS` dla unieważnienia sesji oraz `CSRF_REJECTED` i `FORBIDDEN` dla odmowy dostępu.
- Odblokowanie i blokada sesji prywatnej to zdarzenia `PRIVATE_SESSION_UNLOCKED` i
  `PRIVATE_SESSION_LOCKED` (`USER_ACTION` albo `TIMEOUT`), zgłaszane przez przeglądarkę
  ([0014](0014-private-session.md)).
- Zmiany danych użytkownika idą tylko do logów aplikacji.
- Błąd zapisu audytu nie zmienia odpowiedzi 401/403.

### Tokeny API i MCP (D17)
- Token to `vl_` + 32 losowe bajty `SecureRandom` w URL-safe Base64 bez dopełnienia, pokazany
  w pełni tylko przy utworzeniu. W bazie (`api_token`) siedzi wyłącznie SHA-256 pełnej wartości,
  krótki prefiks do rozpoznania, nazwa, zakres `READ`/`WRITE`, czas utworzenia i ostatniego użycia
  (zapisywany najwyżej raz na minutę), opcjonalne wygaśnięcie (musi być w przyszłości) i unieważnienie;
  unikalny jest skrót. Weryfikacja wyszukuje po skrócie
  (bez porównywania jawnych wartości), odrzuca unieważnione, wygasłe i należące do konta
  z hasłem tymczasowym.
- Zakresy: `READ` obejmuje jawną listę odczytów bez zmian biznesowych (notatki, listy notatek,
  zadania, listy zadań, kolumny kanban, tagi, ustawienia powiadomień, pobranie pliku, profil);
  `WRITE` obejmuje także jawną listę zatwierdzonych zapisów tych modułów. Brak wpisu = 403;
  nowa trasa nie rozszerza uprawnień sama. Zarządzanie tokenami (`/api/v1/me/tokens`), sesjami,
  kontami, administracją i sejfem jest tylko w sesji. GET-y z efektami ubocznymi (historia usług
  #31, dashboard #33) nie są dopisywane do `READ`, dopóki zmieniają dane.
- `GET /api/v1/me/tokens` zwraca listę (bez skrótu i pełnej wartości), `POST` tworzy (201, pełny
  token w odpowiedzi jeden raz), `DELETE /api/v1/me/tokens/{id}` unieważnia (204, idempotentnie).
- Limit żądań per token działa przez port `RateLimiter` (klucz = niejawny odcisk SHA-256
  prezentowanego tokenu, niezależny od bazy i sprawdzany przed weryfikacją; nieudane próby mają
  osobny kubełek po adresie klienta; okno w pamięci procesu, wartości w
  `velma.security.token-rate-limit`), przekroczenie daje 429 z `Retry-After`.
- Audyt zapisuje utworzenie (`API_TOKEN_CREATED`), unieważnienie (`API_TOKEN_REVOKED`) i odrzucenie
  (`API_TOKEN_REJECTED` z powodem `INVALID_TOKEN` dla 401 lub `ACCESS_DENIED`/`FORBIDDEN` dla 403),
  zawsze z osobą i adresem klienta, nigdy z wartością tokenu ani hashem. Logi też nie zawierają
  wartości tokenu. Każda zmiana hasła lokalnego (reset administratora lub zmiana własna) unieważnia
  tokeny osoby w tej samej transakcji.
- MCP to osobna decyzja po tokenach (6b).

### Nagłówki
- Na wszystkich odpowiedziach: domyślne Springa plus
  `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`,
  `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- Odpowiedzi statyczne z nginx (także 404) mają ten sam zestaw nagłówków, zapisany w jednym pliku
  konfiguracji nginx; odpowiedzi serwera przechodzą przez proxy bez dublowania nagłówków
  ([0012](0012-nginx-edge.md)). Własne błędy brzegu (413, 502, 504) mają te same nagłówki i kształt
  `application/problem+json` co serwer.
- Wyjątek: odpowiedź pobrania pliku (`/api/v1/files/{fileId}`) ma zamiast tej polityki
  `Content-Security-Policy: sandbox allow-downloads` ([0011](0011-files.md)); resztę nagłówków ma
  taką samą. `allow-downloads` jest konieczne, bo sam `sandbox` może blokować pobranie przy
  nawigacji w Chromium.
- Bez `unsafe-inline` dla skryptów. Mantine ustawia atrybuty `style` i wstawia elementy `<style>`
  (zmienne motywu), więc `style-src` dopuszcza style inline (decyzja właściciela, fala 1c); skryptów to
  nigdy nie dotyczy. Czcionki są plikami z `'self'` (build bez wstawiania `data:`).

### Adres klienta i limity żądań
- Limitów żądań logowania nadal nie ma: brute force na logowanie lokalne ogranicza dziś tylko koszt
  bcrypt; limity logowania wracają jako osobna decyzja. Tokeny API mają limit żądań per token
  (`RateLimiter`, klucz = odcisk SHA-256 tokenu sprawdzany przed weryfikacją, 429 z `Retry-After`,
  wartości w `velma.security.token-rate-limit`).
- IP klienta (lista „Moje sesje”, audyt) tylko zza jawnie zaufanego proxy (obsługa nagłówków przekazywanych przez serwer WWW,
  lista zaufanych proxy w konfiguracji). Domyślnie zaufany jest tylko loopback; inne adresy proxy
  trzeba wpisać jawnie. Nazwy właściwości sprawdź w dokumentacji zainstalowanej wersji Spring
  Boota.

### Zagrożenia i testy, które je zamykają

| Zagrożenie | Wymaganie | Dowód |
|---|---|---|
| SQL injection | Brak natywnego SQL i konkatenacji w zapytaniach; tylko parametry JPQL / Spring Data; `LIKE` przez `LikePattern.contains(text)` escapujący ukośnik wsteczny, `%` i `_` (klauzula `ESCAPE` z ukośnikiem wstecznym) | ArchUnit „brak natywnego SQL”; `LikePatternTest` + test integracyjny szukania `%`, `_`, ukośnika wstecznego i apostrofu |
| XSS (stored, reflected, DOM) | React escapuje; ESLint zakazuje `dangerouslySetInnerHTML`, `innerHTML`/`outerHTML`, `eval`, `new Function`, `javascript:`; linki zewnętrzne (np. adres dostawcy płatności) tylko `http`/`https`, sprawdzane na serwerze i renderowane z `rel="noopener noreferrer"`; CSP jak wyżej, `nosniff`, `Referrer-Policy: no-referrer` | test nagłówków w `SecurityFilterChainTest`; test walidacji schematu URL; reguły ESLint |
| XSS przez pliki | Pobranie zawsze `Content-Disposition: attachment` (Springowy `ContentDisposition`, nazwa UTF-8), `Content-Type` z białej listy albo `application/octet-stream`, `nosniff`, CSP `sandbox allow-downloads` ([0011](0011-files.md)) | test pobrania pliku HTML i SVG: nagłówki attachment + sandbox |
| Path traversal | Klucz pliku na dysku = UUID nadany przez serwer; nazwa od użytkownika tylko w metadanych; ścieżka normalizowana i sprawdzana `startsWith(root)` | test z nazwą `../../etc/passwd` |
| Wstrzyknięcie nagłówka lub logu | Żadnych ręcznych nagłówków z danych użytkownika; logi przez wzorzec `%replace` ([0002](0002-server-architecture.md)) | test logowania danych zawierających znak nowej linii |
| CSRF | `csrf.spa()` (`XSRF-TOKEN` / `X-XSRF-TOKEN`); wylogowanie tylko `POST` z `Clear-Site-Data` | `SecurityFilterChainTest` |
| Open redirect | Po logowaniu tylko ścieżki względne tego samego originu (serwer i `sanitizeInternalRedirect`) | test z `//evil`, `https://evil`, ukośnik z ukośnikiem wstecznym przed `evil` |
| Dostęp do cudzych danych (IDOR) | Każde zapytanie zawęża `person_id`; cudzy rekord = 404 | `OwnerIsolationContractTest`: 401 bez sesji, 404 dla innej osoby, dla każdej operacji z `{id}` |
| Mass assignment | Osobne rekordy żądań, `fail-on-unknown-properties` | test żądania z nieznanym polem = 400 |
| Brute force | Bez limitu prób w etapie 1 (decyzja właściciela); bcrypt koszt 12, jeden kod błędu; IP klienta tylko zza zaufanego proxy | `UntrustedProxyIntegrationTest` |
| Sesje | `HttpOnly; Secure; SameSite=Lax`, rotacja id przy logowaniu, 30 min / 12 h, lista i unieważnianie własnych sesji | `MySessionsIntegrationTest`, test flag ciasteczka |
| Hasła lokalne | bcrypt 12 w bazie, porównanie z atrapą dla nieznanego loginu, odrzucenie > 72 bajtów | test jednostkowy logowania lokalnego |
| SSRF | Serwer nigdy nie pobiera adresów podanych przez użytkownika | ArchUnit: brak klientów HTTP poza adapterami kanałów powiadomień |
| Zależności | Dependabot + `dependency-review` w CI (błąd przy poziomie high) | CI |

## Consequences

- Konta lokalne oznaczają przechowywanie hashy haseł w konfiguracji; zmiana hasła to zmiana
  zmiennej środowiska i restart.
- Zmiana domyślnego claimu nie migruje istniejących powiązań: konto zapisane pod
  `preferred_username` nie zostanie rozpoznane po przełączeniu na `sub` i dostanie nową osobę.
  Migracja istniejących wierszy `person_identity` albo świadome pozwolenie na ponowne logowanie jest
  decyzją właściciela.
- 404 zamiast 403 dla cudzych rekordów nie zdradza, że rekord istnieje.
- Bez audytu zmian danych nie ma historii edycji w aplikacji; zostają logi.
- CSP bez `unsafe-inline` dla skryptów wyklucza biblioteki wstrzykujące skrypty inline.

## Links

- [0002-server-architecture.md](0002-server-architecture.md), [0003-persistence-jpa.md](0003-persistence-jpa.md), [0004-api-contract.md](0004-api-contract.md), [0006-static-checks.md](0006-static-checks.md), [0011-files.md](0011-files.md), [0012-nginx-edge.md](0012-nginx-edge.md)
