'use client';

import { Folder, Search, TriangleAlert } from 'lucide-react';
import {
  Children,
  Fragment,
  isValidElement,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { activeElementOf, hasFocus } from '../../../lib/has-focus';
import { Presence } from '../../../lib/presence';
import { focusElsewhere } from '../alert/focus-elsewhere';
import { swapKey as elementKey } from '../alert/swap-key';
import { Crossfade } from '../shared/crossfade';

/** The Figma "Size" property. */
export type EmptyStateDensity = 'default' | 'compact';
/** The Figma "Type" property: what there is nothing of, and why. */
export type EmptyStateVariant = 'no-data' | 'no-results' | 'error';
/** The colours of the icon and its circle. */
export type EmptyStateTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';
/** The level of the heading the title is, `<h1>` to `<h6>`. */
export type EmptyStateHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

const icons = { 'no-data': Folder, 'no-results': Search, error: TriangleAlert };

const tones: Record<EmptyStateTone, string> = {
  neutral: 'bg-row text-text-muted',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
};

// Line heights are the drawn ones, so the block is 255px and 180px high.
// `collapse` closes the gap of a part that leaves.
const sizes = {
  default: {
    root: 'p-8',
    stack: 'gap-3',
    collapse: '[--collapse-gap:12px]',
    circle: 'size-18 [&_svg]:size-8',
    title: 'text-heading-h4 leading-[22px]',
    description: 'text-body-md leading-[17px]',
  },
  compact: {
    root: 'p-5',
    stack: 'gap-2',
    collapse: '[--collapse-gap:8px]',
    circle: 'size-12 [&_svg]:size-5.5',
    title: 'text-body-md-semibold leading-[17px]',
    description: 'text-body-xs leading-[15px]',
  },
};

export interface EmptyStateProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** The Figma "Size" property. @default 'default' */
  density?: EmptyStateDensity;
  /** A preset for the icon and its tone. @default 'no-data' */
  variant?: EmptyStateVariant;
  /** Colours the icon and its circle. @default 'danger' for `error`, else 'neutral' */
  tone?: EmptyStateTone;
  /**
   * Any CSS colour for the icon, its circle a pale tint of it. Wins over `tone`.
   * Forced colours replace it with the system's text colour.
   */
  iconColor?: string;
  /**
   * Replaces the icon of the type; `null` drops the icon and its circle. It is
   * decorative: say what matters in the text. Another icon in its place
   * cross-fades.
   */
  icon?: ReactNode;
  /** The first line, a heading. A change of its words cross-fades. */
  title?: ReactNode;
  /**
   * The explanation under the title. A change of its words cross-fades, also of
   * those in elements such as `<strong>`. For a component that builds its own
   * text, change `swapKey` with it.
   */
  description?: ReactNode;
  /**
   * Your own content, between the description and the action. One element of
   * another component or `key` in its place cross-fades.
   */
  children?: ReactNode;
  /**
   * What to do next: a Button, `md` in the default size and `sm` in compact. An
   * element of another component or `key` in its place cross-fades. New props,
   * such as another label, change the one that is there, which keeps its focus.
   */
  action?: ReactNode;
  /**
   * The level of the title's heading: one below the heading of the page or card
   * around it. @default 3
   */
  headingLevel?: EmptyStateHeadingLevel;
  /**
   * The content cross-fades, and the height follows, when this changes. Give it
   * your own value to switch between states of one `variant`. @default variant
   */
  swapKey?: string;
}

// What a part sets for its own collapse must not reach a collapsing element
// that is put inside it, such as an Alert in `children`.
const inside = '[--collapse-gap:initial] [--reflow-slide:initial]';

/** Whether there is anything to draw: `0` is content, `''`, `false` and `[]` are not. */
const has = (node: ReactNode) => Children.toArray(node).some((child) => child !== '');

/** The text of a node: what is in elements counts, what a component writes itself cannot. */
const words = (node: ReactNode): string =>
  Children.toArray(node)
    .map((child) =>
      isValidElement<{ children?: ReactNode }>(child) ? words(child.props.children) : String(child),
    )
    .join('');

/** Changes with the words of a line, or with the elements that hold them. */
const textKey = (node: ReactNode) => `${elementKey(node)}|${words(node)}`;

/**
 * Only one element in the place of another cross-fades your own content: a list
 * that gains a row, or a field with a message after it, stays where it is.
 */
const contentKey = (node: ReactNode) =>
  isValidElement(node) && node.type !== Fragment ? elementKey(node) : 'content';

/**
 * What to show when there is nothing yet. It fades in by itself, cross-fades
 * when `variant` (or `swapKey`) changes, and opens or closes the room for a part
 * that is added or removed.
 *
 * To fade all of it out, wrap it in `Presence`: it then opens and closes its own
 * room as it comes and goes. In a gapped column, set `--collapse-gap` to the gap
 * (`[--collapse-gap:12px]`) on its parent, so the gap closes with it.
 *
 * When focus is on something that is replaced, the empty state takes it, so the
 * next Tab reaches the new action.
 *
 * It is not announced by itself. After a search or a failed load, give it
 * `role="status"` and keep it mounted while its content changes.
 */
export function EmptyState({
  density = 'default',
  variant = 'no-data',
  tone = variant === 'error' ? 'danger' : 'neutral',
  iconColor,
  icon,
  title,
  description,
  children,
  action,
  headingLevel = 3,
  swapKey = variant,
  className,
  ref,
  ...props
}: EmptyStateProps) {
  const style = sizes[density];
  const Icon = icons[variant];
  const glyph = icon === undefined ? <Icon /> : icon;
  const Heading = `h${headingLevel}` as const;

  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current!, []);
  useKeepFocus(root);

  // A part that is added or removed while the rest stays.
  const part = cn('motion-reflow self-stretch [--reflow-slide:0px]', style.collapse);

  return (
    <div
      {...props}
      ref={root}
      data-density={density}
      data-variant={variant}
      data-tone={tone}
      className={cn(
        'w-full rounded-xl text-center motion-empty-state focus-visible:shadow-focus-accent focus-visible:outline-hidden',
        style.root,
        className,
      )}
    >
      {/* The room that opens and closes under `Presence`. */}
      <div className="motion-empty-state-room">
        <Crossfade as="div" resize swapKey={swapKey}>
          <div className={cn('flex flex-col items-center wrap-anywhere', style.stack)}>
            <Presence present={has(glyph)}>
              <div className={part}>
                <div className={cn('flex justify-center', inside)}>
                  <span
                    aria-hidden
                    className={cn(
                      'grid shrink-0 place-items-center rounded-full motion-state',
                      tones[tone],
                      style.circle,
                    )}
                    style={
                      iconColor
                        ? {
                            color: iconColor,
                            backgroundColor: `color-mix(in oklab, ${iconColor} 14%, transparent)`,
                          }
                        : undefined
                    }
                  >
                    <Crossfade swapKey={elementKey(glyph)} className="*:grid *:place-items-center">
                      {glyph}
                    </Crossfade>
                  </span>
                </div>
              </div>
            </Presence>
            <Presence present={has(title)}>
              <div className={part}>
                <div className={inside}>
                  <Heading className={cn('text-text', style.title)}>
                    <Crossfade resize swapKey={textKey(title)}>
                      {title}
                    </Crossfade>
                  </Heading>
                </div>
              </div>
            </Presence>
            <Presence present={has(description)}>
              <div className={part}>
                <div className={cn('text-text-muted', inside, style.description)}>
                  <Crossfade as="div" resize swapKey={textKey(description)}>
                    {description}
                  </Crossfade>
                </div>
              </div>
            </Presence>
            <Presence present={has(children)}>
              <div className={part}>
                <div className={inside}>
                  <Crossfade as="div" resize swapKey={contentKey(children)}>
                    {children}
                  </Crossfade>
                </div>
              </div>
            </Presence>
            <Presence present={has(action)}>
              <div className={part}>
                {/* The padding sits one level in, or the room could not close over it. */}
                <div className={inside}>
                  <Crossfade as="div" resize swapKey={elementKey(action)}>
                    <div className="flex flex-wrap justify-center gap-2 pt-1">{action}</div>
                  </Crossfade>
                </div>
              </div>
            </Presence>
          </div>
        </Crossfade>
      </div>
    </div>
  );
}

/** Whatever is on its way out must not take focus with it to `<body>`. */
function useKeepFocus(root: { readonly current: HTMLElement | null }) {
  useLayoutEffect(() => {
    const element = root.current;
    const active = element && activeElementOf(element);
    if (!element || !active || !element.contains(active)) return;
    if (!active.closest('[inert]')) return;
    // All of it is leaving: on to the next control of the page.
    if (element.closest('[inert]')) return focusElsewhere(element);

    if (!element.hasAttribute('tabindex')) {
      element.setAttribute('tabindex', '-1');
      element.addEventListener('blur', function release() {
        // A window that loses focus blurs it too, and it has to stay focusable.
        if (hasFocus(element)) return;
        element.removeEventListener('blur', release);
        element.removeAttribute('tabindex');
      });
    }
    element.focus({ preventScroll: true });
  });
}
