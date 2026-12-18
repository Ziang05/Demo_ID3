import type { ComponentProps } from 'react';
import { cn } from '../../lib/utils.ts';

export function Card({ className, ...props }: ComponentProps<'section'>) {
  return (
    <section
      className={cn(
        'rounded-2xl border border-border/65 bg-card p-6 text-card-foreground',
        className,
      )}
      {...props}
    />
  );
}
