# Data model – phase 1 (household and ledger)

Concept, 2026-10-04. Implements ADR-0004 (double-entry ledger), ADR-0005 (derived state
with daily snapshots), ADR-0006 (base amounts) and ADR-0007 (valuation function) for the
phase-1 features of `docs/design/features.md`; ADR-0008 and ADR-0009 define consistency and lifecycle. Later phases add their
own tables inside their modules; the core below does not change for them.

Conventions: UUIDv7 primary keys, `household_id` on every table that belongs to a household,
`numeric(19,4)` for amounts with a `char(3)` ISO-4217 currency beside them, `date` for
booking dates, `timestamptz` for audit fields, `archived_at` instead of deletes.

## Overview

```mermaid
erDiagram
    HOUSEHOLD ||--o{ HOUSEHOLD_MEMBER : "has"
    HOUSEHOLD ||--o{ ACCOUNT : "owns"
    HOUSEHOLD ||--o{ TRANSACTION : "records"
    HOUSEHOLD ||--o{ COUNTERPARTY : "knows"
    HOUSEHOLD ||--o{ RULE : "applies"
    HOUSEHOLD ||--o{ BUDGET : "plans"
    HOUSEHOLD ||--o{ RECURRING_ENTRY : "expects"
    HOUSEHOLD ||--o{ IMPORT_PROFILE : "configures"
    HOUSEHOLD ||--o{ IMPORT_BATCH : "imports"
    HOUSEHOLD ||--o{ TAG : "defines"
    ACCOUNT o|--o{ ACCOUNT : "parent of"
    ACCOUNT ||--o{ POSTING : "receives"
    ACCOUNT ||--o{ BALANCE_SNAPSHOT : "closes day with"
    ACCOUNT ||--o{ BUDGET : "limits"
    TRANSACTION ||--|{ POSTING : "consists of"
    TRANSACTION }o--o| COUNTERPARTY : "with"
    TRANSACTION }o--o| IMPORT_BATCH : "created by"
    TRANSACTION }o--o| RECURRING_ENTRY : "fulfils"
    TRANSACTION }o--o{ TAG : "tagged"
    IMPORT_BATCH }o--o| IMPORT_PROFILE : "uses"
    RULE }o--o| ACCOUNT : "assigns category"
    RULE }o--o| COUNTERPARTY : "normalises to"
    HOUSEHOLD_MEMBER }o--o{ ACCOUNT : "may see (private accounts)"
    AUDIT_EVENT }o--|| HOUSEHOLD : "belongs to"
```

## Tables

### `household`

| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| name | text | |
| reporting_currency | char(3) | the view currency; changeable at any time (ADR-0004) |
| base_anchor | char(3) | anchor of the internal base unit, fixed at creation (ADR-0006); re-anchoring is an audited rebuild |
| locale | text | `de`, `en` – default for reports and e-mails |
| conversion_account_id | uuid | the household's conversion (trading) account, created with the household |
| created_at, archived_at | timestamptz | |

### `household_member`

| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| household_id | uuid | |
| user_sub | text | Keycloak subject; the only link to the identity provider |
| role | enum | `OWNER`, `MEMBER`, `VIEWER` |
| display_name | text | |
| joined_at, left_at | timestamptz | |

A user can belong to several households; the active one is a UI setting.

### `account`

One table for everything that can carry a balance – bank accounts *and* categories.

| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| household_id | uuid | |
| parent_id | uuid | category trees (two levels), account groups |
| class | enum | `ASSET`, `LIABILITY`, `EQUITY`, `INCOME`, `EXPENSE` |
| type | enum | for ASSET/LIABILITY: `CHECKING`, `SAVINGS`, `CASH`, `CREDIT_CARD`, `LOAN`, `BROKERAGE_SETTLEMENT`, `SECURITY_POSITION`, `CRYPTO`, `PROPERTY`, `OTHER`; for EQUITY: `OPENING`, `CONVERSION`; null for categories |
| name | text | |
| currency | char(3) | default currency; **null for INCOME/EXPENSE/EQUITY** (currency-agnostic) |
| multi_currency | boolean | true for credit cards and settlement accounts: postings can use other currencies |
| iban_masked | text | `DE12 **** 3456` for display |
| iban_hash | bytea | HMAC of the full IBAN, for matching imports without storing it |
| visibility | enum | `SHARED`, `PRIVATE` – private accounts are visible to listed members only |
| opened_on, closed_on | date | |
| sort_order | int | |
| settings | jsonb | type-specific (credit limit, interest rate, statement day) |
| archived_at | timestamptz | |

Categories are `INCOME`/`EXPENSE` accounts; the UI labels them "categories" and never shows
their account nature. Every household starts with a seeded category tree and the two equity
accounts `Opening balances` and `Currency conversion`.

### `account_visibility`

| Column | Notes |
|---|---|
| account_id, member_id | members allowed to see a `PRIVATE` account |

### `transaction`

| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| household_id | uuid | |
| booking_date | date | |
| value_date | date | nullable |
| description | text | normalised text shown in lists |
| raw_description | text | as imported, for rules and audit |
| counterparty_id | uuid | nullable |
| reference | text | for example end-to-end id, invoice number |
| status | enum | `PLANNED` (from recurring entries), `PENDING` (bank pre-booked), `BOOKED`, `REVERSED` |
| kind | enum | `NORMAL`, `OPENING` (account opening balance), `REVERSAL`, `CORRECTION` (ADR-0009) |
| reversal_of_id | uuid | set on a `REVERSAL`: the transaction it cancels |
| correction_of_id | uuid | set on a `CORRECTION`: the reversed transaction it replaces |
| source | enum | `MANUAL`, `IMPORT`, `RECURRING`, `BANK`, `SYSTEM` |
| import_batch_id | uuid | nullable |
| recurring_entry_id | uuid | nullable – the expectation this transaction fulfils |
| fingerprint | bytea | hash over booking date, amount, currency, counterparty, reference – duplicate detection (unique per household among non-archived rows) |
| version | int | optimistic locking |
| created_by | uuid | member |
| created_at, updated_at, archived_at | timestamptz | |
| replaced_by_id | uuid | the correcting transaction when this one was archived (ADR-0005) |

### `posting`

| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| transaction_id | uuid | |
| household_id | uuid | denormalised for row filters |
| account_id | uuid | |
| seq | smallint | order within the transaction |
| amount | numeric(19,4) | signed: positive increases the account's balance |
| currency | char(3) | equals the account currency unless `account.multi_currency` |
| base_amount | numeric(19,6) | `amount × base_rate` in the household's internal unit; derived, rebuildable (ADR-0006) |
| base_rate | numeric(19,8) | rate currency → anchor used for `base_amount` |
| base_rate_source | enum | `STATEMENT`, `DAILY`, `CARRIED`, `MANUAL` – shown when carried, so users can correct |
| quantity | numeric(19,8) | securities only: units moved (phase 3) |
| original_amount, original_currency | numeric, char(3) | the foreign amount of a card purchase, informational |
| exchange_rate | numeric(19,8) | rate used when `original_currency` is set |
| memo | text | line text of a split |

Invariants (deferred constraint triggers): per `transaction_id` and `currency`,
`sum(amount) = 0`; per `transaction_id`, `sum(base_amount) = 0` (rounding remainder goes to
the conversion posting); at least two postings.

### `counterparty`

| Column | Notes |
|---|---|
| id, household_id, name | |
| iban_hash | for recognising the same payee across imports |
| aliases | text[] – raw names seen in imports that map here |
| default_category_id | suggested category for new transactions |
| notes, archived_at | |

### `tag`, `transaction_tag`

Free-form labels across categories ("holiday 2026", "tax-deductible"). `tag` is per household.

### `rule`

| Column | Type | Notes |
|---|---|---|
| id, household_id | | |
| priority | int | lower runs first; the first matching rule with `stop = true` ends evaluation |
| matcher | jsonb | `{ "counterparty_contains": "REWE" }`, `{ "iban_hash": "…" }`, `{ "text_regex": "…" }`, `{ "amount_between": [a, b] }`, `{ "account_id": … }` – all conditions must match |
| action | jsonb | `{ "category_id": …, "counterparty_id": …, "tags": [...], "description": "…" }` |
| origin | enum | `MANUAL`, `LEARNED` (created from a user correction) |
| hits, last_hit_at | int, timestamptz | |
| archived_at | timestamptz | |

### `budget`

| Column | Type | Notes |
|---|---|---|
| id, household_id | | |
| category_id | uuid | an `EXPENSE` (or `INCOME`) account |
| amount, currency | numeric, char(3) | per period, in the household's reporting currency by default |
| period | enum | `MONTH`, `QUARTER`, `YEAR` |
| valid_from, valid_to | date | budgets change over time; a new row per change |
| carry_over | boolean | unspent amount rolls into the next period |

Budget states (spent, remaining, on track) are derived from postings – no stored period rows.

### `recurring_entry`

| Column | Type | Notes |
|---|---|---|
| id, household_id | | |
| name | text | "Rent", "Salary" |
| template | jsonb | account, counter-account/category, amount, currency, description – the postings to generate |
| schedule | text | RFC 5545 RRULE (`FREQ=MONTHLY;BYMONTHDAY=1`) |
| next_due | date | |
| ends_on | date | nullable |
| auto_book | boolean | create `BOOKED` transactions on the due date, else `PLANNED` ones |
| match_tolerance | jsonb | days and amount tolerance for matching imported transactions |
| contract_id | uuid | phase 2 – the contract this entry belongs to |
| archived_at | timestamptz | |

### `import_profile`, `import_batch`

`import_profile`: per-bank mapping for CSV (column roles, date format, decimal separator,
encoding, sign convention) or a fixed parser (`CAMT053`, `MT940`). `import_batch`: file name,
hash, profile, imported_at, counts (created, duplicates, errors), per-row errors as jsonb.

### `balance_snapshot` (ADR-0005)

| Column | Notes |
|---|---|
| account_id, currency, day | primary key |
| balance | closing balance of the day in the account currency |
| base_balance | historical cost in base units: `sum(base_amount)` to date |
| base_value | closing value in base units: `balance × closing rate` of the day (ADR-0006) |
| real_value | `base_value` deflated to the household's reference date with its default index (ADR-0007); provisional until the month's index is published |
| quantity | securities only |
| status | `PROVISIONAL` (younger than the close lag, rebuilt freely) or `FINAL` (immutable day, ADR-0009) |
| day_hash | hash over the day's postings of this account (ids, amounts, currencies) – final days only |
| chain_hash | `H(previous chain_hash ‖ day_hash ‖ balance)` – the tamper-evident chain the guardian verifies |
| computed_at | |

Accounts carry `snapshot_invalid_from` (date, nullable): set inside the write transaction when a
posting changes the past (ADR-0008), cleared by the rebuild job.

Rebuilt from the earliest invalidated day whenever a posting with a past booking date is
written or archived.

### `exchange_rate`

| Column | Notes |
|---|---|
| day, base, quote | primary key, for example `2026-10-03, EUR, USD` |
| rate | numeric(19,8) |
| source | `ECB`, `MANUAL`, … |
| carried | boolean – the previous business day's rate, used for weekends and holidays |

ECB reference rates are the primary source (EUR-based; other anchors cross through EUR),
crypto and exotic currencies come from a pluggable second source or manual entry. Used for
`base_rate` at booking, for closing values in snapshots and for every reporting-currency view.

### `price_index` (ADR-0007)

| Column | Notes |
|---|---|
| region, index, month | primary key, for example `DE, HICP, 2026-09`; COICOP categories as `HICP:04.5` |
| value | index level |
| source, revision | `DESTATIS`, `EUROSTAT`, `MANUAL`; revision counter – offices restate values |
| carried | boolean – last published value carried forward for months not yet released |

Read only through the valuation function; never joined directly in reports.

### `household` additions for valuation

| Column | Notes |
|---|---|
| price_index_region, price_index | default deflator, usually the anchor country's HICP |
| real_reference | `TODAY` or a fixed month – what "in today's money" means for this household |

### `ledger_close` (ADR-0009)

| Column | Notes |
|---|---|
| household_id | primary key |
| closed_through | last final day; triggers reject changes to transactions on or before it |
| close_lag_days | default 3 – days stay provisional this long so late bank bookings can land |
| closed_at, closed_by | last close run / reopen actor |

### `ledger_reopen` (ADR-0009)

| Column | Notes |
|---|---|
| id, household_id | |
| from_date | first day reopened |
| reason | mandatory free text |
| actor_member_id, opened_at, closed_again_at | |
| audit_event_id | the matching audit record; the trigger session flag carries this id |

### `integrity_finding` (ADR-0009)

| Column | Notes |
|---|---|
| id, household_id | |
| kind | `CHAIN_BROKEN`, `INVARIANT_VIOLATED`, `SNAPSHOT_MISMATCH`, `BOUNDARY_MISMATCH` |
| account_id, day, transaction_id | whichever applies |
| detail | jsonb – expected vs found |
| found_at, acknowledged_by, acknowledged_at | open findings block the next close |

### `retention_policy`, `archive_summary`, `archive_boundary` (ADR-0009)

`retention_policy` (household_id, ledger_years nullable = unlimited, attachments_years, audit_years,
export_required boolean). `archive_summary` (account_id, month, currency: opening_balance,
closing_balance, debit, credit, base_debit, base_credit; plus category totals per month).
`archive_boundary` (household_id, through_day, chain_hash at the boundary, export_hash, run_at) –
keeps the retained chain verifiable after older postings were removed.

### `audit_event`

| Column | Notes |
|---|---|
| id, household_id | |
| entity_type, entity_id | |
| action | `CREATE`, `UPDATE`, `ARCHIVE`, `RESTORE` |
| actor_member_id, actor_sub | |
| at | timestamptz |
| diff | jsonb – changed fields, old and new |
| trace_id | the request's trace id (docs/reference/logging.md) |

## Multi-currency in practice

- Every posting carries its real amount and currency **and** a `base_amount` in the
  household's internal unit (ADR-0006). Aggregates – budgets, category totals, net worth at
  cost, the simulation's start state – are sums of `base_amount`; only the final step converts
  the sum into the reporting currency with one rate per day.
- FX effects are reported, not posted: a foreign-currency account's value at the closing rate
  minus its `base_balance` is the currency effect, unrealised while the money sits there,
  realised when it is converted back.
- The account's `currency` is the default for new entries. A `multi_currency` account
  (credit card, brokerage settlement) accepts postings in other currencies; a plain checking
  account does not.
- A card purchase in a foreign currency is stored as the **billed** amount in the card's
  currency, with `original_amount/original_currency/exchange_rate` on the posting for
  display and for cost analysis.
- A transfer between accounts of different currencies gets two extra postings on the
  household's conversion account, one per currency, so each currency still sums to zero.
- Changing `household.reporting_currency` changes nothing in the ledger; reports convert
  with `exchange_rate` at the booking date (or the reporting date for net worth).

## Glossary (for everyone touching the ledger)

| Term | Meaning |
|---|---|
| Transaction | one business event ("groceries at Rewe"), a journal entry |
| Posting | one line of a transaction: account + signed amount in one currency |
| Account | anything with a balance: bank accounts, cash, loans, positions, **categories**, equity |
| Category | an income or expense account as the UI presents it |
| Conversion account | the household's equity account that absorbs cross-currency differences; nets to zero in base units |
| Base amount | a posting's value in the household's internal unit, fixed at booking; derived and rebuildable (ADR-0006) |
| FX effect | closing value of a foreign-currency balance minus its base (historical) balance; computed in reports |
| Real value | a nominal value deflated with a price index to a reference date – "in today's money"; computed by the valuation function (ADR-0007) |
| Valuation function | the one place that converts across currency, time and purchasing power |
| Final day | a day on or before `closed_through`; its transactions are immutable, mistakes become corrections |
| Reversal / correction | the pair of transactions that cancels and replaces a booking in a final day, dated on an open day |
| Reopen | the audited exception that makes a closed range editable and recomputes everything after it |
| Guardian | the integrity job that recomputes invariants and hash chains and reports what does not add up |
| Snapshot | the stored closing balance of an account for one day; a cache |
| Fingerprint | hash used to recognise an already imported transaction |

## Next

Phase 2 adds `contract` / `insurance_policy` / `claim` (contracts), `loan_schedule` (ledger),
`scenario` and `alert` (forecast), `goal` (simulation), `notification`. Phase 3 adds
`instrument`, `price`, `lot`, `lot_transfer` (portfolio) and the `tax` tables. Each will get
its own section here when designed.
