import type { Fixtures } from '../../../test/ssr-fixtures';
import { MarkdownEditor } from './markdown-editor';

export const fixtures: Fixtures = {
  MarkdownEditor: () => (
    <MarkdownEditor
      label="Description"
      defaultValue="Some **text**."
      mentions={[{ id: 'ada', label: 'Ada' }]}
      renderPreview={(value) => value}
      onUpload={async () => null}
    />
  ),
};
