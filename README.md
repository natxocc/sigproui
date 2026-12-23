# SigProUI

![sigproui demo dashboard](./hero.png)

Self-styling UI component library for [SigPro](https://github.com/natxocc/sigpro) — the tiny reactive runtime for plain JavaScript and TypeScript. SigPro gives you signals for state, `h()` for DOM nodes and `mount()` for the lifecycle, with no virtual DOM, no compiler, no bundler and no framework runtime. `sigproui` builds on it: accessible components that are plain functions returning DOM elements, styled out of the box and reactive through SigPro getters.

- **Tiny footprint.** Tree-shakeable ESM with no compiler, no bundler and no CSS framework: including SigPro and all component styles — fits in under 100 kB gzipped.
- **Reactive by design.** Components are plain functions that return DOM elements; state lives in SigPro signals and the DOM updates itself. No virtual DOM, no compiler, no runtime CSS framework.
- **Self-styling.** Every component ships its own styles under `sp-` prefixed classes. Consumers never write class names to make a component look right — they pass props.
- **Zero CSS frameworks.** No Tailwind dependency. Everything is themed with plain CSS custom properties, with light and dark themes out of the box.
- **TypeScript-first.** Every prop set has an exported interface (`ButtonProps`, `DialogProps`, …) so editors autocomplete everything.
- **Accessible.** Interactive components follow WAI-ARIA patterns: roles, keyboard navigation, focus management and reduced-motion support.

## Installation

`sigproui` peer-depends on `sigpro`:

```bash
bun add sigproui sigpro
# or: npm install sigproui sigpro / pnpm add sigproui sigpro
```

## Quick start

Import the components you need, load the stylesheets once, and mount an app with SigPro:

```ts
import { signal, mount } from "sigpro";
import { Button, Card, Input } from "sigproui";
// import { Chat, Mail, Kanban } from "sigproui/apps"; // Apps-only entry (same names)

import "sigproui/theme.css"; // design tokens (light/dark)
import "sigproui/components.css"; // component styles
// import "sigproui/apps.css"; // Apps styles — only if you use the Apps (Chat, Mail, …)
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

90+ components, grouped by purpose:

- **Forms & basics** — Button, Input, Textarea, FileUpload, Import (CSV/XLSX to JSON), Label, Field / FieldGroup, Form, Checkbox, Switch, RadioGroup, Toggle, ToggleGroup, Slider, Select, Combobox, InputOTP, Progress, Spinner, Kbd, Badge, Tag, Marker, Separator, Skeleton, Editor
- **Controls & extras** — Icon, Emoji / EmojiPicker, Knob, Rating, ColorPicker / Color, Steps, SpeedDial, Fab (with scroll-aware back-to-top mode), ScrollTop, ScrollArea, SplitButton, Join / Addon
- **Feedback & overlays** — Dialog / Modal, Drawer (Sheet alias), Winbox (non-blocking floating window), Viewer (image lightbox), Popover, DropdownMenu, ContextMenu, Menu, Menubar, Tooltip, HoverCard, Command / CommandDialog, toast / Toaster
- **Layout & data** — Theme, Card, Alert, Aura, Chat, Message, Markdown, List, Kanban, Dashboard, FileManager, FileList, FileUpload, Avatar / AvatarGroup, AspectRatio, Table, DataTable (DataGrid alias), Chart, Tabs, Accordion, Collapsible, Tree, Breadcrumb, Pagination, Resizable, Sidebar, Nav, NavigationMenu, Carousel, Dock, Toolbar, Drag
- **Dates** — Calendar / CalendarRange, DatePicker / DatePickerRange, Scheduler
- **Trace** — Trace and TraceCollapsible for reasoning/tool steps

Core utilities are exported too (`cn`, `mergeClass`, `cva`, `toISO`) for building your own components with the same conventions. `toISO(date)` serializes a `Date` to a `YYYY-MM-DD` string in the local timezone (unlike `Date#toISOString()`, which is UTC and may shift the day). `Fetch` (fetch wrapper) and i18n (`locale`, `addLang`, `t`) are exported as well.

Thanks to SigPro's philosophy — no compiler, no bundler, no virtual DOM — the live docs run examples straight from plain modules in the browser: edit any example and watch the result update on the spot, no refresh needed. Every component's props, variants and examples: [sigproui.natxocc.com](https://sigproui.natxocc.com).

## Theming

Theming is plain CSS and not tied to any ecosystem — no Tailwind config, no CSS-in-JS runtime, no build step. Every aspect of the look and feel (brand colors, corner rounding, motion, control sizes, spacing, light and dark palettes) comes from CSS custom properties, so rebranding the whole library is just a matter of overriding them in your own stylesheet. Toggle the `dark` class on `<html>` to switch between light and dark themes.

## License

MIT — see [LICENSE](./LICENSE).