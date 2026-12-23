# Specyfikacja UI/UX velmy

Reguły interfejsu dla wszystkich ekranów. Makiety etapów 1 i 2 są w [screens/](screens/); motyw i tokeny w
[theme.md](theme.md). Zasada nadrzędna: ekran powstaje dopiero z zaakceptowanej makiety, a zmiana
zachowania ekranu zaczyna się od zmiany makiety ([0008-frontend.md](../decisions/0008-frontend.md), sekcja Makiety).

## 1. Układ

- **Desktop:** sidebar na pełną wysokość (240 px). Top bar zaczyna się na prawo od sidebara
  i zawiera jedno globalne pole szukania oraz akcję „Dodaj”.
- **Inspektor** należy do obszaru roboczego. Jego otwarcie nie przesuwa sidebara ani top baru i nie zasłania listy
  obok (nie jest modalny).
- **Telefon (< 768 px):** osobny, adaptacyjny układ, nie ściśnięty desktop. Dolny pasek ma dokładnie cztery pozycje:
  `Dziś`, `Listy`, `Dodaj`, `Więcej`. `Listy` otwiera nawigację aktywnego modułu. `Dodaj` otwiera arkusz „Szybkie dodawanie” nad paskiem. `Więcej` otwiera arkusz
  z przełącznikiem modułów, nawigacją aktywnego modułu, `Tagi` i `Ustawienia`. Pasek obsługuje safe-area.
- **Moduły:** przełącznik modułów (Zadania, Notatki, Płatności) jest w sidebarze, pod nim nawigacja aktywnego
  modułu. `Tagi` i `Ustawienia` są pozycjami globalnymi.
- **Moduły bez kodu** nie są pokazywane w działającej aplikacji. Makieta pokazuje docelowy układ, a implementacja
  w fali 1e pokazuje tylko istniejące miejsca.

## 2. Gęstość i cele dotyku

- Przyciski edytora na desktopie: **32 px** wizualnie. Przyciski standardowe: 36 px.
- Okna dialogowe i arkusze: pasek tytułu **34 px** (jak nagłówek sekcji listy), przyciski **32 px**, także na telefonie,
  gdzie pole dotyku nadal ma 44 px (decyzja właściciela 2026-12-23).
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

## 9. Decyzje z makiet etapu 2

Rozstrzygnięcia właściciela z partii 1–4. Każda ma makietę w [screens/](screens/), chyba że wskazano inaczej.

- **Nadchodzące:** ta sama lista co Dziś, z innymi etykietami i zakresem dni. Osobnej makiety nie ma.
- **Skrzynka:** zawsze pierwsza na liście list, bez uchwytu, bez menu i bez widoku kanban.
- **Listy:** karta i wiersze jak lista zadań ([task-lists-manage.html](screens/task-lists-manage.html)). Usunięcie
  niepustej listy jest blokowane (409) z komunikatem.
- **Tagi:** osobne miejsce „Tagi” w menu ([tags.html](screens/tags.html)). Kolor tagu to pasek z lewej, z zamkniętej
  palety z [theme.md](theme.md) (sekcja 1a). Duplikat nazwy (409) pokazuje komunikat pod polem.
- **Lista i kanban:** przełącznik Lista | Kanban. Na desktopie przeciąganie uchwytem ⋮⋮. Na telefonie w widoku listy
  zadania przesuwa się przytrzymaniem, w kanbanie na telefonie przenoszenia nie ma.
- **Edytor zadania:** przyciski tekstowe 32 px na desktopie; na telefonie wszystkie właściwości są przypięte
  na dole (rozwijany przycisk „Wszystkie właściwości”).
- **Termin:** kalendarz z `@mantine/dates` (zatwierdzony w [ADR 0001](../decisions/0001-stack.md)). Zakres dat i
  przypomnienia wielokrotnego wyboru z własnymi wpisami.
- **Dodaj (telefon):** arkusz „Szybkie dodawanie” bez przycisku „Anuluj”; zamyka się uchwytem albo dotknięciem tła.
- **Kanban na telefonie:** to podgląd jednej wybranej kolumny, bez przenoszenia kart i bez sekcji ukończonych;
  kolumnę zadania zmienia się w edytorze zadania.

## 10. Decyzje z makiety etapu 4e

Makieta: [task-search.html](screens/task-search.html); zaakceptowana przez właściciela 2026-12-22.

- **Wyszukiwanie w module zadań:** kontekst zależy od modułu. W zadaniach sekcje to `Zadania`, `Listy`, `Tagi`;
  w notatkach bez zmian `Notatki`, `Tagi`. Układ jak w wyszukiwaniu notatek: pole w górnym pasku na desktopie,
  ekran `/search` z polem w nagłówku na telefonie, rząd zakresów, sekcje z licznikiem.
- **Zakres:** `Wszystkie` oraz listy zadań osoby, bez zakresu „Skrzynka” (API go nie ma); zadania ze Skrzynki
  są w `Wszystkie` z podpisem „Skrzynka”. Wejście ze strony listy ustawia zakres tej listy i pokazuje tylko
  sekcję `Zadania`.
- **Wiersze z istniejących komponentów:** sekcje jak w wyszukiwaniu notatek, zadanie to `TaskRow` z
  `TaskRowMetaLine`, lista ma wiersz z ekranu list; wyszukiwanie nie ma własnych kopii wierszy. Zadanie pokazuje tytuł, nazwę listy
  lub „Skrzynka”, dzień terminu (API nie zwraca godziny), zaległość jak na liście zadań i znacznik
  „Zarchiwizowane”; bez opisu, pola wyboru i menu. Klik otwiera podgląd zadania albo listę.
- **Tagi w wynikach:** jeden zwarty, zawijany blok etykiet zamiast wiersza na tag; etykieta ma pasek koloru
  tagu z lewej, nazwę i liczbę użyć i jest tak mała jak tagi w wierszach zadań (20 px); na telefonie 44 px ma
  tylko niewidoczne pole dotyku. Ten sam blok zastępuje wiersze tagów w wyszukiwaniu notatek.
- **Liczniki:** liczba zwróconych wyników sekcji, bez „X z Y” (API nie mówi, czy limit uciął listę).
- **Filtr `#tag`:** zawęża zadania (AND); sam nieznany tag daje brak wyników. Podpowiedzi tagów jak w notatkach.
- **Telefon:** dolny pasek jak w kodzie: `Dziś`, `Listy`, `Dodaj`, `Więcej`; na ekranie wyszukiwania aktywne
  jest `Listy`.

## 11. Decyzje z makiet etapu 5a (płatności)

Makiety: `payments-*.html` w [screens/](screens/); układy wybrał właściciel 2026-12-22.

- **Widok miesiąca** ([payments-dashboard.html](screens/payments-dashboard.html)): jeden pasek podsumowania i jedna
  tabela z nagłówkiem dla każdego terminu (data, liczba dni, liczba płatności, suma per waluta). Zaległe pod
  „Po terminie” z liczbą dni w wierszu, czekające na fakturę osobno. Trzy poprzednie sumy i link do statystyk.
- **Ostrzeżenia:** kreska na początku wiersza (czerwona: zaległe i kończąca się karta; pomarańczowa: karta
  wygasająca w ciągu 3 miesięcy), zawsze razem z tekstem.
- **Sesja rozliczania** ([payments-settle-session.html](screens/payments-settle-session.html)): pasek postępu, krok
  z polami i danymi przelewu obok siebie, kolejka po prawej (telefon: arkusz spod licznika).
- **Usługi** ([payments-services.html](screens/payments-services.html)): jedna tabela. Szczegóły
  ([payments-service-details.html](screens/payments-service-details.html)) w panelu z zakładkami; formularz
  ([payments-service-form.html](screens/payments-service-form.html)) z zakładkami, a zakładka z błędem jest
  podświetlona.
- **Metody** ([payments-methods.html](screens/payments-methods.html)): jedna tabela i formularz w panelu.
- **Przypomnienia** ([payments-reminder-settings.html](screens/payments-reminder-settings.html)): karta
  w Ustawieniach, dwie grupy rozdzielone pionową linią; w wierszu liczba dni, nazwa i przełącznik po prawej.
- **Szczegóły wystąpienia** ([payments-occurrence.html](screens/payments-occurrence.html)): jeden ekran bez
  zakładek; na górze kwota i liczba dni, pod nimi dane przelewu; załączniki nad stopką.
- **Statystyki** ([payments-statistics.html](screens/payments-statistics.html)): tabele według usług, bez wykresów.
