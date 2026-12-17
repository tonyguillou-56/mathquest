import { describe, expect, it } from 'vitest';
import { getModuleMemo, MODULE_MEMOS } from '../moduleMemos';
import { ACTIVE_MODULES } from '../registry';

describe('moduleMemos (Fiches Mémo Éclair)', () => {
  it('couvre 100 % des 14 chapitres actifs avec 3 à 4 cartes valides chacun', () => {
    expect(Object.keys(MODULE_MEMOS)).toHaveLength(ACTIVE_MODULES.length);

    for (const mod of ACTIVE_MODULES) {
      const memo = getModuleMemo(mod.id);
      expect(memo, `Mémo manquant pour ${mod.id}`).toBeDefined();
      expect(memo!.moduleId).toBe(mod.id);
      expect(memo!.title.trim().length).toBeGreaterThan(5);
      expect(memo!.subtitle.trim().length).toBeGreaterThan(5);
      expect(memo!.cards.length).toBeGreaterThanOrEqual(3);
      expect(memo!.cards.length).toBeLessThanOrEqual(4);

      for (const card of memo!.cards) {
        expect(card.title.trim().length).toBeGreaterThan(0);
        expect(card.explanation.trim().length).toBeGreaterThan(0);
        if (card.diagram) {
          expect(card.diagram.kind).toBe('geometry-svg');
          expect(card.diagram.width).toBeGreaterThan(0);
          expect(card.diagram.height).toBeGreaterThan(0);
          expect(card.diagram.primitives.length).toBeGreaterThan(0);
        }
      }
    }
  });
});
