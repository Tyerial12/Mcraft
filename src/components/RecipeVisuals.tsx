import React from 'react';
import { ArrowRight, Check, Lock } from 'lucide-react';
import { ITEMS } from '../data/catalog';
import type { CraftingTableRecipe } from '../data/minecraftModData';
import type { ResourceItemId } from '../types/game';

/** Aggregates a 3x3 pattern array into distinct required ingredients with counts */
export function getPatternIngredientList(
  pattern: (ResourceItemId | null)[]
): { itemId: ResourceItemId; qty: number }[] {
  const counts = new Map<ResourceItemId, number>();
  for (const cell of pattern) {
    if (!cell) continue;
    counts.set(cell, (counts.get(cell) || 0) + 1);
  }
  return Array.from(counts.entries()).map(([itemId, qty]) => ({ itemId, qty }));
}

interface IngredientBadgeProps {
  itemId: ResourceItemId;
  requiredQty: number;
  ownedQty: number;
  useFullName?: boolean;
  isCreative?: boolean;
  compact?: boolean;
}

/**
 * High-legibility ingredient badge showing item swatch, readable name, and `owned / needed` count
 * with emerald/rose readiness indicators.
 */
export const RecipeIngredientBadge: React.FC<IngredientBadgeProps> = ({
  itemId,
  requiredQty,
  ownedQty,
  useFullName = true,
  isCreative = false,
  compact = false,
}) => {
  const meta = ITEMS[itemId];
  const label = useFullName
    ? meta?.name || itemId
    : meta?.shortName || meta?.name || itemId;
  const enough = isCreative || ownedQty >= requiredQty;

  return (
    <div
      title={`${meta?.name || itemId}: Have ${ownedQty}, Need ${requiredQty}${
        meta?.description ? ` — ${meta.description}` : ''
      }`}
      className={`inline-flex items-center gap-1.5 rounded-md border transition-colors ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-[11px]'
      } ${
        enough
          ? 'bg-emerald-950/35 border-emerald-700/50 text-emerald-200'
          : 'bg-rose-950/35 border-rose-800/55 text-rose-200'
      }`}
    >
      <span
        className={`${
          compact ? 'w-3 h-3' : 'w-3.5 h-3.5'
        } rounded-sm border border-black/40 shrink-0`}
        style={{ backgroundColor: meta?.color || '#64748b' }}
      />
      <span className="font-medium text-slate-100 truncate max-w-[140px]">
        {requiredQty}× {label}
      </span>
      <span
        className={`font-mono tabular-nums font-semibold shrink-0 ${
          enough ? 'text-emerald-400' : 'text-rose-400'
        }`}
      >
        ({isCreative ? '∞' : `${ownedQty}/${requiredQty}`})
      </span>
    </div>
  );
};

interface OutputBadgeProps {
  itemId: ResourceItemId;
  outputQty: number;
  ownedQty?: number;
  bonusItemId?: ResourceItemId;
  bonusQty?: number;
  compact?: boolean;
}

/**
 * Clear output summary showing resulting item swatch, full name, yield multiplier, and optional owned count.
 */
export const RecipeOutputBadge: React.FC<OutputBadgeProps> = ({
  itemId,
  outputQty,
  ownedQty,
  bonusItemId,
  bonusQty,
  compact = false,
}) => {
  const meta = ITEMS[itemId];
  const bonusMeta = bonusItemId ? ITEMS[bonusItemId] : null;

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <div
        className={`inline-flex items-center gap-1.5 rounded-md bg-amber-500/15 border border-amber-500/45 text-amber-200 ${
          compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-[11px]'
        }`}
      >
        <span
          className={`${
            compact ? 'w-3 h-3' : 'w-3.5 h-3.5'
          } rounded-sm border border-black/40 shrink-0`}
          style={{ backgroundColor: meta?.color || '#f59e0b' }}
        />
        <span className="font-bold text-amber-300 tabular-nums">{outputQty}×</span>
        <span className="font-semibold text-white">{meta?.name || itemId}</span>
        {typeof ownedQty === 'number' && (
          <span className="font-mono text-[10px] text-amber-300/80 tabular-nums">
            (Have {ownedQty})
          </span>
        )}
      </div>

      {bonusMeta && (
        <div
          className={`inline-flex items-center gap-1 rounded-md bg-sky-500/15 border border-sky-500/40 text-sky-200 ${
            compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-[11px]'
          }`}
        >
          <span
            className="w-3 h-3 rounded-sm border border-black/40 shrink-0"
            style={{ backgroundColor: bonusMeta.color }}
          />
          <span className="font-semibold">
            +{bonusQty || 1}× {bonusMeta.name}
          </span>
        </div>
      )}
    </div>
  );
};

interface MiniPatternGridProps {
  recipe: CraftingTableRecipe;
  getOwnedCount: (itemId: ResourceItemId) => number;
  size?: 'sm' | 'md';
}

/**
 * Visual 3×3 (or 2×2) crafting pattern diagram so players can see exact slot placement at a glance.
 */
export const MiniPatternGrid: React.FC<MiniPatternGridProps> = ({
  recipe,
  getOwnedCount,
  size = 'md',
}) => {
  // Determine how many times each item appears up to cell i so we can highlight missing copies
  const runningCounts: Record<string, number> = {};

  const cellDim =
    size === 'sm'
      ? 'w-7 h-7 text-[8px]'
      : 'w-11 h-11 text-[9px]';
  const swatchDim = size === 'sm' ? 'w-3 h-3' : 'w-4 h-4';

  return (
    <div
      className={`inline-grid grid-cols-3 ${
        size === 'sm' ? 'gap-0.5 p-1' : 'gap-1 p-1.5'
      } rounded-lg bg-[#080c14] border border-slate-700/80 shrink-0`}
      title={
        recipe.shaped
          ? '3×3 Shaped Pattern — place ingredients in matching slots'
          : 'Shapeless Recipe — place ingredients in any crafting slots'
      }
    >
      {Array.from({ length: 9 }).map((_, idx) => {
        const itemId = recipe.pattern[idx] ?? null;
        const meta = itemId ? ITEMS[itemId] : null;
        let hasThisSlot = true;
        if (itemId) {
          runningCounts[itemId] = (runningCounts[itemId] || 0) + 1;
          hasThisSlot = getOwnedCount(itemId) >= runningCounts[itemId];
        }

        return (
          <div
            key={idx}
            title={
              meta
                ? `Slot ${idx + 1}: ${meta.name} (${
                    hasThisSlot ? 'In Bag' : 'Missing'
                  })`
                : `Slot ${idx + 1}: Empty`
            }
            className={`${cellDim} rounded border flex flex-col items-center justify-center p-0.5 relative ${
              meta
                ? hasThisSlot
                  ? 'bg-[#152234] border-emerald-500/50'
                  : 'bg-[#251520] border-rose-500/55'
                : 'bg-[#0d131f]/70 border-slate-800/70'
            }`}
          >
            {meta ? (
              <>
                <span
                  className={`${swatchDim} rounded-xs border border-black/40 shrink-0`}
                  style={{ backgroundColor: meta.color }}
                />
                {size === 'md' && (
                  <span className="leading-none text-slate-200 truncate w-full text-center mt-0.5 font-medium">
                    {meta.shortName}
                  </span>
                )}
              </>
            ) : (
              <span className="text-slate-700">·</span>
            )}
          </div>
        );
      })}
    </div>
  );
};

interface RecipeFlowRowProps {
  inputs: { itemId: ResourceItemId; qty: number }[];
  outputId: ResourceItemId;
  outputQty: number;
  bonusOutputId?: ResourceItemId;
  bonusOutputQty?: number;
  getOwnedCount: (itemId: ResourceItemId) => number;
  isCreative?: boolean;
  compact?: boolean;
  showOwnedOnOutput?: boolean;
}

/**
 * Clean `Ingredients → Output` visual row with color swatches, full names, and `Have / Need` counters.
 */
export const RecipeFlowRow: React.FC<RecipeFlowRowProps> = ({
  inputs,
  outputId,
  outputQty,
  bonusOutputId,
  bonusOutputQty,
  getOwnedCount,
  isCreative = false,
  compact = false,
  showOwnedOnOutput = false,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {inputs.map((inp, idx) => (
        <React.Fragment key={`${inp.itemId}_${idx}`}>
          <RecipeIngredientBadge
            itemId={inp.itemId}
            requiredQty={inp.qty}
            ownedQty={getOwnedCount(inp.itemId)}
            isCreative={isCreative}
            compact={compact}
          />
          {idx < inputs.length - 1 && (
            <span className="text-xs font-bold text-slate-500">+</span>
          )}
        </React.Fragment>
      ))}
      <ArrowRight className="w-3.5 h-3.5 text-amber-400 shrink-0 mx-0.5" />
      <RecipeOutputBadge
        itemId={outputId}
        outputQty={outputQty}
        ownedQty={showOwnedOnOutput ? getOwnedCount(outputId) : undefined}
        bonusItemId={bonusOutputId}
        bonusQty={bonusOutputQty}
        compact={compact}
      />
    </div>
  );
};

export const RecipeRequirementPill: React.FC<{
  fitsIn2x2?: boolean;
  shaped?: boolean;
  canCraftNow?: boolean;
  needs3x3Table?: boolean;
}> = ({ fitsIn2x2, shaped, canCraftNow, needs3x3Table }) => {
  return (
    <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono">
      <span
        className={`px-1.5 py-0.5 rounded border ${
          fitsIn2x2
            ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-300'
            : needs3x3Table
              ? 'bg-amber-950/50 border-amber-600/60 text-amber-300'
              : 'bg-sky-950/40 border-sky-700/50 text-sky-300'
        }`}
      >
        {fitsIn2x2 ? '2×2 Pocket or 3×3 Table' : '3×3 Crafting Table'}
      </span>
      {typeof shaped === 'boolean' && (
        <span className="px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-700 text-slate-300">
          {shaped ? 'Shaped Pattern' : 'Shapeless (Any Slots)'}
        </span>
      )}
      {typeof canCraftNow === 'boolean' && (
        <span
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border font-semibold ${
            canCraftNow
              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
              : needs3x3Table
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-slate-800/80 border-slate-700 text-slate-400'
          }`}
        >
          {canCraftNow ? (
            <>
              <Check className="w-3 h-3" /> Ready to Craft
            </>
          ) : needs3x3Table ? (
            <>
              <Lock className="w-3 h-3" /> Place 3×3 Table
            </>
          ) : (
            'Missing Ingredients'
          )}
        </span>
      )}
    </div>
  );
};
