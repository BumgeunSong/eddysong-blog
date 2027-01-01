import type { APIContext } from 'astro';
import { renderOg, pngResponse } from '~/lib/og';
import { getLangStaticPaths, getPageLang } from '~/lib/routes';
import { getHomePage, getSite } from '~/lib/content';

export const getStaticPaths = getLangStaticPaths;

export async function GET({ params }: APIContext) {
  const lang = getPageLang(params);
  const [site, home] = await Promise.all([getSite(), getHomePage(lang)]);
  return pngResponse(await renderOg({ title: home.data.description, label: site.siteName, caption: home.data.title }));
}
