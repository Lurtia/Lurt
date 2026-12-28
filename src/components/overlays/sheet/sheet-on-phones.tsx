'use client';

// Popups presented as a sheet from the bottom edge of a phone. The look and the
// motion are the `sheet-*` utilities in ../styles.css, which apply only below
// 40rem, so nothing here has to know how wide the screen is.
import { createContext, useCallback, useContext, type ReactNode } from 'react';

const SheetContext = createContext(false);

export interface SheetOnPhonesProviderProps {
  /** Turns the sheets on or off for what is inside. @default true */
  enabled?: boolean;
  children?: ReactNode;
}

/**
 * Every popover, menu, select, picker, command palette and dialog inside it
 * comes up as a sheet from the bottom of the screen on a phone, where the
 * window is narrower than 40rem (640px). On a wider screen nothing changes. `sheetOnPhones` on one of them
 * says otherwise for that one.
 */
export function SheetOnPhonesProvider({ enabled = true, children }: SheetOnPhonesProviderProps) {
  return <SheetContext value={enabled}>{children}</SheetContext>;
}

/** Whether a popup is a sheet on a phone: its own prop wins over the provider. */
export function useSheetOnPhones(own: boolean | undefined) {
  const inherited = useContext(SheetContext);
  return own ?? inherited;
}

/**
 * A ref for the element pinned to the bottom edge: keeps it above an on-screen
 * keyboard, which covers the page without making it any shorter.
 */
export function useKeyboardInset(enabled: boolean) {
  return useCallback(
    (element: HTMLElement | null) => {
      const view = element?.ownerDocument.defaultView;
      const viewport = view?.visualViewport;
      if (!enabled || !element || !view || !viewport) return;
      const follow = () => {
        // Zoomed in by hand, the difference is not a keyboard.
        const covered =
          viewport.scale > 1.01
            ? 0
            : view.innerHeight - viewport.height - viewport.offsetTop;
        if (covered > 1) element.style.setProperty('--lurt-keyboard-inset', `${covered}px`);
        else element.style.removeProperty('--lurt-keyboard-inset');
      };
      follow();
      viewport.addEventListener('resize', follow);
      viewport.addEventListener('scroll', follow);
      return () => {
        viewport.removeEventListener('resize', follow);
        viewport.removeEventListener('scroll', follow);
        element.style.removeProperty('--lurt-keyboard-inset');
      };
    },
    [enabled],
  );
}

/** What dims the page behind a popup that is a sheet; a dialog has its own. */
export const sheetBackdrop =
  'fixed inset-0 z-modal hidden touch-none bg-overlay motion-backdrop max-sm:block';
