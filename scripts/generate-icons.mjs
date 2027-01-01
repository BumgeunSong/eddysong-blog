import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'public/favicon.svg');
// favicon.svg는 32px 기준이라, 목표 크기에 맞춰 밀도를 올린 뒤 정확한 크기로 줄여 선명하게 렌더링한다.
const icons = [
  { file: 'public/apple-touch-icon.png', size: 180 },
  { file: 'public/icon-192.png', size: 192 },
  { file: 'public/icon-512.png', size: 512 },
];

const svg = fs.readFileSync(source);
for (const { file, size } of icons) {
  const target = path.join(root, file);
  await sharp(svg, { density: (72 * size) / 32 })
    .resize(size, size)
    .png()
    .toFile(target);
  console.log(`icons:generate: wrote ${file} (${size}x${size})`);
}
