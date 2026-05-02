# Implementation Plan: Dark / Light Mode Toggle

## Overview

All changes are confined to the three existing files: `index.html`, `css/style.css`, and `js/app.js`. No new files are created. The implementation follows the Theme_Manager pattern described in the design: a `data-theme` attribute on `<html>` drives the CSS cascade, and seven JS functions handle reading, applying, persisting, and detecting the theme.

## Tasks

- [x] 1. Add the toggle button to `index.html`
  - Inside the existing `<header>` element, add `<button id="theme-toggle" type="button" aria-label="Switch to dark mode">🌙</button>`
  - Place the button after `#balance-display` so it sits at the trailing end of the header
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 8.3_

- [x] 2. Add dark-theme CSS custom property overrides to `css/style.css`
  - [x] 2.1 Add the `[data-theme="dark"]` override block immediately after the `:root` block
    - Define all color tokens: `--color-bg`, `--color-surface`, `--color-surface-alt`, `--color-border`, `--color-text`, `--color-text-muted`, `--color-balance`, `--color-primary`, `--color-primary-dark`, `--color-primary-light`, `--color-danger`, `--color-danger-light` using the values from the design
    - _Requirements: 3.1, 3.2, 3.4, 3.5_

  - [x] 2.2 Add dark-theme overrides for form inputs and select elements
    - Under `[data-theme="dark"]`, add rules that set `background-color` and `color` on `#transaction-form input` and `#transaction-form select` to use the dark surface tokens, preventing browser-default light input styling
    - _Requirements: 3.5_

  - [x] 2.3 Add `#theme-toggle` button styles
    - Add the `#theme-toggle` rule block with `display: flex`, `align-items: center`, `justify-content: center`, `min-width: 44px`, `min-height: 44px`, padding, background, border, border-radius, color, font-size, cursor, and transition as specified in the design
    - Add `:hover` and `:focus-visible` variants
    - _Requirements: 1.1, 1.4, 1.5_

  - [x] 2.4 Add theme transition rules
    - Add `transition: background-color 0.25s ease, color 0.25s ease` to the existing `html` rule
    - Add `transition: background-color 0.25s ease, color 0.25s ease, border-color 0.25s ease` to `body`, `header`, `#form-section`, `#chart-section`, `#history-section`, `#transaction-list li`, `#transaction-form input`, `#transaction-form select`
    - The existing `@media (prefers-reduced-motion: reduce)` block already covers these new transitions — no additional rule needed
    - _Requirements: 7.1, 7.2_

- [x] 3. Implement Theme_Manager functions in `js/app.js`
  - [x] 3.1 Add `loadTheme()` function
    - Add a `// ─── Theme_Manager Functions ───` section comment following the existing section pattern
    - Implement `loadTheme()`: reads `localStorage.getItem("expense_theme")`; returns the value if it is exactly `"light"` or `"dark"`, otherwise returns `null`; wraps the read in `try/catch` and returns `null` on error
    - _Requirements: 4.2, 4.3_

  - [x] 3.2 Add `saveTheme(theme)` function
    - Implement `saveTheme(theme)`: writes `localStorage.setItem("expense_theme", theme)`; wraps in `try/catch` and logs to `console.error` on failure without crashing
    - _Requirements: 4.1_

  - [x] 3.3 Add `detectOSPreference()` function
    - Implement `detectOSPreference()`: checks `window.matchMedia` existence first; if supported, returns `"dark"` when `window.matchMedia("(prefers-color-scheme: dark)").matches` is true, otherwise returns `"light"`; returns `"light"` as safe default when `window.matchMedia` is not supported
    - _Requirements: 5.1, 5.2, 5.3_

  - [x] 3.4 Add `applyTheme(theme)` function
    - Implement `applyTheme(theme)`: calls `document.documentElement.setAttribute("data-theme", theme)`; retrieves `#theme-toggle` by ID (guards with a null check and `console.warn` if missing); sets the button's `textContent` to `"☀️"` when `theme === "dark"` and `"🌙"` when `theme === "light"`; sets `aria-label` to `"Switch to light mode"` when `theme === "dark"` and `"Switch to dark mode"` when `theme === "light"`; calls `updateChartTheme(theme)`
    - _Requirements: 1.2, 1.3, 1.6, 1.7, 3.1, 8.4_

  - [x] 3.5 Add `updateChartTheme(theme)` function
    - Implement `updateChartTheme(theme)`: if `state.chart` is `null`, return immediately without error; otherwise set `state.chart.data.datasets[0].borderColor` to `"#ffffff"` when `theme === "light"` and `"#1e293b"` when `theme === "dark"`; call `state.chart.update()`; do not modify `backgroundColor`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [x] 3.6 Add `handleThemeToggle()` function
    - Implement `handleThemeToggle()`: reads `document.documentElement.getAttribute("data-theme")`; determines the new theme (if current is `"dark"` → `"light"`, otherwise → `"dark"`); calls `applyTheme(newTheme)` then `saveTheme(newTheme)`
    - _Requirements: 1.2, 4.1_

  - [x] 3.7 Add `initTheme()` function
    - Implement `initTheme()`: calls `loadTheme()`; if the result is a valid theme string, calls `applyTheme(result)`; otherwise calls `detectOSPreference()` and passes the result to `applyTheme()`
    - _Requirements: 4.2, 4.3, 5.1, 5.2, 5.3, 5.4_

- [x] 4. Wire Theme_Manager into the existing `init()` function and attach the toggle listener
  - At the very top of the existing `init()` function body (before `loadFromStorage()`), add a call to `initTheme()`
  - After `initTheme()`, retrieve `#theme-toggle` by ID and attach a `"click"` event listener that calls `handleThemeToggle()`
  - _Requirements: 1.2, 1.5, 8.1, 8.5_

- [x] 5. Final checkpoint — verify all wiring is correct
  - Ensure `initTheme()` is called before any DOM rendering in `init()`
  - Ensure the toggle button click listener is attached
  - Ensure `[data-theme="dark"]` overrides are present in `css/style.css`
  - Ensure the toggle button exists in `index.html` inside `<header>`
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- No new files are created — all changes go into `index.html`, `css/style.css`, and `js/app.js` only
- The existing `@media (prefers-reduced-motion: reduce)` block in `css/style.css` already applies `transition-duration: 0.01ms !important` to all elements, which automatically suppresses the new theme transitions — no additional CSS rule is needed
- `state.chart` is already defined in the existing `state` object; `updateChartTheme` reads it directly
- `initTheme()` must run before the first paint to avoid a flash of the wrong theme
