#!/usr/bin/env node

import { Command } from 'commander';
import * as fs from 'fs';
import * as path from 'path';
import chalk from 'chalk';

function main(): void {

  const program = new Command();

  program
    .name('nyx-test-init')
    .description('Initialize Nyx UI Testing framework in a project')
    .version('1.0.0')
    .argument('[directory]', 'Project directory', '.')
    .option('-f, --force', 'Overwrite existing files')
    .option('--skip-scripts', 'Skip adding scripts to package.json')
    .action((directory, options) => {
      const projectDir = path.resolve(directory);
      console.log(chalk.blue(`\n🧪 Initializing Nyx UI Testing in ${projectDir}\n`));

      // Create directories
      const dirs = [
        'tests/e2e',
        'tests/fixtures',
        'test-results/screenshots',
        'test-results/baselines',
        'test-results/diffs',
      ];

      for (const dir of dirs) {
        const fullPath = path.join(projectDir, dir);
        fs.mkdirSync(fullPath, { recursive: true });
        console.log(chalk.green(`  ✓ Created ${dir}/`));
      }

      // Create playwright.config.ts
      const configPath = path.join(projectDir, 'playwright.config.ts');
      if (!fs.existsSync(configPath) || options.force) {
        const configContent = `import { createConfig } from '@nyx-robotics/ui-testing';

export default createConfig({
  testDir: './tests/e2e',
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:5173',
  },
  // Uncomment to enable visual regression
  // visualRegression: {
  //   baselineDir: 'test-results/baselines',
  //   diffDir: 'test-results/diffs',
  //   threshold: 0.01,
  // },
  // Uncomment to enable Claude analysis
  // claudeAnalysis: {
  //   enabled: true,
  //   outputPath: 'test-results/claude-analysis-prompt.md',
  // },
});
`;
        fs.writeFileSync(configPath, configContent);
        console.log(chalk.green('  ✓ Created playwright.config.ts'));
      } else {
        console.log(chalk.yellow('  ⚠ playwright.config.ts already exists (use --force to overwrite)'));
      }

      // Create example test
      const exampleTestPath = path.join(projectDir, 'tests/e2e/example.spec.ts');
      if (!fs.existsSync(exampleTestPath) || options.force) {
        const exampleContent = `import { test, expect } from '@playwright/test';
import { waitForPageReady, takeScreenshot } from '@nyx-robotics/ui-testing';

test.describe('Example Tests', () => {
  test('homepage loads successfully', async ({ page }) => {
    await page.goto('/');
    await waitForPageReady(page);

    // Verify page has content
    await expect(page).toHaveTitle(/.+/);

    // Take screenshot for visual regression
    await takeScreenshot(page, 'homepage');
  });

  test('navigation works', async ({ page }) => {
    await page.goto('/');
    await waitForPageReady(page);

    // Example: click a nav link
    // const navLink = page.getByTestId('nav-about');
    // await navLink.click();
    // await expect(page).toHaveURL(/about/);
  });
});
`;
        fs.writeFileSync(exampleTestPath, exampleContent);
        console.log(chalk.green('  ✓ Created tests/e2e/example.spec.ts'));
      }

      // Create .gitignore additions
      const gitignorePath = path.join(projectDir, '.gitignore');
      const gitignoreAdditions = `
# Playwright
test-results/
playwright-report/
playwright/.cache/
`;
      if (fs.existsSync(gitignorePath)) {
        const currentGitignore = fs.readFileSync(gitignorePath, 'utf-8');
        if (!currentGitignore.includes('test-results/')) {
          fs.appendFileSync(gitignorePath, gitignoreAdditions);
          console.log(chalk.green('  ✓ Updated .gitignore'));
        }
      }

      // Add scripts to package.json
      if (!options.skipScripts) {
        const packageJsonPath = path.join(projectDir, 'package.json');
        if (fs.existsSync(packageJsonPath)) {
          const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
          packageJson.scripts = packageJson.scripts || {};

          const scripts: Record<string, string> = {
            'test:e2e': 'playwright test',
            'test:e2e:ui': 'playwright test --ui',
            'test:e2e:headed': 'playwright test --headed',
            'test:e2e:debug': 'playwright test --debug',
          };

          let scriptsAdded = 0;
          for (const [name, command] of Object.entries(scripts)) {
            if (!packageJson.scripts[name]) {
              packageJson.scripts[name] = command;
              scriptsAdded++;
            }
          }

          if (scriptsAdded > 0) {
            fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2) + '\n');
            console.log(chalk.green(`  ✓ Added ${scriptsAdded} scripts to package.json`));
          }
        }
      }

      console.log(chalk.blue('\n✅ Nyx UI Testing initialized!\n'));
      console.log('Next steps:');
      console.log(chalk.gray('  1. npm install @playwright/test'));
      console.log(chalk.gray('  2. npx playwright install'));
      console.log(chalk.gray('  3. npm run test:e2e'));
      console.log('');
    });

  program.parse();
}

main();
