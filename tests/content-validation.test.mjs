// 글 frontmatter 검증이 빌드를 실제로 막는지 확인한다.
// 레포의 content/를 건드리지 않도록 임시 디렉터리에 프로젝트를 복사해 빌드한다.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const repoRoot = process.cwd();
let workDir;
let postsDir;
let astroBin;

function linkNodeModules(target) {
  fs.mkdirSync(target, { recursive: true });
  for (const name of fs.readdirSync(path.join(repoRoot, 'node_modules'))) {
    if (name === '.astro' || name === '.vite' || name === '.cache') continue;
    fs.symlinkSync(path.join(repoRoot, 'node_modules', name), path.join(target, name));
  }
}

before(() => {
  workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-test-'));
  for (const name of ['src', 'content', 'public', 'assets']) {
    fs.cpSync(path.join(repoRoot, name), path.join(workDir, name), { recursive: true });
  }
  const topFiles = [
    'package.json',
    'tsconfig.json',
    ...fs.readdirSync(repoRoot).filter((name) => name.startsWith('astro.config.')),
  ];
  for (const name of topFiles) {
    fs.copyFileSync(path.join(repoRoot, name), path.join(workDir, name));
  }
  linkNodeModules(path.join(workDir, 'node_modules'));
  postsDir = path.join(workDir, 'content/posts');
  astroBin = path.join(workDir, 'node_modules/.bin/astro');
});

after(() => {
  if (workDir) fs.rmSync(workDir, { recursive: true, force: true });
});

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

function removeFile(file) {
  fs.rmSync(file, { force: true });
  let dir = path.dirname(file);
  while (dir !== postsDir && fs.existsSync(dir) && fs.readdirSync(dir).length === 0) {
    fs.rmdirSync(dir);
    dir = path.dirname(dir);
  }
}

function build(files) {
  const targets = Object.entries(files).map(([file, content]) => {
    const target = path.join(postsDir, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
    return target;
  });
  const out = path.join(workDir, 'out');
  fs.rmSync(out, { recursive: true, force: true });
  fs.rmSync(path.join(workDir, 'node_modules/.astro'), { recursive: true, force: true });
  try {
    const r = spawnSync(astroBin, ['build', '--outDir', out], {
      cwd: workDir,
      encoding: 'utf8',
      env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
    });
    return { ...r, out, text: r.stdout + r.stderr };
  } finally {
    for (const target of targets) removeFile(target);
  }
}

test('title이 없으면 빌드가 실패한다', () => {
  const r = build({ 'zz-temp-test/index.en.md': fm({ ...base, title: undefined }) });
  assert.notEqual(r.status, 0);
  assert.match(r.text, /title/);
});

test('알 수 없는 frontmatter 필드는 빌드가 실패한다', () => {
  const r = build({ 'zz-temp-test/index.en.md': fm({ ...base, unknownField: 'x' }) });
  assert.notEqual(r.status, 0);
});

test('lang이 지원 언어가 아니면 빌드가 실패한다', () => {
  const r = build({ 'zz-temp-test/index.en.md': fm({ ...base, lang: 'jp' }) });
  assert.notEqual(r.status, 0);
});

test('없는 시리즈를 가리키면 빌드가 실패한다', () => {
  const r = build({ 'zz-temp-test/index.en.md': fm({ ...base, series: 'no-such-series' }) });
  assert.notEqual(r.status, 0);
});

test('파일 위치와 lang이 다르면 빌드가 실패한다', () => {
  const r = build({ 'zz-temp-test/index.en.md': fm({ ...base, lang: 'kr' }) });
  assert.notEqual(r.status, 0);
  assert.match(r.text, /파일 위치/);
});

test('폴더 이름과 slug가 다르면 빌드가 실패한다', () => {
  const r = build({ 'zz-wrong-folder/index.en.md': fm(base) });
  assert.notEqual(r.status, 0);
  assert.match(r.text, /파일 위치/);
});

test('예약 슬러그는 빌드가 실패한다', () => {
  const r = build({ 'feed/index.en.md': fm({ ...base, slug: 'feed', translationKey: 'zz-feed' }) });
  assert.notEqual(r.status, 0);
});

test('같은 언어에 translationKey가 겹치면 빌드가 실패한다', () => {
  const r = build({
    'zz-temp-test-a/index.en.md': fm({ ...base, slug: 'zz-temp-test-a', translationKey: 'zz-temp-shared' }),
    'zz-temp-test-b/index.en.md': fm({ ...base, slug: 'zz-temp-test-b', translationKey: 'zz-temp-shared' }),
  });
  assert.notEqual(r.status, 0);
  assert.match(r.text, /translationKey 중복/);
});

test('번역 짝이 다른 시리즈에 속하면 빌드가 실패한다', () => {
  const r = build({
    'zz-temp-test/index.en.md': fm({ ...base, translationKey: 'deep-module', series: 'ai-verification' }),
  });
  assert.notEqual(r.status, 0);
  assert.match(r.text, /서로 다른 시리즈/);
});

test('시리즈에 해당 언어 글이 있는데 문구가 없으면 빌드가 실패한다', () => {
  const seriesFile = path.join(workDir, 'content/series/zz-series-test.yml');
  fs.writeFileSync(seriesFile, 'slug: zz-series-test\nkr:\n  title: "임시 시리즈"\n  description: "임시 설명"\n');
  try {
    const r = build({
      'zz-temp-test/index.en.md': fm({ ...base, translationKey: 'zz-series-test', series: 'zz-series-test' }),
    });
    assert.notEqual(r.status, 0);
    assert.match(r.text, /en 문구가 없다/);
  } finally {
    fs.rmSync(seriesFile, { force: true });
  }
});

test('글의 이미지 상대 경로가 깨지면 빌드가 실패한다', () => {
  const post = fm(base).replace('Body.', '![없는 이미지](./missing.png)');
  const r = build({ 'zz-temp-test/index.en.md': post });
  assert.notEqual(r.status, 0);
  assert.match(r.text, /missing\.png/);
});

test('draft 글은 페이지, RSS, sitemap에 나가지 않는다', () => {
  const r = build({ 'zz-temp-test/index.en.md': fm({ ...base, draft: true }) });
  assert.equal(r.status, 0, r.text);
  assert.ok(!fs.existsSync(path.join(r.out, 'en/zz-temp-test')));
  assert.ok(!fs.existsSync(path.join(r.out, 'og/posts/en/zz-temp-test.png')));
  assert.ok(!fs.readFileSync(path.join(r.out, 'en/rss.xml'), 'utf8').includes('zz-temp-test'));
  assert.ok(!fs.readFileSync(path.join(r.out, 'sitemap-0.xml'), 'utf8').includes('zz-temp-test'));
});

test('getCollection("posts")를 직접 불러도 draft는 나오지 않는다', () => {
  const pagePath = path.join(workDir, 'src/pages/zz-direct-check.astro');
  fs.writeFileSync(
    pagePath,
    `---\nimport { getCollection } from 'astro:content';\nconst posts = await getCollection('posts');\n---\n{posts.map((p) => p.data.slug).join(',')}\n`,
  );
  try {
    const r = build({ 'zz-temp-test/index.en.md': fm({ ...base, draft: true }) });
    assert.equal(r.status, 0, r.text);
    const html = fs.readFileSync(path.join(r.out, 'zz-direct-check/index.html'), 'utf8');
    assert.ok(!html.includes('zz-temp-test'));
  } finally {
    fs.rmSync(pagePath, { force: true });
  }
});

test('정상 글은 빌드되고 RSS와 sitemap에 나간다', () => {
  const r = build({ 'zz-temp-test/index.en.md': fm(base) });
  assert.equal(r.status, 0, r.text);
  assert.ok(fs.existsSync(path.join(r.out, 'en/zz-temp-test/index.html')));
  assert.ok(fs.readFileSync(path.join(r.out, 'en/rss.xml'), 'utf8').includes('/en/zz-temp-test/'));
  assert.ok(fs.readFileSync(path.join(r.out, 'sitemap-0.xml'), 'utf8').includes('/en/zz-temp-test/'));
});

const closedSectionPaths = ['kr/feed', 'en/feed', 'kr/books', 'en/books'];
const closedSectionHrefs = ['/kr/feed/', '/en/feed/', '/kr/books/', '/en/books/'];

function htmlFiles(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...htmlFiles(full));
    else if (entry.name.endsWith('.html')) files.push(full);
  }
  return files;
}

function withOpenSections(sections, fn) {
  const configPath = path.join(workDir, 'src/site.config.ts');
  const original = fs.readFileSync(configPath, 'utf8');
  const updated = sections.reduce(
    (text, section) => text.replace(new RegExp(`${section}:\\s*false`), `${section}: true`),
    original,
  );
  assert.notEqual(updated, original, 'site.config.ts에서 섹션 플래그를 찾지 못했다');
  fs.writeFileSync(configPath, updated);
  try {
    return fn();
  } finally {
    fs.writeFileSync(configPath, original);
  }
}

test('닫힌 섹션(피드, 책)은 페이지, sitemap, 내비게이션, 홈 링크에서 빠진다', () => {
  const r = build({});
  assert.equal(r.status, 0, r.text);
  for (const pagePath of closedSectionPaths) {
    assert.ok(!fs.existsSync(path.join(r.out, pagePath)), `${pagePath} 페이지가 만들어지면 안 된다`);
  }
  const sitemap = fs.readFileSync(path.join(r.out, 'sitemap-0.xml'), 'utf8');
  for (const href of closedSectionHrefs) {
    assert.ok(!sitemap.includes(href), `sitemap에 ${href}가 남아 있다`);
  }
  for (const lang of ['kr', 'en']) {
    const home = fs.readFileSync(path.join(r.out, lang, 'index.html'), 'utf8');
    for (const href of closedSectionHrefs) {
      assert.ok(!home.includes(href), `홈(${lang})에 ${href} 링크가 남아 있다`);
    }
  }
  for (const file of htmlFiles(r.out)) {
    const html = fs.readFileSync(file, 'utf8');
    for (const href of closedSectionHrefs) {
      assert.ok(!html.includes(href), `${path.relative(r.out, file)}에 ${href} 링크가 남아 있다`);
    }
  }
});

test('섹션 플래그를 켜면 피드와 책 페이지와 링크가 다시 나타난다', () => {
  const r = withOpenSections(['feed', 'books'], () => build({}));
  assert.equal(r.status, 0, r.text);
  for (const pagePath of closedSectionPaths) {
    assert.ok(fs.existsSync(path.join(r.out, pagePath, 'index.html')), `${pagePath} 페이지가 다시 나타나야 한다`);
  }
  const sitemap = fs.readFileSync(path.join(r.out, 'sitemap-0.xml'), 'utf8');
  for (const href of closedSectionHrefs) {
    assert.ok(sitemap.includes(href), `sitemap에 ${href}가 다시 있어야 한다`);
  }
  for (const lang of ['kr', 'en']) {
    const home = fs.readFileSync(path.join(r.out, lang, 'index.html'), 'utf8');
    for (const href of closedSectionHrefs.filter((h) => h.startsWith(`/${lang}/`))) {
      assert.ok(home.includes(href), `홈(${lang})에 ${href} 링크가 다시 있어야 한다`);
    }
  }
});
