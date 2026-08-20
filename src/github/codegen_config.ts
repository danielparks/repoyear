/**
 * Configure GraphQL type code generation.
 *
 * `pnpm generate:graphql`
 */

import type { CodegenConfig } from "@graphql-codegen/cli";

const config: CodegenConfig = {
  schema: "src/github/schema.graphql",
  noSilentErrors: true,
  generates: {
    "src/github/gql.ts": {
      config: {
        defaultScalarType: "string",
        useTypeImports: true,
        // Enums aren't erasable syntax, so Node couldn't run code importing
        // them directly (e.g. scripts/).
        enumsAsConst: true,
      },
      plugins: ["typescript"],
    },
  },
};
export default config;
