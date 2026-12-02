import path from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";
import js from "@eslint/js";
import typescriptEslint from "@typescript-eslint/eslint-plugin";
import vitalsPlugin from "eslint-config-next/core-web-vitals";
import pluginJest from "eslint-plugin-jest";
import jestDomPlugin from "eslint-plugin-jest-dom";
import testingLibraryPlugin from "eslint-plugin-testing-library";
import { defineConfig } from "eslint/config";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
  recommendedConfig: js.configs.recommended,
  allConfig: js.configs.all,
});

export default defineConfig(...vitalsPlugin, [
  {
    // ignoring linting errors on storybook for now, will turn back on when we resume
    // active storybook development
    ignores: [
      "**/public/",
      "**/.storybook/",
      "**/.next/",
      "**/storybook-static",
      "next-env.d.ts",
      "**/coverage/",
    ],
  },
  {
    extends: compat.extends(
      "plugin:promise/recommended",
      "eslint:recommended",
      "plugin:storybook/recommended",
      "plugin:you-dont-need-lodash-underscore/compatible",
      "prettier",
    ),

    rules: {
      "@next/next/no-img-element": "off",
      "react/react-in-jsx-scope": "off",

      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["../"],
              message: "Relative imports are not allowed.",
            },
          ],
        },
      ],
      // TODO #9637 remove this warn line after addressing the issues where this rule flags stuff
      "promise/catch-or-return": "warn",
      // TODO #9637 remove this warn line after addressing the issues where this rule flags stuff
      "promise/always-return": "warn",
      // TODO #9637 remove this warn line after addressing the issues where this rule flags stuff
      "react-hooks/error-boundaries": "warn",
    },

    settings: {
      next: {
        rootDir: __dirname,
      },
    },
  },
  {
    files: ["**/*.test.tsx"],
    plugins: {
      jest: pluginJest,
      "testing-library": testingLibraryPlugin,
      "jest-dom": jestDomPlugin,
    },
    languageOptions: {
      globals: pluginJest.environments.globals.globals,
    },
    rules: {
      ...pluginJest.configs.recommended.rules,
      ...testingLibraryPlugin.configs["flat/react"].rules,
      ...jestDomPlugin.configs["flat/recommended"].rules,
      // assertion helpers from src/utils/testing count as assertions
      "jest/expect-expect": [
        "warn",
        { assertFunctionNames: ["expect", "expectDialogClosed"] },
      ],
    },
  },
  {
    files: ["**/*.+(ts|tsx)"],

    languageOptions: {
      parserOptions: {
        tsconfigRootDir: __dirname,
        project: ["./tsconfig.json"],
      },
    },

    extends: compat.extends(
      "plugin:@typescript-eslint/recommended",
      "plugin:@typescript-eslint/eslint-recommended",
      "plugin:@typescript-eslint/recommended-requiring-type-checking",
    ),

    plugins: {
      "@typescript-eslint": typescriptEslint,
    },

    rules: {
      camelcase: "off",

      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          args: "all",
        },
      ],

      "@typescript-eslint/no-explicit-any": "error",

      "no-console": [
        "error",
        {
          allow: ["warn", "error"],
        },
      ],

      // typing a replacement function gets unnecessarily complex
      // see https://dev.to/tipsy_dev/advanced-typescript-reinventing-lodash-get-4fhe
      "you-dont-need-lodash-underscore/get": "off",
    },
  },
  {
    // server-side code logs through simplerLogger, see documentation/frontend/logging.md
    files: [
      "src/app/api/**/*.ts",
      "src/app/**/actions.{ts,tsx}",
      "src/app/**/page.tsx",
      "src/services/auth/session.ts",
      "src/services/auth/sessionUtils.ts",
      "src/services/correlationId/**/*.ts",
      "src/services/event/**/*.ts",
      "src/services/fetch/**/*.ts",
      "src/utils/apiUtils.ts",
      "src/utils/getFormData.ts",
      "src/i18n/request.ts",
    ],
    ignores: [
      "**/*.test.*",
      "src/services/fetch/fetchers/client*.ts",
      "src/app/\\[locale\\]/\\(base\\)/login/page.tsx",
    ],
    rules: {
      "no-console": ["error", {}],
    },
  },
]);
