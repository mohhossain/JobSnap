import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse as parseToml } from '@iarna/toml';
import { parseDocument } from 'yaml';

// Parse maintained config formats and enforce essential Phase 0 invariants.
// This complements actionlint; it does not claim to execute GitHub Actions or Docker.
const database = parseToml(readFileSync('supabase/config.toml', 'utf8'));
assert.equal(database.project_id, 'jobsnap-local');
assert.ok(database.api && typeof database.api === 'object');

for (const file of ['pnpm-workspace.yaml', '.github/workflows/ci.yml', '.github/dependabot.yml']) {
  const document = parseDocument(readFileSync(file, 'utf8'), { uniqueKeys: true });
  assert.equal(document.errors.length, 0, `${file}: invalid YAML`);
}

for (const file of ['apps/mobile/.env.example', 'apps/web/.env.example']) {
  const activeLines = readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line && !line.startsWith('#'));
  assert.ok(
    activeLines.every((line) => /^(EXPO_PUBLIC|NEXT_PUBLIC)_APP_ENV=development$/.test(line)),
    `${file}: only the development environment should be enabled in templates`,
  );
}

console.log('Workspace/CI YAML, Supabase TOML, and credential-free templates are valid.');
