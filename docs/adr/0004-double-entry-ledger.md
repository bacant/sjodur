# ADR-0004: Double-entry ledger with postings, invisible in the UI

- **Status:** accepted
- **Date:** 2026-10-03
- **Deciders:** project maintainers
- **Related:** `docs/design/features.md`, `docs/design/data-model.md`, ADR-0005, ADR-0006 (base amounts)

## Context and problem statement

Sjodur has to record ordinary household expenses, transfers between accounts, split
purchases, loans, foreign-currency card payments, and – later – securities trades with fees,
taxes and withholding tax, all for a household whose reporting currency can change.
Household apps usually store single entries with a category and treat transfers, splits and
investments as special cases. Each special case is another code path that must agree with
all the others about what a balance is.

## Decision drivers

- One structure for all money movements, so balances, budgets, net worth and tax lots are
  sums rather than rules
- Correctness by construction: a transaction that does not balance cannot be saved
- Multi-currency without a privileged base currency in the data
- A user interface that never exposes debits, credits or postings

## Considered options

1. Single-entry transactions with a category and paired transfers
2. Double-entry ledger: transactions consist of postings that sum to zero per currency,
   with conversion (trading) accounts for cross-currency movements
3. Double-entry with a base-currency amount stored on every posting

## Decision

We chose **option 2**: a transaction is a journal entry made of two or more postings. Each
posting references an account and carries an amount in one currency, and **per currency the
postings of a transaction sum to zero**. Categories are income and expense accounts;
cross-currency transactions balance through a conversion account per household (the
"trading account" method known from GnuCash and Beancount).

Account classes: `ASSET`, `LIABILITY`, `EQUITY`, `INCOME`, `EXPENSE`. Asset and liability
accounts have a default currency; income, expense and equity accounts are currency-agnostic
and accumulate per currency. Net worth = assets − liabilities, converted at the reporting
date; income and expense totals per period are sums over the respective accounts.

### Examples

| Case | Postings |
|---|---|
| Groceries 47.90 € paid from Giro | Giro −47.90 EUR · Expense:Groceries +47.90 EUR |
| Split: 60 € at the drugstore, 40 groceries / 20 household | Giro −60.00 EUR · Expense:Groceries +40.00 EUR · Expense:Household +20.00 EUR |
| Transfer 500 € Giro → savings | Giro −500.00 EUR · Savings +500.00 EUR |
| Card purchase 49.99 USD, billed 45.10 € on a EUR card | Card −45.10 EUR · Expense:Travel +45.10 EUR (posting attribute: original 49.99 USD, rate) |
| Transfer 100 € to a USD account at 1.08 | Giro −100.00 EUR · Conversion +100.00 EUR · Conversion −108.00 USD · USD account +108.00 USD |
| Buy 10 shares at 95 € plus 4.90 € fee (portfolio phase) | Settlement −954.90 EUR · Position:ACME +950.00 EUR (10 units) · Expense:Fees +4.90 EUR |
| Dividend 20 USD, 3 USD withholding tax (portfolio phase) | Income:Dividends −20.00 USD · Expense:WithholdingTax +3.00 USD · Settlement +17.00 USD |

Securities positions are asset accounts whose postings also carry a quantity; tax lots are
derived from them (FIFO per account). A depot transfer is a `lot_transfer` event that moves
units with their acquisition date and cost to the receiving account, so the lot history
survives the move.

### What the user sees

The UI speaks in the household's words: an expense has an account, a category and an amount;
a transfer has a source and a target; a split has lines. The application layer translates
these shapes into postings and back. Postings appear nowhere in the UI except an optional
"ledger view" for power users and the audit log.

### Invariants enforced in the database and the domain

1. A transaction has at least two postings.
2. For each currency, the sum of a transaction's postings is zero (checked by a deferred
   constraint trigger and by the domain model).
3. A posting on an asset or liability account uses that account's currency unless the
   account is flagged multi-currency (credit cards, brokerage settlement accounts).
4. Transactions are never deleted; corrections create a reversal plus a new transaction,
   or an archived original with an audit record (ADR-0005).

## Consequences

**Good**

- Balances, budgets, net worth, category reports, performance and tax computations are all
  the same operation: sum postings, filter by account and date
- Splits, transfers, fees, taxes, multi-currency and investments need no special cases
- A broken transaction cannot exist; imports and bank synchronisation inherit the guarantee
- The household currency is a view, not stored truth – changing it is a reporting setting

**Bad / accepted trade-offs**

- Every write goes through a translation layer; a plain "expense" is three rows, not one
- Developers must learn the model; the glossary in `docs/design/data-model.md` and the examples
  above are mandatory reading for ledger work
- Conversion accounts accumulate FX differences that must be presented sensibly – resolved
  in ADR-0006 (FX effects are computed from base amounts, the conversion account stays hidden)

## Pros and cons of the options

### Option 1 – single entry

- Good: simplest tables, matches how users think
- Bad: transfers, splits, fees, FX and investments each become special logic; net worth and
  tax lots need parallel structures; consistency is a matter of discipline

### Option 2 – double entry with conversion accounts

- Good: one structure, correctness by construction, currency-neutral storage
- Bad: translation layer, learning curve, conversion accounts to present

### Option 3 – double entry with a stored base-currency amount

- Good: reports need no rate lookups
- Bad: the base amount becomes stale when the household currency changes or rates are
  corrected; rebuilds touch every posting – contradicts "values are stored with their currency"
- Revisited in ADR-0006: with an *immutable, hidden* anchor the staleness argument falls away,
  and base amounts are added as rebuildable derived data on top of this decision

## More information

- Beancount's documentation on balancing and conversions
- GnuCash "trading accounts"
- Martin Fowler, *Accounting Patterns* (Account, Entry, Transaction)
