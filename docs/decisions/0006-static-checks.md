# 0006 — Reguły statyczne i struktura testów

- Status: accepted
- Date: 2026-11-30
- Superseded-by: none

## Context

Kod w dużej części pisze AI, a AI zapomina o zasadach. Każda reguła, którą da się sprawdzić
statycznie, ma być błędem builda, a nie komentarzem w review. Wakey ma sprawdzony zestaw reguł
(ADR 0005 i 0007 wakey); velma przejmuje go **1:1** (D13). Wyjątki są tylko tam, gdzie reguła dotyczy
czegoś, czego velma nie ma (role, `JdbcClient`), i są wymienione niżej. Konfiguracje
(`config/checkstyle/*.xml`, `lombok.config`, `frontend/eslint.config.js`, `tsconfig*.json`) kopiujemy
z wakey, zmieniając `dev.wakey` na `dev.velma`.

## Decision

### Kompilator (Java)
- **Error Prone** z regułami na `ERROR`: `MissingOverride`, `UnusedVariable`, `UnnamedVariable`,
  `FieldCanBeFinal`, `UnusedException`, `UnusedMethod` (nieużywane prywatne metody, konstruktory
  i pola). Pozostałe ostrzeżenia zostają ostrzeżeniami
  (`showWarnings`), bez `-Werror`.
- **NullAway** na `ERROR` z JSpecify: `AnnotatedPackages=dev.velma`, `JSpecifyMode=true`,
  `CheckOptionalEmptiness=true`; `@NullMarked` w każdym `package-info.java`.
- Flagi `--add-exports` dla Error Prone w `.mvn/jvm.config`.

### Formatowanie
- **Spotless + palantir-java-format**: lokalnie `spotless:apply`, w CI (`CI=true`) `spotless:check`.
  AI nie formatuje ręcznie.
- Puste linie między sekcjami metody dodaje Spotless, nie człowiek: kroki `replaceRegex` po palantirze
  wstawiają pustą linię po zamykającym `}` bloku, przed `return`/`throw` poprzedzonym co najmniej
  dwiema instrukcjami i po instrukcji wieloliniowej; nie ruszają bloków tekstowych (`"""`),
  a drugi przebieg niczego nie zmienia. Ten sam cel w TypeScript osiąga reguła ESLint
  `padding-line-between-statements` (naprawa przez `eslint --fix`).

### Checkstyle (`config/checkstyle/checkstyle.xml`)

| Reguła | Próg |
|---|---|
| `FileLength` | 400 linii |
| `MethodLength` | 40 linii bez pustych |
| `ParameterNumber` | 4 (metody i konstruktory) |
| `CyclomaticComplexity` | 10 |
| `NPathComplexity` | 200 |
| `ClassFanOutComplexity` | 22 |
| `BooleanExpressionComplexity` | 3 |
| `ReturnCount` | 2, dla `void` 1 |
| `NestedIfDepth`, `NestedForDepth`, `NestedTryDepth` | 1 |
| `NeedBraces` | zawsze |
| `IllegalCatch`, `IllegalThrows` | domyślne listy |
| `EmptyCatchBlock` | pusty `catch` tylko z komentarzem |
| `MatchXpath` (catch) | niepusty `catch` musi rzucić wyjątek albo przekazać złapany wyjątek do wywołania (np. `log.warn("…", e)`) |
| `AvoidStarImport`, `InnerAssignment`, `ParameterAssignment`, `ModifiedControlVariable`, `MissingSwitchDefault`, `FallThrough`, `EqualsHashCode`, `FinalClass`, `HideUtilityClassConstructor`, `VisibilityModifier`, `MutableException` | włączone; klasa z `@SpringBootApplication` jest wyjątkiem od `HideUtilityClassConstructor` |
| Proste argumenty | argument wywołania zawiera najwyżej jedno wywołanie metody; dłuższe wyrażenie trafia do zmiennej z nazwą (łańcuch na obiekcie i ciała lambd są dozwolone) |
| `OuterTypeFilename` | nazwa pliku = nazwa klasy najwyższego poziomu |
| `MagicNumber` | liczby inne niż -1, 0, 1, 2 mają nazwę, także w adnotacjach (`@Max(MAX_SIZE)`); testy bez tej reguły |
| `RegexpSinglelineJava` | bez literałów typów mediów (`"application/json"`) i nazw nagłówków (`"Location"` …); stałe `MediaType` i `HttpHeaders` |

- Wyjątki od Checkstyle tylko w `config/checkstyle/checkstyle-suppressions.xml`, każdy widoczny
  w diffie.
- `config/checkstyle/checkstyle-test.xml` (druga egzekucja dla `server/src/test/java`): proste
  argumenty oraz komentarze `// given`, `// when`, `// then` w każdym teście dłuższym niż jedna
  instrukcja.

### Lombok (`lombok.config`)
- Dozwolone tylko: `@Getter`, `@Setter`, `@RequiredArgsConstructor`,
  `@NoArgsConstructor(access = AccessLevel.PRIVATE)`, `@Builder`, `@Slf4j`. Reszta (`@Data`,
  `@Value`, `@EqualsAndHashCode`, `@ToString`, `@AllArgsConstructor`, `@SneakyThrows`, `val`/`var`
  i inne z listy wakey) ma `flagUsage = ERROR`.
- **Świadomy wyjątek dla JPA:** `@NoArgsConstructor(access = AccessLevel.PROTECTED)` na encjach
  w `..internal..` (JPA wymaga konstruktora bez argumentów). Adnotacje Lomboka nie są widoczne
  w bajtkodzie, więc `ServerConventionsTest` pilnuje skutku: konstruktor `protected` bez argumentów
  mają tylko klasy `@Entity`.
- `lombok.addLombokGeneratedAnnotation = true`, Lombok w `annotationProcessorPaths` obok Error Prone
  i NullAway.

### ArchUnit (`ArchitectureTest`, `ServerConventionsTest`, `ExceptionNamingTest`)
- Mapa modułów `MODULE_DEPENDENCIES` i brak cykli; dostęp do modułu tylko przez jego publiczne pakiety
  ([0002](0002-server-architecture.md)).
- Czas tylko z wstrzykniętego `Clock` (zakaz `Instant.now()`, `LocalDate.now()`, `LocalDateTime.now()`,
  `ZonedDateTime.now()`, `Clock.systemUTC()` poza `config`).
- Model modułu w pakiecie głównym modułów z modelem (`identity`, `tags`, `notes`, `tasks`; nowy moduł
  dopisujemy do `MODULE_MAIN_PACKAGES` w `ArchitectureTest`) oraz w `..domain..` bez
  `org.springframework..` i `jakarta.persistence..`. Reguła obejmuje też klasy zagnieżdżone. Wyjątki:
  bean Springa (`@Component` oraz metaanotowane nim `@Service`, `@RestController`, `@Repository`),
  klasa `@ConfigurationProperties` i enum `ErrorCode` — to adapter albo kontrakt, nie model.
- `@RestController` tylko w `dev.velma.<moduł>.web`; metody kontrolerów bez `HttpHeaders`
  i `@RequestHeader`.
- Klasy wyjątków tylko w `dev.velma.web`; implementacje `ErrorCode` to enumy; nazwa „problem”
  zakazana w nazwach typów (używamy `ApiException`, `ErrorCode`).
- Interfejs = port z listy (`NotificationChannel`, `FileStorage`, `BackgroundTask`,
  `TagUsage`, `EncryptedData`) albo repozytorium Spring Data albo co najmniej dwie
  implementacje. Wyjątek: `ErrorCode` (zamknięty zbiór kodów błędów, implementują go tylko enumy).
- Bean Springa dostaje zależności z `@RequiredArgsConstructor`; ręczny konstruktor tylko z
  `@Qualifier` albo `@Value`.
- `@ConfigurationProperties` nie zależy od `org.springframework.http`, `org.springframework.web`
  ani `dev.velma.web`; bez `@DefaultValue`.
- Adnotacje OpenAPI (`io.swagger.v3.oas.annotations`) tylko w `dev.velma.web` i `<moduł>.web`;
  każdy endpoint ma meta-adnotację `*Operation`.
- Parametr `PageQuery` w kontrolerze ma `@Valid`; kontroler nie przyjmuje `Pageable` ani `Sort`
  (jedyne wejście stronicowania to `PageQuery` z białą listą sortowania, [0004](0004-api-contract.md)).
- Bez rozpoznawania typów po nazwie klasy (`Class.getName()`, `Class.getSimpleName()`); wyjątek
  tylko z uzasadnieniem w teście.
- Brak martwego kodu: każda klasa produkcyjna jest używana przez inną klasę produkcyjną albo jest
  beanem Springa; wyjątki z uzasadnieniem w teście (YAGNI).
- `@Entity` tylko w `..internal..`; publiczne sygnatury bez encji.
- **Brak natywnego SQL** (`JdbcTemplate`, `JdbcClient`, `NamedParameterJdbcTemplate`,
  `createNativeQuery`, `@Query(nativeQuery = true)`), lista wyjątków pusta — zastępuje regułę wakey
  „`JdbcClient` tylko w …” ([0003](0003-persistence-jpa.md)).
- Wątki tylko w `background` (`Executors`, `Thread.of*`, `new Thread`, `SmartLifecycle`).
- Klienci HTTP tylko w adapterach kanałów powiadomień (ochrona przed SSRF).
- Stałe z `GeneralCodingRules`: `NO_CLASSES_SHOULD_ACCESS_STANDARD_STREAMS`,
  `NO_CLASSES_SHOULD_THROW_GENERIC_EXCEPTIONS`, `NO_CLASSES_SHOULD_USE_JAVA_UTIL_LOGGING`,
  `NO_CLASSES_SHOULD_USE_FIELD_INJECTION`, `DEPRECATED_API_SHOULD_NOT_BE_USED`.
- Pominięte względem wakey: mapa ról `MODULE_ROLES` i reguły ról (velma ma jedną rolę), reguły
  Reactora i kolejki między rolami (velma ich nie ma).

Fixture'y testów reguł ArchUnit, które muszą być encjami JPA, leżą w pakiecie `testfixtures.*` poza
`dev.velma`, żeby nie trafiły do skanu encji Springa ani do metamodelu testów integracyjnych. Test
strażnik z `@Tag("guard")` (`TaskEntityFixtureIsolationIntegrationTest`) pilnuje, że metamodel ich nie
zawiera.

### Inne testy konwencji (serwer)
- `PostgresOnlyRegistryTest` ([0007](0007-postgresql-only.md)), `IntegrationContextGuardTest`
  (jeden kontekst Springa na przebieg; `@SpringBootTest` z `properties`, `classes` albo `args` to
  własny kontekst), `ControllersUseSpringHttpStatusTest`,
  `ConstraintErrorCodesTest`, `ErrorCodeWireFormatTest`, `ErrorCodeContractTest` (kody wszystkich
  enumów `ErrorCode` = kody w kontrakcie), `OpenApiContractTest`,
  `OwnerIsolationContractTest`, `SecurityFilterChainTest`, testy licznika zapytań dla list.

### Frontend
- TypeScript `strict` + `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
  `noImplicitOverride`, `erasableSyntaxOnly`, `verbatimModuleSyntax`.
- ESLint `strictTypeChecked` + `stylisticTypeChecked`, `--max-warnings 0`; progi jak w Javie:
  `curly`, `max-depth` 2, `max-params` 4, `max-lines-per-function` 40, `complexity` 10,
  `max-lines` 300, `max-statements` 15; plus `eqeqeq`, `no-console`, `no-param-reassign`,
  `no-nested-ternary`, `switch-exhaustiveness-check`, `consistent-type-imports`.
- Granice importów (`import-x/no-restricted-paths`, `import-x/no-cycle`) i mapa
  `allowedFeatureDependencies` ([0008](0008-frontend.md)).
- Zakaz `setTimeout`, `setInterval` i `requestAnimationFrame` w kodzie aplikacji (używamy
  mechanizmów bibliotek i hooków z `shared`).
- Zamknięte zbiory napisów jako obiekt `as const` z typem o tej samej nazwie; bez unii literałów
  i `enum`.
- Bez literałów kodów błędów i ścieżek `/api`; bez `headers:` poza `shared/api`; bez
  `useSearch({ strict: false })`; bez `@tanstack/react-query` w `app/shell`; interfejs `*Props`
  ma najwyżej 8 pól; liczby inne niż -1, 0 i 1 mają nazwę.
- Tokeny zamiast hex i px ([0009](0009-theme.md)).
- Bez `retry` innego niż `0`/`false` w `useMutation` i `defaultOptions.mutations` (frontend nie
  ponawia mutacji, [0004](0004-api-contract.md)).
- Zakazy XSS: `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `eval`, `new Function`,
  `javascript:` ([0005](0005-auth-and-security.md)).
- Prettier: `pnpm format:check` w CI.
- Testy konwencji: zgodność kontraktu, kompletność i18n per funkcja (PL i EN), kontrast WCAG AA,
  nazwy plików i testów.

### Struktura testów
- Nazwa testu to zdanie o zachowaniu, bez przedrostków `should`/`test`
  (np. `appendWithTheSameRequestIdReturnsTheOriginalStart`).
- Jeden test sprawdza jedno zachowanie; asercje mówią o wymaganiu, nie powtarzają implementacji.
- `// given`, `// when`, `// then` w każdym teście dłuższym niż jedna instrukcja.
- Reguły modelu (pakiet główny modułu i `..domain..`) testujemy jednostkowo, bez Springa.
- Testy integracyjne: jeden kontener PostgreSQL na przebieg (singleton w abstrakcyjnej klasie
  bazowej `dev.velma.testsupport.PostgresIntegrationTest`, start w bloku statycznym,
  `@ServiceConnection`, bez `@Testcontainers`/`@Container`) i jeden kontekst Springa
  (`IntegrationContextGuardTest`). Czas z `TestClock`.
- Testujemy wymagania, nie implementację; bez testów powielających lint i walidatory; wspólne
  pomocniki tylko dla wiedzy, która zmienia się razem.

### Zasada ogólna
- Każda nowa reguła z ADR, którą da się sprawdzić statycznie, staje się regułą ArchUnit,
  Checkstyle albo ESLint w tym samym pull requeście.
- Nazwy modułów i właściwości Checkstyle oraz ESLint sprawdź w dokumentacji wersji, którą
  dołączamy.

## Consequences

- Build jest wolniejszy (Error Prone ok. 10–20% kompilacji), ale błędy wychodzą przed review.
- Bez Maven Enforcera zakazane zależności wyłapuje tylko review i zasada „zależność za zgodą”.
- Kopiowanie konfiguracji 1:1 z wakey ułatwia przenoszenie poprawek między projektami.

## Links

- [0002-server-architecture.md](0002-server-architecture.md), [0003-persistence-jpa.md](0003-persistence-jpa.md), [0005-auth-and-security.md](0005-auth-and-security.md), [0007-postgresql-only.md](0007-postgresql-only.md), [0008-frontend.md](0008-frontend.md)
