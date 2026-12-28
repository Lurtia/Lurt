import type { Fixtures } from '../../../test/ssr-fixtures';
import { PasswordInput } from './password-input';

export const fixtures: Fixtures = {
  PasswordInput: () => <PasswordInput label="Password" defaultValue="secret" defaultRevealed />,
};
