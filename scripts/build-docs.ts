/**
 * Builds the docs gallery into a self-contained static folder (docs-site/)
 * ready to copy into any nginx location: flat layout, relative paths in
 * index.html, minified ESM bundle. Routing is hash-based (#/...), so no
 * rewrite rules are needed — the folder works from the domain root or any
 * subdirectory as-is.
 *   bun run build:docs
 */
import { rm, mkdir, copyFile, writeFile } from "node:fs/promises";

const OUT = "./docs-site";

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

// 1. Bundle the docs app (ignajs is bundled in — it's a dev dependency).
const result = await Bun.build({
  entrypoints: ["./docs/main.ts"],
  outdir: OUT,
  target: "browser",
  format: "esm",
  minify: { whitespace: true, identifiers: true, syntax: true },
  sourcemap: "none",
});
if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

// 2. Copy stylesheets flat next to the bundle.
await copyFile("./src/css/theme.css", `${OUT}/theme.css`);
await copyFile("./src/css/components.css", `${OUT}/components.css`);
await copyFile("./src/css/apps.css", `${OUT}/apps.css`);
await copyFile("./src/css/layout.css", `${OUT}/layout.css`);
await copyFile("./docs/docs.css", `${OUT}/docs.css`);

// 3. index.html with relative paths ("/dist/x" → "./x"), so the folder works
//    from any location nginx serves it at.
const html = await Bun.file("./docs/index.html").text();
const rel = html.replaceAll('"/dist/', '"./').replace('"/docs.css"', '"./docs.css"');
await writeFile(`${OUT}/index.html`, rel);

console.log(`docs-site ready → ${OUT}/ (copy to nginx; works from root or any subpath)`);