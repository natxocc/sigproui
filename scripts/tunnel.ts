/**
 * Starts the docs server and a public localtunnel together, so `bun run tunnel`
 * always has something to forward to (a bare tunnel with no local server on
 * 4173 answers visitors with Bad Gateway). Ctrl+C stops both.
 *
 *   bun run tunnel              → random localtunnel subdomain
 *   bun run tunnel sigproui    → stable subdomain, if free
 */
const args = process.argv.slice(2).filter((a) => a !== "--");
const subdomain = args[0];

const docs = Bun.spawn(["bun", "run", "scripts/serve-docs.ts"], {
  stdout: "inherit",
  stderr: "inherit",
});

const tunnelArgs = ["localtunnel", "--port", "4173"];
if (subdomain) tunnelArgs.push("--subdomain", subdomain);
const tunnel = Bun.spawn(["bunx", ...tunnelArgs], {
  stdout: "inherit",
  stderr: "inherit",
});

let closing = false;
function shutdown(code = 0): void {
  if (closing) return;
  closing = true;
  try {
    tunnel.kill();
  } catch {}
  try {
    docs.kill();
  } catch {}
  process.exit(code);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

// If the tunnel drops, stop everything so the user notices instead of serving
// a dead URL. If only the docs server exits (e.g. port already in use by
// another instance), keep the tunnel alive — something is still listening.
tunnel.exited.then((code) => shutdown(code ?? 0));
docs.exited.then(() => {
  if (!closing) console.warn("docs server exited — keeping tunnel alive");
});