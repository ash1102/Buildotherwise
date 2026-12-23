import globals from "globals";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";

// Keep this narrowly focused on runtime reference errors, independently of style lint.
export default [{
  files: ["src/**/*.{js,jsx,mjs}"],
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: "module",
    globals: { ...globals.browser, ...globals.es2022, process: "readonly" },
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
  plugins: { react, "react-hooks": reactHooks },
  rules: {
    "no-undef": "error",
    "react-hooks/rules-of-hooks": "error",
    "react/jsx-no-undef": "error",
  }
}];
