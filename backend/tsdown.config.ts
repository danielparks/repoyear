import { defineConfig } from "tsdown";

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
  // Bake in the release version, if given. This replaces the runtime lookup in
  // `getVersion()`.
  define: process.env.REPOYEAR_VERSION
    ? {
        "process.env.REPOYEAR_VERSION": JSON.stringify(
          process.env.REPOYEAR_VERSION,
        ),
      }
    : {},
});
