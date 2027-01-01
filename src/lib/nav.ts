import type { uiStrings } from '~/i18n/ui';
import { isSectionOpen, type Section } from '~/site.config';

type NavKey = keyof (typeof uiStrings)['kr']['nav'];

export interface NavItem {
  key: NavKey;
  path: string;
  exact?: boolean;
  section?: Section;
}

export const navItems: readonly NavItem[] = [
  { key: 'home', path: '', exact: true },
  { key: 'feed', path: 'feed/', section: 'feed' },
  { key: 'books', path: 'books/', section: 'books' },
  { key: 'about', path: 'about/' },
];

export const visibleNavItems = navItems.filter((item) => !item.section || isSectionOpen(item.section));
