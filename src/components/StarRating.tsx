import { Star } from 'lucide-react';
import type { StarCount } from '../core/types';

interface StarRatingProps {
  stars: StarCount;
  maxStars?: 1 | 2 | 3;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<StarRatingProps['size']>, string> = {
  xs: 'h-3.5 w-3.5',
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
};

export function StarRating({
  stars,
  maxStars = 3,
  size = 'sm',
  className = '',
}: StarRatingProps) {
  const iconClass = SIZE_CLASSES[size];
  const clampedStars = Math.min(stars, maxStars);
  const label = `${clampedStars} étoile${clampedStars > 1 ? 's' : ''} sur ${maxStars}`;
  const slots = Array.from({ length: maxStars }, (_, idx) => idx + 1);

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`inline-flex items-center gap-0.5 ${className}`}
    >
      {slots.map((idx) => {
        const filled = idx <= clampedStars;
        return (
          <Star
            key={idx}
            className={`${iconClass} transition-transform ${
              filled
                ? 'fill-amber-400 text-amber-500 dark:fill-amber-400 dark:text-amber-300'
                : 'fill-slate-200/70 text-slate-300 dark:fill-slate-800 dark:text-slate-600'
            }`}
          />
        );
      })}
    </span>
  );
}
