import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  createRef,
  startTransition,
  StrictMode,
  useActionState,
  useState,
  type ComponentProps,
  type FormEvent,
} from 'react';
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
    render(<Example content={{ loading: true, onConfirm }} />);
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
          <Example open={open} content={{ loading: pending }} />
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

  describe('submitting a form', () => {
    const submits = { confirmProps: { type: 'submit', form: 'name' } } as const;
    const soon = (ms = 5) => new Promise<void>((resolve) => setTimeout(resolve, ms));
    /** Long enough for a dialog that is wrongly about to close. */
    const settled = () => act(() => soon(40));
    const name = () => screen.getByRole('textbox', { name: 'Name' });
    const confirm = () => userEvent.click(button('Continue'));

    describe('runs nothing that the form refuses', () => {
      it('in a plain form the browser refuses', async () => {
        const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
        const onConfirm = vi.fn();
        render(
          <Example
            content={{
              ...submits,
              onConfirm,
              children: (
                <form id="name" onSubmit={onSubmit}>
                  <input aria-label="Name" required />
                </form>
              ),
            }}
          />,
        );
        await open();
        await confirm();
        await settled();
        expect(dialog()).toBeInTheDocument();
        expect(onSubmit).not.toHaveBeenCalled();
        expect(onConfirm).not.toHaveBeenCalled();

        await userEvent.type(name(), 'Atlas');
        await confirm();
        await gone();
        expect(onSubmit).toHaveBeenCalledOnce();
        expect(onConfirm).toHaveBeenCalledOnce();
      });

      it.each([
        ['nothing', () => undefined],
        ['a promise', () => Promise.resolve()],
        ['no onConfirm', undefined],
      ])('in a Form with an invalid field, returning %s', async (_, result) => {
        const onConfirm = result && vi.fn(result);
        const onFormSubmit = vi.fn();
        render(
          <Example
            content={{
              ...submits,
              onConfirm,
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
        await confirm();
        expect(await screen.findByText('Name it.')).toBeInTheDocument();
        await settled();
        expect(dialog()).toBeInTheDocument();
        expect(onFormSubmit).not.toHaveBeenCalled();
        if (onConfirm) expect(onConfirm).not.toHaveBeenCalled();
        expect(name()).toHaveFocus();

        await userEvent.type(name(), 'Atlas');
        await confirm();
        await gone();
        expect(onFormSubmit).toHaveBeenCalledOnce();
        if (onConfirm) expect(onConfirm).toHaveBeenCalledOnce();
      });

      it.each([
        [
          'a tag that was refused',
          <TagsInput label="Name" name="name" defaultValue={['a']} addOnBlur={false} />,
        ],
        [
          'a tag that was refused inside a Field',
          <Field label="Name" name="name">
            <TagsInput defaultValue={['a']} addOnBlur={false} />
          </Field>,
        ],
        [
          'a read-only value that fails validation',
          <Field label="Name" name="name" validate={() => 'Not you.'}>
            <TextField readOnly defaultValue="a" />
          </Field>,
        ],
        [
          'an error of your own',
          <TextField label="Name" name="name" defaultValue="Atlas" error="Taken." />,
        ],
      ])('in a Form with %s', async (what, field) => {
        const onConfirm = vi.fn();
        const onFormSubmit = vi.fn();
        render(
          <Example
            content={{
              ...submits,
              onConfirm,
              children: (
                <Form id="name" onFormSubmit={onFormSubmit}>
                  {field}
                </Form>
              ),
            }}
          />,
        );
        await open();
        if (what.startsWith('a tag')) await userEvent.type(screen.getByRole('textbox'), 'a{Enter}');
        await confirm();
        await settled();
        expect(onConfirm).not.toHaveBeenCalled();
        expect(onFormSubmit).not.toHaveBeenCalled();
        expect(dialog()).toBeInTheDocument();
      });

      it('in a Form while what the server said stands', async () => {
        const onConfirm = vi.fn();
        const errors = { name: 'Taken.' };
        render(
          <Example
            content={{
              ...submits,
              onConfirm,
              children: (
                <Form id="name" errors={errors} onFormSubmit={() => {}}>
                  <TextField label="Name" name="name" defaultValue="Atlas" />
                </Form>
              ),
            }}
          />,
        );
        await open();
        await confirm();
        await settled();
        expect(onConfirm).not.toHaveBeenCalled();
        expect(dialog()).toBeInTheDocument();

        await userEvent.type(name(), 'x');
        await confirm();
        await gone();
        expect(onConfirm).toHaveBeenCalledOnce();
      });
    });

    // Whatever the Form makes of these, the dialog and its handlers follow it.
    it.each([
      [
        'an error of yours and one of the server',
        <TextField label="Name" name="name" defaultValue="Atlas" error="Taken." />,
      ],
      [
        'a validated field in a disabled fieldset',
        <fieldset disabled>
          <Field label="Name" name="name" validate={() => 'Not you.'}>
            <TextField />
          </Field>
        </fieldset>,
      ],
      [
        'a plain input with an error of the server',
        <Field label="Name" name="name">
          <input />
        </Field>,
      ],
    ])('runs onConfirm exactly when the Form is sent, over %s', async (_, field) => {
      const onConfirm = vi.fn();
      const onFormSubmit = vi.fn();
      const errors = { name: 'Taken.' };
      render(
        <Example
          content={{
            ...submits,
            onConfirm,
            children: (
              <Form id="name" errors={errors} onFormSubmit={onFormSubmit}>
                {field}
              </Form>
            ),
          }}
        />,
      );
      await open();
      await confirm();
      await settled();
      const sent = onFormSubmit.mock.calls.length;
      expect(onConfirm).toHaveBeenCalledTimes(sent);
      expect(screen.queryAllByRole('alertdialog')).toHaveLength(sent ? 0 : 1);
    });

    it.each([
      ['its form does not validate', { noValidate: true }, {}],
      ['the invalid input is disabled', {}, { disabled: true }],
    ])('is not held by an invalid input, when %s', async (_, formProps, inputProps) => {
      const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
      render(
        <Example
          content={{
            ...submits,
            onConfirm: () => {},
            children: (
              <form id="name" onSubmit={onSubmit} {...formProps}>
                <input aria-label="Email" type="email" defaultValue="x" {...inputProps} />
              </form>
            ),
          }}
        />,
      );
      await open();
      await confirm();
      await gone();
      expect(onSubmit).toHaveBeenCalledOnce();
    });

    it('is not held by the error of a field since turned off', async () => {
      const onConfirm = vi.fn();
      const onFormSubmit = vi.fn();
      function Optional() {
        const [off, setOff] = useState(false);
        return (
          <Example
            content={{
              ...submits,
              onConfirm,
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
      await confirm();
      expect(await screen.findByText('Name it.')).toBeInTheDocument();
      await userEvent.click(button('Skip the name'));
      await confirm();
      await gone();
      expect(onFormSubmit).toHaveBeenCalledOnce();
      expect(onConfirm).toHaveBeenCalledOnce();
    });

    /**
     * A password that `handler` answers for, sync or async. Either way it empties
     * the required field, which leaves it invalid whatever the answer.
     */
    function Password({
      handler,
      later,
      wrong,
      through = 'errors',
    }: {
      handler: 'onConfirm' | 'onFormSubmit';
      later: boolean;
      wrong: boolean;
      through?: 'errors' | 'error';
    }) {
      const [value, setValue] = useState('guess');
      const [said, setSaid] = useState('');
      const check = () => {
        setValue('');
        if (!wrong) return undefined;
        setSaid('Wrong password.');
        return false;
      };
      const run = later ? () => soon().then(check) : check;
      return (
        <Example
          content={{
            ...submits,
            onConfirm: handler === 'onConfirm' ? run : undefined,
            children: (
              <Form
                id="name"
                errors={through === 'errors' && said ? { name: said } : {}}
                onFormSubmit={handler === 'onFormSubmit' ? run : undefined}
                onSubmit={(event) => event.preventDefault()}
              >
                <TextField
                  label="Name"
                  name="name"
                  required
                  value={value}
                  onValueChange={setValue}
                  error={through === 'error' && said}
                />
              </Form>
            ),
          }}
        />
      );
    }

    const handlers = [
      ['onConfirm', false],
      ['onConfirm', true],
      ['onFormSubmit', false],
      ['onFormSubmit', true],
    ] as const;

    it.each(handlers)(
      'closes after %s saves and empties the field, later: %s',
      async (handler, later) => {
        render(<Password handler={handler} later={later} wrong={false} />);
        await open();
        await confirm();
        await gone();
      },
    );

    it.each(handlers.flatMap((row) => [[...row, 'errors'] as const, [...row, 'error'] as const]))(
      'stays over a refused password when %s answers false, later: %s, through %s',
      async (handler, later, through) => {
        render(<Password handler={handler} later={later} wrong through={through} />);
        await open();
        await confirm();
        expect(await screen.findByText('Wrong password.')).toBeInTheDocument();
        await settled();
        expect(dialog()).toBeInTheDocument();
        expect(name()).toHaveValue('');
        expect(button('Continue')).not.toHaveAttribute('aria-busy', 'true');
      },
    );

    it('pends while onFormSubmit is under way, and takes no second press', async () => {
      const answer = deferred();
      const onFormSubmit = vi.fn(() => answer.promise);
      render(
        <Example
          content={{ ...submits, children: <Form id="name" onFormSubmit={onFormSubmit} /> }}
        />,
      );
      await open();
      await confirm();
      await pends('Continue');
      await confirm();
      await userEvent.keyboard('{Escape}');
      expect(dialog()).toBeInTheDocument();
      await act(async () => answer.resolve());
      await gone();
      expect(onFormSubmit).toHaveBeenCalledOnce();
    });

    it.each([
      ['onConfirm', false],
      ['onFormSubmit', false],
      ['onConfirm', true],
      ['onFormSubmit', true],
    ])('stays when %s fails, later: %s, and reports the error', async (handler, later) => {
      const error = new Error('offline');
      const fail = later
        ? () => Promise.reject(error)
        : () => {
            throw error;
          };
      const fine = vi.fn();
      const isConfirm = handler === 'onConfirm';
      render(
        <Example
          content={{
            ...submits,
            onConfirm: isConfirm ? fail : fine,
            children: <Form id="name" onFormSubmit={isConfirm ? fine : fail} />,
          }}
        />,
      );
      await open();
      await confirm();
      await waitFor(() => expect(reported).toEqual([error]));
      await settled();
      expect(dialog()).toBeInTheDocument();
      // An onConfirm that throws at once sends nothing.
      expect(fine).toHaveBeenCalledTimes(isConfirm && !later ? 0 : 1);
    });

    it('waits for both handlers, onConfirm first, and closes only if neither says no', async () => {
      const saved = deferred();
      const order: string[] = [];
      let answer: unknown = false;
      render(
        <Example
          content={{
            ...submits,
            onConfirm: () => {
              order.push('onConfirm');
              return answer;
            },
            children: (
              <Form
                id="name"
                onFormSubmit={() => {
                  order.push('onFormSubmit');
                  return saved.promise;
                }}
              />
            ),
          }}
        />,
      );
      await open();
      await confirm();
      await pends('Continue');
      expect(order).toEqual(['onConfirm', 'onFormSubmit']);
      await act(async () => saved.resolve());
      await settled();
      expect(dialog()).toBeInTheDocument();
      answer = true;
      await confirm();
      await gone();
    });

    it.each(['Form', 'form'])('sends no %s when onConfirm prevents the press', async (kind) => {
      const sent = vi.fn((event?: unknown) => (event as FormEvent).preventDefault?.());
      render(
        <Example
          content={{
            ...submits,
            onConfirm: (event) => {
              expect(event.currentTarget).toBe(button('Continue'));
              event.preventDefault();
            },
            children:
              kind === 'Form' ? (
                <Form id="name" onSubmit={sent} onFormSubmit={sent} />
              ) : (
                <form id="name" onSubmit={sent} />
              ),
          }}
        />,
      );
      await open();
      await confirm();
      await settled();
      expect(sent).not.toHaveBeenCalled();
      expect(dialog()).toBeInTheDocument();
    });

    it('stays when nothing it can hear answers: a plain form without onConfirm', async () => {
      const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
      render(
        <Example content={{ ...submits, children: <form id="name" onSubmit={onSubmit} /> }} />,
      );
      await open();
      await confirm();
      await settled();
      expect(onSubmit).toHaveBeenCalledOnce();
      expect(dialog()).toBeInTheDocument();
    });

    it.each(['Form', 'form'])('leaves it to you to close after an action of a %s', async (kind) => {
      let right = false;
      const seen: unknown[] = [];
      function Action() {
        const [isOpen, setOpen] = useState(false);
        const [errors, action, isPending] = useActionState(
          async (_: Record<string, string>, data: FormData): Promise<Record<string, string>> => {
            seen.push(data.get('name'));
            await soon();
            if (!right) return { name: 'Taken.' };
            startTransition(() => setOpen(false));
            return {};
          },
          {},
        );
        const Tag = kind === 'Form' ? Form : 'form';
        return (
          <Example
            open={isOpen}
            onOpenChange={setOpen}
            content={{
              ...submits,
              loading: isPending,
              children: (
                <Tag id="name" action={action} {...(kind === 'Form' && { errors })}>
                  <TextField label="Name" name="name" defaultValue="Atlas" />
                  {kind === 'form' ? errors.name : null}
                </Tag>
              ),
            }}
          />
        );
      }
      render(<Action />);
      await open();
      await confirm();
      expect(await screen.findByText('Taken.')).toBeInTheDocument();
      await settled();
      expect(dialog()).toBeInTheDocument();

      right = true;
      await userEvent.type(name(), 'x');
      await confirm();
      await gone();
      expect(seen).toHaveLength(2);
      expect(seen[0]).toBe('Atlas');
    });

    it('lets a Form be submitted from elsewhere without answering the dialog', async () => {
      const onConfirm = vi.fn();
      const onFormSubmit = vi.fn();
      render(
        <Example
          content={{
            ...submits,
            onConfirm,
            children: (
              <Form id="name" onFormSubmit={onFormSubmit}>
                <button type="submit">Save draft</button>
              </Form>
            ),
          }}
        />,
      );
      await open();
      await userEvent.click(button('Save draft'));
      await settled();
      expect(onFormSubmit).toHaveBeenCalledOnce();
      expect(onConfirm).not.toHaveBeenCalled();
      expect(dialog()).toBeInTheDocument();
    });
  });

  it.each([
    ['false', () => false],
    ['a promise of false', () => Promise.resolve(false)],
  ])('stays open when onConfirm returns %s', async (_, onConfirm) => {
    render(<Example content={{ onConfirm }} />);
    await open();
    await userEvent.click(button('Continue'));
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(dialog()).toBeInTheDocument();
    await userEvent.click(button('Cancel'));
    await gone();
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
    render(
      <Example defaultOpen content={{ tone, layout, children: <input aria-label="Name" /> }} />,
    );
    await screen.findByRole('alertdialog');
    await expectNoA11yViolations();
  });

  it('is accessible while pending', async () => {
    render(<Example defaultOpen content={{ loading: true }} />);
    await expectNoA11yViolations();
  });
});
