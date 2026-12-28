import type { APIContext } from 'astro';
import { renderOg, pngResponse } from '~/lib/og';
import { getUi } from '~/i18n/ui';
import { getLangStaticPaths, getPageLang } from '~/lib/routes';

export const getStaticPaths = getLangStaticPaths;

export async function GET({ params }: APIContext) {
  const lang = getPageLang(params);
  const text = getUi(lang);
  return pngResponse(await renderOg({ title: text.siteDescription, label: text.siteName }));
}
