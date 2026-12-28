import { isLang, languages, type Lang } from '~/i18n/lang';

export const getLangStaticPaths = () => languages.map((lang) => ({ params: { lang } }));

export function getPageLang(params: { lang?: string }): Lang {
  if (!isLang(params.lang)) throw new Error(`지원하지 않는 언어: ${params.lang}`);
  return params.lang;
}

export function pathsForAllLangs(toPath: (lang: Lang) => string): Record<Lang, string> {
  const paths = {} as Record<Lang, string>;
  for (const lang of languages) paths[lang] = toPath(lang);
  return paths;
}
