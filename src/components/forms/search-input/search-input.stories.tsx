import type { Meta, StoryObj } from '@storybook/react-vite';
import { Funnel, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';

import { EmptyState } from '../../feedback/empty-state';
import { Button } from '../button';
import { SearchInput } from './search-input';

const variants = ['outline', 'filled'] as const;
const sizes = ['sm', 'md', 'lg'] as const;
const states = ['default', 'hover', 'focus', 'filled', 'loading', 'disabled', 'error'] as const;
const columns = variants.flatMap((variant) => sizes.map((size) => ({ variant, size })));

const meta = {
  title: 'Forms/SearchInput',
  component: SearchInput,
  args: {
    'aria-label': 'Search',
    placeholder: 'Search',
    variant: 'outline',
    size: 'sm',
  },
  argTypes: {
    variant: { control: 'inline-radio', options: variants },
    size: { control: 'inline-radio', options: sizes },
    placeholder: { control: 'text' },
    label: { control: 'text' },
    helper: { control: 'text' },
    error: { control: 'text' },
    shortcut: { control: 'text' },
    shortcutLabel: { control: 'text' },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean' },
    loading: { control: 'boolean' },
    clearLabel: { control: 'text' },
  },
  decorators: [
    (Story) => (
      <div className="w-max max-w-full rounded-xl bg-surface p-6 has-[[data-matrix]]:max-w-none">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SearchInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="w-60 max-w-full">
      <SearchInput {...args} />
    </div>
  ),
};

/** The matrix of the Figma page, with a row for an error. */
export const AllStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-state-cell='hover'] [data-field-control]"],
      // The control shows focus through :has(input:focus).
      focus: ["[data-state-cell='focus'] input"],
    },
  },
  render: () => (
    <div data-matrix="" className="grid grid-cols-[repeat(6,240px)] gap-x-6 gap-y-8">
      {columns.map(({ variant, size }) => (
        <span key={variant + size} className="text-body-xs-semibold text-text-muted capitalize">
          {variant} {size.toUpperCase()}
        </span>
      ))}
      {states.flatMap((state) =>
        columns.map(({ variant, size }) => (
          <div
            key={`${state}-${variant}-${size}`}
            data-state-cell={state}
            data-testid={`${state}-${variant}-${size}`}
          >
            <SearchInput
              variant={variant}
              size={size}
              aria-label={`Search, ${state}, ${variant} ${size}`}
              defaultValue={['focus', 'filled', 'loading', 'error'].includes(state) ? 'brand' : ''}
              error={state === 'error' || undefined}
              loading={state === 'loading'}
              loadingLabel=""
              disabled={state === 'disabled'}
            />
          </div>
        )),
      )}
    </div>
  ),
};

/** A key cap says there is a shortcut until something is typed. */
export const Shortcut: Story = {
  render: () => (
    <div className="flex w-70 max-w-full flex-col gap-3">
      {sizes.map((size) => (
        <SearchInput
          key={size}
          size={size}
          aria-label={`Search, ${size}`}
          shortcut="⌘K"
          shortcutLabel="Command K"
          aria-keyshortcuts="Meta+K"
        />
      ))}
    </div>
  ),
};

/** Typing brings in the clear button and the line, as a search of your own would. */
function Searching() {
  const [query, setQuery] = useState('');
  const [found, setFound] = useState('');
  const loading = query !== found;

  useEffect(() => {
    const timer = setTimeout(() => setFound(query), query ? 1200 : 0);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="flex w-80 max-w-full flex-col gap-3">
      <SearchInput
        size="md"
        aria-label="Search files"
        shortcut="⌘K"
        shortcutLabel="Command K"
        value={query}
        onValueChange={setQuery}
        loading={loading}
      />
      <Button variant="outline" onClick={() => setQuery('')}>
        Reset
      </Button>
    </div>
  );
}

export const Motion: Story = { render: () => <Searching /> };

/** A reset brings back how the field began, and its clear button. */
export const InForm: Story = {
  render: () => (
    <form
      className="flex w-70 max-w-full flex-col gap-3"
      onSubmit={(event) => event.preventDefault()}
    >
      <SearchInput size="md" label="Customer" name="query" defaultValue="brand" />
      <div className="flex justify-end gap-2">
        <Button size="md" variant="ghost" type="reset">
          Reset
        </Button>
        <Button size="md" type="submit">
          Search
        </Button>
      </div>
    </form>
  ),
};

export const LongContent: Story = {
  render: () => (
    <div className="flex w-60 max-w-full flex-col gap-3">
      <SearchInput
        label="Search everything that was ever written down"
        defaultValue="a very long query that does not fit in the field at all"
        helper="Names, files and pages."
        loading
        loadingLabel=""
      />
      <SearchInput
        aria-label="Search"
        placeholder="Search customers, invoices and notes"
        shortcut="⌘K"
        shortcutLabel="Command K"
      />
    </div>
  ),
};

function NoResults() {
  const [query, setQuery] = useState('quartz');
  return (
    <div className="flex w-90 max-w-full flex-col gap-4 rounded-xl bg-surface-raised p-6 shadow-elevation-1">
      <SearchInput
        variant="filled"
        size="md"
        aria-label="Search files"
        value={query}
        onValueChange={setQuery}
      />
      <EmptyState
        density="compact"
        variant="no-results"
        title={query ? `No results for “${query}”` : 'No results'}
        description="Check the spelling or try a shorter word."
      />
    </div>
  );
}

export const Examples: Story = {
  render: () => (
    <div className="flex w-200 max-w-full flex-col items-center gap-8">
      <div className="flex w-full flex-wrap items-center gap-2 rounded-full bg-surface-raised py-2 ps-6 pe-2 shadow-soft-4 max-sm:rounded-xl">
        <h2 className="flex-1 text-heading-h5 text-text">Customers</h2>
        <SearchInput
          variant="filled"
          size="md"
          className="w-70 max-w-full"
          aria-label="Search customers"
          shortcut="⌘K"
          shortcutLabel="Command K"
        />
        <Button size="md" variant="ghost" leadingIcon={<Funnel />}>
          Filter
        </Button>
        <Button size="md" leadingIcon={<Plus />}>
          Add customer
        </Button>
      </div>
      <NoResults />
    </div>
  ),
};
