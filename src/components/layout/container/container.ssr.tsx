import type { Fixtures } from '../../../test/ssr-fixtures';
import { Container } from './container';

export const fixtures: Fixtures = {
  Container: () => <Container render={<main />}>Page</Container>,
};
