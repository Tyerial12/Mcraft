import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Flame,
  MapPin,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { ITEMS, MACHINE_SPECS } from '../data/catalog';
import {
  DRACONIC_RITUAL_INFUSIONS,
  type DraconicRitualRecipe,
} from '../data/ftbUltimateDraconicData';
import { scanPhysicalFusionInjectors } from '../data/ftbUltimateRedesignData';
import { getDraconicFusionPhaseLabel } from '../engine/three/draconicRitualVfx';
import type {
  ActiveDraconicRitual,
  CharacterProfile,
  EquipmentSlotKey,
  PickaxeTier,
  PlacedMachine,
  PowerGridSnapshot,
  ResourceItemId,
} from '../types/game';

interface DraconicRitualInfusionModalProps {
  character: CharacterProfile;
  machines: PlacedMachine[];
  grid: PowerGridSnapshot;
  storageInventory: Partial<Record<ResourceItemId, number>>;
  isCreative: boolean;
  initialMachineId?: string | null;
  playerCoords?: { x: number; y: number; z: number } | null;
  activeRituals: ActiveDraconicRitual[];
  onStartRitual: (
    machineId: string,
    recipeId: string,
    catalystChoice: ResourceItemId | '__pickaxe_tier__'
  ) => void;
  onCancelRitual: (ritualId: string) => void;
  onClose: () => void;
}

const DRACONIC_ALTAR_KINDS = new Set([
  'draconic_fusion_core',
  'draconic_reactor',
  'draconic_energy_core',
]);

const PICKAXE_TIER_RANK: Record<PickaxeTier, number> = {
  wood: 1,
  stone: 2,
  iron: 3,
  diamond: 4,
  titanium_drill: 5,
};

const FUSION_PHASES = [
  { threshold: 0, title: 'Charging Injectors', detail: '4 Chaos Injectors draw FE flux' },
  { threshold: 0.25, title: 'Fracturing Lattice', detail: 'Standard catalyst matrix unlocks' },
  { threshold: 0.55, title: 'Binding Matrix', detail: 'Awakened Draconium fuses into core' },
  { threshold: 0.85, title: 'Stabilizing Core', detail: 'Containment rings seal output' },
] as const;

export const DraconicRitualInfusionModal: React.FC<DraconicRitualInfusionModalProps> = ({
  character,
  machines,
  grid,
  storageInventory,
  isCreative,
  initialMachineId,
  playerCoords,
  activeRituals,
  onStartRitual,
  onCancelRitual,
  onClose,
}) => {
  const draconicAltars = useMemo(
    () => machines.filter((m) => DRACONIC_ALTAR_KINDS.has(m.kind)),
    [machines]
  );

  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(() => {
    if (initialMachineId && draconicAltars.some((m) => m.id === initialMachineId)) {
      return initialMachineId;
    }
    const activeFirst = activeRituals[0]?.machineId;
    if (activeFirst && draconicAltars.some((m) => m.id === activeFirst)) {
      return activeFirst;
    }
    const fusionCore = draconicAltars.find((m) => m.kind === 'draconic_fusion_core');
    return fusionCore?.id || draconicAltars[0]?.id || null;
  });

  const [categoryFilter, setCategoryFilter] = useState<'all' | 'tools' | 'armor'>('all');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(() => {
    const activeForInitial = activeRituals.find((r) => r.machineId === selectedMachineId);
    return activeForInitial?.recipeId || DRACONIC_RITUAL_INFUSIONS[0].id;
  });
  const [selectedCatalyst, setSelectedCatalyst] = useState<ResourceItemId | '__pickaxe_tier__'>(
    DRACONIC_RITUAL_INFUSIONS[0].acceptedCatalysts[0]
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Tick smoothly whenever at least one 3D ritual is active in the world
  useEffect(() => {
    if (activeRituals.length === 0) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 80);
    return () => window.clearInterval(id);
  }, [activeRituals.length]);

  // Keep selected altar valid if altars change
  useEffect(() => {
    if (selectedMachineId && draconicAltars.some((m) => m.id === selectedMachineId)) {
      return;
    }
    setSelectedMachineId(draconicAltars[0]?.id || null);
  }, [draconicAltars, selectedMachineId]);

  const selectedAltar = useMemo(
    () => draconicAltars.find((m) => m.id === selectedMachineId) || null,
    [draconicAltars, selectedMachineId]
  );

  const scannedInjectors = useMemo(
    () => scanPhysicalFusionInjectors(selectedAltar, machines),
    [selectedAltar, machines]
  );

  const activeRitualOnAltar = useMemo(
    () =>
      selectedAltar
        ? activeRituals.find((r) => r.machineId === selectedAltar.id) || null
        : null,
    [activeRituals, selectedAltar]
  );

  // Sync displayed recipe to active ritual when switching to a fusing altar
  useEffect(() => {
    if (activeRitualOnAltar) {
      setSelectedRecipeId(activeRitualOnAltar.recipeId);
    }
  }, [activeRitualOnAltar]);

  const visibleRecipes = useMemo(() => {
    if (categoryFilter === 'all') return DRACONIC_RITUAL_INFUSIONS;
    return DRACONIC_RITUAL_INFUSIONS.filter((r) => r.category === categoryFilter);
  }, [categoryFilter]);

  const activeRecipe: DraconicRitualRecipe = useMemo(
    () =>
      DRACONIC_RITUAL_INFUSIONS.find((r) => r.id === selectedRecipeId) ||
      DRACONIC_RITUAL_INFUSIONS[0],
    [selectedRecipeId]
  );

  // Pool counters across Backpack, ME Network Vault, and selected Altar Container
  const getPoolCount = (itemId: ResourceItemId): number => {
    const inBag = character.inventory?.[itemId] || 0;
    const inStorage = storageInventory?.[itemId] || 0;
    const inAltar = selectedAltar?.containerInventory?.[itemId] || 0;
    return inBag + inStorage + inAltar;
  };

  const equippedMap = character.equippedSlots || {};
  const equippedByItem = useMemo(() => {
    const out = new Map<ResourceItemId, EquipmentSlotKey>();
    for (const [slotKey, itemId] of Object.entries(equippedMap) as Array<
      [EquipmentSlotKey, ResourceItemId | null | undefined]
    >) {
      if (itemId) out.set(itemId, slotKey);
    }
    return out;
  }, [equippedMap]);

  const pickaxeTierEligible =
    (PICKAXE_TIER_RANK[character.pickaxeTier] ?? 0) >= PICKAXE_TIER_RANK.iron;

  const catalystOptions = useMemo(() => {
    const opts: Array<{
      value: ResourceItemId | '__pickaxe_tier__';
      label: string;
      sourceTag: string;
      available: boolean;
      color: string;
    }> = [];

    for (const catId of activeRecipe.acceptedCatalysts) {
      const count = getPoolCount(catId);
      const eqSlot = equippedByItem.get(catId);
      const itemMeta = ITEMS[catId];
      opts.push({
        value: catId,
        label: itemMeta?.name || catId,
        sourceTag:
          count > 0
            ? `${count}× Bag/ME`
            : eqSlot
              ? `Equipped (${eqSlot})`
              : 'Missing',
        available: isCreative || count > 0 || Boolean(eqSlot),
        color: itemMeta?.color || '#94a3b8',
      });
    }

    if (activeRecipe.allowsPickaxeTierCatalyst) {
      opts.push({
        value: '__pickaxe_tier__',
        label: `Active Pickaxe Tier (${character.pickaxeTier.replace(/_/g, ' ')})`,
        sourceTag: pickaxeTierEligible ? 'Iron+ Tier Ready' : 'Requires Iron+ Tier',
        available: isCreative || pickaxeTierEligible,
        color: '#38bdf8',
      });
    }
    return opts;
  }, [
    activeRecipe,
    character.inventory,
    character.pickaxeTier,
    equippedByItem,
    isCreative,
    pickaxeTierEligible,
    selectedAltar,
    storageInventory,
  ]);

  // Keep selected catalyst aligned with recipe & prefer first available catalyst
  useEffect(() => {
    const currentValid = catalystOptions.find((o) => o.value === selectedCatalyst);
    if (currentValid && currentValid.available) return;
    const firstAvailable = catalystOptions.find((o) => o.available) || catalystOptions[0];
    if (firstAvailable && firstAvailable.value !== selectedCatalyst) {
      setSelectedCatalyst(firstAvailable.value);
    }
  }, [catalystOptions, selectedCatalyst]);

  const selectedAltarPowered = useMemo(() => {
    if (!selectedAltar) return false;
    if (isCreative) return true;
    return (
      Boolean(grid.machinePowered[selectedAltar.id]) ||
      selectedAltar.kind === 'draconic_reactor' ||
      selectedAltar.kind === 'draconic_energy_core'
    );
  }, [grid.machinePowered, isCreative, selectedAltar]);

  const chaosShardCount = getPoolCount('chaos_shard');
  const hasChaosShards = isCreative || chaosShardCount >= activeRecipe.chaosShardCost;
  const extraChecks = activeRecipe.extraReagents.map((req) => {
    const have = getPoolCount(req.itemId);
    return {
      ...req,
      have,
      ok: isCreative || have >= req.qty,
      name: ITEMS[req.itemId]?.name || req.itemId,
      color: ITEMS[req.itemId]?.color || '#f59e0b',
    };
  });
  const hasAllExtras = extraChecks.every((e) => e.ok);
  const chosenCatalystOpt =
    catalystOptions.find((o) => o.value === selectedCatalyst) || catalystOptions[0];
  const hasChosenCatalyst = Boolean(chosenCatalystOpt?.available);

  const canIgniteRitual =
    Boolean(selectedAltar) &&
    !activeRitualOnAltar &&
    selectedAltarPowered &&
    hasChaosShards &&
    hasAllExtras &&
    hasChosenCatalyst;

  // Compute live 3D progress for the selected altar (0 when idle)
  const liveProgress01 = activeRitualOnAltar
    ? Math.max(
        0,
        Math.min(
          1,
          (nowMs - activeRitualOnAltar.startedAtMs) /
            Math.max(1000, activeRitualOnAltar.durationMs)
        )
      )
    : 0;
  const livePct = Math.round(liveProgress01 * 100);
  const liveRemainingSec = activeRitualOnAltar
    ? Math.max(
        0,
        (activeRitualOnAltar.startedAtMs + activeRitualOnAltar.durationMs - nowMs) / 1000
      )
    : 0;
  const livePhase = getDraconicFusionPhaseLabel(liveProgress01);

  const distanceToAltar = useMemo(() => {
    if (!selectedAltar || !playerCoords) return null;
    const dx = selectedAltar.x + 0.5 - playerCoords.x;
    const dy = selectedAltar.y - playerCoords.y;
    const dz = selectedAltar.z + 0.5 - playerCoords.z;
    return Math.round(Math.hypot(dx, dy, dz));
  }, [playerCoords, selectedAltar]);

  const outputItem = ITEMS[activeRecipe.outputId];
  const ritualDurationSec = activeRecipe.chaosShardCost >= 4 ? 14 : 10;

  const isRecipeReady = (recipe: DraconicRitualRecipe): boolean => {
    if (isCreative) return true;
    if (getPoolCount('chaos_shard') < recipe.chaosShardCost) return false;
    for (const req of recipe.extraReagents) {
      if (getPoolCount(req.itemId) < req.qty) return false;
    }
    const hasCat =
      recipe.acceptedCatalysts.some(
        (id) => getPoolCount(id) > 0 || equippedByItem.has(id)
      ) || Boolean(recipe.allowsPickaxeTierCatalyst && pickaxeTierEligible);
    return hasCat;
  };

  return (
    <div className="mobile-sheet-backdrop z-50" onClick={onClose}>
      <div
        className="mobile-sheet-panel max-w-6xl bg-[#0d0f17] border-2 border-[#f97316]/65 text-[#eef2f6] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-sheet-handle" aria-hidden="true" />

        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-[#2a2433] bg-[#13111c] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 bg-[#1f1622] border border-[#f97316]/70 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5 text-[#f97316]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold tracking-tight text-[#fff7ed] truncate">
                Draconic Evolution · Ritual Infusion Matrix
              </h2>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono text-[#94a3b8] tabular-nums">
                <span className="text-[#fb923c]">
                  {draconicAltars.length} Placed {draconicAltars.length === 1 ? 'Altar' : 'Altars'}
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    activeRituals.length > 0 ? 'text-[#facc15] font-semibold' : 'text-[#94a3b8]'
                  }
                >
                  {activeRituals.length} Active in 3D World
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#fca5a5]">{chaosShardCount} Chaos Shards</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#fbbf24]">
                  {getPoolCount('awakened_draconium')} Awakened Ingots
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Draconic Ritual Infusion Modal"
            className="min-h-[44px] min-w-[44px] bg-[#1a1826] border border-[#363147] hover:border-[#f97316]/70 flex items-center justify-center text-[#cbd5e1] cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Placed Draconic Altars Selector Bar */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-[#242031] bg-[#10121c] flex flex-wrap items-center gap-2 shrink-0">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#94a3b8] mr-1">
            3D World Altars
          </span>
          {draconicAltars.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-[#fbbf24]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                No Draconic Fusion Core placed yet — craft &amp; place a{' '}
                <strong className="text-[#fff7ed]">Draconic Fusion Core</strong> in the 3D world to
                ignite live rituals.
              </span>
            </div>
          ) : (
            draconicAltars.map((altar) => {
              const altarSpec = MACHINE_SPECS[altar.kind];
              const isSelected = altar.id === selectedAltar?.id;
              const altarRitual = activeRituals.find((r) => r.machineId === altar.id);
              const altarPct = altarRitual
                ? Math.round(
                    Math.max(
                      0,
                      Math.min(
                        1,
                        (nowMs - altarRitual.startedAtMs) / Math.max(1000, altarRitual.durationMs)
                      )
                    ) * 100
                  )
                : null;
              const powered =
                isCreative ||
                Boolean(grid.machinePowered[altar.id]) ||
                altar.kind === 'draconic_reactor' ||
                altar.kind === 'draconic_energy_core';

              return (
                <button
                  key={altar.id}
                  type="button"
                  onClick={() => setSelectedMachineId(altar.id)}
                  className={`min-h-[44px] px-3 py-1.5 border text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                    isSelected
                      ? 'border-[#f97316] bg-[#24161f] text-[#fff7ed]'
                      : 'border-[#2b273a] bg-[#151824] text-[#cbd5e1] hover:border-[#f97316]/50'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 shrink-0"
                    style={{
                      backgroundColor: altarRitual
                        ? '#facc15'
                        : powered
                          ? '#f97316'
                          : '#64748b',
                    }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold leading-tight truncate max-w-[165px]">
                      {altarSpec?.name || altar.kind}
                    </div>
                    <div className="text-[10px] font-mono text-[#94a3b8] tabular-nums">
                      ({altar.x}, {altar.y}, {altar.z}) ·{' '}
                      {altarRitual ? (
                        <span className="text-[#facc15] font-bold">FUSING {altarPct}%</span>
                      ) : powered ? (
                        <span className="text-[#34d399]">ENERGIZED</span>
                      ) : (
                        <span className="text-[#f87171]">NO FE</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Main Split Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 safe-pb">
          {/* Left Pane: Ritual Catalog */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xs uppercase tracking-wider text-[#cbd5e1] font-bold">
                Select Draconic Ritual
              </h3>
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'all', label: 'All · 9' },
                    { id: 'tools', label: 'Tools · 5' },
                    { id: 'armor', label: 'Armor · 4' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategoryFilter(tab.id)}
                    className={`min-h-[36px] px-2.5 text-[11px] font-mono border cursor-pointer transition-colors ${
                      categoryFilter === tab.id
                        ? 'border-[#f97316] bg-[#2a181f] text-[#fed7aa] font-bold'
                        : 'border-[#2c293a] bg-[#141724] text-[#94a3b8] hover:text-[#e2e8f0]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {visibleRecipes.map((recipe) => {
                const isSelected = recipe.id === activeRecipe.id;
                const ready = isRecipeReady(recipe);
                const itemMeta = ITEMS[recipe.outputId];
                const fusingThis = activeRituals.find((r) => r.recipeId === recipe.id);
                const fusingPct = fusingThis
                  ? Math.round(
                      Math.max(
                        0,
                        Math.min(
                          1,
                          (nowMs - fusingThis.startedAtMs) / Math.max(1000, fusingThis.durationMs)
                        )
                      ) * 100
                    )
                  : null;

                return (
                  <button
                    key={recipe.id}
                    type="button"
                    onClick={() => setSelectedRecipeId(recipe.id)}
                    className={`w-full min-h-[58px] text-left p-3 border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'border-[#f97316] bg-[#211520]'
                        : 'border-[#262436] bg-[#131622] hover:border-[#f97316]/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-8 h-8 shrink-0 border border-white/20 flex items-center justify-center"
                        style={{ backgroundColor: itemMeta?.color || '#f97316' }}
                      >
                        {recipe.category === 'tools' ? (
                          <Swords className="w-4 h-4 text-[#0b0d14]" />
                        ) : (
                          <Shield className="w-4 h-4 text-[#0b0d14]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-[#f8fafc] truncate">
                          {recipe.name}
                        </div>
                        <div className="text-[11px] font-mono text-[#94a3b8] truncate">
                          {recipe.outputSummary}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 font-mono text-[11px] tabular-nums">
                      {fusingThis ? (
                        <div className="text-[#facc15] font-bold">LIVE {fusingPct}%</div>
                      ) : (
                        <div className={ready ? 'text-[#34d399] font-semibold' : 'text-[#94a3b8]'}>
                          {ready ? 'READY' : `${recipe.chaosShardCost}× Chaos`}
                        </div>
                      )}
                      <div className="text-[10px] text-[#64748b]">
                        {recipe.chaosShardCost} CS · {recipe.category === 'tools' ? 'Tool' : 'Armor'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Pane: Spatial Fusion Matrix & 3D World Progress Tracker */}
          <div className="lg:col-span-7 flex flex-col gap-3.5">
            {/* Fusion Pedestal Matrix & Live Progress Chamber */}
            <div className="border border-[#2e263b] bg-[#121420] p-4 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#fb923c]">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {activeRitualOnAltar
                        ? `Live 3D Fusion · Phase ${livePhase.index + 1} of 4`
                        : activeRecipe.energyCostLabel}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#fff7ed]">
                    {activeRitualOnAltar ? activeRitualOnAltar.recipeName : activeRecipe.name}
                  </h3>
                  <p className="text-xs text-[#94a3b8]">{activeRecipe.flavorText}</p>
                </div>

                {selectedAltar && (
                  <div className="text-right font-mono text-[11px] text-[#cbd5e1] tabular-nums shrink-0">
                    <div className="inline-flex items-center gap-1 text-[#fbbf24]">
                      <MapPin className="w-3.5 h-3.5" />
                      ({selectedAltar.x}, {selectedAltar.y}, {selectedAltar.z})
                    </div>
                    <div className="text-[#94a3b8]">
                      {distanceToAltar !== null ? `${distanceToAltar}m away` : 'Active World'} ·{' '}
                      <span className={selectedAltarPowered ? 'text-[#34d399]' : 'text-[#f87171]'}>
                        {selectedAltarPowered ? 'FE Linked' : 'Needs FE'}
                      </span>
                    </div>
                    <div className="text-[10px] mt-0.5 text-[#fb923c]">
                      {scannedInjectors.count > 0
                        ? `${scannedInjectors.count} Physical Injectors (${scannedInjectors.highestTier.toUpperCase()})`
                        : 'Place Fusion Injectors within 6m for live beam lock'}
                    </div>
                  </div>
                )}
              </div>

              {/* Spatial 4-Injector Fusion Matrix Diagram */}
              <div className="relative border border-[#2a2338] bg-[#0b0d14] p-4 overflow-hidden">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  {/* SVG Pedestal & Beam Matrix */}
                  <div className="md:col-span-6 flex items-center justify-center">
                    <svg
                      viewBox="0 0 260 220"
                      className="w-full max-w-[260px] h-auto"
                      role="img"
                      aria-label="Draconic Fusion 4-Injector Pedestal Matrix"
                    >
                      <defs>
                        <radialGradient id="draconicCoreGlow" cx="50%" cy="50%" r="50%">
                          <stop
                            offset="0%"
                            stopColor={activeRitualOnAltar ? '#fef08a' : '#f97316'}
                            stopOpacity={activeRitualOnAltar ? 0.85 : 0.35}
                          />
                          <stop
                            offset="60%"
                            stopColor={activeRitualOnAltar ? '#f97316' : '#ef4444'}
                            stopOpacity={activeRitualOnAltar ? 0.35 : 0.12}
                          />
                          <stop offset="100%" stopColor="#0b0d14" stopOpacity="0" />
                        </radialGradient>
                      </defs>

                      {/* Ambient chamber glow */}
                      <circle cx="130" cy="110" r="88" fill="url(#draconicCoreGlow)" />

                      {/* Containment ring */}
                      <circle
                        cx="130"
                        cy="110"
                        r="56"
                        fill="none"
                        stroke={activeRitualOnAltar ? '#f97316' : '#332d45'}
                        strokeWidth="1.5"
                        strokeDasharray="6 4"
                      />

                      {/* Live progress circular arc around core */}
                      <circle
                        cx="130"
                        cy="110"
                        r="44"
                        fill="none"
                        stroke="#1e2233"
                        strokeWidth="6"
                      />
                      <circle
                        cx="130"
                        cy="110"
                        r="44"
                        fill="none"
                        stroke={liveProgress01 >= 0.85 ? '#facc15' : '#f97316'}
                        strokeWidth="6"
                        strokeLinecap="butt"
                        strokeDasharray={2 * Math.PI * 44}
                        strokeDashoffset={2 * Math.PI * 44 * (1 - liveProgress01)}
                        transform="rotate(-90 130 110)"
                      />

                      {/* 4 Converging Chaos Injector Beams */}
                      {[
                        { x: 34, y: 34, label: 'INJ-1', threshold: 0.02 },
                        { x: 226, y: 34, label: 'INJ-2', threshold: 0.2 },
                        { x: 226, y: 186, label: 'INJ-3', threshold: 0.45 },
                        { x: 34, y: 186, label: 'INJ-4', threshold: 0.7 },
                      ].map((inj) => {
                        const energized =
                          activeRitualOnAltar !== null && liveProgress01 >= inj.threshold;
                        const beamColor =
                          liveProgress01 >= 0.85
                            ? '#facc15'
                            : energized
                              ? '#f97316'
                              : '#332e42';
                        return (
                          <g key={inj.label}>
                            <line
                              x1={inj.x}
                              y1={inj.y}
                              x2="130"
                              y2="110"
                              stroke={beamColor}
                              strokeWidth={energized ? 3.5 : 1.5}
                              strokeOpacity={energized ? 0.95 : 0.45}
                            />
                            <rect
                              x={inj.x - 16}
                              y={inj.y - 16}
                              width="32"
                              height="32"
                              fill="#171926"
                              stroke={energized ? '#facc15' : '#433d57'}
                              strokeWidth="2"
                            />
                            <polygon
                              points={`${inj.x},${inj.y - 8} ${inj.x + 8},${inj.y} ${inj.x},${inj.y + 8} ${inj.x - 8},${inj.y}`}
                              fill={energized ? '#ef4444' : '#64748b'}
                            />
                            <text
                              x={inj.x}
                              y={inj.y > 110 ? inj.y + 27 : inj.y - 20}
                              textAnchor="middle"
                              fill={energized ? '#fde047' : '#94a3b8'}
                              fontSize="9"
                              fontFamily="monospace"
                              fontWeight="700"
                            >
                              {inj.label}
                            </text>
                          </g>
                        );
                      })}

                      {/* Central Fusion Core Pedestal */}
                      <rect
                        x="104"
                        y="84"
                        width="52"
                        height="52"
                        fill="#181322"
                        stroke={activeRitualOnAltar ? '#facc15' : '#f97316'}
                        strokeWidth="2.5"
                      />
                      <polygon
                        points="130,92 146,110 130,128 114,110"
                        fill={
                          activeRitualOnAltar
                            ? liveProgress01 >= 0.85
                              ? '#fde047'
                              : '#fb923c'
                            : outputItem?.color || '#f97316'
                        }
                      />
                      <text
                        x="130"
                        y="114"
                        textAnchor="middle"
                        fill="#0b0d14"
                        fontSize="11"
                        fontFamily="monospace"
                        fontWeight="800"
                      >
                        {activeRitualOnAltar ? `${livePct}%` : 'CORE'}
                      </text>
                    </svg>
                  </div>

                  {/* 4-Phase Fusion Stepper & Live 3D Telemetry */}
                  <div className="md:col-span-6 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-[#94a3b8] uppercase tracking-wider">
                        3D World Fusion Status
                      </span>
                      <span
                        className={
                          activeRitualOnAltar ? 'text-[#facc15] font-bold' : 'text-[#94a3b8]'
                        }
                      >
                        {activeRitualOnAltar
                          ? `${livePct}% · ${liveRemainingSec.toFixed(1)}s left`
                          : 'STANDBY'}
                      </span>
                    </div>

                    {/* Progress bar */}
                    <div className="h-2.5 bg-[#1b1f2e] border border-[#302a42] overflow-hidden">
                      <div
                        className="h-full transition-all duration-100"
                        style={{
                          width: `${activeRitualOnAltar ? livePct : 0}%`,
                          background:
                            'linear-gradient(90deg, #ef4444 0%, #f97316 55%, #facc15 100%)',
                        }}
                      />
                    </div>

                    {/* 4 Draconic Phases */}
                    <div className="space-y-1.5 pt-1">
                      {FUSION_PHASES.map((phase, idx) => {
                        const completed =
                          activeRitualOnAltar !== null &&
                          (idx < livePhase.index || liveProgress01 >= 0.99);
                        const current =
                          activeRitualOnAltar !== null &&
                          idx === livePhase.index &&
                          liveProgress01 < 0.99;

                        return (
                          <div
                            key={phase.title}
                            className={`px-2.5 py-1.5 border text-xs flex items-center justify-between gap-2 ${
                              current
                                ? 'border-[#f97316] bg-[#24161e] text-[#fff7ed]'
                                : completed
                                  ? 'border-[#34d399]/50 bg-[#11201d] text-[#a7f3d0]'
                                  : 'border-[#222536] bg-[#121520] text-[#64748b]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-semibold leading-tight">
                                {idx + 1}. {phase.title}
                              </div>
                              <div className="text-[10px] opacity-80 truncate">{phase.detail}</div>
                            </div>
                            <span className="font-mono text-[10px] shrink-0 uppercase">
                              {completed ? 'DONE' : current ? 'ACTIVE' : 'WAIT'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Active Ritual Controls OR Preparation / Reagent Checklist */}
              {activeRitualOnAltar ? (
                <div className="border border-[#facc15]/50 bg-[#1c1614] p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#fef08a] font-semibold">
                      3D beams and floating progress display are live above altar (
                      {activeRitualOnAltar.x}, {activeRitualOnAltar.y}, {activeRitualOnAltar.z}).
                    </span>
                    <span className="font-mono text-[#fbbf24] tabular-nums">
                      Auto-delivers{' '}
                      {ITEMS[activeRitualOnAltar.outputId]?.name || activeRitualOnAltar.recipeName}{' '}
                      at 100%
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={onClose}
                      className="flex-1 min-h-[44px] px-4 bg-[#f97316] hover:bg-[#fb923c] text-[#0c0a09] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                      Watch Fusion in 3D World
                    </button>
                    <button
                      type="button"
                      onClick={() => onCancelRitual(activeRitualOnAltar.id)}
                      className="min-h-[44px] px-4 border border-[#ef4444]/65 bg-[#2a1216] hover:bg-[#3a161c] text-[#fca5a5] font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Abort &amp; Refund
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {/* Standard Catalyst Selection */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#e2e8f0]">
                        1. Standard Catalyst (Consumed &amp; Elevated)
                      </span>
                      <span className="font-mono text-[11px] text-[#94a3b8]">
                        Bag · ME Vault · Equipped
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {catalystOptions.map((opt) => {
                        const chosen = opt.value === selectedCatalyst;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setSelectedCatalyst(opt.value)}
                            className={`min-h-[44px] px-3 py-2 border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                              chosen
                                ? 'border-[#f97316] bg-[#24161e] text-[#fff7ed]'
                                : 'border-[#282638] bg-[#141724] text-[#cbd5e1] hover:border-[#f97316]/45'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-3 h-3 shrink-0 border border-white/25"
                                style={{ backgroundColor: opt.color }}
                              />
                              <span className="text-xs font-semibold truncate">{opt.label}</span>
                            </span>
                            <span
                              className={`text-[10px] font-mono shrink-0 ${
                                opt.available ? 'text-[#34d399]' : 'text-[#f87171]'
                              }`}
                            >
                              {opt.sourceTag}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Chaos Injector Reagents */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#e2e8f0]">
                      2. Chaos Injector Reagents
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div
                        className={`p-2.5 border flex items-center justify-between gap-2 ${
                          hasChaosShards
                            ? 'border-[#34d399]/40 bg-[#111e1d]'
                            : 'border-[#ef4444]/40 bg-[#1e1217]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#fca5a5] truncate">
                            Chaos Shard
                          </div>
                          <div className="text-[10px] font-mono text-[#94a3b8] tabular-nums">
                            Need {activeRecipe.chaosShardCost} · Have {chaosShardCount}
                          </div>
                        </div>
                        {hasChaosShards ? (
                          <CheckCircle2 className="w-4 h-4 text-[#34d399] shrink-0" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-[#f87171] shrink-0" />
                        )}
                      </div>

                      {extraChecks.map((req) => (
                        <div
                          key={req.itemId}
                          className={`p-2.5 border flex items-center justify-between gap-2 ${
                            req.ok
                              ? 'border-[#34d399]/40 bg-[#111e1d]'
                              : 'border-[#ef4444]/40 bg-[#1e1217]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#f8fafc] truncate">
                              {req.name}
                            </div>
                            <div className="text-[10px] font-mono text-[#94a3b8] tabular-nums">
                              Need {req.qty} · Have {req.have}
                            </div>
                          </div>
                          {req.ok ? (
                            <CheckCircle2 className="w-4 h-4 text-[#34d399] shrink-0" />
                          ) : (
                            <AlertTriangle className="w-4 h-4 text-[#f87171] shrink-0" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Primary Action Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="text-xs text-[#94a3b8] font-mono tabular-nums flex items-center gap-2">
                      <Zap className="w-3.5 h-3.5 text-[#facc15]" />
                      <span>
                        Fusion Time: {ritualDurationSec}.0s · Live in 3D World
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={!canIgniteRitual}
                      onClick={() => {
                        if (!selectedAltar || !canIgniteRitual) return;
                        onStartRitual(selectedAltar.id, activeRecipe.id, selectedCatalyst);
                      }}
                      className={`min-h-[46px] px-5 font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors ${
                        canIgniteRitual
                          ? 'bg-[#f97316] hover:bg-[#fb923c] text-[#0c0a09] cursor-pointer'
                          : 'bg-[#222536] text-[#64748b] border border-[#32364a] cursor-not-allowed'
                      }`}
                    >
                      <Flame className="w-4 h-4" />
                      {!selectedAltar
                        ? 'Place a Draconic Fusion Core First'
                        : !selectedAltarPowered
                          ? 'Altar Requires FE Power'
                          : !hasChosenCatalyst
                            ? 'Missing Compatible Catalyst'
                            : !hasChaosShards || !hasAllExtras
                              ? 'Missing Injector Reagents'
                              : `Ignite 3D Ritual · ${activeRecipe.name}`}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Active World Rituals Summary (when multiple altars are running) */}
            {activeRituals.length > 0 && (
              <div className="border border-[#2a2438] bg-[#11131e] p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-[#cbd5e1]">
                  <span className="uppercase tracking-wider text-[#facc15] font-bold">
                    Live 3D World Rituals ({activeRituals.length})
                  </span>
                  <span className="text-[#94a3b8]">Select any altar to track or abort</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activeRituals.map((ritual) => {
                    const p = Math.max(
                      0,
                      Math.min(1, (nowMs - ritual.startedAtMs) / Math.max(1000, ritual.durationMs))
                    );
                    const pct = Math.round(p * 100);
                    const ph = getDraconicFusionPhaseLabel(p);
                    return (
                      <button
                        key={ritual.id}
                        type="button"
                        onClick={() => {
                          setSelectedMachineId(ritual.machineId);
                          setSelectedRecipeId(ritual.recipeId);
                        }}
                        className={`min-h-[48px] p-2.5 border text-left cursor-pointer transition-colors ${
                          selectedAltar?.id === ritual.machineId
                            ? 'border-[#facc15] bg-[#221916]'
                            : 'border-[#2c283d] bg-[#161926] hover:border-[#f97316]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#fff7ed]">
                          <span className="truncate">{ritual.recipeName}</span>
                          <span className="font-mono text-[#facc15] tabular-nums">{pct}%</span>
                        </div>
                        <div className="text-[10px] font-mono text-[#94a3b8] tabular-nums mt-0.5">
                          ({ritual.x}, {ritual.y}, {ritual.z}) · {ph.shortLabel}
                        </div>
                        <div className="mt-1.5 h-1.5 bg-[#1f2434] overflow-hidden">
                          <div className="h-full bg-[#f97316]" style={{ width: `${pct}%` }} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
