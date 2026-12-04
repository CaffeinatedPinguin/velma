# Specyfikacja UI/UX velmy

Reguły interfejsu dla wszystkich ekranów. Makiety etapu 1 są w [screens/](screens/); motyw i tokeny w
[theme.md](theme.md). Zasada nadrzędna: ekran powstaje dopiero z zaakceptowanej makiety, a zmiana
zachowania ekranu zaczyna się od zmiany makiety ([0008-frontend.md](../decisions/0008-frontend.md), sekcja Makiety).

## 1. Układ

- **Desktop:** sidebar na pełną wysokość (240 px). Top bar zaczyna się na prawo od sidebara
  i zawiera jedno globalne pole szukania oraz akcję „Dodaj”.
- **Inspektor** należy do obszaru roboczego. Jego otwarcie nie przesuwa sidebara ani top baru i nie zasłania listy
  obok (nie jest modalny).
- **Telefon (< 768 px):** osobny, adaptacyjny układ, nie ściśnięty desktop. Dolny pasek ma dokładnie trzy pozycje:
  `Dziś`, `Dodaj`, `Więcej`. `Dodaj` otwiera arkusz „Szybkie dodawanie” nad paskiem. `Więcej` otwiera arkusz
  z przełącznikiem modułów, nawigacją aktywnego modułu, `Tagi` i `Ustawienia`. Pasek obsługuje safe-area.
- **Moduły:** przełącznik modułów (Zadania, Notatki, Płatności) jest w sidebarze, pod nim nawigacja aktywnego
  modułu. `Tagi` i `Ustawienia` są pozycjami globalnymi.
- **Moduły bez kodu** nie są pokazywane w działającej aplikacji. Makieta pokazuje docelowy układ, a implementacja
  w fali 1e pokazuje tylko istniejące miejsca.

## 2. Gęstość i cele dotyku

- Przyciski edytora na desktopie: **32 px** wizualnie. Przyciski standardowe: 36 px.
- Cele dotyku: **≥ 44 × 44 px** na telefonie (`pointer: coarse` i < 768 px). Wizualny element może być mniejszy,
  ale obszar trafienia nie może zachodzić na sąsiednie akcje ani być obcięty przez rodzica.
- Telefon: pola tekstowe 16 px (iOS nie powiększa widoku), wiersze listy co najmniej 56 px.
- Desktop: wiersze listy 36–40 px, tekst 13–14 px.

## 3. Przyciski w edytorach (decyzja)

Edytor (inspektor na desktopie, pełny ekran lub arkusz na telefonie) ma:

- **nagłówek:** tytuł obiektu, a po prawej przyciski akcji 32 px i menu `···` (akcje rzadsze: usuń, duplikuj);
- **stopkę:** `Anuluj` (wtórny/ghost) i `Zapisz zmiany` (główny), wyrównane do końca; stopka poza przewijaną treścią;
- **Inspektor zadania (desktop):** nagłówek 56 px z tytułem i zamknięciem, przyciski tekstowe 32 px (`Edytuj`, `···`).
- **Stopka edytora:** 56 px, `Usuń` po lewej, `Anuluj` i `Zapisz` po prawej. Zapisz jest wyłączony przy czystym lub błędnym szkicu.
- **Ustawienia:** edytor profilu ma stopkę `Anuluj` / `Zapisz zmiany`.

Wszystkie przyciski mają fokus klawiaturą i nazwę dla czytnika ekranu. Akcja główna jest jedyną wypełnioną.

## 4. Formularze i zamykanie

- Czysty formularz zamyka się bez potwierdzenia. Potwierdzenie pyta tylko o zmieniony szkic.
- Szkic edytora ma jednego właściciela nad przełącznikiem desktop/telefon: zmiana szerokości okna nie gubi danych.
- Komunikat błędu walidacji jest pod polem, którego dotyczy. Błąd zapisu zostawia edytor otwarty, dane nie znikają.
- Logowanie: jeden ogólny komunikat dla złego loginu i hasła; stan 429 pokazuje czas do ponowienia i odblokowuje
  przycisk po jego upływie.

## 5. Stany

Każdy ekran ma zaprojektowane: **pusty** (z podpowiedzią działania), **ładowanie** (szkielet, nie spinner
na pustej stronie), **błąd sieci/serwera** (z „Spróbuj ponownie”), **nie znaleziono** (cudzy rekord wygląda jak
nieistniejący), **brak uprawnień** (ten sam komunikat co nie znaleziono). Stany są w makietach obok ekranu.

## 6. Dostępność

- Fokus widoczny: pierścień 2 px z odstępem 2 px, kolor `--focus` (≥ 3:1 na tle).
- Pełna obsługa klawiaturą: kolejność fokusu zgodna z układem, `Esc` zamyka arkusz i menu, fokus wraca do
  elementu, który je otworzył.
- Menu `Dodaj` na telefonie: nienatywny dialog z nazwą (`aria-modal="false"`), dolny pasek nadal
  dostępny klawiaturą; obszar pod arkuszem jest nieaktywny.
- Menu `Więcej` na telefonie: modalny arkusz z biblioteki komponentów z nazwą; fokus zostaje w arkuszu,
  a dolny pasek jest niedostępny, dopóki arkusz jest otwarty.
- Stan nigdy tylko kolorem (ikona lub tekst obok). Kontrast WCAG 2.2 AA w obu motywach (wyniki w [theme.md](theme.md)).
- `prefers-reduced-motion`: animacje arkuszy wyłączone.

## 7. Teksty

- Wszystkie teksty w PL i EN; makieta pokazuje PL. Przełącznik języka jest w ustawieniach.
- Akcje nazwane konkretnie: `Zapisz zmiany`, `Usuń zadanie`, `Zaloguj ponownie`. Nie `OK`, nie `Dalej`, jeśli można nazwać akcję.
- Komunikaty bez wskazywania przyczyny po stronie bezpieczeństwa (logowanie, nie znaleziono).

## 8. Weryfikacja makiet

Przed akceptacją każda makieta jest sprawdzona: desktop 1440 px i telefon 390 px, jasny i ciemny; cele dotyku
≥ 44 px na telefonie; przyciski edytora 32 px na desktopie; kontrast zgodnie z [theme.md](theme.md); brak tekstów
spoza PL w ekranach.
