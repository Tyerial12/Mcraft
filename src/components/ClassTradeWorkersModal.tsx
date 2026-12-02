import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  Briefcase,
  Check,
  Coins,
  Cpu,
  Flame,
  Gem,
  Hammer,
  Heart,
  Landmark,
  Lock,
  MapPin,
  Pause,
  Pickaxe,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Skull,
  Sparkles,
  Sprout,
  Trash2,
  Trees,
  Users,
  Utensils,
  Wand2,
  X,
} from 'lucide-react';
import {
  createDefaultJobContracts,
  createDefaultTownCommissions,
  createInitialJobProgress,
  DIRE_TRADER_DEALS,
  getGuildRankInfo,
  getJobXpRequired,
  GUARD_TIER_SPECS,
  ITEMS,
  JOBS_REBORN_SPECS,
  MACHINE_SPECS,
  MAX_AUTO_COOKERS_PER_PLAYER,
  MAX_HIRED_GUARDS,
  normalizeToFtbJobId,
  PLAYER_CLASSES,
  TOWN_SHRINE_SPECS,
} from '../data/catalog';
import {
  countCookedMealsInPool,
} from '../data/minecraftModData';
import { isStarterCoinMachine } from '../data/ftbModpacksData';
import { MACHINE_MARKET } from '../data/rpgFtbData';
import { normalizeMachineKind } from '../engine/powerGrid';
import type {
  CharacterAppearance,
  GuardPatrolStance,
  GuardTierId,
  HiredGuard,
  JobBoardContract,
  JobRoleId,
  JobRoleProgress,
  LandClaim12x12,
  MachineKind,
  PlacedMachine,
  PlayerClassId,
  RemotePlayer,
  ResourceItemId,
  TownCommissionOrder,
  TownShrineId,
  TradeOffer,
} from '../types/game';

export type ClassWorkersTradeTab = 'class' | 'guards' | 'trade';

const SKIN_PRESETS = ['#f4cbb2', '#e0ac8b', '#c68863', '#8d583a', '#593622', '#fcd9b6'];
const HAIR_PRESETS = ['#1e293b', '#451a03', '#92400e', '#d97706', '#e2e8f0', '#7c2d12'];
const SHIRT_PRESETS = ['#0284c7', '#d97706', '#059669', '#dc2626', '#7c3aed', '#334155', '#0d9488'];
const PANTS_PRESETS = ['#1e293b', '#312e81', '#3f3f46', '#422006', '#0f172a', '#374151'];
const ACCENT_PRESETS = ['#22d3ee', '#10b981', '#f59e0b', '#a855f7', '#f43f5e', '#facc15'];

interface ClassTradeWorkersModalProps {
  initialTab?: ClassWorkersTradeTab;
  characterName: string;
  appearance: CharacterAppearance;
  playerClass: PlayerClassId;
  secondaryClass?: PlayerClassId | null;
  classLocked?: boolean;
  isCreative?: boolean;
  hiredGuards?: HiredGuard[];
  credits: number;
  playerHunger: number;
  playerMaxHunger: number;
  playerSaturation: number;
  playerHealth: number;
  playerMaxHealth: number;
  inventory: Partial<Record<ResourceItemId, number>>;
  sharedStorage: Partial<Record<ResourceItemId, number>>;
  tradeOffers: TradeOffer[];
  onlinePlayers: RemotePlayer[];
  localUid: string;
  onUpdateCharacterCustomization: (name: string, appearance: CharacterAppearance) => void;
  onSelectClass: (classId: PlayerClassId) => void;
  onHireGuard?: (tier: GuardTierId) => void;
  onChangeGuardStance?: (guardId: string, stance: GuardPatrolStance) => void;
  onToggleGuardActive?: (guardId: string) => void;
  onHealGuard?: (guardId: string) => void;
  onDismissGuard?: (guardId: string) => void;
  onEatRation: () => void;
  onQuickCookRation: () => void;
  onQuickCookMeal?: (
    mealId: 'bread' | 'baked_potato' | 'cooked_pork' | 'cooked_beef' | 'cooked_ration'
  ) => void;
  onDepositMealsToStorage?: () => void;
  standingClaim?: LandClaim12x12 | null;
  standingClaimCanAssignGuards?: boolean;
  assignableMachinesInStandingClaim?: PlacedMachine[];
  onAssignGuardMachine?: (guardId: string | 'all', machineId: string | null) => void;
  mapType?: 'standard' | 'skyblock' | 'oneblock' | 'lobby';
  placedAutoCookersCount?: number;
  onExecuteTraderDeal: (dealId: string) => void;
  onCreateTradeOffer: (
    offerItemId: ResourceItemId | 'credits',
    offerQty: number,
    requestItemId: ResourceItemId | 'credits',
    requestQty: number
  ) => void;
  onAcceptTradeOffer: (offerId: string) => void;
  onCancelTradeOffer: (offerId: string) => void;
  onSellItem?: (itemId: ResourceItemId, qty: number, source?: 'backpack' | 'vault' | 'both') => void;
  onBuyMachineWithCoins?: (kind: MachineKind) => void;
  onCraftMachineWithResources?: (kind: MachineKind) => void;
  inSafeTown?: boolean;
  safeTownName?: string;
  onSanctuaryRest?: () => void;
  onOpenTownWorkbench?: () => void;
  onOpenSupplyShop?: () => void;
  onWarpToSafeTown?: () => void;
  onOpenRpgSkills?: () => void;
  skillPoints?: number;
  activeJobs?: JobRoleId[];
  jobProgress?: Partial<Record<JobRoleId, JobRoleProgress>>;
  activeJobContracts?: JobBoardContract[];
  guildRankXp?: number;
  townBankCoins?: number;
  townBankLastDividendDay?: number;
  currentMinecraftDay?: number;
  townCommissions?: TownCommissionOrder[];
  activeBuffs?: unknown[];
  onToggleJob?: (jobId: JobRoleId) => void;
  onClaimJobContract?: (contractId: string) => void;
  onRefreshJobContracts?: () => void;
  onFulfillTownCommission?: (commissionId: string) => void;
  onRefreshTownCommissions?: () => void;
  onActivateTownShrine?: (shrineId: TownShrineId) => void;
  onTownBankDeposit?: (amount: number) => void;
  onTownBankWithdraw?: (amount: number) => void;
  onClaimTownBankDividend?: () => void;
  onPublicFoundrySmelt?: () => void;
  onClose: () => void;
}

type SellCategoryFilter = 'all' | 'refined' | 'ores' | 'crops_drops' | 'raw_blocks';
type SellSourceFilter = 'both' | 'backpack' | 'vault';

const RAW_SURPLUS_BLOCK_IDS: ResourceItemId[] = [
  'dirt',
  'grass',
  'cobblestone',
  'stone',
  'sand',
  'gravel',
  'dust',
];

function classifySellCategory(itemId: ResourceItemId): Exclude<SellCategoryFilter, 'all'> {
  if (
    itemId.includes('_ingot') ||
    itemId.includes('crushed_') ||
    itemId.includes('processor') ||
    itemId.includes('alloy') ||
    itemId.includes('plank') ||
    itemId.includes('elixir_') ||
    itemId === 'steel_plate' ||
    itemId === 'glass' ||
    itemId === 'brick' ||
    itemId === 'torch' ||
    itemId === 'firewood_bundle' ||
    itemId === 'sawdust'
  ) {
    return 'refined';
  }
  if (
    itemId.includes('_ore') ||
    itemId === 'coal' ||
    itemId === 'diamond' ||
    itemId === 'aether_crystal' ||
    itemId === 'mana_crystal' ||
    itemId === 'twilight_crystal' ||
    itemId === 'arcane_rune' ||
    itemId === 'monster_essence' ||
    itemId === 'soul_core'
  ) {
    return 'ores';
  }
  if (
    itemId === 'cooked_ration' ||
    itemId === 'bread' ||
    itemId === 'wheat' ||
    itemId === 'wheat_seeds' ||
    itemId === 'carrot' ||
    itemId === 'potato' ||
    itemId === 'baked_potato' ||
    itemId === 'raw_beef' ||
    itemId === 'cooked_beef' ||
    itemId === 'raw_pork' ||
    itemId === 'cooked_pork' ||
    itemId === 'apple' ||
    itemId === 'wool' ||
    itemId === 'leather' ||
    itemId === 'mystic_herb' ||
    itemId === 'leaves' ||
    itemId === 'oak_sapling'
  ) {
    return 'crops_drops';
  }
  return 'raw_blocks';
}

const TRADEABLE_ITEMS: (ResourceItemId | 'credits')[] = [
  'cooked_ration',
  'wood_log',
  'firewood_bundle',
  'cobblestone',
  'stone',
  'coal',
  'iron_ore',
  'iron_ingot',
  'copper_ingot',
  'gold_ingot',
  'diamond',
  'aether_crystal',
  'chest',
  'lever',
  'claim_beacon',
  'credits',
];

export const ClassTradeWorkersModal: React.FC<ClassTradeWorkersModalProps> = ({
  initialTab = 'class',
  characterName,
  appearance,
  playerClass,
  secondaryClass = null,
  isCreative = false,
  hiredGuards = [],
  credits,
  playerHunger,
  playerMaxHunger,
  playerSaturation,
  playerHealth,
  playerMaxHealth,
  inventory,
  sharedStorage,
  tradeOffers,
  onlinePlayers,
  localUid,
  onUpdateCharacterCustomization,
  onHireGuard,
  onChangeGuardStance,
  onToggleGuardActive,
  onHealGuard,
  onDismissGuard,
  onEatRation,
  onQuickCookRation,
  onQuickCookMeal,
  standingClaim = null,
  standingClaimCanAssignGuards = false,
  assignableMachinesInStandingClaim = [],
  onAssignGuardMachine,
  mapType = 'standard',
  placedAutoCookersCount = 0,
  onExecuteTraderDeal,
  onCreateTradeOffer,
  onAcceptTradeOffer,
  onCancelTradeOffer,
  onSellItem,
  onBuyMachineWithCoins,
  onCraftMachineWithResources,
  inSafeTown = false,
  safeTownName = 'Orenvale Haven (Spawn Town)',
  onSanctuaryRest,
  onOpenTownWorkbench,
  onOpenSupplyShop,
  onWarpToSafeTown,
  onOpenRpgSkills,
  skillPoints = 0,
  activeJobs,
  jobProgress,
  activeJobContracts,
  guildRankXp = 0,
  townBankCoins = 0,
  townBankLastDividendDay = 0,
  currentMinecraftDay = 1,
  townCommissions,
  onToggleJob,
  onClaimJobContract,
  onRefreshJobContracts,
  onFulfillTownCommission,
  onRefreshTownCommissions,
  onActivateTownShrine,
  onTownBankDeposit,
  onTownBankWithdraw,
  onClaimTownBankDividend,
  onPublicFoundrySmelt,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<ClassWorkersTradeTab>(initialTab);
  const [nameDraft, setNameDraft] = useState<string>(characterName);
  const [sellCategory, setSellCategory] = useState<SellCategoryFilter>('all');
  const [sellSource, setSellSource] = useState<SellSourceFilter>('both');
  const [sellSearch, setSellSearch] = useState<string>('');
  const [townMachineFilter, setTownMachineFilter] = useState<string>('all');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const [appDraft, setAppDraft] = useState<CharacterAppearance>({ ...appearance });
  const [offerItemId, setOfferItemId] = useState<ResourceItemId | 'credits'>('wood_log');
  const [offerQty, setOfferQty] = useState<number>(10);
  const [requestItemId, setRequestItemId] = useState<ResourceItemId | 'credits'>('bread');
  const [requestQty, setRequestQty] = useState<number>(4);
  const [townMachineSearch, setTownMachineSearch] = useState<string>('');

  const normalizedPrimaryJob = normalizeToFtbJobId(playerClass);
  const normalizedSecondaryJob = secondaryClass ? normalizeToFtbJobId(secondaryClass) : null;
  const effectiveActiveJobs: JobRoleId[] =
    Array.isArray(activeJobs) && activeJobs.length > 0
      ? Array.from(new Set(activeJobs.map((j) => normalizeToFtbJobId(j))))
      : [
          normalizedPrimaryJob,
          ...(normalizedSecondaryJob && normalizedSecondaryJob !== normalizedPrimaryJob
            ? [normalizedSecondaryJob]
            : []),
        ];
  const effectiveJobProgress = jobProgress || createInitialJobProgress();
  const effectiveJobContracts = activeJobContracts || createDefaultJobContracts(effectiveActiveJobs);
  const effectiveTownCommissions = townCommissions || createDefaultTownCommissions(currentMinecraftDay);
  const guildInfo = getGuildRankInfo(guildRankXp);
  const hasCrafterJob = effectiveActiveJobs.includes('crafter');
  const crafterLevel = effectiveJobProgress.crafter?.level || 1;
  const hasFarmerJob = effectiveActiveJobs.includes('farmer');

  const getItemCount = (id: ResourceItemId): number =>
    (inventory[id] || 0) + (sharedStorage[id] || 0);

  const getSellSourceCount = (id: ResourceItemId): number => {
    if (sellSource === 'backpack') return inventory[id] || 0;
    if (sellSource === 'vault') return sharedStorage[id] || 0;
    return (inventory[id] || 0) + (sharedStorage[id] || 0);
  };

  // Compute balanced unit sell price including Safe Zone Town Merchant (+10%) bonus
  const getBalancedUnitSellPrice = (itemId: ResourceItemId): number => {
    const base = ITEMS[itemId]?.sellPrice || 0;
    if (base <= 0) return 0;
    const townMult = inSafeTown ? 1.1 : 1.0;
    return Math.max(1, Math.round(base * townMult));
  };

  const totalCookedMeals = countCookedMealsInPool(inventory, sharedStorage);
  const storageMealsTotal = countCookedMealsInPool(sharedStorage);
  const backpackMealsTotal = countCookedMealsInPool(inventory);
  const hasFuelForKitchen = getItemCount('firewood_bundle') >= 1 || getItemCount('coal') >= 1;
  const canQuickCookBread = isCreative || getItemCount('wheat') >= 3;
  const canQuickCookPotato = isCreative || (getItemCount('potato') >= 2 && hasFuelForKitchen);
  const canQuickCookPork = isCreative || (getItemCount('raw_pork') >= 2 && hasFuelForKitchen);
  const canQuickCookSteak = isCreative || (getItemCount('raw_beef') >= 2 && hasFuelForKitchen);
  const canQuickCookRation =
    isCreative || (getItemCount('leaves') >= 4 && getItemCount('firewood_bundle') >= 1);
  const activeClassSpec =
    PLAYER_CLASSES.find((c) => c.id === (effectiveActiveJobs[0] || normalizedPrimaryJob)) ||
    PLAYER_CLASSES[5];
  const secondaryClassSpec =
    effectiveActiveJobs[1]
      ? PLAYER_CLASSES.find((c) => c.id === effectiveActiveJobs[1]) || null
      : null;

  const renderClassIcon = (id: PlayerClassId) => {
    const norm = normalizeToFtbJobId(id);
    switch (norm) {
      case 'farmer':
        return <Sprout className="w-4 h-4" />;
      case 'woodcutter':
        return <Trees className="w-4 h-4" />;
      case 'crafter':
        return <Cpu className="w-4 h-4" />;
      case 'miner':
        return <Pickaxe className="w-4 h-4" />;
      case 'hunter':
        return <Skull className="w-4 h-4" />;
      case 'builder':
        return <Hammer className="w-4 h-4" />;
    }
  };

  const hungerDrumsticks = Math.round((playerHunger / Math.max(1, playerMaxHunger)) * 10);
  const isClasslessMap = mapType === 'skyblock' || mapType === 'oneblock';
  const showNonFtbClasses = false;

  return (
    <div
      className="mobile-sheet-backdrop"
      onClick={onClose}
    >
      <div
        className="mobile-sheet-panel sm:max-w-4xl ftb-panel flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-sheet-handle" aria-hidden="true" />
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#171b22] bg-[#1e232c] px-3.5 sm:px-5 py-2.5 sm:py-3.5 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-lg font-bold text-[#f3f5f8] truncate">
              <span className="sm:hidden">Guards · Character · Trade</span>
              <span className="hidden sm:inline">
                Base Guard Barracks (Coins) · Character Skin · Starter Depot &amp; Barter
              </span>
            </h2>
            <p className="hidden sm:block text-xs text-[#94a3b8]">
              Hire armored Base Guards &amp; Tier 1 Starter Machines with Coins. Craft all Tier 2–4 FTB tech &amp; gear!
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] ftb-slot flex items-center justify-center text-[#a3b0c2] hover:text-[#f3f5f8] cursor-pointer shrink-0"
            >
              <X className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        {/* Top Telemetry Bar: Guild Rank + Coins + Food Rations + Hunger Status */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-[#323b49] bg-[#12161d] px-3.5 sm:px-5 py-2 text-[11px] sm:text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
            {showNonFtbClasses && (
              <>
                {effectiveActiveJobs.map((jobId) => {
                  const spec = JOBS_REBORN_SPECS.find((j) => j.id === jobId);
                  if (!spec) return null;
                  const jLv = effectiveJobProgress[jobId]?.level || 1;
                  return (
                    <span
                      key={jobId}
                      className="inline-flex items-center gap-1 font-semibold"
                      style={{ color: spec.accentColor }}
                    >
                      {renderClassIcon(spec.id)}
                      {spec.name} Lv.{jLv}
                    </span>
                  );
                })}
                <span className="text-[#475569]" aria-hidden="true">·</span>
              </>
            )}
            <span className="inline-flex items-center gap-1 font-mono text-[#e9d5ff]">
              <Award className="w-3.5 h-3.5 text-[#c084fc]" />
              {guildInfo.current.title}
            </span>
            <span className="text-[#475569]" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-mono text-[#fbbf24]">
              <Coins className="w-3.5 h-3.5" />
              {credits.toLocaleString()}c
            </span>
            <span className="hidden sm:inline text-[#475569]" aria-hidden="true">·</span>
            <span className="hidden sm:inline-flex items-center gap-1 font-mono text-[#34d399]">
              <Utensils className="w-3.5 h-3.5" />
              {totalCookedMeals} Meals
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
            <span className="font-mono text-[11px] text-[#cbd5e1] tabular-nums">
              Food {Math.round(playerHunger)}/{playerMaxHunger}
              <span className="hidden sm:inline"> ({hungerDrumsticks}/10) · Sat {Math.round(playerSaturation)}%</span>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onEatRation}
                disabled={!isCreative && (totalCookedMeals <= 0 || (playerHunger >= playerMaxHunger && playerHealth >= playerMaxHealth))}
                title="Eat your best available cooked meal (Hotkey R)"
                className="min-h-[38px] sm:min-h-[32px] rounded-lg inline-flex items-center gap-1 bg-[#10b981] disabled:opacity-40 px-3 py-1 text-xs font-semibold text-[#08130e] hover:bg-[#34d399] cursor-pointer whitespace-nowrap"
              >
                <Utensils className="w-3.5 h-3.5" />
                Eat ({totalCookedMeals})
              </button>
              <button
                type="button"
                onClick={() =>
                  onQuickCookMeal
                    ? canQuickCookBread
                      ? onQuickCookMeal('bread')
                      : onQuickCookMeal('cooked_ration')
                    : onQuickCookRation()
                }
                disabled={!canQuickCookBread && !canQuickCookRation}
                className="min-h-[38px] sm:min-h-[32px] rounded-lg inline-flex items-center gap-1 border border-[#f59e0b]/70 bg-[#f59e0b]/15 disabled:opacity-40 px-3 py-1 text-xs font-semibold text-[#fcd34d] hover:bg-[#f59e0b]/25 cursor-pointer whitespace-nowrap"
              >
                <Flame className="w-3.5 h-3.5" />
                {canQuickCookBread ? 'Bake' : 'Forage'}
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Tabs (3 Clean FTB Tabs: Base Guards · Town Trade & Starters · Character Skin) */}
        <div className="grid grid-cols-3 sm:flex overflow-x-auto no-scrollbar border-b-2 border-[#171b22] bg-[#191d24] px-1.5 sm:px-5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('guards')}
            className={`min-h-[46px] inline-flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 text-xs font-semibold border-b-2 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'guards'
                ? 'border-[#fbbf24] text-[#fde68a] bg-[#2a2518]'
                : 'border-transparent text-[#8d9cb0] hover:text-[#f3f5f8]'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span className="sm:hidden">Guards ({hiredGuards.length})</span>
            <span className="hidden sm:inline">1. Base Guards · Coins ({hiredGuards.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('trade')}
            className={`min-h-[46px] inline-flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 text-xs font-semibold border-b-2 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'trade'
                ? 'border-[#38bdf8] text-[#7dd3fc] bg-[#172530]'
                : 'border-transparent text-[#8d9cb0] hover:text-[#f3f5f8]'
            }`}
          >
            <Landmark className="w-4 h-4 shrink-0" />
            <span className="sm:hidden">Starters &amp; Trade</span>
            <span className="hidden sm:inline">2. Starter Coin Depot · Sell Resources · Barter</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('class')}
            className={`min-h-[46px] inline-flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 text-xs font-semibold border-b-2 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'class'
                ? 'border-[#10b981] text-[#34d399] bg-[#142921]'
                : 'border-transparent text-[#8d9cb0] hover:text-[#f3f5f8]'
            }`}
          >
            <Briefcase className="w-4 h-4 shrink-0" />
            <span className="sm:hidden">Character</span>
            <span className="hidden sm:inline">3. Character Skin</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3 sm:p-5">
          {activeTab === 'class' && (
            <div className="space-y-5">
              {/* Live In-Game Character Appearance & Name Customizer */}
              <div className="border border-[#323b49] bg-[#171c24] p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {/* Voxel Avatar Preview */}
                    <div className="w-14 h-16 border border-white/20 bg-[#0b0f17] flex flex-col items-center justify-center p-1 shrink-0">
                      <div
                        className="w-5 h-1.5"
                        style={{ backgroundColor: appDraft.hairColor }}
                      />
                      <div
                        className="w-5 h-4 flex items-center justify-center"
                        style={{ backgroundColor: appDraft.skinColor }}
                      >
                        <div
                          className="w-3.5 h-1"
                          style={{ backgroundColor: appDraft.accentColor }}
                        />
                      </div>
                      <div
                        className="w-7 h-4"
                        style={{ backgroundColor: appDraft.shirtColor }}
                      />
                      <div
                        className="w-5 h-3"
                        style={{ backgroundColor: appDraft.pantsColor }}
                      />
                    </div>
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#f3f5f8]">
                        Customize Your 3D Voxel Character
                      </h3>
                      <p className="text-xs text-[#8d9cb0]">
                        Update your display name, skin, hair, tunic, trousers, and visor colors in real time.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateCharacterCustomization(
                        nameDraft.trim() || characterName,
                        appDraft
                      )
                    }
                    className="bg-[#10b981] hover:bg-[#34d399] px-3.5 py-2 text-xs font-bold text-[#08130e] cursor-pointer"
                  >
                    Save Character Appearance
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs pt-2 border-t border-[#262e3c]">
                  <div>
                    <label className="block text-[#cbd5e1] font-medium mb-1">Display Name</label>
                    <input
                      type="text"
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      maxLength={28}
                      className="w-full border border-[#323b49] bg-[#0f131a] px-2.5 py-1.5 text-white focus:outline-none focus:border-[#22d3ee]"
                    />
                  </div>

                  <div>
                    <span className="block text-[#cbd5e1] font-medium mb-1">Skin Tone</span>
                    <div className="flex flex-wrap gap-1.5">
                      {SKIN_PRESETS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAppDraft({ ...appDraft, skinColor: c })}
                          className={`w-6 h-6 border-2 cursor-pointer ${
                            appDraft.skinColor === c ? 'border-white scale-110' : 'border-black/40'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-[#cbd5e1] font-medium mb-1">Hair Color</span>
                    <div className="flex flex-wrap gap-1.5">
                      {HAIR_PRESETS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAppDraft({ ...appDraft, hairColor: c })}
                          className={`w-6 h-6 border-2 cursor-pointer ${
                            appDraft.hairColor === c ? 'border-white scale-110' : 'border-black/40'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-[#cbd5e1] font-medium mb-1">Tunic / Jumpsuit</span>
                    <div className="flex flex-wrap gap-1.5">
                      {SHIRT_PRESETS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAppDraft({ ...appDraft, shirtColor: c })}
                          className={`w-6 h-6 border-2 cursor-pointer ${
                            appDraft.shirtColor === c ? 'border-white scale-110' : 'border-black/40'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-[#cbd5e1] font-medium mb-1">Trousers Color</span>
                    <div className="flex flex-wrap gap-1.5">
                      {PANTS_PRESETS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAppDraft({ ...appDraft, pantsColor: c })}
                          className={`w-6 h-6 border-2 cursor-pointer ${
                            appDraft.pantsColor === c ? 'border-white scale-110' : 'border-black/40'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-[#cbd5e1] font-medium mb-1">Visor &amp; Accent</span>
                    <div className="flex flex-wrap gap-1.5">
                      {ACCENT_PRESETS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAppDraft({ ...appDraft, accentColor: c })}
                          className={`w-6 h-6 border-2 cursor-pointer ${
                            appDraft.accentColor === c ? 'border-white scale-110' : 'border-black/40'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {showNonFtbClasses && (
                <>
              {/* Unified FTB Minecraft Jobs Reborn Overview & Active Contracts */}
              <div className="border border-[#10b981]/45 bg-[#10b981]/10 p-3.5 text-xs text-[#d1fae5] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong>FTB Minecraft Jobs Reborn ({effectiveActiveJobs.length}/{JOBS_REBORN_SPECS.length} Active Professions):</strong>{' '}
                  No class lock — enroll in any or all <strong>{JOBS_REBORN_SPECS.length} FTB Jobs</strong> at once! Every matching action you perform pays instant <strong>Vault Coins + Job XP</strong> (scaling +15% per Job Level) and unlocks passive milestone perks at Lv. 2–4.
                </div>
                <span className="inline-flex items-center gap-1 border border-[#10b981]/60 bg-[#10141b] px-2.5 py-1 font-mono text-[10px] font-bold text-[#34d399] shrink-0">
                  <Briefcase className="w-3 h-3" />
                  SWITCH ANYTIME (/jobs)
                </span>
              </div>

              {/* Town Job Board Contracts for Active FTB Jobs */}
              <div className="border border-[#323b49] bg-[#141922] p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-display text-sm font-bold text-[#f3f5f8] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#fbbf24]" />
                      Town Job Board Contracts (Bonus Coin, Job XP &amp; Guild Rank Payouts)
                    </div>
                    <p className="text-xs text-[#8d9cb0]">
                      Perform actions matching your active FTB Jobs to complete contracts and claim bonus payouts.
                    </p>
                  </div>
                  {onRefreshJobContracts && (
                    <button
                      type="button"
                      onClick={onRefreshJobContracts}
                      className="inline-flex items-center gap-1 border border-[#38bdf8]/60 bg-[#38bdf8]/15 hover:bg-[#38bdf8]/25 px-2.5 py-1 text-xs font-bold text-[#7dd3fc] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Post New Job Contracts
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {effectiveJobContracts.map((contract) => {
                    const spec = JOBS_REBORN_SPECS.find((j) => j.id === contract.jobId);
                    const pct = Math.min(
                      100,
                      Math.round((contract.currentCount / Math.max(1, contract.targetCount)) * 100)
                    );
                    const done = contract.currentCount >= contract.targetCount;
                    return (
                      <div
                        key={contract.id}
                        className={`border p-3 flex flex-col justify-between gap-2 text-xs ${
                          contract.claimed
                            ? 'border-[#262e3c] bg-[#0f131a] opacity-65'
                            : done
                            ? 'border-[#10b981] bg-[#10b981]/12'
                            : 'border-[#323b49] bg-[#171c24]'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <span
                              className="font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 border"
                              style={{
                                borderColor: spec?.accentColor || '#38bdf8',
                                color: spec?.accentColor || '#38bdf8',
                              }}
                            >
                              {spec?.name || contract.jobId}
                            </span>
                            <span className="font-mono text-[11px] font-bold text-[#fbbf24]">
                              +{contract.rewardCoins}c · +{contract.rewardJobXp} Job XP
                            </span>
                          </div>
                          <div className="font-display font-bold text-[#f3f5f8]">{contract.title}</div>
                          <p className="text-[11px] text-[#94a3b8]">{contract.description}</p>
                          <div className="space-y-1 pt-1">
                            <div className="flex justify-between font-mono text-[10px] text-[#cbd5e1]">
                              <span>Progress</span>
                              <span>
                                {contract.currentCount}/{contract.targetCount} ({pct}%)
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-[#0b0f17] border border-[#262e3c]">
                              <div
                                className="h-full bg-[#10b981] transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!done || contract.claimed || !onClaimJobContract}
                          onClick={() => onClaimJobContract?.(contract.id)}
                          className={`w-full py-1.5 text-xs font-bold cursor-pointer ${
                            contract.claimed
                              ? 'border border-[#262e3c] bg-[#10141b] text-[#64748b]'
                              : done
                              ? 'bg-[#10b981] hover:bg-[#34d399] text-[#08130e]'
                              : 'border border-[#323b49] bg-[#10141b] text-[#8d9cb0] opacity-60'
                          }`}
                        >
                          {contract.claimed
                            ? 'Contract Claimed'
                            : done
                            ? `Claim +${contract.rewardCoins}c & +${contract.rewardJobXp} XP`
                            : `In Progress (${contract.currentCount}/${contract.targetCount})`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 6 FTB Minecraft Jobs Reborn Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {JOBS_REBORN_SPECS.map((cls) => {
                  const isEmployed = effectiveActiveJobs.includes(cls.id);
                  const prog = effectiveJobProgress[cls.id] || {
                    level: 1,
                    xp: 0,
                    totalActions: 0,
                  };
                  const reqXp = getJobXpRequired(prog.level);
                  const xpPct = Math.min(100, Math.round((prog.xp / Math.max(1, reqXp)) * 100));
                  const scaledCoin = Math.max(
                    1,
                    Math.round(cls.coinPerAction * (1 + (prog.level - 1) * 0.15))
                  );
                  const canJoin = true;

                  return (
                    <div
                      key={cls.id}
                      className={`border p-4 flex flex-col justify-between transition-colors ${
                        isEmployed
                          ? 'border-[#10b981] bg-[#10b981]/12'
                          : 'border-[#323b49] bg-[#171c24]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="p-2 border"
                              style={{
                                borderColor: cls.accentColor,
                                color: cls.accentColor,
                                backgroundColor: `${cls.accentColor}1a`,
                              }}
                            >
                              {renderClassIcon(cls.id)}
                            </span>
                            <div>
                              <h3 className="font-display text-base font-bold text-[#f3f5f8]">
                                {cls.name} · Lv. {prog.level}
                              </h3>
                              <p
                                className="text-xs font-medium"
                                style={{ color: cls.accentColor }}
                              >
                                {cls.tagline}
                              </p>
                            </div>
                          </div>
                          {isEmployed && (
                            <span className="inline-flex items-center gap-1 bg-[#10b981] px-2.5 py-1 text-[10px] font-mono font-bold text-[#08130e]">
                              <Check className="w-3 h-3" />
                              ACTIVE JOB
                            </span>
                          )}
                        </div>

                        {/* Live Pay Rate & Job XP Bar */}
                        <div className="mt-3 border border-[#262e3c] bg-[#10141b] p-2.5 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between font-mono text-[11px]">
                            <span className="text-[#fbbf24] font-bold">
                              Pay: +{scaledCoin}c &amp; +{cls.xpPerAction} XP ({cls.paySummary})
                            </span>
                            <span className="text-[#94a3b8]">
                              Actions: {prog.totalActions}
                            </span>
                          </div>
                          <div className="flex justify-between font-mono text-[10px] text-[#cbd5e1]">
                            <span>
                              Job XP: {prog.xp} / {reqXp}
                            </span>
                            <span>{xpPct}% to Lv.{prog.level + 1}</span>
                          </div>
                          <div className="w-full h-2 bg-[#0b0f17] border border-[#262e3c]">
                            <div
                              className="h-full transition-all"
                              style={{
                                width: `${xpPct}%`,
                                backgroundColor: cls.accentColor,
                              }}
                            />
                          </div>
                        </div>

                        <div className="mt-3 space-y-2 border-t border-[#262e3c] pt-3">
                          <div>
                            <div className="font-mono text-[10px] font-bold text-[#34d399] mb-1">
                              Active Job Perks &amp; Level Milestones:
                            </div>
                            <ul className="space-y-1">
                              {cls.bonuses.map((bonus, i) => (
                                <li
                                  key={i}
                                  className={`flex items-start gap-2 text-xs ${
                                    isEmployed ? 'text-[#f3f5f8] font-medium' : 'text-[#94a3b8]'
                                  }`}
                                >
                                  <span
                                    className="mt-1.5 w-1.5 h-1.5 shrink-0"
                                    style={{ backgroundColor: cls.accentColor }}
                                  />
                                  <span>{bonus}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#262e3c] space-y-2">
                        {cls.id === 'crafter' && isEmployed && (
                          <button
                            type="button"
                            onClick={() => setActiveTab('guards')}
                            className="w-full min-h-[44px] py-2 px-3 rounded-lg inline-flex items-center justify-center gap-1.5 bg-[#a855f7] hover:bg-[#c084fc] text-xs font-bold text-[#0b0614] cursor-pointer"
                          >
                            <ShieldCheck className="w-4 h-4" />
                            Command Base Guards ({hiredGuards.length})
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={!canJoin || !onToggleJob}
                          onClick={() => onToggleJob?.(cls.id)}
                          className={`w-full min-h-[44px] py-2 px-3 rounded-lg text-center text-xs font-bold border cursor-pointer ${
                            isEmployed
                              ? 'border-[#ef4444]/60 bg-[#ef4444]/15 hover:bg-[#ef4444]/25 text-[#fca5a5]'
                              : canJoin
                              ? 'border-[#38bdf8] bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#08131a]'
                              : 'border-[#323b49] bg-[#10141b] text-[#64748b] opacity-60 cursor-not-allowed'
                          }`}
                        >
                          {isEmployed
                            ? `Leave ${cls.name} Job`
                            : `Join ${cls.name} Job (${effectiveActiveJobs.length}/${JOBS_REBORN_SPECS.length})`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'guards' && (
            <div className="space-y-5">
              {/* Hired Base Guards Overview */}
              <div className="border border-[#323b49] bg-[#171c24] p-4 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-display text-sm font-bold text-[#e9d5ff] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#c084fc]" />
                    Hired Base Guards · FTB Chunks Garrison ({hiredGuards.length}/{MAX_HIRED_GUARDS})
                  </div>
                  <span className="font-mono text-[#fbbf24]">
                    Balanced Economy Pricing (1,800 – 5,000 Coins)
                  </span>
                </div>
                <p className="text-[#9aa8bc] leading-relaxed">
                  Hire heavily armored 3D Base Guards to patrol strictly outside your claimed FTB Chunks border at night, intercepting hostile &amp; Blood Moon mobs before they reach your base. At sunrise they drop off all overnight mob loot, Monster Essence, and coins into your Base Storage, then go on standby outside your claim until nightfall—always fighting back immediately if attacked.
                </p>
              </div>

              {/* 3 Tiered Base Guard Hiring Cards (1,800c / 3,200c / 5,000c) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {GUARD_TIER_SPECS.map((spec) => {
                  const canAfford = isCreative || credits >= spec.hireCost;
                  const atCap = hiredGuards.length >= MAX_HIRED_GUARDS;
                  return (
                    <div
                      key={spec.tier}
                      className="border border-[#323b49] bg-[#141922] p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-display text-sm font-bold"
                            style={{ color: spec.color }}
                          >
                            🛡️ {spec.name}
                          </span>
                          <span className="font-mono text-xs font-bold text-[#fbbf24]">
                            {isCreative ? 'FREE' : `${spec.hireCost.toLocaleString()} Coins`}
                          </span>
                        </div>
                        <div className="mt-1 text-[11px] font-mono text-[#34d399]">
                          {spec.weaponLabel} · {spec.maxHp} HP · {spec.attackDamage} DMG
                        </div>
                        <p className="mt-2 text-xs text-[#9aa8bc] leading-relaxed">
                          {spec.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford || atCap || !onHireGuard}
                        onClick={() => onHireGuard?.(spec.tier)}
                        className="w-full min-h-[44px] py-2 px-3 rounded-lg bg-[#10b981] hover:bg-[#34d399] disabled:opacity-40 text-xs font-bold text-[#08130e] cursor-pointer inline-flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        {atCap
                          ? `Max ${MAX_HIRED_GUARDS} Guards Reached`
                          : `Hire ${spec.shortLabel} (${spec.hireCost.toLocaleString()}c)`}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Active Hired Base Guards Roster */}
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-[#f3f5f8]">
                  Active Base Guard Garrison ({hiredGuards.length}/{MAX_HIRED_GUARDS})
                </div>
                {hiredGuards.length === 0 ? (
                  <div className="rounded-xl border border-[#323b49] bg-[#171c24] p-5 text-center text-xs text-[#8d9cb0]">
                    No Base Guards hired yet. Hire an Iron Vanguard (1,800c), Diamond Sentinel (3,200c), or Draconic Warden (5,000c) above to defend your FTB Chunks and farm mob loot automatically!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {hiredGuards.map((g) => {
                      const tierSpec =
                        GUARD_TIER_SPECS.find((s) => s.tier === g.tier) || GUARD_TIER_SPECS[0];
                      return (
                        <div
                          key={g.id}
                          className="rounded-xl border border-[#323b49] bg-[#171c24] p-3.5 space-y-3 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-display font-bold text-sm text-[#f3f5f8] flex items-center gap-1.5">
                                <span
                                  style={{ backgroundColor: tierSpec.color }}
                                  className="w-2.5 h-2.5 rounded-xs inline-block shrink-0"
                                />
                                <span className="truncate">{g.name}</span>
                              </div>
                              <div className="text-[11px] font-mono text-[#94a3b8] tabular-nums mt-0.5">
                                {tierSpec.name} · {g.kills ?? g.mobsSlain ?? g.totalKills ?? 0} Slain · {g.totalLootHauls ?? (g.kills ?? 0)} Loot · {g.attackDamage} DMG
                              </div>
                            </div>
                            <span
                              className={`font-mono text-[10px] font-bold shrink-0 ${
                                g.active ? 'text-[#34d399]' : 'text-[#94a3b8]'
                              }`}
                            >
                              {g.active ? 'ON DUTY' : 'PAUSED'}
                            </span>
                          </div>

                          {/* HP Bar */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                              <span className="text-[#cbd5e1]">
                                Armor: {Math.round(g.hp)}/{g.maxHp} HP
                              </span>
                              {g.hp < g.maxHp && onHealGuard && (
                                <button
                                  type="button"
                                  onClick={() => onHealGuard(g.id)}
                                  className="min-h-[34px] px-2.5 rounded-lg bg-[#10b981]/15 border border-[#10b981]/50 text-[#34d399] font-semibold cursor-pointer"
                                >
                                  + Heal (1 Meal / 50c)
                                </button>
                              )}
                            </div>
                            <div className="w-full h-2 rounded-full bg-[#0f131a] border border-[#262e3c] overflow-hidden">
                              <div
                                className="h-full bg-[#22c55e] transition-all"
                                style={{
                                  width: `${Math.max(0, Math.min(100, (g.hp / Math.max(1, g.maxHp)) * 100))}%`,
                                }}
                              />
                            </div>
                          </div>

                          {/* Guard Mob Loot Claim Drop-Off Assignment (Daytime Only) */}
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="font-mono text-[#8d9cb0]">Daytime Loot Deposit:</span>
                            {g.assignedMachineId ? (
                              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#10b981]/50 bg-[#10b981]/15 px-2 py-1 font-mono text-[10px] text-[#34d399]">
                                <span>
                                  {g.assignedMachineLabel || 'Claim Machine'}
                                  {g.assignedClaimLabel ? ` · ${g.assignedClaimLabel}` : ''}
                                </span>
                                {onAssignGuardMachine && (
                                  <button
                                    type="button"
                                    onClick={() => onAssignGuardMachine(g.id, null)}
                                    className="text-[#fca5a5] hover:text-white underline cursor-pointer"
                                  >
                                    Clear
                                  </button>
                                )}
                              </span>
                            ) : (
                              <span className="font-mono text-[10px] text-[#34d399]">
                                Claim Hopper / Chest &amp; Base Vault (Auto · Day Only)
                              </span>
                            )}
                            {onAssignGuardMachine &&
                              standingClaim &&
                              standingClaimCanAssignGuards &&
                              assignableMachinesInStandingClaim.length > 0 && (
                                <select
                                  aria-label={`Assign mob loot claim drop-off for ${g.name}`}
                                  value={
                                    assignableMachinesInStandingClaim.some(
                                      (m) => m.id === g.assignedMachineId
                                    )
                                      ? g.assignedMachineId || ''
                                      : ''
                                  }
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    onAssignGuardMachine(g.id, val || null);
                                  }}
                                  className="w-full sm:w-auto min-h-[40px] rounded-lg bg-[#0f131a] border border-[#323b49] px-2.5 py-1 text-xs font-mono text-[#e2e8f0] focus:border-[#10b981] focus:outline-none cursor-pointer"
                                >
                                  <option value="">
                                    Deposit mob loot into claim machine...
                                  </option>
                                  {assignableMachinesInStandingClaim.map((m) => {
                                    const mSpec =
                                      MACHINE_SPECS[normalizeMachineKind(m.kind)];
                                    return (
                                      <option key={m.id} value={m.id}>
                                        {mSpec?.name || m.kind} ({m.x}, {m.z})
                                      </option>
                                    );
                                  })}
                                </select>
                              )}
                          </div>

                          {/* Patrol Stance & Controls (44px Mobile Touch Targets) */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#262e3c]">
                            <div className="grid grid-cols-3 sm:flex items-center gap-1.5 flex-1 min-w-0">
                              {(
                                [
                                  { id: 'patrol_claim', label: 'Patrol' },
                                  { id: 'hold_post', label: 'Hold Post' },
                                  { id: 'follow_owner', label: 'Escort' },
                                ] as { id: GuardPatrolStance; label: string }[]
                              ).map((st) => (
                                <button
                                  key={st.id}
                                  type="button"
                                  onClick={() => onChangeGuardStance?.(g.id, st.id)}
                                  className={`min-h-[40px] px-2.5 py-1 rounded-lg text-[11px] font-mono border cursor-pointer whitespace-nowrap ${
                                    g.stance === st.id
                                      ? 'border-[#c084fc] bg-[#a855f7]/20 text-[#e9d5ff] font-bold'
                                      : 'border-[#323b49] bg-[#10141b] text-[#94a3b8]'
                                  }`}
                                >
                                  {st.label}
                                </button>
                              ))}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => onToggleGuardActive?.(g.id)}
                                className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center border border-[#323b49] bg-[#10141b] text-[#cbd5e1] hover:border-[#38bdf8] cursor-pointer"
                                title={g.active ? 'Pause Guard' : 'Resume Guard'}
                                aria-label={g.active ? 'Pause Guard' : 'Resume Guard'}
                              >
                                {g.active ? (
                                  <Pause className="w-4 h-4" />
                                ) : (
                                  <Play className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDismissGuard?.(g.id)}
                                className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center border border-[#ef4444]/50 bg-[#10141b] text-[#fca5a5] hover:bg-[#ef4444]/20 cursor-pointer"
                                title="Dismiss Guard (50% Coin Refund)"
                                aria-label="Dismiss Guard"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'trade' && (
            <div className="space-y-6">
              {/* Section 0: Safe Zone Town Sanctuary Hub & Services Banner (Overworld only — Skyblock & OneBlock have no towns) */}
              {!isClasslessMap && (
                <div
                  className={`border p-3.5 sm:p-4 ${
                    inSafeTown
                      ? 'border-[#34d399]/60 bg-[#0d231d]/90'
                      : 'border-[#323b49] bg-[#171c24]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider border ${
                            inSafeTown
                              ? 'border-[#34d399] bg-[#10b981]/20 text-[#34d399]'
                              : 'border-[#fbbf24]/60 bg-[#fbbf24]/10 text-[#fbbf24]'
                          }`}
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {inSafeTown
                            ? `${safeTownName} · Safe Zone Sanctuary Active`
                            : 'Remote Frontier Link · Visit Safe Zone Town for Perks'}
                        </span>
                        <span className="font-mono text-[11px] text-[#34d399]">
                          {inSafeTown
                            ? '+10% Safe Town Merchant Bonus · Passive HP & Mana Sanctuary Regen'
                            : 'Stand in Safe Zone Town (0, 0) for +10% Coin Sell Bonus & Free Healing'}
                        </span>
                      </div>
                      <p className="text-xs text-[#a3b0c2]">
                        {inSafeTown
                          ? 'You are inside a Non-PvP Safe Zone Town. Use the Resource Coin Shop Kiosk below with a +10% Guild Bonus, rest at the Sanctuary Fountain to restore 100% HP/Mana/Hunger, or use the public 3×3 Town Workbench.'
                          : 'Safe Zone Spawn Town features a Resource Coin Shop Kiosk (+10% sell bonus), a Sanctuary Healing Fountain (free full HP/Mana/Hunger restore), and a public 3×3 Crafting Workbench.'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {inSafeTown && onSanctuaryRest && (
                        <button
                          type="button"
                          onClick={onSanctuaryRest}
                          className="inline-flex items-center gap-1.5 border border-[#34d399] bg-[#10b981]/20 px-2.5 py-1.5 text-xs font-bold text-[#34d399] hover:bg-[#10b981]/30 cursor-pointer"
                        >
                          <Heart className="w-3.5 h-3.5" />
                          Sanctuary Rest (100% HP/Mana)
                        </button>
                      )}
                      {!inSafeTown && onWarpToSafeTown && (
                        <button
                          type="button"
                          onClick={onWarpToSafeTown}
                          className="inline-flex items-center gap-1.5 border border-[#34d399] bg-[#10b981]/20 px-2.5 py-1.5 text-xs font-bold text-[#34d399] hover:bg-[#10b981]/30 cursor-pointer"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          Warp to Safe Town (0, 0)
                        </button>
                      )}
                      {onOpenTownWorkbench && (
                        <button
                          type="button"
                          onClick={onOpenTownWorkbench}
                          className="inline-flex items-center gap-1.5 border border-[#38bdf8]/60 bg-[#38bdf8]/15 px-2.5 py-1.5 text-xs font-bold text-[#7dd3fc] hover:bg-[#38bdf8]/25 cursor-pointer"
                        >
                          <Hammer className="w-3.5 h-3.5" />
                          Town 3×3 Workbench
                        </button>
                      )}
                      {onOpenSupplyShop && (
                        <button
                          type="button"
                          onClick={onOpenSupplyShop}
                          className="inline-flex items-center gap-1.5 border border-[#fbbf24]/60 bg-[#fbbf24]/15 px-2.5 py-1.5 text-xs font-bold text-[#fde68a] hover:bg-[#fbbf24]/25 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          Gear &amp; Machine Market
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Section 0B: Artisan Guild · Crafting Milestones · Commissions · Buff Shrines · Bank Vault */}
              <div className="border border-[#c084fc]/45 bg-[#141922] p-3.5 sm:p-4 space-y-4">
                {/* Guild Rank & Crafting Milestones Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262e3c] pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm sm:text-base font-bold text-[#e9d5ff] flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-[#c084fc]" />
                        {isClasslessMap ? 'Island Claim Artisan Guild' : 'Spawn Town Artisan Guild'} · Rank {guildInfo.current.rank}: {guildInfo.current.title}
                      </span>
                      <span className="px-2 py-0.5 font-mono text-[10px] font-bold border border-[#c084fc]/60 bg-[#a855f7]/20 text-[#e9d5ff]">
                        {guildRankXp} Guild XP
                        {guildInfo.next ? ` / ${guildInfo.next.minXp} XP (${guildInfo.progressPct}%)` : ' (MAX RANK)'}
                      </span>
                    </div>
                    <p className="text-xs text-[#9aa8bc] mt-0.5">
                      Craft 3×3 components, machines, and fulfill Crafting Commissions to earn Guild XP. Unlocks:{' '}
                      <strong className="text-[#34d399]">
                        {Math.round(guildInfo.current.townAnvilSaveBonus * 100)}% Anvil Material Refund
                      </strong>{' '}
                      ·{' '}
                      <strong className="text-[#fbbf24]">
                        {Math.round(guildInfo.current.shopDiscountPct * 100)}% Shop Discount
                      </strong>
                      {showNonFtbClasses && (
                        <>
                          {' '}
                          ·{' '}
                          <strong className="text-[#7dd3fc]">
                            All {JOBS_REBORN_SPECS.length} FTB Jobs Unlocked
                          </strong>
                        </>
                      )}
                    </p>
                  </div>

                  {/* Foundry & 3x3 Anvil Quick Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {onPublicFoundrySmelt && (
                      <button
                        type="button"
                        disabled={!inSafeTown && !isCreative && !isClasslessMap}
                        onClick={onPublicFoundrySmelt}
                        title="Smelt 2 Raw Iron/Copper/Gold Ores into 3 Refined Ingots for 15c!"
                        className="inline-flex items-center gap-1.5 border border-[#f59e0b]/70 bg-[#f59e0b]/15 hover:bg-[#f59e0b]/25 disabled:opacity-40 px-2.5 py-1.5 text-xs font-bold text-[#fde68a] cursor-pointer"
                      >
                        <Flame className="w-3.5 h-3.5 text-[#f59e0b]" />
                        Foundry Smelt (2 Ore → 3 Ingot · 15c)
                      </button>
                    )}
                    {onOpenTownWorkbench && (
                      <button
                        type="button"
                        onClick={onOpenTownWorkbench}
                        className="inline-flex items-center gap-1.5 border border-[#10b981]/70 bg-[#10b981]/15 hover:bg-[#10b981]/25 px-2.5 py-1.5 text-xs font-bold text-[#34d399] cursor-pointer"
                      >
                        <Hammer className="w-3.5 h-3.5" />
                        3×3 Anvil &amp; Workbench
                      </button>
                    )}
                  </div>
                </div>

                {/* Crafting Commissions & Daily Bounties */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-display text-xs sm:text-sm font-bold text-[#f3f5f8] flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-[#34d399]" />
                      {isClasslessMap ? 'Island Claim Crafting Commissions' : 'Spawn Town NPC Crafting Commissions'} (Coins + Guild XP)
                    </div>
                    {onRefreshTownCommissions && (
                      <button
                        type="button"
                        onClick={onRefreshTownCommissions}
                        className="inline-flex items-center gap-1 border border-[#323b49] bg-[#10141b] hover:border-[#34d399] px-2 py-1 text-[11px] font-mono text-[#cbd5e1] cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        New Board Orders
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {effectiveTownCommissions.map((comm) => {
                      const haveQty = getItemCount(comm.itemId);
                      const canFulfill = !comm.fulfilled && (isCreative || haveQty >= comm.qty);
                      const itemMeta = ITEMS[comm.itemId];
                      return (
                        <div
                          key={comm.id}
                          className={`border p-2.5 flex flex-col justify-between gap-2 text-xs ${
                            comm.fulfilled
                              ? 'border-[#10b981]/40 bg-[#0d1f18] opacity-75'
                              : 'border-[#323b49] bg-[#10141b]'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono text-[10px] font-bold text-[#7dd3fc] truncate">
                                {comm.npcName}
                              </span>
                              <span className="font-mono text-[10px] text-[#c084fc] shrink-0">
                                +{comm.rewardGuildXp} GXP
                              </span>
                            </div>
                            <div className="font-display font-bold text-[#f3f5f8]">{comm.title}</div>
                            <div className="text-[11px] font-mono text-[#cbd5e1]">
                              Deliver: <strong>{comm.qty}× {itemMeta?.name || comm.itemId}</strong>{' '}
                              <span className={haveQty >= comm.qty ? 'text-[#34d399]' : 'text-[#f87171]'}>
                                (Have: {haveQty})
                              </span>
                            </div>
                            <div className="text-[10px] font-mono text-[#fbbf24]">
                              Reward: +{comm.rewardCoins}c · +{comm.rewardJobXp} {comm.rewardJobId.toUpperCase()} XP
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={!canFulfill || !onFulfillTownCommission}
                            onClick={() => onFulfillTownCommission?.(comm.id)}
                            className={`w-full py-1.5 text-[11px] font-bold cursor-pointer ${
                              comm.fulfilled
                                ? 'border border-[#10b981]/40 bg-[#10b981]/15 text-[#34d399]'
                                : canFulfill
                                ? 'bg-[#10b981] hover:bg-[#34d399] text-[#08130e]'
                                : 'border border-[#323b49] bg-[#171c24] text-[#8d9cb0] opacity-50'
                            }`}
                          >
                            {comm.fulfilled ? 'Fulfilled ✓' : `Turn In (+${comm.rewardCoins}c)`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Buff Shrines & Bank Vault Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-2 border-t border-[#262e3c]">
                  {/* 4 Buff Shrines */}
                  <div className="lg:col-span-7 space-y-2">
                    <div className="font-display text-xs font-bold text-[#fde68a] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#fbbf24]" />
                      {isClasslessMap ? 'Island Claim Buff Shrines' : 'Spawn Town Sanctuary Buff Shrines'} (5-Minute World Blessings · 60c Offering)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {TOWN_SHRINE_SPECS.map((shrine) => {
                        const canPray =
                          (inSafeTown || isCreative || isClasslessMap) &&
                          (isCreative || credits >= shrine.coinCost);
                        return (
                          <div
                            key={shrine.id}
                            className="border border-[#323b49] bg-[#10141b] p-2.5 flex flex-col justify-between gap-2 text-xs"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  className="font-display font-bold truncate"
                                  style={{ color: shrine.accentColor }}
                                >
                                  {shrine.name}
                                </span>
                                <span className="font-mono text-[10px] font-bold text-[#fbbf24] shrink-0">
                                  {isCreative ? 'FREE' : `${shrine.coinCost}c`}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#94a3b8] mt-0.5 leading-snug">
                                {shrine.description}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={!canPray || !onActivateTownShrine}
                              onClick={() => onActivateTownShrine?.(shrine.id)}
                              className="w-full py-1 border border-[#fbbf24]/60 bg-[#fbbf24]/15 hover:bg-[#fbbf24]/25 disabled:opacity-40 text-[11px] font-bold text-[#fde68a] cursor-pointer"
                            >
                              {inSafeTown || isCreative || isClasslessMap
                                ? `Receive ${shrine.shortLabel} Blessing`
                                : 'Visit Spawn Town (0, 0)'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bank Vault & Daily Dividend */}
                  <div className="lg:col-span-5 border border-[#323b49] bg-[#10141b] p-3 flex flex-col justify-between gap-2.5 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-[#34d399] flex items-center gap-1.5">
                          <Landmark className="w-3.5 h-3.5" />
                          {isClasslessMap ? 'Island Claim Bank Vault' : 'Spawn Town Bank Vault'}
                        </span>
                        <span className="font-mono font-bold text-[#fbbf24]">
                          Vault: {townBankCoins.toLocaleString()}c
                        </span>
                      </div>
                      <p className="text-[11px] text-[#94a3b8] leading-snug">
                        Coins stored in the Bank Vault are 100% protected from death tax and earn a daily Guild Dividend (+{4 + guildInfo.current.rank * 2}% yield per Minecraft Day, up to +600c/day).
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={credits < 250 || !onTownBankDeposit}
                        onClick={() => onTownBankDeposit?.(250)}
                        className="border border-[#10b981]/50 bg-[#10b981]/15 hover:bg-[#10b981]/25 disabled:opacity-40 py-1 font-mono text-[11px] font-bold text-[#34d399] cursor-pointer"
                      >
                        Deposit +250c
                      </button>
                      <button
                        type="button"
                        disabled={credits <= 0 || !onTownBankDeposit}
                        onClick={() => onTownBankDeposit?.(credits)}
                        className="border border-[#10b981]/50 bg-[#10b981]/15 hover:bg-[#10b981]/25 disabled:opacity-40 py-1 font-mono text-[11px] font-bold text-[#34d399] cursor-pointer"
                      >
                        Deposit All ({credits.toLocaleString()}c)
                      </button>
                      <button
                        type="button"
                        disabled={townBankCoins < 250 || !onTownBankWithdraw}
                        onClick={() => onTownBankWithdraw?.(250)}
                        className="border border-[#38bdf8]/50 bg-[#38bdf8]/15 hover:bg-[#38bdf8]/25 disabled:opacity-40 py-1 font-mono text-[11px] font-bold text-[#7dd3fc] cursor-pointer"
                      >
                        Withdraw 250c
                      </button>
                      <button
                        type="button"
                        disabled={townBankCoins <= 0 || !onTownBankWithdraw}
                        onClick={() => onTownBankWithdraw?.(townBankCoins)}
                        className="border border-[#38bdf8]/50 bg-[#38bdf8]/15 hover:bg-[#38bdf8]/25 disabled:opacity-40 py-1 font-mono text-[11px] font-bold text-[#7dd3fc] cursor-pointer"
                      >
                        Withdraw All
                      </button>
                    </div>

                    {onClaimTownBankDividend && (
                      <button
                        type="button"
                        disabled={townBankCoins < 50 || currentMinecraftDay <= townBankLastDividendDay}
                        onClick={onClaimTownBankDividend}
                        className="w-full py-1.5 bg-[#fbbf24] hover:bg-[#fcd34d] disabled:opacity-40 text-[11px] font-bold text-[#08130e] cursor-pointer"
                      >
                        {currentMinecraftDay <= townBankLastDividendDay
                          ? `Day ${currentMinecraftDay} Dividend Claimed (Next: Day ${townBankLastDividendDay + 1})`
                          : `Claim Day ${currentMinecraftDay} Bank Dividend (+${Math.min(600, Math.max(10, Math.round(townBankCoins * (0.04 + guildInfo.current.rank * 0.015))))}c)`}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 1: Safe Town Resource Coin Shop Kiosk (Balanced Resource Selling) */}
              {onSellItem && (
                <div className="border border-[#323b49] bg-[#141922] p-3.5 sm:p-4 space-y-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-sm sm:text-base font-bold text-[#f3f5f8] flex items-center gap-1.5">
                          <Coins className="w-4 h-4 text-[#fbbf24]" />
                          {isClasslessMap
                            ? 'Island Resource Coin Market (Sell Resources for Coins)'
                            : 'Safe Town Resource Coin Shop Kiosk (Sell Resources for Coins)'}
                        </h3>
                        {inSafeTown && !isClasslessMap && (
                          <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#10b981]/20 border border-[#34d399]/60 text-[#34d399]">
                            +10% SAFE TOWN BONUS ACTIVE
                          </span>
                        )}
                        {showNonFtbClasses && hasCrafterJob && (
                          <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#38bdf8]/20 border border-[#38bdf8]/60 text-[#7dd3fc]">
                            +{Math.round((0.2 + Math.min(0.15, (crafterLevel - 1) * 0.03)) * 100)}% FTB CRAFTER BONUS
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#8d9cb0] mt-0.5">
                        Balanced Frontier Economy: Raw dirt/cobble is capped at 1–2c to prevent block-spam snowballing, while machine-refined Ingots, Alloys, Circuits &amp; Potions pay 2×–3× higher Coin returns!
                      </p>
                    </div>

                    {/* Quick Bulk Action: Sell Surplus Raw Terrain Blocks (Keeps 32 of each for building) */}
                    {(() => {
                      const surplusEntries = RAW_SURPLUS_BLOCK_IDS.map((id) => {
                        const avail = getSellSourceCount(id);
                        const sellable = Math.max(0, avail - 32);
                        const unit = getBalancedUnitSellPrice(id);
                        return { id, sellable, earned: sellable * unit };
                      }).filter((e) => e.sellable > 0);
                      const totalSurplusCoins = surplusEntries.reduce((acc, e) => acc + e.earned, 0);

                      return (
                        <button
                          type="button"
                          disabled={surplusEntries.length === 0}
                          onClick={() => {
                            for (const entry of surplusEntries) {
                              onSellItem(entry.id, entry.sellable, sellSource);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 border border-[#fbbf24]/50 bg-[#fbbf24]/15 disabled:opacity-40 px-2.5 py-1.5 text-xs font-bold text-[#fde68a] hover:bg-[#fbbf24]/25 cursor-pointer shrink-0"
                          title="Sells excess Dirt, Cobblestone, Stone, Sand & Gravel above 32 blocks so you keep building stock"
                        >
                          <Coins className="w-3.5 h-3.5 text-[#fbbf24]" />
                          Sell Surplus Raw Blocks &gt;32 (+{totalSurplusCoins.toLocaleString()}c)
                        </button>
                      );
                    })()}
                  </div>

                  {/* Filter Bar: Category Tabs + Source Toggle + Search Box */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'all', label: 'All Owned' },
                          { id: 'refined', label: 'Refined & Alloys (2×–3× Value)' },
                          { id: 'ores', label: 'Ores, Fuels & Gems' },
                          { id: 'crops_drops', label: 'Crops, Food & Mob Drops' },
                          { id: 'raw_blocks', label: 'Raw Blocks & Wood' },
                        ] as { id: SellCategoryFilter; label: string }[]
                      ).map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSellCategory(cat.id)}
                          className={`px-2.5 py-1 text-xs font-semibold border cursor-pointer transition-colors ${
                            sellCategory === cat.id
                              ? 'border-[#fbbf24] bg-[#fbbf24]/20 text-[#fde68a]'
                              : 'border-[#323b49] bg-[#10141b] text-[#8d9cb0] hover:text-[#f3f5f8]'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={sellSource}
                        onChange={(e) => setSellSource(e.target.value as SellSourceFilter)}
                        className="border border-[#323b49] bg-[#10141b] px-2.5 py-1 text-xs text-[#f3f5f8]"
                        aria-label="Resource sell source"
                      >
                        <option value="both">From: Backpack + Omni-Vault</option>
                        <option value="backpack">From: Backpack Only</option>
                        <option value="vault">From: Omni-Vault Only</option>
                      </select>

                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-[#8d9cb0] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={sellSearch}
                          onChange={(e) => setSellSearch(e.target.value)}
                          placeholder="Filter item..."
                          className="border border-[#323b49] bg-[#10141b] pl-8 pr-2.5 py-1 text-xs text-[#f3f5f8] w-36 sm:w-44"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Sellable Items Grid */}
                  {(() => {
                    const query = sellSearch.trim().toLowerCase();
                    const sellableItems = (Object.keys(ITEMS) as ResourceItemId[])
                      .filter((id) => {
                        const meta = ITEMS[id];
                        if (!meta || (meta.sellPrice ?? 0) <= 0) return false;
                        const count = getSellSourceCount(id);
                        if (count <= 0) return false;
                        if (sellCategory !== 'all' && classifySellCategory(id) !== sellCategory) {
                          return false;
                        }
                        if (
                          query &&
                          !meta.name.toLowerCase().includes(query) &&
                          !meta.shortName.toLowerCase().includes(query) &&
                          !id.toLowerCase().includes(query)
                        ) {
                          return false;
                        }
                        return true;
                      })
                      .sort((a, b) => {
                        const catA = classifySellCategory(a);
                        const catB = classifySellCategory(b);
                        if (catA === 'refined' && catB !== 'refined') return -1;
                        if (catB === 'refined' && catA !== 'refined') return 1;
                        return getBalancedUnitSellPrice(b) - getBalancedUnitSellPrice(a);
                      });

                    if (sellableItems.length === 0) {
                      return (
                        <div className="border border-[#323b49] bg-[#10141b] p-4 text-center text-xs text-[#8d9cb0]">
                          No matching sellable resources in your selected storage. Mine ores, refine ingots in Foundry machines, or switch the category filter above!
                        </div>
                      );
                    }

                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
                        {sellableItems.map((id) => {
                          const meta = ITEMS[id];
                          const bagQty = inventory[id] || 0;
                          const vaultQty = sharedStorage[id] || 0;
                          const availQty = getSellSourceCount(id);
                          const unitPrice = getBalancedUnitSellPrice(id);
                          const cat = classifySellCategory(id);
                          const halfQty = Math.max(1, Math.floor(availQty / 2));

                          return (
                            <div
                              key={id}
                              className="border border-[#323b49] bg-[#10141b] p-2.5 flex flex-col justify-between gap-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className="w-4 h-4 rounded-sm border border-white/25 shrink-0"
                                    style={{ backgroundColor: meta.color }}
                                  />
                                  <div className="min-w-0">
                                    <div className="font-display text-xs font-bold text-[#f3f5f8] truncate">
                                      {meta.name}
                                    </div>
                                    <div className="text-[10px] font-mono text-[#8d9cb0]">
                                      Have: <span className="text-[#f3f5f8] font-bold">{availQty}</span>{' '}
                                      <span>(Bag {bagQty} · Vault {vaultQty})</span>
                                    </div>
                                  </div>
                                </div>

                                <div className="text-right shrink-0">
                                  <div className="font-mono text-xs font-bold text-[#fbbf24]">
                                    +{unitPrice}c <span className="text-[10px] text-[#8d9cb0]">/ea</span>
                                  </div>
                                  <span
                                    className={`inline-block text-[9px] font-mono px-1.5 py-0.2 border ${
                                      cat === 'refined'
                                        ? 'border-[#34d399]/50 bg-[#10b981]/15 text-[#34d399]'
                                        : cat === 'ores'
                                          ? 'border-[#38bdf8]/50 bg-[#38bdf8]/15 text-[#7dd3fc]'
                                          : 'border-[#475569] bg-[#1e293b] text-[#94a3b8]'
                                    }`}
                                  >
                                    {cat === 'refined'
                                      ? 'Refined (+Value)'
                                      : cat === 'ores'
                                        ? 'Ore / Gem'
                                        : cat === 'crops_drops'
                                          ? 'Crop / Drop'
                                          : 'Raw Block'}
                                  </span>
                                </div>
                              </div>

                              <div className="grid grid-cols-4 gap-1 pt-1 border-t border-[#1e2633]">
                                <button
                                  type="button"
                                  onClick={() => onSellItem(id, 1, sellSource)}
                                  className="border border-[#323b49] bg-[#171c24] hover:border-[#fbbf24] py-1 text-[10px] font-mono font-bold text-[#f3f5f8] cursor-pointer"
                                >
                                  1 (+{unitPrice}c)
                                </button>
                                <button
                                  type="button"
                                  disabled={availQty < 10}
                                  onClick={() => onSellItem(id, 10, sellSource)}
                                  className="border border-[#323b49] bg-[#171c24] hover:border-[#fbbf24] disabled:opacity-35 py-1 text-[10px] font-mono font-bold text-[#f3f5f8] cursor-pointer"
                                >
                                  10 (+{unitPrice * 10}c)
                                </button>
                                <button
                                  type="button"
                                  disabled={availQty < 2}
                                  onClick={() => onSellItem(id, halfQty, sellSource)}
                                  className="border border-[#323b49] bg-[#171c24] hover:border-[#fbbf24] disabled:opacity-35 py-1 text-[10px] font-mono font-bold text-[#fde68a] cursor-pointer"
                                >
                                  50% ({halfQty})
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onSellItem(id, availQty, sellSource)}
                                  className="border border-[#fbbf24]/60 bg-[#fbbf24]/20 hover:bg-[#fbbf24]/30 py-1 text-[10px] font-mono font-bold text-[#fde68a] cursor-pointer"
                                >
                                  All (+{(availQty * unitPrice).toLocaleString()}c)
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Section 1B: Tier 1 Starter Machines Coin Depot (Strict Starter-Only Policy) */}
              {onBuyMachineWithCoins && (
                <div className="ftb-bevel-box p-3.5 sm:p-4 space-y-3.5 border-[#fbbf24]/50">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-sm sm:text-base font-bold text-[#f3f5f8] flex items-center gap-1.5">
                          <Cpu className="w-4 h-4 text-[#f59e0b]" />
                          Tier 1 Starter Machines (Buy with Coins or Craft)
                        </h3>
                        <span className="px-2 py-0.5 text-[10px] font-mono font-bold border border-[#34d399]/60 bg-[#10b981]/20 text-[#34d399]">
                          STARTER COIN DEPOT
                        </span>
                      </div>
                      <p className="text-xs text-[#94a3b8] mt-0.5">
                        Coins can purchase Tier 1 Starter Machines only (Furnace, Boiler, Crusher, Tree Farm, Sieve, Water Wheel, Pure Daisy, Bonsai). All Tier 2–4 FTB machines, conduits, augments &amp; gear must be crafted!
                      </p>
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#8d9cb0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={townMachineSearch}
                      onChange={(e) => setTownMachineSearch(e.target.value)}
                      placeholder="Search Tier 1 Starter Machines..."
                      aria-label="Search Tier 1 Starter Machines"
                      className="w-full ftb-slot pl-8 pr-8 py-1.5 text-xs text-white placeholder:text-[#64748b] focus:outline-none focus:border-[#f59e0b]"
                    />
                    {townMachineSearch && (
                      <button
                        type="button"
                        onClick={() => setTownMachineSearch('')}
                        title="Clear machine search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8d9cb0] hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto overscroll-contain touch-pan-y pr-1">
                    {MACHINE_MARKET.filter((entry) => {
                      if (!isStarterCoinMachine(entry.kind)) return false;
                      const q = townMachineSearch
                        .trim()
                        .toLowerCase()
                        .replace(/molecule/g, 'molecular')
                        .replace(/virtex|vertex/g, 'virex');
                      if (!q) return true;
                      const spec = MACHINE_SPECS[entry.kind];
                      if (!spec) return false;
                      const itemMeta = ITEMS[entry.kind as ResourceItemId];
                      const kindSpaced = entry.kind.toLowerCase().replace(/_/g, ' ');
                      const ingMatch = entry.resourceCosts.some((req) =>
                        (ITEMS[req.itemId]?.name || req.itemId).toLowerCase().includes(q)
                      );
                      return (
                        spec.name.toLowerCase().includes(q) ||
                        (itemMeta?.name || '').toLowerCase().includes(q) ||
                        spec.modSuite.toLowerCase().includes(q) ||
                        entry.rpgBenefit.toLowerCase().includes(q) ||
                        entry.kind.toLowerCase().includes(q) ||
                        kindSpaced.includes(q) ||
                        ingMatch
                      );
                    }).map((entry) => {
                      const spec = MACHINE_SPECS[entry.kind];
                      if (!spec) return null;
                      const owned = getItemCount(entry.kind as ResourceItemId);
                      const isAutoCooker = entry.kind === 'auto_cooker';
                      const atAutoCookerCap =
                        isAutoCooker &&
                        placedAutoCookersCount + (inventory.auto_cooker || 0) >=
                          MAX_AUTO_COOKERS_PER_PLAYER;
                      const discountedCoinCost = Math.max(
                        50,
                        Math.round(entry.coinCost * (1 - guildInfo.current.shopDiscountPct))
                      );
                      const hasCoins = isCreative || credits >= discountedCoinCost;
                      const canBuy = !atAutoCookerCap && hasCoins;
                      const canAffordResources =
                        isCreative ||
                        entry.resourceCosts.every(
                          (req) => getItemCount(req.itemId) >= req.qty
                        );
                      const canCraft = !atAutoCookerCap && canAffordResources;
                      return (
                        <div
                          key={entry.kind}
                          className="ftb-slot p-2.5 flex flex-col justify-between gap-2 text-xs"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-1.5">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className="w-3 h-3 shrink-0 border border-white/25"
                                  style={{
                                    backgroundColor:
                                      ITEMS[entry.kind as ResourceItemId]?.color || '#38bdf8',
                                  }}
                                />
                                <span className="font-bold text-[#f3f5f8] truncate">
                                  {spec.name}
                                </span>
                              </div>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#1a2230] text-[#fbbf24] shrink-0">
                                T1 Starter
                              </span>
                            </div>
                            <p className="text-[11px] text-[#94a3b8] leading-snug">
                              {entry.rpgBenefit}
                            </p>
                            <div className="text-[10px] font-mono text-[#8d9cb0]">
                              {spec.generationKw > 0
                                ? `+${spec.generationKw} FE/t`
                                : spec.consumeKw > 0
                                  ? `-${spec.consumeKw} FE/t`
                                  : spec.batteryCapacity > 0
                                    ? `Stores ${spec.batteryCapacity.toLocaleString()} FE`
                                    : '0 FE/t Utility'}{' '}
                              · Owned: <span className="text-[#34d399]">{owned}</span>
                            </div>

                            {/* Resource Crafting Recipe Breakdown */}
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {entry.resourceCosts.map((req) => {
                                const have = getItemCount(req.itemId);
                                const ok = isCreative || have >= req.qty;
                                return (
                                  <span
                                    key={req.itemId}
                                    className={`text-[10px] font-mono px-1.5 py-0.5 border ${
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

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1e2633]">
                            <span
                              className={`font-mono text-xs font-bold ${
                                hasCoins ? 'text-[#fbbf24]' : 'text-[#f87171]'
                              }`}
                            >
                              {isCreative
                                ? 'FREE'
                                : `${discountedCoinCost.toLocaleString()}c`}
                              {!isCreative && guildInfo.current.shopDiscountPct > 0 && (
                                <span className="ml-1 text-[10px] text-[#34d399]">
                                  (-{Math.round(guildInfo.current.shopDiscountPct * 100)}%)
                                </span>
                              )}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              {onCraftMachineWithResources && (
                                <button
                                  type="button"
                                  disabled={!canCraft}
                                  onClick={() => onCraftMachineWithResources(entry.kind)}
                                  className="bg-[#10b981] hover:bg-[#34d399] disabled:opacity-35 px-2 py-1 text-[11px] font-bold text-[#061317] cursor-pointer"
                                  title="Craft machine using resources"
                                >
                                  {atAutoCookerCap ? 'Max' : 'Craft'}
                                </button>
                              )}
                                <button
                                  type="button"
                                  disabled={!canBuy}
                                  onClick={() => onBuyMachineWithCoins?.(entry.kind)}
                                  className="bg-[#d97706] hover:bg-[#f59e0b] disabled:opacity-35 px-2.5 py-1 text-[11px] font-bold text-[#10141b] cursor-pointer"
                                  title="Purchase Tier 1 Starter Machine with Coins"
                                >
                                  {atAutoCookerCap
                                    ? `Max ${MAX_AUTO_COOKERS_PER_PLAYER}/${MAX_AUTO_COOKERS_PER_PLAYER}`
                                    : 'Buy Starter'}
                                </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Section 2: Instant Dire Caravan Trader Deals */}
              <div className="space-y-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#f3f5f8]">
                    Frontier Caravan Merchant Contracts (Instant Barter &amp; Bundle Exchange)
                  </h3>
                  <p className="text-xs text-[#8d9cb0]">
                    Trade surplus Wood, Stone, Iron, or Foundry Coins for Field Rations, Ores, and
                    Factory Components.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {DIRE_TRADER_DEALS.map((deal) => {
                    const haveCost =
                      deal.costItemId === 'credits'
                        ? credits
                        : getItemCount(deal.costItemId);
                    const canAfford = haveCost >= deal.costQty;
                    const costName =
                      deal.costItemId === 'credits'
                        ? 'Foundry Coins'
                        : ITEMS[deal.costItemId]?.name || deal.costItemId;
                    const rewardName =
                      deal.rewardItemId === 'credits'
                        ? 'Foundry Coins'
                        : ITEMS[deal.rewardItemId]?.name || deal.rewardItemId;

                    return (
                      <div
                        key={deal.id}
                        className="border border-[#323b49] bg-[#171c24] p-3.5 flex flex-col justify-between"
                      >
                        <div>
                          <div className="font-display text-sm font-bold text-[#f3f5f8]">
                            {deal.title}
                          </div>
                          <div className="mt-2 space-y-1 text-xs font-mono">
                            <div className="text-[#fca5a5]">
                              Give: {deal.costQty}× {costName}{' '}
                              <span className="text-[#8d9cb0]">(Have: {haveCost})</span>
                            </div>
                            <div className="text-[#34d399]">
                              Receive: +{deal.rewardQty}× {rewardName}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onExecuteTraderDeal(deal.id)}
                          disabled={!canAfford}
                          className="mt-3 w-full inline-flex items-center justify-center gap-1.5 bg-[#38bdf8] disabled:opacity-40 py-1.5 text-xs font-bold text-[#08131a] hover:bg-[#7dd3fc] cursor-pointer"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          Trade Now
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Section 2: Multiplayer Co-op Player-to-Player Trade Board */}
              <div className="border-t border-[#323b49] pt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#f3f5f8]">
                      Multiplayer Co-op Player Trade Board ({tradeOffers.length} Active Offers)
                    </h3>
                    <p className="text-xs text-[#8d9cb0]">
                      Post a trade offer for other players in this world or accept a teammate&apos;s
                      listed trade.
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#38bdf8]">
                    Online Players in World: {onlinePlayers.length}
                  </span>
                </div>

                {/* Create Player Trade Offer Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (offerQty <= 0 || requestQty <= 0) return;
                    onCreateTradeOffer(offerItemId, offerQty, requestItemId, requestQty);
                  }}
                  className="border border-[#323b49] bg-[#171c24] p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                >
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] text-[#8d9cb0] mb-1">You Offer</label>
                    <select
                      value={offerItemId}
                      onChange={(e) =>
                        setOfferItemId(e.target.value as ResourceItemId | 'credits')
                      }
                      className="w-full border border-[#323b49] bg-[#10141b] px-2.5 py-1.5 text-xs text-[#f3f5f8]"
                    >
                      {TRADEABLE_ITEMS.map((id) => (
                        <option key={id} value={id}>
                          {id === 'credits' ? 'Foundry Coins' : ITEMS[id]?.name || id} (Have:{' '}
                          {id === 'credits' ? credits : getItemCount(id)})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-1">
                    <label className="block text-[11px] text-[#8d9cb0] mb-1">Qty</label>
                    <input
                      type="number"
                      min={1}
                      max={9999}
                      value={offerQty}
                      onChange={(e) => setOfferQty(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full border border-[#323b49] bg-[#10141b] px-2 py-1.5 text-xs font-mono text-[#f3f5f8]"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] text-[#8d9cb0] mb-1">You Request</label>
                    <select
                      value={requestItemId}
                      onChange={(e) =>
                        setRequestItemId(e.target.value as ResourceItemId | 'credits')
                      }
                      className="w-full border border-[#323b49] bg-[#10141b] px-2.5 py-1.5 text-xs text-[#f3f5f8]"
                    >
                      {TRADEABLE_ITEMS.map((id) => (
                        <option key={id} value={id}>
                          {id === 'credits' ? 'Foundry Coins' : ITEMS[id]?.name || id}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-1">
                    <label className="block text-[11px] text-[#8d9cb0] mb-1">Qty</label>
                    <input
                      type="number"
                      min={1}
                      max={9999}
                      value={requestQty}
                      onChange={(e) => setRequestQty(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full border border-[#323b49] bg-[#10141b] px-2 py-1.5 text-xs font-mono text-[#f3f5f8]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      className="w-full bg-[#10b981] py-1.5 text-xs font-bold text-[#08130e] hover:bg-[#34d399] cursor-pointer"
                    >
                      Post Trade
                    </button>
                  </div>
                </form>

                {/* Open Trade Offers List */}
                {tradeOffers.length === 0 ? (
                  <div className="border border-[#323b49] bg-[#171c24] p-4 text-center text-xs text-[#8d9cb0]">
                    No open player trade offers in this world yet. Post an offer above to trade with
                    co-op players!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {tradeOffers.map((offer) => {
                      const isMine = offer.senderUid === localUid;
                      const offerLabel =
                        offer.offerItemId === 'credits'
                          ? 'Foundry Coins'
                          : ITEMS[offer.offerItemId]?.name || offer.offerItemId;
                      const reqLabel =
                        offer.requestItemId === 'credits'
                          ? 'Foundry Coins'
                          : ITEMS[offer.requestItemId]?.name || offer.requestItemId;
                      const myHave =
                        offer.requestItemId === 'credits'
                          ? credits
                          : getItemCount(offer.requestItemId);
                      const canAccept = !isMine && myHave >= offer.requestQty;

                      return (
                        <div
                          key={offer.id}
                          className="border border-[#323b49] bg-[#171c24] p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-[#38bdf8]">
                              {offer.senderName}
                            </span>{' '}
                            offers{' '}
                            <span className="font-mono font-bold text-[#34d399]">
                              {offer.offerQty}× {offerLabel}
                            </span>{' '}
                            for{' '}
                            <span className="font-mono font-bold text-[#fbbf24]">
                              {offer.requestQty}× {reqLabel}
                            </span>
                          </div>
                          <div>
                            {isMine ? (
                              <button
                                type="button"
                                onClick={() => onCancelTradeOffer(offer.id)}
                                className="border border-[#ef4444]/50 px-2.5 py-1 text-xs text-[#fca5a5] hover:bg-[#ef4444]/15 cursor-pointer"
                              >
                                Cancel & Refund
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onAcceptTradeOffer(offer.id)}
                                disabled={!canAccept}
                                className="bg-[#10b981] disabled:opacity-40 px-3 py-1 text-xs font-bold text-[#08130e] hover:bg-[#34d399] cursor-pointer"
                              >
                                Accept Trade
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
