// Not a client module: a Server Component may call this.
import { cva } from 'class-variance-authority';

export const avatarVariants = cva(
  'relative isolate inline-flex shrink-0 select-none rounded-full align-middle font-semibold leading-none motion-state',
  {
    variants: {
      size: {
        xs: 'size-5 text-[0.5rem]',
        sm: 'size-6 text-[0.5625rem]',
        md: 'size-8 text-[0.75rem]',
        lg: 'size-10 text-[0.875rem]',
        xl: 'size-14 text-[1.25rem]',
        '2xl': 'size-18 text-[1.625rem]',
      },
      color: {
        blue: 'bg-avatar-blue-bg text-avatar-blue-fg',
        violet: 'bg-avatar-violet-bg text-avatar-violet-fg',
        pink: 'bg-avatar-pink-bg text-avatar-pink-fg',
        green: 'bg-avatar-green-bg text-avatar-green-fg',
        amber: 'bg-avatar-amber-bg text-avatar-amber-fg',
        cyan: 'bg-avatar-cyan-bg text-avatar-cyan-fg',
      },
    },
    defaultVariants: { size: 'xs' },
  },
);
