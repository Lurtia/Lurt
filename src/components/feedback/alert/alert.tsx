'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import { X } from 'lucide-react';
import {
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type FocusEvent,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { Crossfade } from '../shared/crossfade';
import { dismissStyles } from '../shared/dismiss-styles';
import { ToneIcon } from '../shared/tone-icon';
import { focusElsewhere } from './focus-elsewhere';

/** The Figma "Tone" property. */
export type AlertTone = 'info' | 'success' | 'warning' | 'danger';
/** The Figma "Style" property. */
export type AlertVariant = 'tinted' | 'card';

const tones = ['info', 'success', 'warning', 'danger'] as const;

const tinted: Record<AlertTone, string> = {
  info: 'bg-alert-info',
  success: 'bg-alert-success',
  warning: 'bg-alert-warning',
  danger: 'bg-alert-danger',
};

const cardMark: Record<AlertTone, string> = {
  info: 'bg-info-soft',
  success: 'bg-success-soft',
  warning: 'bg-warning-soft',
  danger: 'bg-danger-soft',
};

export interface AlertProps extends Omit<ComponentProps<'div'>, 'title' | 'children'> {
  /** The first line. A change of plain text cross-fades. */
  title: ReactNode;
  /** The explanation under the title. */
  message?: ReactNode;
  /** The Figma "Style" property. @default 'tinted' */
  variant?: AlertVariant;
  /** `warning` and `danger` interrupt a screen reader, the others wait. @default 'info' */
  tone?: AlertTone;
  /** Usually a small Button: `secondary` on a tinted alert, `soft` on a card. */
  action?: ReactNode;
  /** Shows the X that closes the alert. @default true */
  dismiss?: boolean;
  /** The accessible name of the X. @default 'Dismiss' */
  dismissLabel?: string;
  /** Replaces the icon of the tone. Decorative: say what matters in the text. */
  icon?: ReactNode;
  /** Whether the alert is shown. Change this rather than unmounting, so it can animate out. */
  open?: boolean;
  /** Whether it is shown at first, when `open` is not set. @default true */
  defaultOpen?: boolean;
  /** Called with `false` when the X is pressed. */
  onOpenChange?: (open: boolean) => void;
  /**
   * Animate in when first mounted. An alert that was rendered on the server is
   * already on screen, so it does not. @default true
   */
  appear?: boolean;
}

const subscribe = () => () => {};

/** Whether there is anything to draw: `0` is content, `''` and `false` are not. */
const has = (node: ReactNode) => node != null && typeof node !== 'boolean' && node !== '';

/** Changes when plain text does, so the old line can fade out under the new one. */
const textKey = (node: ReactNode) =>
  typeof node === 'string' || typeof node === 'number' ? `text:${node}` : 'node';

/**
 * A message that stays on the page. `warning` and `danger` are announced at once
 * (`role="alert"`), the others politely (`role="status"`).
 *
 * It never takes focus. When it closes while focus is inside it, focus goes back
 * to where it came from, or to the next control.
 *
 * In a gapped column, set `--collapse-gap` to the gap (`[--collapse-gap:12px]`)
 * on the alert's parent, so the gap closes with a dismissed alert.
 */
export function Alert({
  title,
  message,
  variant = 'tinted',
  tone = 'info',
  action,
  dismiss = true,
  dismissLabel = 'Dismiss',
  icon,
  open,
  defaultOpen = true,
  onOpenChange,
  appear = true,
  className,
  role,
  ...props
}: AlertProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const shown = open ?? uncontrolledOpen;
  const hasAction = has(action);
  // True only while the server's markup is being hydrated: what is already
  // painted must not hide itself to animate in.
  const hydrating = useSyncExternalStore(
    subscribe,
    () => false,
    () => true,
  );

  const root = useRef<HTMLDivElement>(null);
  const actionBox = useRef<HTMLDivElement>(null);
  const dismissBox = useRef<HTMLSpanElement>(null);
  const cameFrom = useRef<HTMLElement | null>(null);

  // Whatever is on its way out must not keep focus.
  useLayoutEffect(() => {
    if (!shown && root.current) focusElsewhere(root.current, cameFrom.current);
    else if (!hasAction && actionBox.current) focusElsewhere(actionBox.current);
    else if (!dismiss && dismissBox.current) focusElsewhere(dismissBox.current);
  }, [shown, hasAction, dismiss]);

  const rememberOrigin = (event: FocusEvent<HTMLDivElement>) => {
    const from = event.relatedTarget as HTMLElement | null;
    if (!event.currentTarget.contains(from)) cameFrom.current = from;
  };

  const close = () => {
    if (open === undefined) setUncontrolledOpen(false);
    onOpenChange?.(false);
  };

  return (
    <Presence present={shown} appear={appear && !hydrating}>
      <div ref={root} className="motion-reflow" onFocus={rememberOrigin}>
        <div>
          <div
            {...props}
            role={role ?? (tone === 'warning' || tone === 'danger' ? 'alert' : 'status')}
            data-tone={tone}
            data-variant={variant}
            className={cn(
              'relative flex w-full items-start gap-3 rounded-[28px] p-3 motion-state',
              // Forced colours drop the fill and the shadow that bound it.
              'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-solid',
              variant === 'card' ? 'bg-surface-raised shadow-soft-4' : tinted[tone],
              className,
            )}
          >
            <span
              className={cn(
                'grid size-8 shrink-0 place-items-center rounded-full motion-state',
                variant === 'card' ? cardMark[tone] : 'bg-surface-raised',
              )}
            >
              <Crossfade swapKey={has(icon) ? 'custom' : 'tone'}>
                {has(icon) ? (
                  <span aria-hidden className="grid size-4.5 place-items-center [&_svg]:size-4.5">
                    {icon}
                  </span>
                ) : (
                  <ToneIcon tone={tone} tones={tones} className="size-4.5" />
                )}
              </Crossfade>
            </span>
            <div className="flex min-w-0 flex-1 flex-col items-start gap-1 pt-1.5 pb-1 wrap-anywhere">
              <div className="self-stretch text-body-md-semibold leading-[17px] text-text">
                <Crossfade as="div" resize swapKey={textKey(title)}>
                  {title}
                </Crossfade>
              </div>
              <Presence present={has(message)}>
                <div className="motion-reflow self-stretch [--collapse-gap:4px] [--reflow-slide:0px]">
                  <div className="text-body-sm leading-4 text-text-muted">
                    <Crossfade as="div" resize swapKey={textKey(message)}>
                      {message}
                    </Crossfade>
                  </div>
                </div>
              </Presence>
              <Presence present={hasAction}>
                <div
                  ref={actionBox}
                  className="motion-reflow self-stretch [--collapse-gap:4px] [--reflow-slide:0px]"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1 pt-2">{action}</div>
                  </div>
                </div>
              </Presence>
            </div>
            {/* The text takes or gives up the room at once, so that its height is
                measured at its final width; only the X fades. */}
            <Presence present={dismiss}>
              <span
                ref={dismissBox}
                className="shrink-0 motion-fade [&[inert]]:absolute [&[inert]]:end-3 [&[inert]]:top-3"
              >
                <BaseButton aria-label={dismissLabel} onClick={close} className={cn(dismissStyles)}>
                  <X aria-hidden />
                </BaseButton>
              </span>
            </Presence>
          </div>
        </div>
      </div>
    </Presence>
  );
}
