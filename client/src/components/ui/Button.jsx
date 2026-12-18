import { forwardRef } from 'react';

const variants = {
  primary:
    'bg-shutter text-white border-2 border-ink shadow-hard active:translate-x-[2px] active:translate-y-[2px] active:shadow-hard-pressed disabled:opacity-50 disabled:active:translate-x-0 disabled:active:translate-y-0',
  signboard:
    'bg-signboard text-ink border-2 border-ink shadow-hard active:translate-x-[2px] active:translate-y-[2px] active:shadow-hard-pressed disabled:opacity-50',
  secondary:
    'bg-paper text-ink border-2 border-ink active:bg-chalk disabled:opacity-50',
  danger:
    'bg-mirchi text-white border-2 border-ink shadow-hard active:translate-x-[2px] active:translate-y-[2px] active:shadow-hard-pressed disabled:opacity-50',
  ghost:
    'bg-transparent text-ink border border-transparent hover:bg-shutter-soft disabled:opacity-50',
};

const sizes = {
  md: 'min-h-[48px] px-4 text-base',
  lg: 'min-h-[56px] px-5 text-lg',
};

export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', fullWidth = false, className = '', type = 'button', children, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-btn font-semibold transition-transform select-none cursor-pointer disabled:cursor-not-allowed ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});
