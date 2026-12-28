import type { APIContext } from 'astro';
import { renderOg, pngResponse } from '~/lib/og';
import { t, type Lang } from '~/i18n/ui';
import { langPaths } from '~/lib/lang';

export const getStaticPaths = langPaths;

export async function GET({ params }: APIContext) {
  const lang = params.lang as Lang;
  const ui = t(lang);
  return pngResponse(await renderOg({ title: ui.siteDescription, eyebrow: ui.siteName, lang }));
}
