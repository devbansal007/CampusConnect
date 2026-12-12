import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { triggerHaptic, type HapticType } from '../../utils/haptics.ts';

interface TactileButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  haptic?: HapticType;
}

export function TactileButton({
  children,
  variant = 'primary',
  size = 'md',
  haptic = 'light',
  className = '',
  onClick,
  type = 'button',
  ...rest
}: TactileButtonProps) {
  const variantClasses: Record<string, string> = {
    primary:
      'bg-[#815BFF] hover:bg-[#724AF5] text-white shadow-[0_4px_0_0_#5332C7] active:shadow-[0_1px_0_0_#5332C7] active:translate-y-[3px]',
    secondary:
      'bg-[#42C8F5] hover:bg-[#2EBDF0] text-[#080B16] font-semibold shadow-[0_4px_0_0_#1D90B8] active:shadow-[0_1px_0_0_#1D90B8] active:translate-y-[3px]',
    outline:
      'bg-[#151A2B] hover:bg-[#1C2338] text-white border border-white/15 shadow-[0_3px_0_0_rgba(0,0,0,0.5)] active:shadow-[0_1px_0_0_rgba(0,0,0,0.5)] active:translate-y-[2px]',
    danger:
      'bg-rose-600 hover:bg-rose-500 text-white shadow-[0_4px_0_0_#9F1239] active:shadow-[0_1px_0_0_#9F1239] active:translate-y-[3px]',
  };

  const sizeClasses: Record<string, string> = {
    sm: 'px-3.5 py-2 text-xs',
    md: 'px-5 py-2.5 text-sm',
    lg: 'px-6 py-3 text-sm',
  };

  return (
    <button
      type={type}
      onClick={(e) => {
        if (!rest.disabled) triggerHaptic(haptic);
        onClick?.(e);
      }}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#42C8F5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080B16] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-y-0 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
