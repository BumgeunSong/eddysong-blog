import type { uiStrings } from '~/i18n/ui';

type NavKey = keyof (typeof uiStrings)['kr']['nav'];

export interface NavItem {
  key: NavKey;
  path: string;
  exact?: boolean;
}

export const navItems: readonly NavItem[] = [
  { key: 'home', path: '', exact: true },
  { key: 'feed', path: 'feed/' },
  { key: 'books', path: 'books/' },
  { key: 'about', path: 'about/' },
];
