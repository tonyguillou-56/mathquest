import { describe, expect, it } from 'vitest';
import type { MathToken } from '../../../core/mathTokens';
import { solidesVolumesModule } from '../index';
import type { SolidesPayload } from '../solidesPatrons';

function toCharTokens(raw: string): MathToken[] {
  return raw.split('').map((c) => ({ type: 'char', value: c }));
}

describe('solidesVolumesModule — validateAnswer', () => {
  it('valide les calculs numériques et QCM sur les 4 modes et 3 niveaux', () => {
    for (const mode of ['solides-patrons', 'aire-disque', 'volumes', 'conversions']) {
      for (const level of [1, 2, 3] as const) {
        for (let i = 0; i < 12; i++) {
          const ex = solidesVolumesModule.generateExercise(level, { mode });
          const payload = ex.payload as SolidesPayload;
          if (payload.kind === 'numeric') {
            const fr = String(payload.expected).replace('.', ',');
            const resFr = solidesVolumesModule.validateAnswer(ex, fr);
            expect(resFr.isCorrect).toBe(true);
            expect(resFr.hint).toBeTruthy();
            expect(resFr.decomposition?.steps.length).toBeGreaterThan(0);

            // Point décimal et espaces tolérés + saisie via MathToken[]
            const enSpaced = ` ${String(payload.expected)} `;
            expect(solidesVolumesModule.validateAnswer(ex, enSpaced).isCorrect).toBe(true);
            expect(solidesVolumesModule.validateAnswer(ex, toCharTokens(fr)).isCorrect).toBe(
              true,
            );

            // Réponse fausse
            expect(
              solidesVolumesModule.validateAnswer(ex, String(payload.expected + 5)).isCorrect,
            ).toBe(false);
          } else {
            const okRes = solidesVolumesModule.validateAnswer(ex, payload.expectedChoiceId);
            expect(okRes.isCorrect).toBe(true);
            expect(okRes.decomposition?.steps.length).toBeGreaterThan(0);

            const wrong = payload.choices.find((c) => c.id !== payload.expectedChoiceId);
            expect(wrong).toBeDefined();
            expect(solidesVolumesModule.validateAnswer(ex, wrong!.id).isCorrect).toBe(false);
          }
        }
      }
    }
  });

  it('rejette les saisies vides, invalides ou choix inconnus sans planter', () => {
    for (let i = 0; i < 20; i++) {
      const ex = solidesVolumesModule.generateExercise(2, { mode: 'mixed' });
      const payload = ex.payload as SolidesPayload;
      if (payload.kind === 'numeric') {
        for (const bad of ['', '   ', 'abc', '-5', null, undefined, []]) {
          const res = solidesVolumesModule.validateAnswer(ex, bad);
          expect(res.isCorrect).toBe(false);
          expect(res.feedback.length).toBeGreaterThan(0);
        }
      } else {
        const res = solidesVolumesModule.validateAnswer(ex, 'inexistant-id');
        expect(res.isCorrect).toBe(false);
        expect(res.userDisplay.value).toBe('Aucune réponse');
      }
    }
  });

  it('détecte les valeurs pièges (facteur 1000, rayon vs diamètre) et la tolérance d’arrondi sur pi', () => {
    let checkedTrap = false;
    let checkedTolerance = false;

    for (const mode of ['aire-disque', 'volumes', 'conversions']) {
      for (const level of [1, 2, 3] as const) {
        for (let i = 0; i < 25; i++) {
          const ex = solidesVolumesModule.generateExercise(level, { mode });
          const payload = ex.payload as SolidesPayload;
          if (payload.kind !== 'numeric') continue;

          const tol = payload.tolerance ?? 1e-4;
          if (tol >= 0.05) {
            checkedTolerance = true;
            const slightlyOff = Number((payload.expected + tol * 0.5).toFixed(4));
            expect(
              solidesVolumesModule.validateAnswer(ex, String(slightlyOff).replace('.', ','))
                .isCorrect,
            ).toBe(true);
            const tooFar = Number((payload.expected + tol * 2.5).toFixed(4));
            expect(
              solidesVolumesModule.validateAnswer(ex, String(tooFar).replace('.', ','))
                .isCorrect,
            ).toBe(false);
          }

          if (payload.trapValues && payload.trapValues.length > 0) {
            const trap = payload.trapValues[0]!;
            if (Math.abs(trap.value - payload.expected) > tol) {
              checkedTrap = true;
              const trapRes = solidesVolumesModule.validateAnswer(
                ex,
                String(trap.value).replace('.', ','),
              );
              expect(trapRes.isCorrect).toBe(false);
              expect(trapRes.feedback).toBe(trap.message);
            }
          }
        }
      }
    }

    expect(checkedTrap).toBe(true);
    expect(checkedTolerance).toBe(true);
  });
});
