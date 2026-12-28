// Opens a story of the Storybook under test in its own iframe page.
import type { Page } from '@playwright/test';

export interface StoryOptions {
  /** `system` leaves the theme to the emulated colour scheme. @default 'light' */
  theme?: 'light' | 'dark' | 'system';
  /** @default 'ltr' */
  dir?: 'ltr' | 'rtl';
  /**
   * Storybook takes only args the story declares in `args` or `argTypes`, and
   * only letters, digits, spaces, `_` and `-` in strings.
   */
  args?: Record<string, string | number | boolean>;
  reducedMotion?: boolean;
  forcedColors?: boolean;
}

export interface StoryEntry {
  id: string;
  name: string;
  title: string;
}

/**
 * `id` is the one in the Storybook URL: title and export name in kebab case,
 * `forms-button--all-states`.
 */
export async function openStory(page: Page, id: string, options: StoryOptions = {}) {
  const { theme = 'light', dir = 'ltr', args, reducedMotion, forcedColors } = options;
  if (reducedMotion !== undefined) {
    await page.emulateMedia({ reducedMotion: reducedMotion ? 'reduce' : 'no-preference' });
  }
  if (forcedColors !== undefined) {
    await page.emulateMedia({ forcedColors: forcedColors ? 'active' : 'none' });
  }

  let url = `iframe.html?id=${id}&viewMode=story&globals=theme:${theme};direction:${dir}`;
  if (args) {
    const list = Object.entries(args).map(
      ([name, value]) => `${name}:${typeof value === 'boolean' ? `!${value}` : value}`,
    );
    url += `&args=${encodeURIComponent(list.join(';'))}`;
  }
  // The pointer keeps its place across pages: left where the next trigger is, it
  // would hover it at once, and Firefox would see no movement on `hover()`.
  await page.mouse.move(0, 0);
  await page.goto(url);
  await page.waitForFunction(() => {
    const preview = (
      window as unknown as { __STORYBOOK_PREVIEW__?: { currentRender?: { phase?: string } } }
    ).__STORYBOOK_PREVIEW__;
    const failed = document.body.matches('.sb-show-errordisplay, .sb-show-nopreview');
    return (
      failed ||
      ['completed', 'afterEach', 'finished', 'errored'].includes(preview?.currentRender?.phase ?? '')
    );
  });
  const error = await page.evaluate(() =>
    document.body.matches('.sb-show-errordisplay, .sb-show-nopreview')
      ? document.body.innerText.slice(0, 800)
      : null,
  );
  if (error !== null) throw new Error(`Story ${id} did not render:\n${error}`);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

/** Every story of a title, such as 'Forms/Button'. */
export async function storiesOf(page: Page, title: string): Promise<StoryEntry[]> {
  const response = await page.request.get('index.json');
  const { entries } = (await response.json()) as {
    entries: Record<string, StoryEntry & { type: string }>;
  };
  const stories = Object.values(entries).filter(
    (entry) => entry.type === 'story' && entry.title === title,
  );
  if (stories.length === 0) throw new Error(`No stories titled "${title}" in ${response.url()}`);
  return stories;
}

/**
 * Waits until no finite animation or transition is running, or about to: a part
 * that has just opened holds its starting style for a frame before its
 * transition begins.
 */
export async function settle(page: Page) {
  type Watched = Window & { __lurtQuiet?: number };
  await page.evaluate(() => void delete (window as Watched).__lurtQuiet);
  // Polled once a frame. The predicate must not return a promise, which would
  // count as true at once.
  await page.waitForFunction(() => {
    const watched = window as Watched;
    const quiet =
      !document.querySelector('[data-starting-style]') &&
      document
        .getAnimations()
        .every(
          (animation) =>
            animation.playState !== 'running' ||
            animation.effect?.getComputedTiming().endTime === Infinity,
        );
    watched.__lurtQuiet = quiet ? (watched.__lurtQuiet ?? 0) + 1 : 0;
    return watched.__lurtQuiet > 2;
  });
}
