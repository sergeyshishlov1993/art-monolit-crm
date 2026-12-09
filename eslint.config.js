import vue from "eslint-plugin-vue";
import globals from "globals";

export default [
  { ignores: ["dist/**"] },
  ...vue.configs["flat/essential"],
  {
    languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: { ...globals.browser, ...globals.node } },
    rules: {
      "no-unused-vars": ["error", { args: "none", caughtErrors: "none" }],
      "no-else-return": "error",
      "prefer-const": "error",
      eqeqeq: ["error", "smart"],
      "vue/multi-word-component-names": "off",
    },
  },
];
