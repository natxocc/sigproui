/**
 * Builds the docs gallery (Bun bundler) and serves it statically, rebuilding
 * on source changes.
 *   bun run scripts/serve-docs.ts
 */
import { copyFile, mkdir } from "node:fs/promises";
import { watch } from "node:fs";

async function build(): Promise<boolean> {
  try {
    const result = await Bun.build({
      entrypoints: ["./docs/main.ts"],
      outdir: "./docs/dist",
      target: "browser",
      format: "esm",
    });
    if (!result.success) {
      for (const log of result.logs) console.error(log);
      return false;
    }
    await mkdir("./docs/dist", { recursive: true });
    await copyFile("./src/css/theme.css", "./docs/dist/theme.css");
    await copyFile("./src/css/components.css", "./docs/dist/components.css");
    await copyFile("./src/css/apps.css", "./docs/dist/apps.css");
    await copyFile("./src/css/layout.css", "./docs/dist/layout.css");
    return true;
  } catch (err) {
    console.error("build error:", err);
    return false;
  }
}

console.log("building docs…");
const ok = await build();
console.log(ok ? "docs built" : "docs build FAILED — fix and save to retry");

let timer: ReturnType<typeof setTimeout> | undefined;
let building = false;
const schedule = (): void => {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    if (building) return;
    building = true;
    try {
      if (await build()) console.log("docs rebuilt");
    } finally {
      building = false;
    }
  }, 150);
};

watch("./src", { recursive: true }, schedule);
watch("./docs", { recursive: true }, (_event, filename) => {
  if (filename && !String(filename).startsWith("dist")) schedule();
});

const server = Bun.serve({
  port: 4173,
  async fetch(req) {
    const url = new URL(req.url);
    const pathname = url.pathname === "/" ? "/index.html" : url.pathname;

    for (const candidate of [`./docs${pathname}`, `./docs/dist${pathname}`]) {
      const file = Bun.file(candidate);
      if (await file.exists())
        return new Response(file, {
          headers: { "cache-control": "no-store" },
        });
    }
    return new Response("Not found", { status: 404 });
  },
});

console.log(`sigproui docs → http://localhost:${server.port}/`);
