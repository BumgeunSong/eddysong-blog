import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** 글 주소와 충돌하는 예약 슬러그 (/kr/<slug>/ 아래 고정 페이지) */
export const RESERVED_SLUGS = ['feed', 'about', 'books', 'series', 'rss.xml', '404'];

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const slug = z
  .string()
  .regex(slugPattern, '슬러그는 소문자 영문, 숫자, 하이픈만 쓴다')
  .refine((s) => !RESERVED_SLUGS.includes(s), '예약된 슬러그다');

const posts = defineCollection({
  // id를 "kr/deep-module" 형태로 고정한다. slug 필드와 파일 위치가 맞는지 src/lib/content.ts에서 검사한다.
  loader: glob({ base: './src/content/posts', pattern: '**/*.md', generateId: ({ entry }) => entry.replace(/\.md$/, '') }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string().min(1),
        description: z.string().min(1).max(300),
        date: z.coerce.date(),
        lang: z.enum(['kr', 'en']),
        translationKey: slug,
        slug,
        // series 컬렉션의 id(=slug)를 가리킨다. 없는 시리즈면 빌드가 실패한다.
        series: reference('series').optional(),
        draft: z.boolean().default(false),
        cover: image().optional(),
        coverAlt: z.string().optional(),
      })
      .strict(),
});

const langText = z.object({ title: z.string().min(1), description: z.string().min(1) });

const series = defineCollection({
  loader: glob({ base: './src/content/series', pattern: '**/*.json', generateId: ({ data }) => String(data.slug) }),
  schema: ({ image }) =>
    z
      .object({
        slug,
        // 기본(KR) 문구. en은 번역이 있을 때만 쓴다.
        kr: langText,
        en: langText.optional(),
        // 없으면 제목을 얹은 placeholder 그래픽을 쓴다.
        cover: image().optional(),
        coverAlt: z.string().optional(),
      })
      .strict(),
});

export const collections = { posts, series };
