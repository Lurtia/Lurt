import type { Fixtures } from '../../../test/ssr-fixtures';
import { SearchInput } from './search-input';

export const fixtures: Fixtures = {
  SearchInput: () => <SearchInput aria-label="Search" defaultValue="brand" shortcut="⌘K" />,
};
