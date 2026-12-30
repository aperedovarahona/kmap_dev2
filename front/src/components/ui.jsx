import { useId } from 'react';
import { motion } from 'framer-motion';

export const ProgressBar = ({ value }) => {
  return (
    <div className="flex items-center gap-2.5 w-full">
      <div
        className="h-2.5 flex-1 rounded-full overflow-hidden p-0.5 border"
        style={{
          background: 'rgba(var(--bg-primary-rgb, 11, 17, 32), 0.92)',
          borderColor: 'rgba(148, 163, 184, 0.22)',
          boxShadow: 'inset 2px 2px 5px rgba(2, 6, 23, 0.7)',
        }}
      >
        <motion.div
          className="h-full rounded-full"
          style={{
            background: 'var(--g-primary)',
            boxShadow: '0 0 12px rgba(var(--primary-rgb), 0.45)',
          }}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, Math.max(0, value || 0))}%` }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
      <span className="text-xs font-extrabold w-9 text-right" style={{ color: 'var(--cyan)' }}>
        {value || 0}%
      </span>
    </div>
  );
};

export const Tabs = ({ tabs, value, onChange, layoutId }) => {
  const autoId = useId();
  const sharedId = layoutId || `tabs-pill-${autoId}`;

  return (
    <div
      className="flex flex-wrap gap-1.5 rounded-2xl p-1.5 w-fit max-w-full border backdrop-blur-md transition-all duration-300"
      style={{
        background: 'rgba(15, 23, 42, 0.72)',
        borderColor: 'rgba(148, 163, 184, 0.2)',
        boxShadow: 'inset 3px 3px 8px rgba(2, 6, 23, 0.65), inset -2px -2px 6px rgba(148, 163, 184, 0.06)',
      }}
    >
      {tabs.map(([k, label]) => {
        const isSelected = value === k;
        return (
          <button
            key={k}
            type="button"
            onClick={() => onChange(k)}
            className="relative cursor-pointer select-none px-4 py-2 rounded-xl text-xs sm:text-sm whitespace-nowrap transition-colors duration-200 font-bold"
            style={{
              color: isSelected ? '#081020' : 'var(--text-muted)',
            }}
          >
            {/* Shared Element: indicador deslizante de pestaña activa */}
            {isSelected && (
              <motion.span
                layoutId={sharedId}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-xl"
                style={{
                  background: 'var(--neu-primary-bg)',
                  boxShadow: 'var(--neu-primary-shadow)',
                  zIndex: 0,
                }}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">{label}</span>
          </button>
        );
      })}
    </div>
  );
};

export const Empty = ({ children }) => (
  <div className="card text-center text-slate-300 py-10">{children}</div>
);

export const Avatar = ({ name = 'U', avatar = null, size = 'md', online = true }) => {
  const sizes = {
    sm: 'w-7 h-7 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
  };
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
  return (
    <div className="relative inline-flex items-center justify-center shrink-0 icon-magnify">
      <div
        className={`${sizes[size] || sizes.md} rounded-full p-0.5`}
        style={{
          background: 'var(--g-primary)',
          boxShadow: '0 4px 12px rgba(2, 6, 23, 0.5)',
        }}
      >
        <div
          className="w-full h-full rounded-full flex items-center justify-center font-extrabold select-none"
          style={{
            background: 'var(--bg-secondary)',
            color: 'var(--cyan)',
          }}
        >
          {avatar || initials}
        </div>
      </div>
      {online && (
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0b1120] shadow-[0_0_8px_#10b981]" />
      )}
    </div>
  );
};
