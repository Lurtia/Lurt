/** Whether an animation or a transition in `scope` is changing a height. */
export const changesHeight = (scope: Element) =>
  (scope.getAnimations?.({ subtree: true }) ?? []).some((animation) => {
    const effect = animation.effect as KeyframeEffect | null;
    return (
      animation.playState !== 'finished' &&
      // A loop goes nowhere.
      effect?.getComputedTiming().endTime !== Infinity &&
      (effect?.getKeyframes().some((frame) => 'height' in frame) ?? false)
    );
  });
