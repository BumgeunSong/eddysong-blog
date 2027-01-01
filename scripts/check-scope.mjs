#!/usr/bin/env node
// 글 작업 브랜치에서 content/ 밖 변경이 섞였는지 확인한다.
// 코드 변경 PR에서는 쓰지 않는다.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

function git(root, args) {
  const result = spawnSync('git', ['-C', root, '-c', 'core.quotepath=false', ...args], { encoding: 'utf8' });
  return { status: result.status, stdout: result.stdout ?? '', stderr: (result.stderr ?? '').trim() };
}

function porcelainPaths(stdout) {
  const paths = [];
  for (const line of stdout.split('\n')) {
    if (line.length < 4) continue;
    for (const part of line.slice(3).split(' -> ')) paths.push(part.trim());
  }
  return paths;
}

export function changedPaths(root = process.cwd()) {
  const status = git(root, ['status', '--porcelain', '--untracked-files=all']);
  if (status.status !== 0) throw new Error(status.stderr || 'git status 실패');
  const committed = git(root, ['diff', '--name-only', 'origin/main...HEAD']);
  if (committed.status !== 0) {
    throw new Error('origin/main과 비교하지 못했다. 먼저 git fetch origin을 실행한다');
  }
  return [
    ...porcelainPaths(status.stdout),
    ...committed.stdout.split('\n').map((line) => line.trim()).filter(Boolean),
  ];
}

export function outOfScopePaths(paths) {
  const unique = [...new Set(paths)];
  return unique.filter((file) => !file.startsWith('content/')).sort();
}

function parseRoot(argv) {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--root' && argv[i + 1]) return path.resolve(argv[++i]);
    if (argv[i] === '--help' || argv[i] === '-h') {
      process.stdout.write('사용법: npm run check:scope\ncontent/ 밖 변경이 있으면 목록을 출력하고 종료 코드 1로 끝난다.\n');
      process.exit(0);
    }
  }
  return process.cwd();
}

function main() {
  const root = parseRoot(process.argv.slice(2));
  let paths;
  try {
    paths = changedPaths(root);
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    return 2;
  }
  const outside = outOfScopePaths(paths);
  if (outside.length === 0) {
    process.stdout.write('content/ 밖 변경 없음\n');
    return 0;
  }
  process.stdout.write('content/ 밖 변경이 있다:\n');
  for (const file of outside) process.stdout.write(`  ${file}\n`);
  return 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(main());
}
