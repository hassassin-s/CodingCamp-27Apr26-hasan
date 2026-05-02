# Design Document

## Overview

The Expense & Budget Visualizer is a single-page web application that runs entirely in the browser. It allows users to record spending transactions, view a running total balance, browse a scrollable transaction history, and understand their spending distribution through a pie chart. The app uses no backend, no build tools, and no JavaScript frameworks — just plain HTML, CSS, and Vanilla JavaScript with Chart.js for the pie chart.

All data is persisted in the browser's `localStorage`. The app is designed to be mobile-first and responsive, working across Chrome, Firefox, Edge, and Safari.

---

## Architecture

The app follows a simple **Model-View-Controller (MVC)** pattern implemented in a single JavaScript file. There is no module bundler, so all logic lives in one file with clearly separated concerns via functions and a central state object.

```
┌─────────────────────────────────────────────────────────┐
│                        index.html                       │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────┐  │
│  │  Input Form  │  │  Tx List     │  │  Balance +    │  │
│  │  (HTML)      │  │  (HTML)      │  │  Chart (HTML) │  │
│  └──────┬───────┘  └──────┬───────┘  └───────┬───────┘  │
└─────────┼─────────────────┼──────────────────┼──────────┘
          │                 │                  │
          ▼                 ▼                  ▼
┌─────────────────────────────────────────────────────────┐
│                      js/app.js                          │
│                                                         │
│  ┌──────────────────────────────────────────────────┐   │
│  │  State: { transactions: Transaction[] }          │   │
│  └──────────────────────────────────────────────────┘   │
│                                                         │
│  Controller Functions:                                  │
│    handleAddTransaction()                               │
│    handleDeleteTransaction(id)                          │
│                                                         │
│  Model Functions:                                       │
│    addTransaction(name, amount, category) → Transaction │
│    deleteTransaction(id) → Transaction[]                │
│    calculateBalance(transactions) → number              │
│    aggregateByCategory(transactions) → CategoryTotals   │
│    validateTransaction(name, amount, category) → Errors │
│                                                         │
│  View Functions:                                        │
│    renderTransactionList(transactions)                  │
│    renderBalance(balance)                               │
│    renderChart(categoryTotals)                          │
│    renderValidationErrors(errors)                       │
│    clearForm()                                          │
│                                                         │
│  Storage Functions:                                     │
│    saveToStorage(transactions)                          │
│    loadFromStorage() → Transaction[] | null             │
│                                                         │
│  Init:                                                  │
│    init()                                               │
└──────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────┐
│                   localStorage                          │
│   Key: "expense_transactions"                           │
│   Value: JSON array of Transaction objects              │
└─────────────────────────────────────────────────────────┘
```

### Data Flow

1. **App Load**: `init()` calls `loadFromStorage()`, populates `state.transactions`, then calls all render functions.
2. **Add Transaction**: Form submit → `validateTransaction()` → `addTransaction()` → `saveToStorage()` → render all views.
3. **Delete Transaction**: Delete button click → `deleteTransaction(id)` → `saveToStorage()` → render all views.

---

## Components and Interfaces

### HTML Structure (`index.html`)

```
<body>
  <header>
    <h1>Expense Tracker</h1>
    <div id="balance-display">Balance: $0.00</div>
  </header>
  <main>
    <section id="form-section">
      <form id="transaction-form">
        <input type="text"   id="item-name"   placeholder="Item name" />
        <input type="number" id="item-amount" placeholder="Amount"    min="0.01" step="0.01" />
        <select id="item-category">
          <option value="">Select category</option>
          <option value="Food">Food</option>
          <option value="Transport">Transport</option>
          <option value="Fun">Fun</option>
        </select>
        <button type="submit">Add Transaction</button>
        <div id="form-errors" aria-live="polite"></div>
      </form>
    </section>
    <section id="chart-section">
      <canvas id="spending-chart"></canvas>
      <div id="chart-placeholder" hidden>No spending data yet.</div>
    </section>
    <section id="history-section">
      <ul id="transaction-list"></ul>
    </section>
  </main>
</body>
```

### JavaScript Functions (`js/app.js`)

#### State

```js
const state = {
  transactions: [],   // Transaction[]
  chart: null         // Chart.js instance
};
```

#### Model Functions

| Function | Signature | Description |
|---|---|---|
| `validateTransaction` | `(name, amount, category) → { valid: boolean, errors: string[] }` | Validates all fields; returns errors array |
| `addTransaction` | `(name, amount, category) → Transaction` | Creates a new Transaction object with a unique ID |
| `deleteTransaction` | `(id, transactions) → Transaction[]` | Returns new array without the matching transaction |
| `calculateBalance` | `(transactions) → number` | Sums all transaction amounts |
| `aggregateByCategory` | `(transactions) → { Food: number, Transport: number, Fun: number }` | Groups and sums amounts by category |

#### Storage Functions

| Function | Signature | Description |
|---|---|---|
| `saveToStorage` | `(transactions) → void` | Serializes and writes to `localStorage` |
| `loadFromStorage` | `() → Transaction[] \| null` | Reads and parses from `localStorage`; returns `null` on error |

#### View Functions

| Function | Signature | Description |
|---|---|---|
| `renderTransactionList` | `(transactions) → void` | Rebuilds the `<ul>` with all transaction items |
| `renderBalance` | `(balance) → void` | Updates the balance display element |
| `renderChart` | `(categoryTotals) → void` | Creates or updates the Chart.js pie chart |
| `renderValidationErrors` | `(errors) → void` | Displays inline error messages in the form |
| `clearForm` | `() → void` | Resets all form fields to empty/default |
| `showStorageWarning` | `() → void` | Displays a non-blocking warning banner |

#### Controller Functions

| Function | Signature | Description |
|---|---|---|
| `handleAddTransaction` | `(event) → void` | Form submit handler; orchestrates validation, model, storage, and view updates |
| `handleDeleteTransaction` | `(id) → void` | Delete button handler; orchestrates model, storage, and view updates |
| `init` | `() → void` | Entry point; loads storage, sets up event listeners, renders initial state |

---

## Data Models

### Transaction

```js
/**
 * @typedef {Object} Transaction
 * @property {string} id        - Unique identifier (crypto.randomUUID() or Date.now().toString())
 * @property {string} name      - Item name (non-empty string)
 * @property {number} amount    - Positive number, stored as float
 * @property {string} category  - One of: "Food" | "Transport" | "Fun"
 */
```

### CategoryTotals

```js
/**
 * @typedef {Object} CategoryTotals
 * @property {number} Food
 * @property {number} Transport
 * @property {number} Fun
 */
```

### Storage Schema

- **Key**: `"expense_transactions"`
- **Value**: JSON-serialized `Transaction[]`
- **Example**: `[{"id":"1","name":"Coffee","amount":3.50,"category":"Food"}]`

### Validation Rules

| Field | Rule |
|---|---|
| `name` | Must be a non-empty string after trimming whitespace |
| `amount` | Must be a numeric value greater than 0 |
| `category` | Must be one of `"Food"`, `"Transport"`, `"Fun"` |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

> **Note on testing approach**: Because this app uses plain Vanilla JavaScript with no build process, property-based testing would require a library loaded via CDN (e.g., `fast-check`). However, per project constraints, no test files are to be generated. The properties below are formal specifications that guide implementation correctness and can be verified manually or via future test setup.

### Property 1: Valid transaction submission adds to the list

*For any* valid transaction (non-empty name, positive numeric amount, valid category), submitting the form should result in the transaction appearing in the transaction list with its name, amount, and category visible.

**Validates: Requirements 1.2, 2.1, 2.3**

---

### Property 2: Valid transaction submission persists to storage

*For any* valid transaction, after it is submitted, `loadFromStorage()` should return an array that contains a transaction with the same name, amount, and category.

**Validates: Requirements 1.3, 6.1**

---

### Property 3: Form clears after valid submission

*For any* valid transaction submission, all form fields (name, amount, category) should be empty or reset to their default values after the submission completes.

**Validates: Requirements 1.4**

---

### Property 4: Invalid inputs are rejected

*For any* submission where at least one field is empty, or where the amount is non-positive or non-numeric, the transaction list and storage should remain unchanged, and an error message should be displayed.

**Validates: Requirements 1.5, 1.6**

---

### Property 5: Balance equals sum of all transaction amounts

*For any* set of transactions, the displayed balance should equal the arithmetic sum of all transaction amounts, formatted to two decimal places with a currency symbol.

**Validates: Requirements 4.2, 4.3, 4.4, 4.5**

---

### Property 6: Deleting a transaction removes it from the list and storage

*For any* transaction in the list, after its delete control is activated, that transaction should no longer appear in the transaction list, and `loadFromStorage()` should not contain it.

**Validates: Requirements 3.2, 3.3, 6.2**

---

### Property 7: Chart data reflects category aggregation

*For any* set of transactions, the chart data passed to Chart.js should equal the sum of amounts grouped by category — i.e., `aggregateByCategory(transactions)` should produce totals where each category's value equals the sum of all transaction amounts in that category.

**Validates: Requirements 5.1, 5.2, 5.3, 5.4**

---

### Property 8: Chart category colors are distinct

*For any* chart configuration with multiple categories, each category should be assigned a unique color value — no two categories should share the same color.

**Validates: Requirements 5.5**

---

### Property 9: App load restores full state from storage

*For any* set of transactions written to storage, calling `init()` (simulating an app reload) should result in the transaction list, balance, and chart all reflecting those stored transactions.

**Validates: Requirements 2.2, 6.3**

---

### Property 10: Malformed or unavailable storage initializes to empty state

*For any* storage state that is null, undefined, or contains invalid JSON, `loadFromStorage()` should return an empty array (or null handled gracefully), and the app should initialize with an empty transaction list without throwing an error.

**Validates: Requirements 6.4**

---

## Error Handling

### Validation Errors (User Input)

- Triggered when the form is submitted with missing or invalid fields.
- Errors are displayed inline in `#form-errors` using `aria-live="polite"` for screen reader accessibility.
- The form is not submitted and no state changes occur.
- Error messages are cleared on the next successful submission.

### Storage Errors

- `loadFromStorage()` wraps `localStorage.getItem()` and `JSON.parse()` in a `try/catch`.
- On any error (storage unavailable, quota exceeded, malformed JSON), it returns `null`.
- `init()` treats a `null` return as an empty transaction list.
- A non-blocking warning banner is shown via `showStorageWarning()`.
- `saveToStorage()` also wraps writes in a `try/catch` and logs errors to the console without crashing the app.

### Chart Errors

- If Chart.js fails to initialize (e.g., canvas not found), the error is caught and logged.
- The rest of the app continues to function without the chart.

### Empty State

- When no transactions exist, `#transaction-list` renders an empty `<ul>` (or a "No transactions yet" message).
- The chart shows `#chart-placeholder` instead of the canvas.
- The balance displays `$0.00`.

---

## Testing Strategy

> **Note**: Per project constraints, no test files are to be generated. This section documents the intended testing approach for reference and future implementation.

### Unit Testing (Example-Based)

The pure model functions are the primary targets for unit testing because they have no DOM or storage dependencies:

| Function | Test Cases |
|---|---|
| `validateTransaction` | Empty name, empty amount, invalid category, zero amount, negative amount, valid inputs |
| `calculateBalance` | Empty array → 0, single transaction, multiple transactions, floating-point amounts |
| `aggregateByCategory` | Empty array, single category, all three categories, multiple transactions per category |
| `deleteTransaction` | Delete existing ID, delete non-existent ID (no-op), delete from single-item array |
| `loadFromStorage` | Valid JSON, malformed JSON, null/missing key, empty array |

### Integration Testing (Example-Based)

These tests verify the interaction between model, storage, and view functions:

- Add a transaction → verify list renders it, balance updates, storage contains it
- Delete a transaction → verify list removes it, balance updates, storage removes it
- Load app with pre-populated storage → verify all three views render correctly
- Load app with malformed storage → verify empty state and warning shown

### Property-Based Testing (Future)

If a test framework is added, the following properties from the Correctness Properties section are the highest-value candidates for property-based tests using a library like `fast-check`:

- **Property 4** (invalid inputs rejected): Generate random invalid inputs and verify rejection
- **Property 5** (balance equals sum): Generate random transaction arrays and verify `calculateBalance` matches manual sum
- **Property 7** (chart aggregation): Generate random transactions and verify `aggregateByCategory` totals match per-category sums
- **Property 2** (storage round-trip): Generate random transaction arrays, save, load, verify equality

### Manual / Visual Testing

- Responsive layout at 320px, 375px, 768px, 1280px, 1920px viewports
- Touch target sizes on mobile devices
- Cross-browser verification in Chrome, Firefox, Edge, Safari
- Chart.js pie chart rendering and legend display
- Scrollable transaction list with many entries
