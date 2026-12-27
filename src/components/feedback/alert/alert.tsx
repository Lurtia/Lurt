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
import { dismissStyles } from '../shared/dismiss-styles';
import { ToneIcon } from '../shared/tone-icon';
import { focusElsewhere } from './focus-elsewhere';

export type AlertTone = 'info' | 'success' | 'warning' | 'danger';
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
  title: ReactNode;
  message?: ReactNode;
  /** The Figma "Style" property. @default 'tinted' */
  variant?: AlertVariant;
  /** @default 'info' */
  tone?: AlertTone;
  /** Usually a small Button: `secondary` on a tinted alert, `soft` on a card. */
  action?: ReactNode;
  /** Shows the X that closes the alert. @default true */
  dismiss?: boolean;
  /** @default 'Dismiss' */
  dismissLabel?: string;
  /** Replaces the icon of the tone. */
  icon?: ReactNode;
  /** Whether the alert is shown. Change this rather than unmounting, so it can animate out. */
  open?: boolean;
  /** @default true */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Animate in when first mounted. An alert that was rendered on the server is
   * already on screen, so it does not. @default true
   */
  appear?: boolean;
}

const subscribe = () => () => {};

/**
 * A message that stays on the page. `warning` and `danger` are announced at once
 * (`role="alert"`), the others politely (`role="status"`).
 *
 * It never takes focus. When it closes while focus is inside it, focus goes back
 * to where it came from, or to the next control.
 *
 * In a gapped column, set `--collapse-gap` to the gap (`[--collapse-gap:12px]`)
 * on the alert or a parent, so the gap closes with a dismissed alert.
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
  // True only while the server's markup is being hydrated: what is already
  // painted must not hide itself to animate in.
  const hydrating = useSyncExternalStore(
    subscribe,
    () => false,
    () => true,
  );

  const root = useRef<HTMLDivElement>(null);
  const cameFrom = useRef<HTMLElement | null>(null);

  // Whatever is on its way out must not keep focus.
  useLayoutEffect(() => {
    if (!shown && root.current) focusElsewhere(root.current, cameFrom.current);
  }, [shown]);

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
              'flex w-full items-start gap-3 rounded-[28px] p-3 motion-state',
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
              {icon ? (
                <span aria-hidden className="grid size-4.5 place-items-center [&_svg]:size-4.5">
                  {icon}
                </span>
              ) : (
                <ToneIcon tone={tone} tones={tones} className="size-4.5" />
              )}
            </span>
            <div className="flex min-w-0 flex-1 flex-col items-start gap-1 pt-1.5 pb-1">
              <div className="text-body-md-semibold leading-[17px] text-text">{title}</div>
              {message ? (
                <div className="self-stretch text-body-sm leading-4 text-text-muted">{message}</div>
              ) : null}
              {action ? <div className="flex items-center gap-1 pt-2">{action}</div> : null}
            </div>
            {dismiss ? (
              <BaseButton aria-label={dismissLabel} onClick={close} className={cn(dismissStyles)}>
                <X aria-hidden />
              </BaseButton>
            ) : null}
          </div>
        </div>
      </div>
    </Presence>
  );
}
