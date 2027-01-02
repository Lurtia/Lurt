import type { Fixtures } from '../../../test/ssr-fixtures';
import { TabLink, TabLinks } from './tab-links';

const links = () => (
  <TabLinks aria-label="Project">
    <TabLink key="issues" href="/issues" current>
      Issues
    </TabLink>
  </TabLinks>
);

export const fixtures: Fixtures = { TabLinks: links, TabLink: links };
