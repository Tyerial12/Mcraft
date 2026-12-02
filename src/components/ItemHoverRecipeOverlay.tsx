import React, { useMemo } from 'react';
import {
  ArrowRight,
  Check,
  Cpu,
  Flame,
  Hammer,
  Layers,
  Shield,
  Sparkles,
  Sword,
  Zap,
} from 'lucide-react';
import {
  ALCHEMICAL_RECIPES,
  AUTO_COOKER_RECIPES,
  CRAFT_RECIPES,
  ENRICHMENT_RECIPES,
  FIREWOOD_SPLITTER_RECIPES,
  ITEMS,
  MACHINE_SPECS,
  RUNIC_RECIPES,
  SAG_MILL_RECIPES,
  SMELT_RECIPES,
  SOUL_RECIPES,
  type SmeltRecipe,
} from '../data/catalog';
import { CRAFTING_TABLE_RECIPES } from '../data/minecraftModData';
import { getEquipmentItemSpec, getGearDurabilityStatus } from '../data/equipmentSlots';
import { normalizeMachineKind } from '../engine/powerGrid';
import { FtbGearArtwork, isFtbGearOrToolItem } from './FtbGearArtwork';
import { getPatternIngredientList } from './RecipeVisuals';
import type {
  CharacterProfile,
  MachineKind,
  PlacedMachine,
  ResourceItemId,
} from '../types/game';

interface ItemHoverRecipeOverlayProps {
  itemId: ResourceItemId | null;
  anchorRect?: { x: number; y: number } | null;
  character: CharacterProfile;
  storageInventory?: Partial<Record<ResourceItemId, number>>;
  machines?: PlacedMachine[];
  isCreative?: boolean;
}

interface MachineRecipeMatch {
  machineKind: MachineKind;
  machineName: string;
  recipe: SmeltRecipe;
  role: 'produces' | 'consumes';
}

const MACHINE_RECIPE_SOURCES: {
  kind: MachineKind;
  name: string;
  list: SmeltRecipe[];
}[] = [
  { kind: 'alloy_smelter', name: 'Induction Alloy Smelter', list: SMELT_RECIPES },
  { kind: 'sag_mill', name: 'Rotary Ore Crusher', list: SAG_MILL_RECIPES },
  { kind: 'enrichment_chamber', name: 'Enrichment Chamber', list: ENRICHMENT_RECIPES },
  { kind: 'firewood_splitter', name: 'Firewood Splitter', list: FIREWOOD_SPLITTER_RECIPES },
  { kind: 'alchemical_brewer', name: 'Alchemical Brewer', list: ALCHEMICAL_RECIPES },
  { kind: 'runic_infuser', name: 'Runic Infuser', list: RUNIC_RECIPES },
  { kind: 'soul_extractor', name: 'Soul Extractor', list: SOUL_RECIPES },
  { kind: 'auto_cooker', name: 'Foundry Auto-Cooker', list: AUTO_COOKER_RECIPES },
];

export const ItemHoverRecipeOverlay: React.FC<ItemHoverRecipeOverlayProps> = ({
  itemId,
  anchorRect,
  character,
  storageInventory = {},
  machines = [],
  isCreative = false,
}) => {
  const getOwnedCount = (id: ResourceItemId): number =>
    (character.inventory[id] || 0) + (storageInventory[id] || 0);

  const analysis = useMemo(() => {
    if (!itemId) return null;
    const meta = ITEMS[itemId];
    if (!meta) return null;

    // 1. Primary 3x3 / 2x2 Crafting Table recipe producing this item
    const tableRecipe = CRAFTING_TABLE_RECIPES.find((r) => r.outputId === itemId) || null;
    const tableIngredients = tableRecipe
      ? getPatternIngredientList(tableRecipe.pattern)
      : [];

    // 2. Vault / Hand CraftRecipe fallback producing this item
    const handRecipe =
      !tableRecipe ? CRAFT_RECIPES.find((r) => r.outputId === itemId) || null : null;

    // 3. Machine processing / smelting recipes that PRODUCE or CONSUME this item
    const machineMatches: MachineRecipeMatch[] = [];
    for (const src of MACHINE_RECIPE_SOURCES) {
      for (const r of src.list) {
        if (r.outputId === itemId || r.bonusOutputId === itemId) {
          machineMatches.push({
            machineKind: src.kind,
            machineName: src.name,
            recipe: r,
            role: 'produces',
          });
        } else if (r.inputId === itemId || r.secondaryInputId === itemId) {
          machineMatches.push({
            machineKind: src.kind,
            machineName: src.name,
            recipe: r,
            role: 'consumes',
          });
        }
      }
    }

    // 4. Placed machines in the world relevant to this item:
    // - Either the item itself IS a machine kind (e.g. hovering alloy_smelter shows your placed Alloy Smelters)
    // - Or a placed machine runs recipes that produce/consume this item or holds it in outputBuffer/furnace
    const relevantKinds = new Set<MachineKind>();
    if (MACHINE_SPECS[itemId as MachineKind]) {
      relevantKinds.add(normalizeMachineKind(itemId as MachineKind));
    }
    for (const mm of machineMatches) {
      relevantKinds.add(normalizeMachineKind(mm.machineKind));
    }

    const activeMachines = machines.filter((m) => {
      const norm = normalizeMachineKind(m.kind);
      if (relevantKinds.has(norm)) return true;
      if ((m.outputBuffer?.[itemId] || 0) > 0) return true;
      if ((m.containerInventory?.[itemId] || 0) > 0) return true;
      if (m.furnaceInputId === itemId) return true;
      return false;
    });

    // 5. Used-in crafting recipes (up to 4 notable items crafted from this resource)
    const usedInCrafting = CRAFTING_TABLE_RECIPES.filter((r) =>
      r.pattern.includes(itemId)
    ).slice(0, 4);

    return {
      meta,
      tableRecipe,
      tableIngredients,
      handRecipe,
      machineMatches: machineMatches.slice(0, 3),
      activeMachines: activeMachines.slice(0, 4),
      totalMatchingMachines: activeMachines.length,
      usedInCrafting,
    };
  }, [itemId, machines]);

  if (!itemId || !analysis) return null;

  const {
    meta,
    tableRecipe,
    tableIngredients,
    handRecipe,
    machineMatches,
    activeMachines,
    totalMatchingMachines,
    usedInCrafting,
  } = analysis;

  const inBag = character.inventory[itemId] || 0;
  const inVault = storageInventory[itemId] || 0;
  const equipSpec = getEquipmentItemSpec(itemId);
  const durStatus = getGearDurabilityStatus(character, itemId);
  const machineSpec = MACHINE_SPECS[itemId as MachineKind] || null;

  // Compute safe viewport position if cursor coordinates are supplied, else dock cleanly bottom-right
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const floatingStyle: React.CSSProperties = anchorRect
    ? {
        left: Math.max(12, Math.min(anchorRect.x + 18, vw - 368)),
        top: Math.max(12, Math.min(anchorRect.y - 16, vh - 430)),
      }
    : {
        right: 18,
        bottom: 18,
      };

  const primaryIngredients =
    tableIngredients.length > 0
      ? tableIngredients
      : handRecipe
        ? handRecipe.inputs
        : [];

  return (
    <div
      style={floatingStyle}
      className="pointer-events-none fixed z-[75] w-[348px] max-w-[94vw] rounded-xl bg-[#0a0f18]/95 backdrop-blur-md border border-amber-500/45 shadow-[0_16px_40px_rgba(0,0,0,0.88)] p-3 text-slate-100 space-y-2.5 transition-opacity duration-150"
    >
      {/* Item Header + Stock Counts */}
      <div className="flex items-start justify-between gap-2.5 pb-2 border-b border-slate-800/90">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#131c2b] border border-slate-700 flex items-center justify-center shrink-0">
            {isFtbGearOrToolItem(itemId) ? (
              <FtbGearArtwork visual={{ category: 'item', itemId }} size={24} />
            ) : (
              <span
                className="w-5 h-5 rounded-sm border border-black/40"
                style={{ backgroundColor: meta.color }}
              />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate">{meta.name}</div>
            <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
              <span className="text-amber-300 font-medium">{meta.modSuite}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{meta.category}</span>
            </div>
          </div>
        </div>
        <div className="text-right font-mono text-[10px] tabular-nums shrink-0">
          <div className="text-slate-200">
            Bag: <strong className="text-amber-300">{inBag}</strong>
          </div>
          <div className="text-slate-400">
            Vault: <strong className="text-sky-300">{inVault}</strong>
          </div>
        </div>
      </div>

      {/* Equipment / Durability or Machine Power Spec Readout */}
      {equipSpec && (
        <div className="flex items-center justify-between gap-2 text-[10px] px-2 py-1 rounded-lg bg-[#121a28] border border-slate-800">
          <span className="text-sky-300 font-semibold flex items-center gap-1 truncate">
            {equipSpec.category === 'weapon' ? (
              <Sword className="w-3 h-3 text-rose-400 shrink-0" />
            ) : equipSpec.category === 'ring' ? (
              <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
            ) : (
              <Shield className="w-3 h-3 text-sky-400 shrink-0" />
            )}
            {equipSpec.shortBonus}
          </span>
          {durStatus.poweredByFe ? (
            <span className="font-mono text-amber-300 font-semibold shrink-0">
              ⚡ FE Unbreakable
            </span>
          ) : durStatus.hasDurability ? (
            <span
              className="font-mono font-bold tabular-nums shrink-0"
              style={{ color: durStatus.barColorHex }}
            >
              {durStatus.current}/{durStatus.max} DUR
            </span>
          ) : null}
        </div>
      )}

      {machineSpec && (
        <div className="flex items-center justify-between gap-2 text-[10px] px-2 py-1 rounded-lg bg-[#121a28] border border-slate-800 font-mono tabular-nums">
          <span className="text-cyan-300 flex items-center gap-1">
            <Zap className="w-3 h-3 shrink-0" />
            {machineSpec.generationKw > 0
              ? `Generates +${machineSpec.generationKw} FE/t`
              : machineSpec.consumeKw > 0
                ? `Consumes ${machineSpec.consumeKw} FE/t`
                : '0 FE/t Passive'}
          </span>
          <span className="text-slate-400">Cycle: {machineSpec.cycleSeconds}s</span>
        </div>
      )}

      {/* Required Crafting Resources & Mini 3x3 Blueprint */}
      {primaryIngredients.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-semibold text-amber-300 flex items-center gap-1">
              <Hammer className="w-3 h-3" />
              Required Crafting Resources
            </span>
            <span className="font-mono text-slate-400">
              {tableRecipe
                ? tableRecipe.fitsIn2x2
                  ? '2×2 / 3×3 Grid'
                  : '3×3 Table'
                : 'Vault Pattern'}
            </span>
          </div>

          <div className="flex items-start gap-2.5 p-2 rounded-lg bg-[#111826] border border-slate-800/90">
            {tableRecipe && (
              <div className="grid grid-cols-3 gap-0.5 p-1 rounded bg-[#070b12] border border-slate-800 shrink-0">
                {Array.from({ length: 9 }).map((_, idx) => {
                  const cellId = tableRecipe.pattern[idx] ?? null;
                  const cellMeta = cellId ? ITEMS[cellId] : null;
                  return (
                    <div
                      key={idx}
                      className="w-4 h-4 rounded-xs bg-[#111826] border border-slate-800/80 flex items-center justify-center"
                    >
                      {cellMeta ? (
                        <span
                          className="w-2.5 h-2.5 rounded-xs"
                          style={{ backgroundColor: cellMeta.color }}
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex-1 min-w-0 space-y-1">
              {primaryIngredients.map((ing, ingIdx) => {
                const ingMeta = ITEMS[ing.itemId];
                const have = getOwnedCount(ing.itemId);
                const pct = isCreative
                  ? 100
                  : Math.min(100, Math.round((have / Math.max(1, ing.qty)) * 100));
                const ready = isCreative || have >= ing.qty;
                return (
                  <div key={`${ing.itemId}-${ingIdx}`} className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px] gap-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-xs border border-black/40 shrink-0"
                          style={{ backgroundColor: ingMeta?.color || '#64748b' }}
                        />
                        <span className="text-slate-200 truncate">
                          {ingMeta?.shortName || ing.itemId}
                        </span>
                      </div>
                      <span
                        className={`font-mono tabular-nums font-semibold shrink-0 ${
                          ready ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {isCreative ? '∞' : have}/{ing.qty}
                      </span>
                    </div>
                    <div className="w-full h-1 rounded-full bg-[#070b12] overflow-hidden">
                      <div
                        className={`h-full transition-all duration-150 ${
                          ready ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Smelting & Machine Processing Recipes (Produces or Consumes this item) */}
      {machineMatches.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[10px] font-semibold text-orange-300 flex items-center gap-1">
            <Flame className="w-3 h-3" />
            Smelting &amp; Machine Processing
          </div>
          <div className="space-y-1">
            {machineMatches.map(({ machineName, recipe, role }, matchIdx) => {
              const in1 = ITEMS[recipe.inputId];
              const in2 = recipe.secondaryInputId ? ITEMS[recipe.secondaryInputId] : null;
              const out = ITEMS[recipe.outputId];
              const have1 = getOwnedCount(recipe.inputId);
              const have2 = recipe.secondaryInputId
                ? getOwnedCount(recipe.secondaryInputId)
                : 0;
              const canRun =
                isCreative ||
                (have1 >= recipe.inputQty &&
                  (!recipe.secondaryInputId ||
                    have2 >= (recipe.secondaryInputQty || 1)));
              return (
                <div
                  key={`${machineName}-${recipe.id}-${role}-${matchIdx}`}
                  className="p-1.5 rounded-lg bg-[#111826] border border-slate-800/90 text-[10px] space-y-1"
                >
                  <div className="flex items-center justify-between text-[9px] text-slate-400">
                    <span className="font-semibold text-orange-200 truncate">
                      {machineName}
                    </span>
                    <span
                      className={`font-mono ${
                        canRun ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {role === 'produces' ? 'Smelts To' : 'Processed In'} ·{' '}
                      {canRun ? 'Inputs Ready' : 'Need Inputs'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1 font-mono tabular-nums">
                    <div className="flex items-center gap-1 min-w-0 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: in1?.color || '#94a3b8' }}
                      />
                      <span
                        className={
                          isCreative || have1 >= recipe.inputQty
                            ? 'text-emerald-300'
                            : 'text-rose-300'
                        }
                      >
                        {have1}/{recipe.inputQty} {in1?.shortName}
                      </span>
                      {in2 && (
                        <>
                          <span className="text-slate-500">+</span>
                          <span
                            className={
                              isCreative || have2 >= (recipe.secondaryInputQty || 1)
                                ? 'text-emerald-300'
                                : 'text-rose-300'
                            }
                          >
                            {have2}/{recipe.secondaryInputQty || 1} {in2.shortName}
                          </span>
                        </>
                      )}
                    </div>
                    <ArrowRight className="w-3 h-3 text-amber-400 shrink-0" />
                    <div className="flex items-center gap-1 shrink-0 text-amber-200 font-semibold">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: out?.color || '#f59e0b' }}
                      />
                      <span>
                        {recipe.outputQty}× {out?.shortName}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Live Placed Machine Crafting Progress (Real-Time Progress Bars, FE & Output Buffers) */}
      {activeMachines.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-semibold text-cyan-300 flex items-center gap-1">
              <Cpu className="w-3 h-3" />
              Live Machine Progress ({totalMatchingMachines} placed)
            </span>
            <span className="font-mono text-[9px] text-slate-400">Real-Time Status</span>
          </div>
          <div className="space-y-1">
            {activeMachines.map((m) => {
              const norm = normalizeMachineKind(m.kind);
              const spec = MACHINE_SPECS[norm] || MACHINE_SPECS.coal_generator;
              const prog = Math.min(100, Math.max(0, Math.round(m.progress || 0)));
              const fePct =
                m.maxEnergy > 0
                  ? Math.min(100, Math.round((m.storedEnergy / m.maxEnergy) * 100))
                  : 100;
              const outCount = Object.values(m.outputBuffer || {}).reduce(
                (acc, v) => acc + (v || 0),
                0
              );
              const itemBuffered =
                (m.outputBuffer?.[itemId] || 0) +
                (m.containerInventory?.[itemId] || 0);
              return (
                <div
                  key={m.id}
                  className="p-1.5 rounded-lg bg-[#111826] border border-cyan-500/30 space-y-1"
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-semibold text-slate-100 truncate">
                      {spec?.name || norm}{' '}
                      <span className="font-mono text-[9px] text-slate-400">
                        ({m.x},{m.y},{m.z})
                      </span>
                    </span>
                    <span
                      className={`font-mono text-[9px] font-semibold ${
                        !m.enabled
                          ? 'text-slate-500'
                          : prog > 0
                            ? 'text-emerald-300'
                            : 'text-cyan-300'
                      }`}
                    >
                      {!m.enabled
                        ? 'Paused'
                        : prog > 0
                          ? `Crafting ${prog}%`
                          : 'Active / Ready'}
                    </span>
                  </div>
                  {/* Machine Cycle Progress Bar */}
                  <div className="w-full h-1.5 rounded-full bg-[#070b12] border border-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-200"
                      style={{ width: `${Math.max(m.enabled ? 6 : 0, prog)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 tabular-nums">
                    <span>
                      FE: {Math.round(m.storedEnergy)}/{m.maxEnergy} ({fePct}%)
                    </span>
                    <span>
                      {itemBuffered > 0
                        ? `${itemBuffered}× ${meta.shortName} in buffer`
                        : `Output Buffer: ${outCount} items`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Used as Ingredient In (Quick Chain Preview) */}
      {usedInCrafting.length > 0 && primaryIngredients.length === 0 && (
        <div className="space-y-1">
          <div className="text-[10px] font-semibold text-slate-300 flex items-center gap-1">
            <Layers className="w-3 h-3 text-sky-400" />
            Used to Craft
          </div>
          <div className="flex flex-wrap gap-1">
            {usedInCrafting.map((r) => {
              const outMeta = ITEMS[r.outputId];
              const canMake = getPatternIngredientList(r.pattern).every(
                (i) => isCreative || getOwnedCount(i.itemId) >= i.qty
              );
              return (
                <div
                  key={r.id}
                  className={`px-1.5 py-0.5 rounded border text-[9px] flex items-center gap-1 ${
                    canMake
                      ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-200'
                      : 'bg-[#111826] border-slate-800 text-slate-300'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-xs shrink-0"
                    style={{ backgroundColor: outMeta?.color || '#94a3b8' }}
                  />
                  <span className="truncate max-w-[110px]">
                    {outMeta?.shortName || r.name}
                  </span>
                  {canMake && <Check className="w-2.5 h-2.5 text-emerald-400 shrink-0" />}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
