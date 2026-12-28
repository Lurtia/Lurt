import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../../forms/button';
import { Skeleton, type SkeletonShape } from './skeleton';
import { SkeletonContent } from './skeleton-content';

const shapes: SkeletonShape[] = ['text', 'title', 'circle', 'button', 'block'];

const meta = {
  title: 'Feedback/Skeleton',
  component: Skeleton,
  args: { shape: 'text' },
  argTypes: { shape: { control: 'inline-radio', options: shapes } },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="w-50">
      <Skeleton {...args} />
    </div>
  ),
};

export const Shapes: Story = {
  render: () => (
    <div className="grid w-max grid-cols-[repeat(5,200px)] items-center gap-x-8 gap-y-4 rounded-xl bg-surface p-6">
      {shapes.map((shape) => (
        <span key={shape} className="text-body-xs-semibold text-text-muted capitalize">
          {shape}
        </span>
      ))}
      {shapes.map((shape) => (
        <Skeleton key={shape} shape={shape} />
      ))}
    </div>
  ),
};

const card = 'flex flex-col rounded-xl bg-surface-raised shadow-soft-4';
const people = [
  [132, 196],
  [104, 168],
  [148, 208],
  [116, 180],
  [140, 188],
] as const;

export const Examples: Story = {
  render: () => (
    <div className="flex w-max items-start gap-6 rounded-xl bg-surface p-6">
      <div className={`${card} w-70 gap-4 p-4`}>
        <Skeleton shape="block" className="h-35" />
        <Skeleton shape="title" />
        <div className="flex flex-col gap-2">
          <Skeleton />
          <Skeleton className="w-54" />
          <Skeleton className="w-33" />
        </div>
        <div className="flex gap-2">
          <Skeleton shape="button" />
          <Skeleton shape="button" />
        </div>
      </div>
      <div className={`${card} w-80 gap-5 p-6`}>
        {people.map(([name, detail]) => (
          <div key={detail} className="flex items-center gap-3">
            <Skeleton shape="circle" className="size-10" />
            <div className="flex flex-col gap-2">
              <Skeleton style={{ width: name }} />
              <Skeleton className="h-2.5" style={{ width: detail }} />
            </div>
          </div>
        ))}
      </div>
      <div className="flex w-70 flex-col gap-6">
        <div className={`${card} items-center gap-3 p-6`}>
          <Skeleton shape="circle" className="size-20" />
          <Skeleton shape="title" className="w-36" />
          <Skeleton className="w-45" />
          <Skeleton shape="button" className="w-40" />
        </div>
        <div className="flex gap-3">
          {[0, 1].map((stat) => (
            <div key={stat} className={`${card} flex-1 gap-2.5 p-4`}>
              <Skeleton className="h-2.5 w-16" />
              <Skeleton shape="title" className="h-6 w-24" />
            </div>
          ))}
        </div>
      </div>
    </div>
  ),
};

/** The skeleton and the content cross-fade in the same spot. */
export const Loading: Story = {
  render: function Render() {
    const [loading, setLoading] = useState(true);
    return (
      <div className="flex w-80 flex-col items-start gap-4">
        <Button variant="secondary" size="md" onClick={() => setLoading((value) => !value)}>
          {loading ? 'Finish loading' : 'Load again'}
        </Button>
        <SkeletonContent
          className={`${card} self-stretch p-6`}
          loading={loading}
          skeleton={
            <div className="flex items-center gap-3">
              <Skeleton shape="circle" className="size-10" />
              <div className="flex flex-col gap-2 py-1">
                <Skeleton className="w-33" />
                <Skeleton className="h-2.5 w-49" />
              </div>
            </div>
          }
        >
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-avatar-blue-bg text-label-md text-avatar-blue-fg">
              AK
            </span>
            <div>
              <div className="text-body-md-semibold">Ada Kowalska</div>
              <div className="text-body-xs text-text-muted">ada@example.com</div>
            </div>
          </div>
        </SkeletonContent>
      </div>
    );
  },
};

function Toggled({ long = false, fitted = false }: { long?: boolean; fitted?: boolean }) {
  const [loading, setLoading] = useState(true);
  return (
    <div className="flex w-full max-w-80 flex-col items-start gap-4">
      <Button variant="secondary" size="md" onClick={() => setLoading((value) => !value)}>
        {loading ? 'Finish loading' : 'Load again'}
      </Button>
      <SkeletonContent
        data-testid="region"
        className={`${card} p-6 ${fitted ? '' : 'self-stretch'}`}
        loading={loading}
        skeleton={
          <div className={`flex flex-col gap-2 ${fitted ? 'w-40' : ''}`}>
            <Skeleton shape="title" />
            <Skeleton />
          </div>
        }
      >
        <div className="flex flex-col items-start gap-3 wrap-anywhere">
          <p className="text-body-sm text-text">
            {long
              ? 'Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft. ' +
                'The report covers every region, the changes since last quarter and what is planned ' +
                'for the next one. Figures are provisional until the books close.'
              : 'Ready.'}
          </p>
          {long ? (
            <Button variant="secondary" size="sm" onClick={() => setLoading(true)}>
              Refresh
            </Button>
          ) : null}
        </div>
      </SkeletonContent>
      <p className="text-body-xs text-text-muted">What follows the card.</p>
    </div>
  );
}

/** The content is taller than its skeleton: the height eases to it and back. */
export const Resizing: Story = {
  render: () => <Toggled long />,
};

/** The content is shorter than its skeleton. */
export const Shrinking: Story = {
  render: () => <Toggled />,
};

/** A card only as wide as what is in it: the width eases too, here outwards. */
export const Widening: Story = {
  render: () => <Toggled long fitted />,
};

/** The content is narrower than its skeleton. */
export const Narrowing: Story = {
  render: () => <Toggled fitted />,
};

/** Lines and titles give way to their neighbours; circles and buttons keep their size. */
export const InARow: Story = {
  render: () => (
    <div className="flex w-full max-w-80 flex-col gap-4">
      <div className="flex items-center gap-3">
        <Skeleton shape="circle" />
        <Skeleton />
      </div>
      <div className="flex items-center gap-3">
        <Skeleton shape="title" />
        <Skeleton shape="title" />
        <Skeleton shape="button" />
      </div>
      <div className="flex gap-3">
        <Skeleton shape="block" />
        <Skeleton shape="block" />
      </div>
    </div>
  ),
};
