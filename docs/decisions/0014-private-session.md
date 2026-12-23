# 0014 — Sesja prywatna i szyfrowane listy notatek

- Status: accepted
- Date: 2026-12-23
- Superseded-by: none

## Context

Część notatek ma być nieczytelna dla serwera, a przy zablokowanej sesji aplikacja nie może zdradzać,
że takie listy istnieją. Właściciel wybrał najprostszy wariant: ochrona należy do listy, szyfrowane
są tytuł i treść notatki, a „sesja” to klucz w pamięci karty z limitem czasu
([issue 151](https://github.com/CaffeinatedPinguin/velma/issues/151)).

## Decision

### Kryptografia (tylko przeglądarka, Web Crypto, bez zależności)

- Losowy 256-bitowy klucz danych na osobę; szyfruje notatki (AES-256-GCM, tag 128 bitów, świeży
  96-bitowy IV przy każdym szyfrowaniu).
- Klucz z hasła: PBKDF2-HMAC-SHA-256, sól 16 B, 600 000 iteracji; przeglądarka odrzuca parametry
  poza 600 000 – 5 000 000 przed wyprowadzeniem. Zabezpiecza tylko klucz danych, więc zmiana hasła
  nie przepisuje notatek.
- Format v1: `v1.` + base64(IV ‖ szyfrogram z tagiem). AAD: `velma:v1:<key|note>:<personId>`.
  Nieznana wersja albo błędne uwierzytelnienie to błąd.
- Tytuł i treść to jeden szyfrogram (JSON `{title, content}`).
- AAD nie zawiera ID notatki (ID nadaje serwer przy zapisie), więc ktoś z dostępem do bazy może
  zamienić miejscami szyfrogramy notatek tej samej osoby.
- Hasło nie opuszcza przeglądarki. Klucz roboczy jest nieeksportowalny i żyje w pamięci karty; bez
  Web Storage. Bez HTTPS nie ma Web Crypto i sesji nie da się otworzyć.

### Widoczność

- Serwer pomija szyfrowane listy i notatki, a po ID odpowiada 404, dopóki żądanie nie ma nagłówka
  `X-Velma-Private`. Karta wysyła go tylko z otwartą sesją. Żądanie z `Authorization: Bearer`
  (token API) nie widzi ich nigdy.
- To ukrywanie w aplikacji, nie kontrola dostępu: serwer nie sprawdza hasła. Ochroną treści jest
  szyfrowanie.
- Widoczność notatki wynika z kolumny `cipher_text`: każda notatka szyfrowanej listy ma szyfrogram,
  a `content` i `title` są puste (constraint w bazie). Wyszukiwarka nigdy nie czyta takich notatek.

### Reguły zapisu

- Rodzaj listy ustala się przy tworzeniu. Szyfrowane listy mają osobne pozycje.
- Jawny zapis, „Doklej” i plik w szyfrowanej liście to 409. Notatki z plikami nie da się
  zaszyfrować. Przeniesienie do szyfrowanej listy w jednej transakcji usuwa jawny tekst i wpisy
  `note_append`.
- Ostatni zapis wygrywa ([0003](0003-persistence-jpa.md)).
- „Usuń dane szyfrowane i hasło” nie wymaga hasła; usuwa klucz i wszystko, co zgłasza port
  `EncryptedData` ([0002](0002-server-architecture.md)).

### Gwarancja zapisu (wspólna dla każdego szyfrowanego typu)

Jawny tekst rekordu, który powinien być zaszyfrowany, zatrzymują trzy warstwy:

1. **Kod:** encja dziedziczy po `dev.velma.persistence.SealableEntity` (`encrypted`, `cipher_text`)
   i mówi w `holdsReadableText()`, które pola są jawną treścią. Sprawdzenie działa przed każdym
   INSERT i UPDATE.
2. **Baza:** tabela ma `encrypted` i `cipher_text`, `CHECK (encrypted = (cipher_text IS NOT NULL))`,
   `CHECK` na puste pola jawne oraz klucz obcy `(person_id, <kontener>_id, encrypted)` do kontenera,
   więc rekord nie może udawać innego rodzaju niż jego lista. Tabela dziecka z kopią treści
   (`note_append`, `note_attachment`) ma w kluczu stałe `note_encrypted = false`.
3. **Test strażnik:** `SealableSchemaIntegrationTest` przechodzi wszystkie tabele z `cipher_text`
   i wymaga klasy bazowej, constraintów i kluczy. Nowa tabela dziecka musi albo odrzucać
   zaszyfrowanego rodzica, albo trafić na listę jawnych metadanych w teście.

Serwer nie umie sprawdzić, że `cipher_text` naprawdę jest szyfrogramem: gwarantuje brak jawnych pól
i kopii, a format i szyfrowanie należą do przeglądarki.

### Audyt

Przeglądarka zgłasza odblokowanie i blokadę (`PRIVATE_SESSION_UNLOCKED`,
`PRIVATE_SESSION_LOCKED` z powodem `USER_ACTION` albo `TIMEOUT`). Szyfrowane listy pokazują się
dopiero po przyjęciu zgłoszenia odblokowania; blokada działa od razu. Zamknięcie lub odświeżenie
karty, utrata sieci i wygaśnięcie logowania mogą nie zostawić wpisu o blokadzie, a zmodyfikowany
klient może pominąć zgłoszenie.

## Consequences

- Jawne na serwerze zostają: nazwy list, tagi, przypięcie, archiwum, daty, liczby i rozmiary.
- Wcześniejsze kopie zapasowe mogą zawierać jawny tekst notatek zaszyfrowanych później.
- Zapomnianego hasła nie da się odzyskać.
- Hasło ma co najmniej 4 znaki (decyzja właściciela 2026-12-23). Tak krótkie hasło osoba z kopią
  bazy zgadnie offline, więc przed nią treść chroni dopiero długie hasło.
- Aplikacja nie chroni przed podmienionym JavaScriptem, XSS ani przejętym urządzeniem.

## Links

- [0005-auth-and-security.md](0005-auth-and-security.md), [0003-persistence-jpa.md](0003-persistence-jpa.md)
