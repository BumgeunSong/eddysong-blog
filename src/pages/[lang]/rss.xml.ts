import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getUi } from '~/i18n/ui';
import { localeCodes } from '~/i18n/lang';
import { getLangStaticPaths, getPageLang } from '~/lib/routes';
import { getPostsInLang, postUrl } from '~/lib/content';

export const getStaticPaths = getLangStaticPaths;

export async function GET(context: APIContext) {
  const lang = getPageLang(context.params);
  const text = getUi(lang);
  const posts = await getPostsInLang(lang);
  return rss({
    title: text.siteName,
    description: text.siteDescription,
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
