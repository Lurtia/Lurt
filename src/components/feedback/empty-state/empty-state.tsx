'use client';

import { Folder, Search, TriangleAlert } from 'lucide-react';
import { Children, type ComponentProps, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Crossfade } from '../shared/crossfade';

/** The Figma "Size" property. */
export type EmptyStateSize = 'default' | 'compact';
/** The Figma "Type" property: what there is nothing of, and why. */
export type EmptyStateType = 'no-data' | 'no-results' | 'error';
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
const sizes = {
  default: {
    root: 'p-8',
    stack: 'gap-3',
    circle: 'size-18 [&_svg]:size-8',
    title: 'text-heading-h4 leading-[22px]',
    description: 'text-body-md leading-[17px]',
  },
  compact: {
    root: 'p-5',
    stack: 'gap-2',
    circle: 'size-12 [&_svg]:size-5.5',
    title: 'text-body-md-semibold leading-[17px]',
    description: 'text-body-xs leading-[15px]',
  },
};

export interface EmptyStateProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** The Figma "Size" property. @default 'default' */
  size?: EmptyStateSize;
  /** A preset for the icon and its tone. @default 'no-data' */
  type?: EmptyStateType;
  /** Colours the icon and its circle. @default 'danger' for `error`, else 'neutral' */
  tone?: EmptyStateTone;
  /**
   * Any CSS colour for the icon, its circle a pale tint of it. Wins over `tone`.
   * Forced colours replace it with the system's text colour.
   */
  iconColor?: string;
  /**
   * Replaces the icon of the type; `null` drops the icon and its circle. It is
   * decorative: say what matters in the text.
   */
  icon?: ReactNode;
  /** The first line, a heading. Phrasing content only. */
  title?: ReactNode;
  /** The explanation under the title. */
  description?: ReactNode;
  /** Your own content, between the description and the action. */
  children?: ReactNode;
  /** What to do next: a Button, `md` in the default size and `sm` in compact. */
  action?: ReactNode;
  /**
   * The level of the title's heading: one below the heading of the page or card
   * around it. @default 3
   */
  headingLevel?: EmptyStateHeadingLevel;
  /**
   * The content cross-fades, and the height follows, when this changes. Give it
   * your own value to switch between states of one `type`. @default type
   */
  swapKey?: string;
}

/** Whether there is anything to draw: `0` is content, `''`, `false` and `[]` are not. */
const has = (node: ReactNode) => Children.toArray(node).some((child) => child !== '');

/**
 * What to show when there is nothing yet. It fades in by itself and cross-fades
 * when `type` (or `swapKey`) changes. To fade it out, wrap it in `Presence`.
 *
 * It is not announced by itself. After a search or a failed load, give it
 * `role="status"` and keep it mounted while its content changes.
 */
export function EmptyState({
  size = 'default',
  type = 'no-data',
  tone = type === 'error' ? 'danger' : 'neutral',
  iconColor,
  icon,
  title,
  description,
  children,
  action,
  headingLevel = 3,
  swapKey = type,
  className,
  ...props
}: EmptyStateProps) {
  const style = sizes[size];
  const Icon = icons[type];
  const glyph = icon === undefined ? <Icon /> : icon;
  const Heading = `h${headingLevel}` as const;

  return (
    <div
      {...props}
      data-size={size}
      data-type={type}
      data-tone={tone}
      className={cn('w-full text-center motion-fade starting:opacity-0', style.root, className)}
    >
      <Crossfade as="div" resize swapKey={swapKey}>
        <div className={cn('flex flex-col items-center wrap-anywhere', style.stack)}>
          {has(glyph) ? (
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
              {glyph}
            </span>
          ) : null}
          {has(title) ? (
            <Heading className={cn('block text-text', style.title)}>{title}</Heading>
          ) : null}
          {has(description) ? (
            <div className={cn('self-stretch text-text-muted', style.description)}>
              {description}
            </div>
          ) : null}
          {has(children) ? <div className="self-stretch">{children}</div> : null}
          {has(action) ? (
            <div className="flex flex-wrap justify-center gap-2 pt-1">{action}</div>
          ) : null}
        </div>
      </Crossfade>
    </div>
  );
}
