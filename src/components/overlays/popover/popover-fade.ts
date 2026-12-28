// A change of title, description or trigger cross-fades: a copy of what was
// there fades out over what is there now. A copy of the DOM, so that nothing of
// the caller's is mounted again and loses its state.
//
// Base UI's Popover.Viewport does this for triggers only, and sizes the popup
// itself, which the easing of its height here would fight.
import { motionTiming } from '../../../lib/motion-timing';

/** What the title and the description say. */
const wording = (content: Element) =>
  Array.from(content.querySelectorAll(':scope > [data-part]'), (part) => part.textContent).join(
    '\n',
  );

export function createFade() {
  let content: HTMLElement | null = null;
  // What was on screen before the changes of this frame.
  let before: { copy: HTMLElement; scrolled: number } | null = null;
  let entering: Animation | undefined;
  let leaving = 0;
  let done = () => {};

  /** Fades from what was there before to what is there now. */
  const run = () => {
    const last = before;
    before = null;
    const body = content?.parentElement;
    if (!last || !body || typeof content!.animate !== 'function') return;
    const { copy, scrolled } = last;
    // Nothing of the copy may answer to anything: ids name the title, and a
    // radio of the same name would take the check off the real one.
    for (const element of [copy, ...copy.querySelectorAll('[id], [name]')]) {
      element.removeAttribute('id');
      element.removeAttribute('name');
    }
    copy.inert = true;
    copy.setAttribute('aria-hidden', 'true');
    copy.setAttribute('data-leaving', '');
    Object.assign(copy.style, {
      position: 'absolute',
      left: '0',
      width: '100%',
      top: `${body.scrollTop - scrolled}px`,
      // The two add up, so what has not changed does not dim on the way.
      mixBlendMode: 'plus-lighter',
    });
    // Less than opaque if it was still on its way in.
    const { opacity } = getComputedStyle(content!);
    body.append(copy);
    // The copy may be taller than a panel that gets shorter.
    body.setAttribute('data-clipped', '');

    const timing = motionTiming(body, 'base', 'standard');
    content!.style.mixBlendMode = 'plus-lighter';
    entering?.cancel();
    entering = content!.animate([{ opacity: 0 }, { opacity: 1 }], timing);
    leaving++;
    const gone = () => {
      copy.remove();
      if (--leaving === 0 && content) content.style.mixBlendMode = '';
      done();
    };
    void copy
      .animate([{ opacity }, { opacity: 0 }], { ...timing, fill: 'forwards' })
      .finished.then(gone, gone);
  };

  return {
    run,
    /** True while something is on its way out. */
    get running() {
      return leaving > 0;
    },
    /** Call before the content changes. */
    take() {
      const body = content?.parentElement;
      if (before || !body) return;
      const taken = { copy: content!.cloneNode(true) as HTMLElement, scrolled: body.scrollTop };
      before = taken;
      // Good until this frame has been painted.
      requestAnimationFrame(() => setTimeout(() => before === taken && (before = null)));
    },
    /** `ended` is called as a fade ends. */
    attach(element: HTMLElement, ended: () => void) {
      content = element;
      done = ended;
      const words = new MutationObserver(() => {
        if (before && wording(before.copy) !== wording(element)) run();
      });
      words.observe(element, { subtree: true, childList: true, characterData: true });
      return () => {
        words.disconnect();
        content = null;
        before = null;
        done = () => {};
      };
    },
  };
}
