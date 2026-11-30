// Lint rules for the TypeScript framework. Exploration scripts are excluded: they are one-off tools.
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['node_modules/**', 'playwright-report/**', 'test-results/**', '.auth/**', 'scripts/**', 'allure-results/**', 'allure-report/**', 'allure-history/**'],
  },
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
);
