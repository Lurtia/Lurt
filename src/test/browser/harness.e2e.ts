// The harness tested against itself: broken animations it has to catch, and the
// emulation each engine supports.
import {
  analyzeMotion,
  describeFocus,
  emulate,
  expect,
  expectFocusTrapped,
  expectFocusVisible,
  expectNoAxeViolations,
  expectSmooth,
  openStory,
  pressTab,
  recordMotion,
  settle,
  storiesOf,
  tabTo,
  test,
  type ProblemKind,
} from '.';
import type { Page } from '@playwright/test';

const fixture = (css: string, body = '<div id="box">Box</div>') => `<!doctype html>
  <html lang="en"><head><title>fixture</title><style>
    :root { --lurt-duration-base: 160ms; }
    body { margin: 0; }
    #box { position: absolute; top: 50px; left: 50px; width: 100px; height: 60px; background: #ccc; }
    ${css}
  </style></head><body>${body}</body></html>`;

const slide = `
  #box { transition: translate var(--lurt-duration-base) ease-out; }
  #box.go { translate: 200px 0; }`;

async function problemsOf(page: Page, css: string) {
  await page.setContent(fixture(css));
  const recording = await recordMotion(page, {
    targets: { box: '#box' },
    action: () => page.evaluate(() => document.getElementById('box')!.classList.add('go')),
  });
  return { recording, kinds: analyzeMotion(recording).map((problem) => problem.kind) };
}

/** Every frame takes 100ms from now on, as on a loaded CI runner. */
function slowFrames(page: Page) {
  return page.evaluate(() => {
    const busy = () => {
      const until = performance.now() + 100;
      while (performance.now() < until);
      requestAnimationFrame(busy);
    };
    requestAnimationFrame(busy);
  });
}

test('settle waits for a transition that is about to start', async ({ page }) => {
  await page.setContent(fixture(`${slide} :root { --lurt-duration-base: 500ms; }`));
  await page.evaluate(() => {
    requestAnimationFrame(() => document.getElementById('box')!.classList.add('go'));
  });
  await settle(page);
  const x = () => page.locator('#box').evaluate((box) => box.getBoundingClientRect().x);
  expect(await x()).toBe(250);
});

test.describe('motion recorder', () => {
  test('passes a transition and records its frames', async ({ page }) => {
    const { recording } = await problemsOf(page, slide);
    await expectSmooth(recording);
    const xs = new Set(recording.frames.map((frame) => Math.round(frame.targets.box!.x)));
    // Four frames per 60Hz frame: 160ms is some forty of them.
    expect(xs.size).toBeGreaterThan(10);
    expect(recording.settled.box!.x).toBe(250);
  });

  test('gets every frame on a machine too slow to draw them', async ({ page }) => {
    await page.setContent(fixture(slide));
    await slowFrames(page);
    const recording = await recordMotion(page, {
      targets: { box: '#box' },
      action: () => page.evaluate(() => document.getElementById('box')!.classList.add('go')),
    });
    await expectSmooth(recording);
    const xs = new Set(recording.frames.map((frame) => Math.round(frame.targets.box!.x)));
    expect(xs.size).toBeGreaterThan(20);
  });

  test('gets a hover transition on such a machine', async ({ page }) => {
    await page.setContent(
      // It grows, so that it stays under the pointer.
      fixture(`#box { transition: width 80ms linear; } #box:hover { width: 300px; }`),
    );
    await slowFrames(page);
    const recording = await recordMotion(page, {
      targets: { box: '#box' },
      action: () => page.locator('#box').hover(),
    });
    await expectSmooth(recording);
    const widths = new Set(recording.frames.map((frame) => Math.round(frame.targets.box!.width)));
    expect(widths.size).toBeGreaterThan(10);
  });

  test('turns a transition around from where the recorder put it', async ({ page }) => {
    await page.setContent(
      fixture(`#box { transition: translate 2s linear; } #box.go { translate: 200px 0; }`),
    );
    const recording = await recordMotion(page, {
      targets: { box: '#box' },
      // In the page, an eighth of the way on the recorder's clock and halfway on
      // the real one.
      action: () =>
        page.evaluate(async () => {
          const box = document.getElementById('box')!;
          const frame = () => new Promise(requestAnimationFrame);
          // Started from a frame callback, which is when Firefox goes by it.
          await frame();
          box.classList.add('go');
          const from = performance.now();
          while (performance.now() - from < 1000) await frame();
          box.classList.remove('go');
        }),
    });
    await expectSmooth(recording, { allowReturn: true });
    const xs = recording.frames.map((frame) => frame.targets.box!.x);
    const steps = xs.slice(1).map((x, index) => Math.abs(x - xs[index]!));
    expect(Math.max(...steps)).toBeLessThan(10);
  });

  test('records no two frames closer than a millisecond of animation', async ({ page }) => {
    await page.setContent(fixture(slide));
    // Extra frames straight after one another, as WebKit now and then runs them.
    await page.evaluate(() => {
      const real = window.requestAnimationFrame.bind(window);
      let extra = false;
      window.requestAnimationFrame = (callback) => {
        extra = !extra;
        return extra
          ? real(callback)
          : (setTimeout(() => callback(performance.now()), 0) as unknown as number);
      };
    });
    const recording = await recordMotion(page, {
      targets: { box: '#box' },
      action: () => page.evaluate(() => document.getElementById('box')!.classList.add('go')),
    });
    await expectSmooth(recording);
    const gaps = recording.frames.slice(1).map((f, i) => f.time - recording.frames[i]!.time);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(1);
  });

  const broken: [string, ProblemKind, string][] = [
    ['a change without a transition', 'jump', '#box.go { translate: 200px 0; }'],
    [
      'a move backward',
      'backward',
      `@keyframes back { 50% { translate: 150px 0; } 70% { translate: 90px 0; } to { translate: 200px 0; } }
       #box.go { animation: back 300ms linear forwards; }`,
    ],
    [
      'a snap after the last frame',
      'unsettled',
      `@keyframes short { to { translate: 100px 0; } }
       #box.go { animation: short 300ms linear; translate: 200px 0; }`,
    ],
  ];

  for (const [name, kind, css] of broken) {
    test(`catches ${name}`, async ({ page }) => {
      const { kinds } = await problemsOf(page, css);
      expect(kinds).toContain(kind);
    });
  }

  test('catches an element added without a fade', async ({ page }) => {
    await page.setContent(fixture('', '<main></main>'));
    const recording = await recordMotion(page, {
      targets: { box: '#box' },
      action: () =>
        page.evaluate(() => {
          document.querySelector('main')!.innerHTML = '<div id="box">Box</div>';
        }),
    });
    expect(analyzeMotion(recording).map((problem) => problem.kind)).toContain('abrupt-enter');
  });
});

test.describe('keyboard', () => {
  const buttons = `<style>button:focus-visible { outline: 3px solid blue; }
      #flat:focus-visible { outline: none; }</style>
    <div id="trap"><button>One</button><button id="flat">Two</button></div>`;

  test('tabs, sees focus and notices a missing ring', async ({ page }) => {
    await page.setContent(buttons);
    const one = page.getByRole('button', { name: 'One' });
    await tabTo(page, one);
    await expectFocusVisible(one);
    await pressTab(page);
    expect(await describeFocus(page)).toBe('button "Two"');
    await expect(expectFocusVisible(page.getByRole('button', { name: 'Two' }))).rejects.toThrow(
      'changes nothing',
    );
  });

  test('notices focus leaving a container', async ({ page }) => {
    await page.setContent(`${buttons}<button>Outside</button>`);
    await page.getByRole('button', { name: 'One' }).focus();
    test.setTimeout(30_000);
    await expect(expectFocusTrapped(page, page.locator('#trap'), 3)).rejects.toThrow('focus left');
  });
});

test.describe('emulation', () => {
  const media = (query: string) => `matchMedia('${query}').matches`;

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);
    test('is on', async ({ page }) => {
      expect(await page.evaluate(media('(prefers-reduced-motion: reduce)'))).toBe(true);
    });
  });

  test.describe('forced colours', () => {
    test.use(emulate.forcedColors);
    test('is on', async ({ page, browserName }) => {
      test.skip(browserName === 'webkit', 'WebKit has no forced colours');
      expect(await page.evaluate(media('(forced-colors: active)'))).toBe(true);
    });
  });

  test.describe('200% zoom', () => {
    test.use(emulate.zoom200);
    test('halves the viewport', async ({ page }) => {
      expect(await page.evaluate('[innerWidth, devicePixelRatio]')).toEqual([640, 2]);
    });
  });

  test.describe('touch', () => {
    test.use(emulate.touch);
    test('taps with a finger', async ({ page }) => {
      await page.setContent('<button>Tap</button>');
      await page.evaluate(() => {
        const button = document.querySelector('button')!;
        button.addEventListener('pointerdown', (event) => {
          button.textContent = event.pointerType;
        });
      });
      await page.locator('button').tap();
      await expect(page.locator('button')).toHaveText('touch');
    });
  });
});

test.describe('Storybook', () => {
  test('opens a story in both themes and directions', async ({ page }) => {
    const [first] = await storiesOf(page, 'Forms/Button');
    await openStory(page, first!.id, { theme: 'dark', dir: 'rtl', args: { size: 'lg' } });
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByRole('button')).toHaveClass(/\bh-12\b/);
    await openStory(page, first!.id);
    await expect(page.locator('html')).toHaveClass(/\blight\b/);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  });

  test('runs axe on a story', async ({ page }) => {
    await openStory(page, 'forms-button--playground');
    await expectNoAxeViolations(page);
  });
});
