import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import { Modal, ModalContent } from '../modal';
import { Popover, PopoverContent } from '../popover';
import { SheetOnPhonesProvider } from './sheet-on-phones';
import * as stories from './sheet-on-phones.stories';

// The sheet itself is CSS that applies to a narrow screen: jsdom has no layout,
// so what it looks and moves like is in the browser tests.

const popover = (own?: boolean) => (
  <Popover defaultOpen>
    <PopoverContent title="Panel" {...(own === undefined ? {} : { sheetOnPhones: own })} />
  </Popover>
);

const sheets = () => document.querySelectorAll('.sheet-popup, .sheet-dialog');

describe('SheetOnPhonesProvider', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('leaves popups alone without it', () => {
    render(popover());
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(sheets()).toHaveLength(0);
  });

  it('makes the popups inside it sheets on a phone', () => {
    render(<SheetOnPhonesProvider>{popover()}</SheetOnPhonesProvider>);
    expect(sheets()).toHaveLength(1);
  });

  it('makes dialogs sheets too', () => {
    render(
      <SheetOnPhonesProvider>
        <Modal defaultOpen>
          <ModalContent title="Dialog" />
        </Modal>
      </SheetOnPhonesProvider>,
    );
    expect(sheets()).toHaveLength(1);
  });

  it('can be overridden either way by a popup', () => {
    render(<SheetOnPhonesProvider>{popover(false)}</SheetOnPhonesProvider>);
    expect(sheets()).toHaveLength(0);
  });

  it('can be asked of one popup without a provider', () => {
    render(popover(true));
    expect(sheets()).toHaveLength(1);
  });

  it('can be turned off', () => {
    render(<SheetOnPhonesProvider enabled={false}>{popover()}</SheetOnPhonesProvider>);
    expect(sheets()).toHaveLength(0);
  });
});
