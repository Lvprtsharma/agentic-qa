import { test } from '../fixtures';
import { ROUTES } from '../testData';

// Seed for the Playwright test agents (planner_setup_page in the playwright-test MCP server).
// It opens the dashboard from the saved standard_user session, so the agent's browser starts
// exactly where every UI test starts. It is not a scenario: it has no ID and asserts nothing.
test('seed', { tag: '@seed' }, async ({ dashboardPage }) => {
  await dashboardPage.open(ROUTES.dashboard);
});
