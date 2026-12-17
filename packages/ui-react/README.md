# @tembok/ui-react

[![npm version](https://badge.fury.io/js/%40tembok%2Fui-react.svg)](https://badge.fury.io/js/%40tembok%2Fui-react)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![React](https://img.shields.io/badge/React-18%2B-61dafb.svg)](https://react.dev/)

📦 **NPM Package**: [@tembok/ui-react](https://www.npmjs.com/package/@tembok/ui-react)

Headless React UI components for the Tembok Design System - automatically styled, zero setup.

No Tailwind configuration. No CSS imports.
Just install and use.

Current published release baseline: 0.0.23. Unreleased changes below require a newer build.
You can install prerelease builds using the @next tag if needed.

--------------------------------------------------------------------

## Installation

pnpm add @tembok/ui-react
# or
npm install @tembok/ui-react
# prerelease builds:
npm install @tembok/ui-react@next

--------------------------------------------------------------------

## Setup and product themes (source, unreleased)

Components ship with inherited, neutral slate defaults. No theme provider or `.tmbk-theme` wrapper is needed for basic Button, IconButton, Modal or Popover usage. Existing `.tmbk-theme` classes remain supported, but no longer reset application color tokens on each component.

To create an app-specific identity, set variables once on an ordinary CSS scope:

```css
/* Your application's existing root, no additional React wrapper required. */
.my-product {
  --tmbk-primary: #f8c61e;
  --tmbk-primary-fg: #111111;
  --tmbk-primary-hover: #af8701;
  --tmbk-primary-active: #af8701;
  --tmbk-bg-light: #fcfcfd;
  --tmbk-fg: #24292e;
  --tmbk-radius-surface: 12px;
}
```

Common tokens: `--tmbk-primary`, `--tmbk-primary-fg`, `--tmbk-bg`, `--tmbk-bg-light`, `--tmbk-fg`, `--tmbk-border`, `--tmbk-ring`; optional `--tmbk-primary-hover`, `--tmbk-primary-active`, `--tmbk-secondary-bg`, `--tmbk-secondary-fg`, `--tmbk-secondary-border`, `--tmbk-secondary-hover`. Dark defaults inherit through `.dark` or `[data-theme="dark"]` scopes; override tokens inside your own app's dark scope as needed.

`tone="red" | "lime" | "cyan" | "ink"` remains available for deliberate Tembok brand color choices. The generic default is now neutral.

**Portaled components (source behavior, pending release):** Modal, Popover and Dropdown render outside the local DOM tree but now copy documented semantic CSS tokens from their opening location into their portaled root. No theme provider or manual document.body styling is needed. App-specific scopes and nested themes work when the triggering element is inside the intended scope.

```tsx
<div className="my-product">
  <Button intent="primary">Save</Button>
  <Dropdown trigger={<Button intent="neutral">Actions</Button>}>
    <MenuItem>Rename</MenuItem>
  </Dropdown>
</div>
```

Floating surfaces can intentionally use a different appearance than the app. Set `--tmbk-popover-bg`, `--tmbk-popover-fg`, and `--tmbk-popover-border` on the existing product scope; both Popover and Dropdown inherit them, including in light mode. `--tmbk-menu-hover` controls MenuItem hover. These tokens do not recolor ordinary Buttons or Modals.

The same .my-product CSS token overrides apply to the Dropdown surface. Explicit per-instance color overrides take precedence. For triggerless context menus, pass `anchorElement` for a specific local theme; otherwise root values are used. Class/style changes on theme ancestors are observed while open. Arbitrary host CSS classes and unrelated custom properties are not copied.

---

## Usage

Import components directly - no CSS or Tailwind setup needed.

import { Button, IconButton, Loaders, Modal, Toast } from "@tembok/ui-react";

--------------------------------------------------------------------

## Components

### Button

Polymorphic, accessible, and themable button component.

<Button intent="primary" size="md">Click me</Button>

<Button as="a" href="/about" intent="neutral">Link Button</Button>

Props:
- intent: 'primary' | 'secondary' | 'neutral' | 'ghost' | 'success' | 'warning' | 'info' | 'danger' (default: 'primary')
- size: 'sm' | 'md' | 'lg' (default: 'sm')
- tone: 'default' | 'ink' | 'red' | 'lime' | 'cyan' (default: 'default')
- as: polymorphic element type (default: 'button')
- disabled: boolean (default: false)

### IconButton

For dense application rails and toolbars, `size="xs"` gives a 28px square action. You can override its dimensions with `--tmbk-icon-button-xs-size` (for example `32px`). Maintain an accessible `label` on every icon-only control; consider larger targets for touch-first interfaces.

```tsx
<IconButton label="Edit" size="xs" intent="neutral"><EditIcon /></IconButton>
<IconButton label="More options" size="xs" intent="ghost" style={{ "--tmbk-icon-button-xs-size": "32px" } as React.CSSProperties}><MoreIcon /></IconButton>
```


Icon-only button with automatic icon scaling.

<IconButton label="Edit"><Edit2 /></IconButton>
<IconButton tone="ink" intent="primary"><Plus /></IconButton>

### AlertDialog

For consequential confirmation prompts, use `AlertDialog`; for custom content and multi-step workflows, use `Modal`. AlertDialog reuses Modal's responsive sizing, surface tokens and focus management. Supply your own action buttons and handlers, so icons, copy, intent and async confirmation remain under your control.

```tsx
<AlertDialog
  open={open}
  onOpenChange={setOpen}
  title="Delete project?"
  cancelAction={<Button onClick={() => setOpen(false)}>Cancel</Button>}
  confirmAction={<Button intent="danger" onClick={deleteProject}>Delete project</Button>}
>
  This action cannot be undone.
</AlertDialog>
```

The default width is the Modal `sm` preset (400px), but `size` and `width` remain available. A Cancel button is recommended for destructive actions and receives initial focus when supplied. Backdrop clicks do not dismiss an AlertDialog; Escape still does. No action is automatically invoked or closed by the component. For async confirmation, pass `busy={isSubmitting}` to block implicit Escape dismissal and set `aria-busy`. The consumer still owns the action buttons, their disabled states and controlled visibility. Set `dismissOnEscape={false}` to block Escape independently.

### Accessible custom primary colors

Use the optional `primaryForeground(hex)` utility when assembling a product theme or when a color picker changes its primary color. It compares WCAG contrast ratios for black and white over an opaque `#RGB` or `#RRGGBB` background, choosing the higher-contrast foreground. This is a setup-time helper, **not** a per-component automatic override.

```tsx
import { primaryForeground } from '@tembok/ui-react';
const primary = '#f7c81e';
const theme = {
  '--tmbk-primary': primary,
  '--tmbk-primary-fg': primaryForeground(primary),
} as React.CSSProperties;
```

You can always supply `--tmbk-primary-fg` yourself; the library does not replace that choice. Primary Button hover and pressed backgrounds are derived automatically in CSS from `--tmbk-primary` and `--tmbk-primary-fg`, with optional `--tmbk-primary-hover` and `--tmbk-primary-active` overrides. No JavaScript runs per Button render. Hover uses a subtle color change; the existing pressed feedback remains. Test custom foreground colors for contrast across all states. The helper is intended for opaque hex backgrounds, not gradients, translucent or image-backed surfaces.

### Modal

SideBar supports either controlled `open` / `onOpenChange` or uncontrolled `defaultOpen`. Existing `data-sidebar-open`, `data-sidebar-close`, and `data-sidebar-toggle` triggers remain supported. It moves focus into the panel on opening and returns it to the connected opener on closing:

```tsx
const [open, setOpen] = useState(false);
<Button onClick={() => setOpen(true)}>Settings</Button>
<SideBar open={open} onOpenChange={setOpen} header={<h2>Settings</h2>}>
  <SettingsContent />
</SideBar>
```


SideBar is mounted for its slide transition even while closed. Its closed panel is now `inert`, so offscreen links and buttons are excluded from keyboard interaction. This is a lifecycle safeguard, not yet a complete SideBar focus-management or controlled-state API.


Use `size="xl"` for a spacious Settings workspace and `size="sm"` for a compact decision prompt. These are **Modal** layouts; a dedicated accessible AlertDialog contract for irreversible decisions is still under review, not yet part of the published API.


Modal and SideBar share background scroll locking: opening a second overlay will not unlock the page when the first closes. SideBar now inherits the CSS theme from its original application scope, including panel and backdrop, without requiring a provider.


Accessible, portaled dialog with focus containment, Escape dismissal, focus restoration, viewport-safe scrolling and built-in size presets.

```tsx
import { useState } from "react";
import { Button, Modal } from "@tembok/ui-react";

export function SettingsDialog() {
  const [open, setOpen] = useState(false);
  return <>
    <Button onClick={() => setOpen(true)}>Open settings</Button>
    <Modal
      open={open}
      onOpenChange={setOpen}
      size="lg"
      header={<h2>Settings</h2>}
      footer={<Button onClick={() => setOpen(false)}>Done</Button>}
    >
      <p>Long forms scroll inside the dialog while the header and footer remain visible.</p>
    </Modal>
  </>;
}
```

- `size`: `sm` (400px), `md` (560px, default), `lg` (720px), `xl` (960px), `full` (available width).
- `width`: optional CSS width value such as `"42rem"`; overrides the size preset.
- On narrow or short screens, the panel stays within the viewport and the body scrolls independently.
- Existing `--tmbk-modal-width` CSS overrides remain supported; setting `width` takes precedence.
- Background document scrolling is locked while the dialog is open. Modal and SideBar share a reference-counted lock that compensates the background with measured logical body padding, without reserving a root scrollbar gutter that would clip fixed overlays. Original styles are restored after the last overlay closes. Verify any application-specific fixed-position chrome separately.
- `busy` blocks implicit Escape and outside dismissal while retaining focus containment. `dismissOnEscape` and `dismissOnOutsideClick` allow independent policies (default true).
- `onOpenChange(false, reason)` reports `escape` or `outside`. Existing single-argument handlers remain supported. Programmatic close is consumer-owned.

### Toast

Toast notifications use `ToastProvider` and `useToast`. The public `toast` helpers take the context and an options object; they are not global string-based methods.

```tsx
import { useToast, toast } from '@tembok/ui-react';

function SaveAction() {
  const ctx = useToast(); // inside ToastProvider
  return <button onClick={() => toast.success(ctx, { title: 'Operation completed!' })}>Save</button>;
}
```

See the rich-content Toast examples later in this guide.

### Loaders

Animated loaders with size and color options.

<Loaders type="energyspin" size="md" color="#E72AAE" />
<Loaders type="spintrail" size="lg" color="rebeccapurple" />

Props:
- type: 'energyspin' | 'spintrail' (default: 'energyspin')
- size: 'sm' | 'md' | 'lg' (default: 'md')
- color: any valid CSS color (default: '#E72AAE')

### InputField

Controlled input with label and error support. The native `required` attribute is forwarded; applications own validation timing and error messages. Keep labels visible and provide actionable errors (e.g. “Enter a project name to continue”). Error text and the input border use `--tmbk-error-text`; `--tmbk-control-border` sets the default input boundary. Suggestion UI defaults to English; use `suggestionLabels={{ create: 'Crear', createDescription: 'Agregar una opción', loading: 'Cargando…', empty: 'Sin sugerencias' }}` for localized copy.

```tsx
import { useState } from "react";
import { InputField } from "@tembok/ui-react";

export default function Example() {
  const [value, setValue] = useState("");

  return (
    <InputField
      label="Company"
      placeholder="Acme Inc."
      value={value}
      onChange={setValue}
    />
  );
}
```

### DataTable

Basic table with columns and rows.

```tsx
import { DataTable } from "@tembok/ui-react";

const rows = [
  { id: 1, name: "Ada", email: "ada@example.com" },
  { id: 2, name: "Linus", email: "linus@example.com" },
];

const columns = [
  { id: "name", label: "Name", isPrimary: true, sortable: true },
  { id: "email", label: "Email" },
];

export default function Example() {
  return (
    <DataTable
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
      enableSorting
    />
  );
}
```

### Floating surface scrollbar colors

Long Dropdowns use compact, theme-aware scrollbars. Two optional semantic tokens control them (also applied to scrolling Popover panels):

```css
.my-product {
  --tmbk-scrollbar-thumb: #64748b;
  --tmbk-scrollbar-track: transparent;
}
```

By default, the thumb derives from the floating surface foreground, including intentionally dark menus in light apps. No global scrollbar CSS is changed. The tokens follow the same portal-inheritance contract as other surface variables. For roundness, `--tmbk-radius-control` sets button/input/menu row radius; `--tmbk-radius-surface` sets the standard panel radius and `--tmbk-popover-radius` overrides just Popover/Dropdown. The outer floating surface remains stable and non-scrolling; a single inset viewport owns scrolling so native scrollbars do not overlap rounded outer corners or the positioning arrow. Browser and operating-system scrollbar appearances may differ.

### Choosing Menu, Popover or Modal

| Component | Use it for | Typical contents |
| --- | --- | --- |
| `Dropdown` + `MenuItem` | Compact actions anchored to a button or context point | Edit, Duplicate, Delete, shortcuts, icons |
| `Popover` | Rich contextual content that does not require a blocking dialog | Help text, compact forms, filters |
| `Modal` | Focused tasks that require a dialog and background interaction lock | Settings, confirmations, long forms |

`Dropdown` reuses `Popover` for positioning and dismissal but deliberately applies denser menu styling. Use `Popover` directly when the content is not primarily a command list.

```tsx
import { Dropdown, MenuItem, Button } from "@tembok/ui-react";

<Dropdown trigger={<Button intent="neutral">Actions</Button>}>
  <MenuItem icon={<EditIcon />} trailing="⌘ E">Rename</MenuItem>
  <MenuItem description="Retain the current menu" keepOpen>Appearance</MenuItem>
  <MenuItem danger>Delete</MenuItem>
</Dropdown>
```

`MenuItem` supports `icon`, `trailing`, `description`, `danger`, `selected`, `disabled` and `keepOpen`. Icons are user-supplied React nodes, so there is no icon-library dependency. Prefer an action-oriented `Dropdown` for command menus; simple children remain supported for backward compatibility.

### Dropdown

Menu anchored to a trigger. Defaults to collision-aware automatic vertical placement; an explicit `side="up"` or `side="down"` is a preference and can flip when space is insufficient.

```tsx
import { Dropdown } from "@tembok/ui-react";

export default function Example() {
  return (
    <Dropdown
      trigger={<button>Menu</button>}
      side="down"
      align="start"
    >
      <button type="button">Edit</button>
      <button type="button">Delete</button>
    </Dropdown>
  );
}
```

Keyboard behavior (unreleased): opening a menu with Enter/Space on a native button, pointer activation, or ArrowDown focuses its first enabled visible action; ArrowUp opens at the last action. Arrows wrap, Home/End jump, Enter/Space activate, Escape returns focus, and Tab/Shift+Tab dismiss and permit normal traversal from the opener. Menu actions are managed programmatically rather than individually tabbable. Prefer `MenuItem` for explicit semantics. Rich form inputs belong in a regular Popover, not a menu.

### Popover

Floating panel attached to any trigger. Panels unmount on close; Escape returns keyboard focus to the trigger if focus is inside. Explicit `side` values are preferred directions, not strict placement guarantees.

```tsx
import { Popover } from "@tembok/ui-react";

export default function Example() {
  return (
    <Popover trigger={<button>Help</button>} side="down" align="center">
      <div>Quick tips go here.</div>
    </Popover>
  );
}
```

### Controlled Popover and context menus (unreleased)

`Popover` and `Dropdown` support the same optional controlled behavior:

```tsx
const [open, setOpen] = useState(false);
const [point, setPoint] = useState({ x: 0, y: 0 });

<div onContextMenu={(event) => {
  event.preventDefault();
  setPoint({ x: event.clientX, y: event.clientY });
  setOpen(true);
}}>
  Right-click here
</div>
<Dropdown
  open={open}
  onOpenChange={(next, reason) => {
    setOpen(next);
    // reason: "trigger" | "hover" | "outside" | "escape" | "select" | "tab"
  }}
  anchorRect={point}
  ariaLabel="Context actions"
>
  <button>Rename</button>
</Dropdown>
```

- Existing click/hover trigger usage remains uncontrolled by default.
- `defaultOpen` supplies the initial state for uncontrolled components.
- `anchorRect` accepts x/y and optional width/height; `anchorElement` is also supported. They reuse collision positioning, with `anchorRect` taking precedence.
- A triggerless controlled menu should supply an accessible `ariaLabel`. It focuses its first action when opened and restores the previous focused control on Escape where possible.
- Pointer-outside dismissal does not move focus back to the opener.
- Library overlays share a top-active dismissal stack and pointerdown event. One outside gesture dismisses only the top eligible surface. A top layer that blocks dismissal also protects underlying surfaces. This does not coordinate independent application-level listeners. For visual ordering, opt in to semantic layering below.
- Trigger click and keydown callbacks run before internal menu behavior; call `preventDefault()` to veto the internal action.

### SideBar

Slide-out panel with simple data-attribute triggers.

```tsx
import { SideBar } from "@tembok/ui-react";

export default function Example() {
  return (
    <>
      <button data-sidebar-open="mainMenu">Open Menu</button>

      <SideBar id="mainMenu" side="left" closeOnOverlayClick>
        <nav>
          <a href="#home">Home</a>
          <a href="#projects">Projects</a>
          <button data-close-menu>Close</button>
        </nav>
      </SideBar>
    </>
  );
}
```

### DevGrid

Development grid overlay for layout checks.

```tsx
import { DevGrid } from "@tembok/ui-react";

export default function Example() {
  return <DevGrid enabled={true} columns={12} />;
}
```

### TembokLogo

SVG logo component.

```tsx
import { TembokLogo } from "@tembok/ui-react";

export default function Example() {
  return <TembokLogo size="md" />;
}
```

--------------------------------------------------------------------

## Hooks

import {
  useClickOutside,
  useEscapeKey,
  useFocusTrap,
  usePosition,
} from "@tembok/ui-react";

--------------------------------------------------------------------

## Theming

All tokens live under .tmbk-theme. You can override them in your host app:

.tmbk-theme {
  --tmbk-primary: #5aedec;
  --tmbk-bg: #fafafa;
  --tmbk-fg: #222;
}

Dark mode activates automatically via .dark or [data-theme="dark"].

--------------------------------------------------------------------

## Requirements

- React 18 or higher
- TypeScript (optional, fully typed)
- No Tailwind required (self-contained styling)

--------------------------------------------------------------------

## Versioning

- latest - stable release (recommended for production)
- next - prerelease builds (for testing new components)

## Changelog

- 0.0.22 (source prepared, not yet published) - React overlay hardening: Popover/Dropdown collision flipping and viewport/ancestor scroll repositioning; closed Popover unmounting; Escape focus return; Modal focus ownership and mobile-width safety. Chrome QA passed at 375, 900, 1280px; package typecheck/build passed. Nested layers, strict positioning, and tall Modal scrolling are not covered by this release.
- 0.0.21 - Previously published React package version at start of overlay work; see Git history for preceding changes.

- 0.0.19 - Added Loaders component (energyspin, spintrail)
- 0.0.18 - Added InputField component
- 0.0.17 - Added DataTable component
- 0.0.1 - Added Button, IconButton, Modal, Toast, Dropdown, Popover, SideBar, DevGrid, TembokLogo

--------------------------------------------------------------------

## License

MIT (c) 2025 Tembok Dev


## Semantic overlay layers (unreleased)

By default the library retains its legacy z-index behavior. For a new application, opt in once at the **document root** so body-level portals all share the same base:

```css
:root {
  --tmbk-layer-base: 1000;
  --tmbk-toast-z: 2000;
}
```

Keep app shells, sticky navigation and ordinary content below 1000 (for example 0–99 for content and 100–199 for shell chrome). The active overlay registry assigns two consecutive slots per layer: a sidebar backdrop uses the first and its panel the second; Modal and Popover occupy the first slot in their own stacking context. Later activated layers appear above earlier ones, matching dismissal priority. Slots compact when layers close. Reserve enough space between the base and independent toast/host surfaces.

Existing applications can omit the base token and retain the old CSS defaults, including nested Popover elevation. Explicit Popover/Dropdown `zIndex` wins over managed stacking; use it only if deliberately overriding visual order (it does not change dismissal order). Legacy `--modal-z` and `--sidebar-z` continue to work in legacy mode. Native top-layer elements and external overlay libraries are outside this registry. Do not set separate managed bases on individual app scopes; portals share the document root.

## Copy-and-paste React examples (unreleased)

Each snippet uses the public package API. No external icon package, Tailwind, or product-specific wrappers are required.

### Action menu and rich popover

```tsx
import { Button, Dropdown, MenuItem, Popover } from '@tembok/ui-react';

export function Actions({ onRename, onDelete }: {
  onRename: () => void;
  onDelete: () => void;
}) {
  return <>
    <Dropdown trigger={<Button intent="neutral">Actions</Button>}>
      <MenuItem onClick={onRename}>Rename</MenuItem>
      <MenuItem disabled>Archive</MenuItem>
      <MenuItem danger onClick={onDelete}>Delete</MenuItem>
    </Dropdown>
    <Popover trigger={<Button intent="ghost">Help</Button>} closeOnSelect={false}>
      <p>Choose an action from the menu.</p>
    </Popover>
  </>;
}
```

Use Dropdown for commands and Popover for arbitrary content. Arrow keys navigate the menu; Escape restores focus and Tab dismisses it. Popover does not impose menu navigation on form inputs.

### Async confirmation with safe dismissal

```tsx
import { useState } from 'react';
import { AlertDialog, Button, Modal } from '@tembok/ui-react';

export function EditDialog({ onDelete }: { onDelete: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function remove() {
    setBusy(true);
    setError('');
    try {
      await onDelete();
      setConfirm(false);
      setOpen(false);
    } catch {
      setError('Could not delete. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return <>
    <Button onClick={() => setOpen(true)}>Edit</Button>
    <Modal open={open} onOpenChange={setOpen} header={<h2>Project</h2>}>
      <Button intent="danger" onClick={() => setConfirm(true)}>Delete</Button>
      <AlertDialog open={confirm} onOpenChange={setConfirm} busy={busy}
        title="Delete project?"
        cancelAction={<Button disabled={busy} onClick={() => setConfirm(false)}>Cancel</Button>}
        confirmAction={<Button intent="danger" disabled={busy} onClick={remove}>
          {busy ? 'Deleting…' : 'Delete'}
        </Button>}>
        <p>This cannot be undone.</p>
        {error && <p role="alert">{error}</p>}
      </AlertDialog>
    </Modal>
  </>;
}
```

### Controlled input and data table

```tsx
import { useState } from 'react';
import { DataTable, InputField, type DataTableProps } from '@tembok/ui-react';

type Row = { id: number; name: string };
const columns: DataTableProps<Row>['columns'] = [
  { id: 'name', label: 'Name', sortable: true },
];

export function Directory({ rows }: { rows: Row[] }) {
  const [query, setQuery] = useState('');
  return <>
    <InputField label="Search" value={query} onChange={setQuery}
      prefix={<span aria-hidden="true">⌕</span>} />
    <DataTable data={rows.filter(row => row.name.toLowerCase().includes(query.toLowerCase()))}
      columns={columns} getRowId={row => row.id} />
  </>;
}
```

### Notifications

```tsx
import { Button, ToastProvider, useToast } from '@tembok/ui-react';

function SaveAction() {
  const { show } = useToast();
  return <Button onClick={() => show({ title: 'Saved', intent: 'success' })}>Save</Button>;
}

export function App() {
  return <ToastProvider><SaveAction /></ToastProvider>;
}
```

## React overlay QA and release checklist

Source: `tembok-dev/tembok-ui`, React package `packages/ui-react`.

1. From the repository root, run the local gates: `pnpm check`, `pnpm consumer:check`, and `pnpm consumer:check --react19`.
2. Use the local-build React/Vite overlay QA fixture in `agmitre/tembok-ui-kit-preview` at `/qa/overlays`. Verify it resolves the linked sibling package, not the published npm artifact.
3. Check 375px, 900px and 1280px: Popover/Dropdown corner flipping and overflow, Escape focus restoration, closed panel unmounting; Modal initial focus, Tab wrap, Escape restoration and mobile width.
4. From the repository root, run `npm --prefix packages/ui-react run prepublishOnly` to exercise the exact release preparation without publishing. The Node launcher runs npm clean/build/copy:styles, then inspects a dry-run packed manifest. It works without a pnpm subprocess in npm's lifecycle or global script-shell changes; on Windows its nested npm scripts use cmd.exe. Run the consumer checks separately from the root as above.
5. Only after approval and version preparation, change into `packages/ui-react` and run `npm publish` with the project's npm release credentials. Verify the registry version. Do not use `--ignore-scripts` on publish. A Git merge or version bump **does not** publish automatically.

**Scope:** These changes apply only to `@tembok/ui-react` (React 18/19). `@tembok/ui-astro` was not modified or validated. Review Astro separately if shared tokens, CSS, overlay behavior or public APIs change.

## Premium surface and motion foundations

The optional semantic values below give Modal and Popover coherent surfaces without locking applications into a brand. Set them on the relevant `.tmbk-theme` scope. Portaled surfaces receive their own `.tmbk-theme` scope, so application-wide overrides should target those portaled surfaces too (for example through a global CSS rule).

```css
/* Example theme override; keep your existing brand palette. */
.tmbk-theme {
  --tmbk-surface: #ffffff;
  --tmbk-surface-raised: #ffffff;
  --tmbk-surface-text: #202329;
  --tmbk-surface-border: rgba(32, 35, 41, .12);
  --tmbk-radius-surface: .75rem;
  --tmbk-shadow-surface: 0 12px 36px rgba(0,0,0,.12);
  --tmbk-shadow-floating: 0 16px 48px rgba(0,0,0,.18);
  --tmbk-motion-fast: 140ms;
  --tmbk-motion-normal: 220ms;
  --tmbk-motion-ease: cubic-bezier(.22,1,.36,1);
}
```

Modal additionally supports `--tmbk-modal-bg`, `--tmbk-modal-fg`, `--tmbk-modal-border`, `--tmbk-modal-radius` and `--tmbk-modal-shadow`. Popover supports `--tmbk-popover-radius` and `--tmbk-popover-shadow`. Existing component props and token aliases remain valid. Motion duration tokens become `0ms` under `prefers-reduced-motion: reduce`.

These visual defaults are CSS-only; they do not change z-index, focus, dismissal or positioning behavior. Run `pnpm check` locally before merging. No hosted CI is configured.

### Toast: compact notifications and rich content

Wrap the application with `ToastProvider`, then use `useToast()` within the provider. A title alone produces a compact notification; `description` is optional and accepts text or React content. Actions are optional, and consumers control their behavior.

```tsx
import { ToastProvider, useToast } from '@tembok/ui-react';

function SaveButton() {
  const { show } = useToast();
  return <button onClick={() => show({ title: 'Saved', intent: 'success' })}>Save</button>;
}

// Render <ToastProvider><SaveButton /></ToastProvider> at the app root.
```

For a rich notification:

```tsx
show({
  title: 'File uploaded',
  description: <span>report.pdf · 2.4 MB</span>,
  intent: 'success',
  action: { label: 'View', onClick: openFile, dismissOnClick: true },
  duration: 0,
});
```

`action` may also be your own React button element. Standard action clicks do not dismiss automatically unless `dismissOnClick: true` is set; custom elements own their click handling. `duration` is milliseconds (default 4000); `duration <= 0` is sticky. `canClose` controls the close button. The provider supports `position="br" | "bl" | "tr" | "tl"`.

