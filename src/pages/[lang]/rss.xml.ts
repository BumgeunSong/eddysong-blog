import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { localeCodes } from '~/i18n/lang';
import { getLangStaticPaths, getPageLang } from '~/lib/routes';
import { getHomePage, getPostsInLang, getSite, postUrl } from '~/lib/content';

export const getStaticPaths = getLangStaticPaths;

export async function GET(context: APIContext) {
  const lang = getPageLang(context.params);
  const [site, home, posts] = await Promise.all([getSite(), getHomePage(lang), getPostsInLang(lang)]);
  return rss({
    title: site.siteName,
    description: home.data.description,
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
