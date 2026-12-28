import type { APIContext } from 'astro';
import { renderOg, pngResponse } from '~/lib/og';
import { t } from '~/i18n/ui';
import { getLangStaticPaths, getPageLang } from '~/lib/routes';

export const getStaticPaths = getLangStaticPaths;

export async function GET({ params }: APIContext) {
  const lang = getPageLang(params);
  const ui = t(lang);
  return pngResponse(await renderOg({ title: ui.siteDescription, eyebrow: ui.siteName, lang }));
}
