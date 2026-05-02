# Implementation Plan: Expense & Budget Visualizer

## Overview

Implement a single-page expense tracker using plain HTML, CSS, and Vanilla JavaScript with Chart.js via CDN. The app follows an MVC pattern in a single JS file, persists data to `localStorage`, and is fully responsive from 320px to 1920px.

## Tasks

- [x] 1. Build the HTML structure in `index.html`
  - Add `<header>` with `<h1>` and `#balance-display`
  - Add `<main>` containing three sections: `#form-section`, `#chart-section`, `#history-section`
  - Inside `#form-section`: add `#transaction-form` with `#item-name` (text), `#item-amount` (number, min 0.01, step 0.01), `#item-category` (select with Food/Transport/Fun options), a submit button, and `#form-errors` with `aria-live="polite"`
  - Inside `#chart-section`: add `<canvas id="spending-chart">` and `<div id="chart-placeholder" hidden>`
  - Inside `#history-section`: add `<ul id="transaction-list">`
  - Load Chart.js via CDN `<script>` tag and load `js/app.js` as a deferred script
  - _Requirements: 1.1, 2.1, 4.1, 5.1, 5.6, 5.7_

- [x] 2. Implement base CSS in `css/style.css`
  - Apply a mobile-first responsive layout using flexbox or CSS grid
  - Ensure the layout adapts from 320px to 1920px without horizontal scrolling
  - Style the header, form, transaction list, balance display, and chart section
  - Set all interactive elements (buttons, select, delete controls) to a minimum tap target of 44×44 CSS pixels
  - Make `#history-section` scrollable when its content overflows
  - _Requirements: 7.1, 7.2, 7.3_

- [x] 3. Implement state and model functions in `js/app.js`
  - [x] 3.1 Define the central `state` object with `transactions: []` and `chart: null`
  - [x] 3.2 Implement `validateTransaction(name, amount, category)` returning `{ valid, errors[] }`
    - Reject empty/whitespace-only name
    - Reject non-numeric, zero, or negative amount
    - Reject category not in `["Food", "Transport", "Fun"]`
    - _Requirements: 1.5, 1.6_
  - [x] 3.3 Implement `addTransaction(name, amount, category)` returning a new `Transaction` object with a unique `id` (`crypto.randomUUID()` or `Date.now().toString()`), trimmed name, parsed float amount, and category
    - _Requirements: 1.2_
  - [x] 3.4 Implement `deleteTransaction(id, transactions)` returning a new array without the matching transaction (pure function, no mutation)
    - _Requirements: 3.2_
  - [x] 3.5 Implement `calculateBalance(transactions)` returning the sum of all `amount` values as a number
    - _Requirements: 4.2, 4.3, 4.4_
  - [x] 3.6 Implement `aggregateByCategory(transactions)` returning `{ Food: number, Transport: number, Fun: number }` with each value being the sum of amounts for that category
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 4. Implement storage functions in `js/app.js`
  - [x] 4.1 Implement `saveToStorage(transactions)` — serialize to JSON and write to `localStorage` key `"expense_transactions"` inside a `try/catch`; log errors to console without crashing
    - _Requirements: 1.3, 3.3, 6.1, 6.2_
  - [x] 4.2 Implement `loadFromStorage()` — read and parse from `localStorage` inside a `try/catch`; return `null` on any error (missing key, malformed JSON, storage unavailable)
    - _Requirements: 6.3, 6.4_

- [x] 5. Implement view functions in `js/app.js`
  - [x] 5.1 Implement `renderBalance(balance)` — update `#balance-display` with the balance formatted as `$X.XX`
    - _Requirements: 4.1, 4.5_
  - [x] 5.2 Implement `renderTransactionList(transactions)` — rebuild `#transaction-list` with one `<li>` per transaction showing name, amount, category, and a delete button carrying the transaction `id`
    - _Requirements: 2.1, 2.3, 3.1_
  - [x] 5.3 Implement `renderChart(categoryTotals)` — create or update the Chart.js pie chart on `#spending-chart` using `categoryTotals`; assign a distinct color per category; show `#chart-placeholder` and hide the canvas when all totals are zero; show the canvas and hide the placeholder otherwise; include a legend
    - _Requirements: 5.1, 5.5, 5.6, 5.7_
  - [x] 5.4 Implement `renderValidationErrors(errors)` — display error strings inside `#form-errors`; clear the element when `errors` is empty
    - _Requirements: 1.5, 1.6_
  - [x] 5.5 Implement `clearForm()` — reset all fields of `#transaction-form` to empty/default values
    - _Requirements: 1.4_
  - [x] 5.6 Implement `showStorageWarning()` — inject a non-blocking warning banner into the DOM indicating storage is unavailable or data could not be loaded
    - _Requirements: 6.4_

- [x] 6. Implement controller functions and `init` in `js/app.js`
  - [x] 6.1 Implement `handleAddTransaction(event)` — prevent default form submission; call `validateTransaction`; if invalid call `renderValidationErrors` and return; otherwise call `addTransaction`, push to `state.transactions`, call `saveToStorage`, call `renderValidationErrors([])`, `clearForm`, `renderTransactionList`, `renderBalance`, and `renderChart`
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 2.3, 4.3, 5.3_
  - [x] 6.2 Implement `handleDeleteTransaction(id)` — call `deleteTransaction`, update `state.transactions`, call `saveToStorage`, `renderTransactionList`, `renderBalance`, and `renderChart`
    - _Requirements: 3.2, 3.3, 4.4, 5.4, 6.2_
  - [x] 6.3 Implement `init()` — call `loadFromStorage`; if result is `null` call `showStorageWarning` and set `state.transactions` to `[]`; otherwise set `state.transactions` to the loaded array; attach the submit listener on `#transaction-form` using `handleAddTransaction`; attach a delegated click listener on `#transaction-list` to call `handleDeleteTransaction` when a delete button is clicked; call `renderTransactionList`, `renderBalance`, and `renderChart`; call `init()` at the bottom of the file
    - _Requirements: 2.2, 4.2, 5.2, 6.3, 6.4_

- [x] 7. Checkpoint — verify full integration
  - Open `index.html` in a browser and confirm: form adds transactions, list updates, balance recalculates, chart updates, delete works, data survives a page reload, and the layout is usable at 375px viewport width.
  - Ask the user if any adjustments are needed before considering the feature complete.

## Notes

- All logic lives in `js/app.js` — no modules, no bundler, no build step
- Chart.js is loaded via CDN; wrap chart initialization in a `try/catch` so a canvas failure does not break the rest of the app
- `deleteTransaction` must be a pure function (returns new array, does not mutate state directly)
- `loadFromStorage` returning `null` is the signal to show the storage warning and start with an empty list
- The `state.chart` reference must be stored so Chart.js instances can be updated (`.update()`) rather than destroyed and recreated on every render
