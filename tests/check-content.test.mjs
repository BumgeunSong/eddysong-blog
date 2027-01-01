// content/ 사전 검사가 규칙별 위반을 잡고 실제 content/를 건드리지 않는지 확인한다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkContent, checkMarkdown, stripCode } from '../scripts/check-content.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checkContentBin = path.join(repoRoot, 'scripts/check-content.mjs');

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'blog-check-'));
}

function write(root, relative, text) {
  const file = path.join(root, relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  return file;
}

const post = (body) =>
  `---\ntitle: "제목"\ndescription: "요약 문장입니다."\ndate: 2026-01-01\nlang: kr\nslug: "x"\ntranslationKey: "x"\n---\n\n${body}\n`;

test('위키링크는 일반 본문에서 실패하고 코드 블록에서는 통과한다', () => {
  const withLink = checkMarkdown('/tmp/a.md', post('[[다른 글]] 참고'));
  assert.equal(withLink.length, 1);
  assert.match(withLink[0].message, /위키링크/);

  const embedded = checkMarkdown('/tmp/a.md', post('![[image.png]]'));
  assert.equal(embedded.length, 1);

  const inCode = checkMarkdown('/tmp/a.md', post('```md\n[[다른 글]]\n```\n\n본문.'));
  assert.equal(inCode.length, 0);

  assert.match(stripCode('```\n[[x]]\n```\n`[[y]]`').join('\n'), /^\s*$/);
});

test('이미지 파일이 없으면 실패한다', () => {
  const dir = tempDir();
  try {
    write(dir, 'posts/a/img-1.png', 'x');
    const ok = checkMarkdown(path.join(dir, 'posts/a/index.kr.md'), post('![차트 설명](./img-1.png)'));
    assert.equal(ok.length, 0);

    const missing = checkMarkdown(path.join(dir, 'posts/a/index.kr.md'), post('![차트 설명](./missing.png)'));
    assert.equal(missing.length, 1);
    assert.match(missing[0].message, /이미지 파일이 없다/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('이미지 alt가 비었거나 자리표시면 실패한다', () => {
  const dir = tempDir();
  try {
    write(dir, 'posts/a/img.png', 'x');
    const file = path.join(dir, 'posts/a/index.kr.md');
    for (const alt of ['', '본문 이미지', '본문 이미지 1', 'image', 'Untitled']) {
      const violations = checkMarkdown(file, post(`![${alt}](./img.png)`));
      assert.equal(violations.length, 1, `alt="${alt}"는 실패해야 한다`);
      assert.match(violations[0].message, /alt/);
    }
    const described = checkMarkdown(file, post('![설정 화면의 저장 버튼](./img.png)'));
    assert.equal(described.length, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('description이 비었거나 본문 첫 문장과 같으면 실패한다', () => {
  assert.equal(checkMarkdown('/tmp/a.md', post('첫 문장이다.')).length, 0);

  const emptyDescription = post('본문.').replace('description: "요약 문장입니다."', 'description: ""');
  const emptyViolations = checkMarkdown('/tmp/a.md', emptyDescription);
  assert.equal(emptyViolations.length, 1);
  assert.match(emptyViolations[0].message, /description이 비었다/);

  const aboutPage = '/tmp/content/pages/about.kr.md';
  assert.equal(checkMarkdown(aboutPage, emptyDescription).length, 0);

  const same = post('AI가 코드를 짠다. 그리고 검증한다.').replace(
    'description: "요약 문장입니다."',
    'description: "AI가 코드를 짠다"',
  );
  const sameViolations = checkMarkdown('/tmp/a.md', same);
  assert.equal(sameViolations.length, 1);
  assert.match(sameViolations[0].message, /첫 문장과 같다/);

  const headingThenSame = post('## 제목\n\n"AI가 코드를 짠다." 이렇게 시작한다.').replace(
    'description: "요약 문장입니다."',
    'description: "AI가 코드를 짠다."',
  );
  assert.equal(checkMarkdown('/tmp/a.md', headingThenSame).length, 1);
});

test('CLI는 위반이 있으면 1, --report면 0으로 끝난다', () => {
  const dir = tempDir();
  try {
    write(dir, 'content/posts/a/index.kr.md', post('[[링크]]'));
    const normal = spawnSync(process.execPath, [checkContentBin, '--root', dir], { encoding: 'utf8' });
    assert.equal(normal.status, 1);
    assert.match(normal.stdout, /위키링크/);
    assert.match(normal.stdout, /content\/posts\/a\/index\.kr\.md/);

    const report = spawnSync(process.execPath, [checkContentBin, '--root', dir, '--report'], { encoding: 'utf8' });
    assert.equal(report.status, 0);
    assert.match(report.stdout, /위키링크/);

    fs.rmSync(path.join(dir, 'content/posts/a'), { recursive: true, force: true });
    write(dir, 'content/posts/b/index.kr.md', post('본문만 있다.'));
    const pass = spawnSync(process.execPath, [checkContentBin, '--root', dir], { encoding: 'utf8' });
    assert.equal(pass.status, 0);
    assert.match(pass.stdout, /통과/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('checkContent는 content/ 아래 md만 검사한다', () => {
  const dir = tempDir();
  try {
    write(dir, 'content/posts/a/index.kr.md', post('![본문 이미지](./missing.png)'));
    write(dir, 'content/README.md', '설명 `![설명](./image.png)`\n');
    const violations = checkContent(path.join(dir, 'content'));
    assert.ok(violations.some((v) => v.message.includes('alt가 자리표시다')));
    assert.ok(violations.some((v) => v.message.includes('이미지 파일이 없다')));
    assert.ok(!violations.some((v) => v.file.endsWith('README.md')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
