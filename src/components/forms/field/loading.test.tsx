import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import { InputGroup } from '../input-group';
import { PasswordInput } from '../password-input';
import { Select } from '../select';
import { TagsInput } from '../tags-input';
import { TextField } from '../text-field';
import { Textarea } from '../textarea';
import { Field } from './field';
import * as stories from './loading.stories';

/** Long enough for an announcement, which is delayed twice. */
const announced = () => act(() => new Promise((resolve) => setTimeout(resolve, 300)));
const announcements = () =>
  screen
    .queryAllByRole('status')
    .map((region) => region.textContent)
    .filter(Boolean);

// An announcement outlives the field that made it.
beforeEach(() => {
  for (const region of document.querySelectorAll('body > [role="status"]')) region.remove();
});

const line = () => document.querySelector('[data-field-loading]');
const busy = () => document.querySelectorAll('[aria-busy="true"]');

interface Loading {
  loading?: boolean;
  loadingLabel?: string;
}

const options = [{ value: 'berlin', label: 'Berlin' }];

const fields: [string, (props: Loading) => ReactElement][] = [
  ['TextField', (props) => <TextField aria-label="Query" {...props} />],
  ['Textarea', (props) => <Textarea aria-label="Note" {...props} />],
  ['PasswordInput', (props) => <PasswordInput aria-label="Password" {...props} />],
  ['Select', (props) => <Select aria-label="City" options={options} {...props} />],
  ['TagsInput', (props) => <TagsInput aria-label="Topics" {...props} />],
  ['InputGroup', (props) => <InputGroup aria-label="Website" {...props} />],
];

describe('a loading field', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it.each(fields)('%s marks its control busy and draws a line', (_, field) => {
    const { rerender } = render(field({}));
    expect(line()).toBeNull();
    expect(busy()).toHaveLength(0);

    rerender(field({ loading: true }));
    expect(busy()).toHaveLength(1);
    expect(line()).toHaveAttribute('aria-hidden', 'true');

    rerender(field({ loading: false }));
    expect(line()).toBeNull();
    expect(busy()).toHaveLength(0);
  });

  it.each(fields)('%s says once that it started loading', async (_, field) => {
    const { rerender } = render(field({}));
    rerender(field({ loading: true, loadingLabel: 'Searching' }));
    await announced();
    expect(announcements()).toEqual(['Searching']);
  });

  it('says "Loading" by default, and nothing with an empty label', async () => {
    const { rerender } = render(<TextField aria-label="Query" />);
    rerender(<TextField aria-label="Query" loading loadingLabel="" />);
    await announced();
    expect(announcements()).toEqual([]);

    rerender(<TextField aria-label="Query" />);
    rerender(<TextField aria-label="Query" loading />);
    await announced();
    expect(announcements()).toEqual(['Loading']);
  });

  it('keeps the search field of a select busy too, without saying it twice', async () => {
    const user = userEvent.setup();
    const select = (loading: boolean) => (
      <Select aria-label="City" options={options} searchable loading={loading} />
    );
    const { rerender } = render(select(false));
    await user.click(screen.getByRole('combobox', { name: 'City' }));
    // The popup opens a frame after the click.
    await screen.findByRole('searchbox');
    rerender(select(true));
    expect(screen.getByRole('searchbox')).toHaveAttribute('aria-busy', 'true');
    expect(document.querySelectorAll('[data-field-loading]')).toHaveLength(2);
    await announced();
    expect(announcements()).toEqual(['Loading']);
  });
});

describe('a field that is validating', () => {
  const field = (message?: string, control = <TextField />) => (
    <Field label="Email" status="validating" message={message}>
      {control}
    </Field>
  );

  it('marks its control busy and draws the line in it', () => {
    render(field('Checking…'));
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-busy', 'true');
    expect(document.querySelectorAll('[data-field-loading]')).toHaveLength(1);
  });

  it('leaves the announcement to its message', async () => {
    const { rerender } = render(
      <Field label="Email">
        <TextField />
      </Field>,
    );
    rerender(field('Checking availability…'));
    await announced();
    expect(announcements()).toEqual(['Email: Checking availability…']);
  });

  it('lets the control say it where there is no message', async () => {
    const { rerender } = render(
      <Field label="Email">
        <TextField />
      </Field>,
    );
    rerender(field());
    await announced();
    expect(announcements()).toEqual(['Loading']);
  });

  it('lets a control turn its own line off', () => {
    render(field('Checking…', <TextField loading={false} />));
    expect(line()).toBeNull();
  });
});
