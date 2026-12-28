// Server-render fixtures, see src/test/ssr-fixtures.tsx.
import type { Fixtures } from '../../../test/ssr-fixtures';
import { PersonTag } from './person-tag';
import { Tag } from './tag';
import { TagGroup } from './tag-group';
import { tagVariants } from './tag-variants';

export const fixtures: Fixtures = {
  PersonTag: () => <PersonTag name="Ada Lovelace" />,
  Tag: () => <Tag tone="accent">Design</Tag>,
  TagGroup: () => (
    <TagGroup aria-label="Topics">
      <Tag key="a">Design</Tag>
    </TagGroup>
  ),
  tagVariants: () => <span className={tagVariants({ tone: 'info' })} />,
};
