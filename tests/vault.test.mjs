// vault 래퍼가 허용 명령만 실행하고 위험한 경로·명령을 막는지 확인한다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ALLOWED_COMMANDS,
  UsageError,
  buildObsidianArgs,
  assertSafeVaultPath,
} from '../scripts/vault.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const vaultBin = path.join(repoRoot, 'scripts/vault.mjs');

test('vault는 허용 명령만 obsidian 인자로 바꾼다', () => {
  const root = '/Users/example/eddysong-vault';
  assert.deepEqual(buildObsidianArgs(['search', 'deep module'], root), ['search', 'query=deep module']);
  assert.deepEqual(buildObsidianArgs(['read', 'blog/content/a.md'], root), ['read', 'path=blog/content/a.md']);
  assert.deepEqual(buildObsidianArgs(['read', 'deep-module'], root), ['read', 'file=deep-module']);
  assert.deepEqual(buildObsidianArgs(['unresolved'], root), ['unresolved']);
  assert.deepEqual(buildObsidianArgs(['create', 'drafts/new.md', '--template', 'post'], root), [
    'create',
    'name=drafts/new.md',
    'template=post',
  ]);
  assert.deepEqual(buildObsidianArgs(['move', 'drafts/a.md', 'drafts/b.md'], root), [
    'move',
    'path=drafts/a.md',
    'to=drafts/b.md',
  ]);
  assert.ok(ALLOWED_COMMANDS.search);
});

test('vault는 허용 목록에 없는 명령을 거부한다', () => {
  for (const argv of [['eval', '1+1'], ['devtools'], ['plugin:enable', 'x'], ['delete', 'a.md'], []]) {
    assert.throws(() => buildObsidianArgs(argv, '/tmp/vault'), UsageError, `${argv.join(' ')}는 거부해야 한다`);
  }
  const r = spawnSync(process.execPath, [vaultBin, 'eval', '1+1'], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /허용되지 않는 명령/);
  assert.match(r.stderr, /npm run vault -- search/);
});

test('vault는 vault 밖과 보호된 경로에 쓰거나 옮기지 않는다', () => {
  const root = '/tmp/vault-test';
  for (const bad of ['../outside.md', '/etc/passwd', '.obsidian/app.json', 'blog/src/x.md', 'blog/.git/config']) {
    assert.throws(() => assertSafeVaultPath(bad, '대상', root), UsageError, `${bad}는 거부해야 한다`);
  }
  assert.doesNotThrow(() => assertSafeVaultPath('drafts/a.md', '대상', root));
  assert.doesNotThrow(() => assertSafeVaultPath('blog/content/posts/a/index.kr.md', '대상', root));
  assert.throws(() => buildObsidianArgs(['move', 'drafts/a.md', '../out.md'], root), UsageError);
  assert.throws(() => buildObsidianArgs(['create', 'blog/.git/x', '--template', 'post'], root), UsageError);
  assert.throws(() => buildObsidianArgs(['create', 'drafts/a.md'], root), UsageError);
  assert.throws(() => buildObsidianArgs(['read', '../outside.md'], root), UsageError);
});
