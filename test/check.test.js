'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const check = require('../check.js');

const PATTERNS = 'docs/*\n*.md\nLICENSE\n.tf/*\n.github/*\n';

async function run({ title, files, patterns = PATTERNS, payload }) {
  const result = { failed: null, info: [] };
  const core = {
    info: (message) => result.info.push(message),
    setFailed: (message) => {
      result.failed = message;
    },
  };
  const github = {
    rest: { pulls: { listFiles: Symbol('listFiles') } },
    paginate: async () => files.map((filename) => ({ filename })),
  };
  const context = {
    repo: { owner: 'chaotic-ground', repo: 'example' },
    payload: payload ?? { pull_request: { number: 1, title } },
  };
  await check({ github, context, core, patterns });
  return result;
}

test('skips types other than feat and fix', async () => {
  const { failed } = await run({ title: 'docs: update', files: ['README.md'] });
  assert.equal(failed, null);
});

test('fails feat that only touches repository files', async () => {
  const { failed } = await run({
    title: 'feat: docs',
    files: ['docs/index.md', 'README.md', 'sub/dir/README.md', 'LICENSE', '.tf/main.tf'],
  });
  assert.match(failed, /cannot be 'feat'/);
});

test('reads the type the way conventional commits write it', async () => {
  const { failed } = await run({ title: 'Fix(ci)!: workflow', files: ['.github/workflows/ci.yml'] });
  assert.match(failed, /cannot be 'fix'/);
});

test('passes when one file is the program', async () => {
  const { failed } = await run({ title: 'feat: thing', files: ['README.md', 'src/main.js'] });
  assert.equal(failed, null);
});

test('passes when no files changed', async () => {
  const { failed } = await run({ title: 'feat: nothing', files: [] });
  assert.equal(failed, null);
});

test('skips events without a pull request', async () => {
  const { failed } = await run({ payload: {}, files: [] });
  assert.equal(failed, null);
});

test('fails on empty paths', async () => {
  const { failed } = await run({ title: 'feat: x', files: ['a'], patterns: '\n  \n' });
  assert.match(failed, /paths input is empty/);
});

test('patterns match the whole path, like a shell case', () => {
  const re = check.toRegExp('LICENSE');
  assert.ok(re.test('LICENSE'));
  assert.ok(!re.test('docs/LICENSE'));
  assert.ok(check.toRegExp('*.md').test('a/b/c.md'));
  assert.ok(!check.toRegExp('*.md').test('a.mdx'));
  assert.ok(check.toRegExp('file?.txt').test('file1.txt'));
  assert.ok(!check.toRegExp('a+b').test('aab'));
});
