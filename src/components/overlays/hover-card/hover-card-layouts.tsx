'use client';

import { Progress } from '@base-ui/react/progress';
import { Link } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { ProgressBar } from '../../feedback/progress';

// The Figma "Type" property: what a card shows. `data-part` marks what names it,
// so that a change of it cross-fades.

/** Whether there is anything to draw: `0` is content, `''` and `false` are not. */
const has = (node: ReactNode) => node != null && typeof node !== 'boolean' && node !== '';

function Title({ children }: { children: ReactNode }) {
  return (
    <span data-part className="text-body-md-semibold">
      {children}
    </span>
  );
}

export interface HoverCardProfileStat {
  /** The number, such as `128` or `'2.4k'`. */
  value: ReactNode;
  /** What it counts, such as `'followers'`. */
  label: string;
}

export interface HoverCardProfileProps extends ComponentProps<'div'> {
  /** An `Avatar` of size `lg`. */
  avatar?: ReactNode;
  name: ReactNode;
  /** The line under the name, such as `@anna`. */
  handle?: ReactNode;
  /** A soft small `Button` next to the name. Tab does not reach it. */
  action?: ReactNode;
  /** A few words about the person. */
  bio?: ReactNode;
  /** Counts in a row under the bio. */
  stats?: HoverCardProfileStat[];
}

/** The "Profile" type: a person. */
export function HoverCardProfile({
  avatar,
  name,
  handle,
  action,
  bio,
  stats,
  className,
  children,
  ...props
}: HoverCardProfileProps) {
  return (
    <div {...props} className={cn('flex flex-col gap-3', className)}>
      <div className="flex items-center gap-3">
        {avatar}
        <div className="flex min-w-0 flex-1 flex-col">
          <Title>{name}</Title>
          {has(handle) ? (
            <span data-part className="text-body-xs text-text-muted">
              {handle}
            </span>
          ) : null}
        </div>
        {has(action) ? <div className="flex shrink-0">{action}</div> : null}
      </div>
      {has(bio) ? <p className="text-body-sm">{bio}</p> : null}
      {stats?.length ? (
        // Safari drops the list role of a list without markers.
        <ul role="list" className="flex flex-wrap gap-x-4 gap-y-1 text-body-sm">
          {stats.map(({ value, label }) => (
            <li key={label} className="flex gap-1">
              <span className="text-body-sm-semibold">{value}</span>{' '}
              <span className="text-text-muted">{label}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {children}
    </div>
  );
}

export interface HoverCardProjectProps extends Omit<ComponentProps<'div'>, 'title'> {
  title: ReactNode;
  description?: ReactNode;
  /** How far it is, from 0 to 100. Without it there is no bar. */
  progress?: number;
  /** The words above the bar, which name it. @default 'Progress' */
  progressLabel?: ReactNode;
  /** `Avatar`s of size `sm`, at the start of the last row. */
  people?: ReactNode;
  /** The end of the last row, such as `Due 14 May`. */
  meta?: ReactNode;
}

/** The "Project" type: a piece of work and how far it is. */
export function HoverCardProject({
  title,
  description,
  progress,
  progressLabel = 'Progress',
  people,
  meta,
  className,
  children,
  ...props
}: HoverCardProjectProps) {
  return (
    <div {...props} className={cn('flex flex-col gap-3', className)}>
      <div className="flex flex-col gap-1">
        <Title>{title}</Title>
        {has(description) ? <p className="text-body-sm text-text-muted">{description}</p> : null}
      </div>
      {progress === undefined ? null : (
        <ProgressBar value={progress}>
          <div className="mb-1.5 flex justify-between gap-2 text-body-xs">
            <Progress.Label className="text-text-muted">{progressLabel}</Progress.Label>
            <Progress.Value className="text-body-xs-semibold" />
          </div>
        </ProgressBar>
      )}
      {has(people) || has(meta) ? (
        <div className="flex min-h-6 items-center gap-2">
          <div className="flex flex-wrap gap-1">{people}</div>
          {has(meta) ? <span className="ms-auto text-body-xs text-text-muted">{meta}</span> : null}
        </div>
      ) : null}
      {children}
    </div>
  );
}

export interface HoverCardLinkPreviewProps extends Omit<ComponentProps<'div'>, 'title'> {
  /**
   * The picture of the page: an `<img>` fills the box, an icon sits in the middle
   * of it. Without it there is no box.
   */
  cover?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Where the link goes, such as `lurt.dev/docs/tokens`. */
  domain?: ReactNode;
}

/** The "Link preview" type: the page behind a link. */
export function HoverCardLinkPreview({
  cover,
  title,
  description,
  domain,
  className,
  children,
  ...props
}: HoverCardLinkPreviewProps) {
  return (
    <div {...props} className={cn('flex flex-col gap-3', className)}>
      {has(cover) ? (
        <div
          data-slot="hover-card-cover"
          className={cn(
            'flex h-32 shrink-0 items-center justify-center overflow-hidden rounded-md',
            'bg-accent-soft text-accent [&_svg]:size-6',
            '[&_img]:size-full [&_img]:object-cover',
          )}
        >
          {cover}
        </div>
      ) : null}
      <div className="flex flex-col gap-1">
        <Title>{title}</Title>
        {has(description) ? <p className="text-body-sm text-text-muted">{description}</p> : null}
      </div>
      {has(domain) ? (
        <div className="flex items-center gap-1.5 text-body-xs text-text-muted">
          <Link aria-hidden className="size-3.5 shrink-0" />
          <span className="min-w-0">{domain}</span>
        </div>
      ) : null}
      {children}
    </div>
  );
}
