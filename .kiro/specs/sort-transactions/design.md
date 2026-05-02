# Design Document — Sort Transactions

## Overview

The Sort Transactions feature adds a client-side sort control to the Expense & Budget Visualizer's transaction history section. Users can reorder the visible transaction list by amount (ascending or descending) or by category name (A–Z or Z–A), or return to the original insertion order at any time.

Sorting is a **view-only operation**: it never modifies `state.transactions`, never writes to localStorage, and never affects the chart or balance calculations. The sort preference is session-only and resets to "default" on every page load.

All changes are confined to three existing files:
- `index.html` — sort control markup
- `css/style.css` — sort control styles
- `js/app.js` — Sorter logic, state extension, and controller wiring

No new files are introduced.

---

## Architecture

The feature follows the existing MVC pattern already established in `js/app.js`:

```
State ──► Model (sortTransactions) ──► View (renderTransactionList)
                                              ▲
Controller (handleSortChange) ───────────────┘
```

- **State**: `state.activeSort` tracks the current sort key (default: `"default"`).
- **Model**: `sortTransactions(transactions, sortKey)` is a pure function that returns a sorted copy.
- **View**: `renderTransactionList` reads `state.activeSort`, calls `sortTransactions`, and renders the result.
- **Controller**: `handleSortChange(event)` updates `state.activeSort` and calls `renderTransactionList`.

Because `handleAddTransaction` and `handleDeleteTransaction` already call `renderTransactionList(state.transactions)`, and `renderTransactionList` will now internally apply the active sort, both operations automatically re-apply the current sort with no additional changes to those handlers.

```mermaid
sequenceDiagram
    participant User
    participant SortControl
    participant handleSortChange
    participant state
    participant sortTransactions
    participant renderTransactionList

    User->>SortControl: selects "Amount: Low to High"
    SortControl->>handleSortChange: change event
    handleSortChange->>state: state.activeSort = "amount-asc"
    handleSortChange->>renderTransactionList: renderTransactionList(state.transactions)
    renderTransactionList->>sortTransactions: sortTransactions(state.transactions, "amount-asc")
    sortTransactions-->>renderTransactionList: sorted copy (state.transactions unchanged)
    renderTransactionList-->>User: DOM updated with sorted list
```

---

## Components and Interfaces

### HTML — Sort Control Markup

A `<label>` + `<select>` pair is inserted inside `#history-section`, immediately before `#transaction-list`:

```html
<section id="history-section">
  <div id="sort-control-wrapper">
    <label for="sort-control">Sort by:</label>
    <select id="sort-control">
      <option value="default">Default (insertion order)</option>
      <option value="amount-asc">Amount: Low to High</option>
      <option value="amount-desc">Amount: High to Low</option>
      <option value="category-asc">Category: A–Z</option>
      <option value="category-desc">Category: Z–A</option>
    </select>
  </div>
  <ul id="transaction-list"></ul>
</section>
```

The wrapper `div` allows the label and select to be styled as a flex row without affecting the list layout.

### JavaScript — Sorter (Pure Function)

```js
/**
 * Returns a sorted copy of the transactions array. Never mutates the input.
 *
 * @param {Transaction[]} transactions
 * @param {"default"|"amount-asc"|"amount-desc"|"category-asc"|"category-desc"} sortKey
 * @returns {Transaction[]}
 */
function sortTransactions(transactions, sortKey) { ... }
```

Sort keys and their comparators:

| `sortKey`        | Primary key   | Direction  | Tie-break         |
|------------------|---------------|------------|-------------------|
| `"default"`      | —             | —          | original index    |
| `"amount-asc"`   | `amount`      | ascending  | original index    |
| `"amount-desc"`  | `amount`      | descending | original index    |
| `"category-asc"` | `category`    | A → Z      | original index    |
| `"category-desc"`| `category`    | Z → A      | original index    |

Stability is achieved by tagging each element with its original index before sorting, then using that index as a tie-breaker in the comparator. This makes the sort stable regardless of the JavaScript engine's native `Array.prototype.sort` stability guarantees.

Implementation pattern:
```js
function sortTransactions(transactions, sortKey) {
  if (sortKey === "default") return transactions.slice();

  return transactions
    .slice()                          // copy — never mutate original
    .map((tx, i) => ({ tx, i }))      // tag with original index
    .sort((a, b) => {
      // primary comparison based on sortKey
      // tie-break: a.i - b.i  (preserves insertion order)
    })
    .map(({ tx }) => tx);             // unwrap
}
```

### JavaScript — State Extension

```js
const state = {
  transactions: [],
  chart: null,
  activeSort: "default",   // ← new field
};
```

### JavaScript — renderTransactionList (updated)

`renderTransactionList` gains one line at the top to apply the active sort before rendering:

```js
function renderTransactionList(transactions) {
  const sorted = sortTransactions(transactions, state.activeSort); // ← new
  const list = document.getElementById("transaction-list");
  // ... rest of function uses `sorted` instead of `transactions`
}
```

The function signature is unchanged, so all existing call sites (`handleAddTransaction`, `handleDeleteTransaction`, `init`) continue to work without modification.

### JavaScript — handleSortChange (new controller)

```js
/**
 * Handles the sort control change event.
 * Updates state.activeSort and re-renders the transaction list.
 *
 * @param {Event} event
 * @returns {void}
 */
function handleSortChange(event) {
  state.activeSort = event.target.value;
  renderTransactionList(state.transactions);
}
```

### JavaScript — init (updated)

One line is added to `init()` to wire up the sort control:

```js
const sortControl = document.getElementById("sort-control");
if (sortControl) {
  sortControl.addEventListener("change", handleSortChange);
}
```

---

## Data Models

### Sort Key Type

```js
/**
 * @typedef {"default"|"amount-asc"|"amount-desc"|"category-asc"|"category-desc"} SortKey
 */
```

### State (extended)

```js
/**
 * @typedef {Object} AppState
 * @property {Transaction[]} transactions  - Source of truth; never mutated by sort
 * @property {import('chart.js').Chart|null} chart
 * @property {SortKey} activeSort          - Current sort selection; session-only
 */
```

No changes to the `Transaction` type. No new localStorage keys.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Correct Ordering

*For any* non-empty array of transactions and any non-default sort key (`"amount-asc"`, `"amount-desc"`, `"category-asc"`, `"category-desc"`), `sortTransactions` SHALL return an array where every adjacent pair satisfies the ordering relation for that key (amount ascending/descending or category lexicographic ascending/descending).

**Validates: Requirements 2.1, 2.2, 3.1, 3.2**

### Property 2: Stable Sort (Tie Preservation)

*For any* array of transactions containing two or more elements with equal sort keys (equal `amount` values for amount sorts, equal `category` values for category sorts), `sortTransactions` SHALL preserve their relative insertion order in the output.

**Validates: Requirements 2.3, 3.3**

### Property 3: Non-Mutation

*For any* array of transactions and any sort key, calling `sortTransactions` SHALL NOT modify the input array — the original array's length, element references, and element order SHALL be identical before and after the call.

**Validates: Requirements 5.1**

### Property 4: Default Sort is Identity

*For any* array of transactions, `sortTransactions(transactions, "default")` SHALL return an array whose elements appear in the same order as the input array.

**Validates: Requirements 4.1, 4.2**

### Property 5: Active Sort Persists Through State Mutations

*For any* active sort key (non-default), after adding or deleting a transaction, the rendered `#transaction-list` SHALL display transactions in the order produced by applying that sort key to the updated `state.transactions`.

**Validates: Requirements 5.3, 5.4**

---

## Error Handling

**Unknown sort key**: If `sortTransactions` receives an unrecognized `sortKey` value, it falls back to returning `transactions.slice()` (insertion order). This is a defensive guard; in practice only the five defined option values are ever passed.

**Missing DOM elements**: `handleSortChange` and the `init` wiring both guard with `if (sortControl)` before attaching listeners, consistent with the existing pattern in `init`.

**Empty transactions array**: `sortTransactions` handles an empty array correctly — `[].slice().sort(...)` returns `[]` with no errors.

**Storage errors during sort**: Sort operations never call `saveToStorage`, so storage errors cannot be triggered by sorting.

---

## Testing Strategy

### Unit Tests (example-based)

Focus on specific, concrete scenarios:

- `sortTransactions([], "amount-asc")` returns `[]`
- `sortTransactions([single], "amount-desc")` returns `[single]`
- `sortTransactions(txs, "default")` returns elements in original order
- `sortTransactions(txs, "amount-asc")` with known values returns expected order
- `sortTransactions(txs, "category-desc")` with known values returns expected order
- `handleSortChange` updates `state.activeSort` to the event's value
- `handleSortChange` does not call `saveToStorage`
- `init` sets `state.activeSort` to `"default"`
- `#sort-control` exists in DOM, is inside `#history-section`, and precedes `#transaction-list`
- `#sort-control` has exactly the five expected option values
- A `<label for="sort-control">` element exists in the DOM

### Property-Based Tests

Uses a property-based testing library (e.g., [fast-check](https://github.com/dubzzz/fast-check) for JavaScript). Each test runs a minimum of **100 iterations**.

Each test is tagged with:
> **Feature: sort-transactions, Property {N}: {property_text}**

**Property 1 test** — `fc.array(transactionArbitrary, { minLength: 2 })` × `fc.constantFrom("amount-asc", "amount-desc", "category-asc", "category-desc")`: verify every adjacent pair in the result satisfies the ordering relation.

**Property 2 test** — Generate arrays with intentional ties (two transactions sharing the same amount or category). Verify that tied elements appear in the same relative order as in the input.

**Property 3 test** — `fc.array(transactionArbitrary)` × `fc.constantFrom(all five sort keys)`: snapshot the input array before calling `sortTransactions`, assert it is unchanged after.

**Property 4 test** — `fc.array(transactionArbitrary)`: call `sortTransactions(txs, "default")`, assert output order matches input order element-by-element.

**Property 5 test** — Set `state.activeSort` to a non-default key, add or delete a transaction, call `renderTransactionList`, assert the DOM order matches `sortTransactions(state.transactions, state.activeSort)`.

### Accessibility Checks

- Verify `#sort-control` is a native `<select>` (keyboard-operable by default)
- Verify `<label for="sort-control">` is present and non-empty
- Verify computed `min-height` and `min-width` of `#sort-control` are ≥ 44px
