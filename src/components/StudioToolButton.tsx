import React from 'react';

interface TooltipButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  active?: boolean;
  tone?: 'default' | 'danger' | 'success';
  tooltipSide?: 'right' | 'top';
  children: React.ReactNode;
}

export const StudioToolButton: React.FC<TooltipButtonProps> = ({
  label,
  active = false,
  tone = 'default',
  tooltipSide = 'right',
  children,
  className = '',
  ...rest
}) => {
  const activeStyles =
    tone === 'danger'
      ? 'bg-red-600 text-white shadow-sm ring-1 ring-red-500/40'
      : tone === 'success'
      ? 'bg-emerald-600 text-white shadow-sm ring-1 ring-emerald-500/40'
      : 'bg-blue-600 text-white shadow-sm ring-1 ring-blue-500/40';

  const idleStyles =
    'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white';

  const tooltipPos =
    tooltipSide === 'right'
      ? 'left-full ml-2.5 top-1/2 -translate-y-1/2'
      : 'bottom-full mb-2 left-1/2 -translate-x-1/2';

  return (
    <div className="relative group inline-flex">
      <button
        type="button"
        aria-label={label}
        title={label}
        {...rest}
        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 ease-out active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed ${
          active ? activeStyles : idleStyles
        } ${className}`}
      >
        {children}
      </button>
      <span
        role="tooltip"
        className={`pointer-events-none absolute z-50 ${tooltipPos} px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-lg opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 ease-out hidden lg:block`}
      >
        {label}
      </span>
    </div>
  );
};
