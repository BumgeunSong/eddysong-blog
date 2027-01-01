export type Section = 'feed' | 'books';

export const openSections: Readonly<Record<Section, boolean>> = {
  feed: false,
  books: false,
};

export function isSectionOpen(section: Section): boolean {
  return openSections[section];
}
