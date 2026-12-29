# ADR-0006: Base amounts in an internal unit

- **Status:** accepted
- **Date:** 2026-10-04
- **Deciders:** project maintainers
- **Related:** ADR-0004 (ledger), ADR-0005 (derived state), `docs/design/data-model.md`

## Context and problem statement

ADR-0004 stores every posting in its own currency and balances transactions per currency.
Storing it this way keeps the data honest, but every aggregate across currencies – a budget, a month's
expenses, net worth, a forecast – needs a rate lookup per posting. ADR-0004 rejected storing
amounts in the *household* currency because that currency can change. What it did not
consider is a unit that never changes.

## Decision

Every posting additionally carries a **base amount** in an internal unit that the user never
sees. The unit is abstract (`base`), fixed per household at creation, and pegged to an anchor
currency only so that rates exist (default anchor: the reporting currency at creation, usually
EUR). The anchor never changes; the reporting currency still can.

Rules:

1. `posting.base_amount = round(amount × base_rate, 6)`, with `base_rate` the rate of the
   posting's currency to the anchor on the booking date (`exchange_rate`), or the rate the user
   or the bank statement supplied (card purchases, conversions). The rate is stored on the
   posting for audit and rebuilds.
2. Within a transaction, base amounts sum to **exactly zero**: all postings of a cross-currency
   transaction use the same rate set, and any rounding remainder is assigned to the
   conversion posting. Single-currency transactions use one rate, so they balance by definition.
3. Base amounts are **historical**: they record the value at the time of the transaction and
   are never revalued. Foreign-currency balances are revalued in reporting, not in the ledger
   (see "FX effects" below).
4. Base amounts are **derived data**, materialised for speed. All inputs (amount, currency,
   rate) are stored, so a maintenance command can rebuild them – after a rate correction, or
   even to re-anchor a household to another currency (a remeasurement, run once, audited).

The rules follow the accounting distinction between a *functional* currency (measurement, fixed) and a
*presentation* currency (reporting, free). The functional currency is hidden behind an
abstract unit, so that no screen, export or API ever confuses it with a real account currency.

## What becomes simpler

| Question | Before | Now |
|---|---|---|
| Spent on groceries in March | sum per currency, convert each | `sum(base_amount)` |
| Budget on track? | convert every posting | compare base sums |
| Net worth at historical cost | per-currency sums × rates | `sum(base_amount)` over asset − liability accounts |
| Daily balance snapshots | per currency | per currency **and** in base |
| Simulation start state | convert balances | base balances, one unit for the whole model |
| Reporting currency change | nothing to recompute | still nothing: base → reporting is one rate per day |

## FX effects (resolves the first open point of ADR-0004)

Because base amounts are historical, a foreign-currency account's base balance is its cost;
its value today is `currency balance × closing rate`. The difference is the **FX effect**,
computed in reporting, never posted:

- Net worth shows assets at closing value and lists "currency effect" as the gap to historical
  cost. This effect is unrealised while the money sits there and realised when it is converted back (the
  base balance of an emptied foreign account is exactly the realised gain or loss).
- Monthly reports get one line "Währungseffekte" per period: change of closing value minus
  change of base balance.
- The conversion account itself stays invisible. In base units it always nets to zero per
  transaction; it exists so that each real currency balances, nothing else. Power users can
  see it in the ledger view.
- The tax module can derive currency lots (FIFO) from the same postings when a jurisdiction
  taxes FX gains; nothing has to be booked ahead of time.

## Rates (resolves the second open point)

- `exchange_rate(day, base, quote, rate, source)` holds daily reference rates: ECB reference
  rates (EUR-based, free, business days) as the primary source; other anchors cross through
  EUR; crypto and exotic currencies from a pluggable second source or manual entry.
- Missing days (weekends, holidays) carry the last available rate forward, flagged
  `carried=true`; a manual rate on a transaction always wins and is stored on the posting.
- Reporting at a date uses the closing rate of that date for balances (net worth,
  snapshots' `base_value`) and the historical rate for flows (already in `base_amount`).
- `balance_snapshot` gains `base_value` (closing value in base) next to `balance` per
  currency; both are rebuildable.

## Consequences

**Good**

- Aggregates, budgets, forecast and simulation work on one number per posting
- Reporting currency remains a free choice; changing it costs one rate lookup per day
- FX effects become explainable: cost versus value, per account and per period

**Bad / accepted trade-offs**

- A rate is needed for every posting at booking time; the fallback chain (statement rate →
  daily rate → carried rate → manual) must be visible when it carries, so users can correct it
- Rebuilds after rate corrections touch many rows; they run as a job with an audit record
- Two numbers per posting invite misuse; the API exposes `base_amount` only to reporting
  and never in user-facing exports – exports carry amount and currency

## Note on ADR-0004

Option 3 of ADR-0004 (storing a base-currency amount) was rejected because the household
currency changes. This decision keeps that reasoning intact: the base is anchored once and
hidden, the reporting currency stays variable, and the base amounts are rebuildable from the
stored originals. ADR-0004's invariants are unchanged; this ADR adds a derived column and
one more invariant (base sums to zero per transaction).
