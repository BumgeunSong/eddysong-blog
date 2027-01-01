import type { APIContext } from 'astro';
import { renderOg, pngResponse } from '~/lib/og';
import { getLangStaticPaths, getPageLang } from '~/lib/routes';
import { getSite } from '~/lib/content';

export const getStaticPaths = getLangStaticPaths;

export async function GET({ params }: APIContext) {
  const lang = getPageLang(params);
  const site = await getSite();
  return pngResponse(await renderOg({ title: site.description[lang], label: site.siteName }));
}
