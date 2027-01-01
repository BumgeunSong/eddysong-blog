import fs from 'node:fs';
import path from 'node:path';
import subsetFont from 'subset-font';

const root = path.resolve(import.meta.dirname, '..');
const sourceFont = path.join(root, 'assets/og-fonts/Hahmlet-SemiBold.ttf');
const outputFont = path.join(root, 'src/assets/fonts/hahmlet-600.woff2');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function markdownHeadingText(markdown) {
  const title = markdown.match(/^title:\s*"(.*)"\s*$/m)?.[1] ?? '';
  const headings = markdown.split('\n').filter((line) => /^#{1,6}\s/.test(line));
  return [title, ...headings].join('\n');
}

function filesWithExtension(relativeDir, extension) {
  const dir = path.join(root, relativeDir);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const relativePath = path.join(relativeDir, entry.name);
    if (entry.isDirectory()) return filesWithExtension(relativePath, extension);
    return entry.name.endsWith(extension) ? [relativePath] : [];
  });
}

function collectSerifText() {
  const postHeadings = filesWithExtension('content/posts', '.md').map((file) => markdownHeadingText(read(file)));
  const seriesText = filesWithExtension('content/series', '.yml').map(read);
  const pageText = [...filesWithExtension('content/pages', '.md'), 'content/site.yml'].map(read);
  const templateText = [
    ...filesWithExtension('src/pages', '.astro'),
    ...filesWithExtension('src/components', '.astro'),
  ].map(read);
  const printableAscii = Array.from({ length: 0x7e - 0x20 + 1 }, (_, i) => String.fromCharCode(0x20 + i)).join('');
  return printableAscii + [...postHeadings, ...seriesText, ...pageText, ...templateText, read('src/i18n/ui.ts'), read('src/data/books.ts')].join('\n');
}

const characters = [...new Set(collectSerifText())].sort().join('');
const subset = await subsetFont(fs.readFileSync(sourceFont), characters, { targetFormat: 'woff2' });
const previous = fs.existsSync(outputFont) ? fs.readFileSync(outputFont) : null;

if (previous?.equals(subset)) {
  console.log(`fonts:subset: ${path.relative(root, outputFont)} is up to date (${characters.length} chars, ${subset.length} bytes)`);
} else {
  fs.writeFileSync(outputFont, subset);
  console.log(`fonts:subset: wrote ${path.relative(root, outputFont)} (${characters.length} chars, ${subset.length} bytes)`);
}
