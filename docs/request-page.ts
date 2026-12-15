import { signal } from "sigpro";
import { Button, Spinner, request } from "../src/index.ts";
import { div, p, pre, span } from "./dom.ts";
import type { ComponentPage } from "./page.ts";

type Todo = { id: number; title: string; completed: boolean; userId: number };

export const helpersPage: ComponentPage = {
  id: "helpers",
  title: "Helpers",
  description:
    "Small utilities exported by sigproui. request() is a fetch helper for common GET/POST JSON requests.",
  playground: {
    options: [
      {
        id: "id",
        label: "Todo id",
        values: [
          { value: "1", label: "1" },
          { value: "2", label: "2" },
          { value: "3", label: "3" },
        ],
        default: "1",
      },
    ],
    render: (v) => {
      const data = signal<Todo | null>(null);
      const loading = signal(false);
      const error = signal("");
      const load = async () => {
        error("");
        try {
          const res = await request<Todo>(
            `https://jsonplaceholder.typicode.com/todos/${v.id ?? "1"}`,
            null,
            (s) => loading(s),
          );
          data(res);
        } catch (e) {
          error(e instanceof Error ? e.message : String(e));
        }
      };
      return div({ class: "flex flex-col gap-3 w-full" }, [
        div({ class: "flex items-center gap-2" }, [
          Button({ size: "sm", onclick: load, disabled: () => loading() }, () =>
            loading()
              ? [Spinner({ size: "sm" }), " Loading..."]
              : "Fetch",
          ),
          span({ class: "text-sm text-muted-foreground" }, () =>
            error() ? `Error: ${error()}` : "",
          ),
        ]),
        pre(
          {
            class: "demo-code",
            style: "margin:0; max-height:180px; overflow:auto;",
          },
          () => (data() ? JSON.stringify(data(), null, 2) : "Click Fetch to load data."),
        ),
      ]);
    },
    code: (v) =>
      `import { signal } from "sigpro";
import { Button, Spinner, request } from "sigproui";

const data = signal(null);
const loading = signal(false);

const load = async () => {
  data(await request(
    "https://jsonplaceholder.typicode.com/todos/${v.id ?? "1"}",
    null,
    (s) => loading(s),
  ));
};

Button({ onclick: load, disabled: () => loading() }, () =>
  loading() ? [Spinner({ size: "sm" }), " Loading..."] : "Fetch",
);`,
  },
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
        p(
          { class: "text-sm text-muted-foreground" },
          "request(url, data?, loading?, abortSignal?) — GET when data is null, POST otherwise. Sends JSON, includes credentials, returns parsed JSON (or null on 204/205).",
        ),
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
