import fs from 'node:fs';
import path from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

const fontDir = path.resolve('assets/og-fonts');
let fonts: Parameters<typeof satori>[1]['fonts'] | undefined;

function loadFonts() {
  fonts ??= [
    { name: 'Hahmlet', data: fs.readFileSync(path.join(fontDir, 'Hahmlet-SemiBold.ttf')), weight: 600, style: 'normal' },
    { name: 'Pretendard', data: fs.readFileSync(path.join(fontDir, 'Pretendard-Regular.otf')), weight: 400, style: 'normal' },
    { name: 'Pretendard', data: fs.readFileSync(path.join(fontDir, 'Pretendard-Bold.otf')), weight: 700, style: 'normal' },
  ];
  return fonts;
}

type Node = { type: string; props: Record<string, unknown> };
const el = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style: { display: 'flex', ...style }, children },
});

export interface OgInput {
  title: string;
  /** 제목 위의 영문 작은 라벨 (예: SERIES, ARTICLE) */
  label: string;
  /** 제목 아래 보조 줄 (날짜, 설명 등) */
  caption?: string;
}

/** 제목 길이에 따라 글자 크기를 줄여 긴 제목도 3~4줄 안에 들어오게 한다. */
function titleFontSize(title: string): number {
  const n = [...title].length;
  if (n <= 18) return 80;
  if (n <= 32) return 68;
  if (n <= 50) return 56;
  return 46;
}

function isLatinLabel(label: string): boolean {
  return /^[A-Za-z ]+$/.test(label);
}

/** 1200x630 PNG를 만든다. 흑백 ink-on-paper. 초록은 쓰지 않는다. */
export async function renderOg({ title, label, caption }: OgInput): Promise<Uint8Array> {
  const tree = el(
    'div',
    { width: 1200, height: 630, background: '#ffffff', padding: 24, boxSizing: 'border-box' },
    el(
      'div',
      {
        flexDirection: 'column',
        justifyContent: 'space-between',
        flex: 1,
        boxSizing: 'border-box',
        border: '1px solid #e5e5e5',
        borderRadius: 14,
        padding: '56px 64px',
        fontFamily: 'Pretendard',
      },
      [
        el(
          'div',
          { fontSize: 22, letterSpacing: isLatinLabel(label) ? '0.28em' : 0, color: '#52525c', textTransform: 'uppercase' },
          label,
        ),
        el(
          'div',
          { fontFamily: 'Hahmlet', fontWeight: 600, fontSize: titleFontSize(title), lineHeight: 1.15, color: '#18181b', wordBreak: 'keep-all', letterSpacing: '-0.01em' },
          title,
        ),
        el('div', { justifyContent: 'space-between', alignItems: 'center', fontSize: 26, color: '#52525c' }, [
          el('div', {}, caption ?? ''),
          el('div', { fontWeight: 700, color: '#18181b' }, 'eddysong.com'),
        ]),
      ],
    ),
  );
  const svg = await satori(tree as never, { width: 1200, height: 630, fonts: loadFonts() });
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}

export const pngResponse = (png: Uint8Array) =>
  new Response(png as unknown as BodyInit, { headers: { 'Content-Type': 'image/png' } });
