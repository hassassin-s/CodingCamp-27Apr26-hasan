# Requirements Document

## Introduction

The Sort Transactions feature adds a sort control to the Expense & Budget Visualizer's transaction history section. Users can reorder the visible transaction list by amount (ascending or descending) or by category name (A–Z or Z–A). Sorting is a view-only operation — it never modifies the order in which transactions are stored in localStorage. The default view preserves the original insertion order. The sort preference is session-only and resets to the default on page reload. All changes are confined to the existing `js/app.js` and `css/style.css` files.

## Glossary

- **App**: The Expense & Budget Visualizer single-page web application.
- **Transaction**: A single spending record with an `id`, `name`, `amount`, and `category`.
- **Transaction_List**: The scrollable `<ul>` element (`#transaction-list`) that displays all transactions.
- **Sort_Control**: The UI element placed above the Transaction_List that lets the user choose a sort criterion and direction.
- **Sort_Criterion**: The field used to order transactions — either `amount` or `category`.
- **Sort_Direction**: The ordering direction — either ascending or descending.
- **Insertion_Order**: The original order in which transactions were added, as stored in `state.transactions` and localStorage.
- **Active_Sort**: The currently selected Sort_Criterion and Sort_Direction combination.
- **Storage**: The browser's localStorage API used to persist transaction data.
- **Sorter**: The logic component responsible for producing a sorted view of the transactions array without mutating it.

---

## Requirements

### Requirement 1: Sort Control UI

**User Story:** As a user, I want a sort control near the transaction list so that I can choose how to order my transactions.

#### Acceptance Criteria

1. THE Sort_Control SHALL be rendered inside `#history-section`, above the Transaction_List.
2. THE Sort_Control SHALL provide a dropdown or equivalent selector offering the following options: "Default (insertion order)", "Amount: Low to High", "Amount: High to Low", "Category: A–Z", "Category: Z–A".
3. WHEN the App loads, THE Sort_Control SHALL display "Default (insertion order)" as the selected option.
4. THE Sort_Control SHALL have a visible label that identifies its purpose to the user.
5. THE Sort_Control SHALL meet the minimum tap-target size of 44×44 CSS pixels for touch accessibility.

---

### Requirement 2: Sort by Amount

**User Story:** As a user, I want to sort my transactions by amount so that I can quickly find my largest or smallest expenses.

#### Acceptance Criteria

1. WHEN the user selects "Amount: Low to High" from the Sort_Control, THE Transaction_List SHALL re-render with transactions ordered from the smallest `amount` to the largest `amount`.
2. WHEN the user selects "Amount: High to Low" from the Sort_Control, THE Transaction_List SHALL re-render with transactions ordered from the largest `amount` to the smallest `amount`.
3. WHEN two transactions have equal `amount` values, THE Sorter SHALL preserve their relative Insertion_Order (stable sort).

---

### Requirement 3: Sort by Category

**User Story:** As a user, I want to sort my transactions by category so that I can see all expenses of the same type grouped together.

#### Acceptance Criteria

1. WHEN the user selects "Category: A–Z" from the Sort_Control, THE Transaction_List SHALL re-render with transactions ordered alphabetically by `category` from A to Z.
2. WHEN the user selects "Category: Z–A" from the Sort_Control, THE Transaction_List SHALL re-render with transactions ordered alphabetically by `category` from Z to A.
3. WHEN two transactions share the same `category`, THE Sorter SHALL preserve their relative Insertion_Order (stable sort).

---

### Requirement 4: Default (Insertion) Order

**User Story:** As a user, I want to be able to return to the original transaction order so that I can see my history in the sequence I entered it.

#### Acceptance Criteria

1. WHEN the user selects "Default (insertion order)" from the Sort_Control, THE Transaction_List SHALL re-render with transactions in their original Insertion_Order.
2. WHEN the App loads, THE Transaction_List SHALL render in Insertion_Order regardless of any sort option previously selected in a prior session.

---

### Requirement 5: Sort is View-Only

**User Story:** As a user, I want sorting to only affect what I see so that my saved transaction data is never reordered.

#### Acceptance Criteria

1. WHEN any sort option is applied, THE Sorter SHALL operate on a copy of `state.transactions` and SHALL NOT mutate `state.transactions`.
2. WHEN any sort option is applied, THE App SHALL NOT call `saveToStorage`.
3. WHEN a new Transaction is added while an Active_Sort is set, THE Transaction_List SHALL re-render using the Active_Sort applied to the updated `state.transactions`.
4. WHEN a Transaction is deleted while an Active_Sort is set, THE Transaction_List SHALL re-render using the Active_Sort applied to the updated `state.transactions`.

---

### Requirement 6: Sort Preference is Session-Only

**User Story:** As a user, I want the sort preference to reset when I reload the page so that I always start with my transactions in the order I added them.

#### Acceptance Criteria

1. THE App SHALL NOT persist the Active_Sort to Storage.
2. WHEN the App loads, THE Active_Sort SHALL be initialized to "Default (insertion order)" regardless of any prior session state.

---

### Requirement 7: Accessibility

**User Story:** As a user relying on assistive technology, I want the sort control to be accessible so that I can use it with a keyboard or screen reader.

#### Acceptance Criteria

1. THE Sort_Control SHALL be operable using keyboard navigation alone.
2. THE Sort_Control SHALL have an accessible label associated via a `<label>` element or `aria-label` attribute.
3. WHEN the sort order changes, THE Transaction_List SHALL update in a way that is perceivable to screen readers (the list content updates in the DOM).
