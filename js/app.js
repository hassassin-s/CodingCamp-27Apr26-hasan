/**
 * js/app.js
 * Main application file for the Expense & Budget Visualizer.
 *
 * Architecture: MVC pattern in a single file.
 *   - State:       Central state object
 *   - Model:       Pure functions for data manipulation
 *   - Storage:     localStorage read/write (added in Task 4)
 *   - View:        DOM rendering functions (added in Task 5)
 *   - Controller:  Event handlers and init (added in Task 6)
 */

// ─────────────────────────────────────────────────────────────
// Data Types
// ─────────────────────────────────────────────────────────────

/**
 * @typedef {Object} Transaction
 * @property {string} id        - Unique identifier (crypto.randomUUID() or Date.now().toString())
 * @property {string} name      - Item name (non-empty string)
 * @property {number} amount    - Positive number, stored as float
 * @property {string} category  - Any value from state.categories, or "Uncategorized"
 */

/**
 * @typedef {Object} CategoryTotals
 * @property {number} Food
 * @property {number} Transport
 * @property {number} Fun
 */

// ─────────────────────────────────────────────────────────────
// State
// ─────────────────────────────────────────────────────────────

/** @type {{ transactions: Transaction[], chart: import('chart.js').Chart | null, activeSort: string, categories: string[] }} */
const state = {
  transactions: [],
  chart: null,
  activeSort: "default",
  categories: [],
};

// ─────────────────────────────────────────────────────────────
// Model Functions
// ─────────────────────────────────────────────────────────────

/** Valid category values */
// const VALID_CATEGORIES = ["Food", "Transport", "Fun"];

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

/**
 * Validates transaction input fields.
 *
 * @param {string} name     - Item name from the form
 * @param {string|number} amount   - Amount value from the form
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateTransaction(name, amount) {
  const errors = [];

  // Validate name: must be a non-empty string after trimming
  if (typeof name !== "string" || name.trim() === "") {
    errors.push("Item name is required.");
  }

  // Validate amount: must be numeric and greater than zero
  const parsed = parseFloat(amount);
  if (amount === "" || amount === null || amount === undefined || isNaN(parsed) || parsed <= 0) {
    errors.push("Amount must be a positive number.");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Creates a new Transaction object.
 *
 * @param {string} name     - Item name (will be trimmed)
 * @param {string|number} amount   - Amount (will be parsed as float)
 * @param {string} category - Any value from state.categories
 * @returns {Transaction}
 */
function addTransaction(name, amount, category) {
  return {
    id: (typeof crypto !== "undefined" && crypto.randomUUID)
      ? crypto.randomUUID()
      : Date.now().toString(),
    name: name.trim(),
    amount: parseFloat(amount),
    category,
  };
}

/**
 * Returns a new array with the specified transaction removed.
 * Pure function — does not mutate the input array.
 *
 * @param {string} id                    - ID of the transaction to remove
 * @param {Transaction[]} transactions   - Current transactions array
 * @returns {Transaction[]}
 */
function deleteTransaction(id, transactions) {
  return transactions.filter((tx) => tx.id !== id);
}

/**
 * Calculates the total balance as the sum of all transaction amounts.
 *
 * @param {Transaction[]} transactions
 * @returns {number}
 */
function calculateBalance(transactions) {
  return transactions.reduce((sum, tx) => sum + tx.amount, 0);
}

/**
 * Returns the hex color string for a given category name.
 * Default categories use fixed colors; custom categories are assigned
 * a color from CATEGORY_COLORS based on their index in state.categories.
 * "Uncategorized" and any unrecognized name return a muted fallback color.
 *
 * @param {string} categoryName
 * @returns {string} Hex color string
 */
function getCategoryColor(categoryName) {
  if (categoryName === "Food") return "#4ade80";
  if (categoryName === "Transport") return "#60a5fa";
  if (categoryName === "Fun") return "#facc15";

  const index = state.categories.indexOf(categoryName);
  if (index >= DEFAULT_CATEGORIES.length) {
    const colorIndex = (index - DEFAULT_CATEGORIES.length) % CATEGORY_COLORS.length;
    return CATEGORY_COLORS[colorIndex];
  }

  // "Uncategorized" or any unrecognized name
  return "#94a3b8";
}

/**
 * Validates a proposed new category name against the current state.
 *
 * @param {string} name - The raw input value from the user
 * @returns {{ valid: boolean, error: string | null }}
 */
function validateCategoryName(name) {
  if (typeof name !== "string" || name.trim() === "") {
    return { valid: false, error: "Category name is required." };
  }

  const trimmed = name.trim().toLowerCase();
  const duplicate = state.categories.some(c => c.toLowerCase() === trimmed);
  if (duplicate) {
    return { valid: false, error: "Category already exists." };
  }

  return { valid: true, error: null };
}

/**
 * Aggregates transaction amounts grouped by category.
 * Builds totals dynamically from state.categories and accumulates
 * an "Uncategorized" bucket for transactions not in state.categories.
 *
 * @param {Transaction[]} transactions
 * @returns {Object.<string, number>}
 */
function aggregateByCategory(transactions) {
  const totals = {};
  for (const cat of state.categories) {
    totals[cat] = 0;
  }
  totals["Uncategorized"] = 0;
  for (const t of transactions) {
    if (state.categories.includes(t.category)) {
      totals[t.category] += t.amount;
    } else {
      totals["Uncategorized"] += t.amount;
    }
  }
  return totals;
}

/**
 * Returns a sorted copy of the transactions array. Never mutates the input.
 * Uses the tag-with-index pattern to guarantee a stable sort regardless of
 * the JavaScript engine's native Array.prototype.sort stability guarantees.
 *
 * @param {Transaction[]} transactions
 * @param {"default"|"amount-asc"|"amount-desc"|"category-asc"|"category-desc"} sortKey
 * @returns {Transaction[]}
 */
function sortTransactions(transactions, sortKey) {
  if (sortKey === "default") return transactions.slice();

  return transactions
    .slice()                          // copy — never mutate original
    .map((tx, i) => ({ tx, i }))      // tag with original index for stable tie-break
    .sort((a, b) => {
      let primary = 0;

      if (sortKey === "amount-asc") {
        primary = a.tx.amount - b.tx.amount;
      } else if (sortKey === "amount-desc") {
        primary = b.tx.amount - a.tx.amount;
      } else if (sortKey === "category-asc") {
        primary = a.tx.category.localeCompare(b.tx.category);
      } else if (sortKey === "category-desc") {
        primary = b.tx.category.localeCompare(a.tx.category);
      }
      // Unknown sort key: primary stays 0, tie-break preserves insertion order

      return primary !== 0 ? primary : a.i - b.i;
    })
    .map(({ tx }) => tx);             // unwrap
}

// ─── Storage Functions ───

/**
 * Serializes the transactions array to JSON and writes it to localStorage.
 * Errors are caught and logged to the console without crashing the app.
 *
 * @param {Transaction[]} transactions
 * @returns {void}
 */
function saveToStorage(transactions) {
  try {
    localStorage.setItem("expense_transactions", JSON.stringify(transactions));
  } catch (err) {
    console.error("saveToStorage: failed to write to localStorage.", err);
  }
}

/**
 * Reads and parses the transactions array from localStorage.
 * Returns an empty array if the key is simply missing (first visit).
 * Returns null only if storage is unavailable or the stored JSON is malformed.
 *
 * @returns {Transaction[] | null}
 */
function loadFromStorage() {
  try {
    const raw = localStorage.getItem("expense_transactions");
    if (raw === null) {
      // Key doesn't exist yet — normal first-visit state, not an error
      return [];
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error("loadFromStorage: failed to read from localStorage.", err);
    return null;
  }
}

/**
 * Persists only the custom categories (state.categories minus DEFAULT_CATEGORIES)
 * to localStorage under "expense_categories".
 * @param {string[]} categories - Full active category list
 */
function saveCategoriesToStorage(categories) {
  try {
    const custom = categories.filter(c => !DEFAULT_CATEGORIES.includes(c));
    localStorage.setItem("expense_categories", JSON.stringify(custom));
  } catch (err) {
    console.error("Failed to save categories to storage:", err);
  }
}

/**
 * Reads custom categories from localStorage.
 * Returns [] on missing key (first visit).
 * Returns null on parse error or unavailable storage.
 * @returns {string[] | null}
 */
function loadCategoriesFromStorage() {
  try {
    const raw = localStorage.getItem("expense_categories");
    if (raw === null) return [];
    return JSON.parse(raw);
  } catch (err) {
    console.error("Failed to load categories from storage:", err);
    return null;
  }
}

// ─── View Functions ───

/**
 * Updates the #balance-display element with the formatted balance.
 * Requirements: 4.1, 4.5
 *
 * @param {number} balance
 * @returns {void}
 */
function renderBalance(balance) {
  const el = document.getElementById("balance-display");
  if (el) {
    el.textContent = "$" + balance.toFixed(2);
  }
}

/**
 * Rebuilds #transaction-list with one <li> per transaction.
 * Each item shows name, amount, category, and a delete button.
 * Requirements: 2.1, 2.3, 3.1
 *
 * @param {Transaction[]} transactions
 * @returns {void}
 */
function renderTransactionList(transactions) {
  const sorted = sortTransactions(transactions, state.activeSort);
  const list = document.getElementById("transaction-list");
  if (!list) return;

  list.innerHTML = "";

  for (const tx of sorted) {
    const li = document.createElement("li");

    // Info group
    const info = document.createElement("div");
    info.className = "tx-info";

    const name = document.createElement("span");
    name.className = "tx-name";
    name.textContent = tx.name;

    info.appendChild(name);

    // Amount
    const amount = document.createElement("span");
    amount.className = "tx-amount";
    amount.textContent = "$" + tx.amount.toFixed(2);

    // Category badge
    const category = document.createElement("span");
    category.className = "tx-category";
    category.setAttribute("data-category", tx.category);
    category.textContent = tx.category;

    // Delete button
    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.setAttribute("data-id", tx.id);
    deleteBtn.setAttribute("aria-label", "Delete " + tx.name);
    deleteBtn.textContent = "×";

    li.appendChild(info);
    li.appendChild(amount);
    li.appendChild(category);
    li.appendChild(deleteBtn);

    list.appendChild(li);
  }
}

/**
 * Creates or updates the Chart.js pie chart on #spending-chart.
 * Shows #chart-placeholder when all totals are zero; shows the canvas otherwise.
 * Stores the Chart.js instance in state.chart.
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7
 *
 * @returns {void}
 */
function renderChart() {
  try {
    const canvas = document.getElementById("spending-chart");
    const placeholder = document.getElementById("chart-placeholder");
    if (!canvas || !placeholder) return;

    const categoryTotals = aggregateByCategory(state.transactions);

    // Check if all values sum to zero
    const totalSum = Object.values(categoryTotals).reduce((sum, v) => sum + v, 0);

    if (totalSum === 0) {
      canvas.hidden = true;
      placeholder.hidden = false;
      // Destroy existing chart if present so it doesn't linger
      if (state.chart) {
        state.chart.destroy();
        state.chart = null;
      }
      return;
    }

    canvas.hidden = false;
    placeholder.hidden = true;

    // Build dynamic labels, data, and colors — filter out zero-value entries
    const labels = [];
    const data = [];
    const colors = [];
    for (const [name, total] of Object.entries(categoryTotals)) {
      if (total !== 0) {
        labels.push(name);
        data.push(total);
        colors.push(getCategoryColor(name));
      }
    }

    if (state.chart) {
      // Update existing chart in place
      state.chart.data.labels = labels;
      state.chart.data.datasets[0].data = data;
      state.chart.data.datasets[0].backgroundColor = colors;
      state.chart.update();
    } else {
      // Create a new chart instance
      state.chart = new Chart(canvas, {
        type: "pie",
        data: {
          labels,
          datasets: [
            {
              data,
              backgroundColor: colors,
              borderWidth: 2,
              borderColor: "#ffffff",
            },
          ],
        },
        options: {
          responsive: true,
          plugins: {
            legend: {
              display: true,
              position: "bottom",
            },
          },
        },
      });
    }
  } catch (err) {
    console.error("renderChart: failed to render chart.", err);
  }
}

/**
 * Displays validation error strings inside #form-errors.
 * Clears the element when the errors array is empty.
 * Requirements: 1.5, 1.6
 *
 * @param {string[]} errors
 * @returns {void}
 */
function renderValidationErrors(errors) {
  const el = document.getElementById("form-errors");
  if (!el) return;

  if (errors.length === 0) {
    el.innerHTML = "";
    return;
  }

  const ul = document.createElement("ul");
  for (const msg of errors) {
    const li = document.createElement("li");
    li.textContent = msg;
    ul.appendChild(li);
  }

  el.innerHTML = "";
  el.appendChild(ul);
}

/**
 * Resets all fields of #transaction-form to empty/default values.
 * Requirements: 1.4
 *
 * @returns {void}
 */
function clearForm() {
  const form = document.getElementById("transaction-form");
  if (form) {
    form.reset();
  }
}

/**
 * Injects a non-blocking warning banner into the DOM indicating
 * that storage is unavailable or data could not be loaded.
 * Only injects once — checks for existing element before inserting.
 * Requirements: 6.4
 *
 * @returns {void}
 */
function showStorageWarning() {
  if (document.getElementById("storage-warning")) {
    return; // Already injected
  }

  const banner = document.createElement("div");
  banner.id = "storage-warning";
  banner.textContent =
    "⚠️ Storage is unavailable or data could not be loaded. Your transactions will not be saved this session.";

  const main = document.querySelector("main");
  if (main) {
    document.body.insertBefore(banner, main);
  } else {
    document.body.insertAdjacentElement("afterbegin", banner);
  }
}

/**
 * Rebuilds the #item-category <select> from scratch using state.categories.
 * Preserves the current selection if it still exists; otherwise resets to placeholder.
 * Requirements: 1.4, 2.4, 4.1, 4.2, 4.3, 4.4, 4.5
 */
function renderCategoryDropdown() {
  const select = document.getElementById("item-category");
  if (!select) return;
  const previousValue = select.value;
  select.innerHTML = "";
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.disabled = true;
  placeholder.selected = true;
  placeholder.textContent = "Select category";
  select.appendChild(placeholder);
  for (const cat of state.categories) {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    select.appendChild(opt);
  }
  // Restore previous selection if it still exists
  if (previousValue && state.categories.includes(previousValue)) {
    select.value = previousValue;
  } else {
    select.value = "";
  }
}

/**
 * Rebuilds the #category-list <ul> from scratch using state.categories.
 * Default categories get a badge; custom categories get a delete button.
 * Requirements: 2.1, 2.2, 7.1, 7.2, 7.3, 7.4
 */
function renderCategoryManager() {
  const list = document.getElementById("category-list");
  if (!list) return;
  list.innerHTML = "";
  for (const cat of state.categories) {
    const li = document.createElement("li");
    const nameSpan = document.createElement("span");
    nameSpan.className = "category-name";
    nameSpan.textContent = cat;
    li.appendChild(nameSpan);
    if (DEFAULT_CATEGORIES.includes(cat)) {
      const badge = document.createElement("span");
      badge.className = "default-badge";
      badge.textContent = "Default";
      li.appendChild(badge);
    } else {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "delete-category-btn";
      btn.dataset.category = cat;
      btn.textContent = "×";
      btn.setAttribute("aria-label", `Delete category ${cat}`);
      li.appendChild(btn);
    }
    list.appendChild(li);
  }
}

// ─── Theme_Manager Functions ───

/**
 * Reads the stored theme preference from localStorage.
 * Returns "light" or "dark" if a valid value is found, otherwise null.
 * Requirements: 4.2, 4.3
 *
 * @returns {"light" | "dark" | null}
 */
function loadTheme() {
  try {
    const stored = localStorage.getItem("expense_theme");
    if (stored === "light" || stored === "dark") return stored;
    return null;
  } catch (e) {
    return null;
  }
}

/**
 * Persists the given theme preference to localStorage.
 * Errors are caught and logged without crashing the app.
 * Requirements: 4.1
 *
 * @param {"light" | "dark"} theme
 * @returns {void}
 */
function saveTheme(theme) {
  try {
    localStorage.setItem("expense_theme", theme);
  } catch (e) {
    console.error("Failed to save theme preference:", e);
  }
}

/**
 * Detects the OS-level color scheme preference via matchMedia.
 * Returns "dark" if the OS prefers dark mode, otherwise "light".
 * Falls back to "light" when matchMedia is not supported.
 * Requirements: 5.1, 5.2, 5.3
 *
 * @returns {"light" | "dark"}
 */
function detectOSPreference() {
  if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
}

/**
 * Applies the given theme to the document and updates the toggle button.
 * Sets data-theme on <html>, updates the button icon and aria-label,
 * and triggers a chart theme update.
 * Requirements: 1.2, 1.3, 1.6, 1.7, 3.1, 8.4
 *
 * @param {"light" | "dark"} theme
 * @returns {void}
 */
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const btn = document.getElementById("theme-toggle");
  if (!btn) {
    console.warn("theme-toggle button not found");
    return;
  }
  if (theme === "dark") {
    btn.textContent = "☀️";
    btn.setAttribute("aria-label", "Switch to light mode");
  } else {
    btn.textContent = "🌙";
    btn.setAttribute("aria-label", "Switch to dark mode");
  }
  updateChartTheme(theme);
}

/**
 * Updates the Chart.js pie chart's dataset border color to match the active theme.
 * No-ops safely when state.chart is null (no transactions rendered yet).
 * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5
 *
 * @param {"light" | "dark"} theme
 * @returns {void}
 */
function updateChartTheme(theme) {
  if (!state.chart) return;
  state.chart.data.datasets[0].borderColor = theme === "light" ? "#ffffff" : "#1e293b";
  state.chart.update();
}

/**
 * Handles the toggle button click: reads the current theme, flips it,
 * applies the new theme, and persists it to storage.
 * Requirements: 1.2, 4.1
 *
 * @returns {void}
 */
function handleThemeToggle() {
  const current = document.documentElement.getAttribute("data-theme");
  const newTheme = current === "dark" ? "light" : "dark";
  applyTheme(newTheme);
  saveTheme(newTheme);
}

/**
 * Initializes the theme on page load.
 * Uses the stored preference if available; otherwise falls back to OS preference.
 * Requirements: 4.2, 4.3, 5.1, 5.2, 5.3, 5.4
 *
 * @returns {void}
 */
function initTheme() {
  const stored = loadTheme();
  if (stored) {
    applyTheme(stored);
  } else {
    applyTheme(detectOSPreference());
  }
}

// ─── Controller Functions ───

/**
 * Handles the form submit event to add a new transaction.
 * Validates input, updates state, persists to storage, and re-renders all views.
 * Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 2.3, 4.3, 5.3
 *
 * @param {Event} event
 * @returns {void}
 */
function handleAddTransaction(event) {
  event.preventDefault();

  const name = document.getElementById("item-name").value;
  const amount = document.getElementById("item-amount").value;
  const category = document.getElementById("item-category").value;

  const { valid, errors } = validateTransaction(name, amount, category);

  if (!valid) {
    renderValidationErrors(errors);
    return;
  }

  const transaction = addTransaction(name, amount, category);
  state.transactions.push(transaction);
  saveToStorage(state.transactions);

  renderValidationErrors([]);
  clearForm();
  renderTransactionList(state.transactions);
  renderBalance(calculateBalance(state.transactions));
  renderChart();
}

/**
 * Handles deletion of a transaction by its ID.
 * Updates state, persists to storage, and re-renders all views.
 * Requirements: 3.2, 3.3, 4.4, 5.4, 6.2
 *
 * @param {string} id - The ID of the transaction to delete
 * @returns {void}
 */
function handleDeleteTransaction(id) {
  state.transactions = deleteTransaction(id, state.transactions);
  saveToStorage(state.transactions);
  renderTransactionList(state.transactions);
  renderBalance(calculateBalance(state.transactions));
  renderChart();
}

/**
 * Handles the "Add" button click in the Category_Manager.
 * Validates the input, updates state, persists, and re-renders.
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6
 */
function handleAddCategory() {
  const input = document.getElementById("category-input");
  const errorsEl = document.getElementById("category-errors");
  if (!input || !errorsEl) return;

  const result = validateCategoryName(input.value);
  if (!result.valid) {
    errorsEl.textContent = result.error;
    return;
  }

  errorsEl.textContent = "";
  state.categories.push(input.value.trim());
  saveCategoriesToStorage(state.categories);
  renderCategoryDropdown();
  renderCategoryManager();
  input.value = "";
}

/**
 * Handles deletion of a custom category.
 * If transactions exist in that category, prompts for confirmation first.
 * Requirements: 2.3, 2.4, 2.5, 2.6, 2.7
 * @param {string} name - The category name to delete
 */
function handleDeleteCategory(name) {
  const affectedCount = state.transactions.filter(t => t.category === name).length;

  if (affectedCount > 0) {
    const confirmed = window.confirm(
      `Deleting "${name}" will reassign ${affectedCount} transaction(s) to "Uncategorized". Continue?`
    );
    if (!confirmed) return;
  }

  // Reassign affected transactions
  for (const t of state.transactions) {
    if (t.category === name) {
      t.category = "Uncategorized";
    }
  }
  saveToStorage(state.transactions);

  // Remove from state
  state.categories = state.categories.filter(c => c !== name);
  saveCategoriesToStorage(state.categories);

  // Re-render all dependent views
  renderCategoryDropdown();
  renderCategoryManager();
  renderTransactionList(state.transactions);
  renderChart();
}

/**
 * Initializes the category state from localStorage and renders the category UI.
 * Falls back to DEFAULT_CATEGORIES if storage is unavailable or malformed.
 * Requirements: 3.1, 3.2, 3.3, 7.3
 */
function initCategories() {
  const loaded = loadCategoriesFromStorage();
  if (loaded === null) {
    showStorageWarning();
    state.categories = [...DEFAULT_CATEGORIES];
  } else {
    state.categories = [...DEFAULT_CATEGORIES, ...loaded];
  }
  renderCategoryDropdown();
  renderCategoryManager();
}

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

/**
 * Initializes the application: loads persisted data, attaches event listeners,
 * and renders the initial UI state.
 * Requirements: 2.2, 4.2, 5.2, 6.3, 6.4
 *
 * @returns {void}
 */
function init() {
  initTheme();

  const themeToggleBtn = document.getElementById("theme-toggle");
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", handleThemeToggle);
  }

  // Initialize categories before loading transactions so the dropdown is ready
  initCategories();

  // Attach click listener for adding a new category
  const addCategoryBtn = document.getElementById("add-category-btn");
  if (addCategoryBtn) {
    addCategoryBtn.addEventListener("click", handleAddCategory);
  }

  // Attach keydown listener on category input so pressing Enter adds the category
  const categoryInput = document.getElementById("category-input");
  if (categoryInput) {
    categoryInput.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        handleAddCategory();
      }
    });
  }

  // Attach delegated click listener on #category-list for delete buttons
  const categoryList = document.getElementById("category-list");
  if (categoryList) {
    categoryList.addEventListener("click", function (event) {
      if (event.target.classList.contains("delete-category-btn")) {
        const name = event.target.dataset.category;
        if (name) {
          handleDeleteCategory(name);
        }
      }
    });
  }

  const loaded = loadFromStorage();

  if (loaded === null) {
    showStorageWarning();
    state.transactions = [];
  } else {
    state.transactions = loaded;
  }

  // Attach submit listener for adding transactions
  const form = document.getElementById("transaction-form");
  if (form) {
    form.addEventListener("submit", handleAddTransaction);
  }

  // Attach delegated click listener for deleting transactions
  const list = document.getElementById("transaction-list");
  if (list) {
    list.addEventListener("click", function (event) {
      const id = event.target.dataset.id;
      if (id) {
        handleDeleteTransaction(id);
      }
    });
  }

  // Attach change listener for the sort control
  const sortControl = document.getElementById("sort-control");
  if (sortControl) {
    sortControl.addEventListener("change", handleSortChange);
  }

  renderTransactionList(state.transactions);
  renderBalance(calculateBalance(state.transactions));
  renderChart();
}

// Start the app
init();
