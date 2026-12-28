export const languages = ['kr', 'en'] as const;
export type Lang = (typeof languages)[number];
export const defaultLang: Lang = 'kr';

/** html lang 속성과 hreflang에 쓰는 BCP 47 코드 */
export const htmlLang: Record<Lang, string> = { kr: 'ko', en: 'en' };
export const hreflang: Record<Lang, string> = { kr: 'ko-KR', en: 'en-US' };
export const ogLocale: Record<Lang, string> = { kr: 'ko_KR', en: 'en_US' };

export const ui = {
  kr: {
    siteName: 'Eddy Song',
    siteDescription: '소프트웨어와 AI 시대의 개발에 대해 쓰는 블로그',
    nav: { home: '홈', feed: '피드', books: '책', about: '소개' },
    lang: { kr: '한국어', en: 'English', switchTo: '언어 전환' },
    skip: '본문으로 건너뛰기',
    home: {
      introTitle: '안녕하세요, 송범근입니다.',
      intro:
        '소프트웨어를 만들고, 만드는 방식에 대해 생각하고, 그 생각을 글로 남깁니다. 아직 정리 중인 것들을 솔직하게 씁니다.',
      seriesHeading: '시리즈',
      seriesSub: '주제별로 묶은 글',
      latestHeading: '최신 글',
      allPosts: '피드에서 모두 보기',
      empty: '아직 글이 없습니다.',
    },
    series: { posts: (n: number) => `글 ${n}편`, seriesLabel: 'Series', back: '모든 시리즈' },
    post: { updated: '수정', readSeries: '이 시리즈의 글', untranslated: '이 글은 한국어로만 제공됩니다.' },
    feed: { title: '피드', description: '글을 눌러 들어가지 않고 스크롤로 이어서 읽습니다.', permalink: '글 주소' },
    about: {
      title: '소개',
      // TODO(owner): 소개 문구를 직접 채운다.
      body: [
        '여기에 소개 문구를 적습니다. (placeholder)',
        '어떤 일을 하는지, 무엇에 관심이 있는지, 이 블로그를 왜 쓰는지 몇 문단으로 적으면 됩니다.',
      ],
      contact: '연락',
    },
    books: {
      title: '책',
      description: '읽은 책의 기록입니다. 지금 표시하는 책은 모두 예시 데이터입니다.',
      placeholderNote: '예시 데이터입니다. src/data/books.ts를 수정하면 바뀝니다.',
      perYear: '연도별 읽은 책',
      shelf: '책장',
      countUnit: (n: number) => `${n}권`,
      read: '읽음',
      pages: (n: number) => `${n}쪽`,
    },
    rss: '구독 (RSS)',
    notFound: { title: '페이지를 찾을 수 없습니다', body: '주소가 바뀌었거나 없는 페이지입니다.', home: '홈으로' },
    footer: { rights: '© Eddy Song', source: '소스' },
    dateLocale: 'ko-KR',
  },
  en: {
    siteName: 'Eddy Song',
    siteDescription: 'Writing about software and building in the age of AI',
    nav: { home: 'Home', feed: 'Feed', books: 'Books', about: 'About' },
    lang: { kr: '한국어', en: 'English', switchTo: 'Switch language' },
    skip: 'Skip to content',
    home: {
      introTitle: "Hi, I'm Eddy Song.",
      intro:
        'I build software, think about how we build it, and write those thoughts down. I try to be honest about what is still unsettled.',
      seriesHeading: 'Series',
      seriesSub: 'Posts grouped by topic',
      latestHeading: 'Latest',
      allPosts: 'Read everything in the feed',
      empty: 'No posts yet.',
    },
    series: { posts: (n: number) => `${n} ${n === 1 ? 'post' : 'posts'}`, seriesLabel: 'Series', back: 'All series' },
    post: { updated: 'Updated', readSeries: 'In this series', untranslated: 'This post is only available in Korean.' },
    feed: { title: 'Feed', description: 'Read posts in one continuous scroll, without clicking through.', permalink: 'Permalink' },
    about: {
      title: 'About',
      body: [
        'Your introduction goes here. (placeholder)',
        'A few paragraphs on what you do, what you care about, and why you write this blog.',
      ],
      contact: 'Contact',
    },
    books: {
      title: 'Books',
      description: 'A log of the books I have read. Every book shown right now is sample data.',
      placeholderNote: 'Sample data. Edit src/data/books.ts to change it.',
      perYear: 'Books per year',
      shelf: 'Shelf',
      countUnit: (n: number) => `${n} ${n === 1 ? 'book' : 'books'}`,
      read: 'Read',
      pages: (n: number) => `${n} pages`,
    },
    rss: 'Subscribe (RSS)',
    notFound: { title: 'Page not found', body: 'The address changed, or the page does not exist.', home: 'Back home' },
    footer: { rights: '© Eddy Song', source: 'Source' },
    dateLocale: 'en-US',
  },
} as const;

export function t(lang: Lang) {
  return ui[lang];
}

export function isLang(value: string | undefined): value is Lang {
  return value === 'kr' || value === 'en';
}

export function formatDate(date: Date, lang: Lang): string {
  return new Intl.DateTimeFormat(ui[lang].dateLocale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
