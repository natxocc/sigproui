import "./dom-setup.ts";
import { afterEach, describe, expect, test } from "bun:test";
import { locale } from "../src/lang/index.ts";
import { Mail } from "../src/apps/mail.ts";
import { createMailDemo } from "../src/apps/mail-demo.ts";
import type { MailClientEvent } from "../src/apps/mail-model.ts";

locale("en");

const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(check: () => boolean, timeout = 600): Promise<void> {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeout) throw new Error("Timed out waiting for UI state");
    await wait(10);
  }
}

function buttonByLabel(root: ParentNode, label: string): HTMLButtonElement | undefined {
  return Array.from(root.querySelectorAll<HTMLButtonElement>("button")).find(
    (button) =>
      button.getAttribute("aria-label") === label ||
      button.getAttribute("title") === label ||
      button.textContent?.replace(/\s+/g, " ").trim() === label,
  );
}

function buttonContaining(root: ParentNode, text: string): HTMLButtonElement | undefined {
  return Array.from(root.querySelectorAll<HTMLButtonElement>("button")).find((button) =>
    button.textContent?.replace(/\s+/g, " ").trim().includes(text),
  );
}

function typeInto(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

function press(el: Element, key: string): void {
  el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
}

async function setupMail() {
  const demo = createMailDemo();
  const store = demo.store;
  const events: MailClientEvent[] = [];
  const root = Mail({
    accounts: () => store.accounts(),
    mailboxes: () => store.mailboxes(),
    messages: () => store.messages(),
    identities: () => store.accounts().flatMap((account) => account.identities ?? []),
    contacts: demo.contacts,
    selectedAccountId: () => store.accountId(),
    onAccountChange: (id) => {
      void store.selectAccount(id);
    },
    selectedMailboxId: () => store.mailboxId(),
    onMailboxChange: (id) => {
      void store.selectMailbox(id);
    },
    onEvent: (event) => {
      events.push(event);
      void store.applyClientEvent(event);
    },
  }) as HTMLElement;
  document.body.appendChild(root);
  await waitFor(() => store.messages().length > 0 && root.querySelectorAll(".sp-list-item").length > 0);
  return { demo, store, events, root };
}

function folderRow(root: HTMLElement, label: string): HTMLElement {
  const row = Array.from(root.querySelectorAll<HTMLElement>(".sp-mail-folders .sp-tree-row")).find(
    (el) => el.querySelector(".sp-tree-label")?.textContent?.trim() === label,
  );
  if (!row) throw new Error(`Folder not found: ${label}`);
  return row;
}

function messageRow(root: HTMLElement, key: string): HTMLElement {
  const row = root.querySelector<HTMLElement>(`.sp-list-item[data-key="${key}"]`);
  if (!row) throw new Error(`Message row not found: ${key}`);
  return row;
}

function composeDialog(): HTMLElement {
  const dialog = document.querySelector<HTMLElement>(".sp-mail-compose-dialog:not([hidden])");
  if (!dialog) throw new Error("Compose dialog is not open");
  return dialog;
}

function isComposeOpen(): boolean {
  return Boolean(document.querySelector(".sp-mail-compose-dialog:not([hidden])"));
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("Mail workspace", () => {
  test("renders accounts, folders with unread badges, threads and message sections", async () => {
    const { demo, store, root } = await setupMail();

    expect(root.classList.contains("sp-mail")).toBe(true);
    expect(root.dataset.hasMessage).toBe("false");
    expect(root.querySelector(".sp-mail-brand-title")?.textContent).toBe("Mail");
    expect(root.querySelector(".sp-mail-account-select .sp-select-value")?.textContent).toBe(
      "Mara · Acme Studio",
    );

    const labels = Array.from(root.querySelectorAll(".sp-mail-folders .sp-tree-label")).map(
      (label) => label.textContent?.trim(),
    );
    expect(labels).toEqual([
      "Inbox",
      "Drafts",
      "Sent",
      "Archive",
      "Junk",
      "Trash",
      "Projects",
      "Clientes",
      "Facturación",
    ]);
    expect(root.querySelector('.sp-tree-row[data-node-id="acme-inbox"] .sp-tree-badge')?.textContent).toBe("4");
    expect(root.querySelector('.sp-tree-row[data-node-id="acme-inbox"]')?.classList.contains("is-selected")).toBe(true);

    const sectionLabels = Array.from(root.querySelectorAll(".sp-list-section-label")).map(
      (label) => label.textContent?.trim(),
    );
    expect(sectionLabels).toContain("Today");
    expect(root.querySelectorAll(".sp-list-item")).toHaveLength(5);

    const threadRow = messageRow(root, "m-proposal-3");
    expect(threadRow.textContent).toContain("Elena Campos");
    expect(threadRow.textContent).toContain("Re: Propuesta Q1");
    expect(threadRow.textContent).toContain("3");
    expect(threadRow.dataset.unread).toBe("true");
    expect(messageRow(root, "m-newsletter").textContent).toContain("Diseño Semanal");
    expect(messageRow(root, "m-newsletter").querySelector(".sp-mail-attach-icon")).toBeTruthy();

    expect(root.querySelector(".sp-mail-reader-empty")?.textContent).toContain("Select a message");

    await store.selectAccount("personal");
    await waitFor(() => root.querySelector(".sp-mail-account-select .sp-select-value")?.textContent === "Mara · Personal");
    expect(root.querySelectorAll(".sp-mail-folders .sp-tree-label")).toHaveLength(7);
    const personalRows = Array.from(root.querySelectorAll<HTMLElement>(".sp-list-item")).map(
      (row) => row.dataset.key,
    );
    expect(personalRows.sort()).toEqual(["m-personal-1", "m-personal-2"]);
    store.dispose();
  });

  test("navigates folders, opens an unread threaded message and toggles remote images", async () => {
    const { demo, store, events, root } = await setupMail();

    folderRow(root, "Sent").click();
    await waitFor(() => root.querySelectorAll(".sp-list-item").length === 2);
    expect(store.mailboxId()).toBe("acme-sent");
    expect(events.some((event) => event.type === "mail:select-mailbox")).toBe(true);
    expect(root.querySelector(".sp-mail-folder-name")?.textContent).toBe("Sent");
    expect(root.textContent).toContain("Siguientes pasos con BrightLabs");

    folderRow(root, "Inbox").click();
    await waitFor(() => root.querySelectorAll(".sp-list-item").length === 5);

    messageRow(root, "m-newsletter").click();
    await waitFor(() => root.dataset.hasMessage === "true");
    expect(root.querySelector(".sp-mail-subject")?.textContent).toBe(
      "5 patrones de diseño editorial para 2026",
    );
    expect(root.querySelectorAll(".sp-mail-message")).toHaveLength(1);
    expect(root.querySelector(".sp-mail-message-body")?.textContent).toContain(
      "5 patrones de diseño editorial para 2026",
    );

    // Opening unread mail marks it read and notifies the host.
    expect(store.messages().find((message) => message.id === "m-newsletter")?.flags.read).toBe(true);
    expect(demo.gateway.messages.find((message) => message.id === "m-newsletter")?.flags.read).toBe(true);
    expect(
      events.some(
        (event) =>
          event.type === "mail:set-flags" &&
          event.messageIds.includes("m-newsletter") &&
          event.flags.read === true,
      ),
    ).toBe(true);
    expect(messageRow(root, "m-newsletter").dataset.unread).toBe("false");

    // Remote images blocked, inline cid image resolved.
    const reader = root.querySelector(".sp-mail-reader")!;
    const blocked = reader.querySelector<HTMLImageElement>(".sp-mail-body-html img[data-blocked]")!;
    expect(blocked).toBeTruthy();
    expect(blocked.getAttribute("src")).toBeNull();
    expect(blocked.getAttribute("data-blocked-src")).toContain("banner.png");
    const inline = reader.querySelector<HTMLImageElement>('.sp-mail-body-html img[alt="Diseño Semanal"]:not([data-blocked])')!;
    expect(inline.getAttribute("src")).toStartWith("data:image/svg+xml");
    expect(reader.querySelector(".sp-mail-remote-bar")).toBeTruthy();

    reader.querySelector<HTMLButtonElement>(".sp-mail-remote-bar [role='switch']")!.click();
    await waitFor(() => {
      const img = reader.querySelector<HTMLImageElement>(".sp-mail-body-html img");
      return img?.getAttribute("src")?.includes("banner.png") ?? false;
    });
    const allowed = reader.querySelector<HTMLImageElement>(".sp-mail-body-html img")!;
    expect(allowed.hasAttribute("data-blocked")).toBe(false);
    expect(allowed.getAttribute("src")).toBe("https://example.com/newsletter/banner.png");

    // Attachments are listed in the reading pane.
    messageRow(root, "m-invoice").click();
    await waitFor(() => root.querySelector(".sp-mail-subject")?.textContent?.includes("Factura 2026-014") ?? false);
    const attachments = root.querySelector(".sp-mail-message-attachments");
    expect(attachments?.textContent).toContain("factura-2026-014.pdf");
    expect(attachments?.textContent).toContain("horas-enero.csv");

    // Threaded conversation shows every message in the thread.
    messageRow(root, "m-proposal-3").click();
    await waitFor(() => root.querySelectorAll(".sp-mail-message").length === 3);
    expect(root.querySelector(".sp-mail-subject")?.textContent).toBe(
      "Re: Propuesta Q1 — alcance y calendario",
    );
    const replyBar = root.querySelector(".sp-mail-reply-bar")!;
    expect(buttonContaining(replyBar, "Reply")).toBeTruthy();
    expect(buttonContaining(replyBar, "Reply all")).toBeTruthy();
    expect(buttonContaining(replyBar, "Forward")).toBeTruthy();
    store.dispose();
  });

  test("double-clicking a message row opens a detached Winbox viewer", async () => {
    const { store, root } = await setupMail();

    const row = messageRow(root, "m-newsletter");
    const checkbox = row.querySelector<HTMLInputElement>(".sp-list-checkbox")!;
    checkbox.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    await wait(10);
    expect(document.querySelector(".sp-mail-message-dialog:not([hidden])")).toBeNull();

    row.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    await waitFor(() => Boolean(document.querySelector(".sp-mail-message-dialog:not([hidden])")));
    const win = document.querySelector<HTMLElement>(".sp-mail-message-dialog:not([hidden])")!;
    expect(win.classList.contains("sp-winbox")).toBe(true);
    expect(win.querySelector(".sp-winbox-title")?.textContent).toBe(
      "5 patrones de diseño editorial para 2026",
    );
    expect(win.querySelector(".sp-mail-message-body")?.textContent).toContain(
      "5 patrones de diseño editorial para 2026",
    );
    expect(win.querySelectorAll(".sp-mail-message")).toHaveLength(1);
    expect(win.querySelector(".sp-mail-reply-bar")?.textContent).toContain("Reply");

    // The reading pane follows the same message and marks it read.
    expect(root.dataset.hasMessage).toBe("true");
    expect(store.messages().find((message) => message.id === "m-newsletter")?.flags.read).toBe(true);

    win.querySelector<HTMLButtonElement>(".sp-winbox-action--close")!.click();
    await waitFor(() => !document.querySelector(".sp-mail-message-dialog:not([hidden])"));
    store.dispose();
  });

  test("selects rows with checkboxes and runs bulk actions", async () => {
    const { demo, store, events, root } = await setupMail();

    const checkbox = (key: string) =>
      messageRow(root, key).querySelector<HTMLInputElement>(".sp-list-checkbox")!;

    // Select all visible rows, then clear.
    root.querySelector<HTMLInputElement>(".sp-mail-select-all")!.click();
    await waitFor(() => root.querySelector(".sp-mail-selected-count")?.textContent === "5 selected");
    expect(
      Array.from(root.querySelectorAll<HTMLInputElement>(".sp-list-checkbox")).every((box) => box.checked),
    ).toBe(true);
    buttonContaining(root.querySelector(".sp-mail-bulk-bar")!, "Clear selection")!.click();
    await waitFor(() => !root.querySelector(".sp-mail-bulk-bar"));
    expect(root.querySelectorAll(".sp-mail-bulk-bar")).toHaveLength(0);

    checkbox("m-ceo").click();
    await waitFor(() => Boolean(root.querySelector(".sp-mail-bulk-bar")));
    expect(root.querySelector(".sp-mail-selected-count")?.textContent).toBe("1 selected");
    checkTrue(checkbox("m-ceo").checked);

    checkbox("m-newsletter").click();
    await waitFor(() => root.querySelector(".sp-mail-selected-count")?.textContent === "2 selected");

    // Bulk archive removes the selected rows from Inbox and emits mail:archive.
    root.querySelector<HTMLButtonElement>(".sp-mail-bulk-bar button[aria-label='Archive']")!.click();
    await waitFor(() => !root.querySelector('.sp-list-item[data-key="m-ceo"]'));
    expect(root.querySelector('.sp-list-item[data-key="m-newsletter"]')).toBeNull();
    expect(root.querySelectorAll(".sp-list-item")).toHaveLength(3);
    expect(
      events.some(
        (event) =>
          event.type === "mail:archive" &&
          event.messageIds.includes("m-ceo") &&
          event.messageIds.includes("m-newsletter"),
      ),
    ).toBe(true);
    expect(demo.gateway.messages.find((message) => message.id === "m-ceo")?.mailboxIds).toEqual([
      "acme-archive",
    ]);

    // Bulk move to Archive via the move menu.
    checkbox("m-invoice").click();
    await waitFor(() => root.querySelector(".sp-mail-selected-count")?.textContent === "1 selected");
    buttonContaining(root.querySelector(".sp-mail-bulk-bar")!, "Move to")!.click();
    const menuItems = () => Array.from(document.querySelectorAll<HTMLElement>("[role='menu'] [role='menuitem']"));
    await waitFor(() => menuItems().some((item) => item.textContent?.replace(/\s+/g, " ").trim() === "Archive"));
    const archiveItem = menuItems().find((item) => item.textContent?.replace(/\s+/g, " ").trim() === "Archive");
    expect(archiveItem).toBeTruthy();
    archiveItem!.click();
    await waitFor(() => !root.querySelector('.sp-list-item[data-key="m-invoice"]'));
    expect(demo.gateway.messages.find((message) => message.id === "m-invoice")?.mailboxIds).toEqual([
      "acme-archive",
      "acme-finanzas",
    ]);
    store.dispose();
  });

  test("uses danger styling and asks for confirmation before deleting messages", async () => {
    const { demo, store, events, root } = await setupMail();

    expect(root.querySelector(".sp-mail-folders .sp-mail-trash-icon")).toBeTruthy();

    messageRow(root, "m-ceo").click();
    await waitFor(() => root.dataset.hasMessage === "true");
    const trashButton = root.querySelector<HTMLButtonElement>(
      ".sp-mail-reader-actions button[aria-label='Delete']",
    )!;
    expect(trashButton).toBeTruthy();
    expect(trashButton.classList.contains("sp-mail-danger")).toBe(true);

    // First click only opens the modal confirmation; cancel keeps the message.
    trashButton.click();
    await waitFor(() => Boolean(document.querySelector(".sp-mail-delete-confirm")));
    let confirm = document.querySelector<HTMLButtonElement>(".sp-mail-delete-confirm")!;
    let panel = confirm.closest<HTMLElement>(".sp-overlay-panel")!;
    expect(panel.querySelector(".sp-overlay-title")?.textContent).toBe(
      "Delete “Urgente: revisión de presupuesto antes de la comida”?",
    );
    expect(panel.textContent).toContain("The messages will be moved to Trash.");
    expect(confirm.textContent?.trim()).toBe("Delete");
    expect(demo.gateway.messages.find((message) => message.id === "m-ceo")?.mailboxIds).toEqual([
      "acme-inbox",
    ]);
    expect(events.some((event) => event.type === "mail:delete")).toBe(false);

    buttonContaining(panel, "Cancel")!.click();
    await waitFor(() => !document.querySelector(".sp-mail-delete-confirm"));
    expect(demo.gateway.messages.find((message) => message.id === "m-ceo")?.mailboxIds).toEqual([
      "acme-inbox",
    ]);

    // Confirming moves the message to Trash and emits mail:delete.
    trashButton.click();
    await waitFor(() => Boolean(document.querySelector(".sp-mail-delete-confirm")));
    confirm = document.querySelector<HTMLButtonElement>(".sp-mail-delete-confirm")!;
    confirm.click();
    await waitFor(() => !document.querySelector(".sp-mail-delete-confirm"));
    await waitFor(() =>
      demo.gateway.messages.find((message) => message.id === "m-ceo")?.mailboxIds.includes("acme-trash") ??
      false,
    );
    expect(events.some((event) => event.type === "mail:delete")).toBe(true);

    // Inside Trash the confirmation warns that deletion is permanent.
    folderRow(root, "Trash").click();
    await waitFor(() => Boolean(root.querySelector('.sp-list-item[data-key="m-ceo"]')));
    messageRow(root, "m-ceo").click();
    await waitFor(() => root.dataset.hasMessage === "true");
    root
      .querySelector<HTMLButtonElement>(".sp-mail-reader-actions button[aria-label='Delete']")!
      .click();
    await waitFor(() => Boolean(document.querySelector(".sp-mail-delete-confirm")));
    confirm = document.querySelector<HTMLButtonElement>(".sp-mail-delete-confirm")!;
    panel = confirm.closest<HTMLElement>(".sp-overlay-panel")!;
    expect(panel.textContent).toContain("This action cannot be undone.");
    expect(confirm.textContent?.trim()).toBe("Delete permanently");
    buttonContaining(panel, "Cancel")!.click();
    await waitFor(() => !document.querySelector(".sp-mail-delete-confirm"));
    store.dispose();
  });

  test("replies to a message, sends through the gateway and keeps thread metadata", async () => {
    const { demo, store, events, root } = await setupMail();

    messageRow(root, "m-newsletter").click();
    await waitFor(() => root.dataset.hasMessage === "true");

    buttonContaining(root.querySelector(".sp-mail-reply-bar")!, "Reply")!.click();
    const dialog = composeDialog();
    await wait(10);
    expect(dialog.querySelector(".sp-winbox-title")?.textContent).toBe("Reply");

    const chip = dialog.querySelector(".sp-token-chip");
    expect(chip?.textContent).toContain("Diseño Semanal");
    expect(chip?.textContent).toContain("hola@disenosemanal.example");
    const subject = dialog.querySelector<HTMLInputElement>("input[aria-label='Subject']")!;
    expect(subject.value).toBe("Re: 5 patrones de diseño editorial para 2026");
    const surface = dialog.querySelector<HTMLElement>(".sp-editor-surface")!;
    expect(surface.textContent).toContain("Diseño Semanal");
    expect(surface.innerHTML).toContain("<blockquote>");

    surface.innerHTML = "<p>Gracias, lo revisamos esta semana.</p>";
    surface.dispatchEvent(new Event("input", { bubbles: true }));
    await wait(10);

    buttonContaining(dialog.querySelector(".sp-mail-compose-footer")!, "Send")!.click();
    await waitFor(() => !isComposeOpen());

    expect(events.some((event) => event.type === "mail:send")).toBe(true);
    const sent = demo.gateway.messages.find((message) => message.subject.startsWith("Re: 5 patrones"));
    expect(sent).toBeTruthy();
    expect(sent?.mailboxIds).toEqual(["acme-sent"]);
    expect(sent?.inReplyTo).toBe("m-newsletter");
    expect(sent?.references).toContain("m-newsletter");
    expect(sent?.to[0]?.email).toBe("hola@disenosemanal.example");
    expect(sent?.from[0]?.email).toBe("mara@acme.studio");
    expect(sent?.bodyHtml).toContain("Gracias, lo revisamos esta semana.");
    store.dispose();
  });

  test("compose validates recipients, adds tokens, saves a draft and discards it", async () => {
    const { demo, store, events, root } = await setupMail();

    root.querySelector<HTMLButtonElement>(".sp-mail-compose-btn")!.click();
    const dialog = composeDialog();
    await wait(10);
    expect(dialog.classList.contains("sp-winbox")).toBe(true);
    expect(dialog.querySelector(".sp-winbox-title")?.textContent).toBe("New message");
    expect(dialog.querySelector(".sp-winbox-action--min")).toBeTruthy();
    expect(dialog.querySelector(".sp-winbox-action--max")).toBeTruthy();

    // No recipients → inline error, dialog stays open.
    buttonContaining(dialog.querySelector(".sp-mail-compose-footer")!, "Send")!.click();
    await wait(10);
    const error = dialog.querySelector<HTMLElement>(".sp-mail-compose-error")!;
    expect(error.textContent).toBe("Add at least one recipient.");
    expect(error.getAttribute("style")).toBeNull();
    expect(isComposeOpen()).toBe(true);

    const tokenInput = dialog.querySelector<HTMLInputElement>(".sp-mail-token-field input")!;
    typeInto(tokenInput, "not-an-email");
    await wait(10);
    press(tokenInput, "Enter");
    await wait(10);
    expect(dialog.querySelectorAll(".sp-token-chip")).toHaveLength(0);
    expect(tokenInput.getAttribute("aria-invalid")).toBe("true");

    typeInto(tokenInput, "elena@northwind.example");
    await wait(10);
    press(tokenInput, "Enter");
    await wait(10);
    const chips = Array.from(dialog.querySelectorAll(".sp-token-chip")).map((chip) => chip.textContent);
    expect(chips).toHaveLength(1);
    expect(chips[0]).toContain("elena@northwind.example");
    expect(tokenInput.getAttribute("aria-invalid")).not.toBe("true");

    const subject = dialog.querySelector<HTMLInputElement>("input[aria-label='Subject']")!;
    typeInto(subject, "Borrador UI");
    await wait(10);
    const surface = dialog.querySelector<HTMLElement>(".sp-editor-surface")!;
    surface.innerHTML = "<p>Contenido guardado</p>";
    surface.dispatchEvent(new Event("input", { bubbles: true }));
    await wait(10);

    buttonContaining(dialog.querySelector(".sp-mail-compose-footer")!, "Save draft")!.click();
    await waitFor(() => !isComposeOpen());
    expect(events.some((event) => event.type === "mail:save-draft")).toBe(true);
    await waitFor(() => demo.gateway.messages.some((message) => message.subject === "Borrador UI" && message.flags.draft));

    // Draft appears in the Drafts folder.
    folderRow(root, "Drafts").click();
    await waitFor(() => root.querySelector(".sp-list-item")?.textContent?.includes("Borrador UI") ?? false);
    expect(root.querySelector(".sp-list-item")?.textContent).toContain("Contenido guardado");

    // Edit draft → Discard removes it.
    root.querySelector<HTMLElement>(".sp-list-item")!.click();
    await waitFor(() => root.dataset.hasMessage === "true");
    const edit = buttonContaining(root.querySelector(".sp-mail-reply-bar")!, "Edit draft");
    expect(edit).toBeTruthy();
    edit!.click();
    await wait(10);
    const editDialog = composeDialog();
    expect(editDialog.querySelector(".sp-winbox-title")?.textContent).toBe("Edit draft");
    expect(editDialog.querySelector<HTMLInputElement>("input[aria-label='Subject']")?.value).toBe("Borrador UI");
    buttonContaining(editDialog.querySelector(".sp-mail-compose-footer")!, "Discard")!.click();
    await waitFor(() => Boolean(document.querySelector(".sp-mail-discard-confirm")));
    expect(
      document
        .querySelector(".sp-mail-discard-confirm")
        ?.closest(".sp-overlay-panel")
        ?.querySelector(".sp-overlay-title")?.textContent,
    ).toBe("Discard draft?");
    document.querySelector<HTMLButtonElement>(".sp-mail-discard-confirm")!.click();
    await waitFor(() => !isComposeOpen());
    expect(events.some((event) => event.type === "mail:discard-draft")).toBe(true);
    await waitFor(() => !demo.gateway.messages.some((message) => message.subject === "Borrador UI"));
    await waitFor(() => !root.querySelector(".sp-list-item")?.textContent?.includes("Borrador UI"));
    // The seeded draft in Drafts is still listed.
    expect(root.querySelectorAll(".sp-list-item")).toHaveLength(1);
    expect(root.querySelector(".sp-list-item")?.textContent).toContain("Factura 2026-014");
    store.dispose();
  });

  test("filters by search query, view and sort, and switches accounts from the sidebar", async () => {
    const { demo, store, events, root } = await setupMail();

    const search = root.querySelector<HTMLInputElement>(".sp-mail-search input")!;
    typeInto(search, "from:elena");
    await waitFor(() => root.querySelectorAll(".sp-list-item").length === 1);
    expect(root.querySelector(".sp-list-item")?.textContent).toContain("Propuesta Q1");
    press(search, "Enter");
    await wait(15);
    const searchEvent = events.find(
      (event): event is Extract<MailClientEvent, { type: "mail:search" }> => event.type === "mail:search",
    );
    expect(searchEvent?.query.from).toBe("elena");
    expect(searchEvent?.query.mailboxId).toBe("acme-inbox");

    root.querySelector<HTMLButtonElement>(".sp-mail-search-clear")!.click();
    await waitFor(() => root.querySelectorAll(".sp-list-item").length === 5);

    // Unread view filter.
    root.querySelector<HTMLButtonElement>(".sp-mail-view-select .sp-select-trigger")!.click();
    await waitFor(() => document.querySelectorAll(".sp-select-option").length > 0);
    const unread = Array.from(document.querySelectorAll<HTMLElement>(".sp-select-option")).find(
      (option) => option.getAttribute("data-value") === "unread",
    )!;
    unread.click();
    await waitFor(() => root.querySelectorAll(".sp-list-item").length === 4);
    expect(
      Array.from(root.querySelectorAll<HTMLElement>(".sp-list-item")).every(
        (row) => row.dataset.unread === "true",
      ),
    ).toBe(true);

    // Close any popup before switching to the next select.
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await wait(40);

    // Account switch via the sidebar Select.
    root.querySelector<HTMLButtonElement>(".sp-mail-account-select .sp-select-trigger")!.click();
    await waitFor(() => document.querySelectorAll(".sp-select-option").length > 0);
    const personal = Array.from(document.querySelectorAll<HTMLElement>(".sp-select-option")).find(
      (option) => option.getAttribute("data-value") === "personal",
    )!;
    personal.click();
    await waitFor(() => store.accountId() === "personal" && store.messages().length === 2);
    expect(store.mailboxId()).toBe("personal-inbox");
    expect(root.querySelector(".sp-mail-account-select .sp-select-value")?.textContent).toBe("Mara · Personal");
    expect(demo.gateway.messages.filter((message) => message.accountId === "personal")).toHaveLength(4);
    expect(root.querySelectorAll(".sp-mail-folders .sp-tree-label")).toHaveLength(7);

    store.dispose();
  });

  test("supports keyboard shortcuts on the active message and disables them while composing", async () => {
    const { demo, store, events, root } = await setupMail();

    messageRow(root, "m-ceo").click();
    await waitFor(() => root.dataset.hasMessage === "true");

    // m-ceo starts flagged: "s" clears the star.
    expect(store.messages().find((message) => message.id === "m-ceo")?.flags.flagged).toBe(true);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "s", bubbles: true, cancelable: true }));
    await waitFor(() => store.messages().find((message) => message.id === "m-ceo")?.flags.flagged === false);
    expect(
      events.some(
        (event) =>
          event.type === "mail:set-flags" &&
          event.messageIds.includes("m-ceo") &&
          event.flags.flagged === false,
      ),
    ).toBe(true);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "u", bubbles: true, cancelable: true }));
    await waitFor(() => store.messages().find((message) => message.id === "m-ceo")?.flags.read === false);
    expect(
      events.some(
        (event) =>
          event.type === "mail:set-flags" &&
          event.messageIds.includes("m-ceo") &&
          event.flags.read === false,
      ),
    ).toBe(true);

    // Shortcuts are ignored while the composer is open.
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "r", bubbles: true, cancelable: true }));
    await wait(10);
    expect(isComposeOpen()).toBe(true);
    const countBefore = events.length;
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "s", bubbles: true, cancelable: true }));
    await wait(10);
    expect(events.length).toBe(countBefore);
    expect(store.messages().find((message) => message.id === "m-ceo")?.flags.flagged).toBe(false);

    // Discard the empty reply dialog (no content → no draft event).
    buttonContaining(composeDialog().querySelector(".sp-mail-compose-footer")!, "Discard")!.click();
    await waitFor(() => Boolean(document.querySelector(".sp-mail-discard-confirm")));
    document.querySelector<HTMLButtonElement>(".sp-mail-discard-confirm")!.click();
    await waitFor(() => !isComposeOpen());

    // "e" archives the active message, "j" moves selection to the next row.
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "e", bubbles: true, cancelable: true }));
    await waitFor(() => !root.querySelector('.sp-list-item[data-key="m-ceo"]'));
    expect(demo.gateway.messages.find((message) => message.id === "m-ceo")?.mailboxIds).toEqual([
      "acme-archive",
    ]);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "j", bubbles: true, cancelable: true }));
    await waitFor(() => root.dataset.hasMessage === "true");

    store.dispose();
  });
});

function checkTrue(value: boolean): void {
  expect(value).toBe(true);
}
