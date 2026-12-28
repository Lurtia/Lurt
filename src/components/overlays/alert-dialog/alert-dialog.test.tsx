import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState, type ComponentProps, type FormEvent } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { ButtonGroup } from '../../forms/button-group';
import { Field, Form } from '../../forms/field';
import { TagsInput } from '../../forms/tags-input';
import { TextField } from '../../forms/text-field';
import { Modal, ModalContent, ModalTrigger } from '../modal';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTrigger,
  type AlertDialogContentProps,
  type AlertDialogProps,
} from './alert-dialog';
import * as stories from './alert-dialog.stories';

function Example({
  content,
  ...props
}: AlertDialogProps & { content?: Partial<AlertDialogContentProps> }) {
  return (
    <AlertDialog {...props}>
      <AlertDialogTrigger>Open</AlertDialogTrigger>
      <AlertDialogContent title="Delete project?" description="You cannot undo it." {...content} />
    </AlertDialog>
  );
}

const button = (name: string) => screen.getByRole('button', { name });
const open = () => userEvent.click(button('Open'));
const dialog = () => screen.getByRole('alertdialog');
const gone = () => waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());

/** A promise a test settles when it likes. */
function deferred() {
  let resolve!: () => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<void>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

/** Waits for the spinner that a returned promise brings. */
const pends = (name: string) =>
  waitFor(() => expect(button(name)).toHaveAttribute('aria-busy', 'true'));

const reported: unknown[] = [];
const report = (event: ErrorEvent) => {
  event.preventDefault();
  reported.push(event.error);
};
window.addEventListener('error', report);
afterEach(() => {
  reported.length = 0;
});

describe('AlertDialog', () => {
  it('is an alert dialog named by its title and described by its description', async () => {
    render(<Example />);
    await open();
    expect(dialog()).toHaveAccessibleName('Delete project?');
    expect(dialog()).toHaveAccessibleDescription('You cannot undo it.');
    expect(dialog()).toHaveClass('motion-dialog', 'w-100');
  });

  it('has two buttons and no close button', async () => {
    render(<Example />);
    await open();
    expect(screen.getAllByRole('button').map((each) => each.textContent)).toEqual([
      'Cancel',
      'Continue',
    ]);
  });

  it('puts the confirm button first when centred, on screen and for Tab', async () => {
    render(<Example content={{ layout: 'centered' }} />);
    await open();
    expect(dialog()).toHaveClass('w-80');
    expect(screen.getAllByRole('button').map((each) => each.textContent)).toEqual([
      'Continue',
      'Cancel',
    ]);
    expect(button('Continue')).toHaveClass('w-full');
  });

  it.each([
    ['neutral', 'lucide-circle-question-mark', 'bg-accent', 'bg-accent-soft'],
    ['warning', 'lucide-triangle-alert', 'bg-accent', 'bg-warning-soft'],
    ['danger', 'lucide-trash-2', 'bg-danger', 'bg-danger-soft'],
  ] as const)('%s has its mark and its confirm button', async (tone, glyph, fill, soft) => {
    render(<Example defaultOpen content={{ tone }} />);
    const mark = dialog().querySelector(`.${soft}`)!;
    expect(mark.querySelector(`.${glyph}`)).toBeInTheDocument();
    expect(mark.closest('[aria-hidden="true"]')).toBeInTheDocument();
    expect(button('Continue')).toHaveClass(fill);
  });

  it.each(['default', 'centered'] as const)('leaves the mark out for a null icon, %s', (layout) => {
    render(<Example defaultOpen content={{ icon: null, layout }} />);
    expect(dialog().querySelector('svg')).not.toBeInTheDocument();
  });

  it('draws no empty description or body', () => {
    render(<Example defaultOpen content={{ description: '', children: false }} />);
    expect(dialog()).not.toHaveAttribute('aria-describedby');
    expect(dialog().querySelector('p')).not.toBeInTheDocument();
  });

  it('starts on the cancel button, the least destructive one', async () => {
    render(<Example content={{ tone: 'danger' }} />);
    await open();
    await waitFor(() => expect(button('Cancel')).toHaveFocus());
  });

  it('starts on a field when there is something to type first', async () => {
    render(<Example content={{ children: <input aria-label="Name" /> }} />);
    await open();
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus());
  });

  it('keeps Tab inside', async () => {
    render(<Example />);
    await open();
    await waitFor(() => expect(button('Cancel')).toHaveFocus());
    await userEvent.tab();
    expect(button('Continue')).toHaveFocus();
    await userEvent.tab();
    await waitFor(() => expect(button('Cancel')).toHaveFocus());
  });

  it.each(['Cancel', 'Continue'])('closes on %s and returns focus', async (name) => {
    render(<Example />);
    await open();
    await userEvent.click(button(name));
    await gone();
    await waitFor(() => expect(button('Open')).toHaveFocus());
  });

  it('runs the action on the confirm button only', async () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    render(<Example content={{ onConfirm }} onOpenChange={onOpenChange} />);
    await open();
    await userEvent.click(button('Cancel'));
    await gone();
    expect(onConfirm).not.toHaveBeenCalled();
    await open();
    await userEvent.click(button('Continue'));
    await gone();
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onOpenChange.mock.lastCall![0]).toBe(false);
    expect(onOpenChange.mock.lastCall![1].reason).toBe('close-press');
  });

  it('closes on Escape, but not on a press outside', async () => {
    const onOpenChange = vi.fn();
    render(<Example onOpenChange={onOpenChange} />);
    await open();
    await userEvent.click(document.querySelector('.motion-backdrop')!);
    expect(dialog()).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await gone();
    expect(onOpenChange.mock.lastCall![1].reason).toBe('escape-key');
  });

  it('can be controlled, and stays where the parent holds it', async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Example open={false} onOpenChange={onOpenChange} />);
    await open();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    rerender(<Example open onOpenChange={onOpenChange} />);
    await userEvent.click(button('Cancel'));
    await userEvent.keyboard('{Escape}');
    expect(dialog()).toBeInTheDocument();
    rerender(<Example open={false} onOpenChange={onOpenChange} />);
    await gone();
  });

  it('can be closed from actionsRef', async () => {
    const actions: NonNullable<AlertDialogProps['actionsRef']> = createRef();
    render(<Example defaultOpen actionsRef={actions} />);
    act(() => actions.current!.close());
    await gone();
  });

  it('stays open when the confirm press is prevented', async () => {
    render(<Example content={{ onConfirm: (event) => event.preventDefault() }} />);
    await open();
    await userEvent.click(button('Continue'));
    expect(dialog()).toBeInTheDocument();
    expect(button('Continue')).not.toHaveAttribute('aria-busy', 'true');
  });

  it('pends until the returned promise resolves, then closes', async () => {
    const answer = deferred();
    const onConfirm = vi.fn(() => answer.promise);
    render(<Example content={{ onConfirm }} />);
    await open();
    await userEvent.click(button('Continue'));
    await pends('Continue');
    expect(button('Cancel')).toHaveAttribute('aria-disabled', 'true');
    expect(button('Cancel')).not.toBeDisabled();

    // Neither button nor Escape answers again.
    await userEvent.click(button('Continue'));
    await userEvent.click(button('Cancel'));
    await userEvent.keyboard('{Escape}');
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(dialog()).toBeInTheDocument();

    await act(async () => answer.resolve());
    await gone();
    await waitFor(() => expect(button('Open')).toHaveFocus());

    // Asked again, it starts afresh.
    await open();
    expect(button('Continue')).not.toHaveAttribute('aria-busy', 'true');
    expect(button('Cancel')).not.toHaveAttribute('aria-disabled', 'true');
  });

  it('shows no spinner for a promise that has already settled', async () => {
    const seen: (string | null)[] = [];
    render(<Example content={{ onConfirm: async () => {} }} />);
    await open();
    const confirm = button('Continue');
    new MutationObserver(() => seen.push(confirm.getAttribute('aria-busy'))).observe(confirm, {
      attributes: true,
      attributeFilter: ['aria-busy'],
    });
    await userEvent.click(confirm);
    await gone();
    expect(seen).not.toContain('true');
  });

  it('stays for another try when the promise rejects, and reports the error', async () => {
    const answers = [deferred(), deferred()];
    let asked = 0;
    render(<Example content={{ onConfirm: () => answers[asked++]!.promise }} />);
    await open();
    await userEvent.click(button('Continue'));
    await pends('Continue');
    await act(async () => answers[0]!.reject(new Error('offline')));
    expect(button('Continue')).not.toHaveAttribute('aria-busy', 'true');
    expect(button('Cancel')).not.toHaveAttribute('aria-disabled', 'true');
    expect(reported).toEqual([new Error('offline')]);

    await userEvent.click(button('Continue'));
    await act(async () => answers[1]!.resolve());
    await gone();
  });

  it('lets an old answer close nothing', async () => {
    const answer = deferred();
    const actions: NonNullable<AlertDialogProps['actionsRef']> = createRef();
    render(<Example actionsRef={actions} content={{ onConfirm: () => answer.promise }} />);
    await open();
    await userEvent.click(button('Continue'));
    await pends('Continue');
    // The parent closes it, and it is asked again while the first action runs.
    act(() => actions.current!.close());
    await gone();
    await open();
    expect(button('Continue')).not.toHaveAttribute('aria-busy', 'true');
    await act(async () => answer.resolve());
    expect(dialog()).toBeInTheDocument();
  });

  it('copes with being unmounted while pending', async () => {
    const answer = deferred();
    const error = vi.spyOn(console, 'error');
    const { unmount } = render(<Example content={{ onConfirm: () => answer.promise }} />);
    await open();
    await userEvent.click(button('Continue'));
    unmount();
    await act(async () => answer.resolve());
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('can be told it is pending', async () => {
    const onConfirm = vi.fn();
    render(<Example content={{ pending: true, onConfirm }} />);
    await open();
    expect(button('Continue')).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(button('Continue'));
    await userEvent.click(button('Cancel'));
    await userEvent.keyboard('{Escape}');
    expect(onConfirm).not.toHaveBeenCalled();
    expect(dialog()).toBeInTheDocument();
  });

  it('keeps its pending look while it closes, when the parent resets both at once', async () => {
    // An exit that lasts, which jsdom has none of.
    const finished = deferred();
    function Parent() {
      const [open, setOpen] = useState(true);
      const [pending, setPending] = useState(true);
      return (
        <>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setPending(false);
            }}
          >
            Done
          </button>
          <Example open={open} content={{ pending }} />
        </>
      );
    }
    render(<Parent />);
    const popup = dialog();
    popup.getAnimations = () => [{ finished: finished.promise } as unknown as Animation];
    fireEvent.click(document.querySelector('button')!);
    expect(popup).toHaveAttribute('data-closed');
    expect(popup.querySelector('[data-loading]')).toBeInTheDocument();
    await act(async () => finished.resolve());
  });

  it('announces what pends, once, inside the dialog', async () => {
    const answer = deferred();
    render(
      <Example
        content={{ onConfirm: () => answer.promise, confirmProps: { loadingLabel: 'Deleting' } }}
      />,
    );
    await open();
    await userEvent.click(button('Continue'));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Deleting'));
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(dialog()).toContainElement(screen.getByRole('status'));
    await act(async () => answer.resolve());
  });

  it('can have its confirm button disabled until it may be pressed', async () => {
    const onConfirm = vi.fn();
    render(<Example content={{ confirmDisabled: true, onConfirm }} />);
    await open();
    expect(button('Continue')).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(button('Continue'));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(dialog()).toBeInTheDocument();
  });

  it('answers one press once, and not the second click of a double-click', () => {
    const onConfirm = vi.fn();
    render(<Example defaultOpen content={{ onConfirm }} />);
    fireEvent.click(button('Continue'), { detail: 2 });
    fireEvent.click(button('Cancel'), { detail: 2 });
    expect(onConfirm).not.toHaveBeenCalled();
    expect(dialog()).toBeInTheDocument();
  });

  it('is not answered by a key that is held down', async () => {
    render(<Example defaultOpen />);
    // False when the press was prevented, and with it the click it would make.
    expect(fireEvent.keyDown(button('Cancel'), { key: 'Enter', repeat: true })).toBe(false);
    expect(fireEvent.keyDown(button('Continue'), { key: 'Enter', repeat: true })).toBe(false);
    expect(fireEvent.keyDown(button('Continue'), { key: 'Enter' })).toBe(true);
  });

  it('submits the form its confirm button is tied to, and closes', async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <Example
        content={{
          confirmProps: { type: 'submit', form: 'name' },
          children: <form id="name" onSubmit={onSubmit} />,
        }}
      />,
    );
    await open();
    await userEvent.click(button('Continue'));
    await gone();
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('stays open while the form its button submits is invalid', async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    const onConfirm = vi.fn();
    render(
      <Example
        content={{
          onConfirm,
          confirmProps: { type: 'submit', form: 'name' },
          children: (
            <form id="name" onSubmit={onSubmit}>
              <input aria-label="Name" required />
            </form>
          ),
        }}
      />,
    );
    await open();
    await userEvent.click(button('Continue'));
    expect(dialog()).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();

    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Atlas');
    await userEvent.click(button('Continue'));
    await gone();
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('stays open while a Form refuses what it was sent', async () => {
    const onFormSubmit = vi.fn();
    render(
      <Example
        content={{
          confirmProps: { type: 'submit', form: 'name' },
          children: (
            <Form id="name" onFormSubmit={onFormSubmit}>
              <Field label="Name" name="name" validate={(value) => (value ? null : 'Name it.')}>
                <TextField />
              </Field>
            </Form>
          ),
        }}
      />,
    );
    await open();
    await userEvent.click(button('Continue'));
    expect(await screen.findByText('Name it.')).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(dialog()).toBeInTheDocument();
    expect(onFormSubmit).not.toHaveBeenCalled();

    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Atlas{Enter}');
    await gone();
    expect(onFormSubmit).toHaveBeenCalledOnce();
  });

  it.each([
    ['nothing', () => undefined],
    ['a promise', () => Promise.resolve()],
  ])('does not run onConfirm, returning %s, on what a Form refuses', async (_, result) => {
    const onConfirm = vi.fn(result);
    const onFormSubmit = vi.fn();
    const actionsRef = { current: null as { validate: (name?: string) => void } | null };
    render(
      <Example
        content={{
          onConfirm,
          confirmProps: { type: 'submit', form: 'name' },
          children: (
            <Form id="name" actionsRef={actionsRef} onFormSubmit={onFormSubmit}>
              <Field label="Name" name="name" validate={(value) => (value ? null : 'Name it.')}>
                <TextField />
              </Field>
            </Form>
          ),
        }}
      />,
    );
    await open();
    expect(actionsRef.current).not.toBeNull();
    await userEvent.click(button('Continue'));
    expect(await screen.findByText('Name it.')).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(dialog()).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();

    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Atlas');
    await userEvent.click(button('Continue'));
    await gone();
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onFormSubmit).toHaveBeenCalledOnce();
  });

  it('leaves an error of your own for onConfirm to take back', async () => {
    const onConfirm = vi.fn();
    function Taken() {
      const [error, setError] = useState('Name taken.');
      return (
        <Example
          content={{
            onConfirm: () => {
              onConfirm();
              setError('');
            },
            confirmProps: { type: 'submit', form: 'name' },
            children: (
              <Form id="name" onFormSubmit={() => {}}>
                <TextField label="Name" name="name" required defaultValue="Atlas" error={error} />
              </Form>
            ),
          }}
        />
      );
    }
    render(<Taken />);
    await open();
    await userEvent.click(button('Continue'));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  const held = {
    'a tag that was refused': (
      <TagsInput label="Invite" name="invite" defaultValue={['a']} addOnBlur={false} />
    ),
    'a tag that was refused inside a Field': (
      <Field label="Invite" name="invite">
        <TagsInput defaultValue={['a']} addOnBlur={false} />
      </Field>
    ),
    'a read-only value that fails validation': (
      <Field label="Invite" name="invite" validate={() => 'Not you.'}>
        <TextField readOnly defaultValue="a" />
      </Field>
    ),
  };

  it.each(
    Object.keys(held).flatMap((what) => [
      [what, 'nothing', () => undefined],
      [what, 'a promise', () => Promise.resolve()],
    ]) as [keyof typeof held, string, () => unknown][],
  )('does not run onConfirm on %s, returning %s', async (what, _, result) => {
    const onConfirm = vi.fn(result);
    render(
      <Example
        content={{
          onConfirm,
          confirmProps: { type: 'submit', form: 'name' },
          children: (
            <Form id="name" onFormSubmit={() => {}}>
              {held[what]}
            </Form>
          ),
        }}
      />,
    );
    await open();
    if (what.startsWith('a tag')) await userEvent.type(screen.getByRole('textbox'), 'a{Enter}');
    await userEvent.click(button('Continue'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(dialog()).toBeInTheDocument();
  });

  it('does not run onConfirm while what the server said stands', async () => {
    const onConfirm = vi.fn(() => Promise.resolve());
    const errors = { name: 'Taken.' };
    render(
      <Example
        content={{
          onConfirm,
          confirmProps: { type: 'submit', form: 'name' },
          children: (
            <Form id="name" errors={errors} onFormSubmit={() => {}}>
              <TextField label="Name" name="name" defaultValue="Atlas" />
            </Form>
          ),
        }}
      />,
    );
    await open();
    await userEvent.click(button('Continue'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(dialog()).toBeInTheDocument();
  });

  it('stays open after a promise while the Form still refuses to send', async () => {
    const onConfirm = vi.fn(() => Promise.resolve());
    const onFormSubmit = vi.fn();
    render(
      <Example
        content={{
          onConfirm,
          confirmProps: { type: 'submit', form: 'name' },
          children: (
            <Form id="name" onFormSubmit={onFormSubmit}>
              <TextField label="Name" name="name" defaultValue="Atlas" error="Taken." />
            </Form>
          ),
        }}
      />,
    );
    await open();
    await userEvent.click(button('Continue'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(dialog()).toBeInTheDocument();
  });

  it.each([
    ['onConfirm clears it and returns a promise', 'promise'],
    ['onConfirm clears it', 'nothing'],
    ['onFormSubmit clears it', 'submit'],
  ])('closes after a send that empties a required field, when %s', async (_, how) => {
    const onFormSubmit = vi.fn();
    function Save() {
      const [name, setName] = useState('Atlas');
      const clear = () => setName('');
      return (
        <Example
          content={{
            onConfirm:
              how === 'submit'
                ? undefined
                : how === 'promise'
                  ? async () => {
                      await new Promise((resolve) => setTimeout(resolve, 5));
                      clear();
                    }
                  : () => void setTimeout(clear),
            confirmProps: { type: 'submit', form: 'name' },
            children: (
              <Form
                id="name"
                onFormSubmit={() => {
                  onFormSubmit();
                  if (how === 'submit') clear();
                }}
              >
                <TextField
                  label="Name"
                  name="name"
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </Form>
            ),
          }}
        />
      );
    }
    render(<Save />);
    await open();
    await userEvent.click(button('Continue'));
    await gone();
    expect(onFormSubmit).toHaveBeenCalledOnce();
  });

  it.each([
    ['without a promise', () => undefined],
    ['with a promise', () => Promise.resolve()],
  ])('stays open when the handler of a sent Form marks a field, %s', async (_, result) => {
    const onFormSubmit = vi.fn();
    function Taken() {
      const [error, setError] = useState('');
      return (
        <Example
          content={{
            onConfirm: result,
            confirmProps: { type: 'submit', form: 'name' },
            children: (
              <Form
                id="name"
                onFormSubmit={() => {
                  onFormSubmit();
                  setError('Taken.');
                }}
              >
                <TextField label="Name" name="name" defaultValue="Atlas" error={error} />
              </Form>
            ),
          }}
        />
      );
    }
    render(<Taken />);
    await open();
    await userEvent.click(button('Continue'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onFormSubmit).toHaveBeenCalledOnce();
    expect(dialog()).toBeInTheDocument();
  });

  it.each([
    ['nothing', () => undefined],
    ['a promise', () => Promise.resolve()],
    ['no onConfirm', undefined],
  ])('is not held by the error of a field since turned off, returning %s', async (_, result) => {
    const onConfirm = result && vi.fn(result);
    const onFormSubmit = vi.fn();
    function Optional() {
      const [off, setOff] = useState(false);
      return (
        <Example
          content={{
            onConfirm,
            confirmProps: { type: 'submit', form: 'name' },
            children: (
              <Form id="name" onFormSubmit={onFormSubmit}>
                <Field label="Name" name="name" validate={(value) => (value ? null : 'Name it.')}>
                  <TextField disabled={off} />
                </Field>
                <button type="button" onClick={() => setOff(true)}>
                  Skip the name
                </button>
              </Form>
            ),
          }}
        />
      );
    }
    render(<Optional />);
    await open();
    await userEvent.click(button('Continue'));
    expect(await screen.findByText('Name it.')).toBeInTheDocument();
    await userEvent.click(button('Skip the name'));
    await userEvent.click(button('Continue'));
    await gone();
    expect(onFormSubmit).toHaveBeenCalledOnce();
    if (onConfirm) expect(onConfirm).toHaveBeenCalledOnce();
  });

  it.each(['error', 'the errors of the Form'])(
    'stays open over what a resolved promise says was wrong, through %s',
    async (how) => {
      const onFormSubmit = vi.fn();
      function Refused() {
        const [error, setError] = useState('');
        const [errors, setErrors] = useState<Record<string, string>>({});
        return (
          <Example
            content={{
              onConfirm: async () => {
                await new Promise((resolve) => setTimeout(resolve, 5));
                if (how === 'error') setError('Taken.');
                else setErrors({ name: 'Taken.' });
              },
              confirmProps: { type: 'submit', form: 'name' },
              children: (
                <Form id="name" errors={errors} onFormSubmit={onFormSubmit}>
                  <TextField label="Name" name="name" defaultValue="Atlas" error={error} />
                </Form>
              ),
            }}
          />
        );
      }
      render(<Refused />);
      await open();
      await userEvent.click(button('Continue'));
      expect(await screen.findByText('Taken.')).toBeInTheDocument();
      await new Promise((resolve) => setTimeout(resolve, 40));
      expect(onFormSubmit).toHaveBeenCalledOnce();
      expect(dialog()).toBeInTheDocument();
    },
  );

  it.each([
    ['without a promise', false],
    ['with a promise', true],
  ])('stays open over new errors of a Form that empties the field, %s', async (_, promise) => {
    function Password() {
      const [value, setValue] = useState('guess');
      const [errors, setErrors] = useState({});
      const refuse = () => {
        setErrors({ password: 'Wrong password.' });
        setValue('');
      };
      return (
        <Example
          content={{
            onConfirm: promise
              ? async () => {
                  await new Promise((resolve) => setTimeout(resolve, 5));
                  refuse();
                }
              : undefined,
            confirmProps: { type: 'submit', form: 'name' },
            children: (
              <Form id="name" errors={errors} onFormSubmit={promise ? () => {} : refuse}>
                <TextField
                  label="Password"
                  name="password"
                  required
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                />
              </Form>
            ),
          }}
        />
      );
    }
    render(<Password />);
    await open();
    await userEvent.click(button('Continue'));
    expect(await screen.findByText('Wrong password.')).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 40));
    expect(dialog()).toBeInTheDocument();
  });

  it.each([
    ['an error since typed over', { name: 'Taken.' }],
    ['errors that say nothing, new each time', undefined],
  ])('closes after a send, whatever is left of %s', async (_, stands) => {
    const onFormSubmit = vi.fn();
    render(
      <Example
        content={{
          confirmProps: { type: 'submit', form: 'name' },
          children: (
            <Form id="name" errors={stands ?? { name: undefined as never }} onFormSubmit={onFormSubmit}>
              <TextField label="Name" name="name" defaultValue="Atlas" />
            </Form>
          ),
        }}
      />,
    );
    await open();
    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'x');
    await userEvent.click(button('Continue'));
    await gone();
    expect(onFormSubmit).toHaveBeenCalledOnce();
  });

  it('stays open, with nothing sent, when your error is taken back only later', async () => {
    const onFormSubmit = vi.fn();
    function Late() {
      const [error, setError] = useState('Taken.');
      return (
        <Example
          content={{
            onConfirm: async () => {
              await new Promise((resolve) => setTimeout(resolve, 5));
              setError('');
            },
            confirmProps: { type: 'submit', form: 'name' },
            children: (
              <Form id="name" onFormSubmit={onFormSubmit}>
                <TextField label="Name" name="name" defaultValue="Atlas" error={error} />
              </Form>
            ),
          }}
        />
      );
    }
    render(<Late />);
    await open();
    await userEvent.click(button('Continue'));
    await new Promise((resolve) => setTimeout(resolve, 40));
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(dialog()).toBeInTheDocument();
  });

  it.each([
    ['its form does not validate', { noValidate: true }, {}],
    ['the invalid input is disabled', {}, { disabled: true }],
  ])('closes once the form is sent, when %s', async (_, formProps, inputProps) => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <Example
        content={{
          confirmProps: { type: 'submit', form: 'name' },
          children: (
            <form id="name" onSubmit={onSubmit} {...formProps}>
              <input aria-label="Email" type="email" defaultValue="x" {...inputProps} />
            </form>
          ),
        }}
      />,
    );
    await open();
    await userEvent.click(button('Continue'));
    await gone();
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('forwards to the popup and keeps the handlers of the caller', async () => {
    const ref = createRef<HTMLDivElement>();
    const onKeyDownCapture = vi.fn();
    const onClickCapture = vi.fn();
    const cancelRef = createRef<HTMLButtonElement>();
    const onCancel = vi.fn();
    const onConfirmClick = vi.fn();
    const onConfirm = vi.fn();
    render(
      <Example
        content={{
          ref,
          id: 'ask',
          className: 'w-90',
          style: { marginTop: 4 },
          onKeyDownCapture,
          onClickCapture,
          onConfirm,
          cancelProps: { ref: cancelRef, onClick: onCancel, id: 'no' },
          confirmProps: { onClick: onConfirmClick, className: 'min-w-40' },
          ...({ 'data-testid': 'popup' } as object),
        }}
      />,
    );
    await open();
    const popup = screen.getByTestId('popup');
    expect(ref.current).toBe(popup);
    expect(popup).toHaveAttribute('id', 'ask');
    expect(popup).toHaveClass('w-90');
    expect(popup).not.toHaveClass('w-100');
    expect(popup.style.marginTop).toBe('4px');
    expect(cancelRef.current).toBe(button('Cancel'));
    expect(button('Cancel')).toHaveAttribute('id', 'no');
    expect(button('Continue')).toHaveClass('min-w-40');
    await waitFor(() => expect(button('Cancel')).toHaveFocus());
    await userEvent.tab();
    expect(onKeyDownCapture).toHaveBeenCalled();
    await userEvent.click(button('Continue'));
    expect(onConfirmClick).toHaveBeenCalledOnce();
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onClickCapture).toHaveBeenCalled();
    await gone();
    await open();
    await userEvent.click(button('Cancel'));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('replaces the built-in labels', async () => {
    render(<Example defaultOpen content={{ cancelLabel: 'Anuluj', confirmLabel: 'Dalej' }} />);
    expect(button('Anuluj')).toBeInTheDocument();
    expect(button('Dalej')).toBeInTheDocument();
  });

  it('asks from inside a modal, and Escape closes the question only', async () => {
    const answer = deferred();
    render(
      <Modal>
        <ModalTrigger>Edit</ModalTrigger>
        <ModalContent title="Edit project">
          <Example content={{ onConfirm: () => answer.promise }} />
        </ModalContent>
      </Modal>,
    );
    await userEvent.click(button('Edit'));
    await open();
    expect(dialog()).toHaveAccessibleName('Delete project?');
    await userEvent.click(button('Continue'));
    await pends('Continue');
    // Pending: neither layer takes it.
    await userEvent.keyboard('{Escape}');
    expect(dialog()).toBeInTheDocument();
    expect(screen.getByRole('dialog', { hidden: true })).toBeInTheDocument();
    await act(async () => answer.resolve());
    await gone();
    expect(screen.getByRole('dialog', { name: 'Edit project' })).toBeInTheDocument();
    await waitFor(() => expect(button('Open')).toHaveFocus());
    await open();
    await userEvent.keyboard('{Escape}');
    await gone();
    expect(screen.getByRole('dialog', { name: 'Edit project' })).toBeInTheDocument();
  });

  it('keeps focus in the dialog when focused content leaves', async () => {
    const props: ComponentProps<typeof Example> = { defaultOpen: true };
    const { rerender } = render(<Example {...props} content={{ children: <input /> }} />);
    await waitFor(() => expect(screen.getByRole('textbox')).toHaveFocus());
    rerender(<Example {...props} content={{}} />);
    await waitFor(() => expect(button('Cancel')).toHaveFocus());
  });

  it('takes nothing from a button group it is declared in', () => {
    render(
      <ButtonGroup aria-label="Project" disabled size="lg">
        <Example defaultOpen />
      </ButtonGroup>,
    );
    for (const name of ['Cancel', 'Continue']) {
      expect(button(name)).not.toHaveAttribute('aria-disabled', 'true');
      expect(button(name)).toBeEnabled();
      expect(button(name)).toHaveClass('min-h-10');
    }
  });

  it('works in Strict Mode', async () => {
    const answer = deferred();
    render(
      <StrictMode>
        <Example content={{ onConfirm: () => answer.promise }} />
      </StrictMode>,
    );
    await open();
    await userEvent.click(button('Continue'));
    await pends('Continue');
    await act(async () => answer.resolve());
    await gone();
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it.each([
    ['neutral', 'default'],
    ['warning', 'centered'],
    ['danger', 'default'],
  ] as const)('is accessible when open, %s %s', async (tone, layout) => {
    render(<Example defaultOpen content={{ tone, layout, children: <input aria-label="Name" /> }} />);
    await screen.findByRole('alertdialog');
    await expectNoA11yViolations();
  });

  it('is accessible while pending', async () => {
    render(<Example defaultOpen content={{ pending: true }} />);
    await expectNoA11yViolations();
  });
});
