/**
 * 독서 기록 데이터. 지금 값은 모두 placeholder다.
 * 실제 데이터로 교체할 때 이 파일만 바꾼다. (나중에 JSON이나 외부 출처로 옮겨도 타입만 유지하면 된다.)
 */
export interface Book {
  title: string;
  author: string;
  /** 다 읽은 날 (YYYY-MM-DD) */
  finishedAt: string;
  pages: number;
  /** 1~5 */
  rating: 1 | 2 | 3 | 4 | 5;
  /** 표지 대체 그래픽의 배경색 (흑백 팔레트) */
  coverTone: 'ink' | 'paper' | 'gray';
}

export const books: Book[] = [
  { title: '예시 책 A', author: '저자 가', finishedAt: '2026-12-02', pages: 320, rating: 5, coverTone: 'ink' },
  { title: '예시 책 B', author: '저자 나', finishedAt: '2026-10-18', pages: 256, rating: 4, coverTone: 'gray' },
  { title: '예시 책 C', author: '저자 다', finishedAt: '2026-08-07', pages: 412, rating: 3, coverTone: 'paper' },
  { title: '예시 책 D', author: '저자 라', finishedAt: '2026-05-21', pages: 188, rating: 4, coverTone: 'ink' },
  { title: '예시 책 E', author: '저자 마', finishedAt: '2026-02-14', pages: 296, rating: 5, coverTone: 'gray' },
  { title: '예시 책 F', author: '저자 바', finishedAt: '2025-11-30', pages: 344, rating: 4, coverTone: 'paper' },
  { title: '예시 책 G', author: '저자 사', finishedAt: '2025-09-09', pages: 224, rating: 3, coverTone: 'ink' },
  { title: '예시 책 H', author: '저자 아', finishedAt: '2025-04-26', pages: 380, rating: 5, coverTone: 'gray' },
];

export interface YearBooks {
  year: string;
  books: Book[];
}

export function groupBooksByYear(allBooks: Book[]): YearBooks[] {
  const booksNewestFirst = [...allBooks].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));
  const booksByYear = new Map<string, Book[]>();
  for (const book of booksNewestFirst) {
    const year = book.finishedAt.slice(0, 4);
    booksByYear.set(year, [...(booksByYear.get(year) ?? []), book]);
  }
  return [...booksByYear.entries()].map(([year, yearBooks]) => ({ year, books: yearBooks }));
}
