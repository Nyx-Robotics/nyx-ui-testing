# @nyx-robotics/ui-testing

Reusable UI testing framework with Playwright, visual regression, and Claude AI analysis.

## Features

- Visual regression testing with pixelmatch
- Claude AI analysis prompt generation for test failures
- Playwright test utilities and fixtures
- Custom reporters for CI/CD
- CLI for quick project setup
- TypeScript support with full type definitions

## Installation

### From npm (after publishing)
```bash
npm install -D @nyx-robotics/ui-testing @playwright/test
npx playwright install
```

### From GitHub (before npm publish)
```bash
npm install -D github:Nyx-Robotics/nyx-ui-testing @playwright/test
npx playwright install
```

## Quick Start

Initialize in your project:

```bash
npx nyx-test-init
```

Or manually configure:

```typescript
// playwright.config.ts
import { createConfig } from '@nyx-robotics/ui-testing';

export default createConfig({
  testDir: './tests/e2e',
  use: {
    baseURL: 'http://localhost:3000',
  },
});
```

## Usage

### Test Helpers

```typescript
import { test, expect } from '@playwright/test';
import {
  waitForPageReady,
  takeScreenshot,
  retry,
  elementExists,
  fillAndVerify,
  waitForToast,
} from '@nyx-robotics/ui-testing';

test('page loads correctly', async ({ page }) => {
  await page.goto('/');
  await waitForPageReady(page);
  await takeScreenshot(page, 'homepage');
});

test('form submission', async ({ page }) => {
  await page.goto('/form');

  const emailInput = page.getByTestId('email-input');
  await fillAndVerify(emailInput, 'test@example.com');

  await page.getByTestId('submit-btn').click();
  await waitForToast(page, 'Success');
});

test('retry flaky operation', async ({ page }) => {
  await retry(async () => {
    const response = await page.request.get('/api/data');
    expect(response.ok()).toBe(true);
  }, { retries: 3, delay: 1000 });
});
```

### Visual Regression

```typescript
import {
  compareScreenshots,
  generateVisualReport,
} from '@nyx-robotics/ui-testing';

const results = await compareScreenshots({
  baselineDir: 'test-results/baselines',
  currentDir: 'test-results/screenshots',
  diffDir: 'test-results/diffs',
  threshold: 0.01, // 1% difference allowed
  updateBaselines: false,
});

console.log(generateVisualReport(results));
```

### Claude Analysis

Generate analysis prompts for test failures:

```typescript
import {
  parsePlaywrightResults,
  generateClaudePrompt,
  writeAnalysisPrompt,
} from '@nyx-robotics/ui-testing';

const testResults = parsePlaywrightResults('test-results/results.json');
const analysis = generateClaudePrompt({
  testResults,
  projectContext: 'React dashboard application',
});
writeAnalysisPrompt(analysis, 'test-results/claude-analysis-prompt.md');
```

### Test ID Utilities

```typescript
import { TestIds, testId, byTestId, tid } from '@nyx-robotics/ui-testing';

// In your React component
<button {...tid('submit-btn')}>Submit</button>
<button {...testId(TestIds.submitBtn)}>Submit</button>

// In your test
const submitBtn = page.locator(byTestId('submit-btn'));
await submitBtn.click();
```

### Custom Reporters

```typescript
// playwright.config.ts
import { ClaudeReporter, VisualReporter } from '@nyx-robotics/ui-testing';

export default {
  reporter: [
    ['html'],
    ['json', { outputFile: 'test-results/results.json' }],
    [ClaudeReporter, { outputPath: 'test-results/claude-prompt.md' }],
    [VisualReporter, { threshold: 0.01 }],
  ],
};
```

### Fixtures

```typescript
import { test, setupNyxTest } from '@nyx-robotics/ui-testing';

// Setup common test configuration
setupNyxTest({
  baseURL: '/',
  beforeEach: async (page) => {
    // Login, set cookies, etc.
  },
  afterEach: async (page) => {
    // Cleanup
  },
});

test('my test', async ({ page }) => {
  // page is already at baseURL
});
```

## API Reference

### Test Helpers

| Function | Description |
|----------|-------------|
| `waitForPageReady(page, options?)` | Wait for network idle and loading spinners |
| `takeScreenshot(page, name, options?)` | Capture screenshot for visual regression |
| `elementExists(page, selector)` | Check if element exists without failing |
| `testIdExists(page, testId)` | Check if element with data-testid exists |
| `retry(fn, options?)` | Retry action with exponential backoff |
| `generateTestId(prefix?)` | Generate unique test ID |
| `waitForStable(locator, options?)` | Wait for element animations to complete |
| `fillAndVerify(locator, value)` | Fill input and verify value |
| `clickAndNavigate(page, locator, expectedUrl?)` | Click and wait for navigation |
| `waitForToast(page, text, options?)` | Wait for toast notification |

### Screenshot Utils

| Function | Description |
|----------|-------------|
| `captureScreenshot(page, name, dir?, options?)` | Capture single screenshot |
| `captureResponsiveScreenshots(page, name, dir?, viewports?)` | Capture at multiple viewports |
| `captureElementScreenshot(page, selector, name, dir?)` | Capture element screenshot |
| `listScreenshots(dir)` | List all screenshots in directory |

### Visual Regression

| Function | Description |
|----------|-------------|
| `compareScreenshots(config)` | Compare screenshots against baselines |
| `generateVisualReport(results)` | Generate markdown report |

### Claude Analyzer

| Function | Description |
|----------|-------------|
| `parsePlaywrightResults(path)` | Parse Playwright JSON results |
| `generateClaudePrompt(input)` | Generate Claude analysis prompt |
| `writeAnalysisPrompt(output, path)` | Write prompt to file |

## Scripts

After initialization with `nyx-test-init`, these scripts are available:

| Script | Description |
|--------|-------------|
| `npm run test:e2e` | Run all Playwright tests |
| `npm run test:e2e:ui` | Interactive test runner |
| `npm run test:e2e:headed` | Run tests in visible browser |
| `npm run test:e2e:debug` | Debug mode with inspector |

## Configuration

### NyxTestConfig

```typescript
interface NyxTestConfig extends PlaywrightTestConfig {
  visualRegression?: {
    baselineDir: string;
    diffDir: string;
    threshold: number;
  };
  claudeAnalysis?: {
    enabled: boolean;
    outputPath: string;
  };
}
```

## Best Practices

1. **Use data-testid attributes** for reliable element selection
2. **Wait for page ready** before interacting with elements
3. **Take screenshots** at key points for visual regression
4. **Use retry** for flaky network operations
5. **Generate Claude prompts** when tests fail to get AI-assisted fixes

## License

MIT
