import { forwardRef } from 'react';
import { Spinner } from './Spinner.jsx';

const variants = {
  primary:
    'bg-brand text-text-on-brand border border-transparent shadow-card hover:bg-brand-strong active:scale-[0.99] disabled:opacity-55 disabled:active:scale-100',
  secondary:
    'bg-surface text-text-primary border border-border hover:border-border-strong/50 hover:bg-surface-secondary active:scale-[0.99] disabled:opacity-55',
  danger:
    'bg-danger text-white border border-transparent shadow-card hover:opacity-95 active:scale-[0.99] disabled:opacity-55',
  ghost:
    'bg-transparent text-brand-strong border border-transparent hover:bg-brand-soft disabled:opacity-55',
};

const sizes = {
  sm: 'min-h-[38px] px-3.5 text-xs',
  md: 'min-h-[44px] px-4 text-sm',
  lg: 'min-h-[52px] px-5 text-base',
};

export const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    loading = false,
    disabled = false,
    className = '',
    type = 'button',
    children,
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-md font-bold transition-all duration-150 select-none cursor-pointer disabled:cursor-not-allowed ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {loading && <Spinner size="sm" inverse />}
      {children}
    </button>
  );
});
