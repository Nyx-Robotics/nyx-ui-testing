import type { Reporter, FullResult } from '@playwright/test/reporter';
import * as fs from 'fs';
import * as path from 'path';
import { compareScreenshots, generateVisualReport, VisualRegressionConfig } from '../utils/visual-regression';

export interface VisualReporterOptions {
  baselineDir?: string;
  currentDir?: string;
  diffDir?: string;
  threshold?: number;
  updateBaselines?: boolean;
  outputPath?: string;
}

export class VisualReporter implements Reporter {
  private options: Required<VisualReporterOptions>;

  constructor(options: VisualReporterOptions = {}) {
    this.options = {
      baselineDir: options.baselineDir || 'test-results/baselines',
      currentDir: options.currentDir || 'test-results/screenshots',
      diffDir: options.diffDir || 'test-results/diffs',
      threshold: options.threshold ?? 0.01,
      updateBaselines: options.updateBaselines ?? false,
      outputPath: options.outputPath || 'test-results/visual-report.md',
    };
  }

  async onEnd(_result: FullResult): Promise<void> {
    const config: VisualRegressionConfig = {
      baselineDir: this.options.baselineDir,
      currentDir: this.options.currentDir,
      diffDir: this.options.diffDir,
      threshold: this.options.threshold,
      updateBaselines: this.options.updateBaselines,
    };

    console.log('\nRunning visual regression comparison...');

    const results = await compareScreenshots(config);

    if (results.length === 0) {
      console.log('No screenshots to compare');
      return;
    }

    const report = generateVisualReport(results);

    fs.mkdirSync(path.dirname(this.options.outputPath), { recursive: true });
    fs.writeFileSync(this.options.outputPath, report);

    const passed = results.filter(r => r.status === 'passed').length;
    const failed = results.filter(r => r.status === 'failed').length;
    const newItems = results.filter(r => r.status === 'new').length;

    console.log(`Visual regression report: ${this.options.outputPath}`);
    console.log(`  Passed: ${passed}`);
    console.log(`  Failed: ${failed}`);
    console.log(`  New: ${newItems}`);

    if (failed > 0) {
      console.log('\nVisual differences detected in:');
      results
        .filter(r => r.status === 'failed')
        .forEach(r => {
          console.log(`  - ${r.name} (${r.diffPercent.toFixed(2)}% diff)`);
        });
    }
  }
}

export default VisualReporter;
