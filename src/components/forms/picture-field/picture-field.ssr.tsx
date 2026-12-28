import type { Fixtures } from '../../../test/ssr-fixtures';
import { PictureField } from './picture-field';

export const fixtures: Fixtures = {
  PictureField: () => (
    <PictureField label="Profile photo" defaultValue="/photo.png" helper="Square" name="photo" />
  ),
};
