# Design Document

## Dark / Light Mode Toggle

---

## Overview

This feature adds a theme-switching capability to the Expense & Budget Visualizer. Users can toggle between a light theme and a dark theme via a button in the page header. The active theme is persisted in `localStorage` under the key `"expense_theme"` and is restored on every subsequent page load. On first visit (no stored preference), the app reads the OS-level `prefers-color-scheme` media query to pick a sensible default.

All implementation lives within the three existing files:

| File | Change |
|---|---|
| `index.html` | Add `<button id="theme-toggle">` inside `<header>` |
| `css/style.css` | Add `[data-theme="dark"]` custom property overrides + toggle button styles + transition rules |
| `js/app.js` | Add `Theme_Manager` functions; call `initTheme()` from `init()` |

No new files, no build steps, no external dependencies beyond what already exists.

---

## Architecture

The feature follows the same MVC-in-a-single-file pattern already established in `js/app.js`.

```
┌─────────────────────────────────────────────────────────────┐
│  Browser                                                    │
│                                                             │
│  ┌──────────┐   click    ┌──────────────────────────────┐  │
│  │  Toggle  │──────────▶ │  Theme_Manager (js/app.js)   │  │
│  │  Button  │            │                              │  │
│  └──────────┘            │  handleThemeToggle()         │  │
│                          │    applyTheme(theme)         │  │
│  ┌──────────┐            │    saveTheme(theme)          │  │
│  │  <html>  │◀───────────│    updateChartTheme(theme)   │  │
│  │data-theme│  setAttribute                             │  │
│  └──────────┘            │  initTheme()                 │  │
│       │                  │    loadTheme()               │  │
│       │ CSS cascade      │    detectOSPreference()      │  │
│       ▼                  └──────────────────────────────┘  │
│  ┌──────────┐                        │                     │
│  │ CSS vars │                        │ read/write          │
│  │ (theme)  │                        ▼                     │
│  └──────────┘                 ┌─────────────┐             │
│                               │ localStorage │             │
│                               │"expense_theme"│            │
│                               └─────────────┘             │
└─────────────────────────────────────────────────────────────┘
```

**Theme switching mechanism**: The `<html>` element carries a `data-theme` attribute (`"light"` or `"dark"`). CSS custom properties defined under `[data-theme="dark"]` override the `:root` defaults, so the entire page re-themes via the CSS cascade with zero JavaScript DOM walking.

**Chart integration**: `state.chart` (the Chart.js instance) is already stored in the global `state` object. `updateChartTheme()` reads `state.chart` and updates `borderColor` on the dataset, then calls `state.chart.update()`.

---

## Components and Interfaces

### HTML — Toggle Button

Added inside `<header>` in `index.html`:

```html
<button
  id="theme-toggle"
  type="button"
  aria-label="Switch to dark mode"
>
  🌙
</button>
```

- `id="theme-toggle"` — used by JS to attach the click listener and update state.
- `aria-label` — updated dynamically by `applyTheme()` to always describe the *next* action.
- Icon — a moon (🌙) when light mode is active (clicking switches to dark), a sun (☀️) when dark mode is active (clicking switches to light).
- Minimum 44×44 CSS pixel tap target enforced via CSS.

### CSS — Theme Custom Properties

The existing `:root` block already defines the light-theme palette. The dark theme is expressed as a `[data-theme="dark"]` override block that redefines only the color tokens:

```css
[data-theme="dark"] {
  --color-bg:           #0f172a;
  --color-surface:      #1e293b;
  --color-surface-alt:  #263548;
  --color-border:       #334155;
  --color-text:         #f1f5f9;
  --color-text-muted:   #94a3b8;
  --color-balance:      #34d399;
  --color-primary:      #6366f1;
  --color-primary-dark: #4f46e5;
  --color-primary-light:#312e81;
  --color-danger:       #f87171;
  --color-danger-light: #450a0a;
}
```

Because every UI component already references these custom properties, no component-level CSS changes are needed for dark mode — the cascade handles it automatically.

**Transition rule** (added to the existing stylesheet):

```css
html {
  transition: background-color 0.25s ease, color 0.25s ease;
}

body,
header,
#form-section,
#chart-section,
#history-section,
#transaction-list li,
#transaction-form input,
#transaction-form select {
  transition: background-color 0.25s ease, color 0.25s ease,
              border-color 0.25s ease;
}

@media (prefers-reduced-motion: reduce) {
  /* The existing reduced-motion block already sets transition-duration: 0.01ms !important
     which covers these new transitions automatically — no additional rule needed. */
}
```

**Toggle button styles** (added to the existing stylesheet):

```css
#theme-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  padding: var(--space-xs) var(--space-sm);
  background: rgba(255, 255, 255, 0.15);
  border: 1.5px solid rgba(255, 255, 255, 0.4);
  border-radius: var(--radius-md);
  color: #ffffff;
  font-size: 1.25rem;
  cursor: pointer;
  transition: background-color 0.15s ease;
  flex-shrink: 0;
}

#theme-toggle:hover {
  background: rgba(255, 255, 255, 0.25);
}

#theme-toggle:focus-visible {
  outline: 3px solid rgba(255, 255, 255, 0.6);
  outline-offset: 2px;
}
```

### JS — Theme_Manager Functions

All functions are added to `js/app.js` in a new `// ─── Theme_Manager Functions ───` section, following the existing section pattern.

| Function | Signature | Responsibility |
|---|---|---|
| `loadTheme` | `() → "light" \| "dark" \| null` | Reads `localStorage.getItem("expense_theme")`; returns `null` on error or invalid value |
| `saveTheme` | `(theme: string) → void` | Writes `localStorage.setItem("expense_theme", theme)`; errors are caught and logged |
| `detectOSPreference` | `() → "light" \| "dark"` | Returns `"dark"` if `window.matchMedia("(prefers-color-scheme: dark)").matches`, else `"light"` |
| `applyTheme` | `(theme: string) → void` | Sets `document.documentElement.setAttribute("data-theme", theme)`; updates toggle button icon and `aria-label`; calls `updateChartTheme(theme)` |
| `updateChartTheme` | `(theme: string) → void` | If `state.chart` is non-null, updates `borderColor` on `state.chart.data.datasets[0]` and calls `state.chart.update()`; no-ops if chart is null |
| `handleThemeToggle` | `() → void` | Reads current `data-theme`, flips it, calls `applyTheme()` then `saveTheme()` |
| `initTheme` | `() → void` | Calls `loadTheme()`; if valid, calls `applyTheme()`; otherwise calls `detectOSPreference()` then `applyTheme()` |

`initTheme()` is called at the top of the existing `init()` function, before any DOM rendering, so the correct theme is applied before the first paint.

---

## Data Models

### Theme Value

A theme is represented as a plain string literal — either `"light"` or `"dark"`. No object wrapper is needed.

```
type Theme = "light" | "dark"
```

### localStorage Schema

| Key | Type | Valid values | Default |
|---|---|---|---|
| `"expense_theme"` | `string` | `"light"`, `"dark"` | *(absent on first visit)* |

Any value that is not exactly `"light"` or `"dark"` is treated as invalid and triggers OS preference detection.

### State Extension

No new fields are added to the existing `state` object. `state.chart` (already present) is the only shared state consumed by `updateChartTheme`.

### Chart Border Colors per Theme

| Theme | `borderColor` |
|---|---|
| `"light"` | `#ffffff` |
| `"dark"` | `#1e293b` (matches `--color-surface` in dark theme) |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The prework analysis classified all 30+ acceptance criteria. After reflection to eliminate redundancy, nine distinct properties remain. Criteria 2.3/6.2 and 3.3/6.3 are merged into Property 7 (chart border color per theme). Criteria 4.3 and 5.1 are merged into Property 6. Criteria 1.6 and 1.7 are merged into Property 4.

### Property 1: Theme toggle is an involution

*For any* starting theme (`"light"` or `"dark"`), activating the toggle twice SHALL return the Active_Theme to its original value — i.e., `handleThemeToggle` is its own inverse.

**Validates: Requirements 1.2**

---

### Property 2: applyTheme sets the correct data-theme attribute

*For any* valid theme value, calling `applyTheme(theme)` SHALL result in `document.documentElement.getAttribute("data-theme")` returning exactly that theme value.

**Validates: Requirements 3.1, 8.4**

---

### Property 3: saveTheme / loadTheme round-trip

*For any* valid theme value (`"light"` or `"dark"`), saving it with `saveTheme(theme)` and then reading it back with `loadTheme()` SHALL return the same theme value.

**Validates: Requirements 4.1, 4.2**

---

### Property 4: aria-label always reflects the opposite (next) action

*For any* Active_Theme, after calling `applyTheme(theme)`, the toggle button's `aria-label` SHALL describe switching *to* the opposite theme — when `data-theme="dark"` the label references `"light"`, and when `data-theme="light"` the label references `"dark"`.

**Validates: Requirements 1.6, 1.7**

---

### Property 5: updateChartTheme is safe when no chart exists

*For any* theme value, calling `updateChartTheme(theme)` when `state.chart` is `null` SHALL complete without throwing an error and SHALL leave `state.chart` as `null`.

**Validates: Requirements 6.5**

---

### Property 6: Invalid or absent storage values cause loadTheme to return null

*For any* string that is not exactly `"light"` or `"dark"` (including the empty string, arbitrary text, or a missing key), `loadTheme()` SHALL return `null`, which causes `initTheme()` to fall back to `detectOSPreference()`.

**Validates: Requirements 4.3, 5.1**

---

### Property 7: Chart border color matches the active theme

*For any* theme value and any non-null Chart.js instance, calling `updateChartTheme(theme)` SHALL set `state.chart.data.datasets[0].borderColor` to `#ffffff` when `theme === "light"` and to `#1e293b` when `theme === "dark"`.

**Validates: Requirements 2.3, 3.3, 6.1, 6.2, 6.3**

---

### Property 8: Chart slice fill colors are invariant across theme changes

*For any* theme value and any non-null Chart.js instance, calling `updateChartTheme(theme)` SHALL leave `state.chart.data.datasets[0].backgroundColor` unchanged — the Food (`#4ade80`), Transport (`#60a5fa`), and Fun (`#facc15`) colors SHALL remain the same regardless of which theme is applied.

**Validates: Requirements 6.4**

---

### Property 9: Stored preference overrides OS preference

*For any* valid stored theme value, `initTheme()` SHALL apply the stored theme regardless of what `detectOSPreference()` would return — i.e., an explicit user preference always wins over the OS default.

**Validates: Requirements 5.4**

---

## Error Handling

| Scenario | Handling |
|---|---|
| `localStorage` unavailable (e.g., private browsing, quota exceeded) in `saveTheme` | `try/catch`; log to `console.error`; theme still applied in-memory for the session |
| `localStorage` unavailable in `loadTheme` | `try/catch`; return `null`; fall through to OS preference detection |
| `state.chart` is `null` when `updateChartTheme` is called | Guard clause (`if (!state.chart) return`); no error thrown |
| `window.matchMedia` not supported | `detectOSPreference` checks `window.matchMedia` existence; returns `"light"` as safe default |
| `document.getElementById("theme-toggle")` returns `null` | `applyTheme` guards each DOM access; logs a warning if the button is missing |

---

## Testing Strategy

This feature is well-suited for property-based testing because the core Theme_Manager functions are pure or near-pure (they operate on simple string inputs and produce deterministic outputs), and the input space — while small — has meaningful edge cases around invalid storage values, null chart state, and the toggle inversion invariant.

### Property-Based Testing Library

Use **[fast-check](https://github.com/dubzzz/fast-check)** (JavaScript/TypeScript PBT library). Each property test runs a minimum of **100 iterations**.

### Property Test Tags

Each property test MUST include a comment in the format:

```
// Feature: dark-light-mode-toggle, Property N: <property text>
```

### Property Tests (one per correctness property)

| Property | Test description | Generator |
|---|---|---|
| P1 — Toggle involution | `applyTheme(theme); handleThemeToggle(); handleThemeToggle()` → `data-theme === theme` | `fc.constantFrom("light", "dark")` |
| P2 — applyTheme sets attribute | `applyTheme(theme)` → `getAttribute("data-theme") === theme` | `fc.constantFrom("light", "dark")` |
| P3 — saveTheme/loadTheme round-trip | `saveTheme(t); loadTheme() === t` | `fc.constantFrom("light", "dark")` |
| P4 — aria-label reflects opposite | After `applyTheme(theme)`, button `aria-label` contains the opposite theme name | `fc.constantFrom("light", "dark")` |
| P5 — updateChartTheme null safety | `state.chart = null; updateChartTheme(theme)` → no throw, `state.chart` still `null` | `fc.constantFrom("light", "dark")` |
| P6 — Invalid storage falls back | `localStorage.setItem("expense_theme", invalid); loadTheme() === null` | `fc.string()` filtered to exclude `"light"` and `"dark"` |
| P7 — Chart border color per theme | After `updateChartTheme(theme)`, `borderColor` is `#ffffff` for light, `#1e293b` for dark | `fc.constantFrom("light", "dark")` |
| P8 — Slice fill colors unchanged | After `updateChartTheme(theme)`, `backgroundColor` array is unchanged | `fc.constantFrom("light", "dark")` |
| P9 — Stored preference wins over OS | With stored theme and opposite OS preference, `initTheme()` applies stored theme | `fc.constantFrom("light", "dark")` |

### Unit / Example Tests

- Verify the toggle button renders in the header with correct initial `aria-label`.
- Verify that on first load with no stored preference and `prefers-color-scheme: dark`, the dark theme is applied.
- Verify that on first load with no stored preference and `prefers-color-scheme: light`, the light theme is applied.
- Verify that a stored `"dark"` preference overrides an OS light preference on load.
- Verify that `updateChartTheme("dark")` sets `borderColor` to `#1e293b` on an existing chart instance.
- Verify that `updateChartTheme("light")` sets `borderColor` to `#ffffff` on an existing chart instance.
- Verify that the chart's slice fill colors (Food, Transport, Fun) are unchanged after a theme switch.

### Accessibility Checks

- Confirm `aria-label` updates on every toggle activation (covered by P4).
- Confirm the toggle button is reachable via Tab and activatable via Enter/Space (manual or Playwright test).
- Confirm WCAG AA contrast ratios for both themes using a contrast checker tool (axe-core or manual audit).

### Reduced-Motion Check

- Confirm that when `prefers-reduced-motion: reduce` is active, the existing `transition-duration: 0.01ms !important` rule in the stylesheet suppresses the new theme transitions (covered by the existing CSS rule — no additional test needed).
