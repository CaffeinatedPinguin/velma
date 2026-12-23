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
Wzorzec opisany tutaj stosują moduły, które mają tabelę pracy (dziś `notifications`); każdy moduł
trzyma własny store i repozytorium w `internal`, a `background` daje tylko harmonogram i interfejs
`BackgroundTask`. Test równoległych roszczeń działa na PostgreSQL.

- Wiersz pracy ma: `status` (`PENDING`, `SENT`, `FAILED`), `fire_at`, `attempts`,
  `next_attempt_at`, `claimed_at`, `claim_token` i unikalny klucz deduplikacji. `claim_token` jest
  tokenem jednej dzierżawy: każde roszczenie nadaje nowy token, a zapis wyniku musi się na niego
  powołać.
- Przebieg:
  1. Krótka transakcja: wybierz partię `PENDING` z `fire_at <= teraz`
     i `next_attempt_at <= teraz` (albo `claimed_at` starszym niż dzierżawa), z
     `FOR UPDATE SKIP LOCKED` ([0003](0003-persistence-jpa.md)); ustaw `claimed_at = teraz` i nadaj
     nowy `claim_token`; zatwierdź. Wielkość partii to `velma.notifications.batch-size` (domyślnie 100).
  2. Poza transakcją: wykonaj pracę (np. `NotificationChannel.send`).
  3. Krótka transakcja: sukces → `SENT`; błąd → `attempts + 1`, `next_attempt_at` według listy
     `velma.notifications.retry-delays` (domyślnie 1 min / 5 min / 15 min / 1 h); próba o numerze
     równym rozmiarowi listy + 1 kończy się `FAILED`. W obu przypadkach `claimed_at = null` i
     `claim_token = null`. Zapis jest warunkowy: `UPDATE ... WHERE id = ? AND claim_token = ?`;
     spóźniony przebieg, którego dzierżawę przejęła inna instancja, nie zmienia wiersza i nie
     czyści nowszej dzierżawy.
- Przebieg ma budżet `velma.notifications.run-budget` (domyślnie 45 s, poniżej
  `delivery-period`): roszczenie idzie małymi porcjami w pętli, a po przekroczeniu budżetu przebieg
  nie zaczyna kolejnej wysyłki i oddaje roszczone, niewysłane wiersze do puli (`claimed_at = null`),
  więc nie czekają na wygaśnięcie dzierżawy.
- Wyjątek kanału przy jednym wierszu zapisuje nieudaną próbę w `finally`, przerywa bieżący przebieg,
  a pozostałe roszczone wiersze wracają do puli po dzierżawie i wysyła je następny przebieg.
- Wiersz, którego nie da się odtworzyć do `NotificationMessage` (np. po zaostrzeniu walidacji), nie
  blokuje partii: przebieg oznacza go `FAILED` i loguje WARN bez treści parametrów, a pozostałe
  wiersze wysyła dalej.
- Dzierżawa `velma.notifications.lease` (domyślnie 5 min): wiersz z `claimed_at` starszym niż
  dzierżawa (proces padł) wraca do puli, a nowe roszczenie nadaje nowy `claim_token`; wynik
  poprzedniego przebiegu jest wtedy ignorowany.
- Retencja: wiersze `SENT` i `FAILED` starsze niż `velma.notifications.retention` (domyślnie 30 dni)
  kasuje osobne zadanie `notification-retention`. Okresy zadań ustawiają
  `velma.notifications.delivery-period` i `velma.notifications.retention-period`.
- Klucz deduplikacji jest unikalny w parze (osoba, klucz), nie globalnie (`changeset` 0009 zmienia
  ograniczenie na `(person_id, deduplication_key)`). Dwie osoby mogą więc mieć ten sam klucz, a ta
  sama osoba nie dostaje drugiego wiersza; ponowne wygenerowanie tego samego przypomnienia nie
  tworzy duplikatu.
- Planowanie dostawy (`NotificationService.schedule`) zapisuje wiersz w osobnej transakcji
  (`REQUIRES_NEW` + `flush`). Dzięki temu duplikat z unikalnego ograniczenia nie oznacza transakcji
  wołającego jako rollback-only i nie wycieka przy jej zatwierdzeniu; moduły `tasks` i `payments`
  mogą planować z własnych operacji transakcyjnych. Wiersz planowany przeżyje wycofanie transakcji
  wołającego — klucz deduplikacji chroni przed powtórzeniem.
- Bez lidera: dwie instancje mogą działać jednocześnie, bo `SKIP LOCKED` daje każdej inne wiersze.

### Płatności: zadanie i przypomnienia

- Zadanie `payments` (przy starcie i co `velma.payments.task.period`, domyślnie 1 h; wyłącznik
  `velma.background.tasks.payments.enabled`) odwiedza osoby z danymi płatności partiami
  (`velma.payments.task.batch-size`): materializacja, auto-rozliczenie do skutku (najwyżej
  `max-settle-rounds` rund) i planowanie przypomnień. Błąd jednej osoby nie zatrzymuje pozostałych;
  wiele instancji jest bezpiecznych dzięki blokadom wierszy usługi, wystąpienia i metody oraz kluczom.
- Planer czyta stan pod blokadą wiersza obiektu, a każdy zapis, który unieważnia przypomnienie, kasuje
  oczekujące dostawy po najwęższym prefiksie `ReminderPolicy` w swojej transakcji (lista w
  `ReminderCancellations`). Już wysłane dostawy zostają. Horyzont dotyczy daty wysyłki
  (`velma.payments.reminders.horizon-days`, 30), okno przeszłości to `past-window` (24 h).
- Treść: klucz `payments.reminder.<rodzaj>`, parametry `title`, `amount` (pusty = „nieznana”) i `date`,
  adres `/payments/occurrences/<id>`, `/payments/services/<id>` albo `/payments/methods`.

### Powiadomienia (D14)
- Port `NotificationChannel` jest generyczny: `send(NotificationMessage)` zwraca wynik (sukces albo
  błąd z powodem). Na start jedna implementacja: `LogNotificationChannel` (loguje klucz i zwraca
  sukces).
- `NotificationMessage` niesie: osobę, klucz wiadomości, parametry i względny URL w aplikacji (np.
  `/tasks/{id}`). W tym kroku kanał loguje tylko klucz; względny URL sprawdza wspólny predykat
  modułu `web`.
- Zadanie dostaw loguje INFO po wysłanej dostawie, WARN po odrzuceniu z bezpiecznym powodem i ERROR,
  gdy wiersz przechodzi w `FAILED`; przebieg i roszczoną partię loguje na DEBUG (ADR 0002).
- Moduł `notifications` ma tabelę dostaw (wzorzec roszczenia wyżej). Moduły `tasks` i `payments`
  nie wołają kanału bezpośrednio i nie sprawdzają przypomnienia dopiero „w chwili `fire_at`”:
  planują dostawę z wyprzedzeniem, a każdy zapis, który zmienia stan zadania, kasuje jej wiersz
  w tej samej transakcji.
- Przypomnienia zadań planuje systemowe zadanie `task-reminders`: czyta strony otwartych,
  niezarchiwizowanych zadań z przypomnieniami, liczy momenty przez `TaskReminder` i planuje dostawy
  z kluczami `TASK:<zadanie>:<data wystąpienia>:<minuty>`. Okres i okno generowania
  (`velma.tasks.reminders.period`, `past-window`, `future-window`, `batch-size`) są konfiguracją.
  `future-window` musi pokryć najdłuższe przypomnienie (7 dni) plus jeden okres, a `past-window`
  nie przekracza retencji powiadomień (`velma.notifications.retention`, wiązanej w tym module jako
  `velma.tasks.reminders.notification-retention`). Okno jest domknięte
  `[teraz − past-window, teraz + future-window]`; moment starszy niż okno nie powstaje. Ukończenie, archiwizacja, zmiana listy przypomnień, status wystąpienia i usunięcie
  kasują oczekujące dostawy; zmiana harmonogramu, strefy albo powtarzania usuwa wszystkie dostawy
  zadania, także wysłane, żeby nowy termin dostał nową dostawę. Kasowanie należy do transakcji
  zapisu zadania (`NotificationDeliveryStore` dołącza do niej przez `REQUIRED`), więc jego porażka
  wycofuje także zmianę zadania.
- Wyścig plannera ze zmianą zadania: strona kandydatów wybiera tylko identyfikatory zadań. Planner
  planuje każde zadanie w osobnej transakcji, która najpierw bierze `@Lock(PESSIMISTIC_WRITE)` na
  wierszu zadania (kolejność blokad z [0003](0003-persistence-jpa.md): osoba → lista → zadanie),
  a dopiero potem czyta stan zadania, jego przypomnienia i statusy wystąpień i zapisuje dostawy.
  Każda droga kasowania (edycja, ukończenie, archiwizacja, usunięcie, zmiana albo usunięcie statusu
  wystąpienia) bierze tę samą blokadę wiersza zadania **przed** skasowaniem dostaw, więc planner nie
  odczyta stanu sprzed zmiany i nie przywróci skasowanej dostawy. `NotificationService.schedule`
  wstawia wiersz w `REQUIRES_NEW` przy trzymanej blokadzie zadania, a kasowanie bierze wiersz zadania
  przed wierszami dostaw, więc kolejność commitów jest ta sama i nie ma zakleszczenia.
- Każda nowa droga zamknięcia zadania (ukończenie, archiwizacja, pominięcie wystąpienia, usunięcie)
  musi anulować oczekujące dostawy w tej samej transakcji, w której zapisuje stan zadania.
- Planowanie z wyprzedzeniem ma dwa przyjęte ograniczenia. Po pierwsze, treść dostawy (tytuł,
  termin, minuty) jest stanem z chwili planowania: późniejsza zmiana samego tytułu nie przepisuje
  już zaplanowanego wiersza. Po drugie, dostawa roszczona przez dyspozytor tuż przed zapisem może
  wyjść mimo ukończenia albo archiwizacji zadania; kasowanie usuwa wiersze, nie zatrzymuje wysyłki
  w toku. Oba przypadki są akceptowane: kanał log nie ma skutków ubocznych, a zmiana harmonogramu
  i tak kasuje wysłane dostawy i planuje nowe.
- `notifications` ma publiczną operację, która anuluje oczekujące (`PENDING`) dostawy osoby po
  prefiksie klucza deduplikacji, oraz operację usuwającą wszystkie dostawy osoby po prefiksie
  (także `SENT` i `FAILED`). `tasks` i `payments` wołają je z własnych transakcji zapisu.
  `notifications` nigdy nie pyta `payments` (brak krawędzi `notifications → payments`,
  [0002](0002-server-architecture.md)).
- E-mail, Pushover i inne kanały to nowe implementacje portu w etapie 3, po osobnej decyzji
  właściciela (ADR). Sekrety kanałów są w API tylko do zapisu.
- Klienci HTTP są dozwoleni wyłącznie w adapterach kanałów ([0005](0005-auth-and-security.md)).

## Consequences

- Dostawa jest „co najmniej raz” w rzadkim przypadku: kanał wysłał, a proces padł przed zapisem
  `SENT`. Przy kanale log to bez znaczenia; kanały zewnętrzne muszą to uwzględnić.
- Wynik przebiegu, którego dzierżawa wygasła, jest ignorowany (warunkowy zapis po `claim_token`),
  więc nie nadpisze wyniku nowszego roszczenia ani nie wyczyści jego dzierżawy.
- Czas reakcji zależy od okresu zadania (np. co minutę); przypomnienie może przyjść do jednego
  okresu później niż `fire_at`.
- Zadania o stałym opóźnieniu dzielą wątek harmonogramu, co wymusza krótkie przebiegi; praca jest
  dzielona na partie o rozmiarze `velma.notifications.batch-size` (domyślnie 100).

## Links

- [0002-server-architecture.md](0002-server-architecture.md), [0003-persistence-jpa.md](0003-persistence-jpa.md), [0007-postgresql-only.md](0007-postgresql-only.md), [0013-notification-channels.md](0013-notification-channels.md)
- [product-features.md](../specs/product-features.md), [roadmap.md](../specs/roadmap.md)
