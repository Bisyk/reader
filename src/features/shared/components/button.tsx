import type { ButtonHTMLAttributes } from 'react';
import { clsx } from 'clsx';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary';
};

export function Button({
  className,
  type = 'button',
  variant = 'primary',
  ...props
}: ButtonProps) {
  return (
    <button
      className={clsx(
        'inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-semibold transition-colors',
        variant === 'primary' &&
          'bg-[hsl(var(--accent))] text-white hover:bg-[hsl(28_84%_36%)]',
        variant === 'secondary' &&
          'border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] text-[hsl(var(--text-primary))] hover:bg-[hsl(var(--surface-reader))]',
        className,
      )}
      type={type}
      {...props}
    />
  );
}
