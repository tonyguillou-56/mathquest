import { useId } from 'react';
import type { MascotAccessoryId, PandaMood } from '../core/types';

interface RedPandaMascotProps {
  mood?: PandaMood;
  accessory?: MascotAccessoryId;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<RedPandaMascotProps['size']>, string> = {
  sm: 'h-10 w-10',
  md: 'h-16 w-16',
  lg: 'h-24 w-24',
  xl: 'h-32 w-32',
};

export function RedPandaMascot({
  mood = 'idle',
  accessory = 'none',
  size = 'md',
  className = '',
}: RedPandaMascotProps) {
  const uid = useId().replace(/:/g, '');
  const furGradId = `rp-fur-${uid}`;
  const bellyGradId = `rp-belly-${uid}`;

  const animClass =
    mood === 'excited' || mood === 'celebrate'
      ? 'animate-panda-hop'
      : mood === 'encouraging'
        ? 'animate-panda-wiggle'
        : 'animate-panda-float';

  return (
    <svg
      viewBox="0 0 120 120"
      role="img"
      aria-label="Mascotte panda roux"
      className={`${SIZE_CLASSES[size]} ${animClass} shrink-0 select-none ${className}`}
    >
      <defs>
        <linearGradient id={furGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fb923c" />
          <stop offset="65%" stopColor="#ea580c" />
          <stop offset="100%" stopColor="#c2410c" />
        </linearGradient>
        <linearGradient id={bellyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff7ed" />
          <stop offset="100%" stopColor="#fed7aa" />
        </linearGradient>
      </defs>

      {/* Queue touffue rayée à droite */}
      <g transform="translate(0, 2)">
        <path
          d="M82 92 C104 92, 114 73, 106 58 C100 47, 88 53, 86 67 C85 75, 81 83, 76 88 Z"
          fill="#ea580c"
          stroke="#7c2d12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Rayures de la queue */}
        <path
          d="M90 83 Q98 83 102 77"
          stroke="#7c2d12"
          strokeWidth="4.2"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M92 71 Q102 72 106 66"
          stroke="#7c2d12"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
        {/* Pointe crème */}
        <circle cx="104" cy="59" r="5" fill="#fff7ed" />
      </g>

      {/* Corps arrondi */}
      <ellipse
        cx="58"
        cy="93"
        rx="26"
        ry="19"
        fill={`url(#${furGradId})`}
        stroke="#7c2d12"
        strokeWidth="2.2"
      />
      <ellipse cx="58" cy="95" rx="15" ry="12" fill={`url(#${bellyGradId})`} />

      {/* Petites pattes avant */}
      <ellipse cx="42" cy="98" rx="7" ry="5.5" fill="#7c2d12" />
      <ellipse cx="74" cy="98" rx="7" ry="5.5" fill="#7c2d12" />

      {/* Oreilles */}
      <g>
        <path
          d="M27 46 C20 26, 31 18, 45 29 Z"
          fill="#c2410c"
          stroke="#7c2d12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M30 42 C26 30, 32 25, 41 32 Z" fill="#fff7ed" />

        <path
          d="M89 46 C96 26, 85 18, 71 29 Z"
          fill="#c2410c"
          stroke="#7c2d12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M86 42 C90 30, 84 25, 75 32 Z" fill="#fff7ed" />
      </g>

      {/* Tête ronde */}
      <ellipse
        cx="58"
        cy="58"
        rx="33"
        ry="27"
        fill={`url(#${furGradId})`}
        stroke="#7c2d12"
        strokeWidth="2.2"
      />

      {/* Casque audio (sur les oreilles, au-dessus de la tête) */}
      {accessory === 'headphones' && (
        <g>
          <path
            d="M25 54 C25 22, 91 22, 91 54"
            fill="none"
            stroke="#4f46e5"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <rect x="19" y="47" width="9" height="17" rx="4.5" fill="#6366f1" stroke="#312e81" strokeWidth="1.8" />
          <rect x="88" y="47" width="9" height="17" rx="4.5" fill="#6366f1" stroke="#312e81" strokeWidth="1.8" />
        </g>
      )}

      {/* Patchs crème caractéristiques du panda roux (joues + sourcils) */}
      <ellipse cx="44" cy="45" rx="5.5" ry="3.2" fill="#fff7ed" transform="rotate(-12 44 45)" />
      <ellipse cx="72" cy="45" rx="5.5" ry="3.2" fill="#fff7ed" transform="rotate(12 72 45)" />

      <ellipse cx="37" cy="64" rx="10" ry="7.5" fill="#fff7ed" />
      <ellipse cx="79" cy="64" rx="10" ry="7.5" fill="#fff7ed" />

      {/* Bandes marron des joues vers le museau */}
      <path d="M40 66 Q45 73 50 72" stroke="#9a3412" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <path d="M76 66 Q71 73 66 72" stroke="#9a3412" strokeWidth="2.6" strokeLinecap="round" fill="none" />

      {/* Museau crème */}
      <ellipse cx="58" cy="66" rx="12" ry="9.5" fill="#fffaf3" />

      {/* Joues roses kawaii */}
      <ellipse
        cx="38"
        cy="63"
        rx="4.2"
        ry="2.5"
        fill="#fda4af"
        opacity={mood === 'happy' || mood === 'celebrate' || mood === 'excited' ? 0.95 : 0.65}
      />
      <ellipse
        cx="78"
        cy="63"
        rx="4.2"
        ry="2.5"
        fill="#fda4af"
        opacity={mood === 'happy' || mood === 'celebrate' || mood === 'excited' ? 0.95 : 0.65}
      />

      {/* Yeux selon l'émotion */}
      {mood === 'happy' || mood === 'celebrate' ? (
        <g stroke="#29170d" strokeWidth="2.8" strokeLinecap="round" fill="none">
          <path d="M39 56 Q44 50 49 56" />
          <path d="M67 56 Q72 50 77 56" />
        </g>
      ) : mood === 'excited' ? (
        <g>
          <circle cx="44" cy="55" r="4.5" fill="#29170d" />
          <circle cx="72" cy="55" r="4.5" fill="#29170d" />
          <circle cx="42.6" cy="53.4" r="1.7" fill="#ffffff" />
          <circle cx="70.6" cy="53.4" r="1.7" fill="#ffffff" />
          <circle cx="45.6" cy="56.5" r="0.9" fill="#ffffff" />
          <circle cx="73.6" cy="56.5" r="0.9" fill="#ffffff" />
        </g>
      ) : mood === 'encouraging' ? (
        <g>
          <circle cx="44" cy="56" r="4" fill="#29170d" />
          <circle cx="72" cy="56" r="4" fill="#29170d" />
          <circle cx="42.8" cy="54.6" r="1.4" fill="#ffffff" />
          <circle cx="70.8" cy="54.6" r="1.4" fill="#ffffff" />
        </g>
      ) : (
        <g>
          <circle cx="44" cy="55" r="4.1" fill="#29170d" />
          <circle cx="72" cy="55" r="4.1" fill="#29170d" />
          <circle cx="42.7" cy="53.6" r="1.5" fill="#ffffff" />
          <circle cx="70.7" cy="53.6" r="1.5" fill="#ffffff" />
        </g>
      )}

      {/* Petit nez & bouche */}
      <ellipse cx="58" cy="61.5" rx="3.8" ry="2.6" fill="#29170d" />
      {mood === 'excited' || mood === 'celebrate' ? (
        <path
          d="M52.5 65.5 Q58 72.5 63.5 65.5 Z"
          fill="#fb7185"
          stroke="#29170d"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      ) : mood === 'encouraging' ? (
        <path
          d="M54 67 Q58 69.5 62 67"
          fill="none"
          stroke="#29170d"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M52.5 65.5 Q55.2 68.5 58 65.5 Q60.8 68.5 63.5 65.5"
          fill="none"
          stroke="#29170d"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      )}

      {/* Lunettes rondes */}
      {accessory === 'glasses' && (
        <g stroke="#451a03" strokeWidth="2.1" fill="rgba(255,255,255,0.22)">
          <circle cx="44" cy="55" r="8.2" />
          <circle cx="72" cy="55" r="8.2" />
          <path d="M52.2 55 Q58 53 63.8 55" fill="none" />
        </g>
      )}

      {/* Écharpe cosy autour du cou */}
      {accessory === 'scarf' && (
        <g>
          <path
            d="M36 79 Q58 88 80 79 Q82 86 78 89 Q58 96 38 89 Q34 86 36 79 Z"
            fill="#f43f5e"
            stroke="#881337"
            strokeWidth="1.8"
          />
          <path
            d="M65 85 L73 102 L63 104 L58 88 Z"
            fill="#fb7185"
            stroke="#881337"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <line x1="64" y1="95" x2="70" y2="94" stroke="#fff1f2" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {/* Petit nœud rose près de l'oreille droite */}
      {accessory === 'bow' && (
        <g transform="translate(77, 29) rotate(18)">
          <path d="M0 0 L-10 -6 L-9 6 Z" fill="#f472b6" stroke="#9d174d" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M0 0 L10 -6 L9 6 Z" fill="#f472b6" stroke="#9d174d" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="0" cy="0" r="3" fill="#fbcfe8" stroke="#9d174d" strokeWidth="1.5" />
        </g>
      )}

      {/* Béret d'artiste */}
      {accessory === 'beret' && (
        <g transform="translate(56, 28) rotate(-8)">
          <ellipse cx="0" cy="0" rx="20" ry="7.5" fill="#db2777" stroke="#831843" strokeWidth="1.9" />
          <path d="M-2 -7 Q0 -11 2 -7" stroke="#831843" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>
      )}

      {/* Chapeau étoilé */}
      {accessory === 'wizard-hat' && (
        <g>
          <ellipse cx="58" cy="31" rx="23" ry="5.5" fill="#4338ca" stroke="#1e1b4b" strokeWidth="1.8" />
          <path
            d="M42 30 L57 4 L74 30 Z"
            fill="#4f46e5"
            stroke="#1e1b4b"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M44 26 Q58 29 72 26" stroke="#fbbf24" strokeWidth="3.2" fill="none" />
          <circle cx="57" cy="17" r="2.2" fill="#fde047" />
        </g>
      )}

      {/* Couronne dorée */}
      {accessory === 'crown' && (
        <g>
          <path
            d="M43 31 L45 17 L52 24 L58 14 L64 24 L71 17 L73 31 Z"
            fill="#facc15"
            stroke="#a16207"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="58" cy="24" r="2" fill="#f43f5e" />
          <circle cx="49" cy="26" r="1.5" fill="#38bdf8" />
          <circle cx="67" cy="26" r="1.5" fill="#38bdf8" />
        </g>
      )}

      {/* Décors flottants selon l'émotion */}
      {(mood === 'excited' || mood === 'celebrate') && (
        <g>
          <path
            d="M15 28 L17 23 L19 28 L24 30 L19 32 L17 37 L15 32 L10 30 Z"
            fill="#fbbf24"
          />
          <path
            d="M101 24 L102.5 20 L104 24 L108 25.5 L104 27 L102.5 31 L101 27 L97 25.5 Z"
            fill="#fb7185"
          />
        </g>
      )}

      {mood === 'happy' && (
        <g transform="translate(13, 25)">
          <path d="M0 8 Q7 -2 14 4 Q7 13 0 8 Z" fill="#34d399" stroke="#065f46" strokeWidth="1.2" />
        </g>
      )}

      {mood === 'encouraging' && (
        <g transform="translate(97, 22)">
          <circle cx="6" cy="6" r="5" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.4" />
          <path d="M4 11 L8 11" stroke="#ca8a04" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
