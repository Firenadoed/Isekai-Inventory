import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["src/**/*.{ts,tsx,js,jsx}"],
    languageOptions: {
      globals: { ...globals.browser },
    },
    rules: {
      // Legacy game code still uses dynamic shapes in places; surface explicit
      // `any` as warnings instead of blocking lint on them.
      "@typescript-eslint/no-explicit-any": "warn",
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "CallExpression[callee.name='useEffect'], CallExpression[callee.object.name='React'][callee.property.name='useEffect']",
          message:
            "useEffect is banned in product code. Use derived state during render, event handlers, or a data-fetching hook (e.g., TanStack Query) instead.",
        },
        {
          selector:
            "CallExpression[callee.name='useLayoutEffect'], CallExpression[callee.object.name='React'][callee.property.name='useLayoutEffect']",
          message:
            "useLayoutEffect is banned in product code. Use CSS, ref callbacks, or move logic into an approved framework primitive.",
        },
        {
          selector:
            "Literal[value=/[\\u{1F000}-\\u{1FAFF}\\u2694]/u], TemplateElement[value.cooked=/[\\u{1F000}-\\u{1FAFF}\\u2694]/u], JSXText[value=/[\\u{1F000}-\\u{1FAFF}\\u2694]/u]",
          message:
            "Emojis are banned in product code. Use an inline SVG icon or a downloaded/proper asset instead (see AGENTS.md).",
        },
      ],
    },
  },
  // Allow useEffect only inside low-level hook primitives
  {
    files: ["src/lib/hooks/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": "off",
    },
  },
);
