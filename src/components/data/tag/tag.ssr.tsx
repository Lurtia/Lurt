// Server-render fixtures, see src/test/ssr-fixtures.tsx.
import type { Fixtures } from '../../../test/ssr-fixtures';
import { PersonTag } from './person-tag';
import { Tag } from './tag';
import { tagVariants } from './tag-variants';

export const fixtures: Fixtures = {
  PersonTag: () => <PersonTag name="Ada Lovelace" />,
  Tag: () => <Tag tone="accent">Design</Tag>,
  tagVariants: () => <span className={tagVariants({ tone: 'info' })} />,
};
