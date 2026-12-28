import type { Fixtures } from '../../../test/ssr-fixtures';
import { RichTextEditor } from './rich-text-editor';

export const fixtures: Fixtures = {
  RichTextEditor: () => (
    <RichTextEditor label="Description" defaultValue="Some **text**." onUpload={async () => null} />
  ),
};
