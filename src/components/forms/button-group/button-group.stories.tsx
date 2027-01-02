import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChevronLeft,
  Copy,
  Download,
  File,
  FileText,
  Minus,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react';
import { Fragment, useState } from 'react';

import { Button } from '../button/button';
import type { ButtonSize } from '../button/button-styles';
import { IconButton } from '../button/icon-button';
import { ButtonGroup, type ButtonGroupVariant } from './button-group';
import { SplitButton } from './split-button';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '../../overlays/menu';
import { Popover, PopoverContent, PopoverTrigger } from '../../overlays/popover';
import { Tooltip } from '../../overlays/tooltip';

const variants: ButtonGroupVariant[] = ['primary', 'secondary', 'soft'];
const sizes: ButtonSize[] = ['sm', 'md', 'lg'];
const layouts = ['horizontal', 'vertical'] as const;
const actions = ['Copy', 'Duplicate', 'Archive'];

const meta = {
  title: 'Forms/ButtonGroup',
  component: ButtonGroup,
  args: { variant: 'primary', size: 'sm', orientation: 'horizontal', disabled: false },
  argTypes: {
    variant: { control: 'inline-radio', options: variants },
    size: { control: 'inline-radio', options: sizes },
    orientation: { control: 'inline-radio', options: layouts },
    children: { control: false },
  },
} satisfies Meta<typeof ButtonGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <ButtonGroup aria-label="File" {...args}>
      {actions.map((action) => (
        <Button key={action}>{action}</Button>
      ))}
    </ButtonGroup>
  ),
};

/** The matrix of the Figma page: variants and sizes by layout. */
export const Matrix: Story = {
  render: () => (
    <div className="w-max rounded-xl bg-surface p-6">
      <div className="grid grid-cols-[80px_repeat(3,auto)] items-center justify-items-center gap-8">
        {variants.map((variant) => (
          <Fragment key={variant}>
            <span className="text-body-xs-semibold text-text-muted capitalize">{variant}</span>
            {sizes.map((size) => (
              <div key={size} className="flex flex-col items-center gap-6">
                <ButtonGroup variant={variant} size={size} aria-label={`${variant} ${size} row`}>
                  {actions.map((action) => (
                    <Button key={action}>{action}</Button>
                  ))}
                </ButtonGroup>
                <ButtonGroup
                  variant={variant}
                  size={size}
                  orientation="vertical"
                  aria-label={`${variant} ${size} column`}
                  className="w-40"
                >
                  {actions.map((action) => (
                    <Button key={action}>{action}</Button>
                  ))}
                </ButtonGroup>
                <SplitButton
                  variant={variant}
                  size={size}
                  menuLabel={`More ${variant} ${size} publishing options`}
                  menu={<MenuItem>Schedule</MenuItem>}
                >
                  Publish
                </SplitButton>
              </div>
            ))}
          </Fragment>
        ))}
      </div>
    </div>
  ),
};

export const Examples: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-8 rounded-xl bg-surface p-6">
      <div className="flex max-w-full flex-wrap items-center gap-3 rounded-2xl bg-surface-raised py-2 ps-6 pe-2 shadow-soft-4">
        <span className="text-heading-h5 me-8">Quarterly report</span>
        <ButtonGroup variant="secondary" size="md" aria-label="Report">
          <IconButton aria-label="Copy">
            <Copy />
          </IconButton>
          <IconButton aria-label="Share">
            <Share2 />
          </IconButton>
          <IconButton aria-label="Delete">
            <Trash2 />
          </IconButton>
        </ButtonGroup>
        <ButtonGroup variant="secondary" size="md" aria-label="Pages">
          <Button leadingIcon={<ChevronLeft className="rtl:rotate-180" />}>Previous</Button>
          <Button>Next</Button>
        </ButtonGroup>
        <SplitButton
          size="md"
          menuLabel="More publishing options"
          menu={<MenuItem>Schedule</MenuItem>}
        >
          Publish
        </SplitButton>
      </div>

      <ButtonGroup variant="secondary" size="md" orientation="vertical" aria-label="Zoom">
        <IconButton aria-label="Zoom in">
          <Plus />
        </IconButton>
        <IconButton aria-label="Zoom out">
          <Minus />
        </IconButton>
      </ButtonGroup>

      <div className="flex w-90 max-w-full flex-col items-start gap-4 rounded-xl bg-surface-raised p-6 shadow-elevation-1">
        <div className="flex flex-col gap-1">
          <span className="text-heading-h4">Export data</span>
          <span className="text-body-sm text-text-muted">Choose a range, then a format.</span>
        </div>
        <ButtonGroup variant="soft" aria-label="Range">
          {['7 days', '30 days', '90 days', 'All'].map((range) => (
            <Button key={range}>{range}</Button>
          ))}
        </ButtonGroup>
        <ButtonGroup variant="secondary" size="md" aria-label="Format">
          <Button leadingIcon={<FileText />}>CSV</Button>
          <Button leadingIcon={<File />}>JSON</Button>
          <Button leadingIcon={<File />}>PDF</Button>
        </ButtonGroup>
        <Button size="md" className="w-full" leadingIcon={<Download />}>
          Download
        </Button>
      </div>
    </div>
  ),
};

/** A button of a group can open a popup of its own, or have a tooltip. */
export const WithPopups: Story = {
  render: () => (
    <ButtonGroup variant="secondary" size="md" aria-label="Document">
      <Tooltip label="Copy the link">
        <IconButton aria-label="Copy link">
          <Copy />
        </IconButton>
      </Tooltip>
      <Popover>
        <PopoverTrigger render={<Button />}>Share</PopoverTrigger>
        <PopoverContent title="Share">Anyone with the link can read it.</PopoverContent>
      </Popover>
      <Menu>
        <MenuTrigger render={<Button />}>More</MenuTrigger>
        <MenuContent>
          <MenuItem>Rename</MenuItem>
        </MenuContent>
      </Menu>
    </ButtonGroup>
  ),
};

/** Add and remove buttons: they fold, and the corners follow. */
export const Motion: Story = {
  render: function Render(args) {
    const [first, setFirst] = useState(false);
    const [middle, setMiddle] = useState(true);
    const [last, setLast] = useState(false);
    return (
      <div className="flex flex-col items-start gap-6">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setFirst(!first)}>
            Toggle first
          </Button>
          <Button variant="outline" onClick={() => setMiddle(!middle)}>
            Toggle middle
          </Button>
          <Button variant="outline" onClick={() => setLast(!last)}>
            Toggle last
          </Button>
        </div>
        <ButtonGroup {...args} size="md" aria-label="File" data-testid="group">
          {first ? <Button data-testid="first">Open</Button> : null}
          <Button data-testid="start">Copy</Button>
          {middle ? <Button data-testid="middle">Duplicate</Button> : null}
          <Button data-testid="end">Archive</Button>
          {last ? <Button data-testid="last">Delete</Button> : null}
        </ButtonGroup>
      </div>
    );
  },
};

/** A button that removes itself hands the focus to its neighbour. */
export const Removal: Story = {
  render: function Render(args) {
    const [left, setLeft] = useState(actions);
    return (
      <ButtonGroup {...args} size="md" aria-label="File">
        {left.map((action) => (
          <Button key={action} onClick={() => setLeft(left.filter((other) => other !== action))}>
            {action}
          </Button>
        ))}
      </ButtonGroup>
    );
  },
};

export const LongContent: Story = {
  render: (args) => (
    <div className="flex flex-col items-start gap-4">
      <ButtonGroup {...args} aria-label="Long labels">
        <Button>Save the changes to this document</Button>
        <Button>Discard everything and start over</Button>
      </ButtonGroup>
      <ButtonGroup {...args} aria-label="Long word">
        <Button>Donaudampfschifffahrtsgesellschaft</Button>
        <Button>OK</Button>
      </ButtonGroup>
      <ButtonGroup {...args} orientation="vertical" aria-label="Long labels in a column">
        <Button>Save the changes to this document and close the window afterwards</Button>
        <Button>Discard</Button>
      </ButtonGroup>
      <ButtonGroup {...args} aria-label="One button">
        <Button>Alone</Button>
      </ButtonGroup>
      <ButtonGroup {...args} aria-label="No buttons" />
    </div>
  ),
};
