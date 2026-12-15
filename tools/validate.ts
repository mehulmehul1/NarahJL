#!/usr/bin/env tsx
import path from 'node:path';
import { validateProjectOnDisk } from '../src/validator/validateProject';

function parseArgs(): { projectDir: string; json: boolean } {
  const args = process.argv.slice(2);
  let projectDir = 'public/projects/narah-justice-lady';
  let json = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--project' && args[i + 1]) {
      projectDir = args[++i];
    } else if (args[i] === '--json') {
      json = true;
    }
  }
  return { projectDir, json };
}

async function main(): Promise<void> {
  const { projectDir, json } = parseArgs();
  const report = await validateProjectOnDisk(path.resolve(projectDir));

  if (json) {
    console.log(JSON.stringify(report, null, 2));
    process.exit(report.passed ? 0 : 1);
  }

  console.log(
    `\n[NARAH VALIDATOR] Project: ${report.projectId} (${report.rulesCatalogCount} rules active)`,
  );
  console.log(
    `  Checked files: ${report.checkedFiles.length} | Assets inspected: ${report.checkedAssets} | Corridor frames audited: ${report.corridorFramesAudited}`,
  );

  if (report.diagnostics.length === 0) {
    console.log('  PASS — 0 errors, 0 warnings.\n');
    process.exit(0);
  }

  for (const d of report.diagnostics) {
    const tag = d.severity === 'error' ? 'ERROR' : 'WARN ';
    const loc = [d.file, d.entityId ? `#${d.entityId}` : '', d.jsonPointer ?? '']
      .filter(Boolean)
      .join(' ');
    console.log(`  [${tag}] ${d.code} (${loc}): ${d.message}`);
    console.log(`          Hint: ${d.fixHint}`);
  }

  console.log(
    `\n  Summary: ${report.errorCount} error(s), ${report.warningCount} warning(s) -> ${report.passed ? 'PASS' : 'FAIL'}\n`,
  );
  process.exit(report.passed ? 0 : 1);
}

main().catch((err) => {
  console.error('[NARAH VALIDATOR] Fatal error:', err);
  process.exit(2);
});
