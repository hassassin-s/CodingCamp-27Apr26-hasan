# Design Document — Custom Categories

## Overview

The Custom Categories feature extends the Expense & Budget Visualizer so users can define their own spending categories beyond the three built-in defaults (Food, Transport, Fun). All changes are confined to the three existing files: `index.html`, `css/style.css`, and `js/app.js`. No new files are created, no build process is required, and the app remains a plain single-page application.

The feature adds a Category_Manager UI section, extends the application state with a `categories` array, introduces category-aware storage functions, and updates the chart, dropdown, and transaction list to work with a dynamic category set.

---

## Architecture

The app follows the existing MVC-in-a-single-file pattern. The custom categories feature slots into each layer:

```
State
  └── state.categories: string[]          ← new

Model (pure functions)
  ├── DEFAULT_CATEGORIES constant          ← new
  ├── CATEGORY_COLORS palette              ← new
  ├── getCategoryColor(name)               ← new
  ├── validateCategoryName(name)           ← new
  └── aggregateByCategory()               ← updated (dynamic)

Storage
  ├── saveCategoriesToStorage(categories)  ← new
  └── loadCategoriesFromStorage()          ← new

View
  ├── renderCategoryDropdown()             ← new
  ├── renderCategoryManager()              ← new
  └── renderChart()                        ← updated (dynamic labels/colors)

Controller
  ├── handleAddCategory()                  ← new
  ├── handleDeleteCategory(name)           ← new
  └── init()                               ← updated (calls initCategories)

Init
  └── initCategories()                     ← new
```

The data flow for any category mutation is always: **validate → update state → persist to storage → re-render all dependent views**.

---

## Components and Interfaces

### Category_Manager Section (index.html)

A new `<section id="category-manager">` is added inside `<main>`, after the existing `#form-section`. It contains:

- An `<h2>` heading ("Categories")
- A row with a text `<input id="category-input">` and an `<button id="add-category-btn">` ("Add")
- A `<div id="category-errors">` for inline validation messages (mirrors `#form-errors`)
- A `<ul id="category-list">` where each `<li>` represents one category

Each `<li>` in `#category-list`:
- Shows the category name
- For Default_Categories: shows a `<span class="default-badge">Default</span>` and no delete button
- For Custom_Categories: shows a `<button class="delete-category-btn" data-category="...">×</button>`

### renderCategoryDropdown()

Rebuilds the `#item-category` `<select>` from scratch on every call:

```
<option value="" disabled selected>Select category</option>
<option value="Food">Food</option>
<option value="Transport">Transport</option>
<option value="Fun">Fun</option>
<!-- custom categories appended in insertion order -->
<option value="CustomName">CustomName</option>
```

If the previously selected value no longer exists in the new option set, the select resets to the placeholder.

### renderCategoryManager()

Rebuilds `#category-list` from scratch on every call, iterating over `state.categories`. Default categories get a badge and no delete button; custom categories get a delete button with `data-category` set to the category name.

### getCategoryColor(categoryName)

Returns a hex color string for a given category name. The mapping is:

- `"Food"` → `"#4ade80"` (green, existing)
- `"Transport"` → `"#60a5fa"` (blue, existing)
- `"Fun"` → `"#facc15"` (yellow, existing)
- Custom categories → assigned by index into `CATEGORY_COLORS` palette based on their position in `state.categories` after the three defaults

This function is deterministic within a session: the same category name always returns the same color because its position in `state.categories` is stable.

### renderChart() (updated)

Instead of hardcoded labels and colors, `renderChart` now:
1. Calls `aggregateByCategory(state.transactions)` which iterates over `state.categories`
2. Filters to only categories with a non-zero total
3. Calls `getCategoryColor(name)` for each label
4. Passes dynamic `labels`, `data`, and `colors` arrays to Chart.js

The "all zero" check now tests whether the sum of all category totals is zero.

---

## Data Models

### State Extension

```js
const state = {
  transactions: [],       // existing
  chart: null,            // existing
  activeSort: "default",  // existing
  categories: [],         // NEW: all active categories (defaults + customs)
};
```

`state.categories` is always ordered: defaults first (`["Food", "Transport", "Fun"]`), then custom categories in the order they were added.

### Constants

```js
/** Built-in, non-deletable categories. */
const DEFAULT_CATEGORIES = ["Food", "Transport", "Fun"];

/**
 * Color palette for custom categories.
 * Index 0 is used for the first custom category, index 1 for the second, etc.
 * Chosen to be visually distinct from the three default colors and from each other.
 */
const CATEGORY_COLORS = [
  "#f97316", // orange
  "#a855f7", // purple
  "#ec4899", // pink
  "#14b8a6", // teal
  "#f43f5e", // rose
  "#84cc16", // lime
  "#06b6d4", // cyan
  "#8b5cf6", // violet
  "#d97706", // amber
  "#10b981", // emerald
];

/** Colors for the three default categories (positional, matching DEFAULT_CATEGORIES order). */
const DEFAULT_COLORS = ["#4ade80", "#60a5fa", "#facc15"];
```

### localStorage Keys

| Key | Value | Notes |
|---|---|---|
| `"expense_transactions"` | `JSON.stringify(Transaction[])` | Existing, unchanged |
| `"expense_categories"` | `JSON.stringify(string[])` | **New** — stores only the custom category names (not defaults) |
| `"expense_theme"` | `"light"` \| `"dark"` | Existing, unchanged |

Only custom category names are persisted. On load, `DEFAULT_CATEGORIES` is always prepended to whatever is read from storage, so the defaults are never stored redundantly.

### Transaction (updated)

The `category` field is no longer constrained to `"Food" | "Transport" | "Fun"`. It can be any string from `state.categories`, or `"Uncategorized"` (the fallback for orphaned transactions after a category deletion).

```js
/**
 * @typedef {Object} Transaction
 * @property {string} id
 * @property {string} name
 * @property {number} amount
 * @property {string} category  - Any value from state.categories, or "Uncategorized"
 */
```

### Storage Functions

```js
/**
 * Persists only the custom categories (state.categories minus DEFAULT_CATEGORIES)
 * to localStorage under "expense_categories".
 * @param {string[]} categories - Full active category list
 */
function saveCategoriesToStorage(categories) { ... }

/**
 * Reads custom categories from localStorage.
 * Returns [] on missing key (first visit).
 * Returns null on parse error or unavailable storage.
 * @returns {string[] | null}
 */
function loadCategoriesFromStorage() { ... }
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Add category round-trip

*For any* valid (non-empty, non-duplicate) category name, after calling `handleAddCategory` with that name, `state.categories` SHALL contain the name and the `#item-category` dropdown SHALL contain a matching `<option>`.

**Validates: Requirements 1.2, 1.4, 7.4**

---

### Property 2: Whitespace category names are rejected

*For any* string composed entirely of whitespace characters (spaces, tabs, newlines), calling `handleAddCategory` with that string SHALL leave `state.categories` unchanged and SHALL display a non-empty error message in `#category-errors`.

**Validates: Requirements 1.5**

---

### Property 3: Duplicate category names are rejected case-insensitively

*For any* category name already present in `state.categories`, calling `handleAddCategory` with any case-variant of that name SHALL leave `state.categories` unchanged and SHALL display a non-empty error message in `#category-errors`.

**Validates: Requirements 1.6**

---

### Property 4: Delete control visibility

*For any* rendered state of `#category-list`, every `<li>` corresponding to a Default_Category SHALL NOT contain a delete button, and every `<li>` corresponding to a Custom_Category SHALL contain exactly one delete button.

**Validates: Requirements 2.1, 2.2, 7.2**

---

### Property 5: Deletion of a category with no transactions removes it completely

*For any* custom category name that has zero associated transactions in `state.transactions`, calling `handleDeleteCategory` with that name SHALL remove the name from `state.categories`, remove it from localStorage, and remove the corresponding `<option>` from `#item-category`.

**Validates: Requirements 2.3, 2.4**

---

### Property 6: Confirmed deletion reassigns all affected transactions to "Uncategorized"

*For any* custom category name that has one or more associated transactions, when `window.confirm` returns `true`, calling `handleDeleteCategory` SHALL reassign every transaction whose `category` equals that name to `"Uncategorized"`, persist the updated transactions to localStorage, and remove the category from `state.categories` and localStorage.

**Validates: Requirements 2.6**

---

### Property 7: Cancelled deletion leaves state unchanged

*For any* custom category name with any number of associated transactions, when `window.confirm` returns `false`, calling `handleDeleteCategory` SHALL leave `state.categories`, `state.transactions`, and localStorage in exactly the same state as before the call.

**Validates: Requirements 2.7**

---

### Property 8: Category persistence round-trip

*For any* array of custom category name strings written to localStorage under `"expense_categories"`, calling `initCategories` SHALL produce a `state.categories` equal to `DEFAULT_CATEGORIES` concatenated with those custom names, and the `#item-category` dropdown SHALL contain options for all of them.

**Validates: Requirements 3.1, 3.2, 7.3**

---

### Property 9: Dropdown order is defaults-first, then customs in insertion order

*For any* sequence of `handleAddCategory` calls with valid names `[c1, c2, ..., cn]`, the options in `#item-category` (excluding the placeholder) SHALL appear in the order `["Food", "Transport", "Fun", c1, c2, ..., cn]`.

**Validates: Requirements 4.1**

---

### Property 10: Distinct colors per category

*For any* set of category names in `state.categories`, calling `getCategoryColor` on each name SHALL return a set of colors with no duplicates.

**Validates: Requirements 5.1**

---

### Property 11: Consistent color per category name within a session

*For any* category name present in `state.categories`, calling `getCategoryColor` with that name multiple times within the same session SHALL always return the same color string.

**Validates: Requirements 5.4, 5.5**

---

### Property 12: Sort treats all categories equally

*For any* array of transactions containing a mix of Default_Category and Custom_Category values, `sortTransactions` with `"category-asc"` SHALL produce an array sorted in ascending lexicographic order of `category`, and `"category-desc"` SHALL produce descending order, with no special treatment for any category name.

**Validates: Requirements 6.1, 6.2, 6.3**

---

### Property 13: Category manager displays all active categories

*For any* value of `state.categories`, after calling `renderCategoryManager`, the `#category-list` element SHALL contain exactly `state.categories.length` list items, one for each category name.

**Validates: Requirements 7.1**

---

## Error Handling

### Invalid category name input
- Empty string or whitespace-only: `validateCategoryName` returns an error; `#category-errors` is populated; state and storage are not touched.
- Duplicate name (case-insensitive): same path as above with a different error message.
- After a successful add, `#category-errors` is cleared.

### Deletion with transactions
- `handleDeleteCategory` counts transactions in the target category.
- If count > 0, calls `window.confirm("Deleting '<name>' will reassign X transaction(s) to 'Uncategorized'. Continue?")`.
- If confirmed: reassign → `saveToStorage` → remove from `state.categories` → `saveCategoriesToStorage` → re-render all views.
- If cancelled: return immediately, no state change.

### Malformed or unavailable localStorage for categories
- `loadCategoriesFromStorage` returns `null` on parse error or storage exception.
- `initCategories` treats `null` as a signal to fall back to `DEFAULT_CATEGORIES` only and calls `showStorageWarning()` (the existing banner function).
- The app remains fully functional with only the three defaults.

### "Uncategorized" transactions
- Transactions reassigned to `"Uncategorized"` will appear in the transaction list with that label.
- `aggregateByCategory` will include an `"Uncategorized"` bucket if any such transactions exist, and the chart will show a slice for it using a neutral color (e.g., `"#94a3b8"`, the muted text color).
- `"Uncategorized"` is never added to `state.categories` and never appears in the dropdown.

---

## Testing Strategy

### Unit Tests (example-based)

Focus on specific scenarios and edge cases:

- `validateCategoryName("")` returns an error
- `validateCategoryName("  \t\n  ")` returns an error
- `validateCategoryName("Food")` (case-insensitive duplicate) returns an error
- `validateCategoryName("food")` (lowercase duplicate) returns an error
- `validateCategoryName("Groceries")` with no existing "Groceries" returns valid
- `loadCategoriesFromStorage` with malformed JSON returns `null`
- `loadCategoriesFromStorage` with missing key returns `[]`
- `renderCategoryDropdown` with empty custom list renders exactly 4 options (placeholder + 3 defaults)
- `renderCategoryManager` default categories have no delete button
- Dropdown resets to placeholder when selected category is deleted (Requirement 4.5)
- `window.confirm` is called with the correct transaction count in the message (Requirement 2.5)

### Property-Based Tests

Using a property-based testing library (e.g., [fast-check](https://github.com/dubzzz/fast-check) for JavaScript), each property test runs a minimum of 100 iterations.

Each test is tagged with a comment in the format:
`// Feature: custom-categories, Property N: <property text>`

| Property | Generator | Assertion |
|---|---|---|
| P1: Add round-trip | Random valid non-duplicate strings | `state.categories` contains name; dropdown has option |
| P2: Whitespace rejected | Random whitespace-only strings | State unchanged; error shown |
| P3: Duplicate rejected | Random case variants of existing names | State unchanged; error shown |
| P4: Delete control visibility | Random sets of custom categories | Default rows: no delete btn; custom rows: has delete btn |
| P5: Delete no-transaction removal | Random custom category names, no transactions | Removed from state, storage, dropdown |
| P6: Confirmed deletion reassigns | Random categories with random transaction counts | All affected transactions → "Uncategorized"; persisted |
| P7: Cancelled deletion no-op | Random categories with transactions | State and storage unchanged |
| P8: Persistence round-trip | Random arrays of category name strings | `initCategories` restores them correctly |
| P9: Dropdown order | Random sequences of add operations | Options in correct order |
| P10: Distinct colors | Random sets of category names (up to palette size) | All colors unique |
| P11: Consistent color | Random category names, multiple calls | Same color returned each time |
| P12: Sort equality | Random transactions with mixed category types | Correct alphabetical sort order |
| P13: Manager displays all | Random `state.categories` arrays | List item count equals categories length |

### Integration / Smoke Tests

- On page load with populated localStorage, all custom categories appear in the dropdown and category manager (manual verification or Playwright/Cypress smoke test).
- The chart renders a slice for each category with transactions, using the correct color.
- Dark mode applies correctly to the new `#category-manager` section.
