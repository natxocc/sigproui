# sigproui

![sigproui demo dashboard](./hero.png)

Self-styling UI component library for [SigPro](https://github.com/natxocc/sigpro) — reactive, accessible and framework-free.

- **Reactive by design.** Components are plain functions that return DOM elements; state lives in SigPro signals and the DOM updates itself. No virtual DOM, no compiler, no runtime CSS framework.
- **Self-styling.** Every component ships its own styles under `sp-` prefixed classes. Consumers never write class names to make a component look right — they pass props.
- **Zero CSS frameworks.** No Tailwind dependency. Theming is done with plain CSS custom properties (oklch colors), with light and dark themes out of the box.
- **TypeScript-first.** Every prop set has an exported interface (`ButtonProps`, `DialogProps`, …) so editors autocomplete everything.
- **Accessible.** Interactive components follow WAI-ARIA patterns: roles, keyboard navigation, focus management and reduced-motion support.

## Installation

`sigproui` peer-depends on `sigpro@^2.0.0`:

```bash
bun add sigproui sigpro
# or: npm install sigproui sigpro / pnpm add sigproui sigpro
```

## Quick start

Import the components you need, import the stylesheets once, and mount your app:

```ts
import { signal, mount } from "sigpro";
import { Button, Card, Input } from "sigproui";

import "sigproui/theme.css"; // design tokens (light/dark)
import "sigproui/components.css"; // component styles
// import "sigproui/layout.css"; // optional utility classes (flex, gap-*, p-*)

const name = signal("");

mount(
  Card([
    Input({ placeholder: "Your name…", value: name }),
    Button({ onclick: () => alert(`Hello ${name()}`) }, "Greet"),
  ]),
  "#app",
);
```

Components are just functions: `Button({ variant: "outline" }, "Cancel")` returns an element you can nest, store in a signal or return from another component. Content is passed positionally after the props object (`Popover({ trigger }, content)`). Components with dual mode (like `h()` in SigPro) also accept content as the first argument when there are no props: `Button("Cancel")`, `Card(p("Hi"))`. Any prop accepts a reactive getter (a signal read as `() => value`), so the DOM stays in sync automatically.

## Components

90+ components across 92 modules, grouped by purpose:

- **Forms & basics** — Button, Input, Textarea, FileUpload, Import (CSV/XLSX to JSON), Label, Field / FieldGroup, Form, Checkbox, Switch, RadioGroup, Toggle, ToggleGroup, Slider, Select, Combobox, InputOTP, Progress, Spinner, Kbd, Badge, Tag, Marker, Separator, Skeleton, Editor
- **Controls & extras** — Icon, Emoji / EmojiPicker, Knob, Rating, ColorPicker / Color, Steps, SpeedDial, Fab (with scroll-aware back-to-top mode), ScrollTop, ScrollArea, SplitButton, Join / Addon
- **Feedback & overlays** — Dialog / Modal, Drawer (Sheet alias), Winbox (non-blocking floating window), Popover, DropdownMenu, ContextMenu, Menu, Menubar, Tooltip, HoverCard, Command / CommandDialog, toast / Toaster
- **Layout & data** — Theme, Card, Alert, Aura, Message, Markdown, List, Kanban, Avatar / AvatarGroup, AspectRatio, Table, DataTable (DataGrid alias), Chart, Tabs, Accordion, Collapsible, Tree, Breadcrumb, Pagination, Resizable, Sidebar, Nav, NavigationMenu, Carousel, Dock, Toolbar, Drag
- **Dates** — Calendar / CalendarRange, DatePicker / DatePickerRange, Scheduler
- **Trace** — Trace and TraceCollapsible for reasoning/tool steps

Core utilities are exported too (`cn`, `mergeClass`, `cva`, `toISO`) for building your own components with the same conventions. `toISO(date)` serializes a `Date` to a `YYYY-MM-DD` string in the local timezone (unlike `Date#toISOString()`, which is UTC and may shift the day). Helpers `request` / `db` (fetch wrapper) and i18n (`locale`, `addLang`, `t`) are exported as well.

## Theming

All visuals derive from CSS custom properties defined in `theme.css`. Override them in your own stylesheet to rebrand everything at once:

```css
:root {
  --primary: oklch(0.62 0.19 259); /* brand color */
  --radius: 0.75rem; /* corner rounding everywhere */
}
.dark {
  /* dark-mode overrides; toggle the class on <html> */
}
```

Motion and sizing are tokens as well: `--sp-anim-duration`, `--sp-control-height*` and `--sp-spacing` (the base step for the optional layout utilities).

## Development

```bash
bun install
bun run typecheck        # tsc --noEmit
bun run scripts/serve-docs.ts   # docs gallery on http://localhost:4173
```

The docs site (`docs/`) is itself built with sigproui + SigPro and doubles as the reference for every component's props, variants and examples.

## License

MIT — see [LICENSE](./LICENSE).