// Kaizen K1: agent docs must keep the hard rules and point only to files that exist.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(resolve(root, p), 'utf8');

const REQUIRED = {
  'AGENTS.md': [
    'git add -A', 'Finished = committed', 'force-push', 'python -I', 'SOURCES.md',
    'personal info', '.drawing-skill/', 'Vietnamese', 'git rebase origin/dev',
    'agents-hub/inbox', 'KAIZEN.md', 'docs/NEXT_RELEASE.md', 'docs/DESIGN_FORMULA.md',
    'docs/agents/<you>.md', 'Never restart the dev server',
  ],
  'CLAUDE.md': ['@AGENTS.md', '@KAIZEN.md', 'Vietnamese', 'call_agent'],
  'GEMINI.md': ['AGENTS.md', 'KAIZEN.md'],
  'docs/agents/LEAD.md': ['Co-Authored-By', 'SCHEMA_VERSION', 'PROTOCOL_VERSION', 'deploy/current.txt', 'docs/RELEASE.md'],
  'KAIZEN.md': ['Seen twice'],
};

for (const [file, needles] of Object.entries(REQUIRED)) {
  test(`${file} keeps required rules`, () => {
    const text = read(file);
    const missing = needles.filter((n) => !text.includes(n));
    assert.deepEqual(missing, [], `${file} lost: ${missing.join(', ')}`);
  });
}

// Every `backticked/path.ext` or `dir/` in agent docs must exist (placeholders with < * X are skipped).
const DOCS = ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md', 'KAIZEN.md', 'docs/agents/LEAD.md', 'docs/agents/ROLES.md', 'docs/DESIGN_FORMULA.md'];
const ROOTS = ['src', 'docs', 'tests', 'tools', 'assets', 'design', 'scripts', 'content', 'deploy'];
const PATHISH = /^(\.\.\/)?[\w.\-]+(\/[\w.\-]*)*\.(md|mjs|js|json|css|html|sh|py|txt)$|^(\.\.\/)?[\w.\-]+\/([\w.\-]+\/)*$/;

test('agent docs reference only existing paths', () => {
  const broken = [];
  for (const doc of DOCS) {
    if (!existsSync(resolve(root, doc))) { broken.push(`${doc} (missing doc)`); continue; }
    for (const [, ref] of read(doc).matchAll(/`([^`\s]+)`/g)) {
      if (/[<>*X]|^\.\/|^https?:/.test(ref) || !PATHISH.test(ref)) continue;
      if (/^C:/.test(ref) || !ref.includes('/') || !ROOTS.includes(ref.split('/')[0])) continue;
      if (!existsSync(resolve(root, ref))) broken.push(`${doc}: ${ref}`);
    }
  }
  assert.deepEqual(broken, []);
});
