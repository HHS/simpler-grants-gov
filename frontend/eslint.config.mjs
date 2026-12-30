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
  {
    // The JSON Forms renderer's boundary with the SGG app. See
    // src/components/apply-form/jsonforms/README.md#boundary-rules
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["**/*.test.*"],
    rules: {
      "import/no-restricted-paths": [
        "error",
        {
          basePath: path.join(__dirname, "src"),
          zones: [
            {
              // 1. Only sgg/ folders, JsonFormsFields and server.ts depend on the SGG app,
              //    beyond the shared components in src/components/core.
              target: [
                "./components/apply-form/jsonforms/index.ts",
                "./components/apply-form/jsonforms/{load,answers}/*.ts",
                "./components/apply-form/jsonforms/warnings/**/*",
                "./components/apply-form/jsonforms/renderers/*.ts",
                "./components/apply-form/jsonforms/renderers/!(sgg)/**/*",
              ],
              from: "./",
              // Shared presentational components (labels, errors, icons) are allowed.
              except: [
                "./components/apply-form/jsonforms",
                "./components/core",
              ],
              message:
                "Stable JSON Forms code can't depend on the SGG app. Put the adapter in an sgg/ folder.",
            },
            ...["load", "answers", "renderers"].map((stage) => ({
              // 2. Only a stage's index.ts imports its deprecated sgg/ folder.
              target: [
                "./components/apply-form/jsonforms/*.{ts,tsx}",
                `./components/apply-form/jsonforms/!(${stage})/**/*`,
                `./components/apply-form/jsonforms/${stage}/!(index).{ts,tsx}`,
                `./components/apply-form/jsonforms/${stage}/!(sgg)/**/*`,
              ],
              from: `./components/apply-form/jsonforms/${stage}/sgg`,
              message: `Import deprecated ${stage} code through ${stage}/index.ts.`,
            })),
            {
              // 3. The rest of the app imports only the public entry points.
              target: [
                "./!(components)/**/*",
                "./components/!(apply-form)/**/*",
                "./components/apply-form/!(jsonforms)/**/*",
                "./components/apply-form/*.{ts,tsx}",
              ],
              from: "./components/apply-form/jsonforms",
              except: ["./index.ts", "./server.ts"],
              message:
                "Import the JSON Forms renderer from jsonforms/index.ts (or jsonforms/server.ts on the server).",
            },
          ],
        },
      ],
    },
  },
]);
