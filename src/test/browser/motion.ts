// Records chosen elements on every frame while an action runs, then hands the
// recording to motion-analysis.
//
// The recorder is the animations' clock: it all but stops each finite CSS
// animation and transition and moves it on itself, by the real time since the
// last frame but never by more than one 60Hz frame's worth. A slow or busy
// machine then runs the animation slower instead of skipping frames.
//
// They are not paused: Firefox turns a transition around from where its clock
// says it is, which for a paused one is not where the recorder put it, so an
// interrupted transition would jump.
import { expect, test, type Page } from '@playwright/test';

import {
  analyzeMotion,
  formatFrames,
  type AnalyzeOptions,
  type Frame,
  type Recording,
  type Sample,
} from './motion-analysis';

export * from './motion-analysis';

export interface RecordOptions {
  /** CSS selectors by name. The first match is measured on every frame. */
  targets: Record<string, string>;
  /**
   * Starts the animation. Await whatever is delayed (a tooltip opening) inside
   * it, or the recording may end before anything has happened.
   */
  action: () => Promise<unknown>;
  /**
   * Recorded frames per 60Hz frame of animation, so 4 sees four times as much
   * of each transition. JavaScript timers and tweens run on the real clock; use
   * 1 where one is involved. @default 4
   */
  slowDown?: number;
  /** Frames without any change that end the recording. @default 30 */
  quietFrames?: number;
  /** In real milliseconds. @default 45000 */
  timeout?: number;
}

interface Recorder {
  arm(quietFrames: number, timeout: number): Promise<Recording & { timedOut: boolean }>;
}

declare global {
  interface Window {
    __lurtRecorder?: Recorder;
  }
}

function install({ targets, slowDown }: { targets: Record<string, string>; slowDown: number }) {
  const measure = (selector: string): Sample | null => {
    const element = document.querySelector(selector);
    if (!element) return null;
    let opacity = 1;
    for (let node: Element | null = element; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none') return null;
      opacity *= Number(style.opacity);
    }
    const style = getComputedStyle(element);
    if (style.visibility === 'hidden') return null;
    const { x, y, width, height } = element.getBoundingClientRect();
    const transform = (['transform', 'translate', 'scale', 'rotate'] as const)
      .filter((property) => style[property] && style[property] !== 'none')
      .map((property) => `${property}:${style[property]}`)
      .join(' ');
    return { x, y, width, height, opacity, transform };
  };

  const sample = () =>
    Object.fromEntries(Object.entries(targets).map(([name, css]) => [name, measure(css)]));

  // The animations the recorder drives. `fresh` ones have not been recorded at
  // their start yet, `ended` ones have been recorded at their end.
  const driven = new Map<Animation, { fresh: boolean; ended: boolean }>();

  // Slow enough to stand still between frames, and still a running clock.
  const crawl = 1e-4;

  /** Takes every new finite animation back to its start and all but stops it. */
  const takeOver = () => {
    // Asking for the animations also creates those of styles changed just now.
    for (const animation of document.getAnimations()) {
      if (driven.has(animation) || animation.playState !== 'running') continue;
      const end = Number(animation.effect?.getComputedTiming().endTime);
      // Loops and scroll-driven animations keep their own clock.
      if (!Number.isFinite(end) || !(animation.timeline instanceof DocumentTimeline)) continue;
      animation.playbackRate = crawl;
      animation.currentTime = 0;
      driven.set(animation, { fresh: true, ended: false });
    }
  };

  // A frame can take longer than a whole transition, which would then start and
  // end unseen. So take each one as it is created: after a change to the DOM,
  // after input that changes :hover, :focus or :active, and on element.animate().
  const mutations = new MutationObserver(takeOver);
  mutations.observe(document, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
  });
  const inputs = ['pointerover', 'pointerout', 'pointerdown', 'pointerup', 'focusin', 'focusout'];
  const afterInput = () => setTimeout(takeOver);
  for (const type of inputs) document.addEventListener(type, afterInput, true);
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (...args) {
    const animation = animate.apply(this, args);
    takeOver();
    return animation;
  };

  /** Moves every driven animation on by `step`. True while any has one left. */
  const advance = (step: number) => {
    takeOver();
    let moving = false;
    for (const [animation, state] of driven) {
      // Cancelled by a newer style, or finished.
      if (animation.playState !== 'running') continue;
      if (state.fresh) {
        state.fresh = false;
        moving = true;
        continue;
      }
      if (state.ended) {
        // Its last frame has been recorded: let `finished` and the events fire.
        animation.finish();
        continue;
      }
      // Stop just short of the end first, so the last frame of the animation is
      // recorded as the animation draws it, before what follows it. (Chromium
      // rounds anything closer than this up to the end.)
      const last = Number(animation.effect!.getComputedTiming().endTime) - 0.1;
      const next = Math.min(Number(animation.currentTime) + step, last);
      animation.currentTime = next;
      state.ended = next >= last;
      moving = true;
    }
    return moving;
  };

  let previous = performance.now();
  const frames: Frame[] = [{ time: 0, animating: false, targets: sample() }];
  let armed: { quiet: number; need: number; deadline: number; done: (timedOut: boolean) => void };

  // WebKit can run two frames a fraction of a millisecond apart. The analysis
  // counts such a step as a whole millisecond of animation, so the ordinary
  // steps around it would read as jumps: take the next frame instead.
  const shortest = Math.max(slowDown, 4);

  const tick = (now: number) => {
    const passed = now - previous;
    if (passed < shortest) {
      requestAnimationFrame(tick);
      return;
    }
    previous = now;
    const step = Math.min(passed, 1000 / 60) / slowDown;
    const animating = advance(step);
    // Animation time while something is driven, else the real time that passed.
    const time = frames.at(-1)!.time + (animating ? step : passed);
    const frame = { time, animating, targets: sample() };
    const still =
      !animating && JSON.stringify(frame.targets) === JSON.stringify(frames.at(-1)!.targets);
    frames.push(frame);
    if (armed) {
      armed.quiet = still ? armed.quiet + 1 : 0;
      const timedOut = performance.now() > armed.deadline;
      if (armed.quiet >= armed.need || timedOut) return armed.done(timedOut);
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  window.__lurtRecorder = {
    arm: (need, timeout) =>
      new Promise((resolve) => {
        armed = {
          quiet: 0,
          need,
          deadline: performance.now() + timeout,
          done: (timedOut) => {
            mutations.disconnect();
            for (const type of inputs) document.removeEventListener(type, afterInput, true);
            Element.prototype.animate = animate;
            // Give what is unfinished back its own clock.
            for (const animation of driven.keys()) {
              if (animation.playState === 'running') animation.playbackRate = 1;
            }
            resolve({
              frames,
              settled: sample(),
              viewport: { width: window.innerWidth, height: window.innerHeight },
              timedOut,
            });
          },
        };
      }),
  };
}

export async function recordMotion(page: Page, options: RecordOptions): Promise<Recording> {
  const { targets, action, slowDown = 4, quietFrames = 30, timeout = 45_000 } = options;
  await page.evaluate(install, { targets, slowDown });
  await action();
  const recording = await page.evaluate(
    ([need, limit]) => window.__lurtRecorder!.arm(need!, limit!),
    [quietFrames, timeout],
  );
  if (recording.timedOut) {
    throw new Error(`Nothing settled within ${timeout}ms: something keeps changing.`);
  }
  return recording;
}

/**
 * Fails with every problem of the recording and the frames around the first of
 * each target. The full recording is attached to the test.
 */
export async function expectSmooth(recording: Recording, options: AnalyzeOptions = {}) {
  const problems = analyzeMotion(recording, options);
  if (problems.length === 0) return;

  await test.info().attach('motion.json', {
    body: JSON.stringify(recording),
    contentType: 'application/json',
  });
  const shown = new Set<string>();
  const report = problems.map((problem) => {
    const line = `${problem.target}: ${problem.kind} at frame ${problem.frame}: ${problem.message}`;
    if (shown.has(problem.target)) return line;
    shown.add(problem.target);
    return `${line}\n${formatFrames(recording, problem.target, problem.frame)}`;
  });
  expect(problems.length, `Motion problems\n${report.join('\n')}`).toBe(0);
}
