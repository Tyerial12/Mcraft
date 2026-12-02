import React, { useState } from 'react';
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  BookOpen,
  Coins,
  Cpu,
  Flame,
  Hammer,
  Layers,
  Lock,
  MapPin,
  Search,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Sword,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { FtbGearArtwork } from './FtbGearArtwork';
import {
  AUGMENT_SPECS,
  CRAFT_RECIPES,
  isMachinePlacedByPlayer,
  ITEMS,
  MACHINE_SPECS,
  MAX_AUTO_COOKERS_PER_PLAYER,
  PICKAXE_TIERS,
} from '../data/catalog';
import {
  CRAFTING_TABLE_RECIPES,
  type CraftingTableRecipe,
} from '../data/minecraftModData';
import {
  getEquipmentItemSpec,
  getGearDurabilityStatus,
} from '../data/equipmentSlots';
import {
  getFtbModpackProfile,
  isStarterCoinMachine,
  STARTER_MACHINE_COIN_METADATA,
} from '../data/ftbModpacksData';
import { MACHINE_MARKET } from '../data/rpgFtbData';
import { PlacedMachinesDrawer } from './PlacedMachinesDrawer';
import {
  getPatternIngredientList,
  RecipeFlowRow,
  RecipeIngredientBadge,
  RecipeOutputBadge,
} from './RecipeVisuals';
import { ItemHoverRecipeOverlay } from './ItemHoverRecipeOverlay';
import type {
  AugmentId,
  BuildingGadgetMode,
  CharacterProfile,
  DayNightState,
  MachineKind,
  MiningGadgetMode,
  PickaxeTier,
  PlacedMachine,
  PowerGridSnapshot,
  ResourceItemId,
  WorldData,
  WorldMode,
} from '../types/game';

export type ShopModalTab =
  | 'me_terminal'
  | 'placed_machines'
  | 'jei_chains'
  | 'machines_augments'
  | 'gadgets';

interface ShopModalProps {
  character: CharacterProfile;
  world: WorldData;
  grid: PowerGridSnapshot;
  dayNight: DayNightState;
  worldMode: WorldMode;
  storageInventory: Partial<Record<ResourceItemId, number>>;
  initialTab?: ShopModalTab;
  inSafeTown?: boolean;
  safeTownName?: string;
  onWarpToSafeTown?: () => void;
  onOpenGuards?: () => void;
  onOpenJei?: () => void;
  onClose: () => void;
  onSellItem: (itemId: ResourceItemId, qty: number) => void;
  onBuyItem: (itemId: ResourceItemId, qty: number) => void;
  onBuyMachineDualCost: (kind: MachineKind) => void;
  onCraftMachineWithResources?: (kind: MachineKind) => void;
  onBuyPickaxe: (tier: PickaxeTier) => void;
  onCraftPickaxe: (tier: PickaxeTier) => void;
  onCraftRecipe: (recipeId: string) => void;
  onCraftTableRecipe?: (recipe: CraftingTableRecipe) => void;
  onWirelessMeTransfer: (itemId: ResourceItemId, deltaToStorage: number) => void;
  onDepositAllToMe: () => void;
  onSetMiningGadgetMode: (mode: MiningGadgetMode) => void;
  onSetBuildingGadgetMode: (mode: BuildingGadgetMode) => void;
  onUpdateMachine: (updated: PlacedMachine) => void;
  onFeedFuel: (machineId: string, fuelItemId: ResourceItemId, qty: number) => void;
  onInstallAugment: (machineId: string, augmentId: AugmentId) => void;
  onRemoveAugment: (machineId: string, slotIndex: number) => void;
  onCollectHopper: (machineId: string) => void;
  onDismantleMachine: (machineId: string) => void;
  onOpenMachineConsole: (machineId: string) => void;
  onTeleportToMachine: (machine: PlacedMachine) => void;
  onBatchFuelMyMachines: () => void;
  onBatchCollectMyHoppers: () => void;
  onBatchToggleMyMachines: (enable: boolean) => void;
  onClaimQuestReward: (questId: string) => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  character,
  world,
  grid,
  dayNight,
  worldMode,
  storageInventory,
  initialTab = 'me_terminal',
  inSafeTown = false,
  safeTownName = 'Orenvale Haven (Spawn Town)',
  onWarpToSafeTown,
  onOpenGuards,
  onOpenJei,
  onClose,
  onSellItem,
  onBuyItem,
  onBuyMachineDualCost,
  onCraftMachineWithResources,
  onBuyPickaxe,
  onCraftPickaxe,
  onCraftRecipe,
  onCraftTableRecipe,
  onWirelessMeTransfer,
  onDepositAllToMe,
  onSetMiningGadgetMode,
  onSetBuildingGadgetMode,
  onUpdateMachine,
  onFeedFuel,
  onInstallAugment,
  onRemoveAugment,
  onCollectHopper,
  onDismantleMachine,
  onOpenMachineConsole,
  onTeleportToMachine,
  onBatchFuelMyMachines,
  onBatchCollectMyHoppers,
  onBatchToggleMyMachines,
  onClaimQuestReward,
}) => {
  const [tab, setTab] = useState<ShopModalTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [craftSearchQuery, setCraftSearchQuery] = useState('');
  const [machineMarketSearch, setMachineMarketSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('armor');
  const [marketFilter, setMarketFilter] = useState<string>('all');
  const [hoveredItem, setHoveredItem] = useState<{
    id: ResourceItemId;
    rect: { x: number; y: number };
  } | null>(null);

  const isCreative = worldMode === 'peaceful';
  const currentMiningMode: MiningGadgetMode = character.miningGadgetMode || 'single_1x1';
  const currentBuildingMode: BuildingGadgetMode = character.buildingGadgetMode || 'single';

  const myPlacedCount = world.machines.filter((m) =>
    isMachinePlacedByPlayer(m, character.uid, world.ownerId)
  ).length;

  const getCombinedCount = (itemId: ResourceItemId): number =>
    (character.inventory[itemId] || 0) + (storageInventory[itemId] || 0);

  return (
    <div className="mobile-sheet-backdrop" onClick={onClose}>
      <div
        className="mobile-sheet-panel mc-panel max-w-4xl text-[#f3f5f8]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-sheet-handle" aria-hidden="true" />
        {/* Classic FTB Modpack Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b-2 border-[#2a3447] px-3 sm:px-5 py-2.5 sm:py-3.5 bg-[#0e131c]">
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-lg font-bold text-white truncate">
              <span className="sm:hidden">FTB Starters &amp; ME Grid</span>
              <span className="hidden sm:inline">
                {getFtbModpackProfile(world.modpackId, world.mapType).name} · Starter Depot &amp; ME Grid
              </span>
            </h2>
            <div className="hidden sm:flex flex-wrap items-center gap-2 text-xs text-[#94a3b8] mt-0.5">
              <span>Coins buy Tier 1 Starter Machines &amp; Base Guards only</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#10b981]">All Tier 2–4 Machines, Tools &amp; Gear are Craft-Only</span>
              {isCreative && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#22d3ee]">Creative Sandbox</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {onOpenGuards && (
              <button
                type="button"
                onClick={onOpenGuards}
                title="Hire & Command Base Guards with Coins (Hotkey: U)"
                className="min-h-[44px] sm:min-h-[36px] ftb-slot hover:border-[#c084fc] inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[#e9d5ff] cursor-pointer whitespace-nowrap"
              >
                <Shield className="w-3.5 h-3.5 text-[#c084fc] shrink-0" />
                <span className="hidden sm:inline">Base Guards</span>
                <span className="font-mono tabular-nums">({character.hiredGuards?.length || 0})</span>
              </button>
            )}
            <div className="font-mono text-xs text-[#f59e0b] inline-flex items-center gap-1 sm:gap-1.5 tabular-nums">
              <Coins className="w-3.5 h-3.5" />
              {character.credits.toLocaleString()}
              <span className="hidden sm:inline"> Coins</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close FTB Terminal"
              className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] ftb-slot flex items-center justify-center text-[#94a3b8] hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 5 Classic FTB Navigation Tabs */}
        <div className="shrink-0 flex overflow-x-auto no-scrollbar border-b-2 border-[#2a3447] bg-[#141923]">
          <button
            type="button"
            onClick={() => setTab('machines_augments')}
            className={`shrink-0 sm:flex-1 min-h-[44px] py-2 sm:py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
              tab === 'machines_augments'
                ? 'bg-[#1c2433] text-[#f59e0b] border-b-2 border-[#f59e0b]'
                : 'text-[#8d9cb0] hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Starters &amp; Tech</span>
            <span className="hidden sm:inline">Starter Coin Shop &amp; Tech</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('me_terminal')}
            className={`shrink-0 sm:flex-1 min-h-[44px] py-2 sm:py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
              tab === 'me_terminal'
                ? 'bg-[#1c2433] text-[#22d3ee] border-b-2 border-[#22d3ee]'
                : 'text-[#8d9cb0] hover:text-white'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">AE2 Vault</span>
            <span className="hidden sm:inline">AE2 ME Storage &amp; Craft</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('placed_machines')}
            className={`shrink-0 sm:flex-1 min-h-[44px] py-2 sm:py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
              tab === 'placed_machines'
                ? 'bg-[#1c2433] text-[#38bdf8] border-b-2 border-[#38bdf8]'
                : 'text-[#8d9cb0] hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Grid ({myPlacedCount})</span>
            <span className="hidden sm:inline">Placed FE Machines ({myPlacedCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('jei_chains')}
            className={`shrink-0 sm:flex-1 min-h-[44px] py-2 sm:py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
              tab === 'jei_chains'
                ? 'bg-[#1c2433] text-[#10b981] border-b-2 border-[#10b981]'
                : 'text-[#8d9cb0] hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Ore Lines</span>
            <span className="hidden sm:inline">FTB Ore &amp; Mod Chains</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('gadgets')}
            className={`shrink-0 sm:flex-1 min-h-[44px] py-2 sm:py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
              tab === 'gadgets'
                ? 'bg-[#1c2433] text-[#a855f7] border-b-2 border-[#a855f7]'
                : 'text-[#8d9cb0] hover:text-white'
            }`}
          >
            <Wrench className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Tools</span>
            <span className="hidden sm:inline">Tools &amp; Gadgets (Craft)</span>
          </button>
        </div>

        {/* TAB: PLACED MACHINES COMMAND CENTER */}
        {tab === 'placed_machines' && (
          <PlacedMachinesDrawer
            variant="modal_tab"
            world={world}
            character={character}
            grid={grid}
            dayNight={dayNight}
            onUpdateMachine={onUpdateMachine}
            onFeedFuel={onFeedFuel}
            onInstallAugment={onInstallAugment}
            onRemoveAugment={onRemoveAugment}
            onCollectHopper={onCollectHopper}
            onDismantleMachine={onDismantleMachine}
            onOpenMachineConsole={(machineId) => {
              onClose();
              onOpenMachineConsole(machineId);
            }}
            onTeleportToMachine={(m) => {
              onTeleportToMachine(m);
              onClose();
            }}
            onBatchFuelMyMachines={onBatchFuelMyMachines}
            onBatchCollectMyHoppers={onBatchCollectMyHoppers}
            onBatchToggleMyMachines={onBatchToggleMyMachines}
            onClaimQuestReward={onClaimQuestReward}
            onOpenCraftingTerminal={() => setTab('me_terminal')}
          />
        )}

        {/* TAB 1: WIRELESS AE2 ME CRAFTING TERMINAL */}
        {tab === 'me_terminal' && (
          <div className="flex-1 min-h-0 p-3 sm:p-5 overflow-y-auto overscroll-contain touch-pan-y space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Left Column: Wireless ME Network Digital Storage */}
              <div className="bg-[#121722] border border-[#2b3340] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#22d3ee] inline-flex items-center gap-1.5">
                    <Cpu className="w-4 h-4" />
                    Omni-Vault Digital Storage Drive
                  </span>
                  <button
                    type="button"
                    onClick={onDepositAllToMe}
                    className="bg-[#06b6d4] px-2.5 py-1 text-[11px] font-semibold text-[#071318] cursor-pointer"
                  >
                    Deposit Ores, Clumps & Firewood
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#64748b] absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter items in Vault Drive or Backpack..."
                    className="w-full bg-[#0b0f17] border border-[#2b3340] pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#22d3ee]"
                  />
                </div>

                <div className="max-h-[46dvh] sm:max-h-80 overflow-y-auto overscroll-contain touch-pan-y space-y-1.5 pr-0.5">
                  {(Object.keys(ITEMS) as ResourceItemId[])
                    .filter((id) => {
                      const total = getCombinedCount(id);
                      if (total <= 0) return false;
                      if (!searchQuery.trim()) return true;
                      return (
                        ITEMS[id].name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        ITEMS[id].modSuite.toLowerCase().includes(searchQuery.toLowerCase())
                      );
                    })
                    .map((itemId) => {
                      const meta = ITEMS[itemId];
                      const inBag = character.inventory[itemId] || 0;
                      const inMe = storageInventory[itemId] || 0;
                      return (
                        <div
                          key={itemId}
                          onMouseEnter={(e) =>
                            setHoveredItem({ id: itemId, rect: { x: e.clientX, y: e.clientY } })
                          }
                          onMouseMove={(e) =>
                            setHoveredItem((prev) =>
                              prev?.id === itemId
                                ? { id: itemId, rect: { x: e.clientX, y: e.clientY } }
                                : prev
                            )
                          }
                          onMouseLeave={() =>
                            setHoveredItem((prev) => (prev?.id === itemId ? null : prev))
                          }
                          className="border border-[#263040] bg-[#161c27] hover:border-[#22d3ee]/45 p-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 text-xs transition-colors"
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span
                              className="w-4 h-4 shrink-0 border border-black/40"
                              style={{ backgroundColor: meta.color }}
                            />
                            <div className="min-w-0">
                              <div className="font-semibold truncate">{meta.name}</div>
                              <div className="font-mono text-[10px] text-[#94a3b8]">
                                Bag: <strong className="text-white">{inBag}</strong> · Vault:{' '}
                                <strong className="text-[#22d3ee]">{inMe}</strong>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0 ml-auto">
                            <button
                              type="button"
                              disabled={inBag <= 0}
                              onClick={() => onWirelessMeTransfer(itemId, inBag)}
                              className="border border-[#334155] bg-[#1e2736] disabled:opacity-35 px-2 py-1.5 text-[10px] font-mono inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
                              title="Send to Vault Storage"
                            >
                              <ArrowDownToLine className="w-3 h-3 text-[#22d3ee]" />
                              To Vault
                            </button>
                            <button
                              type="button"
                              disabled={inMe <= 0}
                              onClick={() => onWirelessMeTransfer(itemId, -Math.min(16, inMe))}
                              className="border border-[#334155] bg-[#1e2736] disabled:opacity-35 px-2 py-1.5 text-[10px] font-mono inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
                              title="Pull to Backpack"
                            >
                              <ArrowUpFromLine className="w-3 h-3 text-[#10b981]" />
                              To Bag
                            </button>
                            <button
                              type="button"
                              disabled={inBag <= 0}
                              onClick={() => onSellItem(itemId, inBag)}
                              className="border border-[#f59e0b]/40 bg-[#f59e0b]/10 disabled:opacity-30 px-2 py-1.5 text-[10px] font-mono text-[#f59e0b] cursor-pointer whitespace-nowrap"
                              title={`Export for +${inBag * meta.sellPrice} Credits`}
                            >
                              +{inBag * meta.sellPrice}c
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Right Column: 1-Click ME Auto-Crafting Grid (Pulls from Backpack + ME Drive!) */}
              <div className="bg-[#121722] border border-[#2b3340] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#f59e0b] inline-flex items-center gap-1.5">
                    <Hammer className="w-4 h-4" />
                    Crafting II — Vault Pattern Crafting (Bag + Vault Drive)
                  </span>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#64748b] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={craftSearchQuery}
                    onChange={(e) => setCraftSearchQuery(e.target.value)}
                    placeholder="Search Foundry machines, gear, or crafting recipes..."
                    aria-label="Search Foundry machines and crafting recipes"
                    className="w-full bg-[#0b0f17] border border-[#2b3340] pl-8 pr-7 py-1.5 text-xs text-white focus:outline-none focus:border-[#f59e0b]"
                  />
                  {craftSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setCraftSearchQuery('')}
                      title="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Organized Primary Tabs: Armor | Weapons | Machines | Vault Recipes */}
                <div className="grid grid-cols-3 gap-1.5 pb-1.5 border-b border-white/10">
                  {[
                    {
                      id: 'armor',
                      label: 'Armor & Shields',
                      icon: <Shield className="w-3.5 h-3.5 shrink-0" />,
                      activeCls: 'border-[#38bdf8] bg-[#38bdf8]/15 text-[#7dd3fc]',
                    },
                    {
                      id: 'weapons',
                      label: 'Weapons & Blades',
                      icon: <Sword className="w-3.5 h-3.5 shrink-0" />,
                      activeCls: 'border-[#f43f5e] bg-[#f43f5e]/15 text-[#fda4af]',
                    },
                    {
                      id: 'machines',
                      label: 'Machines & Tech',
                      icon: <Cpu className="w-3.5 h-3.5 shrink-0" />,
                      activeCls: 'border-[#10b981] bg-[#10b981]/15 text-[#6ee7b7]',
                    },
                  ].map((primaryTab) => (
                    <button
                      key={primaryTab.id}
                      type="button"
                      onClick={() => setCatFilter(primaryTab.id)}
                      className={`px-2.5 py-1.5 text-[11px] font-bold border inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        catFilter === primaryTab.id
                          ? primaryTab.activeCls
                          : 'border-[#2b3340] bg-[#161c27] text-[#94a3b8] hover:text-white'
                      }`}
                    >
                      {primaryTab.icon}
                      <span className="truncate">{primaryTab.label}</span>
                    </button>
                  ))}
                </div>

                {/* Sub-tabs for Processing & Building Recipes */}
                <div className="flex flex-wrap gap-1">
                  {[
                    { id: 'all', label: 'All Vault Patterns' },
                    { id: 'primitive', label: 'Hand-Smelt & Survival' },
                    { id: 'forestry', label: 'Timber & Firewood' },
                    { id: 'mekanism', label: 'Refining & Alloys' },
                    { id: 'ae2', label: 'Omni-Vault' },
                    { id: 'powah', label: 'Thermal & GF' },
                    { id: 'augments', label: 'Augments' },
                    { id: 'building', label: 'Building' },
                  ].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCatFilter(c.id)}
                      className={`px-2 py-1 text-[10px] font-mono border cursor-pointer ${
                        catFilter === c.id
                          ? 'border-[#22d3ee] bg-[#22d3ee]/15 text-[#22d3ee]'
                          : 'border-[#2b3340] bg-[#161c27] text-[#94a3b8]'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <div className="max-h-[46dvh] sm:max-h-80 overflow-y-auto space-y-2 pr-0.5">
                  {catFilter === 'armor' || catFilter === 'weapons' || catFilter === 'machines' ? (
                    CRAFTING_TABLE_RECIPES.filter((r) => {
                      const rawQ = craftSearchQuery.trim() || searchQuery.trim();
                      const q = rawQ
                        .toLowerCase()
                        .replace(/molecule/g, 'molecular')
                        .replace(/virtex|vertex/g, 'virex');
                      const matchesCat =
                        q.length > 0 ||
                        (catFilter === 'armor'
                          ? r.category === 'armor'
                          : catFilter === 'weapons'
                            ? r.category === 'weapons'
                            : r.category === 'machines' || r.category === 'logistics');
                      if (!matchesCat) return false;
                      if (!q) return true;
                      const outName = (ITEMS[r.outputId]?.name || r.name).toLowerCase();
                      const modSuite = (ITEMS[r.outputId]?.modSuite || '').toLowerCase();
                      const outIdSpaced = r.outputId.toLowerCase().replace(/_/g, ' ');
                      const ingMatch = getPatternIngredientList(r.pattern).some((inp) =>
                        (ITEMS[inp.itemId]?.name || inp.itemId).toLowerCase().includes(q)
                      );
                      return (
                        outName.includes(q) ||
                        r.name.toLowerCase().includes(q) ||
                        r.summary.toLowerCase().includes(q) ||
                        modSuite.includes(q) ||
                        outIdSpaced.includes(q) ||
                        ingMatch
                      );
                    }).map((r) => {
                      const reqList = getPatternIngredientList(r.pattern);
                      const canAfford =
                        isCreative ||
                        reqList.every((inp) => getCombinedCount(inp.itemId) >= inp.qty);
                      const outMeta = ITEMS[r.outputId];
                      const ownedOut = getCombinedCount(r.outputId);
                      const mSpec = MACHINE_SPECS[r.outputId as MachineKind];
                      const equipSpec = getEquipmentItemSpec(r.outputId);
                      const durStatus = getGearDurabilityStatus(character, r.outputId);
                      return (
                        <div
                          key={r.id}
                          onMouseEnter={(e) =>
                            setHoveredItem({
                              id: r.outputId,
                              rect: { x: e.clientX, y: e.clientY },
                            })
                          }
                          onMouseMove={(e) =>
                            setHoveredItem((prev) =>
                              prev?.id === r.outputId
                                ? { id: r.outputId, rect: { x: e.clientX, y: e.clientY } }
                                : prev
                            )
                          }
                          onMouseLeave={() =>
                            setHoveredItem((prev) => (prev?.id === r.outputId ? null : prev))
                          }
                          className={`border rounded-lg p-3 flex flex-col gap-2 text-xs transition-colors ${
                            canAfford
                              ? 'border-[#10b981]/45 bg-[#161f2c]'
                              : 'border-[#263040] bg-[#161c27]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                              <div className="w-8 h-8 rounded bg-[#0b1019] border border-black/40 flex items-center justify-center shrink-0 mt-0.5">
                                <FtbGearArtwork
                                  visual={{ category: 'item', itemId: r.outputId }}
                                  size={24}
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-bold text-white">
                                    {r.outputQty}× {outMeta?.name || r.name}
                                  </span>
                                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#1e2636] text-[#38bdf8]">
                                    {outMeta?.modSuite || 'Foundry'}
                                  </span>
                                  <span className="text-[10px] font-mono text-[#94a3b8] tabular-nums">
                                    (Owned: {ownedOut})
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                  {equipSpec && (
                                    <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#38bdf8]/15 border border-[#38bdf8]/35 text-[#7dd3fc]">
                                      {equipSpec.shortBonus}
                                    </span>
                                  )}
                                  {durStatus.poweredByFe ? (
                                    <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#06b6d4]/15 border border-[#06b6d4]/35 text-[#22d3ee]">
                                      FE Powered · Unbreakable
                                    </span>
                                  ) : durStatus.hasDurability ? (
                                    <span className="text-[10px] font-mono px-1.5 py-0.5 bg-white/5 border border-white/10 text-[#cbd5e1]">
                                      Durability {durStatus.max}
                                    </span>
                                  ) : null}
                                  {mSpec && (
                                    <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#10b981]/15 border border-[#10b981]/35 text-[#6ee7b7]">
                                      {mSpec.modSuite} ·{' '}
                                      {mSpec.generationKw > 0
                                        ? `+${mSpec.generationKw} FE/t`
                                        : `${mSpec.consumeKw} FE/t`}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-[#94a3b8] mt-1 leading-snug">
                                  {outMeta?.description || r.name}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!canAfford || !onCraftTableRecipe}
                              onClick={() => onCraftTableRecipe?.(r)}
                              className="min-h-[34px] rounded-md bg-[#10b981] hover:bg-[#34d399] disabled:bg-[#1e2633] disabled:text-[#64748b] px-3 py-1.5 text-xs font-bold text-[#06130e] cursor-pointer shrink-0"
                            >
                              {canAfford ? `Craft ×${r.outputQty}` : 'Need Items'}
                            </button>
                          </div>

                          <div className="pt-1.5 border-t border-white/8 flex flex-col gap-1">
                            <span className="text-[10px] font-mono uppercase tracking-wider text-[#94a3b8]">
                              Ingredients Required (Have / Need from Bag + Vault):
                            </span>
                            <RecipeFlowRow
                              inputs={reqList}
                              outputId={r.outputId}
                              outputQty={r.outputQty}
                              getOwnedCount={getCombinedCount}
                              isCreative={isCreative}
                              compact
                            />
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    CRAFT_RECIPES.filter((r) => {
                      const rawQ = craftSearchQuery.trim() || searchQuery.trim();
                      const q = rawQ
                        .toLowerCase()
                        .replace(/molecule/g, 'molecular')
                        .replace(/virtex|vertex/g, 'virex');
                      const catMatch =
                        q.length > 0 ||
                        catFilter === 'all' ||
                        r.category === catFilter ||
                        (r.outputId === 'wood_planks' &&
                          (catFilter === 'building' ||
                            catFilter === 'primitive' ||
                            catFilter === 'forestry'));
                      if (!catMatch) return false;
                      if (!q) return true;
                      const outName = (ITEMS[r.outputId]?.name || r.name).toLowerCase();
                      const outIdSpaced = r.outputId.toLowerCase().replace(/_/g, ' ');
                      const ingMatch = r.inputs.some((inp) =>
                        (ITEMS[inp.itemId]?.name || inp.itemId).toLowerCase().includes(q)
                      );
                      return (
                        outName.includes(q) ||
                        r.name.toLowerCase().includes(q) ||
                        r.modSuite.toLowerCase().includes(q) ||
                        outIdSpaced.includes(q) ||
                        ingMatch
                      );
                    }).map((r) => {
                      const canAfford =
                        isCreative ||
                        r.inputs.every((inp) => getCombinedCount(inp.itemId) >= inp.qty);
                      const outMeta = ITEMS[r.outputId];
                      const ownedOut = getCombinedCount(r.outputId);
                      return (
                        <div
                          key={r.id}
                          onMouseEnter={(e) =>
                            setHoveredItem({
                              id: r.outputId,
                              rect: { x: e.clientX, y: e.clientY },
                            })
                          }
                          onMouseMove={(e) =>
                            setHoveredItem((prev) =>
                              prev?.id === r.outputId
                                ? { id: r.outputId, rect: { x: e.clientX, y: e.clientY } }
                                : prev
                            )
                          }
                          onMouseLeave={() =>
                            setHoveredItem((prev) => (prev?.id === r.outputId ? null : prev))
                          }
                          className={`border rounded-lg p-3 flex flex-col gap-2 text-xs transition-colors ${
                            canAfford
                              ? 'border-[#10b981]/45 bg-[#161f2c]'
                              : 'border-[#263040] bg-[#161c27]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className="w-4 h-4 rounded-xs shrink-0 border border-black/40"
                                  style={{ backgroundColor: outMeta.color }}
                                />
                                <span className="font-bold text-white">
                                  {r.outputQty}× {outMeta.name}
                                </span>
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#1e2636] text-[#38bdf8]">
                                  {r.modSuite}
                                </span>
                                <span className="text-[10px] font-mono text-[#94a3b8] tabular-nums">
                                  (Owned: {ownedOut})
                                </span>
                              </div>
                              <p className="text-[11px] text-[#94a3b8] mt-1 leading-snug">
                                {outMeta.description}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={() => onCraftRecipe(r.id)}
                              className="min-h-[34px] rounded-md bg-[#10b981] hover:bg-[#34d399] disabled:bg-[#1e2633] disabled:text-[#64748b] px-3 py-1.5 text-xs font-bold text-[#06130e] cursor-pointer shrink-0"
                            >
                              {canAfford ? `Craft ×${r.outputQty}` : 'Need Items'}
                            </button>
                          </div>

                          <div className="pt-1.5 border-t border-white/8 flex flex-col gap-1">
                            <span className="text-[10px] font-mono uppercase tracking-wider text-[#94a3b8]">
                              Ingredients Required (Have / Need from Bag + Vault):
                            </span>
                            <RecipeFlowRow
                              inputs={r.inputs}
                              outputId={r.outputId}
                              outputQty={r.outputQty}
                              getOwnedCount={getCombinedCount}
                              isCreative={isCreative}
                              compact
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: JEI PROCESSING CHAINS (FIREWOOD POWER & 3x-5x ORE MULTIPLICATION) */}
        {tab === 'jei_chains' && (
          <div className="flex-1 min-h-0 p-3 sm:p-5 overflow-y-auto overscroll-contain touch-pan-y space-y-4">
            {/* Chain 1: Forestry Arboretum & Firewood Boiler Power Chain */}
            <div className="bg-[#121722] border border-[#f59e0b]/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-[#f59e0b]">
                  <Flame className="w-4 h-4" />
                  <span>1. Timber &amp; Firewood Automated Boiler Power Chain (180–450 GF/t)</span>
                </div>
                <span className="text-[11px] font-mono text-[#10b981]">Self-Sustaining Loop</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center text-xs">
                <div className="border border-[#2b3340] bg-[#161c27] p-3">
                  <div className="font-bold text-[#10b981]">Arboretum Harvester</div>
                  <div className="text-[11px] text-[#94a3b8] mt-1">
                    Automatically grows &amp; harvests <strong>Timber Logs</strong> + Saplings into Vault Drive.
                  </div>
                </div>
                <div className="border border-[#2b3340] bg-[#161c27] p-3">
                  <div className="font-bold text-[#f59e0b]">Firewood Splitter</div>
                  <div className="text-[11px] text-[#94a3b8] mt-1">
                    Splits 1 Timber Log → <strong>4 to 7× Split Firewood Bundles</strong> + Sawdust.
                  </div>
                </div>
                <div className="border border-[#2b3340] bg-[#161c27] p-3">
                  <div className="font-bold text-[#ea580c]">Firewood Boiler</div>
                  <div className="text-[11px] text-[#94a3b8] mt-1">
                    Auto-pulls Split Firewood (45s burn each) to generate <strong>180–450 GF/t</strong>!
                  </div>
                </div>
                <div className="border border-[#2b3340] bg-[#161c27] p-3">
                  <div className="font-bold text-[#38bdf8]">Tri-Channel Conduits</div>
                  <div className="text-[11px] text-[#94a3b8] mt-1">
                    Routes Grid Flux (GF/t), Items, and Omni-Vault Data between all machines in 1 block.
                  </div>
                </div>
              </div>
            </div>

            {/* Chain 2: Multi-Step Ore Multiplication */}
            <div className="bg-[#121722] border border-[#10b981]/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-[#10b981]">
                  <Layers className="w-4 h-4" />
                  <span>2. Foundry Multi-Step Ore Multiplication (2× to 5× Ingots per Ore)</span>
                </div>
                <span className="text-[11px] font-mono text-[#38bdf8]">Install Auxiliary Ore Sieves</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center text-xs">
                <div className="border border-[#2b3340] bg-[#161c27] p-3">
                  <div className="font-bold text-[#38bdf8]">Deepcore Extractor</div>
                  <div className="text-[11px] text-[#94a3b8] mt-1">
                    Excavates deep Copper, Iron, Gold, Virex Crystal, and Titanium ores automatically.
                  </div>
                </div>
                <div className="border border-[#2b3340] bg-[#161c27] p-3">
                  <div className="font-bold text-[#10b981]">Rotary Ore Crusher</div>
                  <div className="text-[11px] text-[#94a3b8] mt-1">
                    Crushes 1 Raw Ore → <strong>2× Crushed Clumps</strong> (+1 per Sieve Augment up to 5×!).
                  </div>
                </div>
                <div className="border border-[#2b3340] bg-[#161c27] p-3">
                  <div className="font-bold text-[#f97316]">Alloy Smelter</div>
                  <div className="text-[11px] text-[#94a3b8] mt-1">
                    Smelts Crushed Clumps into Ingots, <strong>Steel, Voltaic Alloy, Pyrosteel &amp; Processors</strong>.
                  </div>
                </div>
                <div className="border border-[#2b3340] bg-[#161c27] p-3">
                  <div className="font-bold text-[#a855f7]">Pattern Fabricator</div>
                  <div className="text-[11px] text-[#94a3b8] mt-1">
                    Uses Omni-Vault ingots to auto-craft Machine Augments, Reactors, and Conduits.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: STRICT FTB STARTER COIN DEPOT + CRAFT-ONLY FTB TECH DIRECTORY */}
        {tab === 'machines_augments' && (
          <div className="flex-1 min-h-0 p-3 sm:p-5 overflow-y-auto overscroll-contain touch-pan-y space-y-5">
            {/* Search & Modpack Filter Bar */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#f59e0b]">
                    FTB Starter Machine Coin Depot &amp; Craft-Only Tech Directory
                  </h3>
                  <p className="text-xs text-[#94a3b8] mt-0.5">
                    Coins buy <strong>Tier 1 Starter Machines</strong> &amp;{' '}
                    <strong>Base Guards</strong> only. Every Tier 2–4 machine, conduit, and augment
                    below must be crafted from resources.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'starters', label: 'Starter Coin Shop' },
                    { id: 'craft_only', label: 'Craft-Only (T2-T4)' },
                    { id: 'power', label: 'Power (FE/SU)' },
                    { id: 'direwolf', label: 'Tech & Ore' },
                    { id: 'storage', label: 'AE2 & Storage' },
                    { id: 'rpg', label: 'Magic & Farms' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setMarketFilter(f.id)}
                      className={`min-h-[34px] px-2.5 py-1 text-[11px] font-semibold border cursor-pointer whitespace-nowrap ${
                        marketFilter === f.id
                          ? 'border-[#10b981] bg-[#10b981]/18 text-[#34d399]'
                          : 'border-[#2b3548] bg-[#151b26] text-[#94a3b8] hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={machineMarketSearch}
                  onChange={(e) => setMachineMarketSearch(e.target.value)}
                  placeholder="Search FTB machines by name, mod (IC2, Thermal, AE2, Create, Botania, Mekanism) or ingredient..."
                  aria-label="Search FTB machines"
                  className="w-full ftb-bevel-box pl-8 pr-8 py-2 text-xs text-white placeholder:text-[#64748b] focus:outline-none focus:border-[#10b981]"
                />
                {machineMarketSearch && (
                  <button
                    type="button"
                    onClick={() => setMachineMarketSearch('')}
                    title="Clear machine search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {(() => {
              const q = machineMarketSearch
                .trim()
                .toLowerCase()
                .replace(/molecule/g, 'molecular')
                .replace(/virtex|vertex/g, 'virex');

              const matchesQuery = (entry: (typeof MACHINE_MARKET)[number]) => {
                const spec = MACHINE_SPECS[entry.kind];
                if (!spec) return false;
                if (q) {
                  const itemMeta = ITEMS[entry.kind as ResourceItemId];
                  const starterMeta = STARTER_MACHINE_COIN_METADATA[entry.kind];
                  const kindSpaced = entry.kind.toLowerCase().replace(/_/g, ' ');
                  const ingMatch = entry.resourceCosts.some((req) =>
                    (ITEMS[req.itemId]?.name || req.itemId).toLowerCase().includes(q)
                  );
                  return (
                    spec.name.toLowerCase().includes(q) ||
                    (itemMeta?.name || '').toLowerCase().includes(q) ||
                    spec.modSuite.toLowerCase().includes(q) ||
                    (starterMeta?.modSuite || '').toLowerCase().includes(q) ||
                    entry.rpgBenefit.toLowerCase().includes(q) ||
                    entry.kind.toLowerCase().includes(q) ||
                    kindSpaced.includes(q) ||
                    ingMatch
                  );
                }
                if (marketFilter === 'all') return true;
                if (marketFilter === 'starters') return isStarterCoinMachine(entry.kind);
                if (marketFilter === 'craft_only') return !isStarterCoinMachine(entry.kind);
                return entry.category === marketFilter;
              };

              const visibleEntries = MACHINE_MARKET.filter(matchesQuery);
              const starterEntries = visibleEntries.filter((e) => isStarterCoinMachine(e.kind));
              const craftOnlyEntries = visibleEntries.filter((e) => !isStarterCoinMachine(e.kind));

              const renderMachineEntryCard = (
                entry: (typeof MACHINE_MARKET)[number],
                isStarter: boolean
              ) => {
                const spec = MACHINE_SPECS[entry.kind];
                if (!spec) return null;
                const starterMeta = STARTER_MACHINE_COIN_METADATA[entry.kind];
                const owned = getCombinedCount(entry.kind);
                const isAutoCooker = entry.kind === 'auto_cooker';
                const placedAutoCookers = isAutoCooker
                  ? world.machines.filter(
                      (m) =>
                        m.kind === 'auto_cooker' &&
                        isMachinePlacedByPlayer(m, character.uid, world.ownerId)
                    ).length
                  : 0;
                const atAutoCookerCap =
                  isAutoCooker &&
                  placedAutoCookers + (character.inventory.auto_cooker || 0) >=
                    MAX_AUTO_COOKERS_PER_PLAYER;
                const hasCoins = isCreative || character.credits >= entry.coinCost;
                const canBuyWithCoins = !atAutoCookerCap && (isStarter || isCreative) && hasCoins;
                const canAffordResources =
                  isCreative ||
                  entry.resourceCosts.every((req) => getCombinedCount(req.itemId) >= req.qty);
                const canCraft = !atAutoCookerCap && canAffordResources;

                return (
                  <div
                    key={entry.kind}
                    className={`ftb-bevel-box p-3 flex flex-col justify-between gap-2.5 text-xs ${
                      isStarter ? 'border-[#f59e0b]/45' : 'border-[#2a3447]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-7 h-7 ftb-slot shrink-0 flex items-center justify-center"
                          >
                            <span
                              className="w-4 h-4 border border-black/50"
                              style={{ backgroundColor: ITEMS[entry.kind]?.color || '#38bdf8' }}
                            />
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">{spec.name}</div>
                            <div className="text-[10px] font-mono text-[#94a3b8] truncate">
                              {starterMeta?.modSuite || spec.modSuite} · Tier {entry.tier}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-mono font-semibold shrink-0 ${
                            isStarter ? 'text-[#fbbf24]' : 'text-[#34d399]'
                          }`}
                        >
                          {isStarter ? 'Starter · Coins/Craft' : 'Craft Only'}
                        </span>
                      </div>

                      <div className="text-[11px] text-[#cbd5e1] leading-snug">
                        {entry.rpgBenefit}
                      </div>

                      <div className="text-[10px] font-mono text-[#94a3b8] tabular-nums">
                        {spec.generationKw > 0
                          ? `+${spec.generationKw} FE/t`
                          : spec.consumeKw > 0
                            ? `-${spec.consumeKw} FE/t`
                            : spec.batteryCapacity > 0
                              ? `Stores ${spec.batteryCapacity.toLocaleString()} FE`
                              : '0 FE/t Utility'}{' '}
                        · Owned: <span className="text-[#10b981]">{owned}</span>
                        {isAutoCooker && (
                          <>
                            {' '}
                            · Placed:{' '}
                            <span
                              className={
                                placedAutoCookers >= MAX_AUTO_COOKERS_PER_PLAYER
                                  ? 'text-[#f87171] font-bold'
                                  : 'text-[#fbbf24] font-bold'
                              }
                            >
                              {placedAutoCookers}/{MAX_AUTO_COOKERS_PER_PLAYER}
                            </span>
                          </>
                        )}
                      </div>

                      {/* Craft Recipe Ingredients */}
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {entry.resourceCosts.map((req) => {
                          const have = getCombinedCount(req.itemId);
                          const ok = isCreative || have >= req.qty;
                          return (
                            <span
                              key={req.itemId}
                              className={`text-[10px] font-mono px-1.5 py-0.5 border tabular-nums ${
                                ok
                                  ? 'border-[#10b981]/35 bg-[#10b981]/10 text-[#34d399]'
                                  : 'border-[#ef4444]/35 bg-[#ef4444]/10 text-[#f87171]'
                              }`}
                            >
                              {have}/{req.qty} {ITEMS[req.itemId]?.name || req.itemId}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/8">
                      <div className="text-[11px] font-mono min-w-0 tabular-nums">
                        {isStarter ? (
                          <>
                            <div
                              className={
                                hasCoins
                                  ? 'text-[#fbbf24] font-semibold'
                                  : 'text-[#f87171] font-semibold'
                              }
                            >
                              {entry.coinCost.toLocaleString()} Coins
                            </div>
                            <div className="text-[10px] text-[#94a3b8]">Starter Coin Shop or Craft</div>
                          </>
                        ) : (
                          <>
                            <div className="text-[#34d399] font-semibold">Must Craft</div>
                            <div className="text-[10px] text-[#94a3b8]">
                              Uses Backpack + AE2 Vault
                            </div>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {onCraftMachineWithResources && (
                          <button
                            type="button"
                            disabled={!canCraft}
                            onClick={() => onCraftMachineWithResources(entry.kind)}
                            className="min-h-[38px] bg-[#10b981] hover:bg-[#34d399] disabled:opacity-35 px-3 py-1 text-xs font-bold text-[#061317] cursor-pointer whitespace-nowrap"
                            title="Craft machine using resources from Backpack + AE2 ME Vault"
                          >
                            {atAutoCookerCap
                              ? 'Max Cap'
                              : isCreative
                                ? 'Craft Free'
                                : 'Craft'}
                          </button>
                        )}
                        {(isStarter || isCreative) && (
                          <button
                            type="button"
                            disabled={!canBuyWithCoins}
                            onClick={() => onBuyMachineDualCost(entry.kind)}
                            className="min-h-[38px] bg-[#f59e0b] hover:bg-[#fbbf24] disabled:opacity-35 px-3 py-1 text-xs font-bold text-[#10141b] cursor-pointer whitespace-nowrap"
                            title="Buy Tier 1 Starter Machine with Coins"
                          >
                            {atAutoCookerCap
                              ? `Max ${MAX_AUTO_COOKERS_PER_PLAYER}/${MAX_AUTO_COOKERS_PER_PLAYER}`
                              : isCreative
                                ? '+1 Free'
                                : `Buy · ${entry.coinCost.toLocaleString()}c`}
                          </button>
                        )}
                        {!isStarter && !isCreative && onOpenJei && (
                          <button
                            type="button"
                            onClick={onOpenJei}
                            className="min-h-[38px] ftb-slot hover:border-[#22d3ee] px-2.5 py-1 text-xs font-semibold text-[#cbd5e1] cursor-pointer whitespace-nowrap"
                            title="Inspect full crafting chain in JEI"
                          >
                            JEI
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              };

              return (
                <>
                  {/* SECTION 1: TIER 1 STARTER MACHINES (COINS OR CRAFT) */}
                  {starterEntries.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#2a3447] pb-1.5">
                        <h4 className="font-display text-xs sm:text-sm font-bold text-[#fbbf24]">
                          Tier 1 Starter Machines (Buy with Coins or Craft)
                        </h4>
                        <span className="text-[11px] font-mono text-[#94a3b8] tabular-nums">
                          {starterEntries.length} starter stations across Thermal · EnderIO · Create · Ex Nihilo · Botania
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {starterEntries.map((entry) => renderMachineEntryCard(entry, true))}
                      </div>
                    </div>
                  )}

                  {/* SECTION 2: TIER 2–4 FTB MACHINES (CRAFT-ONLY) */}
                  {craftOnlyEntries.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#2a3447] pb-1.5">
                        <h4 className="font-display text-xs sm:text-sm font-bold text-[#34d399]">
                          Tier 2–4 FTB Machines (Craft-Only Progression)
                        </h4>
                        <span className="text-[11px] font-mono text-[#94a3b8] tabular-nums">
                          {craftOnlyEntries.length} machines · AE2 · Mekanism · Create · Botania · Reactors · Draconic
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {craftOnlyEntries.map((entry) => renderMachineEntryCard(entry, false))}
                      </div>
                    </div>
                  )}
                </>
              );
            })()}

            {/* CRAFT-ONLY CONDUITS & MACHINE AUGMENTS */}
            <div className="space-y-2.5 pt-2 border-t border-[#2a3447]">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="font-display text-xs sm:text-sm font-bold text-[#38bdf8]">
                  Conduits &amp; Machine Augments (Craft-Only)
                </h4>
                <span className="text-[11px] font-mono text-[#94a3b8]">
                  Craft from Backpack + AE2 ME Storage · Not sold for Coins
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(() => {
                  const cableRecipe = CRAFT_RECIPES.find((r) => r.outputId === 'power_cable');
                  const canCraftCable =
                    isCreative ||
                    Boolean(
                      cableRecipe &&
                        cableRecipe.inputs.every((inp) => getCombinedCount(inp.itemId) >= inp.qty)
                    );
                  return (
                    <div className="ftb-bevel-box p-3 flex flex-col justify-between gap-2 text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#f59e0b]">
                            Tri-Channel Conduit (×{cableRecipe?.outputQty || 6})
                          </span>
                          <span className="font-mono text-[10px] text-[#10b981] tabular-nums">
                            Owned: {getCombinedCount('power_cable')}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#94a3b8]">
                          Routes Forge Energy (FE/t), Items, and AE2 Channels between machines.
                        </div>
                        {cableRecipe && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {cableRecipe.inputs.map((inp) => {
                              const have = getCombinedCount(inp.itemId);
                              const ok = isCreative || have >= inp.qty;
                              return (
                                <span
                                  key={inp.itemId}
                                  className={`text-[10px] font-mono px-1.5 py-0.5 border tabular-nums ${
                                    ok
                                      ? 'border-[#10b981]/35 bg-[#10b981]/10 text-[#34d399]'
                                      : 'border-[#ef4444]/35 bg-[#ef4444]/10 text-[#f87171]'
                                  }`}
                                >
                                  {have}/{inp.qty} {ITEMS[inp.itemId]?.name || inp.itemId}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-end gap-1.5 pt-1.5 border-t border-white/8">
                        {cableRecipe && (
                          <button
                            type="button"
                            disabled={!canCraftCable}
                            onClick={() => onCraftRecipe(cableRecipe.id)}
                            className="min-h-[36px] bg-[#10b981] hover:bg-[#34d399] disabled:opacity-35 px-3 py-1 text-xs font-bold text-[#061317] cursor-pointer"
                          >
                            {isCreative ? '+Free' : `Craft ×${cableRecipe.outputQty}`}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {Object.values(AUGMENT_SPECS).map((aug) => {
                  const owned = getCombinedCount(aug.id);
                  const augRecipe = CRAFT_RECIPES.find((r) => r.outputId === aug.id);
                  const canCraftAug =
                    isCreative ||
                    Boolean(
                      augRecipe &&
                        augRecipe.inputs.every((inp) => getCombinedCount(inp.itemId) >= inp.qty)
                    );
                  return (
                    <div
                      key={aug.id}
                      className="ftb-bevel-box p-3 flex flex-col justify-between gap-2 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3.5 h-3.5 shrink-0 border border-black/40"
                              style={{ backgroundColor: aug.color }}
                            />
                            <span className="font-bold text-white truncate">{aug.name}</span>
                          </div>
                          <span className="font-mono text-[10px] text-[#10b981] tabular-nums shrink-0">
                            Owned: {owned}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-[#38bdf8]">
                          {aug.effectSummary}
                        </div>
                        {augRecipe && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {augRecipe.inputs.map((inp) => {
                              const have = getCombinedCount(inp.itemId);
                              const ok = isCreative || have >= inp.qty;
                              return (
                                <span
                                  key={inp.itemId}
                                  className={`text-[10px] font-mono px-1.5 py-0.5 border tabular-nums ${
                                    ok
                                      ? 'border-[#10b981]/35 bg-[#10b981]/10 text-[#34d399]'
                                      : 'border-[#ef4444]/35 bg-[#ef4444]/10 text-[#f87171]'
                                  }`}
                                >
                                  {have}/{inp.qty} {ITEMS[inp.itemId]?.name || inp.itemId}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-end gap-1.5 pt-1.5 border-t border-white/8">
                        {augRecipe ? (
                          <button
                            type="button"
                            disabled={!canCraftAug}
                            onClick={() => onCraftRecipe(augRecipe.id)}
                            className="min-h-[36px] bg-[#10b981] hover:bg-[#34d399] disabled:opacity-35 px-3 py-1 text-xs font-bold text-[#061317] cursor-pointer"
                          >
                            {isCreative ? '+1 Free' : 'Craft Augment'}
                          </button>
                        ) : isCreative ? (
                          <button
                            type="button"
                            onClick={() => onBuyItem(aug.id, 1)}
                            className="min-h-[36px] bg-[#22d3ee] px-3 py-1 text-xs font-bold text-[#061317] cursor-pointer"
                          >
                            +1 Free
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: DIREWOLF20 MINING GADGETS & BUILDING GADGETS */}
        {tab === 'gadgets' && (
          <div className="flex-1 min-h-0 p-3 sm:p-5 overflow-y-auto overscroll-contain touch-pan-y space-y-4 sm:space-y-5">
            {/* Live Mode Switchers for Mining Gadget & Building Gadget */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-[#121722] border border-[#22d3ee]/40 p-3.5 space-y-2">
                <div className="text-xs font-bold text-[#22d3ee]">
                  Foundry Bore Laser Mode (Hotkey: N)
                </div>
                <p className="text-[11px] text-[#94a3b8]">
                  Switch between precision single-block laser mining and 3×3 Tunnel Bore excavation.
                </p>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onSetMiningGadgetMode('single_1x1')}
                    className={`flex-1 py-2 px-3 text-xs font-semibold border cursor-pointer ${
                      currentMiningMode === 'single_1x1'
                        ? 'border-[#22d3ee] bg-[#22d3ee]/20 text-white'
                        : 'border-[#2b3340] bg-[#161c27] text-[#94a3b8]'
                    }`}
                  >
                    1×1 Precision Laser
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetMiningGadgetMode('bore_3x3')}
                    className={`flex-1 py-2 px-3 text-xs font-semibold border cursor-pointer ${
                      currentMiningMode === 'bore_3x3'
                        ? 'border-[#f59e0b] bg-[#f59e0b]/20 text-[#f59e0b]'
                        : 'border-[#2b3340] bg-[#161c27] text-[#94a3b8]'
                    }`}
                  >
                    3×3 Tunnel Bore Laser
                  </button>
                </div>
              </div>

              <div className="bg-[#121722] border border-[#10b981]/40 p-3.5 space-y-2">
                <div className="text-xs font-bold text-[#10b981]">
                  Blueprint Builder Template Mode (Hotkey: V)
                </div>
                <p className="text-[11px] text-[#94a3b8]">
                  Build iconic 9×9 factory rooms rapidly with multi-block floor, wall, and line placement.
                </p>
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {(
                    [
                      { id: 'single', label: 'Single (1×1)' },
                      { id: 'floor_3x3', label: '3×3 Floor Pad' },
                      { id: 'wall_3x3', label: '3×3 Vertical Wall' },
                      { id: 'line_5', label: '5-Block Line' },
                      { id: 'stairs_4', label: '4-Step Staircase' },
                      { id: 'arch_bridge', label: '5-Block Arch Bridge' },
                      { id: 'watchtower_shell', label: '3×3×4 Watchtower' },
                      { id: 'cottage_hut', label: '5×4×5 Cabin Shell' },
                    ] as { id: BuildingGadgetMode; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSetBuildingGadgetMode(m.id)}
                      className={`py-1.5 px-2 text-xs font-semibold border cursor-pointer ${
                        currentBuildingMode === m.id
                          ? 'border-[#10b981] bg-[#10b981]/20 text-white'
                          : 'border-[#2b3340] bg-[#161c27] text-[#94a3b8]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Mining Pickaxe & Laser Hardware Tier Upgrades (Strictly Craft-Only in Survival!) */}
            <div className="space-y-2">
              <h3 className="font-display text-xs sm:text-sm font-bold text-[#a855f7]">
                FTB Pickaxe &amp; Mining Bore Progression (Craft-Only)
              </h3>
              <p className="text-[11px] text-[#94a3b8]">
                All tools, pickaxes, and 3×3 Bore Lasers must be crafted from gathered ores and ingots.
              </p>
              <div className="space-y-2">
                {PICKAXE_TIERS.map((p) => {
                  const active = character.pickaxeTier === p.tier;
                  const canCraftWithResources =
                    isCreative ||
                    (p.craftInputs &&
                      p.craftInputs.length > 0 &&
                      p.craftInputs.every((inp) => getCombinedCount(inp.itemId) >= inp.qty));
                  return (
                    <div
                      key={p.tier}
                      className={`ftb-bevel-box p-3 flex flex-wrap items-center justify-between gap-3 text-xs ${
                        active ? 'border-[#10b981] bg-[#10b981]/10' : 'border-[#2a3447]'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-10 h-10 ftb-slot flex items-center justify-center shrink-0">
                          <FtbGearArtwork visual={{ category: 'pickaxe', tier: p.tier }} size={30} />
                        </div>
                        <div className="space-y-1.5 min-w-0">
                          <div className="font-bold text-white flex flex-wrap items-center gap-2">
                            <span>{p.name}</span>
                            <span className="text-[10px] font-mono text-[#38bdf8] tabular-nums">
                              Harvest Power {p.harvestPower} · {p.speedMultiplier}× Speed
                            </span>
                            {p.supports3x3Bore && (
                              <span className="text-[10px] font-mono text-[#f59e0b]">
                                · 3×3 Bore Capable
                              </span>
                            )}
                          </div>
                          <div className="text-[#8d9cb0]">{p.description}</div>
                          {p.craftInputs && p.craftInputs.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              <span className="text-[10px] font-mono text-[#94a3b8]">Craft Recipe:</span>
                              {p.craftInputs.map((inp) => (
                                <RecipeIngredientBadge
                                  key={inp.itemId}
                                  itemId={inp.itemId}
                                  requiredQty={inp.qty}
                                  ownedQty={getCombinedCount(inp.itemId)}
                                  isCreative={isCreative}
                                  compact
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {active ? (
                        <span className="font-mono text-[#10b981] font-semibold shrink-0">
                          Equipped
                        </span>
                      ) : (
                        <div className="flex items-center gap-2 shrink-0">
                          {p.craftInputs && p.craftInputs.length > 0 ? (
                            <button
                              type="button"
                              disabled={!canCraftWithResources}
                              onClick={() => onCraftPickaxe(p.tier)}
                              className="min-h-[38px] bg-[#10b981] hover:bg-[#34d399] disabled:opacity-35 px-3 py-1.5 font-semibold text-[#06130e] cursor-pointer whitespace-nowrap"
                            >
                              Craft Tool
                            </button>
                          ) : (
                            <span className="text-[11px] font-mono text-[#94a3b8]">Starter Tool</span>
                          )}
                          {isCreative && (
                            <button
                              type="button"
                              onClick={() => onBuyPickaxe(p.tier)}
                              className="min-h-[38px] bg-[#22d3ee] px-3 py-1.5 font-semibold text-[#061317] cursor-pointer whitespace-nowrap"
                            >
                              Equip Free
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Floating Recipe & Crafting Machine Progress Overlay on Item Hover */}
      <ItemHoverRecipeOverlay
        itemId={hoveredItem?.id || null}
        anchorRect={hoveredItem?.rect || null}
        character={character}
        storageInventory={storageInventory}
        machines={world.machines}
        isCreative={isCreative}
      />
    </div>
  );
};
