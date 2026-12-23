# 0007 — Tylko PostgreSQL

- Status: accepted
- Date: 2026-11-30
- Superseded-by: none

## Context

Velma działa na jednej bazie. Utrzymywanie drugiej (H2, plikowej bazy dla trybu desktop) kosztuje
podwójne testy i blokuje funkcje potrzebne produktowi: indeksy trigramowe do wyszukiwania,
`FOR UPDATE SKIP LOCKED` dla zadań w tle, natywne `UUID` i `TIMESTAMPTZ`. Wakey podjął tę samą
decyzję w swoim ADR 0008 z warunkiem: każde miejsce zależne od PostgreSQL ma jawny znacznik
i wiersz w rejestrze, a migracja na inną bazę ma opisaną ścieżkę. Velma przyjmuje ten mechanizm
bez zmian (D3, D20).

## Decision

- PostgreSQL jest jedyną obsługiwaną bazą: lokalnie, w testach i w obrazie (`ops/app/compose.yaml`
  z usługą PostgreSQL). Bez H2, HSQLDB i profilu desktop.
- Testy integracyjne korzystają z jednego wspólnego kontenera PostgreSQL na przebieg
  (`dev.velma.testsupport`, [0006](0006-static-checks.md)).
- Każde miejsce, które działa tylko na PostgreSQL, ma w źródle komentarz zawierający
  `postgres-only: <krótko co i dlaczego>`. W Javie `// postgres-only: ...`, w XML
  `<!-- postgres-only: ... -->`, w SQL `-- postgres-only: ...`, w YAML `# postgres-only: ...`.
- Nowe miejsce `postgres-only` wymaga nowego wiersza w tabeli „Funkcje tylko PostgreSQL”
  w tym samym pull requeście. `PostgresOnlyRegistryTest` szuka znaczników w `server/src/main/`
  i dla wierszy z tego katalogu sprawdza, że każdy plik ze znacznikiem ma wiersz w tabeli, a każdy
  plik z tabeli istnieje i ma znacznik. Wiersze `ops/app/postgres/init-app-role.sh` i
  `ops/app/postgres/upgrade-existing-install.sh` są dokumentacyjne: test ich nie sprawdza, bo
  skrypty działają poza modułem serwera.
- **Wyszukiwanie (D20):** szukanie tekstu to `lower(pole) LIKE lower(:wzorzec)` z klauzulą `ESCAPE` (znak ucieczki: ukośnik
  wsteczny) w JPQL
  (wzorzec z `LikePattern.contains`, [0003](0003-persistence-jpa.md)). Przyspiesza je rozszerzenie
  `pg_trgm` i indeksy GIN `gin_trgm_ops` na `lower(title)`, `lower(content)` i `lower(name)`,
  zakładane w changesetach Liquibase. Rozszerzenie i indeksy to miejsca `postgres-only`.
- Spodziewane miejsca (wiersze dopisuje fala, która je wprowadza): natywne `UUID` i `TIMESTAMPTZ`
  w każdej tabeli, `set_config` w `connection-init-sql` (`application.yml`), typ `BYTEA` w tabelach
  Spring Session, `pg_trgm` i indeksy trigramowe, roszczenia `FOR UPDATE SKIP LOCKED` w
  repozytoriach zadań w tle ([0010](0010-background-and-notifications.md)).

## Funkcje tylko PostgreSQL

| Funkcja | Plik | Co zmienić przy migracji |
|---|---|---|
| Limity sesji PostgreSQL (`set_config` w `connection-init-sql`) | `server/src/main/resources/application.yml` | Ustaw odpowiedniki `idle_in_transaction_session_timeout` i `lock_timeout` w konfiguracji nowej bazy albo usuń `connection-init-sql`. |
| Atrybuty sesji Spring Session jako `BYTEA` | `server/src/main/resources/db/changelog/changes/0001-spring-session.xml` | Użyj typu binarnego nowej bazy (np. `BLOB`); Liquibase mapuje `BLOB` na PostgreSQL `oid`, więc zostaje jawny `BYTEA`. |
| Natywny `UUID` w tabeli osoby | `server/src/main/resources/db/changelog/changes/0002-person.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` w tabeli osoby | `server/src/main/resources/db/changelog/changes/0002-person.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumny `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `UUID` w tabeli powiązań tożsamości | `server/src/main/resources/db/changelog/changes/0002-person.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` w tabeli zdarzeń bezpieczeństwa | `server/src/main/resources/db/changelog/changes/0003-security-events.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` w tabeli zdarzeń bezpieczeństwa | `server/src/main/resources/db/changelog/changes/0003-security-events.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumny `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `UUID` w tabeli plików | `server/src/main/resources/db/changelog/changes/0006-stored-file.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` właściciela w tabeli plików | `server/src/main/resources/db/changelog/changes/0006-stored-file.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` klucza magazynu w tabeli plików | `server/src/main/resources/db/changelog/changes/0006-stored-file.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` w tabeli plików | `server/src/main/resources/db/changelog/changes/0006-stored-file.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumny `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `UUID` w tabeli dostaw powiadomień | `server/src/main/resources/db/changelog/changes/0007-notification-delivery.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` odbiorcy w tabeli dostaw powiadomień | `server/src/main/resources/db/changelog/changes/0007-notification-delivery.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` czasu dostawy w tabeli dostaw powiadomień | `server/src/main/resources/db/changelog/changes/0007-notification-delivery.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumny `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `TIMESTAMPTZ` następnej próby w tabeli dostaw powiadomień | `server/src/main/resources/db/changelog/changes/0007-notification-delivery.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumny `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `TIMESTAMPTZ` roszczenia w tabeli dostaw powiadomień | `server/src/main/resources/db/changelog/changes/0007-notification-delivery.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumny `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `UUID` klucza dostawy w tabeli parametrów powiadomień | `server/src/main/resources/db/changelog/changes/0007-notification-delivery.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` kolumny audytu w tabeli osoby | `server/src/main/resources/db/changelog/changes/0008-base-entity-audit.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywne `UUID` i `TIMESTAMPTZ` tabeli ról osoby | `server/src/main/resources/db/changelog/changes/0025-person-role.xml` | Użyj typów UUID i znaczników czasu nowej bazy, zachowując klucze obce i unikalność roli osoby. |
| Natywne `UUID` i `TIMESTAMPTZ` tabeli kont lokalnych | `server/src/main/resources/db/changelog/changes/0026-local-account.xml` | Użyj typów UUID i znaczników czasu nowej bazy; zachowaj unikalność nazwy konta i powiązania z osobą. |
| Wyzwalacz resetu hasła usuwa sesje osoby w tej samej transakcji | `server/src/main/resources/db/changelog/changes/0028-reset-sessions.xml` | Zapewnij transakcyjne usunięcie sesji w nowej bazie. |
| Weryfikacja formatu hasha bcrypt wyrażeniem regularnym PostgreSQL | `server/src/main/resources/db/changelog/changes/0027-local-account-bcrypt-cost.xml` | Zastąp wyrażenie mechanizmem nowej bazy lub równoważną walidacją ograniczenia formatu i kosztu hasha. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli powiązań tożsamości | `server/src/main/resources/db/changelog/changes/0008-base-entity-audit.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `TIMESTAMPTZ` kolumny audytu w tabeli plików | `server/src/main/resources/db/changelog/changes/0008-base-entity-audit.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli dostaw powiadomień | `server/src/main/resources/db/changelog/changes/0008-base-entity-audit.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Roszczenia `FOR UPDATE SKIP LOCKED` w repozytorium dostaw powiadomień | `server/src/main/java/dev/velma/notifications/internal/NotificationDeliveryRepository.java` | Zastąp roszczenia `SKIP LOCKED` mechanizmem nowej bazy i uruchom test równoległych roszczeń. |
| Natywny `UUID` w tabeli tagów | `server/src/main/resources/db/changelog/changes/0010-tag.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` właściciela w tabeli tagów | `server/src/main/resources/db/changelog/changes/0010-tag.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli tagów | `server/src/main/resources/db/changelog/changes/0010-tag.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `UUID` w tabeli list zadań | `server/src/main/resources/db/changelog/changes/0011-task-list.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` właściciela w tabeli list zadań | `server/src/main/resources/db/changelog/changes/0011-task-list.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli list zadań | `server/src/main/resources/db/changelog/changes/0011-task-list.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Unikalny constraint `(person_id, list_position)` odroczony do końca transakcji | `server/src/main/resources/db/changelog/changes/0011-task-list.xml` | Użyj unikalnego klucza nowej bazy albo pilnuj gęstości pozycji w transakcji; bez odroczenia zmiana kolejności musi omijać przejściowe duplikaty. |
| Natywny `UUID` w tabeli kolumn kanban | `server/src/main/resources/db/changelog/changes/0013-kanban-column.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` właściciela w tabeli kolumn kanban | `server/src/main/resources/db/changelog/changes/0013-kanban-column.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` listy w tabeli kolumn kanban | `server/src/main/resources/db/changelog/changes/0013-kanban-column.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli kolumn kanban | `server/src/main/resources/db/changelog/changes/0013-kanban-column.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Unikalny constraint `(list_id, column_position)` odroczony do końca transakcji | `server/src/main/resources/db/changelog/changes/0013-kanban-column.xml` | Użyj unikalnego klucza nowej bazy albo pilnuj gęstości pozycji w transakcji; bez odroczenia zmiana kolejności musi omijać przejściowe duplikaty. |
| Natywny `UUID` w tabeli zadań | `server/src/main/resources/db/changelog/changes/0012-task.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` właściciela w tabeli zadań | `server/src/main/resources/db/changelog/changes/0012-task.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` listy w tabeli zadań | `server/src/main/resources/db/changelog/changes/0012-task.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli zadań | `server/src/main/resources/db/changelog/changes/0012-task.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `UUID` w tabeli przypisań tagów zadań | `server/src/main/resources/db/changelog/changes/0012-task.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` właściciela w tabeli przypisań tagów zadań | `server/src/main/resources/db/changelog/changes/0012-task.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` zadania i tagu w tabeli przypisań tagów zadań | `server/src/main/resources/db/changelog/changes/0012-task.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli przypisań tagów zadań | `server/src/main/resources/db/changelog/changes/0012-task.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `UUID` w tabeli statusów wystąpień | `server/src/main/resources/db/changelog/changes/0015-task-recurrence.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` właściciela w tabeli statusów wystąpień | `server/src/main/resources/db/changelog/changes/0015-task-recurrence.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` zadania w tabeli statusów wystąpień | `server/src/main/resources/db/changelog/changes/0015-task-recurrence.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli statusów wystąpień | `server/src/main/resources/db/changelog/changes/0015-task-recurrence.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `TIMESTAMPTZ` kolumny ukończenia w tabeli zadań | `server/src/main/resources/db/changelog/changes/0014-task-state.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumny `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `TIMESTAMPTZ` kolumny archiwizacji w tabeli zadań | `server/src/main/resources/db/changelog/changes/0014-task-state.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumny `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `UUID` w tabeli przypomnień zadań | `server/src/main/resources/db/changelog/changes/0019-task-reminder.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` właściciela w tabeli przypomnień zadań | `server/src/main/resources/db/changelog/changes/0019-task-reminder.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` zadania w tabeli przypomnień zadań | `server/src/main/resources/db/changelog/changes/0019-task-reminder.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli przypomnień zadań | `server/src/main/resources/db/changelog/changes/0019-task-reminder.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `UUID` kolumny kanban w tabeli zadań | `server/src/main/resources/db/changelog/changes/0018-task-kanban.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Unikalny constraint `(kanban_column_id, kanban_position)` odroczony do końca transakcji | `server/src/main/resources/db/changelog/changes/0018-task-kanban.xml` | Użyj unikalnego klucza nowej bazy albo pilnuj gęstości pozycji w transakcji; bez odroczenia zmiana kolejności musi omijać przejściowe duplikaty. |
| Natywny `TIMESTAMPTZ` kolumny terminu w tabeli zadań | `server/src/main/resources/db/changelog/changes/0016-task-deadline.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumny `TIMESTAMP` i konwersji w aplikacji. |
| Przeliczenie lokalnego harmonogramu na instant operatorem `AT TIME ZONE` przy wypełnianiu kolumny terminu | `server/src/main/resources/db/changelog/changes/0016-task-deadline.xml` | Policz termin w aplikacji albo użyj funkcji strefy nowej bazy; nie zostawiaj zależności od składni `AT TIME ZONE`. |
| Wypełnienie kolumny kolejności zadań zapytaniem okienkowym w formie `UPDATE ... FROM` | `server/src/main/resources/db/changelog/changes/0020-task-order.xml` | Policz pozycje w aplikacji albo użyj składni aktualizacji z podzapytaniem nowej bazy. |
| Wypełnienie pozycji zadań ukończonych i zarchiwizowanych drugim zapytaniem okienkowym w formie `UPDATE ... FROM` | `server/src/main/resources/db/changelog/changes/0020-task-order.xml` | Policz pozycje w aplikacji albo użyj składni aktualizacji z podzapytaniem nowej bazy. |
| Natywny `UUID` w tabeli ustawień powiadomień | `server/src/main/resources/db/changelog/changes/0021-notification-setting.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` właściciela w tabeli ustawień powiadomień | `server/src/main/resources/db/changelog/changes/0021-notification-setting.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` kolumny audytu w tabeli ustawień powiadomień | `server/src/main/resources/db/changelog/changes/0021-notification-setting.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `TIMESTAMPTZ` drugiej kolumny audytu w tabeli ustawień powiadomień | `server/src/main/resources/db/changelog/changes/0021-notification-setting.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `UUID` w tabeli notatek | `server/src/main/resources/db/changelog/changes/0022-note.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` w tabeli notatek | `server/src/main/resources/db/changelog/changes/0022-note.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `UUID` w tabeli przypisań tagów notatek | `server/src/main/resources/db/changelog/changes/0022-note.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli przypisań tagów notatek | `server/src/main/resources/db/changelog/changes/0022-note.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `UUID` w tabeli żądań dopisania | `server/src/main/resources/db/changelog/changes/0022-note.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli żądań dopisania | `server/src/main/resources/db/changelog/changes/0022-note.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Typ `TEXT` na snapshot odpowiedzi dopisania | `server/src/main/resources/db/changelog/changes/0023-note-append-snapshot.xml` | Zastąp typem tekstowym obsługiwanym przez docelową bazę i zmień mapowanie Hibernate. |
| Natywny `UUID` w tabeli list notatek | `server/src/main/resources/db/changelog/changes/0030-note-list.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli list notatek | `server/src/main/resources/db/changelog/changes/0030-note-list.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Unikalny constraint `(person_id, list_position)` odroczony do końca transakcji | `server/src/main/resources/db/changelog/changes/0030-note-list.xml` | Użyj unikalnego klucza nowej bazy albo pilnuj gęstości pozycji w transakcji; bez odroczenia zmiana kolejności musi omijać przejściowe duplikaty. |
| Natywny `UUID` w tabeli tokenów API | `server/src/main/resources/db/changelog/changes/0031-api-token.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` właściciela w tabeli tokenów API | `server/src/main/resources/db/changelog/changes/0031-api-token.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli tokenów API | `server/src/main/resources/db/changelog/changes/0031-api-token.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Wyzwalacz zmiany hasła (reset administratora lub zmiana własna) unieważnia tokeny API osoby w tej samej transakcji | `server/src/main/resources/db/changelog/changes/0032-revoke-tokens-on-reset.xml` | Zapewnij transakcyjne unieważnienie tokenów API przy każdej zmianie hasła w nowej bazie. |
| Natywny `UUID` kolumny listy w tabeli notatek | `server/src/main/resources/db/changelog/changes/0030-note-list.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Rola aplikacji z minimalnymi uprawnieniami i rozszerzenie `pg_trgm` instalowane przez właściciela bazy (`CREATE ROLE`, `GRANT` na schemacie `public`, bez `CREATE` na bazie) | `ops/app/postgres/init-app-role.sh` | Odtwórz rolę, granty i rozszerzenie mechanizmem docelowej bazy; konto administracyjne, role i hasło administracyjne są pojęciami PostgreSQL. |
| Jednorazowa aktualizacja istniejącego wolumenu: rozszerzenie `pg_trgm` i odebranie roli aplikacji `CREATE` na bazie | `ops/app/postgres/upgrade-existing-install.sh` | Uruchom odpowiednik aktualizacji jako właściciel bazy docelowej; odtwórz rolę, granty i rozszerzenie mechanizmem docelowej bazy. |
| Rozszerzenie `pg_trgm` dla wyszukiwania podciągów | `server/src/main/resources/db/changelog/changes/0031-search-indexes.xml` | Zastąp indeksami trygramowymi mechanizmem docelowej bazy albo skorzystaj z wyszukiwania pełnotekstowego. |
| Indeks GIN trygramowy na `lower(title)` notatek | `server/src/main/resources/db/changelog/changes/0031-search-indexes.xml` | Zastąp indeksem odpowiednim dla wyrażenia lub usuń, jeśli plan zapytań nie z niego korzysta. |
| Indeks GIN trygramowy na `lower(content)` notatek | `server/src/main/resources/db/changelog/changes/0031-search-indexes.xml` | Zastąp indeksem odpowiednim dla wyrażenia lub usuń, jeśli plan zapytań nie z niego korzysta. |
| Indeks GIN trygramowy na `lower(name)` tagów | `server/src/main/resources/db/changelog/changes/0031-search-indexes.xml` | Zastąp indeksem odpowiednim dla wyrażenia lub usuń, jeśli plan zapytań nie z niego korzysta. |
| Natywne `UUID` i `TIMESTAMPTZ` tabeli załączników notatek | `server/src/main/resources/db/changelog/changes/0031-note-attachment.xml` | Użyj typów UUID i znaczników czasu nowej bazy, zachowując klucze obce i unikalność pary notatka–plik. |
| Natywne `UUID` i `TIMESTAMPTZ` tabeli załączników zadań | `server/src/main/resources/db/changelog/changes/0033-task-attachment.xml` | Użyj typów UUID i znaczników czasu nowej bazy, zachowując klucze obce i unikalność pary zadanie–plik. |
| Indeks GIN trygramowy na `lower(title)` zadań | `server/src/main/resources/db/changelog/changes/0034-task-search-indexes.xml` | Zastąp indeksem odpowiednim dla wyrażenia lub usuń, jeśli plan zapytań nie z niego korzysta. |
| Indeks GIN trygramowy na `lower(description)` zadań | `server/src/main/resources/db/changelog/changes/0034-task-search-indexes.xml` | Zastąp indeksem odpowiednim dla wyrażenia lub usuń, jeśli plan zapytań nie z niego korzysta. |
| Indeks GIN trygramowy na `lower(name)` list zadań | `server/src/main/resources/db/changelog/changes/0034-task-search-indexes.xml` | Zastąp indeksem odpowiednim dla wyrażenia lub usuń, jeśli plan zapytań nie z niego korzysta. |
| Natywny `UUID` w tabeli metod płatności | `server/src/main/resources/db/changelog/changes/0035-payment-method-settings.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` właściciela w tabeli metod płatności | `server/src/main/resources/db/changelog/changes/0035-payment-method-settings.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli metod płatności | `server/src/main/resources/db/changelog/changes/0035-payment-method-settings.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `UUID` w tabeli ustawień płatności | `server/src/main/resources/db/changelog/changes/0035-payment-method-settings.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` właściciela w tabeli ustawień płatności | `server/src/main/resources/db/changelog/changes/0035-payment-method-settings.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli ustawień płatności | `server/src/main/resources/db/changelog/changes/0035-payment-method-settings.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `UUID` w tabeli usług płatności | `server/src/main/resources/db/changelog/changes/0036-payment-service.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` właściciela i odwołań do metody i odnowienia w tabeli usług płatności | `server/src/main/resources/db/changelog/changes/0036-payment-service.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli usług płatności | `server/src/main/resources/db/changelog/changes/0036-payment-service.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `UUID` w tabeli przypisań tagów usług płatności i jej odwołań do usługi i tagu | `server/src/main/resources/db/changelog/changes/0036-payment-service.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli przypisań tagów usług płatności | `server/src/main/resources/db/changelog/changes/0036-payment-service.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `UUID` w tabeli wystąpień płatności | `server/src/main/resources/db/changelog/changes/0037-payment-occurrence.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `UUID` właściciela i odwołań do usługi i metod w tabeli wystąpień płatności | `server/src/main/resources/db/changelog/changes/0037-payment-occurrence.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` momentu zapłaty wystąpienia płatności | `server/src/main/resources/db/changelog/changes/0037-payment-occurrence.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli wystąpień płatności | `server/src/main/resources/db/changelog/changes/0037-payment-occurrence.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywny `UUID` w tabeli przypisań tagów wystąpień płatności i jej odwołań do wystąpienia i tagu | `server/src/main/resources/db/changelog/changes/0037-payment-occurrence.xml` | Użyj `CHAR(36)` albo typu UUID nowej bazy i zmień mapowanie Hibernate. |
| Natywny `TIMESTAMPTZ` kolumn audytu w tabeli przypisań tagów wystąpień płatności | `server/src/main/resources/db/changelog/changes/0037-payment-occurrence.xml` | Użyj `TIMESTAMP` z jawną strefą albo kolumn `TIMESTAMP` i konwersji w aplikacji. |
| Natywne `UUID` i `TIMESTAMPTZ` tabeli załączników usług płatności | `server/src/main/resources/db/changelog/changes/0039-payment-attachment-reminder.xml` | Użyj typów UUID i znaczników czasu nowej bazy, zachowując klucze obce i unikalność pary usługa–plik. |
| Natywne `UUID` i `TIMESTAMPTZ` tabeli załączników wystąpień płatności | `server/src/main/resources/db/changelog/changes/0039-payment-attachment-reminder.xml` | Użyj typów UUID i znaczników czasu nowej bazy, zachowując klucze obce i unikalność pary wystąpienie–plik. |
| Natywne `UUID` i `TIMESTAMPTZ` tabeli klucza sesji prywatnej | `server/src/main/resources/db/changelog/changes/0040-vault-key.xml` | Użyj typów UUID i znaczników czasu nowej bazy i zmień mapowanie Hibernate. |
| Odroczony unikalny constraint pozycji list notatek, osobno dla szyfrowanych | `server/src/main/resources/db/changelog/changes/0041-encrypted-note-list.xml` | Zastąp odroczenie przenumerowaniem przez pozycje tymczasowe. |

## Migracja na inną bazę

1. Znajdź wszystkie miejsca ze znacznikiem: `grep -rn "postgres-only" server docs ops`.
2. Przejdź tabelę „Funkcje tylko PostgreSQL” i dla każdego wiersza przygotuj odpowiednik w nowej
   bazie. Znacznik usuwaj dopiero razem z wierszem tabeli.
3. Sprawdź changesety Liquibase pod kątem typów i funkcji, których nowa baza nie ma. Każde takie
   miejsce dostaje znacznik i wiersz w tabeli.
4. Zastąp roszczenia `SKIP LOCKED` mechanizmem nowej bazy i uruchom test równoległych roszczeń.
5. Uruchom cały zestaw testów i build na nowej bazie.
6. Zaktualizuj ten ADR: opisz nową bazę, zmień tabelę i dopisz, które funkcje PostgreSQL zniknęły.

## Consequences

- Self-host wymaga PostgreSQL, najprościej przez `docker compose`.
- CI i testy mają jedną ścieżkę bazy.
- Wolno używać funkcji PostgreSQL, ale każde użycie jest widoczne w rejestrze i w diffie.
- Zakaz natywnego SQL w kodzie ([0003](0003-persistence-jpa.md)) ogranicza miejsca `postgres-only`
  głównie do Liquibase, konfiguracji i podpowiedzi blokad.

## Links

- [0001-stack.md](0001-stack.md), [0003-persistence-jpa.md](0003-persistence-jpa.md), [0006-static-checks.md](0006-static-checks.md), [0010-background-and-notifications.md](0010-background-and-notifications.md)
- [roadmap.md](../specs/roadmap.md)
