import { GitFork } from 'lucide-react';
import type { DecompositionStep, TreeNodeDisplay } from '../core/types';
import { MathDisplay } from './MathDisplay';

function badgeStyle(symbol?: string): string {
  switch (symbol) {
    case '+':
      return 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-700';
    case '-':
      return 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-700';
    case '×':
      return 'bg-indigo-100 text-indigo-800 border-indigo-300 dark:bg-indigo-950/80 dark:text-indigo-300 dark:border-indigo-700';
    case '÷':
    case 'a/b':
      return 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/80 dark:text-purple-300 dark:border-purple-700';
    default:
      return 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600';
  }
}

function TreeBranch({ node, isRoot = false }: { node: TreeNodeDisplay; isRoot?: boolean }) {
  const isLeaf = !node.children;
  return (
    <div className="flex flex-col items-center">
      <div
        className={`rounded-xl border px-3 py-1.5 text-center shadow-sm ${
          isRoot
            ? 'border-indigo-400 bg-indigo-50 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/60'
            : isLeaf
              ? 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
              : 'border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-800/80'
        }`}
      >
        {node.role && (
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {node.role}
          </div>
        )}
        <div className="flex items-center justify-center gap-1.5">
          {node.opSymbol && (
            <span
              className={`inline-flex h-6 min-w-6 items-center justify-center rounded-md border px-1 text-xs font-bold ${badgeStyle(
                node.opSymbol,
              )}`}
            >
              {node.opSymbol}
            </span>
          )}
          <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {node.label}
          </span>
        </div>
        {!isLeaf && (
          <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
            <MathDisplay latex={node.latex} />
          </div>
        )}
      </div>

      {node.children && (
        <div className="mt-2 flex items-start gap-3 sm:gap-5">
          <div className="flex flex-col items-center">
            <div className="h-3 w-0.5 bg-slate-300 dark:bg-slate-600" />
            <TreeBranch node={node.children[0]} />
          </div>
          <div className="flex flex-col items-center">
            <div className="h-3 w-0.5 bg-slate-300 dark:bg-slate-600" />
            <TreeBranch node={node.children[1]} />
          </div>
        </div>
      )}
    </div>
  );
}

export function DecompositionPanel({
  summary,
  steps,
  tree,
}: {
  summary: string;
  steps: DecompositionStep[];
  tree?: TreeNodeDisplay;
}) {
  return (
    <div className="mt-4 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 rounded-lg bg-indigo-100 p-1.5 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
          <GitFork className="h-4 w-4" />
        </div>
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Comprendre étape par étape
          </h4>
          <p className="text-sm text-slate-600 dark:text-slate-300">{summary}</p>
        </div>
      </div>

      {tree && (
        <div className="overflow-x-auto rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex min-w-max justify-center">
            <TreeBranch node={tree} isRoot />
          </div>
        </div>
      )}

      <ol className="space-y-2.5">
        {steps.map((step, idx) => (
          <li
            key={idx}
            className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/50"
          >
            <div className="flex items-center gap-2">
              {step.badge && (
                <span
                  className={`inline-flex h-6 min-w-6 items-center justify-center rounded-md border px-1.5 text-xs font-bold ${badgeStyle(
                    step.badge,
                  )}`}
                >
                  {step.badge}
                </span>
              )}
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {step.title}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {step.description}
            </p>
            {step.mathLatex && (
              <div className="mt-1.5 rounded-lg bg-white px-3 py-1.5 text-base dark:bg-slate-900">
                <MathDisplay latex={step.mathLatex} />
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
