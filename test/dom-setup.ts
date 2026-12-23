import { GlobalRegistrator } from "@happy-dom/global-registrator";

// ignaJS captures `document` at module load, so the DOM must exist before
// any ignajs import. Preloaded via bunfig.toml [test].preload.
GlobalRegistrator.register();