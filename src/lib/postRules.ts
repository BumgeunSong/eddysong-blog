export interface PostRulesEntry {
  id: string;
  data: {
    lang: string;
    slug: string;
    translationKey: string;
    series?: { id: string };
  };
}

export function expectedPostId(lang: string, slug: string): string {
  return `${lang}/${slug}`;
}

export function assertFileMatchesFrontmatter(post: PostRulesEntry): void {
  const expected = expectedPostId(post.data.lang, post.data.slug);
  if (post.id !== expected) {
    throw new Error(
      `[posts] ${post.id}: 파일 위치가 frontmatter와 다르다. 기대값은 ${expected}.md (lang=${post.data.lang}, slug=${post.data.slug})`,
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
      throw new Error(`[posts] ${post.id}: 없는 시리즈 "${post.data.series.id}". src/content/series/에 먼저 만든다`);
    }
  }
}
