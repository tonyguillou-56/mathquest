export type MathToken =
  | { type: 'char'; value: string }
  | { type: 'fraction'; id: string; num: MathToken[]; den: MathToken[] };

export interface CursorPosition {
  /** Chaîne de fraction depuis la racine : ex [] pour racine, ['f1', 'num'] pour numérateur de f1 */
  path: Array<{ fractionId: string; slot: 'num' | 'den' }>;
  index: number;
}

export const INITIAL_CURSOR: CursorPosition = { path: [], index: 0 };

let fractionSeq = 0;
function nextFractionId(): string {
  fractionSeq += 1;
  return `frac-${fractionSeq}-${Math.random().toString(36).slice(2, 6)}`;
}

function cloneTokens(tokens: MathToken[]): MathToken[] {
  return tokens.map((tok) =>
    tok.type === 'char'
      ? { ...tok }
      : {
          ...tok,
          num: cloneTokens(tok.num),
          den: cloneTokens(tok.den),
        },
  );
}

function getListAtPath(
  root: MathToken[],
  path: CursorPosition['path'],
): MathToken[] | null {
  let current = root;
  for (const seg of path) {
    const frac = current.find(
      (t): t is Extract<MathToken, { type: 'fraction' }> =>
        t.type === 'fraction' && t.id === seg.fractionId,
    );
    if (!frac) return null;
    current = seg.slot === 'num' ? frac.num : frac.den;
  }
  return current;
}

export function isTokensEmpty(tokens: MathToken[]): boolean {
  return tokens.length === 0;
}

export function insertChar(
  tokens: MathToken[],
  cursor: CursorPosition,
  char: string,
): { tokens: MathToken[]; cursor: CursorPosition } {
  const next = cloneTokens(tokens);
  const list = getListAtPath(next, cursor.path);
  if (!list) return { tokens, cursor };

  const idx = Math.max(0, Math.min(cursor.index, list.length));
  list.splice(idx, 0, { type: 'char', value: char });

  return {
    tokens: next,
    cursor: { path: [...cursor.path], index: idx + 1 },
  };
}

export function insertFraction(
  tokens: MathToken[],
  cursor: CursorPosition,
): { tokens: MathToken[]; cursor: CursorPosition } {
  const next = cloneTokens(tokens);
  const list = getListAtPath(next, cursor.path);
  if (!list) return { tokens, cursor };

  const idx = Math.max(0, Math.min(cursor.index, list.length));
  const id = nextFractionId();
  list.splice(idx, 0, { type: 'fraction', id, num: [], den: [] });

  return {
    tokens: next,
    cursor: {
      path: [...cursor.path, { fractionId: id, slot: 'num' }],
      index: 0,
    },
  };
}

export function deleteBackward(
  tokens: MathToken[],
  cursor: CursorPosition,
): { tokens: MathToken[]; cursor: CursorPosition } {
  const next = cloneTokens(tokens);
  const list = getListAtPath(next, cursor.path);
  if (!list) return { tokens, cursor };

  if (cursor.index > 0) {
    const idx = Math.min(cursor.index, list.length) - 1;
    const target = list[idx];
    if (target && target.type === 'fraction') {
      // Si la fraction est non vide, entre dedans à la fin du dénominateur ; sinon supprime la fraction vide
      if (target.num.length === 0 && target.den.length === 0) {
        list.splice(idx, 1);
        return {
          tokens: next,
          cursor: { path: [...cursor.path], index: idx },
        };
      }
      return {
        tokens: next,
        cursor: {
          path: [...cursor.path, { fractionId: target.id, slot: 'den' }],
          index: target.den.length,
        },
      };
    }

    list.splice(idx, 1);
    return {
      tokens: next,
      cursor: { path: [...cursor.path], index: idx },
    };
  }

  // index === 0 dans un slot de fraction
  if (cursor.path.length > 0) {
    const lastSeg = cursor.path[cursor.path.length - 1]!;
    const parentPath = cursor.path.slice(0, -1);
    const parentList = getListAtPath(next, parentPath);
    if (!parentList) return { tokens, cursor };

    const fracIndex = parentList.findIndex(
      (t) => t.type === 'fraction' && t.id === lastSeg.fractionId,
    );
    if (fracIndex === -1) return { tokens, cursor };
    const frac = parentList[fracIndex] as Extract<MathToken, { type: 'fraction' }>;

    if (lastSeg.slot === 'den') {
      if (frac.num.length === 0 && frac.den.length === 0) {
        parentList.splice(fracIndex, 1);
        return { tokens: next, cursor: { path: parentPath, index: fracIndex } };
      }
      return {
        tokens: next,
        cursor: {
          path: [...parentPath, { fractionId: frac.id, slot: 'num' }],
          index: frac.num.length,
        },
      };
    }

    // slot === 'num' au tout début
    if (frac.num.length === 0 && frac.den.length === 0) {
      parentList.splice(fracIndex, 1);
      return { tokens: next, cursor: { path: parentPath, index: fracIndex } };
    }
    return {
      tokens: next,
      cursor: { path: parentPath, index: fracIndex },
    };
  }

  return { tokens, cursor };
}

export function moveLeft(
  tokens: MathToken[],
  cursor: CursorPosition,
): CursorPosition {
  const list = getListAtPath(tokens, cursor.path);
  if (!list) return INITIAL_CURSOR;

  if (cursor.index > 0) {
    const prev = list[cursor.index - 1];
    if (prev && prev.type === 'fraction') {
      return {
        path: [...cursor.path, { fractionId: prev.id, slot: 'den' }],
        index: prev.den.length,
      };
    }
    return { path: [...cursor.path], index: cursor.index - 1 };
  }

  if (cursor.path.length > 0) {
    const lastSeg = cursor.path[cursor.path.length - 1]!;
    const parentPath = cursor.path.slice(0, -1);
    const parentList = getListAtPath(tokens, parentPath);
    if (!parentList) return INITIAL_CURSOR;

    const fracIdx = parentList.findIndex(
      (t) => t.type === 'fraction' && t.id === lastSeg.fractionId,
    );
    if (fracIdx === -1) return INITIAL_CURSOR;
    const frac = parentList[fracIdx] as Extract<MathToken, { type: 'fraction' }>;

    if (lastSeg.slot === 'den') {
      return {
        path: [...parentPath, { fractionId: frac.id, slot: 'num' }],
        index: frac.num.length,
      };
    }
    return { path: parentPath, index: fracIdx };
  }

  return cursor;
}

export function moveRight(
  tokens: MathToken[],
  cursor: CursorPosition,
): CursorPosition {
  const list = getListAtPath(tokens, cursor.path);
  if (!list) return INITIAL_CURSOR;

  if (cursor.index < list.length) {
    const next = list[cursor.index];
    if (next && next.type === 'fraction') {
      return {
        path: [...cursor.path, { fractionId: next.id, slot: 'num' }],
        index: 0,
      };
    }
    return { path: [...cursor.path], index: cursor.index + 1 };
  }

  if (cursor.path.length > 0) {
    const lastSeg = cursor.path[cursor.path.length - 1]!;
    const parentPath = cursor.path.slice(0, -1);
    const parentList = getListAtPath(tokens, parentPath);
    if (!parentList) return INITIAL_CURSOR;

    const fracIdx = parentList.findIndex(
      (t) => t.type === 'fraction' && t.id === lastSeg.fractionId,
    );
    if (fracIdx === -1) return INITIAL_CURSOR;

    if (lastSeg.slot === 'num') {
      return {
        path: [...parentPath, { fractionId: lastSeg.fractionId, slot: 'den' }],
        index: 0,
      };
    }
    return { path: parentPath, index: fracIdx + 1 };
  }

  return cursor;
}

export function tokensToLatex(tokens: MathToken[]): string {
  return tokens
    .map((tok, idx) => {
      if (tok.type === 'char') {
        if (tok.value === '×') return '\\times ';
        if (tok.value === '÷') return '\\div ';
        if (tok.value === ',') return '{,}';
        if (tok.value === '²' || tok.value === '³') {
          const exp = tok.value === '²' ? '2' : '3';
          const prev = idx > 0 ? tokens[idx - 1] : undefined;
          const prevIsOperator =
            !prev ||
            (prev.type === 'char' &&
              ['+', '-', '×', '÷', '(', '²', '³'].includes(prev.value));
          return prevIsOperator ? `{}^${exp}` : `^{${exp}}`;
        }
        return tok.value;
      }
      const numLatex = tok.num.length > 0 ? tokensToLatex(tok.num) : '\\square';
      const denLatex = tok.den.length > 0 ? tokensToLatex(tok.den) : '\\square';
      return `\\frac{${numLatex}}{${denLatex}}`;
    })
    .join('');
}

export function tokensToPlainDisplay(tokens: MathToken[]): string {
  return tokens
    .map((tok) => {
      if (tok.type === 'char') return tok.value;
      const num = tokensToPlainDisplay(tok.num) || '?';
      const den = tokensToPlainDisplay(tok.den) || '?';
      return `(${num}) ÷ (${den})`;
    })
    .join('');
}
