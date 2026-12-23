import {
  createMemoryMailGateway,
  type MemoryMailGateway,
  type MemoryMailGatewaySeed,
} from "./mail-gateway.ts";
import { createMailStore, type MailStore } from "./mail-store.ts";
import type {
  MailAccount,
  MailAddress,
  MailMailbox,
  MailMessage,
} from "./mail-model.ts";

export interface MailDemo {
  gateway: MemoryMailGateway;
  store: MailStore;
  seed: MemoryMailGatewaySeed;
}

const minutesAgo = (now: number, minutes: number): Date =>
  new Date(now - minutes * 60_000);
const hoursAgo = (now: number, hours: number): Date =>
  new Date(now - hours * 3_600_000);
const daysAgo = (now: number, days: number): Date =>
  new Date(now - days * 86_400_000);

const flags = (
  patch: Partial<MailMessage["flags"]> = {},
): MailMessage["flags"] => ({
  read: true,
  flagged: false,
  answered: false,
  forwarded: false,
  draft: false,
  ...patch,
});

/** Realistic two-account mailbox fixture for demos, docs and tests. */
export function createMailDemoSeed(now = Date.now()): MemoryMailGatewaySeed {
  const accounts: MailAccount[] = [
    {
      id: "acme",
      name: "Mara · Acme Studio",
      email: "mara@acme.studio",
      color: "#2563eb",
      identities: [
        { id: "acme-mara", accountId: "acme", name: "Mara Vidal", email: "mara@acme.studio", signature: "<p>—<br/>Mara Vidal<br/>Acme Studio</p>" },
        { id: "acme-hola", accountId: "acme", name: "Acme Studio", email: "hola@acme.studio", replyTo: { name: "Mara Vidal", email: "mara@acme.studio" } },
      ],
    },
    {
      id: "personal",
      name: "Mara · Personal",
      email: "mara.vidal@example.com",
      color: "#9333ea",
      identities: [
        { id: "personal-mara", accountId: "personal", name: "Mara Vidal", email: "mara.vidal@example.com" },
      ],
    },
  ];

  const mailboxes: MailMailbox[] = [
    { id: "acme-inbox", accountId: "acme", name: "Inbox", role: "inbox", sortOrder: 0 },
    { id: "acme-drafts", accountId: "acme", name: "Drafts", role: "drafts", sortOrder: 1 },
    { id: "acme-sent", accountId: "acme", name: "Sent", role: "sent", sortOrder: 2 },
    { id: "acme-archive", accountId: "acme", name: "Archive", role: "archive", sortOrder: 3 },
    { id: "acme-projects", accountId: "acme", name: "Projects", role: "custom", sortOrder: 4 },
    { id: "acme-clientes", accountId: "acme", name: "Clientes", role: "custom", parentId: "acme-projects", sortOrder: 5 },
    { id: "acme-finanzas", accountId: "acme", name: "Facturación", role: "custom", parentId: "acme-projects", sortOrder: 6 },
    { id: "acme-junk", accountId: "acme", name: "Junk", role: "junk", sortOrder: 7 },
    { id: "acme-trash", accountId: "acme", name: "Trash", role: "trash", sortOrder: 8 },
    { id: "personal-inbox", accountId: "personal", name: "Inbox", role: "inbox", sortOrder: 0 },
    { id: "personal-drafts", accountId: "personal", name: "Drafts", role: "drafts", sortOrder: 1 },
    { id: "personal-sent", accountId: "personal", name: "Sent", role: "sent", sortOrder: 2 },
    { id: "personal-archive", accountId: "personal", name: "Archive", role: "archive", sortOrder: 3 },
    { id: "personal-recibos", accountId: "personal", name: "Recibos", role: "custom", sortOrder: 4 },
    { id: "personal-junk", accountId: "personal", name: "Junk", role: "junk", sortOrder: 5 },
    { id: "personal-trash", accountId: "personal", name: "Trash", role: "trash", sortOrder: 6 },
  ];

  const mara: MailAddress = { name: "Mara Vidal", email: "mara@acme.studio" };
  const hola: MailAddress = { name: "Acme Studio", email: "hola@acme.studio" };
  const elena: MailAddress = { name: "Elena Campos", email: "elena@northwind.example" };
  const lucas: MailAddress = { name: "Lucas Ferrer", email: "lucas@northwind.example" };
  const pablo: MailAddress = { name: "Pablo Sanz", email: "pablo@acme.studio" };
  const sofia: MailAddress = { name: "Sofía Ruiz", email: "sofia@brightlabs.example" };
  const daniel: MailAddress = { name: "Daniel Ortiz", email: "daniel@brightlabs.example" };
  const nora: MailAddress = { name: "Nora Vidal", email: "nora.vidal@example.com" };
  const banco: MailAddress = { name: "Banco Ibérico", email: "notificaciones@banco.example" };
  const newsletter: MailAddress = { name: "Diseño Semanal", email: "hola@disenosemanal.example" };
  const spam: MailAddress = { name: "Premios Increíbles", email: "winner@promo.example" };

  const inlineLogo =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40" viewBox="0 0 120 40"><rect width="120" height="40" rx="8" fill="#2563eb"/><text x="60" y="26" font-family="Arial,sans-serif" font-size="18" font-weight="700" text-anchor="middle" fill="white">NORTHWIND</text></svg>`,
    );

  const messages: MailMessage[] = [
    {
      id: "m-proposal-3",
      accountId: "acme",
      mailboxIds: ["acme-inbox", "acme-projects"],
      threadId: "t-proposal",
      from: [elena],
      to: [mara],
      cc: [lucas, pablo],
      subject: "Re: Propuesta Q1 — alcance y calendario",
      preview: "Perfecto, el calendario nos encaja. Solo necesitamos confirmar la fecha de entrega...",
      bodyHtml: `<p>Hola Mara,</p><p>Perfecto, el calendario nos encaja. Solo necesitamos confirmar la fecha de entrega de la <strong>fase 2</strong> y el soporte posterior.</p><p>¿Podéis enviarnos el desglose antes del jueves?</p><blockquote><p>El lanzamiento está previsto para el 15 de febrero y necesitamos revisar el plan con nuestro equipo financiero.</p></blockquote><p>Gracias,<br/>Elena</p>`,
      bodyText: "Hola Mara, Perfecto, el calendario nos encaja. Solo necesitamos confirmar la fecha de entrega de la fase 2 y el soporte posterior. ¿Podéis enviarnos el desglose antes del jueves?",
      receivedAt: minutesAgo(now, 35),
      sentAt: minutesAgo(now, 37),
      flags: flags({ read: false, flagged: true }),
      attachments: [
        { id: "att-1", name: "propuesta-q1-v3.pdf", size: 482_000, mime: "application/pdf", href: "#", status: "done" },
        { id: "att-2", name: "calendario.xlsx", size: 23_400, mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", href: "#", status: "done" },
      ],
      size: 512_000,
    },
    {
      id: "m-proposal-2",
      accountId: "acme",
      mailboxIds: ["acme-inbox"],
      threadId: "t-proposal",
      from: [mara],
      to: [elena],
      cc: [lucas, pablo],
      subject: "Re: Propuesta Q1 — alcance y calendario",
      preview: "Adjunto la versión 3 de la propuesta con el desglose por entregables...",
      bodyHtml: `<p>Hola Elena,</p><p>Adjunto la versión 3 de la propuesta con el desglose por entregables. El lanzamiento está previsto para el <strong>15 de febrero</strong> y necesitamos revisar el plan con vuestro equipo financiero.</p><p>Un abrazo,<br/>Mara</p>`,
      bodyText: "Hola Elena, Adjunto la versión 3 de la propuesta con el desglose por entregables.",
      receivedAt: daysAgo(now, 1),
      sentAt: daysAgo(now, 1),
      flags: flags({ read: true, answered: true }),
      attachments: [
        { id: "att-3", name: "propuesta-q1-v3.pdf", size: 482_000, mime: "application/pdf", href: "#", status: "done" },
      ],
    },
    {
      id: "m-proposal-1",
      accountId: "acme",
      mailboxIds: ["acme-inbox"],
      threadId: "t-proposal",
      from: [elena],
      to: [mara],
      cc: [lucas],
      subject: "Propuesta Q1 — alcance y calendario",
      preview: "Mara, hemos revisado el borrador y tenemos algunas preguntas sobre el soporte...",
      bodyHtml: `<p>Hola Mara,</p><p>Hemos revisado el borrador y tenemos algunas preguntas sobre el soporte y la formación del equipo.</p><ul><li>Sesiones de formación: ¿incluidas?</li><li>Soporte 24/7 o laborable?</li><li>Fecha límite para cambios de alcance.</li></ul><p>Un saludo,<br/>Elena</p>`,
      receivedAt: daysAgo(now, 3),
      flags: flags({ read: true, answered: true }),
    },
    {
      id: "m-invoice",
      accountId: "acme",
      mailboxIds: ["acme-inbox", "acme-finanzas"],
      threadId: "t-invoice",
      from: [sofia],
      to: [hola],
      cc: [mara],
      subject: "Factura 2026-014 — servicios de enero",
      preview: "Adjuntamos la factura de enero y el desglose de horas del equipo.",
      bodyHtml: `<p>Buenos días,</p><p>Adjuntamos la factura <strong>2026-014</strong> correspondiente a los servicios de enero y el desglose de horas del equipo.</p><table><thead><tr><th>Concepto</th><th>Horas</th><th>Importe</th></tr></thead><tbody><tr><td>Diseño UX</td><td>32</td><td>3.200 €</td></tr><tr><td>Desarrollo frontend</td><td>48</td><td>4.800 €</td></tr></tbody></table><p>Podéis descargar el detalle en el <a href="https://example.com/facturas/2026-014">portal de facturación</a>.</p><p>Saludos,<br/>Sofía Ruiz</p>`,
      bodyText: "Buenos días, Adjuntamos la factura 2026-014 correspondiente a los servicios de enero y el desglose de horas del equipo.",
      receivedAt: hoursAgo(now, 5),
      flags: flags({ read: false, flagged: true }),
      attachments: [
        { id: "att-4", name: "factura-2026-014.pdf", size: 184_000, mime: "application/pdf", href: "#", status: "done" },
        { id: "att-5", name: "horas-enero.csv", size: 8_200, mime: "text/csv", href: "#", status: "done" },
      ],
      size: 192_000,
    },
    {
      id: "m-ceo",
      accountId: "acme",
      mailboxIds: ["acme-inbox"],
      from: [{ name: "Pablo Sanz", email: "pablo@acme.studio" }],
      to: [mara],
      subject: "Urgente: revisión de presupuesto antes de la comida",
      preview: "Mara, ¿tienes 15 minutos a las 13:00? Hay que cerrar el presupuesto de Q1.",
      bodyHtml: `<p>Mara,</p><p>¿Tienes 15 minutos a las <strong>13:00</strong>? Hay que cerrar el presupuesto de Q1 antes de enviarlo a dirección.</p><p>Gracias,<br/>Pablo</p>`,
      receivedAt: minutesAgo(now, 75),
      flags: flags({ read: false, flagged: true }),
      keywords: ["urgent"],
    },
    {
      id: "m-newsletter",
      accountId: "acme",
      mailboxIds: ["acme-inbox"],
      from: [newsletter],
      to: [mara],
      subject: "5 patrones de diseño editorial para 2026",
      preview: "Retículas, tipografía variable y color dinámico: lo que viene este año.",
      bodyHtml: `<div style="font-family:Georgia,serif;max-width:600px"><img src="https://example.com/newsletter/banner.png" alt="Diseño Semanal" width="600" height="180"/><h2>5 patrones de diseño editorial para 2026</h2><p>Este año los equipos de producto están recuperando la <em>retícula editorial</em> para interfaces densas: jerarquía clara, ritmo vertical y menos decoración.</p><img src="cid:nw-logo@example" alt="Diseño Semanal" width="120" height="40"/><ol><li>Tipografía variable como sistema</li><li>Color dinámico accesible</li><li>Layouts asimétricos</li><li>Microinteracciones sobrias</li><li>Contenido primero</li></ol><p><a href="https://example.com/articulo/patrones-2026">Leer el artículo completo</a></p></div>`,
      bodyText: "5 patrones de diseño editorial para 2026. Este año los equipos de producto están recuperando la retícula editorial...",
      receivedAt: hoursAgo(now, 9),
      flags: flags({ read: false }),
      attachments: [
        { id: "att-6", name: "logo-diseno-semanal.svg", size: 3_400, mime: "image/svg+xml", cid: "nw-logo@example", inline: true, href: inlineLogo, status: "done" },
      ],
    },
    {
      id: "m-standup",
      accountId: "acme",
      mailboxIds: ["acme-inbox"],
      from: [pablo],
      to: [mara, lucas, { name: "Equipo Acme", email: "equipo@acme.studio" }],
      subject: "Notas del standup — martes",
      preview: "Bloqueantes: falta la cuenta de staging y revisar los permisos de analítica.",
      bodyHtml: `<p>Resumen de hoy:</p><ul><li><strong>Diseño:</strong> cerrado el flujo de onboarding.</li><li><strong>Frontend:</strong> en revisión el formulario de facturación.</li><li><strong>Bloqueantes:</strong> falta la cuenta de staging y revisar los permisos de analítica.</li></ul><p>Mañana repasamos el plan de lanzamiento.</p>`,
      receivedAt: hoursAgo(now, 26),
      flags: flags({ read: true }),
    },
    {
      id: "m-sent-1",
      accountId: "acme",
      mailboxIds: ["acme-sent"],
      from: [mara],
      to: [daniel],
      subject: "Siguientes pasos con BrightLabs",
      preview: "Daniel, gracias por la llamada de ayer. Te resumo los siguientes pasos...",
      bodyHtml: `<p>Daniel,</p><p>Gracias por la llamada de ayer. Te resumo los siguientes pasos:</p><ol><li>Enviamos el contrato revisado el lunes.</li><li>Kickoff la primera semana de febrero.</li><li>Workshop de descubrimiento con tu equipo.</li></ol><p>Un saludo,<br/>Mara</p>`,
      receivedAt: daysAgo(now, 2),
      sentAt: daysAgo(now, 2),
      flags: flags({ read: true, answered: true }),
    },
    {
      id: "m-sent-2",
      accountId: "acme",
      mailboxIds: ["acme-sent"],
      from: [mara],
      to: [nora],
      subject: "Comida del sábado",
      preview: "Confirmado para el sábado a las 14:00. Nos vemos allí.",
      bodyText: "Confirmado para el sábado a las 14:00. Nos vemos allí.",
      receivedAt: daysAgo(now, 5),
      sentAt: daysAgo(now, 5),
      flags: flags({ read: true }),
    },
    {
      id: "m-draft",
      accountId: "acme",
      mailboxIds: ["acme-drafts"],
      from: [hola],
      to: [sofia],
      cc: [mara],
      subject: "Re: Factura 2026-014 — servicios de enero",
      preview: "Hola Sofía, recibida. Te confirmo que la contabilizamos esta semana...",
      bodyHtml: `<p>Hola Sofía,</p><p>Recibida. Te confirmo que la contabilizamos esta semana y te aviso cuando esté aprobada.</p><p>Un saludo,<br/>Mara</p>`,
      receivedAt: minutesAgo(now, 12),
      flags: flags({ draft: true, read: true }),
      inReplyTo: "m-invoice",
      references: ["m-invoice"],
    },
    {
      id: "m-archive-1",
      accountId: "acme",
      mailboxIds: ["acme-archive"],
      threadId: "t-budget",
      from: [elena],
      to: [mara],
      subject: "Presupuesto aprobado 2026",
      preview: "Buenas noticias: dirección ha aprobado el presupuesto anual completo.",
      bodyHtml: `<p>Buenas noticias: dirección ha aprobado el presupuesto anual completo. Empezamos en enero.</p><p>Gracias por el trabajo,<br/>Elena</p>`,
      receivedAt: daysAgo(now, 18),
      flags: flags({ read: true, flagged: false }),
    },
    {
      id: "m-archive-2",
      accountId: "acme",
      mailboxIds: ["acme-archive"],
      from: [banco],
      to: [hola],
      subject: "Tu extracto mensual está disponible",
      preview: "Ya puedes consultar el extracto de tu cuenta en la banca online.",
      bodyHtml: `<p>Hola,</p><p>Ya puedes consultar el extracto de tu cuenta en la banca online. <a href="https://example.com/extracto">Ver extracto</a>.</p>`,
      receivedAt: daysAgo(now, 42),
      flags: flags({ read: true }),
    },
    {
      id: "m-junk",
      accountId: "acme",
      mailboxIds: ["acme-junk"],
      from: [spam],
      to: [hola],
      subject: "¡Has ganado un viaje a las islas!",
      preview: "Reclama tu premio ahora mismo antes de que caduque...",
      bodyHtml: `<p>¡Enhorabuena! Has sido seleccionada para un viaje gratuito. <a href="https://example.com/claim">Reclama tu premio</a>.</p>`,
      receivedAt: daysAgo(now, 2),
      flags: flags({ read: false }),
    },
    {
      id: "m-trash",
      accountId: "acme",
      mailboxIds: ["acme-trash"],
      from: [newsletter],
      to: [mara],
      subject: "Webinar: tendencias de producto",
      preview: "No te pierdas nuestro próximo webinar el jueves a las 17:00.",
      bodyText: "No te pierdas nuestro próximo webinar el jueves a las 17:00.",
      receivedAt: daysAgo(now, 8),
      flags: flags({ read: true }),
    },
    {
      id: "m-personal-1",
      accountId: "personal",
      mailboxIds: ["personal-inbox"],
      from: [nora],
      to: [{ name: "Mara", email: "mara.vidal@example.com" }],
      subject: "Fotos del fin de semana",
      preview: "Te mando las fotos de la excursión. ¡Qué buen día hizo!",
      bodyHtml: `<p>¡Hola!</p><p>Te mando las fotos de la excursión. ¡Qué buen día hizo!</p><p>Un beso,<br/>Nora</p>`,
      receivedAt: hoursAgo(now, 3),
      flags: flags({ read: false }),
      attachments: [
        { id: "att-7", name: "excursion-1.jpg", size: 1_840_000, mime: "image/jpeg", href: "#", status: "done" },
        { id: "att-8", name: "excursion-2.jpg", size: 2_120_000, mime: "image/jpeg", href: "#", status: "done" },
      ],
    },
    {
      id: "m-personal-2",
      accountId: "personal",
      mailboxIds: ["personal-inbox", "personal-recibos"],
      from: [banco],
      to: [{ name: "Mara", email: "mara.vidal@example.com" }],
      subject: "Recibo de la comunidad — enero",
      preview: "Adjuntamos el recibo de enero. Importe: 64,20 €.",
      bodyHtml: `<p>Adjuntamos el recibo de enero.</p><p><strong>Importe:</strong> 64,20 €</p><p>Puedes descargarlo desde <a href="https://example.com/recibo">tu área privada</a>.</p>`,
      receivedAt: daysAgo(now, 4),
      flags: flags({ read: true }),
      attachments: [
        { id: "att-9", name: "recibo-enero.pdf", size: 92_000, mime: "application/pdf", href: "#", status: "done" },
      ],
    },
    {
      id: "m-personal-3",
      accountId: "personal",
      mailboxIds: ["personal-sent"],
      from: [{ name: "Mara Vidal", email: "mara.vidal@example.com" }],
      to: [nora],
      subject: "Re: Fotos del fin de semana",
      preview: "¡Son geniales! Gracias por compartirlas.",
      bodyText: "¡Son geniales! Gracias por compartirlas.",
      receivedAt: daysAgo(now, 1),
      sentAt: daysAgo(now, 1),
      flags: flags({ read: true, answered: true }),
    },
    {
      id: "m-personal-archive",
      accountId: "personal",
      mailboxIds: ["personal-archive"],
      from: [{ name: "Gimnasio Norte", email: "info@gimnasionorte.example" }],
      to: [{ name: "Mara", email: "mara.vidal@example.com" }],
      subject: "Renovación de matrícula",
      preview: "Tu matrícula se renueva automáticamente el 1 de febrero.",
      bodyText: "Tu matrícula se renueva automáticamente el 1 de febrero.",
      receivedAt: daysAgo(now, 25),
      flags: flags({ read: true }),
    },
  ];

  return { accounts, mailboxes, messages };
}

const demoContacts: MailAddress[] = [
  { name: "Elena Campos", email: "elena@northwind.example" },
  { name: "Lucas Ferrer", email: "lucas@northwind.example" },
  { name: "Pablo Sanz", email: "pablo@acme.studio" },
  { name: "Sofía Ruiz", email: "sofia@brightlabs.example" },
  { name: "Daniel Ortiz", email: "daniel@brightlabs.example" },
  { name: "Nora Vidal", email: "nora.vidal@example.com" },
];

/**
 * Ready-to-use mail workspace backed by the in-memory gateway and reactive
 * store. Pass its getters to `Mail` and forward `onEvent` to the store.
 */
export function createMailDemo(): MailDemo & { contacts: MailAddress[] } {
  const seed = createMailDemoSeed();
  // Capabilities advertise push/full-text to host integrations.
  const gateway = createMemoryMailGateway(seed);
  const store = createMailStore(gateway, { pageSize: 100 });
  return { gateway, store, seed, contacts: demoContacts };
}
