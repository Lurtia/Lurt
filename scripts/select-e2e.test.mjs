// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { selectTests, storiesOpenedBy, storiesSpec, titleOf } from './select-e2e.mjs';

const story = (title, imports = '') => `${imports}\nexport default { title: '${title}' };`;
const spec = (id) => `await openStory(page, '${id}--playground');`;
const at = (name) => `src/components/${name}`;

// A button that a menu is built on; tabs that nothing uses; a card whose story,
// not the card itself, has a button in it.
const sources = new Map(
  Object.entries({
    'src/index.ts': "export * from './components/forms';",
    'src/lib/cn.ts': '',
    'src/styles/theme.css': '',
    'src/styles/focus.e2e.ts': spec('navigation-tabs'),
    'src/test/browser/story.ts': '',
    'src/test/browser/harness.e2e.ts': "await storiesOf(page, 'Forms/Button');",
    [storiesSpec]: '',
    [at('forms/index.ts')]: "export * from './button';",
    [at('forms/choice/choice.tsx')]: '',
    [at('forms/button/index.ts')]: "export * from './button';",
    [at('forms/button/button.tsx')]: "import { cn } from '../../../lib/cn';",
    [at('forms/button/button.stories.tsx')]: story('Forms/Button', "import './button';"),
    [at('forms/button/button.e2e.ts')]: spec('forms-button'),
    [at('overlays/menu/menu.tsx')]: "import { Button } from '../../forms/button/button';",
    [at('overlays/menu/menu.stories.tsx')]: story('Overlays/Menu', "import './menu';"),
    [at('overlays/menu/menu.e2e.ts')]: spec('overlays-menu'),
    [at('data/card/card.tsx')]: '',
    [at('data/card/card.stories.tsx')]: story(
      'Data/Card',
      "import './card';\nimport '../../forms/button/button';",
    ),
    [at('data/card/card.e2e.ts')]: spec('data-card'),
    [at('navigation/tabs/tabs.tsx')]: '',
    [at('navigation/tabs/tabs.test.tsx')]: '',
    [at('navigation/tabs/tabs.stories.tsx')]: story('Navigation/Tabs', "import './tabs';"),
    [at('navigation/tabs/tabs.e2e.ts')]: spec('navigation-tabs'),
  }),
);

const select = (...paths) =>
  selectTests(
    paths.map((path) => ({ path })),
    sources,
  );

describe('selectTests', () => {
  it('runs a component nothing else uses, the tests that open it and its axe checks', () => {
    expect(select(at('navigation/tabs/tabs.tsx'))).toEqual({
      full: false,
      specs: [at('navigation/tabs/tabs.e2e.ts'), 'src/styles/focus.e2e.ts', storiesSpec],
      titles: ['Navigation/Tabs'],
    });
  });

  it('follows a component into the components and stories that use it', () => {
    expect(select(at('forms/button/button.tsx'))).toEqual({
      full: false,
      specs: [
        at('data/card/card.e2e.ts'),
        at('forms/button/button.e2e.ts'),
        at('overlays/menu/menu.e2e.ts'),
        'src/test/browser/harness.e2e.ts',
        storiesSpec,
      ],
      titles: ['Data/Card', 'Forms/Button', 'Overlays/Menu'],
    });
  });

  it('runs only a changed test', () => {
    expect(select(at('data/card/card.e2e.ts'))).toEqual({
      full: false,
      specs: [at('data/card/card.e2e.ts')],
      titles: [],
    });
  });

  it('checks every story when the axe test itself changes', () => {
    expect(select(storiesSpec)).toEqual({ full: false, specs: [storiesSpec], titles: null });
  });

  it('runs nothing for what the browser never loads', () => {
    const paths = [
      'README.md',
      'docs/quality.md',
      'docs/design/components/button.md',
      '.github/workflows/ci.yml',
      at('navigation/tabs/tabs.test.tsx'),
      at('navigation/tabs/tabs.ssr.tsx'),
      'scripts/select-e2e.test.mjs',
      'src/index.ts',
      at('forms/index.ts'),
    ];
    expect(select(...paths)).toEqual({ full: false, specs: [], titles: [] });
  });

  it.each([
    'src/lib/cn.ts',
    'src/styles/theme.css',
    'src/styles/new.css',
    'src/test/browser/story.ts',
    at('forms/choice/choice.tsx'),
    at('forms/styles.css'),
    at('forms/button/button.css'),
    'docs/design/tokens/theme.json',
    '.storybook/preview.tsx',
    'playwright.config.ts',
    'package.json',
    'pnpm-lock.yaml',
    'scripts/serve-storybook.mjs',
    'something-new.json',
  ])('runs everything for %s', (path) => {
    expect(select(path, at('navigation/tabs/tabs.tsx'))).toMatchObject({ full: true });
  });

  it('follows an import of a folder', () => {
    const nested = new Map(sources).set(
      at('data/card/parts/part.tsx'),
      "import { Card } from '..';",
    );
    nested.set(at('data/card/index.ts'), "export * from './card';");
    nested.set(
      at('navigation/tabs/tabs.stories.tsx'),
      story('Navigation/Tabs', "import '../../data/card/parts/part';"),
    );
    const { titles } = selectTests([{ path: at('data/card/card.tsx') }], nested);
    expect(titles).toEqual(['Data/Card', 'Navigation/Tabs']);
  });

  it('runs everything once a story imports a barrel that changed', () => {
    const imported = new Map(sources).set(
      at('data/card/card.stories.tsx'),
      story('Data/Card', "import '../../forms';"),
    );
    expect(selectTests([{ path: at('forms/index.ts') }], imported)).toMatchObject({ full: true });
  });

  it('runs everything when a file is deleted, but not for a deleted test', () => {
    const gone = at('navigation/tabs/old.tsx');
    expect(selectTests([{ path: gone, deleted: true }], sources)).toMatchObject({ full: true });
    const test = at('navigation/tabs/old.e2e.ts');
    expect(selectTests([{ path: test, deleted: true }], sources)).toMatchObject({ specs: [] });
  });

  it('runs a test whose stories it cannot tell whenever a component changes', () => {
    const vague = new Map(sources).set(
      'src/styles/focus.e2e.ts',
      'await openStory(page, `${group}--playground`);',
    );
    const { specs } = selectTests([{ path: at('data/card/card.tsx') }], vague);
    expect(specs).toContain('src/styles/focus.e2e.ts');
  });
});

describe('storiesOpenedBy', () => {
  const stories = [
    ['button', 'Forms/Button'],
    ['loading', 'Forms/Field loading'],
    ['tabs', 'Navigation/Tabs'],
  ];
  const opened = (source) => [...storiesOpenedBy(source, stories).opened].sort();

  it('reads ids, also ones a helper completes, and titles', () => {
    expect(opened("openStory(page, 'forms-field-loading--toggle')")).toEqual(['loading']);
    expect(opened('const story = (name) => `forms-button--${name}`;')).toEqual(['button']);
    expect(opened("storiesOf(page, 'Navigation/Tabs')")).toEqual(['tabs']);
  });

  it('takes every story an id put together at run time can stand for', () => {
    expect(opened('openStory(page, `forms-${name}--playground`)')).toEqual(['button', 'loading']);
  });

  it('is not misled by custom properties', () => {
    const source = 'style.setProperty(`--lurt-duration-${name}`, value); var(--lurt-accent)';
    expect(storiesOpenedBy(source, stories)).toEqual({ opened: new Set(), unknown: false });
  });

  it('says when it cannot tell', () => {
    expect(storiesOpenedBy("openStory(page, 'forms-gone--x')", stories).unknown).toBe(true);
  });
});

// The selection rests on conventions; this fails when the repository drops one.
describe('this repository', () => {
  const real = new Map(
    readdirSync('src', { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => `${entry.parentPath}/${entry.name}`)
      .map((file) => [file, readFileSync(file, 'utf8')]),
  );
  const of = (ending) => [...real.keys()].filter((file) => file.endsWith(ending));
  const stories = of('.stories.tsx').map((file) => [file, titleOf(real.get(file))]);

  it('gives every story file a title to be selected by', () => {
    expect(stories.filter(([, title]) => !title)).toEqual([]);
  });

  it('can tell which stories each browser test opens', () => {
    const vague = of('.e2e.ts').filter((file) => storiesOpenedBy(real.get(file), stories).unknown);
    expect(vague).toEqual([]);
  });

  it('selects every component test for a change to that component', () => {
    for (const file of of('.e2e.ts').filter((name) => name.startsWith('src/components/'))) {
      const component = file.replace(/[^/]+$/, '');
      const own = stories.find(([story]) => story.startsWith(component));
      const { specs } = selectTests([{ path: own[0] }], real);
      expect(specs).toContain(file);
    }
    // One walk of the whole graph for each component, so it takes longer with
    // every component: more than the default 5s on a busy machine.
  }, 30_000);
});
