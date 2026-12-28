// Reads a recording of an animation frame by frame and names what is wrong with
// it. Pure, so it is unit-tested; motion.ts does the recording.

export interface Sample {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Effective opacity: the element's times that of every ancestor. */
  opacity: number;
  /** Computed transform, translate, scale and rotate, for reading the report. */
  transform: string;
}

export interface Frame {
  /** Milliseconds of animation time since the recording began. */
  time: number;
  /** A finite CSS animation or transition was running somewhere in the page. */
  animating: boolean;
  /** null: not in the DOM, or not rendered. */
  targets: Record<string, Sample | null>;
}

export interface Recording {
  frames: Frame[];
  /** Measured again after everything has been still for a while. */
  settled: Record<string, Sample | null>;
  viewport: { width: number; height: number };
}

export type MotionProperty = 'x' | 'y' | 'width' | 'height' | 'opacity';

export type ProblemKind =
  /** One frame covers far more ground than the frames around it. */
  | 'jump'
  /** Moves against the direction it is going in. */
  | 'backward'
  /** Passes its destination and comes back. */
  | 'overshoot'
  /** Ends where it began but moved in between, or keeps changing direction. */
  | 'jitter'
  /** The last frame of the animation differs from the settled layout. */
  | 'unsettled'
  /** Appears already visible, without fading in. */
  | 'abrupt-enter'
  /** Disappears while still visible, without fading out. */
  | 'abrupt-exit'
  /** Leaves and comes back. */
  | 'flicker'
  /** Under reduced motion: moves or resizes in more than one step. */
  | 'moved'
  /** The target was never there; the selector is probably wrong. */
  | 'missing';

export interface Problem {
  kind: ProblemKind;
  target: string;
  property?: MotionProperty;
  /** Index into Recording.frames. */
  frame: number;
  message: string;
}

export interface AnalyzeOptions {
  /** Changes this small are noise. */
  tolerance?: { px?: number; opacity?: number };
  /** How much faster than its neighbours a frame must be to count as a jump. */
  jumpRatio?: number;
  /** Which properties to check. */
  properties?: MotionProperty[];
  /** Kinds of problem that are intended here. */
  ignore?: ProblemKind[];
  /** The target may move and come back (a press, a bounce). */
  allowReturn?: boolean;
  /** Expect fades only: no interpolated movement or resizing. */
  reducedMotion?: boolean;
}

const geometry = ['x', 'y', 'width', 'height'] as const;
const all: MotionProperty[] = [...geometry, 'opacity'];
/** Below this the element cannot be seen, so where it is does not matter. */
const invisible = 0.05;

interface Point {
  frame: number;
  time: number;
  value: number;
}

export function analyzeMotion(recording: Recording, options: AnalyzeOptions = {}): Problem[] {
  const px = options.tolerance?.px ?? 1;
  const fade = options.tolerance?.opacity ?? 0.03;
  const jumpRatio = options.jumpRatio ?? 3.5;
  const properties = options.properties ?? all;
  const { frames, settled, viewport } = recording;
  const problems: Problem[] = [];

  const names = Object.keys(frames[0]?.targets ?? settled);

  for (const target of names) {
    const samples = frames.map((frame) => frame.targets[target] ?? null);
    const last = settled[target] ?? null;

    if (!last && samples.every((sample) => !sample)) {
      problems.push({ kind: 'missing', target, frame: 0, message: 'never found' });
      continue;
    }

    checkPresence(target, samples, last);

    for (const property of properties) {
      const isFade = property === 'opacity';
      const tolerance = isFade ? fade : px;
      const points: (Point | null)[] = samples.map((sample, frame) =>
        sample && (isFade || sample.opacity >= invisible)
          ? { frame, time: frames[frame]!.time, value: sample[property] }
          : null,
      );
      const seen = points.filter((point): point is Point => point !== null);
      if (seen.length === 0) continue;

      const end = last && (isFade || last.opacity >= invisible) ? last[property] : undefined;

      if (options.reducedMotion && !isFade) {
        checkStill(target, property, points, tolerance);
        continue;
      }
      for (const run of runs(points)) checkJumps(target, property, run, isFade ? 0.2 : 4);
      checkDirection(target, property, seen, end, tolerance);
      if (end !== undefined) checkSettled(target, property, points, end, tolerance);
    }
  }

  return problems.filter((problem) => !options.ignore?.includes(problem.kind));

  function onScreen(sample: Sample) {
    return (
      sample.width * sample.height > 1 &&
      sample.x < viewport.width &&
      sample.y < viewport.height &&
      sample.x + sample.width > 0 &&
      sample.y + sample.height > 0
    );
  }

  function checkPresence(target: string, samples: (Sample | null)[], last: Sample | null) {
    const all = [...samples, last];
    let gone = false;
    let been = false;
    for (let index = 0; index < all.length; index++) {
      const now = all[index];
      const before = index > 0 ? all[index - 1] : undefined;
      const frame = Math.min(index, samples.length - 1);
      if (now) {
        if (been && gone) {
          problems.push({ kind: 'flicker', target, frame, message: 'left and came back' });
          gone = false;
        }
        if (before === null && now.opacity > 0.6 && onScreen(now)) {
          problems.push({
            kind: 'abrupt-enter',
            target,
            frame,
            message: `appeared at opacity ${round(now.opacity)}`,
          });
        }
        been = true;
      } else if (before) {
        gone = true;
        if (before.opacity > 0.4 && onScreen(before)) {
          problems.push({
            kind: 'abrupt-exit',
            target,
            frame,
            message: `disappeared at opacity ${round(before.opacity)}`,
          });
        }
      }
    }
  }

  function checkJumps(target: string, property: MotionProperty, run: Point[], smallest: number) {
    // Per millisecond, so a dropped frame does not look like a jump.
    const rate = (index: number) => {
      const from = run[index - 1];
      const to = run[index];
      return from && to ? Math.abs(to.value - from.value) / Math.max(to.time - from.time, 1) : 0;
    };
    for (let index = 1; index < run.length; index++) {
      const from = run[index - 1]!;
      const to = run[index]!;
      if (Math.abs(to.value - from.value) <= smallest) continue;
      if (rate(index) > jumpRatio * Math.max(rate(index - 1), rate(index + 1))) {
        problems.push({
          kind: 'jump',
          target,
          property,
          frame: to.frame,
          message: `${property} ${round(from.value)} → ${round(to.value)} in one frame`,
        });
      }
    }
  }

  function checkDirection(
    target: string,
    property: MotionProperty,
    seen: Point[],
    settled: number | undefined,
    tolerance: number,
  ) {
    const start = seen[0]!.value;
    const end = settled ?? seen.at(-1)!.value;
    const report = (kind: ProblemKind, point: Point, message: string) =>
      problems.push({ kind, target, property, frame: point.frame, message });

    if (Math.abs(end - start) <= tolerance) {
      const away = seen.find((point) => Math.abs(point.value - start) > tolerance);
      if (!away) return;
      if (!options.allowReturn) {
        report(
          'jitter',
          away,
          `${property} ends at ${round(start)} but was ${round(away.value)} on the way`,
        );
      } else if (reversals(seen, tolerance) > 1) {
        report('jitter', away, `${property} changed direction more than once`);
      }
      return;
    }

    const direction = Math.sign(end - start);
    let furthest = start;
    for (const point of seen) {
      if (direction * (point.value - furthest) > 0) furthest = point.value;
      else if (direction * (furthest - point.value) > tolerance) {
        report(
          'backward',
          point,
          `${property} went back from ${round(furthest)} to ${round(point.value)}`,
        );
        break;
      }
    }
    // Gone once settled, it has no destination to pass: the last value seen is
    // only where it was last caught, and turning back is reported above.
    const past = seen.find((point) => direction * (point.value - end) > tolerance);
    if (settled !== undefined && past) {
      report('overshoot', past, `${property} passed ${round(end)}, reaching ${round(past.value)}`);
    }
  }

  function checkSettled(
    target: string,
    property: MotionProperty,
    points: (Point | null)[],
    end: number,
    tolerance: number,
  ) {
    let final = -1;
    for (let index = 0; index < frames.length; index++) {
      if (frames[index]!.animating && points[index]) final = index;
    }
    if (final < 0) return;
    const point = points[final]!;
    const before = points[final - 1];
    const step = before ? Math.abs(point.value - before.value) : 0;
    if (Math.abs(end - point.value) > Math.max(tolerance, 3 * step)) {
      problems.push({
        kind: 'unsettled',
        target,
        property,
        frame: final,
        message: `${property} was ${round(point.value)} in the last animated frame, ${round(end)} once settled`,
      });
    }
  }

  function checkStill(
    target: string,
    property: MotionProperty,
    points: (Point | null)[],
    tolerance: number,
  ) {
    for (const run of runs(points)) {
      const changes = run.filter(
        (point, index) => index > 0 && Math.abs(point.value - run[index - 1]!.value) > tolerance,
      );
      if (changes.length > 1) {
        problems.push({
          kind: 'moved',
          target,
          property,
          frame: changes[0]!.frame,
          message: `${property} changed over ${changes.length} frames under reduced motion`,
        });
        return;
      }
    }
  }
}

/** The stretches of consecutive frames that have a value. */
function runs(points: (Point | null)[]) {
  const out: Point[][] = [];
  let run: Point[] = [];
  for (const point of points) {
    if (point) run.push(point);
    else if (run.length) {
      out.push(run);
      run = [];
    }
  }
  if (run.length) out.push(run);
  return out;
}

function reversals(points: Point[], tolerance: number) {
  let direction = 0;
  let extreme = points[0]!.value;
  let count = 0;
  for (const { value } of points) {
    const delta = value - extreme;
    if (direction === 0) {
      if (Math.abs(delta) > tolerance) {
        direction = Math.sign(delta);
        extreme = value;
      }
    } else if (direction * delta > 0) extreme = value;
    else if (Math.abs(delta) > tolerance) {
      direction = -direction;
      extreme = value;
      count++;
    }
  }
  return count;
}

const round = (value: number) => Math.round(value * 100) / 100;

/** The frames of one target as text, around the given frame or all of them. */
export function formatFrames(recording: Recording, target: string, around?: number, radius = 4) {
  const from = around === undefined ? 0 : Math.max(0, around - radius);
  const to = around === undefined ? recording.frames.length : around + radius + 1;
  const start = recording.frames[0]?.time ?? 0;
  const line = (label: string, sample: Sample | null | undefined, extra = '') =>
    sample
      ? `${label} x=${round(sample.x)} y=${round(sample.y)} w=${round(sample.width)} h=${round(sample.height)} o=${round(sample.opacity)} ${sample.transform}${extra}`
      : `${label} –`;
  return [
    ...recording.frames
      .slice(from, to)
      .map((frame, index) =>
        line(
          `#${from + index} ${round(frame.time - start)}ms`,
          frame.targets[target],
          frame.animating ? '' : ' (still)',
        ),
      ),
    line('settled', recording.settled[target]),
  ].join('\n');
}
