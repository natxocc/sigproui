/* ==========================================================================
   Build the publishable package into dist/:
   - bundled ESM JS per entry point (sigpro stays external — it's a peer dep)
   - .d.ts declarations generated from source (tsc, mirrored tree under dist/)
   - CSS copied as-is (already plain CSS)
   Run via `bun run build` (also triggered automatically by npm publish).
   ========================================================================== */

import { rm, mkdir, cp, rename } from "node:fs/promises";

const ENTRIES: Array<[out: string, src: string]> = [
  ["index", "src/index.ts"],
  ["lang", "src/lang/index.ts"],
  ["request", "src/helpers/request.ts"],
];

await rm("dist", { recursive: true, force: true });
await mkdir("dist/css", { recursive: true });

// 1. Bundle each entry point to minified ESM with linked source maps.
//    (Bun.build ignores `outfile`, so build into a temp dir and rename.)
for (const [out, entry] of ENTRIES) {
  const tmp = `dist/.tmp-${out}`;
  const result = await Bun.build({
    entrypoints: [entry],
    outdir: tmp,
    target: "browser",
    format: "esm",
    minify: { whitespace: true, identifiers: true, syntax: true },
    sourcemap: "linked",
    external: ["sigpro"],
  });
  if (!result.success) {
    console.error(result.logs);
    process.exit(1);
  }
  for (const o of result.outputs) {
    const from = o.path.toString();
    const to = `dist/${out}${from.endsWith(".map") ? ".js.map" : ".js"}`;
    await rename(from, to);
  }
  await rm(tmp, { recursive: true, force: true });
}

// 2. Generate declarations (dist mirrors src structure; relative .ts imports
//    are rewritten to .js so consumers resolve them against the .d.ts tree).
const tsc = Bun.spawn(["bun", "x", "tsc", "-p", "tsconfig.build.json"], {
  stdout: "inherit",
  stderr: "inherit",
});
if ((await tsc.exited) !== 0) process.exit(1);

// 3. Ship the CSS stylesheets as-is.
await cp("src/css", "dist/css", { recursive: true });

console.log("build OK → dist/");
