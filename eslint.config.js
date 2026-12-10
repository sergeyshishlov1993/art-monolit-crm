import vue from "eslint-plugin-vue";
import tseslint from "typescript-eslint";
import globals from "globals";

export default [
  // components/ui — сгенерированные shadcn-vue компоненты, правятся через CLI
  { ignores: ["dist/**", "src/components/ui/**"] },
  ...vue.configs["flat/essential"],
  // правила typescript-eslint, но парсер .vue оставляем vue-eslint-parser
  ...tseslint.configs.recommended.map(({ languageOptions, ...c }) => ({ ...c, files: ["**/*.ts", "**/*.vue"] })),
  { files: ["**/*.ts"], languageOptions: { parser: tseslint.parser } },
  {
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.browser, ...globals.node },
      // <script lang="ts"> внутри .vue разбирает парсер TypeScript
      parserOptions: { parser: tseslint.parser, extraFileExtensions: [".vue"] },
    },
    rules: {
      "no-unused-vars": ["error", { args: "none", caughtErrors: "none" }],
      "no-else-return": "error",
      "prefer-const": "error",
      eqeqeq: ["error", "smart"],
      "vue/multi-word-component-names": "off",
    },
  },
  {
    files: ["**/*.ts", "**/*.vue"],
    rules: {
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": ["error", { args: "none", caughtErrors: "none" }],
    },
  },
];
