import { activeElementOf, hasFocus } from '../../../lib/has-focus';

// Where focus goes when the element that has it is about to be removed, so that
// it never falls back to <body>.

const focusable = [
  'a[href]',
  'area[href]',
  'button',
  'input',
  'select',
  'textarea',
  'summary',
  'iframe',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]',
].join();

const usable = (element: HTMLElement) =>
  element.isConnected &&
  !element.matches(':disabled') &&
  !element.closest('[inert]') &&
  (element.checkVisibility?.({ visibilityProperty: true }) ?? true);

/**
 * Moves focus out of `leaving`, if it is in there: back to `cameFrom`, or else
 * to the next Tab stop after it, the previous one, or its parent. Stays inside
 * the dialog that holds it.
 */
export function focusElsewhere(leaving: HTMLElement, cameFrom: HTMLElement | null = null) {
  const document = leaving.ownerDocument;
  const active = activeElementOf(leaving);
  if (!active || !leaving.contains(active)) return;

  // Scroll to the new place only for someone who is following the focus ring.
  const preventScroll = !active.matches(':focus-visible');
  const scope =
    leaving.closest('dialog, [role="dialog"], [role="alertdialog"]') ??
    (leaving.getRootNode() as Document | ShadowRoot);

  const stops = [...scope.querySelectorAll<HTMLElement>(focusable)].filter(
    (element) => element.tabIndex >= 0 && !leaving.contains(element),
  );
  const follows = (element: HTMLElement) =>
    Boolean(leaving.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING);

  const candidates = [
    ...(cameFrom && !leaving.contains(cameFrom) ? [cameFrom] : []),
    ...stops.filter(follows),
    ...stops.filter((element) => !follows(element)).reverse(),
  ];
  for (const candidate of candidates) {
    if (!usable(candidate)) continue;
    candidate.focus({ preventScroll });
    if (hasFocus(candidate)) return;
  }

  // Nothing else to focus on the page: the container stands in, for this once.
  const parent = leaving.parentElement;
  if (!parent || parent === document.body) return;
  if (!parent.hasAttribute('tabindex')) {
    parent.setAttribute('tabindex', '-1');
    parent.addEventListener('blur', () => parent.removeAttribute('tabindex'), { once: true });
  }
  parent.focus({ preventScroll });
}
