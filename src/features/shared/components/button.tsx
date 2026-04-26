import Link from 'next/link';
import type { ButtonHTMLAttributes, ComponentProps } from 'react';
import { clsx } from 'clsx';

type ButtonVariant = 'primary' | 'secondary';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
};

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
};

function buttonClassName(variant: ButtonVariant, className?: string) {
  return clsx(
    'inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-5 text-sm font-semibold transition-colors',
    variant === 'primary' &&
      'bg-[hsl(var(--accent))] text-white hover:bg-[hsl(28_84%_36%)]',
    variant === 'secondary' &&
      'border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] text-[hsl(var(--text-primary))] hover:bg-[hsl(var(--surface-reader))]',
    className,
  );
}

export function Button({
  className,
  type = 'button',
  variant = 'primary',
  ...props
}: ButtonProps) {
  return (
    <button
      className={buttonClassName(variant, className)}
      type={type}
      {...props}
    />
  );
}

export function ButtonLink({
  className,
  variant = 'primary',
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={buttonClassName(variant, className)}
      {...props}
    />
  );
}
