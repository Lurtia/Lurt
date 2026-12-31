// A change of title, description or trigger cross-fades: a copy of what was
// there fades out over what is there now. A copy of the DOM, so that nothing of
// the caller's is mounted again and loses its state.
//
// Base UI's Popover.Viewport does this for triggers only, and sizes the popup
// itself, which the easing of its height here would fight.
import { motionTiming } from '../../../lib/motion-timing';

// A copy starts its animations over, and a skeleton would light up as it left:
// it goes on from where the original is.
function keepPhase(original: Element, copy: Element) {
  const originals = Array.from(original.querySelectorAll('*'));
  const copies = copy.querySelectorAll('*');
  for (const animation of original.getAnimations?.({ subtree: true }) ?? []) {
    const { target } = animation.effect as KeyframeEffect;
    const element = copies[originals.indexOf(target!)];
    // Only CSS animations start by themselves on the copy.
    if (!('animationName' in animation) || !element) continue;
    (element as HTMLElement).style.animationDelay = `-${Number(animation.currentTime)}ms`;
  }
}

/** What the title and the description say. */
const wording = (content: Element) =>
  Array.from(content.querySelectorAll(':scope > [data-part]'), (part) => part.textContent).join(
    '\n',
  );

/** Where the content stood inside the box around it, as it was copied. */
function placeOf(content: HTMLElement) {
  const { offsetTop: top, offsetLeft: left } = content;
  // Not offsetWidth: rounded down, it would wrap a line of the copy anew.
  return { top, left, width: getComputedStyle(content).width };
}

/** `read` tells what is shown: a change of it cross-fades. */
export function createFade(read: (content: Element) => string = wording) {
  let content: HTMLElement | null = null;
  // What was on screen before the changes of this frame.
  let before: (ReturnType<typeof placeOf> & { copy: HTMLElement; scrolled: number }) | null = null;
  let entering: Animation | undefined;
  let leaving = 0;
  let done = () => {};

  /** Fades from what was there before to what is there now. */
  const run = () => {
    const last = before;
    before = null;
    const body = content?.parentElement;
    if (!last || !body || typeof content!.animate !== 'function') return;
    const { copy, scrolled, top, left, width } = last;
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
      margin: '0',
      // Over what was there, inside whatever room the box keeps around it.
      left: `${left}px`,
      width,
      top: `${top + body.scrollTop - scrolled}px`,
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
    // A layer of its own, or Chromium can blend the two with what is behind the
    // box: on a white card both would be gone until the end. `isolation` is not
    // enough in a box that scrolls.
    body.style.transform = 'translateZ(0)';
    entering?.cancel();
    entering = content!.animate([{ opacity: 0 }, { opacity: 1 }], timing);
    leaving++;
    const gone = () => {
      copy.remove();
      if (--leaving === 0) {
        body.style.transform = '';
        if (content) content.style.mixBlendMode = '';
      }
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
      const taken = {
        ...placeOf(content!),
        copy: content!.cloneNode(true) as HTMLElement,
        scrolled: body.scrollTop,
      };
      keepPhase(content!, taken.copy);
      before = taken;
      // Good until this frame has been painted.
      requestAnimationFrame(() => setTimeout(() => before === taken && (before = null)));
    },
    /** `ended` is called as a fade ends. */
    attach(element: HTMLElement, ended: () => void) {
      content = element;
      done = ended;
      const words = new MutationObserver(() => {
        if (before && read(before.copy) !== read(element)) run();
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
