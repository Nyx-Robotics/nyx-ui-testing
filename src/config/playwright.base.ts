import { PlaywrightTestConfig } from '@playwright/test';

export interface NyxTestConfig extends PlaywrightTestConfig {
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

export const baseConfig: NyxTestConfig = {
  testDir: './tests/e2e',
  timeout: 30000,
  expect: {
    timeout: 5000,
  },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html', { outputFolder: 'test-results/html' }],
    ['json', { outputFile: 'test-results/results.json' }],
  ],
  use: {
    actionTimeout: 10000,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  visualRegression: {
    baselineDir: 'test-results/baselines',
    diffDir: 'test-results/diffs',
    threshold: 0.01,
  },
  claudeAnalysis: {
    enabled: true,
    outputPath: 'test-results/claude-analysis-prompt.md',
  },
};

export function createConfig(overrides: Partial<NyxTestConfig> = {}): NyxTestConfig {
  return {
    ...baseConfig,
    ...overrides,
    use: {
      ...baseConfig.use,
      ...overrides.use,
    },
  };
}
