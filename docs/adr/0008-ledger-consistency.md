# ADR-0008: Ledger consistency – local transactions, not 2PC or sagas

- **Status:** accepted
- **Date:** 2026-10-04
- **Deciders:** project maintainers
- **Related:** ADR-0004, ADR-0005, ADR-0009 (lifecycle), ADR-0002 (modular monolith)

## Context and problem statement

Every ledger write touches several rows that must agree with each other: a transaction with
its postings, the invalidation of balance snapshots, an audit record, and an event for other
modules (forecast, budgets, contracts). The state must never be observable half-written –
not by users, not by jobs, not after a crash. The question was whether this needs a
distributed protocol such as two-phase commit or the saga pattern.

## Decision drivers

- Correctness of money records over everything else
- One PostgreSQL database behind a modular monolith (ADR-0002) – today
- Possible extraction of modules into services later, without rewriting the ledger
- Household scale: tens of writes per second at most, not thousands

## Considered options

1. Two-phase commit (XA) across resources
2. Sagas with compensating actions
3. One local ACID transaction per write, transactional outbox for events, compensation by
   reversal postings if services are ever split

## Decision

**Option 3.** Neither 2PC nor sagas are needed, because there is nothing to distribute: the
ledger, its snapshots, the audit log and the outbox live in one database.

Every ledger write is **one database transaction** that

1. inserts the transaction and its postings,
2. verifies the invariants – at least two postings, zero sum per currency, zero sum in base
   units – through deferred constraint triggers that fire at commit,
3. marks the affected accounts' snapshots invalid from the booking date (`snapshot_invalid_from`),
4. writes the audit record,
5. writes the domain event (`TransactionBooked`, `TransactionReversed`, …) into the outbox.

All or nothing. Consumers of the outbox (snapshot rebuild, forecast invalidation, budget
checks, notifications) run afterwards; they are derived views (ADR-0005) and can lag by
seconds, while the ledger itself is consistent at every instant. "Today's" balance is always
computed live from postings, so even the lag is invisible where it would matter.

Concurrency: ledger mutations of a household take a transaction-scoped advisory lock on the
household (`pg_advisory_xact_lock(hash(household_id))`). Writes to one household are therefore
serialised – cheap at household scale, and it removes every race between imports, recurring
bookings, period close and user edits without optimistic-locking retries. Reads never lock.
`transaction.version` still exists for the UI's lost-update detection.

Idempotency: imports, bank synchronisation and the public API carry an idempotency key
(fingerprint or client token); replaying a request cannot book twice.

Events: Spring Modulith's event publication registry is the outbox – the event row commits
with the write, delivery retries until acknowledged, and nothing is published for a
rolled-back transaction.

If a module ever becomes a separate service, the ledger stays where it is and keeps its
guarantee. Cross-service workflows then use sagas whose compensation is exactly what the
ledger already offers: a reversal transaction (ADR-0009). 2PC/XA is excluded: it makes the
slowest participant everyone's problem and recovers badly after crashes.

## Consequences

**Good**

- Correctness by construction: invalid or partial ledger states cannot be committed
- No distributed protocol to operate or reason about
- Events are exactly-once in effect: either the write and its event exist, or neither

**Bad / accepted trade-offs**

- Writes per household are serialised; a large import blocks a user's manual booking for
  its duration (seconds) – imports therefore commit in batches of a few hundred transactions
- Derived views lag by the outbox delivery time; the UI shows "updating…" on snapshot-backed
  charts until the rebuild event is processed
- The advisory lock is a PostgreSQL feature; a different database would need an equivalent
