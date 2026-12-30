import type { Fixtures } from '../../../test/ssr-fixtures';
import { SearchButton } from './search-button';

export const fixtures: Fixtures = {
  SearchButton: () => <SearchButton shortcut="⌘K">Search projects</SearchButton>,
};
