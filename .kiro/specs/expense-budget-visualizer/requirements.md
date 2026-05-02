# Requirements Document

## Introduction

The Expense & Budget Visualizer is a mobile-friendly web application that helps users track their daily spending. It runs entirely in the browser with no backend server, storing all data in the browser's Local Storage. The app displays a running total balance, a scrollable transaction history, and a pie chart that visualizes spending by category. It is built with plain HTML, CSS, and Vanilla JavaScript and is designed to be simple, fast, and visually clear on both desktop and mobile devices.

## Glossary

- **App**: The Expense & Budget Visualizer web application.
- **Transaction**: A single spending record consisting of an item name, a monetary amount, and a category.
- **Category**: One of three predefined spending classifications: Food, Transport, or Fun.
- **Balance**: The running total of all transaction amounts currently stored.
- **Transaction_List**: The scrollable UI component that displays all stored transactions.
- **Input_Form**: The UI component that accepts user input to create a new transaction.
- **Chart**: The pie chart UI component that visualizes spending distribution by category.
- **Storage**: The browser's Local Storage API used to persist transaction data client-side.
- **Validator**: The logic component responsible for checking that all required input fields are filled before a transaction is submitted.

---

## Requirements

### Requirement 1: Add a Transaction

**User Story:** As a user, I want to fill in a form with an item name, amount, and category so that I can record a new spending transaction.

#### Acceptance Criteria

1. THE Input_Form SHALL provide a text field for the item name, a numeric field for the amount, and a dropdown selector for the category (Food, Transport, Fun).
2. WHEN the user submits the Input_Form with all fields filled, THE App SHALL create a new Transaction and add it to the Transaction_List.
3. WHEN the user submits the Input_Form with all fields filled, THE App SHALL persist the new Transaction to Storage.
4. WHEN the user submits the Input_Form with all fields filled, THE Input_Form SHALL clear all fields and return to its default empty state.
5. IF the user submits the Input_Form with one or more fields empty, THEN THE Validator SHALL prevent submission and display an inline error message indicating which fields are required.
6. IF the user enters a non-positive or non-numeric value in the amount field, THEN THE Validator SHALL prevent submission and display an error message indicating that the amount must be a positive number.

---

### Requirement 2: View Transaction History

**User Story:** As a user, I want to see a scrollable list of all my recorded transactions so that I can review my spending history.

#### Acceptance Criteria

1. THE Transaction_List SHALL display each Transaction with its item name, amount, and category.
2. WHEN the App loads, THE Transaction_List SHALL render all Transactions previously persisted in Storage.
3. WHEN a new Transaction is added, THE Transaction_List SHALL update immediately to include the new Transaction without requiring a page reload.
4. WHILE the Transaction_List contains more items than fit in the visible area, THE Transaction_List SHALL be scrollable to allow the user to view all Transactions.

---

### Requirement 3: Delete a Transaction

**User Story:** As a user, I want to delete a transaction from the list so that I can remove incorrect or unwanted entries.

#### Acceptance Criteria

1. THE Transaction_List SHALL display a delete control for each Transaction.
2. WHEN the user activates the delete control for a Transaction, THE App SHALL remove that Transaction from the Transaction_List.
3. WHEN the user activates the delete control for a Transaction, THE App SHALL remove that Transaction from Storage.

---

### Requirement 4: Display Total Balance

**User Story:** As a user, I want to see my total spending balance at the top of the page so that I always know how much I have spent in total.

#### Acceptance Criteria

1. THE App SHALL display the Balance prominently at the top of the page.
2. WHEN the App loads, THE App SHALL calculate and display the Balance as the sum of all Transaction amounts persisted in Storage.
3. WHEN a Transaction is added, THE App SHALL recalculate and update the Balance immediately.
4. WHEN a Transaction is deleted, THE App SHALL recalculate and update the Balance immediately.
5. THE App SHALL display the Balance formatted as a monetary value with two decimal places and a currency symbol.

---

### Requirement 5: Visualize Spending by Category

**User Story:** As a user, I want to see a pie chart of my spending by category so that I can understand where my money is going.

#### Acceptance Criteria

1. THE Chart SHALL display spending distribution across all Categories as a pie chart.
2. WHEN the App loads, THE Chart SHALL render based on all Transactions persisted in Storage.
3. WHEN a Transaction is added, THE Chart SHALL update immediately to reflect the new spending distribution.
4. WHEN a Transaction is deleted, THE Chart SHALL update immediately to reflect the revised spending distribution.
5. THE Chart SHALL visually distinguish each Category using a distinct color.
6. THE Chart SHALL display a legend identifying each Category and its associated color.
7. WHILE no Transactions exist, THE Chart SHALL display a placeholder state indicating that no spending data is available.

---

### Requirement 6: Persist Data Across Sessions

**User Story:** As a user, I want my transactions to be saved so that my spending history is still available when I reopen the app.

#### Acceptance Criteria

1. WHEN a Transaction is created, THE App SHALL write the Transaction to Storage before updating the UI.
2. WHEN a Transaction is deleted, THE App SHALL remove the Transaction from Storage before updating the UI.
3. WHEN the App loads, THE App SHALL read all Transactions from Storage and restore the full application state including the Transaction_List, Balance, and Chart.
4. IF Storage is unavailable or returns malformed data, THEN THE App SHALL initialize with an empty Transaction_List and display a non-blocking warning message to the user.

---

### Requirement 7: Mobile-Friendly Layout

**User Story:** As a user, I want the app to work well on my phone so that I can track spending on the go.

#### Acceptance Criteria

1. THE App SHALL use a responsive layout that adapts to screen widths from 320px to 1920px without horizontal scrolling.
2. THE Input_Form, Transaction_List, Balance, and Chart SHALL each remain fully usable and readable on screens with a width of 375px or greater.
3. THE App SHALL use touch-friendly controls with tap targets of at least 44x44 CSS pixels for all interactive elements.

---

### Requirement 8: Browser Compatibility

**User Story:** As a user, I want the app to work in any modern browser so that I am not restricted to a specific platform.

#### Acceptance Criteria

1. THE App SHALL function correctly in the current stable release of Chrome, Firefox, Edge, and Safari.
2. THE App SHALL operate as a standalone web page without requiring a backend server or build process.
