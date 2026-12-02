import React, { useMemo, useState } from 'react';
import {
  Anvil,
  ArrowRight,
  Flame,
  Hammer,
  Plus,
  Search,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { CRAFT_RECIPES, ITEMS, type CraftRecipe } from '../data/catalog';
import {
  getItemEmcValue,
  MOLTEN_METAL_SPECS,
  SMELTERY_ALLOY_RECIPES,
  SMELTERY_CAST_RECIPES,
  SMELTERY_MELT_RECIPES,
  VANILLA_ENCHANT_SPECS,
  VANILLA_FURNACE_FUELS,
  VANILLA_FURNACE_SMELTS,
} from '../data/ftbMinecraftData';
import type {
  MinecraftEnchantId,
  MoltenMetalId,
  PlacedMachine,
  ResourceItemId,
} from '../types/game';

export type WorkstationTab =
  | 'crafting'
  | 'furnace'
  | 'enchanting'
  | 'anvil'
  | 'transmutation'
  | 'smeltery';

interface MinecraftWorkstationModalProps {
  open: boolean;
  initialTab: WorkstationTab;
  onClose: () => void;
  inventory: Partial<Record<ResourceItemId, number>>;
  storageInventory: Partial<Record<ResourceItemId, number>>;
  hasMeNetwork: boolean;
  xpLevel: number;
  emcBalance: number;
  learnedEmcItems: ResourceItemId[];
  bookshelfCount: number;
  activeMachine: PlacedMachine | null;
  pickaxeEnchants: Partial<Record<MinecraftEnchantId, number>>;
  swordEnchants: Partial<Record<MinecraftEnchantId, number>>;
  armorEnchants: Partial<Record<MinecraftEnchantId, number>>;
  onCraftRecipe: (recipeId: string, times?: number) => void;
  onFurnaceSmelt: (inputId: ResourceItemId, fuelId: ResourceItemId, count: number) => void;
  onApplyEnchant: (
    target: 'pickaxe' | 'sword' | 'armor',
    enchantId: MinecraftEnchantId,
    xpCost: number,
    lapisCost: number
  ) => void;
  onAnvilRepair: (target: 'pickaxe' | 'sword' | 'armor', xpCost: number) => void;
  onBurnItemForEmc: (itemId: ResourceItemId, qty: number) => void;
  onTransmuteFromEmc: (itemId: ResourceItemId, qty: number) => void;
  onSmelteryAddLava: () => void;
  onSmelteryMeltOre: (oreId: ResourceItemId) => void;
  onSmelteryAlloy: (alloyId: string) => void;
  onSmelteryCast: (castId: string) => void;
}

export const MinecraftWorkstationModal: React.FC<MinecraftWorkstationModalProps> = ({
  open,
  initialTab,
  onClose,
  inventory,
  storageInventory,
  hasMeNetwork,
  xpLevel,
  emcBalance,
  learnedEmcItems,
  bookshelfCount,
  activeMachine,
  pickaxeEnchants,
  swordEnchants,
  armorEnchants,
  onCraftRecipe,
  onFurnaceSmelt,
  onApplyEnchant,
  onAnvilRepair,
  onBurnItemForEmc,
  onTransmuteFromEmc,
  onSmelteryAddLava,
  onSmelteryMeltOre,
  onSmelteryAlloy,
  onSmelteryCast,
}) => {
  const [tab, setTab] = useState<WorkstationTab>(initialTab);
  const [grid, setGrid] = useState<(ResourceItemId | null)[]>(Array(9).fill(null));
  const [selectedBrushItem, setSelectedBrushItem] = useState<ResourceItemId | null>(null);
  const [jeiSearch, setJeiSearch] = useState('');
  const [jeiSelectedRecipe, setJeiSelectedRecipe] = useState<CraftRecipe | null>(null);
  const [jeiMode, setJeiMode] = useState<'recipes' | 'uses'>('recipes');
  const [furnaceInput, setFurnaceInput] = useState<ResourceItemId>('iron_ore');
  const [furnaceFuel, setFurnaceFuel] = useState<ResourceItemId>('coal');
  const [enchantTarget, setEnchantTarget] = useState<'pickaxe' | 'sword' | 'armor'>('pickaxe');
  const [emcSearch, setEmcSearch] = useState('');

  React.useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  const combinedCount = (itemId: ResourceItemId): number =>
    (inventory[itemId] || 0) + (hasMeNetwork ? storageInventory[itemId] || 0 : 0);

  // Match 3x3 grid contents to a CraftRecipe (shapeless bag matcher so every FTB recipe works effortlessly!)
  const matchedRecipe = useMemo(() => {
    const bag = new Map<ResourceItemId, number>();
    for (const cell of grid) {
      if (!cell) continue;
      bag.set(cell, (bag.get(cell) || 0) + 1);
    }
    if (bag.size === 0) return null;
    for (const rec of CRAFT_RECIPES) {
      if (rec.inputs.length === 0) continue;
      const reqMap = new Map<ResourceItemId, number>();
      for (const inp of rec.inputs) {
        reqMap.set(inp.itemId, (reqMap.get(inp.itemId) || 0) + inp.qty);
      }
      if (reqMap.size !== bag.size) continue;
      let exact = true;
      for (const [k, v] of reqMap.entries()) {
        if ((bag.get(k) || 0) < Math.min(9, v)) {
          exact = false;
          break;
        }
      }
      if (exact) return rec;
    }
    return null;
  }, [grid]);

  const jeiRecipes = useMemo(() => {
    const q = jeiSearch.trim().toLowerCase();
    return CRAFT_RECIPES.filter((r) => {
      if (!q) return true;
      const outName = (ITEMS[r.outputId]?.name || r.outputId).toLowerCase();
      const ingMatch = r.inputs.some((inp) =>
        (ITEMS[inp.itemId]?.name || inp.itemId).toLowerCase().includes(q)
      );
      if (jeiMode === 'uses') {
        return ingMatch;
      }
      return outName.includes(q) || r.name.toLowerCase().includes(q) || ingMatch;
    }).slice(0, 80);
  }, [jeiSearch, jeiMode]);

  const availableBagItems = useMemo(() => {
    return (Object.keys(ITEMS) as ResourceItemId[])
      .filter((id) => combinedCount(id) > 0)
      .sort((a, b) => combinedCount(b) - combinedCount(a));
  }, [inventory, storageInventory, hasMeNetwork]);

  const smeltableItems = useMemo(
    () =>
      VANILLA_FURNACE_SMELTS.map((s) => s.inputId).filter(
        (id) => (inventory[id] || 0) > 0
      ),
    [inventory]
  );

  const fuelItems = useMemo(
    () =>
      (Object.keys(VANILLA_FURNACE_FUELS) as ResourceItemId[]).filter(
        (id) => (inventory[id] || 0) > 0
      ),
    [inventory]
  );

  const filteredLearnedEmc = useMemo(() => {
    const q = emcSearch.trim().toLowerCase();
    const list = learnedEmcItems.filter((id) => getItemEmcValue(id) > 0);
    return list
      .filter((id) => !q || (ITEMS[id]?.name || id).toLowerCase().includes(q))
      .sort((a, b) => getItemEmcValue(b) - getItemEmcValue(a));
  }, [learnedEmcItems, emcSearch]);

  if (!open) return null;

  const autofillRecipeToGrid = (rec: CraftRecipe) => {
    const next: (ResourceItemId | null)[] = Array(9).fill(null);
    let idx = 0;
    for (const inp of rec.inputs) {
      const slotsToUse = Math.min(9 - idx, Math.max(1, Math.min(inp.qty, 4)));
      for (let s = 0; s < slotsToUse && idx < 9; s++) {
        next[idx++] = inp.itemId;
      }
    }
    setGrid(next);
    setJeiSelectedRecipe(rec);
    setTab('crafting');
  };

  const canCraftRecipeNow = (rec: CraftRecipe): boolean =>
    rec.inputs.every((inp) => combinedCount(inp.itemId) >= inp.qty);

  const smelteryFluids = activeMachine?.smelteryFluids || {};
  const smelteryFuelMb = activeMachine?.smelteryFuelMb ?? 1000;
  const totalMoltenMb = (Object.values(smelteryFluids) as (number | undefined)[]).reduce<number>(
    (s, v) => s + (v || 0),
    0
  );

  const activeEnchants =
    enchantTarget === 'pickaxe'
      ? pickaxeEnchants
      : enchantTarget === 'sword'
        ? swordEnchants
        : armorEnchants;

  const lapisCount = combinedCount('lapis_lazuli');
  const enchPowerBonus = Math.min(15, bookshelfCount);

  return (
    <div className="mobile-sheet-backdrop" onClick={onClose}>
      <div
        className="mobile-sheet-panel flex h-[92dvh] sm:h-[min(86dvh,720px)] w-full max-w-6xl flex-col border border-slate-700 bg-[#0d1118] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-sheet-handle" aria-hidden="true" />
        {/* Top Bar with Workstation Tabs */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-3 sm:px-4 py-2 shrink-0">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar touch-pan-x min-w-0 flex-1">
            {(
              [
                { id: 'crafting', label: 'Crafting 3×3', icon: Hammer },
                { id: 'furnace', label: 'Furnace', icon: Flame },
                { id: 'enchanting', label: 'Enchanting', icon: Sparkles },
                { id: 'anvil', label: 'Anvil', icon: Anvil },
                { id: 'transmutation', label: 'ProjectE EMC', icon: Wand2 },
                { id: 'smeltery', label: 'Tinkers Smeltery', icon: Flame },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`min-h-[42px] sm:min-h-[34px] shrink-0 whitespace-nowrap flex items-center gap-1.5 border px-3 py-1.5 font-['Oxanium'] text-xs font-bold tracking-wide transition-colors cursor-pointer ${
                    tab === t.id
                      ? 'border-emerald-500 bg-emerald-950/90 text-emerald-300'
                      : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  {t.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Workstation"
            className="flex min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] shrink-0 items-center justify-center border border-slate-700 bg-slate-900 text-slate-300 hover:text-white cursor-pointer"
            title="Close (Esc)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Main Split Body: Active Workstation Left + Docked JEI Sidebar Right */}
        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1fr_320px]">
          {/* Left Pane */}
          <div className="min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3.5 sm:p-5">
            {tab === 'crafting' && (
              <div className="space-y-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-emerald-400" />
                  <input
                    type="text"
                    value={jeiSearch}
                    onChange={(e) => setJeiSearch(e.target.value)}
                    placeholder="Search crafting recipes by name, output item, or ingredient..."
                    aria-label="Search crafting recipes"
                    className="w-full border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-8 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                  {jeiSearch && (
                    <button
                      type="button"
                      onClick={() => setJeiSearch('')}
                      title="Clear recipe search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex flex-col items-center justify-center gap-6 border border-slate-800 bg-slate-900/60 p-5 sm:flex-row">
                  {/* 3x3 Crafting Matrix */}
                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                      <span className="font-['Oxanium'] font-bold uppercase text-slate-200">
                        3×3 Crafting Grid
                      </span>
                      <button
                        onClick={() => {
                          setGrid(Array(9).fill(null));
                          setJeiSelectedRecipe(null);
                        }}
                        className="font-mono text-[11px] text-rose-400 hover:underline"
                      >
                        Clear Grid
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 bg-slate-950 p-2 border border-slate-700">
                      {grid.map((cell, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            const next = [...grid];
                            next[i] = cell && !selectedBrushItem ? null : selectedBrushItem;
                            setGrid(next);
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            const next = [...grid];
                            next[i] = null;
                            setGrid(next);
                          }}
                          className="flex h-16 w-16 flex-col items-center justify-center border border-slate-700 bg-slate-900 p-1 text-center hover:border-emerald-400"
                          title={cell ? `${ITEMS[cell]?.name} (Right-click to clear)` : 'Click to place selected item'}
                        >
                          {cell ? (
                            <>
                              <span
                                className="mb-1 h-4 w-4 border border-black/50"
                                style={{ backgroundColor: ITEMS[cell]?.color || '#94a3b8' }}
                              />
                              <span className="line-clamp-2 text-[9px] leading-tight text-slate-200">
                                {ITEMS[cell]?.name || cell}
                              </span>
                            </>
                          ) : (
                            <span className="font-mono text-[10px] text-slate-600">{i + 1}</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  <ArrowRight className="h-6 w-6 text-slate-500" />

                  {/* Output Preview & Craft Controls */}
                  <div className="flex min-w-[210px] flex-col items-center border border-slate-700 bg-slate-950 p-4">
                    {matchedRecipe || jeiSelectedRecipe ? (
                      (() => {
                        const activeRec = matchedRecipe || jeiSelectedRecipe!;
                        const craftable = canCraftRecipeNow(activeRec);
                        return (
                          <>
                            <span
                              className="mb-2 h-10 w-10 border border-slate-500"
                              style={{ backgroundColor: ITEMS[activeRec.outputId]?.color || '#10b981' }}
                            />
                            <div className="text-center font-['Oxanium'] text-sm font-bold text-white">
                              {ITEMS[activeRec.outputId]?.name || activeRec.name} ×{activeRec.outputQty}
                            </div>
                            <div className="mt-2 w-full space-y-1 border-t border-slate-800 pt-2 font-mono text-[11px]">
                              {activeRec.inputs.map((inp) => {
                                const have = combinedCount(inp.itemId);
                                const ok = have >= inp.qty;
                                return (
                                  <div
                                    key={inp.itemId}
                                    className={`flex justify-between ${ok ? 'text-emerald-400' : 'text-rose-400'}`}
                                  >
                                    <span>{ITEMS[inp.itemId]?.name || inp.itemId}</span>
                                    <span>
                                      {have}/{inp.qty}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                            <div className="mt-3 flex w-full gap-1.5">
                              <button
                                disabled={!craftable}
                                onClick={() => onCraftRecipe(activeRec.id, 1)}
                                className="flex-1 border border-emerald-500 bg-emerald-900/80 py-1.5 font-['Oxanium'] text-xs font-bold text-emerald-100 hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                Craft 1
                              </button>
                              <button
                                disabled={!craftable}
                                onClick={() => onCraftRecipe(activeRec.id, 16)}
                                className="border border-slate-600 bg-slate-800 px-3 py-1.5 font-mono text-xs text-slate-200 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                ×16
                              </button>
                            </div>
                          </>
                        );
                      })()
                    ) : (
                      <div className="py-6 text-center text-xs text-slate-500">
                        Place ingredients or click <span className="font-bold text-emerald-400">+</span> in JEI to autofill
                      </div>
                    )}
                  </div>
                </div>

                {/* Click-to-Select Ingredient Inventory Strip */}
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                    <span>
                      Your Inventory {hasMeNetwork ? '+ ME Network' : ''} (Click an item, then click grid cells)
                    </span>
                    {selectedBrushItem && (
                      <span className="font-mono text-emerald-400">
                        Selected: {ITEMS[selectedBrushItem]?.name}
                      </span>
                    )}
                  </div>
                  <div className="grid max-h-48 grid-cols-4 gap-1.5 overflow-y-auto border border-slate-800 bg-slate-950 p-2 sm:grid-cols-6">
                    {availableBagItems.map((id) => (
                      <button
                        key={id}
                        onClick={() => setSelectedBrushItem(selectedBrushItem === id ? null : id)}
                        className={`flex flex-col items-start border p-1.5 text-left ${
                          selectedBrushItem === id
                            ? 'border-emerald-400 bg-emerald-950/70'
                            : 'border-slate-800 bg-slate-900 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span
                            className="h-3 w-3 border border-black/40"
                            style={{ backgroundColor: ITEMS[id]?.color || '#94a3b8' }}
                          />
                          <span className="font-mono text-[10px] font-bold text-slate-300 tabular-nums">
                            {combinedCount(id)}
                          </span>
                        </div>
                        <span className="mt-1 line-clamp-1 text-[10px] text-slate-200">
                          {ITEMS[id]?.name || id}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'furnace' && (
              <div className="space-y-4">
                <div className="border border-slate-800 bg-slate-900/60 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-['Oxanium'] text-sm font-bold text-amber-300">
                      COBBLESTONE FURNACE — SMELT ORES, FOOD & CHARCOAL
                    </h3>
                    <span className="font-mono text-xs text-slate-400">
                      1 Coal smelts 8 items · 1 Log → Charcoal
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="border border-slate-800 bg-slate-950 p-3">
                      <div className="mb-2 text-xs font-semibold text-slate-400">1. Input Item</div>
                      <div className="max-h-44 space-y-1 overflow-y-auto">
                        {VANILLA_FURNACE_SMELTS.map((s) => {
                          const qty = inventory[s.inputId] || 0;
                          return (
                            <button
                              key={s.inputId}
                              onClick={() => setFurnaceInput(s.inputId)}
                              className={`flex w-full items-center justify-between border px-2 py-1 text-xs ${
                                furnaceInput === s.inputId
                                  ? 'border-amber-500 bg-amber-950/60 text-amber-200'
                                  : 'border-slate-800 bg-slate-900 text-slate-300'
                              }`}
                            >
                              <span>
                                {ITEMS[s.inputId]?.name} → {ITEMS[s.outputId]?.name}
                              </span>
                              <span className="font-mono tabular-nums">{qty}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border border-slate-800 bg-slate-950 p-3">
                      <div className="mb-2 text-xs font-semibold text-slate-400">2. Fuel Source</div>
                      <div className="space-y-1">
                        {(Object.keys(VANILLA_FURNACE_FUELS) as ResourceItemId[]).map((fid) => (
                          <button
                            key={fid}
                            onClick={() => setFurnaceFuel(fid)}
                            className={`flex w-full items-center justify-between border px-2 py-1 text-xs ${
                              furnaceFuel === fid
                                ? 'border-orange-500 bg-orange-950/60 text-orange-200'
                                : 'border-slate-800 bg-slate-900 text-slate-300'
                            }`}
                          >
                            <span>{ITEMS[fid]?.name}</span>
                            <span className="font-mono tabular-nums">{inventory[fid] || 0}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col justify-between border border-slate-800 bg-slate-950 p-3">
                      <div>
                        <div className="text-xs font-semibold text-slate-400">3. Smelt Output</div>
                        <div className="mt-3 flex items-center gap-2">
                          <Flame className="h-6 w-6 text-orange-400" />
                          <div>
                            <div className="font-['Oxanium'] text-sm font-bold text-white">
                              {ITEMS[
                                VANILLA_FURNACE_SMELTS.find((s) => s.inputId === furnaceInput)
                                  ?.outputId || 'iron_ingot'
                              ]?.name}
                            </div>
                            <div className="font-mono text-[11px] text-slate-400">
                              Have Input: {inventory[furnaceInput] || 0} · Fuel: {inventory[furnaceFuel] || 0}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="mt-4 flex gap-2">
                        <button
                          disabled={(inventory[furnaceInput] || 0) < 1 || (inventory[furnaceFuel] || 0) < 1}
                          onClick={() => onFurnaceSmelt(furnaceInput, furnaceFuel, 1)}
                          className="flex-1 border border-orange-500 bg-orange-900/70 py-2 font-['Oxanium'] text-xs font-bold text-orange-100 hover:bg-orange-800 disabled:opacity-40"
                        >
                          Smelt 1
                        </button>
                        <button
                          disabled={(inventory[furnaceInput] || 0) < 1 || (inventory[furnaceFuel] || 0) < 1}
                          onClick={() =>
                            onFurnaceSmelt(
                              furnaceInput,
                              furnaceFuel,
                              Math.min(8, inventory[furnaceInput] || 0)
                            )
                          }
                          className="border border-amber-500 bg-amber-900/70 px-3 py-2 font-mono text-xs font-bold text-amber-100 hover:bg-amber-800 disabled:opacity-40"
                        >
                          Smelt ×8
                        </button>
                      </div>
                    </div>
                  </div>
                  {smeltableItems.length === 0 && (
                    <p className="mt-3 font-mono text-xs text-slate-500">
                      Mine Iron Ore, Gold Ore, Sand, Cobblestone, Wood Logs, or Raw Meat to smelt them here.
                    </p>
                  )}
                  {fuelItems.length === 0 && (
                    <p className="mt-1 font-mono text-xs text-amber-400">
                      Tip: Bring Coal, Charcoal, Wood Planks, or Sticks as furnace fuel.
                    </p>
                  )}
                </div>
              </div>
            )}

            {tab === 'enchanting' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border border-slate-800 bg-slate-900/60 px-4 py-3 font-mono text-xs">
                  <span className="text-emerald-400">XP Level: {xpLevel}</span>
                  <span className="text-sky-400">Lapis Lazuli: {lapisCount}</span>
                  <span className="text-amber-300">
                    Nearby Bookshelves: {enchPowerBonus}/15 (+{enchPowerBonus * 2} Enchant Power)
                  </span>
                </div>

                <div className="flex gap-2">
                  {(['pickaxe', 'sword', 'armor'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setEnchantTarget(t)}
                      className={`border px-4 py-1.5 font-['Oxanium'] text-xs font-bold uppercase ${
                        enchantTarget === t
                          ? 'border-purple-500 bg-purple-950 text-purple-200'
                          : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {Object.values(VANILLA_ENCHANT_SPECS)
                    .filter((e) => e.target === enchantTarget)
                    .map((e) => {
                      const curLvl = activeEnchants[e.id] || 0;
                      const maxed = curLvl >= e.maxLevel;
                      const xpCost = Math.max(
                        1,
                        e.baseXpCost + curLvl * 2 - Math.floor(enchPowerBonus / 5)
                      );
                      const canAfford = !maxed && xpLevel >= xpCost && lapisCount >= e.lapisCost;
                      return (
                        <div
                          key={e.id}
                          className="flex items-center justify-between border border-slate-800 bg-slate-950 p-3"
                        >
                          <div>
                            <div className="font-['Oxanium'] text-sm font-bold text-purple-300">
                              {e.name}{' '}
                              {curLvl > 0 ? `Lv.${curLvl}/${e.maxLevel}` : `0/${e.maxLevel}`}
                            </div>
                            <div className="text-xs text-slate-400">{e.description}</div>
                            <div className="mt-1 font-mono text-[11px] text-slate-500">
                              Cost: {xpCost} XP Lv · {e.lapisCost} Lapis
                            </div>
                          </div>
                          <button
                            disabled={!canAfford}
                            onClick={() => onApplyEnchant(enchantTarget, e.id, xpCost, e.lapisCost)}
                            className="border border-purple-500 bg-purple-900/80 px-3 py-1.5 font-['Oxanium'] text-xs font-bold text-purple-100 hover:bg-purple-800 disabled:opacity-40"
                          >
                            {maxed ? 'MAX' : 'Enchant'}
                          </button>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {tab === 'anvil' && (
              <div className="space-y-4 border border-slate-800 bg-slate-900/60 p-5">
                <h3 className="font-['Oxanium'] text-sm font-bold text-slate-200">
                  FORGE ANVIL — TEMPER & REINFORCE EQUIPMENT
                </h3>
                <p className="text-xs text-slate-400">
                  Spend Minecraft XP Levels to reinforce and temper your Pickaxe, Sword, or Armor with an instant durability & efficiency boost.
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {(['pickaxe', 'sword', 'armor'] as const).map((target) => (
                    <div key={target} className="border border-slate-800 bg-slate-950 p-4">
                      <div className="font-['Oxanium'] text-sm font-bold uppercase text-white">
                        {target}
                      </div>
                      <div className="mt-1 font-mono text-xs text-slate-400">Cost: 3 XP Levels</div>
                      <button
                        disabled={xpLevel < 3}
                        onClick={() => onAnvilRepair(target, 3)}
                        className="mt-3 w-full border border-emerald-500 bg-emerald-900/70 py-1.5 font-['Oxanium'] text-xs font-bold text-emerald-100 hover:bg-emerald-800 disabled:opacity-40"
                      >
                        Temper & Repair
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'transmutation' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border border-amber-700/60 bg-amber-950/30 px-4 py-3">
                  <div>
                    <div className="font-['Oxanium'] text-xs font-bold uppercase tracking-wider text-amber-400">
                      ProjectE Transmutation Table
                    </div>
                    <div className="font-mono text-xl font-bold text-amber-200 tabular-nums">
                      {emcBalance.toLocaleString()} EMC
                    </div>
                  </div>
                  <div className="font-mono text-xs text-slate-300">
                    Learned Knowledge: {learnedEmcItems.length} items
                  </div>
                </div>

                {/* Burn Inventory Items -> EMC */}
                <div className="border border-slate-800 bg-slate-950 p-3">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Burn Items into EMC & Learn Formula
                  </div>
                  <div className="grid max-h-36 grid-cols-2 gap-1.5 overflow-y-auto sm:grid-cols-3">
                    {availableBagItems
                      .filter((id) => getItemEmcValue(id) > 0 && (inventory[id] || 0) > 0)
                      .map((id) => {
                        const emc = getItemEmcValue(id);
                        const qty = inventory[id] || 0;
                        return (
                          <div
                            key={id}
                            className="flex items-center justify-between border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="truncate font-semibold text-slate-200">
                                {ITEMS[id]?.name} ×{qty}
                              </div>
                              <div className="font-mono text-[10px] text-amber-400">
                                {emc.toLocaleString()} EMC ea
                              </div>
                            </div>
                            <div className="flex gap-1">
                              <button
                                onClick={() => onBurnItemForEmc(id, 1)}
                                className="border border-amber-600 bg-amber-950 px-1.5 py-0.5 font-mono text-[10px] text-amber-200 hover:bg-amber-800"
                              >
                                -1
                              </button>
                              {qty > 1 && (
                                <button
                                  onClick={() => onBurnItemForEmc(id, Math.min(16, qty))}
                                  className="border border-rose-600 bg-rose-950 px-1.5 py-0.5 font-mono text-[10px] text-rose-200 hover:bg-rose-800"
                                >
                                  -{Math.min(16, qty)}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>

                {/* Transmute Learned Items */}
                <div className="border border-slate-800 bg-slate-950 p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Transmute Learned Items
                    </span>
                    <input
                      type="text"
                      value={emcSearch}
                      onChange={(e) => setEmcSearch(e.target.value)}
                      placeholder="Filter learned EMC items..."
                      className="w-48 border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-100 placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  {filteredLearnedEmc.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">
                      Burn any item above to learn its atomic EMC blueprint and conjure unlimited copies!
                    </p>
                  ) : (
                    <div className="grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto sm:grid-cols-3">
                      {filteredLearnedEmc.map((id) => {
                        const cost = getItemEmcValue(id);
                        return (
                          <div
                            key={id}
                            className="flex flex-col justify-between border border-slate-800 bg-slate-900 p-2 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="truncate font-semibold text-slate-100">
                                {ITEMS[id]?.name}
                              </span>
                              <span
                                className="h-3 w-3 shrink-0"
                                style={{ backgroundColor: ITEMS[id]?.color || '#fbbf24' }}
                              />
                            </div>
                            <div className="mt-0.5 font-mono text-[10px] text-amber-400">
                              {cost.toLocaleString()} EMC
                            </div>
                            <div className="mt-2 flex gap-1">
                              <button
                                disabled={emcBalance < cost}
                                onClick={() => onTransmuteFromEmc(id, 1)}
                                className="flex-1 border border-emerald-600 bg-emerald-950 py-0.5 font-mono text-[10px] text-emerald-200 hover:bg-emerald-800 disabled:opacity-35"
                              >
                                ×1
                              </button>
                              <button
                                disabled={emcBalance < cost * 16}
                                onClick={() => onTransmuteFromEmc(id, 16)}
                                className="flex-1 border border-emerald-600 bg-emerald-950 py-0.5 font-mono text-[10px] text-emerald-200 hover:bg-emerald-800 disabled:opacity-35"
                              >
                                ×16
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'smeltery' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-[200px_1fr]">
                  {/* Stacked Molten Tank Visualizer */}
                  <div className="flex flex-col justify-between border border-slate-700 bg-slate-950 p-3">
                    <div>
                      <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-slate-400">
                        <span>MOLTEN TANK</span>
                        <span>{totalMoltenMb}/4608 mB</span>
                      </div>
                      <div className="flex h-44 w-full flex-col-reverse overflow-hidden border border-slate-700 bg-slate-900">
                        {(Object.entries(smelteryFluids) as [MoltenMetalId, number][])
                          .filter(([, mb]) => (mb || 0) > 0)
                          .map(([metal, mb]) => {
                            const spec = MOLTEN_METAL_SPECS[metal];
                            const pct = Math.max(6, Math.min(100, (mb / 4608) * 100));
                            return (
                              <div
                                key={metal}
                                className="flex items-center justify-between px-1.5 font-mono text-[10px] font-bold text-black"
                                style={{
                                  height: `${pct}%`,
                                  backgroundColor: spec?.colorHex || '#f97316',
                                }}
                                title={`${spec?.name}: ${mb} mB`}
                              >
                                <span className="truncate">{spec?.name.replace('Molten ', '')}</span>
                                <span>{mb}</span>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                    <div className="mt-3">
                      <div className="mb-1 flex justify-between font-mono text-[11px] text-orange-300">
                        <span>Lava Fuel</span>
                        <span>{smelteryFuelMb} mB</span>
                      </div>
                      <button
                        onClick={onSmelteryAddLava}
                        className="w-full border border-orange-500 bg-orange-950 py-1.5 font-['Oxanium'] text-xs font-bold text-orange-200 hover:bg-orange-800"
                      >
                        + Add Lava Bucket
                      </button>
                    </div>
                  </div>

                  {/* Melting, Alloying & Casting Controls */}
                  <div className="space-y-3">
                    <div className="border border-slate-800 bg-slate-950 p-3">
                      <div className="mb-2 text-xs font-semibold uppercase text-slate-400">
                        1. Melt Ores (2× Molten Ore Doubling — 1 Ore = 288 mB = 2 Ingots)
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                        {SMELTERY_MELT_RECIPES.map((m) => {
                          const have = inventory[m.inputId] || 0;
                          return (
                            <button
                              key={m.inputId}
                              disabled={have < 1 || smelteryFuelMb < 50}
                              onClick={() => onSmelteryMeltOre(m.inputId)}
                              className="flex items-center justify-between border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs hover:border-orange-400 disabled:opacity-40"
                            >
                              <span className="truncate">{ITEMS[m.inputId]?.name}</span>
                              <span className="font-mono text-orange-300">{have}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border border-slate-800 bg-slate-950 p-3">
                      <div className="mb-2 text-xs font-semibold uppercase text-slate-400">
                        2. Molten Alloying
                      </div>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                        {SMELTERY_ALLOY_RECIPES.map((al) => {
                          const canAlloy = al.inputs.every(
                            (inp) => (smelteryFluids[inp.metalId] || 0) >= inp.mb
                          );
                          return (
                            <button
                              key={al.id}
                              disabled={!canAlloy}
                              onClick={() => onSmelteryAlloy(al.id)}
                              className="border border-purple-700 bg-purple-950/60 p-2 text-left text-xs hover:border-purple-400 disabled:opacity-40"
                            >
                              <div className="font-bold text-purple-200">{al.name}</div>
                              <div className="font-mono text-[10px] text-slate-400">
                                {al.inputs
                                  .map((i) => `${i.mb}mB ${i.metalId.replace('molten_', '')}`)
                                  .join(' + ')}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border border-slate-800 bg-slate-950 p-3">
                      <div className="mb-2 text-xs font-semibold uppercase text-slate-400">
                        3. Casting Table (Ingots & Modular Tinkers' Tools)
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                        {SMELTERY_CAST_RECIPES.map((cast) => {
                          const haveMb = smelteryFluids[cast.metalId] || 0;
                          return (
                            <button
                              key={cast.id}
                              disabled={haveMb < cast.costMb}
                              onClick={() => onSmelteryCast(cast.id)}
                              className="border border-amber-700 bg-slate-900 p-2 text-left text-xs hover:border-amber-400 disabled:opacity-35"
                            >
                              <div className="truncate font-semibold text-amber-200">
                                {cast.name}
                              </div>
                              <div className="font-mono text-[10px] text-slate-400">
                                {cast.costMb} mB {cast.metalId.replace('molten_', '')}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Docked Right-Hand JEI Recipe & Uses Sidebar */}
          <div className="flex min-h-0 flex-col border-t border-slate-800 bg-[#090c12] lg:border-l lg:border-t-0">
            <div className="border-b border-slate-800 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-['Oxanium'] text-xs font-bold tracking-wider text-sky-400">
                  JEI — JUST ENOUGH ITEMS
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => setJeiMode('recipes')}
                    className={`border px-2 py-0.5 font-mono text-[10px] ${
                      jeiMode === 'recipes'
                        ? 'border-sky-500 bg-sky-950 text-sky-300'
                        : 'border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    R: Recipe
                  </button>
                  <button
                    onClick={() => setJeiMode('uses')}
                    className={`border px-2 py-0.5 font-mono text-[10px] ${
                      jeiMode === 'uses'
                        ? 'border-amber-500 bg-amber-950 text-amber-300'
                        : 'border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    U: Uses
                  </button>
                </div>
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  value={jeiSearch}
                  onChange={(e) => setJeiSearch(e.target.value)}
                  placeholder="Search items, mods, recipes..."
                  className="w-full border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-2 text-xs text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-2.5">
              {jeiRecipes.map((rec) => {
                const craftable = canCraftRecipeNow(rec);
                const emc = getItemEmcValue(rec.outputId);
                return (
                  <div
                    key={rec.id}
                    className="border border-slate-800 bg-slate-900/80 p-2 hover:border-slate-600"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-3.5 w-3.5 shrink-0 border border-black/50"
                          style={{ backgroundColor: ITEMS[rec.outputId]?.color || '#94a3b8' }}
                        />
                        <span className="truncate text-xs font-semibold text-slate-100">
                          {ITEMS[rec.outputId]?.name || rec.name} ×{rec.outputQty}
                        </span>
                      </div>
                      <button
                        onClick={() => autofillRecipeToGrid(rec)}
                        className={`flex shrink-0 items-center gap-0.5 border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                          craftable
                            ? 'border-emerald-500 bg-emerald-950 text-emerald-300 hover:bg-emerald-800'
                            : 'border-slate-700 bg-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                        title="Autofill into 3×3 Crafting Grid"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 font-mono text-[10px] text-slate-400">
                      {rec.inputs.map((inp) => (
                        <span
                          key={inp.itemId}
                          className={
                            combinedCount(inp.itemId) >= inp.qty ? 'text-emerald-400' : 'text-slate-500'
                          }
                        >
                          {inp.qty}× {ITEMS[inp.itemId]?.name || inp.itemId}
                        </span>
                      ))}
                      {emc > 0 && <span className="text-amber-400">· {emc.toLocaleString()} EMC</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
