import type { Reporter, TestCase, TestResult, FullResult } from '@playwright/test/reporter';
import * as fs from 'fs';
import * as path from 'path';
import { generateClaudePrompt, TestResult as ClaudeTestResult } from '../utils/claude-analyzer';

export interface ClaudeReporterOptions {
  outputPath?: string;
  projectContext?: string;
  enabled?: boolean;
}

export class ClaudeReporter implements Reporter {
  private results: ClaudeTestResult[] = [];
  private options: ClaudeReporterOptions;

  constructor(options: ClaudeReporterOptions = {}) {
    this.options = {
      outputPath: options.outputPath || 'test-results/claude-analysis-prompt.md',
      projectContext: options.projectContext || '',
      enabled: options.enabled !== false,
    };
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    if (!this.options.enabled) return;

    this.results.push({
      name: test.title,
      status: result.status as ClaudeTestResult['status'],
      duration: result.duration,
      error: result.error?.message,
      file: test.location.file,
    });
  }

  onEnd(result: FullResult): void {
    if (!this.options.enabled) return;

    const failures = this.results.filter(r => r.status === 'failed');

    // Only generate prompt if there are failures
    if (failures.length === 0) {
      console.log('All tests passed - no Claude analysis needed');
      return;
    }

    const analysis = generateClaudePrompt({
      testResults: this.results,
      projectContext: this.options.projectContext,
    });

    const outputPath = this.options.outputPath!;
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, analysis.prompt);

    console.log(`\nClaude analysis prompt generated: ${outputPath}`);
    console.log(`  Total: ${analysis.summary.total}`);
    console.log(`  Passed: ${analysis.summary.passed}`);
    console.log(`  Failed: ${analysis.summary.failed}`);
  }
}

export default ClaudeReporter;
