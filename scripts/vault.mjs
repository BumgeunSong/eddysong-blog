#!/usr/bin/env node
// Obsidian CLI는 로그인 셸에서만 잡히고 일부 명령은 끝나지 않는다.
// 에이전트가 직접 obsidian을 부르지 않고 허용 명령만 안전하게 쓰도록 감싼다.
import { spawn, spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const DEFAULT_VAULT = 'eddysong-vault';
export const DEFAULT_TIMEOUT_MS = 15_000;
const OBSIDIAN_PROCESS = 'Obsidian';
const PROTECTED_SEGMENTS = new Set(['.obsidian']);
const PROTECTED_PREFIXES = [
  ['blog', 'src'],
  ['blog', '.git'],
];

export class UsageError extends Error {}

function requireArgs(args, count, usage) {
  if (args.length !== count) throw new UsageError(`인자 개수가 맞지 않는다. 사용법: npm run vault -- ${usage}`);
}

export function vaultRoot(vaultName) {
  return process.env.OBSIDIAN_VAULT_DIR ?? path.join(os.homedir(), vaultName);
}

export function assertSafeVaultPath(input, label, root) {
  if (!input || input.includes('\0')) throw new UsageError(`${label} 경로가 비었다`);
  if (path.isAbsolute(input)) throw new UsageError(`${label}은 vault 기준 상대 경로여야 한다: ${input}`);
  const resolved = path.resolve(root, input);
  const rel = path.relative(root, resolved);
  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new UsageError(`${label}이 vault 밖이다: ${input}`);
  }
  const segments = rel.split(path.sep);
  if (segments.some((segment) => PROTECTED_SEGMENTS.has(segment))) {
    throw new UsageError(`${label}이 보호된 경로다: ${input}`);
  }
  if (PROTECTED_PREFIXES.some((prefix) => prefix.every((part, i) => segments[i] === part))) {
    throw new UsageError(`${label}이 보호된 경로다: ${input}`);
  }
}

export const ALLOWED_COMMANDS = {
  search: {
    usage: 'search <질의>',
    build(args) {
      requireArgs(args, 1, this.usage);
      return ['search', `query=${args[0]}`];
    },
  },
  read: {
    usage: 'read <파일>',
    build(args, root) {
      requireArgs(args, 1, this.usage);
      const target = args[0];
      if (!target.includes('/')) return ['read', `file=${target}`];
      assertSafeVaultPath(target, '읽기 대상', root);
      return ['read', `path=${target}`];
    },
  },
  create: {
    usage: 'create <이름> --template <템플릿>',
    build(args, root) {
      if (args.length !== 3 || args[1] !== '--template' || !args[2]) {
        throw new UsageError(`사용법: npm run vault -- ${this.usage}`);
      }
      assertSafeVaultPath(args[0], '생성 대상', root);
      return ['create', `name=${args[0]}`, `template=${args[2]}`];
    },
  },
  unresolved: {
    usage: 'unresolved',
    build(args) {
      requireArgs(args, 0, this.usage);
      return ['unresolved'];
    },
  },
  move: {
    usage: 'move <원본> <대상>',
    build(args, root) {
      requireArgs(args, 2, this.usage);
      assertSafeVaultPath(args[0], '이동 원본', root);
      assertSafeVaultPath(args[1], '이동 대상', root);
      return ['move', `path=${args[0]}`, `to=${args[1]}`];
    },
  },
};

export function usageText() {
  return Object.values(ALLOWED_COMMANDS)
    .map((command) => `  npm run vault -- ${command.usage}`)
    .join('\n');
}

/** argv(명령 뒤 인자)를 검증하고 obsidian에 넘길 인자 배열로 바꾼다. */
export function buildObsidianArgs(argv, root) {
  const [name, ...rest] = argv;
  const command = ALLOWED_COMMANDS[name];
  if (!command) {
    throw new UsageError(`허용되지 않는 명령이다: ${name ?? '(명령 없음)'}\n허용 목록:\n${usageText()}`);
  }
  return command.build(rest, root);
}

function isObsidianRunning() {
  const result = spawnSync('pgrep', ['-x', OBSIDIAN_PROCESS], { stdio: 'ignore' });
  if (result.error) return true;
  return result.status === 0;
}

function timeoutMs() {
  const raw = Number(process.env.OBSIDIAN_TIMEOUT_MS);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_TIMEOUT_MS;
}

function killTree(child) {
  try {
    process.kill(-child.pid, 'SIGKILL');
  } catch {
    try {
      child.kill('SIGKILL');
    } catch {
      // 이미 끝났다
    }
  }
}

const MISSING_GUIDE = 'obsidian 명령을 찾지 못했다. zsh 로그인 셸에서 obsidian이 PATH에 잡히는지 확인한다.';
const CLOSED_GUIDE = 'Obsidian 앱이 꺼져 있다. Obsidian 앱을 켠 뒤 다시 실행한다.';

export function runObsidian(obsidianArgs, { vaultName = DEFAULT_VAULT, timeout = timeoutMs() } = {}) {
  if (!isObsidianRunning()) {
    process.stderr.write(`${CLOSED_GUIDE}\n`);
    return Promise.resolve(1);
  }
  return new Promise((resolve) => {
    // 로그인 셸은 상수 스크립트만 받고, 사용자 인자는 "$@"로 그대로 전달한다.
    const child = spawn('zsh', ['-lc', 'obsidian "$@"', 'obsidian', `vault=${vaultName}`, ...obsidianArgs], {
      detached: true,
      stdio: ['ignore', 'inherit', 'pipe'],
    });
    let stderr = '';
    let timedOut = false;
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    const timer = setTimeout(() => {
      timedOut = true;
      killTree(child);
    }, timeout);
    child.on('error', (error) => {
      clearTimeout(timer);
      process.stderr.write(`${MISSING_GUIDE}\n`);
      resolve(1);
      void error;
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (timedOut) {
        process.stderr.write(`obsidian 응답이 ${timeout}ms 안에 오지 않았다. Obsidian 앱이 멈춰 있는지 확인한다.\n`);
        resolve(124);
        return;
      }
      if (code === 127 || /command not found/.test(stderr)) {
        process.stderr.write(`${MISSING_GUIDE}\n`);
        resolve(1);
        return;
      }
      if (stderr.trim()) process.stderr.write(stderr);
      resolve(code ?? 1);
    });
  });
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.length === 0 || argv[0] === '--help' || argv[0] === '-h') {
    process.stdout.write(`사용법:\n${usageText()}\n`);
    return argv.length === 0 ? 2 : 0;
  }
  const vaultName = process.env.OBSIDIAN_VAULT ?? DEFAULT_VAULT;
  let obsidianArgs;
  try {
    obsidianArgs = buildObsidianArgs(argv, vaultRoot(vaultName));
  } catch (error) {
    if (error instanceof UsageError) {
      process.stderr.write(`${error.message}\n`);
      return 2;
    }
    throw error;
  }
  return runObsidian(obsidianArgs, { vaultName });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const code = await main();
  process.exit(code);
}
