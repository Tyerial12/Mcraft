import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Shield, Sparkles, Sword, Zap } from 'lucide-react';
import { ITEMS } from '../data/catalog';
import {
  DRACONIC_RITUAL_INFUSIONS,
  type DraconicRitualCategory,
  type DraconicRitualRecipe,
} from '../data/ftbUltimateDraconicData';
import type {
  CharacterProfile,
  EquipmentSlotKey,
  MachineKind,
  PlacedMachine,
  ResourceItemId,
} from '../types/game';

export type RitualCatalystChoice = ResourceItemId | '__pickaxe_tier__';

interface DraconicRitualInfusionPanelProps {
  machine: PlacedMachine;
  normKind: MachineKind;
  isPowered: boolean;
  isCreative?: boolean;
  character: CharacterProfile;
  storageInventory: Partial<Record<ResourceItemId, number>>;
  onDraconicRitualInfuse?: (
    machineId: string,
    recipeId: string,
    catalystItemId: RitualCatalystChoice
  ) => void;
}

const EQUIP_SLOT_KEYS: EquipmentSlotKey[] = [
  'weapon',
  'helmet',
  'chestplate',
  'leggings',
  'boots',
  'offhand',
  'ring1',
  'ring2',
];

const PICKAXE_TIER_RANK: Record<CharacterProfile['pickaxeTier'], number> = {
  wood: 1,
  stone: 2,
  iron: 3,
  diamond: 4,
  titanium_drill: 5,
};

const RITUAL_PHASES = [
  'Charging Chaos Shard Injectors…',
  'Fracturing Standard Tool Lattice…',
  'Binding Awakened Draconium Matrix…',
  'Stabilizing Chaos Containment…',
];

export const DraconicRitualInfusionPanel: React.FC<DraconicRitualInfusionPanelProps> = ({
  machine,
  normKind,
  isPowered,
  isCreative = false,
  character,
  storageInventory,
  onDraconicRitualInfuse,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | DraconicRitualCategory>('all');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(DRACONIC_RITUAL_INFUSIONS[0].id);
  const [chosenCatalystByRecipe, setChosenCatalystByRecipe] = useState<
    Record<string, RitualCatalystChoice>
  >({});
  const [channelingPct, setChannelingPct] = useState<number>(0);
  const [isChanneling, setIsChanneling] = useState<boolean>(false);
  const [lastInfusedTitle, setLastInfusedTitle] = useState<string | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const getCombinedCount = (itemId: ResourceItemId): number =>
    (character.inventory[itemId] || 0) +
    (storageInventory[itemId] || 0) +
    (machine.containerInventory?.[itemId] || 0);

  const isEquippedItem = (itemId: ResourceItemId): boolean => {
    const slots = character.equippedSlots;
    if (!slots) return false;
    return EQUIP_SLOT_KEYS.some((k) => slots[k] === itemId);
  };

  const getOwnedCatalystsForRecipe = (
    recipe: DraconicRitualRecipe
  ): Array<{ id: RitualCatalystChoice; label: string; source: 'Equipped' | 'Bag/Vault' | 'Pickaxe Tier' }> => {
    const found: Array<{
      id: RitualCatalystChoice;
      label: string;
      source: 'Equipped' | 'Bag/Vault' | 'Pickaxe Tier';
    }> = [];
    for (const cid of recipe.acceptedCatalysts) {
      const count = getCombinedCount(cid);
      const equipped = isEquippedItem(cid);
      if (count > 0 || equipped) {
        found.push({
          id: cid,
          label: ITEMS[cid]?.name || cid,
          source: count > 0 ? 'Bag/Vault' : 'Equipped',
        });
      }
    }
    if (recipe.allowsPickaxeTierCatalyst && PICKAXE_TIER_RANK[character.pickaxeTier] >= 3) {
      found.push({
        id: '__pickaxe_tier__',
        label: `Current Pickaxe Tier (${character.pickaxeTier.replace('_', ' ').toUpperCase()})`,
        source: 'Pickaxe Tier',
      });
    }
    return found;
  };

  const filteredRecipes = useMemo(
    () =>
      DRACONIC_RITUAL_INFUSIONS.filter(
        (r) => categoryFilter === 'all' || r.category === categoryFilter
      ),
    [categoryFilter]
  );

  const activeRecipe =
    DRACONIC_RITUAL_INFUSIONS.find((r) => r.id === selectedRecipeId) ||
    DRACONIC_RITUAL_INFUSIONS[0];

  const ownedCatalysts = getOwnedCatalystsForRecipe(activeRecipe);
  const selectedCatalyst: RitualCatalystChoice | null = (() => {
    const saved = chosenCatalystByRecipe[activeRecipe.id];
    if (saved && ownedCatalysts.some((c) => c.id === saved)) return saved;
    if (ownedCatalysts.length > 0) return ownedCatalysts[0].id;
    return isCreative ? activeRecipe.acceptedCatalysts[0] : null;
  })();

  const haveChaosShards = getCombinedCount('chaos_shard');
  const haveAwakenedDrac = getCombinedCount('awakened_draconium');
  const powerReady = isPowered || isCreative || normKind === 'draconic_reactor' || normKind === 'draconic_energy_core';
  const reagentsReady =
    isCreative ||
    (haveChaosShards >= activeRecipe.chaosShardCost &&
      activeRecipe.extraReagents.every((req) => getCombinedCount(req.itemId) >= req.qty));
  const catalystReady = Boolean(selectedCatalyst);
  const canStartRitual = Boolean(
    onDraconicRitualInfuse && !isChanneling && powerReady && reagentsReady && catalystReady
  );

  const phaseIdx = Math.min(
    RITUAL_PHASES.length - 1,
    Math.floor((channelingPct / 100) * RITUAL_PHASES.length)
  );

  const handleStartChanneling = () => {
    if (!canStartRitual || !selectedCatalyst || !onDraconicRitualInfuse) return;
    setIsChanneling(true);
    setLastInfusedTitle(null);
    setChannelingPct(2);

    const startTime = performance.now();
    const durationMs = 1350;
    const recipeSnapshot = activeRecipe;
    const catalystSnapshot = selectedCatalyst;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      setChannelingPct(pct);
      if (pct < 100) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        setIsChanneling(false);
        setChannelingPct(0);
        setLastInfusedTitle(recipeSnapshot.name);
        onDraconicRitualInfuse(machine.id, recipeSnapshot.id, catalystSnapshot);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const outMeta = ITEMS[activeRecipe.outputId];

  return (
    <div className="bg-[#12131c] border-2 border-[#f97316]/60 p-3.5 sm:p-4 space-y-3.5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#f97316]/25 pb-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#fb923c]">
            <Flame className="w-4 h-4 text-[#f97316] shrink-0" />
            <span>Draconic Evolution · Ritual Infusion Altar</span>
          </div>
          <p className="text-[11px] text-[#94a3b8] mt-0.5 leading-snug">
            Consume <strong className="text-[#f87171]">Chaos Shards</strong> and{' '}
            <strong className="text-[#facc15]">Awakened Draconium</strong> to transmute standard
            tools, weapons, and armor directly into Awakened Draconium gear.
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums shrink-0">
          <span className="border border-[#ef4444]/50 bg-[#ef4444]/10 px-2 py-0.5 text-[#fca5a5]">
            Chaos Shards: {haveChaosShards}
          </span>
          <span className="border border-[#f59e0b]/50 bg-[#f59e0b]/10 px-2 py-0.5 text-[#fde68a]">
            Awak. Drac: {haveAwakenedDrac}
          </span>
        </div>
      </div>

      {/* Automated Fusion Note on Fusion Core */}
      {normKind === 'draconic_fusion_core' && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#181224] border border-[#a855f7]/40 px-3 py-2 text-[11px]">
          <span className="text-[#d8b4fe]">
            <strong className="text-white">Passive Fusion Cycle:</strong> Auto-fuses 4× Draconium
            Ingot + 1× Dragon Heart → 4× Awakened Draconium while powered.
          </span>
          <span
            className={`font-mono font-bold ${powerReady ? 'text-[#10b981]' : 'text-[#f87171]'}`}
          >
            {powerReady ? 'ALTAR ENERGIZED' : 'NEEDS 480 GF/t POWER'}
          </span>
        </div>
      )}

      {/* Category Filter Bar */}
      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            { id: 'all', label: 'All Rituals (9)', icon: Sparkles },
            { id: 'tools', label: 'Tools & Weapons (5)', icon: Sword },
            { id: 'armor', label: 'Awakened Armor (4)', icon: Shield },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = categoryFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              disabled={isChanneling}
              onClick={() => setCategoryFilter(tab.id)}
              className={`min-h-[38px] px-2 py-1.5 border text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                active
                  ? 'border-[#f97316] bg-[#2a1710] text-[#fed7aa]'
                  : 'border-[#2b3340] bg-[#151923] text-[#94a3b8] hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Ritual Recipe Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[210px] overflow-y-auto pr-0.5">
        {filteredRecipes.map((recipe) => {
          const selected = recipe.id === activeRecipe.id;
          const meta = ITEMS[recipe.outputId];
          const ownedCatCount = getOwnedCatalystsForRecipe(recipe).length;
          const hasReagents =
            isCreative ||
            (haveChaosShards >= recipe.chaosShardCost &&
              recipe.extraReagents.every((req) => getCombinedCount(req.itemId) >= req.qty));
          const ready = (ownedCatCount > 0 || isCreative) && hasReagents && powerReady;

          return (
            <button
              key={recipe.id}
              type="button"
              disabled={isChanneling}
              onClick={() => {
                setSelectedRecipeId(recipe.id);
                setLastInfusedTitle(null);
              }}
              className={`p-2.5 text-left border cursor-pointer transition-colors disabled:opacity-50 ${
                selected
                  ? 'border-[#f97316] bg-[#241612] text-white'
                  : 'border-[#293140] bg-[#161a24] text-[#cbd5e1] hover:border-[#f97316]/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3 h-3 shrink-0 border border-white/30"
                    style={{
                      backgroundColor: meta?.color || '#f97316',
                      boxShadow: `0 0 8px ${meta?.accentColor || '#facc15'}`,
                    }}
                  />
                  <span className="text-xs font-bold truncate">{recipe.name}</span>
                </div>
                <span
                  className={`font-mono text-[10px] font-bold shrink-0 ${
                    ready ? 'text-[#10b981]' : 'text-[#94a3b8]'
                  }`}
                >
                  {ready ? 'READY' : `${recipe.chaosShardCost} Chaos`}
                </span>
              </div>
              <div className="font-mono text-[10px] text-[#fbbf24] mt-1 truncate">
                {recipe.outputSummary}
              </div>
              <div className="font-mono text-[10px] text-[#94a3b8] mt-0.5 truncate tabular-nums">
                {recipe.chaosShardCost}× Chaos Shard +{' '}
                {recipe.extraReagents
                  .map((r) => `${r.qty}× ${ITEMS[r.itemId]?.shortName || r.itemId}`)
                  .join(' + ')}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Ritual Matrix Chamber */}
      <div className="bg-[#0d0f17] border border-[#f97316]/45 p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#fb923c]">
              Selected Ritual Infusion · {activeRecipe.energyCostLabel}
            </div>
            <div className="text-sm font-bold text-white mt-0.5">{activeRecipe.name}</div>
          </div>
          <span className="font-mono text-[10px] text-[#facc15]">{activeRecipe.outputSummary}</span>
        </div>

        <p className="text-[11px] text-[#94a3b8] leading-snug">{activeRecipe.flavorText}</p>

        {/* 3-Node Infusion Diagram */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {/* Node 1: Catalyst Pedestal */}
          <div className="border border-[#334155] bg-[#141925] p-2.5 space-y-1.5">
            <div className="text-[10px] font-mono uppercase text-[#94a3b8]">
              1. Catalyst Pedestal
            </div>
            {ownedCatalysts.length > 0 ? (
              <select
                value={selectedCatalyst || ''}
                disabled={isChanneling}
                onChange={(e) =>
                  setChosenCatalystByRecipe((prev) => ({
                    ...prev,
                    [activeRecipe.id]: e.target.value as RitualCatalystChoice,
                  }))
                }
                className="w-full min-h-[36px] bg-[#0b0f17] border border-[#475569] px-2 py-1 text-xs text-white font-mono"
              >
                {ownedCatalysts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label} [{c.source}]
                  </option>
                ))}
              </select>
            ) : isCreative ? (
              <div className="text-xs font-mono text-[#38bdf8]">
                Creative Catalyst: {ITEMS[activeRecipe.acceptedCatalysts[0]]?.shortName}
              </div>
            ) : (
              <div className="text-[11px] text-[#fca5a5] leading-snug">
                No eligible tool found. Needs: {activeRecipe.catalystLabel}
              </div>
            )}
          </div>

          {/* Node 2: Chaos Shard Injectors */}
          <div className="border border-[#ef4444]/45 bg-[#1b1116] p-2.5 space-y-1">
            <div className="text-[10px] font-mono uppercase text-[#fca5a5]">
              2. Chaos Injectors
            </div>
            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
              <span className="text-[#f87171]">Chaos Shard</span>
              <span
                className={
                  haveChaosShards >= activeRecipe.chaosShardCost || isCreative
                    ? 'text-[#10b981] font-bold'
                    : 'text-[#f87171]'
                }
              >
                {haveChaosShards}/{activeRecipe.chaosShardCost}
              </span>
            </div>
            {activeRecipe.extraReagents.map((req) => {
              const have = getCombinedCount(req.itemId);
              const ok = have >= req.qty || isCreative;
              return (
                <div
                  key={req.itemId}
                  className="flex items-center justify-between text-xs font-mono tabular-nums"
                >
                  <span className="text-[#fde68a] truncate">
                    {ITEMS[req.itemId]?.shortName || req.itemId}
                  </span>
                  <span className={ok ? 'text-[#10b981] font-bold' : 'text-[#f87171]'}>
                    {have}/{req.qty}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Node 3: Awakened Output Matrix */}
          <div className="border border-[#f59e0b]/55 bg-[#1e1710] p-2.5 space-y-1">
            <div className="text-[10px] font-mono uppercase text-[#fbbf24]">
              3. Awakened Output
            </div>
            <div className="flex items-center gap-2">
              <span
                className="w-4 h-4 shrink-0 border border-white/40"
                style={{
                  backgroundColor: outMeta?.color || '#f97316',
                  boxShadow: `0 0 10px ${outMeta?.accentColor || '#facc15'}`,
                }}
              />
              <span className="text-xs font-bold text-white leading-tight">
                {outMeta?.name || activeRecipe.name}
              </span>
            </div>
            <div className="text-[10px] font-mono text-[#fcd34d]">
              {selectedCatalyst &&
              selectedCatalyst !== '__pickaxe_tier__' &&
              isEquippedItem(selectedCatalyst)
                ? 'Auto-equips into active gear slot'
                : 'Delivers directly to Backpack'}
            </div>
          </div>
        </div>

        {/* Channeling Progress Bar */}
        {(isChanneling || lastInfusedTitle) && (
          <div className="space-y-1">
            <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
              <span className={isChanneling ? 'text-[#fb923c]' : 'text-[#10b981]'}>
                {isChanneling
                  ? RITUAL_PHASES[phaseIdx]
                  : `Ritual Complete — Forged ${lastInfusedTitle}!`}
              </span>
              <span className="text-white font-bold">
                {isChanneling ? `${Math.round(channelingPct)}%` : '100%'}
              </span>
            </div>
            <div className="h-2.5 w-full bg-[#141722] border border-[#f97316]/40 overflow-hidden">
              <div
                className="h-full transition-[width] duration-75"
                style={{
                  width: `${isChanneling ? channelingPct : 100}%`,
                  background: isChanneling
                    ? 'linear-gradient(90deg, #dc2626 0%, #f97316 55%, #facc15 100%)'
                    : '#10b981',
                }}
              />
            </div>
          </div>
        )}

        {/* Execute Button */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="text-[11px] font-mono text-[#94a3b8]">
            {!powerReady
              ? 'Connect power cables (480 GF/t) to energize the Ritual Altar.'
              : !catalystReady
                ? 'Carry or equip an eligible standard tool/armor piece to infuse.'
                : !reagentsReady
                  ? 'Gather Chaos Shards (End / OneBlock Phase 10 / Quests) & Awakened Draconium.'
                  : 'All Chaos Injectors aligned — ready to ignite Ritual Infusion.'}
          </div>
          <button
            type="button"
            disabled={!canStartRitual}
            onClick={handleStartChanneling}
            className="min-h-[44px] px-4 py-2 bg-[#ea580c] hover:bg-[#f97316] disabled:opacity-35 disabled:cursor-not-allowed border border-[#fdba74]/60 text-xs font-bold text-white flex items-center gap-2 cursor-pointer shrink-0"
          >
            <Zap className="w-4 h-4" />
            <span>
              {isChanneling
                ? 'Channeling Chaos Ritual…'
                : `Begin Ritual Infusion (${activeRecipe.chaosShardCost}× Chaos Shard)`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
