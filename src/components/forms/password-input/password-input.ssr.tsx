import type { Fixtures } from '../../../test/ssr-fixtures';
import { PasswordInput } from './password-input';
import { PasswordRequirement, PasswordRequirements } from './password-requirement';
import { PasswordStrength } from './password-strength';

const requirements = () => (
  <PasswordRequirements>
    <PasswordRequirement met>A number</PasswordRequirement>
  </PasswordRequirements>
);

export const fixtures: Fixtures = {
  PasswordInput: () => <PasswordInput label="Password" defaultValue="secret" defaultRevealed />,
  PasswordRequirement: requirements,
  PasswordRequirements: requirements,
  PasswordStrength: () => <PasswordStrength level="good" />,
};
