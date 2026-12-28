# Feature catalog and architectural decisions

Status: concept, agreed on 2026-10-03. Numbers (F-xx) are stable references for issues, ADRs
and the data model. Phases are priorities, not promises.

## Scope and non-goals

Sjodur answers three questions for a household: where does the money go, where is it heading,
and how do the investments fit in – with a Monte Carlo simulation on top that turns "heading"
into probabilities.

Non-goals, deliberately: no payment initiation, no investment or tax advice (only calculation
models with stated assumptions), no banking licence of our own, no ads, no selling of data.

## Decisions that shape the data model

| Decision | Consequence |
|---|---|
| **Household is the root.** Every entity belongs to a household; users are members with a role (owner, member, viewer). | Tenant boundary for every query, for sharing, and for the mobile app. Private accounts are household accounts with restricted visibility. |
| **Double-entry ledger, invisible in the UI.** A transaction consists of postings that sum to zero per currency. An expense debits a category account and credits the bank account. A transfer touches two asset accounts. A stock purchase moves cash to a position plus a fee. | One structure for splits, transfers, fees, taxes, multi-currency and investments. Net worth, balances and category totals are sums over postings. The UI shows "47,90 € at Rewe from Giro, category Groceries" – never the postings. |
| **Derived, with daily balance snapshots.** Balances, positions, budget states and forecasts are computed from postings. A nightly job stores one balance per account and day (`balance_snapshot`), the current day is computed live. | Fast history charts and net-worth timelines; the snapshot is a cache that can always be rebuilt from postings. Corrections to the past invalidate snapshots from that date on. |
| **Base amounts and a valuation function.** Every posting carries a nominal base amount in a hidden internal unit anchored once per household (ADR-0006); purchasing-power and currency views are computed by one valuation function over price indices and rates (ADR-0007). | Aggregates are sums; "real" means the same thing in reports, forecast and simulation; indices and rates can be corrected without touching the ledger. |
| **Immutable past, corrections instead of edits.** Days close after a lag; closed transactions cannot change – mistakes become reversal and correction bookings. Reopening is an audited exception; a guardian job verifies hash chains and invariants; retention reduces old data to balances and monthly summaries (ADR-0008, ADR-0009). | Every past balance stays reproducible; tampering – even directly in the database – is detected; storage stays bounded by the household's own rule. |
| Amounts are `numeric(19,4)` plus ISO-4217 currency; booking and value dates are dates without time zone; audit timestamps are UTC; ids are UUIDv7; nothing is deleted, only archived. | Precision, portability, reproducible exports, restorable mistakes. |

## Modules

```text
household     users, members, roles, settings, data export
ledger        accounts, postings, categories, rules, budgets, recurring entries, import
contracts     contracts, subscriptions, insurance policies, documents, reminders
forecast      deterministic projection, scenarios, alerts
portfolio     instruments, prices, trades, lots, performance, costs
simulation    assumptions, Monte Carlo runs, goals, retirement planning
tax           jurisdictions, tax profile, computations, previews, tax-return import
banking       bank connections, synchronisation, matching
notifications channels and triggers
reporting     reports, dashboards, monthly summary
```

Modules talk through application events (`TransactionBooked`, `TradeRecorded`, `PriceUpdated`,
`ContractRenewed`, …) and own their tables; Spring Modulith enforces the boundaries.
`simulation` and `banking` are the modules most likely to become separate services one day.

## Feature catalog

### Household (`household`)

| Nr. | Feature | Phase |
|---|---|---|
| F-12 | Household with several users, roles owner/member/viewer, shared and private accounts | 1 |
| F-13 | Data ownership: CSV/JSON export per table, complete archive export, import from YNAB, Finanzguru, Portfolio Performance | 1 |
| F-91 | Privacy mode (amounts blurred) and a demo household with generated data | 1 |
| F-19 | Audit log: who changed what when; restore of archived transactions | 2 |
| F-94 | Day close with configurable lag, reversal/correction bookings, audited reopen, opening-balance bookings (ADR-0009) | 1 |
| F-95 | Ledger guardian: nightly integrity check with hash chains, findings block the close and notify owners | 2 |
| F-96 | Retention policy per household (default 10 years, configurable up to unlimited): export, monthly summaries, removal of old postings | 3 |

### Budget book (`ledger`)

| Nr. | Feature | Phase |
|---|---|---|
| F-01 | Accounts with types: checking, savings, cash, credit card, loan, brokerage, crypto; type drives behaviour and balance sign | 1 |
| F-02 | Transactions with booking and value date, counterparty, reference, tags, splits across categories | 1 |
| F-03 | Transfers between accounts as one transaction with two postings, never counted as income or expense | 1 |
| F-04 | Category tree (two levels), income and expense trees, archivable | 1 |
| F-05 | Recurring entries with schedules; generate planned transactions and reconcile them with imported ones | 1 |
| F-06 | File import: CSV with per-bank mapping profiles, CAMT.053, MT940; duplicate detection by fingerprint (date, amount, counterparty, reference, end-to-end id) | 1 |
| F-07 | Multi-currency: every amount carries its currency, foreign-currency accounts, historical rates for household-currency views | 1 |
| F-10 | Budgets per category and month with carry-over; on-track indicator | 1 |
| F-11 | Rules for automatic categorisation (counterparty, IBAN, text patterns), learning from corrections | 1 |
| F-15 | Loans with amortisation schedule (annuity, extra repayments), interest and principal as postings | 2 |
| F-18 | Receipts and documents attached to transactions (S3-compatible storage), OCR later | 3 |

### Contracts and insurance (`contracts`)

| Nr. | Feature | Phase |
|---|---|---|
| F-14 | Contracts and subscriptions: detected from recurring entries or created manually; term, notice period, auto-renewal, cost and cadence, documents | 2 |
| F-30 | Insurance policies as contracts with policy data: insurer, policy number, kind (liability, household, car, disability, life, health, legal …), premium and cadence, coverage sums, deductibles, insured persons and objects | 2 |
| F-31 | Reminders: notice deadlines, premium changes, expiring terms; price-change detection from the linked recurring entry | 2 |
| F-32 | Claims: record a claim against a policy with status and payouts (as postings) | 3 |
| F-33 | Coverage overview: which typical risks are covered, which policies overlap – as information, not advice | 3 |
| F-34 | Links to assets: car policy ↔ car, household policy ↔ home; feeds net worth and the forecast | 3 |

### Forecast (`forecast`)

| Nr. | Feature | Phase |
|---|---|---|
| F-20 | Deterministic projection of account balances from recurring entries, contracts, loans and category averages, 12–24 months | 2 |
| F-21 | Scenarios as non-destructive overlays ("rent +200", "salary from May", "car in August"), comparable side by side | 2 |
| F-22 | Alerts: balance below threshold on date X, budget heading over, contract about to renew | 2 |

### Investments (`portfolio`)

| Nr. | Feature | Phase |
|---|---|---|
| F-40 | Instruments (ISIN, WKN, ticker), price sources with history, manual prices | 3 |
| F-41 | Trades as events – buy, sell, dividend, interest, fee, tax, withholding tax, split, transfer in/out; positions and lots derived, never edited | 3 |
| F-42 | Savings plans as recurring trades | 3 |
| F-43 | Performance: time-weighted and money-weighted return (XIRR), benchmark comparison, allocation by asset class, region, currency | 3 |
| F-44 | Net worth timeline across all account types including liabilities | 3 |
| F-46 | **Costs without a tax module**: broker and bank fees per trade and per account (custody, FX), spreads, and the instrument's TER; cost report per year and per instrument; TER lowers expected return in the simulation | 3 |
| F-47 | **Withholding tax** on dividends as its own posting, with the creditable and the lost part per source country | 3 |
| F-48 | **Tax lots** (FIFO per account) kept independently of any tax module – required for cost basis, realised gains and sell previews | 3 |
| F-45 | Rebalancing suggestions against a target allocation, dividend calendar | 4 |

### Simulation (`simulation`)

| Nr. | Feature | Phase |
|---|---|---|
| F-60 | Assumption model: expected return, volatility and correlations per asset class, inflation, volatility of variable income and expenses estimated from the household's history; shipped defaults with sources, versioned | 4 |
| F-61 | Simulation run: horizon up to 40 years, 10,000 paths, start state from current net worth plus forecast entries, savings plans, loans, contracts and scenarios. Geometric Brownian motion by default, bootstrap from historical returns as alternative. Costs (F-46) and taxes (F-65, if enabled) applied per path. Reproducible by seed, parameters snapshotted on the run. Asynchronous job with progress and per-household limits | 4 |
| F-62 | Evaluation: fan chart of percentiles (P5/P25/P50/P75/P95), probability of reaching a goal by a date, probability of running out of money, sensitivity ("+100 €/month changes the median by …"), comparison of runs | 4 |
| F-63 | Savings goals with target amount and date linked to accounts, optionally defined in purchasing power ("100,000 € in today's money"); the forecast says how much is missing, the simulation how likely it is | 2 (goal) / 4 (probability) |
| F-64 | Retirement planning: withdrawal strategies (fixed rate, percentage rule, guardrails) defined in real amounts, statutory pension as income from a date, life expectancy as horizon; results nominal and real | 4 |

### Tax (`tax`)

Optional module, Germany first, built for other jurisdictions from the start.

| Nr. | Feature | Phase |
|---|---|---|
| F-65 | Tax profile per household (jurisdiction, year, church tax, joint assessment, allowances such as the saver's allowance and its distribution across banks) | 3 |
| F-66 | Jurisdiction rule sets as versioned data per country and year (rates, allowances, partial exemptions, advance lump sum, loss offsetting rules) – `de/2026.yml`, `at/…`, `ch/…` | 3 |
| F-67 | Tax computation for capital income from ledger and portfolio events: realised gains by FIFO, dividends, interest, withholding tax credit, advance lump sum (Vorabpauschale), loss pots. Result as line items mapped to the jurisdiction's form (Germany: Anlage KAP / KAP-INV) | 3 |
| F-68 | **Year-end projection**: current year's tax so far plus planned trades, savings plans and distributions; shows remaining allowance | 3 |
| F-69 | **Sell preview**: "if I sell X now" – FIFO lots affected, gain, tax, net proceeds; also for the simulation's withdrawal phase | 3 |
| F-70 | **Tax-return import**: past years as structured records (per-jurisdiction schema); sources: broker annual tax certificates (PDF/CSV), manual entry of the assessment's key figures, ELSTER XML where available; used for loss carry-forwards and allowance history | 4 |
| F-71 | Austria (KESt, withholding on domestic custody) and Switzerland (no private capital gains tax, wealth tax by canton, 35 % Verrechnungssteuer) as the first additional rule sets – chosen because they exercise concepts Germany does not have | 5 |

Design: the engine is generic – events in, line items out; everything country-specific is data
(rule sets) plus one small strategy class per jurisdiction that maps ledger events to taxable
events. The portfolio module works fully without `tax`: lots, costs, withholding tax and
performance never depend on it.

### Banking (`banking`)

The access route is a legal question before it is a technical one; see "Bank access routes".

| Nr. | Feature | Phase |
|---|---|---|
| F-82 | File import remains the universal fallback (F-06) | 1 |
| F-83 | **Broker statement import**: parse PDF/CSV trade confirmations, dividend notes and annual tax certificates from brokers (extractor per broker, community-extendable) | 3 |
| F-81 | Aggregator with the operator's or user's own API key (GoCardless Bank Account Data, finAPI, Tink, Salt Edge, Enable Banking): connector, consent lifecycle, synchronisation, matching | 5 |
| F-80 | FinTS/HBCI for German banks with the user's own credentials and TAN procedures (no licence needed) | 5 |
| F-84 | Bank-specific official customer APIs as plug-in connectors where they exist (for example comdirect REST API) | 5 |
| F-85 | EBICS for business accounts and Swiss banks | later |

Common model: `BankConnection` (provider, encrypted credentials, consent expiry, status),
`ExternalAccount` ↔ ledger account link, `SyncRun` with results, pending versus booked
transactions, duplicate matching against existing postings, full audit trail of every access.

### Notifications and reporting

| Nr. | Feature | Phase |
|---|---|---|
| F-16 | Notifications by e-mail; web push and mobile later; triggers from forecast, budgets, contracts, simulation jobs | 2 |
| F-17 | Reports: monthly close, Sankey income → categories, year-over-year, cost report, optional monthly e-mail | 2 |
| F-93 | Nominal/real toggle on every time series and report; net worth and spending "in today's money" (ADR-0007) | 2 |
| F-92 | Personal inflation rate: the household's category spending shares as weights over official category price indices, compared with the headline rate | 3 |
| F-90 | Public API with personal access tokens, webhooks | 3 |

## Bank access routes

| Route | Who can use it | Coverage | Trade-off |
|---|---|---|---|
| File import (F-82) | everyone | every bank that offers CSV/CAMT downloads | manual, but complete and private |
| Broker statements (F-83) | everyone | brokers with parsable documents | best data quality for trades (fees, taxes per confirmation) |
| Aggregator, own key (F-81) | operators or users with a business registration – aggregators onboard companies, not private individuals | Europe-wide through PSD2 | a third party sees the data; consent renewal every 90–180 days |
| FinTS/HBCI (F-80) | every private user, no licence | German banks | TAN handling, no international reach |
| Bank customer APIs (F-84) | customers of those banks | few banks | official and stable where offered |
| EBICS (F-85) | business accounts, Swiss banks | corporate banking | setup effort, rarely private accounts |

Consequence: a private self-hoster realistically uses F-82/F-83 plus F-80; a hosted operator
adds F-81. The connector interface must therefore allow several routes per household at once.

## Phases

1. Budget book core, budgets, rules, household, export, privacy mode – the daily tool
2. Forecast, scenarios, alerts, goals, contracts and insurance, loans, notifications, reports, audit
3. Investments with lots, costs, withholding tax; broker statement import; tax module Germany with projection and sell preview; public API
4. Monte Carlo (assumptions, runs, evaluation), retirement planning, tax-return import
5. Multibanking (aggregator, FinTS, bank APIs); Austria and Switzerland rule sets; mobile app

## Decided (formerly open questions, 2026-10-03)

- **Currencies.** Every amount is stored with its own currency; the household currency is a
  reporting choice and can be changed at any time (views convert with historical rates).
  Each account has a default currency for new entries, but postings can carry another
  currency – a credit card billed in EUR can hold a purchase made in USD. Cross-currency
  transactions balance through a conversion (trading) account, see ADR-0004.
- **Tax lots across depot transfers** are modelled as an explicit lot-transfer event that
  carries the acquisition data to the receiving account (ADR-0004, portfolio phase).
- **Aggregator (F-81):** none selected yet; the connector interface is designed so the choice
  can be made per installation later.
- **Insurance kinds (F-30), first catalog:** private liability (PHV), household contents (HR),
  legal expenses (RSV), occupational disability (BU), term life (RLV). Further kinds (car, accident,
  supplementary health, building) are added as data, not code.
