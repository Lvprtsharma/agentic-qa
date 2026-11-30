// Allure 3 report configuration. Results come from the allure-playwright reporter
// (playwright.config.ts) in allure-results/. History is kept in allure-history/ so the
// report shows trends and flaky tests across local runs.
import { defineConfig } from 'allure';

export default defineConfig({
  name: 'SecureBank E2E',
  output: './allure-report',
  historyPath: './allure-history/history.jsonl',
  historyLimit: 20,
  plugins: {
    awesome: {
      options: {
        reportName: 'SecureBank E2E',
        reportLanguage: 'en',
        singleFile: false,
        groupBy: ['parentSuite', 'suite', 'subSuite'],
      },
    },
  },
});
