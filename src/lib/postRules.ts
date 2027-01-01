export interface PostRulesEntry {
  id: string;
  data: {
    lang: string;
    slug: string;
    translationKey: string;
    series?: { id: string };
  };
}

const entryFilePattern = /^(?<slug>[a-z0-9]+(?:-[a-z0-9]+)*)\/index\.(?<lang>[a-z]+)$/;

export function expectedPostPath(lang: string, slug: string): string {
  return `${slug}/index.${lang}.md`;
}

export function assertFileMatchesFrontmatter(post: PostRulesEntry): void {
  const match = post.id.match(entryFilePattern);
  const pathMatches =
    match !== null && match.groups!.slug === post.data.slug && match.groups!.lang === post.data.lang;
  if (!pathMatches) {
    throw new Error(
      `[posts] ${post.id}: 파일 위치가 frontmatter와 다르다. 기대값은 content/posts/${expectedPostPath(post.data.lang, post.data.slug)} (lang=${post.data.lang}, slug=${post.data.slug})`,
    );
  }
}

export function assertNoDuplicateTranslationKeys(posts: PostRulesEntry[]): void {
  const seen = new Set<string>();
  for (const post of posts) {
    const key = `${post.data.lang}:${post.data.translationKey}`;
    if (seen.has(key)) throw new Error(`[posts] translationKey 중복: ${key}`);
    seen.add(key);
  }
}

export function assertTranslationsShareSeries(posts: PostRulesEntry[]): void {
  const seriesByKey = new Map<string, Set<string>>();
  for (const post of posts) {
    const set = seriesByKey.get(post.data.translationKey) ?? new Set<string>();
    set.add(post.data.series?.id ?? '');
    seriesByKey.set(post.data.translationKey, set);
  }
  for (const [key, set] of seriesByKey) {
    if (set.size > 1) throw new Error(`[posts] translationKey "${key}"의 글들이 서로 다른 시리즈에 속한다`);
  }
}

export function assertPostsValid(posts: PostRulesEntry[]): void {
  for (const post of posts) assertFileMatchesFrontmatter(post);
  assertNoDuplicateTranslationKeys(posts);
  assertTranslationsShareSeries(posts);
}

export function assertSeriesExist(posts: PostRulesEntry[], seriesIds: Set<string>): void {
  for (const post of posts) {
    if (post.data.series && !seriesIds.has(post.data.series.id)) {
      throw new Error(`[posts] ${post.id}: 없는 시리즈 "${post.data.series.id}". content/series/에 먼저 만든다`);
    }
  }
}
