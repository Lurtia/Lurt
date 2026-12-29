import type { Fixtures } from '../../../test/ssr-fixtures';
import { ChatComposer } from './chat-composer';

export const fixtures: Fixtures = {
  ChatComposer: () => (
    <ChatComposer
      name="message"
      defaultValue="Here is the report"
      defaultAttachments={[{ id: 'report', name: 'report.pdf' }]}
    />
  ),
};
