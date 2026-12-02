import React, { useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Coins,
  Cpu,
  HardDrive,
  Layers,
  MapPin,
  Radio,
  Search,
  ShieldCheck,
  Truck,
  Wifi,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import { ITEMS } from '../data/catalog';
import { ALL_AUTOCRAFT_RECIPES, findAutocraftRecipe } from '../data/autocraftRecipes';
import {
  AE2_DRIVE_IDS,
  AE2_DRIVE_SPECS,
  computeAe2VaultCapacity,
} from '../data/ftbExpansionData';
import type {
  Ae2StorageDriveId,
  CharacterProfile,
  FtbRemakeSnapshot,
  LandClaim12x12,
  PowerGridSnapshot,
  ResourceItemId,
  WorldData,
} from '../types/game';
import { normalizeMachineKind } from '../engine/powerGrid';
import { getClaimDimensions, isClaimOwner, isTrustedFriendOnClaim } from '../engine/claims';

type TerminalTab = 'vault' | 'town_sell' | 'crafting' | 'queue';
type StorageFilter = 'all' | 'ore' | 'ingot' | 'machine' | 'fuel' | 'block' | 'other';

interface Ae2WirelessTerminalModalProps {
  world: WorldData;
  character: CharacterProfile;
  playerPos: { x: number; y: number; z: number };
  standingClaim: LandClaim12x12 | null;
  grid: PowerGridSnapshot;
  ftbRemakeSnapshot?: FtbRemakeSnapshot;
  onClose: () => void;
  onTransferItem: (itemId: ResourceItemId, deltaToStorage: number) => void;
  onDepositAllOres: () => void;
  onCraftRecipe: (recipeId: string) => void;
  onToggleAe2Pattern: (recipeId: string) => void;
  onSetAe2AutoStock: (recipeId: string, target: number) => void;
  onQueueAe2Craft: (recipeId: string, qty: number) => void;
  onCancelAe2Job: (jobId: string) => void;
  onInstallAe2Drive: (driveId: Ae2StorageDriveId) => void;
  onRemoveAe2Drive: (slotIndex: number) => void;
  onSetAe2TownSellOrder?: (itemId: ResourceItemId, qtyToSell: number) => void;
  onSetAe2AutoSellKeepThreshold?: (itemId: ResourceItemId, keepMinQty: number | null) => void;
  onQuickClaimHere?: () => void;
}

export const Ae2WirelessTerminalModal: React.FC<Ae2WirelessTerminalModalProps> = ({
  world,
  character,
  playerPos,
  standingClaim,
  grid,
  ftbRemakeSnapshot,
  onClose,
  onTransferItem,
  onDepositAllOres,
  onCraftRecipe,
  onToggleAe2Pattern,
  onSetAe2AutoStock,
  onQueueAe2Craft,
  onCancelAe2Job,
  onInstallAe2Drive,
  onRemoveAe2Drive,
  onSetAe2TownSellOrder,
  onSetAe2AutoSellKeepThreshold,
  onQuickClaimHere,
}) => {
  const [activeTab, setActiveTab] = useState<TerminalTab>('vault');
  const [search, setSearch] = useState('');
  const [storageFilter, setStorageFilter] = useState<StorageFilter>('all');
  const [sortBy, setSortBy] = useState<'count' | 'name'>('count');
  const [craftSearch, setCraftSearch] = useState('');
  const [craftableOnly, setCraftableOnly] = useState(false);
  const [sellSearch, setSellSearch] = useState('');
  const [customSellInputs, setCustomSellInputs] = useState<Partial<Record<ResourceItemId, string>>>({});

  const storageInventory = world.storageInventory || {};
  const patterns = world.ae2Patterns || [];
  const queue = world.ae2CraftQueue || [];
  const drives = world.ae2Drives || [];
  const townSellOrders = world.ae2TownSellOrders || {};
  const autoSellKeepThresholds = world.ae2AutoSellKeepThresholds || {};
  const isCreative = world.mode === 'peaceful';

  // Check if player has active Crafter job for +25% sell price bonus (+10% Safe Town Market bonus always applies to Courier Town sales)
  const hasCrafterBonus = useMemo(() => {
    const jobs = character.activeJobs || [];
    return (
      jobs.includes('crafter') ||
      character.playerClass === 'crafter' ||
      character.playerClass === 'engineer' ||
      character.secondaryClass === 'crafter' ||
      character.secondaryClass === 'engineer'
    );
  }, [character.activeJobs, character.playerClass, character.secondaryClass]);

  const getTownUnitSellPrice = (itemId: ResourceItemId): number => {
    const base = ITEMS[itemId]?.sellPrice || 0;
    if (base <= 0) return 0;
    const classMult = hasCrafterBonus ? 1.25 : 1.0;
    return Math.max(1, Math.round(base * classMult * 1.1));
  };

  // Direct AE2 Wireless Town Market Auto-Sell runs automatically every 12s.

  // Determine whether the player is currently inside their own claim or a trusted co-op claim
  const inOwnOrTrustedClaim = useMemo(() => {
    if (!standingClaim) return false;
    const identity = { uid: character.uid, displayName: character.characterName };
    return (
      isClaimOwner(standingClaim, identity) ||
      isTrustedFriendOnClaim(standingClaim, identity)
    );
  }, [standingClaim, character.uid, character.characterName]);

  // Also allow local AE2 terminal access when standing in unclaimed land near a placed ME machine (or in Creative Mode)
  const nearLocalMeHardware = useMemo(() => {
    if (standingClaim) return false;
    return (world.machines || []).some((m) => {
      const nk = normalizeMachineKind(m.kind);
      if (
        nk !== 'me_controller' &&
        nk !== 'molecular_assembler' &&
        nk !== 'me_crafting_cpu'
      ) {
        return false;
      }
      const dist = Math.hypot(playerPos.x - m.x, playerPos.z - m.z);
      return dist <= 32;
    });
  }, [standingClaim, world.machines, playerPos.x, playerPos.z]);

  const canAccessTerminal =
    inOwnOrTrustedClaim ||
    isCreative ||
    nearLocalMeHardware ||
    (!standingClaim && (world.claims || []).length === 0 && Boolean(grid.hasOnlineMeNetwork));

  // Locate the player's nearest owned or trusted claim for helpful range guidance when outside
  const nearestAccessibleClaim = useMemo(() => {
    const identity = { uid: character.uid, displayName: character.characterName };
    const accessible = (world.claims || []).filter(
      (c) => isClaimOwner(c, identity) || isTrustedFriendOnClaim(c, identity)
    );
    if (accessible.length === 0) return null;
    let best: { claim: LandClaim12x12; dist: number; cx: number; cz: number } | null = null;
    for (const c of accessible) {
      const { sizeX, sizeZ } = getClaimDimensions(c);
      const cx = Math.round(c.minX + sizeX / 2);
      const cz = Math.round(c.minZ + sizeZ / 2);
      const dist = Math.round(Math.hypot(playerPos.x - cx, playerPos.z - cz));
      if (!best || dist < best.dist) {
        best = { claim: c, dist, cx, cz };
      }
    }
    return best;
  }, [world.claims, character.uid, character.characterName, playerPos.x, playerPos.z]);

  const capacity = useMemo(
    () => computeAe2VaultCapacity(drives, storageInventory),
    [drives, storageInventory]
  );
  const capPct = Math.min(
    100,
    Math.round((capacity.usedItems / Math.max(1, capacity.maxItems)) * 100)
  );

  const networkStats = useMemo(() => {
    let controllers = 0;
    let poweredControllers = 0;
    let assemblers = 0;
    let poweredAssemblers = 0;
    let cpus = 0;
    let poweredCpus = 0;
    let coprocessors = 0;
    for (const m of world.machines || []) {
      const nk = normalizeMachineKind(m.kind);
      const isOn = Boolean(m.enabled && grid.machinePowered[m.id]);
      if (nk === 'me_controller') {
        controllers++;
        if (isOn) poweredControllers++;
      } else if (nk === 'molecular_assembler') {
        assemblers++;
        if (isOn) poweredAssemblers++;
      } else if (nk === 'me_crafting_cpu') {
        cpus++;
        if (isOn) poweredCpus++;
      } else if (nk === 'me_coprocessor') {
        coprocessors++;
      }
    }
    return {
      controllers,
      poweredControllers,
      assemblers,
      poweredAssemblers,
      cpus,
      poweredCpus,
      coprocessors,
      hasAutocraftHardware: poweredAssemblers > 0 || poweredCpus > 0,
      online: Boolean(grid.hasOnlineMeNetwork),
    };
  }, [world.machines, grid]);

  const getCombinedCount = (itemId: ResourceItemId): number =>
    (character.inventory[itemId] || 0) + (storageInventory[itemId] || 0);

  // Compute summary of active Town Auto-Sell orders & surplus ready for the Courier
  const townSellSummary = useMemo(() => {
    let activeOrderCount = 0;
    let totalQueuedUnits = 0;
    let totalEstimatedCoins = 0;

    for (const id of Object.keys(ITEMS) as ResourceItemId[]) {
      const inVault = storageInventory[id] || 0;
      const explicitOrder = townSellOrders[id] || 0;
      const keepThresh = autoSellKeepThresholds[id];
      const hasKeep = typeof keepThresh === 'number' && keepThresh >= 0;
      const surplus = hasKeep ? Math.max(0, inVault - keepThresh!) : 0;

      if (explicitOrder > 0 || hasKeep) {
        activeOrderCount++;
      }
      const sellableNow = Math.min(inVault, explicitOrder) + (explicitOrder <= 0 ? surplus : 0);
      if (sellableNow > 0) {
        totalQueuedUnits += sellableNow;
        totalEstimatedCoins += sellableNow * getTownUnitSellPrice(id);
      }
    }
    return {
      activeOrderCount,
      totalQueuedUnits,
      totalEstimatedCoins,
    };
  }, [storageInventory, townSellOrders, autoSellKeepThresholds, hasCrafterBonus]);

  const vaultItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list: {
      id: ResourceItemId;
      name: string;
      shortName: string;
      category: string;
      color: string;
      accentColor: string;
      inBag: number;
      inVault: number;
      total: number;
      unitTownPrice: number;
      queuedToSell: number;
      keepThreshold: number | undefined;
    }[] = [];

    for (const id of Object.keys(ITEMS) as ResourceItemId[]) {
      const meta = ITEMS[id];
      const inBag = character.inventory[id] || 0;
      const inVault = storageInventory[id] || 0;
      const total = inBag + inVault;
      const queuedToSell = townSellOrders[id] || 0;
      const keepThreshold = autoSellKeepThresholds[id];
      if (total <= 0 && queuedToSell <= 0 && typeof keepThreshold !== 'number') continue;

      if (storageFilter !== 'all') {
        if (storageFilter === 'ore' && meta.category !== 'ore' && meta.category !== 'clump') continue;
        if (storageFilter === 'ingot' && meta.category !== 'ingot') continue;
        if (storageFilter === 'machine' && meta.category !== 'machine' && meta.category !== 'utility') continue;
        if (storageFilter === 'fuel' && meta.category !== 'fuel') continue;
        if (storageFilter === 'block' && meta.category !== 'block') continue;
        if (
          storageFilter === 'other' &&
          ['ore', 'clump', 'ingot', 'machine', 'utility', 'fuel', 'block'].includes(meta.category)
        ) {
          continue;
        }
      }

      if (
        q &&
        !meta.name.toLowerCase().includes(q) &&
        !meta.shortName.toLowerCase().includes(q) &&
        !id.toLowerCase().includes(q)
      ) {
        continue;
      }

      list.push({
        id,
        name: meta.name,
        shortName: meta.shortName,
        category: meta.category,
        color: meta.color,
        accentColor: meta.accentColor,
        inBag,
        inVault,
        total,
        unitTownPrice: getTownUnitSellPrice(id),
        queuedToSell,
        keepThreshold,
      });
    }

    list.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (b.inVault !== a.inVault) return b.inVault - a.inVault;
      return b.total - a.total;
    });
    return list;
  }, [
    character.inventory,
    storageInventory,
    townSellOrders,
    autoSellKeepThresholds,
    search,
    storageFilter,
    sortBy,
    hasCrafterBonus,
  ]);

  const townSellItems = useMemo(() => {
    const q = sellSearch.trim().toLowerCase();
    const list: {
      id: ResourceItemId;
      name: string;
      shortName: string;
      color: string;
      accentColor: string;
      inVault: number;
      unitTownPrice: number;
      queuedToSell: number;
      keepThreshold: number | undefined;
    }[] = [];

    for (const id of Object.keys(ITEMS) as ResourceItemId[]) {
      const meta = ITEMS[id];
      const unitTownPrice = getTownUnitSellPrice(id);
      if (unitTownPrice <= 0) continue;
      const inVault = storageInventory[id] || 0;
      const queuedToSell = townSellOrders[id] || 0;
      const keepThreshold = autoSellKeepThresholds[id];
      if (inVault <= 0 && queuedToSell <= 0 && typeof keepThreshold !== 'number') continue;

      if (
        q &&
        !meta.name.toLowerCase().includes(q) &&
        !meta.shortName.toLowerCase().includes(q) &&
        !id.toLowerCase().includes(q)
      ) {
        continue;
      }

      list.push({
        id,
        name: meta.name,
        shortName: meta.shortName,
        color: meta.color,
        accentColor: meta.accentColor,
        inVault,
        unitTownPrice,
        queuedToSell,
        keepThreshold,
      });
    }

    list.sort((a, b) => {
      const aActive = a.queuedToSell > 0 || typeof a.keepThreshold === 'number' ? 1 : 0;
      const bActive = b.queuedToSell > 0 || typeof b.keepThreshold === 'number' ? 1 : 0;
      if (bActive !== aActive) return bActive - aActive;
      if (b.inVault !== a.inVault) return b.inVault - a.inVault;
      return a.name.localeCompare(b.name);
    });
    return list;
  }, [storageInventory, townSellOrders, autoSellKeepThresholds, sellSearch, hasCrafterBonus]);

  const encodedSet = useMemo(() => new Set(patterns.map((p) => p.recipeId)), [patterns]);

  const filteredRecipes = useMemo(() => {
    const q = craftSearch
      .trim()
      .toLowerCase()
      .replace(/\bmolecule\b/g, 'molecular')
      .replace(/\b(?:virtex|vertex)\b/g, 'virex');
    return ALL_AUTOCRAFT_RECIPES.filter((r) => {
      const outMeta = ITEMS[r.outputId];
      if (q) {
        const matchesName = r.name.toLowerCase().includes(q);
        const matchesOut = (outMeta?.name || '').toLowerCase().includes(q);
        const matchesShort = (outMeta?.shortName || '').toLowerCase().includes(q);
        const matchesId = r.outputId.replace(/_/g, ' ').toLowerCase().includes(q);
        const matchesIng = r.inputs.some((inp) =>
          (ITEMS[inp.itemId]?.name || inp.itemId).toLowerCase().includes(q)
        );
        if (!matchesName && !matchesOut && !matchesShort && !matchesId && !matchesIng) {
          return false;
        }
      }
      if (craftableOnly && !isCreative) {
        return r.inputs.every((inp) => getCombinedCount(inp.itemId) >= inp.qty);
      }
      return true;
    }).sort((a, b) => {
      const aEnc = encodedSet.has(a.id) ? 1 : 0;
      const bEnc = encodedSet.has(b.id) ? 1 : 0;
      if (bEnc !== aEnc) return bEnc - aEnc;
      const aAfford =
        isCreative || a.inputs.every((i) => getCombinedCount(i.itemId) >= i.qty) ? 1 : 0;
      const bAfford =
        isCreative || b.inputs.every((i) => getCombinedCount(i.itemId) >= i.qty) ? 1 : 0;
      if (bAfford !== aAfford) return bAfford - aAfford;
      return (ITEMS[a.outputId]?.name || a.name).localeCompare(ITEMS[b.outputId]?.name || b.name);
    });
  }, [craftSearch, craftableOnly, isCreative, encodedSet, character.inventory, storageInventory]);

  const handleDepositEntireBackpack = () => {
    if (!canAccessTerminal) return;
    for (const [id, qty] of Object.entries(character.inventory) as [ResourceItemId, number][]) {
      if (!qty || qty <= 0) continue;
      if (character.hotbar.includes(id)) continue;
      onTransferItem(id, qty);
    }
  };

  return (
    <div className="mobile-sheet-backdrop" onClick={onClose}>
      <div
        className="mobile-sheet-panel max-w-5xl bg-[#0b0f17] border border-slate-700/80 text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-sheet-handle" aria-hidden="true" />
        {/* Header */}
        <div className="shrink-0 px-4 py-3 sm:px-5 sm:py-3.5 bg-[#111621] border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {canAccessTerminal ? (
                <Wifi className="w-4 h-4 text-[#22d3ee] shrink-0" />
              ) : (
                <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <h2 className="font-display text-sm sm:text-base font-bold text-white truncate">
                AE2 Wireless Crafting Terminal
              </h2>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-slate-400 tabular-nums">
              <span className={canAccessTerminal ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                {inOwnOrTrustedClaim
                  ? `Claim Link: ${standingClaim?.label || 'Your Claim'}`
                  : isCreative
                    ? 'Creative Link: Active'
                    : nearLocalMeHardware
                      ? 'Local ME Proximity Link'
                      : canAccessTerminal
                        ? 'ME Network Link'
                        : 'Out of Claim Range'}
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className={networkStats.online ? 'text-[#22d3ee]' : 'text-slate-400'}>
                {networkStats.online ? 'ME Network Online' : 'Standalone Vault Link'}
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>
                {capacity.usedItems.toLocaleString()} / {capacity.maxItems.toLocaleString()} items
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-emerald-300">
                Auto-Sell: Wireless (12s)
              </span>
              {ftbRemakeSnapshot && ftbRemakeSnapshot.ae2.channelsCapacity > 0 && (
                <>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>
                    {ftbRemakeSnapshot.ae2.channelsUsed}/{ftbRemakeSnapshot.ae2.channelsCapacity} ch
                  </span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close AE2 Wireless Crafting Terminal"
            className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white inline-flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Out-of-Claim Signal Lock Notice */}
        {!canAccessTerminal && (
          <div className="shrink-0 px-4 py-3 sm:px-5 bg-amber-950/40 border-b border-amber-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="space-y-0.5 text-xs">
              <div className="font-semibold text-amber-200 flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Outside Claim Wireless Range</span>
              </div>
              <p className="text-amber-100/80 leading-snug">
                {nearestAccessibleClaim
                  ? `Step inside "${nearestAccessibleClaim.claim.label}" (${nearestAccessibleClaim.dist}m away, X:${nearestAccessibleClaim.cx} Z:${nearestAccessibleClaim.cz}) or stand within 32m of your ME Controller / Molecular Assembler to transfer items and autocraft.`
                  : 'Stand within 32m of a placed ME Controller / Molecular Assembler or claim a 12×12 chunk to enable wireless Omni-Vault & autocrafting access.'}
              </p>
            </div>
            {!nearestAccessibleClaim && onQuickClaimHere && (
              <button
                type="button"
                onClick={onQuickClaimHere}
                className="min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Claim Land Here</span>
              </button>
            )}
          </div>
        )}

        {/* Segmented Navigation Tabs + Vault Fill Bar */}
        <div className="shrink-0 px-4 py-2.5 sm:px-5 bg-[#0e131d] border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:inline-flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
            {(
              [
                { id: 'vault', label: 'Omni-Vault', count: vaultItems.length, icon: Layers },
                {
                  id: 'town_sell',
                  label: 'Town Auto-Sell',
                  count: townSellSummary.activeOrderCount,
                  icon: Truck,
                },
                { id: 'crafting', label: 'Crafting', count: patterns.length, icon: Wrench },
                { id: 'queue', label: 'Queue & Drives', count: queue.length, icon: Cpu },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[40px] sm:min-h-[32px] px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#22d3ee]/15 text-[#22d3ee] border border-[#22d3ee]/40'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                  <span className="font-mono text-[10px] opacity-80 tabular-nums">
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Capacity progress readout */}
          <div className="lg:w-56 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 tabular-nums">
              <span>Vault Storage ({capacity.driveCount} drives)</span>
              <span className={capPct >= 90 ? 'text-red-400 font-semibold' : 'text-[#22d3ee]'}>
                {capPct}% · {capacity.usedTypes}/{capacity.maxTypes} types
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${capPct >= 90 ? 'bg-red-500' : 'bg-[#22d3ee]'}`}
                style={{ width: `${capPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Main Scrollable Content Area */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-4 sm:p-5 space-y-4">
          {/* TAB 1: OMNI-VAULT STORAGE */}
          {activeTab === 'vault' && (
            <div className="space-y-3">
              {/* Search & Quick Actions */}
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search Omni-Vault & Backpack items..."
                    className="w-full min-h-[42px] sm:min-h-[36px] bg-[#111621] border border-slate-700 rounded-lg pl-9 pr-3 py-1.5 text-base sm:text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#22d3ee]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={!canAccessTerminal}
                    onClick={onDepositAllOres}
                    className="min-h-[42px] sm:min-h-[36px] px-3 py-1.5 rounded-lg bg-[#22d3ee] hover:bg-[#67e8f9] text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <ArrowDownToLine className="w-3.5 h-3.5 shrink-0" />
                    <span>Deposit Ores &amp; Fuel</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canAccessTerminal}
                    onClick={handleDepositEntireBackpack}
                    title="Deposit all non-hotbar backpack items into Omni-Vault"
                    className="min-h-[42px] sm:min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <ArrowDownToLine className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                    <span>Deposit Bag</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('town_sell')}
                    className="min-h-[42px] sm:min-h-[36px] px-3 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Truck className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Town Auto-Sell ({townSellSummary.totalQueuedUnits.toLocaleString()})
                    </span>
                  </button>
                </div>
              </div>

              {/* Category Filters & Sort */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'ore', label: 'Ores' },
                      { id: 'ingot', label: 'Ingots' },
                      { id: 'machine', label: 'Machines' },
                      { id: 'fuel', label: 'Fuel' },
                      { id: 'block', label: 'Blocks' },
                      { id: 'other', label: 'Other' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setStorageFilter(f.id)}
                      className={`min-h-[34px] sm:min-h-[28px] px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                        storageFilter === f.id
                          ? 'bg-slate-700 text-white'
                          : 'bg-slate-900/80 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1 text-xs text-slate-400">
                  <span>Sort:</span>
                  <button
                    type="button"
                    onClick={() => setSortBy(sortBy === 'count' ? 'name' : 'count')}
                    className="min-h-[32px] sm:min-h-[26px] px-2.5 py-1 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 font-mono text-[11px] cursor-pointer"
                  >
                    {sortBy === 'count' ? 'Qty High → Low' : 'Name A → Z'}
                  </button>
                </div>
              </div>

              {/* Vault Item Grid */}
              {vaultItems.length === 0 ? (
                <div className="border border-slate-800 bg-[#111621] rounded-lg p-8 text-center space-y-1.5">
                  <div className="text-sm font-semibold text-slate-200">
                    No matching items in Omni-Vault or Backpack
                  </div>
                  <p className="text-xs text-slate-400">
                    Mine resources, deposit from your Backpack, or connect machines via ME Controllers &amp; Ender Tesseracts.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {vaultItems.map((item) => (
                    <div
                      key={item.id}
                      className="border border-slate-800 bg-[#111621] rounded-lg p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-7 h-7 rounded border border-black/60 shrink-0"
                          style={{
                            backgroundColor: item.color,
                            boxShadow: `inset -3px -3px 0 ${item.accentColor}`,
                          }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-semibold text-white truncate flex items-center gap-1.5">
                            <span className="truncate">{item.name}</span>
                            {item.queuedToSell > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 font-mono text-[10px] text-amber-300 shrink-0">
                                Selling {item.queuedToSell}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                            <span className="text-[#22d3ee] font-semibold">
                              Vault: {item.inVault.toLocaleString()}
                            </span>
                            <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
                            <span>Bag: {item.inBag.toLocaleString()}</span>
                            {item.unitTownPrice > 0 && (
                              <>
                                <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
                                <span className="text-amber-300">{item.unitTownPrice}c/ea</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={!canAccessTerminal || item.inVault <= 0}
                          onClick={() => onTransferItem(item.id, -1)}
                          title="Withdraw 1 to Backpack"
                          className="min-h-[38px] sm:min-h-[30px] px-2 py-1 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-emerald-300 font-mono text-[11px] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          disabled={!canAccessTerminal || item.inVault <= 0}
                          onClick={() => onTransferItem(item.id, -Math.min(16, item.inVault))}
                          title="Withdraw up to 16 to Backpack"
                          className="min-h-[38px] sm:min-h-[30px] px-2 py-1 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-emerald-300 font-mono text-[11px] inline-flex items-center gap-0.5 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                        >
                          <ArrowUpFromLine className="w-3 h-3" />
                          <span>16</span>
                        </button>
                        <button
                          type="button"
                          disabled={!canAccessTerminal || item.inBag <= 0}
                          onClick={() => onTransferItem(item.id, Math.min(16, item.inBag))}
                          title="Deposit up to 16 to Omni-Vault"
                          className="min-h-[38px] sm:min-h-[30px] px-2 py-1 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-sky-300 font-mono text-[11px] inline-flex items-center gap-0.5 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                        >
                          <ArrowDownToLine className="w-3 h-3" />
                          <span>16</span>
                        </button>
                        <button
                          type="button"
                          disabled={!canAccessTerminal || item.inBag <= 0}
                          onClick={() => onTransferItem(item.id, item.inBag)}
                          title="Deposit full stack to Omni-Vault"
                          className="min-h-[38px] sm:min-h-[30px] px-2 py-1 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-sky-300 font-mono text-[11px] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                        >
                          All
                        </button>
                        {onSetAe2TownSellOrder && item.unitTownPrice > 0 && item.inVault > 0 && (
                          <button
                            type="button"
                            disabled={!canAccessTerminal}
                            onClick={() => {
                              const addAmt = Math.min(16, item.inVault);
                              const nextQty = Math.min(item.inVault, item.queuedToSell + addAmt);
                              onSetAe2TownSellOrder(item.id, nextQty);
                            }}
                            title="Queue up to 16 from Omni-Vault for direct wireless Town Market auto-sell"
                            className="min-h-[38px] sm:min-h-[30px] px-2 py-1 rounded border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-mono text-[11px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            <Coins className="w-3 h-3 shrink-0" />
                            <span>Sell 16</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: DIRECT WIRELESS TOWN MARKET AUTO-SELL */}
          {activeTab === 'town_sell' && (
            <div className="space-y-4">
              {/* Direct Wireless Town Market Export Status Banner */}
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/25 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Truck className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span className="text-xs sm:text-sm font-bold text-white">
                      Direct AE2 Wireless Town Market Auto-Sell
                    </span>
                    <span className="px-2 py-0.5 rounded font-mono text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      ACTIVE · 12s CYCLE
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Your AE2 Omni-Vault automatically teleports queued items and surplus reserves directly to the Safe Town Market every 12 seconds (+10% Town Market bonus{hasCrafterBonus ? ' +25% Crafter bonus' : ''}) and credits Foundry Coins straight to your account.
                  </p>
                </div>
              </div>

              {/* Active Sell Queue Summary Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="border border-slate-800 bg-[#111621] rounded-lg p-3">
                  <div className="text-[11px] text-slate-400">Queued Items for Auto-Sell</div>
                  <div className="mt-1 font-mono text-base font-bold text-white tabular-nums">
                    {townSellSummary.totalQueuedUnits.toLocaleString()} items
                  </div>
                </div>
                <div className="border border-slate-800 bg-[#111621] rounded-lg p-3">
                  <div className="text-[11px] text-slate-400">Estimated Town Payout</div>
                  <div className="mt-1 font-mono text-base font-bold text-amber-300 tabular-nums">
                    +{townSellSummary.totalEstimatedCoins.toLocaleString()} Coins
                  </div>
                </div>
                <div className="border border-slate-800 bg-[#111621] rounded-lg p-3">
                  <div className="text-[11px] text-slate-400">Your Current Balance</div>
                  <div className="mt-1 font-mono text-base font-bold text-emerald-400 tabular-nums">
                    {character.credits.toLocaleString()} Coins
                  </div>
                </div>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={sellSearch}
                  onChange={(e) => setSellSearch(e.target.value)}
                  placeholder="Search Omni-Vault items to set Town Auto-Sell amount or Keep Reserve..."
                  className="w-full min-h-[42px] sm:min-h-[36px] bg-[#111621] border border-slate-700 rounded-lg pl-9 pr-3 py-1.5 text-base sm:text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#22d3ee]"
                />
              </div>

              {/* Item Auto-Sell Configuration List */}
              {townSellItems.length === 0 ? (
                <div className="border border-slate-800 bg-[#111621] rounded-lg p-8 text-center space-y-1.5">
                  <div className="text-sm font-semibold text-slate-200">
                    No sellable items in AE2 Omni-Vault
                  </div>
                  <p className="text-xs text-slate-400">
                    Deposit ores, ingots, crops, or crafted goods into your Omni-Vault to schedule direct wireless Town Market auto-sales.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {townSellItems.map((item) => {
                    const customVal =
                      customSellInputs[item.id] !== undefined
                        ? customSellInputs[item.id]!
                        : item.queuedToSell > 0
                          ? String(item.queuedToSell)
                          : '';
                    const hasKeep = typeof item.keepThreshold === 'number' && item.keepThreshold >= 0;
                    const surplusNow = hasKeep
                      ? Math.max(0, item.inVault - item.keepThreshold!)
                      : 0;
                    const effectiveSellUnits =
                      item.queuedToSell > 0
                        ? Math.min(item.inVault, item.queuedToSell)
                        : surplusNow;
                    const estPayout = effectiveSellUnits * item.unitTownPrice;

                    return (
                      <div
                        key={item.id}
                        className={`border rounded-lg p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                          item.queuedToSell > 0 || hasKeep
                            ? 'border-amber-500/45 bg-[#141a28]'
                            : 'border-slate-800 bg-[#111621]'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className="w-7 h-7 rounded border border-black/60 shrink-0 mt-0.5"
                            style={{
                              backgroundColor: item.color,
                              boxShadow: `inset -3px -3px 0 ${item.accentColor}`,
                            }}
                          />
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-semibold text-white flex flex-wrap items-center gap-2">
                              <span className="truncate">{item.name}</span>
                              <span className="font-mono text-[11px] text-amber-300 tabular-nums">
                                {item.unitTownPrice} Coins / ea
                              </span>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                              <span className="text-[#22d3ee] font-semibold">
                                In AE2 Vault: {item.inVault.toLocaleString()}
                              </span>
                              {item.queuedToSell > 0 && (
                                <>
                                  <span aria-hidden="true" className="text-slate-600">·</span>
                                  <span className="text-amber-300 font-semibold">
                                    Auto-Sell Order: {item.queuedToSell.toLocaleString()}
                                  </span>
                                </>
                              )}
                              {hasKeep && (
                                <>
                                  <span aria-hidden="true" className="text-slate-600">·</span>
                                  <span className="text-emerald-300 font-semibold">
                                    Keep Reserve: {item.keepThreshold} (Surplus: {surplusNow})
                                  </span>
                                </>
                              )}
                              {estPayout > 0 && (
                                <>
                                  <span aria-hidden="true" className="text-slate-600">·</span>
                                  <span className="text-amber-200">
                                    Est. +{estPayout.toLocaleString()}c
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Amount to Auto-Sell & Reserve Controls */}
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={0}
                              max={99999}
                              value={customVal}
                              onChange={(e) =>
                                setCustomSellInputs((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.value,
                                }))
                              }
                              placeholder="Qty to sell"
                              className="w-24 min-h-[38px] sm:min-h-[30px] bg-slate-950 border border-slate-700 rounded px-2 py-1 text-base sm:text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                            />
                            <button
                              type="button"
                              disabled={!canAccessTerminal || !onSetAe2TownSellOrder}
                              onClick={() => {
                                const parsed = Math.max(0, Math.floor(Number(customVal) || 0));
                                onSetAe2TownSellOrder?.(item.id, parsed);
                              }}
                              className="min-h-[38px] sm:min-h-[30px] px-2.5 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-mono text-[11px] font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              Set Qty
                            </button>
                          </div>

                          <button
                            type="button"
                            disabled={!canAccessTerminal || !onSetAe2TownSellOrder || item.inVault <= 0}
                            onClick={() => {
                              const next = Math.min(item.inVault, item.queuedToSell + 10);
                              onSetAe2TownSellOrder?.(item.id, next);
                              setCustomSellInputs((prev) => ({ ...prev, [item.id]: String(next) }));
                            }}
                            className="min-h-[38px] sm:min-h-[30px] px-2 py-1 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-amber-300 font-mono text-[11px] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            +10
                          </button>

                          <button
                            type="button"
                            disabled={!canAccessTerminal || !onSetAe2TownSellOrder || item.inVault <= 0}
                            onClick={() => {
                              const next = Math.min(item.inVault, item.queuedToSell + 32);
                              onSetAe2TownSellOrder?.(item.id, next);
                              setCustomSellInputs((prev) => ({ ...prev, [item.id]: String(next) }));
                            }}
                            className="min-h-[38px] sm:min-h-[30px] px-2 py-1 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-amber-300 font-mono text-[11px] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            +32
                          </button>

                          <button
                            type="button"
                            disabled={!canAccessTerminal || !onSetAe2TownSellOrder || item.inVault <= 0}
                            onClick={() => {
                              onSetAe2TownSellOrder?.(item.id, item.inVault);
                              setCustomSellInputs((prev) => ({
                                ...prev,
                                [item.id]: String(item.inVault),
                              }));
                            }}
                            className="min-h-[38px] sm:min-h-[30px] px-2 py-1 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-amber-300 font-mono text-[11px] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            All ({item.inVault})
                          </button>

                          {onSetAe2AutoSellKeepThreshold && (
                            <button
                              type="button"
                              disabled={!canAccessTerminal}
                              onClick={() => {
                                const cur = item.keepThreshold;
                                const next =
                                  cur === undefined
                                    ? 32
                                    : cur === 32
                                      ? 64
                                      : cur === 64
                                        ? 128
                                        : null;
                                onSetAe2AutoSellKeepThreshold(item.id, next);
                              }}
                              title="Cycle Auto-Sell Surplus Reserve (Off → Keep 32 → Keep 64 → Keep 128)"
                              className={`min-h-[38px] sm:min-h-[30px] px-2.5 py-1 rounded border font-mono text-[11px] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap ${
                                hasKeep
                                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {hasKeep ? `Keep ${item.keepThreshold}` : 'Keep: Off'}
                            </button>
                          )}

                          {(item.queuedToSell > 0 || hasKeep) && (
                            <button
                              type="button"
                              disabled={!canAccessTerminal}
                              onClick={() => {
                                onSetAe2TownSellOrder?.(item.id, 0);
                                onSetAe2AutoSellKeepThreshold?.(item.id, null);
                                setCustomSellInputs((prev) => ({ ...prev, [item.id]: '' }));
                              }}
                              className="min-h-[38px] sm:min-h-[30px] px-2 py-1 rounded border border-red-500/40 bg-red-950/40 hover:bg-red-900/50 text-red-200 font-mono text-[11px] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: WIRELESS CRAFTING & PATTERN ENCODING */}
          {activeTab === 'crafting' && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={craftSearch}
                    onChange={(e) => setCraftSearch(e.target.value)}
                    placeholder="Search craftable items & AE2 autocrafting patterns..."
                    className="w-full min-h-[42px] sm:min-h-[36px] bg-[#111621] border border-slate-700 rounded-lg pl-9 pr-3 py-1.5 text-base sm:text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#22d3ee]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setCraftableOnly((v) => !v)}
                  className={`min-h-[42px] sm:min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                    craftableOnly
                      ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                  }`}
                >
                  {craftableOnly ? 'Showing Craftable Only' : 'Filter: Craftable Only'}
                </button>
              </div>

              <div className="text-xs text-slate-400">
                Craft directly using pooled Backpack + Omni-Vault materials, or encode recipes as AE2 Patterns and queue batch autocrafting jobs.
              </div>

              <div className="space-y-2">
                {filteredRecipes.slice(0, 60).map((recipe) => {
                  const outMeta = ITEMS[recipe.outputId];
                  const isEncoded = encodedSet.has(recipe.id);
                  const pat = patterns.find((p) => p.recipeId === recipe.id);
                  const canAfford =
                    isCreative ||
                    recipe.inputs.every((i) => getCombinedCount(i.itemId) >= i.qty);
                  const inVaultCount = storageInventory[recipe.outputId] || 0;

                  return (
                    <div
                      key={recipe.id}
                      className="border border-slate-800 bg-[#111621] rounded-lg p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className="w-7 h-7 rounded border border-black/60 shrink-0 mt-0.5"
                          style={{
                            backgroundColor: outMeta?.color || '#22d3ee',
                            boxShadow: `inset -3px -3px 0 ${outMeta?.accentColor || '#0e7490'}`,
                          }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-semibold text-white flex flex-wrap items-center gap-x-2">
                            <span className="truncate">{outMeta?.name || recipe.name}</span>
                            <span className="font-mono text-[11px] text-[#22d3ee] tabular-nums">
                              ×{recipe.outputQty}
                            </span>
                            {inVaultCount > 0 && (
                              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                                ({inVaultCount.toLocaleString()} in vault)
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] tabular-nums">
                            {recipe.inputs.map((inp, idx) => {
                              const have = getCombinedCount(inp.itemId);
                              const ok = isCreative || have >= inp.qty;
                              return (
                                <span
                                  key={`${inp.itemId}_${idx}`}
                                  className={ok ? 'text-slate-300' : 'text-red-400'}
                                >
                                  {inp.qty}× {ITEMS[inp.itemId]?.shortName || inp.itemId}{' '}
                                  <span className="text-slate-500">({have})</span>
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={!canAccessTerminal || !canAfford}
                          onClick={() => onCraftRecipe(recipe.id)}
                          className="min-h-[38px] sm:min-h-[32px] px-3 py-1 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap"
                        >
                          Craft
                        </button>

                        <button
                          type="button"
                          disabled={!canAccessTerminal}
                          onClick={() => onToggleAe2Pattern(recipe.id)}
                          className={`min-h-[38px] sm:min-h-[32px] px-2.5 py-1 rounded-md border font-mono text-[11px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap ${
                            isEncoded
                              ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                              : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                          }`}
                        >
                          {isEncoded ? 'Pattern Saved' : 'Encode Pattern'}
                        </button>

                        {isEncoded && (
                          <>
                            <button
                              type="button"
                              disabled={!canAccessTerminal}
                              onClick={() => onQueueAe2Craft(recipe.id, 1)}
                              className="min-h-[38px] sm:min-h-[32px] px-2.5 py-1 rounded-md bg-[#22d3ee] hover:bg-[#67e8f9] text-slate-950 font-mono text-[11px] font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              Queue +1
                            </button>
                            <button
                              type="button"
                              disabled={!canAccessTerminal}
                              onClick={() => onQueueAe2Craft(recipe.id, 10)}
                              className="min-h-[38px] sm:min-h-[32px] px-2.5 py-1 rounded-md bg-sky-400 hover:bg-sky-300 text-slate-950 font-mono text-[11px] font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              +10
                            </button>
                            <button
                              type="button"
                              disabled={!canAccessTerminal}
                              onClick={() => {
                                const cur = pat?.autoStockTarget || 0;
                                const next = cur === 0 ? 16 : cur === 16 ? 64 : 0;
                                onSetAe2AutoStock(recipe.id, next);
                              }}
                              title="Cycle auto-stock target (0 → 16 → 64)"
                              className={`min-h-[38px] sm:min-h-[32px] px-2.5 py-1 rounded-md border font-mono text-[11px] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap ${
                                (pat?.autoStockTarget || 0) > 0
                                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              Stock: {pat?.autoStockTarget || 0}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: ACTIVE CRAFTING QUEUE & STORAGE DRIVES */}
          {activeTab === 'queue' && (
            <div className="space-y-5">
              {/* ME Network Hardware Summary */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                <div className="border border-slate-800 bg-[#111621] rounded-lg p-3">
                  <div className="text-[11px] text-slate-400">ME Controllers</div>
                  <div className="mt-1 font-mono text-base font-bold text-white tabular-nums">
                    {networkStats.poweredControllers} / {networkStats.controllers} online
                  </div>
                </div>
                <div className="border border-slate-800 bg-[#111621] rounded-lg p-3">
                  <div className="text-[11px] text-slate-400">Molecular Assemblers</div>
                  <div className="mt-1 font-mono text-base font-bold text-[#22d3ee] tabular-nums">
                    {networkStats.poweredAssemblers} / {networkStats.assemblers} active
                  </div>
                </div>
                <div className="border border-slate-800 bg-[#111621] rounded-lg p-3">
                  <div className="text-[11px] text-slate-400">Crafting CPUs</div>
                  <div className="mt-1 font-mono text-base font-bold text-emerald-400 tabular-nums">
                    {networkStats.poweredCpus}/{networkStats.cpus} CPUs · {networkStats.coprocessors} Co-Proc
                  </div>
                </div>
                <div className="border border-slate-800 bg-[#111621] rounded-lg p-3">
                  <div className="text-[11px] text-slate-400">Encoded Patterns</div>
                  <div className="mt-1 font-mono text-base font-bold text-amber-300 tabular-nums">
                    {patterns.length} saved · {queue.length} queued
                  </div>
                </div>
              </div>

              {!networkStats.hasAutocraftHardware && (
                <div className="border border-amber-500/40 bg-amber-950/30 rounded-lg p-3 text-xs text-amber-100 flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-amber-200">No powered autocrafter detected.</strong> Place and power a{' '}
                    <strong className="text-white">Molecular Assembler</strong> (or{' '}
                    <strong className="text-white">ME Crafting CPU</strong>) to automatically execute queued jobs in the background (with recursive sub-crafting from Vault, Backpack, &amp; connected chests).
                  </span>
                </div>
              )}

              {/* Active Queue List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-200">
                    Active Autocrafting Queue ({queue.length})
                  </h3>
                  {patterns.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('crafting')}
                      className="text-xs text-[#22d3ee] hover:underline cursor-pointer"
                    >
                      Queue more patterns
                    </button>
                  )}
                </div>

                {queue.length === 0 ? (
                  <div className="border border-slate-800 bg-[#111621] rounded-lg p-6 text-center space-y-1">
                    <div className="text-sm font-semibold text-slate-300">
                      Crafting queue is idle
                    </div>
                    <p className="text-xs text-slate-400">
                      Open the Crafting tab to encode patterns and queue batch jobs (+1 / +10) or set Auto-Stock levels.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {queue.map((job) => {
                      const rec = findAutocraftRecipe(job.recipeId);
                      const outMeta = rec ? ITEMS[rec.outputId] : null;
                      const pct = Math.min(100, Math.round(((job.progressSec || 0) / 2) * 100));
                      const missingInputs = rec
                        ? rec.inputs
                            .map((inp) => ({
                              itemId: inp.itemId,
                              need: inp.qty,
                              have: getCombinedCount(inp.itemId),
                            }))
                            .filter((x) => x.have < x.need)
                        : [];
                      return (
                        <div
                          key={job.id}
                          className="border border-[#22d3ee]/35 bg-[#111621] rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs sm:text-sm font-semibold text-white truncate">
                                {outMeta?.name || rec?.name || job.recipeId}
                              </span>
                              <span className="font-mono text-xs text-[#22d3ee] tabular-nums shrink-0">
                                {job.remainingQty} remaining
                              </span>
                            </div>
                            <div className="text-[11px] font-mono">
                              {!networkStats.hasAutocraftHardware ? (
                                <span className="text-amber-300">
                                  Paused: Power a Molecular Assembler or ME Crafting CPU
                                </span>
                              ) : missingInputs.length > 0 ? (
                                <span className="text-amber-300">
                                  Waiting on materials (or sub-craft):{' '}
                                  {missingInputs
                                    .map(
                                      (m) =>
                                        `${m.need - m.have}× ${ITEMS[m.itemId]?.shortName || m.itemId}`
                                    )
                                    .join(', ')}
                                </span>
                              ) : (
                                <span className="text-emerald-400">
                                  Autocrafting via powered ME network...
                                </span>
                              )}
                            </div>
                            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className={`h-full transition-all ${
                                  !networkStats.hasAutocraftHardware || missingInputs.length > 0
                                    ? 'bg-amber-400'
                                    : 'bg-[#22d3ee]'
                                }`}
                                style={{ width: `${Math.max(12, pct)}%` }}
                              />
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!canAccessTerminal}
                            onClick={() => onCancelAe2Job(job.id)}
                            className="min-h-[38px] sm:min-h-[32px] px-3 py-1 rounded-md border border-red-500/40 bg-red-950/50 hover:bg-red-900/60 text-red-200 font-semibold text-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                          >
                            Cancel
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* ME Storage Drive Bays */}
              <div className="space-y-2.5 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5">
                    <HardDrive className="w-3.5 h-3.5 text-[#22d3ee]" />
                    <span>ME Storage Drive Bays ({drives.length}/10)</span>
                  </h3>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    Capacity: {capacity.maxItems.toLocaleString()} items
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {Array.from({ length: 10 }).map((_, idx) => {
                    const dId = drives[idx];
                    const dSpec = dId ? AE2_DRIVE_SPECS[dId] : null;
                    return (
                      <div
                        key={idx}
                        className={`p-2.5 rounded-lg border flex flex-col justify-between gap-1.5 ${
                          dSpec
                            ? 'border-[#22d3ee]/45 bg-[#121d2b]'
                            : 'border-dashed border-slate-800 bg-[#0d111a]'
                        }`}
                      >
                        {dSpec ? (
                          <>
                            <div
                              className="text-xs font-semibold truncate"
                              style={{ color: dSpec.color }}
                            >
                              {dSpec.shortLabel}
                            </div>
                            <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                              +{(dSpec.itemCapacity / 1000).toFixed(1)}k items
                            </div>
                            <button
                              type="button"
                              disabled={!canAccessTerminal}
                              onClick={() => onRemoveAe2Drive(idx)}
                              className="min-h-[34px] sm:min-h-[26px] rounded bg-slate-800 hover:bg-red-700 text-slate-200 hover:text-white font-mono text-[10px] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              Eject
                            </button>
                          </>
                        ) : (
                          <div className="text-[11px] font-mono text-slate-600 py-3 text-center">
                            Bay #{idx + 1}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Install Drive Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {AE2_DRIVE_IDS.map((dId) => {
                    const dSpec = AE2_DRIVE_SPECS[dId];
                    const owned = getCombinedCount(dId);
                    const canInstall = canAccessTerminal && owned > 0 && drives.length < 10;
                    return (
                      <button
                        key={dId}
                        type="button"
                        disabled={!canInstall}
                        onClick={() => onInstallAe2Drive(dId)}
                        className="min-h-[44px] p-2 rounded-lg border border-slate-800 bg-[#111621] hover:border-[#22d3ee]/50 text-left flex flex-col justify-between cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                      >
                        <div
                          className="text-[11px] font-semibold truncate"
                          style={{ color: dSpec.color }}
                        >
                          + Install {dSpec.shortLabel}
                        </div>
                        <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                          Owned: {owned}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
