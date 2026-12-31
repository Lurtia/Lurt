import { Form } from '@base-ui/react/form';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { toSections } from './options';
import { keepLeaving, toRows } from './rows';
import { Select, type SelectOption, type SelectOptions } from './select';
import * as stories from './select.stories';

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

describe('Select props', () => {
  it('puts attributes and handlers on the trigger, next to its own', async () => {
    const onClick = vi.fn();
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const onKeyDown = vi.fn();
    render(
      <>
        <span id="note">A note.</span>
        <Select
          label="City"
          helper="Where you live."
          options={cities}
          id="city"
          data-testid="field"
          style={{ width: 100 }}
          title="Pick one"
          aria-describedby="note"
          onClick={onClick}
          onFocus={onFocus}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
        />
      </>,
    );
    expect(screen.getByTestId('field')).toBe(trigger());
    expect(trigger()).toHaveAttribute('id', 'city');
    expect(trigger()).toHaveAttribute('title', 'Pick one');
    expect(trigger()).toHaveStyle({ width: '100px' });
    expect(trigger()).toHaveAccessibleDescription('A note. Where you live.');

    await userEvent.tab();
    await userEvent.keyboard('x');
    await userEvent.tab();
    expect(onFocus).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalled();
    expect(onBlur).toHaveBeenCalled();
    await open();
    expect(onClick).toHaveBeenCalled();
  });

  it('forwards the ref of the hidden input', () => {
    const input = createRef<HTMLInputElement>();
    render(<Select label="City" name="city" options={cities} inputRef={input} />);
    expect(input.current).toHaveAttribute('name', 'city');
  });

  it('keeps a value the parent does not change', async () => {
    const onValueChange = vi.fn();
    render(<Select label="City" options={cities} value="ber" onValueChange={onValueChange} />);
    await open();
    await userEvent.click(screen.getByRole('option', { name: 'Lisbon' }));
    expect(onValueChange).toHaveBeenCalledWith('lis', expect.anything());
    expect(trigger()).toHaveTextContent('Berlin');
  });

  it('keeps its value when the change is canceled', async () => {
    render(
      <Select
        label="City"
        options={cities}
        defaultValue="ber"
        onValueChange={(_, details) => details.cancel()}
      />,
    );
    await open();
    await userEvent.click(screen.getByRole('option', { name: 'Lisbon' }));
    expect(trigger()).toHaveTextContent('Berlin');
  });

  it('can be opened from outside, and stays as the parent says', async () => {
    const onOpenChange = vi.fn();
    const view = render(
      <Select label="City" options={cities} open onOpenChange={onOpenChange} />,
    );
    await screen.findByRole('listbox');
    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    view.rerender(<Select label="City" options={cities} open={false} />);
    await closed();
  });

  it('starts open with defaultOpen', async () => {
    render(<Select label="City" options={cities} defaultOpen />);
    expect(await screen.findByRole('listbox')).toBeInTheDocument();
  });

  it('portals the menu into its container', async () => {
    const container = document.body.appendChild(document.createElement('div'));
    render(<Select label="City" options={cities} container={container} />);
    expect(container).toContainElement(await open());
    container.remove();
  });
});

describe('Select in a form', () => {
  const data = (form: HTMLFormElement) => [...new FormData(form)];

  it('goes back to its default on reset', async () => {
    const onValueChange = vi.fn();
    render(
      <form aria-label="Trip">
        <Select
          label="City"
          name="city"
          options={cities}
          defaultValue="waw"
          onValueChange={onValueChange}
        />
        <Select label="Stops" name="stops" options={cities} multiple searchable />
        <button type="reset">Reset</button>
      </form>,
    );
    const form = screen.getByRole<HTMLFormElement>('form');
    await open();
    await userEvent.click(screen.getByRole('option', { name: 'Lisbon' }));
    await closed();
    await userEvent.click(screen.getByRole('combobox', { name: 'Stops' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Berlin' }));
    await userEvent.keyboard('{Escape}');
    await closed();
    expect(data(form)).toEqual([
      ['city', 'lis'],
      ['stops', 'ber'],
    ]);
    onValueChange.mockClear();

    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(trigger()).toHaveTextContent('Warsaw'));
    expect(screen.getByRole('combobox', { name: 'Stops' })).toHaveTextContent('Choose an option');
    expect(data(form)).toEqual([['city', 'waw']]);
    // As with a native field, a reset is not a change.
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('keeps its value when the reset is canceled, or belongs to another form', async () => {
    render(
      <>
        <form id="trip" onReset={(event) => event.preventDefault()}>
          <button type="reset">Reset trip</button>
        </form>
        <form>
          <button type="reset">Reset other</button>
        </form>
        <Select label="City" name="city" form="trip" options={cities} defaultValue="waw" />
      </>,
    );
    await open();
    await userEvent.click(screen.getByRole('option', { name: 'Lisbon' }));
    await closed();
    for (const name of ['Reset trip', 'Reset other']) {
      await userEvent.click(screen.getByRole('button', { name }));
      await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
      expect(trigger()).toHaveTextContent('Lisbon');
    }
  });

  it('is reset by the form named in `form`', async () => {
    render(
      <>
        <form id="trip">
          <button type="reset">Reset</button>
        </form>
        <Select label="City" name="city" form="trip" options={cities} />
      </>,
    );
    await open();
    await userEvent.click(screen.getByRole('option', { name: 'Lisbon' }));
    await closed();
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(trigger()).toHaveTextContent('Choose an option'));
  });

  it('holds back a form while a required value is missing', async () => {
    const onSubmit = vi.fn((event) => event.preventDefault());
    render(
      <Form onSubmit={onSubmit}>
        <Select label="City" name="city" options={cities} required />
        <button>Send</button>
      </Form>,
    );
    expect(trigger()).toHaveAttribute('aria-required', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(trigger()).toHaveFocus();
    expect(trigger()).toHaveAttribute('aria-invalid', 'true');
    expect(trigger()).toHaveAccessibleDescription('Constraints not satisfied');

    await open();
    await userEvent.click(screen.getByRole('option', { name: 'Lisbon' }));
    await closed();
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).toHaveBeenCalled();
  });

  it('submits nothing while disabled', () => {
    render(
      <form aria-label="Trip">
        <Select label="City" name="city" options={cities} defaultValue="waw" disabled />
      </form>,
    );
    expect(data(screen.getByRole<HTMLFormElement>('form'))).toEqual([]);
  });
});

describe('Select content', () => {
  it('says there is nothing to pick, and describes the list with it', async () => {
    render(<Select label="City" options={[]} emptyMessage="Nowhere to go" />);
    const listbox = await open();
    expect(within(listbox).queryByRole('option')).not.toBeInTheDocument();
    expect(listbox).toHaveAccessibleDescription('Nowhere to go');
    await userEvent.keyboard('{Escape}');
    await closed();
    expect(trigger()).toHaveFocus();
  });

  it('has no heading for a group without options', async () => {
    render(<Select label="City" options={[{ label: 'Empty', options: [] }, ...cities]} />);
    await open();
    expect(screen.queryByText('Empty')).not.toBeInTheDocument();
  });

  it('follows its options while open', async () => {
    const view = render(<Select label="City" options={[]} defaultValue="lis" open />);
    // Until its option arrives, the value stands for itself.
    expect(screen.getByRole('combobox', { hidden: true })).toHaveTextContent('lis');
    view.rerender(<Select label="City" options={cities} defaultValue="lis" open />);
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(4));
    expect(screen.getByRole('option', { name: 'Lisbon' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('combobox', { hidden: true })).toHaveTextContent('Lisbon');
    expect(screen.queryByText('No results')).not.toBeInTheDocument();

    view.rerender(<Select label="City" options={food} defaultValue="lis" open />);
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(2));
    expect(screen.getByRole('group', { name: 'Fruit' })).toHaveTextContent('Apple');
    await waitFor(() => expect(screen.queryByText('Berlin')).not.toBeInTheDocument());

    view.rerender(<Select label="City" options={[]} defaultValue="lis" open />);
    await waitFor(() => expect(screen.queryByText('Apple')).not.toBeInTheDocument());
    expect(screen.queryByText('Fruit')).not.toBeInTheDocument();
    expect(screen.getByText('No results')).toBeInTheDocument();
  });

  it('does not mount a row again when a group beside it comes, goes or splits', async () => {
    const [ber, lis, waw] = cities as SelectOption[];
    const group = (...options: SelectOption[]) => ({ label: 'Fruit', options });
    const view = render(<Select label="City" options={[ber!, group(lis!), waw!]} open />);
    const list = await screen.findByRole('listbox');
    const row = (value: string) => list.querySelector(`[data-row="option:${value}"]`);
    const before = [row('ber'), row('waw')];

    // The loose options on both sides become one run, and two again.
    for (const options of [
      [ber!, waw!],
      [ber!, group(lis!), waw!],
    ]) {
      view.rerender(<Select label="City" options={options} open />);
      expect(row('ber')).toBe(before[0]);
      expect(row('waw')).toBe(before[1]);
    }

    // An option leaves from after a group just as another joins it.
    view.rerender(<Select label="City" options={[group(lis!), ber!]} open />);
    await waitFor(() => expect(row('waw')).toBeNull());
    const removed = vi.fn();
    const observer = new MutationObserver((records) => {
      for (const node of records.flatMap((record) => [...record.removedNodes])) {
        if (node instanceof HTMLElement && node.querySelector('[data-row="option:waw"]')) removed();
        if (node instanceof HTMLElement && node.dataset.row === 'option:waw') removed();
      }
    });
    observer.observe(list, { childList: true, subtree: true });
    view.rerender(<Select label="City" options={[group(lis!, waw!)]} open />);
    await waitFor(() => expect(row('ber')).toBeNull());
    observer.disconnect();
    expect(removed).not.toHaveBeenCalled();
  });

  it('keeps two groups with one label apart', async () => {
    const error = vi.spyOn(console, 'error');
    const [ber, lis] = cities as SelectOption[];
    render(
      <Select
        label="City"
        options={[
          { label: 'Fruit', options: [ber!] },
          { label: 'Fruit', options: [lis!] },
        ]}
        open
      />,
    );
    await screen.findByRole('listbox');
    expect(screen.getAllByRole('group', { name: 'Fruit' })).toHaveLength(2);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('takes hundreds of options', async () => {
    const many = Array.from({ length: 300 }, (_, index) => ({
      value: String(index),
      label: `Option ${index}`,
    }));
    render(<Select label="City" options={many} searchable />);
    await userEvent.click(trigger());
    await userEvent.type(await screen.findByRole('searchbox'), '299');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
  });

  it('reports how many options a search left, in words of your own', async () => {
    render(
      <Select
        label="City"
        options={cities}
        searchable
        resultsMessage={(count) => `Znaleziono: ${count}`}
      />,
    );
    await userEvent.click(trigger());
    const search = await screen.findByRole('searchbox');
    // Within the menu: an earlier test may have left an error announcement behind.
    const status = () => within(screen.getByRole('dialog')).getByRole('status');
    expect(status()).toHaveTextContent('');
    await userEvent.type(search, 'a');
    await waitFor(() => expect(status()).toHaveTextContent(/^Znaleziono: \d$/));
  });

  it('takes a translated search field', async () => {
    render(<Select label="City" options={cities} searchable searchPlaceholder="Szukaj" />);
    await userEvent.click(trigger());
    expect(await screen.findByRole('searchbox', { name: 'Szukaj' })).toHaveAttribute(
      'placeholder',
      'Szukaj',
    );
  });
});

describe('Select lifecycle', () => {
  it('works in Strict Mode', async () => {
    render(
      <StrictMode>
        <Select label="City" options={cities} searchable />
      </StrictMode>,
    );
    await userEvent.click(trigger());
    const search = await screen.findByRole('searchbox');
    await userEvent.type(search, 'zz');
    await waitFor(() => expect(screen.queryAllByRole('option')).toHaveLength(0));
    await userEvent.clear(search);
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(4));
    await userEvent.click(screen.getByRole('option', { name: 'Lisbon' }));
    expect(trigger()).toHaveTextContent('Lisbon');
    await closed();
  });

  it('takes being opened and closed quickly, and removed while open', async () => {
    const view = render(<Select label="City" options={cities} />);
    for (let index = 0; index < 4; index++) {
      await open();
      await userEvent.keyboard('{Escape}');
    }
    await open();
    view.unmount();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});

describe('Select accessibility', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('names the list and the search like the field', async () => {
    render(<Select aria-label="City" options={cities} searchable />);
    await userEvent.click(trigger());
    expect(await screen.findByRole('listbox')).toHaveAccessibleName('City');
    expect(screen.getByRole('dialog')).toHaveAccessibleName('City');
  });

  it('names the list by another element', async () => {
    render(
      <>
        <h2 id="heading">City</h2>
        <Select aria-labelledby="heading" options={cities} />
      </>,
    );
    expect(await open()).toHaveAccessibleName('City');
  });

  it.each([
    ['open', {}],
    ['open with groups', { options: food }],
    ['empty', { options: [] }],
    ['empty and searchable', { options: [], searchable: true }],
    ['invalid and multiple', { error: 'This field is required.', multiple: true }],
  ])('is accessible when %s', async (_, props) => {
    render(<Select label="City" options={cities} {...props} />);
    await userEvent.click(trigger());
    await screen.findByRole('listbox');
    await expectNoA11yViolations();
  });
});

describe('Select error', () => {
  it('announces an error that arrives, after the name of the field', async () => {
    const view = render(<Select label="City" options={cities} />);
    view.rerender(<Select label="City" options={cities} error="Pick a city." />);
    await waitFor(() =>
      expect(screen.getByText('City: Pick a city.')).toHaveAttribute('role', 'status'),
    );
  });
});

describe('rows of the list', () => {
  const rows = (options: SelectOptions) =>
    toRows([{ label: undefined, options: options as { value: string; label: string }[] }]);
  const names = (list: ReturnType<typeof rows>) =>
    list.map((row) => `${row.option!.value}${row.gone ? '!' : ''}`);
  const option = (value: string) => ({ value, label: value });

  it('keeps a row that is gone after the one it followed', () => {
    const before = rows(['a', 'b', 'c', 'd'].map(option));
    expect(names(keepLeaving(before, rows(['a', 'd', 'e'].map(option))))).toEqual([
      'a',
      'b!',
      'c!',
      'd',
      'e',
    ]);
    expect(names(keepLeaving(before, rows(['b', 'c'].map(option))))).toEqual([
      'a!',
      'b',
      'c',
      'd!',
    ]);
    expect(names(keepLeaving(before, []))).toEqual(['a!', 'b!', 'c!', 'd!']);
  });

  it('keeps a gone group in its place, and never splits one that stays', () => {
    const [a, b, x, y] = ['a', 'b', 'x', 'y'].map(option);
    const keys = (before: SelectOptions, after: SelectOptions) =>
      keepLeaving(toRows(toSections(before)), toRows(toSections(after))).map(
        (row) => `${row.option?.value ?? 'G'}${row.gone ? '!' : ''}`,
      );
    const group = (...options: SelectOption[]) => ({ label: 'G', options });
    expect(keys([a!, group(x!), b!], [a!, b!])).toEqual(['a', 'G!', 'x!', 'b']);
    // The loose row that followed `x` waits until the group has ended.
    expect(keys([group(x!), a!], [group(x!, y!)])).toEqual(['G', 'x', 'y', 'a!']);
  });
});

describe('Select with something before its labels', () => {
  const dot = (name: string) => <span data-testid={`dot-${name}`}>{name[0]}</span>;
  const statuses: SelectOptions = [
    { value: 'todo', label: 'To do', leading: dot('todo') },
    { value: 'done', label: 'Done', leading: dot('done') },
    { value: 'none', label: 'No status' },
  ];
  const status = () => screen.getByRole('combobox', { name: 'Status' });
  const inTrigger = () =>
    [...status().querySelectorAll('[data-text]:not([data-ending-style]) [data-testid]')].map(
      (element) => element.getAttribute('data-testid'),
    );

  it('shows it in the menu, hidden from the name of the option', async () => {
    const user = userEvent.setup();
    render(<Select label="Status" options={statuses} />);
    await user.click(status());
    const done = await screen.findByRole('option', { name: 'Done' });
    expect(within(done).getByTestId('dot-done').closest('[data-leading]')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    // A row without one keeps the room, so that the labels line up.
    const none = screen.getByRole('option', { name: 'No status' });
    expect(none.querySelector('[data-leading]')).toBeEmptyDOMElement();
    await expectNoA11yViolations();
  });

  it('shows that of the picked option in the trigger', async () => {
    const user = userEvent.setup();
    render(<Select label="Status" options={statuses} defaultValue="todo" />);
    expect(inTrigger()).toEqual(['dot-todo']);
    await user.click(status());
    await user.click(await screen.findByRole('option', { name: 'Done' }));
    await waitFor(() => expect(inTrigger()).toEqual(['dot-done']));
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
    await user.click(status());
    await user.click(await screen.findByRole('option', { name: 'No status' }));
    await waitFor(() => expect(inTrigger()).toEqual([]));
    expect(status()).toHaveTextContent('No status');
  });

  it('shows one before each of several picks', () => {
    render(<Select label="Status" options={statuses} multiple defaultValue={['todo', 'done']} />);
    expect(inTrigger()).toEqual(['dot-todo', 'dot-done']);
  });

  it('keeps it through a search', async () => {
    const user = userEvent.setup();
    render(<Select label="Status" options={statuses} searchable />);
    await user.click(status());
    await user.type(await screen.findByRole('searchbox', { name: 'Search…' }), 'don');
    await waitFor(() =>
      expect(screen.queryByRole('option', { name: 'To do' })).not.toBeInTheDocument(),
    );
    expect(
      within(screen.getByRole('option', { name: 'Done' })).getByTestId('dot-done'),
    ).toBeInTheDocument();
  });
});

describe('Select in a shadow root', () => {
  it('keeps the focus in the menu when the focused option is removed', async () => {
    const host = document.body.appendChild(document.createElement('div'));
    const root = host.attachShadow({ mode: 'open' });
    const inside = root.appendChild(document.createElement('div'));
    const select = (cities: string[]) => (
      <Select
        aria-label="City"
        options={cities.map((city) => ({ value: city, label: city }))}
        container={inside}
        open
      />
    );
    const view = render(select(['Berlin', 'Lima']), { container: inside });
    const shadow = within(inside);
    act(() => shadow.getByRole('option', { name: 'Berlin' }).focus());
    view.rerender(select(['Lima']));
    await waitFor(() =>
      expect(root.activeElement).toBe(inside.querySelector('[data-select-menu]')),
    );
  });
});
