import type { Fixtures } from '../../../test/ssr-fixtures';
import { headingVariants, textVariants } from './index';
import { Heading } from './heading';
import { Text } from './text';

export const fixtures: Fixtures = {
  Heading: () => <Heading level="h2">Billing</Heading>,
  Text: () => <Text tone="muted">Saved two minutes ago</Text>,
  headingVariants: () => <p className={headingVariants({ level: 'h3' })}>Billing</p>,
  textVariants: () => <span className={textVariants({ size: 'md' })}>Saved</span>,
};
