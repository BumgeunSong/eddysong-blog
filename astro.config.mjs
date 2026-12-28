// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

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
      i18n: { defaultLocale: 'kr', locales: { kr: 'ko-KR', en: 'en-US' } },
      // 404와 리다이렉트용 페이지는 sitemap에서 뺀다.
      filter: (page) => !page.endsWith('/404/'),
    }),
  ],
});
