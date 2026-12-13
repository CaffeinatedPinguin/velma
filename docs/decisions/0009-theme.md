# 0009 — Motyw jako standard aplikacji

- Status: accepted
- Date: 2026-11-30
- Superseded-by: none

## Context

Wszystkie ekrany (notatki, zadania, kanban, płatności, ustawienia) mają wyglądać jak jeden
produkt w jasnym i ciemnym motywie. Bez wspólnego źródła każdy ekran dokłada własne kolory
i piksele, a motywy się rozjeżdżają. Wakey rozwiązał to motywem z tokenów (ADR 0009 wakey);
velma przejmuje to podejście, bez rozszerzeń domenowych wakey (stany uptime).

## Decision

- **Motyw jest standardem.** Kod żyje w `frontend/src/shared/theme/`, a `MantineProvider` w `app/`
  używa `createAppTheme`. Schematy: `auto` (według systemu, domyślny), jasny, ciemny; wybór osoby
  zapisany w ustawieniach.
- **Warstwy: core → marka.** Tokeny `--app-*` (kolory semantyczne, powierzchnie, tekst, obrys,
  rozmiary, radius, typografia) składa jedna funkcja. Marka nie może nadpisać kolorów
  semantycznych (sukces, ostrzeżenie, błąd, akcja destrukcyjna) i sama koryguje kontrast tekstu
  akcentu oraz obrysu fokusu.
- **Tokeny bez zależności:** `tokens/*` nie importują Mantine.
- **Zero tekstów w motywie.** Etykiety przychodzą z aplikacji przez i18n.
- **Zasady dla komponentów:**
  - kolory, rozmiary, radius i typografia wyłącznie z tokenów `--app-*` albo z theme Mantine; lint
    odrzuca literały hex i jednostki `px` w `app/`, `features/`, `routes/` i całym `shared/` poza
    `shared/theme/`, gdzie żyją tokeny;
  - stan (przeterminowane, rozliczone, pominięte, czeka na fakturę, priorytet) to zawsze kolor
    + ikona + tekst, nigdy sam kolor;
  - kolor błędu nie zalewa ekranu: przeterminowanie jest wyraźne, ale nie dominuje listy;
  - kolor `danger` tylko dla akcji destrukcyjnych;
  - kolor tagu jest opcjonalny i pochodzi ze stałej palety tokenów motywu (zamknięty zbiór, enum
    w API), nigdy z dowolnego hex.
- **Jasny i ciemny mają tę samą geometrię**; różnią się tylko kolorami.
- **Kontrast:** test `every text and control pair meets WCAG AA in light and dark` w `pnpm test`
  sprawdza wszystkie pary tekst/tło i kontrolka/tło w obu motywach.
- **Mobile:** każdy ekran działa poniżej 768 px; cele dotyku 44 px z `base.css`; pola na dotyku mają
  16 px tekstu, żeby iOS nie powiększał widoku.
- Fonty hostowane z aplikacji (`@fontsource/*`), bez zewnętrznego CDN.
- Opis tokenów, macierz zgodności i podgląd motywu powstają w fali 1e jako
  `docs/specs/theme.md` i `docs/specs/theme-preview.html`, na bazie odpowiedników z wakey.

## Consequences

- Każda zmiana tokenu wymaga uruchomienia testu kontrastu i przeglądu podglądu w obu motywach.
- Lint na hex i px oznacza, że wyjątki (np. ilustracja) trzeba jawnie dodać w `eslint.config.js`.
- Nowa zależność frontendu nadal wymaga zgody właściciela ([0001](0001-stack.md)).

## Links

- [0001-stack.md](0001-stack.md), [0006-static-checks.md](0006-static-checks.md), [0008-frontend.md](0008-frontend.md)
