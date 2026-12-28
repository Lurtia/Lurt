import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import { Markdown } from './markdown';
import * as stories from './markdown.stories';
import { safeUrl } from './safe-url';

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
