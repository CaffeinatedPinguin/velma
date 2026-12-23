# velma docs index

One line per document: `file — what it owns — read when`. Documents are in Polish.

| File | Owns | Read when |
|---|---|---|
| [specs/product-features.md](specs/product-features.md) | What the product does: notes, tags, search, task lists, tasks, kanban, payments, profile, sessions | Any product or feature work |
| [specs/roadmap.md](specs/roadmap.md) | Stages 0–6 and their waves: order, scope, stage rules | Planning a stage or deciding when a feature lands |
| [specs/ui-ux.md](specs/ui-ux.md) | UI rules: layout, touch targets, editor buttons, forms, states, accessibility | Designing or changing any screen |
| [specs/theme.md](specs/theme.md) | Theme tokens, deviations from wakey, contrast results | Changing colours, sizes, radius or fonts |
| [specs/screens/](specs/screens/) | Static HTML mockups of the screens (desktop and phone, light and dark) | Before building or changing a screen |
| [decisions/0001-stack.md](decisions/0001-stack.md) | Repository, names, license, server and frontend stack, approved dependencies, deployment | Choosing a library, tool or deployment option |
| [decisions/0002-server-architecture.md](decisions/0002-server-architecture.md) | Server modules, module pattern, ports, ArchUnit map, background runner, logging | Adding a module, an interface or a module edge |
| [decisions/0003-persistence-jpa.md](decisions/0003-persistence-jpa.md) | JPA entities, queries, native SQL ban, row locks and claims, Liquibase, time types | Writing an entity, repository, query or changeset |
| [decisions/0004-api-contract.md](decisions/0004-api-contract.md) | REST style, OpenAPI contract, RFC 9457 errors, page/size paging, generated frontend client | Adding or changing an endpoint or the frontend API layer |
| [decisions/0005-auth-and-security.md](decisions/0005-auth-and-security.md) | OIDC and local login, sessions, owner-only access, headers, security audit, threat table with tests | Touching login, sessions, access or any user input |
| [decisions/0006-static-checks.md](decisions/0006-static-checks.md) | Formatter, Error Prone/NullAway, Checkstyle, Lombok, ArchUnit and ESLint rules, test structure | Changing build checks, a lint rule or writing tests |
| [decisions/0007-postgresql-only.md](decisions/0007-postgresql-only.md) | PostgreSQL-only places, registry and migration path | Adding a PostgreSQL-only feature |
| [decisions/0008-frontend.md](decisions/0008-frontend.md) | Frontend layout, feature boundaries, session, i18n, mobile, mockups | Frontend work or a new screen |
| [decisions/0009-theme.md](decisions/0009-theme.md) | Theme as the app standard: tokens, component rules, contrast, mobile | Theme, colours, sizes or mobile layout |
| [decisions/0010-background-and-notifications.md](decisions/0010-background-and-notifications.md) | Background runner, claim pattern, notification port and deliveries | Adding a background job, a reminder or a channel |
| [decisions/0011-files.md](decisions/0011-files.md) | File storage port, local disk, attachment flow, upload and download security | Uploads, downloads or attachments |
| [decisions/0012-nginx-edge.md](decisions/0012-nginx-edge.md) | Two images, nginx edge, proxied paths, static headers and cache, client address, TLS before nginx | Deploying, changing nginx or the server's public surface |
| [decisions/0013-notification-channels.md](decisions/0013-notification-channels.md) | Notification channels: Pushover set per person, encrypted keys, send and failure rules | Notification channel, its settings or secrets |
| [decisions/0014-private-session.md](decisions/0014-private-session.md) | Private session: browser encryption of note lists, visibility, audit | Encrypted data, private session |
| [operations/local-accounts.md](operations/local-accounts.md) | Manual local-account import and bootstrap, including the first administrator | Setting up a local account or administrator role |
| [operations/database-upgrade.md](operations/database-upgrade.md) | One-time upgrade of existing PostgreSQL volumes for pg_trgm and least-privilege grants | Upgrading an existing deployment or changing the database init scripts |

## Rules

- One line per file; no nested lists, no status.
- A new document gets a line here in the same pull request.
- Every link resolves in a fresh clone.
