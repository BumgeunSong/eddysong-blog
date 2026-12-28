// 글 frontmatter 검증이 빌드를 실제로 막는지 확인한다.
// 임시 글을 src/content/posts/en/ 아래에 만들고 `astro build`를 돌린 뒤 반드시 지운다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = path.resolve('src/content/posts/en');
const base = {
  title: 'Temp test post',
  description: 'temporary',
  date: '2026-12-01',
  lang: 'en',
  translationKey: 'zz-temp-test',
  slug: 'zz-temp-test',
};
const fm = (o) =>
  '---\n' +
  Object.entries(o)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}: ${typeof v === 'string' ? JSON.stringify(v) : v}`)
    .join('\n') +
  '\n---\n\nBody.\n';

function build(file, content) {
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, file);
  fs.writeFileSync(target, content);
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-out-'));
  try {
    const r = spawnSync('npx', ['astro', 'build', '--outDir', out], { encoding: 'utf8' });
    return { ...r, out, text: r.stdout + r.stderr };
  } finally {
    fs.rmSync(target, { force: true });
  }
}

test('title이 없으면 빌드가 실패한다', () => {
  const r = build('zz-temp-test.md', fm({ ...base, title: undefined }));
  assert.notEqual(r.status, 0);
  assert.match(r.text, /title/);
});

test('lang이 kr|en이 아니면 빌드가 실패한다', () => {
  const r = build('zz-temp-test.md', fm({ ...base, lang: 'jp' }));
  assert.notEqual(r.status, 0);
});

test('없는 시리즈를 가리키면 빌드가 실패한다', () => {
  const r = build('zz-temp-test.md', fm({ ...base, series: 'no-such-series' }));
  assert.notEqual(r.status, 0);
});

test('파일 위치와 lang이 다르면 빌드가 실패한다', () => {
  const r = build('zz-temp-test.md', fm({ ...base, lang: 'kr' }));
  assert.notEqual(r.status, 0);
  assert.match(r.text, /파일 위치/);
});

test('예약 슬러그는 빌드가 실패한다', () => {
  const r = build('feed.md', fm({ ...base, slug: 'feed', translationKey: 'zz-feed' }));
  assert.notEqual(r.status, 0);
});

test('draft 글은 페이지, RSS, sitemap에 나가지 않는다', () => {
  const r = build('zz-temp-test.md', fm({ ...base, draft: true }));
  assert.equal(r.status, 0, r.text);
  assert.ok(!fs.existsSync(path.join(r.out, 'en/zz-temp-test')));
  assert.ok(!fs.existsSync(path.join(r.out, 'og/posts/en/zz-temp-test.png')));
  assert.ok(!fs.readFileSync(path.join(r.out, 'en/rss.xml'), 'utf8').includes('zz-temp-test'));
  assert.ok(!fs.readFileSync(path.join(r.out, 'sitemap-0.xml'), 'utf8').includes('zz-temp-test'));
});

test('정상 글은 빌드되고 RSS와 sitemap에 나간다', () => {
  const r = build('zz-temp-test.md', fm(base));
  assert.equal(r.status, 0, r.text);
  assert.ok(fs.existsSync(path.join(r.out, 'en/zz-temp-test/index.html')));
  assert.ok(fs.readFileSync(path.join(r.out, 'en/rss.xml'), 'utf8').includes('/en/zz-temp-test/'));
  assert.ok(fs.readFileSync(path.join(r.out, 'sitemap-0.xml'), 'utf8').includes('/en/zz-temp-test/'));
});
