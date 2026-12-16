import { useEffect, useRef, useState } from 'react';
import { Timer } from 'lucide-react';

interface SoftTimerBarProps {
  exerciseKey: string;
  seconds: number;
  paused: boolean;
  onTickRemaining?: (remainingSeconds: number) => void;
}

export function SoftTimerBar({
  exerciseKey,
  seconds,
  paused,
  onTickRemaining,
}: SoftTimerBarProps) {
  const [remainingMs, setRemainingMs] = useState(seconds * 1000);
  const onTickRef = useRef(onTickRemaining);
  onTickRef.current = onTickRemaining;

  useEffect(() => {
    setRemainingMs(seconds * 1000);
  }, [exerciseKey, seconds]);

  useEffect(() => {
    onTickRef.current?.(Math.ceil(remainingMs / 1000));
  }, [remainingMs]);

  useEffect(() => {
    if (paused) return;
    const interval = window.setInterval(() => {
      setRemainingMs((prev) => Math.max(0, prev - 100));
    }, 100);
    return () => window.clearInterval(interval);
  }, [paused, exerciseKey]);

  const pct = Math.max(0, Math.min(100, (remainingMs / (seconds * 1000)) * 100));
  const secDisplay = Math.ceil(remainingMs / 1000);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white/90 px-4 py-2.5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
        <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
          <Timer className="h-3.5 w-3.5 text-orange-500" />
          <span>Défi rapide (bonus vitesse)</span>
        </span>
        <span
          className={
            secDisplay > 3
              ? 'text-emerald-700 dark:text-emerald-400'
              : secDisplay > 0
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-slate-500 dark:text-slate-400'
          }
        >
          {secDisplay > 0 ? `${secDisplay} s` : 'Prends ton temps !'}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className={`h-full rounded-full transition-all duration-100 ${
            secDisplay > 3
              ? 'bg-emerald-500'
              : secDisplay > 0
                ? 'bg-amber-500'
                : 'bg-slate-300 dark:bg-slate-700'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
