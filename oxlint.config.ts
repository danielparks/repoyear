import { defineConfig } from "oxlint";

export default defineConfig({
  plugins: ["node", "react", "typescript", "vitest"],
  categories: {
    correctness: "error",
  },
  options: {
    typeAware: true,
    typeCheck: true,
  },
  rules: {
    "no-unused-vars": [
      "error",
      { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
    ],
    "react-hooks/exhaustive-deps": "warn",
    "react/purity": "off",
    "react/refs": "off",
    "react/set-state-in-effect": "off",
    "react/set-state-in-render": "off",
    "vitest/expect-expect": [
      "error",
      { assertFunctionNames: ["expect", "assert", "assert*"] },
    ],
    "vitest/no-conditional-expect": "off",
    "vitest/require-to-throw-message": "off",
    "vitest/valid-expect": ["error", { maxArgs: 2 }],
  },
  ignorePatterns: [
    // GraphQL codegen
    "/src/github/gql.ts",
  ],
});
