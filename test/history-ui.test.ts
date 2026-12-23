import "./dom-setup.ts";
import { afterEach, describe, expect, test } from "bun:test";
import { unmount } from "ignajs";
import { locale } from "../src/lang/index.ts";
import { History } from "../src/apps/history.ts";
import { createHistoryDemo } from "../src/apps/history-demo.ts";
import { InMemoryHistoryService } from "../src/apps/history-demo.ts";

locale("en");

const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(check: () => boolean, timeout = 800): Promise<void> {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeout) throw new Error("Timed out waiting for UI state");
    await wait(10);
  }
}

function buttonByText(root: ParentNode, text: string): HTMLButtonElement | undefined {
  return Array.from(root.querySelectorAll<HTMLButtonElement>("button")).find((button) =>
    button.textContent?.replace(/\s+/g, " ").trim().includes(text),
  );
}

function setInput(el: HTMLInputElement, value: string): void {
  el.value = value;
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

const mounted: Element[] = [];
function mountRoot(el: Element): Element {
  document.body.appendChild(el);
  mounted.push(el);
  return el;
}

afterEach(() => {
  for (const root of mounted.splice(0)) {
    unmount(root);
  }
  document.querySelectorAll(".ig-overlay-root").forEach((el) => el.remove());
});

async function setup(patch: { latency?: number } = {}) {
  const demo = createHistoryDemo({ latency: patch.latency ?? 0 });
  const root = mountRoot(History({ gateway: demo.gateway })) as HTMLElement;
  await waitFor(() => root.querySelector(".ig-dt-row") !== null);
  return { demo, root };
}

describe("History component", () => {
  test("renders the audit panel, stats and event rows", async () => {
    const { root } = await setup();

    expect(root.classList.contains("ig-history")).toBe(true);
    expect(root.querySelector(".ig-history-title")?.textContent).toBe("History");
    expect(root.querySelector(".ig-history-subtitle")?.textContent).toContain("Audit access");
    expect(root.textContent).toContain("Mara Vidal signed in from Chrome on macOS");
    expect(root.textContent).toContain("Invoice INV-2048 marked as paid");
    expect(root.querySelectorAll(".ig-history-stat")).toHaveLength(4);
    expect(root.querySelector(".ig-history-stat-value")?.textContent).toBe("29");
    expect(root.querySelector(".ig-history-live-control")?.textContent).toContain("Live");
    expect(root.querySelector(".ig-dt-row")).not.toBeNull();
    // DataTable's own toolbar/footer are hidden in favor of History's filter bar and footer.
    expect(root.querySelector(".ig-history-datatable > .ig-dt-actions")).not.toBeNull();
    expect(root.querySelector(".ig-history-count")?.textContent).toBe("Showing 1–20 of 29");
  });

  test("filters by category, search and severity, and clears filters", async () => {
    const { root } = await setup();

    const accessToggle = Array.from(
      root.querySelectorAll<HTMLButtonElement>(".ig-history-categories .ig-toggle-group-item"),
    ).find((button) => button.textContent?.includes("Access"));
    accessToggle?.click();
    await waitFor(() =>
      !root.textContent?.includes("Invoice INV-2048 marked as paid") &&
      root.textContent?.includes("Mara Vidal signed in from Chrome on macOS"),
    );
    expect(root.querySelector(".ig-history-active-filters")?.textContent).toContain("Access");

    buttonByText(root, "Clear filters")?.click();
    await waitFor(() => root.textContent?.includes("Invoice INV-2048 marked as paid") === true);

    const search = root.querySelector<HTMLInputElement>('.ig-history-filter-grid input[type="search"]')!;
    setInput(search, "INV-2048");
    await waitFor(
      () =>
        root.textContent?.includes("Invoice INV-2048 marked as paid") === true &&
        root.textContent?.includes("Mara Vidal signed in from Chrome on macOS") === false,
      1200,
    );
    expect(root.querySelector(".ig-history-count")?.textContent).toBe("Showing 1–1 of 1");

    if (search.value !== "INV-2048") setInput(search, "INV-2048");
    const clearSearch = root.querySelector<HTMLButtonElement>(".ig-history-active-filters .ig-history-filter-chip");
    expect(clearSearch?.getAttribute("aria-label")).toContain("Remove filter");
    clearSearch?.click();
    await waitFor(() => root.textContent?.includes("Showing 1–20 of 29") === true);

    const severityTrigger = root.querySelector<HTMLButtonElement>('button[aria-label="Severity"]')!;
    severityTrigger.click();
    await waitFor(() => document.querySelector(".ig-select-option") !== null);
    const criticalOption = Array.from(document.querySelectorAll<HTMLElement>(".ig-select-option")).find(
      (option) => option.textContent?.trim().startsWith("Critical"),
    );
    expect(criticalOption).toBeDefined();
    criticalOption!.click();
    await waitFor(
      () =>
        root.textContent?.includes("Webhook hook-invoices failed with HTTP 502") === true &&
        root.textContent?.includes("Mara Vidal signed in from Chrome on macOS") === false,
    );
    expect(root.querySelector(".ig-history-active-filters")?.textContent).toContain("Critical");
  });

  test("paginates, opens the detail drawer and shows changes and raw JSON", async () => {
    const { root } = await setup();

    const pageTwo = Array.from(
      root.querySelectorAll<HTMLButtonElement>(".ig-pagination-num"),
    ).find((button) => button.textContent?.trim() === "2");
    expect(pageTwo).toBeDefined();
    pageTwo!.click();
    await waitFor(() => root.querySelector(".ig-history-count")?.textContent === "Showing 21–29 of 29");
    expect(root.textContent).toContain("Webhook hook-invoices delivered on retry 5");

    const firstPage = Array.from(
      root.querySelectorAll<HTMLButtonElement>(".ig-pagination-num"),
    ).find((button) => button.textContent?.trim() === "1");
    firstPage!.click();
    await waitFor(() => root.querySelector(".ig-history-count")?.textContent === "Showing 1–20 of 29");

    const invoiceRow = Array.from(root.querySelectorAll<HTMLElement>(".ig-dt-row")).find((row) =>
      row.textContent?.includes("Invoice INV-2048 marked as paid"),
    );
    expect(invoiceRow).toBeDefined();
    const detailButton = invoiceRow!.querySelector<HTMLButtonElement>(
      'button[aria-label="View event details"]',
    );
    expect(detailButton).not.toBeNull();
    detailButton!.click();
    await waitFor(() => document.querySelector(".ig-history-drawer") !== null);

    const drawer = document.querySelector<HTMLElement>(".ig-history-drawer")!;
    expect(drawer.textContent).toContain("Event details");
    expect(drawer.textContent).toContain("Invoice INV-2048 marked as paid");
    expect(drawer.textContent).toContain("Mara Vidal");
    expect(drawer.textContent).toContain("req-9f1a28");

    const changesTab = buttonByText(drawer, "Changes");
    changesTab?.click();
    await waitFor(() => drawer.textContent?.includes("pending") === true);
    expect(drawer.textContent).toContain("status");
    expect(drawer.textContent).toContain("paid");

    const rawTab = buttonByText(drawer, "Raw payload");
    rawTab?.click();
    await waitFor(() => drawer.querySelector(".ig-history-json")?.textContent?.includes('"INV-2048"') === true);
    expect(drawer.querySelector(".ig-history-json")?.textContent).toContain('"category": "data"');

    const closeButton = buttonByText(drawer, "Close");
    closeButton?.click();
    await waitFor(() => document.querySelector(".ig-history-drawer") === null);
  });

  test("appends live events when subscribed and supports controlled initial filters", async () => {
    const demo = createHistoryDemo({ latency: 0 });
    const root = mountRoot(
      History({
        gateway: demo.gateway,
        initialQuery: { category: "access", pageSize: 10 },
      }),
    ) as HTMLElement;
    await waitFor(() => root.querySelector(".ig-dt-row") !== null);
    expect(root.textContent).toContain("Mara Vidal signed in from Chrome on macOS");
    expect(root.textContent).not.toContain("Invoice INV-2048 marked as paid");
    expect(root.querySelector(".ig-history-count")?.textContent).toBe("Showing 1–8 of 8");

    demo.service.append({
      id: "live-1",
      timestamp: new Date().toISOString(),
      category: "access",
      action: "login",
      actor: { id: "u-ana", name: "Ana López", type: "user" },
      source: "Portal",
      resource: { type: "sessions", id: "sess-live", label: "Web session" },
      summary: "Ana López signed in from a new device",
    });
    await waitFor(() => root.textContent?.includes("Ana López signed in from a new device") === true);
    expect(root.querySelector(".ig-history-count")?.textContent).toBe("Showing 1–9 of 9");
  });

  test("updates labels on locale change and never leaks raw translation keys", async () => {
    const { root, demo } = await setup();
    expect(root.querySelector(".ig-history-title")?.textContent).toBe("History");

    locale("es");
    await waitFor(() => root.querySelector(".ig-history-title")?.textContent === "Historial");
    expect(root.querySelector("th")?.textContent).toContain("Hora");
    expect(root.querySelector("input[type=search]")?.getAttribute("placeholder")).toBe(
      "Buscar eventos, actores, registros…",
    );
    expect(root.querySelector("button.ig-history-date")?.textContent).toContain("Rango de fechas");
    expect(
      [...root.querySelectorAll(".ig-combobox-trigger")].map((b) => b.textContent?.trim()),
    ).toEqual(["Cualquier actor", "Cualquier acción"]);
    expect(root.textContent).not.toContain("ig.history.");

    demo.service.append({
      id: "custom-action-1",
      timestamp: new Date().toISOString(),
      category: "action",
      action: "custom_action",
      summary: "Custom action recorded",
    });
    await waitFor(() => root.textContent?.includes("Custom action recorded") === true);
    expect(root.textContent).toContain("custom_action");
    expect(root.textContent).not.toContain("ig.history.action.custom_action");
    expect(root.textContent).not.toContain("ig.history.");

    locale("en");
  });

  test("shows an error state and retries", async () => {
    let failing = true;
    const service = new InMemoryHistoryService({
      events: [
        {
          id: "one",
          timestamp: Date.now(),
          category: "system",
          action: "backup",
          summary: "Backup completed",
        },
      ],
    });
    const gateway = service.gateway();
    const root = mountRoot(
      History({
        gateway: {
          load: async (query, signal) => {
            if (failing) throw new Error("offline");
            return gateway.load(query, signal);
          },
        },
      }),
    ) as HTMLElement;
    await waitFor(() => root.querySelector(".ig-alert") !== null);
    expect(root.textContent).toContain("Could not load history");

    failing = false;
    buttonByText(root, "Try again")?.click();
    await waitFor(() => root.querySelector(".ig-dt-row") !== null);
    expect(root.textContent).toContain("Backup completed");
  });
});
