# Konta lokalne i role

## Import istniejącego konta

Zrób kopię bazy. Dla zwykłego konta lokalnego użyj `issuer = local` oraz loginu jako `subject`.
Dla konta połączonego z OIDC użyj dokładnych wartości `linked-issuer` oraz `linked-subject`.
Zachowaj dotychczasowy hash bcrypt. Nie wpisuj jawnego hasła w SQL ani w historii powłoki.
Po wdrożeniu Liquibase przygotowuje tabele. Operator przenosi konta jednorazowo poniższymi
poleceniami. Aplikacja nie czyta już listy z YAML. Migracja
zachowuje `person` i `person_identity`, a każdej istniejącej osobie nadaje rolę `USER`.

Jeśli dokładna para `(issuer, subject)` już istnieje, najpierw sprawdź, że wskazuje oczekiwaną osobę:

```sql
SELECT p.id, p.display_name, i.issuer, i.subject
FROM person_identity i
JOIN person p ON p.id = i.person_id
WHERE i.issuer = '<dokładny-issuer>' AND i.subject = '<dokładny-subject>'
RETURNING id, person_id;
```

Po weryfikacji zaimportuj hash do konta powiązanego z tą osobą. Dla dawnego konta zachowaj działające
hasło, ustawiając `must_change_password` na `FALSE`; ustaw `TRUE` tylko wtedy, gdy operator celowo
wymusza zmianę hasła.

```sql
BEGIN;

INSERT INTO local_account (
    id, person_id, username, password_hash, must_change_password,
    credential_version, created_at, updated_at
)
SELECT '<account-uuid>', p.id, '<username>', '<bcrypt-hash>', FALSE,
       0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM person_identity i
JOIN person p ON p.id = i.person_id
WHERE i.issuer = '<dokładny-issuer>' AND i.subject = '<dokładny-subject>';

COMMIT;
```

Przed `COMMIT` sprawdź, że wstawiono dokładnie jeden wiersz; brak wiersza oznacza, że para nie
istnieje, a konflikt nazwy konta lub UUID kończy się błędem unikalności. Nie dopasowuj kont wyłącznie
po nazwie użytkownika.

Jeśli osoba jeszcze nie logowała się przez OIDC, można przygotować ją z wyprzedzeniem. W jednej
transakcji wstaw `person` z nowymi UUID, nazwą wyświetlaną i czasami audytu, następnie rolę `USER`
oraz `person_identity` z dokładnym `issuer` i `subject`; później ustaw ten sam `person.id` w
`local_account`. OIDC rozpozna tę samą osobę przy pierwszym logowaniu. Do zwykłego użytkownika
OIDC bez lokalnego hasła nie wstawiaj `local_account`.

Przykład wstawienia brakującego powiązania (zastąp wszystkie wartości w nawiasach ostrych):

```sql
BEGIN;

INSERT INTO person (id, display_name, created_at, updated_at)
VALUES ('<person-uuid>', '<display-name>', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO person_role (id, person_id, role, created_at, updated_at)
VALUES ('<user-role-uuid>', '<person-uuid>', 'USER', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO person_identity (id, person_id, issuer, subject, created_at, updated_at)
VALUES ('<identity-uuid>', '<person-uuid>', '<dokładny-issuer>', '<dokładny-subject>',
        CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO local_account (
    id, person_id, username, password_hash, must_change_password,
    credential_version, created_at, updated_at
) VALUES (
    '<account-uuid>', '<person-uuid>', '<username>', '<bcrypt-hash>', FALSE,
    0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
);

COMMIT;
```

Jeśli poprzedni lokalny login używał `issuer = 'local'` i `subject = username`, zachowaj dokładnie
te wartości. Nowe konto nie przejmuje automatycznie istniejącego, osieroconego powiązania; podczas
importu przypisz je do zweryfikowanego `person_id`. Wiele kont może wskazywać jedną osobę.

Po imporcie sprawdź powiązanie i role:

```sql
SELECT username, person_id, must_change_password
FROM local_account WHERE username = '<username>';

SELECT role FROM person_role WHERE person_id = '<person-uuid>' ORDER BY role;
```

## Pierwszy administrator

Przy pustej bazie możesz zacząć od OIDC. Zaloguj się raz, a następnie znajdź osobę po
zweryfikowanej parze wystawcy i identyfikatora, używając zapytania z początku instrukcji.

W instalacji lokalnej przygotuj losowe hasło tymczasowe o długości co najmniej 15 znaków
i maksymalnie 72 bajtów UTF-8. Wygeneruj jego hash bcrypt poza bazą (koszt 12).
Wstaw pierwsze konto, a następnie zaloguj się i ustaw własne hasło. Przy pierwszym logowaniu
Velma tworzy osobę i nadaje jej rolę `USER`.

```sql
INSERT INTO local_account (id, username, password_hash, must_change_password, created_at, updated_at)
VALUES (gen_random_uuid(), '<username>', '<bcrypt-hash>', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
```

Po zmianie hasła odczytaj identyfikator osoby.

```sql
SELECT person_id FROM local_account WHERE username = '<username>';
```

Dla obu sposobów logowania zweryfikuj UUID osoby i dodaj jej rolę `ADMIN`. Zachowaj rolę `USER`.

```sql
INSERT INTO person_role (id, person_id, role, created_at, updated_at)
VALUES ('<admin-role-uuid>', '<person-uuid>', 'ADMIN', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
```

Zmiana roli nie odświeża istniejących sesji. Po nadaniu lub odebraniu roli wymuś ponowne
uwierzytelnienie tej osoby, usuwając jej sesje; użytkownik zaloguje się ponownie i dostanie aktualne
role:

```sql
DELETE FROM spring_session WHERE principal_name = '<person-uuid>';
```

Tabela sesji usuwa atrybuty sesji przez klucz obcy `ON DELETE CASCADE`. Cofnięcie administratora to
usunięcie tylko jego wiersza `ADMIN` z `person_role`, a następnie unieważnienie sesji jak wyżej.
