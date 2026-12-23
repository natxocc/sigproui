import {
  a,
  code,
  div,
  h2,
  h3,
  header,
  li,
  p,
  pre,
  section,
  table,
  tbody,
  td,
  th,
  thead,
  tr,
  ul,
} from "./dom.ts";

const GITHUB_URL = "https://github.com/natxocc/sigproui";

/**
 * AI Skills page: how to use SKILL.md with AI coding agents and why the
 * SigPro + sigproui model is the most efficient stack for AI-built apps.
 *
 * Bundle numbers are measured, not promised: every stack below was bundled
 * with the same toolchain (bun --minify) from a minimal reactive counter.
 */
export function aiSkillsPage(apps: { id: string; title: string }[]): Element {
  const appLinks = ul(
    apps.map((app) =>
      li(a({ href: `#${app.id}` }, app.title)),
    ),
  );

  return section({ id: "ai-skills", class: "demo" }, [
    header({ class: "demo-head" }, [
      h2("AI Skills"),
      p(
        { class: "demo-desc" },
        "sigproui ships as an agent skill: one compact SKILL.md that teaches any AI coding agent the entire library. Built on SigPro — no virtual DOM, no compiler, no build step — it is the most resource-efficient way to generate large applications with AI.",
      ),
    ]),

    div({ class: "demo-example" }, [
      h3({ class: "demo-example-title" }, "How to use SKILL.md"),
      p(
        { class: "demo-example-desc" },
        "SKILL.md is a few kilobytes of dense, example-first API documentation: imports, every component and its props, theming tokens and recipes. It follows the open Agent Skills format (YAML frontmatter) and is published on ",
        a({ href: "https://skills.sh/", target: "_blank", rel: "noopener noreferrer" }, "skills.sh"),
        " — the open directory of agent skills. Give it to your agent and it stops guessing APIs:",
      ),
      pre(
        { class: "demo-code" },
        code(`# Option A — skills.sh (open agent-skills ecosystem)
# Browse and install the sigproui skill with the skills CLI:
npx skills            # discover → install "sigproui"

# Option B — copy the file into your project's skill folder
#   Claude Code:            .claude/skills/sigproui/SKILL.md
#   Other Agent-Skills agents: your agent's skills directory
# Full file: ${GITHUB_URL}/blob/main/SKILL.md

# Option C — any agent that reads rules files (AGENTS.md, .cursorrules…)
# Add one line: "Read SKILL.md before writing UI code."`),
      ),
      p(
        { class: "demo-example-desc", style: "margin-top:.75rem;" },
        "Because the whole API fits in a tiny context footprint, agents generate correct sigproui code on the first attempt — no scaffolding, no config files, no framework incantations to memorize.",
      ),
    ]),

    div({ class: "demo-example" }, [
      h3({ class: "demo-example-title" }, "Why SigPro + sigproui for AI-built apps"),
      ul({ class: "demo-example-desc" }, [
        li("No build step, no compiler, no JSX/SFC. Plain functions returning DOM — the code the agent writes is exactly the code the browser runs. Edit and refresh."),
        li("No virtual DOM. SigPro signals update the exact text node that changed: minimal CPU, minimal memory, no diffing, no re-render storms in large apps."),
        li("Small, modular, tree-shakeable. Every component is an independent function; whatever you don't import never reaches the bundle."),
        li("One SKILL.md instead of a docs sprawl. Agents get the entire library in a single compact file — ideal for vibe coding and long sessions."),
        li("Zero lock-in. The same files run in a browser with no tooling, inside Vite or any bundler, or on Node/Deno/Bun. Start without a build step; add one later only if you want."),
      ]),
    ]),

    div({ class: "demo-example" }, [
      h3({ class: "demo-example-title" }, "Measured, not promised"),
      p(
        { class: "demo-example-desc" },
        "Every stack below was bundled with the same toolchain (bun --minify) from a minimal reactive counter app. Framework figures are runtime-only; sigproui's figure is a real app shipping 8 components (Button, Input, Select, Dialog, DataTable, Card, Toaster) on top of the SigPro runtime:",
      ),
      table({ class: "options-table" }, [
        thead([
          tr([th("Stack"), th("Minimal app (raw · min+gzip)"), th("Build step"), th("Update model")]),
        ]),
        tbody([
          tr([
            td(code("SigPro + sigproui")),
            td("10 KB · 3.9 KB (runtime) — 157 KB · 49 KB with the 8-component app above"),
            td("None — plain ESM, runs as-is"),
            td("Signals → direct DOM writes"),
          ]),
          tr([
            td(code("React 19")),
            td("431 KB · 127 KB (react + react-dom)"),
            td("JSX compile + bundler"),
            td("Virtual DOM diffing"),
          ]),
          tr([
            td(code("Vue 3")),
            td("98 KB · 37 KB (runtime only; SFC apps compile larger)"),
            td("Compiler for real apps"),
            td("Virtual DOM (compiler-optimized)"),
          ]),
          tr([
            td(code("Svelte 5")),
            td("55 KB · 20 KB (runtime alone; app code adds compiled output)"),
            td("Svelte compiler required"),
            td("Compiled to direct DOM ops"),
          ]),
          tr([
            td(code("Solid 2")),
            td("Fine-grained signals like SigPro, but the toolchain is mandatory"),
            td("Bundler + JSX"),
            td("Signals → direct DOM writes"),
          ]),
        ]),
      ]),
      p(
        { class: "demo-example-desc", style: "margin-top:.75rem;" },
        "The SigPro runtime alone is smaller than any framework's empty baseline — and a full sigproui app with a data table, dialogs and toasts weighs less than a bare React app that renders nothing.",
      ),
    ]),

    div({ class: "demo-example" }, [
      h3({ class: "demo-example-title" }, "Two ways to ship"),
      p(
        { class: "demo-example-desc" },
        "Closed ecosystems (Vite, etc.): npm install sigproui sigpro, import the CSS once, and everything tree-shakes like any other ESM library. No framework lock-in — mix it with anything, or with nothing.",
      ),
      p(
        { class: "demo-example-desc", style: "margin-top:.5rem;" },
        "Vibe coding / zero build: no scaffold, no config files, no node_modules archaeology. The agent writes plain .js informed by SKILL.md, you refresh the browser, and the app is live. That is the fastest path from prompt to product there is.",
      ),
    ]),

    div({ class: "demo-example" }, [
      h3({ class: "demo-example-title" }, `The proof: ${apps.length} complete apps, running live on this page`),
      p(
        { class: "demo-example-desc" },
        "This very site ships these complete applications as real, editable examples — no compilation, no virtual DOM, no build step. Every one of them runs in your browser right now:",
      ),
      appLinks,
      p(
        { class: "demo-example-desc", style: "margin-top:.75rem;" },
        "That is the SigPro bet in practice: large, resource-efficient applications — low memory footprint, tiny bundles, instant startup — that teams can build in a fraction of the time because the toolchain never gets in the way.",
      ),
    ]),
  ]);
}