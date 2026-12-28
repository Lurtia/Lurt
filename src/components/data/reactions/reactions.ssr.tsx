// Server-render fixtures, see src/test/ssr-fixtures.tsx.
import type { Fixtures } from '../../../test/ssr-fixtures';
import { Reactions } from './reactions';

export const fixtures: Fixtures = {
  Reactions: () => (
    <Reactions defaultValue={[{ emoji: '👍', count: 2, reacted: true, users: ['Ada', 'You'] }]} />
  ),
};
