# velma

Osobista aplikacja do notatek, tagów, zadań (listy, kanban, powtarzanie, przypomnienia) i płatności
(usługi, rozliczenia, prognoza). Każdy użytkownik widzi wyłącznie własne dane.

Status: **w budowie**. Kolejne etapy opisuje [roadmapa](docs/specs/roadmap.md).

## Stack

- Serwer: Java 25, Spring Boot 4.x, Spring MVC, Spring Data JPA (Hibernate), Liquibase, PostgreSQL,
  Spring Security (OIDC + konta lokalne), Spring Session JDBC, springdoc-openapi.
- Frontend: React 19, Vite, TypeScript, Mantine 9, TanStack Router i Query, i18next (PL + EN),
  klient API generowany z kontraktu OpenAPI.
- Wdrożenie: dwa obrazy Dockera (serwer API i nginx z zbudowanym frontendem) i `docker compose`
  z PostgreSQL.

Szczegóły i uzasadnienia: [docs/index.md](docs/index.md).

## Uruchomienie

Do uruchomienia z pobranych źródeł wystarczy Docker z BuildKit i Compose obsługującym
`up --wait --wait-timeout`. Skróty `make` i testy developerskie wymagają też GNU Make, Bash i Git.
Na Windows uruchamiaj polecenia w PowerShell lub Git Bash. Wystarczy, że `git` z Git for Windows
i GNU Make są w `PATH`. Make sam odnajdzie Bash i awk z instalacji Git.

1. W pliku `ops/app/.env` ustaw `VELMA_DB_USER=velma` i dwa różne losowe hasła
   `VELMA_DB_ADMIN_PASSWORD` i `VELMA_DB_PASSWORD`. Zachowaj je przy kolejnych uruchomieniach.
2. Skonfiguruj [logowanie](#logowanie), jeśli chcesz korzystać z konta. Do sprawdzenia startu wystarczy baza.
3. W katalogu głównym wykonaj `make up` lub w katalogu `ops/app` uruchom
   `docker compose up -d --build --wait --wait-timeout 120`. Otwórz [aplikację](http://localhost:8080)
   lub [stan API](http://localhost:8080/healthz).

Każdy Dockerfile buduje aplikację ze źródeł. JAR trafia do obrazu serwera, a statyczny frontend
do nginx. BuildKit przechowuje cache zależności. `make build` buduje oba obrazy bez uruchamiania
usług i bez konfiguracji bazy. Po zmianie kodu ponów `make up`, które czeka na odpowiedź API
przez nginx. Testy uruchamia `make check`.
`make logs` śledzi logi, a `make down` zatrzymuje stos i zachowuje dane.
Stan kontenerów sprawdzisz przez `docker compose --project-directory ops/app ps -a`.
Do pracy nad frontendem uruchom w drugim terminalu `make dev`. Polecenie instaluje zależności
i uruchamia Vite na [localhost:5173](http://localhost:5173). Jeśli zmienisz port nginx w pliku
`ops/app/.env`, przekaż ten sam port do Vite, np. `make dev VELMA_PORT=8081`.
Więcej poleceń opisuje [instrukcja developerska](ops/README.md).

Domyślnie nginx publikuje port 8080 na wszystkich interfejsach IPv4 (`0.0.0.0:8080`).
Z innego urządzenia w tej samej sieci otwórz `http://<adres-IP-komputera>:8080`.
Zapora hosta musi dopuszczać połączenia z tej sieci. Do logowania przez adres LAN użyj HTTPS,
bo ciasteczko sesji ma flagę `Secure`. Konfigurację TLS opisuje [ADR 0012](docs/decisions/0012-nginx-edge.md).
Port zmienisz przez `VELMA_PORT`. Dostęp wyłącznie lokalny ustawisz przez `VELMA_BIND=127.0.0.1`.

W razie konfliktu podsieci ustaw `VELMA_NETWORK_ID` na wolny trzeci oktet sieci `10.213.X.0/24`
(domyślnie 67). Dla drugiej instancji wybierz także inny port i inną nazwę `COMPOSE_PROJECT_NAME`.
Zmiana nazwy projektu wskazuje osobne wolumeny. Dla istniejących danych zachowaj dotychczasową nazwę.

### Baza i konfiguracja Compose

`make up` i `make down` uruchamiają Compose w katalogu `ops/app`, więc obok `compose.yaml`
wczytują też `compose.override.yaml`, jeśli istnieje. Start wymaga trzech zmiennych:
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

Tylko nginx publikuje port na hoście. Załączniki leżą w wolumenie
`velma-files` pod `/data/files`; compose ustawia `VELMA_FILES_ROOT=/data/files`, bo domyślne
`./data/files` wypada poza wolumen (w `/app/data/files`). Jeśli wolumen `velma-files` został
utworzony wcześniej przez root, nadaj jego zawartości właściciela użytkownika serwera (`nonroot`)
przed startem; nowy wolumen dostaje go z obrazu.

## Logowanie

Bez skonfigurowanej metody logowania nikt nie wejdzie do aplikacji. Wybierz konta lokalne, OIDC
albo oba; wartości są sekretami operatora i nie trafiają do repozytorium.

- Konta lokalne są w PostgreSQL. [Pierwsze konto, import i nadanie roli ADMIN](docs/operations/local-accounts.md).
  Przy pustej tabeli kont lokalnych ustaw na pierwszy start `VELMA_BOOTSTRAP_ADMIN_USERNAME`
  i `VELMA_BOOTSTRAP_ADMIN_PASSWORD`. Aby zachować dane kont z YAML, użyj instrukcji importu.
  Po zalogowaniu administrator zarządza kontami przez API sesyjne. Żądania POST wymagają
  ciasteczka sesji i nagłówka `X-XSRF-TOKEN` z aktualnego ciasteczka `XSRF-TOKEN`.
  Lista kont jest dostępna pod `GET /api/v1/admin/users`. Aby dodać konto, wyślij
  `POST /api/v1/admin/users` z polami `username` i `temporaryPassword`. Aby zresetować hasło,
  wyślij `POST /api/v1/admin/users/{id}/reset-password` z polem `temporaryPassword`.
  Przekaż hasło osobnym bezpiecznym kanałem. Użytkownik zmieni je przy logowaniu.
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
