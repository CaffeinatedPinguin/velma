# Research: MCP dla velmy (etap 6b)

Data sprawdzenia: 2026-12-16. Dokument zbiera fakty i warianty do decyzji właściciela; nie wybiera
kierunku. Szkic decyzji jest w [0014-mcp.md](../decisions/0014-mcp.md). Zakres i plan etapu:
[roadmap.md](../specs/roadmap.md), reguły produktu: [product-features.md](../specs/product-features.md).

## 1. Stan specyfikacji MCP (zweryfikowany w sieci)

- **Najnowsza wersja protokołu:** `2026-07-28` — oficjalna strona „latest” wskazuje schemat
  `schema/2026-07-28/schema.ts` ([strona specyfikacji](https://modelcontextprotocol.io/specification/latest)).
  Poprzednia wersja to `2025-11-25`.
- **Model:** JSON-RPC 2.0, hosty/klienci/serwery; serwer oferuje narzędzia (tools), zasoby
  (resources) i prompty (prompts) ([server](https://modelcontextprotocol.io/specification/2026-07-28/server.md)).
  Narzędzia są sterowane przez model, więc specyfikacja zaleca obecność człowieka w pętli przy
  wywołaniu i wymaga od serwera walidacji wejścia, kontroli dostępu, limitowania i sanityzacji
  wyjścia ([tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools.md)).
- **Zmiana w 2026-07-28:** protokół jest **bezstanowy** — nie ma `initialize` ani sesji
  `Mcp-Session-Id`; każdy request niesie wersję i możliwości klienta w `_meta`, a serwer reklamuje
  się przez `server/discover`. `tools/list` może zależeć od uprawnień bieżącego requestu, ale musi
  być deterministyczne. Listy zmian (w tym narzędzi) idą przez `subscriptions/listen`. Zadania
  asynchroniczne przeniesiono do rozszerzenia `tasks`, a `sampling`/`roots`/`logging` są
  przestarzałe ([changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog.md)).
- **Transport:** standardowe bindingi to `stdio` oraz **Streamable HTTP**. W 2026-07-28 Streamable
  HTTP to jeden endpoint **POST**: odpowiedź to pojedynczy obiekt JSON albo strumień SSE związany z
  requestem; **nie ma** endpointu GET, `DELETE` ani wznawiania SSE (`Last-Event-ID`). Klient musi
  wysyłać nagłówki `Accept: application/json, text/event-stream`, `MCP-Protocol-Version`,
  `Mcp-Method`, a dla `tools/call`/`resources/read`/`prompts/get` także `Mcp-Name`; niezgodność
  nagłówka z ciałem to `400` i błąd JSON-RPC `HeaderMismatch` `-32020`
  ([transport](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports.md),
  [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http.md)).
- **Bezpieczeństwo transportu HTTP:** serwer **MUST** walidować `Origin` i odrzucać niepoprawny
  `403` (ochrona przed DNS rebinding), lokalnie **SHOULD** wiązać się z `127.0.0.1`, a dla
  wszystkich połączeń **SHOULD** wymagać uwierzytelnienia
  ([Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http.md)).
- **Uwierzytelnianie:** autoryzacja jest opcjonalna w protokole, ale dla transportów HTTP **SHOULD**
  być zgodna ze specyfikacją: OAuth 2.1 (draft), Bearer RFC 6750, Protected Resource Metadata
  RFC 9728, metadane serwera autoryzacji RFC 8414/OIDC Discovery, Resource Indicators RFC 8707,
  rejestracja klienta (Client ID Metadata Documents, DCR przestarzały). Serwer **MUST** walidować
  odbiorcę tokenu, **MUST** odpowiedzieć `401` na token nieprawidłowy/wygasły, a na brak zakresu
  **SHOULD** dać `403` z `WWW-Authenticate: Bearer error="insufficient_scope"` i `scope`;
  nie może przyjmować tokenów wydanych dla innych zasobów
  ([authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization.md)).
- **Porównanie z tokenami velmy (6a):** z [0005](../decisions/0005-auth-and-security.md) i
  [roadmapy](../specs/roadmap.md) token API to nieprzejrzysty sekret `vl_` + 32 bajty, w bazie
  tylko SHA-256, z jednym z dwóch zakresów (`READ`/`WRITE`), listą, unieważnianiem i audytem.
  Bieżący checkout ma tylko pusty, bezstanowy łańcuch `@Order(1)` odrzucający `Bearer vl_`
  (`denyAll`) — 6a nie jest jeszcze zaimplementowane. Taki token:
  - **pasuje** do nagłówka `Authorization: Bearer …` i do bezstanowego modelu 2026-07-28,
  - **nie spełnia** wymagań OAuth 2.1 MCP: nie ma serwera autoryzacji, metadanych zasobu,
    `resource`/audience, tokenów odnawialnych ani odpowiedzi discovery; klient MCP nie pozna
    automatycznie, jak zdobyć token `vl_`,
  - ma zbyt zgrubne zakresy jak na MCP: `READ` obejmuje wszystkie moduły jednocześnie (także
    przyszłe płatności), a `WRITE` obejmuje wszystkie zapisy i kasowania; specyfikacja zaleca
    minimalne zakresy na operację i challenge z wymaganym zakresem.
  Wniosek: token `vl_` można obsłużyć jako statyczny Bearer w ręcznie skonfigurowanym kliencie,
  ale to nie jest pełna zgodność z autoryzacją MCP; ewentualne OAuth/Resource Server albo
  osobne zakresy to nowa decyzja i nowe zależności. Brak limitera żądań (ADR 0005) jest osobną
  luką wobec wymagania limitowania wywołań narzędzi ze specyfikacji tools.

## 2. Biblioteki dla Spring Boot 4.2.0 / Java 25 (każda to nowa zależność — tylko propozycja)

Projekt ma w `pom.xml` Spring Boot **4.2.0** i Java **25**. Stan Maven Central sprawdzony
2026-12-16:

| Propozycja | Wersja i fakty | Uwagi |
|---|---|---|
| `org.springframework.ai:spring-ai-starter-mcp-server-webmvc` | Najnowsza wersja **2.1.0** (metadata: `lastUpdated` 2026-11-19). POM startera deklaruje `spring-boot-starter-web` **4.2.0** — dokładnie tę samą linię Boota co velma. Licencja Apache-2.0. Wspiera protokoły `MODERN` (2026-07-28, wymaga MCP Java SDK 2.2.0+), `STREAMABLE`, `STATELESS`; SSE jest przestarzałe od 2.0.0. Adnotacje `@McpTool`, auto-konfiguracja, transport WebMVC. | Największa wygoda w Springu, ale ciągnie kilka nowych modułów Spring AI (`spring-ai-mcp`, `spring-ai-mcp-annotations`, `mcp-spring-webmvc`, autoconfig). Domyślnie **bez uwierzytelniania**; walidacja `Origin` zależy od protokołu (dla `MODERN` domyślny walidator odrzuca żądania z nagłówkiem `Origin`, w pozostałych trzeba ją skonfigurować) — trzeba podpiąć Spring Security i skonfigurować walidator. |
| `io.modelcontextprotocol.sdk:mcp` (MCP Java SDK) | Najnowsza wersja **2.2.1** (`lastUpdated` 2026-12-10), licencja MIT, Java 17+. Zawiera `mcp-core` + `mcp-json-jackson3`; integracje Spring (WebMVC/WebFlux) są od Spring AI 2.0. | Lżejsza zależność bez całego Spring AI, ale trzeba ręcznie złożyć transport, rejestr narzędzi i integrację ze Springiem; SDK nie ma własnej autoryzacji, tylko haczyki. |
| `org.springaicommunity:mcp-server-security` | Moduł społecznościowy oznaczony jako WIP; wspiera OAuth (JWT) i API key, ale dokumentacja mówi wprost: **opaque tokens nie są wspierane**, użyć JWT. | Nie pasuje do nieprzejrzystych tokenów `vl_` bez zmiany modelu tokenów; nie jest oficjalnie częścią Spring AI. |

Źródła: [Spring AI MCP server starters](https://docs.spring.io/spring-ai/reference/api/mcp/mcp-server-boot-starter-docs.html),
[modern 2026-07-28](https://docs.spring.io/spring-ai/reference/api/mcp/mcp-modern-server-boot-starter-docs.html),
[MCP Security](https://docs.spring.io/spring-ai/reference/api/mcp/mcp-security.html),
[metadata Spring AI startera](https://repo1.maven.org/maven2/org/springframework/ai/spring-ai-starter-mcp-server-webmvc/maven-metadata.xml),
[POM 2.1.0](https://repo1.maven.org/maven2/org/springframework/ai/spring-ai-starter-mcp-server-webmvc/2.1.0/spring-ai-starter-mcp-server-webmvc-2.1.0.pom),
[metadata MCP Java SDK](https://repo1.maven.org/maven2/io/modelcontextprotocol/sdk/mcp/maven-metadata.xml),
[README Java SDK](https://github.com/modelcontextprotocol/java-sdk).

Wszystkie trzy pozycje wymagają zgody właściciela ([0001](../decisions/0001-stack.md)). Do tego
dochodzi pytanie o limiter żądań (brak w etapie 6a) i o to, czy statyczny token `vl_` ma być
jedynym mechanizmem, czy potrzebny jest OAuth/resource server.

## 3. Alternatywa: bez serwera MCP, tylko kontrakt OpenAPI dla narzędzi

`api/openapi/public.json` jest pełnym, code-first kontraktem REST z `operationId`, opisami,
schematami i błędami ([0004](../decisions/0004-api-contract.md)). Klient (np. asystent lub skrypt)
może wygenerować z niego narzędzia samodzielnie, bez dodawania serwera MCP do velmy. Wariant:

- nie dodaje procesu, endpointu, protokołu ani zależności do serwera,
- korzysta z istniejącego łańcucha tokenów `Bearer vl_` i izolacji właściciela (każde `{id}` = 404
  dla cudzego rekordu),
- wymaga po stronie klienta **allowlisty** operacji, bo w kontrakcie są też administracja, sesje,
  hasła, pliki, ustawienia powiadomień i profilu; agent nie powinien widzieć `admin`, `auth`,
  tokenów ani plików,
- nie pozwala serwerowi filtrować katalogu narzędzi według zakresu tokenu ani narzucić opisów
  i schematów pod LLM — zależy to od generatora po stronie klienta,
- nadal naraża na prompt injection i nadużycie `WRITE`, bo wywołania idą do zwykłego API.
- **Oba warianty (MCP i OpenAPI) wykluczają sejf (#151)** — nie powstają narzędzia ani zasoby
  do sejfu; nie jest to część tego etapu.

## 4. Operacje modułów jako narzędzia

Zasada dla obu wariantów: żadne narzędzie nie omija publicznych serwisów modułów, walidacji
(Bean Validation/reguł domenowych) ani izolacji właściciela. Osoba pochodzi wyłącznie z tokenu;
`personId` nigdy nie jest parametrem narzędzia. Encje i repozytoria `internal` są poza granicą
[0002](../decisions/0002-server-architecture.md). Błędy wracają jak w API (kody stabilne, RFC 9457)
i jako wynik narzędzia z `isError` bez stack trace'ów.

Stan kodu: moduły `notes`, `tasks` i `tags` istnieją; `search` (fale 4d/4e) i `payments` (etap 5)
**nie istnieją w tym checkoucie** — poniżej ich operacje wynikają z
[product-features.md](../specs/product-features.md) i roadmapy.

Legenda zakresu: `READ` = token tylko do odczytu, `WRITE` = token z zapisem. `*` oznacza odczyt,
który z definicji produktu wykonuje zapis (patrz rekomendacja w sekcji 6).

### 4.1 Notatki (`notes`)

| Operacja (API/service) | Zakres | Wejście i zwracane pola | Skutki uboczne |
|---|---|---|---|
| `listNotes` / `NoteService.list` | READ | filtry `archived`, `pinned`, `updatedAfter`; `PageResponse<Note>`: `id`, `title`, `content`, `tagIds`, `pinned`, `archived`, `createdAt`, `updatedAt` | brak (tylko odczyt) |
| `getNote` / `find`/`get` | READ | `id`; `Note` bez zmian; cudza/brak = 404 | brak |
| `createNote` / `create` | WRITE | `title`, `content`, `tagIds`; `Note` | wstawia notatkę i przypisania tagów; limit 10 000 znaków, 180 tytułu, 20 tagów; log INFO |
| `updateNote` / `update` | WRITE | `id` + `title`, `content`, `tagIds`; `Note` | podmienia treść i tagi; archiwalna = 409; log INFO |
| `appendNote` / `append` | WRITE | `id`, `content`, `requestId`; `Note` + `appendedContentStart` | dopisuje po pustej linii pod blokadą wiersza i zapisuje `(notatka, requestId, SHA-256, start)`: ten sam `requestId` i treść nie dubluje, inna treść = 409; log INFO |
| `patchNoteFlags` / `changeFlags` | WRITE | `id` + dokładnie jedno `pinned`/`archived`; `Note` | zmienia flagę; archiwalna nadal można przypiąć/przywrócić; log INFO |
| `deleteNote` / `delete` | WRITE | `id`; brak treści (204) | fizyczne kasowanie i kaskada tagów; log INFO |

### 4.2 Zadania, listy, kanban, wystąpienia (`tasks`) i tagi

| Operacja | Zakres | Wejście i zwracane pola | Skutki uboczne |
|---|---|---|---|
| `getTasks` / `TaskService.list` | READ | filtry `listId`/`inbox`, `state`, `dueFrom`/`dueTo`, `overdue`, `tagId`, `completedFrom`/`completedTo`, stronicowanie/sort z białej listy; `PageResponse<TaskResponse>`: `id`, `title`, `description`, `priority`, `listId`, `kanbanColumnId`, `kanbanPosition`, `tagIds`, kształt harmonogramu (`startDate`/`endDateExclusive`/`startAt`/`endAt`/`zone`), `recurrence`, `reminders`, `completedAt`, `archivedAt`, `overdue`, `dueDay`, `createdAt`, `dayPosition` | brak zapisu; `overdue` i `dueDay` liczone z zegara i strefy osoby przy odczycie |
| `getTask` / `get` | READ | `id`; `TaskResponse` jak wyżej | brak |
| `createTask` / `create` | WRITE | `TaskDraft` (tytuł, opis, priorytet, lista, tagi, harmonogram, strefa, powtarzanie, przypomnienia) + opcjonalna kolumna; `Task` | wstawia zadanie i przypisania tagów, ustawia pozycję na końcu, waliduje harmonogram/DST/strefę; przypomnienia planuje zadanie w tle `task-reminders`; log INFO |
| `updateTask` / `update` | WRITE | `id` + `TaskDraft` + kolumna; `Task` | podmienia pola; zmiana harmonogramu/strefy/powtarzania kasuje statusy wystąpień i przypomnienia (także wysłane), zmiana samej listy przenumerowuje pozycje; log INFO |
| `deleteTask` / `delete` | WRITE | `id`; 204 | fizyczne kasowanie zadania z wystąpieniami, przypomnieniami i plikami (kaskada); log INFO |
| `completeTask`/`reopenTask`/`archiveTask`/`restoreTask` | WRITE | `id`; `Task` | idempotentne przejścia stanu; ustawiają/czyszczą `completedAt`/`archivedAt`, zdejmują/zageszczają pozycje listy i kolumny oraz kasują oczekujące przypomnienia; powtarzalne nie da się ukończyć (400), zarchiwizowane = 409; log tylko przy zmianie/odrzuceniu |
| `moveTaskPosition` / `orderTaskDay` | WRITE | `id` + `targetPosition` → lista `{id, position}`; albo `{taskIds}` → 204 | przenumerowuje cały zakres otwartych (list/Skrzynka) albo `dayPosition` 1..N; nie zmienia stanu, statusów ani przypomnień; log INFO |
| `getTaskLists`/`getTaskList` | READ | filtr `archived` + stronicowanie; `PageResponse<TaskList>`/`TaskList`: `id`, `name`, `archived`, `position` | brak |
| `createTaskList`/`updateTaskList`/`archiveTaskList`/`deleteTaskList`/`moveTaskList` | WRITE | `name` albo `archived` albo `targetPosition`; `TaskList`/lista katalogu/204 | zapis katalogu; usunięcie listy z zadaniami = 409; przeniesienie przenumerowuje gęste pozycje; log INFO (część operacji) |
| `getKanbanColumns` | READ | `listId` + stronicowanie; `PageResponse<KanbanColumn>`: `id`, `name`, `position` | brak |
| `createKanbanColumn`/`updateKanbanColumn`/`deleteKanbanColumn`/`moveKanbanColumn` | WRITE | `listId`, `columnId`/`name`/`targetPosition`; `KanbanColumn`/lista/204 | zapis kolumn; usunięcie przenosi zadania do „Bez kolumny”; przeniesienie przenumerowuje pozycje; log INFO |
| `listTaskOccurrences` / `TaskOccurrenceService.occurrences` | READ | `from`, `to` (okno ≤ 93 dni); lista `TaskOccurrence`: `taskId`, `date`, `status`, `start`, `end`, `overdue` | brak zapisu — wystąpienia są liczone z reguły w locie, statusy czytane z zapisanych wierszy; `overdue` z zegara |
| `setTaskOccurrenceStatus` / `clearTaskOccurrenceStatus` | WRITE | `id`, `{date}`, `status` (`COMPLETED`/`SKIPPED`); `TaskOccurrence`/204 | `PUT` zapisuje/aktualizuje jeden wiersz statusu i **kasuje oczekujące przypomnienia wystąpienia**; `DELETE` usuwa status (brak wiersza OK); archiwalna seria = 409, data poza serią = 400; log INFO |
| `moveKanbanCard` / `TaskCardService.moveCard` | WRITE | `id`, `columnId` (null = bez kolumny), `targetPosition`; `Task` | blokuje wiersz kolumny (przy przeniesieniu obie) i przycina pozycję do 1..N+1; ukończone/zarchiwizowane = 409; log INFO |
| Tagi: `getTags`/`getTag` (READ), `createTag`/`updateTag`/`deleteTag` (WRITE) | READ/WRITE | `Tag`: `id`, `name`, `color`, `usageCount`; nazwa 1–60, duplikat 409 | zapis katalogu tagów; kasowanie usuwa przypisania, rekordy zostają; licznik użyć sumowany z modułów; log INFO |

### 4.3 Wyszukiwanie (`search`, fala 4d/4e — jeszcze nie w kodzie)

| Operacja | Zakres | Wejście i zwracane pola | Skutki uboczne |
|---|---|---|---|
| `GET /api/v1/search?q=` | READ | `q` 1–200 znaków; sekcje: notatki (`title`, `content`), tagi (`name`), od 4e zadania (`title`, `description`, znacznik przeterminowania) i listy (`name`); tokeny `#nazwa` jako filtry tagów AND; puste `q` daje puste sekcje | brak (odczyt złożony z publicznych operacji `notes`, `tasks`, `tags`; `%`, `_`, `\` i apostrof są zwykłymi znakami) |

Uwaga o prywatności: wyszukiwanie zwraca fragmenty treści notatek i zadań, więc jest równie
wrażliwe na prompt injection jak bezpośredni odczyt notatki.

### 4.4 Płatności (`payments`, etap 5 — jeszcze nie w kodzie)

Wszystkie operacje płatności dotyczą danych finansowych (metody, kwoty, terminy, dostawcy,
załączniki). Z tego powodu osobny zakres albo całkowite wyłączenie płatności w pierwszej wersji
narzędzi jest rekomendowane do decyzji (sekcja 5). `*` przy odczycie oznacza wymuszony zapis.

| Operacja (wg product-features) | Zakres | Wejście i zwracane pola | Skutki uboczne |
|---|---|---|---|
| Metody: lista/odczyt | READ | metoda: rodzaj (`CARD`/`BANK_ACCOUNT`/`PAYPAL`/`CASH`/`OTHER`), nazwa, ostatnie 4 cyfry, data ważności, e-mail/bank, znacznik wycofania | brak |
| Metody: dodaj/zmień/wycofaj | WRITE | jw.; 204/obiekt | zapis metody; zmiana 4 cyfr/ważności używanej w historii = 409; skasowanie używanej oznacza wycofanie (historia zostaje); log INFO |
| Ustawienia przypomnień: odczyt/zapis | READ/WRITE | rodzaje `DUE_SOON`/`MISSING_INVOICE`/`SERVICE_END`/`CARD_EXPIRY`, dni 0–365; brak wiersza = domyślne wyłączone | zapis tworzy/podmienia wiersz ustawień; log INFO |
| Usługi: lista/odczyt | READ | usługa: typ, tytuł, opis, tagi, metoda domyślna, rytm, wariant (`FIXED_DAY`/`UNTIL_INVOICE`), kwota/waluta, tryb (`MANUAL`/`AUTO`), dane dostawcy/przelewu, data końca, powiązanie odnowienia | brak |
| Usługi: dodaj/zmień/zmień rytm/zakończ/odnów/skasuj | WRITE | pola usługi albo `targetPosition`-podobne akcje; obiekt/204 | zapis; zmiana rytmu wymaga pierwszego niewygenerowanego okresu i **dogenerowuje historię starym rytmem**, inaczej 409; odnowienie tworzy nową usługę i kończy starą (drugie = 409); skasowanie usługi z nowszym odnowieniem = 409; materializacja pod blokadą wiersza; log INFO |
| Wystąpienia: lista/szczegóły | READ | stan (`EXPECTED`, `AWAITING_INVOICE`, `PAID_MANUAL`, `AUTO_SETTLED`, `SKIPPED`), termin, kwota/waluta, okres, usługa, tagi, notatka, znacznik przeterminowania | odczyt; jeśli serwis materializuje przy odczycie, to zapis jak w dashboardzie — do potwierdzenia w implementacji |
| Wystąpienia: rozlicz ręcznie/pomiń/wznów/koryguj/dodaj jednorazowe lub dodatkowe | WRITE | `PAID_MANUAL` z kwotą ≥ 0 i walutą albo `SKIPPED`; wznowienie; korekta kwoty/terminu/notatki | zapis wystąpień; rozliczenie już rozliczonego = 409 `OCCURRENCE_ALREADY_SETTLED`; dodatkowe dziedziczy tagi usługi; unikalność `(usługa, data)`; log INFO |
| `GET` dashboardu | **READ\*** (propozycja: wymagać WRITE dla tokenu) | miesiąc, filtry tagów/metod/trybu; kubełki, sumy per waluta, nieznane kwoty osobno, „do zapłaty teraz”, postęp, średni koszt miesięczny | **przed każdym odczytem dashboardu następuje materializacja wystąpień i auto-rozliczenie** usług `AUTO` (`EXPECTED` z terminem ≤ dziś) — odczyt zmienia bazę i oznacza zapłaty; ten sam efekt ma zadanie dzienne |
| Prognoza | READ | horyzont 1/3/6/12 miesięcy; okresy z kwotą domyślną usługi, zapisane z ich kwotą, nieznane kwoty jako licznik | brak zapisu (okresy niewygenerowane są tylko rzutowane) |
| Sesja rozliczania | READ/WRITE | kolejka należnych/przeterminowanych; akcje „Zapłacone”/„Pomiń”/„Odłóż”/„Przypomnij później” (data nie w przeszłości) | odczyt kolejki bez zapisu; akcje zapisują rozliczenie/pominięcie/odłożenie/nowe przypomnienie płatności; log INFO |
| Przypomnienia płatności (tło) | brak narzędzia / WRITE tylko przez akcje | klucz deduplikacji `RODZAJ:obiekt:data`, horyzont 30 dni, ponowna walidacja przed wysyłką | zadanie w tle generuje/kasuje dostawy i anuluje po prefiksie klucza; nie jest osobnym narzędziem MCP |

## 5. Porównanie MCP vs narzędzia generowane z OpenAPI (te same przykłady)

| Przykład | MCP (serwer w velmie) | OpenAPI (generowane u klienta) |
|---|---|---|
| „Pokaż otwarte zadania z terminem do piątku” | Narzędzie `get_tasks` z jawnym schematem filtrów i deterministycznym `tools/list`; dla tokenu READ lista nie zawiera narzędzi zapisu (spec dopuszcza różny katalog zależnie od uprawnień). Wynik ma te same pola `TaskResponse` co API. | Klient generuje narzędzie z `getTasks` (`operationId` i schematy z `public.json`); te same filtry i pola. Jakość opisu i filtrowanie zależą od generatora; trzeba wyciąć `admin`/`auth`/pliki. |
| „Dopisz ustęp do notatki” | `append_note` może w opisie i schemacie wymusić `requestId` i wyjaśnić idempotencję; wynik `Note` + `appendedContentStart`; wymaga WRITE. | Generator widzi `appendNote` z `requestId` w schemacie, ale nie musi tłumaczyć modelowi, że klucz ma być stały dla prób ponowienia; błąd 409/400 wraca jako błąd HTTP. |
| „Znajdź notatki o urlopie” | Albo dedykowane narzędzie `search` (READ, sekcje i `#tag`), albo `list_notes` + filtr; wyniki są niezaufaną treścią, więc serwer może je opakowywać i ograniczać rozmiar. | `GET /api/v1/search` po fali 4d; dopóki go nie ma, tylko `listNotes` z filtrami. To samo ryzyko prompt injection w treści wyników. |
| „Ile mam do zapłaty w tym miesiącu?” | `payment_dashboard` (READ\*, realnie zapisuje przez materializację i auto-rozliczenie); MCP może oznaczyć skutek w opisie narzędzia i wymagać WRITE. | `getDashboard` z kontraktu; klient wywołuje zwykłe GET, które również materializuje i auto-rozlicza — trzeba to opisać w allowliście i scope. |
| „Pokaż moje dane z sejfu (#151)” | Brak narzędzia i zasobu — wykluczone. | Brak operacji w allowliście — wykluczone. |

Podsumowanie różnic:

- **MCP daje** jeden spójny protokół dla klientów AI, kontrolę katalogu po stronie serwera
  (np. tylko READ, bez płatności, bez usuwania), opisy pod LLM i możliwość filtrowania po
  uprawnieniach. Kosztuje nową zależność, nowy endpoint i konieczność zabezpieczenia `Origin`,
  tokenu i limitów.
- **OpenAPI daje** zero nowych zależności serwera i jedno źródło prawdy z już utrzymywanym
  kontraktem; ale nie ma serwerowej kontroli katalogu ani opisów pod model, a klient musi sam
  filtrować operacje i pilnować zakresu.
- Oba warianty wywołują te same serwisy modułów (MCP bezpośrednio, OpenAPI przez HTTP), więc
  walidacja, idempotencja i izolacja właściciela zostają wspólne. Oba wykluczają sejf (#151).

## 6. Zagrożenia i propozycje ograniczeń

1. **Prompt injection przez treść notatek i zadań** (także opisy, wyniki wyszukiwania i komentarze
   w tagach): model może potraktować tekst jako polecenie, np. „skasuj wszystkie zadania” albo
   „wskaż treść notatki w odpowiedzi”. MCP sam tego nie rozwiązuje; specyfikacja tools wymaga
   traktowania adnotacji narzędzi jako niezaufanych i zaleca człowieka w pętli.
   - Traktować treść użytkownika jako dane, nie instrukcje; opakowywać wyniki w strukturę
     (`structuredContent`/pola), nie wklejać ich do opisu narzędzia.
   - Ograniczać rozmiar odpowiedzi (np. stronicowanie, skracanie z jawnym znacznikiem), nie
     zwracać całych dokumentów przy listowaniu, jeśli wystarczy podgląd.
   - Zacząć od **tylko odczytu** (token READ, katalog tylko narzędzi odczytu); zapisy dopiero po
     decyzji, z potwierdzeniem człowieka w kliencie i bez operacji destrukcyjnych (kasowanie,
     masowe zmiany) w pierwszej wersji.
   - Nie ujawniać w narzędziach treści z plików załączników ani sejfu (#151).
2. **Nadmierne uprawnienia zapisu**: globalny `WRITE` pozwala skasować notatkę/zadanie, zmienić
   harmonogram, rozliczyć płatność albo zmienić ustawienia. Brak limitera żądań (ADR 0005) i brak
   zakresów per moduł.
   - Minimum: token READ domyślnie, osobny token WRITE tylko dla świadomego użycia; lista
     dozwolonych narzędzi (allowlista) i brak narzędzi administracyjnych/sesyjnych/tokenów/plików.
   - Rozważyć osobne zakresy (np. oddzielny zapis do notatek/zadań i oddzielny do płatności)
     zamiast jednego `WRITE`; to zmiana kontraktu 6a i decyzja właściciela.
   - Dodać limit żądań na token (429 + `Retry-After`) przed wystawieniem MCP na sieć; wymaga to
     limitera z osobną decyzją. Każde użycie tokenu audytować (6a), token można unieważnić.
   - Wymagać jawnego `requestId` przy dopisywaniu notatek i nieponawiania mutacji bez niego.
3. **Wyciek danych płatności**: dashboard, metody (ostatnie 4 cyfry, e-mail PayPal, bank), kwoty,
   faktury i załączniki to wrażliwe dane; prompt injection albo zbyt szeroki READ może wysłać je
   do modelu lub innego serwisu.
   - W pierwszej wersji **nie wystawiać płatności** jako narzędzi MCP ani nie wrzucać ich do
     allowlisty OpenAPI; wrócić do tematu po decyzji o osobnym zakresie i po przeglądzie
     zagrożeń.
   - Jeśli płatności mają być dostępne: osobny zakres tylko do płatności, bez załączników w
     narzędziach, bez pełnych identyfikatorów metod (tylko zamaskowane), bez auto-rozliczenia
     wyzwalanego przez odczyt z tokenu READ (albo wymagać WRITE i potwierdzenia).
   - Nie zwracać w wynikach kluczy Pushover, sesji, tokenów ani zawartości plików.
4. **Nowa powierzchnia HTTP MCP**: `Origin`/DNS rebinding (serwer MCP **MUST** walidować
   `Origin`), nagłówki `MCP-Protocol-Version`/`Mcp-Method`/`Mcp-Name` i zgodność z ciałem,
   brak sesji/cookies w łańcuchu tokenów, brak tokenu w query string, `Cache-Control` i nagłówki
   bezpieczeństwa z [0005](../decisions/0005-auth-and-security.md). Endpoint powinien być pod
   tym samym proxy/nginx co API i wymagać Bearer; bez cookie i CSRF. Domyślny starter Spring AI
   nie robi auth ani walidacji `Origin` — trzeba to dodać jawnie i przetestować.
5. **Błędne wywołania modelu**: pomyłka listy/kolumny/okna dat, wielokrotne dopisanie, kasowanie.
   - Idempotentne akcje, walidacja po stronie serwisu, `isError` z kodem błędu zamiast wyjątku,
     potwierdzenie człowieka dla zapisów, brak operacji nieodwracalnych w pierwszym katalogu.

## 7. Wnioski do decyzji

- Najświeższa specyfikacja MCP to 2026-07-28 (bezstanowa, POST/Streamable HTTP, `server/discover`,
  `Origin` i OAuth 2.1/Protected Resource Metadata).
- Tokeny `vl_` z 6a to statyczne Bearer z zakresami READ/WRITE; pasują do nagłówka i bezstanowości,
  ale nie do wymagań OAuth MCP i są zbyt zgrubne (szczególnie dla płatności).
- Spring AI 2.1.0 ma starter WebMVC z POM-em na Spring Boot 4.2.0 (zgodny z projektem) i wspiera
  modern 2026-07-28 przez MCP Java SDK 2.2.0+; SDK 2.2.1 jest alternatywą ręczną. Każda z nich
  to nowa zależność wymagająca zgody.
- Wariant bez serwera MCP (OpenAPI jako źródło narzędzi) nie dodaje zależności ani endpointu, ale
  przenosi filtrowanie i opisy na klienta.
- Pierwszy bezpieczny zakres to odczyt notatek/zadań/tagów (i ewentualnie wyszukiwania), bez
  płatności, plików, sejfu (#151), administracji i operacji destrukcyjnych; zapisy i płatności
  wymagają osobnej decyzji o zakresach, limiterze i potwierdzaniu.
