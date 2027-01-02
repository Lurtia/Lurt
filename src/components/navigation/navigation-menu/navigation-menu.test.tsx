import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuFeature,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  type NavigationMenuProps,
} from './navigation-menu';
import * as stories from './navigation-menu.stories';
import { Modal, ModalContent } from '../../overlays/modal';

const Example = (props: NavigationMenuProps) => (
  <NavigationMenu aria-label="Main" {...props}>
    <NavigationMenuList>
      <NavigationMenuItem value="products">
        <NavigationMenuTrigger>Products</NavigationMenuTrigger>
        <NavigationMenuContent>
          <NavigationMenuLink href="#components" description="Buttons and more" icon={<svg />}>
            Components
          </NavigationMenuLink>
          <NavigationMenuLink href="#icons">Icons</NavigationMenuLink>
        </NavigationMenuContent>
      </NavigationMenuItem>
      <NavigationMenuItem value="resources">
        <NavigationMenuTrigger current>Resources</NavigationMenuTrigger>
        <NavigationMenuContent variant="featured">
          <NavigationMenuFeature href="#new" description="Sixteen new components">
            What is new
          </NavigationMenuFeature>
          <NavigationMenuLink href="#guides" current>
            Guides
          </NavigationMenuLink>
        </NavigationMenuContent>
      </NavigationMenuItem>
      <NavigationMenuItem>
        <NavigationMenuLink href="#pricing" current>
          Pricing
        </NavigationMenuLink>
      </NavigationMenuItem>
      <NavigationMenuItem>
        <NavigationMenuLink href="#docs" disabled>
          Docs
        </NavigationMenuLink>
      </NavigationMenuItem>
    </NavigationMenuList>
  </NavigationMenu>
);

const button = (name: string) => screen.getByRole('button', { name });
const link = (name: string | RegExp) => screen.getByRole('link', { name });
const gone = () =>
  waitFor(() => expect(screen.queryByRole('link', { name: 'Icons' })).not.toBeInTheDocument());

describe('NavigationMenu', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is a named navigation with buttons that are closed', () => {
    render(<Example />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getAllByRole('listitem')).toHaveLength(4);
    expect(button('Products')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'Icons' })).not.toBeInTheDocument();
  });

  it('opens a panel of links and names them by all they say', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(button('Products'));
    expect(button('Products')).toHaveAttribute('aria-expanded', 'true');
    expect(link(/Components.*Buttons and more/)).toHaveAttribute('href', '#components');
    expect(link('Icons')).toBeInTheDocument();
    // One landmark: the panel is not a second, unnamed one.
    expect(screen.getAllByRole('navigation')).toHaveLength(1);
    await expectNoA11yViolations();
  });

  it('marks the current page and the section it is in', async () => {
    const user = userEvent.setup();
    render(<Example />);
    expect(link('Pricing')).toHaveAttribute('aria-current', 'page');
    expect(button('Resources')).toHaveAttribute('aria-current', 'true');
    expect(button('Products')).not.toHaveAttribute('aria-current');
    await user.click(button('Resources'));
    expect(link('Guides')).toHaveAttribute('aria-current', 'page');
    expect(link(/What is new/)).toHaveAttribute('href', '#new');
  });

  it('works with the keyboard and gives focus back', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    expect(button('Products')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(button('Resources')).toHaveFocus();
    await user.keyboard('{ArrowLeft}{Enter}');
    await screen.findByRole('link', { name: 'Icons' });
    await user.tab();
    await waitFor(() => expect(link(/Components/)).toHaveFocus());
    await user.keyboard('{Escape}');
    await gone();
    await waitFor(() => expect(button('Products')).toHaveFocus());
    await user.keyboard('{ArrowDown}');
    expect(await screen.findByRole('link', { name: 'Icons' })).toBeInTheDocument();
  });

  it('reports what opens when uncontrolled', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example defaultValue="products" onValueChange={onValueChange} />);
    expect(await screen.findByRole('link', { name: 'Icons' })).toBeInTheDocument();
    await user.click(button('Products'));
    await gone();
    expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything());
  });

  it('stays as told when controlled', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(<Example value={null} onValueChange={onValueChange} />);
    await user.click(button('Products'));
    expect(onValueChange).toHaveBeenCalledWith('products', expect.anything());
    expect(button('Products')).toHaveAttribute('aria-expanded', 'false');
    rerender(<Example value="products" onValueChange={onValueChange} />);
    expect(await screen.findByRole('link', { name: 'Icons' })).toBeInTheDocument();
    rerender(<Example value="resources" onValueChange={onValueChange} />);
    expect(await screen.findByRole('link', { name: 'Guides' })).toBeInTheDocument();
    await gone();
  });

  it('stays closed when the change is cancelled', async () => {
    const user = userEvent.setup();
    render(<Example onValueChange={(_, details) => details.cancel()} />);
    await user.click(button('Products'));
    expect(button('Products')).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when a link is followed, unless told not to', async () => {
    const user = userEvent.setup();
    render(
      <NavigationMenu aria-label="Main">
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger>Products</NavigationMenuTrigger>
            <NavigationMenuContent>
              <NavigationMenuLink href="#stay" closeOnClick={false}>
                Stay
              </NavigationMenuLink>
              <NavigationMenuLink href="#icons">Icons</NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>,
    );
    await user.click(button('Products'));
    await user.click(link('Stay'));
    expect(button('Products')).toHaveAttribute('aria-expanded', 'true');
    await user.click(link('Icons'));
    await gone();
  });

  it('keeps a disabled link focusable and going nowhere', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <NavigationMenu aria-label="Main">
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuLink
              href="#docs"
              disabled
              onClick={onClick}
              render={<a href="#router">Docs</a>}
            >
              Docs
            </NavigationMenuLink>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>,
    );
    const docs = link('Docs');
    expect(docs).toHaveAttribute('aria-disabled', 'true');
    expect(docs).not.toHaveAttribute('href');
    await user.tab();
    expect(docs).toHaveFocus();
    await user.click(docs);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('keeps a disabled trigger shut', async () => {
    const user = userEvent.setup();
    render(
      <NavigationMenu aria-label="Main">
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger disabled>Products</NavigationMenuTrigger>
            <NavigationMenuContent>
              <NavigationMenuLink href="#icons">Icons</NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>,
    );
    expect(button('Products')).toHaveAttribute('aria-disabled', 'true');
    await user.click(button('Products'));
    expect(button('Products')).toHaveAttribute('aria-expanded', 'false');
  });

  it('forwards refs, classes, attributes and handlers', async () => {
    const user = userEvent.setup();
    const refs = {
      nav: createRef<HTMLElement>(),
      list: createRef<HTMLUListElement>(),
      trigger: createRef<HTMLButtonElement>(),
      link: createRef<HTMLAnchorElement>(),
    };
    const onClick = vi.fn();
    render(
      <NavigationMenu ref={refs.nav} id="nav" data-x="1" className="nav-class" aria-label="Main">
        <NavigationMenuList ref={refs.list} className="list-class">
          <NavigationMenuItem>
            <NavigationMenuTrigger
              ref={refs.trigger}
              className="trigger-class"
              data-x="2"
              chevron={false}
              onClick={onClick}
            >
              Products
            </NavigationMenuTrigger>
            <NavigationMenuContent className="content-class">
              <NavigationMenuLink ref={refs.link} href="#a" className="link-class" data-x="3">
                Icons
              </NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>,
    );
    expect(refs.nav.current).toHaveClass('nav-class');
    expect(refs.nav.current).toHaveAttribute('id', 'nav');
    expect(refs.list.current).toHaveClass('list-class');
    expect(refs.trigger.current).toHaveClass('trigger-class');
    expect(refs.trigger.current).toHaveAttribute('data-x', '2');
    expect(refs.trigger.current!.querySelector('svg')).toBeNull();
    await user.click(refs.trigger.current!);
    expect(onClick).toHaveBeenCalled();
    expect(refs.link.current).toHaveClass('link-class');
    expect(refs.link.current).toHaveAttribute('data-x', '3');
    expect(refs.link.current!.closest('[data-variant]')).toHaveClass('content-class');
  });

  it('closes only its own panel with Escape inside a dialog', async () => {
    const user = userEvent.setup();
    render(
      <Modal defaultOpen>
        <ModalContent title="Settings">
          <Example />
        </ModalContent>
      </Modal>,
    );
    await user.click(await screen.findByRole('button', { name: 'Products' }));
    await screen.findByRole('link', { name: 'Icons' });
    await user.keyboard('{Escape}');
    await gone();
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
  });

  it('survives Strict Mode, fast toggling and unmounting while open', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <StrictMode>
        <Example />
      </StrictMode>,
    );
    for (let index = 0; index < 5; index++) await user.click(button('Products'));
    expect(button('Products')).toHaveAttribute('aria-expanded', 'true');
    unmount();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
