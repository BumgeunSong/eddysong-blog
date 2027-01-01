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

// draft는 컬렉션에 넣지 않아 getCollection('posts')를 직접 불러도 새지 않는다. 나머지 규칙은 로드가 끝난 뒤 한 번만 검사한다.
function postsLoader(): Loader {
  const base = glob({
    base: './content/posts',
    pattern: '**/*.md',
    // id를 "deep-module/index.kr" 형태로 고정한다. 그래야 파일 위치와 frontmatter를 대조할 수 있다.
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
    base: './content/series',
    pattern: '*.yml',
    generateId: ({ entry, data }) => {
      const fileSlug = entry.replace(/\.yml$/, '');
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

function pageId(pageName: 'home' | 'about') {
  const fileNamePattern = new RegExp(`^${pageName}\\.(${languages.join('|')})\\.md$`);
  return ({ entry }: { entry: string }) => {
    const match = entry.match(fileNamePattern);
    if (!match) {
      throw new Error(`[pages] ${entry}: 파일 이름은 ${pageName}.<lang>.md 이어야 한다 (lang: ${languages.join(', ')})`);
    }
    return match[1];
  };
}

const langTextFields = z.object(Object.fromEntries(languages.map((lang) => [lang, z.string()])) as Record<Lang, z.ZodString>);

const home = defineCollection({
  loader: glob({ base: './content/pages', pattern: 'home.*.md', generateId: pageId('home') }),
  schema: z.object({ introTitle: z.string().min(1) }).strict(),
});

const about = defineCollection({
  loader: glob({ base: './content/pages', pattern: 'about.*.md', generateId: pageId('about') }),
  schema: z.object({ title: z.string().min(1), description: z.string().min(1) }).strict(),
});

const site = defineCollection({
  loader: glob({ base: './content', pattern: 'site.yml', generateId: () => 'site' }),
  schema: z
    .object({
      siteName: z.string().min(1),
      tagline: langTextFields,
      description: langTextFields,
      social: z.array(z.object({ label: z.string().min(1), url: z.string().url() })).default([]),
    })
    .strict(),
});

export const collections = { posts, series, home, about, site };
