import "./dom-setup.ts";
import { describe, expect, test } from "bun:test";
import {
  formatMailAddress,
  formatMailAddressList,
  isMailAddress,
  mailAddressKey,
  mailDateBucket,
  mailDraftRecipientCount,
  mailForwardSubject,
  mailGroupByDate,
  mailMessageMatchesQuery,
  mailMoveMessages,
  mailNormalizeDraft,
  mailPatchFlags,
  mailPlainText,
  mailRemoveMessages,
  mailReplyDraft,
  mailReplyRecipients,
  mailReplySubject,
  mailSentMessageFromDraft,
  mailThreadKey,
  mailThreadMessages,
  mailThreadSummaries,
  parseMailAddress,
  parseMailAddressList,
  parseMailSearchQuery,
  queryMailMessages,
  uniqueMailAddresses,
} from "../src/apps/mail-model.ts";
import type { MailDraft, MailMessage } from "../src/apps/mail-model.ts";
import {
  createMemoryMailGateway,
  resolveMailCapabilities,
} from "../src/apps/mail-gateway.ts";
import { createMailStore } from "../src/apps/mail-store.ts";
import { createMailDemoSeed } from "../src/apps/mail-demo.ts";
import { createJmapGateway } from "../src/apps/mail-jmap.ts";
import { createImapBridgeGateway } from "../src/apps/mail-imap-bridge.ts";

const baseFlags = {
  read: false,
  flagged: false,
  answered: false,
  forwarded: false,
  draft: false,
};

const message = (patch: Partial<MailMessage> = {}): MailMessage => ({
  id: "m1",
  accountId: "acme",
  mailboxIds: ["inbox"],
  from: [{ name: "Elena Campos", email: "elena@northwind.example" }],
  to: [{ name: "Mara Vidal", email: "mara@acme.studio" }],
  subject: "Propuesta Q1",
  bodyHtml: "<p>Hola Mara</p>",
  receivedAt: new Date(2026, 11, 23, 9, 0, 0),
  flags: { ...baseFlags },
  ...patch,
});

const wait = (ms = 10) => new Promise((resolve) => setTimeout(resolve, ms));

describe("mail model: addresses", () => {
  test("parses and formats single addresses", () => {
    expect(parseMailAddress("Elena Campos <elena@northwind.example>")).toEqual({
      name: "Elena Campos",
      email: "elena@northwind.example",
    });
    expect(parseMailAddress("elena@northwind.example")).toEqual({
      email: "elena@northwind.example",
    });
    expect(parseMailAddress('"Vidal, Mara" <mara@acme.studio>')).toEqual({
      name: "Vidal, Mara",
      email: "mara@acme.studio",
    });
    expect(parseMailAddress("not-an-email")).toBeNull();
    expect(isMailAddress("mara@acme.studio")).toBe(true);
    expect(isMailAddress("mara@acme")).toBe(false);
    expect(formatMailAddress({ name: "Vidal, Mara", email: "mara@acme.studio" })).toBe(
      '"Vidal, Mara" <mara@acme.studio>',
    );
    expect(formatMailAddress({ email: "mara@acme.studio" })).toBe("mara@acme.studio");
  });

  test("splits quoted lists and deduplicates by email", () => {
    const list = parseMailAddressList(
      '"Vidal, Mara" <mara@acme.studio>, elena@northwind.example; invalid, Lucas <lucas@northwind.example>',
    );
    expect(list).toHaveLength(3);
    expect(list[0]).toEqual({ name: "Vidal, Mara", email: "mara@acme.studio" });
    expect(list[2]).toEqual({ name: "Lucas", email: "lucas@northwind.example" });
    expect(formatMailAddressList(list)).toContain('"Vidal, Mara" <mara@acme.studio>');
    expect(mailAddressKey({ email: " ELENA@Northwind.Example " })).toBe(
      "elena@northwind.example",
    );
    expect(uniqueMailAddresses([...list, { name: "Dup", email: "ELENA@northwind.example" }]))
      .toHaveLength(3);
  });
});

describe("mail model: subjects and plain text", () => {
  test("reply/forward prefixes do not stack", () => {
    expect(mailReplySubject("Hola")).toBe("Re: Hola");
    expect(mailReplySubject("RE: Hola")).toBe("RE: Hola");
    expect(mailForwardSubject("Hola")).toBe("Fwd: Hola");
    expect(mailForwardSubject("RV: Hola")).toBe("RV: Hola");
  });

  test("strips HTML and decodes basic entities", () => {
    expect(
      mailPlainText(
        "<style>.x{}</style><p>Hola <strong>mundo</strong>&nbsp;&amp; equipo</p><p>Linea 2</p>",
      ),
    ).toBe("Hola mundo & equipo Linea 2");
  });
});

describe("mail model: search queries and filtering", () => {
  test("parses Gmail-style operators", () => {
    const parsed = parseMailSearchQuery(
      'from:elena subject:"factura enero" is:unread has:attachment hola equipo',
    );
    expect(parsed.from).toBe("elena");
    expect(parsed.subject).toBe("factura enero");
    expect(parsed.unreadOnly).toBe(true);
    expect(parsed.hasAttachment).toBe(true);
    expect(parsed.text).toBe("hola equipo");
    expect(parseMailSearchQuery("is:flagged before:2026-01-01").flaggedOnly).toBe(true);
    expect(parseMailSearchQuery("is:read").unreadOnly).toBe(false);
  });

  test("filters and sorts messages", () => {
    const older = message({
      id: "old",
      subject: "Otra cosa",
      receivedAt: new Date(2026, 10, 1),
      flags: { ...baseFlags, read: true },
    });
    const withAttachment = message({
      id: "att",
      subject: "Factura enero",
      receivedAt: new Date(2026, 11, 22),
      flags: { ...baseFlags, read: true, flagged: true },
      attachments: [{ name: "factura.pdf", size: 1000 }],
    });
    const unread = message({ id: "unread" });
    const all = [older, withAttachment, unread];

    expect(queryMailMessages(all, { unreadOnly: true }).map((m) => m.id)).toEqual([
      "unread",
    ]);
    expect(queryMailMessages(all, { flaggedOnly: true }).map((m) => m.id)).toEqual([
      "att",
    ]);
    expect(queryMailMessages(all, { hasAttachment: true }).map((m) => m.id)).toEqual([
      "att",
    ]);
    expect(queryMailMessages(all, { from: "elena" })).toHaveLength(3);
    expect(queryMailMessages(all, { subject: "FACTURA" })).toHaveLength(1);
    expect(queryMailMessages(all, { text: "hola" })).toHaveLength(3);
    expect(
      queryMailMessages(all, { sort: "date", direction: "asc" }).map((m) => m.id),
    ).toEqual(["old", "att", "unread"]);
    expect(
      queryMailMessages(all, { sort: "subject", direction: "asc" }).map((m) => m.id),
    ).toEqual(["att", "old", "unread"]);
    expect(
      mailMessageMatchesQuery(unread, {
        mailboxId: "inbox",
        accountId: "acme",
        after: new Date(2026, 11, 22),
      }),
    ).toBe(true);
    expect(mailMessageMatchesQuery(unread, { mailboxId: "other" })).toBe(false);
  });
});

describe("mail model: replies, threads and date buckets", () => {
  test("reply-all excludes own identities and deduplicates", () => {
    const original = message({
      from: [{ name: "Elena", email: "elena@northwind.example" }],
      to: [
        { name: "Mara", email: "mara@acme.studio" },
        { name: "Lucas", email: "lucas@northwind.example" },
      ],
      cc: [
        { name: "Mara duplicate", email: "MARA@acme.studio" },
        { name: "Sofía", email: "sofia@brightlabs.example" },
        { name: "Lucas dup", email: "LUCAS@northwind.example" },
      ],
    });
    const identities = [{ id: "i1", accountId: "acme", name: "Mara", email: "mara@acme.studio" }];
    const reply = mailReplyRecipients(original, "reply", identities);
    expect(reply.to.map((a) => a.email)).toEqual(["elena@northwind.example"]);
    expect(reply.cc).toEqual([]);

    const all = mailReplyRecipients(original, "reply-all", identities);
    expect(all.to.map((a) => a.email)).toEqual([
      "elena@northwind.example",
      "lucas@northwind.example",
    ]);
    expect(all.cc.map((a) => a.email)).toEqual(["sofia@brightlabs.example"]);

    const draft = mailReplyDraft(original, "reply-all", identities[0], {
      identities,
      accountId: "acme",
    });
    expect(draft.subject).toBe("Re: Propuesta Q1");
    expect(draft.inReplyTo).toBe("m1");
    expect(draft.references).toContain("m1");
    expect(draft.bodyHtml).toContain("<blockquote>");
    expect(mailDraftRecipientCount(draft)).toBe(3);

    const forward = mailReplyDraft(original, "forward", identities[0], { accountId: "acme" });
    expect(forward.subject).toBe("Fwd: Propuesta Q1");
    expect(forward.to).toEqual([]);
    expect(forward.inReplyTo).toBeUndefined();
    expect(forward.bodyHtml).toContain("Propuesta");
  });

  test("threads by threadId/references and groups by date buckets", () => {
    const a = message({ id: "a", threadId: "t1", receivedAt: new Date(2026, 11, 20) });
    const b = message({
      id: "b",
      threadId: "t1",
      receivedAt: new Date(2026, 11, 23, 10),
      flags: { ...baseFlags, read: true },
    });
    const c = message({ id: "c", references: ["a"], receivedAt: new Date(2026, 11, 22) });
    expect(mailThreadKey(c)).toBe("a");
    expect(mailThreadMessages([b, c, a], "t1").map((m) => m.id)).toEqual(["a", "b"]);
    expect(mailThreadMessages([b, c, a], "a").map((m) => m.id)).toEqual(["a", "c"]);
    const summaries = mailThreadSummaries([a, b, c]);
    expect(summaries).toHaveLength(2);
    expect(summaries[0]!.latest.id).toBe("b");
    expect(summaries[0]!.unreadCount).toBe(1);

    const now = new Date(2026, 11, 23, 12);
    expect(mailDateBucket(new Date(2026, 11, 23, 8), now)).toBe("today");
    expect(mailDateBucket(new Date(2026, 11, 22, 18), now)).toBe("yesterday");
    expect(mailDateBucket(new Date(2026, 11, 19, 12), now)).toBe("week");
    expect(mailDateBucket(new Date(2026, 11, 2, 12), now)).toBe("month");
    expect(mailDateBucket(new Date(2026, 9, 2, 12), now)).toBe("older");
    const grouped = mailGroupByDate([a, b], now);
    expect(grouped.map((g) => g.key)).toEqual(["today", "week"]);
  });
});

describe("mail model: immutable edits and drafts", () => {
  test("patch flags, move, remove and sent message", () => {
    const a = message({ id: "a", mailboxIds: ["inbox", "projects"] });
    const b = message({ id: "b" });
    const patched = mailPatchFlags([a, b], ["a"], { read: true, flagged: true });
    expect(patched[0]!.flags.read).toBe(true);
    expect(patched[0]!.flags.flagged).toBe(true);
    expect(patched[1]!.flags.read).toBe(false);

    const moved = mailMoveMessages([a, b], ["a"], "archive", "inbox");
    expect(moved[0]!.mailboxIds).toEqual(["archive", "projects"]);
    const replaced = mailMoveMessages([a], ["a"], "trash");
    expect(replaced[0]!.mailboxIds).toEqual(["trash"]);
    expect(mailRemoveMessages([a, b], ["a"]).map((m) => m.id)).toEqual(["b"]);

    const draft: MailDraft = mailNormalizeDraft({
      accountId: "acme",
      to: [{ email: "elena@northwind.example" }],
      cc: [],
      bcc: [],
      subject: "Hola",
      bodyHtml: "<p>Texto</p>",
    });
    expect(mailDraftRecipientCount(draft)).toBe(1);
    const sent = mailSentMessageFromDraft(
      draft,
      "sent-1",
      "sent-box",
      { id: "i1", accountId: "acme", name: "Mara", email: "mara@acme.studio" },
    );
    expect(sent.from).toEqual([{ name: "Mara", email: "mara@acme.studio" }]);
    expect(sent.mailboxIds).toEqual(["sent-box"]);
    expect(sent.flags.draft).toBe(false);
    expect(sent.preview).toBe("Texto");
  });
});

describe("memory gateway and reactive store", () => {
  test("loads accounts, folders and messages; applies flags, moves, filters and push", async () => {
    const seed = createMailDemoSeed();
    const gateway = createMemoryMailGateway(seed);
    const store = createMailStore(gateway, { pageSize: 100 });
    await store.init();

    expect(store.accounts().map((a) => a.id)).toEqual(["acme", "personal"]);
    expect(store.accountId()).toBe("acme");
    expect(store.mailboxId()).toBe("acme-inbox");
    expect(store.messages()).toHaveLength(7);
    expect(store.messages().every((m) => m.accountId === "acme")).toBe(true);
    expect(resolveMailCapabilities().threads).toBe(true);
    expect(gateway.capabilities.push).toBe(true);

    await store.setFlags(["m-ceo"], { read: true, flagged: false });
    expect(store.messages().find((m) => m.id === "m-ceo")?.flags.read).toBe(true);
    expect(gateway.messages.find((m) => m.id === "m-ceo")?.flags.read).toBe(true);

    await store.move(["m-standup"], "acme-archive", "acme-inbox");
    expect(store.messages().some((m) => m.id === "m-standup")).toBe(false);
    expect(gateway.messages.find((m) => m.id === "m-standup")?.mailboxIds).toEqual([
      "acme-archive",
    ]);

    await store.setQuery({ unreadOnly: true });
    expect(store.messages().every((m) => !m.flags.read)).toBe(true);
    expect(store.messages().map((m) => m.id)).toContain("m-proposal-3");
    expect(store.messages().map((m) => m.id)).not.toContain("m-ceo");

    await store.setQuery({ unreadOnly: false, from: "elena" });
    expect(store.messages().map((m) => m.id).sort()).toEqual([
      "m-proposal-1",
      "m-proposal-3",
    ]);

    await store.setQuery({ from: undefined });
    gateway.deliver({
      id: "m-new",
      accountId: "acme",
      threadId: "t-new",
      from: [{ name: "Nueva", email: "nueva@example.com" }],
      to: [{ email: "mara@acme.studio" }],
      subject: "Llega en tiempo real",
      bodyText: "Push",
      receivedAt: new Date(),
      flags: { ...baseFlags },
    });
    await wait(20);
    expect(store.messages()[0]?.id).toBe("m-new");

    await store.selectAccount("personal");
    expect(store.accountId()).toBe("personal");
    expect(store.mailboxId()).toBe("personal-inbox");
    expect(store.messages().map((m) => m.id).sort()).toEqual([
      "m-personal-1",
      "m-personal-2",
    ]);

    await store.saveDraft({
      accountId: "personal",
      to: [{ email: "nora.vidal@example.com" }],
      cc: [],
      bcc: [],
      subject: "Borrador",
      bodyText: "Hola",
    });
    await wait(10);
    expect(gateway.messages.some((m) => m.subject === "Borrador" && m.flags.draft)).toBe(true);

    store.dispose();
  });

  test("applies Mail client events through the store", async () => {
    const seed = createMailDemoSeed();
    const gateway = createMemoryMailGateway(seed);
    const store = createMailStore(gateway, { pageSize: 100 });
    await store.init();

    await store.applyClientEvent({
      type: "mail:set-flags",
      messageIds: ["m-ceo"],
      flags: { flagged: false },
    });
    expect(store.messages().find((m) => m.id === "m-ceo")?.flags.flagged).toBe(false);

    await store.applyClientEvent({ type: "mail:archive", messageIds: ["m-standup"] });
    expect(store.messages().some((m) => m.id === "m-standup")).toBe(false);
    expect(gateway.messages.find((m) => m.id === "m-standup")?.mailboxIds).toEqual([
      "acme-archive",
    ]);

    await store.applyClientEvent({ type: "mail:delete", messageIds: ["m-newsletter"] });
    expect(gateway.messages.find((m) => m.id === "m-newsletter")?.mailboxIds).toEqual([
      "acme-trash",
    ]);

    await store.applyClientEvent({
      type: "mail:send",
      draft: {
        accountId: "acme",
        to: [{ email: "elena@northwind.example" }],
        cc: [],
        bcc: [],
        subject: "Respuesta automática",
        bodyText: "Enviado",
      },
    });
    expect(gateway.messages.some((m) => m.subject === "Respuesta automática" && m.mailboxIds.includes("acme-sent"))).toBe(true);
    store.dispose();
  });
});

describe("transport adapters", () => {
  test("JMAP adapter discovers capabilities and maps mailboxes/messages", async () => {
    const calls: string[] = [];
    const fakeFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = String(input);
      calls.push(url);
      if (url.endsWith("/.well-known/jmap")) {
        return new Response(
          JSON.stringify({
            apiUrl: "https://jmap.test/jmap/",
            uploadUrl: "https://jmap.test/jmap/upload/{accountId}/",
            downloadUrl: "https://jmap.test/jmap/download/{accountId}/{blobId}/{name}?accept={type}",
            accounts: {
              a1: {
                name: "Mara",
                accountCapabilities: {
                  "urn:ietf:params:jmap:mail": {},
                  "urn:ietf:params:jmap:submission": {},
                },
              },
            },
            primaryAccounts: { "urn:ietf:params:jmap:mail": "a1" },
            capabilities: {
              "urn:ietf:params:jmap:core": {},
              "urn:ietf:params:jmap:mail": { maxSizeAttachmentsPerEmail: 1000000 },
              "urn:ietf:params:jmap:submission": {},
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      const body = JSON.parse(String(init?.body ?? "{}")) as {
        methodCalls: Array<[string, Record<string, unknown>, string]>;
      };
      const responses = body.methodCalls.map(([name, args, callId]) => {
        if (name === "Identity/get") {
          return [
            name,
            {
              list: [{ id: "ident-1", name: "Mara Vidal", email: "mara@acme.studio" }],
            },
            callId,
          ];
        }
        if (name === "Mailbox/get") {
          return [
            name,
            {
              list: [
                { id: "mb-in", name: "Inbox", role: "inbox", totalEmails: 2, unreadEmails: 1 },
                { id: "mb-sent", name: "Sent", role: "sent" },
              ],
            },
            callId,
          ];
        }
        if (name === "Email/query") {
          return [name, { ids: ["e1"], total: 1, position: 0 }, callId];
        }
        if (name === "Email/get") {
          return [
            name,
            {
              list: [
                {
                  id: "e1",
                  threadId: "t1",
                  mailboxIds: { "mb-in": true },
                  keywords: { $flagged: true },
                  from: [{ name: "Elena", email: "elena@example.com" }],
                  to: [{ name: "Mara", email: "mara@acme.studio" }],
                  subject: "Hola",
                  receivedAt: "2026-12-23T09:00:00.000Z",
                  preview: "Preview",
                  textBody: [{ partId: "1", type: "text/plain" }],
                  htmlBody: [{ partId: "2", type: "text/html" }],
                  bodyValues: {
                    "1": { value: "Hola texto" },
                    "2": { value: "<p>Hola html</p>" },
                  },
                  attachments: [
                    {
                      blobId: "blob-1",
                      name: "doc.pdf",
                      type: "application/pdf",
                      size: 1234,
                    },
                  ],
                },
              ],
            },
            callId,
          ];
        }
        return [name, { type: "error", description: `unexpected ${name}` }, callId];
      });
      return new Response(JSON.stringify({ methodResponses: responses }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };

    const gateway = createJmapGateway({
      sessionUrl: "https://jmap.test/.well-known/jmap",
      accessToken: "secret-token",
      fetch: fakeFetch,
    });

    const accounts = await gateway.listAccounts();
    expect(accounts).toHaveLength(1);
    expect(accounts[0]!.id).toBe("a1");
    expect(accounts[0]!.identities?.[0]?.email).toBe("mara@acme.studio");
    expect(gateway.capabilities.push).toBe(false);
    expect(gateway.capabilities.maxAttachmentSize).toBe(1000000);

    const boxes = await gateway.listMailboxes("a1");
    expect(boxes.map((b) => b.role)).toEqual(["inbox", "sent"]);
    expect(boxes[0]!.unreadCount).toBe(1);

    const page = await gateway.listMessages("a1", { mailboxId: "mb-in", limit: 10 });
    expect(page.total).toBe(1);
    expect(page.nextCursor).toBeNull();
    const msg = page.messages[0]!;
    expect(msg.threadId).toBe("t1");
    expect(msg.flags.flagged).toBe(true);
    expect(msg.flags.read).toBe(false);
    expect(msg.bodyText).toBe("Hola texto");
    expect(msg.bodyHtml).toBe("<p>Hola html</p>");
    expect(msg.attachments?.[0]).toMatchObject({
      blobId: "blob-1",
      name: "doc.pdf",
      href: "https://jmap.test/jmap/download/a1/blob-1/doc.pdf?accept=application%2Fpdf",
    });
  });

  test("IMAP bridge adapter maps REST calls", async () => {
    const requests: Array<{ url: string; method: string; body?: unknown }> = [];
    const messages = [message({ id: "imap-1" })];
    const fakeFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = String(input);
      const method = init?.method ?? "GET";
      let parsedBody: unknown;
      if (typeof init?.body === "string") parsedBody = JSON.parse(init.body);
      requests.push({ url, method, body: parsedBody });
      if (url.endsWith("/accounts")) {
        return new Response(
          JSON.stringify({ accounts: [{ id: "a1", name: "Mara" }] }),
          { headers: { "content-type": "application/json" } },
        );
      }
      if (url.includes("/mailboxes")) {
        return new Response(
          JSON.stringify([{ id: "mb-in", accountId: "a1", name: "Inbox", role: "inbox" }]),
          { headers: { "content-type": "application/json" } },
        );
      }
      if (url.includes("/messages?") || url.endsWith("/messages")) {
        return new Response(
          JSON.stringify({ messages, total: 1, nextCursor: null }),
          { headers: { "content-type": "application/json" } },
        );
      }
      if (url.endsWith("/messages/flags")) {
        return new Response(null, { status: 204 });
      }
      return new Response(JSON.stringify({ ok: true }), {
        headers: { "content-type": "application/json" },
      });
    };

    const gateway = createImapBridgeGateway({
      baseUrl: "https://bridge.test/api",
      accessToken: "bridge-token",
      fetch: fakeFetch,
      capabilities: { fullTextSearch: true },
    });
    expect(gateway.capabilities.fullTextSearch).toBe(true);
    expect(gateway.capabilities.multipleMailboxes).toBe(false);

    const accounts = await gateway.listAccounts();
    expect(accounts).toEqual([{ id: "a1", name: "Mara" }]);
    const boxes = await gateway.listMailboxes("a1");
    expect(boxes[0]!.role).toBe("inbox");
    const page = await gateway.listMessages("a1", {
      mailboxId: "mb-in",
      text: "hola",
      unreadOnly: true,
      limit: 25,
    });
    expect(page.messages[0]!.id).toBe("imap-1");
    const listCall = requests.find((r) => r.url.includes("/accounts/a1/messages?"));
    expect(listCall?.url).toContain("mailboxId=mb-in");
    expect(listCall?.url).toContain("text=hola");
    expect(listCall?.url).toContain("unreadOnly=true");
    expect(listCall?.url).toContain("limit=25");

    await gateway.setFlags(["imap-1"], { read: true });
    const flagCall = requests.find((r) => r.url.endsWith("/messages/flags"));
    expect(flagCall?.body).toEqual({ messageIds: ["imap-1"], flags: { read: true } });
  });
});
