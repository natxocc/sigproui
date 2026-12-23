import type { ComponentPage } from "../page.ts";

export const requestPage: ComponentPage = {
  id: "request",
  title: "Fetch",
  description:
    "Fetch helper for common GET/POST JSON requests, with loading state and abort support.",
  demos: [
    {
      id: "get",
      label: "GET with loading",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Fetch, Spinner } from "sigproui";

const data = signal(null);
const loading = signal(false);
const error = signal("");

const load = async () => {
  error("");
  try {
    data(await Fetch(
      "https://jsonplaceholder.typicode.com/todos/1",
      null,
      (s) => loading(s),
    ));
  } catch (e) {
    error(e.message || String(e));
  }
};

return div({ class: "flex flex-col gap-3 w-full" }, [
  div({ class: "flex items-center gap-2" }, [
    Button({
      size: "sm",
      onclick: load,
      disabled: () => loading(),
    }, () => loading() ? [Spinner({ size: "sm" }), " Loading..."] : "Fetch"),
    span({ class: "demo-desc" }, () => error() ? "Error: " + error() : ""),
  ]),
  pre({ class: "demo-code", style: "margin:0; max-height:180px; overflow:auto;" },
    () => data() ? JSON.stringify(data(), null, 2) : "Click Fetch to load data."),
]);`,
    },
    {
      id: "post",
      label: "POST JSON",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Fetch } from "sigproui";

const result = signal("");
const loading = signal(false);

const create = async () => {
  loading(true);
  try {
    const res = await Fetch("https://jsonplaceholder.typicode.com/posts", {
      title: "New item",
      body: "Created from the playground",
      userId: 1,
    });
    result(JSON.stringify(res, null, 2));
  } catch (e) {
    result("Error: " + (e.message || String(e)));
  } finally {
    loading(false);
  }
};

return div({ class: "flex flex-col gap-3 w-full" }, [
  Button({ size: "sm", onclick: create, disabled: () => loading() }, () =>
    loading() ? "Sending…" : "Create post"),
  pre({ class: "demo-code", style: "margin:0; max-height:180px; overflow:auto;" },
    () => result() || "Click to send a POST request."),
]);`,
    },
    {
      id: "abort",
      label: "Abort",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Fetch } from "sigproui";

const status = signal("Idle");
let ctrl = null;

const start = async () => {
  if (ctrl) ctrl.abort();
  ctrl = new AbortController();
  status("Loading...");
  try {
    const res = await Fetch(
      "https://jsonplaceholder.typicode.com/todos/1",
      null,
      null,
      ctrl.signal,
    );
    status("Loaded todo #" + res.id);
  } catch (e) {
    status("Aborted/error: " + (e.name || e.message || String(e)));
  }
};

return div({ class: "flex flex-wrap items-center gap-2" }, [
  Button({ size: "sm", onclick: start }, "Start request"),
  Button({ variant: "outline", size: "sm", onclick: () => { if (ctrl) ctrl.abort(); } }, "Abort"),
  span({ class: "demo-desc" }, () => status()),
]);`,
    },
  ],
  props: [
    { name: "url", type: "string", description: "Request URL." },
    { name: "data", type: "unknown", default: "null", description:
        "Request body. When null/undefined a GET is sent; otherwise POST. Objects are JSON-encoded; FormData/Blob/URLSearchParams are sent as-is." },
    { name: "loading", type: "((state: boolean) => void) | null", default: "null", description: "Called with true before the request and false when it finishes." },
    { name: "abortSignal", type: "AbortSignal | null", default: "null", description: "AbortSignal to cancel the request." },
  ],
};
