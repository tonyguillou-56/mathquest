import { useId, useState } from 'react';
import type {
  MascotAccessoryId,
  MascotSpeciesId,
  PandaMood,
} from '../core/types';

export interface MascotAvatarProps {
  species?: MascotSpeciesId;
  mood?: PandaMood;
  accessory?: MascotAccessoryId;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<MascotAvatarProps['size']>, string> = {
  sm: 'h-10 w-10',
  md: 'h-16 w-16',
  lg: 'h-24 w-24',
  xl: 'h-32 w-32',
};

const SPECIES_ARIA: Record<MascotSpeciesId, string> = {
  'red-panda': 'Mascotte panda roux',
  kitten: 'Mascotte chaton curieux',
  'giant-panda': 'Mascotte panda géant',
  wolf: 'Mascotte loup des étoiles',
  'arctic-fox': 'Mascotte renard polaire',
  owl: 'Mascotte hibou savant',
  raccoon: 'Mascotte raton laveur codeur',
  dragon: 'Mascotte petit dragon céleste',
};

interface SpeciesPalette {
  furStops: [string, string, string];
  bellyStops: [string, string];
  stroke: string;
  earOuter: string;
  earInner: string;
  pawFill: string;
  muzzleFill: string;
  noseFill: string;
}

const SPECIES_PALETTES: Record<MascotSpeciesId, SpeciesPalette> = {
  'red-panda': {
    furStops: ['#fb923c', '#ea580c', '#c2410c'],
    bellyStops: ['#fff7ed', '#fed7aa'],
    stroke: '#7c2d12',
    earOuter: '#c2410c',
    earInner: '#fff7ed',
    pawFill: '#7c2d12',
    muzzleFill: '#fffaf3',
    noseFill: '#29170d',
  },
  kitten: {
    furStops: ['#fde68a', '#fbbf24', '#f59e0b'],
    bellyStops: ['#fffdf7', '#fef3c7'],
    stroke: '#78350f',
    earOuter: '#f59e0b',
    earInner: '#fbcfe8',
    pawFill: '#fffbeb',
    muzzleFill: '#fffbeb',
    noseFill: '#f43f5e',
  },
  'giant-panda': {
    furStops: ['#ffffff', '#f8fafc', '#e2e8f0'],
    bellyStops: ['#ffffff', '#f1f5f9'],
    stroke: '#1e293b',
    earOuter: '#1e293b',
    earInner: '#475569',
    pawFill: '#1e293b',
    muzzleFill: '#ffffff',
    noseFill: '#0f172a',
  },
  wolf: {
    furStops: ['#94a3b8', '#64748b', '#475569'],
    bellyStops: ['#f8fafc', '#cbd5e1'],
    stroke: '#1e293b',
    earOuter: '#475569',
    earInner: '#cbd5e1',
    pawFill: '#334155',
    muzzleFill: '#f1f5f9',
    noseFill: '#0f172a',
  },
  'arctic-fox': {
    furStops: ['#ffffff', '#f0f9ff', '#dbeafe'],
    bellyStops: ['#ffffff', '#e0f2fe'],
    stroke: '#334155',
    earOuter: '#e2e8f0',
    earInner: '#fbcfe8',
    pawFill: '#cbd5e1',
    muzzleFill: '#ffffff',
    noseFill: '#1e293b',
  },
  owl: {
    furStops: ['#a78bfa', '#7c3aed', '#5b21b6'],
    bellyStops: ['#fef3c7', '#fde68a'],
    stroke: '#3b0764',
    earOuter: '#5b21b6',
    earInner: '#ddd6fe',
    pawFill: '#f59e0b',
    muzzleFill: '#ede9fe',
    noseFill: '#f59e0b',
  },
  raccoon: {
    furStops: ['#9ca3af', '#6b7280', '#4b5563'],
    bellyStops: ['#f9fafb', '#e5e7eb'],
    stroke: '#1f2937',
    earOuter: '#4b5563',
    earInner: '#f3f4f6',
    pawFill: '#1f2937',
    muzzleFill: '#f9fafb',
    noseFill: '#111827',
  },
  dragon: {
    furStops: ['#5eead4', '#14b8a6', '#0d9488'],
    bellyStops: ['#fef9c3', '#fde68a'],
    stroke: '#115e59',
    earOuter: '#0d9488',
    earInner: '#fde68a',
    pawFill: '#0f766e',
    muzzleFill: '#ccfbf1',
    noseFill: '#134e4a',
  },
};

const AVAILABLE_3D_MASCOTS = new Set<MascotSpeciesId>([
  'red-panda',
  'kitten',
  'giant-panda',
  'wolf',
  'arctic-fox',
  'owl',
  'raccoon',
  'dragon',
]);

interface MascotAnchorSpec {
  cx: number;
  headTopY: number;
  eyeY: number;
  eyeOffset: number;
  earRightX: number;
  earRightY: number;
  headHalfW: number;
  neckY: number;
  handX: number;
  handY: number;
}

const DEFAULT_ANCHOR: MascotAnchorSpec = {
  cx: 58,
  headTopY: 22,
  eyeY: 45,
  eyeOffset: 12,
  earRightX: 77,
  earRightY: 23,
  headHalfW: 27,
  neckY: 67,
  handX: 79,
  handY: 83,
};

const MASCOT_ANCHORS: Partial<Record<MascotSpeciesId, MascotAnchorSpec>> = {
  'red-panda': {
    cx: 55,
    headTopY: 20,
    eyeY: 43,
    eyeOffset: 12,
    earRightX: 77,
    earRightY: 23,
    headHalfW: 28,
    neckY: 66,
    handX: 79,
    handY: 82,
  },
  kitten: {
    cx: 54,
    headTopY: 23,
    eyeY: 46,
    eyeOffset: 12,
    earRightX: 77,
    earRightY: 23,
    headHalfW: 28,
    neckY: 68,
    handX: 78,
    handY: 85,
  },
  wolf: {
    cx: 57,
    headTopY: 23,
    eyeY: 43,
    eyeOffset: 10.5,
    earRightX: 74,
    earRightY: 23,
    headHalfW: 24,
    neckY: 65,
    handX: 78,
    handY: 82,
  },
  'giant-panda': {
    cx: 60,
    headTopY: 18,
    eyeY: 41,
    eyeOffset: 12,
    earRightX: 80,
    earRightY: 19,
    headHalfW: 26,
    neckY: 62,
    handX: 84,
    handY: 81,
  },
  'arctic-fox': {
    cx: 55,
    headTopY: 24,
    eyeY: 47,
    eyeOffset: 11.5,
    earRightX: 74,
    earRightY: 24,
    headHalfW: 26,
    neckY: 69,
    handX: 73,
    handY: 86,
  },
  owl: {
    cx: 60,
    headTopY: 22,
    eyeY: 44,
    eyeOffset: 13,
    earRightX: 80,
    earRightY: 25,
    headHalfW: 28,
    neckY: 65,
    handX: 83,
    handY: 83,
  },
  raccoon: {
    cx: 55,
    headTopY: 23,
    eyeY: 45,
    eyeOffset: 11.5,
    earRightX: 74,
    earRightY: 23,
    headHalfW: 27,
    neckY: 67,
    handX: 76,
    handY: 84,
  },
  dragon: {
    cx: 58,
    headTopY: 21,
    eyeY: 48,
    eyeOffset: 12,
    earRightX: 78,
    earRightY: 28,
    headHalfW: 27,
    neckY: 68,
    handX: 77,
    handY: 85,
  },
};

function Mascot3DAccessoriesOverlay({
  species,
  accessory,
  mood,
  uid,
}: {
  species: MascotSpeciesId;
  accessory: MascotAccessoryId;
  mood: PandaMood;
  uid: string;
}) {
  const a = MASCOT_ANCHORS[species] ?? DEFAULT_ANCHOR;
  const lensRadius = a.eyeOffset < 11 ? 7.4 : 8.2;
  const frameStroke = species === 'wolf' ? '#1e293b' : '#451a03';
  const shadowId = `mq-acc-sh-${uid}`;

  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
    >
      <defs>
        <filter id={shadowId} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1.4" stdDeviation="1.3" floodColor="#0f172a" floodOpacity="0.28" />
        </filter>
        <linearGradient id={`mq-gold-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#ca8a04" />
        </linearGradient>
        <linearGradient id={`mq-lens-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
        <linearGradient id={`mq-rose-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="55%" stopColor="#f43f5e" />
          <stop offset="100%" stopColor="#be123c" />
        </linearGradient>
        <linearGradient id={`mq-pink-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f9a8d4" />
          <stop offset="55%" stopColor="#f472b6" />
          <stop offset="100%" stopColor="#db2777" />
        </linearGradient>
        <linearGradient id={`mq-indigo-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#818cf8" />
          <stop offset="55%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#312e81" />
        </linearGradient>
        <radialGradient id={`mq-silver-${uid}`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </radialGradient>
      </defs>

      <g filter={`url(#${shadowId})`}>
        {accessory === 'headphones' && (
          <g>
            <path
              d={`M ${a.cx - a.headHalfW} ${a.eyeY + 1} C ${a.cx - a.headHalfW} ${a.headTopY - 12}, ${a.cx + a.headHalfW} ${a.headTopY - 12}, ${a.cx + a.headHalfW} ${a.eyeY + 1}`}
              fill="none"
              stroke={`url(#mq-indigo-${uid})`}
              strokeWidth="4.8"
              strokeLinecap="round"
            />
            <rect
              x={a.cx - a.headHalfW - 5}
              y={a.eyeY - 6}
              width="8.5"
              height="16"
              rx="4.2"
              fill={`url(#mq-indigo-${uid})`}
              stroke="#312e81"
              strokeWidth="1.5"
            />
            <rect
              x={a.cx + a.headHalfW - 3.5}
              y={a.eyeY - 6}
              width="8.5"
              height="16"
              rx="4.2"
              fill={`url(#mq-indigo-${uid})`}
              stroke="#312e81"
              strokeWidth="1.5"
            />
            <line
              x1={a.cx - a.headHalfW - 2.6}
              y1={a.eyeY - 3}
              x2={a.cx - a.headHalfW - 2.6}
              y2={a.eyeY + 6}
              stroke="#ffffff"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.35"
            />
            <line
              x1={a.cx + a.headHalfW - 1.1}
              y1={a.eyeY - 3}
              x2={a.cx + a.headHalfW - 1.1}
              y2={a.eyeY + 6}
              stroke="#ffffff"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.35"
            />
          </g>
        )}

        {accessory === 'glasses' && (
          <g stroke={frameStroke} strokeWidth="2.1" fill="rgba(255,255,255,0.22)">
            <circle cx={a.cx - a.eyeOffset} cy={a.eyeY} r={lensRadius} />
            <circle cx={a.cx + a.eyeOffset} cy={a.eyeY} r={lensRadius} />
            <path
              d={`M ${a.cx - a.eyeOffset + lensRadius} ${a.eyeY} Q ${a.cx} ${a.eyeY - 2} ${a.cx + a.eyeOffset - lensRadius} ${a.eyeY}`}
              fill="none"
            />
          </g>
        )}

        {accessory === 'sunglasses' && (
          <g>
            <rect
              x={a.cx - a.eyeOffset - 10}
              y={a.eyeY - 6}
              width="19"
              height="12"
              rx="4.5"
              fill={`url(#mq-lens-${uid})`}
              stroke="#0f172a"
              strokeWidth="1.6"
            />
            <rect
              x={a.cx + a.eyeOffset - 9}
              y={a.eyeY - 6}
              width="19"
              height="12"
              rx="4.5"
              fill={`url(#mq-lens-${uid})`}
              stroke="#0f172a"
              strokeWidth="1.6"
            />
            <path
              d={`M ${a.cx - 2.5} ${a.eyeY - 2} Q ${a.cx} ${a.eyeY - 3.5} ${a.cx + 2.5} ${a.eyeY - 2}`}
              stroke="#0f172a"
              strokeWidth="2.2"
              fill="none"
            />
            <line
              x1={a.cx - a.eyeOffset - 6}
              y1={a.eyeY - 2.5}
              x2={a.cx - a.eyeOffset - 1}
              y2={a.eyeY + 3}
              stroke="#ffffff"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.5"
            />
            <line
              x1={a.cx + a.eyeOffset - 5}
              y1={a.eyeY - 2.5}
              x2={a.cx + a.eyeOffset}
              y2={a.eyeY + 3}
              stroke="#ffffff"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.5"
            />
          </g>
        )}

        {accessory === 'scarf' && (
          <g>
            <path
              d={`M ${a.cx - 19} ${a.neckY} Q ${a.cx} ${a.neckY + 9} ${a.cx + 19} ${a.neckY} Q ${a.cx + 21} ${a.neckY + 7} ${a.cx + 17} ${a.neckY + 10} Q ${a.cx} ${a.neckY + 16} ${a.cx - 17} ${a.neckY + 10} Q ${a.cx - 21} ${a.neckY + 7} ${a.cx - 19} ${a.neckY} Z`}
              fill={`url(#mq-rose-${uid})`}
              stroke="#881337"
              strokeWidth="1.5"
            />
            <path
              d={`M ${a.cx + 7} ${a.neckY + 6} L ${a.cx + 14} ${a.neckY + 23} L ${a.cx + 4} ${a.neckY + 25} L ${a.cx} ${a.neckY + 9} Z`}
              fill={`url(#mq-rose-${uid})`}
              stroke="#881337"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <line
              x1={a.cx + 6}
              y1={a.neckY + 16}
              x2={a.cx + 11.5}
              y2={a.neckY + 15}
              stroke="#fff1f2"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>
        )}

        {accessory === 'bowtie' && (
          <g transform={`translate(${a.cx}, ${a.neckY + 5})`}>
            <path d="M0 0 L-10 -5.5 L-9 5.5 Z" fill="#e11d48" stroke="#881337" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M0 0 L10 -5.5 L9 5.5 Z" fill="#e11d48" stroke="#881337" strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="0" cy="0" r="2.8" fill="#fda4af" stroke="#881337" strokeWidth="1.3" />
          </g>
        )}

        {accessory === 'star-cape' && (
          <g>
            <path
              d={`M ${a.cx - 18} ${a.neckY + 2} Q ${a.cx} ${a.neckY + 9} ${a.cx + 18} ${a.neckY + 2}`}
              fill="none"
              stroke="#4338ca"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d={`M ${a.cx} ${a.neckY} L ${a.cx + 1.8} ${a.neckY + 3.8} L ${a.cx + 5.8} ${a.neckY + 5.2} L ${a.cx + 1.8} ${a.neckY + 6.6} L ${a.cx} ${a.neckY + 10.4} L ${a.cx - 1.8} ${a.neckY + 6.6} L ${a.cx - 5.8} ${a.neckY + 5.2} L ${a.cx - 1.8} ${a.neckY + 3.8} Z`}
              fill={`url(#mq-gold-${uid})`}
              stroke="#a16207"
              strokeWidth="1"
            />
          </g>
        )}

        {accessory === 'bow' && (
          <g transform={`translate(${a.earRightX}, ${a.earRightY + 3}) rotate(18)`}>
            <path d="M0 0 L-9 -5.5 L-8 5.5 Z" fill={`url(#mq-pink-${uid})`} stroke="#9d174d" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M0 0 L9 -5.5 L8 5.5 Z" fill={`url(#mq-pink-${uid})`} stroke="#9d174d" strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="0" cy="0" r="2.8" fill="#fbcfe8" stroke="#9d174d" strokeWidth="1.3" />
          </g>
        )}

        {accessory === 'flower' && (
          <g transform={`translate(${a.earRightX + 1}, ${a.earRightY + 4})`}>
            <circle cx="0" cy="-4.6" r="3.4" fill={`url(#mq-pink-${uid})`} stroke="#9d174d" strokeWidth="1" />
            <circle cx="4.4" cy="-1.4" r="3.4" fill={`url(#mq-pink-${uid})`} stroke="#9d174d" strokeWidth="1" />
            <circle cx="2.7" cy="3.8" r="3.4" fill={`url(#mq-pink-${uid})`} stroke="#9d174d" strokeWidth="1" />
            <circle cx="-2.7" cy="3.8" r="3.4" fill={`url(#mq-pink-${uid})`} stroke="#9d174d" strokeWidth="1" />
            <circle cx="-4.4" cy="-1.4" r="3.4" fill={`url(#mq-pink-${uid})`} stroke="#9d174d" strokeWidth="1" />
            <circle cx="0" cy="0" r="2.8" fill="#fde047" stroke="#ca8a04" strokeWidth="1" />
          </g>
        )}

        {accessory === 'beret' && (
          <g transform={`translate(${a.cx - 2}, ${a.headTopY + 1}) rotate(-8)`}>
            <ellipse cx="0" cy="0" rx="19" ry="7" fill={`url(#mq-rose-${uid})`} stroke="#831843" strokeWidth="1.6" />
            <ellipse cx="-5" cy="-2.2" rx="8" ry="2.2" fill="#ffffff" opacity="0.32" />
            <path d="M-2 -6.5 Q0 -10 2 -6.5" stroke="#831843" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>
        )}

        {accessory === 'beanie' && (
          <g>
            <path
              d={`M ${a.cx - 21} ${a.headTopY + 8} C ${a.cx - 19} ${a.headTopY - 11}, ${a.cx + 19} ${a.headTopY - 11}, ${a.cx + 21} ${a.headTopY + 8} Z`}
              fill={`url(#mq-rose-${uid})`}
              stroke="#881337"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d={`M ${a.cx - 11} ${a.headTopY + 2} Q ${a.cx - 5} ${a.headTopY - 5} ${a.cx + 3} ${a.headTopY - 4}`}
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.35"
            />
            <rect
              x={a.cx - 23}
              y={a.headTopY + 4}
              width="46"
              height="7"
              rx="3.5"
              fill="#fda4af"
              stroke="#881337"
              strokeWidth="1.5"
            />
            <circle cx={a.cx} cy={a.headTopY - 12} r="4.6" fill="#fff1f2" stroke="#881337" strokeWidth="1.4" />
          </g>
        )}

        {accessory === 'flower-crown' && (
          <g>
            <path
              d={`M ${a.cx - 22} ${a.headTopY + 8} Q ${a.cx} ${a.headTopY + 1} ${a.cx + 22} ${a.headTopY + 8}`}
              fill="none"
              stroke="#16a34a"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle cx={a.cx - 17} cy={a.headTopY + 6} r="4" fill="#fb7185" stroke="#9f1239" strokeWidth="1.1" />
            <circle cx={a.cx - 17} cy={a.headTopY + 6} r="1.5" fill="#fef08a" />
            <circle cx={a.cx} cy={a.headTopY + 3} r="4.6" fill="#facc15" stroke="#a16207" strokeWidth="1.1" />
            <circle cx={a.cx} cy={a.headTopY + 3} r="1.7" fill="#ffffff" />
            <circle cx={a.cx + 17} cy={a.headTopY + 6} r="4" fill="#c084fc" stroke="#6b21a8" strokeWidth="1.1" />
            <circle cx={a.cx + 17} cy={a.headTopY + 6} r="1.5" fill="#fef08a" />
          </g>
        )}

        {accessory === 'wizard-hat' && (
          <g>
            <ellipse
              cx={a.cx}
              cy={a.headTopY + 3}
              rx="22"
              ry="5"
              fill={`url(#mq-indigo-${uid})`}
              stroke="#1e1b4b"
              strokeWidth="1.6"
            />
            <path
              d={`M ${a.cx - 15} ${a.headTopY + 2} L ${a.cx - 1} ${Math.max(2, a.headTopY - 21)} L ${a.cx + 15} ${a.headTopY + 2} Z`}
              fill={`url(#mq-indigo-${uid})`}
              stroke="#1e1b4b"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <line
              x1={a.cx - 8}
              y1={a.headTopY - 1}
              x2={a.cx - 2}
              y2={Math.max(5, a.headTopY - 15)}
              stroke="#ffffff"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.32"
            />
            <path
              d={`M ${a.cx - 12} ${a.headTopY - 2} Q ${a.cx} ${a.headTopY + 1} ${a.cx + 12} ${a.headTopY - 2}`}
              stroke="#fbbf24"
              strokeWidth="3"
              fill="none"
            />
            <circle cx={a.cx - 1} cy={Math.max(7, a.headTopY - 10)} r="2" fill="#fde047" />
          </g>
        )}

        {accessory === 'crown' && (
          <g>
            <path
              d={`M ${a.cx - 14} ${a.headTopY + 4} L ${a.cx - 12} ${a.headTopY - 9} L ${a.cx - 5} ${a.headTopY - 2} L ${a.cx} ${a.headTopY - 12} L ${a.cx + 5} ${a.headTopY - 2} L ${a.cx + 12} ${a.headTopY - 9} L ${a.cx + 14} ${a.headTopY + 4} Z`}
              fill={`url(#mq-gold-${uid})`}
              stroke="#a16207"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <circle cx={a.cx} cy={a.headTopY - 2} r="1.9" fill="#f43f5e" />
            <circle cx={a.cx - 8} cy={a.headTopY} r="1.4" fill="#38bdf8" />
            <circle cx={a.cx + 8} cy={a.headTopY} r="1.4" fill="#38bdf8" />
          </g>
        )}

        {accessory === 'singing-mic' && (
          <g>
            <path
              d={`M ${a.handX - 9} ${a.handY - 16} L ${a.handX + 5} ${a.handY + 6}`}
              stroke="#334155"
              strokeWidth="4.8"
              strokeLinecap="round"
            />
            <path
              d={`M ${a.handX - 9} ${a.handY - 16} L ${a.handX + 5} ${a.handY + 6}`}
              stroke="#94a3b8"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <circle
              cx={a.handX - 11}
              cy={a.handY - 19}
              r="5.8"
              fill={`url(#mq-silver-${uid})`}
              stroke="#475569"
              strokeWidth="1.6"
            />
            <line
              x1={a.handX - 16}
              y1={a.handY - 19}
              x2={a.handX - 6}
              y2={a.handY - 19}
              stroke="#64748b"
              strokeWidth="1.1"
            />
            <line
              x1={a.handX - 11}
              y1={a.handY - 24}
              x2={a.handX - 11}
              y2={a.handY - 14}
              stroke="#64748b"
              strokeWidth="1.1"
            />
            <g
              transform={`translate(${a.handX + 10}, ${a.handY - 26})`}
              fill="#ec4899"
              stroke="#9d174d"
              strokeWidth="0.9"
            >
              <circle cx="0" cy="7" r="2.1" />
              <path
                d="M2 7 L2 -1 L7 -3 L7 5"
                fill="none"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="5" cy="5.2" r="1.9" />
            </g>
          </g>
        )}
      </g>

      {(mood === 'excited' || mood === 'celebrate') && (
        <g>
          <path d="M14 26 L16 21 L18 26 L23 28 L18 30 L16 35 L14 30 L9 28 Z" fill="#fbbf24" />
          <path d="M101 24 L102.5 20 L104 24 L108 25.5 L104 27 L102.5 31 L101 27 L97 25.5 Z" fill="#fb7185" />
        </g>
      )}

      {mood === 'happy' && (
        <g transform="translate(12, 23)">
          <path d="M0 8 Q7 -2 14 4 Q7 13 0 8 Z" fill="#34d399" stroke="#065f46" strokeWidth="1.2" />
        </g>
      )}

      {mood === 'encouraging' && (
        <g transform="translate(97, 21)">
          <circle cx="6" cy="6" r="5" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.4" />
          <path d="M4 11 L8 11" stroke="#ca8a04" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

export function MascotAvatar({
  species = 'red-panda',
  mood = 'idle',
  accessory = 'none',
  size = 'md',
  className = '',
}: MascotAvatarProps) {
  const uid = useId().replace(/:/g, '');
  const [failedSpecies, setFailedSpecies] = useState<MascotSpeciesId | null>(null);
  const furGradId = `mq-fur-${species}-${uid}`;
  const bellyGradId = `mq-belly-${species}-${uid}`;
  const pal = SPECIES_PALETTES[species];
  const darkEyeMask = species === 'giant-panda' || species === 'raccoon';

  const animClass =
    mood === 'excited' || mood === 'celebrate'
      ? 'animate-panda-hop'
      : mood === 'encouraging'
        ? 'animate-panda-wiggle'
        : 'animate-panda-float';

  const use3D = AVAILABLE_3D_MASCOTS.has(species) && failedSpecies !== species;

  if (use3D) {
    const a = MASCOT_ANCHORS[species] ?? DEFAULT_ANCHOR;
    return (
      <div
        role="img"
        aria-label={SPECIES_ARIA[species]}
        className={`relative shrink-0 select-none ${SIZE_CLASSES[size]} ${animClass} ${className}`}
      >
        {accessory === 'star-cape' && (
          <svg
            viewBox="0 0 120 120"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 h-full w-full"
          >
            <path
              d={`M ${a.cx - 22} ${a.neckY + 2} L ${a.cx - 42} 111 Q ${a.cx} 118 ${a.cx + 42} 111 L ${a.cx + 22} ${a.neckY + 2} Z`}
              fill="#312e81"
              stroke="#1e1b4b"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle cx={a.cx - 27} cy="99" r="1.8" fill="#fde047" />
            <circle cx={a.cx + 27} cy="98" r="1.8" fill="#fde047" />
            <circle cx={a.cx - 19} cy="89" r="1.3" fill="#fef08a" />
            <circle cx={a.cx + 19} cy="90" r="1.3" fill="#fef08a" />
          </svg>
        )}

        <img
          src={`${import.meta.env.BASE_URL}assets/mascots/${species}.webp`}
          alt=""
          draggable={false}
          onError={() => setFailedSpecies(species)}
          className="relative z-10 h-full w-full object-contain drop-shadow-[0_4px_6px_rgba(15,23,42,0.22)]"
        />

        {(accessory !== 'none' || mood !== 'idle') && (
          <Mascot3DAccessoriesOverlay
            species={species}
            accessory={accessory}
            mood={mood}
            uid={uid}
          />
        )}
      </div>
    );
  }

  const glassesStroke = species === 'giant-panda' || species === 'wolf' ? '#334155' : '#451a03';

  return (
    <svg
      viewBox="0 0 120 120"
      role="img"
      aria-label={SPECIES_ARIA[species]}
      className={`${SIZE_CLASSES[size]} ${animClass} shrink-0 select-none ${className}`}
    >
      <defs>
        <linearGradient id={furGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={pal.furStops[0]} />
          <stop offset="65%" stopColor={pal.furStops[1]} />
          <stop offset="100%" stopColor={pal.furStops[2]} />
        </linearGradient>
        <linearGradient id={bellyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={pal.bellyStops[0]} />
          <stop offset="100%" stopColor={pal.bellyStops[1]} />
        </linearGradient>
      </defs>

      {/* Cape étoilée (couche arrière) */}
      {accessory === 'star-cape' && (
        <g>
          <path
            d="M36 78 L16 110 Q58 117 100 110 L80 78 Z"
            fill="#312e81"
            stroke="#1e1b4b"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="29" cy="100" r="1.8" fill="#fde047" />
          <circle cx="88" cy="99" r="1.8" fill="#fde047" />
          <circle cx="38" cy="90" r="1.3" fill="#fef08a" />
          <circle cx="79" cy="91" r="1.3" fill="#fef08a" />
        </g>
      )}

      {/* Ailes arrière du petit dragon */}
      {species === 'dragon' && (
        <g>
          <path
            d="M36 82 C16 68, 12 86, 28 95 Z"
            fill="#fef08a"
            stroke="#115e59"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M80 82 C100 68, 104 86, 88 95 Z"
            fill="#fef08a"
            stroke="#115e59"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Queue spécifique à l'espèce */}
      {species === 'red-panda' && (
        <g transform="translate(0, 2)">
          <path
            d="M82 92 C104 92, 114 73, 106 58 C100 47, 88 53, 86 67 C85 75, 81 83, 76 88 Z"
            fill="#ea580c"
            stroke="#7c2d12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M90 83 Q98 83 102 77" stroke="#7c2d12" strokeWidth="4.2" strokeLinecap="round" fill="none" />
          <path d="M92 71 Q102 72 106 66" stroke="#7c2d12" strokeWidth="4" strokeLinecap="round" fill="none" />
          <circle cx="104" cy="59" r="5" fill="#fff7ed" />
        </g>
      )}

      {species === 'kitten' && (
        <path
          d="M80 96 C96 96, 104 82, 98 69 C95 63, 89 65, 91 71 C94 79, 89 88, 79 89 Z"
          fill="#fbbf24"
          stroke="#78350f"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}

      {species === 'giant-panda' && (
        <circle cx="84" cy="96" r="6" fill="#1e293b" />
      )}

      {species === 'wolf' && (
        <g>
          <path
            d="M81 93 C102 92, 111 74, 104 60 C98 51, 88 58, 86 70 C84 79, 80 86, 76 90 Z"
            fill="#64748b"
            stroke="#1e293b"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="102" cy="61" r="5" fill="#f1f5f9" />
        </g>
      )}

      {species === 'arctic-fox' && (
        <path
          d="M80 94 C105 94, 115 72, 105 56 C98 46, 85 55, 84 69 C83 78, 79 86, 75 90 Z"
          fill="#ffffff"
          stroke="#334155"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
      )}

      {species === 'raccoon' && (
        <g>
          <path
            d="M82 93 C104 93, 114 73, 105 58 C99 48, 88 54, 86 68 C85 76, 81 84, 76 89 Z"
            fill="#9ca3af"
            stroke="#1f2937"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M89 84 Q98 84 102 78" stroke="#1f2937" strokeWidth="4.2" strokeLinecap="round" fill="none" />
          <path d="M92 71 Q101 72 105 66" stroke="#1f2937" strokeWidth="4" strokeLinecap="round" fill="none" />
          <circle cx="103" cy="60" r="4.5" fill="#374151" />
        </g>
      )}

      {species === 'dragon' && (
        <g>
          <path
            d="M81 95 C99 95, 108 82, 104 68 C101 66, 97 68, 97 74 C96 82, 89 88, 78 89 Z"
            fill="#14b8a6"
            stroke="#115e59"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M104 63 L106 67 L110 68 L106 70 L105 74 L103 70 L99 69 L103 67 Z"
            fill="#fde047"
            stroke="#a16207"
            strokeWidth="1"
          />
        </g>
      )}

      {/* Corps arrondi */}
      <ellipse
        cx="58"
        cy="93"
        rx="26"
        ry="19"
        fill={`url(#${furGradId})`}
        stroke={pal.stroke}
        strokeWidth="2.2"
      />
      <ellipse cx="58" cy="95" rx="15" ry="12" fill={`url(#${bellyGradId})`} />

      {/* Détails du corps par espèce */}
      {species === 'owl' && (
        <g stroke="#b45309" strokeWidth="1.6" fill="none" strokeLinecap="round">
          <path d="M49 91 Q53 94 57 91" />
          <path d="M59 91 Q63 94 67 91" />
          <path d="M54 98 Q58 101 62 98" />
          {/* Ailes repliées */}
          <path
            d="M34 83 C26 91, 29 103, 39 102 C41 96, 40 88, 34 83 Z"
            fill="#5b21b6"
            stroke="#3b0764"
            strokeWidth="2"
          />
          <path
            d="M82 83 C90 91, 87 103, 77 102 C75 96, 76 88, 82 83 Z"
            fill="#5b21b6"
            stroke="#3b0764"
            strokeWidth="2"
          />
        </g>
      )}

      {species === 'dragon' && (
        <g stroke="#d97706" strokeWidth="1.5" fill="none">
          <line x1="47" y1="90" x2="69" y2="90" />
          <line x1="46" y1="97" x2="70" y2="97" />
        </g>
      )}

      {species === 'giant-panda' && (
        <path
          d="M36 84 Q58 92 80 84 Q78 78 70 77 L46 77 Q38 78 36 84 Z"
          fill="#1e293b"
        />
      )}

      {/* Petites pattes avant */}
      {species === 'owl' ? (
        <g fill={pal.pawFill} stroke="#92400e" strokeWidth="1.5">
          <ellipse cx="45" cy="108" rx="6" ry="3.5" />
          <ellipse cx="71" cy="108" rx="6" ry="3.5" />
        </g>
      ) : (
        <g>
          <ellipse cx="42" cy="98" rx="7" ry="5.5" fill={pal.pawFill} stroke={pal.stroke} strokeWidth="1.5" />
          <ellipse cx="74" cy="98" rx="7" ry="5.5" fill={pal.pawFill} stroke={pal.stroke} strokeWidth="1.5" />
        </g>
      )}

      {/* Oreilles / Aigrettes / Cornes selon l'espèce */}
      {species === 'giant-panda' ? (
        <g>
          <circle cx="31" cy="36" r="10.5" fill="#1e293b" />
          <circle cx="85" cy="36" r="10.5" fill="#1e293b" />
        </g>
      ) : species === 'owl' ? (
        <g>
          <path d="M30 40 L24 23 L42 32 Z" fill={pal.earOuter} stroke={pal.stroke} strokeWidth="2" strokeLinejoin="round" />
          <path d="M86 40 L92 23 L74 32 Z" fill={pal.earOuter} stroke={pal.stroke} strokeWidth="2" strokeLinejoin="round" />
        </g>
      ) : species === 'dragon' ? (
        <g>
          {/* Oreilles draconiques */}
          <path d="M29 47 C18 37, 23 30, 38 35 Z" fill={pal.earOuter} stroke={pal.stroke} strokeWidth="2" strokeLinejoin="round" />
          <path d="M87 47 C98 37, 93 30, 78 35 Z" fill={pal.earOuter} stroke={pal.stroke} strokeWidth="2" strokeLinejoin="round" />
          {/* Cornes dorées */}
          <path d="M38 34 C34 21, 41 16, 46 30 Z" fill="#facc15" stroke="#a16207" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M78 34 C82 21, 75 16, 70 30 Z" fill="#facc15" stroke="#a16207" strokeWidth="1.8" strokeLinejoin="round" />
        </g>
      ) : species === 'kitten' || species === 'wolf' || species === 'arctic-fox' ? (
        <g>
          <path
            d="M27 48 L27 20 L48 31 Z"
            fill={pal.earOuter}
            stroke={pal.stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M31 44 L31 27 L44 34 Z" fill={pal.earInner} />
          <path
            d="M89 48 L89 20 L68 31 Z"
            fill={pal.earOuter}
            stroke={pal.stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M85 44 L85 27 L72 34 Z" fill={pal.earInner} />
        </g>
      ) : (
        <g>
          <path
            d="M27 46 C20 26, 31 18, 45 29 Z"
            fill={pal.earOuter}
            stroke={pal.stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M30 42 C26 30, 32 25, 41 32 Z" fill={pal.earInner} />
          <path
            d="M89 46 C96 26, 85 18, 71 29 Z"
            fill={pal.earOuter}
            stroke={pal.stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M86 42 C90 30, 84 25, 75 32 Z" fill={pal.earInner} />
        </g>
      )}

      {/* Tête ronde */}
      <ellipse
        cx="58"
        cy="58"
        rx="33"
        ry="27"
        fill={`url(#${furGradId})`}
        stroke={pal.stroke}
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

      {/* Motifs faciaux propres à chaque espèce */}
      {species === 'red-panda' && (
        <>
          <ellipse cx="44" cy="45" rx="5.5" ry="3.2" fill="#fff7ed" transform="rotate(-12 44 45)" />
          <ellipse cx="72" cy="45" rx="5.5" ry="3.2" fill="#fff7ed" transform="rotate(12 72 45)" />
          <ellipse cx="37" cy="64" rx="10" ry="7.5" fill="#fff7ed" />
          <ellipse cx="79" cy="64" rx="10" ry="7.5" fill="#fff7ed" />
          <path d="M40 66 Q45 73 50 72" stroke="#9a3412" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d="M76 66 Q71 73 66 72" stroke="#9a3412" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </>
      )}

      {species === 'kitten' && (
        <>
          {/* Rayures tigrées front + moustaches */}
          <path d="M58 32 L58 39" stroke="#d97706" strokeWidth="3" strokeLinecap="round" />
          <path d="M50 34 L52 40" stroke="#d97706" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M66 34 L64 40" stroke="#d97706" strokeWidth="2.6" strokeLinecap="round" />
          <g stroke="#78350f" strokeWidth="1.4" strokeLinecap="round">
            <line x1="28" y1="60" x2="38" y2="62" />
            <line x1="28" y1="65" x2="38" y2="65" />
            <line x1="88" y1="60" x2="78" y2="62" />
            <line x1="88" y1="65" x2="78" y2="65" />
          </g>
        </>
      )}

      {species === 'giant-panda' && (
        <>
          <ellipse cx="43" cy="56" rx="9" ry="7.5" fill="#1e293b" transform="rotate(-14 43 56)" />
          <ellipse cx="73" cy="56" rx="9" ry="7.5" fill="#1e293b" transform="rotate(14 73 56)" />
        </>
      )}

      {species === 'wolf' && (
        <>
          <ellipse cx="42" cy="64" rx="11" ry="8" fill="#f1f5f9" />
          <ellipse cx="74" cy="64" rx="11" ry="8" fill="#f1f5f9" />
          {/* Petite étoile frontale du loup des étoiles */}
          <path d="M58 37 L59.4 40.5 L63 42 L59.4 43.5 L58 47 L56.6 43.5 L53 42 L56.6 40.5 Z" fill="#fde047" />
        </>
      )}

      {species === 'arctic-fox' && (
        <>
          <ellipse cx="44" cy="46" rx="5" ry="2.6" fill="#bae6fd" transform="rotate(-10 44 46)" />
          <ellipse cx="72" cy="46" rx="5" ry="2.6" fill="#bae6fd" transform="rotate(10 72 46)" />
        </>
      )}

      {species === 'owl' && (
        <>
          <circle cx="44" cy="56" r="10.5" fill="#f5f3ff" stroke="#5b21b6" strokeWidth="1.5" />
          <circle cx="72" cy="56" r="10.5" fill="#f5f3ff" stroke="#5b21b6" strokeWidth="1.5" />
        </>
      )}

      {species === 'raccoon' && (
        <>
          <path
            d="M30 53 C36 45, 52 47, 55 57 C57 62, 50 66, 42 64 C33 63, 27 59, 30 53 Z"
            fill="#1f2937"
          />
          <path
            d="M86 53 C80 45, 64 47, 61 57 C59 62, 66 66, 74 64 C83 63, 89 59, 86 53 Z"
            fill="#1f2937"
          />
          <ellipse cx="44" cy="44" rx="5" ry="2.6" fill="#f3f4f6" transform="rotate(-12 44 44)" />
          <ellipse cx="72" cy="44" rx="5" ry="2.6" fill="#f3f4f6" transform="rotate(12 72 44)" />
        </>
      )}

      {species === 'dragon' && (
        <>
          <circle cx="58" cy="39" r="2.6" fill="#fde047" />
          <circle cx="49" cy="42" r="1.8" fill="#fef08a" />
          <circle cx="67" cy="42" r="1.8" fill="#fef08a" />
        </>
      )}

      {/* Museau clair */}
      {species !== 'owl' && (
        <ellipse cx="58" cy="66" rx="12" ry="9.5" fill={pal.muzzleFill} />
      )}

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
        <g
          stroke={darkEyeMask ? '#ffffff' : '#29170d'}
          strokeWidth="2.8"
          strokeLinecap="round"
          fill="none"
        >
          <path d="M39 56 Q44 50 49 56" />
          <path d="M67 56 Q72 50 77 56" />
        </g>
      ) : mood === 'excited' ? (
        <g>
          <circle cx="44" cy="55" r="4.5" fill="#0f172a" stroke={darkEyeMask ? '#e2e8f0' : 'none'} strokeWidth="1.2" />
          <circle cx="72" cy="55" r="4.5" fill="#0f172a" stroke={darkEyeMask ? '#e2e8f0' : 'none'} strokeWidth="1.2" />
          <circle cx="42.6" cy="53.4" r="1.7" fill="#ffffff" />
          <circle cx="70.6" cy="53.4" r="1.7" fill="#ffffff" />
          <circle cx="45.6" cy="56.5" r="0.9" fill="#ffffff" />
          <circle cx="73.6" cy="56.5" r="0.9" fill="#ffffff" />
        </g>
      ) : mood === 'encouraging' ? (
        <g>
          <circle cx="44" cy="56" r="4" fill="#0f172a" stroke={darkEyeMask ? '#e2e8f0' : 'none'} strokeWidth="1.1" />
          <circle cx="72" cy="56" r="4" fill="#0f172a" stroke={darkEyeMask ? '#e2e8f0' : 'none'} strokeWidth="1.1" />
          <circle cx="42.8" cy="54.6" r="1.4" fill="#ffffff" />
          <circle cx="70.8" cy="54.6" r="1.4" fill="#ffffff" />
        </g>
      ) : (
        <g>
          <circle cx="44" cy="55" r="4.1" fill="#0f172a" stroke={darkEyeMask ? '#e2e8f0' : 'none'} strokeWidth="1.1" />
          <circle cx="72" cy="55" r="4.1" fill="#0f172a" stroke={darkEyeMask ? '#e2e8f0' : 'none'} strokeWidth="1.1" />
          <circle cx="42.7" cy="53.6" r="1.5" fill="#ffffff" />
          <circle cx="70.7" cy="53.6" r="1.5" fill="#ffffff" />
        </g>
      )}

      {/* Petit nez ou bec & bouche */}
      {species === 'owl' ? (
        <path
          d="M54 60 L62 60 L58 67 Z"
          fill="#f59e0b"
          stroke="#92400e"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      ) : (
        <>
          <ellipse cx="58" cy="61.5" rx="3.8" ry="2.6" fill={pal.noseFill} />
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
        </>
      )}

      {/* === ACCESSOIRES (15 options, compatibles toutes espèces) === */}

      {/* Lunettes rondes */}
      {accessory === 'glasses' && (
        <g stroke={glassesStroke} strokeWidth="2.1" fill="rgba(255,255,255,0.22)">
          <circle cx="44" cy="55" r="8.2" />
          <circle cx="72" cy="55" r="8.2" />
          <path d="M52.2 55 Q58 53 63.8 55" fill="none" />
        </g>
      )}

      {/* Lunettes de soleil */}
      {accessory === 'sunglasses' && (
        <g>
          <rect x="33" y="49" width="21" height="13" rx="5" fill="#0f172a" stroke="#1e293b" strokeWidth="1.8" />
          <rect x="62" y="49" width="21" height="13" rx="5" fill="#0f172a" stroke="#1e293b" strokeWidth="1.8" />
          <path d="M54 53 Q58 51.5 62 53" stroke="#1e293b" strokeWidth="2.2" fill="none" />
          <line x1="37" y1="53" x2="43" y2="59" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
          <line x1="66" y1="53" x2="72" y2="59" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
        </g>
      )}

      {/* Écharpe cosy */}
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

      {/* Nœud papillon */}
      {accessory === 'bowtie' && (
        <g transform="translate(58, 82)">
          <path d="M0 0 L-11 -6 L-10 6 Z" fill="#e11d48" stroke="#881337" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M0 0 L11 -6 L10 6 Z" fill="#e11d48" stroke="#881337" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="0" cy="0" r="3" fill="#fda4af" stroke="#881337" strokeWidth="1.5" />
        </g>
      )}

      {/* Agrafe de cape étoilée */}
      {accessory === 'star-cape' && (
        <g>
          <path
            d="M37 79 Q58 86 79 79"
            fill="none"
            stroke="#4338ca"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M58 76 L59.8 80 L64 81.5 L59.8 83 L58 87 L56.2 83 L52 81.5 L56.2 80 Z"
            fill="#facc15"
            stroke="#a16207"
            strokeWidth="1.1"
          />
        </g>
      )}

      {/* Petit nœud rose */}
      {accessory === 'bow' && (
        <g transform="translate(77, 29) rotate(18)">
          <path d="M0 0 L-10 -6 L-9 6 Z" fill="#f472b6" stroke="#9d174d" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M0 0 L10 -6 L9 6 Z" fill="#f472b6" stroke="#9d174d" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="0" cy="0" r="3" fill="#fbcfe8" stroke="#9d174d" strokeWidth="1.5" />
        </g>
      )}

      {/* Fleur sur l'oreille */}
      {accessory === 'flower' && (
        <g transform="translate(80, 32)">
          <circle cx="0" cy="-5" r="3.6" fill="#f472b6" stroke="#9d174d" strokeWidth="1.1" />
          <circle cx="4.8" cy="-1.5" r="3.6" fill="#f472b6" stroke="#9d174d" strokeWidth="1.1" />
          <circle cx="3" cy="4.2" r="3.6" fill="#f472b6" stroke="#9d174d" strokeWidth="1.1" />
          <circle cx="-3" cy="4.2" r="3.6" fill="#f472b6" stroke="#9d174d" strokeWidth="1.1" />
          <circle cx="-4.8" cy="-1.5" r="3.6" fill="#f472b6" stroke="#9d174d" strokeWidth="1.1" />
          <circle cx="0" cy="0" r="3" fill="#fde047" stroke="#ca8a04" strokeWidth="1.1" />
        </g>
      )}

      {/* Béret d'artiste */}
      {accessory === 'beret' && (
        <g transform="translate(56, 28) rotate(-8)">
          <ellipse cx="0" cy="0" rx="20" ry="7.5" fill="#db2777" stroke="#831843" strokeWidth="1.9" />
          <path d="M-2 -7 Q0 -11 2 -7" stroke="#831843" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>
      )}

      {/* Bonnet cosy */}
      {accessory === 'beanie' && (
        <g>
          <path
            d="M35 35 C37 16, 79 16, 81 35 Z"
            fill="#f43f5e"
            stroke="#881337"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <rect x="33" y="31" width="50" height="7.5" rx="3.5" fill="#fda4af" stroke="#881337" strokeWidth="1.7" />
          <circle cx="58" cy="15" r="5" fill="#fff1f2" stroke="#881337" strokeWidth="1.5" />
        </g>
      )}

      {/* Couronne de fleurs */}
      {accessory === 'flower-crown' && (
        <g>
          <path d="M32 36 Q58 29 84 36" fill="none" stroke="#16a34a" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="38" cy="34" r="4.3" fill="#fb7185" stroke="#9f1239" strokeWidth="1.2" />
          <circle cx="38" cy="34" r="1.6" fill="#fef08a" />
          <circle cx="58" cy="31" r="4.8" fill="#facc15" stroke="#a16207" strokeWidth="1.2" />
          <circle cx="58" cy="31" r="1.8" fill="#ffffff" />
          <circle cx="78" cy="34" r="4.3" fill="#c084fc" stroke="#6b21a8" strokeWidth="1.2" />
          <circle cx="78" cy="34" r="1.6" fill="#fef08a" />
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

      {/* Micro de chant argenté avec note de musique */}
      {accessory === 'singing-mic' && (
        <g>
          {/* Manche du micro vers la patte droite */}
          <path
            d="M67 74 L82 95"
            stroke="#334155"
            strokeWidth="5.2"
            strokeLinecap="round"
          />
          <path
            d="M67 74 L82 95"
            stroke="#94a3b8"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Tête grillagée argentée */}
          <circle cx="65" cy="71" r="6.2" fill="#e2e8f0" stroke="#475569" strokeWidth="1.8" />
          <line x1="60" y1="71" x2="70" y2="71" stroke="#64748b" strokeWidth="1.2" />
          <line x1="65" y1="66" x2="65" y2="76" stroke="#64748b" strokeWidth="1.2" />
          {/* Petite note de musique discrète */}
          <g transform="translate(88, 63)" fill="#ec4899" stroke="#9d174d" strokeWidth="0.9">
            <circle cx="0" cy="7" r="2.2" />
            <path d="M2 7 L2 -1 L7 -3 L7 5" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="5" cy="5.2" r="2" />
          </g>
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
