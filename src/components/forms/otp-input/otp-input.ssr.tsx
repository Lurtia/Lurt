import type { Fixtures } from '../../../test/ssr-fixtures';
import { OtpInput } from './otp-input';

export const fixtures: Fixtures = {
  OtpInput: () => <OtpInput label="Verification code" defaultValue="482" helper="Six digits." />,
};
