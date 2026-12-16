import { useMemo, useState } from 'react';
import {
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Cloud,
  CloudOff,
  Copy,
  Download,
  Flame,
  Home,
  Loader2,
  RotateCcw,
  Share2,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { ContentDisplay } from '../components/MathDisplay';
import { RedPandaMascot } from '../components/RedPandaMascot';
import {
  buildObsidianFilename,
  buildObsidianMarkdown,
  canShareFiles,
  copyObsidianReport,
  downloadObsidianReport,
  formatDuration,
  shareObsidianReport,
} from '../core/obsidianExport';
import { BADGE_CATALOG } from '../core/progression';
import type {
  Exercise,
  MascotAccessoryId,
  SessionRewardReport,
  SessionSummary,
  SyncStatus,
} from '../core/types';

interface SummaryScreenProps {
  summary: SessionSummary;
  studentName: string;
  mascotName: string;
  equippedAccessory: MascotAccessoryId;
  rewardReport?: SessionRewardReport;
  driveSyncNotice?: {
    status: SyncStatus;
    mdFileName?: string;
    message?: string;
  };
  onRetryMistakes: (exercises: Exercise[]) => void;
  onOpenRewards: () => void;
  onNewSession: () => void;
  onGoHome: () => void;
}

export function SummaryScreen({
  summary,
  studentName,
  mascotName,
  equippedAccessory,
  rewardReport,
  driveSyncNotice,
  onRetryMistakes,
  onOpenRewards,
  onNewSession,
  onGoHome,
}: SummaryScreenProps) {
  const [copied, setCopied] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const total = summary.attempts.length;
  const correctCount = summary.attempts.filter((a) => a.result.isCorrect).length;
  const rate = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const mistakes = summary.attempts.filter((a) => !a.result.isCorrect);

  const filename = useMemo(() => buildObsidianFilename(summary), [summary]);
  const markdown = useMemo(
    () => buildObsidianMarkdown(summary, studentName),
    [summary, studentName],
  );

  const handleCopy = async () => {
    const ok = await copyObsidianReport(markdown);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDownload = () => {
    downloadObsidianReport(filename, markdown);
  };

  const handleShare = async () => {
    const ok = await shareObsidianReport(filename, markdown);
    setShareNote(ok ? 'Rapport partagé !' : 'Partage annulé ou non supporté sur cet appareil.');
    setTimeout(() => setShareNote(null), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Carte score */}
      <section className="mq-hero-gradient rounded-3xl p-6 text-white shadow-lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-22 w-22 shrink-0 items-center justify-center rounded-3xl bg-white/20 p-1 shadow-inner backdrop-blur-xs">
              <RedPandaMascot
                mood={rate >= 50 ? 'celebrate' : 'encouraging'}
                accessory={equippedAccessory}
                size="lg"
              />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Session terminée • {summary.moduleTitle}</span>
              </div>
              <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
                {rate >= 80
                  ? `Super travail, ${studentName} !`
                  : rate >= 50
                    ? `Bien joué, ${studentName} !`
                    : `Continue comme ça, ${studentName} !`}
              </h1>
              <p className="mt-1 text-sm text-white/90">
                Niveau {summary.difficulty} • {summary.modeLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4 rounded-2xl bg-white/15 px-5 py-3 backdrop-blur-xs">
            <div className="text-center">
              <div className="text-3xl font-extrabold">
                {correctCount}/{total}
              </div>
              <div className="text-xs font-semibold text-white/90">{rate}% de réussite</div>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-2.5 rounded-2xl bg-white/15 px-3.5 py-2.5">
            <Clock className="h-5 w-5 text-white/90" />
            <div>
              <div className="text-[11px] text-white/85">Durée</div>
              <div className="text-sm font-bold">{formatDuration(summary.durationSeconds)}</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-2xl bg-white/15 px-3.5 py-2.5">
            <Flame className="h-5 w-5 text-amber-200" />
            <div>
              <div className="text-[11px] text-white/85">Meilleure série</div>
              <div className="text-sm font-bold">{summary.bestStreakInSession}</div>
            </div>
          </div>
          <div className="col-span-2 flex items-center gap-2.5 rounded-2xl bg-white/15 px-3.5 py-2.5 sm:col-span-1">
            <Trophy className="h-5 w-5 text-emerald-200" />
            <div>
              <div className="text-[11px] text-white/85">Erreurs à revoir</div>
              <div className="text-sm font-bold">{mistakes.length}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Récompenses gagnées pendant la session */}
      {rewardReport && (
        <section className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-emerald-950 dark:text-emerald-200">
                Récompenses de la session
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300">
                  +{rewardReport.xpEarned} XP
                </span>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-emerald-700 shadow-xs dark:bg-slate-900 dark:text-emerald-300">
                  +{rewardReport.bamboosEarned} 🎋
                </span>
                {rewardReport.newLevel > rewardReport.previousLevel && (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900 dark:bg-amber-900/70 dark:text-amber-200">
                    🎉 Niveau {rewardReport.newLevel} atteint !
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenRewards}
              className="mq-accent-btn flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold shadow-xs"
            >
              <Award className="h-4 w-4" />
              <span>Voir {mascotName} & mes trophées</span>
            </button>
          </div>

          {rewardReport.newBadges.length > 0 && (
            <div className="grid gap-2 sm:grid-cols-2">
              {rewardReport.newBadges.map((bId) => {
                const badge = BADGE_CATALOG.find((b) => b.id === bId);
                if (!badge) return null;
                return (
                  <div
                    key={bId}
                    className="flex items-center gap-2.5 rounded-xl border border-amber-300 bg-white px-3 py-2 dark:border-amber-800 dark:bg-slate-900"
                  >
                    <span className="text-xl">{badge.emoji}</span>
                    <div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        Nouveau badge : {badge.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {badge.description}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Retenter mes erreurs */}
      {mistakes.length > 0 && (
        <section className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900 dark:bg-amber-950/30">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-amber-950 dark:text-amber-200">
                {mistakes.length} exercice{mistakes.length > 1 ? 's' : ''} à consolider
              </h2>
              <p className="text-xs text-amber-800 dark:text-amber-300">
                Tu peux les refaire tout de suite pour transformer tes erreurs en points forts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRetryMistakes(mistakes.map((m) => m.exercise))}
              className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 text-sm font-bold text-white shadow-sm hover:bg-amber-700"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Retenter mes erreurs ({mistakes.length})</span>
            </button>
          </div>

          <div className="space-y-2">
            {mistakes.map((m, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-amber-200/80 bg-white p-3 text-sm dark:border-amber-900/70 dark:bg-slate-900"
              >
                <div className="font-semibold text-slate-900 dark:text-white">
                  <ContentDisplay content={m.exercise.prompt.content} />
                </div>
                <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  <span className="text-rose-600 dark:text-rose-400">
                    Toi : <ContentDisplay content={m.result.userDisplay} />
                  </span>
                  <span className="text-emerald-700 dark:text-emerald-400">
                    Attendu : <ContentDisplay content={m.result.expectedDisplay} />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Export Obsidian & Google Drive */}
      {driveSyncNotice && driveSyncNotice.status !== 'idle' && (
        <section
          className={`flex items-center gap-3 rounded-2xl border p-4 text-sm ${
            driveSyncNotice.status === 'synced'
              ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200'
              : driveSyncNotice.status === 'syncing'
                ? 'border-indigo-200 bg-indigo-50/80 text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-200'
                : 'border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200'
          }`}
        >
          {driveSyncNotice.status === 'syncing' ? (
            <Loader2 className="h-5 w-5 shrink-0 animate-spin" />
          ) : driveSyncNotice.status === 'synced' ? (
            <Cloud className="h-5 w-5 shrink-0" />
          ) : (
            <CloudOff className="h-5 w-5 shrink-0" />
          )}
          <div>
            <div className="font-bold">
              {driveSyncNotice.status === 'syncing'
                ? `Mise à jour de ${driveSyncNotice.mdFileName ?? 'votre suivi.md'} sur Google Drive…`
                : driveSyncNotice.status === 'synced'
                  ? `Suivi ${driveSyncNotice.mdFileName ?? ''} mis à jour sur Google Drive`
                  : 'Sauvegarde locale effectuée (Drive indisponible)'}
            </div>
            {driveSyncNotice.message && (
              <div className="text-xs opacity-90">{driveSyncNotice.message}</div>
            )}
          </div>
        </section>
      )}

      {/* Export Obsidian */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Export pour Obsidian (.md)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Fichier avec frontmatter YAML, callouts de suivi et formules LaTeX ({filename}).
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {canShareFiles() && (
            <button
              type="button"
              onClick={handleShare}
              className="flex h-11 items-center gap-2 rounded-xl bg-purple-600 px-4 text-sm font-bold text-white shadow-sm hover:bg-purple-700"
            >
              <Share2 className="h-4 w-4" />
              <span>Partager vers Obsidian</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownload}
            className="flex h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white shadow-sm hover:bg-indigo-700"
          >
            <Download className="h-4 w-4" />
            <span>Télécharger .md</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Copié !' : 'Copier le Markdown'}</span>
          </button>
        </div>

        {shareNote && (
          <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{shareNote}</p>
        )}

        <div>
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          >
            {showPreview ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            <span>{showPreview ? 'Masquer l’aperçu Markdown' : 'Aperçu du rapport Markdown'}</span>
          </button>
          {showPreview && (
            <pre className="mt-2 max-h-72 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
              {markdown}
            </pre>
          )}
        </div>
      </section>

      {/* Actions de fin */}
      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={onNewSession}
          className="flex h-13 items-center justify-center gap-2 rounded-2xl bg-indigo-600 font-bold text-white shadow-md hover:bg-indigo-700"
        >
          <RotateCcw className="h-4.5 w-4.5" />
          <span>Nouvelle série sur ce chapitre</span>
        </button>
        <button
          type="button"
          onClick={onGoHome}
          className="flex h-13 items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          <Home className="h-4.5 w-4.5" />
          <span>Retour à l’accueil</span>
        </button>
      </div>
    </div>
  );
}
