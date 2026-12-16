import type { ValidationResult } from '../../core/types';
import {
  buildCompareDecomposition,
  buildMissingValueDecomposition,
  buildOperationDecomposition,
  buildQuantityFractionDecomposition,
  buildSimplifyDecomposition,
} from './decomposition';
import type { FractionsPayload } from './generator';
import {
  areEqual,
  fractionToLatex,
  fractionToRawLatex,
  gcd,
  isIrreducible,
  parseUserFraction,
  parseUserInteger,
} from './rational';

export function validateFractionsAnswer(
  payload: FractionsPayload,
  userAnswer: unknown,
): ValidationResult {
  switch (payload.kind) {
    case 'simplifier':
    case 'proportion-simplifiee': {
      const expectedLatex = fractionToLatex(payload.expected);
      const decomposition = buildSimplifyDecomposition(payload.initial, payload.expected);
      const parsed = parseUserFraction(userAnswer);

      if (!parsed.ok || !parsed.fraction) {
        return {
          isCorrect: false,
          feedback: parsed.error ?? 'Réponse invalide.',
          expectedDisplay: { kind: 'latex', value: expectedLatex },
          userDisplay: { kind: 'text', value: parsed.displayText },
          decomposition,
        };
      }

      const userFrac = parsed.fraction;
      const userDisplay = {
        kind: 'latex' as const,
        value: parsed.displayLatex ?? fractionToRawLatex(userFrac),
      };

      if (areEqual(userFrac, payload.expected) && isIrreducible(userFrac)) {
        return {
          isCorrect: true,
          feedback:
            payload.kind === 'simplifier'
              ? 'Bravo ! La fraction est bien simplifiée au maximum.'
              : 'Bravo ! Tu as trouvé la proportion sous forme irréductible.',
          expectedDisplay: { kind: 'latex', value: expectedLatex },
          userDisplay,
        };
      }

      if (areEqual(userFrac, payload.expected)) {
        const extraDiv = gcd(userFrac.num, userFrac.den);
        return {
          isCorrect: false,
          feedback: `Ta fraction est égale, mais elle n’est pas encore irréductible ! On peut encore la simplifier par ${extraDiv}.`,
          hint: `Divise ${userFrac.num} et ${userFrac.den} par ${extraDiv}.`,
          expectedDisplay: { kind: 'latex', value: expectedLatex },
          userDisplay,
          decomposition,
        };
      }

      // Piège inversion numérateur / dénominateur
      if (userFrac.num === payload.expected.den && userFrac.den === payload.expected.num) {
        return {
          isCorrect: false,
          feedback: 'Attention ! Tu as inversé le numérateur et le dénominateur.',
          expectedDisplay: { kind: 'latex', value: expectedLatex },
          userDisplay,
          decomposition,
        };
      }

      // Piège soustractif : même nombre retiré en haut et en bas
      const diffNum = payload.initial.num - userFrac.num;
      const diffDen = payload.initial.den - userFrac.den;
      if (diffNum > 0 && diffNum === diffDen) {
        return {
          isCorrect: false,
          feedback:
            'Attention ! Pour simplifier une fraction, il faut DIVISER (pas soustraire) le numérateur et le dénominateur par un même nombre.',
          expectedDisplay: { kind: 'latex', value: expectedLatex },
          userDisplay,
          decomposition,
        };
      }

      return {
        isCorrect: false,
        feedback: 'Ce n’est pas la bonne fraction simplifiée.',
        expectedDisplay: { kind: 'latex', value: expectedLatex },
        userDisplay,
        decomposition,
      };
    }

    case 'comparer': {
      const selectedId = typeof userAnswer === 'string' ? userAnswer : '';
      const selectedChoice = payload.choices.find((c) => c.id === selectedId);
      const expectedChoice = payload.choices.find((c) => c.id === payload.expectedSymbol)!;

      const userDisplay = selectedChoice
        ? {
            kind: 'text' as const,
            value: `${selectedChoice.content.value}${
              selectedChoice.subtitle ? ` (${selectedChoice.subtitle})` : ''
            }`,
          }
        : { kind: 'text' as const, value: 'Aucun choix' };

      const expectedDisplay = {
        kind: 'latex' as const,
        value: `${fractionToRawLatex(payload.left)} \\; ${payload.expectedSymbol} \\; ${fractionToRawLatex(payload.right)}`,
      };

      if (selectedId === payload.expectedSymbol) {
        return {
          isCorrect: true,
          feedback: 'Bravo ! La comparaison est exacte.',
          expectedDisplay,
          userDisplay,
        };
      }

      const decomposition = buildCompareDecomposition(
        payload.left,
        payload.right,
        payload.expectedSymbol,
      );

      let feedback = `Ce n’est pas le bon symbole : ${expectedChoice.subtitle?.toLowerCase() ?? payload.expectedSymbol} était attendu.`;
      if (payload.left.num === payload.right.num) {
        feedback =
          'Attention au piège du même numérateur : plus le dénominateur est grand, plus la part est petite !';
      } else if (payload.expectedSymbol === '=') {
        feedback = 'Ces deux fractions sont en réalité égales !';
      }

      return {
        isCorrect: false,
        feedback,
        expectedDisplay,
        userDisplay,
        decomposition,
      };
    }

    case 'operations': {
      const expectedLatex = fractionToLatex(payload.expected);
      const decomposition = buildOperationDecomposition(
        payload.left,
        payload.right,
        payload.op,
        payload.expected,
      );
      const parsed = parseUserFraction(userAnswer);

      if (!parsed.ok || !parsed.fraction) {
        return {
          isCorrect: false,
          feedback: parsed.error ?? 'Réponse invalide.',
          expectedDisplay: { kind: 'latex', value: expectedLatex },
          userDisplay: { kind: 'text', value: parsed.displayText },
          decomposition,
        };
      }

      const userFrac = parsed.fraction;
      const userDisplay = {
        kind: 'latex' as const,
        value: parsed.displayLatex ?? fractionToRawLatex(userFrac),
      };

      if (areEqual(userFrac, payload.expected) && isIrreducible(userFrac)) {
        const hint =
          payload.expected.den === 1 && parsed.wasFractionNotation
            ? `Bien joué ! Note que ${payload.expected.num}/1 s’écrit tout simplement ${payload.expected.num}.`
            : undefined;
        return {
          isCorrect: true,
          feedback: 'Bravo ! Calcul exact et résultat simplifié.',
          hint,
          expectedDisplay: { kind: 'latex', value: expectedLatex },
          userDisplay,
        };
      }

      if (areEqual(userFrac, payload.expected)) {
        const extraDiv = gcd(userFrac.num, userFrac.den);
        return {
          isCorrect: false,
          feedback: `Le calcul est juste, mais pense à simplifier le résultat par ${extraDiv} !`,
          hint:
            payload.expected.den === 1
              ? `Simplifie jusqu’au nombre entier (${payload.expected.num}).`
              : `Divise le numérateur et le dénominateur par ${extraDiv}.`,
          expectedDisplay: { kind: 'latex', value: expectedLatex },
          userDisplay,
          decomposition,
        };
      }

      // Piège classique : additionner ou soustraire les dénominateurs
      const trapNum =
        payload.op === '+'
          ? payload.left.num + payload.right.num
          : payload.left.num - payload.right.num;
      const trapDenAdd = payload.left.den + payload.right.den;
      const trapDenSub = payload.left.den - payload.right.den;
      if (
        userFrac.num === trapNum &&
        (userFrac.den === trapDenAdd || (trapDenSub > 0 && userFrac.den === trapDenSub))
      ) {
        return {
          isCorrect: false,
          feedback:
            'Attention ! On n’additionne et on ne soustrait jamais les dénominateurs entre eux. Il faut d’abord mettre les fractions au même dénominateur.',
          expectedDisplay: { kind: 'latex', value: expectedLatex },
          userDisplay,
          decomposition,
        };
      }

      return {
        isCorrect: false,
        feedback: 'Ce n’est pas le bon résultat.',
        expectedDisplay: { kind: 'latex', value: expectedLatex },
        userDisplay,
        decomposition,
      };
    }

    case 'egalite-manquante': {
      const expectedLatex = `${payload.expectedValue}`;
      const decomposition = buildMissingValueDecomposition(
        payload.left,
        payload.rightNum,
        payload.rightDen,
        payload.expectedValue,
      );
      const parsed = parseUserInteger(userAnswer);

      if (!parsed.ok || parsed.value === undefined) {
        return {
          isCorrect: false,
          feedback: parsed.error ?? 'Réponse invalide.',
          expectedDisplay: { kind: 'latex', value: expectedLatex },
          userDisplay: { kind: 'text', value: parsed.displayText },
          decomposition,
        };
      }

      if (parsed.value === payload.expectedValue) {
        return {
          isCorrect: true,
          feedback: `Bravo ! Le nombre manquant est bien ${payload.expectedValue}.`,
          expectedDisplay: { kind: 'latex', value: expectedLatex },
          userDisplay: { kind: 'latex', value: `${parsed.value}` },
        };
      }

      // Piège additif : ajouter la différence au lieu de multiplier
      const additiveTrap =
        payload.rightDen !== null
          ? payload.left.num + (payload.rightDen - payload.left.den)
          : payload.rightNum !== null
            ? payload.left.den + (payload.rightNum - payload.left.num)
            : null;

      const feedback =
        additiveTrap !== null && parsed.value === additiveTrap
          ? 'Attention ! Pour obtenir des fractions égales, on MULTIPLIE ou DIVISE en haut et en bas par un même nombre, on n’additionne pas !'
          : `Ce n’est pas ${parsed.value}. Cherche par quel nombre on multiplie ou divise.`;

      return {
        isCorrect: false,
        feedback,
        expectedDisplay: { kind: 'latex', value: expectedLatex },
        userDisplay: { kind: 'latex', value: `${parsed.value}` },
        decomposition,
      };
    }

    case 'fraction-quantite': {
      const expectedLatex = `${payload.expectedValue}`;
      const decomposition = buildQuantityFractionDecomposition(
        payload.frac,
        payload.quantity,
        payload.expectedValue,
      );
      const parsed = parseUserInteger(userAnswer);

      if (!parsed.ok || parsed.value === undefined) {
        return {
          isCorrect: false,
          feedback: parsed.error ?? 'Réponse invalide.',
          expectedDisplay: { kind: 'latex', value: expectedLatex },
          userDisplay: { kind: 'text', value: parsed.displayText },
          decomposition,
        };
      }

      if (parsed.value === payload.expectedValue) {
        return {
          isCorrect: true,
          feedback: `Bravo ! Cela fait bien ${payload.expectedValue}.`,
          expectedDisplay: { kind: 'latex', value: expectedLatex },
          userDisplay: { kind: 'latex', value: `${parsed.value}` },
        };
      }

      return {
        isCorrect: false,
        feedback: `Ce n’est pas ${parsed.value}. Divise d’abord ${payload.quantity} par ${payload.frac.den}, puis multiplie par ${payload.frac.num}.`,
        expectedDisplay: { kind: 'latex', value: expectedLatex },
        userDisplay: { kind: 'latex', value: `${parsed.value}` },
        decomposition,
      };
    }
  }
}
