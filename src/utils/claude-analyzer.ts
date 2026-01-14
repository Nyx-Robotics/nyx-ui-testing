import * as fs from 'fs';
import * as path from 'path';

export interface TestResult {
  name: string;
  status: 'passed' | 'failed' | 'skipped' | 'timedOut';
  duration: number;
  error?: string;
  file?: string;
}

export interface AnalysisInput {
  testResults: TestResult[];
  visualResults?: VisualResult[];
  screenshots?: string[];
  projectContext?: string;
}

export interface VisualResult {
  name: string;
  status: string;
  diffPercent?: number;
  diffPath?: string;
}

export interface ClaudeAnalysisPrompt {
  timestamp: string;
  summary: {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
  };
  failures: TestResult[];
  visualFailures: VisualResult[];
  screenshotPaths: string[];
  prompt: string;
}

export function parsePlaywrightResults(resultsPath: string): TestResult[] {
  if (!fs.existsSync(resultsPath)) {
    return [];
  }

  const results = JSON.parse(fs.readFileSync(resultsPath, 'utf-8'));
  const tests: TestResult[] = [];

  interface Suite {
    title: string;
    file?: string;
    specs?: Spec[];
    suites?: Suite[];
  }

  interface Spec {
    title: string;
    tests?: Test[];
  }

  interface Test {
    results?: Result[];
  }

  interface Result {
    status: 'passed' | 'failed' | 'skipped' | 'timedOut';
    duration: number;
    error?: { message: string };
  }

  function extractTests(suite: Suite) {
    if (suite.specs) {
      for (const spec of suite.specs) {
        for (const test of spec.tests || []) {
          for (const result of test.results || []) {
            tests.push({
              name: `${suite.title} > ${spec.title}`,
              status: result.status,
              duration: result.duration,
              error: result.error?.message,
              file: suite.file,
            });
          }
        }
      }
    }
    if (suite.suites) {
      for (const child of suite.suites) {
        extractTests(child);
      }
    }
  }

  for (const suite of results.suites || []) {
    extractTests(suite);
  }

  return tests;
}

export function generateClaudePrompt(input: AnalysisInput): ClaudeAnalysisPrompt {
  const { testResults, visualResults = [], screenshots = [], projectContext = '' } = input;

  const passed = testResults.filter(t => t.status === 'passed').length;
  const failed = testResults.filter(t => t.status === 'failed').length;
  const skipped = testResults.filter(t => t.status === 'skipped').length;

  const failures = testResults.filter(t => t.status === 'failed');
  const visualFailures = visualResults.filter(v => v.status === 'failed');

  let prompt = `# UI Test Analysis Required\n\n`;

  if (projectContext) {
    prompt += `## Project Context\n${projectContext}\n\n`;
  }

  prompt += `## Test Summary\n`;
  prompt += `- **Total:** ${testResults.length}\n`;
  prompt += `- **Passed:** ${passed}\n`;
  prompt += `- **Failed:** ${failed}\n`;
  prompt += `- **Skipped:** ${skipped}\n\n`;

  if (failures.length > 0) {
    prompt += `## Test Failures\n\n`;
    for (const failure of failures) {
      prompt += `### ${failure.name}\n`;
      prompt += `- **File:** ${failure.file || 'unknown'}\n`;
      prompt += `- **Duration:** ${failure.duration}ms\n`;
      if (failure.error) {
        prompt += `- **Error:**\n\`\`\`\n${failure.error}\n\`\`\`\n`;
      }
      prompt += '\n';
    }
  }

  if (visualFailures.length > 0) {
    prompt += `## Visual Regression Failures\n\n`;
    for (const vf of visualFailures) {
      prompt += `- **${vf.name}:** ${vf.diffPercent?.toFixed(2)}% difference\n`;
      if (vf.diffPath) {
        prompt += `  - Diff image: ${vf.diffPath}\n`;
      }
    }
    prompt += '\n';
  }

  if (screenshots.length > 0) {
    prompt += `## Screenshots Captured\n\n`;
    for (const ss of screenshots) {
      prompt += `- ${ss}\n`;
    }
    prompt += '\n';
  }

  prompt += `## Instructions\n\n`;
  prompt += `Analyze the test failures above and provide fixes.\n\n`;
  prompt += `**IMPORTANT:** Do NOT modify tests to match broken code. Fix the application code to pass the tests.\n\n`;
  prompt += `For each failure:\n`;
  prompt += `1. Identify the root cause\n`;
  prompt += `2. Provide the specific code fix\n`;
  prompt += `3. Explain why the fix resolves the issue\n`;

  return {
    timestamp: new Date().toISOString(),
    summary: {
      total: testResults.length,
      passed,
      failed,
      skipped,
    },
    failures,
    visualFailures,
    screenshotPaths: screenshots,
    prompt,
  };
}

export function writeAnalysisPrompt(output: ClaudeAnalysisPrompt, outputPath: string): void {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, output.prompt);
  console.log(`Claude analysis prompt written to: ${outputPath}`);
}
