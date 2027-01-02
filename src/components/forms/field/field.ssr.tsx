import type { Fixtures } from '../../../test/ssr-fixtures';
import { TextField } from '../text-field';
import { Field } from './field';
import { Form } from './form';

export const fixtures: Fixtures = {
  Field: () => (
    <Field
      label="Email"
      description="Your work address."
      message="Taken."
      status="invalid"
      required
    >
      <TextField />
    </Field>
  ),
  Form: () => (
    <Form>
      <Field label="Name">
        <TextField name="name" />
      </Field>
    </Form>
  ),
};
