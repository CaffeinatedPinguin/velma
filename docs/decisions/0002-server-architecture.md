# 0002 — Architektura serwera: moduły, granice i porty

- Status: accepted
- Date: 2026-11-30
- Superseded-by: none

## Context

Serwer to jedna aplikacja Spring Boot ([0001](0001-stack.md)). Kod w dużej części pisze AI, a AI
zapomina o zasadach, więc granice i konwencje mają pilnować testy, nie review. Wzorem jest ADR 0005
wakey: moduły według funkcji, publiczny tylko pakiet główny, porty tylko tam, gdzie się opłacają.
Velma działa w jednym procesie. Role osoby i dostęp do zarządzania kontami określa
[ADR 0005](0005-auth-and-security.md). Pierwotne decyzje zapadły
w grill-me 2026-11-30.

## Decision

### Moduły
- Kod dzielimy według funkcji: `dev.velma.<moduł>`. Bez globalnych `controller/`, `service/`,
  `repository/` i bez worków `common`/`shared`/`util`.
- **Publiczny jest pakiet główny modułu i podpakiety wpisane w `PUBLIC_MODULE_CLASSES`
  w `ArchitectureTest`** (dziś tylko `identity.profile`); każdy inny podpakiet jest prywatny
  (`internal`, `web`, `domain` i tematyczne).
- Gdy w pakiecie zbiera się kilka tematów, dzielimy go na podpakiety tematyczne, np. `security`:
  `local`, `oidc`, `login` (wspólne dla obu logowań), `session`, `events`; `identity`: `profile`
  (język i strefa czasowa).
- `domain/` powstaje tylko przy realnej, czystej logice (np. kalkulator powtarzania). CRUD zostaje
  płaski.
- Czysta logika może zostać w pakiecie głównym modułu (np. `Recurrence` w `tasks`); ArchUnit traktuje
  pakiety główne modułów z modelem — dziś `identity`, `tags`, `notes`, `tasks`, `payments` — jak model: bez
  Springa i JPA. Wyjątki to bean Springa (`@Component` oraz metaanotowane nim `@Service`,
  `@RestController`, `@Repository`), klasa `@ConfigurationProperties` i enum `ErrorCode`. Nowy moduł
  dopisujemy do `MODULE_MAIN_PACKAGES` w `ArchitectureTest`.

| Moduł | Zawartość | Może zależeć od |
|---|---|---|
| `config` | `ClockConfiguration` (jedyne miejsce z `Clock.systemUTC()`) | — |
| `web` | błędy RFC 9457, `PageQuery`/`PageResponse`, `CurrentUser`, argument resolvery aktora, konfiguracja OpenAPI | — |
| `persistence` | `BaseEntity` (wspólne `id`, `created_at`, `updated_at`) i konfiguracja audytu Spring Data z `DateTimeProvider` na `Clock` | — |
| `audit` | zdarzenia bezpieczeństwa (zapis, odczyt dla „Moje sesje”) | web |
| `identity` | konta lokalne i role osoby, `Person`, powiązania tożsamości (issuer + wartość claimu), strefa czasowa i język osoby; pierwsze logowanie tworzy osobę z rolą USER | web, persistence |
| `security` | łańcuchy filtrów, OIDC, konta lokalne, sesje, CSRF, nagłówki, łańcuch tokenów API (etap 6) | web, identity, audit, tokens |
| `background` | harmonogram zadań na schedulerze Spring Boota, interfejs `BackgroundTask` | — |
| `notifications` | port `NotificationChannel`, `LogNotificationChannel`, kanał Pushover z kluczami osoby szyfrowanymi po stronie serwera, tabela dostaw z roszczeniem, zadania dostaw i retencji, anulowanie oczekujących dostaw po prefiksie klucza | web, identity, background, persistence |
| `files` | port `FileStorage` + `LocalDiskFileStorage`, metadane plików, wzorzec załącznika | web, identity, persistence |
| `tags` | katalog tagów osoby, port `TagUsage` i suma liczników użycia | web, identity, persistence |
| `notes` | notatki, dopisywanie, flagi, załączniki notatek, szyfrowane listy, `TagUsage` i `EncryptedData` dla notatek | web, tags, identity, persistence, files, vault |
| `vault` | sesja prywatna: zaszyfrowany klucz osoby, widoczność szyfrowanych danych (`PrivateAccess`), port `EncryptedData`, zdarzenia odblokowania i blokady | web, identity, persistence, audit |
| `tasks` | listy zadań osoby (Skrzynka jako lista wirtualna); zadania z harmonogramem i `TagUsage` dla zadań; powtarzanie, wystąpienia, kolumny kanban, przypomnienia i załączniki zadań | web, identity, persistence, tags, files, notifications, background |
| `payments` | metody, usługi, wystąpienia, materializacja, auto-rozliczenie, dashboard, prognoza, przypomnienia, ustawienia, załączniki, `TagUsage` dla płatności | web, identity, persistence, tags, files, notifications, background |
| `search` | wyszukiwanie złożone z publicznych operacji modułów | web, notes, tasks, tags |
| `tokens` (etap 6) | tokeny API: wydawanie, lista, unieważnianie, sprawdzenie tokenu dla `security` | web, identity, audit, persistence |

### Wzorzec modułu

Na przykładzie `notes`:

```text
notes/
  NoteService.java          # publiczny serwis: @Service, @Transactional, operacje modułu
  Note.java                 # publiczny rekord zwracany na zewnątrz (nigdy encja)
  NoteDraft.java            # publiczny rekord wejścia
  NoteError.java            # enum implements ErrorCode
  internal/
    NoteEntity.java         # @Entity, tylko tutaj
    NoteRepository.java     # Spring Data JPA
    NoteStore.java          # konkretna klasa nad repozytorium, bez interfejsu
    NoteMapper.java         # encja <-> rekord, ręcznie
  web/
    NotesController.java    # @RestController
    NoteRequest.java  NoteResponse.java   # osobne rekordy API
    CreateNoteOperation.java              # meta-adnotacja OpenAPI na endpoint
    NotePaths.java                        # ścieżki modułu pod /api/v1
  domain/…                  # tylko gdy jest czysta polityka (np. tasks/domain/RecurrenceCalculator)
```

- Inny moduł woła tylko publiczny serwis i dostaje publiczne rekordy. Encja nigdy nie wychodzi
  poza `internal` ([0003](0003-persistence-jpa.md)).
- Mapowanie encja ↔ rekord ↔ DTO piszemy ręcznie, bez MapStruct.
- Tabela nie ma cykli: `tags` nie zależy od `notes`, `tasks` i `payments`; woła je wyłącznie przez
  własny port `TagUsage`, który te moduły implementują po istniejących krawędziach
  `notes`/`tasks`/`payments → tags`. `security → tokens` nie tworzy cyklu, bo `tokens` nie zależy
  od `security`.
  `notifications` nie zależy od `payments`: płatności same anulują swoje dostawy
  ([0010](0010-background-and-notifications.md)).

### Pilnowanie granic (D19)
- **ArchUnit** (`ArchitectureTest`), bez Spring Modulith. Mapa dozwolonych zależności to stała
  `MODULE_DEPENDENCIES` w `ArchitectureTest`, odpowiadająca tabeli wyżej. Mapy ról nie ma
  (jedna rola).
- ArchUnit pilnuje: braku cykli, dostępu do innego modułu tylko przez jego publiczne pakiety i tylko
  po krawędzi z mapy. Nowy moduł albo nowa krawędź to świadomy wpis w `MODULE_DEPENDENCIES`,
  widoczny w diffie testu, oraz wiersz w tabeli tego ADR w tym samym pull requeście.
- Pozostałe reguły kodu: [0006-static-checks.md](0006-static-checks.md).

### Porty (interfejsy)
- Interfejs jest dozwolony tylko jako:
  - port z listy: `NotificationChannel`, `FileStorage`, `BackgroundTask`,
    `TagUsage`, `RateLimiter`, `EncryptedData`;
  - repozytorium Spring Data;
  - typ z co najmniej dwiema implementacjami już teraz.
- Zegar: `java.time.Clock` z JDK jako bean, bez własnego interfejsu. Czas tylko ze wstrzykniętego
  `Clock` (zakaz `Instant.now()`, `LocalDate.now()` itd.).
- Bez portów nad bazą. Spring Data JPA pełni tę rolę.
- Nowy port to zmiana tego ADR i listy w `ServerConventionsTest`.
- **`TagUsage`** (pakiet główny `tags`): licznik użyć tagów w jednym module. Implementują go
  `notes`, `tasks` i `payments`, każdy jednym zapytaniem zwracającym liczbę użyć na id tagu dla
  osoby; `tags` sumuje wyniki wszystkich implementacji.
- **`EncryptedData`** (pakiet główny `vault`): usunięcie wszystkich zaszyfrowanych rekordów osoby
  w jednym module; implementuje go `notes`.
- **`RateLimiter`** (pakiet główny `security`): port limitera żądań z kluczem per token; obecna
  implementacja trzyma okno w pamięci procesu i kluczuje po id tokenu (ADR 0005).

### Skrzynka jako lista wirtualna
- Skrzynka nie jest wierszem: zadanie z `listId = null` leży w Skrzynce. Nie ma wiersza Skrzynki,
  kolumny `default_list` ani portu zakładania danych przy pierwszym logowaniu; `identity` zakłada
  tylko osobę.
- Powód: krok zakładania przy pierwszym logowaniu istniał tylko dlatego, że Skrzynka była wierszem.
  Pozostałe moduły (tagi, notatki, płatności, ustawienia płatności) dla nowej osoby zwracają puste
  wyniki albo wartości domyślne, więc przy pierwszym logowaniu nic nie trzeba zakładać. Bez wiersza
  reguły Skrzynki (bez zmiany nazwy, kasowania i zmiany kolejności) obowiązują z samej konstrukcji.
- Skutek: Skrzynka nie ma kolumn kanban, bo kolumna zawsze należy do prawdziwej listy (jak
  w obecnej wersji aplikacji). Frontend pokazuje Skrzynkę jako stałą pierwszą pozycję, a filtr listy
  zadań ma wartość „Skrzynka”, która oznacza puste `listId`.
- **Kolejność zadań listy i Skrzynki (D22):** ręczna kolejność otwartych, niezarchiwizowanych zadań
  listy (Skrzynka to zadania z `listId = null`) jest trzymana na zadaniu i przenumerowana gęsto
  1..N przy każdej zmianie. Sortowanie ma deterministyczny rozstrzygacz remisów (data utworzenia,
  id), a jedna zwykła transakcja przenumerowuje cały zakres. Świadomie **bez blokad i bez
  `@Version`**: dostęp do kolejności ma tylko właściciel, a równoległe zmiany kolejności nie są
  obsługiwane. Ukończone i zarchiwizowane zadania zachowują ostatnią pozycję, ale nie liczą się do
  zakresu, więc przenumerowanie dotyczy wyłącznie otwartych. Nowe zadanie trafia na koniec,
  a przeniesienie między listami (także do i ze Skrzynki) odkłada je na koniec docelowej
  i zagęszcza źródłową. Reguła ArchUnit pilnuje, że żadna encja modułu `tasks` nie używa `@Version`.

### Zadania w tle
- Harmonogram zadań pochodzi z autokonfiguracji Spring Boota (`spring.task.scheduling.*`);
  `background.internal.BackgroundSchedulingConfiguration` rejestruje każdy bean `BackgroundTask`
  jako zadanie o stałym opóźnieniu. Moduł nie tworzy własnego executora ani wątków.
- ArchUnit zabrania `@Scheduled` w całym kodzie oraz typów `TaskScheduler`/`TaskExecutor`,
  `@EnableScheduling` i `SchedulingConfigurer` poza modułem `background`; reguła o `Executors`,
  `Thread.of*`, `new Thread` i `SmartLifecycle` zostaje.
- Moduły dostarczają beany `BackgroundTask` (nazwa, okres, `run()`). Szczegóły i wzorzec roszczeń:
  [0010](0010-background-and-notifications.md).

### Logowanie
- SLF4J przez `@Slf4j`, placeholdery `{}`, wyjątek jako ostatni argument. Nigdy nie logujemy
  sekretów, haseł, tokenów, ciasteczek ani treści notatek.
- Poziomy: INFO dla zmian stanu (start, logowanie, wysłane powiadomienie), DEBUG dla rutynowych
  kroków (przebieg zadania w tle), WARN dla sytuacji nieoczekiwanych, ale obsłużonych, ERROR dla
  błędów wymagających uwagi.
- Zmiany danych użytkownika trafiają tylko do logów aplikacji (bez audytu w bazie,
  [0005](0005-auth-and-security.md)).
- Zwykły tekst ze wzorcem, lokalnie i w obrazie (bez JSON): treść wiadomości przechodzi przez
  `%replace` Logbacka zamieniający znaki sterujące i znaki kierunkowe Unicode. Bez własnego
  sanitizera.

### Limity połączeń z bazą
- `spring.datasource.hikari.connection-init-sql` ustawia przy każdym połączeniu
  `idle_in_transaction_session_timeout` (60 s) i `lock_timeout` (5 s) przez `set_config`, jak
  w wakey. To miejsce `postgres-only` ([0007](0007-postgresql-only.md)).

## Consequences

- Bez Spring Modulith tracimy diagramy i `@ApplicationModuleTest`; regułę modułów piszemy sami
  w ArchUnit (kilkadziesiąt linii testu).
- Każdy moduł ma tę samą budowę, więc słabszy model znajduje kod bez szukania.
- Zadania o stałym opóźnieniu dzielą wątek harmonogramu, więc zadanie w tle nie może blokować na
  długo; długie prace dzielimy na partie ([0010](0010-background-and-notifications.md)).

## Links

- [0001-stack.md](0001-stack.md), [0003-persistence-jpa.md](0003-persistence-jpa.md), [0006-static-checks.md](0006-static-checks.md), [0010-background-and-notifications.md](0010-background-and-notifications.md)
