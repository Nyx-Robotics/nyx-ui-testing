import { test as base, Page } from '@playwright/test';
import { waitForPageReady, takeScreenshot } from '../utils/test-helpers';

export interface NyxFixtures {
  nyxPage: Page;
  screenshotDir: string;
}

/**
 * Extended test with Nyx fixtures
 */
export const test = base.extend<NyxFixtures>({
  nyxPage: async ({ page }, use) => {
    // Setup: add custom methods to page
    await use(page);
  },

  screenshotDir: async ({}, use) => {
    const dir = 'test-results/screenshots';
    await use(dir);
  },
});

/**
 * Common test setup for Nyx projects
 */
export function setupNyxTest(options?: {
  baseURL?: string;
  beforeEach?: (page: Page) => Promise<void>;
  afterEach?: (page: Page) => Promise<void>;
}) {
  test.beforeEach(async ({ page }) => {
    if (options?.baseURL) {
      await page.goto(options.baseURL);
      await waitForPageReady(page);
    }

    if (options?.beforeEach) {
      await options.beforeEach(page);
    }
  });

  test.afterEach(async ({ page }, testInfo) => {
    // Capture screenshot on failure
    if (testInfo.status !== 'passed') {
      const screenshotName = `${testInfo.title.replace(/[^a-zA-Z0-9]/g, '-')}-failure`;
      await takeScreenshot(page, screenshotName);
    }

    if (options?.afterEach) {
      await options.afterEach(page);
    }
  });

  return test;
}

export { expect } from '@playwright/test';
