// Records chosen elements on every frame while an action runs, then hands the
// recording to motion-analysis.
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
   * Stretches the motion tokens, for more frames of each transition. JavaScript
   * timers are not stretched; use 1 to see the real speed. @default 4
   */
  slowDown?: number;
  /** Frames without any change that end the recording. @default 30 */
  quietFrames?: number;
  /** @default 15000 */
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
  const root = document.documentElement;
  // Defined here: this function is serialised into the page.
  const names = ['instant', 'fast', 'quick', 'base', 'slow', 'slower'].map(
    (name) => `--lurt-duration-${name}`,
  );
  const previous = names.map((name) => root.style.getPropertyValue(name));
  if (slowDown !== 1) {
    const style = getComputedStyle(root);
    const values = names.map((name) => style.getPropertyValue(name).trim());
    for (const [index, value] of values.entries()) {
      const ms = parseFloat(value) * (value.endsWith('ms') ? 1 : 1000);
      if (ms) root.style.setProperty(names[index]!, `${ms * slowDown}ms`);
    }
  }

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

  const animating = () =>
    document
      .getAnimations()
      .some(
        (animation) =>
          animation.playState === 'running' &&
          animation.effect?.getComputedTiming().endTime !== Infinity,
      );

  const frames: Frame[] = [{ time: performance.now(), animating: animating(), targets: sample() }];
  let armed: { quiet: number; need: number; deadline: number; done: (timedOut: boolean) => void };

  const tick = (time: number) => {
    const frame = { time, animating: animating(), targets: sample() };
    const still =
      !frame.animating && JSON.stringify(frame.targets) === JSON.stringify(frames.at(-1)!.targets);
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
            names.forEach((name, index) => root.style.setProperty(name, previous[index]!));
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
  const { targets, action, slowDown = 4, quietFrames = 30, timeout = 15_000 } = options;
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
