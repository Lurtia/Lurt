// Where focus goes when what held it leaves the table.

const focusable =
  'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]';

const row = '[data-slot="table-row"]';

const dialogs = 'dialog, [role="dialog"], [role="alertdialog"]';

/** What opens over the page and holds the focus while it is up. */
const popups = `${dialogs}, [role="menu"], [role="listbox"]`;

/** Inside what is on its way out: a leaving row, or a layer fading away. */
export const leaving = '[inert], [data-exiting]';

/** What Tab could stop at, whether or not it is on its way out. */
const controls = (root: ParentNode) =>
  Array.from(root.querySelectorAll<HTMLElement>(focusable)).filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(':disabled, [aria-disabled="true"]:not([data-slot="table-row"])'),
  );

/** Focuses the first that stays and takes it: a hidden one does not. */
function focusFirst(candidates: (HTMLElement | undefined)[]) {
  return candidates.some((element) => {
    if (!element?.isConnected || element.closest(leaving)) return false;
    element.focus();
    return element.ownerDocument.activeElement === element;
  });
}

/**
 * The same control of the next row, or of the one before; without rows left,
 * the first control of what took their place, or else the table itself. Looks
 * around at once, and moves the focus when the returned function is called: by
 * then the row may be gone. `rowSelector` is for rows that are not a TableRow.
 */
export function focusRescue(body: HTMLElement, lost: HTMLElement, rowSelector = row) {
  const candidates: (HTMLElement | undefined)[] = [];
  const from = lost.closest<HTMLElement>(rowSelector);
  if (from?.parentElement && body.contains(from)) {
    const rows = Array.from(from.parentElement.children) as HTMLElement[];
    const at = rows.indexOf(from);
    const nearest = [...rows.slice(at + 1), ...rows.slice(0, at).reverse()];
    for (const next of nearest.filter((element) => element.matches(rowSelector))) {
      const inNext = controls(next);
      if (lost !== from) candidates.push(inNext[controls(from).indexOf(lost)]);
      else if (next.tabIndex >= 0) candidates.push(next);
      candidates.push(...inNext);
    }
  }
  const table = body.closest<HTMLElement>('[data-slot="table"], table');

  return () => {
    if (focusFirst([...candidates, ...controls(body)]) || !table) return;
    if (!table.hasAttribute('tabindex')) table.tabIndex = -1;
    table.focus();
  };
}

/**
 * A menu or dialog opened from a row cannot give the focus back once that row is
 * leaving, and drops it on the page. Waits for that, then calls `rescue`. Does
 * nothing while the focus is not in such a popup. Returns how to stop waiting.
 */
export function whenPopupDrops(body: HTMLElement, rescue: () => void) {
  const page = body.ownerDocument;
  let frame = 0;
  let waiting = false;
  // Looked at on every frame: not every browser says that focus was lost.
  const look = () => {
    const active = page.activeElement;
    if (!active || active === page.body) {
      if (waiting) rescue();
      return;
    }
    const popup = active.closest(popups);
    if (!popup || popup.contains(body)) return;
    waiting = true;
    frame = requestAnimationFrame(look);
  };
  look();
  return () => cancelAnimationFrame(frame);
}

/**
 * The closest control after `element`, or else the one before it, without
 * leaving the dialog they are in.
 */
export function focusAround(element: HTMLElement) {
  const scope = element.closest(dialogs) ?? element.ownerDocument;
  const around = controls(scope).filter((other) => !element.contains(other));
  const follows = (other: HTMLElement) =>
    element.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING;
  focusFirst([
    ...around.filter(follows),
    ...around.filter((other) => !follows(other)).reverse(),
  ]);
}
