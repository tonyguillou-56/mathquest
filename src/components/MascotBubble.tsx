import type {
  MascotAccessoryId,
  MascotSpeciesId,
  PandaMood,
} from '../core/types';
import { MascotAvatar } from './MascotAvatar';

interface MascotBubbleProps {
  mascotName: string;
  message: string;
  species?: MascotSpeciesId;
  mood?: PandaMood;
  accessory?: MascotAccessoryId;
  size?: 'sm' | 'md' | 'lg';
  compact?: boolean;
}

export function MascotBubble({
  mascotName,
  message,
  species = 'red-panda',
  mood = 'idle',
  accessory = 'none',
  size = 'md',
  compact = false,
}: MascotBubbleProps) {
  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border border-[var(--mq-accent-soft)] bg-white/90 shadow-xs dark:border-slate-800 dark:bg-slate-900/90 ${
        compact ? 'px-3 py-2' : 'px-4 py-3'
      }`}
    >
      <MascotAvatar species={species} mood={mood} accessory={accessory} size={size} />
      <div className="min-w-0 flex-1">
        <div className="mq-accent-text text-[11px] font-extrabold uppercase tracking-wider">
          {mascotName}
        </div>
        <p className="text-sm font-medium leading-snug text-slate-700 dark:text-slate-200">
          {message}
        </p>
      </div>
    </div>
  );
}
