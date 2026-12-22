/**
 * Bundles the README hero demo (docs/hero.ts + docs/hero.html) into
 * docs/dist/. Serve the repo docs (bun run docs) and open
 * http://localhost:4173/hero.html to view/screenshot it.
 */
const result = await Bun.build({
  entrypoints: ["./docs/hero.ts"],
  outdir: "./docs/dist",
  target: "browser",
  format: "esm",
  minify: { whitespace: true, identifiers: true, syntax: true },
  sourcemap: "none",
});
if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}
console.log("docs/dist/hero.js ready → open /hero.html");