import { defineConfig } from "oxfmt";

export default defineConfig({
  printWidth: 80,
  sortImports: true,
  ignorePatterns: [
    "**/*.svg",

    // Dropshot generated files
    "/src/api/Api.ts",
    "/src/api/http-client.ts",
    "/src/api/util.ts",
    "/src/api/openapi.json",

    // Generated fixtures
    "/src/__fixtures__/*.json",

    // GraphQL and its generated code
    "/src/github/gql.ts",
    "/src/github/schema.graphql",
  ],
});
