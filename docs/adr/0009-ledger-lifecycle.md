# ADR-0009: Ledger lifecycle – day close, corrections, guardian, retention

- **Status:** accepted
- **Date:** 2026-10-04
- **Deciders:** project maintainers
- **Related:** ADR-0004, ADR-0005, ADR-0008, `docs/design/data-model.md`

## Context and problem statement

A ledger that can be edited at will cannot be trusted: a balance shown in March can silently
change in May. Accounting answers this with period closes and correcting entries. At the same
time a household app must stay forgiving – a wrongly generated standing-order series should
be fixable without a trail of twenty reversals – and it must not keep every receipt forever.

## Decision

### 1. Day close makes the past immutable

- The nightly job writes balance snapshots (ADR-0005). A day becomes **final** once it is
  older than the household's close lag (`close_lag_days`, default 3, so late bank bookings
  can still land); `ledger_close.closed_through` records the last final day. Younger days are
  provisional and can be rebuilt freely.
- Transactions and postings with a booking date on or before `closed_through` are
  **immutable**: database triggers reject `UPDATE` and `DELETE` on them, and the application
  does not offer edit controls. The application role has no `DELETE` privilege on ledger
  tables at all; archiving is a status.

### 2. Corrections are new transactions

The standard path for anything in a closed day is a **reversal**: a transaction of kind
`REVERSAL` with mirrored postings, dated on the first open day, linked by `reversal_of_id`,
followed by a new booking linked by `correction_of_id`. The original keeps status `REVERSED`;
the UI shows the corrected result and folds the pair into one line ("corrected on 5 Oct").
Balances of closed days never change; the correction appears where it was made.

### 3. Reopening is the exception, and it is loud

For cases where reversals would be absurd (a standing order that generated twelve wrong
entries, an import run with a shifted column), an `OWNER` can **reopen** from a date with a
mandatory reason. Reopening

- writes an audit record (`LEDGER_REOPENED`, actor, reason, from-date),
- moves `closed_through` back to the day before the from-date,
- lets the exceptional change happen (archive or edit) under a session flag the triggers
  honour (`SET LOCAL sjodur.reopen = '<audit id>'`),
- invalidates every snapshot from the from-date and recomputes them, including the hash
  chain (below), and
- closes again automatically with the next run.

Every reopen is visible in the household's audit view and counted as a metric.

### 4. Opening balances are transactions too

Creating an account with a balance books a transaction of kind `OPENING` on `opened_on`:
the account against the household's equity account *Opening balances*. Imports from other
tools start the same way. An opening balance in a closed day is corrected like anything else.

### 5. The guardian

An integrity checker (`ledger-guardian`, nightly plus on demand) detects what triggers and
privileges cannot – changes made directly in the database or a bug in the application:

- **Hash chain.** Each final snapshot stores `day_hash` (over the ordered posting ids, amounts
  and currencies of that account and day) and `chain_hash = H(previous.chain_hash ‖ day_hash ‖
  balance)`. The guardian recomputes both from postings and compares. A deleted or altered
  posting in a closed day breaks the chain at that day and every day after.
- **Invariants.** Zero sums per currency and in base units for every transaction, at least two
  postings, no posting on an archived account after its `closed_on`.
- **Snapshots versus postings.** Provisional snapshots are recomputed and compared; final ones are
  covered by the chain.
- **Boundaries.** The retention boundary (below) and reopen audit records match the chain.

A finding blocks the next close, raises an `IntegrityViolation` notification to owners and
operators (e-mail digest, log at ERROR with the account and day), and is kept in
`integrity_finding` until acknowledged. The guardian never repairs silently.

### 6. Retention

Each household has a retention policy, default **10 years, configurable** (including
"unlimited"). For days older than `today − retention`, a monthly job

1. verifies the chain for the range,
2. writes `archive_summary` rows: per account and month, opening and closing balance,
   turnover per currency and in base units, and per category the monthly totals – enough for
   long-range charts and reports,
3. offers (default: requires) an export of the affected transactions as a downloadable
   archive before anything is removed,
4. physically deletes the transactions and postings of the range with a dedicated database
   role and keeps the final snapshots and their chain hashes. It records `archive_boundary`
   with the chain hash at the boundary, so the retained chain still verifies,
5. writes an audit record with counts and the export's hash.

Attachments and audit records have their own retention settings (defaults: attachments
follow the ledger; audit records are kept as long as the ledger plus one year).

## Consequences

**Good**

- Any balance of a closed day is reproducible forever, and tampering is detectable
- Corrections leave a readable trail without burdening everyday use
- The exceptional path exists, is audited, and recomputes everything it touches
- Old data shrinks to balances and monthly summaries, by the household's own rule

**Bad / accepted trade-offs**

- Three jobs to run and watch: close, guardian, retention
- Users must learn that closed-day mistakes become corrections, not edits; the UI explains
  it the first time
- The chain adds a hash per account and day; negligible in storage, but the rebuild after a
  reopen touches every later day of the affected accounts
- Retention destroys detail on purpose; the mandatory export and the summaries are the
  safety net, and the setting defaults to the long side
