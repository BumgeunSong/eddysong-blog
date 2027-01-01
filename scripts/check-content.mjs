#!/usr/bin/env node
// Obsidian에서 쓴 글이 빌드 전에 지켜야 할 규칙을 검사한다.
// 규칙마다 작은 함수로 나눠 위반 목록(파일:줄 메시지)을 모은다.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PLACEHOLDER_ALT = /^(?:본문\s*이미지(?:\s*\d+)?|image(?:\s*\d+)?|untitled(?:\s*\d+)?)$/i;
const WIKILINK = /!?\[\[[^\]\n]+\]\]/g;
const IMAGE_LINK = /!\[([^\]]*)\]\(\s*(<[^>]*>|[^)\s]+)(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g;
const FENCE = /^\s{0,3}(`{3,}|~{3,})/;

/** 코드 블록과 인라인 코드를 빈칸으로 바꿔 줄 번호를 유지한다. */
export function stripCode(text) {
  const lines = text.split(/\r?\n/);
  let fenceChar = null;
  return lines.map((line) => {
    const fence = line.match(FENCE);
    if (fenceChar === null && fence) {
      fenceChar = fence[1][0];
      return '';
    }
    if (fenceChar !== null) {
      if (fence && fence[1][0] === fenceChar) fenceChar = null;
      return '';
    }
    return line.replace(/`+[^`]*`+/g, (match) => ' '.repeat(match.length));
  });
}

export function splitFrontmatter(text) {
  const lines = text.split(/\r?\n/);
  if (lines[0] !== '---') return { frontmatterLines: null, bodyStart: 0 };
  const end = lines.indexOf('---', 1);
  if (end === -1) return { frontmatterLines: null, bodyStart: 0 };
  return { frontmatterLines: lines.slice(1, end), bodyStart: end + 1 };
}

function findFrontmatterField(frontmatterLines, key) {
  if (!frontmatterLines) return null;
  const pattern = new RegExp(`^${key}:\\s*(.*)$`);
  for (let i = 0; i < frontmatterLines.length; i++) {
    const match = frontmatterLines[i].match(pattern);
    if (!match) continue;
    let value = match[1].trim();
    if (/^(".*"|'.*')$/.test(value)) value = value.slice(1, -1);
    return { value, line: i + 2 };
  }
  return null;
}

function stripInlineMarkdown(line) {
  return line
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .trim();
}

export function firstSentence(bodyLines) {
  for (const rawLine of bodyLines) {
    let line = rawLine.trim();
    if (!line || /^#{1,6}\s/.test(line)) continue;
    line = stripInlineMarkdown(line.replace(/^>\s?/, '').replace(/^[-*+]\s+/, ''));
    if (!line) continue;
    const match = line.match(/^.*?[.!?。…]["'”’]?(?=\s|$)/);
    return (match ? match[0] : line).trim();
  }
  return '';
}

function normalizeSentence(sentence) {
  return sentence
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^["'“”‘’]+/, '')
    .replace(/[.!?。…"'“”‘’]+$/u, '')
    .toLowerCase();
}

export function findWikilinks(file, lines) {
  const violations = [];
  lines.forEach((line, index) => {
    for (const match of line.matchAll(WIKILINK)) {
      violations.push({ file, line: index + 1, message: `위키링크 문법은 쓸 수 없다: ${match[0]}` });
    }
  });
  return violations;
}

function isRemoteUrl(url) {
  return /^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('//');
}

export function findImageProblems(file, lines) {
  const violations = [];
  lines.forEach((line, index) => {
    for (const match of line.matchAll(IMAGE_LINK)) {
      const alt = match[1].trim();
      const rawUrl = match[2].replace(/^<|>$/g, '');
      if (!alt) {
        violations.push({ file, line: index + 1, message: `이미지 alt가 비었다: ${rawUrl}` });
      } else if (PLACEHOLDER_ALT.test(alt)) {
        violations.push({ file, line: index + 1, message: `이미지 alt가 자리표시다: "${alt}" (${rawUrl})` });
      }
      if (isRemoteUrl(rawUrl)) continue;
      const localPath = path.resolve(path.dirname(file), decodeURIComponent(rawUrl));
      if (!fs.existsSync(localPath)) {
        violations.push({ file, line: index + 1, message: `이미지 파일이 없다: ${rawUrl}` });
      }
    }
  });
  return violations;
}

// 소개 페이지는 description을 비우면 홈 설명으로 돌아간다(content/README.md).
function allowsEmptyDescription(file) {
  return /(?:^|[\\/])pages[\\/]about\.(?:kr|en)\.md$/.test(file);
}

export function findDescriptionProblems(file, text, foldedLines) {
  const { frontmatterLines, bodyStart } = splitFrontmatter(text);
  const description = findFrontmatterField(frontmatterLines, 'description');
  if (!description) return [];
  const violations = [];
  if (!description.value.trim()) {
    if (!allowsEmptyDescription(file)) {
      violations.push({ file, line: description.line, message: 'frontmatter description이 비었다' });
    }
    return violations;
  }
  const sentence = firstSentence(foldedLines.slice(bodyStart));
  if (sentence && normalizeSentence(description.value) === normalizeSentence(sentence)) {
    violations.push({ file, line: description.line, message: 'description이 본문 첫 문장과 같다. 요약을 새로 쓴다' });
  }
  return violations;
}

export function checkMarkdown(file, text) {
  const foldedLines = stripCode(text);
  return [
    ...findWikilinks(file, foldedLines),
    ...findImageProblems(file, foldedLines),
    ...findDescriptionProblems(file, text, foldedLines),
  ];
}

function listMarkdownFiles(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...listMarkdownFiles(full));
    else if (entry.name.endsWith('.md')) files.push(full);
  }
  return files.sort();
}

export function checkContent(contentDir) {
  const violations = [];
  for (const file of listMarkdownFiles(contentDir)) {
    const text = fs.readFileSync(file, 'utf8');
    violations.push(...checkMarkdown(file, text));
  }
  return violations;
}

function displayPath(file) {
  const relative = path.relative(process.cwd(), file);
  return relative.startsWith('..') ? file : relative;
}

function parseCli(argv) {
  const options = { root: process.cwd(), report: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--report') options.report = true;
    else if (argv[i] === '--root' && argv[i + 1]) options.root = path.resolve(argv[++i]);
    else if (argv[i] === '--help' || argv[i] === '-h') options.help = true;
    else {
      process.stderr.write(`알 수 없는 인자다: ${argv[i]}\n사용법: npm run check:content [-- --report]\n`);
      process.exit(2);
    }
  }
  return options;
}

function main() {
  const options = parseCli(process.argv.slice(2));
  if (options.help) {
    process.stdout.write('사용법: npm run check:content [-- --report]\n  --report  위반을 보고만 하고 종료 코드 0으로 끝낸다\n');
    return 0;
  }
  const contentDir = path.join(options.root, 'content');
  if (!fs.existsSync(contentDir)) {
    process.stderr.write(`content/ 디렉터리가 없다: ${contentDir}\n`);
    return 2;
  }
  const violations = checkContent(contentDir);
  for (const violation of violations) {
    process.stdout.write(`${displayPath(violation.file)}:${violation.line} ${violation.message}\n`);
  }
  if (violations.length === 0) {
    process.stdout.write('content 검사 통과\n');
    return 0;
  }
  process.stdout.write(`content 검사 실패: ${violations.length}개 위반\n`);
  return options.report ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(main());
}
