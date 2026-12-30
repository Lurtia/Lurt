import type { Fixtures } from '../../../test/ssr-fixtures';
import { Link } from './link';
import { linkVariants } from './link-variants';

export const fixtures: Fixtures = {
  Link: () => (
    <Link href="/docs" variant="external">
      Docs
    </Link>
  ),
  linkVariants: () => <a className={linkVariants({ variant: 'quiet' })} href="#x" />,
};
