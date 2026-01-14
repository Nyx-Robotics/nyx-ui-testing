import { Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

export interface ScreenshotOptions {
  fullPage?: boolean;
  clip?: { x: number; y: number; width: number; height: number };
  omitBackground?: boolean;
  timeout?: number;
}

/**
 * Take a screenshot and save it to a specific directory
 */
export async function captureScreenshot(
  page: Page,
  name: string,
  outputDir: string = 'test-results/screenshots',
  options: ScreenshotOptions = {}
): Promise<string> {
  fs.mkdirSync(outputDir, { recursive: true });

  const filename = name.endsWith('.png') ? name : `${name}.png`;
  const filepath = path.join(outputDir, filename);

  await page.screenshot({
    path: filepath,
    fullPage: options.fullPage ?? false,
    clip: options.clip,
    omitBackground: options.omitBackground,
    timeout: options.timeout,
  });

  return filepath;
}

/**
 * Capture screenshots of all viewports
 */
export async function captureResponsiveScreenshots(
  page: Page,
  name: string,
  outputDir: string = 'test-results/screenshots',
  viewports: Array<{ width: number; height: number; name: string }> = [
    { width: 375, height: 667, name: 'mobile' },
    { width: 768, height: 1024, name: 'tablet' },
    { width: 1280, height: 720, name: 'desktop' },
    { width: 1920, height: 1080, name: 'desktop-hd' },
  ]
): Promise<string[]> {
  const screenshots: string[] = [];

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.waitForTimeout(100); // Allow reflow

    const filepath = await captureScreenshot(
      page,
      `${name}-${viewport.name}`,
      outputDir
    );
    screenshots.push(filepath);
  }

  return screenshots;
}

/**
 * Capture screenshot of a specific element
 */
export async function captureElementScreenshot(
  page: Page,
  selector: string,
  name: string,
  outputDir: string = 'test-results/screenshots'
): Promise<string> {
  fs.mkdirSync(outputDir, { recursive: true });

  const filename = name.endsWith('.png') ? name : `${name}.png`;
  const filepath = path.join(outputDir, filename);

  const element = page.locator(selector);
  await element.screenshot({ path: filepath });

  return filepath;
}

/**
 * Get list of all screenshots in a directory
 */
export function listScreenshots(dir: string): string[] {
  if (!fs.existsSync(dir)) {
    return [];
  }
  return fs.readdirSync(dir)
    .filter(f => f.endsWith('.png'))
    .map(f => path.join(dir, f));
}
