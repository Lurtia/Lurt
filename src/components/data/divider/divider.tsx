'use client';

import { Separator } from '@base-ui/react/separator';
import type { ReactNode } from 'react';

import { cn } from '../../../lib/cn';

export type DividerVariant = 'full' | 'inset' | 'label' | 'vertical';

export interface DividerProps extends Omit<Separator.Props, 'className' | 'orientation'> {
  className?: string;
  /** The Figma "Type" property. @default 'full', or 'label' with children */
  variant?: DividerVariant;
  /** The label. */
  children?: ReactNode;
}

const line = 'h-px bg-divider';

export function Divider({ className, variant, children, ...props }: DividerProps) {
  const type = variant ?? (children ? 'label' : 'full');

  // Not a separator: that role would hide the words from a screen reader.
  if (type === 'label') {
    const { render: _render, style, ...rest } = props;
    return (
      <div
        {...rest}
        style={typeof style === 'function' ? undefined : style}
        className={cn('flex w-full items-center gap-3', className)}
      >
        <span aria-hidden className={cn(line, 'flex-1')} />
        <span className="text-label-xs text-text-muted">{children}</span>
        <span aria-hidden className={cn(line, 'flex-1')} />
      </div>
    );
  }

  if (type === 'vertical') {
    return (
      <Separator
        {...props}
        orientation="vertical"
        className={cn('h-10 w-px shrink-0 self-center bg-divider', className)}
      />
    );
  }

  return (
    <Separator {...props} className={cn('w-full shrink-0', type === 'inset' && 'px-4', className)}>
      <span className={cn(line, 'block')} />
    </Separator>
  );
}
