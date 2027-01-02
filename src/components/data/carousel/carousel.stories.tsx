import type { Meta, StoryObj } from '@storybook/react-vite';
import { Image } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../../forms/button';
import { Carousel, type CarouselProps } from './carousel';
import { CarouselSlide } from './carousel-slide';

const meta = {
  title: 'Data/Carousel',
  component: Carousel,
  args: { variant: 'single' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['single', 'peek', 'gallery'] },
    indicator: { control: 'inline-radio', options: ['dots', 'bars', 'counter', 'none'] },
    arrows: { control: 'boolean' },
  },
} satisfies Meta<typeof Carousel>;

export default meta;
type Story = StoryObj<typeof meta>;

const fills = [
  'bg-accent-soft',
  'bg-success-soft',
  'bg-warning-soft',
  'bg-danger-soft',
  'bg-info-soft',
];

/** The placeholder picture of the Figma page. */
const picture = (
  <span className="absolute inset-0 grid place-items-center text-text-muted">
    <Image aria-hidden className="size-8" />
  </span>
);

const slides = (names: string[]) =>
  names.map((name) => {
    const at = Number(name.split(' ')[1]) - 1;
    return (
      <CarouselSlide
        key={name}
        data-testid={name.toLowerCase().replace(' ', '-')}
        caption={name}
        className={fills[at % fills.length]}
        thumbnail={
          <span className={`grid size-full place-items-center ${fills[at % fills.length]}`}>
            <Image aria-hidden className="size-6 text-text-muted" />
          </span>
        }
      >
        {picture}
      </CarouselSlide>
    );
  });

const five = ['Slide 1', 'Slide 2', 'Slide 3', 'Slide 4', 'Slide 5'];

const Example = ({ names = five, ...props }: CarouselProps & { names?: string[] }) => (
  <div className="w-90 max-w-full">
    <Carousel aria-label="Highlights" {...props}>
      {slides(names)}
    </Carousel>
  </div>
);

export const Playground: Story = { render: (args) => <Example {...args} /> };

export const Peek: Story = {
  args: { variant: 'peek', defaultValue: 1 },
  render: (args) => <Example {...args} />,
};

export const Gallery: Story = {
  args: { variant: 'gallery', defaultValue: 1 },
  render: (args) => <Example {...args} />,
};

export const Variants: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-8 rounded-xl bg-surface p-6">
      <Example aria-label="Single" variant="single" defaultValue={1} />
      <Example aria-label="Peek" variant="peek" defaultValue={1} />
      <Example aria-label="Gallery" variant="gallery" defaultValue={4} />
      <Example aria-label="Dots with no arrows" arrows={false} defaultValue={1} />
      <Example aria-label="Bars with arrows" indicator="bars" />
      <Example aria-label="Counter with arrows" indicator="counter" />
    </div>
  ),
};

function MotionExample(props: CarouselProps) {
  const [names, setNames] = useState(['Slide 1', 'Slide 2', 'Slide 3']);
  const [value, setValue] = useState(0);

  return (
    <div className="flex w-90 max-w-full flex-col gap-3">
      <Carousel aria-label="Highlights" {...props} value={value} onValueChange={setValue}>
        {slides(names)}
      </Carousel>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={() => setNames((all) => [...all, `Slide ${all.length + 1}`])}
        >
          Add slide
        </Button>
        <Button variant="outline" onClick={() => setNames((all) => all.slice(0, -1))}>
          Remove slide
        </Button>
        <Button variant="outline" onClick={() => setValue(2)}>
          Show the third
        </Button>
      </div>
    </div>
  );
}

/** Slides join and leave, and the slide shown is set from outside. */
export const Motion: Story = { render: (args) => <MotionExample {...args} /> };

/** A link in a slide, a slide with more text than room, and only one slide. */
export const Content: Story = {
  render: (args) => (
    <div className="flex w-90 max-w-full flex-col gap-8">
      <Carousel {...args} aria-label="Guides">
        <CarouselSlide key="links" aria-label="Getting started" className="p-6 text-body-md">
          <a href="#start" className="underline">
            Getting started
          </a>
        </CarouselSlide>
        <CarouselSlide
          key="long"
          className="p-6 text-body-md wrap-anywhere"
          caption="A caption that is much longer than the slide it lies on could ever show"
        >
          Donaudampfschifffahrtsgesellschaftskapitänsmützenhalterungsbefestigung and a great deal
          more text than one line has room for.
          <a href="#more" className="underline">
            Read more
          </a>
        </CarouselSlide>
      </Carousel>
      <Carousel {...args} aria-label="One slide">
        <CarouselSlide key="only" caption="The only one" />
      </Carousel>
    </div>
  ),
};
