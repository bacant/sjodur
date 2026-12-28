# ADR-0005: Derived state with daily balance snapshots

- **Status:** accepted
- **Date:** 2026-10-03
- **Deciders:** project maintainers
- **Related:** ADR-0004, `docs/design/data-model.md`

## Context and problem statement

With a posting-based ledger (ADR-0004), balances, positions, budget states and net worth
are sums over postings. Summing from the beginning of time for every chart is too slow once
a household has years of data, while storing balances as editable facts reintroduces the
inconsistencies the ledger was chosen to avoid.

## Decision

Postings and events are the only truth. Everything else is derived and can be cached:

- A nightly job writes one row per account, currency and day into `balance_snapshot`
  (closing balance of that day). For securities accounts the snapshot also stores the quantity.
- Any balance for a date is the snapshot of the previous day plus that day's postings;
  "today" is always computed live.
- A posting with a booking date in the past invalidates the snapshots of its account from
  that date onward; the job rebuilds them. Snapshots are therefore a cache that can be
  dropped and regenerated at any time (`rebuild-snapshots` maintenance command).
- Other derived views – budget states, category totals, positions, forecasts – are computed
  on demand from postings and snapshots. If one of them becomes expensive, it gets its own
  snapshot table following the same rule: rebuildable, never edited.

Corrections never modify history silently. Editing a booked transaction archives the old
version and writes the new one with an audit record (who, when, what changed), so the
derived values of any past date can be explained.

## Consequences

**Good**

- Charts and net-worth timelines read one row per day instead of summing years
- The simulation's start state is a sum of yesterday's snapshots plus today's postings
- Correctness survives bugs: dropping the cache cannot lose data

**Bad / accepted trade-offs**

- A nightly job to run and monitor, plus invalidation logic that must be tested with
  backdated and archived transactions
- Reports for the current day are slower than for past days (live sum) – negligible at
  household scale

## More information

- Event sourcing literature on projections and rebuilds; we apply the idea without an event
  store, because postings already are the events
