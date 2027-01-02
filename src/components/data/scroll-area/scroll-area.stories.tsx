import type { Meta, StoryObj } from '@storybook/react-vite';
import { FileText, Image, Music, UserPlus, Video } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { cn } from '../../../lib/cn';
import { Button } from '../../forms/button/button';
import { Avatar } from '../avatar/avatar';
import { Card } from '../card/card';
import { ScrollArea, type ScrollAreaOrientation } from './scroll-area';

const orientations: ScrollAreaOrientation[] = ['vertical', 'horizontal', 'both'];

const files: [string, string][] = [
  ['Roadmap.pdf', '2.4 MB'],
  ['Brand guide', '12 files'],
  ['Budget.xlsx', '380 KB'],
  ['Interview notes', '18 KB'],
  ['Homepage.fig', '24 MB'],
  ['Release plan', '96 KB'],
  ['Archive.zip', '1.2 GB'],
];

const tile = 'bg-row first:rounded-t-[16px] last:rounded-b-[16px]';

function Files({ names = files }: { names?: [string, string][] }) {
  return (
    <ul className="flex flex-col gap-0.5">
      {names.map(([name, size]) => (
        <li
          key={name}
          className={cn(
            tile,
            'flex min-h-12 items-center justify-between gap-3 rounded-[6px] ps-4 pe-3.5',
          )}
        >
          <span className="min-w-0 text-body-md-medium text-text">{name}</span>
          <span className="shrink-0 text-body-xs text-text-muted">{size}</span>
        </li>
      ))}
    </ul>
  );
}

const folders = [
  ['Invoices', '48 files', FileText],
  ['Photos', '312 files', Image],
  ['Music', '27 files', Music],
  ['Videos', '9 files', Video],
] as const;

function Folders() {
  return (
    <ul className="flex gap-2">
      {folders.map(([name, count, Icon]) => (
        <li key={name} className="flex h-30 w-34 shrink-0 flex-col gap-4 rounded-[16px] bg-row p-4">
          <span className="flex size-10 items-center justify-center rounded-full bg-accent-soft text-accent">
            <Icon className="size-5" aria-hidden />
          </span>
          <span>
            <span className="block text-body-md-medium text-text">{name}</span>
            <span className="block text-body-xs text-text-muted">{count}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

const sales = [
  ['North', 128, 143, 156, 171, 598],
  ['South', 96, 104, 99, 120, 419],
  ['East', 210, 198, 224, 251, 883],
  ['West', 174, 188, 190, 203, 755],
  ['Central', 88, 91, 103, 117, 399],
  ['Online', 320, 356, 402, 447, 1525],
] as const;

function Sales() {
  return (
    <table className="-my-0.5 w-114 table-fixed border-separate border-spacing-x-0 border-spacing-y-0.5">
      <thead>
        <tr className="h-9 text-body-xs-semibold text-text-muted">
          <th className="w-24 px-3 text-start">Region</th>
          {['Q1', 'Q2', 'Q3', 'Q4', 'Total'].map((name) => (
            <th key={name} className="w-18 px-3 text-end">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="text-body-sm text-text">
        {sales.map(([region, ...values]) => (
          <tr
            key={region}
            className="h-9 *:first:rounded-s-full *:last:rounded-e-full odd:*:bg-row"
          >
            <th scope="row" className="px-3 text-start font-normal">
              {region}
            </th>
            {values.map((value, index) => (
              <td key={index} className="px-3 text-end">
                {value}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const demos = {
  vertical: { className: 'h-60 w-70', label: 'Files', content: <Files /> },
  horizontal: { className: 'h-36 w-90', label: 'Folders', content: <Folders /> },
  both: { className: 'h-50 w-90', label: 'Sales by region', content: <Sales /> },
};

const meta = {
  title: 'Data/ScrollArea',
  component: ScrollArea,
  args: { orientation: 'vertical', surface: true },
  argTypes: {
    orientation: { control: 'inline-radio', options: orientations },
    surface: { control: 'boolean' },
  },
  render: ({ orientation = 'vertical', ...args }) => {
    const demo = demos[orientation];
    return (
      <ScrollArea
        {...args}
        orientation={orientation}
        aria-label={demo.label}
        className={cn(demo.className, 'max-w-full')}
      >
        {demo.content}
      </ScrollArea>
    );
  },
} satisfies Meta<typeof ScrollArea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Orientations: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-10 rounded-xl bg-surface p-6">
      {orientations.map((orientation) => (
        <div key={orientation} className="flex max-w-full flex-col gap-3">
          <span className="text-body-xs-semibold text-text-muted capitalize">{orientation}</span>
          <ScrollArea
            orientation={orientation}
            aria-label={demos[orientation].label}
            className={cn(demos[orientation].className, 'max-w-full')}
          >
            {demos[orientation].content}
          </ScrollArea>
        </div>
      ))}
    </div>
  ),
};

const states = ['idle', 'hover', 'dragging'] as const;

/** One scrollbar on its own, as on the Figma page. */
function Bar({ axis, state }: { axis: 'vertical' | 'horizontal'; state: (typeof states)[number] }) {
  const ref = useRef<HTMLDivElement>(null);
  // Dragging is only there while a pointer is down.
  useEffect(() => {
    if (state !== 'dragging') return;
    ref.current
      ?.querySelector('[data-slot="scroll-area-scrollbar"]')
      ?.setAttribute('data-dragging', '');
  }, [state]);
  const vertical = axis === 'vertical';
  return (
    <div ref={ref} data-state={state} className="flex">
      <ScrollArea
        surface={false}
        orientation={axis}
        aria-label={`${axis} ${state}`}
        className={vertical ? 'h-40 w-3' : 'h-3 w-40'}
        contentProps={{ className: 'p-0' }}
      >
        <div className={vertical ? 'h-97.5' : 'h-3 w-97.5'} />
      </ScrollArea>
    </div>
  );
}

/** The Figma "Scrollbar" component: Idle, Hover and Dragging. */
export const ScrollbarStates: Story = {
  parameters: {
    pseudo: { hover: ['[data-state="hover"] [data-slot="scroll-area-scrollbar"]'] },
  },
  render: () => (
    <div className="grid w-max grid-cols-3 items-center justify-items-center gap-x-16 gap-y-8 rounded-xl bg-surface p-6">
      {states.map((state) => (
        <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
          {state}
        </span>
      ))}
      {(['vertical', 'horizontal'] as const).map((axis) =>
        states.map((state) => <Bar key={axis + state} axis={axis} state={state} />),
      )}
    </div>
  ),
};

const people = [
  ['AK', 'Anna Kowalska', 'Owner'],
  ['MN', 'Marek Nowak', 'Editor'],
  ['JS', 'Julia Sikora', 'Editor'],
  ['PW', 'Piotr Wilk', 'Viewer'],
  ['OL', 'Olga Lis', 'Viewer'],
  ['TD', 'Tomek Duda', 'Viewer'],
] as const;

const terms = `1. Your account. You are responsible for what happens under your account and for keeping your password safe.

2. Your content. You keep every right to the files you upload. We only store and show them so the service can work.

3. Fair use. Do not use the service to break the law, to spam or to disturb other people.

4. Payment. Paid plans renew each month until you cancel. You can cancel at any time.

5. Changes. We will tell you about important changes at least thirty days before they apply.`;

const templates = [
  ['Weekly report', '12 blocks', 'bg-accent-soft'],
  ['Meeting notes', '8 blocks', 'bg-success-soft'],
  ['Project brief', '15 blocks', 'bg-warning-soft'],
  ['Changelog', '6 blocks', 'bg-info-soft'],
  ['Invoice', '9 blocks', 'bg-danger-soft'],
] as const;

export const Examples: Story = {
  render: () => (
    <div className="flex flex-col items-center gap-8 rounded-xl bg-surface p-6 max-sm:p-2">
      <div className="flex w-full flex-wrap items-start justify-center gap-8">
        <Card className="w-91 max-w-full gap-4 p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id="members" className="text-heading-h4 text-text">
              Members
            </h2>
            <span className="text-body-sm text-text-muted">6 people</span>
          </div>
          <ScrollArea surface={false} aria-labelledby="members" className="h-68 rounded-[16px]">
            <ul className="flex flex-col gap-0.5">
              {people.map(([initials, name, role]) => (
                <li
                  key={name}
                  className={cn(tile, 'flex min-h-14 items-center gap-3 rounded-[6px] px-3')}
                >
                  <Avatar initials={initials} color="blue" alt="" />
                  <span className="min-w-0">
                    <span className="block text-body-md-medium text-text">{name}</span>
                    <span className="block text-body-xs text-text-muted">{role}</span>
                  </span>
                </li>
              ))}
            </ul>
          </ScrollArea>
          <Button variant="soft" leadingIcon={<UserPlus />}>
            Invite people
          </Button>
        </Card>
        <Card className="w-91 max-w-full gap-4 p-6">
          <h2 id="terms" className="text-heading-h4 text-text">
            Terms of service
          </h2>
          <ScrollArea
            surface={false}
            aria-labelledby="terms"
            className="h-60"
            contentProps={{ className: 'pe-6' }}
          >
            <p className="text-body-sm whitespace-pre-line text-text-muted">{terms}</p>
          </ScrollArea>
          <div className="flex justify-end gap-2">
            <Button variant="ghost">Decline</Button>
            <Button>Accept</Button>
          </div>
        </Card>
      </div>
      <div className="flex w-190 max-w-full flex-col gap-3">
        <h2 id="templates" className="text-heading-h5 text-text">
          Start from a template
        </h2>
        <ScrollArea
          surface={false}
          orientation="horizontal"
          aria-labelledby="templates"
          className="h-46.5"
        >
          <ul className="flex gap-3">
            {templates.map(([name, blocks, cover]) => (
              <li
                key={name}
                className="flex w-42 shrink-0 flex-col gap-3 rounded-xl bg-row p-2 pb-3"
              >
                <span className={cn('h-22 rounded-[16px]', cover)} />
                <span>
                  <span className="block text-body-md-medium text-text">{name}</span>
                  <span className="block text-body-xs text-text-muted">{blocks}</span>
                </span>
              </li>
            ))}
          </ul>
        </ScrollArea>
      </div>
    </div>
  ),
};

/** Long words wrap in a vertical area, and hundreds of rows stay a short thumb. */
export const LongContent: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-8 rounded-xl bg-surface p-6">
      <ScrollArea aria-label="Long names" className="h-60 w-70 max-w-full">
        <Files
          names={[
            ['Donaudampfschifffahrtsgesellschaftskapitaensmuetzenhalter.pdf', '2 MB'],
            ['A name so long that it has to wrap onto a second and a third line', '12 files'],
            ...files,
          ]}
        />
      </ScrollArea>
      <ScrollArea aria-label="Many rows" className="h-60 w-70 max-w-full">
        <Files names={Array.from({ length: 300 }, (_, index) => [`Report ${index + 1}`, '1 KB'])} />
      </ScrollArea>
    </div>
  ),
};

/** Nothing to scroll: no scrollbar, and no Tab stop. */
export const NoOverflow: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-8 rounded-xl bg-surface p-6">
      <ScrollArea aria-label="Two files" className="h-60 w-70">
        <Files names={files.slice(0, 2)} />
      </ScrollArea>
      <ScrollArea aria-label="Empty" orientation="both" className="h-36 w-70">
        {null}
      </ScrollArea>
    </div>
  ),
};

const counts = [
  ['None', 0],
  ['Few', 3],
  ['Some', 7],
  ['Many', 30],
] as const;

/** Rows come and go: the scrollbar fades, and the thumb eases to its new size. */
export const ChangingContent: Story = {
  render: function ChangingContent() {
    const [count, setCount] = useState(7);
    const [wide, setWide] = useState(false);
    return (
      <div className="flex w-70 flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {counts.map(([name, to]) => (
            <Button key={name} size="sm" variant="outline" onClick={() => setCount(to)}>
              {name}
            </Button>
          ))}
          <Button size="sm" variant="outline" onClick={() => setWide((now) => !now)}>
            Wide
          </Button>
        </div>
        <ScrollArea orientation="both" aria-label="Changing" className="h-60">
          <div className={wide ? 'w-120' : undefined}>
            <Files
              names={Array.from({ length: count }, (_, index) => [`Report ${index + 1}`, '1 KB'])}
            />
          </div>
        </ScrollArea>
      </div>
    );
  },
};
