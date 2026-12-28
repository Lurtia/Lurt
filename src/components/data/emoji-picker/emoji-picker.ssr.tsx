// Server-render fixtures, see src/test/ssr-fixtures.tsx.
import type { Fixtures } from '../../../test/ssr-fixtures';
import { EmojiPicker } from './emoji-picker';

export const fixtures: Fixtures = {
  EmojiPicker: () => <EmojiPicker />,
};
