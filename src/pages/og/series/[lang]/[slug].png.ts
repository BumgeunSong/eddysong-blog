import type { APIContext } from 'astro';
import { renderOg, pngResponse } from '~/lib/og';
import { getSeriesViews } from '~/lib/content';
import { t } from '~/i18n/ui';
import { languages } from '~/i18n/lang';
import { getPageLang } from '~/lib/routes';

export async function getStaticPaths() {
  const paths = [];
  for (const lang of languages) {
    for (const s of await getSeriesViews(lang)) paths.push({ params: { lang, slug: s.slug }, props: { title: s.title, count: s.posts.length } });
  }
  return paths;
}

export async function GET({ params, props }: APIContext<{ title: string; count: number }>) {
  const lang = getPageLang(params);
  const text = t(lang);
  return pngResponse(await renderOg({ title: props.title, eyebrow: text.series.seriesLabel, footer: text.series.posts(props.count), lang }));
}
