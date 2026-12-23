# Funkcje produktu

Ten dokument mówi, **co robi** velma: zachowania, reguły walidacji i przypadki brzegowe. Kolejność
powstawania: [roadmap.md](roadmap.md). Kontrakt błędów i statusy HTTP:
[0004](../decisions/0004-api-contract.md). Reguły opisują zachowanie, a nie implementację; nazwy
pól są robocze i ostatecznie ustala je kontrakt `api/openapi/public.json`.

## Spis treści

- [Zasady ogólne](#1-zasady-ogólne)
- [Profil, język i sesje](#2-profil-język-i-sesje)
- [Tagi](#3-tagi)
- [Notatki](#4-notatki)
- [Wyszukiwanie](#5-wyszukiwanie)
- [Listy zadań](#6-listy-zadań)
- [Zadania](#7-zadania)
- [Powtarzanie i wystąpienia](#8-powtarzanie-i-wystąpienia)
- [Przypomnienia zadań](#9-przypomnienia-zadań)
- [Kanban i kolejność](#10-kanban-i-kolejność)
- [Płatności](#11-płatności)
- [Załączniki](#12-załączniki)
- [Nawigacja i szybkie dodawanie](#13-nawigacja-i-szybkie-dodawanie)

## 1. Zasady ogólne

- Każdy rekord należy do jednej osoby. Rekord innej osoby zachowuje się jak nieistniejący (404).
  Bez współdzielenia, przestrzeni i ról ([0005](../decisions/0005-auth-and-security.md)).
- Ostatni zapis wygrywa; nie ma konfliktów wersji przy edycji.
- „Dziś” i „teraz” zawsze w efektywnej strefie czasowej osoby.
- Teksty w PL i EN; serwer zwraca kody błędów, nie zdania.
- Kalendarz jest poza zakresem.

## 2. Profil, język i sesje

- **Strefa czasowa:** osoba może ustawić strefę IANA (`PUT /api/v1/profile/timezone`) albo ją
  usunąć (`DELETE`); bez ustawienia obowiązuje strefa domyślna instancji `velma.time.zone`. Nieznana
  strefa = 400. `GET` zwraca strefę ustawioną i efektywną.
- **Język:** PL albo EN, zapisany w profilu; używany w UI i w treści powiadomień.
- **Motyw:** auto, jasny albo ciemny ([0009](../decisions/0009-theme.md)).
- **Moje sesje:** lista własnych sesji (utworzenie, ostatnia aktywność, przeglądarka, oznaczenie
  bieżącej); unieważnienie jednej albo wszystkich poza bieżącą. Sesja wygasa po 30 min
  bezczynności i po 12 h od zalogowania.
- **Logowanie** odbywa się przez OIDC albo konto lokalne w PostgreSQL. Administrator tworzy konta
  lokalne i resetuje hasła przez API. Obie operacje ustawiają hasło tymczasowe. Po zalogowaniu
  takim hasłem użytkownik może jedynie ustawić własne hasło albo się wylogować.
  Użytkownik może też zmienić hasło w ustawieniach po zalogowaniu lokalnym. Podaje obecne
  hasło i wybiera inne, o długości co najmniej 15 znaków i najwyżej 72 bajtów UTF-8.
  W aplikacji nie ma publicznej rejestracji ani odzyskiwania hasła przez e-mail.
  Pierwsze logowanie tworzy osobę z rolą USER. Skrzynka jest listą wirtualną, a ustawienia
  płatności nie powstają (brak ich wiersza oznacza wartości domyślne).
- **Tokeny API:** każda osoba zarządza własnymi tokenami wyłącznie z sesji przeglądarki
  (`/api/v1/me/tokens`): lista, utworzenie z jednorazowym pokazaniem pełnej wartości `vl_…`
  i unieważnienie. W bazie jest tylko SHA-256, prefiks, nazwa, zakres READ/WRITE i daty; opcjonalna
  data wygaśnięcia musi być w przyszłości.
  Token działa w nagłówku `Authorization: Bearer vl_…` w bezstanowym łańcuchu (bez sesji i CSRF),
  w zakresie jawnie dozwolonych operacji (READ lub WRITE z odmową domyślną); zarządzanie kontem,
  sesjami, tokenami, administracja i sejf wymagają sesji. Odrzucenie (zły, wygasły, unieważniony
  token albo konto z hasłem tymczasowym) to 401, operacja poza zakresem to 403, a przekroczenie
  limitu żądań per token to 429 z `Retry-After`. Każda zmiana hasła lokalnego (reset administratora
  lub zmiana własna) unieważnia tokeny osoby.

## 3. Tagi

- Katalog tagów osoby, wspólny dla notatek, zadań i płatności.
- Nazwa: przycinana z obu stron, bez znaku `#`, 1–60 znaków. Unikalność po nazwie znormalizowanej
  (`lower(trim(nazwa))`) w obrębie osoby; duplikat = 409.
- Kolor opcjonalny, wyłącznie ze stałej palety tokenów motywu (zamknięty zbiór, enum w API); bez
  dowolnego hex ([0009](../decisions/0009-theme.md)).
- Lista sortowana po nazwie bez rozróżniania wielkości liter; każdy tag ma licznik użyć (notatki,
  zadania, płatności): każdy z tych modułów liczy swoje użycia jednym zapytaniem (liczba na id
  tagu), a katalog tagów je sumuje.
- Przypisanie tagu innej osoby = 404. Skasowanie tagu kasuje jego przypisania; rekordy zostają.

## 4. Notatki

- Notatka to ciągły dokument w **czystym tekście**. Treści nie interpretujemy jako Markdown ani
  HTML.
- **Pola:** tytuł opcjonalny (pusty albo z samych spacji = brak; najwyżej 180 znaków), treść 1-10 000
  znaków **bez przycinania** (pusta albo z samych białych znaków = 400), najwyżej 20 różnych tagów, lista
  (`listId`; puste = Skrzynka), flagi `pinned` i `archived`, czasy utworzenia i zmiany.
- **Akcje:** otwarcie (tylko odczyt), edycja, przeniesienie do listy, dopisanie, przypięcie,
  archiwizacja, skasowanie.
- **Flagi:** `PATCH` przyjmuje dokładnie jedno z `{pinned}` albo `{archived}`; oba albo żadne = 400.
- **Archiwum:** archiwalna notatka nie pozwala na edycję, przeniesienie, dopisywanie ani dodanie
  załącznika (409); można ją przywrócić i skasować.
- **Listy notatek:** każda osoba ma własny katalog list (`/api/v1/note-lists`): odczyt, tworzenie,
  zmiana nazwy (1–120 znaków po przycięciu), kolejność i usunięcie pustej listy. Skrzynka jest
  wirtualna, zawsze pierwsza i oznacza `listId = null`; nie ma wiersza w bazie ani akcji zarządzania.
  Niepusta lista (także z samymi archiwalnymi notatkami) = 409, cudza lub nieistniejąca = 404.
  `PUT /api/v1/notes/{id}/list` z wymaganym `listId` (UUID albo null) zmienia tylko przypisanie
  notatki; edycja, dopisanie, przypięcie i archiwizacja zachowują listę, a archiwalna notatka
  wymaga najpierw przywrócenia.
- **Lista:** filtr aktywne / archiwalne, opcjonalnie lista albo Skrzynka (`listId` albo `inbox=true`;
  razem = 400, brak filtra = wszystkie); przypięte zawsze na górze; domyślne sortowanie po czasie
  zmiany malejąco. Filtry w UI: wszystkie, przypięte, zmienione w ostatnich 7 dniach. Sortowania
  w UI: ostatnio zmienione, najstarsze utworzenie, tytuł rosnąco.
- **Dopisywanie (idempotentne):** `POST /api/v1/notes/{id}/append` z `{content, requestId}`.
  - Nowa treść = stara + pusta linia (dwa znaki nowej linii) + fragment; wynik najwyżej 10 000 znaków, inaczej 400.
  - Serwer zapamiętuje `(notatka, requestId, SHA-256 fragmentu, początek dopisanego fragmentu)`.
  - Ten sam `requestId` z tą samą treścią zwraca pierwotny `appendedContentStart` i nie dopisuje
    drugi raz; ten sam `requestId` z inną treścią = 409.
  - UI generuje `requestId` raz na szkic dopisania, więc ponowienie po błędzie sieci nie dubluje
    tekstu.
  - Równoległe dopisania do tej samej notatki nie gubią się: każde czeka na blokadę wiersza
    notatki i dopisuje się do treści po poprzednim.
- Dopisywanie, edycja i nowa notatka to trzy osobne akcje; UI zawsze jasno mówi, która jest
  wykonywana.
- Otwarta notatka i otwarte zadanie to podgląd tylko do odczytu; formularz otwiera „Edytuj”.
  Lista wybrana w edytorze jest zapisywana dopiero przyciskiem „Zapisz”.
- „Doklej” przyjmuje tekst wpisany w polu albo od razu dopisuje zawartość schowka. Gdy
  przeglądarka nie pozwala odczytać schowka, przycisk schowka jest wyłączony z wyjaśnieniem.

### Szyfrowane listy i sesja prywatna

- Listę przy tworzeniu można oznaczyć jako **szyfrowaną** (tylko przy odblokowanej sesji); rodzaju
  nie da się zmienić. Przeglądarka szyfruje tytuły i treści jej notatek
  ([0014](../decisions/0014-private-session.md)).
- **Sesja prywatna:** jedno hasło na osobę (co najmniej 12 znaków), osobne od hasła konta.
  Odblokowanie ikoną kłódki na 5, 15, 30 albo 60 minut; odliczanie, „Przedłuż”, „Zablokuj”,
  ostrzeżenie w ostatniej minucie. Niezapisany szkic opóźnia blokadę po czasie. Odświeżenie, nowa
  karta i wylogowanie wymagają ponownego hasła.
- Bez odblokowania szyfrowanych list i ich notatek nie ma w katalogu, „Wszystkich”, archiwum,
  wyszukiwarce ani licznikach tagów; po ID jest 404. Tokeny API nie widzą ich nigdy.
- Notatka szyfrowana nie ma plików ani „Doklej” i nie jest przeszukiwana. Notatki z plikami nie da
  się przenieść do szyfrowanej listy. Wejście do szyfrowanej listy i wyjście z niej wymaga
  potwierdzenia w „Przenieś do…”.
- Ustawienia: zmiana hasła (wymaga obecnego) i usunięcie danych szyfrowanych wraz z hasłem (bez
  hasła, po wpisaniu słowa potwierdzenia). Zapomnianego hasła nie da się odzyskać.

## 5. Wyszukiwanie

- `GET /api/v1/search?q=` z `q` o długości 1–200 znaków; pusty `q` zwraca puste sekcje, a dłuższy
  niż 200 znaków = 400. Zakres notatek wybierają `noteListId` albo `noteInbox=true` (razem = 400,
  brak = wszystkie listy i Skrzynka). Zakres zadań wybiera `taskListId` (brak = wszystkie listy
  i Skrzynka). Parametry zakresu są niezależne: identyfikator notatek trafia tylko do sekcji
  notatek, a identyfikator zadań tylko do sekcji zadań.
- Wynik ma sekcje: notatki (tytuł, treść), tagi (nazwa), zadania (tytuł, opis, lista, dzień terminu,
  znacznik przeterminowania i archiwizacji) i listy zadań (nazwa, znacznik archiwizacji). Każda
  sekcja jest ograniczona limitem z konfiguracji serwera i posortowana stabilnie (notatki i zadania
  po czasie zmiany malejąco, tagi i listy po nazwie rosnąco, remisy rozstrzyga id).
- Zadania dopasowują `lower(title)` i `lower(description)`, a `taskListId` ogranicza sekcję zadań
  do jednej listy jeszcze przed sortowaniem i limitem; listy zadań dopasowują `lower(name)`.
- Dopasowanie bez rozróżniania wielkości liter, „zawiera”. Znaki `%`, `_`, ukośnik wsteczny i apostrof w zapytaniu są
  zwykłymi znakami.
- Tokeny `#nazwa` w zapytaniu to filtry tagów łączone AND (porównywane po `lower(trim)`, powtórzenia
  znormalizowanych filtrów są usuwane); reszta tekstu to dopasowanie treści. Nieznany albo cudzy
  `#tag` daje puste sekcje notatek i zadań bez błędu; sekcje tagów i list zadań nadal dopasowują
  sam tekst.
- Kontekst w UI: w module zadań szukamy zadań, list i tagów (na stronie listy tylko zadań tej
  listy); w module notatek tytułów, treści i tagów notatek. Adres strony wyników zapisuje zakres,
  więc odświeżenie i „Wstecz” zachowują kontekst.

## 6. Listy zadań

- Każda osoba ma **Skrzynkę**: listę wirtualną bez wiersza w bazie. Zadanie bez listy
  (`listId` puste) leży w Skrzynce ([0002](../decisions/0002-server-architecture.md)).
- Skrzynki nie ma w `/api/v1/task-lists`, więc nie można jej przemianować, zarchiwizować, skasować
  ani przesunąć. Frontend pokazuje ją jako stałą pierwszą pozycję przed listami osoby.
- Skrzynka nie ma kolumn kanban (kolumna zawsze należy do prawdziwej listy), więc jej widok to
  tylko lista.
- Filtr listy zadań ma wartość „Skrzynka”, która oznacza zadania z pustym `listId`.
- Nazwa listy: 1–120 znaków. Skasowanie listy z zadaniami = 409.
- Widok listy: przełącznik „Lista | Kanban” zapamiętany osobno dla każdej listy (w przeglądarce);
  Skrzynka go nie ma.

## 7. Zadania

### Pola

- Tytuł przycinany, 1–255 znaków; opis czystym tekstem do 1 000 000 znaków; priorytet `NONE`,
  `LOW`, `MEDIUM`, `HIGH`; lista (puste = Skrzynka); kolumna kanban (opcjonalna, nie w Skrzynce);
  tagi (najwyżej 20 różnych); harmonogram; powtarzanie; przypomnienie.

### Lista i filtry

- `GET /api/v1/tasks` zwraca stronę zadań osoby. Filtry łączone I: lista albo Skrzynka, stan
  (`OPEN` domyślnie, `COMPLETED`, `ARCHIVED`, `ALL`), okno terminu (`dueFrom` i `dueTo` włącznie,
  według dnia terminu opisanego niżej, okno najwyżej 366 dni), przeterminowanie w chwili odczytu,
  tag i okno ukończenia (`completedFrom` i `completedTo` włącznie, według dnia ukończenia w efektywnej
  strefie osoby, okno najwyżej 366 dni; ma sens ze stanem `COMPLETED`). Podanie listy i Skrzynki razem,
  okna szerszego niż 366 dni albo okna z odwróconymi granicami = 400. Lista lub tag innej osoby albo
  nieistniejące dają pustą stronę, nie 404.
- Sortowanie z białej listy: `deadline` (domyślnie rosnąco, zadania bez terminu na końcu),
  `createdAt`, `title`, `priority`; stronicowanie jak w pozostałych listach.
- Termin to północ dnia po ostatnim dniu harmonogramu całodniowego, start punktu albo koniec
  zakresu czasowego. Zadanie bez harmonogramu i zadanie powtarzalne terminu nie ma i nie trafia do
  okna terminu ani do filtra przeterminowania.
- **Dzień terminu (`dueDay`)** to data `YYYY-MM-DD` albo `null`, liczona na serwerze tą samą regułą
  w każdej odpowiedzi z zadaniem (odczyt, utworzenie, edycja, lista, akcje stanu, karta kanban)
  i w oknie `dueFrom`/`dueTo`. Dla harmonogramu całodniowego to dzień kalendarzowy z harmonogramu
  bez przeliczania stref: `startDate`, a dla zakresu `endDateExclusive - 1`. Dla terminu z godziną
  to dzień momentu terminu w efektywnej strefie osoby. Zadanie bez terminu, w tym seria bez
  terminu, ma `dueDay = null` i nie trafia do okna terminu.

### Kształty harmonogramu

| Kształt                 | Dane                                                                              |
| ----------------------- | --------------------------------------------------------------------------------- |
| brak                    | bez dat i godzin                                                                  |
| cały dzień, jeden dzień | data startu; koniec pusty albo dzień po starcie                                   |
| cały dzień, zakres      | data startu i data końca **wyłącznego** (pierwszy dzień po ostatnim dniu zakresu) |
| punkt czasowy           | lokalna data i godzina startu                                                     |
| zakres w jednym dniu    | lokalny start i koniec tego samego dnia                                           |
| zakres wielodniowy      | lokalny start i koniec w różnych dniach                                           |

- Harmonogram całodniowy nie ma godzin; czasowy nie ma samych dat.
- Dopuszczalne lata każdej daty i daty z godziną to 2000–3000; jedyny wyjątek to
  `endDateExclusive = 3001-01-01`, czyli koniec wyłączny ostatniego dnia zakresu. Wartość poza
  zakresem = 400.
- Koniec musi być po początku: lokalnie i po przeliczeniu na instant w strefie zadania.
- Kształt sprawdza też ograniczenie CHECK w bazie.

### Strefa czasowa

- Harmonogram zapisuje lokalne wartości i strefę IANA.
- Nowe zadanie dostaje efektywną strefę osoby. Edycja istniejącego harmonogramu zachowuje jego
  strefę, chyba że żądanie podaje nową.
- Lokalny czas w luce zmiany czasu (DST) przy zapisie = 400. Czas w nakładce (godzina występuje
  dwa razy) oznacza wcześniejszy offset.

### Przeterminowanie

- Liczone na serwerze w chwili odczytu, nigdy zapisywane.
- Przeterminowane może być tylko zadanie otwarte, niezarchiwizowane, niepowtarzalne i z terminem.
- Termin: cały dzień → północ dnia po ostatnim dniu (dla zakresu: koniec wyłączny); punkt → start;
  zakres czasowy → koniec. Zadanie jest przeterminowane, gdy „teraz” jest w terminie albo po nim.
- Zadanie powtarzalne nie jest przeterminowane; przeterminowane mogą być jego wystąpienia.

### Stan

- **Ukończenie i wznowienie:** idempotentne (ponowne ukończenie nic nie zmienia). Zadanie
  powtarzalne nie jest kończone w całości (400) — kończy się jego wystąpienia. Zadanie
  zarchiwizowane = 409.
- **Archiwizacja i przywrócenie:** idempotentne; archiwizacja nie zmienia stanu ukończenia,
  a przywrócenie też nie. Zarchiwizowane zadanie znika z widoków roboczych.
- Odpowiedź zadania podaje `completedAt` i `archivedAt` (czas z zegara serwera, `null`, gdy stan
  nie zachodzi).
- Edycja i kasowanie działają także dla zadania ukończonego i zarchiwizowanego; nie zmieniają stanu.
- **Kasowanie:** fizyczne, razem z wystąpieniami, przypomnieniami i plikami.

### Ekrany

- **Dziś:** zadania z terminem dziś i przeterminowane, z szybkim dodawaniem (tytuł → Enter →
  zadanie utworzone, pole wyczyszczone) i akcją „Przełóż na dziś”.
- **Nadchodzące:** zadania i wystąpienia z przyszłymi terminami, pogrupowane po dniach.
- Wiersz zadania jest zwarty: stan ukończenia, tytuł, termin i najwyżej 1–2 dodatkowe informacje.
  Przeterminowanie jest wyraźne, ale nie zalewa ekranu czerwienią.

## 8. Powtarzanie i wystąpienia

- Reguły: `DAILY`, `WEEKDAYS` (pn–pt), `WEEKLY`, `MONTHLY`, `YEARLY`. Powtarzanie to tylko typ
  reguły: interwał jest zawsze 1 i API nie ma pola interwału.
- Każde wystąpienie liczone od **kotwicy** (data startu), nigdy od poprzedniego wystąpienia: 31.
  dnia miesiąca w krótszym miesiącu daje ostatni dzień miesiąca, a następny miesiąc wraca na 31
  (bez dryfu); 29 lutego w roku nieprzestępnym daje 28 lutego.
- Powtarzanie wymaga harmonogramu; jest zakazane dla zakresu wielodniowego. `WEEKDAYS` wymaga
  kotwicy od poniedziałku do piątku.
- `GET /api/v1/tasks/occurrences?from&to`: wystąpienia zadań powtarzalnych w oknie najwyżej 93 dni,
  liczonym w strefie widza; `to` przed `from` albo szersze okno = 400. Każde wystąpienie ma id
  zadania, datę, status (`OPEN`, `COMPLETED`, `SKIPPED`) i `overdue`; zadania czasowe mają granice
  jako `Instant` w strefie zadania, całodniowe tylko datę. Kolejność: data, godzina, id zadania.
  Zadania niepowtarzalne nie występują na liście.
- Status wystąpienia: `COMPLETED` albo `SKIPPED`, ustawiany `PUT` i usuwany `DELETE` na
  `/api/v1/tasks/{id}/occurrences/{date}/status`. Data musi należeć do serii (inaczej 400), zadanie
  musi być powtarzalne (inaczej 400), a cudze lub nieistniejące zadanie = 404. Ponowny `PUT`
  aktualizuje jeden wiersz; `DELETE` bez zapisanego statusu też daje 204.
- `overdue` dotyczy tylko otwartych wystąpień po terminie: całodniowe po północy następnego dnia,
  punkt po starcie, zakres jednodniowy po końcu. Ukończone i pominięte nigdy nie są przeterminowane.
- Zmiana harmonogramu, strefy albo reguły powtarzania kasuje zapisane statusy wystąpień
  i wszystkie przypomnienia zadania, także już wysłane (sekcja 9), żeby przesunięty termin dostał
  nową dostawę; zmiana tylko tytułu, opisu, priorytetu, listy albo tagów zachowuje i statusy,
  i przypomnienia. Usunięcie zadania kasuje statusy wystąpień kaskadą w bazie.

## 9. Przypomnienia zadań

- Przypomnienie: 1–10 080 minut (7 dni) przed momentem odniesienia; tylko dla zadania
  z harmonogramem; zakazane dla zakresów.
- Moment odniesienia: start; dla całego dnia 09:00 czasu lokalnego zadania.
- Jedno przypomnienie na wystąpienie; wystąpienia ze statusem są pomijane.
- Generowane w oknie od godziny wstecz do 30 dni naprzód; klucz deduplikacji
  `(zadanie, data wystąpienia, minuty)`.
- Ukończenie, archiwizacja, zmiana listy przypomnień, status wystąpienia i usunięcie zadania kasują
  oczekujące przypomnienia. Zmiana harmonogramu, strefy albo powtarzania kasuje wszystkie
  przypomnienia zadania, także już wysłane, żeby przesunięty termin dostał dostawę na nowy czas.
  Wznowienie i przywrócenie zadania pozwalają zadaniu w tle zaplanować przypomnienia od nowa przy
  następnym przebiegu; żądanie samo nic nie planuje.
- Wartości spoza 1–10 080, powtórzone, puste albo więcej niż 10 wartości = 400 `INVALID_REMINDER`
  z polem `/reminders`; przypomnienie bez harmonogramu = `REMINDER_REQUIRES_SCHEDULE`, a dla zakresu
  `REMINDER_NOT_ALLOWED_FOR_RANGE`. Odpowiedź podaje wartości posortowane rosnąco.
- Zadanie w tle `task-reminders` ma okres, okno generowania i rozmiar strony w konfiguracji
  `velma.tasks.reminders.*` (`period`, `past-window`, `future-window`, `notification-retention`,
  `batch-size`); `future-window` pokrywa najdłuższe przypomnienie plus jeden okres, a `past-window`
  nie przekracza retencji powiadomień.
- Wysyłka przez wspólny wzorzec roszczeń i kanał powiadomień
  ([0010](../decisions/0010-background-and-notifications.md)); treść w języku osoby, z linkiem do
  zadania.
- Kanał zewnętrzny to Pushover ustawiany przez każdą osobę
  ([0013](../decisions/0013-notification-channels.md)): `GET /api/v1/notification-settings` mówi,
  czy klucze są zapisane i czy serwer pozwala je zapisać, `PUT`/`DELETE` na
  `/api/v1/notification-settings/pushover` zapisuje i usuwa klucze, a `POST .../pushover/test`
  wysyła jedną wiadomość testową. Klucze są w bazie zaszyfrowane, nigdy nie wracają w odpowiedzi
  ani w logach; osoba bez kluczy albo serwer bez hasła i soli nie wysyła niczego na zewnątrz.
- Tytuł i treść wiadomości Pushover są skracane do 250 i 1024 znaków ze znakiem `…`; link do
  zadania powstaje tylko przy ustawionym `velma.public-url`.

## 10. Kanban i kolejność

### Kolumny

- Kolumny należą do listy, nie do globalnej tablicy. Kolumna to organizacja, nie stan: ukończenie
  zostaje stanem zadania.
- Akcje: dodaj, zmień nazwę, zmień kolejność, skasuj. Skasowanie kolumny przenosi jej zadania do
  „Bez kolumny”.
- „Bez kolumny” to wirtualna kolumna zadań bez przypisania: zawsze ostatnia, bez zmiany nazwy,
  kolejności i kasowania.
- Kolumna zadania musi należeć do listy zadania (inaczej 400); przeniesienie zadania do innej listy
  zdejmuje je z kolumny.
- Pozycje w kolumnie są gęste 1..N. Ukończenie zdejmuje kartę z kolumny i zagęszcza pozostałe;
  wznowienie wraca do kolumny na koniec. Przeniesienie karty blokuje wiersz kolumny (przy
  przeniesieniu między kolumnami obie), więc równoległe przeniesienia nie psują pozycji.
- Zadanie zapamiętuje kolumnę także wtedy, gdy jest ukończone albo zarchiwizowane: wtedy nie ma
  pozycji. Wznowienie wraca na koniec tej samej kolumny, a przywrócenie z archiwum wraca tam tylko
  wtedy, gdy zadanie nie jest ukończone — przywrócone ukończone zadanie zostaje poza kolumną, dopóki
  nie zostanie wznowione. Jeśli kolumny już nie ma, zadanie trafia do „Bez kolumny”.
  `PUT /api/v1/tasks/{id}/kanban-card` przenosi kartę do kolumny (albo
  do „Bez kolumny” przy pustym `kanbanColumnId`) i przycina cel do 1..N+1; zadanie ukończone albo
  zarchiwizowane odpowiada 409.
- Ukończone zadania są w zwiniętej sekcji „Ukończone” pod tablicą na komputerze.
- Karta: pole ukończenia, priorytet, tytuł w dwóch liniach, termin, znacznik powtarzania, najwyżej
  dwa tagi i `+N`, menu („Przenieś do kolumny”, „Usuń”).
- Desktop: przeciąganie między kolumnami i w kolumnie. Telefon to podgląd jednej wybranej kolumny,
  bez przenoszenia kart i bez sekcji ukończonych; kolumnę zmienia się w edytorze zadania.

### Kolejność zadań na liście

- `PUT /api/v1/tasks/{id}/position {targetPosition}`: pozycje gęste 1..N wśród otwartych,
  niezarchiwizowanych zadań listy albo Skrzynki; cel powyżej zakresu jest przycinany, a cel
  mniejszy od 1 = 400. Odpowiedź to cała lista par `id` + pozycja po zmianie. Zadanie ukończone
  albo zarchiwizowane = 409 `TASK_NOT_REORDERABLE`, cudze albo brak = 404.
- Zmiana kolejności nie używa blokad ani `@Version` (ADR 0002): dostęp ma tylko właściciel,
  równoległe zmiany kolejności nie są obsługiwane, a jedna transakcja przenumerowuje cały zakres
  z deterministycznym rozstrzygaczem remisów (data utworzenia, id).
- Nowe zadanie trafia na koniec. Przeniesienie między listami (także do i ze Skrzynki) odkłada
  zadanie na koniec docelowej i zagęszcza źródłową; ukończone i zarchiwizowane zachowują ostatnią
  pozycję poza zakresem, a wznowione i przywrócone trafiają na koniec. Ukończenie, archiwizacja
  i skasowanie zagęszczają otwarte zadania listy.
- `GET /api/v1/tasks` sortuje po pozycji wartością `sort=position,asc`; domyślne sortowanie bez
  zmian, a pozycja nie jest polem odpowiedzi zadania.
- Zmiana kolejności nigdy nie zmienia stanu zadania ani jego przypomnień i statusów wystąpień.

### Kolejność zadań w „Dziś” i „Nadchodzące”

- Wiersze zadań można przeciągać w obrębie jednej grupy („Przeterminowane”, „Dziś”, dzień w
  „Nadchodzące”), niezależnie od listy; `PUT /api/v1/tasks/day-order {taskIds}` numeruje je 1..N
  w podanej kolejności (204). Cudze albo nieistniejące zadanie = 404 i nic się nie zmienia.
- Kolejność dnia (`dayPosition` w odpowiedzi zadania) jest osobna od kolejności na liście.
  Zadania bez niej stoją za ułożonymi. Wystąpienia zadań cyklicznych nie są przeciągane.

## 11. Płatności

### Metody płatności

- Rodzaje `CARD`, `BANK_ACCOUNT`, `PAYPAL`, `CASH`, `OTHER`. Nazwa 1–120 znaków; dla karty cztery
  ostatnie cyfry (dokładnie cztery cyfry) i data ważności; dla PayPala e-mail; dla konta nazwa banku.
- Metoda użyta w jakimkolwiek rozliczeniu (`PAID_MANUAL`, `AUTO_SETTLED`) nie pozwala zmienić ani
  wyczyścić czterech cyfr i daty ważności, a także rodzaju (zmiana rodzaju je czyści) i flagi karty
  jednorazowej (409 `PAYMENT_METHOD_IN_USE`); nazwa zostaje edytowalna. Odpowiedź metody mówi o tym
  z góry polem `identityLocked`, a dla wycofanej karty jednorazowej podaje moment użycia (`usedAt`).
  Po wznowieniu płatności historia znika i blokada razem z nią.
- Skasowanie metody użytej w historii, wybranej na jakiejkolwiek płatności albo ustawionej jako
  domyślna na usłudze oznacza wycofanie (znika z wyboru, historia zostaje); inaczej metoda jest
  usuwana.
- **Karta jednorazowa:** po pierwszym rozliczeniu nią sama trafia do wycofanych; nie może być
  metodą domyślną usługi; bez ostrzeżeń i przypomnień o wygaśnięciu; wznowienie płatności przywraca
  ją do wyboru. Wznowienie przywraca tylko kartę, którą wycofało jej użycie; kartę wycofaną albo
  skasowaną przez osobę przywraca dopiero osoba (rozróżnia je kolumna `retired_by_use`). Druga płatność
  rozliczana kartą już zużytą = 409 `PAYMENT_METHOD_SINGLE_USE_SPENT`, także w wyścigu dwóch
  wystąpień (blokada wiersza metody przed wystąpieniem).
- Lista metod ostrzega o ważności karty niezależnie od przypomnień: czerwona kreska, gdy karta
  wygasła albo wygasa w ciągu miesiąca, pomarańczowa w ciągu 3 miesięcy.

### Ustawienia przypomnień

- Rodzaje: `DUE_SOON` (N dni przed terminem), `MISSING_INVOICE` (N dni od początku okresu bez
  faktury), `SERVICE_END` (N dni przed końcem usługi), `CARD_EXPIRY` (N dni przed końcem ważności
  karty). Każdy domyślnie wyłączony; N w zakresie 0–365, wartości wstępne kolejno 3, 7, 14 i 14.
- Usługa może nadpisać ustawienia osoby dla swoich przypomnień.
- Ustawienia osoby nie są zakładane przy pierwszym logowaniu; brak zapisanych ustawień oznacza
  wartości domyślne, a wiersz powstaje przy pierwszym zapisie.

### Usługi

- Typ `SUBSCRIPTION` albo `BILL`; tytuł, opis, tagi, metoda domyślna.
- Rytm: jednostka `DAYS`, `WEEKS`, `MONTHS`, `YEARS` × interwał, liczony od kotwicy (jak w zadaniach:
  bez dryfu). Każda usługa ma rytm; płatność jednorazowa to osobne wystąpienie bez usługi.
- Wariant:
  - `FIXED_DAY`: wystąpienie ma termin i kwotę domyślną, startuje w stanie `EXPECTED`;
  - `UNTIL_INVOICE`: bez terminu i kwoty, startuje w stanie `AWAITING_INVOICE`.
- Kwota ≥ 0 z dwoma miejscami po przecinku; pusta kwota to „nieznana”, nigdy zero. Waluta: trzy
  wielkie litery.
- Tryb rozliczenia: `MANUAL` albo `AUTO` (velma sama oznacza zapłatę w dniu terminu). To coś innego
  niż automatyczne odnowienie u dostawcy, które jest tylko informacją.
- Dane dostawcy i przelewu (adres strony tylko `http`/`https`, numer konta, tytuł przelewu).
- Metoda domyślna: własna, niewycofana i nie karta jednorazowa (400). Metoda, która jest domyślna
  na usłudze, nie zamieni się w kartę jednorazową (400), a jej skasowanie ją wycofuje; usługa dalej
  ją pokazuje. Lista metod podaje, w ilu usługach metoda jest domyślna.
- Rytm zmienia tylko zmiana rytmu; edycja usługi (tytuł, tagi, metoda, kwota, dostawca,
  przypomnienia, data końca) go nie rusza. Kotwicą nowego rytmu jest data jego początku.
- Następny termin w liście i w szczegółach to pierwszy okres od dziś, liczony z rytmu bez zapisu;
  wariant `UNTIL_INVOICE` i usługa po końcu nie mają terminu.
- Limit okresów: rytm, który od początku do ostatniego osiągniętego okresu dałby więcej okresów niż
  `velma.payments.max-generated-periods` (domyślnie 1000), jest odrzucany (400) przy tworzeniu usługi,
  zmianie rytmu i odnowieniu, żeby literówka w roku kotwicy nie wygenerowała setek tysięcy wierszy.

### Materializacja wystąpień

- Wystąpienia powstają **just-in-time**, tylko dla okresów już osiągniętych: dla `DAYS`/`WEEKS`
  data okresu ≤ dziś, dla `MONTHS`/`YEARS` miesiąc okresu ≤ bieżący miesiąc.
- Zakres od `effectiveFrom` rytmu do daty końca usługi.
- Unikalność `(usługa, data oczekiwana)`; każde wstawienie pod blokadą wiersza usługi, więc
  równoległe materializacje nie dublują wystąpień.
- Materializacja i auto-rozliczenie działają przed każdym odczytem dashboardu i w zadaniu w tle
  (przy starcie i co godzinę).

### Zmiana rytmu

- Nowy rytm obowiązuje od **pierwszego niewygenerowanego okresu w przyszłości**; inna data albo data
  w przeszłości = 409.
- Przed zmianą historia jest dogenerowana według starego rytmu.

### Koniec i odnowienie

- Data końca ucina generowanie. Anulowanie odnowienia u dostawcy (pole „odnawia się u dostawcy”
  ustawione na nie) wymaga daty końca dostępu (400).
- Odnowienie tworzy nową usługę; stara kończy się w dniu kotwicy nowej. Drugie odnowienie tej
  samej usługi = 409. Usługi, która ma nowsze odnowienie, nie można skasować (409).
- Okres przypadający dokładnie w dniu kotwicy nowej usługi należy tylko do nowej; stara go nie
  generuje, także przy uzupełnianiu historii, a już wygenerowane i nietknięte wystąpienia starej
  usługi z tego dnia i późniejsze są usuwane. Rozliczone wystąpienie od tego dnia blokuje odnowienie
  (409). Data końca odnowionej usługi jest początkiem odnowienia i nie zmienia się (409).

### Wystąpienia

| Stan               | Znaczenie                                     |
| ------------------ | --------------------------------------------- |
| `EXPECTED`         | czeka na zapłatę, ma termin                   |
| `AWAITING_INVOICE` | czeka na fakturę, bez terminu                 |
| `PAID_MANUAL`      | zapłacone ręcznie, z kwotą (także 0) i walutą |
| `AUTO_SETTLED`     | rozliczone automatycznie przez velmę          |
| `SKIPPED`          | pominięte (to nie jest „zapłacone 0”)         |

- **Przeterminowane** to `EXPECTED` z terminem przed dziś; liczone, nie zapisywane.
  `AWAITING_INVOICE` nigdy nie jest przeterminowane.
- **Rozliczenie ręczne:** `PAID_MANUAL` z kwotą (≥ 0) i walutą (z wystąpienia albo usługi, inaczej
  wymagana) albo `SKIPPED`. Ręczne rozliczenie wystąpienia już rozliczonego (`PAID_MANUAL`,
  `AUTO_SETTLED` albo `SKIPPED`) = 409 `OCCURRENCE_ALREADY_SETTLED`; najpierw trzeba je wznowić.
  Data zapłaty domyślnie „teraz”. Metoda: podana w żądaniu (własna, niewycofana: 400), inaczej wybrana
  na wystąpieniu, inaczej domyślna usługi; przy `SKIPPED` żadna. Karta jednorazowa wycofuje się w tej
  samej transakcji.
- **Auto-rozliczenie:** tylko operacja modułu (`OccurrenceService.autoSettle`, wołana przed odczytem
  dashboardu i przez zadanie w tle, nigdy przez API), tylko `EXPECTED` z terminem ≤ dziś w usługach
  `AUTO`. Wyścig z ręcznym rozliczeniem zamyka blokada wiersza; wygrywa pierwszy zapis, a po blokadzie
  sprawdzane są ponownie stan, termin i tryb rozliczenia (korekta terminu na jutro, zatwierdzona
  wcześniej, zostawia `EXPECTED`). Przebieg dotyczy jednej osoby, jest bezpieczny na kilku instancjach
  (każdy wiersz we własnej transakcji) i ograniczony paczką `velma.payments.auto-settle-batch-size`
  (domyślnie 200; reszta czeka na kolejny przebieg). Kwota zostaje, jaka była, także nieznana. Data
  zapłaty to początek dnia terminu w strefie osoby; metoda to wybrana na wystąpieniu, a bez niej domyślna
  usługi (wycofana metoda zostaje poprawną historią; zużyta karta jednorazowa jest pomijana, a
  rozliczenie zostaje bez metody).
- **Wznowienie:** z `PAID_MANUAL`, `AUTO_SETTLED` albo `SKIPPED` wraca do `EXPECTED` (gdy ma termin)
  albo `AWAITING_INVOICE` (bez terminu).
- **Korekta:** zmiana kwoty, waluty, terminu i notatki (`PUT`, wszystkie pola zastępowane). Ustawienie
  terminu przenosi `AWAITING_INVOICE` → `EXPECTED`, usunięcie terminu odwrotnie. Termin wystąpienia nigdy
  nie zmienia rytmu usługi ani okresu wystąpienia. Te same pola poprawia się także na wystąpieniu
  rozliczonym (`PAID_MANUAL`, `AUTO_SETTLED`, `SKIPPED`; makieta pokazuje „Edytuj” także na nich), z dwoma
  ograniczeniami: zapłacone ręcznie zachowuje kwotę (400), a rozliczone zachowuje stan niezależnie od
  terminu. Tytułu, stanu, daty zapłaty i metody korekta nie zmienia.
- **Jednorazowe:** bez usługi; tytuł, kwota, waluta, termin (opcjonalny), metoda, notatka, tagi.
  **Dodatkowe:** w ramach usługi, poza rytmem; te same pola bez tagów (dziedziczy tagi usługi).
  Wybrana metoda jest zapisywana od razu (musi być własna i niewycofana) i podpowiadana przy
  rozliczeniu przed metodą usługi. Usunąć można tylko jednorazowe (409 `OCCURRENCE_NOT_ONE_OFF`
  dla pozostałych).
- **Szczegóły** (`GET /api/v1/payments/occurrences/{id}`) niosą wszystko, co pokazują makiety szczegółów
  i rozliczania: usługę, dane dostawcy i przelewu, metodę podpowiadaną, wybraną i użytą, kubełek,
  przeterminowanie, miesiąc dashboardu i tagi (własne jednorazowej, inaczej usługi). Każdy zapis
  wystąpienia odpowiada tym samym ciałem. Licznik użyć tagu liczy tagi usług i płatności jednorazowych
  jednym zapytaniem.

### Dashboard

- Wybrany miesiąc, filtry tagów, metody i trybu; stan w adresie (odświeżenie i „Wstecz” go
  zachowują).
- Miesiąc wystąpienia: miesiąc terminu, a bez terminu miesiąc okresu.
- Kubełki: rozliczone, pominięte, czekające na fakturę (także `EXPECTED` bez terminu),
  przeterminowane, należne.
- Sumy osobno dla każdej waluty; nieznane kwoty liczone osobno i oznaczone jako niepełna suma,
  nigdy jako 0.
- „Do zapłaty teraz” obejmuje należne i przeterminowane, także zaległości z wcześniejszych
  miesięcy, razem z liczbą zaległych. Postęp miesiąca: rozliczone wśród wszystkich wystąpień miesiąca (z pominiętymi).
- Średni koszt miesięczny: aktywne usługi z rytmem i znaną kwotą domyślną, przeliczone na miesiąc
  (dni i tygodnie przez średni rok 365,2425 dnia).
- `GET /api/v1/payments/dashboard?month=YYYY-MM&tagId=…&methodId=…&settleMode=…` odpowiada jednym ciałem: kafle
  miesiąca, „Do zapłaty teraz” (`owed`), postęp, średni koszt, trzy poprzednie miesiące, wiersze i projekcje.
  Przed odczytem materializuje okresy wszystkich usług osoby (`PaymentServiceCatalog.materializeAll`) i auto-rozlicza
  (najwyżej 50 przebiegów paczki na żądanie).
- „Do zapłaty teraz” zależy od dziś i filtrów, nie od wybranego miesiąca: należne i przeterminowane do końca
  miesiąca „dziś” (zaległości z wcześniejszych miesięcy też). Kolejka sesji rozliczania to wiersze `payNow` z dashboardu
  miesiąca „dziś”, w kolejności terminu; `owed.queueCount` to jej długość.
- Filtry: tagi łączone AND (wiersz usługi ma tagi usługi, jednorazowy własne); metoda wiersza to metoda rozliczenia
  dla zapłaconego, inaczej wybrana na wystąpieniu, inaczej domyślna usługi; jednorazowe liczą się jako `MANUAL`.
  Cudze albo nieznane id daje pusty wynik (jak filtr tagu zadań), nie 404.
- Otwarta płatność bez terminu i bez okresu (jednorazowa albo dodatkowa bez daty) nie należy do żadnego miesiąca, ale
  nie znika: dashboard miesiąca „dziś” podaje ją na końcu listy jako wiersz `undated` (kubełek `AWAITING_INVOICE`,
  bez miesiąca i licznika dni), poza sumami miesiąca i postępem, za to w `owed.awaitingCount` i `owed.awaitingInvoice`
  (niezależnie od wybranego miesiąca); nie trafia do kolejki. Filtry działają na nią jak na inne wiersze.
- Projekcje: tylko okresy wybranego miesiąca jeszcze nieosiągnięte, bez wystąpienia (także gdy jego termin
  przeniesiono do innego miesiąca), w granicach daty końca i cięcia odnowienia; bez id, poza sumami i postępem.

### Statystyki

- Osobna strona: rozliczone kwoty według usług w 6 kolejnych miesiącach, z przesuwaniem okresu;
  płatności jednorazowe w osobnym wierszu; waluty osobno.
- `GET /api/v1/payments/statistics?from=YYYY-MM` (te same filtry): okno 6 miesięcy; domyślnie kończy się na bieżącym
  miesiącu. Tabela na walutę z wierszami usług (zakończone oznaczone), wierszem jednorazowych, sumami miesięcy,
  sumą okna i średnią miesięczną; pominięte płatności tylko jako liczniki. Miesiąc przypisuje ten sam klasyfikator
  co dashboard.

### Prognoza

- Powstaje na końcu etapu 5 (fala 5h).
- Horyzont 1, 3, 6 albo 12 miesięcy od bieżącego miesiąca.
- Okresy niewygenerowane rzutowane z kwotą domyślną usługi (bez zapisu w bazie); wystąpienia już
  zapisane liczone z ich kwotą; okres zapisany nie jest liczony drugi raz.
- Usługi zakończone pomijane. Nieznane kwoty jako osobny licznik, nigdy szacowane.

### Sesja rozliczania

- Kolejka należnych i przeterminowanych wystąpień, przechodzona po kolei albo skokiem do wybranego:
  „Zapłacone”, „Pomiń”, „Odłóż w tej sesji”, „Przypomnij później” (data nie w przeszłości).
- Przypomnienie można ustawić i anulować także w szczegółach wystąpienia.
- Krok pokazuje dane przelewu i link do dostawcy.

### Przypomnienia płatności

- Rodzaje z ustawień oraz „przypomnij później” z sesji rozliczania.
- Klucz deduplikacji ma postać `RODZAJ:` + obiekt + data (np. usługa i termin), stały niezależnie
  od tego, czy wystąpienie już istnieje.
- Moment wysyłki: północ w strefie osoby w dniu wyliczonym z ustawień. Horyzont generowania 30 dni.
- Przed wysyłką serwer sprawdza ponownie, czy przypomnienie jest nadal potrzebne (np. wystąpienie
  już zapłacone, usługa przedłużona); jeśli nie, przypomnienie jest kasowane.
- Gdy przypomnienie przekazane już do wysyłki przestaje być potrzebne, moduł płatności sam anuluje
  swoje oczekujące dostawy operacją modułu powiadomień po prefiksie klucza deduplikacji
  ([0010](../decisions/0010-background-and-notifications.md)).
- Zadanie w tle (przy starcie i co godzinę): materializacja, auto-rozliczenie, uzupełnienie horyzontu
  przypomnień. Wysyłka przypomnień co minutę.
- Okno przeszłości: przypomnienie, którego moment minął nie dawniej niż `velma.payments.reminders.past-window`
  (domyślnie 24 h), jest jeszcze wysyłane (przerwa zadania, „przypomnij później” na dziś); starsze jest
  pomijane, więc włączenie rodzaju albo dodanie dawnej usługi nie zalewa osoby przypomnieniami.
- „Przypomnij później”: data nie wcześniejsza niż dziś w strefie osoby (400 `REMINDER_DATE_IN_PAST`);
  tylko dla otwartego wystąpienia (zapłata, pominięcie i usunięcie kasują datę i oczekującą dostawę).
  Przypomnienie nie zależy od ustawień rodzajów. Ustawia się je, zmienia i anuluje w szczegółach płatności
  i w menu wiersza miesiąca (wiersz dashboardu podaje `reminderDate`).
- `MISSING_INVOICE` ma jeden klucz na usługę i miesiąc; zmiana, która go unieważnia (faktura, rozliczenie),
  kasuje go dopiero, gdy żaden inny okres tego miesiąca nie czeka na fakturę. Dwa okresy usługi ze wspólnym
  skorygowanym terminem mają osobne przypomnienia `DUE_SOON` (klucz zawiera datę okresu).
- Usługa zakończona oraz karta wycofana albo jednorazowa nie dostają przypomnień automatycznych.
- Załączniki płatności: tylko PDF, JPEG, PNG i WEBP (TXT jest odrzucany); dokument usługi nie odłącza się
  przez identyfikator wystąpienia (404, plik zostaje).

## 12. Załączniki

- Notatki, zadania, usługi i wystąpienia płatności mają załączniki: dodaj, pobierz, odłącz.
- Notatka przyjmuje `POST /api/v1/notes/{id}/attachments` (multipart, 201 + `Location`), listuje
  metadane przez `GET /api/v1/notes/{id}/attachments` i odłącza plik przez
  `DELETE /api/v1/notes/{id}/attachments/{fileId}` (204). Plik pobiera się przez
  `GET /api/v1/files/{fileId}`.
- Zarchiwizowana notatka odmawia dodania załącznika (409 `NOTE_ARCHIVED`); pobranie, lista
  i odłączenie działają. Plik niepowiązany z daną notatką albo cudza notatka = 404.
- Przeniesienie notatki między listami lub do Skrzynki zachowuje załączniki i ich pobieranie.
  Skasowanie notatki kasuje powiązania i pliki.
- Zadanie przyjmuje `POST /api/v1/tasks/{id}/attachments` (multipart, 201 + `Location`), listuje
  metadane przez `GET /api/v1/tasks/{id}/attachments` i odłącza plik przez
  `DELETE /api/v1/tasks/{id}/attachments/{fileId}` (204). Zarchiwizowane zadanie odmawia dodania
  załącznika (409 `TASK_ARCHIVED`); pobranie, lista i odłączenie działają. Plik niepowiązany z danym
  zadaniem, na przykład przypisany do innego zadania tej samej osoby, albo cudze zadanie = 404
  i plik zostaje przy właściwym zadaniu. Skasowanie zadania kasuje powiązania i pliki.
- Pobranie tylko dla właściciela; plik zawsze jako załącznik do pobrania, nigdy renderowany
  w aplikacji. Limit rozmiaru domyślnie 20 MB; płatności przyjmują PDF, JPEG, PNG i WEBP.
- Jeden wspólny komponent UI. Szczegóły: [0011](../decisions/0011-files.md).

## 13. Nawigacja i szybkie dodawanie

- Desktop: pełnej wysokości pasek boczny z przełącznikiem modułu (Zadania, Notatki, Płatności)
  i celami aktywnego modułu; Zadania mają Dziś, Nadchodzące i sekcję „Moje listy” z zarządzaniem
  listami. „Tagi” i „Ustawienia” są globalne. Górny pasek obszaru roboczego ma jedno pole
  wyszukiwania. Panel inspektora nie przesuwa paska bocznego ani górnego.
- Mobile: dolny pasek ma dokładnie „Dziś”, „Listy”, „Dodaj” i „Więcej”. „Listy” to kontekst
  aktywnego modułu (jego cele i listy). „Więcej” wymienia wszystkie moduły jeden pod drugim, a pod
  nimi „Tagi”, „Ustawienia” i wylogowanie.
- „Dodaj” ma dokładnie trzy akcje: Zadanie, Notatka, Dopisz do notatki. Desktop: zakotwiczony
  popover; mobile: arkusz nad dolnym paskiem.
- Ostatni moduł i bezpieczne miejsce są zapamiętane; gdy zapamiętana lista nie istnieje, nawigacja
  wraca do „Dziś”.
- Odrzucone pomysły, których nie wprowadzamy: pulpity aktywności, wyniki produktywności, wykresy
  bez potrzeby, model notatki jako dziennika wpisów, osobny typ „notatka-log”, pełny formularz
  zadania w szybkim dodawaniu, dodatkowe cele w dolnym pasku mobile.

## Linki

- [roadmap.md](roadmap.md)
- [0004-api-contract.md](../decisions/0004-api-contract.md), [0005-auth-and-security.md](../decisions/0005-auth-and-security.md), [0010-background-and-notifications.md](../decisions/0010-background-and-notifications.md), [0011-files.md](../decisions/0011-files.md)
