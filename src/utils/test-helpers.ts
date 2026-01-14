import { Page, expect, Locator } from '@playwright/test';

/**
 * Wait for page to be fully loaded (network idle + no loading spinners)
 */
export async function waitForPageReady(page: Page, options?: { timeout?: number }): Promise<void> {
  const timeout = options?.timeout || 10000;

  await page.waitForLoadState('networkidle', { timeout });

  // Wait for any loading spinners to disappear
  const loadingSpinner = page.getByTestId('loading-spinner');
  try {
    await expect(loadingSpinner).not.toBeVisible({ timeout: 5000 });
  } catch {
    // No spinner, that's fine
  }

  // Also check for common loading indicators
  const loadingState = page.getByTestId('loading-state');
  try {
    await expect(loadingState).not.toBeVisible({ timeout: 5000 });
  } catch {
    // No loading state, that's fine
  }
}

/**
 * Take a named screenshot for visual regression
 */
export async function takeScreenshot(
  page: Page,
  name: string,
  options?: { fullPage?: boolean; dir?: string }
): Promise<string> {
  const dir = options?.dir || 'test-results/screenshots';
  const filepath = `${dir}/${name}.png`;

  await page.screenshot({
    path: filepath,
    fullPage: options?.fullPage ?? false,
  });

  return filepath;
}

/**
 * Check if element exists without failing
 */
export async function elementExists(page: Page, selector: string): Promise<boolean> {
  try {
    await page.waitForSelector(selector, { timeout: 1000 });
    return true;
  } catch {
    return false;
  }
}

/**
 * Check if element with testId exists
 */
export async function testIdExists(page: Page, testId: string): Promise<boolean> {
  try {
    await page.getByTestId(testId).waitFor({ timeout: 1000 });
    return true;
  } catch {
    return false;
  }
}

/**
 * Retry an action with exponential backoff
 */
export async function retry<T>(
  fn: () => Promise<T>,
  options?: { retries?: number; delay?: number }
): Promise<T> {
  const retries = options?.retries ?? 3;
  const delay = options?.delay ?? 1000;

  let lastError: Error | undefined;

  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      if (i < retries - 1) {
        await new Promise(r => setTimeout(r, delay * Math.pow(2, i)));
      }
    }
  }

  throw lastError;
}

/**
 * Generate test data with unique IDs
 */
export function generateTestId(prefix: string = 'test'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Wait for element to be stable (no animations)
 */
export async function waitForStable(locator: Locator, options?: { timeout?: number }): Promise<void> {
  const timeout = options?.timeout || 5000;
  await locator.waitFor({ state: 'visible', timeout });

  // Wait for any CSS transitions to complete
  await locator.evaluate((el: Element) => {
    return new Promise<void>(resolve => {
      const computedStyle = getComputedStyle(el);
      const transitionDuration = parseFloat(computedStyle.transitionDuration) * 1000;
      if (transitionDuration > 0) {
        setTimeout(resolve, transitionDuration + 100);
      } else {
        resolve();
      }
    });
  });
}

/**
 * Fill form field and verify value
 */
export async function fillAndVerify(
  locator: Locator,
  value: string
): Promise<void> {
  await locator.fill(value);
  await expect(locator).toHaveValue(value);
}

/**
 * Click and wait for navigation
 */
export async function clickAndNavigate(
  page: Page,
  locator: Locator,
  expectedUrl?: string | RegExp
): Promise<void> {
  await Promise.all([
    page.waitForNavigation(),
    locator.click(),
  ]);

  if (expectedUrl) {
    await expect(page).toHaveURL(expectedUrl);
  }
}

/**
 * Wait for toast/notification and verify text
 */
export async function waitForToast(
  page: Page,
  text: string | RegExp,
  options?: { timeout?: number }
): Promise<Locator> {
  const timeout = options?.timeout || 5000;

  // Common toast selectors
  const toastSelectors = [
    '[data-testid="toast"]',
    '[role="alert"]',
    '.toast',
    '.notification',
    '[data-sonner-toast]',
  ];

  for (const selector of toastSelectors) {
    try {
      const toast = page.locator(selector).filter({ hasText: text });
      await toast.waitFor({ timeout: timeout / toastSelectors.length });
      return toast;
    } catch {
      // Try next selector
    }
  }

  throw new Error(`Toast with text "${text}" not found`);
}
