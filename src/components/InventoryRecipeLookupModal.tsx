import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Flame,
  Hammer,
  Layers,
  Package,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ALCHEMICAL_RECIPES,
  AUTO_COOKER_RECIPES,
  CHEMICAL_WASHER_RECIPES,
  CRAFT_RECIPES,
  CRYSTAL_DISSOLVER_RECIPES,
  ENRICHMENT_RECIPES,
  FIREWOOD_SPLITTER_RECIPES,
  ITEMS,
  MACHINE_SPECS,
  PURIFICATION_RECIPES,
  RUNIC_RECIPES,
  SAG_MILL_RECIPES,
  SIEVE_DROP_TABLES,
  SMELT_RECIPES,
  SOUL_RECIPES,
  type SmeltRecipe,
} from '../data/catalog';
import {
  BOTANIA_INFUSION_RECIPES,
  CREATE_MIXER_RECIPES,
  CREATE_PRESS_RECIPES,
} from '../data/ftbRemakeData';
import { CRAFTING_TABLE_RECIPES, type CraftingTableRecipe } from '../data/minecraftModData';
import { FtbGearArtwork, isFtbGearOrToolItem } from './FtbGearArtwork';
import {
  getPatternIngredientList,
  MiniPatternGrid,
  RecipeFlowRow,
  RecipeIngredientBadge,
  RecipeRequirementPill,
} from './RecipeVisuals';
import type { ResourceItemId, SieveInputKind } from '../types/game';

interface InventoryEntryLite {
  id: ResourceItemId;
  qty: number;
}

interface InventoryRecipeLookupModalProps {
  inventoryItems: InventoryEntryLite[];
  initialItemId: ResourceItemId | null;
  is3x3Table: boolean;
  isCreative: boolean;
  getOwnedCount: (id: ResourceItemId) => number;
  canAutofillRecipe: (recipe: CraftingTableRecipe) => boolean;
  onAutofillRecipe: (recipe: CraftingTableRecipe) => void;
  onCraftFromGrid: (recipe: CraftingTableRecipe, times: number) => void;
  onClose: () => void;
}

interface ProcessRecipeEntry {
  key: string;
  station: string;
  name: string;
  inputs: { itemId: ResourceItemId; qty: number }[];
  outputId: ResourceItemId;
  outputQty: number;
  bonusOutputId?: ResourceItemId;
  bonusOutputQty?: number;
}

const MACHINE_RECIPE_GROUPS: { label: string; list: SmeltRecipe[] }[] = [
  { label: 'Induction Alloy Smelter', list: SMELT_RECIPES },
  { label: 'SAG Mill / Ore Crusher (2×)', list: SAG_MILL_RECIPES },
  { label: 'Enrichment Chamber (3×)', list: ENRICHMENT_RECIPES },
  { label: 'Purification Chamber (3×)', list: PURIFICATION_RECIPES },
  { label: 'Chemical Ore Washer (4×)', list: CHEMICAL_WASHER_RECIPES },
  { label: 'Crystal Ore Dissolver (5×)', list: CRYSTAL_DISSOLVER_RECIPES },
  { label: 'Sawmill / Timber Splitter', list: FIREWOOD_SPLITTER_RECIPES },
  { label: 'Create Mechanical Press', list: CREATE_PRESS_RECIPES },
  { label: 'Create Mechanical Mixer', list: CREATE_MIXER_RECIPES },
  { label: 'Foundry Auto-Cooker', list: AUTO_COOKER_RECIPES },
  { label: 'Alchemical Brewer', list: ALCHEMICAL_RECIPES },
  { label: 'Runic Infuser', list: RUNIC_RECIPES },
  { label: 'Soul / Essence Distiller', list: SOUL_RECIPES },
];

function analyzeItemRecipes(itemId: ResourceItemId) {
  const craftingTableProduces = CRAFTING_TABLE_RECIPES.filter((r) => r.outputId === itemId);
  const tableOutputIds = new Set(craftingTableProduces.map((r) => r.outputId));
  const handProduces = CRAFT_RECIPES.filter(
    (r) => r.outputId === itemId && !tableOutputIds.has(r.outputId)
  );

  const processProduces: ProcessRecipeEntry[] = [];
  const processUses: ProcessRecipeEntry[] = [];

  for (const grp of MACHINE_RECIPE_GROUPS) {
    for (const r of grp.list) {
      const inputs: { itemId: ResourceItemId; qty: number }[] = [
        { itemId: r.inputId, qty: r.inputQty },
      ];
      if (r.secondaryInputId && r.secondaryInputQty) {
        inputs.push({ itemId: r.secondaryInputId, qty: r.secondaryInputQty });
      }
      const entry: ProcessRecipeEntry = {
        key: `${grp.label}_${r.id}`,
        station: grp.label,
        name: r.name,
        inputs,
        outputId: r.outputId,
        outputQty: r.outputQty,
        bonusOutputId: r.bonusOutputId,
        bonusOutputQty: r.bonusOutputQty,
      };
      if (r.outputId === itemId || r.bonusOutputId === itemId) {
        processProduces.push(entry);
      }
      if (r.inputId === itemId || r.secondaryInputId === itemId) {
        processUses.push(entry);
      }
    }
  }

  for (const br of BOTANIA_INFUSION_RECIPES) {
    const stationName = `Botania ${MACHINE_SPECS[br.station]?.name || br.station} (${br.manaCost.toLocaleString()} Mana)`;
    const entry: ProcessRecipeEntry = {
      key: `bot_${br.id}`,
      station: stationName,
      name: br.name,
      inputs: br.inputs,
      outputId: br.outputId,
      outputQty: br.outputQty,
    };
    if (br.outputId === itemId) {
      processProduces.push(entry);
    }
    if (br.inputs.some((inp) => inp.itemId === itemId)) {
      processUses.push(entry);
    }
  }

  for (const inputKind of Object.keys(SIEVE_DROP_TABLES) as SieveInputKind[]) {
    for (const drop of SIEVE_DROP_TABLES[inputKind]) {
      const entry: ProcessRecipeEntry = {
        key: `sieve_${inputKind}_${drop.itemId}`,
        station: `Ex Nihilo Sieve (${drop.minMesh.toUpperCase()} Mesh · ${Math.round(drop.chance * 100)}%)`,
        name: `Sift ${ITEMS[inputKind]?.shortName || inputKind}`,
        inputs: [{ itemId: inputKind, qty: 1 }],
        outputId: drop.itemId,
        outputQty: drop.qtyMin,
      };
      if (drop.itemId === itemId) {
        processProduces.push(entry);
      }
      if (inputKind === itemId) {
        processUses.push(entry);
      }
    }
  }

  const craftingTableUses = CRAFTING_TABLE_RECIPES.filter((r) => r.pattern.includes(itemId));

  return {
    craftingTableProduces,
    handProduces,
    processProduces,
    craftingTableUses,
    processUses,
    totalMakeCount: craftingTableProduces.length + handProduces.length + processProduces.length,
    totalUseCount: craftingTableUses.length + processUses.length,
  };
}

export const InventoryRecipeLookupModal: React.FC<InventoryRecipeLookupModalProps> = ({
  inventoryItems,
  initialItemId,
  is3x3Table,
  isCreative,
  getOwnedCount,
  canAutofillRecipe,
  onAutofillRecipe,
  onCraftFromGrid,
  onClose,
}) => {
  const [selectedItemId, setSelectedItemId] = useState<ResourceItemId | null>(
    () => initialItemId || inventoryItems[0]?.id || null
  );
  const [itemFilter, setItemFilter] = useState('');
  const [viewTab, setViewTab] = useState<'make' | 'uses'>('make');

  const effectiveSelectedId =
    selectedItemId && ITEMS[selectedItemId]
      ? selectedItemId
      : inventoryItems[0]?.id || null;

  const filteredInventory = useMemo(() => {
    const q = itemFilter.trim().toLowerCase();
    return inventoryItems.filter(({ id }) => {
      const meta = ITEMS[id];
      if (!meta) return false;
      if (!q) return true;
      return (
        meta.name.toLowerCase().includes(q) ||
        meta.shortName.toLowerCase().includes(q) ||
        id.toLowerCase().includes(q)
      );
    });
  }, [inventoryItems, itemFilter]);

  const analysis = useMemo(
    () => (effectiveSelectedId ? analyzeItemRecipes(effectiveSelectedId) : null),
    [effectiveSelectedId]
  );

  // Automatically pick the most helpful tab whenever the player switches items
  useEffect(() => {
    if (!analysis) return;
    if (analysis.totalMakeCount > 0) {
      setViewTab('make');
    } else if (analysis.totalUseCount > 0) {
      setViewTab('uses');
    } else {
      setViewTab('make');
    }
  }, [effectiveSelectedId, analysis?.totalMakeCount, analysis?.totalUseCount]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const selectedMeta = effectiveSelectedId ? ITEMS[effectiveSelectedId] : null;
  const selectedOwned = effectiveSelectedId ? getOwnedCount(effectiveSelectedId) : 0;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className="mobile-sheet-panel ftb-panel w-full max-w-4xl h-[88dvh] sm:h-[82dvh] flex flex-col overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-sheet-handle" aria-hidden="true" />

        {/* Header */}
        <div className="shrink-0 px-3.5 sm:px-5 py-2.5 sm:py-3 border-b-2 border-[#171b22] bg-[#1e232c] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 ftb-slot flex items-center justify-center text-[#fbbf24] shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#f3f5f8] truncate">
                JEI Inventory Recipe Lookup
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                Pick any item in your inventory to view how to craft it or what it builds.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Inventory Recipe Lookup"
            className="min-h-[42px] min-w-[42px] sm:min-h-[36px] sm:min-w-[36px] ftb-slot hover:border-[#64748b] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Split: Inventory Picker + Recipe Inspector */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* Inventory Items List */}
          <div className="md:w-64 border-b-2 md:border-b-0 md:border-r-2 border-[#171b22] bg-[#181c23] p-2.5 flex flex-col gap-2 shrink-0 max-h-[30dvh] md:max-h-none min-h-0">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 px-0.5 shrink-0">
              <span className="inline-flex items-center gap-1 text-slate-200 font-semibold">
                <Package className="w-3.5 h-3.5 text-[#fbbf24]" />
                Your Inventory ({inventoryItems.length})
              </span>
            </div>
            <div className="relative shrink-0">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={itemFilter}
                onChange={(e) => setItemFilter(e.target.value)}
                placeholder="Filter inventory items..."
                aria-label="Filter inventory items"
                className="w-full pl-7 pr-7 py-1.5 ftb-slot text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#fbbf24]"
              />
              {itemFilter && (
                <button
                  type="button"
                  onClick={() => setItemFilter('')}
                  aria-label="Clear filter"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {filteredInventory.length === 0 ? (
              <div className="p-3 ftb-slot text-xs text-slate-400 text-center">
                {inventoryItems.length === 0
                  ? 'Your inventory is empty.'
                  : `No inventory items match "${itemFilter}".`}
              </div>
            ) : (
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y flex md:flex-col gap-1.5 overflow-x-auto md:overflow-x-hidden pr-0.5">
                {filteredInventory.map(({ id, qty }) => {
                  const meta = ITEMS[id];
                  if (!meta) return null;
                  const active = effectiveSelectedId === id;
                  const hasSprite = isFtbGearOrToolItem(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedItemId(id)}
                      className={`min-h-[42px] px-2.5 py-1.5 text-left border-2 flex items-center justify-between gap-2 shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2a2518] border-[#fbbf24] text-white'
                          : 'bg-[#1f242d] border-[#313845] text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {hasSprite ? (
                          <FtbGearArtwork visual={{ category: 'item', itemId: id }} size={18} />
                        ) : (
                          <span
                            className="w-4 h-4 border border-black/40 shrink-0"
                            style={{ backgroundColor: meta.color }}
                          />
                        )}
                        <span className="text-xs font-semibold truncate max-w-[125px]">
                          {meta.name}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] font-bold text-[#fbbf24] tabular-nums shrink-0">
                        ×{qty}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Pane: Selected Item Recipe Details */}
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#1e232c]">
            {effectiveSelectedId && selectedMeta && analysis ? (
              <>
                {/* Selected Item Header + Mode Tabs */}
                <div className="shrink-0 p-3.5 border-b-2 border-[#171b22] bg-[#222832] space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 ftb-slot flex items-center justify-center shrink-0">
                        {isFtbGearOrToolItem(effectiveSelectedId) ? (
                          <FtbGearArtwork
                            visual={{ category: 'item', itemId: effectiveSelectedId }}
                            size={24}
                          />
                        ) : (
                          <span
                            className="w-6 h-6 border border-black/40"
                            style={{ backgroundColor: selectedMeta.color }}
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-sm sm:text-base font-bold text-white truncate">
                          {selectedMeta.name}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 flex flex-wrap items-center gap-x-2">
                          <span className="text-[#fbbf24]">{selectedMeta.modSuite}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-cyan-300 tabular-nums">
                            Owned: {selectedOwned.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                  {selectedMeta.description && (
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {selectedMeta.description}
                    </p>
                  )}

                  {/* Switcher: How to Make vs Used In */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setViewTab('make')}
                      className={`min-h-[38px] px-3 py-1 text-xs font-bold border-2 inline-flex items-center gap-1.5 cursor-pointer ${
                        viewTab === 'make'
                          ? 'bg-[#2a2518] border-[#fbbf24] text-[#fde68a]'
                          : 'ftb-slot text-slate-300 hover:text-white'
                      }`}
                    >
                      <Hammer className="w-3.5 h-3.5" />
                      <span>How to Craft ({analysis.totalMakeCount})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewTab('uses')}
                      className={`min-h-[38px] px-3 py-1 text-xs font-bold border-2 inline-flex items-center gap-1.5 cursor-pointer ${
                        viewTab === 'uses'
                          ? 'bg-[#172530] border-[#38bdf8] text-[#bae6fd]'
                          : 'ftb-slot text-slate-300 hover:text-white'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Used to Craft ({analysis.totalUseCount})</span>
                    </button>
                  </div>
                </div>

                {/* Scrollable Recipes Body */}
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3.5 space-y-3">
                  {viewTab === 'make' ? (
                    analysis.totalMakeCount === 0 ? (
                      <div className="ftb-bevel-box p-4 space-y-2.5 text-xs text-slate-300">
                        <div className="font-bold text-[#fbbf24] flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4" />
                          Raw / Gathered Item
                        </div>
                        <p className="text-slate-400 leading-relaxed">
                          <strong>{selectedMeta.name}</strong> is gathered directly from the world,
                          mobs, or generators rather than crafted from another recipe.
                        </p>
                        {analysis.totalUseCount > 0 && (
                          <button
                            type="button"
                            onClick={() => setViewTab('uses')}
                            className="min-h-[38px] px-3 py-1.5 bg-[#0284c7] hover:bg-[#0ea5e9] border border-[#38bdf8]/50 text-white font-bold text-xs cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <Layers className="w-3.5 h-3.5" />
                            View {analysis.totalUseCount} Recipes Using {selectedMeta.shortName}
                          </button>
                        )}
                      </div>
                    ) : (
                      <>
                        {/* 3x3 / 2x2 Crafting Table Recipes */}
                        {analysis.craftingTableProduces.map((recipe) => {
                          const needs3x3 = !is3x3Table && !recipe.fitsIn2x2;
                          const craftable = canAutofillRecipe(recipe);
                          const ingredients = getPatternIngredientList(recipe.pattern);
                          return (
                            <div
                              key={recipe.id}
                              className="ftb-bevel-box p-3 space-y-2.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="text-xs font-bold text-[#fde68a] flex items-center gap-1.5">
                                  <Hammer className="w-3.5 h-3.5 text-[#fbbf24]" />
                                  <span>
                                    {recipe.outputQty}× {selectedMeta.name}
                                  </span>
                                </div>
                                <RecipeRequirementPill
                                  fitsIn2x2={recipe.fitsIn2x2}
                                  shaped={recipe.shaped}
                                  canCraftNow={craftable}
                                  needs3x3Table={needs3x3}
                                />
                              </div>

                              <div className="flex flex-wrap items-center gap-3">
                                <MiniPatternGrid
                                  recipe={recipe}
                                  getOwnedCount={getOwnedCount}
                                  size="sm"
                                />
                                <div className="flex-1 min-w-[160px] space-y-1.5">
                                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                                    Ingredients (Have / Need):
                                  </div>
                                  <div className="flex flex-wrap gap-1">
                                    {ingredients.map((ing) => (
                                      <RecipeIngredientBadge
                                        key={ing.itemId}
                                        itemId={ing.itemId}
                                        requiredQty={ing.qty}
                                        ownedQty={getOwnedCount(ing.itemId)}
                                        compact
                                      />
                                    ))}
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  disabled={needs3x3}
                                  onClick={() => {
                                    onAutofillRecipe(recipe);
                                    onClose();
                                  }}
                                  className={`min-h-[38px] flex-1 px-3 text-xs font-bold border inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                                    needs3x3
                                      ? 'bg-[#1a1e26] border-[#323946] text-slate-500 cursor-not-allowed'
                                      : craftable
                                        ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400 text-white'
                                        : 'bg-[#2a2518] hover:bg-[#362f1e] border-[#fbbf24]/60 text-[#fde68a]'
                                  }`}
                                >
                                  {needs3x3 ? (
                                    'Requires 3×3 Crafting Table'
                                  ) : craftable ? (
                                    <>
                                      <Check className="w-3.5 h-3.5" /> Autofill Grid
                                    </>
                                  ) : (
                                    <>
                                      <Plus className="w-3.5 h-3.5" /> Load Pattern in Grid
                                    </>
                                  )}
                                </button>
                                {(craftable || isCreative) && !needs3x3 && (
                                  <button
                                    type="button"
                                    onClick={() => onCraftFromGrid(recipe, 1)}
                                    className="min-h-[38px] px-3.5 bg-[#d97706] hover:bg-[#f59e0b] border border-[#fbbf24] text-[#111419] text-xs font-bold cursor-pointer whitespace-nowrap"
                                  >
                                    Craft {recipe.outputQty}×
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {/* Hand / AE2 Terminal Craft Recipes */}
                        {analysis.handProduces.map((r) => (
                          <div key={r.id} className="ftb-bevel-box p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-sky-300">
                                AE2 / Hand Craft · {r.modSuite}
                              </span>
                              <span className="font-mono text-[10px] text-slate-400">
                                {r.outputQty}× output
                              </span>
                            </div>
                            <RecipeFlowRow
                              inputs={r.inputs}
                              outputId={r.outputId}
                              outputQty={r.outputQty}
                              getOwnedCount={getOwnedCount}
                              compact
                            />
                          </div>
                        ))}

                        {/* Smelting & Machine Processing Recipes */}
                        {analysis.processProduces.map((pr) => (
                          <div key={pr.key} className="ftb-bevel-box p-3 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-orange-300 flex items-center gap-1.5">
                                <Flame className="w-3.5 h-3.5 shrink-0" />
                                {pr.station}
                              </span>
                              <span className="font-mono text-[10px] text-slate-400">
                                {pr.name}
                              </span>
                            </div>
                            <RecipeFlowRow
                              inputs={pr.inputs}
                              outputId={pr.outputId}
                              outputQty={pr.outputQty}
                              bonusOutputId={pr.bonusOutputId}
                              bonusOutputQty={pr.bonusOutputQty}
                              getOwnedCount={getOwnedCount}
                              compact
                            />
                          </div>
                        ))}
                      </>
                    )
                  ) : analysis.totalUseCount === 0 ? (
                    <div className="ftb-bevel-box p-4 text-xs text-slate-400">
                      <strong>{selectedMeta.name}</strong> is a finished item or consumable and is
                      not required as an ingredient in another recipe.
                    </div>
                  ) : (
                    <>
                      {analysis.craftingTableUses.map((recipe) => {
                        const outMeta = ITEMS[recipe.outputId];
                        const needs3x3 = !is3x3Table && !recipe.fitsIn2x2;
                        const craftable = canAutofillRecipe(recipe);
                        const ingredients = getPatternIngredientList(recipe.pattern);
                        return (
                          <div key={recipe.id} className="ftb-bevel-box p-3 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="w-4 h-4 border border-black/40 shrink-0"
                                  style={{ backgroundColor: outMeta?.color || '#38bdf8' }}
                                />
                                <span className="text-xs font-bold text-slate-100 truncate">
                                  {recipe.outputQty}× {outMeta?.name || recipe.name}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={needs3x3}
                                  onClick={() => {
                                    onAutofillRecipe(recipe);
                                    onClose();
                                  }}
                                  className={`px-2.5 py-1 text-[11px] font-bold border cursor-pointer ${
                                    needs3x3
                                      ? 'bg-[#1a1e26] border-[#323946] text-slate-500 cursor-not-allowed'
                                      : craftable
                                        ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400 text-white'
                                        : 'bg-[#2a2518] hover:bg-[#362f1e] border-[#fbbf24]/60 text-[#fde68a]'
                                  }`}
                                >
                                  {needs3x3 ? 'Needs 3×3' : craftable ? 'Autofill' : 'Load'}
                                </button>
                                {(craftable || isCreative) && !needs3x3 && (
                                  <button
                                    type="button"
                                    onClick={() => onCraftFromGrid(recipe, 1)}
                                    className="px-2.5 py-1 bg-[#d97706] hover:bg-[#f59e0b] border border-[#fbbf24] text-[#111419] text-[11px] font-bold cursor-pointer"
                                  >
                                    Craft
                                  </button>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {ingredients.map((ing) => (
                                <RecipeIngredientBadge
                                  key={ing.itemId}
                                  itemId={ing.itemId}
                                  requiredQty={ing.qty}
                                  ownedQty={getOwnedCount(ing.itemId)}
                                  compact
                                />
                              ))}
                            </div>
                          </div>
                        );
                      })}

                      {analysis.processUses.map((pr) => (
                        <div key={pr.key} className="ftb-bevel-box p-3 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-orange-300 flex items-center gap-1.5">
                              <Flame className="w-3.5 h-3.5 shrink-0" />
                              {pr.station}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">{pr.name}</span>
                          </div>
                          <RecipeFlowRow
                            inputs={pr.inputs}
                            outputId={pr.outputId}
                            outputQty={pr.outputQty}
                            bonusOutputId={pr.bonusOutputId}
                            bonusOutputQty={pr.bonusOutputQty}
                            getOwnedCount={getOwnedCount}
                            compact
                          />
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center p-6 text-xs text-slate-400 text-center">
                Gather or mine any item into your inventory to inspect its crafting recipes and uses.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
