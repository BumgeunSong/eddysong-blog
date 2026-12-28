import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { t } from '~/i18n/ui';
import { localeCodes } from '~/i18n/lang';
import { getLangStaticPaths, getPageLang } from '~/lib/routes';
import { getPostsByLang, postUrl } from '~/lib/content';

export const getStaticPaths = getLangStaticPaths;

export async function GET(context: APIContext) {
  const lang = getPageLang(context.params);
  const ui = t(lang);
  const posts = await getPostsByLang(lang); // draft는 getPosts에서 이미 제외된다
  return rss({
    title: ui.siteName,
    description: ui.siteDescription,
    site: context.site!,
    items: posts.map((p) => ({
      title: p.data.title,
      description: p.data.description,
      pubDate: p.data.date,
      link: postUrl(p),
    })),
    customData: `<language>${localeCodes[lang].html}</language>`,
  });
}
