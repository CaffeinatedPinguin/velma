# 0012 — nginx jako brzeg wdrożenia

- Status: accepted
- Date: 2026-12-05
- Supersedes: [0001](0001-stack.md), sekcja „Wdrożenie” — tylko zdania o jednym obrazie i o serwowaniu SPA przez Spring Boot

## Context

ADR 0001 zakładał jeden obraz: zbudowany frontend trafiał jako zasoby statyczne do jara, a Spring Boot
serwował SPA i API z jednego originu. To wiązało cykl wydania frontendu z obrazem serwera, kazało
serwerowi odpowiadać za cache i nagłówki plików statycznych oraz zostawiało w jarze treści, których
serwer nie potrzebuje. Serwer odpowiada teraz za API i bezpieczeństwo, a nginx za pliki i ruch zewnętrzny.

Repozytorium jest publiczne, więc konfiguracja nie zawiera nazw hostów ani adresów konkretnego
wdrożenia. Wszystkie dyrektywy nginx są potwierdzone w dokumentacji 1.30, a właściwości Spring Boota
w dokumentacji wersji z `pom.xml` (linki na końcu).

## Decision

### Obrazy i kontekst budowania

- **Dwa obrazy wieloetapowe.** `ops/app/Dockerfile` buduje JAR przez Maven Wrapper na JDK 25,
  sprawdza brak zasobów SPA i kopiuje JAR do distroless z katalogiem `/data/files` na załączniki.
  `ops/app/nginx/Dockerfile` buduje frontend na Node 26 z wersją pnpm z `package.json`, sprawdza
  klienta OpenAPI i kopiuje wynik do `/usr/share/nginx/html` w obrazie nginx-unprivileged.
  Oba konteksty zaczynają się w katalogu repozytorium. Osobne pliki `Dockerfile.dockerignore`
  ograniczają każdy do wymaganych źródeł. Cache Maven i pnpm należy do BuildKit.
- **Bez roota.** Serwer pozostaje na użytkowniku `nonroot`; obraz nginx-unprivileged domyślnie działa
  jako UID 101 i nasłuchuje na 8080. `USER 101` jest w `ops/app/nginx/Dockerfile` jawne, żeby sprawdzenie
  użytkownika w CI miało co porównać.
- **Bez nowych modułów i narzędzi.** nginx używa wbudowanych modułów `http`, `proxy` i `headers`;
  nie ma Lua, rozszerzeń ani dodatkowych obrazów.

### Wolumen plików

- `velma-files` jest montowany pod `/data/files`; compose ustawia `VELMA_FILES_ROOT=/data/files`, bo
  domyślne `./data/files` wypada w `/app/data/files`. Obraz serwera tworzy katalog z właścicielem
  `nonroot`, więc świeży wolumen jest zapisywalny przez serwer; kopia zapasowa obejmuje wolumen i bazę
  razem ([0011](0011-files.md)).
- `ops/app/Dockerfile` zaczyna się od `# syntax=docker/dockerfile:1`; heredoc `COPY` i właściciel `WORKDIR`
  wymagają BuildKit (Docker 20.10+ / BuildKit 0.9+).

### Ścieżki

nginx jest jedynym publicznym portem. Do serwera idą:

- `/api/` — cały prefiks API; dzięki temu nieznane `/api/...` dostaje 404 z serwera, a nie `index.html`
  (w kodzie: `ApiPaths.API_V1_ALL = /api/v1/**`),
- `/oauth2/` — `ApiPaths.OAUTH2_ALL`, w tym `/oauth2/authorization/oidc`,
- `/login/oauth2/` — `ApiPaths.LOGIN_ALL` (callback OIDC); `/login` zostaje trasą klienta,
- `/logout` — dokładnie `ApiPaths.LOGOUT` (tylko POST wylogowuje),
- `/healthz` — dokładnie `ApiPaths.HEALTHZ`.

Pozostałe ścieżki są plikami statycznymi albo trasami klienta. `/actuator/**` nie jest proxowane, więc
punkty zarządcze nie są wystawione szerzej niż dotąd (Actuator wystawia tylko health).

Pliki: `try_files $uri =404` pod `/assets/` (brakujący plik to 404), a pozostałe trasy klienta padają
na `index.html`. Serwer nie ma własnego handlera statyków ani welcome page
(`spring.web.resources.add-mappings=false`); nieznana ścieżka nie-API jest błędem
`NoHandlerFoundException` i wychodzi jako 404 w kontrakcie RFC 9457 (`code: not-found`).

nginx odpowiada sam tylko wtedy, gdy żądanie nie może dojść do serwera: 413 ponad limit, 502 przy
zatrzymanym serwerze i 504 przy przekroczonym czasie. Te odpowiedzi mają ten sam kształt
`application/problem+json` co serwer: `payload_too_large` dla 413 oraz `internal_error` dla 502 i 504
(repozytorium nie ma własnych kodów gateway) i ten sam zestaw nagłówków bezpieczeństwa. Odpowiedzi,
które przechodzą przez proxy, nie są przechwytywane (`proxy_intercept_errors` jest domyślnie wyłączony),
więc kontrakt i nagłówki serwera zostają bez zmian.

Upstream `velma` jest rozwiązywany dynamicznie: `resolver 127.0.0.11` (DNS Dockera) i `upstream`
z `zone` oraz `server velma:8080 resolve`. Dzięki temu nginx wstaje, zanim nazwa się rozwiąże, i sam
przechodzi na nowy adres po odtworzeniu kontenera serwera (bez restartu brzegu).

Limit treści żądania w nginx to `21m`, czyli nie mniej niż `velma.files.max-request-size` (21 MB).
`server_tokens off` ukrywa wersję nginx.

### Nagłówki i cache

- Odpowiedzi statyczne, także 404, mają ten sam zestaw nagłówków bezpieczeństwa co odpowiedzi serwera:
  CSP, `Referrer-Policy`, `Permissions-Policy`, `X-Content-Type-Options`, `X-Frame-Options` oraz
  `X-XSS-Protection` z domyślnych Spring Security. Wszystkie są w jednym pliku
  `ops/app/nginx/security-headers.conf` i włączane przez `include` w każdej lokalizacji statycznej
  (dyrektywa `add_header ... always`, bo `add_header` nie dziedziczy się, gdy lokalizacja ma własny
  `add_header`). CI porównuje **pełne wartości** tych sześciu nagłówków między odpowiedzią statyczną,
  404 z `/assets/` i odpowiedzią serwera; różnica kończy smoke błędem.
- Lokalizacje proxy nie mają żadnego `add_header`, więc nagłówki serwera przechodzą bez dublowania.
  Własne błędy nginx (413, 502, 504) dostają ten sam plik nagłówków w nazwanych lokalizacjach.
- `/assets/` (nazwy z hashem z Vite) ma `Cache-Control: public, max-age=31536000, immutable`, ale
  nagłówek nie ma `always`, więc brakujący plik (404) nie jest cache'owany jako niezmienny.
  `index.html` i fallback SPA mają `Cache-Control: no-cache`.

### Adres klienta

- nginx jest brzegiem: nadpisuje `X-Forwarded-For` wartością `$remote_addr` (nie dopisuje),
  ustawia `X-Forwarded-Proto $scheme`, `X-Forwarded-Host $host` i `X-Forwarded-Port $request_port`.
  `$request_port` to publiczny port z URI żądania albo z `Host` (nginx 1.29.3+); przy porcie
  domyślnym jest pusty i wtedy Tomcat wraca do 80/443. Klient nie może wstawić własnego adresu,
  schematu ani portu do zaufanego łańcucha: nginx zastępuje te nagłówki, a `Forwarded` i
  `X-Forwarded-By` usuwa (serwer czyta wyłącznie `X-Forwarded-*`).
- `Host` jest nadal wartością od klienta (znormalizowaną przez nginx), bo repozytorium nie zna
  publicznej nazwy wdrożenia. Operator, który publikuje aplikację pod własną nazwą, ustawia
  `server_name`, odrzuca nieoczekiwany `Host` (np. domyślny `server` z `return 421` albo `444`)
  albo podaje jawny publiczny adres bazowy dla OIDC; bez tego klient może wybrać host użyty
  w `redirect_uri`. Repozytorium świadomie nie zawiera takiej konfiguracji.
- `ops/app/compose.yaml` tworzy sieć `backend` (10.213.X.0/24) i daje nginx stały
  adres 10.213.X.10. X to `VELMA_NETWORK_ID` (domyślnie 67).
  Serwer ufa domyślnemu loopbackowi i **dokładnie temu adresowi** przez
  `SERVER_TOMCAT_REMOTEIP_INTERNAL_PROXIES`; nie ufa całej podsieci prywatnej. To jedyne miejsce,
  w którym wdrożenie zmienia zaufane proxy — `application.yml` zostaje przy loopbacku. Adres
  występuje w `ops/app/compose.yaml` dwa razy (regex zaufanych proxy i `ipv4_address` nginx); CI sprawdza,
  że ostatnia alternatywa regexu to dokładnie ten adres.
- Tylko nginx publikuje port na hoście pod `VELMA_BIND:VELMA_PORT` (domyślnie `0.0.0.0:8080`).
  Kontrola stanu nginx sprawdza odpowiedź API na `/healthz`.

### Serwer

- Usunięto `SpaWebConfiguration`, kopiowanie `frontend/dist` do jara w `server/pom.xml` i testowy
  zasób SPA. Wyłączono mapowania statyków i opróżniono listę lokalizacji, żeby żaden `index.html`
  z classpath nie wrócił jako welcome page.
- Łańcuchy bezpieczeństwa i ich nagłówki pozostają bez zmian. Ścieżki nie-API na samym serwerze dają
  404 w kontrakcie błędów; testy `SpaFallbackTest` i `SecurityFilterChainTest` opisują teraz to
  zachowanie zamiast serwowania SPA.
- Proxy Vite w trybie deweloperskim zostaje bez zmian; frontend nadal nie zna nginx.

### CI

Job `smoke` buduje oba obrazy i sprawdza przez nginx stronę, trasę klienta, `/healthz`, 404 dla
`/assets/` i `/api/nothing`, pełne wartości sześciu nagłówków bezpieczeństwa na statykach, 404
i odpowiedzi serwera, cache `index.html` i `/assets/` (w tym brak `immutable` na 404), format
i nagłówki własnych błędów nginx (413, 502), odtworzenie kontenera serwera i powrót `/healthz`,
start nginx przed serwerem oraz brak frontendu w JAR. Sprawdza też użytkownika nie-root obu kontenerów.
Job `smoke` działa równolegle z testami; przy tagu te same kroki robi job `package`, dopiero po wszystkich
testach, bo publikuje obrazy.
Job `tooling` sprawdza zgodność zaufanego adresu proxy dla dwóch podsieci.
Grupa zmian `server` obejmuje `ops/app/*`, a Dependabot śledzi
również `ops/app/nginx/Dockerfile`.

### TLS przed nginx

Repozytorium nie zawiera konfiguracji konkretnego wdrożenia ani certyfikatów. Gdy przed nginx staje
terminator TLS (albo nginx sam kończy TLS), operator musi:

1. zadbać, żeby nginx widział prawdziwego klienta — ustawić `set_real_ip_from` i `real_ip_header` na
   adres terminatora, zamiast ufać dowolnemu `X-Forwarded-For`;
2. przekazać do serwera właściwy schemat: przy TLS kończonym w nginx `X-Forwarded-Proto $scheme` jest
   już `https`; przy terminatorze przed nginx trzeba przepisać `X-Forwarded-Proto` z zaufanego
   terminatora (np. przez `map`), a nie z nagłówka klienta;
3. ustawić publiczny port: jeśli terminator nasłuchuje na porcie innym niż 443, musi przekazać go jako
   `X-Forwarded-Port` (nginx robi to przez `$request_port`); bez tego serwer zbuduje `redirect_uri`
   OIDC z portem domyślnym 443;
4. ustawić publiczną nazwę i odrzucać nieoczekiwany `Host` na brzegu (albo podać jawny publiczny adres
   bazowy OIDC); `Host` od klienta trafia do `redirect_uri`, a repozytorium nie zna nazwy wdrożenia;
5. dodać HSTS na brzegu TLS; odpowiedzi HTTP z nginx nie powinny go wysyłać;
6. nie wystawiać nginx bezpośrednio, jeśli terminator ustawia nagłówki — inaczej klient może je
   podmienić.

## Consequences

- Frontend i serwer wydają się osobno; zmiana frontendu nie wymaga przebudowy jara, a serwer nie
  dźwiga statyków ani cache.
- Dwa obrazy i dwa wpisy Dependabota to więcej ruchomych części niż jeden obraz; CI pilnuje obu.
- Wdrożenie ma o jeden port mniej: publiczny jest tylko nginx, a sieć wewnętrzna ma stały adres.
- Operator wdrożenia z TLS ma dodatkową konfigurację opisaną wyżej; repozytorium świadomie jej nie
  zawiera.

## Links

- [0001-stack.md](0001-stack.md), [0005-auth-and-security.md](0005-auth-and-security.md),
  [0008-frontend.md](0008-frontend.md), [0011-files.md](0011-files.md)
- nginx `add_header` i dziedziczenie: https://nginx.org/en/docs/http/ngx_http_headers_module.html
- nginx `client_max_body_size`, `server_tokens`, `try_files`, `location`, `error_page`, `$request_port`:
  https://nginx.org/en/docs/http/ngx_http_core_module.html
- nginx `return` (własne błędy brzegu): https://nginx.org/en/docs/http/ngx_http_rewrite_module.html
- nginx `proxy_set_header`, `proxy_intercept_errors`:
  https://nginx.org/en/docs/http/ngx_http_proxy_module.html
- nginx `upstream`, `zone`, `resolve`, `resolver`:
  https://nginx.org/en/docs/http/ngx_http_upstream_module.html
- Tomcat 11, `RemoteIpValve` (`portHeader`, `hostHeader`, `httpServerPort`):
  https://tomcat.apache.org/tomcat-11.0-doc/config/valve.html
- Spring Boot 4.2, zaufane proxy: https://docs.spring.io/spring-boot/4.2/how-to/webserver.html
- Spring Boot 4.2, właściwości: https://docs.spring.io/spring-boot/4.2/appendix/application-properties/index.html
- Spring Security, domyślne nagłówki: https://docs.spring.io/spring-security/reference/servlet/exploits/headers.html
- Spring Security, OIDC login i domyślne `redirect-uri`:
  https://docs.spring.io/spring-security/reference/servlet/oauth2/login/core.html
