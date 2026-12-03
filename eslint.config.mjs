import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '.vite/**',
      '.claude/**',
      '.worktrees/**',
      '.media-build/**',
      'artifacts/**',
      // Local preview/build scratch space; never production source.
      'tmp/**',
      // Internal skill reference material may intentionally contain third-party
      // declarations and browser snippets outside this application's lint rules.
      'docs/internal/**',
      'dist/**',
      'out/**',
      // Packaged extension assets are built/tested as plugin bundles, not as
      // host TypeScript modules; their browser/Node globals differ.
      'extensions/**',
      'coverage/**',
      'node_modules/**',
      // Emscripten-generated glue (acquired by scripts/build-ufbx-wasm.mjs).
      'resources/ufbx/**',
    ],
  },
  js.configs.recommended,
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    // Documentation capture scripts drive a real Electron page and call
    // page.evaluate(), so their callback bodies legitimately reference browser
    // globals while the module itself runs in Node.
    files: ['scripts/docs/capture-*.mjs'],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
  },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
);
