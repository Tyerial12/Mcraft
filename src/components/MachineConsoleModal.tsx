import React, { useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CloudFog,
  CloudRain,
  Cpu,
  Flame,
  Layers,
  PackageCheck,
  Plus,
  Power,
  Search,
  Sparkles,
  Sun,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  AE2_DRIVE_IDS,
  AE2_DRIVE_SPECS,
  ALCHEMICAL_RECIPES,
  APIARY_BEE_IDS,
  APIARY_BEE_SPECS,
  AUGMENT_SPECS,
  AUTO_COOKER_RECIPES,
  BARREL_COMPOST_VALUES,
  BONSAI_SAPLING_SPECS,
  BONSAI_SOIL_ORDER,
  BONSAI_SOIL_SPECS,
  CHEMICAL_WASHER_RECIPES,
  COBBLE_GEN_TIERS,
  computeAe2VaultCapacity,
  CRAFT_RECIPES,
  CRYSTAL_DISSOLVER_RECIPES,
  ENRICHMENT_RECIPES,
  FIREWOOD_SPLITTER_RECIPES,
  getUnlockedSieveDrops,
  ITEMS,
  MACHINE_SPECS,
  MAX_AUTO_COOKERS_PER_PLAYER,
  PURIFICATION_RECIPES,
  RUNIC_RECIPES,
  SAG_MILL_RECIPES,
  SIEVE_MESH_ORDER,
  SIEVE_MESH_SPECS,
  SINGULARITY_IDS,
  SINGULARITY_SPECS,
  SMELT_RECIPES,
  SOUL_RECIPES,
  VOID_LENS_IDS,
  VOID_LENS_SPECS,
  VOID_MINER_TIERS,
} from '../data/catalog';
import { ALL_AUTOCRAFT_RECIPES, findAutocraftRecipe } from '../data/autocraftRecipes';
import {
  GEAR_RARITIES,
  getGearRaritySpec,
  RUNIC_ENCHANTS,
  SPELL_LIST,
  TINKERS_MODIFIERS,
} from '../data/rpgFtbData';
import {
  COAL_BURN_SECONDS_PER_UNIT,
  getMachineAugmentMultipliers,
  getMachineEffectiveFeStats,
  normalizeMachineKind,
} from '../engine/powerGrid';
import { RecipeFlowRow } from './RecipeVisuals';
import { FtbRemakeMachinePanel } from './FtbRemakeMachinePanel';
import {
  DraconicRitualInfusionPanel,
  type RitualCatalystChoice,
} from './DraconicRitualInfusionPanel';
import { isFtbRemakeMachine } from '../data/ftbRemakeData';
import { NeiSidebar } from './NeiSidebar';
import {
  DRACONIC_ENERGY_CORE_TIERS,
  createInitialDraconicReactorState,
  getIc2VoltageTierLabel,
  scanPhysicalFusionInjectors,
} from '../data/ftbUltimateRedesignData';
import type {
  Ae2StorageDriveId,
  AugmentId,
  BonsaiSaplingId,
  CharacterProfile,
  DayNightState,
  DimensionId,
  FluidType,
  FtbRemakeSnapshot,
  LandClaim12x12,
  PlacedMachine,
  PowerGridSnapshot,
  ResourceBeeId,
  ResourceItemId,
  RunicEnchantId,
  SieveInputKind,
  SieveMeshTier,
  SingularityTargetId,
  SpellId,
  TinkersModifierId,
  VoidMinerLensId,
  WorldData,
} from '../types/game';

interface MachineConsoleModalProps {
  machine: PlacedMachine;
  world?: WorldData;
  isOwner?: boolean;
  grid: PowerGridSnapshot;
  dayNight: DayNightState;
  character: CharacterProfile;
  storageInventory: Partial<Record<ResourceItemId, number>>;
  onClose: () => void;
  onUpdateMachine: (updated: PlacedMachine) => void;
  onFeedFuel: (machineId: string, fuelItemId: ResourceItemId, qty: number) => void;
  onInstallAugment: (machineId: string, augmentId: AugmentId) => void;
  onRemoveAugment: (machineId: string, slotIndex: number) => void;
  onCollectHopper: (machineId: string) => void;
  onStorageTransfer: (machineId: string, itemId: ResourceItemId, deltaToStorage: number) => void;
  onDepositAllOres: (machineId: string) => void;
  onDismantleMachine: (machineId: string) => void;
  onUpgradeGearRarity?: (slot: 'weapon' | 'armor') => void;
  onSocketTinkersModifier?: (modId: TinkersModifierId) => void;
  onUnlockSpell?: (spellId: SpellId) => void;
  onApplyRunicEnchant?: (enchantId: RunicEnchantId) => void;
  onAbsorbMana?: (machineId: string) => void;
  onOpenWaystones?: () => void;
  onTravelDimension?: (dim: DimensionId) => void;
  machineClaim?: LandClaim12x12 | null;
  standingInMachineClaim?: boolean;
  canControlInClaim?: boolean;
  // Skyblock Ex Nihilo & Bonsai handlers
  onBarrelAction?: (
    machineId: string,
    action:
      | 'compost'
      | 'fill_water'
      | 'fill_lava'
      | 'make_clay'
      | 'make_obsidian'
      | 'make_witch_water'
      | 'make_soul_sand'
      | 'collect_fluid'
  ) => void;
  onInstallSieveMesh?: (machineId: string, tier: SieveMeshTier) => void;
  onManualSift?: (machineId: string, inputKind: SieveInputKind, count: number) => void;
  onUpgradeCobbleGen?: (machineId: string) => void;
  onConfigureBonsai?: (
    machineId: string,
    saplingId?: BonsaiSaplingId,
    upgradeSoil?: boolean
  ) => void;
  // FTB Expansion handlers
  onInstallAe2Drive?: (driveId: Ae2StorageDriveId) => void;
  onRemoveAe2Drive?: (slotIdx: number) => void;
  onToggleAe2Pattern?: (recipeId: string) => void;
  onSetAe2AutoStock?: (recipeId: string, target: number) => void;
  onQueueAe2Craft?: (recipeId: string, qty: number) => void;
  onCancelAe2Job?: (jobId: string) => void;
  onSocketApiaryBee?: (machineId: string, beeId: ResourceBeeId) => void;
  onEjectApiaryBee?: (machineId: string, slotIdx: number) => void;
  onUpgradeVoidMiner?: (machineId: string) => void;
  onFeedSingularityBulk?: (machineId: string, target: SingularityTargetId) => void;
  onOpenWorkstation?: (
    tab: 'crafting' | 'furnace' | 'enchanting' | 'anvil' | 'transmutation' | 'smeltery',
    machineId?: string
  ) => void;
  onUpgradeEmcCollector?: (machineId: string) => void;
  ftbRemakeSnapshot?: FtbRemakeSnapshot;
  isCreative?: boolean;
  onBotaniaInfuse?: (machineId: string, recipeId: string) => void;
  onDraconicRitualInfuse?: (
    machineId: string,
    recipeId: string,
    catalystItemId: RitualCatalystChoice
  ) => void;
  onOpenDraconicRitualModal?: (machineId: string) => void;
  onLoadMachineItem?: (
    machineId: string,
    mode: 'fuel' | 'turtle_fuel' | 'cryotheum' | 'water' | 'lava' | 'mana_fluid'
  ) => void;
  onUpgradeDraconicEnergyCore?: (machineId: string) => void;
  onRechargeDraconicArmor?: () => void;
  onLoadDraconicReactorFuel?: (machineId: string) => void;
}

const ALL_AUGMENT_IDS: AugmentId[] = [
  'aug_speed_flux',
  'aug_yield_sieve',
  'aug_fe_coil',
  'aug_me_bus',
];

const SIEVE_INPUT_LIST: { id: SieveInputKind; label: string }[] = [
  { id: 'dirt', label: 'Dirt' },
  { id: 'gravel', label: 'Gravel' },
  { id: 'sand', label: 'Sand' },
  { id: 'dust', label: 'Crushed Dust' },
  { id: 'soul_sand', label: 'Soul Sand' },
  { id: 'crushed_netherrack', label: 'Crushed Netherrack' },
];

const CREATIVE_FLUID_OPTIONS: { id: FluidType; label: string; color: string }[] = [
  { id: 'water', label: 'Water', color: '#38bdf8' },
  { id: 'brine', label: 'Brine', color: '#fbbf24' },
  { id: 'steam', label: 'Steam', color: '#e2e8f0' },
  { id: 'witch_water', label: 'Witch Water', color: '#a855f7' },
  { id: 'lava', label: 'Lava', color: '#f97316' },
];

const CREATIVE_REPLICATOR_ITEMS: ResourceItemId[] = [
  'iron_ingot',
  'gold_ingot',
  'diamond',
  'uranium_ingot',
  'steel_plate',
  'supremium_essence',
  'antimatter_pellet',
  'brimstone_ore',
  'obsidian',
  'redstone',
  'ender_pearl',
  'ftb_infinity_star',
];

export const MachineConsoleModal: React.FC<MachineConsoleModalProps> = ({
  machine,
  world,
  isOwner = true,
  grid,
  dayNight,
  character,
  storageInventory,
  onClose,
  onUpdateMachine,
  onFeedFuel,
  onInstallAugment,
  onRemoveAugment,
  onCollectHopper,
  onStorageTransfer,
  onDepositAllOres,
  onDismantleMachine,
  onUpgradeGearRarity,
  onSocketTinkersModifier,
  onUnlockSpell,
  onApplyRunicEnchant,
  onAbsorbMana,
  onOpenWaystones,
  onTravelDimension,
  canControlInClaim = false,
  onBarrelAction,
  onInstallSieveMesh,
  onManualSift,
  onUpgradeCobbleGen,
  onConfigureBonsai,
  onInstallAe2Drive,
  onRemoveAe2Drive,
  onToggleAe2Pattern,
  onSetAe2AutoStock,
  onQueueAe2Craft,
  onCancelAe2Job,
  onSocketApiaryBee,
  onEjectApiaryBee,
  onUpgradeVoidMiner,
  onFeedSingularityBulk,
  onOpenWorkstation,
  onUpgradeEmcCollector,
  ftbRemakeSnapshot,
  isCreative = false,
  onBotaniaInfuse,
  onDraconicRitualInfuse,
  onOpenDraconicRitualModal,
  onLoadMachineItem,
  onUpgradeDraconicEnergyCore,
  onRechargeDraconicArmor,
  onLoadDraconicReactorFuel,
}) => {
  const [meSearch, setMeSearch] = useState('');
  const [meTab, setMeTab] = useState<'vault' | 'drives' | 'patterns'>('vault');
  const [patternSearch, setPatternSearch] = useState('');
  const [machineRecipeSearch, setMachineRecipeSearch] = useState('');
  const [confirmDismantle, setConfirmDismantle] = useState(false);
  const normKind = normalizeMachineKind(machine.kind);
  const spec = MACHINE_SPECS[normKind] || MACHINE_SPECS.coal_generator;
  const isPowered = Boolean(grid.machinePowered[machine.id]);
  const netId = grid.machineNetworkId[machine.id];
  const network = grid.networks.find((n) => n.id === netId);

  const augStats = getMachineAugmentMultipliers(machine.augments);
  const feStats = getMachineEffectiveFeStats(machine, dayNight.solarEfficiency);
  const installedAugments = machine.augments || [];
  const hasMeLink = Boolean(network?.hasMeController || augStats.hasMeBus);

  const hopperEntries = Object.entries(machine.outputBuffer || {}).filter(
    ([, qty]) => (qty || 0) > 0
  ) as [ResourceItemId, number][];

  const getCombinedCount = (itemId: ResourceItemId): number =>
    (character.inventory[itemId] || 0) +
    (storageInventory[itemId] || 0) +
    (machine.containerInventory?.[itemId] || 0);

  const availableFirewood = getCombinedCount('firewood_bundle');
  const availableCoal = getCombinedCount('coal');
  const availableBlazegold = getCombinedCount('blazegold_ingot');

  const weaponRaritySpec = getGearRaritySpec(character.weaponRarity);
  const armorRaritySpec = getGearRaritySpec(character.armorRarity);
  const nextWeaponRarity =
    GEAR_RARITIES[GEAR_RARITIES.findIndex((r) => r.rarity === weaponRaritySpec.rarity) + 1] || null;
  const nextArmorRarity =
    GEAR_RARITIES[GEAR_RARITIES.findIndex((r) => r.rarity === armorRaritySpec.rarity) + 1] || null;
  const installedTinkers = character.tinkersModifiers || [];
  const unlockedSpells = character.unlockedSpellIds || ['arcane_bolt'];
  const installedEnchants = character.runicEnchants || [];

  const ic2Voltage = getIc2VoltageTierLabel(machine.kind);
  const physicalInjectorScan =
    normKind === 'draconic_fusion_core' && world
      ? scanPhysicalFusionInjectors(machine, world.machines)
      : null;
  const draconicReactorState =
    normKind === 'draconic_reactor'
      ? machine.draconicReactor || createInitialDraconicReactorState()
      : null;
  const energyCoreTierNum = Math.max(1, Math.min(8, machine.energyCoreTier || 1));
  const energyCoreSpec =
    DRACONIC_ENERGY_CORE_TIERS.find((t) => t.tier === energyCoreTierNum) ||
    DRACONIC_ENERGY_CORE_TIERS[0];
  const nextEnergyCoreSpec =
    DRACONIC_ENERGY_CORE_TIERS.find((t) => t.tier === energyCoreTierNum + 1) || null;

  return (
    <div className="mobile-sheet-backdrop" onClick={onClose}>
      <div
        className="w-full max-w-[1100px] flex items-stretch justify-center gap-3 px-1 sm:px-2"
        onClick={(e) => e.stopPropagation()}
      >
      <div
        className="mobile-sheet-panel mc-panel flex-1 max-w-2xl text-[#f3f5f8]"
      >
        <div className="mobile-sheet-handle" aria-hidden="true" />
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 sm:gap-3 border-b border-white/10 px-3 sm:px-5 py-2.5 sm:py-4 bg-[#0d121c]">
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-lg font-bold tracking-tight text-white truncate">
              {spec.name}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs font-mono mt-0.5 tabular-nums">
              <span className="text-[#38bdf8]">{spec.modSuite}</span>
              {ic2Voltage && (
                <>
                  <span aria-hidden="true" className="text-[#475569]">·</span>
                  <span className="text-[#fbbf24] font-bold">{ic2Voltage}</span>
                </>
              )}
              <span aria-hidden="true" className="text-[#475569]">·</span>
              <span className={isPowered ? 'text-[#10b981]' : 'text-[#f87171]'}>
                {isPowered ? 'Online' : 'Standby / No RF'}
              </span>
              {hasMeLink && (
                <>
                  <span aria-hidden="true" className="text-[#475569]">·</span>
                  <span className="text-[#22d3ee]">AE Linked</span>
                </>
              )}
              <span aria-hidden="true" className="text-[#475569]">·</span>
              <span className="text-[#94a3b8]">
                ({machine.x}, {machine.y}, {machine.z})
              </span>
              {network && (
                <>
                  <span aria-hidden="true" className="text-[#475569]">·</span>
                  <span className="text-[#f59e0b]">
                    +{network.generationKw}/-{network.demandKw} GF/t
                  </span>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Machine Console"
            className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center rounded-lg text-[#94a3b8] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 p-3 sm:p-5 space-y-3 sm:space-y-4 overflow-y-auto overscroll-contain touch-pan-y">
          {isFtbRemakeMachine(machine.kind) && world && ftbRemakeSnapshot && (
            <FtbRemakeMachinePanel
              machine={machine}
              world={world}
              character={character}
              snapshot={ftbRemakeSnapshot}
              canControl={Boolean(isOwner || canControlInClaim)}
              onUpdateMachine={onUpdateMachine}
              onCollectHopper={onCollectHopper}
              onBotaniaInfuse={onBotaniaInfuse || (() => {})}
              onLoadMachineItem={onLoadMachineItem || (() => {})}
            />
          )}

          {/* Power & Telemetry Row */}
          {!isFtbRemakeMachine(machine.kind) && (
          <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-[#10141b] border border-[#2a323f] p-3">
            <div>
              <div className="text-[10px] font-mono uppercase text-[#8d9cb0]">Machine State</div>
              <button
                type="button"
                onClick={() => onUpdateMachine({ ...machine, enabled: !machine.enabled })}
                className={`mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                  machine.enabled
                    ? 'border-[#10b981] bg-[#10b981]/15 text-[#10b981]'
                    : 'border-[#475569] bg-[#1e2631] text-[#94a3b8]'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                {machine.enabled ? 'Enabled' : 'Paused'}
              </button>
            </div>

            <div>
              <div className="text-[10px] font-mono uppercase text-[#8d9cb0]">Grid Flux</div>
              <div className="mt-1 font-mono text-sm font-bold text-[#f59e0b]">
                {feStats.genFe > 0
                  ? `+${feStats.genFe} GF/t`
                  : feStats.demandFe > 0
                    ? `-${feStats.demandFe} GF/t`
                    : '0 GF/t'}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-mono uppercase text-[#8d9cb0]">Speed / Yield</div>
              <div className="mt-1 font-mono text-xs text-[#10b981]">
                {Math.round(augStats.speedMult * 100)}% Spd · +{augStats.yieldBonus} Bonus Yield
              </div>
            </div>

            <div>
              <div className="text-[10px] font-mono uppercase text-[#8d9cb0]">Cycle Progress</div>
              <div className="mt-1.5 w-full h-2.5 bg-[#1a202c] border border-[#2d3748]">
                <div
                  className="h-full bg-[#38bdf8] transition-all"
                  style={{ width: `${Math.min(100, machine.progress)}%` }}
                />
              </div>
            </div>
          </div>

          {/* 3-Slot FTB Machine Augment Addon Rack */}
          <div className="bg-[#121721] border border-[#2c3646] p-3 sm:p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f3f5f8]">
                <Sparkles className="w-4 h-4 text-[#f59e0b] shrink-0" />
                <span>Machine Augment Rack ({installedAugments.length}/3)</span>
              </div>
              <span className="hidden sm:inline text-[11px] font-mono text-[#94a3b8]">
                Click slot to eject · Click addon below to install
              </span>
            </div>

            {/* 3 Installed Augment Slots */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[0, 1, 2].map((slotIdx) => {
                const augId = installedAugments[slotIdx];
                const augSpec = augId ? AUGMENT_SPECS[augId] : null;
                return (
                  <div
                    key={slotIdx}
                    className={`p-2.5 border flex items-center justify-between ${
                      augSpec
                        ? 'border-[#38bdf8]/60 bg-[#172130]'
                        : 'border-dashed border-[#323c4d] bg-[#0e1219]'
                    }`}
                  >
                    {augSpec ? (
                      <>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#f3f5f8] truncate">
                            {augSpec.name}
                          </div>
                          <div className="text-[10px] font-mono text-[#38bdf8] truncate">
                            {augSpec.effectSummary}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveAugment(machine.id, slotIdx)}
                          title="Eject Augment to Backpack"
                          className="ml-1.5 px-2 py-1 text-[10px] font-mono bg-[#263040] hover:bg-[#ef4444] hover:text-white text-[#cbd5e1] cursor-pointer shrink-0"
                        >
                          Eject
                        </button>
                      </>
                    ) : (
                      <span className="text-[11px] font-mono text-[#64748b]">
                        Empty Augment Slot #{slotIdx + 1}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Available Augments in Backpack or ME Storage */}
            {installedAugments.length < 3 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
                {ALL_AUGMENT_IDS.map((augId) => {
                  const aSpec = AUGMENT_SPECS[augId];
                  const inBag = character.inventory[augId] || 0;
                  const inMe = storageInventory[augId] || 0;
                  const totalAvail = inBag + inMe;
                  return (
                    <button
                      key={augId}
                      type="button"
                      disabled={totalAvail <= 0}
                      onClick={() => onInstallAugment(machine.id, augId)}
                      className={`p-2 border text-left transition-colors ${
                        totalAvail > 0
                          ? 'border-[#334155] bg-[#18202c] hover:border-[#f59e0b] cursor-pointer'
                          : 'border-[#1e2633] bg-[#0f131a] opacity-50 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span style={{ color: aSpec.color }}>{aSpec.shortName}</span>
                        <span className="font-mono text-[10px] text-[#cbd5e1]">×{totalAvail}</span>
                      </div>
                      <div className="text-[10px] text-[#94a3b8] truncate mt-0.5">
                        {aSpec.name}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 1. HIGH-PRESSURE FIREWOOD & COAL BOILER CONSOLE */}
          {normKind === 'firewood_boiler' && (
            <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#f97316] font-semibold">
                  <Flame className="w-4 h-4" />
                  Coal &amp; Firewood Boiler Chamber ({COAL_BURN_SECONDS_PER_UNIT}s base burn)
                </span>
                <span className="font-mono text-[#e2e8f0]">
                  Burn: {Math.ceil(machine.coalFuelSeconds)}s · Queued Fuel: {machine.coalBuffer}
                </span>
              </div>
              {dayNight.weather.kind !== 'clear' && (
                <div className="flex items-center justify-between gap-2 border border-[#f59e0b]/40 bg-[#f59e0b]/10 px-3 py-2 text-[11px] text-[#fde68a]">
                  <span className="inline-flex items-center gap-1.5">
                    {dayNight.weather.kind === 'light_rain' ? (
                      <CloudRain className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                    ) : (
                      <CloudFog className="w-3.5 h-3.5 text-[#cbd5e1] shrink-0" />
                    )}
                    <span>
                      <strong>{dayNight.weather.label}</strong> reduces Solar output to{' '}
                      {Math.round(dayNight.solarEfficiency * 100)}% — boiler drawing{' '}
                      <strong>{dayNight.weather.boilerFuelBurnMultiplier.toFixed(2)}× backup fuel</strong>.
                    </span>
                  </span>
                </div>
              )}
              <div className="w-full h-2.5 bg-[#0c0f14] border border-[#2b3340]">
                <div
                  className="h-full bg-[#f97316] transition-all"
                  style={{
                    width: `${Math.min(100, (machine.coalFuelSeconds / COAL_BURN_SECONDS_PER_UNIT) * 100)}%`,
                  }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-xs text-[#9aa8bc]">
                  Available (Bag + Vault):{' '}
                  <strong className="text-[#f59e0b] font-mono">{availableFirewood} Firewood</strong> ·{' '}
                  <strong className="text-[#cbd5e1] font-mono">{availableCoal} Coal</strong>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={availableFirewood < 1}
                    onClick={() => onFeedFuel(machine.id, 'firewood_bundle', 1)}
                    className="bg-[#ea580c] disabled:opacity-40 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    +1 Firewood
                  </button>
                  <button
                    type="button"
                    disabled={availableFirewood < 1}
                    onClick={() =>
                      onFeedFuel(machine.id, 'firewood_bundle', Math.min(8, availableFirewood))
                    }
                    className="bg-[#f59e0b] disabled:opacity-40 px-3 py-1.5 text-xs font-semibold text-[#10141b] cursor-pointer"
                  >
                    +8 Firewood
                  </button>
                  <button
                    type="button"
                    disabled={availableCoal < 1}
                    onClick={() => onFeedFuel(machine.id, 'coal', Math.min(5, availableCoal))}
                    className="bg-[#263040] disabled:opacity-40 px-3 py-1.5 text-xs font-semibold text-[#e2e8f0] cursor-pointer"
                  >
                    +Coal
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 1B. SOLAR PANEL ARRAY WEATHER & EFFICIENCY CONSOLE */}
          {normKind === 'solar_array' && (
            <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#38bdf8] font-semibold">
                  {dayNight.weather.kind === 'light_rain' ? (
                    <CloudRain className="w-4 h-4 text-[#7dd3fc]" />
                  ) : dayNight.weather.kind === 'fog' ? (
                    <CloudFog className="w-4 h-4 text-[#cbd5e1]" />
                  ) : (
                    <Sun className="w-4 h-4 text-[#f59e0b]" />
                  )}
                  Solar Panel Photovoltaic Telemetry
                </span>
                <span className="font-mono text-[#f59e0b]">
                  +{feStats.genFe} / +{Math.round(spec.generationKw * augStats.feGenMult)} GF/t Peak
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-[11px] font-mono bg-[#0c1017] border border-[#263040] p-2.5 tabular-nums">
                <div>
                  <div className="text-[#8d9cb0] text-[10px]">Daylight Sun</div>
                  <div className="text-[#fbbf24] font-semibold mt-0.5">
                    {Math.round(dayNight.baseSolarEfficiency * 100)}%
                  </div>
                </div>
                <div>
                  <div className="text-[#8d9cb0] text-[10px]">Weather ({dayNight.weather.shortLabel})</div>
                  <div
                    className={`font-semibold mt-0.5 ${
                      dayNight.weather.kind === 'clear' ? 'text-[#10b981]' : 'text-[#7dd3fc]'
                    }`}
                  >
                    ×{Math.round(dayNight.weather.solarMultiplier * 100)}%
                  </div>
                </div>
                <div>
                  <div className="text-[#8d9cb0] text-[10px]">Net Solar Eff.</div>
                  <div className="text-[#38bdf8] font-semibold mt-0.5">
                    {Math.round(dayNight.solarEfficiency * 100)}%
                  </div>
                </div>
              </div>

              <div className="w-full h-2.5 bg-[#0c0f14] border border-[#2b3340]">
                <div
                  className={`h-full transition-all ${
                    dayNight.weather.kind === 'clear' ? 'bg-[#38bdf8]' : 'bg-[#f59e0b]'
                  }`}
                  style={{ width: `${Math.min(100, Math.round(dayNight.solarEfficiency * 100))}%` }}
                />
              </div>

              {dayNight.weather.kind !== 'clear' || dayNight.isNight ? (
                <p className="text-xs text-[#fde68a] bg-[#f59e0b]/10 border border-[#f59e0b]/35 px-3 py-2">
                  {dayNight.isNight
                    ? 'Nighttime: Solar generation offline (0%). Rely on Coal/Firewood Boilers and Flux Capacitor Banks until dawn.'
                    : `${dayNight.weather.label} active (${dayNight.weather.formattedTimeRemaining} left): Solar efficiency reduced to ${Math.round(dayNight.solarEfficiency * 100)}%. Keep backup Coal or Firewood loaded in your boilers to prevent brownouts.`}
                </p>
              ) : (
                <p className="text-xs text-[#9aa8bc]">
                  Clear skies: Operating at full daylight output. Light Rain reduces efficiency to 40% and Dense Fog reduces efficiency to 55%.
                </p>
              )}
            </div>
          )}

          {/* 2. POWAH! THERMO & NITRO REACTOR CONSOLE */}
          {normKind === 'powah_reactor' && (
            <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#ef4444] font-semibold">
                  <Zap className="w-4 h-4" />
                  Helio-Core Geothermal Reactor
                </span>
                <span className="font-mono text-[#f59e0b]">
                  Output: +{feStats.genFe} GF/t · Surge Fuel: {machine.coalFuelSeconds}s ({machine.coalBuffer} queued)
                </span>
              </div>
              <p className="text-xs text-[#9aa8bc]">
                Generates steady 150 GF/t geothermal power 24/7 (unaffected by weather or night), or surges to{' '}
                <strong className="text-[#ef4444]">540+ GF/t Overdrive Mode</strong> when fueled with Pyrosteel or Split Firewood.
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[#9aa8bc]">
                  Available (Bag + Vault): <strong className="text-[#f59e0b] font-mono">{availableBlazegold} Pyrosteel</strong> ·{' '}
                  <strong className="text-[#fb923c] font-mono">{availableFirewood} Firewood</strong>
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={availableBlazegold < 1}
                    onClick={() => onFeedFuel(machine.id, 'blazegold_ingot', 1)}
                    className="bg-[#ef4444] disabled:opacity-40 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    +1 Pyrosteel (90s Overdrive)
                  </button>
                  <button
                    type="button"
                    disabled={availableFirewood < 1}
                    onClick={() => onFeedFuel(machine.id, 'firewood_bundle', Math.min(4, availableFirewood))}
                    className="bg-[#f59e0b] disabled:opacity-40 px-3 py-1.5 text-xs font-semibold text-[#10141b] cursor-pointer"
                  >
                    +Firewood Boost
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 3. FLUX CAPACITOR BANK */}
          {normKind === 'flux_battery' && (
            <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[#9aa8bc]">Stored Grid Flux (GF)</span>
                <span className="font-mono text-[#38bdf8]">
                  {Math.round(machine.storedEnergy).toLocaleString()} / {feStats.maxEnergy.toLocaleString()} GF
                </span>
              </div>
              <div className="w-full h-3 bg-[#0c0f14] border border-[#2b3340]">
                <div
                  className="h-full bg-[#38bdf8] transition-all"
                  style={{
                    width: `${
                      feStats.maxEnergy > 0
                        ? Math.min(100, (machine.storedEnergy / feStats.maxEnergy) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* 4. FIREWOOD SPLITTER & SAWMILL RECIPE SELECTOR */}
          {normKind === 'firewood_splitter' && (() => {
            const activeRec =
              FIREWOOD_SPLITTER_RECIPES.find((r) => r.id === machine.selectedRecipeId) ??
              FIREWOOD_SPLITTER_RECIPES[0];
            const inBag = character.inventory[activeRec.inputId] || 0;
            const inVault =
              (storageInventory[activeRec.inputId] || 0) +
              (machine.containerInventory?.[activeRec.inputId] || 0);
            const inputMeta = ITEMS[activeRec.inputId];
            return (
              <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#f59e0b]">
                    Timber Splitter &amp; Sawmill Mode (+{augStats.yieldBonus} Auxiliary Sieve Bonus)
                  </div>
                  <span className="text-[10px] font-mono text-[#94a3b8]">
                    Auto-pulls from Vault, Chests &amp; Your Backpack
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0d1118] border border-[#263040] px-3 py-2 text-xs">
                  <span className="text-[#9aa8bc]">
                    {inputMeta?.name || activeRec.inputId}:{' '}
                    <strong className="text-[#22d3ee] font-mono">{inVault} Ready in Storage</strong>
                    {' · '}
                    <strong className="text-[#fbbf24] font-mono">{inBag} in Bag</strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={inBag < 1}
                      onClick={() =>
                        onStorageTransfer(machine.id, activeRec.inputId, Math.min(8, inBag))
                      }
                      className="bg-[#f59e0b] hover:bg-[#fbbf24] disabled:opacity-35 px-2.5 py-1 text-[11px] font-bold text-[#10141b] cursor-pointer"
                    >
                      +Load {Math.min(8, Math.max(1, inBag))} {inputMeta?.shortName || 'Input'}
                    </button>
                    {inBag > 8 && (
                      <button
                        type="button"
                        onClick={() => onStorageTransfer(machine.id, activeRec.inputId, inBag)}
                        className="bg-[#263040] hover:bg-[#334155] px-2.5 py-1 text-[11px] font-semibold text-[#e2e8f0] cursor-pointer"
                      >
                        Load All ({inBag})
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {FIREWOOD_SPLITTER_RECIPES.map((r) => {
                    const active = (machine.selectedRecipeId || FIREWOOD_SPLITTER_RECIPES[0].id) === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => onUpdateMachine({ ...machine, selectedRecipeId: r.id, progress: 0 })}
                        className={`p-2.5 text-left border text-xs flex flex-col gap-1.5 cursor-pointer ${
                          active
                            ? 'border-[#f59e0b] bg-[#242c3a] text-white'
                            : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-white">{r.name}</span>
                          {active && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#f59e0b]/20 text-[#fbbf24]">
                              ACTIVE RECIPE
                            </span>
                          )}
                        </div>
                        <RecipeFlowRow
                          inputs={[{ itemId: r.inputId, qty: r.inputQty }]}
                          outputId={r.outputId}
                          outputQty={r.outputQty + augStats.yieldBonus}
                          bonusOutputId={r.bonusOutputId}
                          bonusOutputQty={r.bonusOutputQty}
                          getOwnedCount={getCombinedCount}
                          compact
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* 5. ENDER IO SAG MILL / CRUSHER (ORE MULTIPLICATION) */}
          {normKind === 'sag_mill' && (
            <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#10b981]">
                  Rotary Ore Crusher Multiplication ({2 + augStats.yieldBonus}× Clump Yield per Raw Ore!)
                </span>
                <span className="text-[11px] font-mono text-[#94a3b8]">
                  Pulls from Vault, Chests &amp; Backpack
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateMachine({ ...machine, selectedRecipeId: null, progress: 0 })}
                  className={`p-2 text-left border text-xs flex items-center justify-between cursor-pointer ${
                    !machine.selectedRecipeId
                      ? 'border-[#10b981] bg-[#1a2826] text-white'
                      : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2]'
                  }`}
                >
                  <span className="font-semibold">Auto-Scan Any Available Ore</span>
                  {!machine.selectedRecipeId && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#10b981]/20 text-[#34d399]">
                      ACTIVE
                    </span>
                  )}
                </button>
                {SAG_MILL_RECIPES.map((r) => {
                  const active = machine.selectedRecipeId === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onUpdateMachine({ ...machine, selectedRecipeId: r.id, progress: 0 })}
                      className={`p-2.5 text-left border text-xs flex flex-col gap-1.5 cursor-pointer ${
                        active
                          ? 'border-[#10b981] bg-[#1a2826] text-white'
                          : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white">{r.name}</span>
                        {active && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#10b981]/20 text-[#34d399]">
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <RecipeFlowRow
                        inputs={[{ itemId: r.inputId, qty: r.inputQty }]}
                        outputId={r.outputId}
                        outputQty={r.outputQty + augStats.yieldBonus}
                        getOwnedCount={getCombinedCount}
                        compact
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. INDUCTION ALLOY SMELTER */}
          {normKind === 'alloy_smelter' && (() => {
            const activeRec =
              SMELT_RECIPES.find((r) => r.id === machine.selectedRecipeId) ?? SMELT_RECIPES[0];
            const bagInputs = [
              { itemId: activeRec.inputId, bagQty: character.inventory[activeRec.inputId] || 0 },
              ...(activeRec.secondaryInputId
                ? [
                    {
                      itemId: activeRec.secondaryInputId,
                      bagQty: character.inventory[activeRec.secondaryInputId] || 0,
                    },
                  ]
                : []),
            ].filter((x) => x.bagQty > 0);
            return (
              <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#f97316]">
                    Induction Alloy Smelter Recipe (Ingots, Alloys &amp; Kiln-Treated Timber Planks)
                  </span>
                  {bagInputs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        for (const entry of bagInputs) {
                          onStorageTransfer(machine.id, entry.itemId, Math.min(16, entry.bagQty));
                        }
                      }}
                      className="bg-[#f97316] hover:bg-[#fb923c] px-2.5 py-1 text-[11px] font-bold text-[#10141b] cursor-pointer"
                    >
                      Load Recipe Inputs from Bag
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={machineRecipeSearch}
                    onChange={(e) => setMachineRecipeSearch(e.target.value)}
                    placeholder="Search Alloy Smelter recipes by name, output, or ingredient..."
                    className="w-full bg-[#0d1117] border border-[#2b3340] pl-8 pr-7 py-1.5 text-xs text-white focus:outline-none focus:border-[#f97316]"
                  />
                  {machineRecipeSearch && (
                    <button
                      type="button"
                      onClick={() => setMachineRecipeSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2 max-h-60 overflow-y-auto pr-1">
                  {SMELT_RECIPES.filter((r) => {
                    const q = machineRecipeSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      r.name.toLowerCase().includes(q) ||
                      (ITEMS[r.outputId]?.name || '').toLowerCase().includes(q) ||
                      (ITEMS[r.inputId]?.name || '').toLowerCase().includes(q) ||
                      (r.secondaryInputId &&
                        (ITEMS[r.secondaryInputId]?.name || '').toLowerCase().includes(q))
                    );
                  }).map((r) => {
                    const active = (machine.selectedRecipeId || SMELT_RECIPES[0].id) === r.id;
                    const inputs = [
                      { itemId: r.inputId, qty: r.inputQty },
                      ...(r.secondaryInputId && r.secondaryInputQty
                        ? [{ itemId: r.secondaryInputId, qty: r.secondaryInputQty }]
                        : []),
                    ];
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => onUpdateMachine({ ...machine, selectedRecipeId: r.id, progress: 0 })}
                        className={`p-2.5 text-left border text-xs flex flex-col gap-1.5 cursor-pointer ${
                          active
                            ? 'border-[#f59e0b] bg-[#242c3a] text-white'
                            : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-white truncate">{r.name}</span>
                          {active && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#f59e0b]/20 text-[#fbbf24]">
                              ACTIVE
                            </span>
                          )}
                        </div>
                        <RecipeFlowRow
                          inputs={inputs}
                          outputId={r.outputId}
                          outputQty={r.outputQty + augStats.yieldBonus}
                          getOwnedCount={getCombinedCount}
                          compact
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* 7. AE2 MOLECULAR ASSEMBLER */}
          {normKind === 'molecular_assembler' && (() => {
            const isQueueMode = !machine.selectedRecipeId;
            const activeRec = machine.selectedRecipeId
              ? findAutocraftRecipe(machine.selectedRecipeId)
              : null;
            const bagInputs = activeRec
              ? activeRec.inputs
                  .map((inp) => ({
                    itemId: inp.itemId,
                    bagQty: character.inventory[inp.itemId] || 0,
                  }))
                  .filter((x) => x.bagQty > 0)
              : [];
            const activeQueueCount = (world?.ae2CraftQueue || []).length;
            const filteredCraftRecipes = ALL_AUTOCRAFT_RECIPES.filter((r) => {
              const q = machineRecipeSearch
                .trim()
                .toLowerCase()
                .replace(/\bmolecule\b/g, 'molecular')
                .replace(/\b(?:virtex|vertex)\b/g, 'virex');
              if (!q) return true;
              return (
                r.name.toLowerCase().includes(q) ||
                (ITEMS[r.outputId]?.name || '').toLowerCase().includes(q) ||
                r.outputId.replace(/_/g, ' ').toLowerCase().includes(q) ||
                r.inputs.some((inp) =>
                  (ITEMS[inp.itemId]?.name || inp.itemId).toLowerCase().includes(q)
                )
              );
            });
            return (
              <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#a855f7]">
                    {isQueueMode
                      ? 'Mode: AE2 Autocraft Queue & Auto-Stock (Auto)'
                      : `Dedicated Continuous Recipe: ${ITEMS[activeRec?.outputId || 'wood_planks']?.name || activeRec?.name || machine.selectedRecipeId}`}
                  </div>
                  {bagInputs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        for (const entry of bagInputs) {
                          onStorageTransfer(machine.id, entry.itemId, Math.min(16, entry.bagQty));
                        }
                      }}
                      className="bg-[#a855f7] hover:bg-[#c084fc] px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                    >
                      Load Inputs from Bag
                    </button>
                  )}
                </div>

                {/* AE2 Queue Mode (Auto) toggle */}
                <button
                  type="button"
                  onClick={() => onUpdateMachine({ ...machine, selectedRecipeId: null, progress: 0 })}
                  className={`w-full p-2.5 text-left border text-xs flex items-center justify-between gap-2 cursor-pointer ${
                    isQueueMode
                      ? 'border-[#22d3ee] bg-[#132533] text-white'
                      : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2] hover:border-[#22d3ee]/60'
                  }`}
                >
                  <div>
                    <div className="font-semibold text-white">
                      AE2 Autocraft Queue Mode (Recommended)
                    </div>
                    <div className="text-[11px] text-[#94a3b8]">
                      Executes AE2 Terminal &amp; ME Controller queued jobs + Auto-Stock ({activeQueueCount} active queued) with recursive sub-crafting.
                    </div>
                  </div>
                  {isQueueMode && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#22d3ee]/20 text-[#22d3ee] shrink-0">
                      ACTIVE
                    </span>
                  )}
                </button>

                <div className="text-[11px] text-[#94a3b8]">
                  Or pick a dedicated recipe below to continuously craft it while powered:
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={machineRecipeSearch}
                    onChange={(e) => setMachineRecipeSearch(e.target.value)}
                    placeholder="Search crafting recipes by name, item, or ingredient..."
                    className="w-full bg-[#0d1117] border border-[#2b3340] pl-8 pr-7 py-1.5 text-xs text-white focus:outline-none focus:border-[#a855f7]"
                  />
                  {machineRecipeSearch && (
                    <button
                      type="button"
                      onClick={() => setMachineRecipeSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2 max-h-60 overflow-y-auto pr-1">
                  {filteredCraftRecipes.slice(0, 80).map((r) => {
                    const active = machine.selectedRecipeId === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => onUpdateMachine({ ...machine, selectedRecipeId: r.id, progress: 0 })}
                        className={`p-2.5 text-left border text-xs flex flex-col gap-1.5 cursor-pointer ${
                          active
                            ? 'border-[#a855f7] bg-[#231d33] text-white'
                            : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2]'
                        }`}
                      >
                        <div className="font-semibold flex justify-between items-center gap-2">
                          <span className="truncate text-white">{ITEMS[r.outputId]?.name || r.name}</span>
                          {active && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#a855f7]/25 text-[#d8b4fe]">
                              ACTIVE
                            </span>
                          )}
                        </div>
                        <RecipeFlowRow
                          inputs={r.inputs}
                          outputId={r.outputId}
                          outputQty={r.outputQty}
                          getOwnedCount={getCombinedCount}
                          compact
                        />
                      </button>
                    );
                  })}
                  {filteredCraftRecipes.length === 0 && (
                    <div className="py-3 text-center text-xs text-[#94a3b8]">
                      No crafting recipes match "{machineRecipeSearch}".
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* 7B. ORE PURIFIER CHAMBER (3x ORE ENRICHMENT) */}
          {normKind === 'enrichment_chamber' && (
            <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-2.5">
              <div className="text-xs font-semibold text-[#22d3ee]">
                Ore Purifier Chamber (3× Ore Purification + {augStats.yieldBonus} Bonus)
              </div>
              <div className="grid grid-cols-1 gap-2">
                {ENRICHMENT_RECIPES.map((r) => {
                  const active = (machine.selectedRecipeId || ENRICHMENT_RECIPES[0].id) === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onUpdateMachine({ ...machine, selectedRecipeId: r.id, progress: 0 })}
                      className={`p-2.5 text-left border text-xs flex flex-col gap-1.5 cursor-pointer ${
                        active
                          ? 'border-[#22d3ee] bg-[#152532] text-white'
                          : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2]'
                      }`}
                    >
                      <span className="font-semibold text-white">{r.name}</span>
                      <RecipeFlowRow
                        inputs={[{ itemId: r.inputId, qty: r.inputQty }]}
                        outputId={r.outputId}
                        outputQty={r.outputQty + augStats.yieldBonus}
                        getOwnedCount={getCombinedCount}
                        compact
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 7C. ALCHEMICAL BREWER (RPG COMBAT ELIXIRS) */}
          {normKind === 'alchemical_brewer' && (
            <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-2.5">
              <div className="text-xs font-semibold text-[#22c55e]">
                Alchemical Brewer — RPG Combat Elixir Distillation
              </div>
              <div className="grid grid-cols-1 gap-2">
                {ALCHEMICAL_RECIPES.map((r) => {
                  const active = (machine.selectedRecipeId || ALCHEMICAL_RECIPES[0].id) === r.id;
                  const inputs = [
                    { itemId: r.inputId, qty: r.inputQty },
                    ...(r.secondaryInputId && r.secondaryInputQty
                      ? [{ itemId: r.secondaryInputId, qty: r.secondaryInputQty }]
                      : []),
                  ];
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onUpdateMachine({ ...machine, selectedRecipeId: r.id, progress: 0 })}
                      className={`p-2.5 text-left border text-xs flex flex-col gap-1.5 cursor-pointer ${
                        active
                          ? 'border-[#22c55e] bg-[#152820] text-white'
                          : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2]'
                      }`}
                    >
                      <span className="font-semibold text-white">{r.name}</span>
                      <RecipeFlowRow
                        inputs={inputs}
                        outputId={r.outputId}
                        outputQty={r.outputQty + augStats.yieldBonus}
                        getOwnedCount={getCombinedCount}
                        compact
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 7D. SOUL EXTRACTOR (SOUL CORES, XP TOMES & BOSS KEYS) */}
          {normKind === 'soul_extractor' && (
            <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-2.5">
              <div className="text-xs font-semibold text-[#a855f7]">
                Soul Extractor — Refine Monster Essence into Soul Cores, XP Tomes &amp; Boss Keys
              </div>
              <div className="grid grid-cols-1 gap-2">
                {SOUL_RECIPES.map((r) => {
                  const active = (machine.selectedRecipeId || SOUL_RECIPES[0].id) === r.id;
                  const inputs = [
                    { itemId: r.inputId, qty: r.inputQty },
                    ...(r.secondaryInputId && r.secondaryInputQty
                      ? [{ itemId: r.secondaryInputId, qty: r.secondaryInputQty }]
                      : []),
                  ];
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onUpdateMachine({ ...machine, selectedRecipeId: r.id, progress: 0 })}
                      className={`p-2.5 text-left border text-xs flex flex-col gap-1.5 cursor-pointer ${
                        active
                          ? 'border-[#a855f7] bg-[#211832] text-white'
                          : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2]'
                      }`}
                    >
                      <span className="font-semibold text-white">{r.name}</span>
                      <RecipeFlowRow
                        inputs={inputs}
                        outputId={r.outputId}
                        outputQty={r.outputQty}
                        getOwnedCount={getCombinedCount}
                        compact
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 7E. MANA CONDENSER (FE -> MANA CRYSTALS & INSTANT MANA REFILL) */}
          {normKind === 'mana_condenser' && (
            <div className="bg-[#12161e] border border-[#38bdf8]/40 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#38bdf8]">
                  Aether Mana Condenser — Passive Mana Crystal Synthesis
                </div>
                {onAbsorbMana && (
                  <button
                    type="button"
                    disabled={!isPowered}
                    onClick={() => onAbsorbMana(machine.id)}
                    className="min-h-[38px] bg-[#38bdf8] hover:bg-[#7dd3fc] disabled:opacity-35 px-3 py-1.5 text-xs font-bold text-[#071520] cursor-pointer"
                  >
                    Channel Full Mana Recharge
                  </button>
                )}
              </div>
              <p className="text-xs text-[#94a3b8]">
                Continuously condenses Grid Flux into <strong>Mana Crystals</strong> in the output hopper (or Vault Drive) and refills your personal Arcane Mana pool on demand while online.
              </p>
            </div>
          )}

          {/* 7F. HYDROPONIC PLANTER (PASSIVE MYSTIC HERBS & RAW CROPS) */}
          {normKind === 'botany_pot' && (
            <div className="bg-[#12161e] border border-[#10b981]/40 p-4 space-y-1.5">
              <div className="text-xs font-semibold text-[#10b981]">
                Hydroponic Planter — Mystic Herb &amp; Raw Crop Cultivation
              </div>
              <p className="text-xs text-[#94a3b8]">
                Grows <strong>Mystic Herbs</strong>, raw <strong>Wheat &amp; Potatoes</strong>, and Mana Crystals automatically using minimal Grid Flux. Cook raw crops in a Foundry Auto-Cooker or Campfire Kitchen.
              </p>
            </div>
          )}

          {/* 7F2. FOUNDRY AUTO-COOKER (MAX 4 — AUTO-COOKS MEALS INTO BASE STORAGE) */}
          {normKind === 'auto_cooker' && (
            <div className="bg-[#12161e] border border-[#f97316]/45 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#fb923c]">
                  Foundry Auto-Cooker — Automatic Base Kitchen
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 border border-[#f97316]/40 bg-[#f97316]/15 text-[#fdba74]">
                  Max {MAX_AUTO_COOKERS_PER_PLAYER} per player · Direct Base Storage Link
                </span>
              </div>
              <p className="text-xs text-[#94a3b8]">
                Automatically pulls raw crops &amp; meats from <strong>Base Storage</strong>, adjacent <strong>Chests</strong>, and your <strong>Backpack</strong>, and deposits cooked meals straight into <strong>Base Storage</strong>. Pick <strong>Auto-Cook Any Raw Food</strong> or lock a specific dish below.
              </p>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateMachine({ ...machine, selectedRecipeId: null, progress: 0 })}
                  className={`p-2 text-left border text-xs flex items-center justify-between cursor-pointer ${
                    !machine.selectedRecipeId
                      ? 'border-[#f97316] bg-[#2a1912] text-white'
                      : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2]'
                  }`}
                >
                  <span className="font-semibold">Auto-Cook Any Available Raw Food</span>
                  {!machine.selectedRecipeId && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#f97316]/20 text-[#fdba74]">
                      ACTIVE
                    </span>
                  )}
                </button>
                {AUTO_COOKER_RECIPES.map((r) => {
                  const active = machine.selectedRecipeId === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onUpdateMachine({ ...machine, selectedRecipeId: r.id, progress: 0 })}
                      className={`p-2.5 text-left border text-xs flex flex-col gap-1.5 cursor-pointer ${
                        active
                          ? 'border-[#f97316] bg-[#2a1912] text-white'
                          : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white">{r.name}</span>
                        {active && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#f97316]/20 text-[#fdba74]">
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <RecipeFlowRow
                        inputs={[{ itemId: r.inputId, qty: r.inputQty }]}
                        outputId={r.outputId}
                        outputQty={r.outputQty + augStats.yieldBonus}
                        getOwnedCount={getCombinedCount}
                        compact
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 7G. ARTIFICER SMELTERY FORGE */}
          {normKind === 'tinkers_forge' && (
            <div className="bg-[#12161e] border border-[#f59e0b]/40 p-4 space-y-3">
              <div className="text-xs font-semibold text-[#fbbf24]">
                Artificer Smeltery Forge — Gear Rarity &amp; Modifier Socketing
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Weapon Rarity Upgrade */}
                <div className="border border-[#2b3340] bg-[#161c27] p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">Weapon Rarity</span>
                    <span className="font-mono font-bold" style={{ color: weaponRaritySpec.color }}>
                      {weaponRaritySpec.label} ({Math.round(weaponRaritySpec.damageMultiplier * 100)}% DMG)
                    </span>
                  </div>
                  {nextWeaponRarity ? (
                    <>
                      <div className="text-[11px] font-mono text-[#94a3b8] space-y-0.5">
                        <div className="text-[#fbbf24]">
                          Next: {nextWeaponRarity.label} ({nextWeaponRarity.upgradeCoinCost} Coins)
                        </div>
                        <div className="flex flex-wrap gap-x-2">
                          {nextWeaponRarity.upgradeInputs.map((inp) => {
                            const have = getCombinedCount(inp.itemId);
                            return (
                              <span
                                key={inp.itemId}
                                className={have >= inp.qty ? 'text-[#10b981]' : 'text-[#f87171]'}
                              >
                                {inp.qty} {ITEMS[inp.itemId]?.shortName} ({have})
                              </span>
                            );
                          })}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={
                          !onUpgradeGearRarity ||
                          character.credits < nextWeaponRarity.upgradeCoinCost ||
                          nextWeaponRarity.upgradeInputs.some(
                            (inp) => getCombinedCount(inp.itemId) < inp.qty
                          )
                        }
                        onClick={() => onUpgradeGearRarity?.('weapon')}
                        className="w-full min-h-[38px] bg-[#f59e0b] hover:bg-[#fbbf24] disabled:opacity-35 px-3 py-1.5 text-xs font-bold text-[#10141b] cursor-pointer"
                      >
                        Reforge Weapon → {nextWeaponRarity.label}
                      </button>
                    </>
                  ) : (
                    <div className="text-[11px] font-mono text-[#10b981]">Max Mythic Tier Reached</div>
                  )}
                </div>

                {/* Armor Rarity Upgrade */}
                <div className="border border-[#2b3340] bg-[#161c27] p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">Armor Rarity</span>
                    <span className="font-mono font-bold" style={{ color: armorRaritySpec.color }}>
                      {armorRaritySpec.label} (+{Math.round(armorRaritySpec.defenseBonus * 100)}% DEF)
                    </span>
                  </div>
                  {nextArmorRarity ? (
                    <>
                      <div className="text-[11px] font-mono text-[#94a3b8] space-y-0.5">
                        <div className="text-[#fbbf24]">
                          Next: {nextArmorRarity.label} ({nextArmorRarity.upgradeCoinCost} Coins)
                        </div>
                        <div className="flex flex-wrap gap-x-2">
                          {nextArmorRarity.upgradeInputs.map((inp) => {
                            const have = getCombinedCount(inp.itemId);
                            return (
                              <span
                                key={inp.itemId}
                                className={have >= inp.qty ? 'text-[#10b981]' : 'text-[#f87171]'}
                              >
                                {inp.qty} {ITEMS[inp.itemId]?.shortName} ({have})
                              </span>
                            );
                          })}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={
                          !onUpgradeGearRarity ||
                          character.credits < nextArmorRarity.upgradeCoinCost ||
                          nextArmorRarity.upgradeInputs.some(
                            (inp) => getCombinedCount(inp.itemId) < inp.qty
                          )
                        }
                        onClick={() => onUpgradeGearRarity?.('armor')}
                        className="w-full min-h-[38px] bg-[#38bdf8] hover:bg-[#7dd3fc] disabled:opacity-35 px-3 py-1.5 text-xs font-bold text-[#071520] cursor-pointer"
                      >
                        Reinforce Armor → {nextArmorRarity.label}
                      </button>
                    </>
                  ) : (
                    <div className="text-[11px] font-mono text-[#10b981]">Max Mythic Tier Reached</div>
                  )}
                </div>
              </div>

              {/* Tinkers Modifiers */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono uppercase text-[#94a3b8]">
                  Artificer Gear Modifiers ({installedTinkers.length}/{TINKERS_MODIFIERS.length} Socketed)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {TINKERS_MODIFIERS.map((mod) => {
                    const installed = installedTinkers.includes(mod.id);
                    const canAfford =
                      character.credits >= mod.coinCost &&
                      mod.inputs.every((inp) => getCombinedCount(inp.itemId) >= inp.qty);
                    return (
                      <div
                        key={mod.id}
                        className="border border-[#2b3340] bg-[#161c27] p-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">{mod.name}</div>
                          <div className="text-[10px] text-[#38bdf8]">{mod.effectLabel}</div>
                          <div className="text-[10px] font-mono text-[#94a3b8] mt-0.5">
                            {mod.coinCost}c ·{' '}
                            {mod.inputs
                              .map((i) => `${i.qty} ${ITEMS[i.itemId]?.shortName}`)
                              .join(' + ')}
                          </div>
                        </div>
                        {installed ? (
                          <span className="font-mono text-[10px] text-[#10b981] shrink-0">ACTIVE</span>
                        ) : (
                          <button
                            type="button"
                            disabled={!onSocketTinkersModifier || !canAfford}
                            onClick={() => onSocketTinkersModifier?.(mod.id)}
                            className="min-h-[34px] bg-[#10b981] disabled:opacity-35 px-2.5 py-1 text-[11px] font-bold text-[#06130e] cursor-pointer shrink-0"
                          >
                            Socket
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 7H. RUNIC INFUSER (RUNE SYNTHESIS + UNLOCK SPELLS + RUNIC ENCHANTS) */}
          {normKind === 'runic_infuser' && (
            <div className="bg-[#12161e] border border-[#a855f7]/45 p-4 space-y-3">
              <div className="text-xs font-semibold text-[#c084fc]">
                Runic Infuser Altar — Auto-Inscribe Runes, Unlock Spells &amp; Enchants
              </div>

              {/* Automated Rune Recipe */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {RUNIC_RECIPES.map((r) => {
                  const active = (machine.selectedRecipeId || RUNIC_RECIPES[0].id) === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onUpdateMachine({ ...machine, selectedRecipeId: r.id, progress: 0 })}
                      className={`p-2 text-left border text-xs flex flex-col cursor-pointer ${
                        active
                          ? 'border-[#a855f7] bg-[#211832] text-white'
                          : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2]'
                      }`}
                    >
                      <span className="font-semibold">{r.name}</span>
                      <span className="font-mono text-[10px] text-[#c084fc] mt-0.5">
                        {r.inputQty} {ITEMS[r.inputId].shortName}
                        {r.secondaryInputId
                          ? ` + ${r.secondaryInputQty} ${ITEMS[r.secondaryInputId].shortName}`
                          : ''}{' '}
                        → {r.outputQty}× {ITEMS[r.outputId].shortName}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Unlock 3D Arcane Spells */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono uppercase text-[#94a3b8]">
                  Inscribe New 3D Spells ({unlockedSpells.length}/{SPELL_LIST.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {SPELL_LIST.filter((s) => !s.starterUnlocked).map((spell) => {
                    const owned = unlockedSpells.includes(spell.id);
                    const haveRunes = getCombinedCount('arcane_rune');
                    const haveMana = getCombinedCount('mana_crystal');
                    const canUnlock =
                      character.credits >= spell.unlockCostCoins &&
                      haveRunes >= spell.unlockCostRunes &&
                      haveMana >= spell.unlockCostManaCrystals;
                    return (
                      <div
                        key={spell.id}
                        className="border border-[#2b3340] bg-[#161c27] p-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">{spell.name}</div>
                          <div className="text-[10px] font-mono text-[#94a3b8]">
                            {spell.unlockCostCoins}c · {spell.unlockCostRunes} Runes ·{' '}
                            {spell.unlockCostManaCrystals} Mana Cry.
                          </div>
                        </div>
                        {owned ? (
                          <span className="font-mono text-[10px] text-[#10b981] shrink-0">LEARNED</span>
                        ) : (
                          <button
                            type="button"
                            disabled={!onUnlockSpell || !canUnlock}
                            onClick={() => onUnlockSpell?.(spell.id)}
                            className="min-h-[34px] bg-[#a855f7] disabled:opacity-35 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer shrink-0"
                          >
                            Learn
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Runic Enchants */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono uppercase text-[#94a3b8]">
                  Permanent Runic Enchants ({installedEnchants.length}/{RUNIC_ENCHANTS.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {RUNIC_ENCHANTS.map((enc) => {
                    const active = installedEnchants.includes(enc.id);
                    const canApply =
                      character.credits >= enc.coinCost &&
                      enc.inputs.every((i) => getCombinedCount(i.itemId) >= i.qty);
                    return (
                      <div
                        key={enc.id}
                        className="border border-[#2b3340] bg-[#161c27] p-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">{enc.name}</div>
                          <div className="text-[10px] text-[#38bdf8]">{enc.effectLabel}</div>
                          <div className="text-[10px] font-mono text-[#94a3b8]">
                            {enc.coinCost}c ·{' '}
                            {enc.inputs.map((i) => `${i.qty} ${ITEMS[i.itemId]?.shortName}`).join(' + ')}
                          </div>
                        </div>
                        {active ? (
                          <span className="font-mono text-[10px] text-[#10b981] shrink-0">BOUND</span>
                        ) : (
                          <button
                            type="button"
                            disabled={!onApplyRunicEnchant || !canApply}
                            onClick={() => onApplyRunicEnchant?.(enc.id)}
                            className="min-h-[34px] bg-[#38bdf8] disabled:opacity-35 px-2.5 py-1 text-[11px] font-bold text-[#071520] cursor-pointer shrink-0"
                          >
                            Enchant
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 7I. WAYSTONE OBELISK & DIMENSION PORTALS */}
          {(normKind === 'waystone' ||
            normKind === 'nether_portal' ||
            normKind === 'twilight_portal') && (
            <div className="bg-[#12161e] border border-[#22d3ee]/45 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 text-xs">
                <div className="font-semibold text-[#22d3ee]">{spec.name}</div>
                <p className="text-[#94a3b8]">{spec.description}</p>
              </div>
              {normKind === 'waystone' ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWaystones?.();
                  }}
                  className="min-h-[40px] bg-[#22d3ee] hover:bg-[#38bdf8] px-4 py-2 text-xs font-bold text-[#06131a] cursor-pointer"
                >
                  Open Warp Obelisks &amp; Fast Travel
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const targetDim: DimensionId =
                      normKind === 'nether_portal' ? 'nether' : 'twilight';
                    onClose();
                    onTravelDimension?.(targetDim);
                  }}
                  className="min-h-[40px] bg-[#a855f7] hover:bg-[#c084fc] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Enter {normKind === 'nether_portal' ? 'Ashen Caldera' : 'Starveil Canopy'}
                </button>
              )}
            </div>
          )}

          {/* 7J. SKYBLOCK EX NIHILO: OAK & STONE BARREL */}
          {(normKind === 'oak_barrel' || normKind === 'stone_barrel') && (() => {
            const isStone = normKind === 'stone_barrel';
            const compostPct = Math.min(100, Math.round(machine.compostPct || 0));
            const fluidMb = Math.round(machine.fluidMb || 0);
            const fluidKind = machine.fluidKind || 'water';
            const organicAvail = (Object.keys(BARREL_COMPOST_VALUES) as ResourceItemId[]).reduce(
              (acc, id) => acc + getCombinedCount(id),
              0
            );
            const dustAvail = getCombinedCount('dust');
            const sandAvail = getCombinedCount('sand');
            const sporesAvail = getCombinedCount('ancient_spores');
            const waterBuckets = getCombinedCount('water_bucket');
            const lavaBuckets = getCombinedCount('lava_bucket');
            return (
              <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#f59e0b]">
                    {isStone ? 'Ex Nihilo Stone Barrel (Lava & Alloy Alchemy)' : 'Ex Nihilo Oak Barrel (Composter & Rain Collector)'}
                  </span>
                  <span className="font-mono text-[#38bdf8] tabular-nums">
                    Fluid: {fluidMb.toLocaleString()} / 2,000 mB {fluidMb > 0 ? `(${fluidKind.replace('_', ' ')})` : 'Empty'}
                  </span>
                </div>

                {!isStone && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-mono tabular-nums">
                      <span className="text-[#94a3b8]">Compost Progress → 1× Dirt Block</span>
                      <span className="text-[#22c55e]">{compostPct}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-[#0c0f14] border border-[#2b3340]">
                      <div className="h-full bg-[#22c55e] transition-all" style={{ width: `${compostPct}%` }} />
                    </div>
                  </div>
                )}

                <div className="w-full h-2.5 bg-[#0c0f14] border border-[#2b3340]">
                  <div
                    className="h-full transition-all"
                    style={{
                      width: `${Math.min(100, (fluidMb / 2000) * 100)}%`,
                      backgroundColor:
                        fluidKind === 'lava'
                          ? '#f97316'
                          : fluidKind === 'witch_water'
                            ? '#a855f7'
                            : '#38bdf8',
                    }}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {!isStone && (
                    <button
                      type="button"
                      disabled={!onBarrelAction || organicAvail <= 0}
                      onClick={() => onBarrelAction?.(machine.id, 'compost')}
                      className="min-h-[38px] bg-[#16a34a] hover:bg-[#22c55e] disabled:opacity-35 px-3 py-1.5 font-bold text-[#05140a] cursor-pointer"
                    >
                      Compost Leaves / Sapling ({organicAvail} avail)
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!onBarrelAction || waterBuckets <= 0 || fluidMb >= 2000}
                    onClick={() => onBarrelAction?.(machine.id, 'fill_water')}
                    className="min-h-[38px] bg-[#0284c7] hover:bg-[#38bdf8] disabled:opacity-35 px-3 py-1.5 font-bold text-white cursor-pointer"
                  >
                    Pour Water Bucket ({waterBuckets})
                  </button>
                  {isStone && (
                    <button
                      type="button"
                      disabled={!onBarrelAction || lavaBuckets <= 0 || fluidMb >= 2000}
                      onClick={() => onBarrelAction?.(machine.id, 'fill_lava')}
                      className="min-h-[38px] bg-[#ea580c] hover:bg-[#f97316] disabled:opacity-35 px-3 py-1.5 font-bold text-white cursor-pointer"
                    >
                      Pour Lava Bucket ({lavaBuckets})
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!onBarrelAction || fluidKind !== 'water' || fluidMb < 1000 || dustAvail < 1}
                    onClick={() => onBarrelAction?.(machine.id, 'make_clay')}
                    className="min-h-[38px] bg-[#334155] hover:bg-[#475569] disabled:opacity-35 px-3 py-1.5 font-semibold text-[#e2e8f0] cursor-pointer"
                  >
                    1,000 mB Water + Dust → 2× Clay ({dustAvail})
                  </button>
                  <button
                    type="button"
                    disabled={!onBarrelAction || fluidKind !== 'water' || fluidMb < 1000 || sporesAvail < 1}
                    onClick={() => onBarrelAction?.(machine.id, 'make_witch_water')}
                    className="min-h-[38px] bg-[#7e22ce] hover:bg-[#a855f7] disabled:opacity-35 px-3 py-1.5 font-semibold text-white cursor-pointer"
                  >
                    Water + Ancient Spores → Witch Water ({sporesAvail})
                  </button>
                  <button
                    type="button"
                    disabled={!onBarrelAction || fluidKind !== 'witch_water' || fluidMb < 1000 || sandAvail < 1}
                    onClick={() => onBarrelAction?.(machine.id, 'make_soul_sand')}
                    className="min-h-[38px] bg-[#581c87] hover:bg-[#7e22ce] disabled:opacity-35 px-3 py-1.5 font-semibold text-[#f3e8ff] cursor-pointer"
                  >
                    Witch Water + Sand → 2× Soul Sand ({sandAvail})
                  </button>
                  {isStone && (
                    <button
                      type="button"
                      disabled={!onBarrelAction || fluidKind !== 'lava' || fluidMb < 1000 || waterBuckets < 1}
                      onClick={() => onBarrelAction?.(machine.id, 'make_obsidian')}
                      className="min-h-[38px] bg-[#1e1b4b] hover:bg-[#312e81] border border-[#6366f1]/50 disabled:opacity-35 px-3 py-1.5 font-semibold text-[#c7d2fe] cursor-pointer"
                    >
                      Lava + Water Bucket → 2× Obsidian
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!onBarrelAction || fluidMb < 1000 || getCombinedCount('empty_bucket') < 1}
                    onClick={() => onBarrelAction?.(machine.id, 'collect_fluid')}
                    className="min-h-[38px] bg-[#1e2631] hover:bg-[#334155] border border-[#475569] disabled:opacity-35 px-3 py-1.5 font-semibold text-[#cbd5e1] cursor-pointer"
                  >
                    Scoop 1,000 mB w/ Empty Bucket ({getCombinedCount('empty_bucket')})
                  </button>
                </div>
              </div>
            );
          })()}

          {/* 7K. SKYBLOCK EX NIHILO: MANUAL SIEVE & HEAVY AUTO-SIEVE */}
          {(normKind === 'sieve' || normKind === 'auto_sieve') && (() => {
            const activeMesh: SieveMeshTier = machine.meshTier || 'string';
            const meshSpec = SIEVE_MESH_SPECS[activeMesh];
            const activeInput: SieveInputKind = machine.sieveInputKind || 'gravel';
            const unlockedDrops = getUnlockedSieveDrops(activeInput, activeMesh);
            const inputAvail = getCombinedCount(activeInput);
            return (
              <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#38bdf8]">
                    {normKind === 'auto_sieve'
                      ? 'Heavy Auto-Sieve (Continuous Ore Extraction)'
                      : 'Ex Nihilo Manual Sieve (Zero-Power Sifting)'}
                  </span>
                  <span className="font-mono text-[#f59e0b] tabular-nums">
                    Installed Mesh: {meshSpec.name} ({meshSpec.speedMult}× Spd · +{meshSpec.bonusRolls} Bonus Rolls)
                  </span>
                </div>

                {/* Mesh Upgrade Selector */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono uppercase text-[#94a3b8]">
                    Mesh Tier Rack (Install higher meshes from Backpack or Vault)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {SIEVE_MESH_ORDER.map((tier) => {
                      const mSpec = SIEVE_MESH_SPECS[tier];
                      const isActive = activeMesh === tier;
                      const owned = getCombinedCount(mSpec.itemId);
                      return (
                        <button
                          key={tier}
                          type="button"
                          disabled={isActive || (tier !== 'string' && owned <= 0)}
                          onClick={() => onInstallSieveMesh?.(machine.id, tier)}
                          className={`p-2 border text-left text-xs transition-colors ${
                            isActive
                              ? 'border-[#38bdf8] bg-[#162736] text-white cursor-default'
                              : owned > 0 || tier === 'string'
                                ? 'border-[#334155] bg-[#171d28] hover:border-[#f59e0b] text-[#e2e8f0] cursor-pointer'
                                : 'border-[#1e2633] bg-[#0f131a] opacity-45 cursor-not-allowed'
                          }`}
                        >
                          <div className="font-semibold truncate" style={{ color: mSpec.color }}>
                            {mSpec.name}
                          </div>
                          <div className="text-[10px] font-mono text-[#94a3b8] tabular-nums">
                            {isActive ? 'ACTIVE' : tier === 'string' ? 'Base Tier' : `Owned: ×${owned}`}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sieve Material Selector */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono uppercase text-[#94a3b8]">
                    Select Block to Sift ({ITEMS[activeInput]?.name || activeInput}: {inputAvail} available)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {SIEVE_INPUT_LIST.map((inp) => {
                      const qty = getCombinedCount(inp.id);
                      const isSelected = activeInput === inp.id;
                      return (
                        <button
                          key={inp.id}
                          type="button"
                          onClick={() =>
                            onUpdateMachine({ ...machine, sieveInputKind: inp.id, progress: 0 })
                          }
                          className={`px-2.5 py-2 border text-left text-xs flex items-center justify-between cursor-pointer ${
                            isSelected
                              ? 'border-[#10b981] bg-[#132620] text-white font-semibold'
                              : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2]'
                          }`}
                        >
                          <span className="truncate">{inp.label}</span>
                          <span className="font-mono text-[11px] text-[#38bdf8] tabular-nums">×{qty}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Drop Rate Preview */}
                <div className="bg-[#0c1017] border border-[#263040] p-2.5 space-y-1.5">
                  <div className="text-[10px] font-mono uppercase text-[#94a3b8]">
                    Unlocked Drops for {ITEMS[activeInput]?.shortName} + {meshSpec.name}
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums">
                    {unlockedDrops.map((d) => (
                      <span key={d.itemId} className="text-[#cbd5e1]">
                        {ITEMS[d.itemId]?.shortName || d.itemId}{' '}
                        <span className="text-[#10b981]">{Math.round(d.chance * 100)}%</span>
                      </span>
                    ))}
                  </div>
                </div>

                {normKind === 'sieve' && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={!onManualSift || inputAvail < 1}
                      onClick={() => onManualSift?.(machine.id, activeInput, 1)}
                      className="min-h-[38px] bg-[#10b981] hover:bg-[#34d399] disabled:opacity-35 px-4 py-1.5 text-xs font-bold text-[#06130e] cursor-pointer"
                    >
                      Sift 1× {ITEMS[activeInput]?.shortName}
                    </button>
                    <button
                      type="button"
                      disabled={!onManualSift || inputAvail < 1}
                      onClick={() => onManualSift?.(machine.id, activeInput, Math.min(8, inputAvail))}
                      className="min-h-[38px] bg-[#38bdf8] hover:bg-[#7dd3fc] disabled:opacity-35 px-4 py-1.5 text-xs font-bold text-[#06131a] cursor-pointer"
                    >
                      Quick Sift ×{Math.min(8, Math.max(1, inputAvail))}
                    </button>
                  </div>
                )}
              </div>
            );
          })()}

          {/* 7L. SKYBLOCK: TIERED COBBLESTONE GENERATOR */}
          {normKind === 'cobble_generator' && (() => {
            const tier = machine.cobbleGenTier || 1;
            const currentSpec = COBBLE_GEN_TIERS.find((t) => t.tier === tier) || COBBLE_GEN_TIERS[0];
            const nextSpec = COBBLE_GEN_TIERS.find((t) => t.tier === tier + 1) || null;
            const canUpgrade =
              !!nextSpec &&
              character.credits >= nextSpec.upgradeCoins &&
              nextSpec.upgradeItems.every((i) => getCombinedCount(i.itemId) >= i.qty);
            return (
              <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#e2e8f0]">{currentSpec.name}</span>
                  <span className="font-mono font-bold text-[#10b981] tabular-nums">
                    +{currentSpec.cobblePerSec} Cobblestone / sec · Zero Power Required
                  </span>
                </div>
                <p className="text-xs text-[#94a3b8]">
                  Generates infinite Cobblestone continuously. Place an <strong>Auto-Hammer</strong> adjacent or connect to your <strong>Omni-Vault</strong> to feed automated Gravel → Sand → Dust → Sieve lines.
                </p>
                {nextSpec ? (
                  <div className="border border-[#2b3340] bg-[#0e131b] p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="space-y-0.5">
                      <div className="font-semibold text-white">
                        Next: {nextSpec.name} ({nextSpec.cobblePerSec} Cobble/s)
                      </div>
                      <div className="font-mono text-[11px] text-[#94a3b8] tabular-nums">
                        {nextSpec.upgradeCoins} Coins ·{' '}
                        {nextSpec.upgradeItems
                          .map(
                            (i) =>
                              `${i.qty} ${ITEMS[i.itemId]?.shortName} (${getCombinedCount(i.itemId)})`
                          )
                          .join(' + ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!onUpgradeCobbleGen || !canUpgrade}
                      onClick={() => onUpgradeCobbleGen?.(machine.id)}
                      className="min-h-[38px] bg-[#f59e0b] hover:bg-[#fbbf24] disabled:opacity-35 px-3.5 py-1.5 font-bold text-[#10141b] cursor-pointer"
                    >
                      Upgrade to Tier {nextSpec.tier}
                    </button>
                  </div>
                ) : (
                  <div className="text-xs font-mono text-[#38bdf8]">
                    Maximum Tier IV Hyper-Extruder Installed (16 Cobble/s)
                  </div>
                )}
              </div>
            );
          })()}

          {/* 7M. SKYBLOCK: POWERED AUTO-HAMMER */}
          {normKind === 'auto_hammer' && (() => {
            const target = machine.hammerTarget || 'gravel';
            return (
              <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#f59e0b]">
                    Powered Auto-Hammer — Automated Ex Nihilo Crushing
                  </span>
                  <span className="font-mono text-[#94a3b8]">
                    Pulls from adjacent Cobble Gen, Vault &amp; Backpack
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {(
                    [
                      { id: 'gravel', label: 'Cobble → Gravel', input: 'cobblestone' as ResourceItemId },
                      { id: 'sand', label: 'Gravel → Sand', input: 'gravel' as ResourceItemId },
                      { id: 'dust', label: 'Sand → Dust', input: 'sand' as ResourceItemId },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onUpdateMachine({ ...machine, hammerTarget: opt.id, progress: 0 })
                      }
                      className={`p-2.5 border text-left cursor-pointer ${
                        target === opt.id
                          ? 'border-[#f59e0b] bg-[#261f14] text-white font-semibold'
                          : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2]'
                      }`}
                    >
                      <div>{opt.label}</div>
                      <div className="font-mono text-[10px] text-[#38bdf8] mt-0.5 tabular-nums">
                        Input: ×{getCombinedCount(opt.input)}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* 7N. SKYBLOCK: HOPPING BONSAI POT */}
          {normKind === 'bonsai_pot' && (() => {
            const activeSapling: BonsaiSaplingId =
              machine.bonsaiSaplingId && BONSAI_SAPLING_SPECS[machine.bonsaiSaplingId]
                ? machine.bonsaiSaplingId
                : 'oak_sapling';
            const sapSpec = BONSAI_SAPLING_SPECS[activeSapling] || BONSAI_SAPLING_SPECS.oak_sapling;
            const soilTier =
              machine.bonsaiSoilTier && BONSAI_SOIL_SPECS[machine.bonsaiSoilTier]
                ? machine.bonsaiSoilTier
                : 'dirt';
            const soilSpec = BONSAI_SOIL_SPECS[soilTier] || BONSAI_SOIL_SPECS.dirt;
            const nextSoilTier =
              BONSAI_SOIL_ORDER[BONSAI_SOIL_ORDER.indexOf(soilTier) + 1] || null;
            const nextSoilSpec = nextSoilTier ? BONSAI_SOIL_SPECS[nextSoilTier] : null;
            const canUpgradeSoil =
              !!nextSoilSpec &&
              (!nextSoilSpec.upgradeItem ||
                getCombinedCount(nextSoilSpec.upgradeItem) >= nextSoilSpec.upgradeQty);
            return (
              <div className="bg-[#12161e] border border-[#10b981]/45 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#10b981]">
                    Hopping Bonsai Pot — Zero-Power Self-Harvesting Tree
                  </span>
                  <span className="font-mono text-[#cbd5e1] tabular-nums">
                    Soil: {soilSpec.name} ({soilSpec.speedMult}× Spd · +{soilSpec.yieldBonus} Yield)
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  {(Object.keys(BONSAI_SAPLING_SPECS) as BonsaiSaplingId[]).map((sid) => {
                    const s = BONSAI_SAPLING_SPECS[sid];
                    const isActive = activeSapling === sid;
                    const avail = getCombinedCount(sid);
                    return (
                      <button
                        key={sid}
                        type="button"
                        disabled={!onConfigureBonsai || (!isActive && sid !== 'oak_sapling' && avail <= 0)}
                        onClick={() => onConfigureBonsai?.(machine.id, sid, false)}
                        className={`p-2.5 border text-left cursor-pointer ${
                          isActive
                            ? 'border-[#10b981] bg-[#132620] text-white'
                            : avail > 0 || sid === 'oak_sapling'
                              ? 'border-[#2b3340] bg-[#151a23] text-[#cbd5e1] hover:border-[#10b981]'
                              : 'border-[#1e2633] bg-[#0f131a] opacity-45 cursor-not-allowed'
                        }`}
                      >
                        <div className="font-semibold">{s.name}</div>
                        <div className="font-mono text-[10px] text-[#34d399] mt-0.5">
                          Drops: {ITEMS[s.primaryDrop]?.shortName} + {ITEMS[s.secondaryDrop]?.shortName}
                        </div>
                        <div className="font-mono text-[10px] text-[#94a3b8]">
                          {isActive ? 'PLANTED' : `Seed Owned: ×${avail}`}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {nextSoilSpec ? (
                  <div className="border border-[#2b3340] bg-[#0e131b] p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold text-white">
                        Upgrade Soil → {nextSoilSpec.name} ({nextSoilSpec.speedMult}× Speed)
                      </div>
                      <div className="font-mono text-[11px] text-[#94a3b8] tabular-nums">
                        Requires: {nextSoilSpec.upgradeQty}×{' '}
                        {nextSoilSpec.upgradeItem ? ITEMS[nextSoilSpec.upgradeItem]?.name : ''} (
                        {nextSoilSpec.upgradeItem ? getCombinedCount(nextSoilSpec.upgradeItem) : 0})
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!onConfigureBonsai || !canUpgradeSoil}
                      onClick={() => onConfigureBonsai?.(machine.id, undefined, true)}
                      className="min-h-[36px] bg-[#10b981] hover:bg-[#34d399] disabled:opacity-35 px-3 py-1.5 font-bold text-[#06130e] cursor-pointer"
                    >
                      Upgrade Soil
                    </button>
                  </div>
                ) : (
                  <div className="text-[11px] font-mono text-[#ef4444]">
                    Max Supremium Growth Soil Installed · Current Tree: {sapSpec.name}
                  </div>
                )}
              </div>
            );
          })()}

          {/* 7O. FTB EXPANSION: ELECTRIC WATER & BRINE PUMP */}
          {normKind === 'water_pump' && (
            <div className="bg-[#12161e] border border-[#38bdf8]/45 p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#38bdf8]">
                  Electric Water &amp; Brine Pump (Fluid Logistics)
                </span>
                <span className="font-mono text-[#e2e8f0] tabular-nums">
                  Water: {Math.round(machine.fluidMb || 0).toLocaleString()} mB · Brine:{' '}
                  {Math.round(machine.fluidOutMb || 0).toLocaleString()} mB
                </span>
              </div>
              <p className="text-[#94a3b8]">
                Connect <strong>Thermal Fluid Pipes</strong> from this pump to your <strong>4× Chemical Washer</strong>, <strong>5× Crystal Dissolver</strong>, or <strong>Nuclear Fission Reactor</strong> for automatic pressurized coolant and brine delivery.
              </p>
            </div>
          )}

          {/* 7P. FTB EXPANSION: 3x PURIFICATION / 4x CHEMICAL WASHER / 5x CRYSTAL DISSOLVER */}
          {(normKind === 'purification_chamber' ||
            normKind === 'chemical_washer' ||
            normKind === 'crystal_dissolver') && (() => {
            const list =
              normKind === 'purification_chamber'
                ? PURIFICATION_RECIPES
                : normKind === 'chemical_washer'
                  ? CHEMICAL_WASHER_RECIPES
                  : CRYSTAL_DISSOLVER_RECIPES;
            const accent =
              normKind === 'purification_chamber'
                ? '#22d3ee'
                : normKind === 'chemical_washer'
                  ? '#38bdf8'
                  : '#a855f7';
            const fluidNeeded = normKind === 'crystal_dissolver' ? 'Brine' : 'Water';
            return (
              <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold" style={{ color: accent }}>
                    {spec.name} — Multi-Stage Ore Multiplication
                  </span>
                  <span className="font-mono text-[#38bdf8] tabular-nums">
                    {fluidNeeded} Buffer: {Math.round(machine.fluidMb || 0).toLocaleString()} mB
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto pr-1">
                  {list.map((r) => {
                    const active = (machine.selectedRecipeId || list[0].id) === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => onUpdateMachine({ ...machine, selectedRecipeId: r.id, progress: 0 })}
                        className={`p-2.5 text-left border text-xs flex flex-col gap-1.5 cursor-pointer ${
                          active
                            ? 'border-[#38bdf8] bg-[#162535] text-white'
                            : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-white">{r.name}</span>
                          {r.requiredFluidMb ? (
                            <span className="font-mono text-[10px] text-[#38bdf8] tabular-nums">
                              Uses {r.requiredFluidMb} mB {r.requiredFluidKind || 'water'}
                            </span>
                          ) : null}
                        </div>
                        <RecipeFlowRow
                          inputs={[{ itemId: r.inputId, qty: r.inputQty }]}
                          outputId={r.outputId}
                          outputQty={r.outputQty + augStats.yieldBonus}
                          getOwnedCount={getCombinedCount}
                          compact
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* 7Q. FTB EXPANSION: NUCLEAR FISSION REACTOR */}
          {normKind === 'fission_reactor' && (() => {
            const tempC = Math.round(machine.coreTempC ?? 25);
            const controlRod = Math.round(machine.controlRodPct ?? 40);
            const coolantMb = Math.round(machine.fluidMb || 0);
            const steamMb = Math.round(machine.fluidOutMb || 0);
            const scramActive = (machine.scramLockedUntilMs || 0) > Date.now();
            const tempState = scramActive
              ? { label: 'SCRAM COOLDOWN', color: '#ef4444' }
              : tempC >= 800
                ? { label: 'CRITICAL', color: '#ef4444' }
                : tempC >= 500
                  ? { label: 'CAUTION', color: '#f59e0b' }
                  : { label: 'NOMINAL', color: '#10b981' };
            const uraniumRods = getCombinedCount('uranium_fuel_rod');
            const waterBuckets = getCombinedCount('water_bucket');
            return (
              <div className="bg-[#12161e] border border-[#ef4444]/45 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#ef4444]">
                    Nuclear Fission Reactor — Thermal &amp; Steam Core
                  </span>
                  <span className="font-mono font-bold tabular-nums" style={{ color: tempState.color }}>
                    {tempC}°C · {tempState.label}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#0c1017] border border-[#263040] p-2.5 text-[11px] font-mono tabular-nums">
                  <div>
                    <div className="text-[#8d9cb0] text-[10px]">Fuel Burn</div>
                    <div className="text-[#84cc16] font-bold">{Math.ceil(machine.coalFuelSeconds)}s</div>
                  </div>
                  <div>
                    <div className="text-[#8d9cb0] text-[10px]">Water Coolant</div>
                    <div className="text-[#38bdf8] font-bold">{coolantMb.toLocaleString()} mB</div>
                  </div>
                  <div>
                    <div className="text-[#8d9cb0] text-[10px]">Steam Out</div>
                    <div className="text-[#e2e8f0] font-bold">{steamMb.toLocaleString()} mB</div>
                  </div>
                  <div>
                    <div className="text-[#8d9cb0] text-[10px]">Plutonium Waste</div>
                    <div className="text-[#a855f7] font-bold">{machine.wasteBuffer || 0}</div>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-mono tabular-nums">
                    <span className="text-[#cbd5e1]">
                      Control Rod Insertion ({controlRod}% inserted → {100 - controlRod}% Reactivity)
                    </span>
                    <span className="text-[#f59e0b]">Safe SCRAM Auto-Trip at 1,000°C</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={controlRod}
                    onChange={(e) =>
                      onUpdateMachine({ ...machine, controlRodPct: Number(e.target.value) })
                    }
                    className="w-full accent-[#ef4444] cursor-pointer"
                  />
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    type="button"
                    disabled={uraniumRods <= 0}
                    onClick={() => onFeedFuel(machine.id, 'uranium_fuel_rod', 1)}
                    className="min-h-[36px] bg-[#65a30d] hover:bg-[#84cc16] disabled:opacity-35 px-3 py-1.5 font-bold text-[#071403] cursor-pointer"
                  >
                    +1 Uranium Fuel Rod ({uraniumRods})
                  </button>
                  <button
                    type="button"
                    disabled={waterBuckets <= 0}
                    onClick={() => onFeedFuel(machine.id, 'water_bucket', 1)}
                    className="min-h-[36px] bg-[#0284c7] hover:bg-[#38bdf8] disabled:opacity-35 px-3 py-1.5 font-bold text-white cursor-pointer"
                  >
                    +2,000 mB Water Bucket ({waterBuckets})
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateMachine({
                        ...machine,
                        controlRodPct: 100,
                        overdriveEnabled: false,
                      })
                    }
                    className="min-h-[36px] bg-[#dc2626] hover:bg-[#ef4444] px-3 py-1.5 font-bold text-white cursor-pointer"
                  >
                    Manual SCRAM (100% Rods)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateMachine({
                        ...machine,
                        overdriveEnabled: !machine.overdriveEnabled,
                      })
                    }
                    className={`min-h-[36px] border px-3 py-1.5 font-semibold cursor-pointer ${
                      machine.overdriveEnabled
                        ? 'border-[#f59e0b] bg-[#f59e0b]/20 text-[#fbbf24]'
                        : 'border-[#334155] bg-[#171d28] text-[#cbd5e1]'
                    }`}
                  >
                    Overdrive: {machine.overdriveEnabled ? 'ON (1.25×)' : 'OFF'}
                  </button>
                </div>
              </div>
            );
          })()}

          {/* 7R. FTB EXPANSION: INDUSTRIAL STEAM TURBINE */}
          {normKind === 'steam_turbine' && (() => {
            const rpm = Math.round(machine.turbineRpm || 0);
            const steamMb = Math.round(machine.fluidMb || 0);
            return (
              <div className="bg-[#12161e] border border-[#38bdf8]/45 p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#38bdf8]">
                    Industrial Steam Turbine — High-RPM Dynamo
                  </span>
                  <span className="font-mono font-bold text-[#f59e0b] tabular-nums">
                    {rpm.toLocaleString()} / 2,400 RPM · +{feStats.genFe} GF/t
                  </span>
                </div>
                <div className="w-full h-2.5 bg-[#0c0f14] border border-[#2b3340]">
                  <div
                    className="h-full bg-[#38bdf8] transition-all"
                    style={{ width: `${Math.min(100, (rpm / 2400) * 100)}%` }}
                  />
                </div>
                <div className="font-mono text-[11px] text-[#94a3b8] tabular-nums">
                  Steam Manifold: {steamMb.toLocaleString()} mB · Connect Thermal Fluid Pipes from a Fission Reactor to spin up to 2,400 RPM (1,600+ GF/t).
                </div>
              </div>
            );
          })()}

          {/* 7S. FTB EXPANSION: MYSTICAL GROWTH ACCELERATOR */}
          {normKind === 'growth_accelerator' && (
            <div className="bg-[#12161e] border border-[#10b981]/45 p-4 space-y-1.5 text-xs">
              <div className="font-semibold text-[#10b981]">
                Mystical Growth Accelerator — 4-Block Essence &amp; Bonsai Aura
              </div>
              <p className="text-[#94a3b8]">
                While powered, accelerates all farmland crops, Mystical Agriculture seeds, and Hopping Bonsai Pots within 4 blocks by <strong>+100% per accelerator</strong> (stacks up to 4× speed) and passively crystallizes <strong>Inferium Essence</strong>.
              </p>
            </div>
          )}

          {/* 7T. FTB EXPANSION: PRODUCTIVE APIARY */}
          {normKind === 'productive_apiary' && (() => {
            const bees = (machine.beeSlots || []).filter((b): b is ResourceBeeId => Boolean(b));
            return (
              <div className="bg-[#12161e] border border-[#f59e0b]/45 p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#fbbf24]">
                    Productive Resource Apiary ({bees.length}/3 Bee Queens Socketed)
                  </span>
                  <span className="font-mono text-[#94a3b8]">Generates Ores, Essences &amp; Royal Jelly</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[0, 1, 2].map((slotIdx) => {
                    const beeId = machine.beeSlots?.[slotIdx] || null;
                    const bSpec = beeId ? APIARY_BEE_SPECS[beeId] : null;
                    return (
                      <div
                        key={slotIdx}
                        className={`p-2.5 border flex items-center justify-between gap-2 ${
                          bSpec
                            ? 'border-[#f59e0b]/60 bg-[#231d12]'
                            : 'border-dashed border-[#323c4d] bg-[#0e1219]'
                        }`}
                      >
                        {bSpec ? (
                          <>
                            <div className="min-w-0">
                              <div className="font-semibold truncate" style={{ color: bSpec.color }}>
                                {bSpec.shortLabel}
                              </div>
                              <div className="text-[10px] font-mono text-[#94a3b8] truncate">
                                {ITEMS[bSpec.primaryDrop]?.shortName}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onEjectApiaryBee?.(machine.id, slotIdx)}
                              className="px-2 py-1 text-[10px] font-mono bg-[#263040] hover:bg-[#ef4444] text-white cursor-pointer"
                            >
                              Eject
                            </button>
                          </>
                        ) : (
                          <span className="text-[11px] font-mono text-[#64748b]">Empty Hive Slot #{slotIdx + 1}</span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {bees.length < 3 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {APIARY_BEE_IDS.map((beeId) => {
                      const bSpec = APIARY_BEE_SPECS[beeId];
                      const avail = getCombinedCount(beeId);
                      return (
                        <button
                          key={beeId}
                          type="button"
                          disabled={!onSocketApiaryBee || avail <= 0}
                          onClick={() => onSocketApiaryBee?.(machine.id, beeId)}
                          className={`p-2 border text-left ${
                            avail > 0
                              ? 'border-[#334155] bg-[#18202c] hover:border-[#f59e0b] cursor-pointer'
                              : 'border-[#1e2633] bg-[#0f131a] opacity-45 cursor-not-allowed'
                          }`}
                        >
                          <div className="flex justify-between font-semibold">
                            <span style={{ color: bSpec.color }}>{bSpec.shortLabel}</span>
                            <span className="font-mono text-[10px] text-[#cbd5e1]">×{avail}</span>
                          </div>
                          <div className="text-[10px] text-[#94a3b8] truncate">
                            {ITEMS[bSpec.primaryDrop]?.shortName}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* 7U. FTB EXPANSION: AUTOMATED VOID ORE MINER */}
          {normKind === 'void_ore_miner' && (() => {
            const tier = machine.voidTier || 1;
            const tierSpec = VOID_MINER_TIERS.find((t) => t.tier === tier) || VOID_MINER_TIERS[0];
            const nextTier = VOID_MINER_TIERS.find((t) => t.tier === tier + 1) || null;
            const activeLens: VoidMinerLensId = machine.voidLens || 'lens_crystal';
            const canUpgrade =
              !!nextTier &&
              character.credits >= nextTier.upgradeCoinCost &&
              nextTier.upgradeInputs.every((i) => getCombinedCount(i.itemId) >= i.qty);
            return (
              <div className="bg-[#12161e] border border-[#a855f7]/45 p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#c084fc]">{tierSpec.label}</span>
                  <span className="font-mono text-[#f59e0b] tabular-nums">
                    {tierSpec.yieldMult}× Ore Yield · -{tierSpec.powerDrawKw} GF/t
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {VOID_LENS_IDS.map((lid) => {
                    const ls = VOID_LENS_SPECS[lid];
                    const selected = activeLens === lid;
                    return (
                      <button
                        key={lid}
                        type="button"
                        onClick={() => onUpdateMachine({ ...machine, voidLens: lid })}
                        className={`p-2 border text-left cursor-pointer ${
                          selected
                            ? 'border-[#c084fc] bg-[#221733] text-white'
                            : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2]'
                        }`}
                      >
                        <div className="font-semibold" style={{ color: ls.color }}>
                          {ls.shortLabel}
                        </div>
                        <div className="text-[10px] text-[#94a3b8] line-clamp-1">{ls.focusSummary}</div>
                      </button>
                    );
                  })}
                </div>

                {nextTier ? (
                  <div className="border border-[#2b3340] bg-[#0e131b] p-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-white">
                        Next: {nextTier.label} ({nextTier.yieldMult}× Yield)
                      </div>
                      <div className="font-mono text-[10px] text-[#94a3b8] tabular-nums">
                        {nextTier.upgradeCoinCost}c ·{' '}
                        {nextTier.upgradeInputs
                          .map((i) => `${i.qty} ${ITEMS[i.itemId]?.shortName} (${getCombinedCount(i.itemId)})`)
                          .join(' + ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!onUpgradeVoidMiner || !canUpgrade}
                      onClick={() => onUpgradeVoidMiner?.(machine.id)}
                      className="min-h-[36px] bg-[#a855f7] hover:bg-[#c084fc] disabled:opacity-35 px-3 py-1.5 font-bold text-white cursor-pointer"
                    >
                      Upgrade Tier {nextTier.tier}
                    </button>
                  </div>
                ) : (
                  <div className="font-mono text-[11px] text-[#ec4899]">
                    Max Tier 4 Quantum Void Piercer Online (7× Yield)
                  </div>
                )}
              </div>
            );
          })()}

          {/* 7V. FTB EXPANSION: SINGULARITY COMPRESSOR */}
          {normKind === 'singularity_compressor' && (() => {
            const target: SingularityTargetId = machine.singularityTarget || 'metallic_singularity';
            const sSpec = SINGULARITY_SPECS[target];
            const prog = Math.round(machine.singularityProgress?.[target] || 0);
            const pct = Math.min(100, Math.round((prog / sSpec.requiredUnits) * 100));
            return (
              <div className="bg-[#12161e] border border-[#ec4899]/45 p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#f472b6]">
                    Singularity Matter Compressor — Age VI Endgame
                  </span>
                  <span className="font-mono font-bold text-[#f59e0b] tabular-nums">
                    {prog.toLocaleString()} / {sSpec.requiredUnits.toLocaleString()} ({pct}%)
                  </span>
                </div>
                <div className="w-full h-3 bg-[#0c0f14] border border-[#2b3340]">
                  <div
                    className="h-full transition-all"
                    style={{ width: `${pct}%`, backgroundColor: sSpec.color }}
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {SINGULARITY_IDS.map((sid) => {
                    const sp = SINGULARITY_SPECS[sid];
                    const active = target === sid;
                    const sProg = Math.round(machine.singularityProgress?.[sid] || 0);
                    return (
                      <button
                        key={sid}
                        type="button"
                        onClick={() =>
                          onUpdateMachine({
                            ...machine,
                            singularityTarget: sid,
                          })
                        }
                        className={`p-2 border text-left cursor-pointer ${
                          active
                            ? 'border-[#f472b6] bg-[#2a1524] text-white'
                            : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2]'
                        }`}
                      >
                        <div className="font-semibold" style={{ color: sp.color }}>
                          {sp.shortLabel}
                        </div>
                        <div className="text-[10px] font-mono text-[#94a3b8] tabular-nums">
                          {sProg}/1,000
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateMachine({
                        ...machine,
                        singularityAutoFeed: !machine.singularityAutoFeed,
                      })
                    }
                    className={`min-h-[36px] border px-3 py-1.5 font-semibold cursor-pointer ${
                      machine.singularityAutoFeed
                        ? 'border-[#10b981] bg-[#10b981]/20 text-[#34d399]'
                        : 'border-[#334155] bg-[#171d28] text-[#cbd5e1]'
                    }`}
                  >
                    Auto-Feed From Vault: {machine.singularityAutoFeed ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    disabled={!onFeedSingularityBulk}
                    onClick={() => onFeedSingularityBulk?.(machine.id, target)}
                    className="min-h-[36px] bg-[#ec4899] hover:bg-[#f472b6] disabled:opacity-35 px-3.5 py-1.5 font-bold text-white cursor-pointer"
                  >
                    Feed Bulk From Bag &amp; Vault
                  </button>
                </div>
              </div>
            );
          })()}

          {/* 7W. FTB EXPANSION: ANTIMATTER SYNTHESIZER */}
          {normKind === 'antimatter_synthesizer' && (
            <div className="bg-[#12161e] border border-[#c084fc]/50 p-4 space-y-2 text-xs">
              <div className="font-semibold text-[#d8b4fe]">
                Antimatter Pellet Synthesizer — Plutonium Waste → Antimatter
              </div>
              <p className="text-[#94a3b8]">
                Consumes <strong>2× Plutonium Pellets</strong> + <strong>1,200 GF/t</strong> per cycle to synthesize <strong>Antimatter Pellets</strong> required for the FTB Infinity Star &amp; Creative Machines.
              </p>
              <div className="font-mono text-[#a855f7] tabular-nums">
                Plutonium Waste Available (Bag + Vault): {getCombinedCount('plutonium_waste')} · Antimatter Owned:{' '}
                {getCombinedCount('antimatter_pellet')}
              </div>
            </div>
          )}

          {/* 7X. FTB EXPANSION: CREATIVE TRIO */}
          {(normKind === 'creative_flux_cell' ||
            normKind === 'creative_fluid_tank' ||
            normKind === 'creative_compressor') && (
            <div className="bg-[#12161e] border border-[#f59e0b]/60 p-4 space-y-3 text-xs">
              <div className="font-semibold text-[#fbbf24]">
                {spec.name} — Endgame Creative Tier
              </div>
              {normKind === 'creative_flux_cell' && (
                <p className="text-[#cbd5e1]">
                  Outputs infinite <strong>+999,999 GF/t</strong> across the entire connected cable grid with zero fuel consumption.
                </p>
              )}
              {normKind === 'creative_fluid_tank' && (
                <div className="space-y-2">
                  <div className="text-[11px] text-[#94a3b8]">
                    Select infinite pressurized fluid to broadcast through Thermal Fluid Pipes:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {CREATIVE_FLUID_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateMachine({ ...machine, creativeFluidKind: opt.id })}
                        className={`px-3 py-1.5 border font-semibold cursor-pointer ${
                          (machine.creativeFluidKind || 'water') === opt.id
                            ? 'border-[#fbbf24] bg-[#292011] text-white'
                            : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2]'
                        }`}
                      >
                        <span style={{ color: opt.color }}>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {normKind === 'creative_compressor' && (
                <div className="space-y-2">
                  <div className="text-[11px] text-[#94a3b8]">
                    Select target item to replicate continuously (+4 / sec into Vault):
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {CREATIVE_REPLICATOR_ITEMS.map((rid) => (
                      <button
                        key={rid}
                        type="button"
                        onClick={() => onUpdateMachine({ ...machine, creativeDuplicateItemId: rid })}
                        className={`px-2.5 py-1.5 border text-left truncate cursor-pointer ${
                          (machine.creativeDuplicateItemId || 'diamond') === rid
                            ? 'border-[#fbbf24] bg-[#292011] text-white font-semibold'
                            : 'border-[#2b3340] bg-[#151a23] text-[#a3b0c2]'
                        }`}
                      >
                        {ITEMS[rid]?.shortName || rid}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 8. OUTPUT HOPPER BUFFER */}
          {normKind !== 'me_controller' && normKind !== 'flux_battery' && normKind !== 'solar_array' && (
            <div className="bg-[#12161e] border border-[#2b3340] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#9aa8bc] inline-flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#38bdf8]" />
                  Internal Output Hopper{' '}
                  {hasMeLink ? '(Auto-Exporting to Omni-Vault Drive)' : '(Connect Vault Core or Collect)'}
                </span>
                {hopperEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onCollectHopper(machine.id)}
                    className="inline-flex items-center gap-1 bg-[#10b981] px-2.5 py-1 text-xs font-semibold text-[#08130e] cursor-pointer"
                  >
                    <PackageCheck className="w-3.5 h-3.5" />
                    Collect All to Backpack
                  </button>
                )}
              </div>
              {hopperEntries.length === 0 ? (
                <div className="text-xs text-[#7c8aa0] py-1">
                  {hasMeLink
                    ? 'All produced items are streaming directly into your Omni-Vault Storage Network.'
                    : 'Hopper empty — outputs will accumulate here as cycles complete.'}
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1">
                  {hopperEntries.map(([itemId, qty]) => {
                    const meta = ITEMS[itemId];
                    return (
                      <div
                        key={itemId}
                        className="border border-[#2b3340] bg-[#161c26] p-2 flex items-center justify-between text-xs"
                      >
                        <span className="truncate">{meta?.shortName || itemId}</span>
                        <span className="font-mono font-bold text-[#f59e0b]">×{qty}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 9. OMNI-VAULT CORE & AE2 DIGITAL STORAGE DRIVE / AUTOCRAFTING TERMINAL */}
          {normKind === 'me_controller' && (() => {
            const cap = computeAe2VaultCapacity(world?.ae2Drives, storageInventory);
            const capPct = Math.min(100, Math.round((cap.usedItems / Math.max(1, cap.maxItems)) * 100));
            const drives = world?.ae2Drives || [];
            const patterns = world?.ae2Patterns || [];
            const queue = world?.ae2CraftQueue || [];
            const encodedSet = new Set(patterns.map((p) => p.recipeId));
            return (
              <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#22d3ee]">
                    <Cpu className="w-4 h-4" />
                    <span>AE2 Omni-Vault Terminal</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: 'vault', label: 'Vault Items' },
                        { id: 'drives', label: `Storage Drives (${drives.length}/10)` },
                        { id: 'patterns', label: `Autocraft (${patterns.length})` },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setMeTab(t.id)}
                        className={`px-2.5 py-1 text-[11px] font-semibold border cursor-pointer ${
                          meTab === t.id
                            ? 'border-[#22d3ee] bg-[#22d3ee]/15 text-[#22d3ee]'
                            : 'border-[#2b3340] bg-[#151a23] text-[#94a3b8]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* AE2 Storage Capacity Telemetry Bar */}
                <div className="bg-[#0c1017] border border-[#263040] p-2.5 space-y-1">
                  <div className="flex justify-between text-[11px] font-mono tabular-nums">
                    <span className="text-[#94a3b8]">
                      ME Drive Capacity ({cap.driveCount} Drives Installed)
                    </span>
                    <span className={capPct >= 90 ? 'text-[#ef4444]' : 'text-[#22d3ee]'}>
                      {cap.usedItems.toLocaleString()} / {cap.maxItems.toLocaleString()} items ·{' '}
                      {cap.usedTypes}/{cap.maxTypes} types
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#1a202c]">
                    <div
                      className={`h-full transition-all ${capPct >= 90 ? 'bg-[#ef4444]' : 'bg-[#22d3ee]'}`}
                      style={{ width: `${capPct}%` }}
                    />
                  </div>
                </div>

                {meTab === 'vault' && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="relative flex-1 min-w-[180px]">
                        <Search className="w-3.5 h-3.5 text-[#64748b] absolute left-2.5 top-2.5" />
                        <input
                          type="text"
                          value={meSearch}
                          onChange={(e) => setMeSearch(e.target.value)}
                          placeholder="Search Omni-Vault items..."
                          className="w-full bg-[#0d1117] border border-[#2b3340] pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#22d3ee]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => onDepositAllOres(machine.id)}
                        className="bg-[#06b6d4] px-3 py-1.5 text-xs font-semibold text-[#061317] cursor-pointer"
                      >
                        Deposit All Ores, Clumps &amp; Firewood
                      </button>
                    </div>

                    <div className="max-h-56 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(Object.keys(ITEMS) as ResourceItemId[])
                        .filter((id) => {
                          const q = (character.inventory[id] || 0) + (storageInventory[id] || 0);
                          if (q <= 0) return false;
                          if (!meSearch.trim()) return true;
                          return ITEMS[id].name.toLowerCase().includes(meSearch.toLowerCase());
                        })
                        .map((itemId) => {
                          const meta = ITEMS[itemId];
                          const inBag = character.inventory[itemId] || 0;
                          const inTerm = storageInventory[itemId] || 0;
                          return (
                            <div
                              key={itemId}
                              className="border border-[#2b3340] bg-[#161c26] p-2.5 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="font-semibold truncate">{meta.name}</div>
                                <div className="font-mono text-[11px] text-[#8d9cb0] tabular-nums">
                                  Bag: {inBag} · <span className="text-[#22d3ee]">Vault: {inTerm}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={inBag <= 0}
                                  onClick={() => onStorageTransfer(machine.id, itemId, inBag)}
                                  title="Deposit stack into Vault Drive"
                                  className="border border-[#323b49] bg-[#1d2430] disabled:opacity-35 px-2 py-1 text-[11px] font-mono inline-flex items-center gap-0.5 cursor-pointer"
                                >
                                  <ArrowDownToLine className="w-3 h-3 text-[#38bdf8]" />
                                  In
                                </button>
                                <button
                                  type="button"
                                  disabled={inTerm <= 0}
                                  onClick={() => onStorageTransfer(machine.id, itemId, -Math.min(16, inTerm))}
                                  title="Withdraw up to 16 to Backpack"
                                  className="border border-[#323b49] bg-[#1d2430] disabled:opacity-35 px-2 py-1 text-[11px] font-mono inline-flex items-center gap-0.5 cursor-pointer"
                                >
                                  <ArrowUpFromLine className="w-3 h-3 text-[#10b981]" />
                                  Out
                                </button>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </>
                )}

                {meTab === 'drives' && (
                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                      {Array.from({ length: 10 }).map((_, idx) => {
                        const dId = drives[idx];
                        const dSpec = dId ? AE2_DRIVE_SPECS[dId] : null;
                        return (
                          <div
                            key={idx}
                            className={`p-2 border flex flex-col justify-between gap-1 ${
                              dSpec
                                ? 'border-[#22d3ee]/60 bg-[#132230]'
                                : 'border-dashed border-[#2b3340] bg-[#0e1219]'
                            }`}
                          >
                            {dSpec ? (
                              <>
                                <div className="font-semibold text-[11px]" style={{ color: dSpec.color }}>
                                  {dSpec.shortLabel}
                                </div>
                                <div className="font-mono text-[10px] text-[#94a3b8] tabular-nums">
                                  +{(dSpec.itemCapacity / 1000).toFixed(1)}k
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onRemoveAe2Drive?.(idx)}
                                  className="text-[10px] font-mono bg-[#263040] hover:bg-[#ef4444] text-white py-0.5 cursor-pointer"
                                >
                                  Eject
                                </button>
                              </>
                            ) : (
                              <span className="text-[10px] font-mono text-[#64748b]">Bay #{idx + 1}</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                      {AE2_DRIVE_IDS.map((dId) => {
                        const dSpec = AE2_DRIVE_SPECS[dId];
                        const avail = getCombinedCount(dId);
                        return (
                          <button
                            key={dId}
                            type="button"
                            disabled={!onInstallAe2Drive || avail <= 0 || drives.length >= 10}
                            onClick={() => onInstallAe2Drive?.(dId)}
                            className={`p-2 border text-left ${
                              avail > 0 && drives.length < 10
                                ? 'border-[#334155] bg-[#18202c] hover:border-[#22d3ee] cursor-pointer'
                                : 'border-[#1e2633] bg-[#0f131a] opacity-45 cursor-not-allowed'
                            }`}
                          >
                            <div className="font-semibold text-[11px]" style={{ color: dSpec.color }}>
                              {dSpec.shortLabel}
                            </div>
                            <div className="font-mono text-[10px] text-[#cbd5e1] tabular-nums">
                              Owned: ×{avail}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {meTab === 'patterns' && (() => {
                  const poweredAssemblers = (world?.machines || []).filter(
                    (m) =>
                      m.enabled &&
                      normalizeMachineKind(m.kind) === 'molecular_assembler' &&
                      grid.machinePowered[m.id]
                  ).length;
                  const poweredCpus = (world?.machines || []).filter(
                    (m) =>
                      m.enabled &&
                      normalizeMachineKind(m.kind) === 'me_crafting_cpu' &&
                      grid.machinePowered[m.id]
                  ).length;
                  const hasCrafter = poweredAssemblers > 0 || poweredCpus > 0;
                  const qNorm = patternSearch
                    .trim()
                    .toLowerCase()
                    .replace(/\bmolecule\b/g, 'molecular')
                    .replace(/\b(?:virtex|vertex)\b/g, 'virex');

                  return (
                    <div className="space-y-3 text-xs">
                      <div
                        className={`p-2 border text-[11px] font-mono flex flex-wrap items-center justify-between gap-2 ${
                          hasCrafter
                            ? 'border-[#10b981]/40 bg-[#0d1f1a] text-[#6ee7b7]'
                            : 'border-[#f59e0b]/40 bg-[#231b0e] text-[#fcd34d]'
                        }`}
                      >
                        <span>
                          {hasCrafter
                            ? `Autocrafting Online: ${poweredAssemblers} Molecular Assembler(s) · ${poweredCpus} Crafting CPU(s)`
                            : 'No powered Molecular Assembler or ME Crafting CPU detected — power one to execute queued jobs.'}
                        </span>
                      </div>

                      {queue.length > 0 && (
                        <div className="bg-[#0c1017] border border-[#22d3ee]/40 p-2.5 space-y-1.5">
                          <div className="text-[10px] font-mono uppercase text-[#22d3ee]">
                            Active Autocrafting Queue ({queue.length})
                          </div>
                          {queue.map((job) => {
                            const rec = findAutocraftRecipe(job.recipeId);
                            const label = rec
                              ? ITEMS[rec.outputId]?.shortName || rec.name
                              : job.recipeId;
                            const missing = rec
                              ? rec.inputs.filter((inp) => getCombinedCount(inp.itemId) < inp.qty)
                              : [];
                            return (
                              <div key={job.id} className="flex items-center justify-between gap-2 text-[11px]">
                                <div className="min-w-0">
                                  <span className="font-mono text-white tabular-nums">
                                    {label} · {job.remainingQty} left
                                  </span>
                                  {!hasCrafter ? (
                                    <span className="ml-2 font-mono text-[10px] text-[#fbbf24]">
                                      (Needs powered Assembler/CPU)
                                    </span>
                                  ) : missing.length > 0 ? (
                                    <span className="ml-2 font-mono text-[10px] text-[#fbbf24]">
                                      (Waiting: {missing.map((m) => ITEMS[m.itemId]?.shortName || m.itemId).join(', ')})
                                    </span>
                                  ) : (
                                    <span className="ml-2 font-mono text-[10px] text-[#34d399]">
                                      (Crafting...)
                                    </span>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onCancelAe2Job?.(job.id)}
                                  className="px-2 py-0.5 bg-[#263040] hover:bg-[#ef4444] text-white font-mono text-[10px] cursor-pointer shrink-0"
                                >
                                  Cancel
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={patternSearch}
                          onChange={(e) => setPatternSearch(e.target.value)}
                          placeholder="Search crafting recipes by name, item, or ingredient..."
                          className="w-full bg-[#0d1117] border border-[#2b3340] pl-8 pr-7 py-1.5 text-xs text-white focus:outline-none focus:border-[#22d3ee]"
                        />
                        {patternSearch && (
                          <button
                            type="button"
                            onClick={() => setPatternSearch('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-white cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="max-h-52 overflow-y-auto space-y-1.5">
                        {ALL_AUTOCRAFT_RECIPES.filter((r) => {
                          if (!qNorm) return true;
                          return (
                            r.name.toLowerCase().includes(qNorm) ||
                            (ITEMS[r.outputId]?.name || '').toLowerCase().includes(qNorm) ||
                            r.outputId.replace(/_/g, ' ').toLowerCase().includes(qNorm) ||
                            r.inputs.some((inp) =>
                              (ITEMS[inp.itemId]?.name || inp.itemId).toLowerCase().includes(qNorm)
                            )
                          );
                        })
                          .slice(0, 80)
                          .map((r) => {
                            const isEncoded = encodedSet.has(r.id);
                            const pat = patterns.find((p) => p.recipeId === r.id);
                            return (
                              <div
                                key={r.id}
                                className="border border-[#2b3340] bg-[#161c26] p-2 flex flex-wrap items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="font-semibold text-white truncate">
                                    {ITEMS[r.outputId]?.name || r.name}
                                  </div>
                                  <div className="font-mono text-[10px] text-[#94a3b8]">
                                    {r.inputs.map((i) => `${i.qty}× ${ITEMS[i.itemId]?.shortName || i.itemId}`).join(' + ')}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => onToggleAe2Pattern?.(r.id)}
                                    className={`px-2 py-1 text-[10px] font-mono border cursor-pointer ${
                                      isEncoded
                                        ? 'border-[#10b981] bg-[#10b981]/20 text-[#34d399]'
                                        : 'border-[#334155] bg-[#1d2430] text-[#cbd5e1]'
                                    }`}
                                  >
                                    {isEncoded ? 'Encoded' : 'Encode'}
                                  </button>
                                  {isEncoded && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => onQueueAe2Craft?.(r.id, 1)}
                                        className="px-2 py-1 text-[10px] font-mono bg-[#06b6d4] text-[#061317] font-bold cursor-pointer"
                                      >
                                        +1
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onQueueAe2Craft?.(r.id, 10)}
                                        className="px-2 py-1 text-[10px] font-mono bg-[#38bdf8] text-[#061317] font-bold cursor-pointer"
                                      >
                                        +10
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onSetAe2AutoStock?.(
                                            r.id,
                                            (pat?.autoStockTarget || 0) > 0 ? 0 : 16
                                          )
                                        }
                                        className={`px-2 py-1 text-[10px] font-mono border cursor-pointer ${
                                          (pat?.autoStockTarget || 0) > 0
                                            ? 'border-[#f59e0b] bg-[#f59e0b]/20 text-[#fbbf24]'
                                            : 'border-[#334155] bg-[#1d2430] text-[#94a3b8]'
                                        }`}
                                      >
                                        Stock:{pat?.autoStockTarget || 0}
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            );
          })()}

          {/* 10. FTB MINECRAFT: FLUX NETWORKS & ENDER TESSERACT WIRELESS CHANNEL CONFIG */}
          {(normKind === 'flux_plug' ||
            normKind === 'flux_point' ||
            normKind === 'flux_controller' ||
            normKind === 'ender_tesseract') && (() => {
            const activeCh = machine.fluxChannelId || 'flux_main';
            const channels = [
              { id: 'flux_main', label: 'Main Base Grid', color: '#38bdf8' },
              { id: 'flux_quarry', label: 'Quarry & Ore Line', color: '#f59e0b' },
              { id: 'flux_nether', label: 'Nether & End Outpost', color: '#ef4444' },
              { id: 'flux_ae2', label: 'AE2 & EMC Core', color: '#a855f7' },
            ];
            const wirelessKinds = new Set([
              'flux_plug',
              'flux_point',
              'flux_controller',
              'ender_tesseract',
            ]);
            const allWirelessNodes = (world?.machines || []).filter((wm) =>
              wirelessKinds.has(normalizeMachineKind(wm.kind))
            );
            const peersOnChannel = allWirelessNodes.filter(
              (wm) => wm.id !== machine.id && wm.enabled && (wm.fluxChannelId || 'flux_main') === activeCh
            );
            const chStats = grid.wirelessChannels?.[activeCh];
            const chGenKw = chStats?.totalGenKw ?? network?.generationKw ?? 0;
            const chDemandKw = chStats?.totalDemandKw ?? network?.demandKw ?? 0;
            const chStoredFe = chStats?.totalStoredFe ?? network?.storedEnergy ?? 0;
            const hasFePower = chGenKw > 0 || chStoredFe > 0;
            const statusText = !machine.enabled
              ? 'Paused (Disabled)'
              : normKind === 'ender_tesseract'
                ? peersOnChannel.length > 0 && hasFePower
                  ? `Linked (${peersOnChannel.length} peer${peersOnChannel.length === 1 ? '' : 's'}) · Sharing +${chGenKw}/-${chDemandKw} GF/t`
                  : peersOnChannel.length > 0
                    ? `Linked (${peersOnChannel.length} peer${peersOnChannel.length === 1 ? '' : 's'}) · Items & Fluids Active (No Power Source)`
                    : hasFePower
                      ? `Power Ready (+${chGenKw} GF/t) · Place 2nd Tesseract on Channel`
                      : 'Standalone · Omni-Vault Ready (Connect Generator & 2nd Tesseract)'
                : peersOnChannel.length > 0 && hasFePower
                  ? `Linked (${peersOnChannel.length} peer${peersOnChannel.length === 1 ? '' : 's'}) · Sharing +${chGenKw}/-${chDemandKw} GF/t`
                  : hasFePower
                    ? `Power Ready (+${chGenKw} GF/t) · Add Flux Point / Tesseract`
                    : 'Waiting for Connected Generator or Battery on Channel';
            const statusColor = !machine.enabled
              ? 'text-[#f87171]'
              : peersOnChannel.length > 0 && hasFePower
                ? 'text-[#34d399]'
                : peersOnChannel.length > 0 || hasFePower
                  ? 'text-[#fbbf24]'
                  : 'text-[#94a3b8]';

            return (
              <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#38bdf8]">
                    <Zap className="w-4 h-4" />
                    {normKind === 'ender_tesseract'
                      ? 'Thermal Ender Tesseract Dimensional Channel'
                      : `Flux Networks Wireless Channel (${normKind.replace(/_/g, ' ').toUpperCase()})`}
                  </span>
                  <span className={`font-mono text-[11px] ${statusColor}`}>
                    {statusText}
                  </span>
                </div>
                <p className="text-xs text-[#94a3b8]">
                  {normKind === 'ender_tesseract'
                    ? 'Merges connected power grids, Flux Batteries, items (Hoppers, Item Pipes & machine outputs), and fluids (Fluid Pipes, Pressurized Pipes & Tanks) across any distance or dimension on the same channel.'
                    : normKind === 'flux_plug'
                      ? 'Exports generator & battery FE into your wireless Flux Network channel across Overworld, Nether, and The End.'
                      : normKind === 'flux_point'
                        ? 'Receives shared wireless FE from any Flux Plug or Ender Tesseract on the same channel.'
                        : 'Wirelessly charges your Jetpack, Angel Ring, and Mining Gadgets from any dimension while this channel has power.'}
                </p>

                {/* Live Channel Telemetry Bar */}
                <div className="grid grid-cols-3 gap-2 bg-[#0d1118] border border-[#242c38] p-2.5 text-[11px] font-mono">
                  <div>
                    <div className="text-[10px] uppercase text-[#64748b]">Linked Peers</div>
                    <div className="text-white font-semibold mt-0.5">
                      {peersOnChannel.length} active node{peersOnChannel.length === 1 ? '' : 's'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-[#64748b]">Shared Grid</div>
                    <div className="text-[#f59e0b] font-semibold mt-0.5">
                      +{chGenKw}/-{chDemandKw} GF/t
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-[#64748b]">Stored Reserve</div>
                    <div className="text-[#34d399] font-semibold mt-0.5">
                      {chStoredFe > 0 ? `${Math.round(chStoredFe).toLocaleString()} FE` : '0 FE'}
                    </div>
                  </div>
                </div>

                {peersOnChannel.length > 0 && (
                  <div className="bg-[#0d1118] border border-[#242c38] p-2 space-y-1">
                    <div className="text-[10px] font-mono uppercase text-[#64748b]">
                      Connected Nodes on {activeCh}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {peersOnChannel.slice(0, 6).map((p) => (
                        <span
                          key={p.id}
                          className="font-mono text-[10px] px-1.5 py-0.5 bg-[#151c27] border border-[#2b3545] text-[#cbd5e1]"
                        >
                          {MACHINE_SPECS[normalizeMachineKind(p.kind)]?.name || p.kind} ·{' '}
                          {(p.dimensionId || 'overworld').toUpperCase()} ({p.x}, {p.y}, {p.z})
                        </span>
                      ))}
                      {peersOnChannel.length > 6 && (
                        <span className="font-mono text-[10px] text-[#94a3b8]">
                          +{peersOnChannel.length - 6} more
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {!hasFePower && (
                  <div className="text-[11px] font-mono text-[#fbbf24] bg-[#1c1912] border border-[#4d3d18] px-2.5 py-1.5">
                    No active generator or charged Flux Battery is touching any node on this channel. Place a generator or Universal Conduit directly adjacent (on a flat face) to any Tesseract on <span className="text-white">{activeCh}</span>.
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  {channels.map((ch) => {
                    const selected = activeCh === ch.id;
                    const countOnCh = allWirelessNodes.filter(
                      (wm) => wm.enabled && (wm.fluxChannelId || 'flux_main') === ch.id
                    ).length;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => onUpdateMachine({ ...machine, fluxChannelId: ch.id })}
                        className={`p-2.5 border text-left text-xs cursor-pointer ${
                          selected
                            ? 'border-[#38bdf8] bg-[#162638] text-white'
                            : 'border-[#2b3340] bg-[#151a23] text-[#94a3b8] hover:text-white'
                        }`}
                      >
                        <div className="font-semibold flex items-center justify-between gap-1">
                          <span style={{ color: selected ? ch.color : undefined }}>{ch.label}</span>
                          {selected ? (
                            <span className="font-mono text-[10px] text-[#34d399]">LINKED</span>
                          ) : (
                            <span className="font-mono text-[10px] text-[#64748b]">
                              {countOnCh} node{countOnCh === 1 ? '' : 's'}
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-[10px] text-[#64748b] mt-0.5 flex items-center justify-between">
                          <span>{ch.id}</span>
                          {selected && (
                            <span className="text-[#94a3b8]">
                              {countOnCh} total
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* 11. PROJECTE ENERGY COLLECTOR MK1 -> MK3 */}
          {normKind === 'emc_collector' && (() => {
            const tier = machine.collectorTier || 1;
            const rateByTier = [0, 40, 160, 640];
            const nextUpgradeItem: ResourceItemId | null =
              tier === 1 ? 'dark_matter' : tier === 2 ? 'red_matter' : null;
            const availMat = nextUpgradeItem ? getCombinedCount(nextUpgradeItem) : 0;
            return (
              <div className="bg-[#12161e] border border-[#2b3340] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#fbbf24]">
                    <Sun className="w-4 h-4" />
                    ProjectE Energy Collector MK{tier}
                  </span>
                  <span className="font-mono text-xs text-[#34d399] tabular-nums">
                    +{rateByTier[tier] || 40} EMC/sec (Daylight / Glowstone)
                  </span>
                </div>
                <p className="text-xs text-[#94a3b8]">
                  Converts ambient skylight into pure ProjectE EMC energy, automatically crediting your Transmutation Table balance every second.
                </p>
                {nextUpgradeItem && onUpgradeEmcCollector ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0d1118] border border-[#263040] p-2.5 text-xs">
                    <span className="text-[#cbd5e1]">
                      Upgrade to <strong className="text-[#fbbf24]">MK{tier + 1}</strong> (+{rateByTier[tier + 1]} EMC/sec) — Needs 2× {ITEMS[nextUpgradeItem]?.name} ({availMat} owned)
                    </span>
                    <button
                      type="button"
                      disabled={availMat < 2}
                      onClick={() => onUpgradeEmcCollector(machine.id)}
                      className="bg-[#f59e0b] hover:bg-[#fbbf24] disabled:opacity-40 px-3 py-1.5 text-xs font-bold text-[#10141b] cursor-pointer"
                    >
                      Upgrade to MK{tier + 1}
                    </button>
                  </div>
                ) : (
                  <div className="text-xs font-mono text-[#34d399]">
                    Maximum Tier Reached (MK3 · 640 EMC/sec)
                  </div>
                )}
              </div>
            );
          })()}

          {/* 12. DIRECT WORKSTATION LAUNCHERS (Furnace / ProjectE Transmutation / Tinkers Smeltery / End Portal) */}
          {(normKind === 'furnace' ||
            normKind === 'transmutation_table' ||
            normKind === 'smeltery_controller') &&
            onOpenWorkstation && (
              <div className="bg-[#12161e] border border-[#22d3ee]/45 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-white">
                    {normKind === 'furnace'
                      ? 'Cobblestone Furnace Interface'
                      : normKind === 'transmutation_table'
                        ? 'ProjectE EMC Transmutation Table'
                        : "Tinkers' Construct Deep Smeltery"}
                  </div>
                  <div className="text-[11px] text-[#94a3b8]">
                    Open the full interactive workstation panel with docked JEI recipe browser.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWorkstation(
                      normKind === 'furnace'
                        ? 'furnace'
                        : normKind === 'transmutation_table'
                          ? 'transmutation'
                          : 'smeltery',
                      machine.id
                    );
                  }}
                  className="bg-[#22d3ee] hover:bg-[#38bdf8] px-4 py-2 text-xs font-bold text-[#06131a] cursor-pointer"
                >
                  Open Workstation UI
                </button>
              </div>
            )}

          {normKind === 'end_portal' && onTravelDimension && (
            <div className="bg-[#12161e] border border-[#a855f7]/55 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-[#d8b4fe]">
                  Activated End Portal Frame (The End)
                </div>
                <div className="text-[11px] text-[#94a3b8]">
                  Step through the starfield rift to enter The End island and face the Ender Dragon.
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onTravelDimension('the_end');
                }}
                className="bg-[#9333ea] hover:bg-[#a855f7] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Enter The End
              </button>
            </div>
          )}
          {(normKind === 'draconic_fusion_core' ||
            normKind === 'draconic_energy_core' ||
            normKind === 'draconic_reactor') && (
            <div className="space-y-3">
              {/* Physical Fusion Injectors Scanner Telemetry */}
              {normKind === 'draconic_fusion_core' && physicalInjectorScan && (
                <div className="bg-[#121622] border border-[#38bdf8]/45 p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-bold text-[#7dd3fc]">
                      Physical Fusion Injectors Detected (≤6.5 blocks)
                    </span>
                    <span className="font-bold text-[#fbbf24] tabular-nums">
                      {physicalInjectorScan.count} Placed · Highest: {physicalInjectorScan.highestTier}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#94a3b8]">
                    Place Basic, Wyvern, Draconic, or Chaotic Fusion Injectors around this Core to fire live converging 3D plasma beams from their exact world positions.
                  </p>
                </div>
              )}

              {/* Live 5-Variable Draconic Reactor Stabilization Console */}
              {normKind === 'draconic_reactor' && draconicReactorState && (
                <div
                  className={`p-3.5 border space-y-3 ${
                    draconicReactorState.phase === 'critical'
                      ? 'bg-[#2a0c0c] border-[#ef4444]'
                      : 'bg-[#14101c] border-[#f97316]/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-display text-xs font-bold text-[#fed7aa] uppercase tracking-wider">
                        Draconic Reactor · 5-Variable Stabilization Matrix
                      </div>
                      <div className="text-[11px] font-mono text-[#94a3b8]">
                        Phase: <strong className="text-[#fbbf24] uppercase">{draconicReactorState.phase}</strong>
                        {draconicReactorState.phase === 'critical' && (
                          <span className="text-[#f87171] font-bold ml-2">
                            MELTDOWN IN {draconicReactorState.criticalCountdownSec}s!
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="font-mono text-xs font-bold text-[#34d399] tabular-nums">
                      +{draconicReactorState.generationRfTick.toLocaleString()} RF/t
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] font-mono tabular-nums">
                    <div className="bg-[#0b0e16] border border-white/10 p-2">
                      <div className="text-[9px] text-[#94a3b8]">Core Temp</div>
                      <div
                        className={`font-bold ${
                          draconicReactorState.coreTempC > 8200
                            ? 'text-[#ef4444]'
                            : draconicReactorState.coreTempC > 6500
                              ? 'text-[#fbbf24]'
                              : 'text-[#38bdf8]'
                        }`}
                      >
                        {Math.round(draconicReactorState.coreTempC).toLocaleString()}°C
                      </div>
                    </div>
                    <div className="bg-[#0b0e16] border border-white/10 p-2">
                      <div className="text-[9px] text-[#94a3b8]">Containment</div>
                      <div
                        className={`font-bold ${
                          draconicReactorState.containmentFieldPct < 20
                            ? 'text-[#ef4444]'
                            : 'text-[#22d3ee]'
                        }`}
                      >
                        {draconicReactorState.containmentFieldPct.toFixed(1)}%
                      </div>
                    </div>
                    <div className="bg-[#0b0e16] border border-white/10 p-2">
                      <div className="text-[9px] text-[#94a3b8]">Saturation</div>
                      <div className="font-bold text-[#a855f7]">
                        {draconicReactorState.energySaturationPct.toFixed(1)}%
                      </div>
                    </div>
                    <div className="bg-[#0b0e16] border border-white/10 p-2">
                      <div className="text-[9px] text-[#94a3b8]">Fuel Conv.</div>
                      <div className="font-bold text-[#f97316]">
                        {draconicReactorState.fuelConversionPct.toFixed(1)}%
                      </div>
                    </div>
                    <div className="bg-[#0b0e16] border border-white/10 p-2">
                      <div className="text-[9px] text-[#94a3b8]">Fuel Blocks</div>
                      <div className="font-bold text-[#fde047]">
                        {draconicReactorState.fuelBlocksLoaded}/8
                      </div>
                    </div>
                  </div>

                  {/* Flux Gates: Input & Output RF/t */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1">
                      <div className="flex justify-between font-mono text-[11px] tabular-nums">
                        <span className="text-[#38bdf8]">Input Shield Gate</span>
                        <span className="text-white">
                          {draconicReactorState.inputGateRfTick.toLocaleString()} RF/t
                        </span>
                      </div>
                      <input
                        type="range"
                        min={5000}
                        max={250000}
                        step={5000}
                        value={draconicReactorState.inputGateRfTick}
                        onChange={(e) =>
                          onUpdateMachine({
                            ...machine,
                            draconicReactor: {
                              ...draconicReactorState,
                              inputGateRfTick: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full accent-[#38bdf8] cursor-pointer"
                      />
                    </label>
                    <label className="space-y-1">
                      <div className="flex justify-between font-mono text-[11px] tabular-nums">
                        <span className="text-[#f97316]">Output Drain Gate</span>
                        <span className="text-white">
                          {draconicReactorState.outputGateRfTick.toLocaleString()} RF/t
                        </span>
                      </div>
                      <input
                        type="range"
                        min={10000}
                        max={600000}
                        step={10000}
                        value={draconicReactorState.outputGateRfTick}
                        onChange={(e) =>
                          onUpdateMachine({
                            ...machine,
                            draconicReactor: {
                              ...draconicReactorState,
                              outputGateRfTick: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full accent-[#f97316] cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={
                        draconicReactorState.fuelBlocksLoaded >= 8 ||
                        (!isCreative && (character.inventory.awakened_draconium || 0) < 1)
                      }
                      onClick={() => onLoadDraconicReactorFuel?.(machine.id)}
                      className="min-h-[40px] px-3 py-1.5 text-xs font-bold bg-[#f59e0b] hover:bg-[#fbbf24] disabled:opacity-40 text-[#0c0a09] cursor-pointer"
                    >
                      +Load 1 Awakened Draconium ({character.inventory.awakened_draconium || 0} in bag)
                    </button>
                    {draconicReactorState.phase === 'cold' && (
                      <button
                        type="button"
                        disabled={draconicReactorState.fuelBlocksLoaded <= 0}
                        onClick={() =>
                          onUpdateMachine({
                            ...machine,
                            draconicReactor: {
                              ...draconicReactorState,
                              phase: 'warming_up',
                            },
                          })
                        }
                        className="min-h-[40px] px-3 py-1.5 text-xs font-bold bg-[#38bdf8] hover:bg-[#7dd3fc] disabled:opacity-40 text-[#08131a] cursor-pointer"
                      >
                        Charge Containment Field
                      </button>
                    )}
                    {draconicReactorState.phase === 'warming_up' && (
                      <button
                        type="button"
                        disabled={draconicReactorState.coreTempC < 2000}
                        onClick={() =>
                          onUpdateMachine({
                            ...machine,
                            draconicReactor: {
                              ...draconicReactorState,
                              phase: 'running',
                            },
                          })
                        }
                        className="min-h-[40px] px-3 py-1.5 text-xs font-bold bg-[#10b981] hover:bg-[#34d399] disabled:opacity-40 text-[#08130e] cursor-pointer"
                      >
                        Activate Reactor ({Math.round(draconicReactorState.coreTempC)}/2000°C)
                      </button>
                    )}
                    {(draconicReactorState.phase === 'running' ||
                      draconicReactorState.phase === 'critical') && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateMachine({
                            ...machine,
                            draconicReactor: {
                              ...draconicReactorState,
                              phase: 'stopping',
                            },
                          })
                        }
                        className="min-h-[40px] px-3 py-1.5 text-xs font-bold bg-[#ef4444] hover:bg-[#f87171] text-white cursor-pointer"
                      >
                        Emergency Safe Shutdown
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Tier 1-8 Draconic Energy Core Storage & Wireless Armor Recharge */}
              {normKind === 'draconic_energy_core' && (
                <div className="bg-[#121622] border border-[#38bdf8]/60 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-display text-xs font-bold text-[#7dd3fc]">
                        Draconic Energy Core · Tier {energyCoreSpec.tier} / 8
                      </div>
                      <div className="text-[11px] font-mono text-[#cbd5e1] tabular-nums">
                        Max Capacity: <strong className="text-[#fbbf24]">{energyCoreSpec.capacityDisplay}</strong> · 3D Orb Scale: {energyCoreSpec.orbScale.toFixed(2)}×
                      </div>
                    </div>
                    {onRechargeDraconicArmor && (
                      <button
                        type="button"
                        onClick={onRechargeDraconicArmor}
                        className="min-h-[40px] px-3 py-1.5 text-xs font-bold bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#08131a] cursor-pointer"
                      >
                        Wireless Charge Draconic Armor RF
                      </button>
                    )}
                  </div>
                  {nextEnergyCoreSpec ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0b0f17] border border-white/10 p-2.5 text-xs">
                      <div className="space-y-0.5">
                        <div className="font-semibold text-white">
                          Upgrade to Tier {nextEnergyCoreSpec.tier} ({nextEnergyCoreSpec.capacityDisplay})
                        </div>
                        <div className="text-[11px] font-mono text-[#94a3b8]">
                          Requires:{' '}
                          {nextEnergyCoreSpec.upgradeCost
                            .map((c) => `${c.qty}× ${ITEMS[c.itemId]?.shortName || c.itemId}`)
                            .join(' + ')}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onUpgradeDraconicEnergyCore?.(machine.id)}
                        className="min-h-[40px] px-3 py-1.5 text-xs font-bold bg-[#f97316] hover:bg-[#fb923c] text-[#0c0a09] cursor-pointer"
                      >
                        Upgrade Core to T{nextEnergyCoreSpec.tier}
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs font-mono text-[#fbbf24]">
                      Tier 8 Maximum Capacity (9.22 Trillion RF) Achieved!
                    </div>
                  )}
                </div>
              )}

              {onOpenDraconicRitualModal && (
                <div className="bg-[#15111d] border border-[#f97316]/65 p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-bold text-[#fed7aa]">
                      Draconic Evolution · 3D Ritual Infusion Interface
                    </div>
                    <div className="text-[11px] text-[#94a3b8]">
                      Open the dedicated fusion matrix to select infusions and track live 3D injector beams and progress in the world.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDraconicRitualModal(machine.id);
                    }}
                    className="min-h-[44px] bg-[#f97316] hover:bg-[#fb923c] px-4 py-2 text-xs font-bold text-[#0c0a09] cursor-pointer transition-colors"
                  >
                    Open Ritual Infusion Modal
                  </button>
                </div>
              )}
              <DraconicRitualInfusionPanel
                machine={machine}
                normKind={normKind}
                isPowered={isPowered}
                isCreative={isCreative || world?.mode === 'peaceful'}
                character={character}
                storageInventory={storageInventory}
                onDraconicRitualInfuse={onDraconicRitualInfuse}
              />
            </div>
          )}
          </>
          )}

          {/* Footer: Owner-Only 2-Step Safe Wrench Dismantle */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2b3340] pt-3">
            <span className="text-[11px] text-[#8d9cb0]">
              Placed By: <strong className="text-[#e2e8f0]">{machine.ownerName}</strong>
            </span>
            {isOwner ? (
              confirmDismantle ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onDismantleMachine(machine.id);
                      onClose();
                    }}
                    className="min-h-[38px] bg-[#ef4444] hover:bg-[#dc2626] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                  >
                    Confirm Dismantle
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDismantle(false)}
                    className="min-h-[38px] border border-[#323b49] bg-[#1e2631] px-3 py-1.5 text-xs text-[#cbd5e1] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDismantle(true)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 border border-[#ef4444]/60 bg-[#ef4444]/10 px-3 py-1.5 text-xs font-medium text-[#fca5a5] hover:bg-[#ef4444]/20 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Wrench Dismantle (Returns Machine + Augments)
                </button>
              )
            ) : (
              <span className="text-[11px] font-mono text-[#f59e0b]">
                Only {machine.ownerName} (original placer) can dismantle this machine
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="hidden xl:flex shrink-0">
        <NeiSidebar inventory={character.inventory} />
      </div>
      </div>
    </div>
  );
};
