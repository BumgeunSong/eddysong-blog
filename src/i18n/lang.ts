export const languages = ['kr', 'en'] as const;
export type Lang = (typeof languages)[number];
export const defaultLang: Lang = 'kr';

// URL 접두사는 kr이지만 html lang과 hreflang에는 국제 코드 ko를 쓴다.
export const localeCodes: Record<Lang, { html: string; hreflang: string; og: string; date: string }> = {
  kr: { html: 'ko', hreflang: 'ko-KR', og: 'ko_KR', date: 'ko-KR' },
  en: { html: 'en', hreflang: 'en-US', og: 'en_US', date: 'en-US' },
};

export function isLang(value: string | undefined): value is Lang {
  return value !== undefined && (languages as readonly string[]).includes(value);
}
