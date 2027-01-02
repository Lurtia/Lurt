import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Markdown, MarkdownLink, type MarkdownLinkProps } from './markdown';
import * as stories from './markdown.stories';
import { safeUrl } from './safe-url';
import { remarkCollapsible, remarkIssueKeys } from './story-plugins';

const draw = (text: string, props?: Partial<React.ComponentProps<typeof Markdown>>) =>
  render(
    <Markdown data-testid="text" {...props}>
      {text}
    </Markdown>,
  );
const text = () => screen.getByTestId('text');

describe('safeUrl', () => {
  it.each([
    'https://a.dev/x?y=1#z',
    'HTTP://a.dev',
    'mailto:a@b.dev',
    'tel:+48123',
    '/docs',
    'page?at=10:30',
    '#part',
  ])('keeps %s', (url) => expect(safeUrl(url)).toBe(url));

  it.each([
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    'data:text/html,x',
    'vbscript:x',
    'file:/',
  ])('drops %s', (url) => expect(safeUrl(url)).toBe(''));
});

describe('Markdown', () => {
  it('draws headings below the level of the page', () => {
    draw('# One\n\n###### Six', { headingLevel: 3 });
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('One');
    expect(screen.getByRole('heading', { level: 6 })).toHaveTextContent('Six');
  });

  it('shows raw HTML as text', () => {
    draw('<script>alert(1)</script>\n\n<img src="x" onerror="alert(1)"> and <b>bold</b>');
    expect(text().querySelector('script, img, b')).not.toBeInTheDocument();
    expect(text()).toHaveTextContent('<b>bold</b>');
  });

  it.each([
    '[x](javascript:alert(1))',
    '[x](&#106;avascript:alert(1))',
    '[x](data:text/html,hi)',
    '<javascript:alert(1)>',
    '![x](javascript:alert(1))',
  ])('gives %s no address', (source) => {
    draw(source);
    expect(text().querySelector('a[href], img[src]')).not.toBeInTheDocument();
  });

  it('opens a link to another site apart from the page', () => {
    draw('[out](https://a.dev) and [in](/docs)');
    expect(screen.getByRole('link', { name: 'out' })).toHaveAttribute(
      'rel',
      'noopener noreferrer nofollow ugc',
    );
    expect(screen.getByRole('link', { name: 'in' })).not.toHaveAttribute('target');
  });

  it('draws a mention as a chip, or as the caller says', () => {
    draw('Hi [@Ada](mention:ada)');
    expect(text().querySelector('[data-mention=ada]')).toHaveTextContent('@Ada');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('gives renderMention the id and the text', () => {
    const renderMention = vi.fn(() => <b>Ada L.</b>);
    draw('[@Ada](mention:ada)', { renderMention });
    expect(renderMention).toHaveBeenCalledWith({ id: 'ada', label: '@Ada' });
    expect(text()).toHaveTextContent('Ada L.');
  });

  it('keeps a mention address out of an image', () => {
    draw('![x](mention:ada)');
    expect(text().querySelector('img')).not.toBeInTheDocument();
  });

  it('loads only the images that are allowed', () => {
    draw('![ours](https://a.dev/1.png) ![theirs](https://b.dev/2.png)', {
      allowImage: (src) => src.startsWith('https://a.dev/'),
    });
    expect(screen.getByRole('img', { name: 'ours' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'theirs' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'theirs' })).toHaveAttribute(
      'href',
      'https://b.dev/2.png',
    );
  });

  it('draws fenced code with the CodeBlock of the library', () => {
    draw('```ts\nconst a = 1;\n```');
    expect(text().querySelector('[data-code-block]')).toHaveTextContent('const a = 1;');
    expect(screen.getByRole('button', { name: 'Copy code' })).toBeInTheDocument();
  });

  it('takes the words of its code blocks and task boxes from props', () => {
    draw('- [ ] ![](/a.png)\n\n```\na\n```', {
      taskLabel: 'Zadanie',
      copyLabel: 'Kopiuj',
      codeLabel: 'Kod',
    });
    expect(screen.getByRole('button', { name: 'Kopiuj' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Zadanie' })).toBeInTheDocument();
    expect(text()).not.toHaveAttribute('copyLabel');
  });

  it('shows footnotes as they were typed', () => {
    draw('Note[^1]\n\n[^1]: The note.');
    expect(text()).toHaveTextContent('[^1]');
    expect(text()).toHaveTextContent('The note.');
  });

  it('has read-only task boxes named by their text', () => {
    draw('- [x] Write it\n- [ ] Ship it');
    expect(screen.getByRole('checkbox', { name: 'Write it' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Ship it' })).toHaveAttribute(
      'aria-readonly',
      'true',
    );
  });

  it('ticks the box that was pressed, and only that one', async () => {
    const user = userEvent.setup();
    const onTaskToggle = vi.fn();
    draw('- [ ] one [ ]\n- [ ] two\n\n```\n- [ ] code\n```', { onTaskToggle });
    await user.click(screen.getByRole('checkbox', { name: 'two' }));
    expect(onTaskToggle).toHaveBeenCalledWith('- [ ] one [ ]\n- [x] two\n\n```\n- [ ] code\n```');
  });

  it('ticks the box of a text that starts with a byte order mark', async () => {
    const user = userEvent.setup();
    const onTaskToggle = vi.fn();
    draw('\uFEFF- [ ] one\n- [ ] two', { onTaskToggle });
    await user.click(screen.getByRole('checkbox', { name: 'one' }));
    await user.click(screen.getByRole('checkbox', { name: 'two' }));
    expect(onTaskToggle.mock.calls).toEqual([
      ['\uFEFF- [x] one\n- [ ] two'],
      ['\uFEFF- [ ] one\n- [x] two'],
    ]);
  });

  it('keeps its elements, and the focus, when the text changes', async () => {
    const user = userEvent.setup();
    function Tickable() {
      const [value, setValue] = useState('- [ ] one\n\n```ts\na\n```');
      return <Markdown onTaskToggle={setValue}>{value}</Markdown>;
    }
    const { container } = render(<Tickable />);
    const code = container.querySelector('[data-code-block]');
    const box = screen.getByRole('checkbox', { name: 'one' });
    await user.click(box);
    expect(box).toBeChecked();
    expect(box).toHaveFocus();
    expect(container.querySelector('[data-code-block]')).toBe(code);
  });

  it('has accessible stories', () => expectStoriesAccessible(stories), 20_000);
});

type Tree = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: Tree[];
};

/** A rehype plugin that adds these elements at the end of the text. */
const add =
  (...elements: Tree[]) =>
  () =>
  (tree: unknown) => {
    (tree as Tree).children!.push(...elements);
  };

const element = (
  tagName: string,
  properties: Record<string, unknown>,
  ...children: Tree[]
): Tree => ({ type: 'element', tagName, properties, children });
const words = (value: string): Tree => ({ type: 'text', value });

/** A link of the caller's own. */
function Routed({ node, children, ...props }: MarkdownLinkProps) {
  return (
    <a data-routed="" {...props}>
      {children}
    </a>
  );
}

describe('Markdown with plugins and components', () => {
  it('runs a remark plugin and draws its links with yours', () => {
    draw('Fixes LRT-12, not `LRT-1`.', {
      remarkPlugins: [remarkIssueKeys],
      components: { a: Routed },
    });
    const link = screen.getByRole('link', { name: 'LRT-12' });
    expect(link).toHaveAttribute('href', '/issues/LRT-12');
    expect(link).toHaveAttribute('data-routed');
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  it('keeps GFM beside your plugins', () => {
    draw('~~old~~ LRT-1', { remarkPlugins: [remarkIssueKeys] });
    expect(text().querySelector('del')).toHaveTextContent('old');
  });

  it('gives your link only addresses that are safe, and no mentions', () => {
    const Link = vi.fn(({ href }: MarkdownLinkProps) => <i data-href={href ?? 'none'} />);
    draw('[a](javascript:alert(1)) [b](/b "Title") [@Ada](mention:ada)', {
      components: { a: Link },
    });
    expect(Link.mock.calls.map(([props]) => [props.href, props.title])).toEqual([
      [undefined, undefined],
      ['/b', 'Title'],
    ]);
    expect(text().querySelector('[data-mention=ada]')).toHaveTextContent('@Ada');
  });

  it('draws a link as the library does with MarkdownLink', () => {
    const Own = (props: MarkdownLinkProps) => <MarkdownLink {...props} data-own="" />;
    draw('[out](https://a.dev) [no](javascript:x)', { components: { a: Own } });
    const out = screen.getByRole('link', { name: 'out' });
    expect(out).toHaveAttribute('rel', 'noopener noreferrer nofollow ugc');
    expect(out).toHaveAttribute('data-own');
    expect(out).not.toHaveAttribute('node');
    expect(screen.queryByRole('link', { name: 'no' })).not.toBeInTheDocument();
    expect(text()).toHaveTextContent('no');
  });

  it('gives your components a node that can be sent to a Client Component', () => {
    const Heading = vi.fn(({ children }: { children?: React.ReactNode }) => <h2>{children}</h2>);
    draw('# One', { components: { h1: Heading } });
    const [props] = Heading.mock.calls[0]! as unknown as [{ node: unknown }];
    expect(JSON.stringify(props.node)).not.toContain('lurt');
    expect(props.node).not.toHaveProperty('data');
  });

  it('still shows an image it may not load as a link', () => {
    const Image = () => <b>loaded</b>;
    draw('![ours](/1.png) ![theirs](https://b.dev/2.png)', {
      allowImage: (src) => src.startsWith('/'),
      components: { img: Image },
    });
    expect(text()).toHaveTextContent('loaded theirs');
    expect(screen.getByRole('link', { name: 'theirs' })).toBeInTheDocument();
  });

  it('keeps raw HTML as text, whatever a plugin would make of it', () => {
    const parse = () => (tree: unknown) => {
      const visit = (node: Tree) => {
        if (node.type === 'raw') Object.assign(node, element('b', {}, words('parsed')));
        node.children?.forEach(visit);
      };
      visit(tree as Tree);
    };
    draw('<b>bold</b>', { rehypePlugins: [parse] });
    expect(text().querySelector('b')).not.toBeInTheDocument();
    expect(text()).toHaveTextContent('<b>bold</b>');
  });

  it('keeps only the content of an element nobody draws', () => {
    draw('text', {
      rehypePlugins: [add(element('script', {}, words('alert()')), element('x-y', {}, words('!')))],
    });
    expect(text().querySelector('script, x-y')).not.toBeInTheDocument();
    expect(text()).toHaveTextContent('alert()!');
  });

  it('draws an element of your plugin, its addresses checked', () => {
    const Card = vi.fn(() => <span>card</span>);
    draw('', {
      rehypePlugins: [
        add(
          element('issue-card', { href: 'javascript:alert(1)', src: '/a', srcSet: 'data:x 1x' }),
          element('a', { href: 'vbscript:x' }, words('bad')),
        ),
      ],
      components: { 'issue-card': Card },
    });
    expect(text()).toHaveTextContent('card');
    const [props] = Card.mock.calls[0]! as unknown as [Record<string, unknown>];
    expect(props.href).toBe('');
    expect(props.src).toBe('/a');
    expect(props).not.toHaveProperty('srcSet');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it.each(['HREF', 'xlink:href', 'formaction', 'SRC'])(
    'checks an address a plugin passed on as %s',
    (name) => {
      const Card = vi.fn((_: object) => <span>card</span>);
      draw('', {
        rehypePlugins: [add(element('issue-card', { [name]: 'javascript:alert(1)' }))],
        components: { 'issue-card': Card },
      });
      expect(Card).toHaveBeenCalled();
      expect(JSON.stringify(Card.mock.calls[0]![0])).not.toContain('javascript');
    },
  );

  it.each(['srcset', 'srcSet', 'srcdoc', 'srcDoc'])('drops %s', (name) => {
    const Frame = vi.fn((_: object) => <span>frame</span>);
    draw('', {
      rehypePlugins: [add(element('iframe', { [name]: '<script>alert(1)</script>' }))],
      components: { iframe: Frame },
    });
    expect(JSON.stringify(Frame.mock.calls[0]![0])).not.toContain('alert');
  });

  it('takes a component that is undefined for none', () => {
    draw('# One', {
      rehypePlugins: [add(element('iframe', { src: '/x' }, words('inside')))],
      components: { h1: undefined, iframe: undefined },
    });
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('One');
    expect(text().querySelector('iframe')).not.toBeInTheDocument();
    expect(text()).toHaveTextContent('inside');
  });

  it('opens an address that only looks like one of this site apart from the page', () => {
    draw('', { rehypePlugins: [add(element('a', { href: '/\\a.dev' }, words('out')))] });
    expect(screen.getByRole('link', { name: 'out' })).toHaveAttribute('target', '_blank');
  });

  it('finds the language beside the classes of a plugin that highlights', () => {
    const highlight = () => (tree: unknown) => {
      const visit = (node: Tree) => {
        if (node.tagName === 'code') (node.properties!.className as string[]).unshift('hljs');
        node.children?.forEach(visit);
      };
      visit(tree as Tree);
    };
    draw('```ts\na\n```', { rehypePlugins: [highlight] });
    expect(text()).not.toHaveTextContent('hljs');
  });

  it('puts no link for a refused image in a summary', () => {
    const image = element('img', { src: 'https://b.dev/2.png', alt: 'Plan' });
    draw('', {
      allowImage: () => false,
      rehypePlugins: [add(element('details', {}, element('summary', {}, image)))],
    });
    expect(screen.getByRole('button', { name: 'Plan' })).toBeInTheDocument();
    expect(text().querySelector('a')).not.toBeInTheDocument();
  });

  it('draws details as a collapsible block', async () => {
    const user = userEvent.setup();
    draw('> [!details] Steps for LRT-7\n> Open the editor.\n\nAfter.', {
      remarkPlugins: [remarkCollapsible, remarkIssueKeys],
    });
    // A summary is a button, so the link in it keeps its words only.
    const trigger = screen.getByRole('button', { name: 'Steps for LRT-7' });
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('Open the editor.')).not.toBeVisible();
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Open the editor.')).toBeVisible();
    await expectNoA11yViolations();
  });

  it('opens details that say so, and names one without a summary', () => {
    draw('', {
      rehypePlugins: [add(element('details', { open: true }, element('p', {}, words('Inside'))))],
    });
    expect(screen.getByRole('button', { name: 'Details' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByText('Inside')).toBeVisible();
  });

  it('keeps a block open when the text changes', async () => {
    const user = userEvent.setup();
    const block = (body: string) => (
      <Markdown remarkPlugins={[remarkCollapsible]}>{`> [!details] More\n> ${body}`}</Markdown>
    );
    const { rerender } = render(block('one'));
    await user.click(screen.getByRole('button', { name: 'More' }));
    rerender(block('two'));
    expect(screen.getByRole('button', { name: 'More' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('two')).toBeVisible();
  });
});
