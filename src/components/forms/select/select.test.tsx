import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Select, type SelectOptions } from './select';

const cities: SelectOptions = [
  { value: 'ber', label: 'Berlin' },
  { value: 'lis', label: 'Lisbon' },
  { value: 'waw', label: 'Warsaw' },
  { value: 'old', label: 'Atlantis', disabled: true },
];

const food: SelectOptions = [
  { label: 'Fruit', options: [{ value: 'apple', label: 'Apple' }] },
  { label: 'Vegetables', options: [{ value: 'carrot', label: 'Carrot' }] },
];

const trigger = () => screen.getByRole('combobox', { name: 'City' });
const open = async () => {
  await userEvent.click(trigger());
  return screen.findByRole('listbox');
};
const closed = () => waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());

describe('Select', () => {
  it('shows the placeholder and is named by its label', () => {
    render(<Select label="City" helper="Where you live." options={cities} />);
    expect(trigger()).toHaveTextContent('Choose an option');
    expect(trigger()).toHaveAttribute('data-placeholder');
    expect(trigger()).toHaveClass('h-8', 'field-border', 'motion-state');
    expect(trigger()).toHaveAccessibleDescription('Where you live.');
  });

  it('takes a name, a ref and a class without a visible label', () => {
    const ref = createRef<HTMLButtonElement>();
    const { container } = render(
      <Select aria-label="City" options={cities} ref={ref} className="w-40" size="lg" />,
    );
    expect(ref.current).toBe(trigger());
    expect(trigger()).toHaveClass('h-12');
    expect(container.firstChild).toHaveClass('w-40');
  });

  it('opens a menu as wide as the field, centred on it', async () => {
    render(<Select label="City" options={cities} />);
    const popup = (await open()).closest('[data-align]');
    expect(popup).toHaveAttribute('data-align', 'center');
    expect(popup).toHaveClass('w-(--anchor-width)', 'min-w-40', 'motion-pop');
  });

  it('picks an option and shows its label, uncontrolled', async () => {
    const onValueChange = vi.fn();
    render(<Select label="City" options={cities} onValueChange={onValueChange} />);
    const listbox = await open();
    expect(within(listbox).getAllByRole('option')).toHaveLength(4);
    await userEvent.click(screen.getByRole('option', { name: 'Lisbon' }));
    expect(onValueChange).toHaveBeenCalledWith('lis', expect.anything());
    expect(trigger()).toHaveTextContent('Lisbon');
    await closed();
  });

  it('works controlled', async () => {
    function Controlled() {
      const [value, setValue] = useState<string | null>('ber');
      return (
        <>
          <Select label="City" options={cities} value={value} onValueChange={setValue} />
          <button onClick={() => setValue('waw')}>Move</button>
        </>
      );
    }
    render(<Controlled />);
    expect(trigger()).toHaveTextContent('Berlin');
    await userEvent.click(screen.getByRole('button', { name: 'Move' }));
    expect(trigger()).toHaveTextContent('Warsaw');
  });

  it('is operable with the keyboard and closes with Escape', async () => {
    render(<Select label="City" options={cities} />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await screen.findByRole('listbox');
    await waitFor(() => expect(screen.getByRole('option', { name: 'Berlin' })).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(trigger()).toHaveTextContent('Lisbon');
    await closed();

    await userEvent.keyboard('{Enter}');
    await screen.findByRole('listbox');
    await userEvent.keyboard('{Escape}');
    await closed();
    expect(trigger()).toHaveFocus();
  });

  it('does not pick a disabled option', async () => {
    const onValueChange = vi.fn();
    render(<Select label="City" options={cities} onValueChange={onValueChange} />);
    await open();
    await userEvent.click(screen.getByRole('option', { name: 'Atlantis' }));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('does not open when disabled', async () => {
    render(<Select label="City" options={cities} disabled />);
    await userEvent.click(trigger());
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('marks an error', () => {
    render(<Select label="City" options={cities} error="This field is required." />);
    expect(trigger()).toHaveAttribute('data-invalid');
    expect(trigger()).toHaveAccessibleDescription('This field is required.');
  });

  it('groups options under headings', async () => {
    render(<Select label="City" options={food} />);
    await open();
    expect(screen.getByRole('group', { name: 'Fruit' })).toHaveTextContent('Apple');
    expect(screen.getByRole('group', { name: 'Vegetables' })).toHaveTextContent('Carrot');
  });

  it('picks several options and stays open', async () => {
    const onValueChange = vi.fn();
    render(
      <Select
        label="City"
        options={cities}
        multiple
        defaultValue={['ber']}
        onValueChange={onValueChange}
      />,
    );
    const listbox = await open();
    expect(listbox).toHaveAttribute('aria-multiselectable', 'true');
    await userEvent.click(screen.getByRole('option', { name: 'Warsaw' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['ber', 'waw'], expect.anything());
    expect(screen.getByRole('option', { name: 'Warsaw' })).toHaveAttribute('aria-selected', 'true');
    expect(trigger()).toHaveTextContent('Berlin, Warsaw');
    await userEvent.click(screen.getByRole('option', { name: 'Berlin' }));
    expect(trigger()).toHaveTextContent('Warsaw');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('filters while searching and picks with Enter', async () => {
    const onValueChange = vi.fn();
    render(<Select label="City" options={cities} searchable onValueChange={onValueChange} />);
    await userEvent.click(trigger());
    const search = await screen.findByRole('searchbox', { name: 'Search…' });
    await waitFor(() => expect(search).toHaveFocus());

    await userEvent.keyboard('lis');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
    expect(screen.getByRole('option')).toHaveTextContent('Lisbon');
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledWith('lis', expect.anything());
    expect(trigger()).toHaveTextContent('Lisbon');
    await closed();
  });

  it('says when nothing matches, and starts over after closing', async () => {
    render(<Select label="City" options={cities} searchable emptyMessage="No such city" />);
    await userEvent.click(trigger());
    await userEvent.type(await screen.findByRole('searchbox', { name: 'Search…' }), 'zz');
    expect(await screen.findByText('No such city')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryAllByRole('option')).toHaveLength(0));
    await waitFor(() => expect(screen.queryByText('Berlin')).not.toBeInTheDocument());

    await userEvent.keyboard('{Escape}');
    await closed();
    await open();
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(4));
    expect(screen.getByRole('searchbox', { name: 'Search…' })).toHaveValue('');
  });

  it('drops the heading of a group the search empties', async () => {
    render(<Select label="City" options={food} searchable />);
    await userEvent.click(trigger());
    await userEvent.type(await screen.findByRole('searchbox', { name: 'Search…' }), 'carr');
    await waitFor(() => expect(screen.queryByText('Fruit')).not.toBeInTheDocument());
    expect(screen.getByRole('group', { name: 'Vegetables' })).toHaveTextContent('Carrot');
  });

  it('submits its value with a form', async () => {
    const onSubmit = vi.fn();
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(new FormData(event.currentTarget).get('city'));
        }}
      >
        <Select label="City" name="city" options={cities} defaultValue="waw" />
        <button>Send</button>
      </form>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).toHaveBeenCalledWith('waw');
  });
});
