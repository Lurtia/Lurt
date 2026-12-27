import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../../forms/button';
import { Modal, ModalClose, ModalContent, ModalTrigger, type ModalType } from './modal';

const types: ModalType[] = ['info', 'confirm', 'danger', 'form'];

const examples: Record<ModalType, { title: string; description: string; action: string }> = {
  info: {
    title: 'What is new',
    description: 'We added dark mode and twelve new components.',
    action: 'Got it',
  },
  confirm: {
    title: 'Publish changes?',
    description: 'Everyone with access will see the new version.',
    action: 'Publish',
  },
  danger: {
    title: 'Delete project?',
    description: 'This removes the project and all its files. You cannot undo it.',
    action: 'Delete',
  },
  form: {
    title: 'New project',
    description: 'Give your project a name. You can change it later.',
    action: 'Create',
  },
};

// A stand-in: the text field belongs to the forms group.
function NameField() {
  return (
    <label className="flex flex-col gap-1.5 text-label-sm">
      Name
      <input
        placeholder="Placeholder"
        className="h-10 rounded-full border border-line-input bg-transparent px-4 text-body-md outline-hidden motion-state focus:border-2 focus:border-accent"
      />
    </label>
  );
}

function Content({ type, container }: { type: ModalType; container?: HTMLElement | null }) {
  const { title, description, action } = examples[type];
  return (
    <ModalContent
      title={title}
      description={description}
      container={container ?? undefined}
      initialFocus={container ? false : undefined}
      finalFocus={container ? false : undefined}
      actions={
        <>
          {type === 'info' ? null : (
            <ModalClose render={<Button variant="ghost" size="md" />}>Cancel</ModalClose>
          )}
          <ModalClose
            render={<Button variant={type === 'danger' ? 'danger' : 'primary'} size="md" />}
          >
            {action}
          </ModalClose>
        </>
      }
    >
      {type === 'form' ? <NameField /> : null}
    </ModalContent>
  );
}

function Demo({ type }: { type: ModalType }) {
  return (
    <Modal type={type}>
      <ModalTrigger render={<Button variant="secondary" size="md" className="capitalize" />}>
        {type}
      </ModalTrigger>
      <Content type={type} />
    </Modal>
  );
}

const meta = {
  title: 'Overlays/Modal',
  component: Modal,
  argTypes: { type: { control: 'inline-radio', options: types } },
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  args: { type: 'info' },
  render: ({ type = 'info' }) => <Demo type={type} />,
};

/** Open and close each type. */
export const Types: Story = {
  render: () => (
    <div className="flex gap-3 rounded-xl bg-surface p-6">
      {types.map((type) => (
        <Demo key={type} type={type} />
      ))}
    </div>
  ),
};

/** The Figma matrix: each dialog is held open over its own patch of page. */
function Frame({ type }: { type: ModalType }) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-body-xs-semibold text-text-muted capitalize">{type}</figcaption>
      {/* The transform keeps the fixed backdrop inside the frame. */}
      <div ref={setContainer} className="h-90 w-130 transform-gpu overflow-hidden rounded-xl">
        {container ? (
          <Modal type={type} modal={false} open disablePointerDismissal>
            <Content type={type} container={container} />
          </Modal>
        ) : null}
      </div>
    </figure>
  );
}

export const AllStates: Story = {
  render: () => (
    <div className="grid w-max grid-cols-2 gap-6 rounded-xl bg-surface p-6">
      {types.map((type) => (
        <Frame key={type} type={type} />
      ))}
    </div>
  ),
};
