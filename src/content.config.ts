import { defineCollection, reference } from 'astro:content';
import { glob, type Loader, type LoaderContext } from 'astro/loaders';
import { z } from 'astro/zod';
import { defaultLang, languages, type Lang } from './i18n/lang';
import { assertPostsValid, type PostRulesEntry } from './lib/postRules';

/** 글 주소와 충돌하는 예약 슬러그 (/kr/<slug>/ 아래 고정 페이지) */
export const RESERVED_SLUGS = ['feed', 'about', 'books', 'series', 'rss.xml', '404'];

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const slug = z
  .string()
  .regex(slugPattern, '슬러그는 소문자 영문, 숫자, 하이픈만 쓴다')
  .refine((s) => !RESERVED_SLUGS.includes(s), '예약된 슬러그다');

// draft 글은 컬렉션에 넣지 않아서 getCollection('posts')를 직접 불러도 나가지 않는다.
// 스키마로 표현할 수 없는 규칙은 컬렉션을 다 읽은 뒤 한 번만 검사한다.
function postsLoader(): Loader {
  const base = glob({
    base: './src/content/posts',
    pattern: '**/*.md',
    // id를 "kr/deep-module" 형태로 고정한다. 그래야 파일 위치와 frontmatter를 대조할 수 있다.
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  });
  return {
    name: 'posts-loader',
    load: async (context) => {
      const parsed = new Map<string, PostRulesEntry>();
      const store: LoaderContext['store'] = {
        ...context.store,
        set: (entry) => {
          parsed.set(entry.id, entry as unknown as PostRulesEntry);
          if (entry.data.draft) {
            context.store.delete(entry.id);
            return true;
          }
          return context.store.set(entry);
        },
      };
      await base.load({ ...context, store });
      const all = new Map<string, PostRulesEntry>();
      for (const [id, entry] of context.store.entries()) {
        all.set(id, entry as unknown as PostRulesEntry);
      }
      for (const [id, post] of parsed) {
        if (!all.has(id)) all.set(id, post);
      }
      assertPostsValid([...all.values()]);
    },
  };
}

const posts = defineCollection({
  loader: postsLoader(),
  schema: ({ image }) =>
    z
      .object({
        title: z.string().min(1),
        description: z.string().min(1).max(300),
        date: z.coerce.date(),
        lang: z.enum(languages),
        translationKey: slug,
        slug,
        series: reference('series').optional(),
        draft: z.boolean().default(false),
        cover: image().optional(),
        coverAlt: z.string().optional(),
      })
      .strict(),
});

const langText = z.object({ title: z.string().min(1), description: z.string().min(1) });

const seriesTextSchema = z.object(
  Object.fromEntries(languages.map((lang) => [lang, lang === defaultLang ? langText : langText.optional()])) as Record<
    Lang,
    typeof langText | z.ZodOptional<typeof langText>
  >,
);

const series = defineCollection({
  loader: glob({
    base: './src/content/series',
    pattern: '**/*.json',
    generateId: ({ entry, data }) => {
      const fileSlug = entry.replace(/\.json$/, '');
      if (String(data.slug) !== fileSlug) {
        throw new Error(`[series] ${entry}: 파일 이름과 slug가 다르다 (slug=${String(data.slug)})`);
      }
      return String(data.slug);
    },
  }),
  schema: ({ image }) =>
    z
      .object({
        slug,
        ...seriesTextSchema.shape,
        cover: image().optional(),
        coverAlt: z.string().optional(),
      })
      .strict(),
});

export const collections = { posts, series };
