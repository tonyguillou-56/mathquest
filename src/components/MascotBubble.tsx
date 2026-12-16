import type { MascotAccessoryId, PandaMood } from '../core/types';
import { RedPandaMascot } from './RedPandaMascot';

interface MascotBubbleProps {
  mascotName: string;
  message: string;
  mood?: PandaMood;
  accessory?: MascotAccessoryId;
  size?: 'sm' | 'md' | 'lg';
  compact?: boolean;
}

export function MascotBubble({
  mascotName,
  message,
  mood = 'idle',
  accessory = 'none',
  size = 'md',
  compact = false,
}: MascotBubbleProps) {
  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border border-orange-200/70 bg-white/90 shadow-xs dark:border-slate-800 dark:bg-slate-900/90 ${
        compact ? 'px-3 py-2' : 'px-4 py-3'
      }`}
    >
      <RedPandaMascot mood={mood} accessory={accessory} size={size} />
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-orange-600 dark:text-orange-400">
          {mascotName}
        </div>
        <p className="text-sm font-medium leading-snug text-slate-700 dark:text-slate-200">
          {message}
        </p>
      </div>
    </div>
  );
}
