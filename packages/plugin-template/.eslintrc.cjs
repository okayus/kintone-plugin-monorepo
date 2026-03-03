module.exports = {
  extends: ["../../.eslintrc.base.cjs"],
  plugins: ["import"],
  parserOptions: {
    project: "./tsconfig.json",
    tsconfigRootDir: __dirname,
  },
  settings: {
    "import/resolver": {
      typescript: {
        project: "./tsconfig.json",
      },
    },
  },
  rules: {
    "sort-imports": [
      "error",
      { ignoreCase: true, ignoreDeclarationSort: true },
    ],
  },
  ignorePatterns: ["dist", "plugin", "*.config.ts"],
};
