import { defineConfig } from "tsdown";

const VERSION = process.env.REPOYEAR_VERSION;

// Bundle everything (dependencies included) into one self-contained file, so
// deploying it only requires Node.
export default defineConfig({
  entry: { "repoyear-backend": "src/main.ts" },
  platform: "node",
  format: "esm",
  target: "node26",
  dts: false,
  deps: { alwaysBundle: [/./] },
  // Some dependencies (e.g. jsonc-parser) have a UMD `main` that can't be
  // bundled; prefer their ESM build.
  inputOptions: { resolve: { mainFields: ["module", "main"] } },
  // Bake in the release version for `getVersion()`, if given.
  define: VERSION
    ? { "process.env.REPOYEAR_VERSION": JSON.stringify(VERSION) }
    : {},
});
