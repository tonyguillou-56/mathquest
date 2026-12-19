import type { DisplayContent, SessionSummary } from './types';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatIsoDateLocal(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs} s`;
  return `${mins} min ${pad2(secs)} s`;
}

function formatDisplayForObsidian(content: DisplayContent): string {
  if (content.kind === 'latex') {
    return `$${content.value}$`;
  }
  return content.value;
}

function escapeYamlString(value: string): string {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

export function buildObsidianFilename(summary: SessionSummary): string {
  const datePart = formatIsoDateLocal(summary.endedAt);
  const safeModule = summary.moduleId.replace(/[^a-z0-9-_]/gi, '-');
  return `${datePart}_mathquest_${safeModule}.md`;
}

export function buildObsidianMarkdown(summary: SessionSummary, studentName: string): string {
  const total = summary.attempts.length;
  const correctCount = summary.attempts.filter((a) => a.result.isCorrect).length;
  const rate = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const dateOnly = formatIsoDateLocal(summary.endedAt);
  const cleanStudent = studentName.trim() || 'Élève';

  const difficultyLabel =
    summary.difficulty === 1
      ? 'Niveau 1 (Simple)'
      : summary.difficulty === 2
        ? 'Niveau 2 (Intermédiaire)'
        : 'Niveau 3 (Avancé)';

  const skillStats = new Map<string, { label: string; ok: number; total: number }>();
  for (const attempt of summary.attempts) {
    const existing = skillStats.get(attempt.exercise.skillTag) ?? {
      label: attempt.exercise.skillLabel,
      ok: 0,
      total: 0,
    };
    existing.total += 1;
    if (attempt.result.isCorrect) existing.ok += 1;
    skillStats.set(attempt.exercise.skillTag, existing);
  }

  const mistakes = summary.attempts.filter((a) => !a.result.isCorrect);

  const lines: string[] = [
    '---',
    `date: ${dateOnly}`,
    'type: suivi-maths',
    `eleve: ${escapeYamlString(cleanStudent)}`,
    'niveau: college',
    `module: ${summary.moduleId}`,
    `module_titre: ${escapeYamlString(summary.moduleTitle)}`,
    `difficulte: ${summary.difficulty}`,
    `mode: ${escapeYamlString(summary.modeLabel)}`,
    `score: ${correctCount}/${total}`,
    `taux_reussite: ${rate}`,
    `duree_secondes: ${Math.max(0, Math.round(summary.durationSeconds))}`,
    `meilleure_serie: ${summary.bestStreakInSession}`,
    'tags:',
    '  - maths',
    '  - college',
    `  - ${summary.moduleId}`,
    '---',
    '',
    `# Suivi Maths — ${summary.moduleTitle}`,
    '',
    `> [!summary] Bilan de la session (${dateOnly})`,
    `> - **Élève :** ${cleanStudent}`,
    `> - **Difficulté :** ${difficultyLabel}`,
    `> - **Mode :** ${summary.modeLabel}`,
    `> - **Score :** **${correctCount} / ${total}** (${rate} %)`,
    `> - **Temps passé :** ${formatDuration(summary.durationSeconds)}`,
    `> - **Meilleure série :** ${summary.bestStreakInSession}`,
    '',
    '## Compétences travaillées',
    '',
  ];

  if (skillStats.size === 0) {
    lines.push('- Aucune question enregistrée.');
  } else {
    for (const skill of skillStats.values()) {
      const icon = skill.ok === skill.total ? '✅' : skill.ok > 0 ? '🟡' : '🔴';
      lines.push(`- ${icon} **${skill.label}** : ${skill.ok}/${skill.total}`);
    }
  }

  lines.push('', '## Erreurs à revoir', '');

  if (mistakes.length === 0) {
    lines.push(
      '> [!success] Sans faute !',
      '> Toutes les questions de cette session ont été réussies du premier coup.',
    );
  } else {
    mistakes.forEach((attempt, idx) => {
      const promptRendered = formatDisplayForObsidian(attempt.exercise.prompt.content);
      const userRendered = formatDisplayForObsidian(attempt.result.userDisplay);
      const expectedRendered = formatDisplayForObsidian(attempt.result.expectedDisplay);

      lines.push(
        `> [!failure] Erreur ${idx + 1} — ${attempt.exercise.skillLabel}`,
        `> - **Énoncé :** ${promptRendered}`,
        `> - **Réponse proposée :** ${userRendered}`,
        `> - **Réponse attendue :** ${expectedRendered}`,
        `> - **Explication :** ${attempt.result.feedback}`,
      );
      if (attempt.result.decomposition) {
        lines.push(`> - **Méthode :** ${attempt.result.decomposition.summary}`);
      }
      lines.push('');
    });
  }

  return lines.join('\n').trimEnd() + '\n';
}

export function canShareFiles(): boolean {
  if (typeof navigator === 'undefined') return false;
  return typeof navigator.share === 'function';
}

export async function shareObsidianReport(filename: string, markdown: string): Promise<boolean> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return false;
  }
  try {
    const file = new File([markdown], filename, { type: 'text/markdown;charset=utf-8' });
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: `Suivi Maths — ${filename}`,
        text: 'Rapport de session MathQuest Collège pour Obsidian',
        files: [file],
      });
      return true;
    }
    await navigator.share({
      title: `Suivi Maths — ${filename}`,
      text: markdown,
    });
    return true;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return false;
    }
    return false;
  }
}

export function downloadObsidianReport(filename: string, markdown: string): void {
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export async function copyObsidianReport(markdown: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(markdown);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = markdown;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
