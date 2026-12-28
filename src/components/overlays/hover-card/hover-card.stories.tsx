import type { Meta, StoryObj } from '@storybook/react-vite';
import { Image as ImageIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

import { Avatar } from '../../data/avatar';
import { Button } from '../../forms/button';
import { Modal, ModalContent, ModalTrigger } from '../modal';
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  type HoverCardTriggerProps,
} from './hover-card';
import { HoverCardLinkPreview, HoverCardProfile, HoverCardProject } from './hover-card-layouts';

const meta = {
  title: 'Overlays/HoverCard',
  component: HoverCardContent,
  args: { placement: 'top', align: 'center', loading: false },
  argTypes: {
    placement: { control: 'inline-radio', options: ['top', 'bottom'] },
    align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
    loading: { control: 'boolean' },
    loadingLabel: { control: 'text' },
    container: { control: false },
  },
} satisfies Meta<typeof HoverCardContent>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The inline link of the Figma examples, until the library has a `Link`. */
function TextLink({ className, ...props }: HoverCardTriggerProps) {
  return (
    <HoverCardTrigger
      href="#profile"
      {...props}
      className={[
        'inline-flex min-h-7 items-center rounded-full px-2 text-body-md-medium text-accent',
        'outline-hidden motion-state hover:bg-accent-soft data-popup-open:bg-accent-soft',
        'focus-visible:bg-accent-soft focus-visible:shadow-focus-accent',
        className,
      ].join(' ')}
    />
  );
}

const follow = (label = 'Follow') => (
  <Button variant="soft" size="sm">
    {label}
  </Button>
);

const profile = (action: ReactNode = follow()) => (
  <HoverCardProfile
    avatar={<Avatar size="lg" color="blue" initials="AK" />}
    name="Anna Kowalska"
    handle="@anna"
    action={action}
    bio="Designs calm interfaces. Keeps the icon set and the colour tokens in order."
    stats={[
      { value: '128', label: 'following' },
      { value: '2.4k', label: 'followers' },
    ]}
  />
);

const project = (
  <HoverCardProject
    title="Website redesign"
    description="New landing page and docs for the spring release."
    progress={75}
    people={
      <>
        <Avatar size="sm" color="blue" initials="AK" alt="Anna Kowalska" />
        <Avatar size="sm" color="violet" initials="MN" alt="Maria Nowak" />
        <Avatar size="sm" color="green" initials="JS" alt="Jan Sowa" />
      </>
    }
    meta="Due 14 May"
  />
);

const linkPreview = (
  <HoverCardLinkPreview
    cover={<ImageIcon aria-hidden />}
    title="Colour tokens, explained"
    description="Why every theme colour has a soft, a hover and a pressed step."
    domain="lurt.dev/docs/tokens"
  />
);

export const Playground: Story = {
  render: (args) => (
    <div className="flex justify-center px-40 py-80">
      <HoverCard>
        <TextLink>Anna Kowalska</TextLink>
        <HoverCardContent {...args}>{profile()}</HoverCardContent>
      </HoverCard>
    </div>
  ),
};

const types = [
  ['Profile', profile()],
  ['Project', project],
  ['Link preview', linkPreview],
  ['Loading', null],
] as const;

/** The Figma matrix: each card is held open. */
export const AllStates: Story = {
  render: function Render() {
    const [container, setContainer] = useState<HTMLElement | null>(null);
    return (
      <section ref={setContainer} className="relative w-max rounded-xl bg-surface p-6">
        <h2 className="mb-5 text-body-lg-semibold">Hover card</h2>
        {(['top', 'bottom'] as const).map((placement) => (
          <div key={placement} className="grid grid-cols-4">
            {types.map(([type, content]) => (
              <div key={type} className="flex w-85 flex-col">
                <span className="text-body-xs-semibold text-text-muted">
                  {type}, {placement}
                </span>
                <div className="flex h-78 items-center justify-center">
                  {container ? (
                    <HoverCard open>
                      {/* Only something to hang the card on. */}
                      <HoverCardTrigger
                        aria-hidden
                        tabIndex={-1}
                        className={placement === 'top' ? 'mt-72 h-px w-px' : 'mb-72 h-px w-px'}
                      />
                      <HoverCardContent
                        aria-label={`${type} card on the ${placement}`}
                        role="group"
                        placement={placement}
                        sideOffset={7}
                        loading={content === null}
                        container={container}
                      >
                        {content}
                      </HoverCardContent>
                    </HoverCard>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ))}
      </section>
    );
  },
};

export const Examples: Story = {
  render: () => (
    <div className="flex w-max flex-wrap items-start gap-8 rounded-xl bg-surface p-6">
      <p className="rounded-xl bg-bg px-6 pt-6 pb-52 text-body-md">
        Reviewed by{' '}
        <HoverCard>
          <TextLink>Anna Kowalska</TextLink>
          <HoverCardContent placement="bottom">{profile()}</HoverCardContent>
        </HoverCard>{' '}
        yesterday.
      </p>
      <p className="rounded-xl bg-bg px-6 pt-52 pb-6 text-body-md">
        Now working on{' '}
        <HoverCard>
          <TextLink href="#project">Website redesign</TextLink>
          <HoverCardContent>{project}</HoverCardContent>
        </HoverCard>
      </p>
      <p className="rounded-xl bg-bg px-6 pt-6 pb-72 text-body-md">
        Start with{' '}
        <HoverCard>
          <TextLink href="#colour-guide">the colour guide</TextLink>
          <HoverCardContent placement="bottom">{linkPreview}</HoverCardContent>
        </HoverCard>{' '}
        before theming.
      </p>
    </div>
  ),
};

/** The card opens with skeletons, and its content takes their place. */
export const Loading: Story = {
  args: { placement: 'bottom' },
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    const [loaded, setLoaded] = useState(false);
    // Stands for a request.
    useEffect(() => {
      if (!open || loaded) return;
      const timer = setTimeout(() => setLoaded(true), 1500);
      return () => clearTimeout(timer);
    }, [open, loaded]);
    return (
      <div className="flex justify-center px-40 pt-10 pb-80">
        <HoverCard open={open} onOpenChange={setOpen}>
          <TextLink>Anna Kowalska</TextLink>
          <HoverCardContent {...args} loading={!loaded}>
            {profile()}
          </HoverCardContent>
        </HoverCard>
      </div>
    );
  },
};

const people = {
  anna: {
    name: 'Anna Kowalska',
    handle: '@anna',
    initials: 'AK',
    bio: 'Designs calm interfaces. Keeps the icon set and the colour tokens in order.',
  },
  jan: { name: 'Jan Sowa', handle: '@jan', initials: 'JS', bio: 'Keeps the build green.' },
};

/**
 * One card for two links: it moves from one to the other, and what it shows
 * cross-fades. The buttons above change it while it is held open.
 */
export const Motion: Story = {
  args: { placement: 'bottom' },
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    const [triggerId, setTriggerId] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [more, setMore] = useState(false);
    return (
      <div className="flex flex-col items-center gap-10 px-40 pt-10 pb-96">
        <HoverCard
          open={open}
          triggerId={triggerId}
          onOpenChange={(next, details) => {
            // A press on the buttons of this story must not close it.
            if (details.reason === 'outside-press') return;
            setOpen(next);
            if (next && details.trigger) setTriggerId(details.trigger.id);
          }}
        >
          {({ payload }) => {
            const person = (payload as typeof people.anna | undefined) ?? people.anna;
            return (
              <>
                <div className="flex gap-10">
                  <Button variant="secondary" onClick={() => setLoading(!loading)}>
                    Toggle loading
                  </Button>
                  <Button variant="secondary" onClick={() => setMore(!more)}>
                    Toggle details
                  </Button>
                  <Button variant="secondary" onClick={() => setOpen(!open)}>
                    Toggle card
                  </Button>
                </div>
                <div className="flex gap-40">
                  <TextLink id="anna" payload={people.anna} closeDelay={100} delay={100}>
                    Anna
                  </TextLink>
                  <TextLink id="jan" payload={people.jan} closeDelay={100} delay={100}>
                    Jan
                  </TextLink>
                </div>
                <HoverCardContent {...args} loading={loading}>
                  <HoverCardProfile
                    avatar={<Avatar size="lg" color="blue" initials={person.initials} />}
                    name={person.name}
                    handle={person.handle}
                    action={follow()}
                    bio={person.bio}
                  >
                    {more ? (
                      <p className="text-body-sm text-text-muted">
                        Three people can edit this project and twelve more can view it. Changes are
                        saved as you make them.
                      </p>
                    ) : null}
                  </HoverCardProfile>
                </HoverCardContent>
              </>
            );
          }}
        </HoverCard>
      </div>
    );
  },
};

/** Long words wrap, and what does not fit the screen scrolls inside the card. */
export const LongContent: Story = {
  render: () => (
    <div className="flex justify-center p-10">
      <HoverCard>
        <TextLink>Long text</TextLink>
        <HoverCardContent placement="bottom">
          <HoverCardProfile
            avatar={<Avatar size="lg" initials="DD" />}
            name="Donaudampfschifffahrtsgesellschaftskapitänsmütze"
            handle="@donaudampfschifffahrtsgesellschaftskapitaen"
            action={follow()}
            bio={'A sentence that says the same thing once more. '.repeat(20)}
            stats={[
              { value: '1 234 567 890', label: 'following' },
              { value: '1 234 567 890', label: 'followers' },
              { value: '1 234 567 890', label: 'projects' },
            ]}
          />
        </HoverCardContent>
      </HoverCard>
    </div>
  ),
};

/** Every part but the name or the title is optional. */
export const Empty: Story = {
  render: () => (
    <div className="flex justify-center gap-10 p-40">
      <HoverCard>
        <TextLink>Name only</TextLink>
        <HoverCardContent>
          <HoverCardProfile name="Anna Kowalska" handle="" bio="" stats={[]} />
        </HoverCardContent>
      </HoverCard>
      <HoverCard>
        <TextLink>Title only</TextLink>
        <HoverCardContent>
          <HoverCardProject title="Website redesign" />
        </HoverCardContent>
      </HoverCard>
      <HoverCard>
        <TextLink>No cover</TextLink>
        <HoverCardContent>
          <HoverCardLinkPreview title="Colour tokens, explained" />
        </HoverCardContent>
      </HoverCard>
    </div>
  ),
};

/** A card fades away while its link is scrolled out of sight, and comes back with it. */
export const InScrollArea: Story = {
  render: () => (
    <div className="p-6">
      <div data-testid="area" className="h-48 w-80 overflow-auto rounded-xl bg-surface">
        <div className="flex h-[480px] items-start justify-center pt-4">
          <HoverCard>
            <TextLink>Anna Kowalska</TextLink>
            <HoverCardContent placement="bottom">{profile()}</HoverCardContent>
          </HoverCard>
        </div>
      </div>
      <div className="h-96" />
    </div>
  ),
};

/** Escape closes the card first, then the dialog it is in. */
export const InModal: Story = {
  render: () => (
    <Modal>
      <ModalTrigger render={<Button variant="secondary" size="md" />}>Open dialog</ModalTrigger>
      <ModalContent title="Project settings">
        <p className="text-body-md">
          Owned by{' '}
          <HoverCard>
            <TextLink>Anna Kowalska</TextLink>
            <HoverCardContent placement="bottom">{profile()}</HoverCardContent>
          </HoverCard>
        </p>
      </ModalContent>
    </Modal>
  ),
};
