import React from 'react';
import {
  Award,
  Backpack,
  BookOpen,
  Coins,
  Compass,
  Cpu,
  Crown,
  Flame,
  LayoutGrid,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { MAX_HIRED_GUARDS } from '../data/catalog';
import { FTB_MINECRAFT_QUESTS } from '../data/ftbMinecraftData';
import {
  FTB_MODPACK_EXTRA_QUESTS,
  getFtbModpackProfile,
} from '../data/ftbModpacksData';
import { FTB_REMAKE_QUESTS } from '../data/ftbRemakeData';
import { SKYBLOCK_ALL_IN_ONE_QUESTS } from '../data/rpgFtbData';
import type { CharacterProfile, PowerGridSnapshot, WorldData } from '../types/game';
import type { ClassWorkersTradeTab } from './ClassTradeWorkersModal';
import type { ShopModalTab } from './ShopModal';
import { PWAInstallButton } from './PWAInstallButton';

interface GameHubModalProps {
  character: CharacterProfile;
  world: WorldData;
  grid: PowerGridSnapshot;
  myPlacedMachinesCount: number;
  totalMeItems: number;
  isMultiplayer: boolean;
  remotePlayersCount: number;
  onOpenRpgSkills?: () => void;
  onOpenEnchanting?: () => void;
  onOpenInventory: () => void;
  onOpenShop: (tab?: ShopModalTab) => void;
  onOpenClassWorkersTrade: (tab?: ClassWorkersTradeTab) => void;
  onOpenFtbQuests: () => void;
  onOpenJeiExplorer: () => void;
  onOpenClaims: () => void;
  onOpenWaystones: () => void;
  onOpenMultiplayer: () => void;
  activeDraconicRitualsCount?: number;
  onOpenDraconicRituals?: () => void;
  onOpenPersonalHelper?: () => void;
  onOpenStarterTownShop?: () => void;
  onOpenPrivateTownVault?: () => void;
  onOpenServerPlugins?: () => void;
  isWorldOwner?: boolean;
  onOpenOwnerOpTab?: () => void;
  onReturnToLobby?: () => void;
  onClose: () => void;
}

export const GameHubModal: React.FC<GameHubModalProps> = ({
  character,
  world,
  grid,
  myPlacedMachinesCount,
  totalMeItems,
  isMultiplayer,
  remotePlayersCount,
  onOpenRpgSkills,
  onOpenEnchanting,
  onOpenInventory,
  onOpenShop,
  onOpenClassWorkersTrade,
  onOpenFtbQuests,
  onOpenJeiExplorer,
  onOpenClaims,
  onOpenWaystones,
  onOpenMultiplayer,
  activeDraconicRitualsCount = 0,
  onOpenDraconicRituals,
  onOpenPersonalHelper,
  onOpenStarterTownShop,
  onOpenPrivateTownVault,
  onOpenServerPlugins,
  isWorldOwner = false,
  onOpenOwnerOpTab,
  onClose,
}) => {
  const draconicAltarCount = world.machines.filter(
    (m) =>
      m.kind === 'draconic_fusion_core' ||
      m.kind === 'draconic_reactor' ||
      m.kind === 'draconic_energy_core'
  ).length;
  const isSkyblock = world.mapType === 'skyblock';
  const modpack = getFtbModpackProfile(world.modpackId, world.mapType);

  const guards = character.hiredGuards || [];
  const activeGuards = guards.filter((g) => g.active).length;

  const claimedSet = new Set(character.claimedQuestIds || []);
  const activeQuests =
    world.modpackId === 'all_in_one'
      ? [
          ...FTB_MINECRAFT_QUESTS,
          ...FTB_REMAKE_QUESTS,
          ...SKYBLOCK_ALL_IN_ONE_QUESTS,
          ...FTB_MODPACK_EXTRA_QUESTS,
        ]
      : isSkyblock
        ? [...SKYBLOCK_ALL_IN_ONE_QUESTS, ...FTB_MODPACK_EXTRA_QUESTS]
        : [...FTB_MINECRAFT_QUESTS, ...FTB_REMAKE_QUESTS, ...FTB_MODPACK_EXTRA_QUESTS];
  const claimedCount = activeQuests.filter((q) => claimedSet.has(q.id)).length;
  const claimableQuests = activeQuests.filter(
    (q) => !claimedSet.has(q.id) && q.isCompleted(character, world)
  ).length;
  const questPct =
    activeQuests.length > 0 ? Math.round((claimedCount / activeQuests.length) * 100) : 0;

  const totalBagItems = Object.values(character.inventory || {}).reduce(
    (sum, qty) => sum + (qty || 0),
    0
  );

  const openEnchantHandler = onOpenEnchanting || onOpenRpgSkills || onOpenInventory;

  const launch = (fn: () => void) => {
    onClose();
    fn();
  };

  return (
    <div className="mobile-sheet-backdrop" onClick={onClose}>
      <div
        className="mobile-sheet-panel ftb-panel max-w-4xl text-[#eef2f6]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-sheet-handle" aria-hidden="true" />

        {/* Classic FTB Modpack Header */}
        <div className="px-3 sm:px-6 py-2.5 sm:py-3.5 border-b-2 border-[#171b22] bg-[#1e232c] flex items-center justify-between gap-2 sm:gap-3 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 ftb-slot flex items-center justify-center text-[#38bdf8] shrink-0">
              <LayoutGrid className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-lg font-bold tracking-tight truncate">
                FTB Command Hub
              </h2>
              <div className="flex flex-wrap items-center gap-x-1.5 sm:gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-[#94a3b8] font-mono tabular-nums">
                <span className="font-semibold truncate" style={{ color: modpack.accentColor }}>
                  {modpack.shortName}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#a3e635]">Lv.{character.level}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#fbbf24] inline-flex items-center gap-0.5">
                  <Coins className="w-3 h-3" />
                  {character.credits.toLocaleString()}c
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close FTB Hub"
              className="min-h-[38px] min-w-[38px] sm:min-h-[42px] sm:min-w-[42px] ftb-slot hover:border-[#64748b] flex items-center justify-center text-[#cbd5e1] cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-2.5 sm:p-5 space-y-3 sm:space-y-4 safe-pb">
          {/* Primary Spotlight: Active FTB Modpack & Quest Book */}
          <button
            type="button"
            onClick={() => launch(onOpenFtbQuests)}
            className={`w-full text-left p-3 sm:p-4 ftb-bevel-box transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 ${
              claimableQuests > 0
                ? 'border-[#fbbf24]/80 bg-[#252116]'
                : 'hover:border-[#64748b]'
            }`}
          >
            <div className="space-y-1.5 sm:space-y-2 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <Award className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" style={{ color: modpack.accentColor }} />
                <span className="font-display text-xs sm:text-base font-bold text-[#f3f5f8]">
                  {modpack.shortName} · FTB Quests Book
                </span>
                <span className="hidden sm:inline font-mono text-xs text-[#94a3b8]">Key Q</span>
              </div>
              <p className="hidden sm:block text-xs text-[#a1aebf] leading-relaxed">
                {modpack.tagline} — {modpack.featuredMods.join(' · ')}
              </p>
              <div className="flex items-center gap-2.5 pt-0.5 max-w-md">
                <div className="flex-1 h-2 bg-[#14171d] border border-[#3a414d] overflow-hidden">
                  <div
                    className="h-full transition-all duration-150"
                    style={{ width: `${questPct}%`, backgroundColor: modpack.accentColor }}
                  />
                </div>
                <span className="font-mono text-[10px] sm:text-[11px] text-[#cbd5e1] tabular-nums shrink-0">
                  {claimedCount}/{activeQuests.length} ({questPct}%)
                </span>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
              <span
                className={`font-mono text-[11px] sm:text-xs font-bold tabular-nums ${
                  claimableQuests > 0 ? 'text-[#fbbf24]' : 'text-[#94a3b8]'
                }`}
              >
                {claimableQuests > 0
                  ? `${claimableQuests} ${claimableQuests === 1 ? 'Reward' : 'Rewards'} Ready`
                  : '5 FTB Modpack Lines'}
              </span>
              <span className="min-h-[36px] sm:min-h-[42px] px-3 sm:px-4 bg-[#d97706] hover:bg-[#f59e0b] text-[#111419] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap border-t border-l border-[#fde68a]/60 border-b-2 border-r-2 border-[#78350f]">
                <BookOpen className="w-3.5 h-3.5" />
                Open Quests
              </span>
            </div>
          </button>

          {/* Classic FTB Modpack Destination Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
            {/* Personal Survival Helper (Strictly 1 Per Player) */}
            <button
              type="button"
              onClick={() =>
                launch(() =>
                  onOpenPersonalHelper ? onOpenPersonalHelper() : onOpenClassWorkersTrade('guards')
                )
              }
              className="text-left p-2.5 sm:p-3.5 ftb-bevel-box hover:border-[#34d399]/75 active:scale-[0.98] transition-all cursor-pointer flex flex-col justify-between gap-2 min-h-[88px] sm:min-h-[118px]"
            >
              <div>
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 sm:gap-2 font-display text-xs sm:text-sm font-bold text-[#f3f5f8]">
                    <Shield className="w-4 h-4 text-[#34d399] shrink-0" />
                    <span className="truncate">My Survival Helper (1/1)</span>
                  </span>
                  <span className="hidden sm:inline font-mono text-[11px] text-[#34d399]">U</span>
                </div>
                <p className="mt-1 text-[11px] sm:text-xs text-[#94a3b8] line-clamp-2">
                  Pick basic resources or food to gather, fight hostile mobs, upgrade armor/weapons/tools, 20s auto-respawn.
                </p>
              </div>
              <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono tabular-nums pt-2 border-t border-[#171b22]">
                <span className="text-[#cbd5e1]">
                  {character.personalHelper?.alive === false ? 'Respawning...' : '1/1 Active'}
                </span>
                <span className="text-[#34d399]">
                  {character.personalHelper
                    ? `${Math.round(character.personalHelper.hp)}/${character.personalHelper.maxHp} HP`
                    : 'Ready'}
                </span>
              </div>
            </button>

            {/* Starter Town Basic Resource & Tool Coin Shop */}
            <button
              type="button"
              onClick={() =>
                launch(() =>
                  onOpenStarterTownShop ? onOpenStarterTownShop() : onOpenShop('machines_augments')
                )
              }
              className="text-left p-3 sm:p-3.5 ftb-bevel-box hover:border-[#fbbf24]/75 active:scale-[0.98] transition-all cursor-pointer flex flex-col justify-between gap-2.5 min-h-[112px] sm:min-h-[118px]"
            >
              <div>
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 sm:gap-2 font-display text-xs sm:text-sm font-bold text-[#f3f5f8]">
                    <Coins className="w-4 h-4 text-[#fbbf24] shrink-0" />
                    <span className="truncate">Starter Town Shop</span>
                  </span>
                  <span className="hidden sm:inline font-mono text-[11px] text-[#fbbf24]">G</span>
                </div>
                <p className="mt-1 text-[11px] sm:text-xs text-[#94a3b8] line-clamp-2">
                  Spend Coins on basic resources &amp; starter tools or sell raw surplus. All FTB machines remain crafted!
                </p>
              </div>
              <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono tabular-nums pt-2 border-t border-[#171b22]">
                <span className="text-[#7dd3fc] truncate">ME {totalMeItems.toLocaleString()}</span>
                <span className="text-[#fbbf24] shrink-0">{character.credits.toLocaleString()}c</span>
              </div>
            </button>

            {/* Private Per-Player Town Vault Chest */}
            {onOpenPrivateTownVault && (
              <button
                type="button"
                onClick={() => launch(onOpenPrivateTownVault)}
                className="text-left p-3 sm:p-3.5 ftb-bevel-box hover:border-[#a855f7]/75 active:scale-[0.98] transition-all cursor-pointer flex flex-col justify-between gap-2.5 min-h-[112px] sm:min-h-[118px]"
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1.5 sm:gap-2 font-display text-xs sm:text-sm font-bold text-[#f3f5f8]">
                      <ShieldCheck className="w-4 h-4 text-[#c084fc] shrink-0" />
                      <span className="truncate">Private Town Vault</span>
                    </span>
                    <span className="hidden sm:inline font-mono text-[11px] text-[#c084fc]">LOCK</span>
                  </div>
                  <p className="mt-1 text-[11px] sm:text-xs text-[#94a3b8] line-clamp-2">
                    Your personal Starter Town chest — strictly invisible to other players in multiplayer.
                  </p>
                </div>
                <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono tabular-nums pt-2 border-t border-[#171b22]">
                  <span className="text-[#c084fc]">Private Only</span>
                  <span className="text-[#cbd5e1]">
                    {Object.values(character.personalVaultInventory || {}).reduce(
                      (s, q) => s + (q || 0),
                      0
                    )}{' '}
                    stored
                  </span>
                </div>
              </button>
            )}

            {/* Server Plugins Hub */}
            {onOpenServerPlugins && (
              <button
                type="button"
                onClick={() => launch(onOpenServerPlugins)}
                className="text-left p-3 sm:p-3.5 ftb-bevel-box hover:border-[#38bdf8]/75 active:scale-[0.98] transition-all cursor-pointer flex flex-col justify-between gap-2.5 min-h-[112px] sm:min-h-[118px]"
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1.5 sm:gap-2 font-display text-xs sm:text-sm font-bold text-[#f3f5f8]">
                      <Compass className="w-4 h-4 text-[#38bdf8] shrink-0" />
                      <span className="truncate">SMP Plugins &amp; Waypoints</span>
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] sm:text-xs text-[#94a3b8] line-clamp-2">
                    EssentialsX (/spawn, /home), mcMMO, VeinMiner &amp; TreeCapitator, Gravestones &amp; JourneyMap.
                  </p>
                </div>
                <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono tabular-nums pt-2 border-t border-[#171b22]">
                  <span className="text-[#7dd3fc]">
                    {(character.journeyWaypoints || []).length} waypoints
                  </span>
                  <span className="text-[#34d399]">SMP Tools</span>
                </div>
              </button>
            )}

            {/* Strictly World Owner OP Console (FTB / NEI Admin Commands) */}
            {isWorldOwner && onOpenOwnerOpTab && (
              <button
                type="button"
                onClick={() => launch(onOpenOwnerOpTab)}
                className="text-left p-3 sm:p-3.5 ftb-bevel-box border-[#f59e0b]/70 bg-[#251f14] hover:border-[#fbbf24] active:scale-[0.98] transition-all cursor-pointer flex flex-col justify-between gap-2.5 min-h-[112px] sm:min-h-[118px]"
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1.5 sm:gap-2 font-display text-xs sm:text-sm font-bold text-[#fef3c7]">
                      <Crown className="w-4 h-4 text-[#fbbf24] shrink-0" />
                      <span className="truncate">Owner OP Commands</span>
                    </span>
                    <span className="hidden sm:inline font-mono text-[11px] text-[#fbbf24]">OP 4</span>
                  </div>
                  <p className="mt-1 text-[11px] sm:text-xs text-[#fde68a]/80 line-clamp-2">
                    FTB Owner-only console: /give item spawner, /gamemode, /time, /weather, /fly, /tp, /xp, /kill &amp; player OP.
                  </p>
                </div>
                <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono tabular-nums pt-2 border-t border-[#fbbf24]/25">
                  <span className="text-[#fbbf24] font-bold">Owner Only</span>
                  <span className="text-[#fde68a]">FTB Console</span>
                </div>
              </button>
            )}

            {/* Workbench, Backpack & 3x3 Craft */}
            <button
              type="button"
              onClick={() => launch(onOpenInventory)}
              className="text-left p-3 sm:p-3.5 ftb-bevel-box hover:border-[#f59e0b]/70 active:scale-[0.98] transition-all cursor-pointer flex flex-col justify-between gap-2.5 min-h-[112px] sm:min-h-[118px]"
            >
              <div>
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 sm:gap-2 font-display text-xs sm:text-sm font-bold text-[#f3f5f8]">
                    <Backpack className="w-4 h-4 text-[#f59e0b] shrink-0" />
                    <span className="truncate">Inventory &amp; 3×3 Craft</span>
                  </span>
                  <span className="hidden sm:inline font-mono text-[11px] text-[#64748b]">I</span>
                </div>
                <p className="mt-1 text-[11px] sm:text-xs text-[#94a3b8] line-clamp-2">
                  Craft all Tier 2–4 machines, tools &amp; armor, smelt ores, and manage your 9-slot hotbar.
                </p>
              </div>
              <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono tabular-nums pt-2 border-t border-[#171b22]">
                <span className="text-[#cbd5e1]">{totalBagItems.toLocaleString()} items</span>
                <span className="text-[#94a3b8] hidden sm:inline">Craft + Smelt</span>
              </div>
            </button>

            {/* Enchanting, Anvil & Tech Gear */}
            <button
              type="button"
              onClick={() => launch(openEnchantHandler)}
              className="text-left p-3 sm:p-3.5 ftb-bevel-box hover:border-[#c084fc]/70 active:scale-[0.98] transition-all cursor-pointer flex flex-col justify-between gap-2.5 min-h-[112px] sm:min-h-[118px]"
            >
              <div>
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 sm:gap-2 font-display text-xs sm:text-sm font-bold text-[#f3f5f8]">
                    <Sparkles className="w-4 h-4 text-[#c084fc] shrink-0" />
                    <span className="truncate">Enchanting &amp; Anvil</span>
                  </span>
                  <span className="hidden sm:inline font-mono text-[11px] text-[#64748b]">K</span>
                </div>
                <p className="mt-1 text-[11px] sm:text-xs text-[#94a3b8] line-clamp-2">
                  Spend Minecraft XP Levels &amp; Lapis on Efficiency, Fortune, Protection, and Tinkers Forge upgrades.
                </p>
              </div>
              <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono tabular-nums pt-2 border-t border-[#171b22]">
                <span className="text-[#a3e635]">XP Lv.{character.level}</span>
                <span className="text-[#c084fc] truncate">Enchant &amp; Repair</span>
              </div>
            </button>

            {/* Placed FE Machines & Grid */}
            <button
              type="button"
              onClick={() => launch(() => onOpenShop('placed_machines'))}
              className="text-left p-3 sm:p-3.5 ftb-bevel-box hover:border-[#38bdf8]/70 active:scale-[0.98] transition-all cursor-pointer flex flex-col justify-between gap-2.5 min-h-[112px] sm:min-h-[118px]"
            >
              <div>
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 sm:gap-2 font-display text-xs sm:text-sm font-bold text-[#f3f5f8]">
                    <SlidersHorizontal className="w-4 h-4 text-[#38bdf8] shrink-0" />
                    <span className="truncate">FE Power &amp; Machines</span>
                  </span>
                  <span className="hidden sm:inline font-mono text-[11px] text-[#64748b]">M</span>
                </div>
                <p className="mt-1 text-[11px] sm:text-xs text-[#94a3b8] line-clamp-2">
                  Inspect Tesseract wireless channels, fuel boilers, collect hoppers, and install crafted augments.
                </p>
              </div>
              <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono tabular-nums pt-2 border-t border-[#171b22]">
                <span className="text-[#cbd5e1]">{myPlacedMachinesCount} placed</span>
                <span
                  className={`inline-flex items-center gap-0.5 truncate ${
                    grid.totalGenKw >= grid.totalDemandKw ? 'text-[#34d399]' : 'text-[#f87171]'
                  }`}
                >
                  <Zap className="w-3 h-3 shrink-0" />+{grid.totalGenKw}/-{grid.totalDemandKw} FE/t
                </span>
              </div>
            </button>

            {/* Draconic Evolution Ritual Infusion Matrix */}
            {onOpenDraconicRituals && (
              <button
                type="button"
                onClick={() => launch(onOpenDraconicRituals)}
                className={`text-left p-3 sm:p-3.5 ftb-bevel-box active:scale-[0.98] transition-all cursor-pointer flex flex-col justify-between gap-2.5 min-h-[112px] sm:min-h-[118px] ${
                  activeDraconicRitualsCount > 0
                    ? 'border-[#facc15]/80 bg-[#241816]'
                    : 'hover:border-[#f97316]/75'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1.5 sm:gap-2 font-display text-xs sm:text-sm font-bold text-[#fff7ed]">
                      <Flame className="w-4 h-4 text-[#f97316] shrink-0" />
                      <span className="truncate">Draconic Rituals</span>
                    </span>
                    <span className="hidden sm:inline font-mono text-[11px] text-[#fb923c]">3D</span>
                  </div>
                  <p className="mt-1 text-[11px] sm:text-xs text-[#94a3b8] line-clamp-2">
                    Select Draconic Evolution infusions, channel Chaos Injectors, and track live 3D fusion progress.
                  </p>
                </div>
                <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono tabular-nums pt-2 border-t border-[#171b22]">
                  <span className="text-[#fdba74]">{draconicAltarCount} altars</span>
                  <span
                    className={
                      activeDraconicRitualsCount > 0
                        ? 'text-[#facc15] font-bold'
                        : 'text-[#94a3b8]'
                    }
                  >
                    {activeDraconicRitualsCount > 0
                      ? `${activeDraconicRitualsCount} fusing live`
                      : '9 Infusions'}
                  </span>
                </div>
              </button>
            )}

            {/* JEI Recipe Browser */}
            <button
              type="button"
              onClick={() => launch(onOpenJeiExplorer)}
              className="text-left p-3 sm:p-3.5 ftb-bevel-box hover:border-[#10b981]/70 active:scale-[0.98] transition-all cursor-pointer flex flex-col justify-between gap-2.5 min-h-[112px] sm:min-h-[118px]"
            >
              <div>
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 sm:gap-2 font-display text-xs sm:text-sm font-bold text-[#f3f5f8]">
                    <BookOpen className="w-4 h-4 text-[#10b981] shrink-0" />
                    <span className="truncate">JEI Recipe Index</span>
                  </span>
                  <span className="hidden sm:inline font-mono text-[11px] text-[#64748b]">J</span>
                </div>
                <p className="mt-1 text-[11px] sm:text-xs text-[#94a3b8] line-clamp-2">
                  Lookup every 3×3 recipe, Ex Nihilo sieve drop, 5× Mekanism ore line, Create press, and Botania infusion.
                </p>
              </div>
              <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono pt-2 border-t border-[#171b22]">
                <span className="text-[#34d399]">JEI Lookup</span>
                <span className="text-[#94a3b8] hidden sm:inline">Recipes &amp; Drops</span>
              </div>
            </button>

            {/* FTB Chunks & Claims */}
            <button
              type="button"
              onClick={() => launch(onOpenClaims)}
              className="text-left p-3 sm:p-3.5 ftb-bevel-box hover:border-[#34d399]/70 active:scale-[0.98] transition-all cursor-pointer flex flex-col justify-between gap-2.5 min-h-[112px] sm:min-h-[118px]"
            >
              <div>
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 sm:gap-2 font-display text-xs sm:text-sm font-bold text-[#f3f5f8]">
                    <ShieldCheck className="w-4 h-4 text-[#34d399] shrink-0" />
                    <span className="truncate">
                      {isSkyblock
                        ? 'Skyblock Island'
                        : world.mapType === 'oneblock'
                          ? 'OneBlock Island'
                          : 'FTB Chunks'}
                    </span>
                  </span>
                  <span className="hidden sm:inline font-mono text-[11px] text-[#64748b]">L</span>
                </div>
                <p className="mt-1 text-[11px] sm:text-xs text-[#94a3b8] line-clamp-2">
                  Claim 16×16 chunks, force-load automated factories, and manage team permissions.
                </p>
              </div>
              <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono pt-2 border-t border-[#171b22]">
                <span className="text-[#34d399]">{world.claims.length} claimed</span>
                <span className="text-[#94a3b8] hidden sm:inline">Chunk Map</span>
              </div>
            </button>

            {/* Waystones & Dimensions */}
            {!isSkyblock && world.mapType !== 'oneblock' && (
              <button
                type="button"
                onClick={() => launch(onOpenWaystones)}
                className="text-left p-3 sm:p-3.5 ftb-bevel-box hover:border-[#22d3ee]/70 active:scale-[0.98] transition-all cursor-pointer flex flex-col justify-between gap-2.5 min-h-[112px] sm:min-h-[118px]"
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1.5 sm:gap-2 font-display text-xs sm:text-sm font-bold text-[#f3f5f8]">
                      <Compass className="w-4 h-4 text-[#22d3ee] shrink-0" />
                      <span className="truncate">Waystones &amp; Realms</span>
                    </span>
                    <span className="hidden sm:inline font-mono text-[11px] text-[#64748b]">B</span>
                  </div>
                  <p className="mt-1 text-[11px] sm:text-xs text-[#94a3b8] line-clamp-2">
                    Warp between Overworld, Nether, The End &amp; Outer End Chaos Island to challenge the Chaos Guardian.
                  </p>
                </div>
                <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono pt-2 border-t border-[#171b22]">
                  <span className="text-[#7dd3fc]">4 Dimensions</span>
                  <span className="text-[#94a3b8]">
                    {(character.defeatedBossIds || []).length} slain
                  </span>
                </div>
              </button>
            )}

            {/* Multiplayer Co-op */}
            <button
              type="button"
              onClick={() => launch(onOpenMultiplayer)}
              className="text-left p-3 sm:p-3.5 ftb-bevel-box hover:border-[#10b981]/70 active:scale-[0.98] transition-all cursor-pointer flex flex-col justify-between gap-2.5 min-h-[112px] sm:min-h-[118px]"
            >
              <div>
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 sm:gap-2 font-display text-xs sm:text-sm font-bold text-[#f3f5f8]">
                    <Users className="w-4 h-4 text-[#10b981] shrink-0" />
                    <span className="truncate">Multiplayer Co-op</span>
                  </span>
                  <span className="hidden sm:inline font-mono text-[11px] text-[#64748b]">P</span>
                </div>
                <p className="mt-1 text-[11px] sm:text-xs text-[#94a3b8] line-clamp-2">
                  Host or join a shared FTB server world with invite codes and shared chunks.
                </p>
              </div>
              <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono pt-2 border-t border-[#171b22]">
                <span className={isMultiplayer ? 'text-[#34d399]' : 'text-[#94a3b8]'}>
                  {isMultiplayer ? `${remotePlayersCount + 1} online` : 'Solo'}
                </span>
                <span className="text-[#94a3b8]">Invite Code</span>
              </div>
            </button>
          </div>

          {/* FTB Survival Economy & Progression Guide */}
          <div className="ftb-bevel-box p-3.5 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#f3f5f8] flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#fbbf24]" />
                Pure FTB Ultimate + Draconic Evolution Rules
              </h3>
              <span className="font-mono text-[11px] text-[#34d399]">
                Starter Town Basic Shop · Craft All Tech · 1 Personal Helper Each
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-[11px] text-[#9aa8bc]">
              <div className="ftb-slot p-2.5">
                <div className="font-bold text-[#fbbf24] mb-0.5">1. Starter Town &amp; Private Vault</div>
                Buy basic early-game resources &amp; starter tools at Starter Town Shop, and store valuables in your strictly private Town Vault Chest.
              </div>
              <div className="ftb-slot p-2.5">
                <div className="font-bold text-[#34d399] mb-0.5">2. 1 Combat Survival Helper</div>
                Every joining player starts with 1 upgradeable Helper that gathers your chosen resources/food, fights mobs, and respawns in 20s.
              </div>
              <div className="ftb-slot p-2.5">
                <div className="font-bold text-[#c084fc] mb-0.5">3. Full Draconic Endgame</div>
                Craft all 18-mod FTB Ultimate machines, build physical Fusion Injectors, stabilize a Draconic Reactor, and defeat the Chaos Guardian!
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
