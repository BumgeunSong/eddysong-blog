// content/ 밖 변경을 잡는 변화 범위 검사를 임시 git 저장소에서 확인한다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { changedPaths, outOfScopePaths } from '../scripts/check-scope.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checkScopeBin = path.join(repoRoot, 'scripts/check-scope.mjs');

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'blog-scope-'));
}

function write(root, relative, text) {
  const file = path.join(root, relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  return file;
}

function initRepo(dir) {
  const run = (args) => {
    const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout;
  };
  run(['init', '-q']);
  run(['config', 'user.email', 'test@example.com']);
  run(['config', 'user.name', 'Test']);
  write(dir, 'content/a.md', 'a\n');
  write(dir, 'src/b.js', 'b\n');
  run(['add', 'content/a.md', 'src/b.js']);
  run(['commit', '-q', '-m', 'init']);
  run(['update-ref', 'refs/remotes/origin/main', 'HEAD']);
  return run;
}

test('content/ 안 변경만 있으면 범위 검사를 통과한다', () => {
  const dir = tempDir();
  try {
    const run = initRepo(dir);
    write(dir, 'content/a.md', 'changed\n');
    write(dir, 'content/new.md', 'new\n');
    run(['add', 'content/a.md', 'content/new.md']);
    run(['commit', '-q', '-m', 'content edit']);
    assert.deepEqual(outOfScopePaths(changedPaths(dir)), []);

    const r = spawnSync(process.execPath, [checkScopeBin, '--root', dir], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('content/ 밖 변경이 있으면 범위 검사가 실패하고 목록을 출력한다', () => {
  const dir = tempDir();
  try {
    const run = initRepo(dir);
    write(dir, 'src/b.js', 'changed\n');
    write(dir, 'scripts/new.mjs', 'new\n');
    const r = spawnSync(process.execPath, [checkScopeBin, '--root', dir], { encoding: 'utf8' });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /src\/b\.js/);
    assert.match(r.stdout, /scripts\/new\.mjs/);

    run(['add', 'src/b.js']);
    run(['commit', '-q', '-m', 'code edit']);
    const committed = spawnSync(process.execPath, [checkScopeBin, '--root', dir], { encoding: 'utf8' });
    assert.equal(committed.status, 1);
    assert.match(committed.stdout, /src\/b\.js/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
