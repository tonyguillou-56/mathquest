import { formatDuration, formatIsoDateLocal } from './obsidianExport';
import { BADGE_CATALOG, getLevelInfo } from './progression';
import { ACTIVE_MODULES } from './registry';
import { getLevelMastery, getModuleOverallMastery } from './storage';
import type {
  AppState,
  DisplayContent,
  SessionHistoryEntry,
  SessionSummary,
  UserProfileRecord,
} from './types';

const MAX_SESSION_HISTORY = 60;

function formatDisplayInline(content: DisplayContent): string {
  return content.kind === 'latex' ? `$${content.value}$` : content.value;
}

function escapeYaml(value: string): string {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

export function sessionSummaryToHistoryEntry(summary: SessionSummary): SessionHistoryEntry {
  const totalCount = summary.attempts.length;
  const correctCount = summary.attempts.filter((a) => a.result.isCorrect).length;
  const mistakes = summary.attempts
    .filter((a) => !a.result.isCorrect)
    .map((a) => ({
      skillLabel: a.exercise.skillLabel,
      prompt: formatDisplayInline(a.exercise.prompt.content),
      userAnswer: formatDisplayInline(a.result.userDisplay),
      expectedAnswer: formatDisplayInline(a.result.expectedDisplay),
      feedback: a.result.feedback,
      methodSummary: a.result.decomposition?.summary,
    }));

  return {
    endedAt: summary.endedAt,
    moduleId: summary.moduleId,
    moduleTitle: summary.moduleTitle,
    difficulty: summary.difficulty,
    modeLabel: summary.modeLabel,
    correctCount,
    totalCount,
    durationSeconds: Math.max(0, Math.round(summary.durationSeconds)),
    bestStreakInSession: summary.bestStreakInSession,
    mistakes,
  };
}

export function appendSessionToState(state: AppState, summary: SessionSummary): AppState {
  const entry = sessionSummaryToHistoryEntry(summary);
  const previous = state.sessionHistory ?? [];
  return {
    ...state,
    sessionHistory: [entry, ...previous].slice(0, MAX_SESSION_HISTORY),
  };
}

function formatMasteryCell(percent: number | null, status: string): string {
  if (percent === null) return '—';
  const icon = status === 'maitrise' ? '⭐ ' : '';
  return `${icon}${percent}%`;
}

export function buildUserProfileMarkdown(record: UserProfileRecord): string {
  const { state } = record;
  const studentName = state.profile.name.trim() || 'Élève';
  const mascotName = state.profile.mascotName.trim() || 'Mochi';
  const levelInfo = getLevelInfo(state.progression.xp);
  const globalRate =
    state.stats.totalAnswered > 0
      ? Math.round((state.stats.totalCorrect / state.stats.totalAnswered) * 100)
      : 0;
  const badgeCount = Object.keys(state.progression.unlockedBadges).length;
  const updatedDate = formatIsoDateLocal(record.updatedAt);

  const lines: string[] = [
    '---',
    'type: profil-maths',
    `eleve: ${escapeYaml(studentName)}`,
    `id: ${escapeYaml(record.id)}`,
    'niveau: 5eme',
    `derniere_mise_a_jour: ${updatedDate}`,
    `xp: ${state.progression.xp}`,
    `niveau_mochi: ${levelInfo.level}`,
    `bambous: ${state.progression.bamboos}`,
    `exercices_reussis: ${state.stats.totalCorrect}`,
    `exercices_tentes: ${state.stats.totalAnswered}`,
    `taux_reussite_global: ${globalRate}`,
    `meilleure_serie: ${state.stats.bestStreak}`,
    `sessions_terminees: ${state.progression.sessionsCompleted}`,
    `badges_debloques: ${badgeCount}`,
    'tags:',
    '  - maths',
    '  - 5eme',
    '  - suivi-eleve',
    '---',
    '',
    `# Suivi MathQuest 5ème — ${studentName}`,
    '',
    `> [!summary] Tableau de bord (${updatedDate})`,
    `> - **Élève :** ${studentName}`,
    `> - **Compagnon :** ${mascotName} — Niveau ${levelInfo.level} (*${levelInfo.rankTitle}*)`,
    `> - **Expérience :** ${state.progression.xp} XP • ${state.progression.bamboos} bambous`,
    `> - **Réussite globale :** ${state.stats.totalCorrect} / ${state.stats.totalAnswered} (${globalRate} %)`,
    `> - **Meilleure série :** ${state.stats.bestStreak}`,
    `> - **Sessions terminées :** ${state.progression.sessionsCompleted}`,
    '',
    '## Maîtrise par chapitre (5ème)',
    '',
    '| Chapitre | Niv. 1 | Niv. 2 | Niv. 3 | Global |',
    '| :--- | :---: | :---: | :---: | :---: |',
  ];

  for (const mod of ACTIVE_MODULES) {
    const l1 = getLevelMastery(state, mod.id, 1);
    const l2 = getLevelMastery(state, mod.id, 2);
    const l3 = getLevelMastery(state, mod.id, 3);
    const overall = getModuleOverallMastery(state, mod.id);
    const anyAttempted = l1.count > 0 || l2.count > 0 || l3.count > 0;
    lines.push(
      `| ${mod.title} | ${formatMasteryCell(l1.percent, l1.status)} | ${formatMasteryCell(l2.percent, l2.status)} | ${formatMasteryCell(l3.percent, l3.status)} | ${anyAttempted ? `${overall}%` : '—'} |`,
    );
  }

  lines.push('', '## Badges débloqués', '');
  const unlockedEntries = BADGE_CATALOG.filter(
    (b) => typeof state.progression.unlockedBadges[b.id] === 'string',
  );
  if (unlockedEntries.length === 0) {
    lines.push('- Aucun badge débloqué pour le moment.');
  } else {
    for (const badge of unlockedEntries) {
      const earnedAt = formatIsoDateLocal(state.progression.unlockedBadges[badge.id]!);
      lines.push(`- ${badge.emoji} **${badge.title}** — ${badge.description} (${earnedAt})`);
    }
  }

  lines.push('', '## Historique des sessions', '');
  const history = state.sessionHistory ?? [];
  if (history.length === 0) {
    lines.push('_Aucune session complète enregistrée pour le moment._');
  } else {
    for (const session of history) {
      const dateStr = formatIsoDateLocal(session.endedAt);
      const rate =
        session.totalCount > 0
          ? Math.round((session.correctCount / session.totalCount) * 100)
          : 0;
      lines.push(
        `### ${dateStr} — ${session.moduleTitle} (Niveau ${session.difficulty} • ${session.modeLabel})`,
        '',
        `- **Score :** ${session.correctCount}/${session.totalCount} (${rate} %) • **Durée :** ${formatDuration(session.durationSeconds)} • **Meilleure série :** ${session.bestStreakInSession}`,
        '',
      );
      if (session.mistakes.length === 0) {
        lines.push(
          '> [!success] Sans faute !',
          '> Toutes les questions ont été réussies du premier coup.',
          '',
        );
      } else {
        session.mistakes.forEach((m, idx) => {
          lines.push(
            `> [!failure] Erreur ${idx + 1} — ${m.skillLabel}`,
            `> - **Énoncé :** ${m.prompt}`,
            `> - **Réponse proposée :** ${m.userAnswer}`,
            `> - **Réponse attendue :** ${m.expectedAnswer}`,
            `> - **Explication :** ${m.feedback}`,
          );
          if (m.methodSummary) {
            lines.push(`> - **Méthode :** ${m.methodSummary}`);
          }
          lines.push('');
        });
      }
    }
  }

  return lines.join('\n').trimEnd() + '\n';
}
