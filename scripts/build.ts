/* ==========================================================================
   Build the publishable package into dist/:
   - ONE Bun.build for all entry points with splitting:true, so shared modules
     (e.g. the i18n state in src/lang) become a single chunk imported by every
     entry — one instance per install, no split-brain between entries.
   - ignajs stays external — it's a peer dep.
   - .d.ts declarations generated from source (tsc, mirrored tree under dist/)
   - CSS copied as-is (already plain CSS)
   Run via `bun run build` (also triggered automatically by npm publish).
   ========================================================================== */

import { rm, mkdir, cp } from "node:fs/promises";

const ENTRYPOINTS = ["src/index.ts", "src/apps/index.ts", "src/lang/index.ts", "src/components/request.ts", "src/livekit.ts"];

// Expected dist layout mirrors src/ (Bun keeps entry paths relative to their
// common root). Verified after the build — fail loudly if this ever changes.
const EXPECTED_JS = ENTRYPOINTS.map((e) => e.replace(/^src\//, "").replace(/\.ts$/, ".js"));

await rm("dist", { recursive: true, force: true });

// 1. Bundle all entry points together with splitting enabled.
const result = await Bun.build({
  entrypoints: ENTRYPOINTS,
  outdir: "dist",
  target: "browser",
  format: "esm",
  minify: { whitespace: true, identifiers: true, syntax: true },
  sourcemap: "linked",
  external: ["ignajs", "livekit-client"],
  splitting: true,
});
if (!result.success) {
  console.error(result.logs);
  process.exit(1);
}

// Verify the canonical entry outputs exist (plus their source maps).
for (const rel of EXPECTED_JS) {
  for (const f of [rel, `${rel}.map`]) {
    if (!(await Bun.file(`dist/${f}`).exists())) {
      console.error(`build layout changed — missing dist/${f}`);
      process.exit(1);
    }
  }
}

// 2. Generate declarations (dist mirrors src structure; relative .ts imports
//    are rewritten to .js so consumers resolve them against the .d.ts tree).
const tsc = Bun.spawn(["bun", "x", "tsc", "-p", "tsconfig.build.json"], {
  stdout: "inherit",
  stderr: "inherit",
});
if ((await tsc.exited) !== 0) process.exit(1);

// 3. Ship the CSS stylesheets as-is.
await mkdir("dist/css", { recursive: true });
await cp("src/css", "dist/css", { recursive: true });

console.log("build OK → dist/");
