import { localeCodes, type Lang } from './lang';

export const uiStrings = {
  kr: {
    nav: { home: '홈', feed: '피드', books: '책', about: '소개' },
    lang: { shortLabel: { kr: 'KR', en: 'EN' }, switchTo: '언어 전환' },
    og: { articleLabel: '글' },
    skip: '본문으로 건너뛰기',
    home: {
      latestHeading: '최신 글',
      viewAllInFeed: '피드에서 모두 보기',
      empty: '아직 글이 없습니다.',
      aboutLink: '소개 페이지로 이동',
      avatarAlt: '프로필 사진',
    },
    series: { postCount: (n: number) => `글 ${n}편`, label: 'Series', sectionLabel: '시리즈' },
    post: { readSeries: '이 시리즈의 글' },
    feed: { title: '피드', description: '글을 눌러 들어가지 않고 스크롤로 이어서 읽습니다.' },
    books: {
      title: '책',
      description: '읽은 책의 기록입니다. 지금 표시하는 책은 모두 예시 데이터입니다.',
      placeholderNote: '예시 데이터입니다. src/data/books.ts를 수정하면 바뀝니다.',
      perYear: '연도별 읽은 책',
      shelf: '책장',
      bookCount: (n: number) => `${n}권`,
      read: '읽음',
      pageCount: (n: number) => `${n}쪽`,
    },
    notFound: { title: '페이지를 찾을 수 없습니다', body: '주소가 바뀌었거나 없는 페이지입니다.', home: '홈으로' },
    footer: { rights: '© Eddy Song', source: '소스', rss: '구독 (RSS)' },
  },
  en: {
    nav: { home: 'Home', feed: 'Feed', books: 'Books', about: 'About' },
    lang: { shortLabel: { kr: 'KR', en: 'EN' }, switchTo: 'Switch language' },
    og: { articleLabel: 'Article' },
    skip: 'Skip to content',
    home: {
      latestHeading: 'Latest',
      viewAllInFeed: 'Read everything in the feed',
      empty: 'No posts yet.',
      aboutLink: 'Go to the about page',
      avatarAlt: 'Profile photo',
    },
    series: { postCount: (n: number) => `${n} ${n === 1 ? 'post' : 'posts'}`, label: 'Series', sectionLabel: 'Series' },
    post: { readSeries: 'In this series' },
    feed: { title: 'Feed', description: 'Read posts in one continuous scroll, without clicking through.' },
    books: {
      title: 'Books',
      description: 'A log of the books I have read. Every book shown right now is sample data.',
      placeholderNote: 'Sample data. Edit src/data/books.ts to change it.',
      perYear: 'Books per year',
      shelf: 'Shelf',
      bookCount: (n: number) => `${n} ${n === 1 ? 'book' : 'books'}`,
      read: 'Read',
      pageCount: (n: number) => `${n} pages`,
    },
    notFound: { title: 'Page not found', body: 'The address changed, or the page does not exist.', home: 'Back home' },
    footer: { rights: '© Eddy Song', source: 'Source', rss: 'Subscribe (RSS)' },
  },
} as const;

export function getUi(lang: Lang) {
  return uiStrings[lang];
}

export function formatDate(date: Date, lang: Lang): string {
  return new Intl.DateTimeFormat(localeCodes[lang].date, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
