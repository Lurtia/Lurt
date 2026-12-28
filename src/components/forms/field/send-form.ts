/** One press of a button outside the form, such as a dialog's, that submits it. */
interface Press {
  /** Runs once the form lets the submit through; `false` calls it off. */
  first: () => boolean;
  /** What the form's `onFormSubmit` returned, if it has one. */
  answers: unknown[];
  /** Whether the form let it through, and then whether `first` did. */
  sent: boolean;
}

/** Every `Form`: these judge their fields only once the submit event is there. */
export const lurtForms = new WeakSet<HTMLFormElement>();

const presses = new WeakMap<HTMLFormElement, Press>();

/** For a `Form` that has let a submit through. `false`: it was called off. */
export function letThrough(form: HTMLFormElement) {
  const press = presses.get(form);
  if (press) press.sent = press.first();
  return press ? press.sent : true;
}

/** For a `Form`: runs its handler, and hands what it returns to who pressed. */
export function answer(form: HTMLFormElement | null, handler: () => unknown) {
  const press = form && presses.get(form);
  if (!press) return void handler();
  // One that throws has not succeeded; React reports the error.
  let result: unknown = false;
  try {
    result = handler();
  } finally {
    press.answers.push(result);
  }
}

/**
 * Submits `form` as a press on `button` would, and runs `first` only if it is
 * really sent: after the browser and the `Form` have checked it, before its
 * handlers run. Returns what those answered, or `null` if nothing was sent.
 */
export function sendForm(form: HTMLFormElement, button: HTMLElement, first: () => boolean) {
  const press: Press = { first, answers: [], sent: false };
  // The browser has checked any other form by the time it submits it.
  const plain = (event: Event) => {
    if (event.target !== form || letThrough(form)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  presses.set(form, press);
  if (!lurtForms.has(form)) form.addEventListener('submit', plain, { capture: true, once: true });
  try {
    form.requestSubmit(button);
  } finally {
    presses.delete(form);
    form.removeEventListener('submit', plain, true);
  }
  return press.sent ? press.answers : null;
}
