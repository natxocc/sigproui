import { GlobalRegistrator } from "@happy-dom/global-registrator";

// SigPro captures `document` at module load, so the DOM must exist before
// any sigpro import. Preloaded via bunfig.toml [test].preload.
GlobalRegistrator.register();