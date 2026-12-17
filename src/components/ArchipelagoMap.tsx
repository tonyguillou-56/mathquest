import { Lock } from 'lucide-react';
import type { IslandStatus } from '../core/adventure';
import type { IslandId, MascotAccessoryId, MascotSpeciesId } from '../core/types';
import { MascotAvatar } from './MascotAvatar';

interface ArchipelagoMapProps {
  statuses: IslandStatus[];
  selectedIslandId: IslandId;
  activeCompanionIslandId: IslandId;
  mascotName: string;
  equippedSpecies: MascotSpeciesId;
  equippedAccessory: MascotAccessoryId;
  onSelectIsland: (islandId: IslandId) => void;
}

interface PointPct {
  xPct: number;
  yPct: number;
}

const LANDSCAPE_POS: Record<IslandId, PointPct> = {
  'island-1': { xPct: 14, yPct: 49 },
  'island-2n': { xPct: 37.5, yPct: 26 },
  'island-2s': { xPct: 37.5, yPct: 71 },
  'island-3n': { xPct: 62.5, yPct: 26 },
  'island-3s': { xPct: 62.5, yPct: 71 },
  'island-6': { xPct: 86, yPct: 49 },
};

const PORTRAIT_POS: Record<IslandId, PointPct> = {
  'island-1': { xPct: 50, yPct: 14 },
  'island-2n': { xPct: 27, yPct: 36 },
  'island-2s': { xPct: 73, yPct: 36 },
  'island-3n': { xPct: 27, yPct: 61 },
  'island-3s': { xPct: 73, yPct: 61 },
  'island-6': { xPct: 50, yPct: 84 },
};

// Position exacte de la lanterne du phare sur chaque illustration d'île 560x420 (en %)
const LIGHTHOUSE_ANCHORS: Record<IslandId, { xPct: number; yPct: number; dir: 'right' | 'left' }> = {
  'island-1': { xPct: 82, yPct: 44, dir: 'right' },
  'island-2n': { xPct: 35, yPct: 24, dir: 'left' },
  'island-2s': { xPct: 78, yPct: 35, dir: 'right' },
  'island-3n': { xPct: 77, yPct: 35, dir: 'right' },
  'island-3s': { xPct: 84, yPct: 38, dir: 'right' },
  'island-6': { xPct: 72, yPct: 56, dir: 'right' },
};

// Positions des phares sur les visuels 3D

const ROUTE_CURVES_LANDSCAPE: Array<{
  from: IslandId;
  to: IslandId;
  d: string;
  color: string;
}> = [
  {
    from: 'island-1',
    to: 'island-2n',
    d: 'M 140 275 C 215 200, 280 155, 375 146',
    color: '#0284c7',
  },
  {
    from: 'island-1',
    to: 'island-2s',
    d: 'M 140 275 C 215 350, 280 392, 375 399',
    color: '#d97706',
  },
  {
    from: 'island-2n',
    to: 'island-3n',
    d: 'M 375 146 C 455 112, 545 112, 625 146',
    color: '#0284c7',
  },
  {
    from: 'island-2s',
    to: 'island-3s',
    d: 'M 375 399 C 455 433, 545 433, 625 399',
    color: '#d97706',
  },
  {
    from: 'island-3n',
    to: 'island-6',
    d: 'M 625 146 C 720 155, 785 200, 860 275',
    color: '#7c3aed',
  },
  {
    from: 'island-3s',
    to: 'island-6',
    d: 'M 625 399 C 720 392, 785 350, 860 275',
    color: '#7c3aed',
  },
];

const ROUTE_CURVES_PORTRAIT: Array<{
  from: IslandId;
  to: IslandId;
  d: string;
  color: string;
}> = [
  {
    from: 'island-1',
    to: 'island-2n',
    d: 'M 210 90 C 165 125, 130 165, 113 230',
    color: '#0284c7',
  },
  {
    from: 'island-1',
    to: 'island-2s',
    d: 'M 210 90 C 255 125, 290 165, 307 230',
    color: '#d97706',
  },
  {
    from: 'island-2n',
    to: 'island-3n',
    d: 'M 113 230 C 86 290, 86 330, 113 390',
    color: '#0284c7',
  },
  {
    from: 'island-2s',
    to: 'island-3s',
    d: 'M 307 230 C 334 290, 334 330, 307 390',
    color: '#d97706',
  },
  {
    from: 'island-3n',
    to: 'island-6',
    d: 'M 113 390 C 130 455, 165 495, 210 538',
    color: '#7c3aed',
  },
  {
    from: 'island-3s',
    to: 'island-6',
    d: 'M 307 390 C 290 455, 255 495, 210 538',
    color: '#7c3aed',
  },
];

const NIGHT_STARS: Array<[number, number, number]> = [
  [85, 58, 2.1],
  [210, 44, 1.5],
  [485, 52, 2.2],
  [765, 42, 1.6],
  [925, 76, 2],
  [120, 488, 1.7],
  [290, 515, 2.1],
  [520, 505, 1.6],
  [795, 512, 2],
  [930, 468, 1.5],
  [500, 282, 1.8],
];

function shortMissingLabel(status: IslandStatus): string {
  const match = status.missingReasons[0]?.match(/Encore (\d+)/);
  if (match) {
    return `Encore ${match[1]} ⭐`;
  }
  if (status.island.id === 'island-2n' || status.island.id === 'island-2s') {
    return '8 ⭐ Île 1';
  }
  return 'Verrouillée';
}

function IslandNode({
  status,
  pos,
  isSelected,
  isCompanionHere,
  mascotName,
  equippedSpecies,
  equippedAccessory,
  sizeClass,
  assetBase,
  onSelectIsland,
}: {
  status: IslandStatus;
  pos: PointPct;
  isSelected: boolean;
  isCompanionHere: boolean;
  mascotName: string;
  equippedSpecies: MascotSpeciesId;
  equippedAccessory: MascotAccessoryId;
  sizeClass: string;
  assetBase: string;
  onSelectIsland: (islandId: IslandId) => void;
}) {
  const { island } = status;
  const lighthousePos = LIGHTHOUSE_ANCHORS[island.id];

  return (
    <div
      className={`absolute -translate-x-1/2 -translate-y-1/2 ${isSelected ? 'z-20' : 'z-10'}`}
      style={{ left: `${pos.xPct}%`, top: `${pos.yPct}%` }}
    >
      {/* Pion Compagnon actif flottant */}
      {isCompanionHere && (
        <div className="pointer-events-none absolute -top-7 left-1/2 z-30 -translate-x-1/2 sm:-top-8">
          <div className="animate-panda-float flex items-center gap-1 rounded-full border-2 border-[var(--mq-accent)] bg-white/95 px-2 py-0.5 shadow-lg dark:bg-slate-900/95">
            <div className="h-6 w-6 shrink-0 sm:h-7 sm:w-7">
              <MascotAvatar
                species={equippedSpecies}
                accessory={equippedAccessory}
                mood="happy"
                size="sm"
                className="!h-full !w-full"
              />
            </div>
            <span className="max-w-20 truncate text-[10px] font-extrabold text-slate-800 dark:text-slate-100">
              {mascotName}
            </span>
          </div>
          <div className="mx-auto -mt-1 h-2 w-2 rotate-45 border-r-2 border-b-2 border-[var(--mq-accent)] bg-white dark:bg-slate-900" />
        </div>
      )}

      <button
        type="button"
        onClick={() => onSelectIsland(island.id)}
        title={`${island.name} — ${island.mathSubtitle}`}
        aria-label={`${island.name} — ${island.mathSubtitle} (${status.starsEarned} sur ${status.maxStars} étoiles)${status.isAccessible ? '' : ' — verrouillée'}`}
        className={`group relative flex flex-col items-center rounded-2xl focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 ${sizeClass}`}
      >
        {/* Halo doré de sélection */}
        {isSelected && (
          <div
            aria-hidden="true"
            className="animate-lighthouse-pulse pointer-events-none absolute inset-x-2 bottom-5 top-2 rounded-full bg-amber-300/35 blur-md dark:bg-amber-400/25"
          />
        )}

        {/* Visuel 3D diorama de l'île */}
        <div className="relative w-full transition-transform duration-200 group-hover:scale-105">
          <img
            src={`${assetBase}assets/islands/${island.id}.webp`}
            alt={island.name}
            draggable={false}
            className={`aspect-[4/3] w-full object-contain transition duration-300 ${
              status.isAccessible
                ? 'drop-shadow-[0_10px_12px_rgba(12,74,110,0.42)]'
                : 'opacity-78 brightness-90 grayscale-[75%] drop-shadow-[0_8px_10px_rgba(15,23,42,0.35)]'
            }`}
          />

          {/* Effets dynamiques Phare sur île accessible */}
          {status.isAccessible && status.lighthouseLit && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${lighthousePos.xPct}%`, top: `${lighthousePos.yPct}%` }}
            >
              <span className="animate-lighthouse-pulse block h-6 w-6 rounded-full bg-amber-300/75 blur-[3px]" />
              <div
                className="animate-beam-sweep absolute top-1/2 h-4 w-12 -translate-y-1/2 rounded-r-full bg-gradient-to-r from-amber-200/90 via-yellow-200/45 to-transparent blur-[1px]"
                style={{
                  left: lighthousePos.dir === 'right' ? '50%' : undefined,
                  right: lighthousePos.dir === 'left' ? '50%' : undefined,
                  transform: lighthousePos.dir === 'left' ? 'scaleX(-1)' : undefined,
                }}
              />
            </div>
          )}

          {status.isAccessible && !status.lighthouseLit && status.lighthouseUnlocked && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${lighthousePos.xPct}%`, top: `${lighthousePos.yPct}%` }}
            >
              <span className="animate-lighthouse-pulse block h-5 w-5 rounded-full bg-sky-300/80 ring-2 ring-white/80 blur-[1px]" />
            </div>
          )}

          {/* Pastille Coffre (75 %) */}
          {status.isAccessible && (status.chestEligible || status.chestOpened) && (
            <span
              title={status.chestOpened ? 'Coffre ouvert' : 'Coffre prêt à ouvrir !'}
              className={`absolute left-1 top-1 flex h-6 items-center gap-0.5 rounded-full px-1.5 text-[10px] font-extrabold shadow-sm ${
                status.chestOpened
                  ? 'border border-emerald-400 bg-emerald-500/95 text-white'
                  : 'animate-chest-float border border-amber-300 bg-amber-400 text-slate-950'
              }`}
            >
              <span aria-hidden="true">{status.chestOpened ? '✨' : '🧰'}</span>
            </span>
          )}

          {/* Voile brume & cadenas sur île verrouillée */}
          {!status.isAccessible && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <div className="rounded-full bg-white/45 p-3 blur-sm dark:bg-slate-900/40" />
              <div className="absolute flex h-8 w-8 items-center justify-center rounded-full border border-white/50 bg-slate-900/85 text-amber-300 shadow-md">
                <Lock className="h-4 w-4" />
              </div>
            </div>
          )}
        </div>

        {/* Étiquette glassmorphism sous l'île */}
        <div
          className={`-mt-2 flex flex-col items-center rounded-xl px-2.5 py-1 text-center backdrop-blur-xs transition ${
            isSelected
              ? 'border-2 border-amber-400 bg-slate-900/92 text-white shadow-md'
              : 'border border-white/25 bg-slate-900/80 text-white shadow-xs group-hover:bg-slate-900/90'
          }`}
        >
          <span className="whitespace-nowrap text-[11px] font-extrabold leading-tight">
            {island.code} • {island.shortName}
          </span>
          <span
            className={`whitespace-nowrap text-[10px] font-bold leading-tight ${
              status.isAccessible ? 'text-amber-300' : 'text-slate-300'
            }`}
          >
            {status.isAccessible
              ? `${status.starsEarned}/${status.maxStars} ⭐${
                  status.lighthouseLit ? ' • 🔦' : ''
                }${status.isRevisionAccess ? ' • Révision' : ''}`
              : shortMissingLabel(status)}
          </span>
        </div>
      </button>
    </div>
  );
}

export function ArchipelagoMap({
  statuses,
  selectedIslandId,
  activeCompanionIslandId,
  mascotName,
  equippedSpecies,
  equippedAccessory,
  onSelectIsland,
}: ArchipelagoMapProps) {
  const assetBase = import.meta.env.BASE_URL;
  const byId = new Map(statuses.map((s) => [s.island.id, s]));
  const activeEdges = ROUTE_CURVES_LANDSCAPE.filter((edge) => {
    const from = byId.get(edge.from);
    const to = byId.get(edge.to);
    return Boolean(from?.isAccessible && to?.isAccessible);
  });
  const sailboatEdge = activeEdges[activeEdges.length - 1];

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white/90 p-2.5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
      {/* Version Paysage Tablette / Bureau */}
      <div className="relative hidden aspect-[16/9] w-full overflow-hidden rounded-2xl sm:block">
        <img
          src={`${assetBase}assets/islands/ocean-day.webp`}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="h-full w-full object-cover transition duration-500 dark:brightness-[0.42] dark:contrast-110 dark:saturate-125 dark:hue-rotate-[12deg]"
        />

        {/* Calque SVG routes courbes, boussole & étoiles de nuit */}
        <svg
          viewBox="0 0 1000 562"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          {/* Étoiles visibles en mode sombre uniquement */}
          <g className="hidden dark:block">
            {NIGHT_STARS.map(([x, y, r], i) => (
              <circle
                key={`${x}-${y}-${i}`}
                cx={x}
                cy={y}
                r={r}
                fill="#fef08a"
                opacity={i % 2 === 0 ? 0.85 : 0.55}
              />
            ))}
          </g>

          {/* Nuages légers dérivant doucement en arrière-plan */}
          <g className="dark:opacity-20" opacity="0.62">
            <g className="animate-cloud-drift" transform="translate(145, 76)">
              <ellipse cx="0" cy="4" rx="26" ry="10" fill="#ffffff" />
              <circle cx="-10" cy="0" r="10" fill="#ffffff" />
              <circle cx="5" cy="-3" r="12" fill="#ffffff" />
            </g>
            <g className="animate-cloud-drift-slow" transform="translate(525, 195)">
              <ellipse cx="0" cy="4" rx="24" ry="9" fill="#ffffff" />
              <circle cx="-8" cy="0" r="9" fill="#ffffff" />
              <circle cx="6" cy="-2" r="11" fill="#ffffff" />
            </g>
            <g className="animate-cloud-drift" transform="translate(815, 118)">
              <ellipse cx="0" cy="4" rx="28" ry="10" fill="#ffffff" />
              <circle cx="-10" cy="0" r="10" fill="#ffffff" />
              <circle cx="7" cy="-3" r="13" fill="#ffffff" />
            </g>
          </g>

          {/* Rose des vents discrète bas gauche */}
          <g transform="translate(56, 504)" opacity="0.65">
            <circle
              cx="0"
              cy="0"
              r="20"
              fill="rgba(255,255,255,0.16)"
              stroke="#ffffff"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            <polygon
              points="0,-17 3.5,-3.5 17,0 3.5,3.5 0,17 -3.5,3.5 -17,0 -3.5,-3.5"
              fill="#ffffff"
              opacity="0.85"
            />
            <polygon points="0,-17 3.5,-3.5 0,0" fill="#fbbf24" />
            <text
              x="0"
              y="-23"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="11"
              fontWeight="800"
            >
              N
            </text>
          </g>

          {/* Labels des deux voies */}
          <g>
            <rect x="355" y="14" width="290" height="24" rx="12" fill="rgba(15,23,42,0.52)" />
            <text x="500" y="30" textAnchor="middle" fill="#e0f2fe" fontSize="12.5" fontWeight="800">
              🧭 Voie Nord — Calcul &amp; Données
            </text>
            <rect x="355" y="524" width="290" height="24" rx="12" fill="rgba(15,23,42,0.52)" />
            <text x="500" y="540" textAnchor="middle" fill="#fef3c7" fontSize="12.5" fontWeight="800">
              📐 Voie Sud — Géométrie &amp; Espace
            </text>
          </g>

          {/* Routes courbes */}
          {ROUTE_CURVES_LANDSCAPE.map((edge) => {
            const from = byId.get(edge.from);
            const to = byId.get(edge.to);
            const active = Boolean(from?.isAccessible && to?.isAccessible);
            return (
              <g key={`${edge.from}-${edge.to}`}>
                <path
                  d={edge.d}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={active ? 8 : 5}
                  strokeOpacity={active ? 0.3 : 0.16}
                  strokeLinecap="round"
                />
                <path
                  d={edge.d}
                  fill="none"
                  stroke={active ? edge.color : '#64748b'}
                  strokeWidth={active ? 4.2 : 2.8}
                  strokeDasharray={active ? '9 8' : '5 9'}
                  strokeOpacity={active ? 0.92 : 0.45}
                  strokeLinecap="round"
                />
              </g>
            );
          })}
          {/* Petit voilier animé le long de la dernière route débloquée (ou au mouillage) */}
          {sailboatEdge ? (
            <g>
              <animateMotion
                path={sailboatEdge.d}
                dur="16s"
                repeatCount="indefinite"
                keyPoints="0;1;0"
                keyTimes="0;0.5;1"
                calcMode="linear"
              />
              <g className="animate-sail-bob">
                <ellipse cx="0" cy="7" rx="13" ry="3.5" fill="rgba(255,255,255,0.45)" />
                <path d="M-11 2 L11 2 L7 8 L-7 8 Z" fill="#b45309" stroke="#78350f" strokeWidth="1.2" />
                <line x1="0" y1="2" x2="0" y2="-16" stroke="#78350f" strokeWidth="1.6" strokeLinecap="round" />
                <path d="M0 -15 L11 -2 L0 -1 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" strokeLinejoin="round" />
                <path d="M0 -16 L6 -13.5 L0 -11 Z" fill="#f59e0b" />
              </g>
            </g>
          ) : (
            <g transform="translate(225, 315)">
              <g className="animate-sail-bob">
                <ellipse cx="0" cy="7" rx="13" ry="3.5" fill="rgba(255,255,255,0.45)" />
                <path d="M-11 2 L11 2 L7 8 L-7 8 Z" fill="#b45309" stroke="#78350f" strokeWidth="1.2" />
                <line x1="0" y1="2" x2="0" y2="-16" stroke="#78350f" strokeWidth="1.6" strokeLinecap="round" />
                <path d="M0 -15 L11 -2 L0 -1 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" strokeLinejoin="round" />
                <path d="M0 -16 L6 -13.5 L0 -11 Z" fill="#f59e0b" />
              </g>
            </g>
          )}
        </svg>

        {/* 6 Îles 3D */}
        {statuses.map((st) => (
          <IslandNode
            key={st.island.id}
            status={st}
            pos={LANDSCAPE_POS[st.island.id]}
            isSelected={st.island.id === selectedIslandId}
            isCompanionHere={st.island.id === activeCompanionIslandId}
            mascotName={mascotName}
            equippedSpecies={equippedSpecies}
            equippedAccessory={equippedAccessory}
            sizeClass="w-[21%] min-w-[132px] max-w-[192px]"
            assetBase={assetBase}
            onSelectIsland={onSelectIsland}
          />
        ))}
      </div>

      {/* Version Portrait Mobile / Tablette */}
      <div className="relative aspect-[420/640] w-full overflow-hidden rounded-2xl sm:hidden">
        <img
          src={`${assetBase}assets/islands/ocean-day.webp`}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="h-full w-full object-cover transition duration-500 dark:brightness-[0.42] dark:contrast-110 dark:saturate-125 dark:hue-rotate-[12deg]"
        />

        <svg
          viewBox="0 0 420 640"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <g className="hidden dark:block">
            {NIGHT_STARS.slice(0, 6).map(([x, y, r], i) => (
              <circle
                key={`p-${i}`}
                cx={(x / 1000) * 420}
                cy={(y / 562) * 640}
                r={r}
                fill="#fef08a"
                opacity="0.7"
              />
            ))}
          </g>

          <rect x="26" y="156" width="120" height="22" rx="11" fill="rgba(15,23,42,0.52)" />
          <text x="86" y="171" textAnchor="middle" fill="#e0f2fe" fontSize="11.5" fontWeight="800">
            🧭 Voie Nord
          </text>

          <rect x="274" y="156" width="120" height="22" rx="11" fill="rgba(15,23,42,0.52)" />
          <text x="334" y="171" textAnchor="middle" fill="#fef3c7" fontSize="11.5" fontWeight="800">
            📐 Voie Sud
          </text>

          {ROUTE_CURVES_PORTRAIT.map((edge) => {
            const from = byId.get(edge.from);
            const to = byId.get(edge.to);
            const active = Boolean(from?.isAccessible && to?.isAccessible);
            return (
              <g key={`p-${edge.from}-${edge.to}`}>
                <path
                  d={edge.d}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={active ? 6 : 4}
                  strokeOpacity={active ? 0.3 : 0.16}
                  strokeLinecap="round"
                />
                <path
                  d={edge.d}
                  fill="none"
                  stroke={active ? edge.color : '#64748b'}
                  strokeWidth={active ? 3.5 : 2.2}
                  strokeDasharray={active ? '8 7' : '4 7'}
                  strokeOpacity={active ? 0.92 : 0.45}
                  strokeLinecap="round"
                />
              </g>
            );
          })}
        </svg>

        {statuses.map((st) => (
          <IslandNode
            key={`p-${st.island.id}`}
            status={st}
            pos={PORTRAIT_POS[st.island.id]}
            isSelected={st.island.id === selectedIslandId}
            isCompanionHere={st.island.id === activeCompanionIslandId}
            mascotName={mascotName}
            equippedSpecies={equippedSpecies}
            equippedAccessory={equippedAccessory}
            sizeClass="w-[34%] max-w-[138px]"
            assetBase={assetBase}
            onSelectIsland={onSelectIsland}
          />
        ))}
      </div>

      {/* Légende compacte */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-2 pb-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
        <span>🔦 Phare : défi mixte 10 questions (≥ 8/10)</span>
        <span>🧰 Coffre : ouvert automatiquement à 75 % des ⭐</span>
        <span>🔒 Accès débloqué au fil des étoiles</span>
      </div>
    </div>
  );
}
