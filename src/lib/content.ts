import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from '~/i18n/ui';

export type Post = CollectionEntry<'posts'>;
export type Series = CollectionEntry<'series'>;

export const byDateDesc = (a: Post, b: Post) => b.data.date.getTime() - a.data.date.getTime();
export const byDateAsc = (a: Post, b: Post) => a.data.date.getTime() - b.data.date.getTime();

/**
 * 모든 글을 불러오며 스키마로 표현할 수 없는 규칙을 검사한다. 어기면 빌드가 실패한다.
 * - 파일 위치(posts/<lang>/<slug>.md)가 lang, slug와 일치
 * - (lang, slug) 중복 없음
 * - (lang, translationKey) 중복 없음
 * - series가 실제 존재하는 시리즈를 가리킴
 * - 같은 translationKey의 글은 같은 시리즈에 속함
 * draft 글은 여기서 걸러내므로 어떤 페이지, RSS, sitemap에도 나가지 않는다.
 */
export async function getPosts(): Promise<Post[]> {
  const all = await getCollection('posts');
  const seriesIds = new Set((await getCollection('series')).map((s) => s.data.slug));
  const slugs = new Set<string>();
  const keys = new Set<string>();
  for (const post of all) {
    const { lang, slug, translationKey } = post.data;
    const expected = `${lang}/${slug}`;
    if (post.id !== expected) {
      throw new Error(`[posts] ${post.id}: 파일 위치가 frontmatter와 다르다. 기대값은 ${expected}.md (lang=${lang}, slug=${slug})`);
    }
    if (slugs.has(expected)) throw new Error(`[posts] 슬러그 중복: ${expected}`);
    slugs.add(expected);
    if (post.data.series && !seriesIds.has(post.data.series.id)) {
      throw new Error(`[posts] ${post.id}: 없는 시리즈 "${post.data.series.id}". src/content/series/에 먼저 만든다`);
    }
    const key = `${lang}:${translationKey}`;
    if (keys.has(key)) throw new Error(`[posts] translationKey 중복: ${key}`);
    keys.add(key);
  }
  const seriesByKey = new Map<string, Set<string>>();
  for (const post of all) {
    const set = seriesByKey.get(post.data.translationKey) ?? new Set<string>();
    set.add(post.data.series?.id ?? '');
    seriesByKey.set(post.data.translationKey, set);
  }
  for (const [key, set] of seriesByKey) {
    if (set.size > 1) throw new Error(`[posts] translationKey "${key}"의 글들이 서로 다른 시리즈에 속한다`);
  }
  return all.filter((p) => !p.data.draft).sort(byDateDesc);
}

export async function getPostsByLang(lang: Lang): Promise<Post[]> {
  return (await getPosts()).filter((p) => p.data.lang === lang);
}

export function postUrl(post: Post): string {
  return `/${post.data.lang}/${post.data.slug}/`;
}

/** 같은 translationKey를 가진 다른 언어의 글. 없으면 undefined. */
export function findTranslation(post: Post, all: Post[], target: Lang): Post | undefined {
  return all.find((p) => p.data.lang === target && p.data.translationKey === post.data.translationKey);
}

export interface SeriesView {
  entry: Series;
  slug: string;
  title: string;
  description: string;
  cover: Series['data']['cover'];
  /** 발행일 오름차순 */
  posts: Post[];
  url: string;
}

/** 해당 언어로 글이 1편 이상 있는 시리즈만 돌려준다. 글이 없는 언어에는 시리즈를 노출하지 않는다. */
export async function getSeriesViews(lang: Lang): Promise<SeriesView[]> {
  const [seriesList, posts] = await Promise.all([getCollection('series'), getPostsByLang(lang)]);
  const views: SeriesView[] = [];
  for (const s of seriesList) {
    const inSeries = posts.filter((p) => p.data.series?.id === s.data.slug).sort(byDateAsc);
    if (inSeries.length === 0) continue;
    const text = lang === 'en' && s.data.en ? s.data.en : s.data.kr;
    views.push({
      entry: s,
      slug: s.data.slug,
      title: text.title,
      description: text.description,
      cover: s.data.cover,
      posts: inSeries,
      url: `/${lang}/series/${s.data.slug}/`,
    });
  }
  // 최근 글이 있는 시리즈를 앞에 둔다.
  return views.sort((a, b) => b.posts.at(-1)!.data.date.getTime() - a.posts.at(-1)!.data.date.getTime());
}
