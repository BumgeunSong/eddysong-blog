import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { defaultLang, languages, localeCodes } from './src/i18n/lang';

export default defineConfig({
  site: 'https://www.eddysong.com',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  // 로컬 개발용. 운영에서는 public/_redirects가 먼저 처리한다.
  redirects: { '/': '/kr/' },
  markdown: { shikiConfig: { theme: 'github-light' } },
  integrations: [
    sitemap({
      i18n: {
        defaultLocale: defaultLang,
        locales: Object.fromEntries(languages.map((l) => [l, localeCodes[l].hreflang])),
      },
      // 404 페이지는 sitemap에서 뺀다.
      filter: (page) => !page.endsWith('/404/'),
    }),
  ],
});
