# ADR-0007: Valuation function – currency, time and purchasing power

- **Status:** accepted
- **Date:** 2026-10-04
- **Deciders:** project maintainers
- **Related:** ADR-0004 (ledger), ADR-0005 (derived state), ADR-0006 (base amounts), `docs/design/data-model.md`

## Context and problem statement

Sjodur stores nominal amounts with their currency and a nominal base amount per posting.
Many questions a household asks are about purchasing power, not nominal figures. Has net
worth really grown over ten years? What is a goal of "100,000 € in today's money" in 2040?
Was the insurer's premium increase more than inflation? How much will a withdrawal buy in
retirement? One option is an inflation-indexed unit of account as the stored base (as
Chile's Unidad de Fomento does for contracts). The other is to keep storage nominal and
compute real values when they are asked for.

## Decision drivers

- Reconciliation with banks, statements and tax forms is nominal
- Price indices are revised and re-based retroactively
- Different questions need different deflators (HICP, national CPI, a household's own basket)
- The Monte Carlo simulation already treats inflation as a random variable

## Considered options

1. Inflation-indexed internal unit as the stored base amount (UF-style)
2. Nominal storage (ADR-0006) plus a valuation function that converts and deflates on demand
3. Both: nominal base plus a second stored "real" amount per posting

## Decision

We chose **option 2**. Stored amounts stay nominal. A single valuation function answers
every "what is this worth" question:

```text
value(amount, currency, on: date)
    → in: currency            # target currency, default the household's reporting currency
      asOf: date              # rate date for balances (closing) – flows use their own date
      basis: nominal
           | real(index, referenceDate)   # default: anchor country's HICP, reference "today"
```

- Currency conversion uses `exchange_rate` at the posting's date for flows and at `asOf`
  for balances (ADR-0006).
- Purchasing power: the real value at reference date *r* of a nominal amount from date *t* is
  `x · I(r) / I(t)`, with *I* the chosen price index. Conversion comes first, deflation second,
  with the anchor country's index – purchasing-power parity (deflating in the origin currency)
  is a different question and out of scope.
- Price indices live in `price_index` (region, index, month, value, revision); sources are the
  national statistics office of the anchor country and Eurostat, including COICOP category
  indices. Missing months carry the last value forward, flagged, until the office publishes.
- Everything real is derived. Where charts need it, `balance_snapshot` gets a `real_value`
  column under the same rule as `base_value`: materialised, never edited, rebuildable.

## What it enables

| Feature | Use of the function |
|---|---|
| F-17 reports | nominal/real toggle on every time series, net worth in today's money |
| F-63 goals | targets defined in purchasing power, translated into a nominal path |
| F-20/F-21 forecast | real view of balances; loans' real burden falling with inflation |
| F-61/F-62/F-64 simulation | results nominal and real; withdrawal strategies in real amounts |
| F-14/F-30 contracts | premium or rent increase compared with inflation of the same period |
| F-92 personal inflation rate | household's category spending shares as weights over COICOP category indices |

## Consequences

**Good**

- Nominal truth and reconciliation untouched; indices can be revised without data changes
- One function for reports, forecast and simulation, so "real" means the same everywhere
- Deflator is a parameter: HICP, national CPI or the household's own basket

**Bad / accepted trade-offs**

- A second reference dataset (`price_index`) to load and keep current, with carry-forward
  for months not yet published
- Real figures at the edge of the data (current month) shift slightly when the index arrives;
  the UI marks them as provisional
- Users must understand the toggle; the default stays nominal everywhere except where the
  question is explicitly about purchasing power (goals, retirement)

## Pros and cons of the options

### Option 1 – inflation-indexed stored unit

- Good: real comparisons are plain sums
- Bad: nominal balances drift without postings, index revisions invalidate stored data, only
  one deflator possible, bank reconciliation becomes a conversion exercise

### Option 2 – nominal storage plus valuation function

- Good: rebuildable, parametric, consistent across modules
- Bad: a lookup per value; mitigated by snapshots

### Option 3 – store both

- Good: fast real charts
- Bad: all drawbacks of option 1 for the second column, for a speed gain the snapshots
  already provide
