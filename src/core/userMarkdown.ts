import {
  getAdventureSummary,
  getAllIslandStatuses,
  getMainQuestProgress,
} from './adventure';
import { countDaysInLast7 } from './dailyQuest';
import { formatDuration, formatIsoDateLocal } from './obsidianExport';
import {
  BADGE_CATALOG,
  BADGE_TIER_LABELS,
  SPECIES_CATALOG,
  getLevelInfo,
} from './progression';
import { ACTIVE_MODULES } from './registry';
import {
  getActiveMascotName,
  getLevelMastery,
  getModuleStars,
  getTotalStars,
  type LevelMasteryInfo,
} from './storage';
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

function formatMasteryCell(info: LevelMasteryInfo): string {
  if (info.count === 0) return '—';
  const starsStr = '⭐'.repeat(info.stars) + '☆'.repeat(3 - info.stars);
  return `${starsStr} (${info.recentAccuracy ?? 0} % • ${info.count} q.)`;
}

export function buildUserProfileMarkdown(record: UserProfileRecord): string {
  const { state } = record;
  const studentName = state.profile.name.trim() || 'Élève';
  const mascotName = getActiveMascotName(state);
  const activeSpecies = state.progression.equippedSpecies ?? 'red-panda';
  const activeSpeciesMeta =
    SPECIES_CATALOG.find((s) => s.id === activeSpecies) ?? SPECIES_CATALOG[0]!;
  const levelInfo = getLevelInfo(state.progression.xp);
  const totalStars = getTotalStars(state);
  const advSummary = getAdventureSummary(state);
  const questProgress = getMainQuestProgress(state);
  const islandStatuses = getAllIslandStatuses(state);
  const questYamlStatus = questProgress.isLegendVictory
    ? "Legende de l'Archipel"
    : questProgress.isMainVictory
      ? 'Maitre des Phares'
      : 'En cours';
  const globalRate =
    state.stats.totalAnswered > 0
      ? Math.round((state.stats.totalCorrect / state.stats.totalAnswered) * 100)
      : 0;
  const badgeCount = Object.keys(state.progression.unlockedBadges).length;
  const dailyTotal = state.dailyQuest?.totalCompleted ?? 0;
  const dailyLast7 = countDaysInLast7(state.dailyQuest?.completedDates ?? []);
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
    `compagnon_actif: ${escapeYaml(activeSpecies)}`,
    `compagnon_nom: ${escapeYaml(mascotName)}`,
    `compagnons_debloques: ${state.progression.unlockedSpecies.length}`,
    `bambous: ${state.progression.bamboos}`,
    `etoiles_total: ${totalStars.earned}`,
    `etoiles_max: ${totalStars.max}`,
    `iles_debloquees: ${advSummary.unlockedIslandsCount}`,
    `phares_allumes: ${advSummary.litLighthousesCount}`,
    `coffres_ouverts: ${advSummary.openedChestsCount}`,
    `quete_statut: ${escapeYaml(questYamlStatus)}`,
    `exercices_reussis: ${state.stats.totalCorrect}`,
    `exercices_tentes: ${state.stats.totalAnswered}`,
    `taux_reussite_global: ${globalRate}`,
    `meilleure_serie: ${state.stats.bestStreak}`,
    `sessions_terminees: ${state.progression.sessionsCompleted}`,
    `quetes_quotidiennes: ${dailyTotal}`,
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
    `> - **Compagnon :** ${mascotName} (${activeSpeciesMeta.label}) — Niveau ${levelInfo.level} (*${levelInfo.rankTitle}*)`,
    `> - **Compagnons :** ${state.progression.unlockedSpecies.length} / ${SPECIES_CATALOG.length} débloqués`,
    `> - **Étoiles :** ${totalStars.earned} / ${totalStars.max} ⭐`,
    `> - **Aventure :** ${advSummary.unlockedIslandsCount} / ${advSummary.totalIslands} îles débloquées • ${advSummary.litLighthousesCount} / ${advSummary.totalIslands} phares allumés • ${advSummary.openedChestsCount} / ${advSummary.totalIslands} coffres ouverts`,
    `> - **Quête des 6 Phares :** ${questProgress.victoryTitle ? `${questProgress.victoryTitle} (${questProgress.litCount}/${questProgress.totalLighthouses} phares)` : `${questProgress.litCount} / ${questProgress.totalLighthouses} phares allumés`}`,
    `> - **Expérience :** ${state.progression.xp} XP • ${state.progression.bamboos} bambous`,
    `> - **Réussite globale :** ${state.stats.totalCorrect} / ${state.stats.totalAnswered} (${globalRate} %)`,
    `> - **Meilleure série :** ${state.stats.bestStreak}`,
    `> - **Sessions terminées :** ${state.progression.sessionsCompleted}`,
    ...(dailyTotal > 0
      ? [`> - **Quêtes quotidiennes :** ${dailyTotal} jour${dailyTotal > 1 ? 's' : ''} (${dailyLast7}/7 cette semaine)`]
      : []),
    '',
    '## Avancement dans l’Archipel',
    '',
    '| Île | Voie | Statut | Étoiles | Phare | Coffre (75 %) |',
    '| :--- | :--- | :--- | :---: | :---: | :---: |',
    ...islandStatuses.map((st) => {
      const statusLabel = st.freeAccessUnlocked
        ? 'Accès libre'
        : st.naturallyUnlocked
          ? 'Débloquée'
          : st.isRevisionAccess
            ? 'Accès révision'
            : 'Verrouillée';
      const lighthouseLabel = st.lighthouseLit ? 'Allumé' : 'Éteint';
      const chestLabel = st.chestOpened
        ? 'Ouvert'
        : `Fermé (${st.starsEarned}/${st.island.chestThreshold} ⭐)`;
      return `| ${st.island.code} — ${st.island.name} (${st.island.mathSubtitle}) | ${st.island.routeLabel} | ${statusLabel} | ${st.starsEarned}/${st.maxStars} ⭐ | ${lighthouseLabel} | ${chestLabel} |`;
    }),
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
    const modStars = getModuleStars(state, mod.id);
    const anyAttempted = l1.count > 0 || l2.count > 0 || l3.count > 0;
    lines.push(
      `| ${mod.title} | ${formatMasteryCell(l1)} | ${formatMasteryCell(l2)} | ${formatMasteryCell(l3)} | ${anyAttempted ? `${modStars.earned}/${modStars.max} ⭐` : '—'} |`,
    );
  }

  lines.push('', '## Compagnons débloqués', '');
  for (const sp of SPECIES_CATALOG) {
    if (!state.progression.unlockedSpecies.includes(sp.id)) continue;
    const customName = state.progression.mascotNames[sp.id] ?? sp.defaultName;
    const activeSuffix = sp.id === activeSpecies ? ' *(actif)*' : '';
    lines.push(`- **${customName}** — ${sp.label}${activeSuffix}`);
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
      const tierLabel = BADGE_TIER_LABELS[badge.tier];
      lines.push(
        `- ${badge.emoji} **${badge.title}** *(${tierLabel})* — ${badge.description} (${earnedAt})`,
      );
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
