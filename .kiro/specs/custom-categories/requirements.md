# Requirements Document

## Introduction

The Custom Categories feature extends the Expense & Budget Visualizer by allowing users to define their own spending categories beyond the three built-in defaults (Food, Transport, Fun). Users can add new categories, delete the ones they created, and have those categories participate fully in the transaction form, pie chart, sort controls, and localStorage persistence — all without any backend or build process.

## Glossary

- **App**: The Expense & Budget Visualizer single-page web application.
- **Category**: A label attached to a transaction that classifies its spending type.
- **Default_Category**: One of the three built-in, non-deletable categories: Food, Transport, or Fun.
- **Custom_Category**: A user-defined category created at runtime, stored in localStorage, and deletable by the user.
- **Category_Manager**: The UI component and associated logic responsible for adding and deleting Custom_Categories.
- **Category_Store**: The localStorage entry (key: `"expense_categories"`) that persists the list of Custom_Categories across sessions.
- **Transaction**: A single spending record consisting of an item name, a monetary amount, and a category.
- **Transaction_List**: The scrollable UI component that displays all stored transactions.
- **Input_Form**: The UI component that accepts user input to create a new transaction.
- **Chart**: The pie chart UI component that visualizes spending distribution by category.
- **Sort_Control**: The dropdown that controls the sort order of the Transaction_List.
- **Validator**: The logic component responsible for checking that all required input fields are filled before a transaction is submitted.
- **Storage**: The browser's localStorage API used to persist data client-side.

---

## Requirements

### Requirement 1: Add a Custom Category

**User Story:** As a user, I want to type a new category name and add it to the app so that I can classify transactions beyond the three built-in categories.

#### Acceptance Criteria

1. THE Category_Manager SHALL provide a text input field and an "Add" button for creating a new Custom_Category.
2. WHEN the user submits a non-empty category name via the Category_Manager, THE App SHALL add the new Custom_Category to the active category list.
3. WHEN a Custom_Category is added, THE App SHALL persist it to the Category_Store before updating the UI.
4. WHEN a Custom_Category is added, THE Input_Form category dropdown SHALL immediately include the new Custom_Category as a selectable option.
5. IF the user submits an empty or whitespace-only category name, THEN THE Validator SHALL prevent the addition and display an inline error message indicating that a category name is required.
6. IF the user submits a category name that already exists (case-insensitive match against all Default_Categories and Custom_Categories), THEN THE Validator SHALL prevent the addition and display an inline error message indicating that the category already exists.

---

### Requirement 2: Delete a Custom Category

**User Story:** As a user, I want to delete a custom category I no longer need so that I can keep my category list tidy.

#### Acceptance Criteria

1. THE Category_Manager SHALL display a delete control next to each Custom_Category in the category list.
2. THE Category_Manager SHALL NOT display a delete control next to any Default_Category (Food, Transport, Fun).
3. WHEN the user activates the delete control for a Custom_Category that has no associated transactions, THE App SHALL remove that Custom_Category from the active category list and from the Category_Store.
4. WHEN the user activates the delete control for a Custom_Category that has no associated transactions, THE Input_Form category dropdown SHALL immediately remove that Custom_Category as a selectable option.
5. WHEN the user activates the delete control for a Custom_Category that has one or more associated transactions, THE App SHALL display a confirmation warning that describes how many transactions will be affected before proceeding.
6. IF the user confirms deletion of a Custom_Category that has associated transactions, THEN THE App SHALL reassign all transactions in that category to a designated fallback category ("Uncategorized") and persist the updated transactions to Storage.
7. IF the user cancels the deletion confirmation, THEN THE App SHALL leave the Custom_Category and all associated transactions unchanged.

---

### Requirement 3: Persist Custom Categories Across Sessions

**User Story:** As a user, I want my custom categories to still be available after I close and reopen the app so that I do not have to re-enter them every session.

#### Acceptance Criteria

1. WHEN the App loads, THE App SHALL read Custom_Categories from the Category_Store and restore them to the active category list.
2. WHEN the App loads, THE Input_Form category dropdown SHALL include all restored Custom_Categories in addition to the three Default_Categories.
3. IF the Category_Store is unavailable or contains malformed data, THEN THE App SHALL initialize with only the three Default_Categories and display a non-blocking warning message to the user.
4. THE App SHALL write to the Category_Store before updating any UI element that depends on the category list.

---

### Requirement 4: Dynamic Category Dropdown

**User Story:** As a user, I want the category dropdown in the transaction form to always reflect the current list of categories so that I can assign any available category to a new transaction.

#### Acceptance Criteria

1. THE Input_Form category dropdown SHALL always contain exactly the Default_Categories followed by all Custom_Categories in the order they were added.
2. WHEN a Custom_Category is added, THE Input_Form category dropdown SHALL append the new option without requiring a page reload.
3. WHEN a Custom_Category is deleted, THE Input_Form category dropdown SHALL remove the corresponding option without requiring a page reload.
4. THE Input_Form category dropdown SHALL include a non-selectable placeholder option (e.g., "Select category") as the first option.
5. IF the currently selected option in the Input_Form category dropdown is deleted, THEN THE Input_Form SHALL reset the dropdown selection to the placeholder option.

---

### Requirement 5: Dynamic Chart Colors for Custom Categories

**User Story:** As a user, I want the pie chart to display a distinct color for each custom category so that I can visually distinguish my spending across all categories.

#### Acceptance Criteria

1. THE Chart SHALL assign a distinct color to each Custom_Category that does not duplicate any color already assigned to a Default_Category or another Custom_Category currently displayed.
2. WHEN a Custom_Category is added, THE Chart SHALL update to include a new slice for that category if it has a non-zero spending total.
3. WHEN a Custom_Category is deleted, THE Chart SHALL update to remove the corresponding slice.
4. THE Chart SHALL maintain consistent color assignments for each category across re-renders within the same session.
5. WHEN the App loads, THE Chart SHALL render with the same color assignments that were active in the previous session for any persisted Custom_Categories.

---

### Requirement 6: Sort Control Compatibility

**User Story:** As a user, I want the sort-by-category feature to work correctly with custom categories so that I can organize my transaction list regardless of which categories I use.

#### Acceptance Criteria

1. WHEN the Sort_Control is set to "Category: A–Z", THE Transaction_List SHALL sort all transactions alphabetically by category name, including Custom_Categories, in ascending order.
2. WHEN the Sort_Control is set to "Category: Z–A", THE Transaction_List SHALL sort all transactions alphabetically by category name, including Custom_Categories, in descending order.
3. THE Transaction_List sort behavior SHALL treat Default_Categories and Custom_Categories identically when sorting by category.

---

### Requirement 7: Category List Display

**User Story:** As a user, I want to see all my current categories listed in one place so that I can manage them easily.

#### Acceptance Criteria

1. THE Category_Manager SHALL display all Default_Categories and all Custom_Categories in a visible list within the UI.
2. THE Category_Manager SHALL visually distinguish Default_Categories from Custom_Categories (e.g., via a label or the absence of a delete control).
3. WHEN the App loads, THE Category_Manager SHALL render the full category list including all Custom_Categories restored from the Category_Store.
4. WHEN a Custom_Category is added or deleted, THE Category_Manager SHALL update the displayed list immediately without requiring a page reload.
