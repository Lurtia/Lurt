import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartNoAxesColumn,
  Clock,
  FileText,
  LayoutGrid,
  SlidersHorizontal,
  Star,
  Sun,
  Zap,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Button } from '../../forms/button';
import { FigmaMatrix } from '../story-matrix';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuFeature,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPanel,
  NavigationMenuTrigger,
  type NavigationMenuProps,
} from './navigation-menu';

const meta = {
  title: 'Navigation/NavigationMenu',
  component: NavigationMenu,
  args: { 'aria-label': 'Main', delay: 50, closeDelay: 50, align: 'start', sideOffset: 18 },
  argTypes: {
    align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
    delay: { control: 'number' },
    closeDelay: { control: 'number' },
    sideOffset: { control: 'number' },
    value: { control: false },
    defaultValue: { control: false },
    container: { control: false },
  },
} satisfies Meta<typeof NavigationMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

const products = [
  { title: 'Components', description: 'Buttons, fields and more', icon: <LayoutGrid /> },
  { title: 'Templates', description: 'Ready-made screens', icon: <FileText /> },
  { title: 'Icons', description: 'Over a thousand glyphs', icon: <Star /> },
  { title: 'Themes', description: 'Colors, radius and type', icon: <Sun /> },
  { title: 'Charts', description: 'Numbers made readable', icon: <SlidersHorizontal /> },
  { title: 'Changelog', description: 'What shipped this month', icon: <Clock /> },
];

const links = (count: number) =>
  products.slice(0, count).map(({ title, description, icon }) => (
    <NavigationMenuLink
      key={title}
      href={`#${title.toLowerCase()}`}
      icon={icon}
      description={description}
    >
      {title}
    </NavigationMenuLink>
  ));

const feature = (
  <NavigationMenuFeature
    href="#new"
    icon={<Zap />}
    description="Sixteen new components and a calmer dark theme."
  >
    What is new
  </NavigationMenuFeature>
);

/** The bar of the Figma examples. */
const Site = (props: NavigationMenuProps) => (
  <header className="flex min-h-14 w-220 max-w-full flex-wrap items-center gap-2 rounded-[28px] bg-surface-raised px-3 py-2.5 shadow-soft-4">
    <span
      aria-hidden
      className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-on-accent"
    >
      <Zap className="size-4.5" />
    </span>
    <span className="me-4 text-heading-h5">Acme</span>
    <NavigationMenu aria-label="Main" {...props}>
      <NavigationMenuList>
        <NavigationMenuItem value="products">
          <NavigationMenuTrigger>Products</NavigationMenuTrigger>
          <NavigationMenuContent variant="grid">{links(6)}</NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem value="resources">
          <NavigationMenuTrigger>Resources</NavigationMenuTrigger>
          <NavigationMenuContent variant="featured">
            {feature}
            {links(3)}
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem value="solutions">
          <NavigationMenuTrigger>Solutions</NavigationMenuTrigger>
          <NavigationMenuContent>{links(3)}</NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="#pricing">Pricing</NavigationMenuLink>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="#docs">Docs</NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
    <span className="ms-auto flex gap-2">
      <Button variant="ghost">Sign in</Button>
      <Button>Get started</Button>
    </span>
  </header>
);

export const Playground: Story = {
  render: (args) => (
    <div className="min-h-90">
      <Site {...args} />
    </div>
  ),
};

/** The second example of the Figma page: a panel open, on the page of Pricing. */
export const CurrentPage: Story = {
  render: (args) => (
    <div className="min-h-90">
      <NavigationMenu {...args} defaultValue="resources">
        <NavigationMenuList>
          <NavigationMenuItem value="products">
            <NavigationMenuTrigger current>Products</NavigationMenuTrigger>
            <NavigationMenuContent>
              <NavigationMenuLink href="#components" current icon={<LayoutGrid />}>
                Components
              </NavigationMenuLink>
              <NavigationMenuLink href="#templates" icon={<FileText />}>
                Templates
              </NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem value="resources">
            <NavigationMenuTrigger>Resources</NavigationMenuTrigger>
            <NavigationMenuContent variant="featured">
              {feature}
              {links(3)}
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuLink href="#pricing" current>
              Pricing
            </NavigationMenuLink>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuLink href="#docs" disabled>
              Docs
            </NavigationMenuLink>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
    </div>
  ),
};

const states = ['Default', 'Hover', 'Open', 'Active', 'Focus', 'Disabled'] as const;
const linkStates = ['Default', 'Hover', 'Active', 'Disabled'] as const;

const surface = 'rounded-[28px] bg-surface-raised shadow-soft-5';

/** Links move with the arrows, so a panel at rest needs the list around it too. */
const AtRest = ({ children, className }: { children: ReactNode; className?: string }) => (
  <NavigationMenuList render={<div />} className={cn('block', className)}>
    {children}
  </NavigationMenuList>
);

/** The three component sets of the Figma page. */
export const AllStates: Story = {
  parameters: {
    controls: { disable: true },
    pseudo: {
      hover: ["[data-matrix='hover'] button", "[data-matrix='hover'] a"],
      focusVisible: ["[data-matrix='focus'] button"],
    },
  },
  render: () => (
    <NavigationMenu aria-label="States" className="flex flex-col gap-6">
      <FigmaMatrix
        title="Navigation trigger"
        columns={states}
        rows={['Trigger']}
        render={(_, state) => (
          <NavigationMenuList>
            <NavigationMenuItem>
              <NavigationMenuTrigger
                data-popup-open={state === 'Open' ? '' : undefined}
                current={state === 'Active'}
                disabled={state === 'Disabled'}
              >
                Products
              </NavigationMenuTrigger>
            </NavigationMenuItem>
          </NavigationMenuList>
        )}
      />
      <FigmaMatrix
        title="Navigation menu link"
        columns={linkStates}
        rows={['Link']}
        columnWidth={264}
        render={(_, state) => (
          <AtRest className="w-70 -mx-2">
            <NavigationMenuPanel>
              <NavigationMenuLink
                href="#components"
                icon={<LayoutGrid />}
                description="Buttons, fields and more"
                current={state === 'Active'}
                disabled={state === 'Disabled'}
              >
                Components
              </NavigationMenuLink>
            </NavigationMenuPanel>
          </AtRest>
        )}
      />
      <AtRest className="flex w-max items-start gap-10 rounded-xl bg-surface p-10">
        <div className={`${surface} w-70`}>
          <NavigationMenuPanel>{links(3)}</NavigationMenuPanel>
        </div>
        <div className={`${surface} w-137`}>
          <NavigationMenuPanel variant="grid">{links(6)}</NavigationMenuPanel>
        </div>
        <div className={`${surface} w-126`}>
          <NavigationMenuPanel variant="featured">
            {feature}
            {links(3)}
          </NavigationMenuPanel>
        </div>
      </AtRest>
    </NavigationMenu>
  ),
};

/** Long titles and lines of help wrap, and a tall panel scrolls in the window. */
export const LongContent: Story = {
  render: (args) => (
    <div className="min-h-90">
      <NavigationMenu {...args}>
        <NavigationMenuList>
          <NavigationMenuItem value="long">
            <NavigationMenuTrigger>
              Everything a team of any size could ever need
            </NavigationMenuTrigger>
            <NavigationMenuContent>
              <NavigationMenuLink
                href="#long"
                icon={<ChartNoAxesColumn />}
                description="A line of help that goes on for long enough to need several lines of its own."
              >
                Pneumonoultramicroscopicsilicovolcanoconiosis
              </NavigationMenuLink>
              {Array.from({ length: 12 }, (_, index) => (
                <NavigationMenuLink key={index} href={`#item-${index}`}>
                  Page {index + 1}
                </NavigationMenuLink>
              ))}
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem value="empty">
            <NavigationMenuTrigger>Empty</NavigationMenuTrigger>
            <NavigationMenuContent />
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
    </div>
  ),
};

/** Links that join and leave an open panel: its size eases. */
export const Motion: Story = {
  render: function Changing(args) {
    const [count, setCount] = useState(2);
    const [open, setOpen] = useState<string | null>(null);
    return (
      <div className="flex min-h-120 flex-col items-center gap-4">
        <NavigationMenu {...args} value={open} onValueChange={setOpen}>
          <NavigationMenuList>
            <NavigationMenuItem value="products">
              <NavigationMenuTrigger>Products</NavigationMenuTrigger>
              <NavigationMenuContent>
                {links(count)}
                <li className="px-2 py-1">
                  <Button variant="soft" onClick={() => setCount(count === 2 ? 5 : 2)}>
                    {count === 2 ? 'Show more' : 'Show less'}
                  </Button>
                </li>
              </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem value="resources">
              <NavigationMenuTrigger>Resources</NavigationMenuTrigger>
              <NavigationMenuContent variant="grid">{links(6)}</NavigationMenuContent>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      </div>
    );
  },
};

/** The panel fades away with a trigger that is scrolled out of view. */
export const InScrollArea: Story = {
  render: (args) => (
    <div
      data-testid="area"
      className="h-80 overflow-auto rounded-xl bg-surface p-4"
      role="region"
      aria-label="Page"
      tabIndex={0}
    >
      <div className="h-200">
        <NavigationMenu {...args}>
          <NavigationMenuList>
            <NavigationMenuItem value="products">
              <NavigationMenuTrigger>Products</NavigationMenuTrigger>
              <NavigationMenuContent>{links(3)}</NavigationMenuContent>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      </div>
    </div>
  ),
};
