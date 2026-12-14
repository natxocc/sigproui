import { div, p, span } from "./dom.ts";
import type { ComponentPage } from "./page.ts";

export const helpersPage: ComponentPage = {
  id: "helpers",
  title: "Helpers",
  description:
    "Small utilities exported by sigproui. request() is a fetch helper for common GET/POST JSON requests.",
  examples: [
    {
      title: "request()",
      code: `import { request } from "sigproui";

// GET (data is null/omitted)
const user = await request("/api/user");

// POST JSON body
const created = await request("/api/items", { name: "New item" });

// Loading callback
const data = await request("/api/data", null, (loading) => {
  console.log("loading:", loading);
});

// AbortSignal
const ctrl = new AbortController();
const res = await request("/api/data", null, null, ctrl.signal);`,
      element: div({ class: "flex flex-col gap-3" }, [
        p({ class: "text-sm text-muted-foreground" },
          "request(url, data?, loading?, abortSignal?) — GET when data is null, POST otherwise. Sends JSON, includes credentials, returns parsed JSON (or null on 204/205).",
        ),
        div({ class: "demo-code" }, [
          span({}, "Signature: request<T>(url, data?, loading?, abortSignal?) => Promise<T | null>"),
        ]),
      ]),
    },
  ],
  options: [
    {
      name: "url",
      type: "string",
      description: "Request URL.",
    },
    {
      name: "data",
      type: "unknown",
      default: "null",
      description:
        "Request body. When null/undefined a GET is sent; otherwise POST. Objects are JSON-encoded; FormData/Blob/URLSearchParams are sent as-is.",
    },
    {
      name: "loading",
      type: "((state: boolean) => void) | null",
      default: "null",
      description: "Called with true before the request and false when it finishes.",
    },
    {
      name: "abortSignal",
      type: "AbortSignal | null",
      default: "null",
      description: "AbortSignal to cancel the request.",
    },
  ],
};
