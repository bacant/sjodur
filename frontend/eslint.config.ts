import eslint from "@eslint/js";
import jsdoc from "eslint-plugin-jsdoc";
import prettier from "eslint-plugin-prettier/recommended";
import pluginVue from "eslint-plugin-vue";
import globals from "globals";
import tseslint, { type ConfigArray } from "typescript-eslint";
import vueParser from "vue-eslint-parser";
import { vueHeaderComment } from "./scripts/eslint-vue-header-comment";

export default tseslint.config(
  {
    ignores: [
      "dist/*",
      // Temporary compiled files
      "**/*.ts.build-*.mjs",
      // JS files at the root of the project
      "*.js",
      "*.cjs",
      "*.mjs",
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      parserOptions: {
        warnOnUnsupportedTypeScriptVersion: false,
        sourceType: "module",
        ecmaVersion: "latest",
      },
    },
  },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        1,
        {
          argsIgnorePattern: "^_",
        },
      ],
      "@typescript-eslint/no-namespace": 0,
    },
  },
  {
    files: ["**/*.vue"],
    languageOptions: {
      parser: vueParser,
      parserOptions: {
        parser: tseslint.parser,
        sourceType: "module",
        ecmaVersion: "latest",
      },
    },
  },
  ...(pluginVue.configs["flat/recommended"] as ConfigArray),
  {
    rules: {
      "vue/multi-word-component-names": "off",
      "vue/singleline-html-element-content-newline": "off",
      "vue/max-attributes-per-line": "off",
      "vue/html-self-closing": "off",
    },
    languageOptions: {
      sourceType: "module",
      globals: {
        ...globals.browser,
      },
    },
  },
  // Documentation in the code, see docs/reference/code-documentation-rules.md
  {
    files: ["{lib,server,stores}/**/*.ts", "components/**/*.vue"],
    ignores: ["**/*.test.ts"],
    plugins: { jsdoc },
    rules: {
      // Exported names need a comment; what is internal to a file does not.
      "jsdoc/require-jsdoc": [
        "error",
        {
          publicOnly: true,
          enableFixer: false,
          require: { FunctionDeclaration: true, ClassDeclaration: true },
          contexts: ["TSInterfaceDeclaration", "TSTypeAliasDeclaration"],
        },
      ],
      "jsdoc/require-description": "error",
      // @param and @returns are optional, but have to match. Types belong to TypeScript.
      "jsdoc/check-param-names": "error",
      "jsdoc/check-tag-names": "error",
      "jsdoc/no-types": "error",
      "jsdoc/no-bad-blocks": "error",
    },
  },
  {
    files: ["**/*.vue"],
    plugins: { sjodur: { rules: { "vue-header-comment": vueHeaderComment } } },
    rules: { "sjodur/vue-header-comment": "error" },
  },
  prettier as ConfigArray[number],
);
