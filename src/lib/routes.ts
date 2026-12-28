import { isLang, languages, type Lang } from '~/i18n/lang';

/** [lang] 동적 라우트용 getStaticPaths 파라미터 */
export const getLangStaticPaths = () => languages.map((lang) => ({ params: { lang } }));

export function getPageLang(params: { lang?: string }): Lang {
  if (!isLang(params.lang)) throw new Error(`지원하지 않는 언어: ${params.lang}`);
  return params.lang;
}

/** 모든 언어에 같은 모양의 경로를 만든다. 고정 페이지의 alternates에 쓴다. */
export function pathsForAllLangs(toPath: (lang: Lang) => string): Record<Lang, string> {
  const paths = {} as Record<Lang, string>;
  for (const lang of languages) paths[lang] = toPath(lang);
  return paths;
}
