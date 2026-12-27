import { Bell, CircleCheck, CircleX, Info, LoaderCircle, TriangleAlert } from 'lucide-react';

import { cn } from '../../../lib/cn';

export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'loading';

const icons = {
  neutral: [Bell, 'text-text-muted'],
  success: [CircleCheck, 'text-success'],
  warning: [TriangleAlert, 'text-warning'],
  danger: [CircleX, 'text-danger'],
  info: [Info, 'text-info'],
  loading: [LoaderCircle, 'text-accent'],
} as const;

/** The icon of a tone. All of them are stacked, so a change of tone cross-fades. */
export function ToneIcon({
  tone,
  tones,
  className,
}: {
  tone: Tone;
  /** The tones this spot can change between. */
  tones: readonly Tone[];
  /** Sizes the icon. */
  className: string;
}) {
  return (
    <span aria-hidden className={cn('grid shrink-0 place-items-center', className)}>
      {tones.map((name) => {
        const [Icon, color] = icons[name];
        return (
          <span
            key={name}
            data-tone={name}
            data-inactive={name === tone ? undefined : true}
            className={cn('col-start-1 row-start-1 motion-swap', color)}
          >
            <Icon className={cn('block', className, name === 'loading' && 'animate-spinner')} />
          </span>
        );
      })}
    </span>
  );
}
