// Where focus goes when what held it leaves the table.

const focusable =
  'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]';

const row = '[data-slot="table-row"]';

/** Inside what is on its way out: a leaving row, or a layer fading away. */
export const leaving = '[inert], [data-exiting]';

/** What Tab could stop at, whether or not it is on its way out. */
const controls = (root: ParentNode) =>
  Array.from(root.querySelectorAll<HTMLElement>(focusable)).filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(':disabled, [aria-disabled="true"]:not([data-slot="table-row"])'),
  );

const reachable = (root: ParentNode) =>
  controls(root).filter((element) => !element.closest(leaving));

/**
 * The same control of the next row, or of the one before; without rows left,
 * the first control of what took their place, or else the table itself.
 */
export function rescueFocus(body: HTMLElement, lost: HTMLElement) {
  let target: HTMLElement | undefined;
  const from = lost.closest<HTMLElement>(row);
  if (from?.parentElement && body.contains(from)) {
    const rows = Array.from(from.parentElement.children) as HTMLElement[];
    const at = rows.indexOf(from);
    const stays = (element: HTMLElement) => element.matches(row) && !element.closest(leaving);
    const next = rows.slice(at + 1).find(stays) ?? rows.slice(0, at).reverse().find(stays);
    if (next) {
      const inNext = reachable(next);
      const same = lost === from ? undefined : inNext[controls(from).indexOf(lost)];
      target = same ?? (lost === from && next.tabIndex >= 0 ? next : inNext[0]);
    }
  }
  target ??= reachable(body)[0];
  if (!target) {
    target = body.closest<HTMLElement>('[data-slot="table"]') ?? undefined;
    if (target && !target.hasAttribute('tabindex')) target.tabIndex = -1;
  }
  target?.focus();
}

/** The closest control after `element` in the page, or else the one before it. */
export function focusAround(element: HTMLElement) {
  const around = reachable(element.ownerDocument).filter((other) => !element.contains(other));
  const follows = (other: HTMLElement) =>
    element.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING;
  (around.find(follows) ?? around.at(-1))?.focus();
}
