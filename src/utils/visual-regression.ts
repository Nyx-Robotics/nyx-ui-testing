import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import * as fs from 'fs';
import * as path from 'path';

export interface VisualComparisonResult {
  name: string;
  status: 'passed' | 'failed' | 'new';
  diffPixels: number;
  diffPercent: number;
  baselinePath: string;
  currentPath: string;
  diffPath?: string;
}

export interface VisualRegressionConfig {
  baselineDir: string;
  currentDir: string;
  diffDir: string;
  threshold: number;
  updateBaselines?: boolean;
}

export async function compareScreenshots(
  config: VisualRegressionConfig
): Promise<VisualComparisonResult[]> {
  const results: VisualComparisonResult[] = [];

  if (!fs.existsSync(config.currentDir)) {
    console.log('No screenshots to compare');
    return results;
  }

  const screenshots = fs.readdirSync(config.currentDir).filter(f => f.endsWith('.png'));

  // Ensure directories exist
  fs.mkdirSync(config.baselineDir, { recursive: true });
  fs.mkdirSync(config.diffDir, { recursive: true });

  for (const screenshot of screenshots) {
    const result = await compareImage(screenshot, config);
    results.push(result);
  }

  return results;
}

async function compareImage(
  filename: string,
  config: VisualRegressionConfig
): Promise<VisualComparisonResult> {
  const currentPath = path.join(config.currentDir, filename);
  const baselinePath = path.join(config.baselineDir, filename);
  const diffPath = path.join(config.diffDir, `diff-${filename}`);

  const currentImg = PNG.sync.read(fs.readFileSync(currentPath));

  // New baseline
  if (!fs.existsSync(baselinePath)) {
    if (config.updateBaselines) {
      fs.copyFileSync(currentPath, baselinePath);
    }
    return {
      name: filename,
      status: 'new',
      diffPixels: 0,
      diffPercent: 0,
      baselinePath,
      currentPath,
    };
  }

  const baselineImg = PNG.sync.read(fs.readFileSync(baselinePath));

  // Size mismatch
  if (currentImg.width !== baselineImg.width || currentImg.height !== baselineImg.height) {
    if (config.updateBaselines) {
      fs.copyFileSync(currentPath, baselinePath);
    }
    return {
      name: filename,
      status: 'failed',
      diffPixels: -1,
      diffPercent: 100,
      baselinePath,
      currentPath,
    };
  }

  const { width, height } = currentImg;
  const diff = new PNG({ width, height });

  const diffPixels = pixelmatch(
    baselineImg.data,
    currentImg.data,
    diff.data,
    width,
    height,
    { threshold: 0.1 }
  );

  const diffPercent = (diffPixels / (width * height)) * 100;
  const passed = diffPercent <= config.threshold * 100;

  if (!passed) {
    fs.writeFileSync(diffPath, PNG.sync.write(diff));
  }

  if (config.updateBaselines && !passed) {
    fs.copyFileSync(currentPath, baselinePath);
  }

  return {
    name: filename,
    status: passed ? 'passed' : 'failed',
    diffPixels,
    diffPercent,
    baselinePath,
    currentPath,
    diffPath: passed ? undefined : diffPath,
  };
}

export function generateVisualReport(results: VisualComparisonResult[]): string {
  const passed = results.filter(r => r.status === 'passed').length;
  const failed = results.filter(r => r.status === 'failed').length;
  const newItems = results.filter(r => r.status === 'new').length;

  let report = `# Visual Regression Report\n\n`;
  report += `**Passed:** ${passed} | **Failed:** ${failed} | **New:** ${newItems}\n\n`;

  if (failed > 0) {
    report += `## Failed\n\n`;
    results.filter(r => r.status === 'failed').forEach(r => {
      report += `- [x] ${r.name} (${r.diffPercent.toFixed(2)}% diff)\n`;
      if (r.diffPath) {
        report += `  - Diff: ${r.diffPath}\n`;
      }
    });
    report += '\n';
  }

  if (newItems > 0) {
    report += `## New Baselines\n\n`;
    results.filter(r => r.status === 'new').forEach(r => {
      report += `- [NEW] ${r.name}\n`;
    });
    report += '\n';
  }

  if (passed > 0) {
    report += `## Passed\n\n`;
    results.filter(r => r.status === 'passed').forEach(r => {
      report += `- [OK] ${r.name}\n`;
    });
  }

  return report;
}
