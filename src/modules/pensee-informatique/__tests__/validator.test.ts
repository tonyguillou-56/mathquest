import { describe, expect, it } from 'vitest';
import { validateAlgoScript } from '../scripts';

describe('pensee-informatique validators', () => {
  it('valide les scripts séquentiels et boucles Répéter', () => {
    const resOk = validateAlgoScript(
      {
        subKind: 'boucle-repeter',
        promptText: 'Distance ?',
        blocks: [],
        expectedValue: 120,
        steps: [],
        summary: '4 × 30 = 120',
      },
      '120',
    );
    expect(resOk.isCorrect).toBe(true);

    const resKo = validateAlgoScript(
      {
        subKind: 'boucle-repeter',
        promptText: 'Distance ?',
        blocks: [],
        expectedValue: 120,
        steps: [{ badge: '↻', title: 'Répéter', description: '4 × 30' }],
        summary: '4 × 30 = 120',
      },
      '30',
    );
    expect(resKo.isCorrect).toBe(false);
    expect(resKo.decomposition?.steps).toHaveLength(1);
  });
});
