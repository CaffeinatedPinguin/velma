# 0003 — Persystencja: JPA, Liquibase i czas

- Status: accepted
- Date: 2026-11-30
- Superseded-by: none

## Context

Wakey używa Spring Data JDBC i `JdbcClient`. Velma ma więcej relacji wewnątrz modułów (zadanie →
tagi, wystąpienia, kolumny; usługa → wystąpienia, przypomnienia), a obecna wersja aplikacji działa
na JPA. Właściciel świadomie wybrał JPA (D6). Edycje w aplikacji jednej osoby rzadko się ścigają,
więc bez wersjonowania rekordów; wyścigi procesów tła zamykają blokady w bazie (D11). Decyzje
zapadły w grill-me 2026-11-30.

## Decision

### Encje i repozytoria
- **Hibernate + Spring Data JPA.** `spring.jpa.open-in-view=false`,
  `spring.jpa.hibernate.ddl-auto=validate`; schemat tworzy wyłącznie Liquibase.
- Encje (`@Entity`) tylko w `dev.velma.<moduł>.internal`. Publiczne sygnatury (pakiet główny
  modułu, `web`) nigdy nie zawierają encji — pilnuje ArchUnit.
- Encje dziedziczą po `dev.velma.persistence.BaseEntity`, które nadaje `UUID` z aplikacji i prowadzi
  `created_at`/`updated_at` przez audyt Spring Data z `Clock`. `BaseEntity` implementuje
  `Persistable<UUID>`: flaga `isNew` (pole `@Transient`) jest prawdziwa dla nowej encji, a `@PostPersist`
  i `@PostLoad` ją zdejmują. Dzięki temu `save` nowej encji z id nadanym przez aplikację woła
  `persist` (INSERT bez wcześniejszego SELECT), a nie `merge`. Encja nie przekazuje czasu utworzenia
  do zapisu — `created_at` nadaje audyt przy INSERT, a rekord zwracany przez moduł czyta go z encji.
  Jedyny wyjątek to dziennik tylko do dopisywania `SecurityEventEntity` z własnym `occurred_at`;
  wyjątek jest nazwany w regule ArchUnit.
- Encje, które przeglądarka może zaszyfrować, dziedziczą po
  `dev.velma.persistence.SealableEntity` ([0014](0014-private-session.md)).
- Relacje JPA (`@OneToMany`, `@ManyToOne`, `@ManyToMany`) tylko między encjami jednego modułu.
  Między modułami wyłącznie skalarne id (`person_id`, `tag_id`, `file_id`). Klucze obce w bazie
  mogą łączyć tabele różnych modułów; kasowanie relacji robi `ON DELETE CASCADE`.
- Każda tabela przypisań tagów (`*_tag`) ma własne `person_id` i złożony klucz obcy
  `(person_id, tag_id) → tag(person_id, id)` z `ON DELETE CASCADE`. Wymaga to unikalnego klucza
  `tag(person_id, id)`; baza pilnuje wtedy, że przypisanie nie łączy tagu innej osoby, a usunięcie
  tagu kasuje jego przypisania.
- Tabela `task_reminder_offset` (wartości „minut przed”) ma `person_id` i złożony klucz obcy
  `(person_id, task_id) → task(person_id, id)` z `ON DELETE CASCADE`, unikalne
  `(task_id, minutes_before)` i `CHECK` zakresu 1–10 080; usunięcie zadania kasuje jego przypomnienia
  kaskadą, a zmiana listy wartości zastępuje wiersze w transakcji edycji zadania.
- Encje mają `@NoArgsConstructor(access = PROTECTED)` (wymóg JPA, świadomy wyjątek w
  `lombok.config`, [0006](0006-static-checks.md)).
- Każde zapytanie o dane użytkownika zawęża `person_id` ([0005](0005-auth-and-security.md)).

### Zapytania
- Dozwolone: metody pochodne Spring Data, `@Query` w JPQL z parametrami nazwanymi,
  `Specification`.
- **Zakaz natywnego SQL w kodzie:** `@Query(nativeQuery = true)`,
  `EntityManager.createNativeQuery`, `JdbcTemplate`, `JdbcClient`, `NamedParameterJdbcTemplate`.
  ArchUnit z pustą listą wyjątków (odpowiednik reguły wakey „`JdbcClient` tylko w …”).
- Bez konkatenacji napisów w JPQL. `LIKE` pisany w `@Query` albo `Specification` tylko przez helper
  `LikePattern.contains(text)`, który escapuje ukośnik wsteczny, `%` i `_`, a zapytanie deklaruje
  ukośnik wsteczny jako znak ucieczki (`ESCAPE`) ([0005](0005-auth-and-security.md)). Metody
  pochodne Spring Data (`StartingWith`, `Containing`) są dozwolone, bo same escapują wzorzec.
- Funkcje PostgreSQL (np. `pg_trgm`, indeksy częściowe) tylko w changesetach Liquibase, z
  markerem `postgres-only` ([0007](0007-postgresql-only.md)).
- **Stała liczba zapytań (bez N+1).** Powiązania dociągamy jednym zapytaniem na odczyt listy (np.
  tagi wszystkich notatek strony jednym `IN`). Każda lista ma test licznika zapytań
  (`QueryCountingDataSource` z `testsupport`, jak w wakey).

### Konflikty edycji i blokady (D11)
- **Bez pola `version` i `@Version` nigdzie.** Ostatni zapis wygrywa; użytkownik nie dostaje 409
  za równoległą edycję.
- Wyścigi procesów (auto-rozliczenie vs ręczne rozliczenie, materializacja vs zmiana rytmu) zamyka
  blokada wiersza rodzica: `@Lock(LockModeType.PESSIMISTIC_WRITE)` na metodzie repozytorium, która
  czyta wiersz usługi (`SELECT … FOR UPDATE`), oraz unikalne klucze (np.
  `(service_id, expected_date)`). Każdy taki wyścig ma test współbieżności na PostgreSQL.
- **Globalna kolejność blokad:** zawsze osoba → lista → zadanie/kolumna → tag; Skrzynka (brak wiersza
  listy) bierze wiersz osoby. Kolejność obowiązuje każdy kod, który bierze więcej niż jedną blokadę.
- **Blokady płatności:** zawsze osoba → metoda płatności → usługa → wystąpienie → tag. Zapis usługi,
  który wskazuje metodę domyślną, blokuje najpierw wiersz tej metody, potem wiersz usługi; zmiana
  rodzaju albo usunięcie metody blokuje wiersz metody, potem wiersze usług, które mają ją za domyślną
  (rosnąco po id). Materializacja, zmiana rytmu, zmiana i usunięcie usługi, koniec i odnowienie czytają
  usługę ponownie pod `@Lock(PESSIMISTIC_WRITE)` (`PaymentServiceRepository.findLockedByIdAndPersonId`)
  i dopiero wtedy decydują; wystąpienie blokuje się po usłudze, nigdy odwrotnie.
- **Blokady wystąpień:** rozliczenie, auto-rozliczenie, wznowienie, korekta i dodanie płatności
  dodatkowej bierze metodę (gdy ją używa), potem usługę, potem wiersz wystąpienia
  (`PaymentOccurrenceRepository.findLockedByIdAndPersonId`); płatność jednorazowa bierze tylko swoją
  metodę i własny wiersz. Metodę i usługę trzeba znać przed blokadą, więc krok czyta je wcześniej
  zapytaniem skalarnym (`OccurrenceRoute`, bez ładowania encji), a po blokadach sprawdza je ponownie; gdy
  domyślna metoda usługi zmieniła się w międzyczasie, krok się wycofuje i powtarza (do 3 razy, potem 409
  `OCCURRENCE_CHANGED`), zamiast brać blokadę metody po usłudze. Stan, termin i tryb rozliczenia
  auto-rozliczenia są sprawdzane dopiero po blokadach; wygrywa pierwszy zapis.
- **Kolejność list zadań osoby:** każda zmiana katalogu list (utworzenie, usunięcie, zmiana
  kolejności, nazwa, archiwizacja) bierze `@Lock(PESSIMISTIC_WRITE)` na wierszu osoby, bo ona jest
  rodzicem katalogu. Gęstość pozycji 1..N, także z listami archiwalnymi, pilnuje transakcja z tą
  blokadą oraz unikalny constraint `(person_id, list_position)` na tabeli list, odroczony do końca
  transakcji. Wiersza Skrzynki nie ma, więc bierze ona wiersz osoby.
- **Katalog kolumn kanban:** każda zmiana katalogu kolumn (utworzenie, usunięcie, zmiana kolejności,
  nazwa) bierze `@Lock(PESSIMISTIC_WRITE)` na wierszu listy, a nie osoby. Gęstość pozycji 1..N
  pilnuje transakcja z tą blokadą oraz unikalny constraint `(list_id, column_position)` na tabeli
  kolumn, odroczony do końca transakcji. Kolumna wskazuje listę złożonym kluczem obcym
  `(person_id, list_id) → task_list(person_id, id)` z `ON DELETE CASCADE`, więc nie może należeć do
  listy innej osoby, a usunięcie listy kasuje jej kolumny. Skrzynka nie ma wiersza listy, więc nie ma
  kolumn kanban.
- Ta sama blokada wiersza rodzica zamyka wyścigi, w których „ostatni zapis wygrywa” zgubiłby dane
  albo zepsuł pozycje:
  - równoległe dopisywanie do notatki: blokada wiersza notatki przed odczytem treści, więc oba
    fragmenty trafiają do notatki po kolei;
  - zmiana kolejności zadań na liście i przeniesienia w kanbanie: blokada wiersza listy (kolejność
    na liście; w Skrzynce wiersz osoby) albo kolumny (przeniesienie w kanbanie; między kolumnami
    obie), więc pozycje zostają gęste 1..N.
  - zmiana stanu zadania (ukończenie, wznowienie, archiwizacja, przywrócenie): blokada wiersza osoby,
    jak pozostałe zmiany zadania, więc równoległe zmiany stanu tego samego zadania nie gubią się
    nawzajem, a idempotentne powtórzenie nie zapisuje wiersza.
- **Roszczenia zadań w tle:** `@Lock(PESSIMISTIC_WRITE)` +
  `@QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "-2"))`. Hibernate
  generuje wtedy `FOR UPDATE SKIP LOCKED` na PostgreSQL. **Przed użyciem sprawdź to w dokumentacji
  wersji Hibernate z BOM Spring Boota** i potwierdź testem, że dwa równoległe roszczenia nie
  dostają tych samych wierszy. Metoda nosi marker `postgres-only`. Przebieg:
  [0010](0010-background-and-notifications.md).

### Liquibase
- Format XML. `db/changelog/db.changelog-master.xml` z jawnymi `<include>` w kolejności, bez
  `includeAll`.
- Jeden changeset na plik: `db/changelog/changes/NNNN-<opis>.xml` (numer czterocyfrowy, rosnący).
- Tylko do przodu: zmiana schematu to nowy changeset; nie edytujemy wgranych.
- Tabele Spring Session JDBC tworzy changeset (`spring.session.jdbc.initialize-schema: never`).

### Czas i typy
- `Instant` ↔ `TIMESTAMPTZ`. Identyfikatory: `UUID` nadawany przez aplikację (jak w wakey),
  natywny typ `UUID` w PostgreSQL. Oba typy natywne to miejsca `postgres-only`: każdy changeset,
  który ich używa, ma marker i wiersz w [0007](0007-postgresql-only.md).
- Harmonogram zadania: `LocalDate` / `LocalDateTime` plus strefa IANA w osobnej kolumnie; instant
  liczymy przy odczycie ze strefy zapisanej w wierszu, nigdy ze strefy JVM ani kontenera.
- Godzinę w luce DST odrzuca tylko walidacja wejścia; harmonogram odczytany z wiersza powstaje także
  wtedy, gdy po zmianie reguł strefy jego czas wypada w luce, a termin liczy `LocalDateTime.atZone`
  (przesunięcie w przód o długość luki, nakładka → wcześniejszy offset).
- Daty płatności: `LocalDate` w strefie osoby. Kwoty: `DECIMAL(12,2)` ↔ `BigDecimal`. Waluta:
  trzy wielkie litery (ISO 4217).
- „Dziś” liczymy zawsze z `Clock` i strefy osoby.

## Consequences

- JPA ukrywa SQL; ryzyko N+1 i niekontrolowanych zapytań zamykają testy licznika zapytań i zakaz
  relacji między modułami.
- Bez `version` utrata równoległej edycji tej samej notatki w dwóch kartach jest możliwa i
  akceptowana (jedna osoba).
- Zakaz natywnego SQL oznacza, że zapytania wymagające funkcji PostgreSQL muszą dać się wyrazić
  w JPQL (np. `lower(...) LIKE`) i korzystać z indeksów założonych w Liquibase.

## Links

- [0002-server-architecture.md](0002-server-architecture.md), [0005-auth-and-security.md](0005-auth-and-security.md), [0007-postgresql-only.md](0007-postgresql-only.md), [0010-background-and-notifications.md](0010-background-and-notifications.md)
