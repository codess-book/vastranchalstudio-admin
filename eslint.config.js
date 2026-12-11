import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import i18next from 'eslint-plugin-i18next';

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      prettier,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'always'],
    },
  },
  {
    // Every word on screen comes from src/locales (English + Hindi): no
    // text typed straight into a screen. Brand names and codes are allowed.
    files: ['src/{pages,components,layouts,app}/**/*.jsx'],
    plugins: { i18next },
    rules: {
      // 'warn' while sections are being translated; becomes 'error' when all are done.
      'i18next/no-literal-string': [
        'warn',
        {
          mode: 'jsx-only',
          'jsx-attributes': {
            include: [
              'label',
              'title',
              'description',
              'hint',
              'placeholder',
              'aria-label',
              'alt',
              'error',
              'noun',
              'emptyLabel',
              'action',
            ],
          },
          // Form wiring, class names and routing take ids, not words.
          callees: {
            exclude: [
              'i18n(ext)?',
              't',
              'register',
              'setValue',
              'watch',
              'getValues',
              'trigger',
              'set',
              'setParams',
              'navigate',
              'cn',
              'includes',
              'startsWith',
              'endsWith',
              'get',
              'has',
              'useTranslation',
              'toLocaleDateString',
              'formatDate',
              'Number',
              'String',
              'fieldError',
              'field',
              'update',
              'setDraft',
              'patch',
              'change',
              'error',
              'err',
              'onChange',
              'setErrors',
              'setTab',
              'setForm',
              'push',
              'join',
              'split',
              'replace',
              'padStart',
              'querySelector',
              'scrollIntoView',
              'focus',
              'toFixed',
              'slice',
              'preventDefault',
            ],
          },
          words: {
            exclude: [
              '[0-9!-/:-@[-\\`{-~·•–—×₹%…→←↑↓−+\\s]+',
              '[A-Z_-]+',
              '[a-z][a-zA-Z0-9_.:/-]*',
              '©?\\s*Vastranchal( Studio)?',
              '\\S+@\\S+',
              'WhatsApp',
              'Instagram',
              'Google',
              'UPI',
              'GSTIN',
              'COD',
              'SKU',
              'MRP',
              'UTR',
            ],
          },
        },
      ],
    },
  },
  {
    files: ['*.config.js'],
    languageOptions: { globals: globals.node },
  },
]);
