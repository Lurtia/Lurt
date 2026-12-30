import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Field, Form } from '../field';
import { PictureField, type PictureFieldProps } from './picture-field';
import * as stories from './picture-field.stories';

const photo = (name = 'face.png', type = 'image/png', size = 4) => {
  const made = new File(['lurt'], name, { type });
  Object.defineProperty(made, 'size', { value: size });
  return made;
};

const input = () => document.querySelector<HTMLInputElement>('input[type=file]')!;
const zone = () => document.querySelector<HTMLElement>('[data-picture-field]')!;
const pick = () => screen.getByRole('button', { name: /^(Upload|Change) photo$/ });
const remove = () => screen.queryByRole('button', { name: 'Remove' });
const status = () => screen.getByRole('status');
const Photo = (props: PictureFieldProps) => <PictureField label="Photo" {...props} />;
const carrying = (files: File[]) => ({ types: ['Files'], files, items: [], dropEffect: 'none' });

describe('PictureField', () => {
  const { createObjectURL, revokeObjectURL } = URL;
  // Vitest cannot make an address for a jsdom file, and no picture loads in jsdom.
  beforeEach(() => {
    let made = 0;
    URL.createObjectURL = vi.fn(() => `blob:picture-${++made}`);
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => {
    vi.useRealTimers();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));

  describe('semantics', () => {
    it('is a group named by its label, with a button described by the helper', async () => {
      const { container } = render(<Photo helper="Square, at least 256 px" />);
      expect(screen.getByRole('group')).toHaveAccessibleName('Photo');
      expect(pick()).toHaveAccessibleName('Upload photo');
      expect(pick()).toHaveAccessibleDescription('Square, at least 256 px');
      expect(remove()).not.toBeInTheDocument();
      await expectNoA11yViolations(container);
    });

    it('offers to change and remove a picture it has', () => {
      render(<Photo defaultValue="/me.png" />);
      expect(pick()).toHaveAccessibleName('Change photo');
      expect(remove()).toBeVisible();
    });

    it('names the picture with alt', () => {
      render(<Photo defaultValue="/me.png" alt="Ada Lovelace" />);
      expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toBeInTheDocument();
    });

    it('takes a file input for pictures, with words of your own', () => {
      render(
        <Photo
          name="logo"
          capture="user"
          uploadLabel="Add a logo"
          changeLabel="Swap"
          removeLabel="Take away"
        />,
      );
      expect(input()).toHaveAttribute('accept', 'image/*');
      expect(input()).toHaveAttribute('name', 'logo');
      expect(input()).toHaveAttribute('capture', 'user');
      expect(screen.getByRole('button', { name: 'Add a logo' })).toBeVisible();
    });

    it('joins a Field: its name, description and disabled', () => {
      render(
        <Field label="Avatar" description="Shown to your team." disabled>
          <PictureField label="Not this" helper="Nor this" />
        </Field>,
      );
      expect(screen.getByRole('group')).toHaveAccessibleName('Avatar');
      expect(screen.queryByText('Not this')).not.toBeInTheDocument();
      expect(screen.queryByText('Nor this')).not.toBeInTheDocument();
      expect(pick()).toBeDisabled();
    });
  });

  describe('picking and removing', () => {
    it('tells of a picked file, shows the buttons for it and says it', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Photo onValueChange={onValueChange} />);
      const file = photo();
      await user.upload(input(), file);
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith(file);
      expect(pick()).toHaveAccessibleName('Change photo');
      expect(remove()).toBeVisible();
      await waitFor(() => expect(status()).toHaveTextContent('Picture selected'));
    });

    it('removes the picture and moves focus to the button that stays', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Photo defaultValue="/me.png" onValueChange={onValueChange} />);
      await user.click(remove()!);
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith(null);
      expect(pick()).toHaveAccessibleName('Upload photo');
      expect(pick()).toHaveFocus();
      await waitFor(() => expect(remove()).not.toBeInTheDocument());
      await waitFor(() => expect(status()).toHaveTextContent('Picture removed'));
    });

    it('takes a dropped and a pasted picture', () => {
      const onValueChange = vi.fn();
      render(<Photo onValueChange={onValueChange} />);
      const dropped = photo('dropped.png');
      fireEvent.drop(zone(), { dataTransfer: carrying([dropped]) });
      expect(onValueChange).toHaveBeenLastCalledWith(dropped);
      const pasted = photo('pasted.png');
      fireEvent.paste(pick(), { clipboardData: { files: [pasted] } });
      expect(onValueChange).toHaveBeenLastCalledWith(pasted);
    });

    it('marks itself while files are over it', () => {
      render(<Photo />);
      fireEvent.dragEnter(zone(), { dataTransfer: carrying([photo()]) });
      expect(zone()).toHaveAttribute('data-dragging');
      fireEvent.drop(zone(), { dataTransfer: carrying([photo()]) });
      expect(zone()).not.toHaveAttribute('data-dragging');
    });

    it('turns down another type and a file too large, and keeps the picture', async () => {
      const user = userEvent.setup({ applyAccept: false });
      const onValueChange = vi.fn();
      const onFilesRejected = vi.fn();
      render(
        <Photo
          defaultValue="/me.png"
          helper="Square"
          maxSize={10}
          onValueChange={onValueChange}
          onFilesRejected={onFilesRejected}
        />,
      );
      await user.upload(input(), photo('notes.txt', 'text/plain'));
      expect(onFilesRejected).toHaveBeenLastCalledWith([
        expect.objectContaining({ reason: 'type' }),
      ]);
      expect(pick()).toHaveAccessibleDescription('This file type is not supported');
      await waitFor(() => expect(status()).toHaveTextContent('This file type is not supported'));
      await user.upload(input(), photo('big.png', 'image/png', 11));
      expect(pick()).toHaveAccessibleDescription('This file is too large');
      expect(onValueChange).not.toHaveBeenCalled();
      expect(pick()).toHaveAccessibleName('Change photo');
      await user.upload(input(), photo());
      expect(pick()).toHaveAccessibleDescription('Square');
    });

    it('writes a rejection in words of your own', async () => {
      const user = userEvent.setup({ applyAccept: false });
      render(<Photo rejectionMessage={(all) => `No: ${all[0]!.file.name}`} />);
      await user.upload(input(), photo('notes.txt', 'text/plain'));
      expect(pick()).toHaveAccessibleDescription('No: notes.txt');
    });

    it('takes nothing while disabled', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Photo disabled defaultValue="/me.png" onValueChange={onValueChange} />);
      expect(pick()).toBeDisabled();
      expect(remove()).toBeDisabled();
      const open = vi.spyOn(input(), 'click');
      await user.click(document.querySelector('[data-picture]')!);
      expect(open).not.toHaveBeenCalled();
      fireEvent.drop(zone(), { dataTransfer: carrying([photo()]) });
      fireEvent.paste(zone(), { clipboardData: { files: [photo()] } });
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('opens the dialog from the button and from the picture', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();
      render(<Photo onClick={onClick} />);
      const open = vi.spyOn(input(), 'click');
      await user.click(pick());
      await user.click(document.querySelector('[data-picture]')!);
      expect(open).toHaveBeenCalledTimes(2);
      // Once for each press, not also for the click that opened the dialog.
      expect(onClick).toHaveBeenCalledTimes(2);
    });
  });

  describe('initials', () => {
    const avatar = () => document.querySelector<HTMLElement>('[data-picture] > span')!;

    it('stands in with initials in one of the avatar colours', () => {
      render(<Photo initials="AL" color="violet" />);
      expect(avatar()).toHaveTextContent('AL');
      expect(avatar()).toHaveClass('bg-avatar-violet-bg', 'text-avatar-violet-fg');
    });

    it('colours the icon too, and is grey without a colour', () => {
      const { rerender } = render(<Photo color="green" />);
      expect(avatar()).toHaveClass('bg-avatar-green-bg');
      expect(avatar()).not.toHaveClass('bg-row');
      rerender(<Photo />);
      expect(avatar()).toHaveClass('bg-row');
    });
  });

  describe('unavailable', () => {
    const reason = 'Needs a connection';

    it('keeps its buttons in the Tab order, saying why', async () => {
      const user = userEvent.setup();
      const { container } = render(<Photo unavailable={reason} defaultValue="/me.png" />);
      for (const button of [pick(), remove()!]) {
        await user.tab();
        expect(button).toHaveFocus();
        expect(button).toHaveAttribute('aria-disabled', 'true');
        expect(button).not.toBeDisabled();
        expect(button).toHaveAccessibleDescription(reason);
      }
      expect(zone()).toHaveAttribute('data-unavailable');
      await expectNoA11yViolations(container);
    });

    it('adds the reason to the description of the helper', () => {
      render(<Photo unavailable={reason} helper="Square" />);
      expect(pick()).toHaveAccessibleDescription(`Square ${reason}`);
    });

    it('takes and removes nothing, by any way in', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Photo unavailable={reason} defaultValue="/me.png" onValueChange={onValueChange} />);
      const open = vi.spyOn(input(), 'click');
      await user.click(pick());
      await user.click(remove()!);
      await user.click(document.querySelector('[data-picture]')!);
      expect(open).not.toHaveBeenCalled();
      // A label of the field clicks the input itself.
      expect(fireEvent.click(input())).toBe(false);
      fireEvent.drop(zone(), { dataTransfer: carrying([photo()]) });
      fireEvent.paste(zone(), { clipboardData: { files: [photo()] } });
      await user.upload(input(), photo());
      expect(onValueChange).not.toHaveBeenCalled();
      expect(pick()).toHaveAccessibleName('Change photo');
    });

    it('does not mark itself under a dragged file', () => {
      render(<Photo unavailable={reason} />);
      fireEvent.dragEnter(zone(), { dataTransfer: carrying([photo()]) });
      expect(zone()).not.toHaveAttribute('data-dragging');
    });

    it('works again once it is available, on the same button', async () => {
      const user = userEvent.setup();
      const { rerender } = render(<Photo unavailable={reason} />);
      const button = pick();
      rerender(<Photo />);
      expect(pick()).toBe(button);
      expect(button).not.toHaveAttribute('aria-disabled');
      const open = vi.spyOn(input(), 'click');
      await user.click(button);
      expect(open).toHaveBeenCalledOnce();
    });

    it('still hands a Form the picture it has', async () => {
      const user = userEvent.setup();
      const onFormSubmit = vi.fn();
      render(
        <Form onFormSubmit={onFormSubmit}>
          <Photo name="photo" defaultValue="/me.png" unavailable={reason} />
          <button type="submit">Save</button>
        </Form>,
      );
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(onFormSubmit).toHaveBeenLastCalledWith({ photo: '/me.png' }, expect.anything());
    });
  });

  describe('the value', () => {
    it('follows a controlled one', async () => {
      const user = userEvent.setup();
      function Controlled() {
        const [value, setValue] = useState<File | string | null>(null);
        return (
          <>
            <Photo value={value} onValueChange={setValue} />
            <button type="button" onClick={() => setValue('/saved.png')}>
              Saved
            </button>
          </>
        );
      }
      render(<Controlled />);
      await user.click(screen.getByRole('button', { name: 'Saved' }));
      expect(pick()).toHaveAccessibleName('Change photo');
      await user.click(remove()!);
      expect(pick()).toHaveAccessibleName('Upload photo');
    });

    it('stays what a controlled value says', async () => {
      const user = userEvent.setup();
      render(<Photo value="/me.png" onValueChange={() => {}} />);
      await user.click(remove()!);
      expect(pick()).toHaveAccessibleName('Change photo');
    });

    it('makes an address for a picked file and lets it go afterwards', async () => {
      vi.useFakeTimers();
      const { unmount } = render(<Photo value={photo()} />);
      await act(async () => {});
      expect(URL.createObjectURL).toHaveBeenCalledOnce();
      unmount();
      expect(URL.revokeObjectURL).not.toHaveBeenCalled();
      vi.runAllTimers();
      expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:picture-1');
    });
  });

  describe('forms', () => {
    const form = () => document.querySelector('form')!;

    it('stops a native form without a required picture, and says so', async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn((event) => event.preventDefault());
      render(
        <form onSubmit={onSubmit}>
          <Photo required />
        </form>,
      );
      act(() => form().requestSubmit());
      expect(onSubmit).not.toHaveBeenCalled();
      expect(pick()).toHaveFocus();
      expect(pick()).toHaveAccessibleDescription(/\S/);
      await user.upload(input(), photo());
      expect(pick()).not.toHaveAccessibleDescription();
      act(() => form().requestSubmit());
      expect(onSubmit).toHaveBeenCalledOnce();
    });

    it('lets a saved picture answer required', () => {
      const onSubmit = vi.fn((event) => event.preventDefault());
      render(
        <form onSubmit={onSubmit}>
          <Photo required defaultValue="/me.png" />
        </form>,
      );
      act(() => form().requestSubmit());
      expect(onSubmit).toHaveBeenCalledOnce();
    });

    it('goes back to its first picture when the form is reset', async () => {
      const user = userEvent.setup();
      render(
        <form>
          <Photo defaultValue="/me.png" />
          <button type="reset">Reset</button>
        </form>,
      );
      await user.click(remove()!);
      await user.click(screen.getByRole('button', { name: 'Reset' }));
      await waitFor(() => expect(pick()).toHaveAccessibleName('Change photo'));
    });

    it('hands a Form the file, the saved address or nothing', async () => {
      const user = userEvent.setup();
      const onFormSubmit = vi.fn();
      render(
        <Form onFormSubmit={onFormSubmit}>
          <Photo name="photo" defaultValue="/me.png" />
          <button type="submit">Save</button>
        </Form>,
      );
      const save = screen.getByRole('button', { name: 'Save' });
      await user.click(save);
      expect(onFormSubmit).toHaveBeenLastCalledWith({ photo: '/me.png' }, expect.anything());
      const file = photo();
      await user.upload(input(), file);
      await user.click(save);
      expect(onFormSubmit).toHaveBeenLastCalledWith({ photo: file }, expect.anything());
      await user.click(remove()!);
      await user.click(save);
      expect(onFormSubmit).toHaveBeenLastCalledWith({ photo: null }, expect.anything());
    });

    it('shows what a Form says under the field', async () => {
      const user = userEvent.setup();
      const onFormSubmit = vi.fn();
      render(
        <Form onFormSubmit={onFormSubmit}>
          <Photo name="photo" required requiredMessage="Add a photo." />
          <button type="submit">Save</button>
        </Form>,
      );
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(onFormSubmit).not.toHaveBeenCalled();
      expect(await screen.findByText('Add a photo.')).toBeVisible();
      expect(pick()).toHaveFocus();
      await user.upload(input(), photo());
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(onFormSubmit).toHaveBeenCalledOnce();
    });

    const announced = (text: string) =>
      waitFor(() =>
        expect(screen.getAllByRole('status').map((region) => region.textContent)).toContain(text),
      );

    it('announces the error of a failed submit, which moves the focus to it', async () => {
      const user = userEvent.setup();
      render(
        <Form>
          <Photo name="photo" required requiredMessage="Add a photo." />
          <button type="submit">Save</button>
        </Form>,
      );
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(pick()).toHaveFocus();
      await announced('Photo: Add a photo.');
    });

    it('announces it inside a Field too', async () => {
      const user = userEvent.setup();
      render(
        <Form>
          <Field label="Avatar" name="photo">
            <PictureField required requiredMessage="Add an avatar." />
          </Field>
          <button type="submit">Save</button>
        </Form>,
      );
      await user.click(screen.getByRole('button', { name: 'Save' }));
      await announced('Avatar: Add an avatar.');
    });

    it('announces the error that removing the picture brings back', async () => {
      const user = userEvent.setup();
      render(
        <Form validationMode="onChange">
          <Photo name="cover" required requiredMessage="Add a cover." />
        </Form>,
      );
      await user.upload(input(), photo());
      // The focus goes to the button that stays, just before the error appears.
      await user.click(remove()!);
      await announced('Photo: Add a cover.');
    });

    it('lets a Form through after a file it turned down', async () => {
      const user = userEvent.setup({ applyAccept: false });
      const onFormSubmit = vi.fn();
      render(
        <Form onFormSubmit={onFormSubmit}>
          <Photo name="photo" defaultValue="/me.png" />
          <button type="submit">Save</button>
        </Form>,
      );
      await user.upload(input(), photo('notes.txt', 'text/plain'));
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(onFormSubmit).toHaveBeenCalledOnce();
    });

    it('shows an error under the field', () => {
      render(<Photo error="Needed for your badge." />);
      expect(screen.getByText('Needed for your badge.')).toBeVisible();
      expect(zone()).toHaveAttribute('data-invalid');
    });
  });

  it('forwards refs, the class and other props', () => {
    const ref = createRef<HTMLDivElement>();
    const inputRef = createRef<HTMLInputElement>();
    const buttonRef = createRef<HTMLButtonElement>();
    const { container } = render(
      <Photo
        ref={ref}
        inputRef={inputRef}
        buttonRef={buttonRef}
        className="w-40"
        data-testid="photo"
      />,
    );
    expect(screen.getByTestId('photo')).toBe(ref.current);
    expect(container.querySelector('.w-40')).toContainElement(ref.current);
    expect(inputRef.current).toBe(input());
    expect(buttonRef.current).toBe(pick());
  });

  it('works in Strict Mode', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <StrictMode>
        <Photo onValueChange={onValueChange} />
      </StrictMode>,
    );
    await user.upload(input(), photo());
    expect(onValueChange).toHaveBeenCalledOnce();
    expect(pick()).toHaveAccessibleName('Change photo');
  });
});
