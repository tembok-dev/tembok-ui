# Changelog

Changes to the React package are recorded here for application developers.

## 0.0.26 — 2026-12-23 (source release; npm publication pending)

- Disclosure bodies and expanded table details establish parent-child hierarchy with logical insets, spacing and a subtle detail surface.
- Tooltip and Dropdown default to a shared dark floating surface, elevated in dark mode; opt out with `appearance="inherit"` or customize global floating tokens. General Popover remains theme-inheriting.
- DataTable supports native captions, visually hidden captions, ARIA table names and opt-in native row headers (#80).
- DataTable can keep collapsed detail rows in the DOM for standalone HTML exports; row controls accept human-readable and localized names (#81).
- Tooltip accepts SVG anchors. Tooltip, Popover and Dropdown support preferred left/right placement, opposite-side flipping and viewport clamping; legacy auto placement stays vertical (#82).
- Popover adds opt-in full-width triggers while preserving inline defaults (#83).
- Disclosure keeps its indicator on the first line when text wraps and supports root class/style and content class customization (#84).

## 0.0.25 — 2026-12-23

- Organize Playground recipes by component, with dedicated Tooltip and Disclosure pages.

- InputField keeps measured prefix and suffix content inside the control, including RTL layouts (#72). InputField and DataTable support compact density (#66).
- Disclosure and DisclosureGroup support independent actions, retained content and nested sections (#73).
- DataTable adds typed formatting, search, filters, visibility, scoped summaries and independent detail rows (#74). Existing column visibility and summary declarations now take effect.
- Scoped light and dark themes resolve semantic surface colors locally, including portaled dialogs and menus (#75).
- Tooltip supports keyboard focus, hover, Escape and a shared anchor without moving focus (#76).
- Popover respects external anchor toggles and preserves consumer trigger IDs (#77).

## 0.0.24 — 2026-12-17

### Playground
- The component catalog opens expanded and collapses to an icon rail. Its transition respects reduced motion.
- Inspect live tokens, compare form states and launch a real dialog. The demo preserves the full input focus ring.
- Workspace checks now quote the package filter so shells run all five package builds and typechecks.

### Design
- Shared motion and radius tokens across controls and surfaces. Loaders respect reduced motion and closed sidebars stay offscreen when motion is reduced.
- Stronger light-theme secondary text, responsive dialog padding and optional `--tmbk-modal-gap`.
- DataTable uses horizontal rules. Set `--tmbk-table-border: 1px solid var(--tmbk-border)` to restore the outer frame.

### Added
- Optional InputField suggestionLabels overrides and separate control/surface radius preview controls.
- Optional document-wide `--tmbk-layer-base` enables visual stacking in activation order for Modal, SideBar and Popover/Dropdown, sharing the dismissal registry. Legacy default values and explicit Popover zIndex remain available (#14).
- Modal and AlertDialog support busy-safe implicit dismissal, configurable Escape behavior and dismissal reasons (#64).
- Dropdown and menu-role Popover support managed focus, arrow navigation, Home/End, native action activation, Escape and Tab dismissal (#60).

### Fixed
- Compensate background width during shared overlay scroll locks before paint, without clipping fixed backdrops or sidebars at a reserved scrollbar gutter; preserve original styles on last unlock.
- Button press feedback uses a single smoothly transitioned transform and respects reduced motion.
- InputField defaults to English suggestion copy, restores native required validation, uses semantic colors and a readable red error message. Keyboard context menu demo anchors to its button rather than a fixed screen point.
- npm publication preparation uses a Node launcher with the existing npm CLI, avoiding nested pnpm resolution and shell-specific build arguments. Clean build, copied styles and packed-file checks remain mandatory (#58).
- Modal, Popover/Dropdown and SideBar share top-layer pointer dismissal, avoiding cascading dismissal across pointerdown/mousedown/click; nested portal selections no longer dismiss ancestor surfaces (#2, #4).
- InputField accepts React node prefixes without colliding with the native HTML `prefix` attribute (#62); generated IDs use a stable hook order when explicit IDs change (#63).
- Disabled polymorphic Buttons suppress click and activation keys, leave the tab order, and remove native anchor destinations while retaining link semantics (#68). Native buttons retain their existing behavior. Custom components must forward interaction and accessibility props to their DOM element.
- Popover calls the consumer trigger click handler before toggling, respecting `preventDefault()` (#65).

### Developer tools
- Compile public React usage recipes against packed React 18 and 19 consumer declarations (#59).
- Add regression coverage for input, button, overlay dismissal, keyboard navigation, visual layer slots and scroll-lock compensation.

## 0.0.23 — 2026-10-18

### Added
- Toast accepts optional rich React descriptions and configurable/custom action content without breaking string descriptions; playground includes message and upload examples.
- Exported `primaryForeground(hex)` helper for WCAG-based black/white primary text selection at theme setup or color-picker changes; playground uses it instead of a heuristic.
- React `AlertDialog` composes Modal's surface with `alertdialog` semantics, a compact default, explicit action slots, safe initial Cancel focus and no backdrop dismissal.
- SideBar supports controlled `open`/`onOpenChange`, with initial focus and opener-focus return on close; legacy attribute triggers remain supported.
- Floating surface scrollbar tokens (`--tmbk-scrollbar-thumb`, `--tmbk-scrollbar-track`) that inherit across portals and respect dark ink menus.
- Optional popover surface tokens (`--tmbk-popover-bg`, `--tmbk-popover-fg`, `--tmbk-popover-border`) so menus can retain intentional dark ink styling in light product themes.
- Provider-free scoped theme inheritance for Modal, Popover and Dropdown portals, including product-specific CSS token scopes and live ancestor class/style changes.
- Inherited neutral slate default theme, with optional app-level semantic token overrides and no required wrapper.
- Optional Button hover/active and secondary-state token overrides, plus neutral/Tembok/product-reference playground presets.
- `IconButton size="xs"` for dense 28px actions, customizable with `--tmbk-icon-button-xs-size`.
- `MenuItem` component for compact dropdown actions with icon, trailing text, description and danger/disabled states.
- Clear human-facing guidance distinguishing Dropdown, Popover and Modal.
- Modal `size` presets (`sm`, `md`, `lg`, `xl`, `full`) and optional `width` override.
- Modal viewport-safe scrolling with independently scrollable body and persistent footer.
- Local React regression tests and `pnpm check` command (manual only).
- Semantic surface and motion theme values.

### Fixed
- DevGrid now uses its own fixed overlay/grid layout rather than relying on consumer Tailwind utility classes.
- Loaders can expose an optional accessible status label and default to the primary theme token.
- DataTable defaults to English pagination/empty-state text and exposes `labels` / `emptyText` overrides; controlled `sortState={null}` is respected.
- Primary Button hover/pressed colors now derive from primary and foreground tokens; removed fixed preview-specific interaction shades.
- SideBar backdrop now uses the same dimming and blur theme tokens as Modal, while keeping an explicit `--tmbk-backdrop` override.
- Closed SideBar content is inert as well as hidden to assistive technology, preventing focus on offscreen controls.
- Modal and SideBar now coordinate body scroll locks, preserving the original inline overflow after the last overlay closes.
- SideBar panel and backdrop inherit product-scoped theme tokens across their portal.
- Compact non-scrolling Popovers/Dropdowns no longer reserve a permanent right-side scrollbar gutter.
- Reworked Popover/Dropdown scrolling into one inset content viewport; removed native scrollbar-corner patches and prevented positioning recalculation on internal scroll to avoid panel size jumps.
- Portaled overlay surfaces no longer lose semantic theme colors when opened from locally themed application regions.
- Removed per-component theme token resets that previously overrode application-scope colors.
- Repaired invalid secondary Button background CSS value.
- Dropdown no longer inherits spacious Popover panel padding; menus use compact spacing.
- Coordinated dismissal/focus of nested overlays.
- Popover/Dropdown collision positioning, context-menu anchors and Escape focus restoration.
- Popover arrow styling for dark surfaces.

### Developer tools
- Gallery now includes a wide Settings Modal and compact confirmation Modal with real scrolling and size fixtures for QA.
- SideBar can now be opened directly from Gallery → Overlays for visual QA.
- Removed playground-only body theme mutations and component selector overrides; theme examples now exercise inherited public CSS tokens.
- Workbench dark preview now propagates foreground/surface tokens to self-scoped buttons, restoring neutral and ghost readability.
- Private component workbench for appearance, accent and interaction previews.

