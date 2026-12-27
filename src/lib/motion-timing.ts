// For the few animations CSS cannot start by itself (reorder, height of a row
// that has no Base UI part). Durations and easings still come from the tokens.

export type MotionDuration = 'fast' | 'quick' | 'base';
export type MotionEase = 'standard' | 'enter' | 'exit';

export function motionTiming(element: Element, duration: MotionDuration, ease: MotionEase) {
  const style = getComputedStyle(element);
  const time = style.getPropertyValue(`--lurt-duration-${duration}`).trim();
  // Minified CSS may write 240ms as .24s.
  const ms = parseFloat(time) * (time.endsWith('ms') ? 1 : 1000);
  return {
    duration: Number.isFinite(ms) ? ms : 0,
    easing: style.getPropertyValue(`--lurt-ease-${ease}`).trim() || 'ease',
  };
}

export function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}
