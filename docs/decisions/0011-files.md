# 0011 — Pliki i załączniki

- Status: accepted
- Date: 2026-11-30
- Superseded-by: none

## Context

Notatki, zadania, usługi płatności i wystąpienia płatności mają załączniki (faktury, skany,
dokumenty). Pliki od użytkownika to klasyczne źródło XSS (HTML/SVG serwowany z tego samego
originu) i path traversal. Na start wystarczy dysk lokalny, ale właściciel chce móc dodać S3
bez przepisywania modułów (D9).

## Decision

### Magazyn
- Port `FileStorage` (na liście dozwolonych portów, [0002](0002-server-architecture.md)) z jedną
  implementacją `LocalDiskFileStorage`. Katalog główny z konfiguracji `velma.files.root`.
- Klucz pliku na dysku to UUID nadany przez serwer. Nazwa podana przez użytkownika jest tylko
  w metadanych. Ścieżka jest normalizowana i sprawdzana `startsWith(root)` przed każdym zapisem,
  odczytem i kasowaniem.
- Metadane (moduł `files`): id, właściciel (`person_id`), oryginalna nazwa, typ, rozmiar,
  SHA-256, czas utworzenia.

### Przyjmowanie
- Limit rozmiaru konfigurowalny (`velma.files.max-size`), domyślnie 20 MB; przekroczenie = 413.
  `spring.servlet.multipart.max-file-size` ustawiony zgodnie z limitem, a `max-request-size` nieco wyżej
  (zapas na nagłówki multipart), żeby plik dokładnie na limicie nie był odrzucany przez kontener.
- Biała lista typów, sprawdzana po zawartości i rozszerzeniu, nie tylko po nagłówku klienta.
  Zawartość sprawdzamy po sygnaturze pliku (magic bytes) we własnym, małym kodzie modułu `files`,
  bez nowej biblioteki.
  Zestaw typów ustala fala 1g; załączniki płatności akceptują PDF, JPEG, PNG i WEBP.
- Nazwa pliku przycinana do długości z kontraktu; znaki sterujące odrzucane.

### Pobieranie
- `GET /api/v1/files/{fileId}` tylko dla właściciela (inaczej 404).
- Odpowiedź zawsze `Content-Disposition: attachment` budowany przez Springowy `ContentDisposition`
  (nazwa w UTF-8), `Content-Type` z białej listy albo `application/octet-stream`,
  `X-Content-Type-Options: nosniff`, `Content-Security-Policy: sandbox allow-downloads`.
  `allow-downloads` jest konieczne, bo sam `sandbox` może blokować pobranie przy nawigacji w Chromium.
- Plik HTML albo SVG nigdy nie jest renderowany przez przeglądarkę w originie aplikacji.

### Wzorzec załącznika
Wspólny przebieg dla notatek, zadań, usług i wystąpień (relacja rodzic–plik w module rodzica):

1. Sprawdź, że rodzic istnieje i należy do osoby (inaczej 404) oraz że stan rodzica pozwala na
   załącznik (np. archiwalna notatka = 409).
2. Zapisz plik w `FileStorage` **bez otwartej transakcji bazy**.
3. W transakcji zapisz metadane i relację rodzic–plik.
4. Gdy krok 3 się nie uda, skasuj zapisany plik.

Odłączenie: najpierw relacja i metadane (transakcja), potem plik z magazynu. Skasowanie rodzica
kasuje relacje (`ON DELETE CASCADE`) i jego pliki.

- Rodzic może zawęzić zbiór typów (`FileService.attach` z listą przyjętych typów, sprawdzaną po
  wykryciu typu z zawartości i rozszerzenia): załączniki płatności przyjmują tylko PDF, JPEG, PNG
  i WEBP, a TXT daje 400 `FILE_TYPE_NOT_ALLOWED`. Usunięcie usługi kasuje pliki usługi i wszystkich jej
  wystąpień, usunięcie wystąpienia jednorazowego jego pliki, a odnowienie pliki usuniętych otwartych okresów.
- Na froncie jeden wspólny komponent załączników w `shared/ui` (lista, upload, pobranie,
  kasowanie z potwierdzeniem), używany przez notatki, zadania i płatności.

## Consequences

- Plik osierocony (zapisany na dysku, gdy proces padł przed krokiem 3) jest możliwy; zadanie
  sprzątające może go usunąć później po porównaniu z metadanymi.
- Kopia zapasowa musi obejmować bazę i katalog `velma.files.root` razem.
- Dodanie S3 to nowa implementacja `FileStorage` i wybór w konfiguracji, bez zmian w modułach.

## Links

- [0002-server-architecture.md](0002-server-architecture.md), [0005-auth-and-security.md](0005-auth-and-security.md), [0008-frontend.md](0008-frontend.md)
- [product-features.md](../specs/product-features.md)
