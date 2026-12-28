import * as Lurt from '../../../index';
import type { Fixtures } from '../../../test/ssr-fixtures';

const { TagsInput } = Lurt;

export const fixtures: Fixtures = {
  TagsInput: () => (
    <TagsInput label="Topics" name="topics" defaultValue={['Design']} suggestions={['Research']} />
  ),
};
