import type { DecompositionStep } from '../../core/types';
import {
  type Fraction,
  fractionToLatex,
  fractionToRawLatex,
  gcd,
  lcm,
  simplify,
} from './rational';

export function buildSimplifyDecomposition(
  initial: Fraction,
  expected: Fraction,
): { summary: string; steps: DecompositionStep[] } {
  const factor = gcd(initial.num, initial.den);
  const steps: DecompositionStep[] = [
    {
      badge: '÷',
      title: 'Trouver un diviseur commun',
      description: `Le numérateur (${initial.num}) et le dénominateur (${initial.den}) sont tous les deux divisibles par ${factor}.`,
      mathLatex: `\\frac{${initial.num}}{${initial.den}} = \\frac{${initial.num} \\div ${factor}}{${initial.den} \\div ${factor}} = ${fractionToRawLatex(expected)}`,
    },
  ];

  if (expected.den === 1) {
    steps.push({
      badge: '=',
      title: 'Écriture entière',
      description: `Une fraction de dénominateur 1 vaut son numérateur.`,
      mathLatex: `${fractionToRawLatex(expected)} = ${expected.num}`,
    });
  } else {
    steps.push({
      badge: '✓',
      title: 'Vérifier que la fraction est irréductible',
      description: `${expected.num} et ${expected.den} n’ont plus aucun diviseur commun autre que 1.`,
      mathLatex: fractionToLatex(expected),
    });
  }

  return {
    summary: `On divise le numérateur et le dénominateur par ${factor} pour obtenir ${
      expected.den === 1 ? expected.num : `${expected.num}/${expected.den}`
    }.`,
    steps,
  };
}

export function buildCompareDecomposition(
  left: Fraction,
  right: Fraction,
  symbol: '<' | '=' | '>',
): { summary: string; steps: DecompositionStep[] } {
  const steps: DecompositionStep[] = [];
  const leftVal = left.num / left.den;
  const rightVal = right.num / right.den;

  if (left.den === right.den) {
    steps.push({
      badge: '=',
      title: 'Même dénominateur',
      description: `Les deux fractions ont le même dénominateur (${left.den}). On compare directement leurs numérateurs : ${left.num} et ${right.num}.`,
      mathLatex: `${fractionToRawLatex(left)} \\; ${symbol} \\; ${fractionToRawLatex(right)}`,
    });
    return {
      summary: `Même dénominateur (${left.den}) : on compare les numérateurs ${left.num} et ${right.num}.`,
      steps,
    };
  }

  if (left.num === right.num) {
    steps.push({
      badge: '!',
      title: 'Même numérateur',
      description: `Les deux fractions ont le même numérateur (${left.num}). Plus le dénominateur est grand, plus chaque part est petite !`,
      mathLatex: `${fractionToRawLatex(left)} \\; ${symbol} \\; ${fractionToRawLatex(right)}`,
    });
    return {
      summary: `Même numérateur (${left.num}) : plus le dénominateur est petit, plus la fraction est grande.`,
      steps,
    };
  }

  if ((leftVal < 1 && rightVal > 1) || (leftVal > 1 && rightVal < 1)) {
    steps.push({
      badge: '1',
      title: 'Comparer par rapport à 1',
      description: `${
        leftVal < 1
          ? `${left.num} < ${left.den} donc la 1ère fraction est plus petite que 1, alors que ${right.num} > ${right.den} donc la 2ème est plus grande que 1.`
          : `${left.num} > ${left.den} donc la 1ère fraction est plus grande que 1, alors que ${right.num} < ${right.den} donc la 2ème est plus petite que 1.`
      }`,
      mathLatex: `${fractionToRawLatex(left)} \\; ${symbol} \\; ${fractionToRawLatex(right)}`,
    });
    return {
      summary: `On compare chaque fraction à 1 sans même avoir besoin de changer de dénominateur.`,
      steps,
    };
  }

  const commonDen = lcm(left.den, right.den);
  const k1 = commonDen / left.den;
  const k2 = commonDen / right.den;
  const newLeftNum = left.num * k1;
  const newRightNum = right.num * k2;

  steps.push({
    badge: '×',
    title: `Mettre au même dénominateur (${commonDen})`,
    description: `On cherche un dénominateur commun à ${left.den} et ${right.den}, ici ${commonDen}.`,
    mathLatex: `${fractionToRawLatex(left)} = \\frac{${left.num} \\times ${k1}}{${left.den} \\times ${k1}} = \\frac{${newLeftNum}}{${commonDen}} \\quad \\text{et} \\quad ${fractionToRawLatex(right)} = \\frac{${right.num} \\times ${k2}}{${right.den} \\times ${k2}} = \\frac{${newRightNum}}{${commonDen}}`,
  });

  steps.push({
    badge: symbol,
    title: 'Comparer les numérateurs',
    description: `Avec le dénominateur ${commonDen}, on compare ${newLeftNum} et ${newRightNum}.`,
    mathLatex: `\\frac{${newLeftNum}}{${commonDen}} \\; ${symbol} \\; \\frac{${newRightNum}}{${commonDen}} \\quad\\Longrightarrow\\quad ${fractionToRawLatex(left)} \\; ${symbol} \\; ${fractionToRawLatex(right)}`,
  });

  return {
    summary: `En mettant au même dénominateur (${commonDen}), on compare ${newLeftNum}/${commonDen} et ${newRightNum}/${commonDen}.`,
    steps,
  };
}

export function buildOperationDecomposition(
  left: Fraction,
  right: Fraction,
  op: '+' | '-',
  expected: Fraction,
): { summary: string; steps: DecompositionStep[] } {
  const steps: DecompositionStep[] = [];
  const commonDen = lcm(left.den, right.den);
  const k1 = commonDen / left.den;
  const k2 = commonDen / right.den;
  const n1 = left.num * k1;
  const n2 = right.num * k2;
  const rawResultNum = op === '+' ? n1 + n2 : n1 - n2;

  const leftDisp = fractionToLatex(left);
  const rightDisp = fractionToLatex(right);

  if (left.den !== right.den) {
    steps.push({
      badge: '×',
      title: `Mettre au même dénominateur (${commonDen})`,
      description: `On ne peut additionner ou soustraire que des fractions ayant le même dénominateur.`,
      mathLatex: `${leftDisp} ${op} ${rightDisp} = \\frac{${n1}}{${commonDen}} ${op} \\frac{${n2}}{${commonDen}}`,
    });
  }

  steps.push({
    badge: op,
    title: op === '+' ? 'Additionner les numérateurs' : 'Soustraire les numérateurs',
    description: `On ${op === '+' ? 'additionne' : 'soustrait'} les numérateurs en gardant le dénominateur commun ${commonDen}.`,
    mathLatex: `\\frac{${n1}}{${commonDen}} ${op} \\frac{${n2}}{${commonDen}} = \\frac{${n1} ${op} ${n2}}{${commonDen}} = \\frac{${rawResultNum}}{${commonDen}}`,
  });

  const rawFrac = { num: rawResultNum, den: commonDen };
  const simp = simplify(rawFrac);
  if (rawFrac.den !== simp.den) {
    const div = gcd(rawFrac.num, rawFrac.den);
    steps.push({
      badge: '÷',
      title: 'Simplifier le résultat',
      description:
        simp.den === 1
          ? `On divise ${rawFrac.num} par ${rawFrac.den} pour obtenir un entier.`
          : `On simplifie par ${div} pour obtenir la fraction irréductible.`,
      mathLatex: `\\frac{${rawFrac.num}}{${rawFrac.den}} = ${fractionToLatex(expected)}`,
    });
  }

  return {
    summary: `On met au même dénominateur (${commonDen}), on calcule le numérateur, puis on simplifie pour trouver ${
      expected.den === 1 ? expected.num : `${expected.num}/${expected.den}`
    }.`,
    steps,
  };
}

export function buildMissingValueDecomposition(
  left: Fraction,
  rightNum: number | null,
  rightDen: number | null,
  expectedValue: number,
): { summary: string; steps: DecompositionStep[] } {
  const simplifiedLeft = simplify(left);
  const steps: DecompositionStep[] = [];

  if (simplifiedLeft.den !== left.den) {
    const d = gcd(left.num, left.den);
    steps.push({
      badge: '÷',
      title: 'Simplifier d’abord la fraction de départ',
      description: `On simplifie par ${d} pour trouver plus facilement le lien avec l’autre fraction.`,
      mathLatex: `${fractionToRawLatex(left)} = ${fractionToRawLatex(simplifiedLeft)}`,
    });
  }

  if (rightNum === null && rightDen !== null) {
    const k = rightDen / simplifiedLeft.den;
    steps.push({
      badge: '×',
      title: 'Utiliser le même coefficient',
      description: `Pour passer de ${simplifiedLeft.den} à ${rightDen}, on multiplie par ${k}. On multiplie donc aussi le numérateur ${simplifiedLeft.num} par ${k}.`,
      mathLatex: `\\frac{${simplifiedLeft.num} \\times ${k}}{${simplifiedLeft.den} \\times ${k}} = \\frac{${expectedValue}}{${rightDen}}`,
    });
  } else if (rightNum !== null && rightDen === null) {
    const k = rightNum / simplifiedLeft.num;
    steps.push({
      badge: '×',
      title: 'Utiliser le même coefficient',
      description: `Pour passer de ${simplifiedLeft.num} à ${rightNum}, on multiplie par ${k}. On multiplie donc aussi le dénominateur ${simplifiedLeft.den} par ${k}.`,
      mathLatex: `\\frac{${simplifiedLeft.num} \\times ${k}}{${simplifiedLeft.den} \\times ${k}} = \\frac{${rightNum}}{${expectedValue}}`,
    });
  }

  return {
    summary: `On multiplie (ou divise) le numérateur et le dénominateur par le même nombre pour trouver ${expectedValue}.`,
    steps,
  };
}

export function buildQuantityFractionDecomposition(
  frac: Fraction,
  quantity: number,
  expectedValue: number,
): { summary: string; steps: DecompositionStep[] } {
  const onePart = quantity / frac.den;
  return {
    summary: `Prendre ${frac.num}/${frac.den} de ${quantity}, c’est diviser ${quantity} par ${frac.den} puis multiplier par ${frac.num} : on obtient ${expectedValue}.`,
    steps: [
      {
        badge: '÷',
        title: `Calculer 1/${frac.den} de ${quantity}`,
        description: `On partage d’abord ${quantity} en ${frac.den} parts égales.`,
        mathLatex: `${quantity} \\div ${frac.den} = ${onePart}`,
      },
      {
        badge: '×',
        title: `Prendre ${frac.num} part${frac.num > 1 ? 's' : ''}`,
        description: `On multiplie la valeur d’une part (${onePart}) par ${frac.num}.`,
        mathLatex: `${onePart} \\times ${frac.num} = ${expectedValue}`,
      },
    ],
  };
}
