# Implementation Plan: Sort Transactions

## Overview

Add a client-side sort control to the transaction history section. Changes are confined to three existing files: `index.html` (markup), `css/style.css` (styles), and `js/app.js` (logic, state, and wiring). Sorting is view-only and never mutates `state.transactions` or writes to localStorage.

## Tasks

- [x] 1. Add sort control markup to `index.html`
  - Inside `#history-section`, insert a `<div id="sort-control-wrapper">` containing a `<label for="sort-control">Sort by:</label>` and a `<select id="sort-control">` immediately before `<ul id="transaction-list">`
  - Add the five `<option>` elements: `value="default"` (Default), `value="amount-asc"` (Amount: Low to High), `value="amount-desc"` (Amount: High to Low), `value="category-asc"` (Category: A–Z), `value="category-desc"` (Category: Z–A)
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 7.2_

- [x] 2. Add sort control styles to `css/style.css`
  - [x] 2.1 Style `#sort-control-wrapper` as a flex row with a gap, positioned above the transaction list
    - Use existing CSS custom properties (`--space-sm`, `--space-md`, `--color-text-muted`, etc.) to stay consistent with the existing design system
    - _Requirements: 1.1, 1.4_
  - [x] 2.2 Style `#sort-control` (the `<select>`) to meet the 44×44 px tap-target minimum and match the existing form select appearance
    - Apply `min-height: var(--tap-target)`, appropriate padding, border, border-radius, and font settings matching `#transaction-form select`
    - Add the custom chevron background-image to match `#item-category`
    - Add dark-theme overrides under `[data-theme="dark"]` consistent with the existing dark-mode select rules
    - _Requirements: 1.5, 7.1_

- [x] 3. Implement `sortTransactions` pure function in `js/app.js`
  - Add `sortTransactions(transactions, sortKey)` after the existing model functions (before the Storage section)
  - The function must return a sorted copy — never mutate the input array
  - Use the tag-with-index pattern from the design to guarantee stable sort: `.map((tx, i) => ({ tx, i }))`, sort with tie-break `a.i - b.i`, then `.map(({ tx }) => tx)`
  - Handle all five sort keys: `"default"` returns `transactions.slice()`; `"amount-asc"` / `"amount-desc"` compare `tx.amount`; `"category-asc"` / `"category-desc"` compare `tx.category` with `localeCompare`
  - Unknown sort keys fall back to `transactions.slice()` (defensive guard)
  - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 4.1, 5.1_

- [x] 4. Extend `state` with `activeSort` and add `handleSortChange` controller
  - [x] 4.1 Add `activeSort: "default"` field to the `state` object
    - _Requirements: 4.2, 6.2_
  - [x] 4.2 Add `handleSortChange(event)` controller function in the Controller section of `js/app.js`
    - Set `state.activeSort = event.target.value`
    - Call `renderTransactionList(state.transactions)`
    - Must NOT call `saveToStorage`
    - _Requirements: 2.1, 2.2, 3.1, 3.2, 4.1, 5.2, 6.1_

- [x] 5. Update `renderTransactionList` to apply the active sort
  - At the top of `renderTransactionList(transactions)`, add: `const sorted = sortTransactions(transactions, state.activeSort);`
  - Replace all uses of `transactions` inside the function body with `sorted`
  - The function signature is unchanged so all existing call sites continue to work without modification
  - _Requirements: 2.1, 2.2, 3.1, 3.2, 4.1, 5.3, 5.4_

- [x] 6. Wire up the sort control in `init()`
  - After the existing event-listener setup in `init()`, add:
    ```js
    const sortControl = document.getElementById("sort-control");
    if (sortControl) {
      sortControl.addEventListener("change", handleSortChange);
    }
    ```
  - _Requirements: 1.3, 6.2, 7.1_

- [x] 7. Checkpoint — verify the feature end-to-end
  - Ensure all existing functionality (add transaction, delete transaction, chart, balance, theme toggle, localStorage persistence) is unaffected
  - Verify the sort control appears above the transaction list, defaults to "Default (insertion order)" on load, and correctly reorders the list for all five options
  - Confirm that adding or deleting a transaction while a non-default sort is active re-renders the list in the correct sorted order
  - Ask the user if any questions arise before proceeding.
