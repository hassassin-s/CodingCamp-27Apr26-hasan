# Implementation Plan: Custom Categories

## Overview

Extend the Expense & Budget Visualizer to support user-defined spending categories. All changes are confined to the three existing files: `index.html`, `css/style.css`, and `js/app.js`. No new files are created.

The implementation follows the existing MVC-in-a-single-file pattern: add constants and state, add storage functions, add model functions, add view functions, add controller functions, then wire everything together by updating `renderChart` and `init()`.

## Tasks

- [x] 1. Add constants and extend state in js/app.js
  - Add `DEFAULT_CATEGORIES`, `CATEGORY_COLORS`, and `DEFAULT_COLORS` constants after the existing commented-out `VALID_CATEGORIES` line
  - Extend the `state` object with a `categories: []` field
  - Update the `@typedef` for `Transaction` so `category` is typed as `string` (not the hardcoded union)
  - _Requirements: 1.2, 3.1, 5.1, 5.4_

- [x] 2. Add category storage functions in js/app.js
  - [x] 2.1 Implement `saveCategoriesToStorage(categories)`
    - Persist only the custom portion of the category list (i.e., `categories` minus `DEFAULT_CATEGORIES`) to `localStorage` under the key `"expense_categories"` as a JSON string
    - Catch and log errors without crashing
    - _Requirements: 1.3, 2.3, 3.4_
  - [x] 2.2 Implement `loadCategoriesFromStorage()`
    - Return `[]` when the key is absent (first visit)
    - Return `null` on parse error or storage exception
    - Return the parsed `string[]` on success
    - _Requirements: 3.1, 3.3_

- [x] 3. Add category model functions in js/app.js
  - [x] 3.1 Implement `getCategoryColor(categoryName)`
    - Return the fixed hex color for each of the three defaults (`"#4ade80"`, `"#60a5fa"`, `"#facc15"`)
    - For custom categories, derive the index as `state.categories.indexOf(categoryName) - DEFAULT_CATEGORIES.length` and return `CATEGORY_COLORS[index]`
    - Return `"#94a3b8"` (muted) for `"Uncategorized"` or any unrecognized name
    - _Requirements: 5.1, 5.4, 5.5_
  - [x] 3.2 Implement `validateCategoryName(name)`
    - Return `{ valid: false, error: "Category name is required." }` for empty or whitespace-only strings
    - Return `{ valid: false, error: "Category already exists." }` when `name.trim()` matches any entry in `state.categories` case-insensitively
    - Return `{ valid: true, error: null }` otherwise
    - _Requirements: 1.5, 1.6_
  - [x] 3.3 Update `aggregateByCategory(transactions)` to be dynamic
    - Replace the hardcoded `{ Food: 0, Transport: 0, Fun: 0 }` totals object with one built by iterating over `state.categories`
    - Also accumulate an `"Uncategorized"` bucket for any transaction whose category is not in `state.categories`
    - _Requirements: 5.2, 5.3_

- [x] 4. Add category view functions in js/app.js
  - [x] 4.1 Implement `renderCategoryDropdown()`
    - Rebuild `#item-category` from scratch: first a disabled placeholder option, then one `<option>` per entry in `state.categories` in order
    - If the previously selected value no longer exists in the new option set, reset the select to the placeholder
    - _Requirements: 1.4, 2.4, 4.1, 4.2, 4.3, 4.4, 4.5_
  - [x] 4.2 Implement `renderCategoryManager()`
    - Rebuild `#category-list` from scratch by iterating over `state.categories`
    - For each Default_Category: render a `<li>` with the name and a `<span class="default-badge">Default</span>`, no delete button
    - For each Custom_Category: render a `<li>` with the name and a `<button class="delete-category-btn" data-category="...">×</button>`
    - _Requirements: 2.1, 2.2, 7.1, 7.2, 7.3, 7.4_

- [x] 5. Update renderChart() to use dynamic categories
  - Replace the hardcoded `labels`, `data`, and `colors` arrays with values derived from `state.categories`
  - Call `aggregateByCategory(state.transactions)` to get totals, then filter to only categories (and `"Uncategorized"`) with a non-zero total
  - Call `getCategoryColor(name)` for each label to build the colors array
  - Update the "all zero" check to test whether the sum of all values in the totals object is zero
  - When updating an existing chart, also update `state.chart.data.labels` and `state.chart.data.datasets[0].backgroundColor` before calling `state.chart.update()`
  - _Requirements: 5.2, 5.3, 5.4, 5.5_

- [x] 6. Add category controller functions in js/app.js
  - [x] 6.1 Implement `handleAddCategory()`
    - Read the value from `#category-input`
    - Call `validateCategoryName`; if invalid, render the error in `#category-errors` and return
    - On success: clear `#category-errors`, push the trimmed name onto `state.categories`, call `saveCategoriesToStorage`, then call `renderCategoryDropdown` and `renderCategoryManager`
    - Clear `#category-input` after a successful add
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_
  - [x] 6.2 Implement `handleDeleteCategory(name)`
    - Count transactions in `state.transactions` whose `category === name`
    - If count > 0, call `window.confirm` with a message describing how many transactions will be reassigned; if the user cancels, return immediately
    - If confirmed (or count === 0): reassign affected transactions to `"Uncategorized"`, call `saveToStorage`, remove `name` from `state.categories`, call `saveCategoriesToStorage`, then call `renderCategoryDropdown`, `renderCategoryManager`, `renderTransactionList`, and `renderChart`
    - _Requirements: 2.3, 2.4, 2.5, 2.6, 2.7_
  - [x] 6.3 Implement `initCategories()`
    - Call `loadCategoriesFromStorage()`; if the result is `null`, call `showStorageWarning()` and set `state.categories` to `[...DEFAULT_CATEGORIES]`
    - Otherwise set `state.categories` to `[...DEFAULT_CATEGORIES, ...loaded]`
    - Call `renderCategoryDropdown()` and `renderCategoryManager()`
    - _Requirements: 3.1, 3.2, 3.3, 7.3_

- [x] 7. Update init() to wire in category initialization and event listeners
  - Call `initCategories()` before the existing `loadFromStorage` call so the dropdown is ready before transactions are rendered
  - Attach a `click` listener on `#add-category-btn` that calls `handleAddCategory()`
  - Attach a `keydown` listener on `#category-input` so pressing Enter also calls `handleAddCategory()`
  - Attach a delegated `click` listener on `#category-list` that reads `event.target.dataset.category` and calls `handleDeleteCategory(name)` when a `.delete-category-btn` is clicked
  - Remove the existing `#item-category` `change` listener setup and the `otherContainer`/`otherInput` references from the top-level scope and from inside `validateTransaction` (they are replaced by the new dynamic dropdown)
  - _Requirements: 1.1, 2.1, 3.1_

- [x] 8. Add #category-manager section to index.html
  - Add `<section id="category-manager">` inside `<main>`, after `#form-section`
  - Inside the section add: an `<h2>Categories</h2>` heading, a row `<div class="category-input-row">` containing `<input type="text" id="category-input" placeholder="New category name" />` and `<button type="button" id="add-category-btn">Add</button>`, a `<div id="category-errors" aria-live="polite"></div>`, and a `<ul id="category-list"></ul>`
  - Remove the now-unused `<option value="other">Other</option>` and the `#otherContainer` / `#otherInput` elements from `#transaction-form` (the dynamic dropdown replaces them)
  - Replace the static `<option>` elements in `#item-category` with only the placeholder `<option value="" disabled selected>Select category</option>` — `renderCategoryDropdown()` will populate the rest at runtime
  - _Requirements: 1.1, 7.1_

- [x] 9. Add Category_Manager styles to css/style.css
  - Add card styles for `#category-manager` matching the existing section card pattern (same background, border, border-radius, padding, box-shadow, and transition as `#form-section`)
  - Add `grid-area: categories` to `#category-manager` and insert `"categories"` into the `main` grid-template-areas for each breakpoint (mobile: after `"form"`; tablet/desktop: after `"form"`; wide desktop: add a fourth column or a second row as appropriate)
  - Add `.category-input-row` flex layout (row, gap, align-items center) with the input taking `flex: 1` and the button styled to match the form submit button
  - Add `#category-errors` styles mirroring `#form-errors` (collapsed by default, expands with padding when non-empty)
  - Add `#category-list` list styles: no list-style, flex column, gap; each `<li>` styled like a transaction row (surface-alt background, border, border-radius, flex row, space-between)
  - Add `.default-badge` styles: small pill badge using `--color-primary-light` background and `--color-primary` text
  - Add `.delete-category-btn` styles matching the existing `.delete-btn` pattern
  - Add dark-theme overrides for `#category-input` and `#add-category-btn` under `[data-theme="dark"]`
  - _Requirements: 1.1, 7.1, 7.2_

- [x] 10. Final checkpoint — Ensure all views are wired and consistent
  - Verify that adding a custom category updates the dropdown, the category manager list, and (after adding a transaction in that category) the chart
  - Verify that deleting a custom category with transactions triggers the confirmation, reassigns transactions, and updates all views
  - Verify that refreshing the page restores custom categories from localStorage
  - Ensure all tests pass, ask the user if questions arise.
