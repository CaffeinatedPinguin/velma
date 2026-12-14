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

## Uruchomienie

`just app-up` (i `just app-down`) uruchamia compose w katalogu `ops/app`, więc obok `compose.yaml`
wczytuje też `compose.override.yaml`, jeśli istnieje. Start wymaga trzech zmiennych:
`VELMA_DB_ADMIN_PASSWORD` (konto administracyjne `postgres`), `VELMA_DB_USER` i `VELMA_DB_PASSWORD`
(konto aplikacji). Skrypt `ops/app/postgres/init-app-role.sh` zakłada rolę aplikacji tylko przy
pierwszym starcie (pusty wolumen `postgres-data`) i daje jej `CONNECT` na bazę `velma` oraz
`USAGE, CREATE` na schemacie `public` (Liquibase); nie ma uprawnień superużytkownika, `CREATEDB`
ani `CREATEROLE`. Konto
administracyjne `postgres` zostaje w kontenerze bazy razem ze swoim hasłem; serwer nie dostaje ani
tego konta, ani hasła. `VELMA_DB_USER` musi być różne od `postgres`, żeby rola aplikacji nie
kolidowała z kontem administracyjnym. Na świeżym wolumenie administracja działa przez
`docker compose -f ops/app/compose.yaml exec postgres psql -U postgres` (lokalny socket); projekt nie
migruje starych wolumenów bazy.

Wartości lokalne trzymaj poza repozytorium: `ops/app/compose.override.yaml` i `ops/app/.env` są w
`.gitignore`. `VELMA_DB_ADMIN_PASSWORD`, `VELMA_DB_USER` i `VELMA_DB_PASSWORD` compose bierze ze
środowiska albo z `ops/app/.env`. Pozostałe sekrety wskaż w override formą listową, bez wartości,
więc compose czyta je z Twojego środowiska:

```yaml
services:
  velma:
    environment:
      - VELMA_PUBLIC_URL
      - VELMA_SECURITY_LOCALACCOUNTS_0_USERNAME
      - VELMA_SECURITY_LOCALACCOUNTS_0_PASSWORDHASH
      - SPRING_SECURITY_OAUTH2_CLIENT_REGISTRATION_OIDC_CLIENTID
      - SPRING_SECURITY_OAUTH2_CLIENT_REGISTRATION_OIDC_CLIENTSECRET
      - SPRING_SECURITY_OAUTH2_CLIENT_REGISTRATION_OIDC_SCOPE
      - SPRING_SECURITY_OAUTH2_CLIENT_REGISTRATION_OIDC_PROVIDER
      - SPRING_SECURITY_OAUTH2_CLIENT_PROVIDER_OIDC_ISSUERURI
      - VELMA_NOTIFICATIONS_ENCRYPTION_PASSWORD
      - VELMA_NOTIFICATIONS_ENCRYPTION_SALT
```

Uwaga: `docker compose config` wypisuje wartości tych zmiennych, więc nie wklejaj jego wyjścia do
zgłoszeń ani logów. CI i `ops/app/verify-deploy.sh` celowo używają `-f ops/app/compose.yaml`, więc
override ich nie dotyczy.

Publiczny jest tylko port nginx (`VELMA_PORT`, domyślnie 8080). Załączniki leżą w wolumenie
`velma-files` pod `/data/files`; compose ustawia `VELMA_FILES_ROOT=/data/files`, bo domyślne
`./data/files` wypada poza wolumen (w `/app/data/files`). Jeśli wolumen `velma-files` został
utworzony wcześniej przez root, nadaj jego zawartości właściciela użytkownika serwera (`nonroot`)
przed startem; nowy wolumen dostaje go z obrazu.

## Logowanie

Bez skonfigurowanej metody logowania nikt nie wejdzie do aplikacji. Wybierz konta lokalne, OIDC
albo oba; wartości są sekretami operatora i nie trafiają do repozytorium.

- Konta lokalne: `VELMA_SECURITY_LOCALACCOUNTS_<n>_USERNAME` i
  `VELMA_SECURITY_LOCALACCOUNTS_<n>_PASSWORDHASH` (bcrypt, koszt ≥ 10), opcjonalnie
  `VELMA_SECURITY_LOCALACCOUNTS_<n>_LINKEDISSUER` i
  `VELMA_SECURITY_LOCALACCOUNTS_<n>_LINKEDSUBJECT` (obie albo żadna). Indeks `n` zaczyna się od 0;
  nazwy wynikają z relaxed binding Spring Boota (kropki → `_`, myślniki usunięte).
- OIDC: `SPRING_SECURITY_OAUTH2_CLIENT_REGISTRATION_OIDC_CLIENTID`,
  `SPRING_SECURITY_OAUTH2_CLIENT_REGISTRATION_OIDC_CLIENTSECRET`,
  `SPRING_SECURITY_OAUTH2_CLIENT_REGISTRATION_OIDC_SCOPE`,
  `SPRING_SECURITY_OAUTH2_CLIENT_REGISTRATION_OIDC_PROVIDER` oraz
  `SPRING_SECURITY_OAUTH2_CLIENT_PROVIDER_OIDC_ISSUERURI`. Claim tożsamości zmienia
  `VELMA_SECURITY_IDENTITYCLAIM`.
- Publiczny adres OIDC zależy od nagłówka `Host`; szczegóły wdrożenia i TLS opisuje
  [ADR 0012](docs/decisions/0012-nginx-edge.md).

Compose przekazuje do kontenera tylko zmienne wypisane w jego sekcji `environment`; zmienne
logowania (i pozostałe z sekcji Konfiguracja) dodaj tam albo w pliku override compose, jak wyżej.

## Konfiguracja

Połączenie z bazą opisują `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` i
`SPRING_DATASOURCE_PASSWORD`. W `ops/app/compose.yaml` URL jest stały, a nazwa i hasło pochodzą
z `VELMA_DB_USER` i `VELMA_DB_PASSWORD` (konto aplikacji); konto administracyjne `postgres`
ani jego hasło (`VELMA_DB_ADMIN_PASSWORD`) nie są przekazywane do kontenera serwera.

Pozostałe zmienne środowiska operatora (repozytorium podaje tylko nazwy, nigdy wartości):

- `VELMA_NOTIFICATIONS_ENCRYPTION_PASSWORD`, `VELMA_NOTIFICATIONS_ENCRYPTION_SALT` — para klucza
  szyfrującego zapisane klucze Pushover; sól to wartość heksadecymalna (co najmniej 8 bajtów).
  Bez obu aplikacja wstaje, ale zapis kluczy Pushover jest odrzucany
  ([ADR 0013](docs/decisions/0013-notification-channels.md)).
- `VELMA_PUBLIC_URL` — publiczny adres aplikacji (http albo https); bez niego powiadomienia nie
  zawierają linku.

## Test wdrożenia

`bash ops/app/verify-deploy.sh` to test ręczny (wymaga Dockera). Renderuje compose, sprawdza role i
granty na prawdziwym PostgreSQL oraz zapis do wolumenu `/data/files` jako `nonroot`.

## Licencja

[AGPL-3.0-or-later](LICENSE).

Container development: see [ops/README.md](ops/README.md).
