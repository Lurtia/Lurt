// Server-render fixtures, see src/test/ssr-fixtures.tsx.
import type { Fixtures } from '../../../test/ssr-fixtures';
import { ChoiceChip } from './choice-chip';
import { PersonTag } from './person-tag';
import { Tag } from './tag';
import { TagGroup } from './tag-group';
import { choiceChipVariants, tagVariants } from './tag-variants';

export const fixtures: Fixtures = {
  ChoiceChip: () => <ChoiceChip defaultPressed>Design</ChoiceChip>,
  PersonTag: () => <PersonTag name="Ada Lovelace" />,
  Tag: () => <Tag tone="accent">Design</Tag>,
  TagGroup: () => (
    <TagGroup aria-label="Topics">
      <Tag key="a">Design</Tag>
    </TagGroup>
  ),
  choiceChipVariants: () => <span className={choiceChipVariants({ size: 'md' })} />,
  tagVariants: () => <span className={tagVariants({ tone: 'info' })} />,
};
