# Motyw velmy — tokeny, wyjątki i zgodność

Motyw jest standardem aplikacji ([0009-theme.md](../decisions/0009-theme.md)). Ten dokument opisuje
wartości tokenów użyte w makietach etapu 1 ([screens/](screens/)) i wynik sprawdzenia kontrastu.
Wartości pochodzą z motywu wakey ([theme.md](https://github.com/CaffeinatedPinguin/wakey/blob/main/docs/specs/theme.md),
[theme-preview.html](https://github.com/CaffeinatedPinguin/wakey/blob/main/docs/specs/theme-preview.html)),
z odstępstwami opisanymi w sekcji 3. Kod żyje w `frontend/src/shared/theme/` (fala 1e).

## 1. Tokeny kolorów

Nazwy tokenów są takie jak w makietach (`--page`, `--surface`, …); w kodzie przyjmą prefiks `--app-`.

| Token | Jasny | Ciemny | Użycie |
|---|---|---|---|
| `--page` | `#F6F6F8` | `#121316` | tło strony |
| `--surface` | `#FFFFFF` | `#1B1B1F` | karty, edytor, arkusze |
| `--sidebar` | `#FBFBFC` | `#18191D` | sidebar, dolny pasek |
| `--heading` | `#1C1C23` | `#EDEDF1` | tytuły, aktywne etykiety |
| `--body` | `#3D3D48` | `#C6C6CE` | treść |
| `--muted` | `#62626F` | `#93939F` | metadane, podpowiedzi |
| `--soft` | `#E3E3E9` | `#2D2D34` | rozdzielniki |
| `--border` | `#8A8A97` | `#74747F` | obrys kontrolek (≥ 3:1) |
| `--accent` | `#7367F0` | `#7367F0` | marka, logo, znacznik aktywnego |
| `--accent-text` | `#5B4FD3` | `#8E84F5` | tekst akcentu, aktywna pozycja |
| `--primary` | `#665AD8` | `#665AD8` | przycisk główny |
| `--on-primary` | `#FFFFFF` | `#FFFFFF` | tekst na przycisku głównym |
| `--selected` | 8% akcentu na bieli | 12% akcentu na powierzchni | zaznaczony wiersz, aktywna pozycja |
| `--danger` | `#B22F31` | `#FF8586` | błąd, akcja destrukcyjna |
| `--danger-bg` | `#FEE2E2` | 16% `#F43F5E` na powierzchni | tło komunikatu błędu |
| `--deg-text` / `--deg-bg` | `#854D0E` / `#FEF3C7` | `#F59E0B` / 16% na powierzchni | ostrzeżenie (np. 429) |
| `--focus` | `#5B4FD3` | `#8E84F5` | pierścień fokusu, 2 px z odstępem 2 px |
| `--scrim` | `rgba(16,16,24,.32)` | `rgba(0,0,0,.56)` | tło pod arkuszem |

Kolor `--danger` jest zarezerwowany dla akcji destrukcyjnych i błędów; stan nigdy nie jest tylko kolorem
(ikona lub tekst obok).

## 1a. Tokeny tagów

Tag ma kolor z zamkniętego zbioru ośmiu tokenów albo jest „bez koloru”. Kolor pokazuje się jako pionowy
pasek z lewej strony wiersza (3–4 px, pełna wysokość), tak jak priorytet zadania. Nazwa tagu jest zawsze tekstem.
Pierwsze cztery kolory to serie wykresów z wakey (`--app-chart-series-1` do `-4`, te same wartości); cztery
pozostałe dobrano tak, żeby nie myliły się z nimi.

| Token | Jasny | Ciemny | Źródło |
|---|---|---|---|
| `--tag-indigo` | `#5B4FD3` | `#8E84F5` | seria 1 (akcent) |
| `--tag-blue` | `#2563EB` | `#3B82F6` | seria 2 |
| `--tag-green` | `#059669` | `#10B981` | seria 3 |
| `--tag-orange` | `#CC6F05` | `#F59E0B` | seria 4 |
| `--tag-red` | `#CE2C31` | `#E5484D` | dobrany |
| `--tag-teal` | `#0C8C7E` | `#12A594` | dobrany |
| `--tag-violet` | `#8347B0` | `#8E4EC6` | dobrany |
| `--tag-pink` | `#C2338A` | `#D6409F` | dobrany |
| `--on-tag` (znacznik ✓ w próbce palety) | `#FFFFFF` | `#121316` | — |

Tagi bez koloru nie mają paska. Wybór w palecie pokazuje znacznik ✓ w próbce, nie sam kolor. Kolory tagów
nie są używane do stanów (błąd, ostrzeżenie, priorytet).

## 2. Geometria i typografia

- Radius: kontrolki 5 px, karty 8 px, okna i arkusze 10–14 px (decyzja jak w wakey, sekcja 3).
- Przycisk: desktop 32 px (przyciski w edytorach), 36 px (standard), telefon 44 px.
- Trafienie na dotyku: minimum 44 × 44 px; wizualny element może być mniejszy (32 px) pod warunkiem,
  że obszar trafienia nie zachodzi na sąsiednie akcje.
- Tekst: 14 px w panelu desktop, 15–16 px na telefonie w polach i wierszach; liczby z `tabular-nums`.
- Czcionka: Geist (`@fontsource/geist`, już w zależnościach); stos `Geist, Inter, "Segoe UI", sans-serif`.
- Dane i kody: JetBrains Mono (`@fontsource/jetbrains-mono`, już w zależnościach).

## 3. Odstępstwa od wakey

| Element | wakey | velma | Powód |
|---|---|---|---|
| Przyciski w edytorach | 36 px | 32 px desktop, 44 px dotyk | Gęstość edytorów velmy (wymaganie z [issue #10](https://github.com/CaffeinatedPinguin/velma/issues/10)) |
| Sidebar | 240 px | 240 px | bez zmian |
| Stan obszaru | — | pusty, ładowanie, błąd, 404 | Wymagane przez [issue #10](https://github.com/CaffeinatedPinguin/velma/issues/10) |

## 4. Zgodność z wymaganiami

| Wymaganie | Źródło | Stan w makietach |
|---|---|---|
| Jasny i ciemny, PL | ADR 0009, ADR 0008 | ✅ wszystkie ekrany w obu motywach, teksty po polsku |
| WCAG 2.2 AA: tekst ≥ 4,5:1, kontrolki i obrysy ≥ 3:1 | ADR 0009 | ✅ sekcja 5 |
| Cele dotyku ≥ 44 px na telefonie | ADR 0008, `ui-ux.md` | ✅ przyciski i wiersze telefonu; ⏳ sprawdzenie w przeglądarce |
| Przyciski edytora 32 px na desktopie | issue #10 | ✅ przyciski tekstowe w inspektorze i stopka edytora w `shell.html` i `settings.html` |
| Stan nigdy tylko kolorem | ADR 0009 | ✅ ikona lub tekst przy każdym stanie |
| Fokus widoczny ≥ 3:1 | `ui-ux.md` | ✅ pierścień `--focus` (sprawdzony kontrast 5,5:1 na tle) |
| Tokeny bez tekstów w motywie | ADR 0009 | ✅ tokeny nie zawierają tekstów |
| Marka nie nadpisuje statusów | wakey theme.md | ✅ kolor marki tylko dla akcentu i przycisku głównego |

## 5. Wynik sprawdzenia kontrastu

Obliczone wzorem WCAG 2.x dla par użytych w makietach (`docs/specs/screens/`).

| Motyw | Para | Kontrast | Próg | Wynik |
|---|---|---|---|---|
| jasny | `--heading` `#1C1C23` / `--surface` `#FFFFFF` | 16,94 | 4,5 | ✅ |
| jasny | `--body` `#3D3D48` / `--page` `#F6F6F8` | 9,93 | 4,5 | ✅ |
| jasny | `--muted` `#62626F` / `#FFFFFF` | 6,01 | 4,5 | ✅ |
| jasny | `--muted` `#62626F` / `--sidebar` `#FBFBFC` | 5,81 | 4,5 | ✅ |
| jasny | `--accent-text` `#5B4FD3` / `#FFFFFF` | 5,99 | 4,5 | ✅ |
| jasny | `--on-primary` `#FFFFFF` / `--primary` `#665AD8` | 5,23 | 4,5 | ✅ |
| jasny | `--border` `#8A8A97` / `#FFFFFF` | 3,41 | 3 | ✅ |
| jasny | `--danger` `#B22F31` / `--danger-bg` `#FEE2E2` | 5,14 | 4,5 | ✅ |
| ciemny | `--heading` `#EDEDF1` / `--surface` `#1B1B1F` | 14,70 | 4,5 | ✅ |
| ciemny | `--body` `#C6C6CE` / `--page` `#121316` | 10,94 | 4,5 | ✅ |
| ciemny | `--muted` `#93939F` / `--surface` `#1B1B1F` | 5,65 | 4,5 | ✅ |
| ciemny | `--muted` `#93939F` / `--sidebar` `#18191D` | 5,78 | 4,5 | ✅ |
| ciemny | `--accent-text` `#8E84F5` / `--surface` `#1B1B1F` | 5,53 | 4,5 | ✅ |
| ciemny | `--on-primary` `#FFFFFF` / `--primary` `#665AD8` | 5,23 | 4,5 | ✅ |
| ciemny | `--border` `#74747F` / `--surface` `#1B1B1F` | 3,72 | 3 | ✅ |
| ciemny | `--danger` `#FF8586` / `--surface` `#1B1B1F` | 7,32 | 4,5 | ✅ |
| jasny | `--tag-orange` `#CC6F05` (najsłabszy pasek) / `--surface` `#FFFFFF` | 3,59 | 3 | ✅ pasek |
| ciemny | `--tag-violet` `#8E4EC6` (najsłabszy pasek) / `--surface` `#1B1B1F` | 3,32 | 3 | ✅ pasek |
| jasny | `--on-tag` `#FFFFFF` / najsłabszy tag `--tag-orange` `#CC6F05` | 3,59 | 3 | ✅ znacznik |
| ciemny | `--on-tag` `#121316` / najsłabszy tag `--tag-violet` `#8E4EC6` | 3,59 | 3 | ✅ znacznik |

Kontrast jest liczony dla kolorów pełnych; tła z `color-mix` (`--selected`, `--danger-bg` i
`--warning-bg` w ciemnym) test rozwija do koloru pełnego (mieszanie w sRGB). `--selected` pozostaje
poza tabelą, bo nie jest parą tekstu.

## 6. Otwarte kwestie

1. Wybór układu edytora jest zamknięty: przyciski tekstowe w inspektorze, stopka w ustawieniach. Brak otwartych wariantów.
2. Test kontrastu w `pnpm test` (ADR 0009) sprawdza pary z sekcji 5 oraz pary ostrzeżenia i ciemnego
   tła błędu na tokenach z `frontend/src/shared/theme/`; wynik z sekcji 5 jest punktem odniesienia.
