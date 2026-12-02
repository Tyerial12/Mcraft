import React, { useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowDownWideNarrow,
  ArrowUpFromLine,
  Box,
  Filter,
  Lock,
  Package,
  X,
} from 'lucide-react';
import { ITEMS, type ItemMetadata } from '../data/catalog';
import { getEquipmentItemSpec } from '../data/equipmentSlots';
import type { LandClaim12x12, ResourceItemId } from '../types/game';

export type BackpackSortCategory =
  | ItemMetadata['category']
  | 'tools'
  | 'armor'
  | 'mob_drops';

const TOOL_ITEM_IDS: ReadonlySet<ResourceItemId> = new Set<ResourceItemId>([
  'wooden_hoe',
  'wood_hammer',
  'stone_hammer',
  'iron_hammer',
  'diamond_hammer',
  'wooden_crook',
  'bone_crook',
  'shears',
  'empty_bucket',
  'water_bucket',
  'lava_bucket',
  'witch_water_bucket',
  'arrow',
  'mesh_string',
  'mesh_flint',
  'mesh_iron',
  'mesh_diamond',
  'infusion_crystal',
  'master_infusion_crystal',
  'dank_backpack',
  'boss_key',
]);

const MOB_DROP_ITEM_IDS: ReadonlySet<ResourceItemId> = new Set<ResourceItemId>([
  'rotten_flesh',
  'bone',
  'string',
  'spider_eye',
  'gunpowder',
  'ender_pearl',
  'ender_eye',
  'blaze_rod',
  'leather',
  'wool',
  'feather',
  'egg',
  'monster_essence',
  'soul_core',
  'drop_of_evil',
  'nether_star',
  'wyvern_core',
  'boss_trophy_warden',
  'boss_trophy_colossus',
  'boss_trophy_lich',
  'loot_bag_common',
  'loot_bag_rare',
  'loot_bag_epic',
  'silkworm',
  'honeycomb',
  'royal_jelly',
]);

export const BACKPACK_SORT_CATEGORY_META: Record<
  BackpackSortCategory,
  { label: string; rank: number; badgeClass: string }
> = {
  ore: {
    label: 'Ore',
    rank: 0,
    badgeClass: 'text-sky-300 border-sky-500/40 bg-sky-500/12',
  },
  ingot: {
    label: 'Ingot',
    rank: 1,
    badgeClass: 'text-amber-300 border-amber-500/40 bg-amber-500/12',
  },
  fuel: {
    label: 'Fuel',
    rank: 2,
    badgeClass: 'text-orange-300 border-orange-500/40 bg-orange-500/12',
  },
  clump: {
    label: 'Crushed & Clumps',
    rank: 3,
    badgeClass: 'text-indigo-300 border-indigo-500/35 bg-indigo-500/10',
  },
  tools: {
    label: 'Tools',
    rank: 4,
    badgeClass: 'text-teal-300 border-teal-500/40 bg-teal-500/12',
  },
  armor: {
    label: 'Armor',
    rank: 5,
    badgeClass: 'text-blue-300 border-blue-500/40 bg-blue-500/12',
  },
  mob_drops: {
    label: 'Mob Drops',
    rank: 6,
    badgeClass: 'text-purple-300 border-purple-500/40 bg-purple-500/12',
  },
  resource: {
    label: 'Resources & Parts',
    rank: 7,
    badgeClass: 'text-cyan-300 border-cyan-500/35 bg-cyan-500/10',
  },
  block: {
    label: 'Blocks & Terrain',
    rank: 8,
    badgeClass: 'text-emerald-300 border-emerald-500/35 bg-emerald-500/10',
  },
  consumable: {
    label: 'Food & Consumables',
    rank: 9,
    badgeClass: 'text-rose-300 border-rose-500/35 bg-rose-500/10',
  },
  machine: {
    label: 'Machines',
    rank: 10,
    badgeClass: 'text-violet-300 border-violet-500/35 bg-violet-500/10',
  },
  augment: {
    label: 'Augments',
    rank: 11,
    badgeClass: 'text-fuchsia-300 border-fuchsia-500/35 bg-fuchsia-500/10',
  },
  utility: {
    label: 'Utility & Misc',
    rank: 12,
    badgeClass: 'text-slate-300 border-slate-600/50 bg-slate-700/20',
  },
};

export function resolveBackpackSortCategory(
  itemId: ResourceItemId,
  meta: ItemMetadata
): BackpackSortCategory {
  if (
    meta.category === 'ore' ||
    meta.category === 'ingot' ||
    meta.category === 'fuel' ||
    meta.category === 'clump'
  ) {
    return meta.category;
  }
  const eqSpec = getEquipmentItemSpec(itemId);
  if (eqSpec) {
    if (
      eqSpec.category === 'helmet' ||
      eqSpec.category === 'chestplate' ||
      eqSpec.category === 'leggings' ||
      eqSpec.category === 'boots' ||
      eqSpec.category === 'offhand'
    ) {
      return 'armor';
    }
    if (
      eqSpec.category === 'weapon' ||
      eqSpec.category === 'back' ||
      eqSpec.category === 'ring'
    ) {
      return 'tools';
    }
  }
  if (TOOL_ITEM_IDS.has(itemId)) return 'tools';
  if (MOB_DROP_ITEM_IDS.has(itemId)) return 'mob_drops';
  return meta.category;
}

export function sortBackpackInventoryByCategory(
  inventory: Partial<Record<ResourceItemId, number>>
): Partial<Record<ResourceItemId, number>> {
  const merged = new Map<ResourceItemId, number>();
  for (const [rawId, rawQty] of Object.entries(inventory)) {
    const qty = Math.floor(Number(rawQty) || 0);
    if (qty <= 0) continue;
    const id = rawId as ResourceItemId;
    if (!ITEMS[id]) continue;
    merged.set(id, (merged.get(id) || 0) + qty);
  }
  const sortedEntries = Array.from(merged.entries()).sort(([idA], [idB]) => {
    const metaA = ITEMS[idA];
    const metaB = ITEMS[idB];
    const catA = resolveBackpackSortCategory(idA, metaA);
    const catB = resolveBackpackSortCategory(idB, metaB);
    const rankA = BACKPACK_SORT_CATEGORY_META[catA]?.rank ?? 99;
    const rankB = BACKPACK_SORT_CATEGORY_META[catB]?.rank ?? 99;
    if (rankA !== rankB) return rankA - rankB;
    return metaA.name.localeCompare(metaB.name);
  });
  return Object.fromEntries(sortedEntries) as Partial<Record<ResourceItemId, number>>;
}

interface ContainerModalProps {
  mode: 'chest' | 'hopper';
  title: string;
  coordLabel: string;
  containerInventory: Partial<Record<ResourceItemId, number>>;
  playerInventory: Partial<Record<ResourceItemId, number>>;
  filterItemId?: ResourceItemId | null;
  redstoneLocked?: boolean;
  onClose: () => void;
  onDeposit: (itemId: ResourceItemId, qty: number) => void;
  onWithdraw: (itemId: ResourceItemId, qty: number) => void;
  onWithdrawAll?: () => void;
  onDepositMatching: () => void;
  onAutoSortBackpack?: () => void;
  onSetHopperFilter?: (itemId: ResourceItemId | null) => void;
  machineId?: string;
  machineClaim?: LandClaim12x12 | null;
  standingInMachineClaim?: boolean;
}

export const ContainerModal: React.FC<ContainerModalProps> = ({
  mode,
  title,
  coordLabel,
  containerInventory,
  playerInventory,
  filterItemId,
  redstoneLocked,
  onClose,
  onDeposit,
  onWithdraw,
  onWithdrawAll,
  onDepositMatching,
  onAutoSortBackpack,
  onSetHopperFilter,
}) => {
  const [filterSearch, setFilterSearch] = useState('');
  const [mobileTab, setMobileTab] = useState<'container' | 'backpack'>('container');
  const [backpackAutoSorted, setBackpackAutoSorted] = useState(false);

  const containerItems = useMemo(
    () =>
      Object.entries(containerInventory)
        .filter(([, q]) => (q || 0) > 0)
        .map(([id, qty]) => ({ id: id as ResourceItemId, qty: qty || 0, meta: ITEMS[id as ResourceItemId] }))
        .filter((e) => Boolean(e.meta))
        .sort((a, b) => a.meta.name.localeCompare(b.meta.name)),
    [containerInventory]
  );

  const playerItems = useMemo(() => {
    const merged = new Map<ResourceItemId, number>();
    for (const [rawId, rawQty] of Object.entries(playerInventory)) {
      const qty = Math.floor(Number(rawQty) || 0);
      if (qty <= 0) continue;
      const id = rawId as ResourceItemId;
      if (!ITEMS[id]) continue;
      merged.set(id, (merged.get(id) || 0) + qty);
    }
    return Array.from(merged.entries())
      .map(([id, qty]) => {
        const meta = ITEMS[id];
        return {
          id,
          qty,
          meta,
          sortCategory: resolveBackpackSortCategory(id, meta),
        };
      })
      .sort((a, b) => {
        if (backpackAutoSorted) {
          const rankA = BACKPACK_SORT_CATEGORY_META[a.sortCategory]?.rank ?? 99;
          const rankB = BACKPACK_SORT_CATEGORY_META[b.sortCategory]?.rank ?? 99;
          if (rankA !== rankB) return rankA - rankB;
        }
        return a.meta.name.localeCompare(b.meta.name);
      });
  }, [playerInventory, backpackAutoSorted]);

  const groupedPlayerItems = useMemo(() => {
    if (!backpackAutoSorted) return [];
    const groups = new Map<
      BackpackSortCategory,
      {
        category: BackpackSortCategory;
        label: string;
        rank: number;
        badgeClass: string;
        totalQty: number;
        items: typeof playerItems;
      }
    >();
    for (const entry of playerItems) {
      const cat = entry.sortCategory;
      const catMeta = BACKPACK_SORT_CATEGORY_META[cat] || BACKPACK_SORT_CATEGORY_META.resource;
      let group = groups.get(cat);
      if (!group) {
        group = {
          category: cat,
          label: catMeta.label,
          rank: catMeta.rank,
          badgeClass: catMeta.badgeClass,
          totalQty: 0,
          items: [],
        };
        groups.set(cat, group);
      }
      group.totalQty += entry.qty;
      group.items.push(entry);
    }
    return Array.from(groups.values()).sort((a, b) => a.rank - b.rank);
  }, [playerItems, backpackAutoSorted]);

  const handleTriggerAutoSort = () => {
    setBackpackAutoSorted(true);
    setMobileTab('backpack');
    onAutoSortBackpack?.();
  };

  const filterCandidates = useMemo(() => {
    const q = filterSearch.trim().toLowerCase();
    return Object.values(ITEMS)
      .filter((m) => !q || m.name.toLowerCase().includes(q) || m.shortName.toLowerCase().includes(q))
      .slice(0, 18);
  }, [filterSearch]);

  const renderBackpackItemRow = ({
    id,
    qty,
    meta,
  }: {
    id: ResourceItemId;
    qty: number;
    meta: ItemMetadata;
  }) => (
    <div
      key={id}
      className="p-2 rounded-lg bg-[#121a28] border border-slate-800 flex items-center justify-between gap-2"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span
          className="w-5 h-5 rounded-sm border border-black/40 shrink-0"
          style={{ backgroundColor: meta.color }}
        />
        <div className="min-w-0">
          <div className="text-xs font-medium text-slate-100 truncate">{meta.name}</div>
          <div className="text-[10px] font-mono text-slate-400 tabular-nums">{qty}×</div>
        </div>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onDeposit(id, 1)}
          className="min-h-[34px] px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 whitespace-nowrap cursor-pointer"
        >
          1
        </button>
        <button
          type="button"
          onClick={() => onDeposit(id, Math.min(64, qty))}
          className="min-h-[34px] px-2.5 py-1 rounded bg-amber-600/80 hover:bg-amber-500 text-[11px] font-semibold text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
        >
          <ArrowDownToLine className="w-3 h-3" /> Store
        </button>
      </div>
    </div>
  );

  return (
    <div className="mobile-sheet-backdrop" onClick={onClose}>
      <div
        className="mobile-sheet-panel max-w-4xl h-[92dvh] sm:h-auto bg-[#0e141f] border border-slate-700 text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-sheet-handle" aria-hidden="true" />
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 sm:py-3 bg-[#121a28] border-b border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <Box className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold truncate">{title}</h2>
              <div className="text-[11px] font-mono text-slate-400 tabular-nums truncate">
                {coordLabel}
                {mode === 'hopper' && redstoneLocked && (
                  <span className="ml-2 text-rose-400 inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Locked
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleTriggerAutoSort}
              title="Group identical items by category (Ore, Ingot, Fuel, Tools, Armor, Mob Drops) in your backpack"
              className={`px-2.5 sm:px-3 py-1.5 min-h-[44px] sm:min-h-[36px] rounded-lg border text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                backpackAutoSorted
                  ? 'bg-sky-500/25 border-sky-400/70 text-sky-200 hover:bg-sky-500/35'
                  : 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-500/45 text-sky-300'
              }`}
            >
              <ArrowDownWideNarrow className="w-3.5 h-3.5 shrink-0" />
              <span>Sort</span>
            </button>
            <button
              type="button"
              onClick={onDepositMatching}
              className="px-2.5 sm:px-3 py-1.5 min-h-[44px] sm:min-h-[36px] rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-300 text-[11px] sm:text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <span className="sm:hidden">Stack</span>
              <span className="hidden sm:inline">Deposit Matching</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
              aria-label="Close container"
            >
              <X className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        {/* Hopper Auto-Sorting Whitelist Filter Bar */}
        {mode === 'hopper' && onSetHopperFilter && (
          <div className="shrink-0 px-3 sm:px-4 py-2 bg-[#0b1019] border-b border-slate-800 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-sky-300 flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 shrink-0" />
                <span>Whitelist:</span>
                <span className="text-slate-100">
                  {filterItemId ? ITEMS[filterItemId]?.name || filterItemId : 'Any Item'}
                </span>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <input
                  type="text"
                  value={filterSearch}
                  onChange={(e) => setFilterSearch(e.target.value)}
                  placeholder="Search filter item..."
                  className="flex-1 sm:flex-none px-2.5 py-1.5 rounded bg-[#121a28] border border-slate-700 text-xs text-slate-100 sm:w-44"
                />
                {filterItemId && (
                  <button
                    type="button"
                    onClick={() => onSetHopperFilter(null)}
                    className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 whitespace-nowrap"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
            {filterSearch.trim().length > 0 && (
              <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                {filterCandidates.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      onSetHopperFilter(m.id);
                      setFilterSearch('');
                    }}
                    className="px-2 py-1 rounded bg-[#121a28] hover:bg-sky-600/30 border border-slate-700 text-[11px] text-slate-200 flex items-center gap-1.5"
                  >
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: m.color }} />
                    {m.shortName}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Mobile Tab Switcher (Prevents Vertical Clipping on Phones) */}
        <div className="shrink-0 grid grid-cols-2 md:hidden border-b border-slate-800 bg-[#0d1320]">
          <button
            type="button"
            onClick={() => setMobileTab('container')}
            className={`min-h-[44px] py-2.5 px-3 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              mobileTab === 'container'
                ? 'border-amber-400 text-amber-300 bg-[#121a28]'
                : 'border-transparent text-slate-400'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            {mode === 'hopper' ? 'Hopper' : 'Chest'} ({containerItems.length})
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('backpack')}
            className={`min-h-[44px] py-2.5 px-3 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              mobileTab === 'backpack'
                ? 'border-sky-400 text-sky-300 bg-[#121a28]'
                : 'border-transparent text-slate-400'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            Backpack ({playerItems.length})
          </button>
        </div>

        {/* Dual Inventory Columns (Tabbed on Mobile, Side-by-Side on Tablet/Desktop) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 md:divide-x divide-slate-800 overflow-hidden">
          {/* Left: Container Storage */}
          <div
            className={`p-3 sm:p-3.5 flex-col min-h-0 overflow-hidden ${
              mobileTab === 'container' ? 'flex' : 'hidden md:flex'
            }`}
          >
            <div className="shrink-0 mb-2 flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                <Box className="w-3.5 h-3.5" />
                {mode === 'hopper' ? 'Hopper Buffer' : 'Chest Contents'} ({containerItems.length})
              </div>
              {onWithdrawAll && containerItems.length > 0 && (
                <button
                  type="button"
                  onClick={onWithdrawAll}
                  className="px-2.5 py-1 rounded bg-emerald-600/80 hover:bg-emerald-500 text-[11px] font-semibold text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <ArrowUpFromLine className="w-3 h-3" /> Take All
                </button>
              )}
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-1.5 pr-1">
              {containerItems.length === 0 ? (
                <div className="text-xs text-slate-500 text-center py-8">
                  Empty — switch to Backpack to store items here.
                </div>
              ) : (
                containerItems.map(({ id, qty, meta }) => (
                  <div
                    key={id}
                    className="p-2 rounded-lg bg-[#121a28] border border-slate-800 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-5 h-5 rounded-sm border border-black/40 shrink-0"
                        style={{ backgroundColor: meta.color }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-100 truncate">{meta.name}</div>
                        <div className="text-[10px] font-mono text-amber-300 tabular-nums">{qty}×</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onWithdraw(id, 1)}
                        className="min-h-[34px] px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 whitespace-nowrap cursor-pointer"
                      >
                        1
                      </button>
                      <button
                        type="button"
                        onClick={() => onWithdraw(id, Math.min(64, qty))}
                        className="min-h-[34px] px-2.5 py-1 rounded bg-sky-600/80 hover:bg-sky-500 text-[11px] font-semibold text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <ArrowUpFromLine className="w-3 h-3" /> Take
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right: Player Backpack */}
          <div
            className={`p-3 sm:p-3.5 flex-col min-h-0 overflow-hidden bg-[#0b1019] ${
              mobileTab === 'backpack' ? 'flex' : 'hidden md:flex'
            }`}
          >
            <div className="shrink-0 mb-2 flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 min-w-0">
                <Package className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Your Backpack ({playerItems.length})</span>
              </div>
              {backpackAutoSorted && (
                <button
                  type="button"
                  onClick={() => setBackpackAutoSorted(false)}
                  className="px-2 py-0.5 rounded border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-[10px] font-mono text-sky-300 whitespace-nowrap cursor-pointer"
                  title="Switch back to A–Z list"
                >
                  Grouped · A–Z
                </button>
              )}
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-1.5 pr-1">
              {playerItems.length === 0 ? (
                <div className="text-xs text-slate-500 text-center py-8">
                  Your backpack is empty.
                </div>
              ) : backpackAutoSorted ? (
                <div className="space-y-3">
                  {groupedPlayerItems.map((group) => (
                    <div key={group.category} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 px-1">
                        <span
                          className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold uppercase tracking-wider ${group.badgeClass}`}
                        >
                          {group.label}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                          {group.items.length} {group.items.length === 1 ? 'type' : 'types'} ·{' '}
                          {group.totalQty.toLocaleString()}×
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {group.items.map(renderBackpackItemRow)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                playerItems.map(renderBackpackItemRow)
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

