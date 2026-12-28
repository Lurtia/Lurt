import { describe, expect, it } from 'vitest';

import { analyzeMotion, type AnalyzeOptions, type Recording, type Sample } from './motion-analysis';

const rest: Sample = { x: 100, y: 100, width: 200, height: 100, opacity: 1, transform: '' };

/** A recording of one target, one frame every 16ms. */
function recording(
  steps: (Partial<Sample> | null)[],
  settled: Partial<Sample> | null = steps.at(-1)!,
  animating: boolean[] = steps.map((_, index) => index > 0 && index < steps.length - 1),
): Recording {
  return {
    viewport: { width: 1000, height: 800 },
    frames: steps.map((step, index) => ({
      time: index * 16,
      animating: animating[index]!,
      targets: { it: step && { ...rest, ...step } },
    })),
    settled: { it: settled && { ...rest, ...settled } },
  };
}

const kinds = (input: Recording, options?: AnalyzeOptions) => [
  ...new Set(analyzeMotion(input, options).map((problem) => problem.kind)),
];

// An ease-out fade and slide, the shape of a popover entrance.
const entrance = [0, 0.45, 0.68, 0.82, 0.91, 0.97, 1].map((t) => ({
  opacity: t,
  y: 100 + 8 * (1 - t),
}));

describe('analyzeMotion', () => {
  it('accepts an eased entrance and exit', () => {
    expect(kinds(recording([null, ...entrance]))).toEqual([]);
    expect(kinds(recording([...[...entrance].reverse(), null], null))).toEqual([]);
  });

  it('accepts a steep first step and a dropped frame', () => {
    const slide = [0, 52, 70, 81, 88, 96, 100].map((x) => ({ x }));
    expect(kinds(recording(slide))).toEqual([]);
    const dropped = recording([0, 10, 20, 40, 50].map((x) => ({ x })));
    for (const [index, time] of [0, 16, 32, 64, 80].entries()) dropped.frames[index]!.time = time;
    expect(kinds(dropped)).toEqual([]);
  });

  it('flags a snap in the middle', () => {
    const snap = [100, 101, 102, 180, 181, 182].map((x) => ({ x }));
    expect(kinds(recording(snap))).toContain('jump');
  });

  it('flags a change without any transition', () => {
    expect(kinds(recording([{ x: 0 }, { x: 0 }, { x: 80 }, { x: 80 }]))).toContain('jump');
  });

  it('flags backward movement and overshoot', () => {
    expect(kinds(recording([0, 30, 60, 40, 70, 100].map((x) => ({ x }))))).toContain('backward');
    expect(kinds(recording([0, 40, 80, 110, 105, 100].map((x) => ({ x }))))).toContain('overshoot');
  });

  it('calls nothing an overshoot without a settled value to pass', () => {
    // An icon that fades in and out again, caught further along the second time.
    const glimpses = [100, 96, 100, 96, 90, 93, 100].map((x, index) => ({
      x,
      opacity: [0, 0.15, 0, 0.15, 0.25, 0.18, 0][index]!,
    }));
    expect(kinds(recording(glimpses))).not.toContain('overshoot');
    expect(kinds(recording(glimpses))).toContain('backward');
  });

  it('flags something that moves and comes back, unless allowed', () => {
    const shake = recording([100, 106, 94, 106, 100].map((y) => ({ y })));
    expect(kinds(shake)).toContain('jitter');
    expect(kinds(shake, { allowReturn: true })).toContain('jitter');
    const press = recording([100, 103, 105, 103, 100].map((y) => ({ y })));
    expect(kinds(press)).toEqual(['jitter']);
    expect(kinds(press, { allowReturn: true })).toEqual([]);
  });

  it('flags a last animated frame that differs from the settled layout', () => {
    const steps = [0, 30, 55, 70, 80, 81].map((height) => ({ height }));
    expect(kinds(recording(steps, { height: 120 }))).toContain('unsettled');
  });

  it('flags abrupt entrances, exits and flicker', () => {
    expect(kinds(recording([null, {}, {}]))).toContain('abrupt-enter');
    expect(kinds(recording([{}, {}, null], null))).toContain('abrupt-exit');
    expect(
      kinds(recording([{ opacity: 0 }, null, { opacity: 0 }, { opacity: 0 }])),
    ).toContain('flicker');
  });

  it('ignores where an invisible element is', () => {
    const positioned = [null, { x: 0, y: 0, opacity: 0 }, ...entrance];
    expect(kinds(recording(positioned))).toEqual([]);
  });

  it('allows one instant reposition under reduced motion, but no movement', () => {
    const jump = recording([0, 0, 80, 80].map((x) => ({ x })));
    expect(kinds(jump, { reducedMotion: true })).toEqual([]);
    const slide = recording([0, 20, 50, 80].map((x) => ({ x })));
    expect(kinds(slide, { reducedMotion: true })).toEqual(['moved']);
  });

  it('reports a selector that matches nothing', () => {
    expect(kinds(recording([null, null], null))).toEqual(['missing']);
  });
});
