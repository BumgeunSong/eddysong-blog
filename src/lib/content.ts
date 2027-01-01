import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import type { Lang } from '~/i18n/lang';
import { assertSeriesExist } from './postRules';

export type Post = CollectionEntry<'posts'>;
export type Series = CollectionEntry<'series'>;
export type HomePage = CollectionEntry<'home'>;
export type AboutPage = CollectionEntry<'about'>;
export type Site = CollectionEntry<'site'>;

export async function getSite(): Promise<Site['data']> {
  const entry = await getEntry('site', 'site');
  if (!entry) throw new Error('[site] content/site.yml을 찾지 못했다');
  return entry.data;
}

export async function getHomePage(lang: Lang): Promise<HomePage> {
  const entry = await getEntry('home', lang);
  if (!entry) throw new Error(`[pages] content/pages/home.${lang}.md가 없다`);
  return entry;
}

export async function getAboutPage(lang: Lang): Promise<AboutPage> {
  const entry = await getEntry('about', lang);
  if (!entry) throw new Error(`[pages] content/pages/about.${lang}.md가 없다`);
  return entry;
}

export const byDateDesc = (a: Post, b: Post) => b.data.date.getTime() - a.data.date.getTime();
export const byDateAsc = (a: Post, b: Post) => a.data.date.getTime() - b.data.date.getTime();

export function postId(post: Post): string {
  return `${post.data.lang}/${post.data.slug}`;
}

let postsPromise: Promise<Post[]> | undefined;

async function loadPosts(): Promise<Post[]> {
  const [posts, seriesList] = await Promise.all([getCollection('posts'), getCollection('series')]);
  assertSeriesExist(posts, new Set(seriesList.map((s) => s.data.slug)));
  return [...posts].sort(byDateDesc);
}

/** 검증을 빌드마다 한 번만 실행하도록 결과를 캐시한다. */
export function getPosts(): Promise<Post[]> {
  postsPromise ??= loadPosts();
  return postsPromise;
}

export async function getPostsInLang(lang: Lang): Promise<Post[]> {
  return (await getPosts()).filter((p) => p.data.lang === lang);
}

export function postUrl(post: Post): string {
  return `/${post.data.lang}/${post.data.slug}/`;
}

export function findTranslation(post: Post, allPosts: Post[], target: Lang): Post | undefined {
  return allPosts.find((p) => p.data.lang === target && p.data.translationKey === post.data.translationKey);
}

export interface LocalizedSeries {
  source: Series;
  slug: string;
  title: string;
  description: string;
  cover: Series['data']['cover'];
  /** 발행일 오름차순 */
  posts: Post[];
  url: string;
}

const seriesViewsByLang = new Map<Lang, Promise<LocalizedSeries[]>>();

export function getSeriesViews(lang: Lang): Promise<LocalizedSeries[]> {
  let views = seriesViewsByLang.get(lang);
  if (!views) {
    views = loadSeriesViews(lang);
    seriesViewsByLang.set(lang, views);
  }
  return views;
}

async function loadSeriesViews(lang: Lang): Promise<LocalizedSeries[]> {
  const [seriesList, posts] = await Promise.all([getCollection('series'), getPostsInLang(lang)]);
  const views: LocalizedSeries[] = [];
  for (const s of seriesList) {
    const inSeries = posts.filter((p) => p.data.series?.id === s.data.slug).sort(byDateAsc);
    if (inSeries.length === 0) continue;
    const text = s.data[lang];
    if (!text) {
      throw new Error(
        `[series] ${s.data.slug}: ${lang} 글이 있지만 ${lang} 문구가 없다. content/series/${s.data.slug}.yml에 "${lang}" 항목을 추가한다`,
      );
    }
    views.push({
      source: s,
      slug: s.data.slug,
      title: text.title,
      description: text.description,
      cover: s.data.cover,
      posts: inSeries,
      url: `/${lang}/series/${s.data.slug}/`,
    });
  }
  return views.sort((a, b) => b.posts.at(-1)!.data.date.getTime() - a.posts.at(-1)!.data.date.getTime());
}
