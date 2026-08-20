import { defineConfig } from "oxfmt";

export default defineConfig({
  printWidth: 80,
  sortImports: true,
  ignorePatterns: [
    "/pnpm-lock.yaml",
    "**/*.svg",

    // Generated fixtures
    "/src/__fixtures__/*.json",

    // GraphQL and its generated code
    "/src/github/gql.ts",
    "/src/github/schema.graphql",
  ],
});
