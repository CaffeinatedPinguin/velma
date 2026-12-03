# 0010 — Zadania w tle i powiadomienia

- Status: accepted
- Date: 2026-11-30
- Superseded-by: none

## Context

Velma ma kilka prac w tle: przypomnienia zadań, materializację i auto-rozliczenie płatności,
przypomnienia płatności i wysyłkę powiadomień. Każda musi zadziałać dokładnie raz, także gdy
kiedyś pojawi się druga instancja albo proces padnie w trakcie. Wakey używa lidera z dzierżawą;
velma ma jedną instancję i prostsze potrzeby, więc wybiera roszczenia wierszy w bazie bez wyboru
lidera (D18). Kanały powiadomień przyjdą później; na start wystarczy log (D14).

## Decision

### Harmonogram
- Harmonogram dostarcza autokonfiguracja Spring Boota (`spring.task.scheduling.*`: prefiks wątku
  i limit czasu zamykania; rozmiar puli domyślny). `background.internal.BackgroundSchedulingConfiguration`
  (`@EnableScheduling`, `SchedulingConfigurer`) rejestruje każdy włączony bean `BackgroundTask`
  jako zadanie o stałym opóźnieniu równym `period()`; moduł nie tworzy własnego executora.
- Przebieg zadania ma DEBUG wokół `run()`; nieudany przebieg loguje ERROR z nazwą zadania, a wyjątek
  trafia do domyślnej obsługi błędów Springa dla zadań powtarzalnych, więc kolejne przebiegi trwają.
  Stałe opóźnienie nie pozwala, by jedno zadanie nałożyło się na siebie.
- Wyłącznik globalny `velma.background.enabled` (domyślnie `true` w `application.yml`) sprawia, że
  konfiguracja nie rejestruje żadnego zadania i loguje to na INFO. Wyłącznik per zadanie
  `velma.background.tasks.<zadanie>.enabled` (domyślnie `true`) zostaje. Zduplikowana nazwa zadania
  zatrzymuje start aplikacji.
- W testach integracyjnych wszystkie zadania są wyłączone, a test woła `run()` jawnie z `TestClock`.

### Wzorzec roszczenia
Jeden wzorzec dla przypomnień zadań, przypomnień płatności i dostaw powiadomień; wspólny kod
w module `background`, test równoległych roszczeń na PostgreSQL.

- Wiersz pracy ma: `status` (`PENDING`, `SENT`, `FAILED`), `fire_at`, `attempts`,
  `next_attempt_at`, `claimed_at` i unikalny klucz deduplikacji.
- Przebieg:
  1. Krótka transakcja: wybierz do 100 wierszy `PENDING` z `fire_at <= teraz`
     i `next_attempt_at <= teraz` (albo `claimed_at` starszym niż dzierżawa), z
     `FOR UPDATE SKIP LOCKED` ([0003](0003-persistence-jpa.md)); ustaw `claimed_at = teraz`;
     zatwierdź.
  2. Poza transakcją: wykonaj pracę (np. `NotificationChannel.send`).
  3. Krótka transakcja: sukces → `SENT`; błąd → `attempts + 1`, `next_attempt_at` według backoffu
     1 min / 5 min / 15 min / 1 h; po 5 próbach `FAILED`. W obu przypadkach `claimed_at = null`.
- Dzierżawa 5 min: wiersz z `claimed_at` starszym niż 5 min (proces padł) wraca do puli.
- Retencja: wiersze `SENT` i `FAILED` starsze niż 30 dni kasuje to samo zadanie.
- Unikalny klucz deduplikacji sprawia, że ponowne wygenerowanie tego samego przypomnienia nie
  tworzy drugiego wiersza (wstawienie z pominięciem duplikatu przez sprawdzenie klucza w tej samej
  transakcji i unikalny indeks jako ostateczna ochrona).
- Bez lidera: dwie instancje mogą działać jednocześnie, bo `SKIP LOCKED` daje każdej inne wiersze.

### Powiadomienia (D14)
- Port `NotificationChannel` jest generyczny: `send(NotificationMessage)` zwraca wynik (sukces albo
  błąd z powodem). Na start jedna implementacja: `LogNotificationChannel` (loguje INFO i zwraca
  sukces).
- `NotificationMessage` niesie: osobę, klucz i18n, parametry i względny URL w aplikacji (np.
  `/tasks/{id}`). W tym kroku moduł nie ma jeszcze tekstów (przyjdą w następnym PR); względny URL
  sprawdza wspólny predykat modułu `web`.
- Moduł `notifications` ma tabelę dostaw (wzorzec roszczenia wyżej). Moduły `tasks` i `payments`
  nie wołają kanału bezpośrednio: zapisują przypomnienie, a ich zadanie w tle w chwili `fire_at`
  sprawdza, czy przypomnienie jest nadal potrzebne, i przekazuje wiadomość do `notifications`.
- `notifications` ma publiczną operację, która anuluje oczekujące (`PENDING`) dostawy osoby po
  prefiksie klucza deduplikacji. `payments` sam anuluje nią swoje oczekujące dostawy, gdy
  przypomnienie przestaje być potrzebne. `notifications` nigdy nie pyta `payments` (brak krawędzi
  `notifications → payments`, [0002](0002-server-architecture.md)).
- E-mail, Pushover i inne kanały to nowe implementacje portu w etapie 5, po osobnej decyzji
  właściciela (ADR). Sekrety kanałów są w API tylko do zapisu.
- Klienci HTTP są dozwoleni wyłącznie w adapterach kanałów ([0005](0005-auth-and-security.md)).

## Consequences

- Dostawa jest „co najmniej raz” w rzadkim przypadku: kanał wysłał, a proces padł przed zapisem
  `SENT`. Przy kanale log to bez znaczenia; kanały zewnętrzne muszą to uwzględnić.
- Czas reakcji zależy od okresu zadania (np. co minutę); przypomnienie może przyjść do jednego
  okresu później niż `fire_at`.
- Zadania o stałym opóźnieniu dzielą wątek harmonogramu, co wymusza krótkie przebiegi; praca jest
  dzielona na partie po 100.

## Links

- [0002-server-architecture.md](0002-server-architecture.md), [0003-persistence-jpa.md](0003-persistence-jpa.md), [0007-postgresql-only.md](0007-postgresql-only.md)
- [product-features.md](../specs/product-features.md), [roadmap.md](../specs/roadmap.md)
