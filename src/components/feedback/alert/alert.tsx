'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import { X } from 'lucide-react';
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type FocusEvent,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { activeElementOf } from '../../../lib/has-focus';
import { Presence } from '../../../lib/presence';
import { EaseHeight } from '../../overlays/modal/ease-height';
import { Crossfade } from '../shared/crossfade';
import { dismissStyles } from '../shared/dismiss-styles';
import { ToneIcon } from '../shared/tone-icon';
import { focusElsewhere } from './focus-elsewhere';
import { swapKey } from './swap-key';
import { useAppearanceAnnouncement } from './use-appearance-announcement';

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
  /** The first line. A change of plain text, or of the element, cross-fades. */
  title: ReactNode;
  /** The explanation under the title. */
  description?: ReactNode;
  /** The Figma "Style" property. @default 'tinted' */
  variant?: AlertVariant;
  /** `warning` and `danger` interrupt a screen reader, the others wait. @default 'info' */
  tone?: AlertTone;
  /** Usually a small Button: `secondary` on a tinted alert, `soft` on a card. */
  action?: ReactNode;
  /** Shows the X that closes the alert. @default true */
  closeButton?: boolean;
  /** The accessible name of the X. @default 'Dismiss' */
  closeLabel?: string;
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

/**
 * Tells the closing and the opening what gap they take with them: that of the
 * column or grid the alert is in, unless a Stack or the app has set
 * `--collapse-gap`.
 */
function fitGap(element: HTMLElement) {
  const own = element.style.getPropertyValue('--collapse-gap');
  if (!own && getComputedStyle(element).getPropertyValue('--collapse-gap')) return;
  const parent = element.parentElement!;
  const { display, flexDirection, rowGap } = getComputedStyle(parent);
  // Alone there is no gap to close, and in a row there is none below.
  const stacked = parent.childElementCount > 1 && !(display === 'flex' && flexDirection[0] === 'r');
  element.style.setProperty('--collapse-gap', `${(stacked && parseFloat(rowGap)) || 0}px`);
}

/**
 * A message that stays on the page. `warning` and `danger` are announced at once
 * (`role="alert"`), the others politely (`role="status"`).
 *
 * It never takes focus. When it closes while focus is inside it, focus goes back
 * to where it came from, or to the next control. When a focused link or action
 * inside it is replaced, the alert holds focus.
 *
 * In a gapped column or grid the gap closes with a dismissed alert. Where the
 * gap is made some other way, set `--collapse-gap` to it (`[--collapse-gap:12px]`)
 * on the alert's parent.
 */
export function Alert({
  title,
  description,
  variant = 'tinted',
  tone = 'info',
  action,
  closeButton = true,
  closeLabel = 'Close',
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

  const root = useRef<HTMLDivElement | null>(null);
  // As it arrives, before it has been drawn: the gap is there at once, or it
  // would open with a jump.
  const attach = useCallback((element: HTMLDivElement | null) => {
    root.current = element;
    if (!element) return;
    element.style.transition = 'none';
    fitGap(element);
    element.getBoundingClientRect();
    element.style.transition = '';
  }, []);
  const actionBox = useRef<HTMLDivElement>(null);
  const dismissBox = useRef<HTMLSpanElement>(null);
  const cameFrom = useRef<HTMLElement | null>(null);
  const liveRole = role ?? (tone === 'warning' || tone === 'danger' ? 'alert' : 'status');
  useAppearanceAnnouncement(root, {
    shown,
    // `alert` is announced as it arrives, and a role of your own is yours.
    polite: liveRole === 'status',
    still: !appear || hydrating,
  });

  // The gap may be another one by now, as on a narrower screen.
  useLayoutEffect(() => {
    if (!shown && root.current) fitGap(root.current);
  }, [shown]);

  // Whatever is on its way out must not keep focus.
  useLayoutEffect(() => {
    if (!shown && root.current) focusElsewhere(root.current, cameFrom.current);
    else if (!hasAction && actionBox.current) focusElsewhere(actionBox.current);
    else if (!closeButton && dismissBox.current) focusElsewhere(dismissBox.current);

    // Content that was replaced is still fading out: the alert takes its focus,
    // so the next Tab reaches what is there now.
    const card = root.current?.querySelector<HTMLElement>('[data-variant]');
    const active = card && activeElementOf(card);
    const leaving = active?.closest('[inert]');
    if (!shown || !card || !leaving || !card.contains(leaving)) return;
    if (!card.hasAttribute('tabindex')) {
      card.setAttribute('tabindex', '-1');
      card.addEventListener('blur', () => card.removeAttribute('tabindex'), { once: true });
    }
    card.focus({ preventScroll: true });
  });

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
      <div ref={attach} className="motion-reflow" onFocus={rememberOrigin}>
        <div>
          <div
            {...props}
            role={liveRole}
            data-tone={tone}
            data-variant={variant}
            className={cn(
              'relative flex w-full items-start gap-3 rounded-xl p-3 motion-state',
              // Forced colours drop the fill and the shadow that bound it.
              'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-solid',
              'focus-visible:outline-hidden forced-colors:focus-visible:outline-2',
              'forced-colors:focus-visible:outline-[Highlight] forced-colors:focus-visible:outline-solid',
              variant === 'card' ? 'bg-surface-raised shadow-soft-4' : tinted[tone],
              'focus-visible:shadow-focus-accent',
              className,
            )}
          >
            <span
              className={cn(
                'grid size-8 shrink-0 place-items-center rounded-full motion-state',
                variant === 'card' ? cardMark[tone] : 'bg-surface-raised',
              )}
            >
              <Crossfade swapKey={has(icon) ? swapKey(icon) : 'tone'}>
                {has(icon) ? (
                  <span aria-hidden className="grid size-4.5 place-items-center [&_svg]:size-4.5">
                    {icon}
                  </span>
                ) : (
                  <ToneIcon tone={tone} tones={tones} className="size-4.5" />
                )}
              </Crossfade>
            </span>
            <div className="min-w-0 flex-1 wrap-anywhere">
              {/* Eases what no part eases itself: new content in the same
                  element, and text that wraps anew beside the X. */}
              <EaseHeight>
                <div className="flex flex-col items-start gap-1 pt-1.5 pb-1">
                  <div
                    data-alert-text=""
                    className="self-stretch text-body-md-semibold leading-[17px] text-text"
                  >
                    <Crossfade as="div" resize swapKey={swapKey(title)}>
                      {title}
                    </Crossfade>
                  </div>
                  <Presence present={has(description)}>
                    <div className="motion-reflow self-stretch [--collapse-gap:4px] [--reflow-slide:0px]">
                      <div data-alert-text="" className="text-body-sm leading-4 text-text-muted">
                        <Crossfade as="div" resize swapKey={swapKey(description)}>
                          {description}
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
                        <Crossfade as="div" resize swapKey={swapKey(action)}>
                          <div className="flex flex-wrap items-center gap-1 pt-2">{action}</div>
                        </Crossfade>
                      </div>
                    </div>
                  </Presence>
                </div>
                {/* The X narrows the text from outside: tell the measure. */}
                {closeButton ? <span aria-hidden className="absolute" /> : null}
              </EaseHeight>
            </div>
            {/* The text takes or gives up the room at once, so that its height is
                measured at its final width; only the X fades. */}
            <Presence present={closeButton}>
              <span
                ref={dismissBox}
                className="shrink-0 motion-fade [&[inert]]:absolute [&[inert]]:end-3 [&[inert]]:top-3"
              >
                <BaseButton aria-label={closeLabel} onClick={close} className={cn(dismissStyles)}>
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
