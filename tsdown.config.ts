import { defineConfig, type UserConfig } from "tsdown";

// Bundle each script, dependencies included, into one self-contained file, so
// deploying it only requires Node. These are separate builds so that no code
// is split into shared chunks.
const script = (name: string): UserConfig => ({
  entry: { [name]: `scripts/${name}.ts` },
  outDir: "dist-scripts",
  platform: "node",
  format: "esm",
  target: "node26",
  dts: false,
  deps: { alwaysBundle: [/./] },
  // Some dependencies have a UMD `main` that can't be bundled; prefer their
  // ESM build.
  inputOptions: { resolve: { mainFields: ["module", "main"] } },
});

export default defineConfig([
  script("generate-static"),
  script("check-static-data"),
]);
