import { languages, type Lang } from '~/i18n/ui';

/** [lang] 동적 라우트용 getStaticPaths 파라미터 */
export const langPaths = () => languages.map((lang) => ({ params: { lang } }));
export type { Lang };
