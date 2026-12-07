# 0013 — Kanały powiadomień: Pushover ustawiany przez osobę

- Status: accepted
- Date: 2026-12-07

## Context

[0010](0010-background-and-notifications.md) daje port `NotificationChannel`, kolejkę dostaw i kanał
log. Etap 3 wymaga decyzji, który kanał zewnętrzny powstaje pierwszy i gdzie trafiają jego dane
dostępowe. Aplikacja ma wiele kont, a treść przypomnienia zawiera tytuł zadania, więc jeden odbiorca
dla całej instancji wysyłałby przypomnienia wszystkich osób na jedno urządzenie.

Rozważone: Pushover (jeden adapter HTTP, bez nowej biblioteki), e-mail przez SMTP (nowa zależność
`spring-boot-starter-mail` i serwer SMTP) oraz ntfy (temat zastępuje hasło).

## Decision

### Kanały
- Pierwszy i na razie jedyny kanał zewnętrzny to **Pushover**. Aktywny jest jeden kanał.
- Pushover konfiguruje **wyłącznie każda osoba w swoich ustawieniach** (sekcja powiadomień): token
  aplikacji i klucz użytkownika. Serwer nie ma żadnych kluczy Pushovera w konfiguracji.
- E-mail jest odłożony. Gdy powstanie, będzie jedną konfiguracją dla całej aplikacji i wymaga
  osobnej zgody na zależność. ntfy nie planujemy.
- Osoba bez zapisanych kluczy nie dostaje niczego na zewnątrz: dostawa jest przyjęta jak w kanale
  log i nie jest ponawiana.

### Przechowywanie kluczy
- Klucze są w bazie **zaszyfrowane** AES-GCM przez `AesGcmBytesEncryptor` ze Spring Security (metody
  `Encryptors.*` są w zainstalowanej wersji przestarzałe). Hasło i sól pochodzą tylko ze zmiennych
  środowiska (`velma.notifications.encryption.password`, `...salt`), bez wartości domyślnych.
- Bez hasła i soli aplikacja wstaje, ale zapis kluczy jest odrzucany błędem, a nic nie wychodzi na
  zewnątrz.
- API pozwala klucze zapisać, usunąć i sprawdzić, czy są ustawione. Nigdy ich nie zwraca. Klucze nie
  trafiają do logów, audytu, komunikatów błędów ani powodów nieudanej dostawy.
- Zmiana albo utrata hasła szyfrującego oznacza ponowne wpisanie kluczy; rotacji nie budujemy.

### Wysyłka
- Stały adres `https://api.pushover.net/1/messages.json`, formularz `x-www-form-urlencoded`, klient
  HTTP Springa z limitami czasu. Użytkownik nie podaje żadnego adresu (brak SSRF).
- Sukces to HTTP 200 i `status: 1`. Odpowiedź 4xx (także 429) jest błędem **trwałym**: dostawa od
  razu jest `FAILED`. 5xx, błąd połączenia i przekroczony czas są przejściowe i idą zwykłą ścieżką
  ponowień. `SendResult` rozróżnia te dwa przypadki.
- Treść powstaje z klucza komunikatu w języku osoby. Tytuł (250 znaków) i wiadomość (1024) dłuższe
  niż limit Pushovera są skracane ze znakiem `…`.
- Link do aplikacji powstaje tylko, gdy operator poda adres publiczny (`velma.public-url`); bez niego
  wiadomość wychodzi bez linku.
- „Wyślij testowe” wysyła od razu jedną wiadomość na zapisane klucze i zwraca wynik bez szczegółów
  od dostawcy.

## Consequences

- Każda osoba potrzebuje własnego konta Pushover i własnej aplikacji w Pushoverze.
- Operator musi ustawić dwie zmienne środowiska, zanim ktokolwiek zapisze klucze, i trzymać je poza
  kopią bazy.
- Dostawa pozostaje „co najmniej raz”: po awarii między wysłaniem a zapisem `SENT` wiadomość może
  przyjść dwa razy.
- Drugi aktywny kanał będzie wymagał kolumny kanału w dostawach i osobnej decyzji.
- Ekran ustawień powstaje na wzór pozostałych sekcji ustawień (decyzja właściciela).

## Links

- [0005-auth-and-security.md](0005-auth-and-security.md), [0010-background-and-notifications.md](0010-background-and-notifications.md)
- [Pushover Message API](https://pushover.net/api)
