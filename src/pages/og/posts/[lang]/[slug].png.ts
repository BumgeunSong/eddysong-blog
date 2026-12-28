import type { APIContext } from 'astro';
import { renderOg, pngResponse } from '~/lib/og';
import { getPosts } from '~/lib/content';
import { formatDate, type Lang } from '~/i18n/ui';

export async function getStaticPaths() {
  const posts = await getPosts();
  return posts.map((post) => ({ params: { lang: post.data.lang, slug: post.data.slug }, props: { post } }));
}

export async function GET({ props }: APIContext<{ post: Awaited<ReturnType<typeof getPosts>>[number] }>) {
  const { post } = props;
  const lang = post.data.lang as Lang;
  return pngResponse(
    await renderOg({ title: post.data.title, eyebrow: lang === 'kr' ? '글' : 'Article', footer: formatDate(post.data.date, lang), lang }),
  );
}
