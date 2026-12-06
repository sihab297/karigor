import { LoaderCircle } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  // set the size here, not in className: two height or text-size classes on one element fight
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

const styles = {
  primary: 'bg-turmeric text-tea hover:bg-turmeric-dark',
  secondary: 'border-[1.5px] border-tea bg-white text-tea hover:bg-paper',
  danger: 'bg-alert text-white hover:bg-alert-ink',
};

const sizes = {
  sm: 'h-10 px-3 text-sm',
  md: 'h-12 px-5 text-base',
  lg: 'h-12 px-5 text-[17px]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  ...button
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-box font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${sizes[size]} ${styles[variant]} ${className}`}
      {...button}
    >
      {loading && <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
