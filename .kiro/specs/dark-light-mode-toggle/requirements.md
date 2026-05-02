# Requirements Document

## Introduction

The Dark/Light Mode Toggle is a theme-switching feature for the Expense & Budget Visualizer. It allows users to switch between a dark theme and a light theme at any time. The active theme is persisted in `localStorage` so it survives page reloads. On first visit, the app respects the user's OS-level color scheme preference (`prefers-color-scheme`). The toggle is keyboard navigable and screen-reader accessible. All theme changes are applied within the existing single CSS file (`css/style.css`) and single JS file (`js/app.js`), and the Chart.js pie chart updates its colors to match the active theme.

## Glossary

- **App**: The Expense & Budget Visualizer single-page web application.
- **Theme**: A named visual style applied to the App — either `"light"` or `"dark"`.
- **Toggle**: The interactive UI control (button) that switches the active Theme.
- **Theme_Manager**: The JavaScript logic responsible for reading, applying, persisting, and detecting the Theme.
- **Storage**: The browser's `localStorage` API used to persist the user's Theme preference.
- **Chart**: The Chart.js pie chart rendered on `#spending-chart`.
- **OS_Preference**: The operating system's color scheme preference, exposed via the CSS media query `prefers-color-scheme`.
- **Active_Theme**: The Theme currently applied to the App's visual presentation.

---

## Requirements

### Requirement 1: Theme Toggle Control

**User Story:** As a user, I want a clearly visible toggle button so that I can switch between dark and light themes at any time.

#### Acceptance Criteria

1. THE App SHALL render a Toggle button in the page header that is visible at all viewport widths from 320px to 1920px.
2. WHEN the user activates the Toggle, THE Theme_Manager SHALL switch the Active_Theme from `"light"` to `"dark"`, or from `"dark"` to `"light"`.
3. THE Toggle SHALL display a label or icon that reflects the Active_Theme — indicating which theme will be applied upon activation (e.g., a sun icon when in dark mode, a moon icon when in light mode).
4. THE Toggle SHALL have a minimum tap target size of 44×44 CSS pixels.
5. THE Toggle SHALL be reachable and activatable via keyboard navigation (Tab key to focus, Enter or Space to activate).
6. THE Toggle SHALL carry an `aria-label` attribute that describes its current action in terms understandable to screen reader users (e.g., `"Switch to light mode"` when the Active_Theme is `"dark"`).
7. WHEN the Active_Theme changes, THE Toggle's `aria-label` SHALL update to reflect the new available action.

---

### Requirement 2: Light Theme Appearance

**User Story:** As a user, I want a light theme that matches the app's existing visual style so that the default experience is unchanged.

#### Acceptance Criteria

1. THE App SHALL define the light Theme using CSS custom properties on the `:root` element (or a `[data-theme="light"]` selector), covering background, surface, border, text, and accent colors.
2. WHILE the Active_Theme is `"light"`, THE App SHALL apply light-theme color values to all UI components including the header, form, transaction list items, balance display, chart section, and history section.
3. WHILE the Active_Theme is `"light"`, THE Chart SHALL use the light-theme border color for dataset borders.
4. THE light Theme colors SHALL maintain a minimum contrast ratio of 4.5:1 between text and background for all body text, as required by WCAG 2.1 AA.

---

### Requirement 3: Dark Theme Appearance

**User Story:** As a user, I want a dark theme that is easy on the eyes in low-light environments so that I can comfortably use the app at night.

#### Acceptance Criteria

1. THE App SHALL define the dark Theme using a `[data-theme="dark"]` attribute on the `<html>` element, overriding the CSS custom properties defined for the light Theme.
2. WHILE the Active_Theme is `"dark"`, THE App SHALL apply dark-theme color values to all UI components including the header, form, transaction list items, balance display, chart section, and history section.
3. WHILE the Active_Theme is `"dark"`, THE Chart SHALL use the dark-theme background color for dataset borders so chart segment borders blend with the page background.
4. THE dark Theme colors SHALL maintain a minimum contrast ratio of 4.5:1 between text and background for all body text, as required by WCAG 2.1 AA.
5. WHILE the Active_Theme is `"dark"`, THE App SHALL apply a dark background to all form inputs and select elements so that browser-default light input styling does not appear.

---

### Requirement 4: Theme Persistence

**User Story:** As a user, I want my theme preference to be remembered so that I do not have to re-select it every time I open the app.

#### Acceptance Criteria

1. WHEN the user activates the Toggle, THE Theme_Manager SHALL write the new Active_Theme value (`"light"` or `"dark"`) to Storage under the key `"expense_theme"`.
2. WHEN the App loads, THE Theme_Manager SHALL read the stored value from Storage under the key `"expense_theme"` and apply it as the Active_Theme before the page renders visible content.
3. IF Storage is unavailable or returns a value that is neither `"light"` nor `"dark"`, THEN THE Theme_Manager SHALL fall back to the OS_Preference detection logic defined in Requirement 5.

---

### Requirement 5: OS Preference Detection

**User Story:** As a user, I want the app to respect my operating system's color scheme preference on first visit so that I get an appropriate theme without any manual configuration.

#### Acceptance Criteria

1. WHEN the App loads and no valid Theme value is found in Storage, THE Theme_Manager SHALL read the OS_Preference using `window.matchMedia("(prefers-color-scheme: dark)")`.
2. IF the OS_Preference indicates dark mode, THEN THE Theme_Manager SHALL apply the `"dark"` Theme as the Active_Theme.
3. IF the OS_Preference does not indicate dark mode (including when the media query is not supported), THEN THE Theme_Manager SHALL apply the `"light"` Theme as the Active_Theme.
4. THE OS_Preference detection SHALL only serve as the default — once the user has explicitly activated the Toggle, the stored preference SHALL take precedence over the OS_Preference on all subsequent loads.

---

### Requirement 6: Chart Theme Integration

**User Story:** As a user, I want the spending chart to visually match the active theme so that the chart does not look out of place when I switch themes.

#### Acceptance Criteria

1. WHEN the Active_Theme changes, THE Theme_Manager SHALL trigger a Chart update so that the Chart's dataset border color reflects the new Active_Theme background color.
2. WHILE the Active_Theme is `"light"`, THE Chart dataset border color SHALL be `#ffffff` (white).
3. WHILE the Active_Theme is `"dark"`, THE Chart dataset border color SHALL match the dark Theme's surface or background color so that segment borders are visually consistent.
4. THE Chart's data colors (slice fill colors for Food, Transport, Fun) SHALL remain the same regardless of the Active_Theme, ensuring consistent category identification across themes.
5. WHEN the Active_Theme changes and the Chart is not currently rendered (no transactions exist), THE Theme_Manager SHALL not attempt to update the Chart and SHALL not throw an error.

---

### Requirement 7: Theme Transition

**User Story:** As a user, I want the theme switch to feel smooth so that the visual change is not jarring.

#### Acceptance Criteria

1. THE App SHALL apply a CSS transition to background-color and color properties on theme change so that the switch is visually smooth.
2. WHILE the user has enabled the `prefers-reduced-motion` OS setting, THE App SHALL suppress the theme transition animation, applying the theme change instantly.

---

### Requirement 8: Implementation Constraints

**User Story:** As a developer, I want the feature implemented within the existing file structure so that no new files or build steps are introduced.

#### Acceptance Criteria

1. THE Theme_Manager logic SHALL be implemented entirely within `js/app.js` with no additional JavaScript files.
2. THE Theme CSS custom property overrides SHALL be implemented entirely within `css/style.css` with no additional CSS files.
3. THE Toggle HTML element SHALL be added to `index.html` within the existing `<header>` element.
4. THE Theme_Manager SHALL use the `data-theme` attribute on the `<html>` element as the sole mechanism for switching between theme CSS custom property sets.
5. THE Theme_Manager initialization SHALL be called from within the existing `init()` function in `js/app.js`.
