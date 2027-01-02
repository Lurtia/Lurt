import { Form } from '@base-ui/react/form';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Check, CircleCheck, Copy, Mail, Search, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { Button } from '../button';
import { InputAddon } from './input-addon';
import { InputAddonButton, InputAddonIconButton } from './input-addon-button';
import { InputAddonSelect } from './input-addon-select';
import { InputGroup } from './input-group';

const sizes = ['sm', 'md', 'lg'] as const;
const states = ['default', 'hover', 'focus', 'filled', 'error', 'disabled', 'loading'] as const;

const currencies = [
  { value: 'usd', label: 'USD' },
  { value: 'eur', label: 'EUR' },
  { value: 'gbp', label: 'GBP' },
];

const periods = [
  { value: 'days', label: 'days' },
  { value: 'weeks', label: 'weeks' },
  { value: 'months', label: 'months' },
];

const copy = (
  <InputAddonIconButton aria-label="Copy address">
    <Copy />
  </InputAddonIconButton>
);

const meta = {
  title: 'Forms/InputGroup',
  component: InputGroup,
  args: {
    label: 'Website',
    helper: 'Where visitors find you.',
    placeholder: 'yoursite.com',
    size: 'sm',
    leadingAddon: <InputAddon>https://</InputAddon>,
    trailingAddon: copy,
  },
  argTypes: {
    size: { control: 'inline-radio', options: sizes },
    label: { control: 'text' },
    helper: { control: 'text' },
    error: { control: 'text' },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
    leadingAddon: { control: false },
    trailingAddon: { control: false },
  },
  decorators: [
    (Story) => (
      <div className="w-max max-w-full rounded-xl bg-surface p-6 has-[[data-matrix]]:max-w-none">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof InputGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="w-80 max-w-full">
      <InputGroup {...args} />
    </div>
  ),
};

export const AllStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-state-cell='hover'] [data-field-control]"],
      // The control shows focus through :has(input:focus).
      focus: ["[data-state-cell='focus'] [data-input-group-input]"],
    },
  },
  render: () => (
    <div data-matrix="" className="grid grid-cols-[repeat(3,320px)] gap-x-10 gap-y-9">
      {sizes.map((size) => (
        <span key={size} className="text-center text-body-xs-semibold text-text-muted uppercase">
          {size}
        </span>
      ))}
      {states.flatMap((state) =>
        sizes.map((size) => (
          <div key={`${size}-${state}`} data-state-cell={state}>
            <InputGroup
              size={size}
              label="Website"
              placeholder="yoursite.com"
              helper="Where visitors find you."
              defaultValue={state === 'default' || state === 'hover' ? '' : 'lurt.dev'}
              error={state === 'error' ? 'Enter a full domain.' : undefined}
              disabled={state === 'disabled'}
              loading={state === 'loading'}
              leadingAddon={<InputAddon>https://</InputAddon>}
              trailingAddon={copy}
            />
          </div>
        )),
      )}
    </div>
  ),
};

const types = ['Text', 'Icon', 'Button', 'Icon button', 'Select'] as const;

function addon(type: (typeof types)[number]) {
  if (type === 'Text') return <InputAddon>https://</InputAddon>;
  if (type === 'Icon') {
    return (
      <InputAddon variant="icon">
        <Mail />
      </InputAddon>
    );
  }
  if (type === 'Button') return <InputAddonButton>Copy</InputAddonButton>;
  if (type === 'Icon button') return copy;
  return <InputAddonSelect aria-label="Currency" options={currencies} defaultValue="usd" />;
}

/** Each addon in each size, inside a group that is on or off. */
export const Addons: Story = {
  render: () => (
    <div data-matrix="" className="grid w-max grid-cols-[repeat(5,180px)] items-center gap-4">
      {types.map((type) => (
        <span key={type} className="text-body-xs-semibold text-text-muted">
          {type}
        </span>
      ))}
      {sizes.flatMap((size) =>
        [false, true].flatMap((disabled) =>
          types.map((type) => (
            <InputGroup
              key={`${size}-${disabled}-${type}`}
              size={size}
              disabled={disabled}
              aria-label={`${type}, ${size}${disabled ? ', off' : ''}`}
              leadingAddon={addon(type)}
            />
          )),
        ),
      )}
    </div>
  ),
};

function Panel({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="flex w-full max-w-100 flex-col gap-4 rounded-xl bg-surface-raised p-6 shadow-elevation-1">
      <div className="flex flex-col gap-1">
        <h2 className="text-heading-h4 text-text">{title}</h2>
        <p className="text-body-sm text-text-muted">{text}</p>
      </div>
      {children}
    </section>
  );
}

export const Examples: Story = {
  render: function Render() {
    const [query, setQuery] = useState('tokens');
    const [copied, setCopied] = useState(false);
    return (
      <div className="flex flex-wrap items-start gap-8">
        <Panel title="Project address" text="Shown on invoices and shared pages.">
          <InputGroup
            size="md"
            label="Website"
            defaultValue="lurt.dev"
            leadingAddon={<InputAddon>https://</InputAddon>}
            trailingAddon={copy}
          />
          <InputGroup
            size="md"
            label="Public page"
            helper="This name is free."
            defaultValue="anna"
            leadingAddon={<InputAddon>lurt.dev/</InputAddon>}
            trailingAddon={
              <InputAddon variant="icon">
                <CircleCheck />
              </InputAddon>
            }
          />
          <InputGroup
            size="md"
            label="Custom domain"
            error="Add the ending, such as .dev or .com."
            defaultValue="lurt"
            leadingAddon={<InputAddon>https://</InputAddon>}
          />
        </Panel>
        <Panel title="New invoice" text="Amounts are before tax.">
          <InputGroup
            size="md"
            label="Unit price"
            inputMode="decimal"
            defaultValue="48.00"
            leadingAddon={<InputAddon>$</InputAddon>}
            trailingAddon={
              <InputAddonSelect aria-label="Currency" options={currencies} defaultValue="usd" />
            }
          />
          <InputGroup
            size="md"
            label="Discount"
            inputMode="decimal"
            defaultValue="10"
            trailingAddon={<InputAddon>%</InputAddon>}
          />
          <InputGroup
            size="md"
            label="Due in"
            inputMode="numeric"
            defaultValue="14"
            trailingAddon={
              <InputAddonSelect aria-label="Period" options={periods} defaultValue="days" />
            }
          />
          <Button size="md" className="w-full">
            Create invoice
          </Button>
        </Panel>
        <Panel title="Stay in the loop" text="One short email a month.">
          <InputGroup
            size="lg"
            label="Email"
            type="email"
            placeholder="you@company.com"
            leadingAddon={
              <InputAddon variant="icon">
                <Mail />
              </InputAddon>
            }
            trailingAddon={<InputAddonButton variant="primary">Subscribe</InputAddonButton>}
          />
          <InputGroup
            size="lg"
            label="Share link"
            helper="Anyone with the link can view."
            readOnly
            defaultValue="lurt.dev/s/8f2k"
            trailingAddon={
              <InputAddonButton onClick={() => setCopied(true)}>
                {copied ? 'Copied' : 'Copy link'}
              </InputAddonButton>
            }
          />
          <InputGroup
            label="Search docs"
            type="search"
            value={query}
            onValueChange={setQuery}
            leadingAddon={
              <InputAddon variant="icon">
                <Search />
              </InputAddon>
            }
            trailingAddon={
              query ? (
                <InputAddonIconButton aria-label="Clear" onClick={() => setQuery('')}>
                  <X />
                </InputAddonIconButton>
              ) : null
            }
          />
        </Panel>
      </div>
    );
  },
};

/** Long words, a long addon and nothing at all. */
export const Content: Story = {
  render: () => (
    <div className="flex w-80 max-w-full flex-col gap-4">
      <InputGroup
        label="Supercalifragilisticexpialidocious_address_of_a_project_with_no_spaces"
        helper="Averylonghelpertextwithoutasinglespacewhichhastowrapsomewhereinsidethefield."
        defaultValue="averyveryveryverylongvaluethatdoesnotfitinthefield.example.com"
        leadingAddon={<InputAddon>https://subdomain.averylongcompanyname.example.com/</InputAddon>}
        trailingAddon={<InputAddon>.averylongtopleveldomain</InputAddon>}
      />
      <InputGroup aria-label="Nothing around it" />
      <InputGroup
        aria-label="Empty addons"
        leadingAddon={<InputAddon />}
        trailingAddon={<InputAddon></InputAddon>}
      />
    </div>
  ),
};

const units = [
  { key: 'short', label: '.io' },
  { key: 'long', label: '.example.com' },
];

/** Every change that the field eases through, one button each. */
export const Motion: Story = {
  render: function Render() {
    const [on, setOn] = useState<Record<string, boolean>>({});
    const toggle = (name: string) => () => setOn((all) => ({ ...all, [name]: !all[name] }));
    const names = ['leading', 'trailing', 'kind', 'text', 'label', 'value', 'error', 'disabled'];
    return (
      <div className="flex w-90 max-w-full flex-col gap-4">
        <div data-testid="field">
          <InputGroup
            size="md"
            label="Website"
            helper="Where visitors find you."
            defaultValue="lurt"
            error={on.error ? 'Enter a full domain.' : undefined}
            disabled={on.disabled ?? false}
            leadingAddon={
              on.leading ? null : <InputAddon>{on.text ? 'ftp://' : 'https://'}</InputAddon>
            }
            trailingAddon={
              on.trailing ? null : on.kind ? (
                <InputAddonSelect
                  key="select"
                  aria-label="Domain"
                  options={units.map((unit) => ({ value: unit.key, label: unit.label }))}
                  value={on.value ? 'long' : 'short'}
                />
              ) : (
                <InputAddonButton key="button">{on.label ? 'Copied' : 'Copy'}</InputAddonButton>
              )
            }
          />
        </div>
        <div data-testid="below" className="text-body-sm text-text-muted">
          Below the field
        </div>
        <div className="flex flex-wrap gap-2">
          {names.map((name) => (
            <Button key={name} variant="secondary" onClick={toggle(name)}>
              Toggle {name}
            </Button>
          ))}
        </div>
      </div>
    );
  },
};

export const NativeValidation: Story = {
  render: () => (
    <Form
      className="flex w-80 flex-col items-start gap-3"
      onSubmit={(event) => event.preventDefault()}
    >
      <InputGroup
        size="md"
        label="Amount"
        name="amount"
        required
        inputMode="decimal"
        trailingAddon={
          <InputAddonSelect
            aria-label="Currency"
            name="currency"
            options={currencies}
            defaultValue="usd"
          />
        }
      />
      <div className="flex gap-2">
        <Button size="md" type="submit" leadingIcon={<Check />}>
          Save
        </Button>
        <Button size="md" type="reset" variant="secondary">
          Reset
        </Button>
      </div>
    </Form>
  ),
};
