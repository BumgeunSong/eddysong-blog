import type { APIContext } from 'astro';
import { renderOg, pngResponse } from '~/lib/og';
import { getSeriesViews } from '~/lib/content';
import { t, languages, type Lang } from '~/i18n/ui';

export async function getStaticPaths() {
  const paths = [];
  for (const lang of languages) {
    for (const s of await getSeriesViews(lang)) paths.push({ params: { lang, slug: s.slug }, props: { title: s.title, count: s.posts.length } });
  }
  return paths;
}

export async function GET({ params, props }: APIContext<{ title: string; count: number }>) {
  const lang = params.lang as Lang;
  return pngResponse(await renderOg({ title: props.title, eyebrow: 'Series', footer: t(lang).series.posts(props.count), lang }));
}
