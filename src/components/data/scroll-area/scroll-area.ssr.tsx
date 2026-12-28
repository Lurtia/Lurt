import { type Fixtures } from '../../../test/ssr-fixtures';
import { ScrollArea } from './scroll-area';

export const fixtures: Fixtures = {
  ScrollArea: () => (
    <ScrollArea aria-label="Files" orientation="both">
      Roadmap.pdf
    </ScrollArea>
  ),
};
