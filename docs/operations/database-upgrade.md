# Aktualizacja istniejącej bazy i rozszerzenie pg_trgm

Wyszukiwanie notatek, tagów i zadań korzysta z rozszerzenia PostgreSQL `pg_trgm` i indeksów GIN
`gin_trgm_ops` (migracja `0031-search-indexes.xml` i `0034-task-search-indexes.xml`, decyzja
[0007](../decisions/0007-postgresql-only.md)). Rozszerzenie instaluje raz właściciel bazy, żeby rola
aplikacji nie miała stałego uprawnienia `CREATE` na całej bazie.

## Świeża instalacja

Skrypt [init-app-role.sh](../../ops/app/postgres/init-app-role.sh) uruchamia się tylko na pustym
wolumenie `postgres-data`. Tworzy rolę aplikacji i jako właściciel bazy instaluje `pg_trgm`. Rola
dostaje `CONNECT` na bazie `velma` oraz `USAGE, CREATE` na schemacie `public` (potrzebne
Liquibase'owi), bez `CREATE` na bazie i bez uprawnień administracyjnych. Pierwszy start serwera
wykonuje migracje; `CREATE EXTENSION IF NOT EXISTS pg_trgm` kończy się wtedy pominięciem, a migracje
zakładają indeksy trygramowe.

## Istniejący wolumen

PostgreSQL pomija `/docker-entrypoint-initdb.d`, gdy katalog danych nie jest pusty. Stary skrypt
inicjalizacyjny nie zainstalował `pg_trgm` i nadał roli aplikacji `CREATE` na bazie. Bez kroku
aktualizacji migracja wyszukiwania zatrzyma start serwera, bo rola aplikacji nie może utworzyć
rozszerzenia na poziomie bazy.

Przed pierwszym uruchomieniem wersji serwera z migracją `0031` wykonaj raz, z katalogu głównego
repozytorium, gdy kontener `postgres` działa:

```sh
docker compose -f ops/app/compose.yaml exec -T postgres \
  sh -s < ops/app/postgres/upgrade-existing-install.sh
```

Skrypt [upgrade-existing-install.sh](../../ops/app/postgres/upgrade-existing-install.sh) łączy się
lokalnie jako właściciel bazy (`POSTGRES_USER` na bazie `POSTGRES_DB`), instaluje `pg_trgm`, zabiera
roli aplikacji `CREATE` na bazie i pilnuje `CONNECT` na bazie oraz `USAGE, CREATE` na schemacie
`public`. Nie zmienia haseł ani danych i można go bezpiecznie powtórzyć. Jeśli wcześniejszy start
zatrzymał się na migracji `0031`, wykonaj ten krok i uruchom serwer ponownie.

## Sprawdzenie

Po świeżej instalacji albo aktualizacji sprawdź rozszerzenie i brak `CREATE` na bazie (zastąp
`<VELMA_DB_USER>` nazwą roli aplikacji):

```sh
docker compose -f ops/app/compose.yaml exec postgres psql -U postgres -d velma \
  -c "SELECT extname FROM pg_extension WHERE extname = 'pg_trgm';"
docker compose -f ops/app/compose.yaml exec postgres psql -U postgres -d velma \
  -c "SELECT has_database_privilege('<VELMA_DB_USER>', 'velma', 'CREATE');"
```

Pierwsze zapytanie zwraca wiersz `pg_trgm`, drugie `f`. Świeżą instalację, role i granty sprawdza
też ręczny test `bash ops/app/verify-deploy.sh`.
