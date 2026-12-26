import React, { useEffect, useRef, useState } from 'react';
import { motion, useSpring } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Smooth spring-animated numeric ticker (inspired by motion.dev/ui)
 * Prevents jarring jumps during live 3-second telemetry ticks.
 */
export const AnimatedNumber: React.FC<{
  value: number;
  formatter?: (val: number) => string;
  className?: string;
}> = ({ value, formatter, className }) => {
  const spring = useSpring(value, { stiffness: 120, damping: 22, mass: 0.6 });
  const [display, setDisplay] = useState(value);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      spring.jump(value);
      setDisplay(value);
      return;
    }
    spring.set(value);
  }, [value, spring]);

  useEffect(() => {
    const unsubscribe = spring.on('change', (latest) => {
      setDisplay(latest);
    });
    return () => unsubscribe();
  }, [spring]);

  return (
    <span className={cn('tabular-nums', className)}>
      {formatter ? formatter(display) : Math.round(display).toLocaleString('en-IN')}
    </span>
  );
};

/**
 * Crisp municipal surface card with restrained motion entrance.
 */
export const SurfaceCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  delay?: number;
}> = ({ children, className, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.28, delay, ease: [0.22, 1, 0.36, 1] }}
    className={cn('glass-panel rounded-2xl', className)}
  >
    {children}
  </motion.div>
);

export const DemoBadge: React.FC<{ label?: string; className?: string }> = ({
  label = 'DEMO DATA',
  className,
}) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50/90 px-2.5 py-0.5 text-[11px] font-medium text-sky-800',
      className
    )}
  >
    <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
    {label}
  </span>
);

export const StatusPill: React.FC<{
  status: 'healthy' | 'normal' | 'low' | 'critical' | 'online' | 'intermittent' | 'disconnected';
  label?: string;
}> = ({ status, label }) => {
  const styles: Record<string, string> = {
    healthy: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    online: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    normal: 'border-sky-200 bg-sky-50 text-sky-700',
    low: 'border-amber-200 bg-amber-50 text-amber-800',
    intermittent: 'border-amber-200 bg-amber-50 text-amber-800',
    critical: 'border-rose-200 bg-rose-50 text-rose-700',
    disconnected: 'border-slate-200 bg-slate-100 text-slate-600',
  };

  const dotStyles: Record<string, string> = {
    healthy: 'bg-emerald-500',
    online: 'bg-emerald-500',
    normal: 'bg-sky-500',
    low: 'bg-amber-500',
    intermittent: 'bg-amber-500',
    critical: 'bg-rose-500',
    disconnected: 'bg-slate-400',
  };

  const defaultLabels: Record<string, string> = {
    healthy: 'Healthy',
    normal: 'Normal Supply',
    low: 'Low Supply',
    critical: 'Critical',
    online: 'Online',
    intermittent: 'Intermittent',
    disconnected: 'Disconnected',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        styles[status]
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', dotStyles[status])} />
      {label ?? defaultLabels[status]}
    </span>
  );
};
