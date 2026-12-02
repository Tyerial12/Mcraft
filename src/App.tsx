import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AuthHub } from './components/AuthHub';
import { CharacterCreationModal } from './components/CharacterCreationModal';
import { ClaimManagerModal } from './components/ClaimManagerModal';
import {
  ClassTradeWorkersModal,
  type ClassWorkersTradeTab,
} from './components/ClassTradeWorkersModal';
import {
  ContainerModal,
  sortBackpackInventoryByCategory,
} from './components/ContainerModal';
import { Ae2WirelessTerminalModal } from './components/Ae2WirelessTerminalModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FtbNetworkOverviewModal } from './components/FtbNetworkOverviewModal';
import { FtbQuestsJeiModal } from './components/FtbQuestsJeiModal';
import { GameHubModal } from './components/GameHubModal';
import { MachineConsoleModal } from './components/MachineConsoleModal';
import { MinecraftHud } from './components/MinecraftHud';
import { executeBotaniaInfusion } from './engine/ftb/botaniaEngine';
import {
  computeWorldThreatProfile,
  rollNextWorldEventDelayMs,
  rollTieredWorldEventRewards,
  type WorldThreatProfile,
} from './engine/progressionBalance';
import { FTB_MINECRAFT_QUESTS } from './data/ftbMinecraftData';
import {
  FTB_MODPACK_EXTRA_QUESTS,
  isStarterCoinItem,
  isStarterCoinMachine,
} from './data/ftbModpacksData';
import {
  CREATE_MIXER_RECIPES,
  CREATE_PRESS_RECIPES,
  FTB_REMAKE_QUESTS,
  TURTLE_ROUTINE_PRESETS,
} from './data/ftbRemakeData';
import {
  createInitialOneBlockState,
  getOneBlockPhaseForCount,
  ONEBLOCK_ORIGIN,
  pickNextOneBlockKind,
  rollOneBlockBonusDrops,
  rollOneBlockChestLoot,
} from './data/oneBlockData';
import { DRACONIC_RITUAL_INFUSIONS } from './data/ftbUltimateDraconicData';
import type { RitualCatalystChoice } from './components/DraconicRitualInfusionPanel';
import { DraconicRitualInfusionModal } from './components/DraconicRitualInfusionModal';
import {
  LOBBY_PORTALS,
  LOBBY_SPAWN,
  matchesLobbyPortalWorld,
} from './engine/three/lobbyPortals';
import {
  evaluateFtbRemakeSnapshot,
  tickFtbRemakeSystemsOneSecond,
} from './engine/ftb/ftbRemakeOrchestrator';
import { MultiplayerModal } from './components/MultiplayerModal';
import {
  UnifiedWorkbenchModal,
  type WorkbenchInitialTab,
} from './components/UnifiedWorkbenchModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import {
  configureAndroidSystemBars,
  registerAndroidBackHandler,
  releaseAndroidWakeLock,
  requestAndroidWakeLock,
} from './utils/androidBridge';
import { RpgCharacterModal } from './components/RpgCharacterModal';
import { ShopModal, type ShopModalTab } from './components/ShopModal';
import { ServerPluginsModal, type ServerPluginTab } from './components/ServerPluginsModal';
import { WaystonesDimensionModal } from './components/WaystonesDimensionModal';
import { StarterTownShopModal } from './components/StarterTownShopModal';
import { PrivateTownVaultModal } from './components/PrivateTownVaultModal';
import { PersonalHelperModal } from './components/PersonalHelperModal';
import { CompanionsMountsModal } from './components/CompanionsMountsModal';
import { WanderingTraderModal } from './components/WanderingTraderModal';
import { TrophyPedestalModal } from './components/TrophyPedestalModal';
import type { FrontierInteractTarget } from './engine/three/frontierExpansion3d';
import {
  AMMO_ORDER,
  AMMO_SPECS,
  BASE_DEFENSE_SPECS,
  BOSS_TROPHY_AURAS,
  MOUNT_SPECS,
  PET_SPECS,
  RANGED_WEAPON_SPECS,
  WANDERING_TRADER_INTERVAL_MAX_MS,
  WANDERING_TRADER_INTERVAL_MIN_MS,
  WANDERING_TRADER_STAY_MS,
  computePlacedTrophyBonuses,
  generateWanderingTraderOffers,
  getWorldShrineLandmarks,
  isBaseDefenseItem,
  isRangedWeaponItem,
  rollShrineVaultLoot,
} from './data/frontierExpansionData';
import {
  DRACONIC_ENERGY_CORE_TIERS,
  HELPER_ARMOR_CATALOG,
  HELPER_RESPAWN_MS,
  HELPER_TASK_MAP,
  HELPER_TOOL_CATALOG,
  HELPER_WEAPON_CATALOG,
  STARTER_TOWN_SELL_RATES,
  computeDraconicArmorShieldProfile,
  computeHelperStats,
  createDefaultPersonalHelper,
  createInitialDraconicReactorState,
  scanPhysicalFusionInjectors,
  tickDraconicReactorSecond,
} from './data/ftbUltimateRedesignData';
import {
  ALCHEMICAL_RECIPES,
  AUGMENT_SPECS,
  AUTO_COOKER_RECIPES,
  BARREL_COMPOST_VALUES,
  BLOCK_HARDNESS,
  BONSAI_SAPLING_SPECS,
  BONSAI_SOIL_ORDER,
  BONSAI_SOIL_SPECS,
  COBBLE_GEN_TIERS,
  CRAFT_RECIPES,
  createDefaultJobContracts,
  createDefaultTownCommissions,
  createFreshWorldPlayerState,
  createInitialJobProgress,
  DIRE_TRADER_DEALS,
  DOOR_KINDS,
  ENRICHMENT_RECIPES,
  ESSENTIALSX_KITS,
  FIREWOOD_SPLITTER_RECIPES,
  FTB_QUESTS,
  getArmorMeta,
  getEffectiveActiveJobs,
  getGuildRankInfo,
  getJobLevel,
  getJobXpRequired,
  getPickaxeMeta,
  getWeaponMeta,
  getWorkerUnlockedTierCost,
  GUARD_TIER_SPECS,
  hasActiveJob,
  isMachinePlacedByPlayer,
  ITEMS,
  JOBS_REBORN_SPECS,
  MACHINE_KINDS,
  MACHINE_SPECS,
  MAX_AUTO_COOKERS_PER_PLAYER,
  MAX_HIRED_GUARDS,
  MAX_HIRED_WORKERS,
  MCMMO_SKILL_SPECS,
  normalizeToFtbJobId,
  PICKAXE_TIERS,
  PLAYER_CLASSES,
  rollSieveDrops as rollSkyblockSieveDrops,
  RUNIC_RECIPES,
  SAG_MILL_RECIPES,
  SIEVE_MESH_SPECS,
  SINGULARITY_SPECS,
  SKYBLOCK_SATELLITE_ISLANDS,
  SMELT_RECIPES,
  SOUL_RECIPES,
  TOWN_SHRINE_SPECS,
  VOID_MINER_TIERS,
  WORKER_HIRE_COST,
  WORKER_TASK_SPECS,
  xpForNextLevel,
} from './data/catalog';
import { findAutocraftRecipe } from './data/autocraftRecipes';
import {
  ALL_IN_ONE_QUESTS,
  BUILD_ZONE_TIERS,
  computeDerivedRpgStats,
  DIMENSION_SPECS,
  ELIXIR_SPECS,
  GEAR_RARITIES,
  getGearRaritySpec,
  getMachineMarketEntry,
  getNextBuildZoneTier,
  MACHINE_MARKET,
  rollLootBagRewards,
  rollWorldBossLootChestInventory,
  RPG_SKILL_TREE,
  RPG_SPELLS,
  RUNIC_ENCHANTS,
  SKYBLOCK_ALL_IN_ONE_QUESTS,
  STARTING_COINS,
  TINKERS_MODIFIERS,
  WORLD_BOSSES,
} from './data/rpgFtbData';
import { gameAudio } from './engine/audio';
import {
  CLAIM_SIZE,
  computeBoundingBoxFromChunks,
  computeClaimOrigin12x12,
  findClaimAt,
  getBlockOwnershipError,
  getClaimAccessError,
  getClaimDimensions,
  getCropZoneMachinePlacementError,
  getWorkerCropProtectionError,
  hasClaimPermission,
  isClaimOwner,
  isInsideAnyClaim,
  isInsideClaim12x12,
  isTrustedFriendOnClaim,
  validateClaimExpansion,
} from './engine/claims';
import {
  extractTorchPositions,
  findTownAtCoord,
  getTownProtectionError,
  isProtectedByTorch,
  STARTER_TOWN_SPAWN,
  validateNewClaimOutsideSafeZones,
} from './engine/safeZones';
import { SPAWN_TOWN_RADIUS } from './engine/terrain';
import {
  computeSleepOffsetToDawn,
  computeTimeOffsetForTarget,
  getDayNightState,
} from './engine/dayNight';
import {
  COAL_BURN_SECONDS_PER_UNIT,
  computeRedstonePoweredCoords,
  evaluatePowerGrid,
  normalizeMachineKind,
  tickMachinesOneSecond,
} from './engine/powerGrid';
import {
  computeMinecraftEnchantBonuses,
  CROP_STAGE_DURATION_MS,
  EDIBLE_FOOD_STATS,
  HAMMER_CRUSH_MAP,
  isHammerItem,
  MINECRAFT_ENCHANTS,
  PASSIVE_ANIMAL_SPECS,
  pickWorkerMealId,
  PLAYER_EAT_MEAL_ORDER,
  rollSieveDrops,
  WATERED_CROP_SPEED_MULTIPLIER,
  WORKER_FORAGING_DURATION_MS,
  WORKER_MEAL_ORDER_BEST_FIRST,
  WORKER_MEAL_SPECS,
  WORKER_SELF_FORAGED_DRAIN,
  WORKER_SELF_FORAGED_STAMINA,
  type CraftingTableRecipe,
} from './data/minecraftModData';
import {
  ensureSkyblockPlayerIsland,
  getClosestChunkKeys,
  getDimensionSurfaceHeight,
  getSkyblockSatelliteWorldCoords,
  getSurfaceHeight,
  HOSTILE_MOB_SPECS,
  isWithinWorldBounds,
  MAX_ACTIVE_CHUNKS,
  voxelKey,
} from './engine/terrain';
import { VoxelWorldEngine, type HoverTarget } from './engine/three/VoxelWorldEngine';
import {
  cacheCharacterLocal,
  cacheWorldLocal,
  createNewWorldInCloud,
  deleteWorldFromCloud,
  listOwnedWorlds,
  loadLocalWorldPlayerState,
  loadOrCreateCharacter,
  saveCharacterToCloud,
  saveLocalWorldPlayerState,
  saveWorldToCloud,
} from './services/cloudSaves';
import {
  auth,
  googleProvider,
  isCloudWritePaused,
  isFirestoreQuotaError,
  isOfflineOrUnavailableError,
  retryCloudSyncNow,
  subscribeCloudWritePaused,
  testFirestoreConnection,
} from './services/firebase';
import {
  downloadLocalDeviceBackupFile,
  parseLocalDeviceBackupFile,
  saveCharacterToLocalDevice,
  saveWorldToLocalDevice,
} from './services/localDeviceSaves';
import { WorldMultiplayerClient, type WsConnectionStatus } from './services/multiplayerClient';
import type {
  ActiveBossHudState,
  ActiveCombatBuff,
  ActiveDraconicRitual,
  ActiveShrineTrialState,
  Ae2CraftJob,
  Ae2PatternEntry,
  Ae2StorageDriveId,
  AmmoItemId,
  AugmentId,
  BackEquipmentKind,
  BaseDefenseKind,
  LobbyPortalId,
  MountKind,
  OneBlockState,
  BonsaiSaplingId,
  BossId,
  BuildingGadgetMode,
  CharacterProfile,
  ClaimPermissionKey,
  CombatComboState,
  DimensionId,
  DynamicWorldEventKind,
  DynamicWorldEventState,
  ElixirId,
  EquipmentSlotKey,
  FishingHudState,
  FtbClaimedChunk,
  FtbFlightSourceKind,
  FtbModpackId,
  GuardPatrolStance,
  GuardTierId,
  HiredGuard,
  HiredWorker,
  HostileMob,
  JobRoleId,
  LandClaim12x12,
  LootBagRarity,
  MachineKind,
  McmmoSkillId,
  MinecraftEnchantId,
  MiningGadgetMode,
  PassiveAnimalKind,
  PersonalSpawnPoint,
  PetKind,
  PickaxeTier,
  PlacedBaseDefense,
  PlacedMachine,
  PlacedTrophyPedestal,
  PlayerClassId,
  RegularHostileMobKind,
  RemotePlayer,
  ResourceBeeId,
  ResourceItemId,
  RoomChatMessage,
  RunicEnchantId,
  ServerWsMessage,
  SieveInputKind,
  SieveMeshTier,
  SingularityTargetId,
  SkillNodeId,
  SpellId,
  TerrainBlockKind,
  TinkersModifierId,
  TownShrineId,
  TradeOffer,
  TrustedFriend,
  TrustedFriendPermissions,
  WanderingTraderVisitState,
  WaystoneNode,
  WeatherKind,
  WildernessShrineLandmark,
  WorkerExpeditionStatus,
  WorkerMealPriority,
  WorkerTask,
  WorldAccessMode,
  WorldData,
  WorldMapType,
  WorldMode,
  WorldPlayerState,
  WorldVoxelDelta,
} from './types/game';
import {
  computeEquippedSlotsBonus,
  getEquipmentItemSpec,
  getEquippedSlots,
  getGearDurabilityStatus,
  getItemEquipCategory,
  hasEquippedOrCarriedItem,
  itemFitsSlot,
} from './data/equipmentSlots';

function extractWorldPlayerState(
  ch: CharacterProfile,
  personalSpawn: PersonalSpawnPoint | null = null
): WorldPlayerState {
  return {
    level: ch.level,
    xp: ch.xp,
    credits: ch.credits,
    health: ch.health,
    maxHealth: ch.maxHealth,
    mana: ch.mana ?? 100,
    maxMana: ch.maxMana ?? 100,
    skillPoints: ch.skillPoints ?? 1,
    allocatedSkills: ch.allocatedSkills || {},
    unlockedSpellIds: ch.unlockedSpellIds || ['arcane_bolt'],
    equippedSpells: ch.equippedSpells || ['arcane_bolt', null, null, null],
    weaponRarity: ch.weaponRarity || 'common',
    armorRarity: ch.armorRarity || 'common',
    tinkersModifiers: ch.tinkersModifiers || [],
    runicEnchants: ch.runicEnchants || [],
    activeDimension: ch.activeDimension || 'overworld',
    defeatedBossIds: ch.defeatedBossIds || [],
    bossKillCount: ch.bossKillCount ?? 0,
    discoveredWaystoneIds: ch.discoveredWaystoneIds || ['town_haven'],
    hunger: ch.hunger ?? 100,
    maxHunger: ch.maxHunger ?? 100,
    saturation: ch.saturation ?? 60,
    claimedQuestIds: ch.claimedQuestIds || [],
    pickaxeTier: ch.pickaxeTier,
    armorTier: ch.armorTier,
    weaponTier: ch.weaponTier,
    miningGadgetMode: ch.miningGadgetMode || 'single_1x1',
    buildingGadgetMode: ch.buildingGadgetMode || 'single',
    playerClass: normalizeToFtbJobId(ch.playerClass || 'crafter'),
    secondaryClass:
      ch.secondaryClass &&
      normalizeToFtbJobId(ch.secondaryClass) !== normalizeToFtbJobId(ch.playerClass || 'crafter')
        ? normalizeToFtbJobId(ch.secondaryClass)
        : null,
    classLocked: false,
    hiredWorkers: [],
    hiredGuards: ch.hiredGuards || [],
    workerMealPriority: ch.workerMealPriority || 'best_first',
    inventory: { ...ch.inventory },
    hotbar: [...ch.hotbar],
    selectedSlot: ch.selectedSlot,
    personalSpawn,
    backEquipment: ch.backEquipment || 'none',
    equippedSlots: ch.equippedSlots ? { ...ch.equippedSlots } : {},
    gearDurability: ch.gearDurability ? { ...ch.gearDurability } : {},
    jetpackEnergy: ch.jetpackEnergy ?? 0,
    maxJetpackEnergy: ch.maxJetpackEnergy ?? 12000,
    dankUnlocked: Boolean(ch.dankUnlocked),
    dankAutoPickup: Boolean(ch.dankAutoPickup),
    dankInventory: ch.dankInventory ? { ...ch.dankInventory } : {},
    toolEnchants: ch.toolEnchants ? { ...ch.toolEnchants } : {},
    customToolName: ch.customToolName,
    savedHomes: ch.savedHomes || [],
    activeJobs: getEffectiveActiveJobs(ch),
    jobProgress: ch.jobProgress || createInitialJobProgress(),
    activeJobContracts: ch.activeJobContracts || createDefaultJobContracts(),
    guildRankXp: ch.guildRankXp ?? 0,
    townBankCoins: ch.townBankCoins ?? 150,
    townBankLastDividendDay: ch.townBankLastDividendDay ?? 0,
    townCommissions: ch.townCommissions || createDefaultTownCommissions(),
    mcmmoSkills: ch.mcmmoSkills || {},
    lastLocationBeforeTp: ch.lastLocationBeforeTp ?? null,
    kitCooldowns: {
      ...(ch.kitCooldowns || {}),
      ...(ch.claimedKitTimestamps || {}),
    },
    claimedKitTimestamps: {
      ...(ch.kitCooldowns || {}),
      ...(ch.claimedKitTimestamps || {}),
    },
    ftbHoverEnabled: ch.ftbHoverEnabled ?? true,
    ftbFlightBoostTier: ch.ftbFlightBoostTier ?? 1,
    personalVaultInventory: ch.personalVaultInventory ? { ...ch.personalVaultInventory } : {},
    personalHelper: ch.personalHelper ? { ...ch.personalHelper } : undefined,
    draconicShieldPoints: ch.draconicShieldPoints,
    draconicShieldEntropy: ch.draconicShieldEntropy,
    draconicArmorRf: ch.draconicArmorRf,
    deathGravestone: ch.deathGravestone ?? null,
    journeyWaypoints: ch.journeyWaypoints ? [...ch.journeyWaypoints] : [],
    treeCapitatorEnabled: ch.treeCapitatorEnabled ?? true,
  };
}

function getSavedPersonalSpawnForWorld(
  uid: string,
  wd: WorldData
): PersonalSpawnPoint | null {
  const saved = wd.playerStates?.[uid] || loadLocalWorldPlayerState(uid, wd.id);
  return saved?.personalSpawn ?? null;
}

function hydrateCharacterForWorld(ch: CharacterProfile, wd: WorldData): CharacterProfile {
  const saved = wd.playerStates?.[ch.uid] || loadLocalWorldPlayerState(ch.uid, wd.id);
  const fresh = createFreshWorldPlayerState(wd.mapType);
  const resolvedTier = saved?.pickaxeTier || fresh.pickaxeTier;
  const canUseBore = wd.mode === 'peaceful' || getPickaxeMeta(resolvedTier).supports3x3Bore;
  const state: WorldPlayerState = saved
    ? {
        ...fresh,
        ...saved,
        level: Math.max(1, Math.floor(saved.level || 1)),
        xp: Math.max(0, Math.floor(saved.xp || 0)),
        credits: Math.max(0, Math.floor(saved.credits ?? STARTING_COINS)),
        mana: saved.mana ?? fresh.mana ?? 100,
        maxMana: saved.maxMana ?? fresh.maxMana ?? 100,
        skillPoints: saved.skillPoints ?? fresh.skillPoints ?? 1,
        allocatedSkills: saved.allocatedSkills || {},
        unlockedSpellIds:
          Array.isArray(saved.unlockedSpellIds) && saved.unlockedSpellIds.length > 0
            ? saved.unlockedSpellIds
            : ['arcane_bolt'],
        equippedSpells:
          Array.isArray(saved.equippedSpells) && saved.equippedSpells.length === 4
            ? saved.equippedSpells
            : ['arcane_bolt', null, null, null],
        weaponRarity: saved.weaponRarity || 'common',
        armorRarity: saved.armorRarity || 'common',
        tinkersModifiers: Array.isArray(saved.tinkersModifiers) ? saved.tinkersModifiers : [],
        runicEnchants: Array.isArray(saved.runicEnchants) ? saved.runicEnchants : [],
        activeDimension: saved.activeDimension || 'overworld',
        defeatedBossIds: Array.isArray(saved.defeatedBossIds) ? saved.defeatedBossIds : [],
        bossKillCount: saved.bossKillCount ?? 0,
        discoveredWaystoneIds: Array.isArray(saved.discoveredWaystoneIds)
          ? saved.discoveredWaystoneIds
          : ['town_haven'],
        hunger: saved.hunger ?? 100,
        maxHunger: saved.maxHunger ?? 100,
        saturation: saved.saturation ?? 60,
        playerClass: normalizeToFtbJobId(saved.playerClass || ch.playerClass || 'crafter'),
        secondaryClass:
          saved.secondaryClass !== undefined
            ? saved.secondaryClass &&
              normalizeToFtbJobId(saved.secondaryClass) !==
                normalizeToFtbJobId(saved.playerClass || ch.playerClass || 'crafter')
              ? normalizeToFtbJobId(saved.secondaryClass)
              : null
            : ch.secondaryClass &&
                normalizeToFtbJobId(ch.secondaryClass) !==
                  normalizeToFtbJobId(saved.playerClass || ch.playerClass || 'crafter')
              ? normalizeToFtbJobId(ch.secondaryClass)
              : null,
        classLocked: false,
        activeJobs: getEffectiveActiveJobs({
          activeJobs: saved.activeJobs || ch.activeJobs,
          playerClass: saved.playerClass || ch.playerClass || 'crafter',
          secondaryClass: saved.secondaryClass ?? ch.secondaryClass ?? 'miner',
          guildRankXp: saved.guildRankXp ?? ch.guildRankXp ?? 0,
        }),
        jobProgress: {
          ...createInitialJobProgress(),
          ...(saved.jobProgress || ch.jobProgress || {}),
        },
        activeJobContracts:
          Array.isArray(saved.activeJobContracts) && saved.activeJobContracts.length > 0
            ? saved.activeJobContracts
            : createDefaultJobContracts(),
        guildRankXp: saved.guildRankXp ?? ch.guildRankXp ?? 0,
        townBankCoins: saved.townBankCoins ?? ch.townBankCoins ?? 150,
        townBankLastDividendDay: saved.townBankLastDividendDay ?? ch.townBankLastDividendDay ?? 0,
        townCommissions:
          Array.isArray(saved.townCommissions) && saved.townCommissions.length > 0
            ? saved.townCommissions
            : createDefaultTownCommissions(),
        hiredWorkers: [],
        hiredGuards: Array.isArray(saved.hiredGuards) ? saved.hiredGuards : [],
        workerMealPriority: saved.workerMealPriority || ch.workerMealPriority || 'best_first',
        claimedQuestIds: Array.isArray(saved.claimedQuestIds) ? saved.claimedQuestIds : [],
        miningGadgetMode:
          canUseBore && saved.miningGadgetMode === 'bore_3x3' ? 'bore_3x3' : 'single_1x1',
        buildingGadgetMode: saved.buildingGadgetMode || 'single',
        inventory:
          wd.mapType === 'skyblock' &&
          Object.keys(saved.inventory || {}).length === 0 &&
          Object.keys(wd.storageInventory || {}).length === 0 &&
          (saved.claimedQuestIds || []).length === 0
            ? { ...fresh.inventory }
            : { ...(saved.inventory || {}) },
        hotbar:
          wd.mapType === 'skyblock' &&
          Object.keys(saved.inventory || {}).length === 0 &&
          Object.keys(wd.storageInventory || {}).length === 0 &&
          (saved.claimedQuestIds || []).length === 0
            ? [...fresh.hotbar]
            : Array.isArray(saved.hotbar) && saved.hotbar.length === 9
              ? saved.hotbar.map((id) => (id && ITEMS[id] ? id : null))
              : [...fresh.hotbar],
        backEquipment: saved.backEquipment || 'none',
        equippedSlots: saved.equippedSlots ? { ...saved.equippedSlots } : {},
        gearDurability: saved.gearDurability ? { ...saved.gearDurability } : {},
        jetpackEnergy: saved.jetpackEnergy ?? 0,
        maxJetpackEnergy: saved.maxJetpackEnergy ?? 12000,
        dankUnlocked: Boolean(saved.dankUnlocked),
        dankAutoPickup: Boolean(saved.dankAutoPickup),
        dankInventory: saved.dankInventory ? { ...saved.dankInventory } : {},
        toolEnchants: saved.toolEnchants ? { ...saved.toolEnchants } : {},
        customToolName: saved.customToolName,
        savedHomes: Array.isArray(saved.savedHomes) ? saved.savedHomes : [],
        kitCooldowns: {
          ...(saved.kitCooldowns || {}),
          ...(saved.claimedKitTimestamps || {}),
        },
        claimedKitTimestamps: {
          ...(saved.kitCooldowns || {}),
          ...(saved.claimedKitTimestamps || {}),
        },
        personalVaultInventory: saved.personalVaultInventory
          ? { ...saved.personalVaultInventory }
          : {},
        personalHelper: saved.personalHelper
          ? { ...saved.personalHelper, ownerUid: ch.uid }
          : createDefaultPersonalHelper(ch.uid, ch.characterName),
        draconicShieldPoints: saved.draconicShieldPoints,
        draconicShieldEntropy: saved.draconicShieldEntropy ?? 0,
        draconicArmorRf: saved.draconicArmorRf,
        deathGravestone: saved.deathGravestone ?? null,
        journeyWaypoints:
          Array.isArray(saved.journeyWaypoints) && saved.journeyWaypoints.length > 0
            ? saved.journeyWaypoints
            : [
                {
                  id: 'wp_starter_town',
                  name: 'Starter Town',
                  x: 0,
                  y: 4,
                  z: 0,
                  dimensionId: 'overworld',
                  colorHex: '#fbbf24',
                  enabled: true,
                },
              ],
        treeCapitatorEnabled: saved.treeCapitatorEnabled ?? true,
      }
    : {
        ...fresh,
        level: 1,
        xp: 0,
        credits: fresh.credits,
        playerClass: normalizeToFtbJobId(ch.playerClass || 'crafter'),
        secondaryClass:
          ch.secondaryClass !== undefined
            ? ch.secondaryClass &&
              normalizeToFtbJobId(ch.secondaryClass) !==
                normalizeToFtbJobId(ch.playerClass || 'crafter')
              ? normalizeToFtbJobId(ch.secondaryClass)
              : null
            : fresh.secondaryClass &&
                normalizeToFtbJobId(fresh.secondaryClass) !==
                  normalizeToFtbJobId(ch.playerClass || 'crafter')
              ? normalizeToFtbJobId(fresh.secondaryClass)
              : null,
        classLocked: false,
        activeJobs: getEffectiveActiveJobs(ch),
        jobProgress: createInitialJobProgress(),
        activeJobContracts: createDefaultJobContracts(),
        guildRankXp: 0,
        townBankCoins: 150,
        townBankLastDividendDay: 0,
        townCommissions: createDefaultTownCommissions(),
        hiredWorkers: [],
        hiredGuards: [],
        inventory: { ...fresh.inventory },
        hotbar: [...fresh.hotbar],
        backEquipment: 'none',
        jetpackEnergy: 0,
        maxJetpackEnergy: 12000,
        dankUnlocked: false,
        dankAutoPickup: false,
        dankInventory: {},
        toolEnchants: {},
        savedHomes: [],
        kitCooldowns: {},
        claimedKitTimestamps: {},
        personalVaultInventory: {},
        personalHelper: createDefaultPersonalHelper(ch.uid, ch.characterName),
        draconicShieldPoints: 0,
        draconicShieldEntropy: 0,
        draconicArmorRf: 0,
        deathGravestone: null,
        journeyWaypoints: [
          {
            id: 'wp_starter_town',
            name: 'Starter Town',
            x: 0,
            y: 4,
            z: 0,
            dimensionId: 'overworld',
            colorHex: '#fbbf24',
            enabled: true,
          },
        ],
        treeCapitatorEnabled: true,
      };

  return {
    ...ch,
    ...state,
    hiredWorkers: [],
    hiredGuards: [],
  };
}

const AUTO_SAVE_INTERVAL_MS = 120000;
const LOCAL_SAVE_INTERVAL_MS = 15000;
const MIN_FORCED_CLOUD_SAVE_GAP_MS = 5000;
const BUILDING_MODES_ORDER: BuildingGadgetMode[] = [
  'single',
  'floor_3x3',
  'wall_3x3',
  'line_5',
  'stairs_4',
  'arch_bridge',
  'watchtower_shell',
  'cottage_hut',
];

function InnerApp() {
  // --- Auth & Persistent Character ---
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [character, setCharacter] = useState<CharacterProfile | null>(null);

  // --- Worlds Hub ---
  const [myWorlds, setMyWorlds] = useState<WorldData[]>([]);
  const [worldsLoading, setWorldsLoading] = useState(false);

  // --- Active World Session ---
  const [activeWorld, setActiveWorld] = useState<WorldData | null>(null);
  const [isHostingMultiplayer, setIsHostingMultiplayer] = useState(false);
  const [isMultiplayerSession, setIsMultiplayerSession] = useState(false);
  const [mpStatus, setMpStatus] = useState<WsConnectionStatus>('disconnected');
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayer[]>([]);
  const [chatMessages, setChatMessages] = useState<RoomChatMessage[]>([]);
  const [initialInviteCode] = useState<string>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (params.get('join') || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
    } catch {
      return '';
    }
  });

  // --- In-Game UI & Modals ---
  const [dayNight, setDayNight] = useState(() => getDayNightState());
  const [playerPos, setPlayerPos] = useState({ x: 0.5, y: 4, z: 0.5, yaw: 0 });
  const [activeChunkKeys, setActiveChunkKeys] = useState<string[]>([]);
  const [hoverTarget, setHoverTarget] = useState<HoverTarget | null>(null);
  const [showClaimBorders, setShowClaimBorders] = useState(true);
  const [lowLagMode, setLowLagMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('aethercraft_low_lag_mode') === '1';
    } catch {
      return false;
    }
  });
  const [mouseLookSensitivity, setMouseLookSensitivity] = useState<number>(() => {
    try {
      const raw = window.localStorage.getItem('orenvale_mouse_look_sens');
      const parsed = raw !== null ? Number(raw) : NaN;
      return Number.isFinite(parsed) && parsed >= 0.25 && parsed <= 2.5 ? parsed : 1.0;
    } catch {
      return 1.0;
    }
  });
  const [touchLookSensitivity, setTouchLookSensitivity] = useState<number>(() => {
    try {
      const raw = window.localStorage.getItem('orenvale_touch_look_sens');
      const parsed = raw !== null ? Number(raw) : NaN;
      return Number.isFinite(parsed) && parsed >= 0.25 && parsed <= 2.5 ? parsed : 1.0;
    } catch {
      return 1.0;
    }
  });
  const [joystickSensitivity, setJoystickSensitivity] = useState<number>(() => {
    try {
      const raw = window.localStorage.getItem('orenvale_joystick_sens');
      const parsed = raw !== null ? Number(raw) : NaN;
      return Number.isFinite(parsed) && parsed >= 0.4 && parsed <= 2.0 ? parsed : 1.0;
    } catch {
      return 1.0;
    }
  });
  const [autoStepAssist, setAutoStepAssist] = useState<boolean>(() => {
    try {
      const raw = window.localStorage.getItem('orenvale_auto_step_assist');
      return raw === null ? true : raw === '1';
    } catch {
      return true;
    }
  });
  const [thumbstickSize, setThumbstickSize] = useState<'standard' | 'large' | 'xl'>(() => {
    try {
      const raw = window.localStorage.getItem('orenvale_thumbstick_size');
      if (raw === 'standard' || raw === 'large' || raw === 'xl') return raw;
      return 'large';
    } catch {
      return 'large';
    }
  });
  const [muted, setMuted] = useState(false);
  const [cloudQuotaPaused, setCloudQuotaPaused] = useState<boolean>(() => isCloudWritePaused());
  const [autoSaveLabel, setAutoSaveLabel] = useState(() =>
    isCloudWritePaused() ? 'Local Device Auto-Save' : 'Auto-Save Active'
  );
  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'error' | 'claim_locked' } | null>(null);

  const [openMachineId, setOpenMachineId] = useState<string | null>(null);
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [focusedClaimId, setFocusedClaimId] = useState<string | null>(null);
  const [claimSize, setClaimSize] = useState<{ sizeX: number; sizeZ: number }>({
    sizeX: 12,
    sizeZ: 12,
  });
  const [showClassWorkersModal, setShowClassWorkersModal] = useState(false);
  const [classWorkersTab, setClassWorkersTab] = useState<ClassWorkersTradeTab>('class');
  const [showShopModal, setShowShopModal] = useState(false);
  const [showMultiplayerModal, setShowMultiplayerModal] = useState(false);
  const [shopInitialTab, setShopInitialTab] = useState<ShopModalTab>('me_terminal');
  const [workbenchMode, setWorkbenchMode] = useState<{
    open: boolean;
    is3x3: boolean;
    initialTab: WorkbenchInitialTab;
  }>({ open: false, is3x3: false, initialTab: 'crafting' });
  const [openContainer, setOpenContainer] = useState<
    | { mode: 'chest'; chestKey: string; x: number; y: number; z: number }
    | { mode: 'hopper'; machineId: string }
    | null
  >(null);
  const [showRpgModal, setShowRpgModal] = useState(false);
  const [showGameHubModal, setShowGameHubModal] = useState(false);
  const [showFtbOverviewModal, setShowFtbOverviewModal] = useState(false);
  const [showAe2WirelessModal, setShowAe2WirelessModal] = useState(false);
  const [showServerPluginsModal, setShowServerPluginsModal] = useState(false);
  const [serverPluginsTab, setServerPluginsTab] = useState<ServerPluginTab>('essentials');
  const [showStarterTownShopModal, setShowStarterTownShopModal] = useState(false);
  const [showPrivateTownVaultModal, setShowPrivateTownVaultModal] = useState(false);
  const [showPersonalHelperModal, setShowPersonalHelperModal] = useState(false);
  const [aliveChaosCrystals, setAliveChaosCrystals] = useState(4);
  const [ftbBookMode, setFtbBookMode] = useState<'quests' | 'jei' | null>(null);
  const [showWaystonesModal, setShowWaystonesModal] = useState(false);
  const [showDraconicRitualModal, setShowDraconicRitualModal] = useState(false);
  const [draconicModalMachineId, setDraconicModalMachineId] = useState<string | null>(null);
  const [activeDraconicRituals, setActiveDraconicRituals] = useState<ActiveDraconicRitual[]>([]);
  const activeDraconicRitualsRef = useRef<ActiveDraconicRitual[]>([]);
  activeDraconicRitualsRef.current = activeDraconicRituals;
  const [showCharacterCreationModal, setShowCharacterCreationModal] = useState(false);
  const [showWorldHubModal, setShowWorldHubModal] = useState(false);
  const [lobbyNearPortal, setLobbyNearPortal] = useState<LobbyPortalId | null>(null);
  const [lobbyNearTerminal, setLobbyNearTerminal] = useState(false);
  const [portalWarpBanner, setPortalWarpBanner] = useState<{ title: string; accent: string } | null>(null);
  const [hostLeftLobbyMessage, setHostLeftLobbyMessage] = useState<string | null>(null);
  const myWorldsRef = useRef<WorldData[]>([]);
  myWorldsRef.current = myWorlds;
  const portalEnteringRef = useRef(false);

  // Dynamic World Events (3D Starfall Meteorites & FTB Orbital Supply Pods), Flux Dash, Combat Combo & 3D Water Fishing
  const [activeWorldEvent, setActiveWorldEvent] = useState<DynamicWorldEventState | null>(null);
  const activeWorldEventRef = useRef<DynamicWorldEventState | null>(null);
  activeWorldEventRef.current = activeWorldEvent;
  const [dashReadyAtMs, setDashReadyAtMs] = useState<number>(0);
  const [combatCombo, setCombatCombo] = useState<CombatComboState | null>(null);
  const combatComboRef = useRef<CombatComboState | null>(null);
  combatComboRef.current = combatCombo;
  const [fishingState, setFishingState] = useState<FishingHudState>({
    status: 'idle',
    nearWater: false,
    waterPos: null,
    streak: 0,
    biteExpiresAtMs: null,
  });
  const fishingStateRef = useRef<FishingHudState>(fishingState);
  fishingStateRef.current = fishingState;
  const fishingTimerRef = useRef<number | null>(null);
  const fishingBiteTimeoutRef = useRef<number | null>(null);

  // Frontier Expansion: Base Defenses, Companions & Mounts, 3D Ranged Weapons, Shrines, Wandering Trader & Trophy Pedestals
  const [isMounted, setIsMounted] = useState(false);
  const isMountedRef = useRef(false);
  isMountedRef.current = isMounted;
  const [activeShrineTrial, setActiveShrineTrial] = useState<ActiveShrineTrialState | null>(null);
  const activeShrineTrialRef = useRef<ActiveShrineTrialState | null>(null);
  activeShrineTrialRef.current = activeShrineTrial;
  const [wanderingTrader, setWanderingTrader] = useState<WanderingTraderVisitState | null>(null);
  const wanderingTraderRef = useRef<WanderingTraderVisitState | null>(null);
  wanderingTraderRef.current = wanderingTrader;
  const [nearbyFrontierTarget, setNearbyFrontierTarget] = useState<FrontierInteractTarget | null>(null);
  const nearbyFrontierTargetRef = useRef<FrontierInteractTarget | null>(null);
  nearbyFrontierTargetRef.current = nearbyFrontierTarget;
  const [showCompanionsModal, setShowCompanionsModal] = useState(false);
  const [showTraderModal, setShowTraderModal] = useState(false);
  const [openPedestalId, setOpenPedestalId] = useState<string | null>(null);
  const lastRangedFireMsRef = useRef(0);
  const traderVisitCountRef = useRef(0);
  const frontierBridgeRef = useRef<{
    onTryFireRanged: () => boolean;
    onTryFrontierSecondary: () => boolean;
    onFrontierMobHit: (payload: {
      source: 'ranged' | 'defense' | 'pet';
      damage: number;
      isWeakPoint?: boolean;
      killed: boolean;
      mobName: string;
      bossId?: BossId;
      mobKind: HostileMob['kind'];
      x: number;
      y: number;
      z: number;
      surfaceY: number;
    }) => void;
  }>({
    onTryFireRanged: () => false,
    onTryFrontierSecondary: () => false,
    onFrontierMobHit: () => {},
  });

  const createLobbyWorld = useCallback(
    (ownerId: string, ownerName: string): WorldData => ({
      id: '__ftb_lobby__',
      ownerId,
      ownerName: ownerName || 'Builder',
      name: 'FTB Ultimate Portal Lobby',
      seed: 1337,
      mode: 'peaceful',
      mapType: 'lobby',
      modpackId: 'ftb_ultimate',
      accessMode: 'private',
      inviteCode: 'LOBBY0',
      invitedUids: [],
      voxelDeltas: {},
      machines: [],
      cables: [],
      storageInventory: {},
      claims: [],
      playerStates: {},
      exploredChunks: [],
      waystones: [],
      spawnX: LOBBY_SPAWN.x,
      spawnY: LOBBY_SPAWN.y,
      spawnZ: LOBBY_SPAWN.z,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    }),
    []
  );
  const [pinnedQuestId, setPinnedQuestId] = useState<string | null>('ftb_a1_punch_wood');
  const [safeBreakLock, setSafeBreakLock] = useState(false);
  const [mana, setMana] = useState(100);
  const [activeBuffs, setActiveBuffs] = useState<ActiveCombatBuff[]>([]);
  const [spellCooldowns, setSpellCooldowns] = useState<Partial<Record<SpellId, number>>>({});
  const [activeBoss, setActiveBoss] = useState<ActiveBossHudState | null>(null);
  const [activeDimension, setActiveDimension] = useState<DimensionId>('overworld');
  const [webglLost, setWebglLost] = useState(false);
  const [personalSpawn, setPersonalSpawn] = useState<PersonalSpawnPoint | null>(null);
  const [mineProgress, setMineProgress] = useState(0);
  const [mineBlockKind, setMineBlockKind] = useState<TerrainBlockKind | null>(null);
  const [mineScreenPos, setMineScreenPos] = useState<{ x: number; y: number } | null>(null);
  const [pvpEnabled, setPvpEnabled] = useState(false);
  const [isSleepingInBed, setIsSleepingInBed] = useState(false);
  const [sleepStatus, setSleepStatus] = useState<{
    sleepingClientIds: string[];
    totalPlayers: number;
    sleepingNames: string[];
  }>({ sleepingClientIds: [], totalPlayers: 1, sleepingNames: [] });

  // Refs for stable access inside Three.js & timers
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VoxelWorldEngine | null>(null);
  const mpClientRef = useRef<WorldMultiplayerClient | null>(null);
  const localClientIdRef = useRef<string | null>(null);
  const pvpEnabledRef = useRef(false);
  const isSleepingInBedRef = useRef(false);
  const manaRef = useRef(100);
  const lootedChestsRef = useRef<Map<string, number>>(new Map());
  const lastPebbleSiftMsRef = useRef<number>(0);
  const raidVaultCooldownsRef = useRef<Map<string, number>>(new Map());
  const activeBuffsRef = useRef<ActiveCombatBuff[]>([]);
  const spellCooldownsRef = useRef<Partial<Record<SpellId, number>>>({});
  const activeDimensionRef = useRef<DimensionId>('overworld');
  const hoverTargetRef = useRef<HoverTarget | null>(null);
  const remotePlayersRef = useRef<RemotePlayer[]>([]);
  const playerPosRef = useRef(playerPos);
  const characterRef = useRef<CharacterProfile | null>(null);
  const worldRef = useRef<WorldData | null>(null);
  const personalSpawnRef = useRef<PersonalSpawnPoint | null>(null);
  const claimSizeRef = useRef(claimSize);
  const lastHungerPosRef = useRef<{ x: number; z: number }>({ x: 0.5, z: 0.5 });
  const workerTickCounterRef = useRef<number>(0);
  const isMultiplayerRef = useRef(false);
  const isHostingRef = useRef(false);
  const charDirtyRef = useRef(false);
  const worldDirtyRef = useRef(false);
  const savingRef = useRef(false);
  const lastCloudSaveMsRef = useRef(0);
  const quotaToastShownRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);
  const lowLagModeRef = useRef(lowLagMode);
  const lastWeatherKindRef = useRef<string | null>(null);
  const lastHudPosRef = useRef<{ x: number; y: number; z: number; yaw: number; ms: number }>({
    x: 0.5,
    y: 4,
    z: 0.5,
    yaw: 0,
    ms: 0,
  });

  characterRef.current = character;
  worldRef.current = activeWorld;
  personalSpawnRef.current = personalSpawn;
  claimSizeRef.current = claimSize;
  isMultiplayerRef.current = isMultiplayerSession;
  isHostingRef.current = isHostingMultiplayer;
  lowLagModeRef.current = lowLagMode;
  pvpEnabledRef.current = pvpEnabled;
  manaRef.current = mana;
  activeBuffsRef.current = activeBuffs;
  spellCooldownsRef.current = spellCooldowns;
  activeDimensionRef.current = activeDimension;
  hoverTargetRef.current = hoverTarget;
  remotePlayersRef.current = remotePlayers;

  const showToast = useCallback(
    (message: string, tone: 'info' | 'error' | 'claim_locked' = 'info') => {
      setToast({ message, tone });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
    },
    []
  );

  const [touchCrouching, setTouchCrouching] = useState(false);
  const [isFlying, setIsFlying] = useState(false);
  const [opModeEnabled, setOpModeEnabled] = useState(false);
  const opModeEnabledRef = useRef(false);
  opModeEnabledRef.current = opModeEnabled;

  const isPlayerWorldOwner = useCallback(
    (
      wd: WorldData | null | undefined,
      ch: CharacterProfile | null | undefined
    ): boolean => {
      if (!wd || !ch) return false;
      return (
        wd.ownerId === ch.uid ||
        (!isMultiplayerRef.current && (!wd.ownerId || wd.ownerId === 'local'))
      );
    },
    []
  );

  const isPlayerOp = useCallback(
    (
      wd: WorldData | null | undefined,
      ch: CharacterProfile | null | undefined
    ): boolean => {
      if (!wd || !ch) return false;
      return (
        isPlayerWorldOwner(wd, ch) ||
        (Array.isArray(wd.adminUids) && wd.adminUids.includes(ch.uid))
      );
    },
    [isPlayerWorldOwner]
  );

  const getEffectivePlayerMode = useCallback(
    (
      wd: WorldData | null | undefined,
      ch: CharacterProfile | null | undefined
    ): WorldMode => {
      if (!wd || !ch) return 'survival';
      const override = wd.playerGameModes?.[ch.uid];
      if (override === 'peaceful' || override === 'survival') return override;
      return isPlayerOp(wd, ch) ? wd.mode : 'survival';
    },
    [isPlayerOp]
  );

  useEffect(() => {
    if (!opModeEnabled) return;
    if (!isPlayerOp(activeWorld, character)) {
      setOpModeEnabled(false);
    }
  }, [activeWorld, character, isPlayerOp, opModeEnabled]);
  const [playerHurtFlash, setPlayerHurtFlash] = useState(false);
  const [playerHazard, setPlayerHazard] = useState<{
    inWater: boolean;
    headInWater: boolean;
    inLava: boolean;
    headInLava: boolean;
    onFire: boolean;
    oxygen: number;
  }>({
    inWater: false,
    headInWater: false,
    inLava: false,
    headInLava: false,
    onFire: false,
    oxygen: 100,
  });
  const hurtFlashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (hurtFlashTimerRef.current) window.clearTimeout(hurtFlashTimerRef.current);
      gameAudio.stopRainAmbience();
    };
  }, []);

  const [workerLiveStatus, setWorkerLiveStatus] = useState<
    Record<string, WorkerExpeditionStatus>
  >({});
  const workerLiveStatusRef = useRef<Record<string, WorkerExpeditionStatus>>({});
  const showClassWorkersModalRef = useRef(false);
  showClassWorkersModalRef.current = showClassWorkersModal;

  useEffect(() => {
    if (showClassWorkersModal) {
      setWorkerLiveStatus({ ...workerLiveStatusRef.current });
    }
  }, [showClassWorkersModal]);

  // Derived Power Grid snapshot (depends strictly on machines, cables & solarEfficiency so block edits don't recompute grid)
  const activeMachines = activeWorld?.machines;
  const activeCables = activeWorld?.cables;
  const grid = useMemo(() => {
    if (!activeMachines || !activeCables) {
      return evaluatePowerGrid([], [], dayNight.solarEfficiency);
    }
    return evaluatePowerGrid(activeMachines, activeCables, dayNight.solarEfficiency);
  }, [activeMachines, activeCables, dayNight.solarEfficiency]);

  const activeVoxelDeltas = activeWorld?.voxelDeltas;
  const activeWirelessRedstone = activeWorld?.wirelessRedstoneChannels;
  const ftbRemakeSnapshot = useMemo(
    () =>
      evaluateFtbRemakeSnapshot(
        activeMachines || [],
        activeVoxelDeltas || {},
        activeWirelessRedstone || {},
        dayNight.weather.kind === 'light_rain'
      ),
    [activeMachines, activeVoxelDeltas, activeWirelessRedstone, dayNight.weather.kind]
  );

  // --- Firebase Auth Bootstrap ---
  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setCharacter(null);
        setMyWorlds([]);
        setActiveWorld(null);
        setAuthLoading(false);
        return;
      }
      setAuthLoading(true);
      setAuthError(null);
      try {
        const displayName = user.displayName || user.email?.split('@')[0] || 'DireEngineer';
        const loadedChar = await loadOrCreateCharacter(user.uid, displayName);
        characterRef.current = loadedChar;
        setCharacter(loadedChar);
        setWorldsLoading(true);
        const owned = await listOwnedWorlds(user.uid);
        myWorldsRef.current = owned;
        setMyWorlds(owned);
        // Pure FTB Ultimate + Draconic Evolution Launcher (no legacy 9-portal lobby auto-launch)
        setShowWorldHubModal(false);
      } catch (err) {
        console.error('Failed to bootstrap account:', err);
        setAuthError(err instanceof Error ? err.message : 'Could not load cloud profile.');
      } finally {
        setWorldsLoading(false);
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, [createLobbyWorld, initialInviteCode]);

  const handleSignInGoogle = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    mpClientRef.current?.disconnect();
    setActiveWorld(null);
    setIsMultiplayerSession(false);
    setIsHostingMultiplayer(false);
    await signOut(auth);
  };

  const persistLocalSnapshot = useCallback((): WorldData | null => {
    const ch = characterRef.current;
    const wd = worldRef.current;
    if (!ch) return null;
    const now = Date.now();
    cacheCharacterLocal({ ...ch, updatedAtMs: now });
    const worldPlayerState = extractWorldPlayerState(ch, personalSpawnRef.current);
    if (wd && wd.mapType !== 'lobby') {
      saveLocalWorldPlayerState(ch.uid, wd.id, worldPlayerState);
      if (isMultiplayerRef.current && !isHostingRef.current) {
        mpClientRef.current?.send({
          type: 'player:sync_state',
          state: worldPlayerState,
        });
      }
      if (wd.ownerId === ch.uid || isHostingRef.current) {
        const worldWithPlayerState: WorldData = {
          ...wd,
          playerStates: {
            ...(wd.playerStates || {}),
            [ch.uid]: worldPlayerState,
          },
          updatedAtMs: now,
        };
        worldRef.current = worldWithPlayerState;
        cacheWorldLocal(worldWithPlayerState);
        return worldWithPlayerState;
      }
    }
    return null;
  }, []);

  const formatLocalSavedLabel = useCallback(() => {
    const nowStr = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    return `Local Saved ${nowStr}`;
  }, []);

  const notifyLocalDeviceFallbackOnce = useCallback(() => {
    if (!quotaToastShownRef.current) {
      quotaToastShownRef.current = true;
      showToast(
        'Firestore daily quota reached — automatically saving to your local device! Cloud sync resumes tomorrow.',
        'info'
      );
    }
  }, [showToast]);

  // React immediately when Firestore SDK detects resource-exhausted quota limits
  useEffect(() => {
    const unsub = subscribeCloudWritePaused((paused) => {
      setCloudQuotaPaused(paused);
      if (paused) {
        const snap = persistLocalSnapshot();
        const wd = worldRef.current;
        if (snap && wd) {
          setMyWorlds((prev) => prev.map((item) => (item.id === wd.id ? snap : item)));
        }
        setAutoSaveLabel(formatLocalSavedLabel());
        notifyLocalDeviceFallbackOnce();
      }
    });
    return unsub;
  }, [formatLocalSavedLabel, notifyLocalDeviceFallbackOnce, persistLocalSnapshot]);

  // --- Auto-Save Flush ---
  const flushAutoSave = useCallback(
    async (force = false) => {
      if (savingRef.current) return;
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch) return;

      const shouldSaveChar = force || charDirtyRef.current;
      const shouldSaveWorld =
        Boolean(wd) &&
        wd!.mapType !== 'lobby' &&
        (wd!.ownerId === ch.uid || isHostingRef.current) &&
        (force || worldDirtyRef.current || charDirtyRef.current || isHostingRef.current);

      if (!shouldSaveChar && !shouldSaveWorld) return;

      // Always persist durably to the local device (IndexedDB + localStorage) immediately
      const worldWithPlayerState = persistLocalSnapshot();

      if (isCloudWritePaused()) {
        setCloudQuotaPaused(true);
        charDirtyRef.current = false;
        worldDirtyRef.current = false;
        if (worldWithPlayerState && wd) {
          setMyWorlds((prev) =>
            prev.map((item) => (item.id === wd.id ? worldWithPlayerState : item))
          );
        }
        const localLbl = formatLocalSavedLabel();
        setAutoSaveLabel(localLbl);
        if (isMultiplayerRef.current && isHostingRef.current) {
          mpClientRef.current?.send({
            type: 'world:host_autosaved',
            savedAtLabel: `Host ${localLbl}`,
          });
        }
        notifyLocalDeviceFallbackOnce();
        return;
      }

      // Prevent duplicate forced writes from back-to-back visibilitychange + pagehide events
      if (force && Date.now() - lastCloudSaveMsRef.current < MIN_FORCED_CLOUD_SAVE_GAP_MS) {
        return;
      }

      savingRef.current = true;
      setAutoSaveLabel('Saving...');
      try {
        if (shouldSaveChar) {
          charDirtyRef.current = false;
          await saveCharacterToCloud(ch, true);
        }
        if (shouldSaveWorld && wd && worldWithPlayerState) {
          worldDirtyRef.current = false;
          await saveWorldToCloud(worldWithPlayerState);
          setMyWorlds((prev) =>
            prev.map((item) => (item.id === wd.id ? worldWithPlayerState : item))
          );
        }
        if (isCloudWritePaused()) {
          setCloudQuotaPaused(true);
          setAutoSaveLabel(formatLocalSavedLabel());
          notifyLocalDeviceFallbackOnce();
          return;
        }
        lastCloudSaveMsRef.current = Date.now();
        const nowStr = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        const savedLbl = `Saved ${nowStr}`;
        setAutoSaveLabel(savedLbl);
        if (isMultiplayerRef.current && isHostingRef.current) {
          mpClientRef.current?.send({
            type: 'world:host_autosaved',
            savedAtLabel: `Host ${savedLbl}`,
          });
        }
      } catch (err) {
        if (isFirestoreQuotaError(err) || isCloudWritePaused()) {
          setCloudQuotaPaused(true);
          setAutoSaveLabel(formatLocalSavedLabel());
          notifyLocalDeviceFallbackOnce();
        } else if (isOfflineOrUnavailableError(err)) {
          setAutoSaveLabel(formatLocalSavedLabel());
        } else {
          console.error('Auto-save failed:', err);
          setAutoSaveLabel(formatLocalSavedLabel());
        }
      } finally {
        savingRef.current = false;
      }
    },
    [formatLocalSavedLabel, notifyLocalDeviceFallbackOnce, persistLocalSnapshot]
  );

  useEffect(() => {
    if (!firebaseUser) return;
    const localInterval = window.setInterval(() => {
      if (charDirtyRef.current || worldDirtyRef.current) {
        const snap = persistLocalSnapshot();
        if (isCloudWritePaused()) {
          charDirtyRef.current = false;
          worldDirtyRef.current = false;
          const wd = worldRef.current;
          if (snap && wd) {
            setMyWorlds((prev) => prev.map((item) => (item.id === wd.id ? snap : item)));
          }
          setAutoSaveLabel(formatLocalSavedLabel());
        }
      }
    }, LOCAL_SAVE_INTERVAL_MS);

    const cloudInterval = window.setInterval(() => {
      void flushAutoSave(false);
    }, AUTO_SAVE_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        void flushAutoSave(true);
      }
    };
    const handlePageHide = () => {
      void flushAutoSave(true);
    };
    window.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.clearInterval(localInterval);
      window.clearInterval(cloudInterval);
      window.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [firebaseUser, flushAutoSave, formatLocalSavedLabel, persistLocalSnapshot]);

  // Day/Night & World Weather Clock Ticker
  const activeWorldCreatedAt = activeWorld?.createdAtMs;
  const activeWorldSeed = activeWorld?.seed ?? 1001;
  const activeWorldTimeOffset = activeWorld?.timeOffsetMs ?? 0;
  const activeWorldWeatherOverride = activeWorld?.weatherOverride ?? null;
  useEffect(() => {
    lastWeatherKindRef.current = null;
    if (!activeWorld?.id) {
      gameAudio.stopRainAmbience();
    }
    const syncClock = () => {
      const next = getDayNightState(
        Date.now(),
        activeWorldCreatedAt,
        activeWorldSeed,
        activeWorldTimeOffset,
        activeWorldWeatherOverride
      );
      setDayNight((prev) =>
        prev.cycleLabel === next.cycleLabel &&
        prev.phase === next.phase &&
        prev.weather.kind === next.weather.kind &&
        prev.weather.formattedTimeRemaining === next.weather.formattedTimeRemaining &&
        Math.abs(prev.solarEfficiency - next.solarEfficiency) < 0.01
          ? prev
          : next
      );
      engineRef.current?.updateDayNight(next);
      if (worldRef.current) {
        gameAudio.setRainAmbience(next.weather.rainIntensity);
        const prevKind = lastWeatherKindRef.current;
        if (prevKind && prevKind !== next.weather.kind) {
          if (next.weather.kind === 'light_rain') {
            showToast(
              'Light Rain rolling in — Solar panels at 40% efficiency; coal boilers drawing 1.35× backup fuel.',
              'info'
            );
          } else if (next.weather.kind === 'fog') {
            showToast(
              'Dense Fog settling in — Solar panels at 55% efficiency; check backup coal/firewood boilers.',
              'info'
            );
          } else {
            showToast('Skies clearing — Solar panel efficiency restored.', 'info');
          }
        }
        lastWeatherKindRef.current = next.weather.kind;
      }
    };
    syncClock();
    const id = window.setInterval(syncClock, 5000);
    return () => {
      window.clearInterval(id);
      gameAudio.stopRainAmbience();
    };
  }, [
    activeWorld?.id,
    activeWorldCreatedAt,
    activeWorldSeed,
    activeWorldTimeOffset,
    activeWorldWeatherOverride,
    showToast,
  ]);

  // Unified World Threat Engine (Combined: Player Level + Gear Score + Days Survived, with Days 1-2 Safe Opening Grace Cap)
  const worldThreat: WorldThreatProfile = useMemo(
    () =>
      computeWorldThreatProfile({
        character,
        minecraftDay: dayNight.minecraftDay || 1,
        activeDimension,
        worldSeed: activeWorldSeed,
      }),
    [character, dayNight.minecraftDay, activeDimension, activeWorldSeed]
  );
  const worldThreatRef = useRef<WorldThreatProfile>(worldThreat);
  worldThreatRef.current = worldThreat;

  const lastAnnouncedThreatWorldRef = useRef<string | null>(null);
  const lastAnnouncedThreatTierRef = useRef<number | null>(null);
  const lastBloodMoonDayRef = useRef<number | null>(null);

  useEffect(() => {
    engineRef.current?.updateThreatProfile(worldThreat);
  }, [worldThreat, activeWorld?.id]);

  useEffect(() => {
    const wid = activeWorld?.id ?? null;
    if (!wid || activeWorld?.mapType === 'lobby') {
      lastAnnouncedThreatWorldRef.current = null;
      lastAnnouncedThreatTierRef.current = null;
      lastBloodMoonDayRef.current = null;
      return;
    }
    if (lastAnnouncedThreatWorldRef.current !== wid) {
      lastAnnouncedThreatWorldRef.current = wid;
      lastAnnouncedThreatTierRef.current = worldThreat.tier;
      lastBloodMoonDayRef.current = dayNight.isBloodMoon ? dayNight.minecraftDay || 1 : null;
      return;
    }
    const prevTier = lastAnnouncedThreatTierRef.current;
    if (prevTier !== null && worldThreat.tier > prevTier) {
      lastAnnouncedThreatTierRef.current = worldThreat.tier;
      if (prevTier === 0 && worldThreat.tier >= 1) {
        showToast(
          `Safe Opening ended — World Threat is now ${worldThreat.shortLabel} (${worldThreat.label}). Night mobs are at full strength!`,
          'info'
        );
      } else {
        showToast(
          `World Threat advanced to ${worldThreat.shortLabel} (${worldThreat.label})! Tougher foes, sharper survival & richer bounties.`,
          'info'
        );
      }
    } else if (prevTier !== null && worldThreat.tier < prevTier) {
      lastAnnouncedThreatTierRef.current = worldThreat.tier;
    }
  }, [activeWorld?.id, activeWorld?.mapType, dayNight.isBloodMoon, dayNight.minecraftDay, showToast, worldThreat.label, worldThreat.shortLabel, worldThreat.tier]);

  useEffect(() => {
    if (!activeWorld?.id || activeWorld.mapType === 'lobby' || activeWorld.mode !== 'survival') return;
    const curDay = dayNight.minecraftDay || 1;
    if (dayNight.isBloodMoon && !worldThreat.isGracePeriod && lastBloodMoonDayRef.current !== curDay) {
      lastBloodMoonDayRef.current = curDay;
      showToast(
        `A Blood Moon rises on Night ${curDay} (${worldThreat.shortLabel})! Stronger packs & elites roam outside lit claims for +35% combat rewards.`,
        'error'
      );
    }
  }, [activeWorld?.id, activeWorld?.mapType, activeWorld?.mode, dayNight.isBloodMoon, dayNight.minecraftDay, showToast, worldThreat.isGracePeriod, worldThreat.shortLabel]);

  // 1 Hz FTB Forge Energy, Logistics, Farming Crops & Sapling Growth Simulation Loop
  useEffect(() => {
    if (!activeWorld) return;
    if (isMultiplayerSession && !isHostingMultiplayer) return;

    let cropScanTick = 0;
    const timer = window.setInterval(() => {
      const wd = worldRef.current;
      if (!wd) return;
      const chNow = characterRef.current;
      const prevPlayerInv = chNow?.inventory;
      const dn = getDayNightState(Date.now(), wd.createdAtMs, wd.seed, wd.timeOffsetMs || 0);
      const hasMachines = wd.machines.length > 0;
      const res = hasMachines
        ? tickMachinesOneSecond(
            wd.seed,
            wd.machines,
            wd.cables,
            wd.storageInventory,
            dn.solarEfficiency,
            dn.weather.boilerFuelBurnMultiplier,
            wd.voxelDeltas,
            wd.chestInventories,
            prevPlayerInv,
            chNow?.uid,
            wd.ownerId,
            wd.ae2Patterns,
            wd.ae2CraftQueue
          )
        : null;

      let remakeTickSnapshot: ReturnType<typeof tickFtbRemakeSystemsOneSecond> | null = null;
      if (res) {
        remakeTickSnapshot = tickFtbRemakeSystemsOneSecond(
          res.machines,
          res.storageInventory,
          res.chestInventories,
          wd.voxelDeltas,
          wd.wirelessRedstoneChannels || {},
          dn.weather.kind === 'light_rain'
        );
      }

      let machinesChanged = false;
      if (res) {
        if (
          res.playerInventoryChanged ||
          res.ae2QueueChanged ||
          res.machines.length !== wd.machines.length ||
          (remakeTickSnapshot &&
            JSON.stringify(remakeTickSnapshot.wirelessRedstoneChannels) !==
              JSON.stringify(wd.wirelessRedstoneChannels || {}))
        ) {
          machinesChanged = true;
        } else {
          for (let i = 0; i < res.machines.length; i++) {
            const nm = res.machines[i];
            const pm = wd.machines[i];
            if (
              nm.x !== pm.x ||
              nm.y !== pm.y ||
              nm.z !== pm.z ||
              nm.progress !== pm.progress ||
              nm.storedEnergy !== pm.storedEnergy ||
              nm.coalFuelSeconds !== pm.coalFuelSeconds ||
              nm.coalBuffer !== pm.coalBuffer ||
              nm.mineCursor !== pm.mineCursor ||
              (nm.manaStored || 0) !== (pm.manaStored || 0) ||
              (nm.floraBurnSec || 0) !== (pm.floraBurnSec || 0) ||
              (nm.kineticRpm || 0) !== (pm.kineticRpm || 0) ||
              (nm.stressLoad || 0) !== (pm.stressLoad || 0) ||
              Boolean(nm.overstressed) !== Boolean(pm.overstressed) ||
              (nm.ae2ChannelUsed || 0) !== (pm.ae2ChannelUsed || 0) ||
              Boolean(nm.reactorValid) !== Boolean(pm.reactorValid) ||
              (nm.reactorFePerTick || 0) !== (pm.reactorFePerTick || 0) ||
              (nm.reactorSteamPerSec || 0) !== (pm.reactorSteamPerSec || 0) ||
              (nm.reactorCasingTempC || 0) !== (pm.reactorCasingTempC || 0) ||
              (nm.redstonePower || 0) !== (pm.redstonePower || 0) ||
              (nm.turtleFuel || 0) !== (pm.turtleFuel || 0) ||
              (nm.turtleStepCursor || 0) !== (pm.turtleStepCursor || 0) ||
              (nm.turtleFacing || '') !== (pm.turtleFacing || '') ||
              Boolean(nm.turtleRunning) !== Boolean(pm.turtleRunning) ||
              (nm.fluidMb || 0) !== (pm.fluidMb || 0) ||
              (nm.fluidOutMb || 0) !== (pm.fluidOutMb || 0) ||
              (nm.fluidKind || null) !== (pm.fluidKind || null) ||
              (nm.coreTempC || 0) !== (pm.coreTempC || 0) ||
              (nm.turbineRpm || 0) !== (pm.turbineRpm || 0) ||
              (nm.wasteBuffer || 0) !== (pm.wasteBuffer || 0) ||
              (nm.scramLockedUntilMs || 0) !== (pm.scramLockedUntilMs || 0) ||
              (nm.compostPct || 0) !== (pm.compostPct || 0) ||
              (nm.cobbleGenTier || 1) !== (pm.cobbleGenTier || 1) ||
              (nm.meshTier || 'string') !== (pm.meshTier || 'string') ||
              (nm.bonsaiSoilTier || 'dirt') !== (pm.bonsaiSoilTier || 'dirt') ||
              JSON.stringify(nm.singularityProgress || {}) !==
                JSON.stringify(pm.singularityProgress || {}) ||
              Object.keys(nm.outputBuffer).length !== Object.keys(pm.outputBuffer).length ||
              Object.keys(nm.containerInventory || {}).length !==
                Object.keys(pm.containerInventory || {}).length
            ) {
              machinesChanged = true;
              break;
            }
            for (const [ik, iq] of Object.entries(nm.outputBuffer)) {
              if (pm.outputBuffer[ik as ResourceItemId] !== iq) {
                machinesChanged = true;
                break;
              }
            }
            if (machinesChanged) break;
            if (nm.containerInventory) {
              const pCont = pm.containerInventory || {};
              for (const [ik, iq] of Object.entries(nm.containerInventory)) {
                if (pCont[ik as ResourceItemId] !== iq) {
                  machinesChanged = true;
                  break;
                }
              }
            }
            if (machinesChanged) break;
          }
        }
        // Always check Vault/Base Storage mutations (e.g. 1-tick fast crafts routed via ME Bus / Auto-Cooker)
        if (!machinesChanged) {
          const prevStor = wd.storageInventory || {};
          const nextStor = res.storageInventory || {};
          const prevKeys = Object.keys(prevStor);
          const nextKeys = Object.keys(nextStor);
          if (prevKeys.length !== nextKeys.length) {
            machinesChanged = true;
          } else {
            for (const k of nextKeys) {
              if (prevStor[k as ResourceItemId] !== nextStor[k as ResourceItemId]) {
                machinesChanged = true;
                break;
              }
            }
          }
        }
        if (!machinesChanged) {
          const prevChests = wd.chestInventories || {};
          const nextChests = res.chestInventories || {};
          if (Object.keys(nextChests).length !== Object.keys(prevChests).length) {
            machinesChanged = true;
          } else {
            for (const [ck, cinv] of Object.entries(nextChests)) {
              const pinv = prevChests[ck] || {};
              if (Object.keys(cinv).length !== Object.keys(pinv).length) {
                machinesChanged = true;
                break;
              }
              for (const [ik, iq] of Object.entries(cinv)) {
                if (pinv[ik as ResourceItemId] !== iq) {
                  machinesChanged = true;
                  break;
                }
              }
              if (machinesChanged) break;
            }
          }
        }
      }

      // Advance planted crops (stage 0 -> 3) on realistic multi-stage timers (~2.5-3.5m full growth, ~25% faster near water) & grow oak saplings
      let cropPatch: Record<string, WorldVoxelDelta> | null = null;
      const cropBatch: WorldVoxelDelta[] = [];
      cropScanTick = (cropScanTick + 1) % 3;
      if (cropScanTick === 0) {
        const nowMs = Date.now();
        for (const [k, d] of Object.entries(wd.voxelDeltas)) {
          if (d.kind === 'wheat_crop' || d.kind === 'carrot_crop' || d.kind === 'potato_crop') {
            const stage = d.stage ?? 0;
            if (stage < 3) {
              const lastStamp = d.plantedAtMs;
              if (!lastStamp) {
                // Stamp legacy crops so they begin ticking smoothly on realistic timers
                const stamped: WorldVoxelDelta = { ...d, plantedAtMs: nowMs };
                if (!cropPatch) cropPatch = {};
                cropPatch[k] = stamped;
                cropBatch.push(stamped);
              } else {
                const stageDurations = CROP_STAGE_DURATION_MS[d.kind];
                let reqMs = stageDurations[Math.min(2, Math.max(0, stage))];
                // Check for water within 3 blocks horizontally for ~25% irrigation speed boost
                let isWatered = false;
                for (let wx = -3; wx <= 3 && !isWatered; wx += 1) {
                  for (let wz = -3; wz <= 3 && !isWatered; wz += 1) {
                    const wdCheck = wd.voxelDeltas[voxelKey(d.x + wx, d.y - 1, d.z + wz)];
                    if (wdCheck?.kind === 'water') {
                      isWatered = true;
                    }
                  }
                }
                if (isWatered) {
                  reqMs = Math.round(reqMs * WATERED_CROP_SPEED_MULTIPLIER);
                }
                // Mystical Growth Accelerator 4-block aura (stacks up to 4x crop growth speed)
                let accelCount = 0;
                for (const gm of wd.machines) {
                  if (
                    gm.kind === 'growth_accelerator' &&
                    gm.enabled &&
                    Math.abs(gm.x - d.x) <= 4 &&
                    Math.abs(gm.z - d.z) <= 4 &&
                    Math.abs(gm.y - d.y) <= 3
                  ) {
                    accelCount += 1;
                  }
                }
                if (accelCount > 0) {
                  reqMs = Math.max(4000, Math.round(reqMs / (1 + Math.min(3, accelCount))));
                }
                if (nowMs - lastStamp >= reqMs) {
                  const grown: WorldVoxelDelta = { ...d, stage: stage + 1, plantedAtMs: nowMs };
                  if (!cropPatch) cropPatch = {};
                  cropPatch[k] = grown;
                  cropBatch.push(grown);
                }
              }
            }
          } else if (d.kind === 'oak_sapling' && Math.random() < 0.13) {
            if (!cropPatch) cropPatch = {};
            const treeTrunkH = 4;
            for (let ty = 0; ty < treeTrunkH; ty++) {
              const tk = voxelKey(d.x, d.y + ty, d.z);
              const trunkDelta: WorldVoxelDelta = {
                x: d.x,
                y: d.y + ty,
                z: d.z,
                kind: 'wood_log',
                ownerId: d.ownerId,
                ownerName: d.ownerName,
                dimensionId: d.dimensionId,
              };
              cropPatch[tk] = trunkDelta;
              cropBatch.push(trunkDelta);
            }
            for (let lx = -1; lx <= 1; lx++) {
              for (let lz = -1; lz <= 1; lz++) {
                for (let ly = treeTrunkH - 1; ly <= treeTrunkH; ly++) {
                  if (lx === 0 && lz === 0 && ly === treeTrunkH - 1) continue;
                  const lk = voxelKey(d.x + lx, d.y + ly, d.z + lz);
                  const cur = wd.voxelDeltas[lk];
                  if (cur && cur.kind !== 'air') continue;
                  const leafDelta: WorldVoxelDelta = {
                    x: d.x + lx,
                    y: d.y + ly,
                    z: d.z + lz,
                    kind: 'leaves',
                    ownerId: d.ownerId,
                    ownerName: d.ownerName,
                    dimensionId: d.dimensionId,
                  };
                  cropPatch[lk] = leafDelta;
                  cropBatch.push(leafDelta);
                }
              }
            }
            const topK = voxelKey(d.x, d.y + treeTrunkH + 1, d.z);
            const topDelta: WorldVoxelDelta = {
              x: d.x,
              y: d.y + treeTrunkH + 1,
              z: d.z,
              kind: 'leaves',
              ownerId: d.ownerId,
              ownerName: d.ownerName,
              dimensionId: d.dimensionId,
            };
            cropPatch[topK] = topDelta;
            cropBatch.push(topDelta);
          }
        }
      }

      if (!machinesChanged && !cropPatch) return;

      const snapshotMachinesById = new Map(wd.machines.map((m) => [m.id, m]));
      setActiveWorld((prev) => {
        if (!prev) return prev;
        let mergedMachines = prev.machines;
        if (machinesChanged && res) {
          const prevById = new Map(prev.machines.map((m) => [m.id, m]));
          mergedMachines = res.machines.map((ticked) => {
            const latest = prevById.get(ticked.id);
            const snap = snapshotMachinesById.get(ticked.id);
            if (!latest || !snap) return ticked;
            // Preserve any user-edited recipe/toggle/augment/filter changes made after tick snapshot
            const recipeChanged = latest.selectedRecipeId !== snap.selectedRecipeId;
            return {
              ...ticked,
              selectedRecipeId: recipeChanged ? latest.selectedRecipeId : ticked.selectedRecipeId,
              progress: recipeChanged ? latest.progress : ticked.progress,
              enabled: latest.enabled !== snap.enabled ? latest.enabled : ticked.enabled,
              augments:
                JSON.stringify(latest.augments || []) !== JSON.stringify(snap.augments || [])
                  ? latest.augments
                  : ticked.augments,
              filterItemId:
                latest.filterItemId !== snap.filterItemId
                  ? latest.filterItemId
                  : ticked.filterItemId,
              fluxChannelId:
                latest.fluxChannelId !== snap.fluxChannelId
                  ? latest.fluxChannelId
                  : ticked.fluxChannelId,
              controlRodPct:
                latest.controlRodPct !== snap.controlRodPct
                  ? latest.controlRodPct
                  : ticked.controlRodPct,
              overdriveEnabled:
                latest.overdriveEnabled !== snap.overdriveEnabled
                  ? latest.overdriveEnabled
                  : ticked.overdriveEnabled,
              meshTier:
                latest.meshTier !== snap.meshTier ? latest.meshTier : ticked.meshTier,
              sieveInputKind:
                latest.sieveInputKind !== snap.sieveInputKind
                  ? latest.sieveInputKind
                  : ticked.sieveInputKind,
              hammerTarget:
                latest.hammerTarget !== snap.hammerTarget
                  ? latest.hammerTarget
                  : ticked.hammerTarget,
              bonsaiSaplingId:
                latest.bonsaiSaplingId !== snap.bonsaiSaplingId
                  ? latest.bonsaiSaplingId
                  : ticked.bonsaiSaplingId,
              bonsaiSoilTier:
                latest.bonsaiSoilTier !== snap.bonsaiSoilTier
                  ? latest.bonsaiSoilTier
                  : ticked.bonsaiSoilTier,
              voidLens:
                latest.voidLens !== snap.voidLens ? latest.voidLens : ticked.voidLens,
              singularityTarget:
                latest.singularityTarget !== snap.singularityTarget
                  ? latest.singularityTarget
                  : ticked.singularityTarget,
              singularityAutoFeed:
                latest.singularityAutoFeed !== snap.singularityAutoFeed
                  ? latest.singularityAutoFeed
                  : ticked.singularityAutoFeed,
              creativeFluidKind:
                latest.creativeFluidKind !== snap.creativeFluidKind
                  ? latest.creativeFluidKind
                  : ticked.creativeFluidKind,
              creativeDuplicateItemId:
                latest.creativeDuplicateItemId !== snap.creativeDuplicateItemId
                  ? latest.creativeDuplicateItemId
                  : ticked.creativeDuplicateItemId,
              redstoneMode:
                latest.redstoneMode !== snap.redstoneMode
                  ? latest.redstoneMode
                  : ticked.redstoneMode,
              redstoneChannel:
                latest.redstoneChannel !== snap.redstoneChannel
                  ? latest.redstoneChannel
                  : ticked.redstoneChannel,
              redstoneClockSec:
                latest.redstoneClockSec !== snap.redstoneClockSec
                  ? latest.redstoneClockSec
                  : ticked.redstoneClockSec,
              ae2CpuBytes:
                latest.ae2CpuBytes !== snap.ae2CpuBytes
                  ? latest.ae2CpuBytes
                  : ticked.ae2CpuBytes,
              manaTargetMachineId:
                latest.manaTargetMachineId !== snap.manaTargetMachineId
                  ? latest.manaTargetMachineId
                  : ticked.manaTargetMachineId,
              reactorMode:
                latest.reactorMode !== snap.reactorMode
                  ? latest.reactorMode
                  : ticked.reactorMode,
              turtleScript:
                latest.turtleScript !== snap.turtleScript
                  ? latest.turtleScript
                  : ticked.turtleScript,
              turtleRoutineId:
                latest.turtleRoutineId !== snap.turtleRoutineId
                  ? latest.turtleRoutineId
                  : ticked.turtleRoutineId,
              turtleRunning:
                latest.turtleRunning !== snap.turtleRunning
                  ? latest.turtleRunning
                  : ticked.turtleRunning,
            };
          });
        }
        let mergedAe2Queue = prev.ae2CraftQueue || [];
        if (res && res.ae2QueueChanged) {
          const snapIds = new Set((wd.ae2CraftQueue || []).map((j) => j.id));
          const prevIds = new Set((prev.ae2CraftQueue || []).map((j) => j.id));
          // Keep ticked jobs that weren't cancelled after the tick snapshot
          const survivedFromTick = (res.ae2CraftQueue || []).filter((j) => prevIds.has(j.id));
          // Preserve newly queued jobs added after the tick snapshot
          const addedSinceSnap = (prev.ae2CraftQueue || []).filter((j) => !snapIds.has(j.id));
          mergedAe2Queue = [...survivedFromTick, ...addedSinceSnap];
        }
        return {
          ...prev,
          machines: mergedMachines,
          storageInventory: machinesChanged && res ? res.storageInventory : prev.storageInventory,
          chestInventories:
            machinesChanged && res ? res.chestInventories : prev.chestInventories,
          ae2CraftQueue: mergedAe2Queue,
          wirelessRedstoneChannels:
            machinesChanged && remakeTickSnapshot
              ? remakeTickSnapshot.wirelessRedstoneChannels
              : prev.wirelessRedstoneChannels,
          voxelDeltas: cropPatch ? { ...prev.voxelDeltas, ...cropPatch } : prev.voxelDeltas,
        };
      });
      worldDirtyRef.current = true;

      // Apply backpack input deductions cleanly as exact deltas so concurrent pickups aren't lost
      if (res && res.playerInventoryChanged && prevPlayerInv) {
        const consumedDeltas: [ResourceItemId, number][] = [];
        for (const [id, oldQty] of Object.entries(prevPlayerInv) as [ResourceItemId, number][]) {
          const newQty = res.playerInventory[id] || 0;
          if (oldQty > newQty) {
            consumedDeltas.push([id, oldQty - newQty]);
          }
        }
        if (consumedDeltas.length > 0) {
          setCharacter((prev) => {
            if (!prev) return prev;
            const inv = { ...prev.inventory };
            for (const [id, used] of consumedDeltas) {
              const nextVal = Math.max(0, (inv[id] || 0) - used);
              if (nextVal <= 0) delete inv[id];
              else inv[id] = nextVal;
            }
            const nextChar = { ...prev, inventory: inv };
            characterRef.current = nextChar;
            charDirtyRef.current = true;
            return nextChar;
          });
        }
      }

      if (isMultiplayerRef.current && isHostingRef.current) {
        if (machinesChanged && res) {
          mpClientRef.current?.send({
            type: 'world:sync_machines',
            machines: res.machines,
            storageInventory: res.storageInventory,
          });
        }
        if (cropBatch.length > 0) {
          mpClientRef.current?.send({ type: 'voxel:batch', deltas: cropBatch });
        }
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [activeWorld?.id, isMultiplayerSession, isHostingMultiplayer]);

  // --- Character Mutator Helper ---
  const mutateCharacter = useCallback((fn: (prev: CharacterProfile) => CharacterProfile) => {
    setCharacter((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      charDirtyRef.current = true;
      const wd = worldRef.current;
      if (wd) {
        saveLocalWorldPlayerState(
          next.uid,
          wd.id,
          extractWorldPlayerState(next, personalSpawnRef.current)
        );
        worldDirtyRef.current = true;
      }
      return next;
    });
  }, []);

  const addItemToChar = useCallback(
    (itemId: ResourceItemId, qty: number) => {
      if (qty <= 0) return;
      mutateCharacter((prev) => {
        const nextInv = { ...prev.inventory, [itemId]: (prev.inventory[itemId] || 0) + qty };
        const nextHotbar = [...prev.hotbar];
        if (!nextHotbar.includes(itemId)) {
          const emptyIdx = nextHotbar.findIndex((s) => s === null);
          if (emptyIdx !== -1) nextHotbar[emptyIdx] = itemId;
        }
        return { ...prev, inventory: nextInv, hotbar: nextHotbar };
      });
    },
    [mutateCharacter]
  );

  const checkClaimAccess = useCallback(
    (
      x: number,
      z: number,
      actionLabel: string,
      permission?: ClaimPermissionKey
    ): boolean => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd || !ch) return false;
      const err = getClaimAccessError(
        wd.claims,
        x,
        z,
        { uid: ch.uid, displayName: ch.characterName },
        actionLabel,
        permission
      );
      if (err) {
        gameAudio.playClaimLocked();
        showToast(err, 'claim_locked');
        return false;
      }
      return true;
    },
    [showToast]
  );

  const canControlMachineInWorld = useCallback(
    (
      machine: PlacedMachine,
      ch: CharacterProfile,
      wd: WorldData,
      perm: ClaimPermissionKey = 'toggleMachines'
    ): boolean => {
      if (isMachinePlacedByPlayer(machine, ch.uid, wd.ownerId)) return true;
      const claim = findClaimAt(wd.claims, machine.x, machine.z);
      if (
        claim &&
        hasClaimPermission(
          claim,
          { uid: ch.uid, displayName: ch.characterName },
          perm
        )
      ) {
        return true;
      }
      return false;
    },
    []
  );

  // --- Artisan Guild XP Progress (Pure FTB mode: non-FTB RPG classes & Jobs Reborn removed) ---
  const awardFtbJobAction = useCallback(
    (_jobId: JobRoleId, _actionCount = 1, guildXpBonus = 0) => {
      const wd = worldRef.current;
      if (!wd || wd.mapType === 'lobby' || guildXpBonus <= 0) {
        return;
      }
      const ch = characterRef.current;
      if (!ch) return;

      mutateCharacter((prev) => ({
        ...prev,
        guildRankXp: Math.max(0, (prev.guildRankXp ?? 0) + guildXpBonus),
      }));
    },
    [mutateCharacter]
  );

  // --- Direwolf20 Mining Gadget (1x1 Precision OR 3x3 Tunnel Bore Laser) + FTB Jobs & RPG Bonuses ---
  const handleMineBlock = useCallback(
    (x: number, y: number, z: number, kind: TerrainBlockKind) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      const eng = engineRef.current;
      if (!wd || !ch || !eng) return;
      if (wd.mapType === 'lobby') return;

      const townErr =
        activeDimensionRef.current === 'overworld'
          ? getTownProtectionError(wd.seed, x, z, 'mine blocks', wd.mapType)
          : null;
      if (townErr) {
        gameAudio.playClaimLocked();
        showToast(townErr, 'claim_locked');
        return;
      }
      if (!checkClaimAccess(x, z, 'mine blocks here', 'breakBlocks')) return;

      const primaryDelta = wd.voxelDeltas[voxelKey(x, y, z)];
      const ownerErr =
        getBlockOwnershipError(primaryDelta, wd.claims, {
          uid: ch.uid,
          displayName: ch.characterName,
        }) ||
        (wd.mapType !== 'skyblock' && wd.mapType !== 'oneblock'
          ? getWorkerCropProtectionError(
              x,
              y,
              z,
              wd.voxelDeltas,
              {
                uid: ch.uid,
                displayName: ch.characterName,
              },
              wd.claims
            )
          : null);
      if (ownerErr) {
        gameAudio.playClaimLocked();
        showToast(ownerErr, 'claim_locked');
        return;
      }

      const canMine = eng.canMineKind(kind);
      if (!canMine.ok) {
        gameAudio.playClaimLocked();
        showToast(canMine.reason || 'Pickaxe tier too low to harvest this block.', 'error');
        return;
      }

      const derived = computeDerivedRpgStats(ch, activeBuffsRef.current);

      // Determine blocks to excavate (1x1 Precision or 3x3 Tunnel Bore gated by Tier 4+)
      const canUse3x3 = wd.mode === 'peaceful' || getPickaxeMeta(ch.pickaxeTier).supports3x3Bore;
      const mode: MiningGadgetMode = canUse3x3 ? (ch.miningGadgetMode || 'single_1x1') : 'single_1x1';
      const coordsToMine: { bx: number; by: number; bz: number; bKind: TerrainBlockKind }[] = [
        { bx: x, by: y, bz: z, bKind: kind },
      ];

      if (mode === 'bore_3x3') {
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dz = -1; dz <= 1; dz++) {
              if (dx === 0 && dy === 0 && dz === 0) continue;
              if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 2) continue;
              const nx = x + dx;
              const ny = y + dy;
              const nz = z + dz;
              if (!isWithinWorldBounds(nx, ny, nz)) continue;
              if (
                activeDimensionRef.current === 'overworld' &&
                getTownProtectionError(wd.seed, nx, nz, 'mine blocks', wd.mapType)
              ) {
                continue;
              }
              if (wd.machines.some((m) => m.x === nx && m.y === ny && m.z === nz)) continue;
              const nDelta = wd.voxelDeltas[voxelKey(nx, ny, nz)];
              if (
                getBlockOwnershipError(nDelta, wd.claims, {
                  uid: ch.uid,
                  displayName: ch.characterName,
                })
              ) {
                continue;
              }
              const nk = eng.getVoxelKindAt(nx, ny, nz);
              if (nk === 'air' || nk === 'bedrock') continue;
              if (!eng.canMineKind(nk).ok) continue;
              coordsToMine.push({ bx: nx, by: ny, bz: nz, bKind: nk });
            }
          }
        }
      }

      gameAudio.playBlockBreak();
      const isMinerActive = hasActiveJob(ch, 'miner');
      const minerLvl = getJobLevel(ch, 'miner');
      const isWoodcutterActive = hasActiveJob(ch, 'woodcutter');
      const woodcutterLvl = getJobLevel(ch, 'woodcutter');
      const isFarmerActive = hasActiveJob(ch, 'farmer');
      const farmerLvl = getJobLevel(ch, 'farmer');

      const heldId = ch.hotbar[ch.selectedSlot];
      const usingHammer = heldId ? isHammerItem(heldId) || heldId === 'diamond_hammer' : false;
      const usingCrook = heldId === 'wooden_crook' || heldId === 'bone_crook';
      const usingTinkers3x3 =
        heldId === 'tinkers_hammer' ||
        heldId === 'draconic_staff' ||
        heldId === 'awakened_draconic_pickaxe' ||
        heldId === 'awakened_draconic_axe' ||
        heldId === 'atomic_disassembler' ||
        computeEquippedSlotsBonus(ch).enables3x3Bore;
      if (usingTinkers3x3 && mode !== 'bore_3x3') {
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dz = -1; dz <= 1; dz++) {
              if (dx === 0 && dy === 0 && dz === 0) continue;
              if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 2) continue;
              const nx = x + dx;
              const ny = y + dy;
              const nz = z + dz;
              if (!isWithinWorldBounds(nx, ny, nz)) continue;
              if (
                activeDimensionRef.current === 'overworld' &&
                getTownProtectionError(wd.seed, nx, nz, 'mine blocks', wd.mapType)
              ) {
                continue;
              }
              if (wd.machines.some((m) => m.x === nx && m.y === ny && m.z === nz)) continue;
              const nk = eng.getVoxelKindAt(nx, ny, nz);
              if (nk === 'air' || nk === 'bedrock') continue;
              if (!eng.canMineKind(nk).ok) continue;
              coordsToMine.push({ bx: nx, by: ny, bz: nz, bKind: nk });
            }
          }
        }
      }

      // Real TreeCapitator (up to 14 connected logs) & FTB Ultimine Ore VeinMiner (up to 10 connected matching ores)
      const isLogKind =
        kind === 'wood_log' || kind === 'spruce_log' || kind === 'birch_log';
      const isOreKind =
        kind === 'coal_ore' ||
        kind === 'copper_ore' ||
        kind === 'iron_ore' ||
        kind === 'gold_ore' ||
        kind === 'crystal_ore' ||
        kind === 'diamond_ore';
      const runTreeCap = isLogKind && (ch.treeCapitatorEnabled ?? true);
      const runVeinMine = isOreKind && (ch.veinMineEnabled ?? true);
      let chainMinedExtra = 0;

      if (runTreeCap || runVeinMine) {
        const maxChain = runTreeCap ? 14 : 10;
        const visited = new Set<string>(coordsToMine.map((c) => voxelKey(c.bx, c.by, c.bz)));
        const queue: Array<{ qx: number; qy: number; qz: number }> = [{ qx: x, qy: y, qz: z }];
        const dirs = runTreeCap
          ? [
              [0, 1, 0],
              [1, 0, 0],
              [-1, 0, 0],
              [0, 0, 1],
              [0, 0, -1],
              [1, 1, 0],
              [-1, 1, 0],
              [0, 1, 1],
              [0, 1, -1],
              [0, -1, 0],
            ]
          : [
              [1, 0, 0],
              [-1, 0, 0],
              [0, 1, 0],
              [0, -1, 0],
              [0, 0, 1],
              [0, 0, -1],
              [1, 1, 0],
              [-1, 1, 0],
              [0, 1, 1],
              [0, 1, -1],
              [1, -1, 0],
              [-1, -1, 0],
              [0, -1, 1],
              [0, -1, -1],
            ];
        while (queue.length > 0 && chainMinedExtra < maxChain) {
          const cur = queue.shift()!;
          for (const [dx, dy, dz] of dirs) {
            if (chainMinedExtra >= maxChain) break;
            const nx = cur.qx + dx;
            const ny = cur.qy + dy;
            const nz = cur.qz + dz;
            const nkKey = voxelKey(nx, ny, nz);
            if (visited.has(nkKey)) continue;
            visited.add(nkKey);
            if (!isWithinWorldBounds(nx, ny, nz)) continue;
            if (
              activeDimensionRef.current === 'overworld' &&
              getTownProtectionError(wd.seed, nx, nz, 'mine blocks', wd.mapType)
            ) {
              continue;
            }
            if (wd.machines.some((m) => m.x === nx && m.y === ny && m.z === nz)) continue;
            const nDelta = wd.voxelDeltas[nkKey];
            if (
              getBlockOwnershipError(nDelta, wd.claims, {
                uid: ch.uid,
                displayName: ch.characterName,
              })
            ) {
              continue;
            }
            const nk = eng.getVoxelKindAt(nx, ny, nz);
            if (nk !== kind) continue;
            if (!eng.canMineKind(nk).ok) continue;
            coordsToMine.push({ bx: nx, by: ny, bz: nz, bKind: nk });
            queue.push({ qx: nx, qy: ny, qz: nz });
            chainMinedExtra++;
          }
        }
        if (chainMinedExtra > 0) {
          showToast(
            runTreeCap
              ? `🪓 TreeCapitator felled ${chainMinedExtra + 1} logs at once!`
              : `⛏️ FTB VeinMiner extracted ${chainMinedExtra + 1}× ${kind.replace(/_/g, ' ')}!`,
            'info'
          );
        }
      }
      const mcEnchants = computeMinecraftEnchantBonuses(ch.toolEnchants);
      const nextDeltas: Record<string, WorldVoxelDelta> = {};
      const clearedChestKeys: string[] = [];
      const dropTotals: Partial<Record<ResourceItemId, number>> = {};
      let totalXp = 0;
      let minerActions = 0;
      let woodcutterActions = 0;
      let farmerActions = 0;

      let nextOneBlockState: OneBlockState | undefined = wd.oneBlockState;
      let oneBlockToast: { msg: string; tone: 'info' | 'error' } | null = null;

      const batchDeltas: WorldVoxelDelta[] = [];
      for (const item of coordsToMine) {
        const k = voxelKey(item.bx, item.by, item.bz);
        const existingDelta = wd.voxelDeltas[k];
        const isOneBlockOrigin =
          wd.mapType === 'oneblock' &&
          activeDimensionRef.current === 'overworld' &&
          item.bx === ONEBLOCK_ORIGIN.x &&
          item.by === ONEBLOCK_ORIGIN.y &&
          item.bz === ONEBLOCK_ORIGIN.z;

        if (isOneBlockOrigin) {
          const prevOb = nextOneBlockState || createInitialOneBlockState();
          const prevPhase = getOneBlockPhaseForCount(prevOb.blocksMined);
          const nextCount = prevOb.blocksMined + 1;
          const nextPhase = getOneBlockPhaseForCount(nextCount);
          const nextKind = pickNextOneBlockKind(nextPhase, nextCount, wd.seed);
          let nextChests = prevOb.chestsOpened;
          let nextChestAt = prevOb.nextChestAt || 15;

          const bonusDrops = rollOneBlockBonusDrops(nextPhase);
          for (const bd of bonusDrops) {
            dropTotals[bd.itemId] = (dropTotals[bd.itemId] || 0) + bd.qty;
          }

          if (nextCount >= nextChestAt) {
            nextChests += 1;
            nextChestAt = nextCount + 15;
            const chestLoot = rollOneBlockChestLoot(nextPhase);
            const summary = chestLoot
              .map((l) => {
                dropTotals[l.itemId] = (dropTotals[l.itemId] || 0) + l.qty;
                return `+${l.qty} ${ITEMS[l.itemId]?.shortName || l.itemId}`;
              })
              .join(', ');
            oneBlockToast = {
              msg: `OneBlock Milestone Chest #${nextChests} (${nextPhase.title}): ${summary}`,
              tone: 'info',
            };
          } else if (nextPhase.phase > prevPhase.phase) {
            oneBlockToast = {
              msg: `OneBlock Phase ${nextPhase.phase}/10 Unlocked: ${nextPhase.title}! ${nextPhase.description}`,
              tone: 'info',
            };
          }

          const prevHistory = prevOb.phaseHistory || [1];
          const nextHistory = prevHistory.includes(nextPhase.phase)
            ? prevHistory
            : [...prevHistory, nextPhase.phase];

          nextOneBlockState = {
            blocksMined: nextCount,
            currentPhase: nextPhase.phase,
            currentBlockKind: nextKind,
            nextChestAt,
            chestsOpened: nextChests,
            phaseHistory: nextHistory,
          };

          const regenDelta: WorldVoxelDelta = {
            x: ONEBLOCK_ORIGIN.x,
            y: ONEBLOCK_ORIGIN.y,
            z: ONEBLOCK_ORIGIN.z,
            kind: nextKind,
            dimensionId: 'overworld',
          };
          nextDeltas[k] = regenDelta;
          batchDeltas.push(regenDelta);
        } else {
          const d: WorldVoxelDelta = {
            x: item.bx,
            y: item.by,
            z: item.bz,
            kind: 'air',
            dimensionId: activeDimensionRef.current,
          };
          nextDeltas[k] = d;
          batchDeltas.push(d);
        }

        const isOreBlock =
          item.bKind === 'coal_ore' ||
          item.bKind === 'copper_ore' ||
          item.bKind === 'iron_ore' ||
          item.bKind === 'gold_ore' ||
          item.bKind === 'crystal_ore' ||
          item.bKind === 'diamond_ore';

        if (isOreBlock || item.bKind === 'stone' || item.bKind === 'cobblestone' || item.bKind === 'obsidian') {
          minerActions += 1;
        } else if (
          item.bKind === 'wood_log' ||
          item.bKind === 'spruce_log' ||
          item.bKind === 'birch_log' ||
          item.bKind === 'wood_planks'
        ) {
          woodcutterActions += 1;
        } else if (
          item.bKind === 'wheat_crop' ||
          item.bKind === 'carrot_crop' ||
          item.bKind === 'potato_crop' ||
          item.bKind === 'leaves' ||
          item.bKind === 'spruce_leaves' ||
          item.bKind === 'grass'
        ) {
          farmerActions += 1;
        }

        // Spill physical chest contents when breaking a player-placed chest
        if (item.bKind === 'chest' && wd.chestInventories?.[k]) {
          clearedChestKeys.push(k);
          for (const [cid, cqty] of Object.entries(wd.chestInventories[k])) {
            if ((cqty || 0) > 0) {
              dropTotals[cid as ResourceItemId] =
                (dropTotals[cid as ResourceItemId] || 0) + (cqty || 0);
            }
          }
        }

        const hard = BLOCK_HARDNESS[item.bKind];
        const crushedDrop = usingHammer ? HAMMER_CRUSH_MAP[item.bKind] : undefined;

        if (crushedDrop) {
          let crushQty = heldId === 'diamond_hammer' ? 2 : 1;
          if (heldId === 'iron_hammer' && Math.random() < 0.25) crushQty += 1;
          if (mcEnchants.fortuneBonusChance > 0 && Math.random() < mcEnchants.fortuneBonusChance * 0.6) {
            crushQty += 1;
          }
          dropTotals[crushedDrop] = (dropTotals[crushedDrop] || 0) + crushQty;
        } else if (
          item.bKind === 'wheat_crop' ||
          item.bKind === 'carrot_crop' ||
          item.bKind === 'potato_crop'
        ) {
          const stage = existingDelta?.stage ?? 0;
          const fortuneExtra =
            mcEnchants.fortuneBonusChance > 0 && Math.random() < mcEnchants.fortuneBonusChance ? 1 : 0;
          const farmerCropBonus =
            isFarmerActive && stage >= 3 && Math.random() < (farmerLvl >= 2 ? 0.55 : 0.35) ? 1 : 0;
          if (item.bKind === 'wheat_crop') {
            if (stage >= 3) {
              dropTotals.wheat = (dropTotals.wheat || 0) + 2 + fortuneExtra + farmerCropBonus;
              dropTotals.wheat_seeds = (dropTotals.wheat_seeds || 0) + (Math.random() < 0.65 ? 2 : 1);
            } else {
              dropTotals.wheat_seeds = (dropTotals.wheat_seeds || 0) + 1;
            }
          } else if (item.bKind === 'carrot_crop') {
            dropTotals.carrot =
              (dropTotals.carrot || 0) + (stage >= 3 ? 3 + fortuneExtra + farmerCropBonus : 1);
          } else if (item.bKind === 'potato_crop') {
            dropTotals.potato =
              (dropTotals.potato || 0) + (stage >= 3 ? 3 + fortuneExtra + farmerCropBonus : 1);
          }
        } else if (hard?.drop) {
          let qty = 1;
          // Woodcutter FTB Job Bonus: +100% timber logs + automatic Firewood Bundle
          if (
            (item.bKind === 'wood_log' || item.bKind === 'spruce_log' || item.bKind === 'birch_log') &&
            isWoodcutterActive
          ) {
            qty = 2;
            dropTotals.firewood_bundle =
              (dropTotals.firewood_bundle || 0) + (woodcutterLvl >= 2 && Math.random() < 0.45 ? 2 : 1);
          }
          // Miner FTB Job Bonus: 2x ore + bonus ore from stone/cobblestone
          if (isMinerActive && isOreBlock) {
            qty = 2;
            if (minerLvl >= 2 && Math.random() < 0.25) qty += 1;
          } else if (
            isMinerActive &&
            (item.bKind === 'stone' || item.bKind === 'cobblestone') &&
            Math.random() < (minerLvl >= 2 ? 0.32 : 0.25)
          ) {
            const bonusOre: ResourceItemId = Math.random() < 0.5 ? 'iron_ore' : 'coal';
            dropTotals[bonusOre] = (dropTotals[bonusOre] || 0) + 1;
          }
          // Vanilla Fortune enchantment bonus drop on ores
          if (
            isOreBlock &&
            mcEnchants.fortuneBonusChance > 0 &&
            Math.random() < Math.min(0.85, mcEnchants.fortuneBonusChance)
          ) {
            qty += 1;
          }
          // RPG Vein Fortune & Lapis Modifier bonus drop (enabled on all maps)
          if (
            isOreBlock &&
            derived.bonusOreDropChance > 0 &&
            Math.random() < derived.bonusOreDropChance
          ) {
            qty += 1;
          }
          // Dimension-specific bonus drops
          if (
            activeDimensionRef.current === 'nether' &&
            (item.bKind === 'stone' || isOreBlock) &&
            Math.random() < 0.22
          ) {
            dropTotals.brimstone_ore = (dropTotals.brimstone_ore || 0) + 1;
          } else if (
            activeDimensionRef.current === 'twilight' &&
            (item.bKind === 'crystal_ore' ||
              item.bKind === 'leaves' ||
              item.bKind === 'spruce_leaves' ||
              isOreBlock) &&
            Math.random() < 0.24
          ) {
            dropTotals.twilight_crystal = (dropTotals.twilight_crystal || 0) + 1;
          }
          if (item.bKind === 'leaves' || item.bKind === 'spruce_leaves') {
            const sapChance =
              heldId === 'bone_crook' ? 0.75 : heldId === 'wooden_crook' ? 0.48 : 0.24;
            if (Math.random() < sapChance) {
              dropTotals.oak_sapling = (dropTotals.oak_sapling || 0) + 1;
            }
            if (usingCrook) {
              const wormChance = heldId === 'bone_crook' ? 0.55 : 0.3;
              if (Math.random() < wormChance) {
                dropTotals.silkworm = (dropTotals.silkworm || 0) + 1;
              }
            }
            if (Math.random() < (usingCrook ? 0.22 : 0.14)) {
              dropTotals.apple = (dropTotals.apple || 0) + 1;
            }
          }
          if (
            (item.bKind === 'leaves' || item.bKind === 'spruce_leaves' || item.bKind === 'grass') &&
            Math.random() < 0.25
          ) {
            dropTotals.mystic_herb = (dropTotals.mystic_herb || 0) + 1;
          }
          // Agri-Farmer FTB Job Bonus: 65% chance for Field Ration from leaves/grass
          if (
            (item.bKind === 'leaves' || item.bKind === 'spruce_leaves' || item.bKind === 'grass') &&
            isFarmerActive
          ) {
            if (Math.random() < 0.65) {
              dropTotals.cooked_ration = (dropTotals.cooked_ration || 0) + 1;
            }
          }
          dropTotals[hard.drop] = (dropTotals[hard.drop] || 0) + qty;
        }
        let baseXp = Math.max(1, Math.floor((hard?.xp || 2) * 0.6));
        if (isMinerActive && (isOreBlock || item.bKind === 'stone')) {
          baseXp = Math.round(baseXp * 1.4);
        }
        if (
          isWoodcutterActive &&
          (item.bKind === 'wood_log' || item.bKind === 'spruce_log' || item.bKind === 'birch_log')
        ) {
          baseXp = Math.round(baseXp * 1.25);
        }
        totalXp += Math.max(1, Math.round(baseXp * derived.xpMultiplier));
      }

      // Automatic tree leaf decay once all supporting logs of a tree are removed
      const brokenLogs = coordsToMine.filter(
        (c) => c.bKind === 'wood_log' || c.bKind === 'spruce_log' || c.bKind === 'birch_log'
      );
      if (brokenLogs.length > 0) {
        const isTreeLogKind = (k: TerrainBlockKind): boolean =>
          k === 'wood_log' || k === 'spruce_log' || k === 'birch_log';
        const isTreeLeafKind = (k: TerrainBlockKind): boolean =>
          k === 'leaves' || k === 'spruce_leaves';
        const getEffectiveVoxelKind = (vx: number, vy: number, vz: number): TerrainBlockKind => {
          const vk = voxelKey(vx, vy, vz);
          if (nextDeltas[vk]) return nextDeltas[vk].kind;
          return eng.getVoxelKindAt(vx, vy, vz);
        };

        const candidateLeaves = new Map<
          string,
          { x: number; y: number; z: number; kind: TerrainBlockKind }
        >();
        for (const logItem of brokenLogs) {
          for (let dx = -3; dx <= 3; dx++) {
            for (let dz = -3; dz <= 3; dz++) {
              for (let dy = -4; dy <= 7; dy++) {
                const lx = logItem.bx + dx;
                const ly = logItem.by + dy;
                const lz = logItem.bz + dz;
                if (!isWithinWorldBounds(lx, ly, lz)) continue;
                const lk = voxelKey(lx, ly, lz);
                if (candidateLeaves.has(lk) || nextDeltas[lk]) continue;
                const effKind = getEffectiveVoxelKind(lx, ly, lz);
                if (isTreeLeafKind(effKind)) {
                  candidateLeaves.set(lk, { x: lx, y: ly, z: lz, kind: effKind });
                }
              }
            }
          }
        }

        let decayedLeafCount = 0;
        let applesFromDecay = 0;
        const decayedLeavesForAnim: Array<{
          x: number;
          y: number;
          z: number;
          kind: TerrainBlockKind;
        }> = [];
        for (const [lk, leafPos] of candidateLeaves.entries()) {
          if (
            wd.mapType === 'oneblock' &&
            activeDimensionRef.current === 'overworld' &&
            leafPos.x === ONEBLOCK_ORIGIN.x &&
            leafPos.y === ONEBLOCK_ORIGIN.y &&
            leafPos.z === ONEBLOCK_ORIGIN.z
          ) {
            continue;
          }
          if (
            activeDimensionRef.current === 'overworld' &&
            getTownProtectionError(wd.seed, leafPos.x, leafPos.z, 'mine blocks', wd.mapType)
          ) {
            continue;
          }
          const leafDelta = wd.voxelDeltas[lk];
          if (
            getBlockOwnershipError(leafDelta, wd.claims, {
              uid: ch.uid,
              displayName: ch.characterName,
            })
          ) {
            continue;
          }

          // Check if any supporting tree log remains for this tree's canopy
          let hasSupportingLog = false;
          for (let sx = leafPos.x - 2; sx <= leafPos.x + 2 && !hasSupportingLog; sx++) {
            for (let sz = leafPos.z - 2; sz <= leafPos.z + 2 && !hasSupportingLog; sz++) {
              for (let sy = leafPos.y - 6; sy <= leafPos.y + 3; sy++) {
                if (!isWithinWorldBounds(sx, sy, sz)) continue;
                if (isTreeLogKind(getEffectiveVoxelKind(sx, sy, sz))) {
                  hasSupportingLog = true;
                  break;
                }
              }
            }
          }

          if (!hasSupportingLog) {
            const decayDelta: WorldVoxelDelta = {
              x: leafPos.x,
              y: leafPos.y,
              z: leafPos.z,
              kind: 'air',
              dimensionId: activeDimensionRef.current,
            };
            nextDeltas[lk] = decayDelta;
            batchDeltas.push(decayDelta);
            decayedLeafCount += 1;
            decayedLeavesForAnim.push({
              x: leafPos.x,
              y: leafPos.y,
              z: leafPos.z,
              kind: leafPos.kind,
            });

            const appleChance = usingCrook ? 0.28 : 0.18;
            if (Math.random() < appleChance) {
              dropTotals.apple = (dropTotals.apple || 0) + 1;
              applesFromDecay += 1;
            }
            const saplingChance = usingCrook ? 0.35 : 0.18;
            if (Math.random() < saplingChance) {
              dropTotals.oak_sapling = (dropTotals.oak_sapling || 0) + 1;
            }
          }
        }

        if (decayedLeavesForAnim.length > 0) {
          eng.spawnDecayingLeavesAnimation(decayedLeavesForAnim);
        }

        if (decayedLeafCount >= 4 && applesFromDecay === 0 && Math.random() < 0.75) {
          dropTotals.apple = (dropTotals.apple || 0) + 1;
          applesFromDecay += 1;
        }

        if (decayedLeafCount > 0) {
          if (applesFromDecay > 0) {
            showToast(
              `Tree leaves decayed! Dropped +${applesFromDecay} Red Apple${applesFromDecay > 1 ? 's' : ''}.`,
              'info'
            );
          } else {
            showToast(`Tree canopy decayed (${decayedLeafCount} leaves vanished).`, 'info');
          }
        }
      }

      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'player:laser', tx: x, ty: y, tz: z });
        if (batchDeltas.length === 1) {
          const only = batchDeltas[0];
          mpClientRef.current?.send({
            type: 'voxel:set',
            x: only.x,
            y: only.y,
            z: only.z,
            kind: only.kind,
          });
        } else if (batchDeltas.length > 1) {
          mpClientRef.current?.send({ type: 'voxel:batch', deltas: batchDeltas });
        }
        for (const ck of clearedChestKeys) {
          mpClientRef.current?.send({ type: 'chest:sync', coordKey: ck, inventory: {} });
        }
      }

      // Synchronously update worldRef so rapid consecutive OneBlock breaks never read stale state
      if (worldRef.current) {
        const curW = worldRef.current;
        let nextChestsRef = curW.chestInventories;
        if (clearedChestKeys.length > 0 && curW.chestInventories) {
          nextChestsRef = { ...curW.chestInventories };
          for (const ck of clearedChestKeys) delete nextChestsRef[ck];
        }
        worldRef.current = {
          ...curW,
          voxelDeltas: { ...curW.voxelDeltas, ...nextDeltas },
          chestInventories: nextChestsRef,
          oneBlockState: nextOneBlockState ?? curW.oneBlockState,
        };
      }
      setActiveWorld((prev) => {
        if (!prev) return prev;
        let nextChests = prev.chestInventories;
        if (clearedChestKeys.length > 0 && prev.chestInventories) {
          nextChests = { ...prev.chestInventories };
          for (const ck of clearedChestKeys) delete nextChests[ck];
        }
        return {
          ...prev,
          voxelDeltas: { ...prev.voxelDeltas, ...nextDeltas },
          chestInventories: nextChests,
          oneBlockState: nextOneBlockState ?? prev.oneBlockState,
        };
      });
      if (oneBlockToast) {
        showToast(oneBlockToast.msg, oneBlockToast.tone);
      }
      worldDirtyRef.current = true;

      const minedBedCoord = coordsToMine.find((c) => c.bKind === 'bed');
      if (minedBedCoord) {
        dropTotals.bed = Math.max(1, dropTotals.bed || 0);
        const curSpawn = personalSpawnRef.current;
        if (
          curSpawn &&
          (curSpawn.claimId === `bed_${minedBedCoord.bx}_${minedBedCoord.by}_${minedBedCoord.bz}` ||
            (Math.abs(curSpawn.x - (minedBedCoord.bx + 0.5)) <= 1.6 &&
              Math.abs(curSpawn.z - (minedBedCoord.bz + 0.5)) <= 1.6))
        ) {
          setPersonalSpawn(null);
          personalSpawnRef.current = null;
          eng.setPersonalSpawnMarker(null);
        }
        showToast('Picked up Camp Bed (+1 Bed returned to your inventory/hotbar).', 'info');
      }

      const DANK_BULK_IDS = new Set<ResourceItemId>([
        'cobblestone',
        'dirt',
        'stone',
        'gravel',
        'sand',
        'dust',
      ]);

      mutateCharacter((prev) => {
        const nextInv = { ...prev.inventory };
        const nextHotbar = [...prev.hotbar];
        const nextDank = prev.dankInventory ? { ...prev.dankInventory } : {};
        const useDankPickup = Boolean(prev.dankUnlocked && prev.dankAutoPickup);
        for (const [dropId, count] of Object.entries(dropTotals)) {
          const id = dropId as ResourceItemId;
          const amount = count || 0;
          if (amount <= 0) continue;
          if (useDankPickup && DANK_BULK_IDS.has(id)) {
            nextDank[id] = (nextDank[id] || 0) + amount;
          } else {
            nextInv[id] = (nextInv[id] || 0) + amount;
            if (
              (id === 'bed' ||
                id === 'chest' ||
                id === 'crafting_table' ||
                id === 'anvil' ||
                id === 'enchanting_table') &&
              !nextHotbar.includes(id)
            ) {
              const emptyIdx = nextHotbar.findIndex((s) => s === null);
              if (emptyIdx !== -1) {
                nextHotbar[emptyIdx] = id;
              }
            }
          }
        }
        let xp = prev.xp + totalXp;
        let level = prev.level;
        let maxHealth = prev.maxHealth;
        let health = prev.health;
        let skillPoints = prev.skillPoints ?? 1;
        while (xp >= xpForNextLevel(level)) {
          xp -= xpForNextLevel(level);
          level += 1;
          maxHealth += 5;
          health = Math.min(maxHealth, health + 5);
          skillPoints += 1;
        }
        const exhaustionFactor = isFarmerActive ? 0.25 : 0.5;
        const exhaustionCost = coordsToMine.length * exhaustionFactor;
        let currSat = prev.saturation ?? 60;
        let currHunger = prev.hunger ?? 100;
        if (wd.mode === 'survival') {
          if (currSat >= exhaustionCost) {
            currSat = Math.max(0, Math.round((currSat - exhaustionCost) * 10) / 10);
          } else {
            const rem = exhaustionCost - currSat;
            currSat = 0;
            currHunger = Math.max(0, Math.round((currHunger - rem) * 10) / 10);
          }
        } else {
          currHunger = 100;
          currSat = 100;
        }
        return {
          ...prev,
          inventory: nextInv,
          hotbar: nextHotbar,
          dankInventory: nextDank,
          xp,
          level,
          health,
          maxHealth,
          skillPoints,
          hunger: currHunger,
          saturation: currSat,
          totalBlocksMined: prev.totalBlocksMined + coordsToMine.length,
        };
      });

      if (minerActions > 0) awardFtbJobAction('miner', minerActions);
      if (woodcutterActions > 0) awardFtbJobAction('woodcutter', woodcutterActions);
      if (farmerActions > 0) awardFtbJobAction('farmer', farmerActions);
    },
    [awardFtbJobAction, checkClaimAccess, mutateCharacter, showToast]
  );

  const handleCreateClaimAt = useCallback(
    (centerX: number, centerY: number, centerZ: number, _consumeBeaconItem: boolean) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd || !ch) return;

      const sizeX = 12;
      const sizeZ = 12;
      const { minX, minZ } = computeClaimOrigin12x12(centerX, centerZ, sizeX, sizeZ);
      const err = validateNewClaimOutsideSafeZones(
        wd.claims,
        ch.uid,
        minX,
        minZ,
        wd.seed,
        sizeX,
        sizeZ,
        wd.mapType
      );
      if (err) {
        gameAudio.playClaimLocked();
        showToast(err, 'claim_locked');
        return;
      }

      const claimId = `claim_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const bx = Math.floor(centerX);
      const bz = Math.floor(centerZ);
      const by = Number.isFinite(centerY)
        ? Math.floor(centerY)
        : getSurfaceHeight(wd.seed, bx, bz, wd.mapType) + 1;

      const newClaim: LandClaim12x12 = {
        id: claimId,
        ownerId: ch.uid,
        ownerName: ch.characterName,
        label: `${ch.characterName}'s Protected Sanctuary`,
        minX,
        minZ,
        sizeX,
        sizeZ,
        beaconX: bx,
        beaconY: by,
        beaconZ: bz,
        trustedFriends: [],
        createdAtMs: Date.now(),
      };

      const beaconMachine: PlacedMachine = {
        id: `m_beacon_${claimId}`,
        kind: 'claim_beacon',
        x: bx,
        y: by,
        z: bz,
        dimensionId: activeDimensionRef.current,
        ownerId: ch.uid,
        ownerName: ch.characterName,
        enabled: true,
        coalFuelSeconds: 0,
        coalBuffer: 0,
        storedEnergy: 0,
        maxEnergy: 0,
        selectedRecipeId: null,
        progress: 0,
        augments: [],
        outputBuffer: {},
        mineCursor: 0,
      };

      gameAudio.playClaimCreated();
      setActiveWorld((prev) =>
        prev
          ? {
              ...prev,
              claims: [...prev.claims, newClaim],
              machines: [...prev.machines, beaconMachine],
            }
          : prev
      );
      worldDirtyRef.current = true;
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({
          type: 'claim:create',
          claim: newClaim,
          beaconMachine,
        });
      }
      setShowClaimBorders(true);
      showToast(
        `Protected Build Zone (12×12) Claimed! Active Mob Ward & Placer Ownership Lock enabled. Expandable up to 48×48 in Claim Manager (L).`,
        'info'
      );
    },
    [showToast]
  );

  // --- Place Machine, Universal Conduit, or Direwolf20 Building Gadget Multi-Block Template ---
  const handlePlaceAt = useCallback(
    (x: number, y: number, z: number) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      const eng = engineRef.current;
      if (!wd || !ch || !eng) return;

      if (!isWithinWorldBounds(x, y, z)) return;
      const heldId = ch.hotbar[ch.selectedSlot];
      if (!heldId) return;
      const isCreative = getEffectivePlayerMode(wd, ch) === 'peaceful';
      const qty = ch.inventory[heldId] || 0;
      if (!isCreative && qty <= 0) {
        showToast(`Out of ${ITEMS[heldId]?.name || heldId}.`, 'error');
        return;
      }

      const meta = ITEMS[heldId];
      if (!meta?.placeableKind) {
        return;
      }

      if (meta.placeableKind === 'claim_beacon') {
        handleCreateClaimAt(x, y, z, true);
        return;
      }

      const townErr =
        activeDimensionRef.current === 'overworld'
          ? getTownProtectionError(wd.seed, x, z, 'build or place machinery', wd.mapType)
          : null;
      if (townErr) {
        gameAudio.playClaimLocked();
        showToast(townErr, 'claim_locked');
        return;
      }
      if (!checkClaimAccess(x, z, 'build or place machinery here', 'build')) return;

      const key = voxelKey(x, y, z);
      if (wd.machines.some((m) => m.x === x && m.y === y && m.z === z)) return;

      // Strict Agricultural Zone Rule: In Overworld, machines & power conduits cannot be placed in outer crop zones (in Skyblock, players can build anywhere in their claim)
      if (
        wd.mapType !== 'skyblock' &&
        wd.mapType !== 'oneblock' &&
        (meta.placeableKind === 'power_cable' || MACHINE_KINDS.has(meta.placeableKind))
      ) {
        const cropZoneErr = getCropZoneMachinePlacementError(x, y, z, wd.voxelDeltas);
        if (cropZoneErr) {
          gameAudio.playClaimLocked();
          showToast(cropZoneErr, 'claim_locked');
          return;
        }
      }

      // Protect other players' outer worker-planted crops from being overwritten (in Skyblock & OneBlock, crops are inside claims with no separate worker protection)
      const cropProtectErr =
        wd.mapType !== 'skyblock' && wd.mapType !== 'oneblock'
          ? getWorkerCropProtectionError(
              x,
              y,
              z,
              wd.voxelDeltas,
              {
                uid: ch.uid,
                displayName: ch.characterName,
              },
              wd.claims
            )
          : null;
      if (cropProtectErr) {
        gameAudio.playClaimLocked();
        showToast(cropProtectErr, 'claim_locked');
        return;
      }

      // 1. Place Ender IO Universal Conduit
      if (meta.placeableKind === 'power_cable') {
        if (wd.cables.includes(key)) return;
        gameAudio.playCableConnect();
        setActiveWorld((prev) =>
          prev ? { ...prev, cables: [...prev.cables, key] } : prev
        );
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'cable:place', x, y, z });
        }
        if (!isCreative) {
          mutateCharacter((prev) => {
            const nextInv = { ...prev.inventory };
            nextInv[heldId] = Math.max(0, (nextInv[heldId] || 1) - 1);
            if (nextInv[heldId] === 0) delete nextInv[heldId];
            return { ...prev, inventory: nextInv, totalBlocksPlaced: prev.totalBlocksPlaced + 1 };
          });
        }
        awardFtbJobAction('builder', 1, 2);
        return;
      }

      // 2. Place FTB Direwolf20 or RPG Machine (Stamped with Placer Ownership)
      if (MACHINE_KINDS.has(meta.placeableKind)) {
        const mKind = normalizeMachineKind(meta.placeableKind as MachineKind);
        if (mKind === 'auto_cooker') {
          const placedCookers = wd.machines.filter(
            (m) =>
              normalizeMachineKind(m.kind) === 'auto_cooker' &&
              isMachinePlacedByPlayer(m, ch.uid, wd.ownerId)
          ).length;
          if (placedCookers >= MAX_AUTO_COOKERS_PER_PLAYER) {
            showToast(
              `Auto-Cooker Limit Reached (${placedCookers}/${MAX_AUTO_COOKERS_PER_PLAYER}): You can place at most ${MAX_AUTO_COOKERS_PER_PLAYER} Foundry Auto-Cookers.`,
              'error'
            );
            return;
          }
        }
        const spec = MACHINE_SPECS[mKind];
        const defaultRecipe =
          mKind === 'firewood_splitter'
            ? FIREWOOD_SPLITTER_RECIPES[0].id
            : mKind === 'sag_mill'
              ? SAG_MILL_RECIPES[0].id
              : mKind === 'alloy_smelter'
                ? SMELT_RECIPES[0].id
                : mKind === 'auto_cooker'
                  ? null
                  : mKind === 'enrichment_chamber'
                    ? ENRICHMENT_RECIPES[0].id
                    : mKind === 'alchemical_brewer'
                      ? ALCHEMICAL_RECIPES[0].id
                      : mKind === 'runic_infuser'
                        ? RUNIC_RECIPES[0].id
                        : mKind === 'soul_extractor'
                          ? SOUL_RECIPES[0].id
                          : mKind === 'molecular_assembler'
                            ? CRAFT_RECIPES[0].id
                            : mKind === 'mechanical_press'
                              ? CREATE_PRESS_RECIPES[0].id
                              : mKind === 'mechanical_mixer'
                                ? CREATE_MIXER_RECIPES[0].id
                                : null;

        const isTurtle =
          mKind === 'mining_turtle' ||
          mKind === 'farming_turtle' ||
          mKind === 'builder_turtle' ||
          mKind === 'crafter_turtle';
        const turtleRole =
          mKind === 'mining_turtle'
            ? 'mining'
            : mKind === 'farming_turtle'
              ? 'farming'
              : mKind === 'builder_turtle'
                ? 'builder'
                : mKind === 'crafter_turtle'
                  ? 'crafter'
                  : undefined;
        const defaultPreset = turtleRole
          ? TURTLE_ROUTINE_PRESETS.find((p) => p.role === turtleRole)
          : undefined;

        const newMachine: PlacedMachine = {
          id: `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          kind: mKind,
          x,
          y,
          z,
          dimensionId: activeDimensionRef.current,
          ownerId: ch.uid,
          ownerName: ch.characterName,
          enabled: true,
          coalFuelSeconds: mKind === 'firewood_boiler' ? COAL_BURN_SECONDS_PER_UNIT : 0,
          coalBuffer: mKind === 'firewood_boiler' ? 2 : 0,
          storedEnergy: 0,
          maxEnergy: spec?.batteryCapacity ?? 0,
          manaStored: 0,
          selectedRecipeId: defaultRecipe,
          progress: 0,
          augments: [],
          outputBuffer: {},
          mineCursor: 0,
          ...(mKind === 'ender_tesseract' ||
          mKind === 'flux_plug' ||
          mKind === 'flux_point' ||
          mKind === 'flux_controller'
            ? { fluxChannelId: 'flux_main' }
            : {}),
          ...(mKind === 'fluid_tank' ? { maxFluidMb: 64000, fluidMb: 0 } : {}),
          ...(mKind === 'pressurized_fluid_pipe' ? { maxFluidMb: 4000, fluidMb: 0 } : {}),
          ...(mKind === 'reactor_coolant_port' ? { maxFluidMb: 16000, fluidMb: 0 } : {}),
          ...(mKind === 'reactor_controller'
            ? {
                reactorMode: 'passive_fe' as const,
                controlRodPct: 50,
                heatTempC: 24,
                reactorCasingTempC: 24,
              }
            : {}),
          ...(mKind === 'me_crafting_cpu' ? { ae2CpuBytes: 4096 } : {}),
          ...(mKind === 'me_glass_cable' ? { ae2ChannelMax: 8, ae2ChannelUsed: 0 } : {}),
          ...(mKind === 'me_dense_cable' ? { ae2ChannelMax: 32, ae2ChannelUsed: 0 } : {}),
          ...(mKind === 'me_import_bus'
            ? { ae2BusMode: 'import' as const, redstoneMode: 'ignore' as const }
            : {}),
          ...(mKind === 'me_export_bus'
            ? { ae2BusMode: 'export' as const, redstoneMode: 'ignore' as const }
            : {}),
          ...(mKind === 'me_storage_bus'
            ? { ae2BusMode: 'storage' as const, redstoneMode: 'ignore' as const }
            : {}),
          ...(mKind === 'redstone_clock' ? { redstoneClockSec: 2, redstonePower: 0 } : {}),
          ...(mKind === 'wireless_redstone_tx' || mKind === 'wireless_redstone_rx'
            ? { redstoneChannel: 'ch_1', redstonePower: 0 }
            : {}),
          ...(isTurtle
            ? {
                turtleRole,
                turtleFuel: 80,
                turtleFacing: 'N' as const,
                turtleRunning: false,
                turtleRoutineId: defaultPreset?.id ?? null,
                turtleScript: defaultPreset?.script ?? 'dig()\nforward()',
                turtleStepCursor: 0,
                turtleLogs: ['CraftOS 1.9 ready.'],
              }
            : {}),
        };
        gameAudio.playBlockPlace();

        let nextWaystones = wd.waystones || [];
        if (mKind === 'waystone') {
          const wsNode: WaystoneNode = {
            id: `ws_${newMachine.id}`,
            name: `${ch.characterName}'s Warp Obelisk (${x}, ${z})`,
            x,
            y,
            z,
            dimensionId: activeDimensionRef.current,
            ownerId: ch.uid,
            ownerName: ch.characterName,
            isPublic: true,
          };
          nextWaystones = [...nextWaystones, wsNode];
        }

        setActiveWorld((prev) =>
          prev
            ? {
                ...prev,
                machines: [...prev.machines, newMachine],
                waystones: nextWaystones,
              }
            : prev
        );
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'machine:place', machine: newMachine });
          if (mKind === 'waystone') {
            mpClientRef.current?.send({ type: 'waystone:sync', waystones: nextWaystones });
          }
        }
        if (!isCreative) {
          mutateCharacter((prev) => {
            const nextInv = { ...prev.inventory };
            nextInv[heldId] = Math.max(0, (nextInv[heldId] || 1) - 1);
            if (nextInv[heldId] === 0) delete nextInv[heldId];
            return { ...prev, inventory: nextInv, totalBlocksPlaced: prev.totalBlocksPlaced + 1 };
          });
        }
        awardFtbJobAction('builder', 1, 5);
        return;
      }

      // 3. Place Terrain Block using Direwolf20 Building Gadget Template Mode (Stamped with Placer Ownership!)
      const bKind = meta.placeableKind as TerrainBlockKind;
      const buildMode: BuildingGadgetMode = ch.buildingGadgetMode || 'single';
      const candidateCoords: [number, number, number][] = [];

      if (
        buildMode === 'single' ||
        DOOR_KINDS.has(bKind) ||
        bKind === 'torch' ||
        bKind === 'chest' ||
        bKind === 'bed' ||
        bKind === 'mob_spawner'
      ) {
        candidateCoords.push([x, y, z]);
      } else if (buildMode === 'floor_3x3') {
        for (let dx = -1; dx <= 1; dx++) {
          for (let dz = -1; dz <= 1; dz++) {
            candidateCoords.push([x + dx, y, z + dz]);
          }
        }
      } else if (buildMode === 'wall_3x3') {
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = 0; dy <= 2; dy++) {
            candidateCoords.push([x + dx, y + dy, z]);
          }
        }
      } else if (buildMode === 'line_5') {
        for (let dx = -2; dx <= 2; dx++) {
          candidateCoords.push([x + dx, y, z]);
        }
      } else if (buildMode === 'stairs_4') {
        for (let s = 0; s < 4; s++) {
          candidateCoords.push([x + s, y + s, z]);
        }
      } else if (buildMode === 'arch_bridge') {
        const archSteps: [number, number][] = [
          [-2, 0],
          [-1, 1],
          [0, 1],
          [1, 1],
          [2, 0],
        ];
        for (const [dx, dy] of archSteps) {
          candidateCoords.push([x + dx, y + dy, z]);
        }
      } else if (buildMode === 'watchtower_shell') {
        for (let dy = 0; dy <= 3; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            for (let dz = -1; dz <= 1; dz++) {
              const isEdge = Math.abs(dx) === 1 || Math.abs(dz) === 1;
              if (!isEdge) continue;
              // Leave front entrance doorway at (dx === 0, dz === 1, dy <= 1)
              if (dx === 0 && dz === 1 && dy <= 1) continue;
              candidateCoords.push([x + dx, y + dy, z + dz]);
            }
          }
        }
      } else if (buildMode === 'cottage_hut') {
        for (let dy = 0; dy <= 3; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            for (let dz = -2; dz <= 2; dz++) {
              const isPerimeter = Math.abs(dx) === 2 || Math.abs(dz) === 2;
              if (dy === 3) {
                if (Math.abs(dx) <= 2 && Math.abs(dz) <= 2) {
                  candidateCoords.push([x + dx, y + dy, z + dz]);
                }
                continue;
              }
              if (!isPerimeter) continue;
              // Front doorway at (dx === 0, dz === 2, dy <= 1)
              if (dx === 0 && dz === 2 && dy <= 1) continue;
              // Side window openings at (Math.abs(dx) === 2, dz === 0, dy === 1)
              if (Math.abs(dx) === 2 && dz === 0 && dy === 1) continue;
              candidateCoords.push([x + dx, y + dy, z + dz]);
            }
          }
        }
      }

      const pos = eng.getPlayerPosition();
      const px = Math.floor(pos.x);
      const py = Math.floor(pos.y);
      const pz = Math.floor(pos.z);

      const maxCanPlace = isCreative ? candidateCoords.length : Math.min(qty, candidateCoords.length);
      const placedDeltas: Record<string, WorldVoxelDelta> = {};
      let placedCount = 0;

      const placedBatch: WorldVoxelDelta[] = [];
      for (const [tx, ty, tz] of candidateCoords) {
        if (placedCount >= maxCanPlace) break;
        if (!isWithinWorldBounds(tx, ty, tz)) continue;
        if (
          activeDimensionRef.current === 'overworld' &&
          getTownProtectionError(wd.seed, tx, tz, 'build', wd.mapType)
        ) {
          continue;
        }
        if (tx === px && tz === pz && (ty === py + 1 || (ty === py && pos.y < ty + 0.55))) continue;
        if (wd.machines.some((m) => m.x === tx && m.y === ty && m.z === tz)) continue;
        if (
          wd.mapType !== 'skyblock' &&
          wd.mapType !== 'oneblock' &&
          getWorkerCropProtectionError(
            tx,
            ty,
            tz,
            wd.voxelDeltas,
            {
              uid: ch.uid,
              displayName: ch.characterName,
            },
            wd.claims
          )
        ) {
          continue;
        }
        if (placedCount > 0 && eng.getVoxelKindAt(tx, ty, tz) !== 'air') continue;

        const tk = voxelKey(tx, ty, tz);
        const delta: WorldVoxelDelta = DOOR_KINDS.has(bKind)
          ? {
              x: tx,
              y: ty,
              z: tz,
              kind: bKind,
              open: false,
              ownerId: ch.uid,
              ownerName: ch.characterName,
              dimensionId: activeDimensionRef.current,
            }
          : {
              x: tx,
              y: ty,
              z: tz,
              kind: bKind,
              ownerId: ch.uid,
              ownerName: ch.characterName,
              dimensionId: activeDimensionRef.current,
            };
        placedDeltas[tk] = delta;
        placedBatch.push(delta);
        placedCount++;
      }

      if (placedCount === 0) return;

      if (isMultiplayerRef.current) {
        if (placedBatch.length === 1) {
          const only = placedBatch[0];
          mpClientRef.current?.send({
            type: 'voxel:set',
            x: only.x,
            y: only.y,
            z: only.z,
            kind: only.kind,
            open: only.open,
          });
        } else if (placedBatch.length > 1) {
          mpClientRef.current?.send({ type: 'voxel:batch', deltas: placedBatch });
        }
      }

      gameAudio.playBlockPlace();
      setActiveWorld((prev) =>
        prev ? { ...prev, voxelDeltas: { ...prev.voxelDeltas, ...placedDeltas } } : prev
      );
      worldDirtyRef.current = true;

      if (!isCreative) {
        const isBuilderActive = hasActiveJob(ch, 'builder');
        const builderLvl = getJobLevel(ch, 'builder');
        const isBasicBuildBlock =
          heldId === 'wood_planks' ||
          heldId === 'cobblestone' ||
          heldId === 'stone' ||
          heldId === 'brick' ||
          heldId === 'glass' ||
          heldId === 'sand' ||
          heldId === 'dirt';
        let consumedCount = placedCount;
        if (isBuilderActive && builderLvl >= 2 && isBasicBuildBlock) {
          let saved = 0;
          for (let i = 0; i < placedCount; i++) {
            if (Math.random() < 0.2) saved++;
          }
          consumedCount = Math.max(0, placedCount - saved);
        }
        mutateCharacter((prev) => {
          const nextInv = { ...prev.inventory };
          nextInv[heldId] = Math.max(0, (nextInv[heldId] || consumedCount) - consumedCount);
          if (nextInv[heldId] === 0) delete nextInv[heldId];
          return {
            ...prev,
            inventory: nextInv,
            totalBlocksPlaced: prev.totalBlocksPlaced + placedCount,
          };
        });
      }
      awardFtbJobAction('builder', placedCount, Math.max(1, Math.floor(placedCount / 2)));
    },
    [awardFtbJobAction, checkClaimAccess, handleCreateClaimAt, mutateCharacter, showToast]
  );

  const handleOpenChest = useCallback(
    (x: number, y: number, z: number) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (wd && ch) {
        const key = voxelKey(x, y, z);
        const delta = wd.voxelDeltas[key];
        // Wilderness Landmark / Underground Dungeon Treasure Chest (unowned natural chest without custom inventory!)
        if (!delta?.ownerId && !wd.chestInventories?.[key]) {
          const now = Date.now();
          const lastLooted = lootedChestsRef.current.get(key) || 0;
          if (now - lastLooted < 60000) {
            const remSec = Math.max(1, Math.ceil((60000 - (now - lastLooted)) / 1000));
            showToast(`Treasure Chest is replenishing (${remSec}s remaining).`, 'info');
            return;
          }
          lootedChestsRef.current.set(key, now);
          gameAudio.playPurchase();
          if (wd.mapType === 'skyblock') {
            const ownClaim =
              wd.claims.find((c) => isClaimOwner(c, ch)) || wd.claims[0] || null;
            const sats = ownClaim
              ? getSkyblockSatelliteWorldCoords(
                  ownClaim.minX + (ownClaim.sizeX || 24) / 2,
                  ownClaim.minZ + (ownClaim.sizeZ || 24) / 2
                )
              : [];
            const matchedSat = sats.find(
              (s) => Math.hypot(x - s.x, z - s.z) <= 10
            );
            if (matchedSat?.kind === 'nether_spire') {
              addItemToChar('blaze_rod', 4);
              addItemToChar('brimstone_ore', 8);
              addItemToChar('lava_bucket', 1);
              addItemToChar('blazegold_ingot', 2);
              showToast(
                'Looted Nether Spire Chest! +4 Blaze Rods, +8 Cinderite Ore, +1 Lava Bucket & +2 Pyrosteel!',
                'info'
              );
            } else if (matchedSat?.kind === 'ore_asteroid') {
              addItemToChar('iron_ore', 6);
              addItemToChar('gold_ore', 4);
              addItemToChar('diamond', 2);
              addItemToChar('uranium_ore', 2);
              showToast(
                'Looted Ore Asteroid Chest! +6 Iron Ore, +4 Gold Ore, +2 Diamond & +2 Uranium Ore!',
                'info'
              );
            } else if (matchedSat?.kind === 'mystical_grove') {
              addItemToChar('inferium_essence', 8);
              addItemToChar('ancient_spores', 3);
              addItemToChar('bonemeal', 6);
              addItemToChar('oak_sapling', 2);
              showToast(
                'Looted Mystical Grove Chest! +8 Inferium Essence, +3 Ancient Spores, +6 Bonemeal & +2 Saplings!',
                'info'
              );
            } else if (matchedSat?.kind === 'cursed_sanctum') {
              addItemToChar('drop_of_evil', 2);
              addItemToChar('cursed_earth', 4);
              addItemToChar('monster_essence', 6);
              addItemToChar('bone_crook', 1);
              showToast(
                'Looted Cursed Sanctum Chest! +2 Drop of Evil, +4 Cursed Earth, +6 Monster Essence & Bone Crook!',
                'info'
              );
            } else {
              addItemToChar('empty_bucket', 1);
              addItemToChar('oak_sapling', 2);
              addItemToChar('bonemeal', 4);
              addItemToChar('stone_pebble', 6);
              addItemToChar('apple', 3);
              showToast(
                'Looted Skyblock Island Cache! +1 Empty Bucket, +2 Oak Saplings, +4 Bonemeal, +6 Pebbles & +3 Apples!',
                'info'
              );
            }
            mutateCharacter((prev) => {
              let xp = prev.xp + 120;
              let level = prev.level;
              let maxHealth = prev.maxHealth;
              let health = prev.health;
              let skillPoints = prev.skillPoints ?? 1;
              while (xp >= xpForNextLevel(level)) {
                xp -= xpForNextLevel(level);
                level += 1;
                maxHealth += 5;
                health = Math.min(maxHealth, health + 5);
                skillPoints += 1;
              }
              return {
                ...prev,
                credits: prev.credits + 120,
                xp,
                level,
                health,
                maxHealth,
                skillPoints,
              };
            });
            return;
          }
          addItemToChar('iron_ingot', 2);
          addItemToChar('gold_ingot', 2);
          addItemToChar('cooked_ration', 2);
          addItemToChar('loot_bag_rare', 1);
          mutateCharacter((prev) => {
            let xp = prev.xp + 135;
            let level = prev.level;
            let maxHealth = prev.maxHealth;
            let health = prev.health;
            let skillPoints = prev.skillPoints ?? 1;
            while (xp >= xpForNextLevel(level)) {
              xp -= xpForNextLevel(level);
              level += 1;
              maxHealth += 5;
              health = Math.min(maxHealth, health + 5);
              skillPoints += 1;
            }
            return {
              ...prev,
              credits: prev.credits + 165,
              xp,
              level,
              health,
              maxHealth,
              skillPoints,
            };
          });
          showToast(
            'Looted Wilderness Treasure Chest! +165 Coins, +135 XP, 2× Iron Ingot, 2× Gold Ingot, 2× Ration & 1× Rare Loot Bag!',
            'info'
          );
          return;
        }
      }
      if (!checkClaimAccess(x, z, 'open storage chests here', 'openChests')) return;
      gameAudio.playMachineOpen();
      setOpenContainer({ mode: 'chest', chestKey: voxelKey(x, y, z), x, y, z });
    },
    [addItemToChar, checkClaimAccess, mutateCharacter, showToast]
  );

  const handleOpenRaidVault = useCallback(
    (villageId: string, shopName?: string) => {
      const now = Date.now();
      const lastLooted = raidVaultCooldownsRef.current.get(villageId) || 0;
      if (now - lastLooted < 90000) {
        const remSec = Math.max(1, Math.ceil((90000 - (now - lastLooted)) / 1000));
        gameAudio.playClaimLocked();
        showToast(
          `${shopName || 'Stronghold Raid Vault'} was recently plundered! Resets in ${remSec}s.`,
          'info'
        );
        return;
      }
      raidVaultCooldownsRef.current.set(villageId, now);
      gameAudio.playPurchase();
      addItemToChar('diamond', 2);
      addItemToChar('blazegold_ingot', 2);
      addItemToChar('loot_bag_epic', 1);
      mutateCharacter((prev) => {
        let xp = prev.xp + 320;
        let level = prev.level;
        let maxHealth = prev.maxHealth;
        let health = prev.health;
        let skillPoints = prev.skillPoints ?? 1;
        while (xp >= xpForNextLevel(level)) {
          xp -= xpForNextLevel(level);
          level += 1;
          maxHealth += 5;
          health = Math.min(maxHealth, health + 5);
          skillPoints += 1;
        }
        return {
          ...prev,
          credits: prev.credits + 460,
          xp,
          level,
          health,
          maxHealth,
          skillPoints,
        };
      });
      showToast(
        `Plundered ${shopName || 'Stronghold Raid Vault'}! +460 Coins, +320 XP, 2× Cobaltite Diamond, 2× Pyrosteel & 1× Epic Loot Bag!`,
        'info'
      );
    },
    [addItemToChar, mutateCharacter, showToast]
  );

  const handleLockedClaimBump = useCallback(
    (claim: LandClaim12x12) => {
      const dims = getClaimDimensions(claim);
      gameAudio.playClaimLocked();
      showToast(
        `Entry Blocked: "${claim.label}" (${dims.sizeX}×${dims.sizeZ}) is owned by ${claim.ownerName}. Ask them to add you to their Trusted Friends list!`,
        'claim_locked'
      );
    },
    [showToast]
  );

  const handleClickMachine = useCallback(
    (machineId: string) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd || !ch) return;
      const machine = wd.machines.find((m) => m.id === machineId);
      if (!machine) return;

      if (machine.kind === 'claim_beacon') {
        const claim = wd.claims.find(
          (c) => c.beaconX === machine.x && c.beaconZ === machine.z
        );
        gameAudio.playMachineOpen();
        setFocusedClaimId(claim?.id || null);
        setShowClaimModal(true);
        return;
      }

      const normKind = normalizeMachineKind(machine.kind);
      const requiredPerm: ClaimPermissionKey =
        normKind === 'me_controller' || normKind === 'hopper'
          ? 'openChests'
          : 'toggleMachines';

      const specName = MACHINE_SPECS[normKind]?.name || normKind;
      const machineClaim = findClaimAt(wd.claims, machine.x, machine.z);
      const identity = { uid: ch.uid, displayName: ch.characterName };
      const hasWorkerStorePerm =
        machineClaim !== null && hasClaimPermission(machineClaim, identity, 'workerStorage');

      if (!hasWorkerStorePerm && !checkClaimAccess(machine.x, machine.z, `access this ${specName}`, requiredPerm)) {
        return;
      }

      if (!hasWorkerStorePerm && !canControlMachineInWorld(machine, ch, wd, requiredPerm)) {
        gameAudio.playClaimLocked();
        showToast(
          `Locked: Only ${machine.ownerName || 'the player who placed this machine'} (or a Trusted Friend with Machine or Worker Storage permission on their claim) can access it.`,
          'claim_locked'
        );
        return;
      }

      // Ex Nihilo Oak Sieve: sift Gravel / Sand / Dust / Dirt / Soul Sand / Crushed Netherrack with held block,
      // install a held Sieve Mesh directly, or fall through to open the Sieve Console Modal
      if (normKind === 'sieve') {
        const heldId = ch.hotbar[ch.selectedSlot];
        const isCreative = wd.mode === 'peaceful';
        if (
          heldId &&
          (heldId === 'gravel' ||
            heldId === 'sand' ||
            heldId === 'dust' ||
            heldId === 'dirt' ||
            heldId === 'soul_sand' ||
            heldId === 'crushed_netherrack') &&
          (isCreative || (ch.inventory[heldId] || 0) > 0)
        ) {
          const activeMesh: SieveMeshTier = machine.meshTier || 'string';
          const drops = rollSkyblockSieveDrops(heldId, activeMesh, Date.now());
          const dropEntries = Object.entries(drops).filter(([, q]) => (q || 0) > 0) as [
            ResourceItemId,
            number,
          ][];
          gameAudio.playPurchase();
          mutateCharacter((prev) => {
            const nextInv = { ...prev.inventory };
            if (!isCreative) {
              nextInv[heldId] = Math.max(0, (nextInv[heldId] || 1) - 1);
              if (nextInv[heldId] === 0) delete nextInv[heldId];
            }
            for (const [itemId, qty] of dropEntries) {
              nextInv[itemId] = (nextInv[itemId] || 0) + qty;
            }
            return { ...prev, inventory: nextInv };
          });
          const summary =
            dropEntries.length > 0
              ? dropEntries
                  .map(([itemId, qty]) => `+${qty} ${ITEMS[itemId]?.name || itemId}`)
                  .join(', ')
              : 'No rare drops this pass';
          showToast(
            `Sifted 1× ${ITEMS[heldId]?.name || heldId} (${SIEVE_MESH_SPECS[activeMesh].name}): ${summary}`,
            'info'
          );
          return;
        }
        if (
          heldId === 'mesh_string' ||
          heldId === 'mesh_flint' ||
          heldId === 'mesh_iron' ||
          heldId === 'mesh_diamond'
        ) {
          const targetMesh: SieveMeshTier =
            heldId === 'mesh_diamond'
              ? 'diamond'
              : heldId === 'mesh_iron'
                ? 'iron'
                : heldId === 'mesh_flint'
                  ? 'flint'
                  : 'string';
          handleInstallSieveMesh(machine.id, targetMesh);
          return;
        }
      }

      // Ex Nihilo Fired Crucible: insert Cobblestone or scoop 1000 mB Lava with Empty Bucket
      if (normKind === 'crucible') {
        const heldId = ch.hotbar[ch.selectedSlot];
        const isCreative = wd.mode === 'peaceful';
        if (heldId === 'cobblestone' && (isCreative || (ch.inventory.cobblestone || 0) > 0)) {
          const currentBuf = machine.coalBuffer || 0;
          const room = Math.max(0, 16 - currentBuf);
          if (room > 0) {
            const avail = isCreative ? 4 : Math.min(4, ch.inventory.cobblestone || 0);
            const insert = Math.min(room, avail);
            if (insert > 0) {
              gameAudio.playBlockPlace();
              const updatedM: PlacedMachine = { ...machine, coalBuffer: currentBuf + insert };
              setActiveWorld((prev) =>
                prev
                  ? {
                      ...prev,
                      machines: prev.machines.map((m) => (m.id === machine.id ? updatedM : m)),
                    }
                  : prev
              );
              worldDirtyRef.current = true;
              if (isMultiplayerRef.current) {
                mpClientRef.current?.send({ type: 'machine:update', machine: updatedM });
              }
              if (!isCreative) {
                mutateCharacter((prev) => {
                  const nextInv = { ...prev.inventory };
                  nextInv.cobblestone = Math.max(0, (nextInv.cobblestone || insert) - insert);
                  if (nextInv.cobblestone === 0) delete nextInv.cobblestone;
                  return { ...prev, inventory: nextInv };
                });
              }
              showToast(
                `Loaded +${insert} Cobblestone into Crucible (${currentBuf + insert}/16 queued, ${machine.fluidMb || 0} mB Lava).`,
                'info'
              );
              return;
            }
          }
        }
        if (
          heldId === 'empty_bucket' &&
          (isCreative || (ch.inventory.empty_bucket || 0) > 0) &&
          (machine.fluidMb || 0) >= 1000
        ) {
          gameAudio.playPurchase();
          const updatedM: PlacedMachine = {
            ...machine,
            fluidMb: Math.max(0, (machine.fluidMb || 0) - 1000),
          };
          setActiveWorld((prev) =>
            prev
              ? {
                  ...prev,
                  machines: prev.machines.map((m) => (m.id === machine.id ? updatedM : m)),
                }
              : prev
          );
          worldDirtyRef.current = true;
          if (isMultiplayerRef.current) {
            mpClientRef.current?.send({ type: 'machine:update', machine: updatedM });
          }
          mutateCharacter((prev) => {
            const nextInv = { ...prev.inventory };
            if (!isCreative) {
              nextInv.empty_bucket = Math.max(0, (nextInv.empty_bucket || 1) - 1);
              if (nextInv.empty_bucket === 0) delete nextInv.empty_bucket;
            }
            nextInv.lava_bucket = (nextInv.lava_bucket || 0) + 1;
            const nextHotbar = [...prev.hotbar];
            if (!isCreative && !nextInv.empty_bucket && nextHotbar[prev.selectedSlot] === 'empty_bucket') {
              nextHotbar[prev.selectedSlot] = 'lava_bucket';
            } else if (!nextHotbar.includes('lava_bucket')) {
              const emptyIdx = nextHotbar.findIndex((s) => s === null);
              if (emptyIdx !== -1) nextHotbar[emptyIdx] = 'lava_bucket';
            }
            return { ...prev, inventory: nextInv, hotbar: nextHotbar };
          });
          showToast('Filled Lava Bucket (1,000 mB) from Fired Crucible!', 'info');
          return;
        }
      }

      // Auto-Sorting Hopper opens the physical Container & Filter UI
      if (normKind === 'hopper') {
        gameAudio.playMachineOpen();
        setOpenContainer({ mode: 'hopper', machineId: machine.id });
        return;
      }

      gameAudio.playMachineOpen();
      setOpenMachineId(machine.id);
    },
    [canControlMachineInWorld, checkClaimAccess, mutateCharacter, showToast]
  );

  const handleToggleDoor = useCallback(
    (x: number, y: number, z: number) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd || !ch) return;
      if (!checkClaimAccess(x, z, 'use levers or doors here', 'useLevers')) return;
      const key = voxelKey(x, y, z);
      const existing = wd.voxelDeltas[key];
      if (!existing || !DOOR_KINDS.has(existing.kind)) return;

      const nextOpen = !existing.open;
      gameAudio.playDoorToggle();

      let toggledMachinesCount = 0;
      let nextMachines = wd.machines;
      let nextDeltasPatch: Record<string, WorldVoxelDelta> = {
        [key]: { ...existing, open: nextOpen },
      };

      if (existing.kind === 'lever') {
        // Propagate Redstone power through Redstone Dust to Lamps & Iron/Wood Doors
        const simulatedDeltas: Record<string, WorldVoxelDelta> = {
          ...wd.voxelDeltas,
          [key]: { ...existing, open: nextOpen },
        };
        const poweredCoords = computeRedstonePoweredCoords(simulatedDeltas);
        const redstoneBatch: WorldVoxelDelta[] = [];
        for (const [dk, d] of Object.entries(simulatedDeltas)) {
          if (
            d.kind === 'redstone_lamp' ||
            d.kind === 'iron_door' ||
            d.kind === 'wood_door' ||
            d.kind === 'redstone_dust'
          ) {
            const shouldBeOpen = poweredCoords.has(dk);
            if (Boolean(d.open) !== shouldBeOpen) {
              const updatedD: WorldVoxelDelta = { ...d, open: shouldBeOpen };
              nextDeltasPatch[dk] = updatedD;
              redstoneBatch.push(updatedD);
            }
          }
        }
        if (isMultiplayerRef.current && redstoneBatch.length > 0) {
          mpClientRef.current?.send({ type: 'voxel:batch', deltas: redstoneBatch });
        }

        nextMachines = wd.machines.map((m) => {
          if (m.kind === 'claim_beacon') return m;
          const dist = Math.max(Math.abs(m.x - x), Math.abs(m.y - y), Math.abs(m.z - z));
          const mKey = voxelKey(m.x, m.y, m.z);
          if (dist > 2 && !poweredCoords.has(mKey)) return m;
          if (!canControlMachineInWorld(m, ch, wd, 'toggleMachines') && !canControlMachineInWorld(m, ch, wd, 'useLevers')) {
            return m;
          }
          toggledMachinesCount++;
          const updatedM: PlacedMachine = { ...m, enabled: nextOpen };
          if (isMultiplayerRef.current) {
            mpClientRef.current?.send({ type: 'machine:update', machine: updatedM });
          }
          return updatedM;
        });
      }

      setActiveWorld((prev) =>
        prev
          ? {
              ...prev,
              machines: nextMachines,
              voxelDeltas: {
                ...prev.voxelDeltas,
                ...nextDeltasPatch,
              },
            }
          : prev
      );
      worldDirtyRef.current = true;
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'door:toggle', x, y, z });
      }
      if (existing.kind === 'lever') {
        showToast(
          toggledMachinesCount > 0
            ? `Redstone Lever switched ${nextOpen ? 'ON' : 'OFF'} (${toggledMachinesCount} wired machine${toggledMachinesCount > 1 ? 's' : ''} ${nextOpen ? 'Enabled' : 'Paused'}).`
            : `Redstone Lever switched ${nextOpen ? 'ON' : 'OFF'}.`,
          'info'
        );
      }
    },
    [canControlMachineInWorld, checkClaimAccess, showToast]
  );

  // --- Eat Any Edible Vanilla/Modded Food ---
  const handleEatFood = useCallback(
    (itemId: ResourceItemId) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      const stats = EDIBLE_FOOD_STATS[itemId];
      if (!ch || !wd || !stats) return;
      const isCreative = wd.mode === 'peaceful';
      if (!isCreative && (ch.inventory[itemId] || 0) <= 0) {
        showToast(`No ${ITEMS[itemId]?.name || itemId} in inventory.`, 'error');
        return;
      }
      gameAudio.playPurchase();
      const isFarmerActive = hasActiveJob(ch, 'farmer');
      const mult = isFarmerActive ? 1.35 : 1;
      const hGain = Math.round(stats.hunger * mult);
      const sGain = Math.round(stats.saturation * mult);
      const hpGain = Math.round(stats.heal * mult);

      mutateCharacter((prev) => {
        const nextInv = { ...prev.inventory };
        if (!isCreative) {
          nextInv[itemId] = Math.max(0, (nextInv[itemId] || 1) - 1);
          if (nextInv[itemId] === 0) delete nextInv[itemId];
        }
        return {
          ...prev,
          inventory: nextInv,
          hunger: Math.min(prev.maxHunger ?? 100, (prev.hunger ?? 100) + hGain),
          saturation: Math.min(100, (prev.saturation ?? 60) + sGain),
          health: Math.min(prev.maxHealth, prev.health + hpGain),
        };
      });
      showToast(
        `Ate ${ITEMS[itemId]?.name || itemId}! +${hGain} Hunger, +${hpGain} HP.`,
        'info'
      );
    },
    [mutateCharacter, showToast]
  );

  // --- Secondary Right-Click Block Interactions: Crafting Table, Anvil, Enchanting, Bed Sleep, Hoe Tilling, Crops, Bonemeal, Fluid Buckets, Eating ---
  const handleSecondaryBlockInteract = useCallback(
    (
      x: number,
      y: number,
      z: number,
      blockKind: TerrainBlockKind,
      placeX?: number,
      placeY?: number,
      placeZ?: number
    ): boolean => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      const eng = engineRef.current;
      if (!wd || !ch || !eng) return false;
      const isCreative = wd.mode === 'peaceful';
      const heldId = ch.hotbar[ch.selectedSlot];

      // 1. 3x3 Crafting Table
      if (blockKind === 'crafting_table') {
        gameAudio.playMachineOpen();
        setWorkbenchMode({ open: true, is3x3: true, initialTab: 'crafting' });
        return true;
      }

      // 2. Anvil or Enchanting Table
      if (blockKind === 'anvil' || blockKind === 'enchanting_table') {
        gameAudio.playMachineOpen();
        setWorkbenchMode({ open: true, is3x3: true, initialTab: 'enchant' });
        return true;
      }

      // 3. Bed: Shift + Interact picks up the Bed immediately; normal Interact sets Respawn Anchor & sleeps at Night
      if (blockKind === 'bed') {
        if (eng.isPlayerSneaking()) {
          handleMineBlock(x, y, z, 'bed');
          return true;
        }
        const bedClaim = findClaimAt(wd.claims, x, z);
        const nextSpawn: PersonalSpawnPoint = {
          x: x + 0.5,
          y: y + 1.05,
          z: z + 0.5,
          claimId: bedClaim?.id || `bed_${x}_${y}_${z}`,
          claimLabel: bedClaim?.label || `Bed (${x}, ${y}, ${z})`,
        };
        setPersonalSpawn(nextSpawn);
        personalSpawnRef.current = nextSpawn;
        eng.setPersonalSpawnMarker(nextSpawn);
        saveLocalWorldPlayerState(ch.uid, wd.id, extractWorldPlayerState(ch, nextSpawn));

        const nowMs = Date.now();
        const currentDay = getDayNightState(nowMs, wd.createdAtMs, wd.seed, wd.timeOffsetMs || 0);
        if (!currentDay.isNight) {
          gameAudio.playClaimLocked();
          showToast('You can only sleep at night! (Respawn point saved at this Bed.)', 'error');
          return true;
        }

        if (isMultiplayerRef.current) {
          isSleepingInBedRef.current = true;
          setIsSleepingInBed(true);
          mpClientRef.current?.send({ type: 'world:sleep_toggle', sleeping: true });
          gameAudio.playMachineOpen();
          if (remotePlayersRef.current.length > 1) {
            showToast(
              'Resting in Bed — Waiting for all players to sleep to make it Day.',
              'info'
            );
          }
          return true;
        }

        const nextOffset = computeSleepOffsetToDawn(
          nowMs,
          wd.createdAtMs,
          wd.timeOffsetMs || 0
        );
        const nextDay = getDayNightState(nowMs, wd.createdAtMs, wd.seed, nextOffset);
        setDayNight(nextDay);
        eng.updateDayNight(nextDay);
        setActiveWorld((prev) => (prev ? { ...prev, timeOffsetMs: nextOffset } : prev));
        worldDirtyRef.current = true;
        mutateCharacter((prev) => ({
          ...prev,
          health: Math.min(prev.maxHealth, prev.health + 25),
          hunger: Math.min(prev.maxHunger ?? 100, (prev.hunger ?? 100) + 15),
        }));
        gameAudio.playPurchase();
        showToast('Slept through the night — Good morning! It is now Day.', 'info');
        return true;
      }

      // 4. Empty Bucket: Scoop adjacent or clicked Water / Lava source
      if (heldId === 'empty_bucket' && (isCreative || (ch.inventory.empty_bucket || 0) > 0)) {
        const candidates: [number, number, number][] = [[x, y, z]];
        if (placeX !== undefined && placeY !== undefined && placeZ !== undefined) {
          candidates.unshift([placeX, placeY, placeZ]);
        }
        for (const [fx, fy, fz] of candidates) {
          const fk = eng.getVoxelKindAt(fx, fy, fz);
          if (fk === 'water' || fk === 'lava') {
            if (!checkClaimAccess(fx, fz, 'scoop fluids here', 'breakBlocks')) return true;
            const targetBucket: ResourceItemId = fk === 'water' ? 'water_bucket' : 'lava_bucket';
            eng.clearRuntimeFluidAt(fx, fy, fz);
            const clearDelta: WorldVoxelDelta = {
              x: fx,
              y: fy,
              z: fz,
              kind: 'air',
              dimensionId: activeDimensionRef.current,
            };
            setActiveWorld((prev) =>
              prev
                ? {
                    ...prev,
                    voxelDeltas: { ...prev.voxelDeltas, [voxelKey(fx, fy, fz)]: clearDelta },
                  }
                : prev
            );
            worldDirtyRef.current = true;
            if (isMultiplayerRef.current) {
              mpClientRef.current?.send({ type: 'voxel:set', x: fx, y: fy, z: fz, kind: 'air' });
            }
            mutateCharacter((prev) => {
              const nextInv = { ...prev.inventory };
              if (!isCreative) {
                nextInv.empty_bucket = Math.max(0, (nextInv.empty_bucket || 1) - 1);
                if (nextInv.empty_bucket === 0) delete nextInv.empty_bucket;
              }
              nextInv[targetBucket] = (nextInv[targetBucket] || 0) + 1;
              const nextHotbar = [...prev.hotbar];
              if (!isCreative && !nextInv.empty_bucket && nextHotbar[prev.selectedSlot] === 'empty_bucket') {
                nextHotbar[prev.selectedSlot] = targetBucket;
              } else if (!nextHotbar.includes(targetBucket)) {
                const emptyIdx = nextHotbar.findIndex((s) => s === null);
                if (emptyIdx !== -1) nextHotbar[emptyIdx] = targetBucket;
              }
              return { ...prev, inventory: nextInv, hotbar: nextHotbar };
            });
            gameAudio.playBlockPlace();
            showToast(`Scooped ${fk === 'water' ? 'Water Bucket' : 'Lava Bucket'}!`, 'info');
            return true;
          }
        }
      }

      // 5. Water Bucket / Lava Bucket: Pour fluid block
      if (
        (heldId === 'water_bucket' || heldId === 'lava_bucket') &&
        (isCreative || (ch.inventory[heldId] || 0) > 0) &&
        placeX !== undefined &&
        placeY !== undefined &&
        placeZ !== undefined
      ) {
        if (!isWithinWorldBounds(placeX, placeY, placeZ)) return true;
        if (!checkClaimAccess(placeX, placeZ, 'pour fluids here', 'build')) return true;
        const fluidCropErr =
          wd.mapType !== 'skyblock' && wd.mapType !== 'oneblock'
            ? getWorkerCropProtectionError(
                placeX,
                placeY,
                placeZ,
                wd.voxelDeltas,
                { uid: ch.uid, displayName: ch.characterName },
                wd.claims
              )
            : null;
        if (fluidCropErr) {
          gameAudio.playClaimLocked();
          showToast(fluidCropErr, 'claim_locked');
          return true;
        }
        const fluidKind: TerrainBlockKind = heldId === 'water_bucket' ? 'water' : 'lava';
        const d: WorldVoxelDelta = {
          x: placeX,
          y: placeY,
          z: placeZ,
          kind: fluidKind,
          ownerId: ch.uid,
          ownerName: ch.characterName,
          dimensionId: activeDimensionRef.current,
        };
        setActiveWorld((prev) =>
          prev
            ? {
                ...prev,
                voxelDeltas: { ...prev.voxelDeltas, [voxelKey(placeX, placeY, placeZ)]: d },
              }
            : prev
        );
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({
            type: 'voxel:set',
            x: placeX,
            y: placeY,
            z: placeZ,
            kind: fluidKind,
          });
        }
        mutateCharacter((prev) => {
          const nextInv = { ...prev.inventory };
          if (!isCreative) {
            nextInv[heldId] = Math.max(0, (nextInv[heldId] || 1) - 1);
            if (nextInv[heldId] === 0) delete nextInv[heldId];
            nextInv.empty_bucket = (nextInv.empty_bucket || 0) + 1;
          }
          const nextHotbar = [...prev.hotbar];
          if (!isCreative && !nextInv[heldId] && nextHotbar[prev.selectedSlot] === heldId) {
            nextHotbar[prev.selectedSlot] = 'empty_bucket';
          }
          return { ...prev, inventory: nextInv, hotbar: nextHotbar };
        });
        gameAudio.playBlockPlace();
        return true;
      }

      // 6. Wooden Hoe: Till Grass or Dirt into Farmland
      if (
        heldId === 'wooden_hoe' &&
        (blockKind === 'grass' || blockKind === 'dirt') &&
        (isCreative || (ch.inventory.wooden_hoe || 0) > 0)
      ) {
        if (!checkClaimAccess(x, z, 'till farmland here', 'build')) return true;
        const farmDelta: WorldVoxelDelta = {
          x,
          y,
          z,
          kind: 'farmland',
          ownerId: ch.uid,
          ownerName: ch.characterName,
          dimensionId: activeDimensionRef.current,
        };
        setActiveWorld((prev) =>
          prev
            ? { ...prev, voxelDeltas: { ...prev.voxelDeltas, [voxelKey(x, y, z)]: farmDelta } }
            : prev
        );
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'voxel:set', x, y, z, kind: 'farmland' });
        }
        gameAudio.playBlockPlace();
        showToast('Tilled Farmland — Plant Wheat Seeds, Carrots, or Potatoes on top!', 'info');
        return true;
      }

      // 7. Plant Seeds / Carrots / Potatoes on Farmland
      if (
        blockKind === 'farmland' &&
        (heldId === 'wheat_seeds' || heldId === 'carrot' || heldId === 'potato') &&
        (isCreative || (ch.inventory[heldId] || 0) > 0)
      ) {
        const cy = y + 1;
        if (!isWithinWorldBounds(x, cy, z)) return true;
        if (!checkClaimAccess(x, z, 'plant crops here', 'build')) return true;
        if (eng.getVoxelKindAt(x, cy, z) !== 'air') return true;
        const cropKind: TerrainBlockKind =
          heldId === 'wheat_seeds'
            ? 'wheat_crop'
            : heldId === 'carrot'
              ? 'carrot_crop'
              : 'potato_crop';
        const cropDelta: WorldVoxelDelta = {
          x,
          y: cy,
          z,
          kind: cropKind,
          stage: 0,
          plantedAtMs: Date.now(),
          ownerId: ch.uid,
          ownerName: ch.characterName,
          dimensionId: activeDimensionRef.current,
        };
        setActiveWorld((prev) =>
          prev
            ? { ...prev, voxelDeltas: { ...prev.voxelDeltas, [voxelKey(x, cy, z)]: cropDelta } }
            : prev
        );
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'voxel:batch', deltas: [cropDelta] });
        }
        if (!isCreative) {
          mutateCharacter((prev) => {
            const nextInv = { ...prev.inventory };
            nextInv[heldId] = Math.max(0, (nextInv[heldId] || 1) - 1);
            if (nextInv[heldId] === 0) delete nextInv[heldId];
            return { ...prev, inventory: nextInv };
          });
        }
        gameAudio.playBlockPlace();
        return true;
      }

      // 8. Bonemeal: Instantly mature crops or grow Oak Sapling into a 3D Oak Tree
      if (
        heldId === 'bonemeal' &&
        (isCreative || (ch.inventory.bonemeal || 0) > 0) &&
        (blockKind === 'wheat_crop' ||
          blockKind === 'carrot_crop' ||
          blockKind === 'potato_crop' ||
          blockKind === 'oak_sapling')
      ) {
        if (!checkClaimAccess(x, z, 'use bonemeal here', 'build')) return true;
        const k = voxelKey(x, y, z);
        const existing = wd.voxelDeltas[k];
        const batch: WorldVoxelDelta[] = [];
        const patch: Record<string, WorldVoxelDelta> = {};
        if (blockKind === 'oak_sapling') {
          const treeTrunkH = 4;
          for (let ty = 0; ty < treeTrunkH; ty++) {
            if (!isWithinWorldBounds(x, y + ty, z)) continue;
            const td: WorldVoxelDelta = {
              x,
              y: y + ty,
              z,
              kind: 'wood_log',
              ownerId: ch.uid,
              ownerName: ch.characterName,
              dimensionId: activeDimensionRef.current,
            };
            patch[voxelKey(x, y + ty, z)] = td;
            batch.push(td);
          }
          for (let lx = -1; lx <= 1; lx++) {
            for (let lz = -1; lz <= 1; lz++) {
              for (let ly = treeTrunkH - 1; ly <= treeTrunkH; ly++) {
                if (lx === 0 && lz === 0 && ly === treeTrunkH - 1) continue;
                if (!isWithinWorldBounds(x + lx, y + ly, z + lz)) continue;
                const lk = voxelKey(x + lx, y + ly, z + lz);
                if (wd.voxelDeltas[lk] && wd.voxelDeltas[lk].kind !== 'air') continue;
                const ld: WorldVoxelDelta = {
                  x: x + lx,
                  y: y + ly,
                  z: z + lz,
                  kind: 'leaves',
                  ownerId: ch.uid,
                  ownerName: ch.characterName,
                  dimensionId: activeDimensionRef.current,
                };
                patch[lk] = ld;
                batch.push(ld);
              }
            }
          }
          if (isWithinWorldBounds(x, y + treeTrunkH + 1, z)) {
            const topD: WorldVoxelDelta = {
              x,
              y: y + treeTrunkH + 1,
              z,
              kind: 'leaves',
              ownerId: ch.uid,
              ownerName: ch.characterName,
              dimensionId: activeDimensionRef.current,
            };
            patch[voxelKey(x, y + treeTrunkH + 1, z)] = topD;
            batch.push(topD);
          }
          showToast('Bonemeal grew a full Oak Tree!', 'info');
        } else {
          const grown: WorldVoxelDelta = {
            ...(existing || { x, y, z, kind: blockKind }),
            kind: blockKind,
            stage: 3,
          };
          patch[k] = grown;
          batch.push(grown);
          showToast('Bonemeal ripened crop to 100% maturity!', 'info');
        }
        setActiveWorld((prev) =>
          prev ? { ...prev, voxelDeltas: { ...prev.voxelDeltas, ...patch } } : prev
        );
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current && batch.length > 0) {
          mpClientRef.current?.send({ type: 'voxel:batch', deltas: batch });
        }
        if (!isCreative) {
          mutateCharacter((prev) => {
            const nextInv = { ...prev.inventory };
            nextInv.bonemeal = Math.max(0, (nextInv.bonemeal || 1) - 1);
            if (nextInv.bonemeal === 0) delete nextInv.bonemeal;
            return { ...prev, inventory: nextInv };
          });
        }
        gameAudio.playPurchase();
        return true;
      }

      // 9. Ex Nihilo Skyblock: Infest Leaves with Silkworm -> 3x String + 1x Oak Sapling
      if (
        blockKind === 'leaves' &&
        heldId === 'silkworm' &&
        (isCreative || (ch.inventory.silkworm || 0) > 0)
      ) {
        if (!checkClaimAccess(x, z, 'infest leaves here', 'build')) return true;
        gameAudio.playPurchase();
        mutateCharacter((prev) => {
          const nextInv = { ...prev.inventory };
          if (!isCreative) {
            nextInv.silkworm = Math.max(0, (nextInv.silkworm || 1) - 1);
            if (nextInv.silkworm === 0) delete nextInv.silkworm;
          }
          nextInv.string = (nextInv.string || 0) + 3;
          nextInv.oak_sapling = (nextInv.oak_sapling || 0) + 1;
          return { ...prev, inventory: nextInv };
        });
        showToast('Silkworm spun silk leaves! +3 String & +1 Oak Sapling.', 'info');
        return true;
      }

      // 10. Ex Nihilo Skyblock: Right-click Grass/Dirt with Empty Hand or Crook to gather Stone Pebbles
      if (
        (blockKind === 'grass' || blockKind === 'dirt') &&
        (!heldId || heldId === 'wooden_crook' || heldId === 'bone_crook')
      ) {
        const nowMs = Date.now();
        if (nowMs - lastPebbleSiftMsRef.current >= 350) {
          lastPebbleSiftMsRef.current = nowMs;
          gameAudio.playBlockBreak();
          addItemToChar('stone_pebble', 1);
          showToast('Sifted soil by hand: +1 Stone Pebble (4 Pebbles → 1 Cobblestone).', 'info');
        }
        return true;
      }

      // 11. Right-click with Edible Food when hungry
      if (
        heldId &&
        EDIBLE_FOOD_STATS[heldId] &&
        !ITEMS[heldId]?.placeableKind &&
        (isCreative || (ch.inventory[heldId] || 0) > 0) &&
        ((ch.hunger ?? 100) < (ch.maxHunger ?? 100) || ch.health < ch.maxHealth)
      ) {
        handleEatFood(heldId);
        return true;
      }

      return false;
    },
    [addItemToChar, checkClaimAccess, handleEatFood, mutateCharacter, showToast]
  );

  // --- Passive Farm Animals: Breed / Shear / Hunt ---
  const handleInteractAnimal = useCallback(
    (animalId: string, kind: PassiveAnimalKind) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      const eng = engineRef.current;
      if (!ch || !wd || !eng) return;
      const spec = PASSIVE_ANIMAL_SPECS[kind];
      const heldId = ch.hotbar[ch.selectedSlot];
      const isCreative = wd.mode === 'peaceful';

      if (heldId && heldId === spec.breedFood && (isCreative || (ch.inventory[heldId] || 0) > 0)) {
        if (!isCreative) {
          mutateCharacter((prev) => {
            const nextInv = { ...prev.inventory };
            nextInv[heldId] = Math.max(0, (nextInv[heldId] || 1) - 1);
            if (nextInv[heldId] === 0) delete nextInv[heldId];
            return { ...prev, inventory: nextInv };
          });
        }
        eng.spawnPassiveAnimalNear(
          kind,
          playerPosRef.current.x,
          playerPosRef.current.y,
          playerPosRef.current.z
        );
        gameAudio.playPurchase();
        showToast(
          `Fed ${spec.name} ${ITEMS[heldId]?.name || heldId} — A baby ${spec.name} spawned nearby!`,
          'info'
        );
        return;
      }

      if (kind === 'sheep') {
        const newlySheared = eng.setAnimalSheared(animalId, true);
        if (!newlySheared) {
          showToast('This Sheep was already sheared — feed Wheat to breed another Sheep!', 'info');
          return;
        }
        const woolQty = Math.random() < 0.5 ? 2 : 1;
        addItemToChar('wool', woolQty);
        gameAudio.playBlockBreak();
        showToast(`Sheared Sheep for +${woolQty} Wool!`, 'info');
        return;
      }

      showToast(
        `Hold ${ITEMS[spec.breedFood]?.name || spec.breedFood} and right-click to breed ${spec.name}.`,
        'info'
      );
    },
    [addItemToChar, mutateCharacter, showToast]
  );

  const handleStrikeAnimal = useCallback(
    (animalId: string, kind: PassiveAnimalKind) => {
      const ch = characterRef.current;
      const eng = engineRef.current;
      if (!ch || !eng) return;
      const derived = computeDerivedRpgStats(ch, activeBuffsRef.current);
      const weapon = getWeaponMeta(ch.weaponTier);
      const mcBonus = computeMinecraftEnchantBonuses(ch.toolEnchants);
      const baseDamage =
        weapon.attackDamage *
          mcBonus.sharpnessMultiplier *
          (1 + (ch.level - 1) * 0.04) *
          derived.meleeDamageMultiplier +
        derived.flatBonusMeleeDamage;
      const dmg = Math.max(4, Math.round(baseDamage));
      const res = eng.damageOrRemoveAnimal(animalId, dmg);
      gameAudio.playWeaponHit();
      if (res.killed) {
        const spec = PASSIVE_ANIMAL_SPECS[kind];
        const summary: string[] = [];
        for (const drop of spec.killDrops) {
          const baseQty =
            drop.min + Math.floor(Math.random() * Math.max(1, drop.max - drop.min + 1));
          const qty = baseQty + (mcBonus.lootingBonusDrops > 0 && Math.random() < 0.5 ? mcBonus.lootingBonusDrops : 0);
          addItemToChar(drop.itemId, qty);
          summary.push(`+${qty} ${ITEMS[drop.itemId]?.name || drop.itemId}`);
        }
        showToast(`Harvested ${spec.name}: ${summary.join(', ')}`, 'info');
      }
    },
    [addItemToChar, showToast]
  );

  const handleConsumeJetpackFe = useCallback((amount: number) => {
    if (amount <= 0) return;
    setCharacter((prev) => {
      if (!prev) return prev;
      const nextFe = Math.max(0, Math.round((prev.jetpackEnergy ?? 0) - amount));
      if (nextFe === (prev.jetpackEnergy ?? 0)) return prev;
      charDirtyRef.current = true;
      return { ...prev, jetpackEnergy: nextFe };
    });
  }, []);

  const handleFluidBlockFormed = useCallback(
    (x: number, y: number, z: number, kind: 'cobblestone' | 'obsidian') => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd) return;
      const delta: WorldVoxelDelta = {
        x,
        y,
        z,
        kind,
        ownerId: ch?.uid,
        ownerName: ch?.characterName,
        dimensionId: activeDimensionRef.current,
      };
      setActiveWorld((prev) =>
        prev
          ? { ...prev, voxelDeltas: { ...prev.voxelDeltas, [voxelKey(x, y, z)]: delta } }
          : prev
      );
      worldDirtyRef.current = true;
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'voxel:set', x, y, z, kind });
      }
    },
    []
  );

  const handleRemoveCable = useCallback(
    (x: number, y: number, z: number) => {
      const wd = worldRef.current;
      if (wd) {
        const townErr =
          activeDimensionRef.current === 'overworld'
            ? getTownProtectionError(wd.seed, x, z, 'remove conduits', wd.mapType)
            : null;
        if (townErr) {
          gameAudio.playClaimLocked();
          showToast(townErr, 'claim_locked');
          return;
        }
      }
      if (!checkClaimAccess(x, z, 'remove conduits here', 'breakBlocks')) return;
      const key = voxelKey(x, y, z);
      gameAudio.playBlockBreak();
      setActiveWorld((prev) =>
        prev ? { ...prev, cables: prev.cables.filter((c) => c !== key) } : prev
      );
      worldDirtyRef.current = true;
      addItemToChar('power_cable', 1);
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'cable:remove', x, y, z });
      }
    },
    [addItemToChar, checkClaimAccess, showToast]
  );

  // Strict Original-Placer Machine Dismantle (Even Trusted Friends cannot dismantle someone else's machine!)
  const handleRemoveMachine = useCallback(
    (machineId: string) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd || !ch) return;
      const target = wd.machines.find((m) => m.id === machineId);
      if (!target) return;

      const townErr =
        activeDimensionRef.current === 'overworld'
          ? getTownProtectionError(wd.seed, target.x, target.z, 'dismantle machines', wd.mapType)
          : null;
      if (townErr) {
        gameAudio.playClaimLocked();
        showToast(townErr, 'claim_locked');
        return;
      }

      if (!isMachinePlacedByPlayer(target, ch.uid, wd.ownerId)) {
        gameAudio.playClaimLocked();
        showToast(
          `Machine Protected: Only ${target.ownerName || 'the player who originally placed this machine'} can dismantle it.`,
          'claim_locked'
        );
        return;
      }

      gameAudio.playBlockBreak();
      const activeOnRemoved = activeDraconicRitualsRef.current.find(
        (r) => r.machineId === machineId
      );
      if (activeOnRemoved) {
        setActiveDraconicRituals((prev) => prev.filter((r) => r.machineId !== machineId));
        mutateCharacter((prev) => {
          const nextInv = { ...prev.inventory };
          if (activeOnRemoved.chaosShardCost > 0) {
            nextInv.chaos_shard = (nextInv.chaos_shard || 0) + activeOnRemoved.chaosShardCost;
          }
          for (const req of activeOnRemoved.extraReagents) {
            if (req.qty > 0) {
              nextInv[req.itemId] = (nextInv[req.itemId] || 0) + req.qty;
            }
          }
          if (
            activeOnRemoved.catalystChoice !== '__pickaxe_tier__' &&
            !activeOnRemoved.replacedEquippedSlot &&
            activeOnRemoved.chaosShardCost > 0
          ) {
            nextInv[activeOnRemoved.catalystChoice] =
              (nextInv[activeOnRemoved.catalystChoice] || 0) + 1;
          }
          return { ...prev, inventory: nextInv };
        });
      }
      const normKind = normalizeMachineKind(target.kind);
      const nextWaystones =
        normKind === 'waystone'
          ? (wd.waystones || []).filter(
              (ws) => !(ws.x === target.x && ws.y === target.y && ws.z === target.z)
            )
          : wd.waystones;

      setActiveWorld((prev) =>
        prev
          ? {
              ...prev,
              machines: prev.machines.filter((m) => m.id !== machineId),
              waystones: nextWaystones,
            }
          : prev
      );
      worldDirtyRef.current = true;
      setOpenMachineId((prev) => (prev === machineId ? null : prev));
      setOpenContainer((prev) =>
        prev && prev.mode === 'hopper' && prev.machineId === machineId ? null : prev
      );
      addItemToChar(normKind, 1);
      if (target.augments && target.augments.length > 0) {
        for (const augId of target.augments) {
          addItemToChar(augId, 1);
        }
      }
      if (target.coalBuffer > 0) {
        const fuelItem: ResourceItemId =
          normKind === 'powah_reactor'
            ? 'blazegold_ingot'
            : normKind === 'crucible'
              ? 'cobblestone'
              : 'firewood_bundle';
        addItemToChar(fuelItem, target.coalBuffer);
      }
      for (const [itemId, qty] of Object.entries(target.outputBuffer || {})) {
        if (qty && qty > 0) addItemToChar(itemId as ResourceItemId, qty);
      }
      for (const [itemId, qty] of Object.entries(target.containerInventory || {})) {
        if (qty && qty > 0) addItemToChar(itemId as ResourceItemId, qty);
      }
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'machine:remove', machineId });
        if (normKind === 'waystone' && nextWaystones) {
          mpClientRef.current?.send({ type: 'waystone:sync', waystones: nextWaystones });
        }
      }
      showToast(
        `Dismantled ${MACHINE_SPECS[normKind]?.name || normKind} (returned machine, augments & contents).`,
        'info'
      );
    },
    [addItemToChar, showToast]
  );

  // Shared Mob & World Boss Kill Reward Processor (Melee + 3D Spells)
  const grantMobOrBossKillRewards = useCallback(
    (
      mobName: string,
      bossId?: BossId,
      isBoss?: boolean,
      mobKind?: HostileMob['kind'],
      defeatPos?: { x: number; y: number; z: number; surfaceY?: number }
    ) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch) return;
      const derived = computeDerivedRpgStats(ch, activeBuffsRef.current);

      if (derived.manaOnKill > 0) {
        setMana((prev) => Math.min(derived.maxMana, prev + derived.manaOnKill));
      }

      if (isBoss && bossId && WORLD_BOSSES[bossId]) {
        const bossSpec = WORLD_BOSSES[bossId];
        const threat = worldThreatRef.current;
        const coinReward = Math.round(
          bossSpec.rewardCoins * derived.coinMultiplier * threat.bossRewardMult
        );
        const xpReward = Math.round(
          bossSpec.rewardXp * derived.xpMultiplier * threat.bossRewardMult
        );

        // Dynamically roll the Boss Loot Chest contents scaled by the boss's Difficulty Tier
        const lootRoll = rollWorldBossLootChestInventory(bossId);
        const baseX = Math.floor(defeatPos ? defeatPos.x : bossSpec.arenaX);
        const baseZ = Math.floor(defeatPos ? defeatPos.z : bossSpec.arenaZ);
        const activeDim = activeDimensionRef.current;
        const fallbackSurfaceY =
          defeatPos?.surfaceY ??
          (wd ? getDimensionSurfaceHeight(wd.seed, baseX, baseZ, activeDim, wd.mapType) : 12);
        const baseY = Math.max(1, fallbackSurfaceY + 1);

        // Pick an open coordinate at or immediately adjacent to the boss's defeat location
        const candidateOffsets: readonly [number, number][] = [
          [0, 0],
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [-1, 1],
          [1, -1],
          [-1, -1],
        ];
        let chestX = baseX;
        let chestY = baseY;
        let chestZ = baseZ;
        if (wd) {
          for (const [ox, oz] of candidateOffsets) {
            const tx = baseX + ox;
            const tz = baseZ + oz;
            const ty =
              ox === 0 && oz === 0
                ? baseY
                : Math.max(
                    1,
                    getDimensionSurfaceHeight(wd.seed, tx, tz, activeDim, wd.mapType) + 1
                  );
            const hasMachine = wd.machines.some(
              (m) =>
                m.x === tx &&
                m.y === ty &&
                m.z === tz &&
                (m.dimensionId || 'overworld') === activeDim
            );
            const existingDelta = wd.voxelDeltas[voxelKey(tx, ty, tz)];
            const blockedByPortalOrBed =
              existingDelta &&
              existingDelta.kind !== 'air' &&
              existingDelta.kind !== 'chest' &&
              existingDelta.kind !== 'grass';
            if (!hasMachine && !blockedByPortalOrBed) {
              chestX = tx;
              chestY = ty;
              chestZ = tz;
              break;
            }
          }
        }

        const chestKey = voxelKey(chestX, chestY, chestZ);
        const chestDelta: WorldVoxelDelta = {
          x: chestX,
          y: chestY,
          z: chestZ,
          kind: 'chest',
          ownerId: ch.uid,
          ownerName: ch.characterName,
          dimensionId: activeDim,
        };
        const mergedChestInv: Partial<Record<ResourceItemId, number>> = {
          ...(wd?.chestInventories?.[chestKey] || {}),
        };
        for (const [rawId, qty] of Object.entries(lootRoll.chestInventory)) {
          const itemId = rawId as ResourceItemId;
          if ((qty || 0) > 0) {
            mergedChestInv[itemId] = (mergedChestInv[itemId] || 0) + (qty || 0);
          }
        }

        engineRef.current?.spawnSpellVfx(
          'tectonic_pulse',
          chestX + 0.5,
          chestY + 0.6,
          chestZ + 0.5
        );

        setActiveWorld((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            voxelDeltas: {
              ...prev.voxelDeltas,
              [chestKey]: chestDelta,
            },
            chestInventories: {
              ...(prev.chestInventories || {}),
              [chestKey]: mergedChestInv,
            },
          };
        });
        worldDirtyRef.current = true;

        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({
            type: 'voxel:set',
            x: chestX,
            y: chestY,
            z: chestZ,
            kind: 'chest',
          });
          mpClientRef.current?.send({
            type: 'chest:sync',
            coordKey: chestKey,
            inventory: mergedChestInv,
          });
        }

        mutateCharacter((prev) => {
          let xp = prev.xp + xpReward;
          let level = prev.level;
          let maxHealth = prev.maxHealth;
          let health = prev.health;
          let skillPoints = (prev.skillPoints ?? 1) + 1;
          while (xp >= xpForNextLevel(level)) {
            xp -= xpForNextLevel(level);
            level += 1;
            maxHealth += 5;
            health = Math.min(maxHealth, health + 5);
            skillPoints += 1;
          }
          const defeatedSet = new Set<BossId>(prev.defeatedBossIds || []);
          defeatedSet.add(bossId);
          return {
            ...prev,
            credits: prev.credits + coinReward,
            xp,
            level,
            health,
            maxHealth,
            skillPoints,
            defeatedBossIds: Array.from(defeatedSet),
            bossKillCount: (prev.bossKillCount ?? 0) + 1,
          };
        });
        awardFtbJobAction('hunter', 5, 35);
        const gearPreview = lootRoll.gearDrops
          .map((id) => ITEMS[id]?.name || id)
          .slice(0, 3)
          .join(', ');
        showToast(
          `WORLD BOSS SLAIN: ${bossSpec.name} (${bossSpec.difficultyLabel})! +${coinReward} Coins, +${xpReward} XP, +1 Skill Point — Boss Loot Chest spawned at (${chestX}, ${chestY}, ${chestZ}) with ${gearPreview}!`,
          'info'
        );
        return;
      }

      const regularSpec =
        mobKind && mobKind in HOSTILE_MOB_SPECS
          ? HOSTILE_MOB_SPECS[mobKind as RegularHostileMobKind]
          : null;
      const drops: ResourceItemId[] = regularSpec
        ? regularSpec.drops
        : ['coal', 'copper_ore', 'iron_ore', 'cooked_ration'];
      const dropId = drops[Math.floor(Math.random() * drops.length)];
      const threat = worldThreatRef.current;
      const liveBloodMoon = wd
        ? Boolean(getDayNightState(Date.now(), wd.createdAtMs, wd.seed, wd.timeOffsetMs || 0).isBloodMoon)
        : false;
      const isBloodMoonNow = liveBloodMoon && !threat.isGracePeriod;
      const isBloodEliteMob = mobName.startsWith('Blood ') || mobName.startsWith('Event Guardian ');
      const bloodMult = isBloodMoonNow ? (isBloodEliteMob ? 1.55 : 1.35) : isBloodEliteMob ? 1.35 : 1.0;
      const baseCoins = regularSpec
        ? regularSpec.coinReward > 0
          ? regularSpec.coinReward
          : threat.tier >= 2 || isBloodMoonNow
            ? 14 + threat.tier * 6
            : 8
        : 32;
      const baseXp = regularSpec ? regularSpec.xpReward : 50;
      const rareBagChance = Math.min(
        0.55,
        (regularSpec ? regularSpec.rareBagChance : 0.14) * (isBloodMoonNow ? 1.4 : 1.0)
      );
      const isHunterActive = hasActiveJob(ch, 'hunter');
      const hunterLvl = getJobLevel(ch, 'hunter');
      const coinReward = Math.round(
        baseCoins * derived.coinMultiplier * threat.mobRewardMult * bloodMult * (isHunterActive ? 1.25 : 1)
      );
      const xpReward = Math.round(baseXp * derived.xpMultiplier * threat.mobRewardMult * bloodMult);
      addItemToChar(dropId, 1);
      if (Math.random() < (isHunterActive ? 0.85 : isBloodMoonNow ? 0.78 : 0.55)) {
        const essenceQty =
          (isHunterActive && hunterLvl >= 2 ? 2 : 1) + (isBloodEliteMob ? 1 : 0);
        addItemToChar('monster_essence', essenceQty);
      }
      if (Math.random() < rareBagChance) {
        const bagId =
          isBloodEliteMob && threat.tier >= 3 && Math.random() < 0.35
            ? 'loot_bag_epic'
            : rareBagChance >= 0.2 || isBloodMoonNow
              ? 'loot_bag_rare'
              : 'loot_bag_common';
        addItemToChar(bagId, 1);
      }
      mutateCharacter((prev) => {
        let xp = prev.xp + xpReward;
        let level = prev.level;
        let maxHealth = prev.maxHealth;
        let health = prev.health;
        let skillPoints = prev.skillPoints ?? 1;
        while (xp >= xpForNextLevel(level)) {
          xp -= xpForNextLevel(level);
          level += 1;
          maxHealth += 5;
          health = Math.min(maxHealth, health + 5);
          skillPoints += 1;
        }
        return {
          ...prev,
          credits: prev.credits + coinReward,
          xp,
          level,
          health,
          maxHealth,
          skillPoints,
        };
      });
      awardFtbJobAction('hunter', 1, 5);
      showToast(
        `Slain ${mobName}! +${coinReward} Coins, +${xpReward} XP, +1 ${ITEMS[dropId].name}`,
        'info'
      );
    },
    [addItemToChar, awardFtbJobAction, mutateCharacter, showToast]
  );

  const consumeEquippedWeaponDurability = useCallback(() => {
    const ch = characterRef.current;
    const wd = worldRef.current;
    if (!ch || !wd || wd.mode !== 'survival') return;
    const curSlots = getEquippedSlots(ch);
    const eqWeapon = curSlots.weapon;
    if (!eqWeapon) return;
    const durStatus = getGearDurabilityStatus(ch, eqWeapon);
    // FE-powered weapons (Flux Sword, Atomic Disassembler, Wyvern Sword, Draconic Staff) have no durability and never break
    if (!durStatus.hasDurability || durStatus.poweredByFe) return;

    const unbreakingLvl = ch.toolEnchants?.unbreaking || 0;
    if (unbreakingLvl > 0 && Math.random() < unbreakingLvl / (unbreakingLvl + 2)) {
      return;
    }

    const nextDur = durStatus.current - 1;
    let brokeName: string | null = null;
    mutateCharacter((prev) => {
      const nextSlots = { ...getEquippedSlots(prev), armor: null };
      const nextDurability = { ...(prev.gearDurability || {}) };
      if (nextDur <= 0) {
        if (nextSlots.weapon === eqWeapon) {
          nextSlots.weapon = null;
        }
        delete nextDurability[eqWeapon];
        brokeName = ITEMS[eqWeapon]?.name || eqWeapon;
      } else {
        nextDurability[eqWeapon] = nextDur;
      }
      return {
        ...prev,
        equippedSlots: nextSlots,
        gearDurability: nextDurability,
      };
    });

    if (brokeName) {
      showToast(`💥 Your ${brokeName} broke!`, 'error');
    }
  }, [mutateCharacter, showToast]);

  const handleStrikeMob = useCallback(
    (mobId: string) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      const eng = engineRef.current;
      if (!ch || !wd || !eng) return;
      const pos = eng.getPlayerPosition();
      const inTown =
        activeDimensionRef.current === 'overworld'
          ? findTownAtCoord(wd.seed, pos.x, pos.z, wd.mapType)
          : null;
      if (inTown && inTown.nonPvp) {
        showToast(`Safe Zone (${inTown.name}): Non-PvP sanctuary — combat is disabled here.`, 'claim_locked');
        return;
      }
      const derived = computeDerivedRpgStats(ch, activeBuffsRef.current, wd.placedTrophies);
      const wpn = getWeaponMeta(ch.weaponTier);

      // Update Live Combat Combo Multiplier (consecutive hits within 5.5s)
      const nowMs = Date.now();
      const prevCombo = combatComboRef.current;
      const nextHits = prevCombo && prevCombo.expiresAtMs > nowMs ? prevCombo.hits + 1 : 1;
      const comboMult =
        nextHits >= 10 ? 1.65 : nextHits >= 6 ? 1.4 : nextHits >= 3 ? 1.2 : 1.0;
      const comboCritBonus =
        nextHits >= 10 ? 0.15 : nextHits >= 6 ? 0.1 : nextHits >= 3 ? 0.05 : 0;
      const comboTierLabel =
        nextHits >= 10 ? 'OVERDRIVE' : nextHits >= 6 ? 'FURIOUS' : nextHits >= 3 ? 'COMBO' : 'HIT';
      const nextCombo: CombatComboState = {
        hits: nextHits,
        multiplier: comboMult,
        critBonus: comboCritBonus,
        tierLabel: comboTierLabel,
        expiresAtMs: nowMs + 5500,
      };
      combatComboRef.current = nextCombo;
      setCombatCombo(nextCombo);
      if (nextHits === 3 || nextHits === 6 || nextHits === 10) {
        gameAudio.playComboMilestone();
        showToast(
          nextHits === 10
            ? '🔥 10× OVERDRIVE COMBO! ×1.65 DMG & +35% Kill Rewards!'
            : `⚔️ ${nextHits}× ${comboTierLabel}! Damage boosted to ×${comboMult.toFixed(2)}.`,
          'info'
        );
      }

      const isCrit = Math.random() < Math.min(0.85, derived.critChance + comboCritBonus);
      const baseDamage =
        wpn.attackDamage * (1 + (ch.level - 1) * 0.04) * derived.meleeDamageMultiplier * comboMult +
        derived.flatBonusMeleeDamage;
      const scaledDamage = Math.max(4, Math.round(baseDamage * (isCrit ? 1.65 : 1)));
      gameAudio.playWeaponHit();
      consumeEquippedWeaponDurability();

      if (derived.vampiricHealPerHit > 0) {
        mutateCharacter((prev) => ({
          ...prev,
          health: Math.min(prev.maxHealth, prev.health + derived.vampiricHealPerHit),
        }));
      }

      const res = eng.damageMob(mobId, scaledDamage);
      if (res?.killed) {
        grantMobOrBossKillRewards(res.mobName, res.bossId, Boolean(res.bossId), res.mobKind, {
          x: res.x,
          y: res.y,
          z: res.z,
          surfaceY: res.surfaceY,
        });
        if (nextHits >= 10) {
          mutateCharacter((prev) => ({
            ...prev,
            credits: prev.credits + 45,
            xp: prev.xp + 28,
          }));
        }
      }
    },
    [consumeEquippedWeaponDurability, grantMobOrBossKillRewards, mutateCharacter, showToast]
  );

  const handleTogglePvp = useCallback(() => {
    const next = !pvpEnabledRef.current;
    pvpEnabledRef.current = next;
    setPvpEnabled(next);
    if (isMultiplayerRef.current) {
      mpClientRef.current?.send({ type: 'player:set_pvp', enabled: next });
    }
    showToast(
      next
        ? 'PvP Turned ON — you can fight other players who also have PvP ON (Safe Zones & Claimed Build Zones still protect everyone).'
        : 'PvP Turned OFF — players cannot fight you (hostile mobs can still hit you outside Safe Zones & Claims).',
      'info'
    );
  }, [showToast]);

  const handleStrikePlayer = useCallback(
    (targetClientId: string, targetName: string, targetPvpEnabled: boolean) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      const eng = engineRef.current;
      if (!ch || !wd || !eng) return;

      if (wd.mode !== 'survival') {
        showToast('PvP combat is only active in Survival / Foundry Tech worlds.', 'info');
        return;
      }

      const pos = eng.getPlayerPosition();
      const inTown =
        activeDimensionRef.current === 'overworld'
          ? findTownAtCoord(wd.seed, pos.x, pos.z, wd.mapType)
          : null;
      if (inTown && inTown.nonPvp) {
        gameAudio.playClaimLocked();
        showToast(`Safe Zone (${inTown.name}): Non-PvP sanctuary — PvP is disabled here.`, 'claim_locked');
        return;
      }

      const inClaim = findClaimAt(wd.claims, pos.x, pos.z);
      if (inClaim) {
        gameAudio.playClaimLocked();
        showToast(
          `Build Zone Sanctuary ("${inClaim.label}"): PvP combat is disabled inside Claimed Build Zones.`,
          'claim_locked'
        );
        return;
      }

      if (!pvpEnabledRef.current) {
        gameAudio.playClaimLocked();
        showToast(
          'PvP Blocked: Turn ON your PvP toggle first to fight other players.',
          'claim_locked'
        );
        return;
      }

      if (!targetPvpEnabled) {
        gameAudio.playClaimLocked();
        showToast(
          `PvP Blocked: ${targetName} has PvP turned OFF — both players must enable PvP to fight.`,
          'claim_locked'
        );
        return;
      }

      if (!isMultiplayerRef.current) return;
      const derived = computeDerivedRpgStats(ch, activeBuffsRef.current);
      const wpn = getWeaponMeta(ch.weaponTier);
      const scaledDamage = Math.round(
        wpn.attackDamage * (1 + (ch.level - 1) * 0.04) * derived.meleeDamageMultiplier +
          derived.flatBonusMeleeDamage
      );
      gameAudio.playWeaponHit();
      consumeEquippedWeaponDurability();
      mpClientRef.current?.send({
        type: 'player:attack',
        targetClientId,
        damage: scaledDamage,
      });
    },
    [consumeEquippedWeaponDurability, showToast]
  );

  const handlePlayerDamaged = useCallback(
    (rawDamage: number, sourceName: string) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      const eng = engineRef.current;
      if (!ch || !wd || wd.mapType === 'lobby') return;

      const isLavaOrFire =
        sourceName === 'Molten Lava' ||
        sourceName === 'Burning Tree Fire' ||
        sourceName === 'Fire';
      const isDrowning = sourceName === 'Drowning';

      const isStarvationPre = sourceName.startsWith('Starvation');
      if (!isLavaOrFire && !isDrowning && !isStarvationPre) {
        if (wd.mode !== 'survival') return;
        if (eng?.isDashInvulnerable()) {
          gameAudio.playCableConnect();
          showToast(`⚡ Flux Dash Dodged ${sourceName}!`, 'info');
          return;
        }
        if (eng) {
          const pos = eng.getPlayerPosition();
          if (activeDimensionRef.current === 'overworld') {
            if (Math.hypot(pos.x, pos.z) <= SPAWN_TOWN_RADIUS + 2) {
              return; // Starter Town Safe Zone invulnerability against all mobs
            }
            const inTown = findTownAtCoord(wd.seed, pos.x, pos.z, wd.mapType);
            if (inTown && inTown.nonPvp && !inTown.isHardVillage) {
              return; // Non-PvP Safe Zone invulnerability inside Spawn Town & Peaceful Villages
            }
          }
          if (isInsideAnyClaim(wd.claims, pos.x, pos.z)) {
            return; // Active Mob Ward & Claim Sanctuary invulnerability inside Claimed Build Zones
          }
          const torches = extractTorchPositions(wd.voxelDeltas || {});
          if (isProtectedByTorch(torches, pos.x, pos.z, pos.y)) {
            return; // Torch-lit Safe Zone invulnerability against hostile mobs
          }
        }
      }

      const curEquipped = getEquippedSlots(ch);
      const hasOffhandShield = curEquipped.offhand === 'shield';
      const isStarvation = sourceName.startsWith('Starvation');
      const canShieldBlock = hasOffhandShield && !isDrowning && !isStarvation;
      const isActiveShieldBlock = canShieldBlock && Boolean(eng?.isPlayerSneaking());
      let shieldBlockedPercent = 0;

      const threat = worldThreatRef.current;
      let finalDamage: number;
      if (isLavaOrFire) {
        // Scales from gentler 18% maxHP during Safe Opening (Days 1-2) up to 42% maxHP in Tier V Endgame
        const lavaPct = Math.max(0.16, Math.min(0.42, 0.3 * threat.hazardDamageMult));
        finalDamage = Math.max(14, Math.round(ch.maxHealth * lavaPct));
        if (canShieldBlock) {
          shieldBlockedPercent = isActiveShieldBlock ? 50 : 25;
          finalDamage = Math.max(6, Math.round(finalDamage * (1 - shieldBlockedPercent / 100)));
        }
      } else if (isDrowning) {
        // Scales from gentler 6% maxHP during Safe Opening up to 16% maxHP in Tier V Endgame
        const drownPct = Math.max(0.06, Math.min(0.16, 0.1 * threat.hazardDamageMult));
        finalDamage = Math.max(6, Math.round(ch.maxHealth * drownPct));
      } else {
        const derived = computeDerivedRpgStats(ch, activeBuffsRef.current);
        const armor = getArmorMeta(ch.armorTier);
        const totalReduction = Math.min(0.82, armor.defense + derived.extraDamageReduction);
        let reduced = rawDamage * (1 - totalReduction);
        if (
          sourceName === 'Creeper Explosion' &&
          hasActiveJob(ch, 'hunter') &&
          getJobLevel(ch, 'hunter') >= 2
        ) {
          reduced *= 0.7;
        }
        if (canShieldBlock) {
          // Viable Offhand Shield blocking: 70% mitigation when crouching (active block stance), 40% passive parry
          shieldBlockedPercent = isActiveShieldBlock ? 70 : 40;
          reduced *= 1 - shieldBlockedPercent / 100;
        }
        finalDamage = Math.max(1, Math.round(reduced));
      }

      if (canShieldBlock) {
        eng?.triggerShieldBlockAnim();
        gameAudio.playBlockPlace();
      } else {
        gameAudio.playWeaponHit();
      }
      setPlayerHurtFlash(true);
      if (hurtFlashTimerRef.current) window.clearTimeout(hurtFlashTimerRef.current);
      hurtFlashTimerRef.current = window.setTimeout(() => setPlayerHurtFlash(false), 360);

      // Decrease durability on equipped non-powered armor pieces & offhand shield.
      // FE-powered armor (Flux-Infused, MekaSuit, Awakened Draconic) has no durability and never breaks!
      const armorSlotsToDamage: ('helmet' | 'chestplate' | 'leggings' | 'boots' | 'offhand')[] = [
        'helmet',
        'chestplate',
        'leggings',
        'boots',
        ...(canShieldBlock ? (['offhand'] as const) : []),
      ];
      const unbreakingLvl =
        Math.max(ch.toolEnchants?.unbreaking || 0, ch.armorEnchants?.unbreaking || 0);
      const durabilityWear = Math.max(1, Math.round(rawDamage / (3 + unbreakingLvl)));
      const brokenArmorNames: string[] = [];

      const applyArmorWear = (prev: CharacterProfile) => {
        const nextSlots = { ...getEquippedSlots(prev), armor: null };
        const nextDurability = { ...(prev.gearDurability || {}) };
        for (const slotKey of armorSlotsToDamage) {
          const itemId = nextSlots[slotKey];
          if (!itemId) continue;
          const durStatus = getGearDurabilityStatus(prev, itemId);
          if (!durStatus.hasDurability || durStatus.poweredByFe) continue;
          const slotWear =
            slotKey === 'offhand'
              ? Math.max(1, Math.round(rawDamage / (2 + unbreakingLvl)))
              : durabilityWear;
          const nextDur = durStatus.current - slotWear;
          if (nextDur <= 0) {
            nextSlots[slotKey] = null;
            delete nextDurability[itemId];
            const itemName = ITEMS[itemId]?.name || itemId;
            if (!brokenArmorNames.includes(itemName)) {
              brokenArmorNames.push(itemName);
            }
          } else {
            nextDurability[itemId] = nextDur;
          }
        }
        return { nextSlots, nextDurability };
      };

      // Draconic Evolution Armor Energy Shield Interception (absorbs damage before HP & raises Entropy)
      const dracShieldProfile = computeDraconicArmorShieldProfile(ch.equippedSlots);
      if (dracShieldProfile.maxShield > 0 && !isStarvation) {
        const curShield = ch.draconicShieldPoints ?? dracShieldProfile.maxShield;
        if (curShield > 0) {
          const absorbed = Math.min(curShield, finalDamage);
          finalDamage = Math.max(0, finalDamage - absorbed);
          const nextShield = Math.max(0, curShield - absorbed);
          const nextEntropy = Math.min(100, (ch.draconicShieldEntropy ?? 0) + 12);
          if (finalDamage <= 0) {
            mutateCharacter((prev) => ({
              ...prev,
              draconicShieldPoints: nextShield,
              draconicShieldEntropy: nextEntropy,
            }));
            return;
          }
          mutateCharacter((prev) => ({
            ...prev,
            draconicShieldPoints: nextShield,
            draconicShieldEntropy: nextEntropy,
          }));
        }
      }

      const nextHp = ch.health - finalDamage;
      if (nextHp <= 0) {
        const deathPos = eng ? eng.getPlayerPosition() : { x: 0.5, y: 4, z: 0.5 };
        const baseSpawn = personalSpawnRef.current;
        const skyOwnClaim =
          wd.mapType === 'skyblock' || wd.mapType === 'oneblock'
            ? wd.claims.find((c) => c.ownerId === ch.uid)
            : null;
        const rx = baseSpawn
          ? baseSpawn.x
          : skyOwnClaim
            ? skyOwnClaim.minX + (skyOwnClaim.sizeX || 24) / 2 - 0.5
            : wd.mapType === 'skyblock' || wd.mapType === 'oneblock'
              ? wd.spawnX
              : STARTER_TOWN_SPAWN.x;
        const rz = baseSpawn
          ? baseSpawn.z
          : skyOwnClaim
            ? skyOwnClaim.minZ + (skyOwnClaim.sizeZ || 24) / 2 - 0.5
            : wd.mapType === 'skyblock' || wd.mapType === 'oneblock'
              ? wd.spawnZ
              : STARTER_TOWN_SPAWN.z;
        const ry =
          wd.mapType === 'skyblock'
            ? baseSpawn
              ? Math.max(baseSpawn.y, 1.5)
              : 1.5
            : wd.mapType === 'oneblock'
              ? baseSpawn
                ? Math.max(baseSpawn.y, 2.3)
                : 2.3
              : getSurfaceHeight(wd.seed, Math.floor(rx), Math.floor(rz), wd.mapType) + 1.5;
        if (activeDimensionRef.current !== 'overworld') {
          setActiveDimension('overworld');
          activeDimensionRef.current = 'overworld';
          engineRef.current?.setDimension('overworld');
        }
        engineRef.current?.teleportTo(rx, ry, rz);
        setPlayerHazard({
          inWater: false,
          headInWater: false,
          inLava: false,
          headInLava: false,
          onFire: false,
          oxygen: 100,
        });
        mutateCharacter((prev) => {
          const { nextSlots, nextDurability } = applyArmorWear(prev);
          // Death Gravestone: snapshot backpack resources into recoverable gravestone at death coords
          const graveItems: Partial<Record<ResourceItemId, number>> = {
            ...(prev.deathGravestone?.items || {}),
          };
          const remainingBag: Partial<Record<ResourceItemId, number>> = {};
          for (const [k, q] of Object.entries(prev.inventory || {})) {
            const id = k as ResourceItemId;
            const qty = q || 0;
            if (qty <= 0) continue;
            // Keep hotbar items on respawn; store extra backpack stacks in the Death Gravestone
            if (prev.hotbar.includes(id)) {
              remainingBag[id] = qty;
            } else {
              graveItems[id] = (graveItems[id] || 0) + qty;
            }
          }
          const hasGraveItems = Object.keys(graveItems).length > 0;
          return {
            ...prev,
            health: prev.maxHealth,
            hunger: prev.maxHunger ?? 100,
            activeDimension: 'overworld',
            equippedSlots: nextSlots,
            gearDurability: nextDurability,
            inventory: remainingBag,
            deathGravestone: hasGraveItems
              ? {
                  id: `grave_${Date.now().toString(36)}`,
                  x: deathPos.x,
                  y: deathPos.y,
                  z: deathPos.z,
                  dimensionId: activeDimensionRef.current,
                  diedAtMs: Date.now(),
                  items: graveItems,
                }
              : prev.deathGravestone ?? null,
          };
        });
        showToast(
          isLavaOrFire
            ? `Incinerated by ${sourceName}! Respawned at Starter Town — check your Gravestone to recover backpack loot.`
            : isDrowning
              ? `Ran out of breath underwater! Respawned at Starter Town.`
              : `Slain by ${sourceName}! Respawned at Starter Town — Gravestone placed for backpack items.`,
          'error'
        );
      } else {
        mutateCharacter((prev) => {
          const { nextSlots, nextDurability } = applyArmorWear(prev);
          return {
            ...prev,
            health: nextHp,
            equippedSlots: nextSlots,
            gearDurability: nextDurability,
          };
        });
        if (brokenArmorNames.length > 0) {
          showToast(`Your ${brokenArmorNames.join(', ')} broke from damage!`, 'error');
        } else if (isLavaOrFire) {
          showToast(
            `${sourceName}: Caught on fire! -3 Hearts (jump into water to extinguish)`,
            'error'
          );
        } else if (isActiveShieldBlock || (canShieldBlock && sourceName === 'Creeper Explosion')) {
          showToast(
            `Offhand Shield blocked ${shieldBlockedPercent}% of ${sourceName}!`,
            'info'
          );
        }
      }
    },
    [mutateCharacter, showToast]
  );

  const persistPersonalSpawn = useCallback((nextSpawn: PersonalSpawnPoint | null) => {
    personalSpawnRef.current = nextSpawn;
    setPersonalSpawn(nextSpawn);
    const ch = characterRef.current;
    const wd = worldRef.current;
    if (ch && wd) {
      saveLocalWorldPlayerState(ch.uid, wd.id, extractWorldPlayerState(ch, nextSpawn));
      setActiveWorld((prev) =>
        prev
          ? {
              ...prev,
              playerStates: {
                ...(prev.playerStates || {}),
                [ch.uid]: extractWorldPlayerState(ch, nextSpawn),
              },
            }
          : prev
      );
      worldDirtyRef.current = true;
    }
  }, []);

  // Unrestricted Factory Waypoint: Set anywhere in the FTB Factory Sandbox!
  const handleSetPersonalSpawnHere = useCallback(() => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    const eng = engineRef.current;
    if (!wd || !ch || !eng) return;

    const pos = eng.getPlayerPosition();
    const bx = Math.floor(pos.x);
    const bz = Math.floor(pos.z);
    const floorY = Math.max(
      getSurfaceHeight(wd.seed, bx, bz, wd.mapType) + 1,
      Math.floor(pos.y)
    );
    const claim = findClaimAt(wd.claims, pos.x, pos.z);

    const nextSpawn: PersonalSpawnPoint = {
      x: bx + 0.5,
      y: floorY,
      z: bz + 0.5,
      claimId: claim?.id || 'factory_waypoint',
      claimLabel: claim?.label || 'Foundry Waypoint',
    };
    persistPersonalSpawn(nextSpawn);
    gameAudio.playClaimCreated();
    showToast(`Factory Waypoint set at (${bx}, ${floorY}, ${bz})!`, 'info');
  }, [persistPersonalSpawn, showToast]);

  const handleSetPersonalSpawnInClaim = useCallback(
    (claimId: string) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      const eng = engineRef.current;
      if (!wd || !ch || !eng) return;

      const claim = wd.claims.find((c) => c.id === claimId);
      if (!claim) return;

      const pos = eng.getPlayerPosition();
      let bx: number;
      let bz: number;
      let floorY: number;

      if (isInsideClaim12x12(claim, pos.x, pos.z)) {
        bx = Math.floor(pos.x);
        bz = Math.floor(pos.z);
        floorY = Math.max(
          getSurfaceHeight(wd.seed, bx, bz, wd.mapType) + 1,
          Math.floor(pos.y)
        );
      } else {
        const offsetX = claim.beaconX + 1 < claim.minX + CLAIM_SIZE ? claim.beaconX + 1 : claim.beaconX - 1;
        bx = Math.max(claim.minX, Math.min(claim.minX + CLAIM_SIZE - 1, offsetX));
        bz = Math.max(claim.minZ, Math.min(claim.minZ + CLAIM_SIZE - 1, claim.beaconZ));
        floorY =
          wd.mapType === 'skyblock' || wd.mapType === 'oneblock'
            ? 2
            : getSurfaceHeight(wd.seed, bx, bz, wd.mapType) + 1;
      }

      const nextSpawn: PersonalSpawnPoint = {
        x: bx + 0.5,
        y: floorY,
        z: bz + 0.5,
        claimId: claim.id,
        claimLabel: claim.label,
      };
      persistPersonalSpawn(nextSpawn);
      gameAudio.playClaimCreated();
      showToast(`Factory Waypoint set inside "${claim.label}" (${bx}, ${bz}).`, 'info');
    },
    [persistPersonalSpawn, showToast]
  );

  const handleClearPersonalSpawn = useCallback(() => {
    persistPersonalSpawn(null);
    showToast('Factory Waypoint cleared.', 'info');
  }, [persistPersonalSpawn, showToast]);

  const handleReturnToBaseSpawn = useCallback(() => {
    const wd = worldRef.current;
    const baseSpawn = personalSpawnRef.current;
    if (!wd || !baseSpawn) {
      showToast('No Factory Waypoint set yet. Click "Set Waypoint" on the HUD first.', 'error');
      return;
    }
    const safeY =
      wd.mapType === 'skyblock'
        ? Math.max(baseSpawn.y, 1.5)
        : wd.mapType === 'oneblock'
          ? Math.max(baseSpawn.y, 2.3)
          : Math.max(
              baseSpawn.y,
              getSurfaceHeight(wd.seed, Math.floor(baseSpawn.x), Math.floor(baseSpawn.z), wd.mapType) +
                1.2
            );
    engineRef.current?.teleportTo(baseSpawn.x, safeY, baseSpawn.z);
    gameAudio.playClaimCreated();
    showToast(`Teleported to Factory Waypoint (${Math.floor(baseSpawn.x)}, ${Math.floor(baseSpawn.z)}).`, 'info');
  }, [showToast]);

  const handleReturnToTown = useCallback(() => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd) return;
    if (wd.mapType === 'skyblock') {
      const ownClaim = ch ? wd.claims.find((c) => c.ownerId === ch.uid) : null;
      const sx = ownClaim ? ownClaim.minX + (ownClaim.sizeX || 24) / 2 - 0.5 : wd.spawnX;
      const sz = ownClaim ? ownClaim.minZ + (ownClaim.sizeZ || 24) / 2 - 0.5 : wd.spawnZ;
      engineRef.current?.teleportTo(sx, 1.5, sz);
      gameAudio.playClaimCreated();
      showToast('Teleported back to your protected Skyblock Island!', 'info');
      return;
    }
    if (wd.mapType === 'oneblock') {
      engineRef.current?.teleportTo(0.5, 2.3, 0.5);
      gameAudio.playClaimCreated();
      showToast('Teleported back to your OneBlock Origin Block!', 'info');
      return;
    }
    if (activeDimensionRef.current !== 'overworld') {
      setActiveDimension('overworld');
      activeDimensionRef.current = 'overworld';
      engineRef.current?.setDimension('overworld');
      mutateCharacter((prev) => ({ ...prev, activeDimension: 'overworld' }));
    }
    const safeY =
      getSurfaceHeight(
        wd.seed,
        Math.floor(STARTER_TOWN_SPAWN.x),
        Math.floor(STARTER_TOWN_SPAWN.z),
        wd.mapType
      ) + 1.5;
    engineRef.current?.teleportTo(STARTER_TOWN_SPAWN.x, safeY, STARTER_TOWN_SPAWN.z);
    gameAudio.playClaimCreated();
    showToast('Teleported to Orenvale Haven — Spawn Town Safe Zone (Non-PvP · Resource Coin Shop).', 'info');
  }, [mutateCharacter, showToast]);

  const handleCycleMiningGadgetMode = useCallback(() => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const canUse3x3 = wd.mode === 'peaceful' || getPickaxeMeta(ch.pickaxeTier).supports3x3Bore;
    if (!canUse3x3) {
      gameAudio.playClaimLocked();
      showToast(
        'Craft or equip Mining Gadget MK-III (Tier 4) to unlock the 3×3 Tunnel Bore Laser!',
        'error'
      );
      mutateCharacter((prev) => ({ ...prev, miningGadgetMode: 'single_1x1' }));
      return;
    }
    const nextMode: MiningGadgetMode =
      ch.miningGadgetMode === 'bore_3x3' ? 'single_1x1' : 'bore_3x3';
    mutateCharacter((prev) => ({ ...prev, miningGadgetMode: nextMode }));
    showToast(
      nextMode === 'bore_3x3'
        ? 'Mining Gadget switched to 3×3 Tunnel Bore Laser Mode!'
        : 'Mining Gadget switched to 1×1 Precision Laser Mode.',
      'info'
    );
  }, [mutateCharacter, showToast]);

  const handleCycleBuildingGadgetMode = useCallback(() => {
    const ch = characterRef.current;
    if (!ch) return;
    const curr = ch.buildingGadgetMode || 'single';
    const nextIdx = (BUILDING_MODES_ORDER.indexOf(curr) + 1) % BUILDING_MODES_ORDER.length;
    const nextMode = BUILDING_MODES_ORDER[nextIdx];
    const labelMap: Record<BuildingGadgetMode, string> = {
      single: 'Single Block (1×1)',
      floor_3x3: '3×3 Horizontal Floor Pad',
      wall_3x3: '3×3 Vertical Wall',
      line_5: '5-Block Line',
      stairs_4: '4-Step Staircase',
      arch_bridge: '5-Block Arch Bridge',
      watchtower_shell: '3×3×4 Watchtower Shell',
      cottage_hut: '5×4×5 Frontier Cabin Shell',
    };
    mutateCharacter((prev) => ({ ...prev, buildingGadgetMode: nextMode }));
    showToast(`Building Gadget Mode: ${labelMap[nextMode]}`, 'info');
  }, [mutateCharacter, showToast]);

  const handleActiveChunksChanged = useCallback((keys: string[]) => {
    setActiveChunkKeys(keys);
    const wd = worldRef.current;
    if (!wd) return;
    const prevList = wd.exploredChunks || [];
    const existingSet = new Set(prevList);
    let hasNew = false;
    for (let i = 0; i < keys.length; i++) {
      if (!existingSet.has(keys[i])) {
        existingSet.add(keys[i]);
        hasNew = true;
      }
    }
    if (!hasNew) return;
    const merged = Array.from(existingSet).slice(-256);
    setActiveWorld((prev) => (prev ? { ...prev, exploredChunks: merged } : prev));
    worldDirtyRef.current = true;
  }, []);

  // --- Physical 3D Worker Expedition Callbacks (Leave Claim -> Plant/Mine/Hunt/Town Sell -> Haul Back to Base) ---
  const handleWorkerCropAction = useCallback(
    (
      _workerId: string,
      action: 'break_grass' | 'plant' | 'harvest',
      coords: {
        x: number;
        y: number;
        z: number;
        cropKind: 'wheat_crop' | 'carrot_crop' | 'potato_crop';
      }
    ) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return;
      const { x, y, z, cropKind } = coords;
      if (!isWithinWorldBounds(x, y, z)) return;
      const nowMs = Date.now();

      const isSkyblock = wd.mapType === 'skyblock' || wd.mapType === 'oneblock';

      if (action === 'break_grass') {
        if (!isSkyblock && getTownProtectionError(wd.seed, x, z, 'break blocks', wd.mapType)) return;
        const claimHere = findClaimAt(wd.claims, x, z);
        if (
          claimHere &&
          !hasClaimPermission(
            claimHere,
            { uid: ch.uid, displayName: ch.characterName },
            'build'
          )
        ) {
          return;
        }
        const k = voxelKey(x, y, z);
        const existing = wd.voxelDeltas[k];
        if (existing?.ownerId && existing.ownerId !== ch.uid) return;
        const clearDelta: WorldVoxelDelta = {
          x,
          y,
          z,
          kind: 'air',
          dimensionId: 'overworld',
        };
        const nextStorage = { ...wd.storageInventory };
        nextStorage.wheat_seeds = (nextStorage.wheat_seeds || 0) + 2;
        if (Math.random() < 0.45) {
          nextStorage.mystic_herb = (nextStorage.mystic_herb || 0) + 1;
        }
        setActiveWorld((prev) =>
          prev
            ? {
                ...prev,
                voxelDeltas: {
                  ...prev.voxelDeltas,
                  [k]: clearDelta,
                },
                storageInventory: nextStorage,
              }
            : prev
        );
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'voxel:batch', deltas: [clearDelta] });
          mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
        }
        return;
      }

      if (action === 'plant') {
        if (isSkyblock) {
          // In Skyblock, farmers have no separate worker protection and build directly inside the player's claim
          const claimHere = findClaimAt(wd.claims, x, z);
          if (
            claimHere &&
            !hasClaimPermission(
              claimHere,
              { uid: ch.uid, displayName: ch.characterName },
              'build'
            )
          ) {
            return;
          }
        } else if (
          getWorkerCropProtectionError(
            x,
            y,
            z,
            wd.voxelDeltas,
            {
              uid: ch.uid,
              displayName: ch.characterName,
            },
            wd.claims
          )
        ) {
          return;
        }
        const farmDelta: WorldVoxelDelta = {
          x,
          y: y - 1,
          z,
          kind: 'farmland',
          ownerId: ch.uid,
          ownerName: ch.characterName,
          workerPlanted: !isSkyblock,
          dimensionId: 'overworld',
        };
        const cropDelta: WorldVoxelDelta = {
          x,
          y,
          z,
          kind: cropKind,
          stage: 0,
          plantedAtMs: nowMs,
          ownerId: ch.uid,
          ownerName: ch.characterName,
          workerPlanted: !isSkyblock,
          dimensionId: 'overworld',
        };
        const batch = [farmDelta, cropDelta];
        const nextStorage = { ...wd.storageInventory };
        let storageChanged = false;
        if ((nextStorage.wheat_seeds || 0) > 0) {
          nextStorage.wheat_seeds = Math.max(0, (nextStorage.wheat_seeds || 1) - 1);
          if (nextStorage.wheat_seeds === 0) delete nextStorage.wheat_seeds;
          storageChanged = true;
        }
        setActiveWorld((prev) =>
          prev
            ? {
                ...prev,
                voxelDeltas: {
                  ...prev.voxelDeltas,
                  [voxelKey(x, y - 1, z)]: farmDelta,
                  [voxelKey(x, y, z)]: cropDelta,
                },
                storageInventory: storageChanged ? nextStorage : prev.storageInventory,
              }
            : prev
        );
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'voxel:batch', deltas: batch });
          if (storageChanged) {
            mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
          }
        }
      } else if (action === 'harvest') {
        const k = voxelKey(x, y, z);
        const existing = wd.voxelDeltas[k];
        if (!existing || (existing.stage ?? 0) < 3) return;
        // Replant at stage 0 with fresh growth timer so crops take real time to regrow!
        const replanted: WorldVoxelDelta = {
          ...existing,
          stage: 0,
          plantedAtMs: nowMs,
          ownerId: existing.ownerId || ch.uid,
          ownerName: existing.ownerName || ch.characterName,
          workerPlanted: isSkyblock ? false : (existing.workerPlanted ?? true),
        };
        setActiveWorld((prev) =>
          prev
            ? {
                ...prev,
                voxelDeltas: { ...prev.voxelDeltas, [k]: replanted },
              }
            : prev
        );
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'voxel:batch', deltas: [replanted] });
        }
      }
    },
    []
  );

  const handleWorkerHarvestWorldBlock = useCallback(
    (
      _workerId: string,
      x: number,
      y: number,
      z: number,
      harvestedKind: TerrainBlockKind,
      replaceWithKind: TerrainBlockKind
    ) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return;
      if (!isWithinWorldBounds(x, y, z) || y <= 0) return;

      const isSkyblock = wd.mapType === 'skyblock' || wd.mapType === 'oneblock';
      if (!isSkyblock && getTownProtectionError(wd.seed, x, z, 'break blocks', wd.mapType)) return;
      const claimHere = findClaimAt(wd.claims, x, z);
      if (claimHere) {
        if (!isSkyblock) return;
        if (
          !hasClaimPermission(
            claimHere,
            { uid: ch.uid, displayName: ch.characterName },
            'build'
          )
        ) {
          return;
        }
      }

      const k = voxelKey(x, y, z);
      const existing = wd.voxelDeltas[k];
      if (existing?.ownerId) return; // Never break player-placed structures

      // When a Lumberjack or bankrupt Carpenter chops a wood_log at ground level, plant an oak_sapling so forests regrow!
      let replacementKind: TerrainBlockKind = replaceWithKind;
      if (harvestedKind === 'wood_log' && replacementKind === 'air') {
        const belowDelta = wd.voxelDeltas[voxelKey(x, y - 1, z)];
        const surfaceY = getSurfaceHeight(wd.seed, x, z, wd.mapType);
        const isGroundStump =
          (belowDelta && (belowDelta.kind === 'grass' || belowDelta.kind === 'dirt')) ||
          y === surfaceY + 1;
        if (isGroundStump) {
          replacementKind = 'oak_sapling';
        }
      }

      const delta: WorldVoxelDelta = {
        x,
        y,
        z,
        kind: replacementKind,
        dimensionId: 'overworld',
      };

      setActiveWorld((prev) =>
        prev
          ? {
              ...prev,
              voxelDeltas: {
                ...prev.voxelDeltas,
                [k]: delta,
              },
            }
          : prev
      );
      worldDirtyRef.current = true;
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'voxel:batch', deltas: [delta] });
      }
    },
    []
  );

  const handleWorkerDeliveredHaul = useCallback(
    (
      workerId: string,
      task: WorkerTask,
      harvestedCropKind?: 'wheat_crop' | 'carrot_crop' | 'potato_crop',
      extra?: {
        huntedAnimalKind?: PassiveAnimalKind;
        courierTownRun?: boolean;
        harvestedWorldBlockKind?: TerrainBlockKind;
        foragedBankruptInput?: boolean;
      }
    ) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return;
      const workers = ch.hiredWorkers || [];
      const wIdx = workers.findIndex((w) => w.id === workerId);
      if (wIdx < 0) return;
      const w = workers[wIdx];
      const nowMs = Date.now();
      if (!w.active || (w.foragingUntilMs && w.foragingUntilMs > nowMs)) return;

      const nextStorage = { ...wd.storageInventory };
      let storageChanged = false;
      const engBonus = hasActiveJob(ch, 'crafter') ? 1 : 0;
      const farmBonus = hasActiveJob(ch, 'farmer') ? 1 : 0;
      const lumberBonus = hasActiveJob(ch, 'woodcutter') ? 1 : 0;
      const minerBonus = hasActiveJob(ch, 'miner') ? 1 : 0;

      // Active Cooked Meal Productivity Boost check
      let nextBoostCycles = w.mealBoostCycles ?? 0;
      let mealYieldBonus = 0;
      if (nextBoostCycles > 0) {
        const chance = w.mealBoostChance ?? 0.5;
        if (Math.random() < chance) {
          mealYieldBonus = 1;
        }
        nextBoostCycles = Math.max(0, nextBoostCycles - 1);
      }

      const haulItems: Partial<Record<ResourceItemId, number>> = {};
      const addHaul = (itemId: ResourceItemId, qty: number) => {
        if (qty > 0) {
          haulItems[itemId] = (haulItems[itemId] || 0) + qty;
        }
      };

      let gatheredThisTrip = 0;
      if (task === 'food') {
        // Crop & Seed Harvester delivers RAW crops + seeds (foraged from tall grass & crop plots)
        if (harvestedCropKind === 'potato_crop') {
          const potQty = 2 + farmBonus + engBonus + mealYieldBonus;
          addHaul('potato', potQty);
          addHaul('wheat_seeds', 1);
          gatheredThisTrip = potQty + 1;
        } else if (harvestedCropKind === 'carrot_crop') {
          const carQty = 2 + farmBonus + engBonus + mealYieldBonus;
          addHaul('carrot', carQty);
          addHaul('wheat_seeds', 1);
          gatheredThisTrip = carQty + 1;
        } else {
          const wheatQty = 2 + farmBonus + engBonus + mealYieldBonus;
          const seedQty = Math.random() < 0.7 ? 2 : 1;
          addHaul('wheat', wheatQty);
          addHaul('wheat_seeds', seedQty);
          gatheredThisTrip = wheatQty + seedQty;
        }
      } else if (task === 'wood') {
        const logQty = 2 + lumberBonus + engBonus + mealYieldBonus;
        const fwQty = 1;
        addHaul('wood_log', logQty);
        addHaul('firewood_bundle', fwQty);
        if (Math.random() < 0.45) addHaul('oak_sapling', 1);
        gatheredThisTrip = logQty + fwQty;
      } else if (task === 'stone') {
        const cobbleQty = 2 + minerBonus + engBonus + mealYieldBonus;
        const stoneQty = 1;
        addHaul('cobblestone', cobbleQty);
        addHaul('stone', stoneQty);
        gatheredThisTrip = cobbleQty + stoneQty;
      } else if (task === 'iron') {
        const ironQty = 1 + minerBonus + engBonus + mealYieldBonus;
        const coalQty = 1;
        addHaul('iron_ore', ironQty);
        addHaul('coal', coalQty);
        if (extra?.harvestedWorldBlockKind === 'copper_ore') {
          addHaul('copper_ore', 1);
          gatheredThisTrip += 1;
        }
        gatheredThisTrip += ironQty + coalQty;
      } else if (task === 'engineer') {
        const copperQty = 1 + engBonus + mealYieldBonus;
        const redstoneQty = 1;
        const goldQty = Math.random() < 0.5 ? 1 : 0;
        const cableQty = Math.random() < 0.5 ? 1 : 0;
        addHaul('copper_ore', copperQty);
        addHaul('redstone', redstoneQty);
        if (goldQty > 0) addHaul('gold_ore', goldQty);
        if (cableQty > 0) addHaul('power_cable', cableQty);
        gatheredThisTrip = copperQty + redstoneQty + goldQty + cableQty;
      } else if (task === 'rare') {
        const crystalQty = 1 + minerBonus + engBonus + mealYieldBonus;
        const lapisQty = 1;
        const obsidianQty = Math.random() < 0.5 ? 1 : 0;
        const diamondQty =
          extra?.harvestedWorldBlockKind === 'diamond_ore' || Math.random() < 0.45 ? 1 : 0;
        addHaul('crystal_ore', crystalQty);
        addHaul('lapis_lazuli', lapisQty);
        if (obsidianQty > 0) addHaul('obsidian', obsidianQty);
        if (diamondQty > 0) addHaul('diamond', diamondQty);
        gatheredThisTrip = crystalQty + lapisQty + obsidianQty + diamondQty;
      } else if (task === 'carpenter') {
        // Consumes 1 stored Wood Log when available; if Base Storage was bankrupt, Carpenter chopped a real tree in the world!
        if ((nextStorage.wood_log || 0) > 0) {
          nextStorage.wood_log = Math.max(0, (nextStorage.wood_log || 1) - 1);
          if (nextStorage.wood_log === 0) delete nextStorage.wood_log;
          storageChanged = true;
        } else if (extra?.foragedBankruptInput) {
          addHaul('wood_log', 1);
        }
        const plankQty = 4 + lumberBonus + engBonus + mealYieldBonus;
        addHaul('wood_planks', plankQty);
        addHaul('firewood_bundle', 1);
        addHaul('sawdust', 1);
        gatheredThisTrip = plankQty + 2;
      } else if (task === 'hunter') {
        // Rancher & Hunter physically hunts and slays passive mobs in the 3D world and returns their authentic drops!
        const preyKind = extra?.huntedAnimalKind;
        const meatBonus = farmBonus + mealYieldBonus;
        if (preyKind === 'cow') {
          const beefQty = 2 + meatBonus;
          const leatherQty = 1 + (Math.random() < 0.65 ? 1 : 0);
          addHaul('raw_beef', beefQty);
          addHaul('leather', leatherQty);
          addHaul('bone', 1);
          gatheredThisTrip = beefQty + leatherQty + 1;
        } else if (preyKind === 'pig') {
          const porkQty = 2 + meatBonus;
          addHaul('raw_pork', porkQty);
          addHaul('bone', 1);
          addHaul('leather', 1);
          gatheredThisTrip = porkQty + 2;
        } else if (preyKind === 'sheep') {
          const muttonQty = 2 + meatBonus;
          const woolQty = 1 + (Math.random() < 0.65 ? 1 : 0);
          addHaul('raw_mutton', muttonQty);
          addHaul('wool', woolQty);
          addHaul('raw_beef', 1);
          gatheredThisTrip = muttonQty + woolQty + 1;
        } else if (preyKind === 'chicken') {
          const chickQty = 2 + meatBonus;
          addHaul('raw_chicken', chickQty);
          addHaul('feather', 2);
          addHaul('egg', 1);
          addHaul('raw_pork', 1);
          gatheredThisTrip = chickQty + 4;
        } else {
          const beefQty = 1 + meatBonus;
          const stringQty = Math.random() < 0.5 ? 1 : 0;
          const boneQty = Math.random() < 0.5 ? 1 : 0;
          addHaul('raw_beef', beefQty);
          addHaul('raw_pork', 1);
          addHaul('leather', 1);
          if (stringQty > 0) addHaul('string', stringQty);
          if (boneQty > 0) addHaul('bone', boneQty);
          gatheredThisTrip = beefQty + 2 + stringQty + boneQty;
        }
      } else if (task === 'smelter') {
        let ironIngotQty = 1 + minerBonus + engBonus + mealYieldBonus;
        // Consume stored Crushed/Raw Ore when available; if bankrupt, Foundry Smith mined real ore from the world!
        if ((nextStorage.crushed_iron || 0) > 0) {
          nextStorage.crushed_iron = Math.max(0, (nextStorage.crushed_iron || 1) - 1);
          if (nextStorage.crushed_iron === 0) delete nextStorage.crushed_iron;
          storageChanged = true;
          ironIngotQty += 1;
        } else if ((nextStorage.iron_ore || 0) > 0) {
          nextStorage.iron_ore = Math.max(0, (nextStorage.iron_ore || 1) - 1);
          if (nextStorage.iron_ore === 0) delete nextStorage.iron_ore;
          storageChanged = true;
          ironIngotQty += 1;
        } else if (extra?.foragedBankruptInput) {
          addHaul('coal', 1);
        }
        if ((nextStorage.copper_ore || 0) > 0) {
          nextStorage.copper_ore = Math.max(0, (nextStorage.copper_ore || 1) - 1);
          if (nextStorage.copper_ore === 0) delete nextStorage.copper_ore;
          storageChanged = true;
        }
        const steelQty = Math.random() < 0.45 ? 1 : 0;
        addHaul('iron_ingot', ironIngotQty);
        addHaul('copper_ingot', 1);
        if (steelQty > 0) addHaul('steel_plate', steelQty);
        gatheredThisTrip = ironIngotQty + 1 + steelQty;
      } else if (task === 'alchemist') {
        const herbQty = 2 + farmBonus + engBonus + mealYieldBonus;
        const essQty = Math.random() < 0.5 ? 1 : 0;
        addHaul('mystic_herb', herbQty);
        addHaul('mana_crystal', 1);
        if (essQty > 0) addHaul('mystical_essence', essQty);
        if (harvestedCropKind === 'potato_crop') {
          addHaul('potato', 1);
          addHaul('wheat_seeds', 1);
        } else if (harvestedCropKind === 'carrot_crop') {
          addHaul('carrot', 1);
          addHaul('wheat_seeds', 1);
        } else if (harvestedCropKind === 'wheat_crop') {
          addHaul('wheat', 1);
          addHaul('wheat_seeds', 1);
        }
        gatheredThisTrip = herbQty + 1 + essQty + (harvestedCropKind ? 2 : 0);
      } else if (task === 'arcanist') {
        let virexQty = 1 + engBonus + mealYieldBonus;
        if ((nextStorage.crystal_ore || 0) > 0) {
          nextStorage.crystal_ore = Math.max(0, (nextStorage.crystal_ore || 1) - 1);
          if (nextStorage.crystal_ore === 0) delete nextStorage.crystal_ore;
          storageChanged = true;
          virexQty += 1;
        }
        const goldIngotQty = Math.random() < 0.5 ? 1 : 0;
        const mobEssQty = Math.random() < 0.5 ? 1 : 0;
        addHaul('aether_crystal', virexQty);
        addHaul('arcane_rune', 1);
        if (goldIngotQty > 0) addHaul('gold_ingot', goldIngotQty);
        if (mobEssQty > 0) addHaul('monster_essence', mobEssQty);
        gatheredThisTrip = virexQty + 1 + goldIngotQty + mobEssQty;
      } else if (task === 'courier') {
        const fwQty = 2 + engBonus + mealYieldBonus;
        const pipeQty = Math.random() < 0.5 ? 1 : 0;
        addHaul('firewood_bundle', fwQty);
        addHaul('coal', 1);
        if (pipeQty > 0) addHaul('item_pipe', pipeQty);
        gatheredThisTrip = fwQty + 1 + pipeQty;
      }

      // Courier Automated Hopper Sweep, Boiler Fuel Top-Up & AE2 Town Auto-Sell Execution
      const courierSweptMachines = new Map<string, PlacedMachine>();
      let courierEarnedCoins = 0;
      let courierSoldTotalQty = 0;
      const courierSoldBreakdown: string[] = [];
      const nextTownSellOrders: Partial<Record<ResourceItemId, number>> = {
        ...(wd.ae2TownSellOrders || {}),
      };
      let townSellOrdersChanged = false;

      if (task === 'courier') {
        let sweptRemaining = 16;
        const identity = { uid: ch.uid, displayName: ch.characterName };
        for (const m of wd.machines) {
          if ((m.dimensionId || 'overworld') !== 'overworld') continue;
          const mClaim = findClaimAt(wd.claims, m.x, m.z);
          const hasPerm = mClaim
            ? hasClaimPermission(mClaim, identity, 'workerStorage')
            : isMachinePlacedByPlayer(m, ch.uid, wd.ownerId);
          if (!hasPerm) continue;

          let mChanged = false;
          const nextOut: Partial<Record<ResourceItemId, number>> = { ...(m.outputBuffer || {}) };
          for (const [itemId, qty] of Object.entries(nextOut)) {
            if (sweptRemaining <= 0) break;
            if (!qty || qty <= 0) continue;
            const rid = itemId as ResourceItemId;
            const take = Math.min(qty, sweptRemaining);
            nextStorage[rid] = (nextStorage[rid] || 0) + take;
            storageChanged = true;
            sweptRemaining -= take;
            gatheredThisTrip += take;
            const rem = qty - take;
            if (rem > 0) {
              nextOut[rid] = rem;
            } else {
              delete nextOut[rid];
            }
            mChanged = true;
          }

          let nextCoal = m.coalBuffer || 0;
          const normKind = normalizeMachineKind(m.kind);
          if (
            (normKind === 'firewood_boiler' || normKind === 'powah_reactor') &&
            nextCoal < 4 &&
            (nextStorage.firewood_bundle || 0) > 0
          ) {
            const addFuel = Math.min(2, 6 - nextCoal, nextStorage.firewood_bundle || 0);
            if (addFuel > 0) {
              nextCoal += addFuel;
              nextStorage.firewood_bundle = Math.max(0, (nextStorage.firewood_bundle || 0) - addFuel);
              if (nextStorage.firewood_bundle === 0) delete nextStorage.firewood_bundle;
              storageChanged = true;
              mChanged = true;
            }
          }

          if (mChanged) {
            courierSweptMachines.set(m.id, {
              ...m,
              outputBuffer: nextOut,
              coalBuffer: nextCoal,
            });
          }
        }

        // Execute AE2 Town Auto-Sell orders & surplus reserves when Courier returns from Town Market
        let sellCapacityRemaining = 48 + (engBonus + mealYieldBonus) * 16;
        const classMult = hasActiveJob(ch, 'crafter') ? 1.25 : 1.0;
        const townMult = 1.1; // +10% Safe Town Merchant Kiosk bonus
        const keepThresholds = wd.ae2AutoSellKeepThresholds || {};

        // 1. Explicit AE2 Town Sell Orders (ae2TownSellOrders)
        for (const [itemId, orderedQty] of Object.entries(nextTownSellOrders) as [
          ResourceItemId,
          number,
        ][]) {
          if (sellCapacityRemaining <= 0) break;
          if (!orderedQty || orderedQty <= 0) continue;
          const inVault = nextStorage[itemId] || 0;
          if (inVault <= 0) continue;
          const meta = ITEMS[itemId];
          if (!meta || (meta.sellPrice ?? 0) <= 0) continue;

          const take = Math.min(inVault, orderedQty, sellCapacityRemaining);
          if (take <= 0) continue;
          const unitPrice = Math.max(1, Math.round(meta.sellPrice * classMult * townMult));
          courierEarnedCoins += take * unitPrice;
          courierSoldTotalQty += take;
          sellCapacityRemaining -= take;
          courierSoldBreakdown.push(`${take}× ${meta.shortName}`);

          nextStorage[itemId] = Math.max(0, inVault - take);
          if (nextStorage[itemId] === 0) delete nextStorage[itemId];
          storageChanged = true;

          const remOrder = Math.max(0, orderedQty - take);
          if (remOrder > 0) {
            nextTownSellOrders[itemId] = remOrder;
          } else {
            delete nextTownSellOrders[itemId];
          }
          townSellOrdersChanged = true;
        }

        // 2. Continuous AE2 Keep Reserve / Surplus Auto-Sell (ae2AutoSellKeepThresholds)
        for (const [itemId, keepMin] of Object.entries(keepThresholds) as [
          ResourceItemId,
          number,
        ][]) {
          if (sellCapacityRemaining <= 0) break;
          if (typeof keepMin !== 'number' || keepMin < 0) continue;
          const inVault = nextStorage[itemId] || 0;
          const surplus = inVault - keepMin;
          if (surplus <= 0) continue;
          const meta = ITEMS[itemId];
          if (!meta || (meta.sellPrice ?? 0) <= 0) continue;

          const take = Math.min(surplus, sellCapacityRemaining);
          if (take <= 0) continue;
          const unitPrice = Math.max(1, Math.round(meta.sellPrice * classMult * townMult));
          courierEarnedCoins += take * unitPrice;
          courierSoldTotalQty += take;
          sellCapacityRemaining -= take;
          courierSoldBreakdown.push(`${take}× ${meta.shortName}`);

          nextStorage[itemId] = Math.max(0, inVault - take);
          if (nextStorage[itemId] === 0) delete nextStorage[itemId];
          storageChanged = true;
        }
      }

      // Route haul either into the worker's assigned claim machine (if still permitted) or into Base Vault Storage
      let updatedAssignedMachine: PlacedMachine | null = null;
      let clearAssignmentReason: string | null = null;

      if (w.assignedMachineId) {
        const targetMachine = wd.machines.find((m) => m.id === w.assignedMachineId);
        if (!targetMachine) {
          clearAssignmentReason = `${w.name}'s assigned machine was removed — returning hauls to Base Vault.`;
        } else {
          const targetClaim = findClaimAt(wd.claims, targetMachine.x, targetMachine.z);
          const identity = { uid: ch.uid, displayName: ch.characterName };
          const hasPerm = targetClaim
            ? hasClaimPermission(targetClaim, identity, 'workerStorage')
            : isMachinePlacedByPlayer(targetMachine, ch.uid, wd.ownerId);

          if (!hasPerm) {
            clearAssignmentReason = `${w.name} no longer has Trusted Worker Storage permission in "${targetClaim?.label || 'that claim'}" — returning hauls to Base Vault.`;
          } else {
            const normKind = normalizeMachineKind(targetMachine.kind);
            if (normKind === 'me_controller') {
              for (const [itemId, qty] of Object.entries(haulItems)) {
                if (qty && qty > 0) {
                  const rid = itemId as ResourceItemId;
                  nextStorage[rid] = (nextStorage[rid] || 0) + qty;
                  storageChanged = true;
                }
              }
            } else if (normKind === 'hopper' || normKind === 'item_pipe') {
              const nextContainer: Partial<Record<ResourceItemId, number>> = {
                ...(targetMachine.containerInventory || {}),
              };
              for (const [itemId, qty] of Object.entries(haulItems)) {
                if (qty && qty > 0) {
                  const rid = itemId as ResourceItemId;
                  nextContainer[rid] = (nextContainer[rid] || 0) + qty;
                }
              }
              updatedAssignedMachine = {
                ...targetMachine,
                containerInventory: nextContainer,
              };
            } else if (
              normKind === 'firewood_boiler' ||
              normKind === 'powah_reactor' ||
              normKind === 'crucible'
            ) {
              let nextFuel = targetMachine.coalBuffer || 0;
              const maxFuel = normKind === 'crucible' ? 16 : 500;
              const nextOut: Partial<Record<ResourceItemId, number>> = {
                ...(targetMachine.outputBuffer || {}),
              };
              for (const [itemId, qty] of Object.entries(haulItems)) {
                if (!qty || qty <= 0) continue;
                const rid = itemId as ResourceItemId;
                const isMatchingFuel =
                  normKind === 'crucible'
                    ? rid === 'cobblestone'
                    : rid === 'firewood_bundle' || rid === 'coal' || rid === 'blazegold_ingot';
                if (isMatchingFuel && nextFuel < maxFuel) {
                  const take = Math.min(qty, maxFuel - nextFuel);
                  nextFuel += take;
                  const leftover = qty - take;
                  if (leftover > 0) {
                    nextOut[rid] = (nextOut[rid] || 0) + leftover;
                  }
                } else {
                  nextOut[rid] = (nextOut[rid] || 0) + qty;
                }
              }
              updatedAssignedMachine = {
                ...targetMachine,
                coalBuffer: nextFuel,
                outputBuffer: nextOut,
              };
            } else {
              const nextOut: Partial<Record<ResourceItemId, number>> = {
                ...(targetMachine.outputBuffer || {}),
              };
              for (const [itemId, qty] of Object.entries(haulItems)) {
                if (qty && qty > 0) {
                  const rid = itemId as ResourceItemId;
                  nextOut[rid] = (nextOut[rid] || 0) + qty;
                }
              }
              updatedAssignedMachine = {
                ...targetMachine,
                outputBuffer: nextOut,
              };
            }
          }
        }
      }

      if (!w.assignedMachineId || clearAssignmentReason) {
        for (const [itemId, qty] of Object.entries(haulItems)) {
          if (qty && qty > 0) {
            const rid = itemId as ResourceItemId;
            nextStorage[rid] = (nextStorage[rid] || 0) + qty;
            storageChanged = true;
          }
        }
      }

      if (clearAssignmentReason) {
        showToast(clearAssignmentReason, 'info');
      }

      if (courierEarnedCoins > 0) {
        gameAudio.playPurchase();
        const summaryText = courierSoldBreakdown.slice(0, 3).join(', ');
        showToast(
          `${w.name} returned from Town Market: Sold ${summaryText}${courierSoldBreakdown.length > 3 ? '...' : ''} for +${courierEarnedCoins.toLocaleString()} Coins!`,
          'info'
        );
      }

      // Stamina drain per delivered trip (Farm workers have lighter drain so farming nets a food surplus once cooked)
      const baseDrain = w.staminaDrainPerTrip ?? 14;
      const effectiveDrain = task === 'food' ? Math.round(baseDrain * 0.78 * 10) / 10 : baseDrain;
      let nextHunger = Math.round(((w.hunger ?? 100) - effectiveDrain) * 10) / 10;
      let nextStarving = false;
      let nextForagingUntilMs: number | undefined = undefined;
      let nextLastMealId = w.lastMealId;
      let nextDrain = w.staminaDrainPerTrip ?? 14;
      let nextBoostChance = w.mealBoostChance ?? 0;

      // Self-feed automatically from Base Storage when stamina runs out; otherwise 2-minute self-foraging break!
      if (nextHunger <= 0) {
        const mealPriority: WorkerMealPriority = ch.workerMealPriority || 'best_first';
        const chosenMealId = pickWorkerMealId(nextStorage, mealPriority);
        if (chosenMealId) {
          const mealSpec = WORKER_MEAL_SPECS[chosenMealId];
          nextStorage[chosenMealId] = Math.max(0, (nextStorage[chosenMealId] || 1) - 1);
          if (nextStorage[chosenMealId] === 0) delete nextStorage[chosenMealId];
          storageChanged = true;
          nextHunger = mealSpec.staminaRestore;
          nextDrain = mealSpec.drainPerTrip;
          nextBoostCycles = mealSpec.boostTrips;
          nextBoostChance = mealSpec.boostChance;
          nextLastMealId = chosenMealId;
          nextStarving = false;
          nextForagingUntilMs = undefined;
        } else {
          // No food in Base Storage -> stop working for 2 minutes to forage food for themselves!
          nextHunger = 0;
          nextStarving = true;
          nextBoostCycles = 0;
          nextBoostChance = 0;
          nextForagingUntilMs = nowMs + WORKER_FORAGING_DURATION_MS;
          showToast(
            `${w.name} found no food in Base Storage — taking a 2-minute break to forage for themselves!`,
            'error'
          );
        }
      }

      if (
        updatedAssignedMachine ||
        courierSweptMachines.size > 0 ||
        storageChanged ||
        townSellOrdersChanged
      ) {
        const machineToCommit = updatedAssignedMachine;
        if (machineToCommit) {
          courierSweptMachines.set(machineToCommit.id, machineToCommit);
        }
        setActiveWorld((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            storageInventory: storageChanged ? nextStorage : prev.storageInventory,
            ae2TownSellOrders: townSellOrdersChanged
              ? nextTownSellOrders
              : prev.ae2TownSellOrders,
            machines:
              courierSweptMachines.size > 0
                ? prev.machines.map((m) => courierSweptMachines.get(m.id) || m)
                : prev.machines,
          };
        });
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          if (storageChanged) {
            mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
          }
          for (const updatedM of courierSweptMachines.values()) {
            mpClientRef.current?.send({ type: 'machine:update', machine: updatedM });
          }
        }
      }

      mutateCharacter((prev) => ({
        ...prev,
        credits: prev.credits + courierEarnedCoins,
        hiredWorkers: (prev.hiredWorkers || []).map((item) =>
          item.id === workerId
            ? {
                ...item,
                hunger: nextHunger,
                starving: nextStarving,
                foragingUntilMs: nextForagingUntilMs,
                lastMealId: nextLastMealId,
                staminaDrainPerTrip: nextDrain,
                mealBoostCycles: nextBoostCycles,
                mealBoostChance: nextBoostChance,
                totalGathered: item.totalGathered + gatheredThisTrip + courierSoldTotalQty,
                ...(clearAssignmentReason
                  ? {
                      assignedMachineId: undefined,
                      assignedMachineLabel: undefined,
                      assignedClaimId: undefined,
                      assignedClaimLabel: undefined,
                    }
                  : {}),
              }
            : item
        ),
      }));
    },
    [mutateCharacter, showToast]
  );

  const handleWorkerStatusChanged = useCallback(
    (workerId: string, status: WorkerExpeditionStatus) => {
      if (workerLiveStatusRef.current[workerId] === status) return;
      workerLiveStatusRef.current[workerId] = status;
      setWorkerLiveStatus((prev) => (prev[workerId] === status ? prev : { ...prev, [workerId]: status }));
    },
    []
  );

  // --- Mount & Sync Three.js Engine ---
  const engineCallbacksRef = useRef({
    handleActiveChunksChanged,
    handleMineBlock,
    handlePlaceAt,
    handleClickMachine,
    handleToggleDoor,
    handleOpenChest,
    handleOpenRaidVault,
    handleLockedClaimBump,
    handleRemoveCable,
    handleRemoveMachine,
    handleStrikeMob,
    handleStrikePlayer,
    handlePlayerDamaged,
    handleSecondaryBlockInteract,
    handleInteractAnimal,
    handleStrikeAnimal,
    handleConsumeJetpackFe,
    handleFluidBlockFormed,
    handleWorkerCropAction,
    handleWorkerHarvestWorldBlock,
    handleWorkerDeliveredHaul,
    handleWorkerStatusChanged,
    showToast,
  });
  engineCallbacksRef.current = {
    handleActiveChunksChanged,
    handleMineBlock,
    handlePlaceAt,
    handleClickMachine,
    handleToggleDoor,
    handleOpenChest,
    handleOpenRaidVault,
    handleLockedClaimBump,
    handleRemoveCable,
    handleRemoveMachine,
    handleStrikeMob,
    handleStrikePlayer,
    handlePlayerDamaged,
    handleSecondaryBlockInteract,
    handleInteractAnimal,
    handleStrikeAnimal,
    handleConsumeJetpackFe,
    handleFluidBlockFormed,
    handleWorkerCropAction,
    handleWorkerHarvestWorldBlock,
    handleWorkerDeliveredHaul,
    handleWorkerStatusChanged,
    showToast,
  };

  const activeWorldId = activeWorld?.id || null;
  useEffect(() => {
    if (!activeWorldId || !canvasHostRef.current || !characterRef.current) return;
    const wd = worldRef.current!;
    const ch = characterRef.current!;

    setWebglLost(false);
    let engine: VoxelWorldEngine;
    try {
      engine = new VoxelWorldEngine(canvasHostRef.current, ch.appearance, {
        onPlayerMove: (x, y, z, yaw, crouching) => {
          playerPosRef.current = { x, y, z, yaw };
          const now = performance.now();
          const hp = lastHudPosRef.current;
          if (
            now - hp.ms >= 250 &&
            (Math.hypot(x - hp.x, z - hp.z) >= 0.4 ||
              Math.abs(y - hp.y) >= 0.4 ||
              Math.abs(yaw - hp.yaw) >= 0.28)
          ) {
            lastHudPosRef.current = { x, y, z, yaw, ms: now };
            setPlayerPos({ x, y, z, yaw });
          }
          if (isMultiplayerRef.current) {
            const currChar = characterRef.current;
            mpClientRef.current?.send({
              type: 'player:move',
              x,
              y,
              z,
              yaw,
              crouching,
              heldItem: currChar ? currChar.hotbar[currChar.selectedSlot] : null,
            });
          }
        },
        onActiveChunksChanged: (keys) => engineCallbacksRef.current.handleActiveChunksChanged(keys),
        onMineBlock: (x, y, z, kind) => engineCallbacksRef.current.handleMineBlock(x, y, z, kind),
        onPlaceAt: (x, y, z) => engineCallbacksRef.current.handlePlaceAt(x, y, z),
        onClickMachine: (id) => engineCallbacksRef.current.handleClickMachine(id),
        onToggleDoor: (x, y, z) => engineCallbacksRef.current.handleToggleDoor(x, y, z),
        onOpenChest: (x, y, z) => engineCallbacksRef.current.handleOpenChest(x, y, z),
        onSecondaryBlockInteract: (x, y, z, blockKind, px, py, pz) =>
          engineCallbacksRef.current.handleSecondaryBlockInteract(x, y, z, blockKind, px, py, pz),
        onInteractAnimal: (id, kind) => engineCallbacksRef.current.handleInteractAnimal(id, kind),
        onStrikeAnimal: (id, kind) => engineCallbacksRef.current.handleStrikeAnimal(id, kind),
        onConsumeJetpackFe: (amt) => engineCallbacksRef.current.handleConsumeJetpackFe(amt),
        onFluidBlockFormed: (x, y, z, kind) =>
          engineCallbacksRef.current.handleFluidBlockFormed(x, y, z, kind),
        onSkyblockVoidRescue: () => {
          const chCur = characterRef.current;
          const wdCur = worldRef.current;
          if (!chCur) return;
          const isOneBlock = wdCur?.mapType === 'oneblock';
          const fee = isOneBlock ? 0 : Math.min(100, Math.floor((chCur.credits || 0) * 0.1));
          mutateCharacter((prev) => ({
            ...prev,
            credits: Math.max(0, prev.credits - fee),
            health: prev.maxHealth,
          }));
          gameAudio.playPurchase();
          engineCallbacksRef.current.showToast(
            isOneBlock
              ? 'Void Rescue: Teleported safely back onto your OneBlock Origin! All gear preserved.'
              : `Void Rescue: Teleported safely to your Skyblock Island (${fee > 0 ? `-${fee}c fee` : 'Free rescue'} · All gear preserved).`,
            'info'
          );
        },
        onLobbyPortalProximity: (portalId, nearTerminal) => {
          setLobbyNearPortal(portalId);
          setLobbyNearTerminal(nearTerminal);
        },
        onEnterLobbyPortal: (portalId) => {
          void handleEnterLobbyPortalRef.current(portalId);
        },
        onOpenLobbyTerminal: () => {
          setShowWorldHubModal(true);
        },
        onOpenRaidVault: (villageId, shopName) =>
          engineCallbacksRef.current.handleOpenRaidVault(villageId, shopName),
        onOpenTradeShop: (shopName) => {
          gameAudio.playMachineOpen();
          setShowStarterTownShopModal(true);
          if (shopName) {
            engineCallbacksRef.current.showToast(
              `${shopName} — Basic Resources & Starter Tools Only`,
              'info'
            );
          }
        },
        onOpenSupplyShop: () => {
          gameAudio.playMachineOpen();
          setShowPrivateTownVaultModal(true);
          engineCallbacksRef.current.showToast(
            'Opened Your Private Town Vault Chest — Strictly invisible to other players.',
            'info'
          );
        },
        onMineProgress: (progress, kind, screenPos) => {
          setMineProgress(progress);
          setMineBlockKind(kind);
          setMineScreenPos(progress > 0 ? screenPos ?? null : null);
        },
        onSafeZoneBlocked: (message) => {
          gameAudio.playClaimLocked();
          engineCallbacksRef.current.showToast(message, 'claim_locked');
        },
        onLockedClaimBump: (claim) => engineCallbacksRef.current.handleLockedClaimBump(claim),
        onRemoveCable: (x, y, z) => engineCallbacksRef.current.handleRemoveCable(x, y, z),
        onRemoveMachine: (id) => engineCallbacksRef.current.handleRemoveMachine(id),
        onStrikeMob: (id) => engineCallbacksRef.current.handleStrikeMob(id),
        onStrikePlayer: (clientId, name, pvp) =>
          engineCallbacksRef.current.handleStrikePlayer(clientId, name, pvp),
        onPlayerDamaged: (dmg, src) => engineCallbacksRef.current.handlePlayerDamaged(dmg, src),
        onNearWaterChanged: (waterPos) => {
          setFishingState((prev) => {
            if (prev.status !== 'idle' && !waterPos) {
              return { ...prev, nearWater: false };
            }
            return {
              ...prev,
              nearWater: Boolean(waterPos),
              waterPos: prev.status === 'idle' ? waterPos : prev.waterPos,
            };
          });
        },
        onNearbyFrontierInteractChanged: (target) => {
          setNearbyFrontierTarget(target);
        },
        onTryFireRanged: () => frontierBridgeRef.current.onTryFireRanged(),
        onTryFrontierSecondary: () => frontierBridgeRef.current.onTryFrontierSecondary(),
        onRangedHitMob: (payload) =>
          frontierBridgeRef.current.onFrontierMobHit({
            source: 'ranged',
            ...payload,
          }),
        onDefenseHitMob: (payload) =>
          frontierBridgeRef.current.onFrontierMobHit({
            source: 'defense',
            ...payload,
          }),
        onPetHitMob: (payload) =>
          frontierBridgeRef.current.onFrontierMobHit({
            source: 'pet',
            ...payload,
          }),
        onCreeperHiss: () => {
          gameAudio.playCreeperHiss();
        },
        onCreeperExplode: (payload) => {
          gameAudio.playCreeperExplosion();
          if (payload.playerDamage > 0) {
            engineCallbacksRef.current.handlePlayerDamaged(
              payload.playerDamage,
              'Creeper Explosion'
            );
          }
          if (payload.blastedBlocks.length > 0) {
            const patch: Record<string, WorldVoxelDelta> = {};
            const batch: WorldVoxelDelta[] = [];
            const craterDrops: Partial<Record<ResourceItemId, number>> = {};
            for (const b of payload.blastedBlocks) {
              const k = voxelKey(b.x, b.y, b.z);
              const d: WorldVoxelDelta = {
                x: b.x,
                y: b.y,
                z: b.z,
                kind: 'air',
                dimensionId: activeDimensionRef.current,
              };
              patch[k] = d;
              batch.push(d);
              const hard = BLOCK_HARDNESS[b.kind];
              if (hard?.drop && Math.random() < 0.35) {
                craterDrops[hard.drop] = (craterDrops[hard.drop] || 0) + 1;
              }
            }
            setActiveWorld((prev) =>
              prev ? { ...prev, voxelDeltas: { ...prev.voxelDeltas, ...patch } } : prev
            );
            worldDirtyRef.current = true;
            if (isMultiplayerRef.current && batch.length > 0) {
              mpClientRef.current?.send({ type: 'voxel:batch', deltas: batch });
            }
            const dropEntries = Object.entries(craterDrops);
            if (dropEntries.length > 0) {
              mutateCharacter((prev) => {
                const nextInv = { ...prev.inventory };
                for (const [id, count] of dropEntries) {
                  const rid = id as ResourceItemId;
                  nextInv[rid] = (nextInv[rid] || 0) + (count || 0);
                }
                return { ...prev, inventory: nextInv };
              });
            }
            engineCallbacksRef.current.showToast(
              `Creeper Exploded! Blasted ${payload.blastedBlocks.length} wilderness blocks (Claims & Safe Towns protected).`,
              'error'
            );
          } else {
            engineCallbacksRef.current.showToast(
              'Creeper Exploded! (Protected Sanctuary / Claim warded terrain damage)',
              'info'
            );
          }
        },
        onPlayerHazardChanged: setPlayerHazard,
        onBossStateChanged: setActiveBoss,
        onHoverChanged: setHoverTarget,
        onFlyingChanged: setIsFlying,
        onWorkerCropAction: (id, action, coords) =>
          engineCallbacksRef.current.handleWorkerCropAction(id, action, coords),
        onWorkerHarvestWorldBlock: (id, x, y, z, harvestedKind, replaceWithKind) =>
          engineCallbacksRef.current.handleWorkerHarvestWorldBlock(
            id,
            x,
            y,
            z,
            harvestedKind,
            replaceWithKind
          ),
        onWorkerDeliveredHaul: (id, task, cropKind, extra) =>
          engineCallbacksRef.current.handleWorkerDeliveredHaul(id, task, cropKind, extra),
        onWorkerStatusChanged: (id, status) =>
          engineCallbacksRef.current.handleWorkerStatusChanged(id, status),
        onGuardSlayMob: (guardId, mobName, mobKind, lootBatch) => {
          const currChar = characterRef.current;
          const currWd = worldRef.current;
          if (!currChar || !currWd) return;
          const dayState = getDayNightState(
            Date.now(),
            currWd.createdAtMs,
            currWd.seed,
            currWd.timeOffsetMs || 0
          );
          if (dayState.isNight) return;

          const guard = (currChar.hiredGuards || []).find((g) => g.id === guardId);
          const tierMult =
            guard?.tier === 'draconic_warden' ? 2 : guard?.tier === 'diamond_sentinel' ? 1 : 1;
          const entries =
            lootBatch && lootBatch.length > 0
              ? lootBatch
              : [{ mobName, mobKind, wasBloodMoon: dayState.isBloodMoon }];

          const lootBundle: Partial<Record<ResourceItemId, number>> = {};
          let totalCoins = 0;
          let totalItemsDelivered = 0;
          for (const item of entries) {
            const mobDrops = HOSTILE_MOB_SPECS[item.mobKind]?.drops;
            const dropItemId: ResourceItemId =
              mobDrops && mobDrops.length > 0
                ? mobDrops[Math.floor(Math.random() * mobDrops.length)]
                : 'monster_essence';
            const isBlood = Boolean(item.wasBloodMoon);
            const dropQty = (isBlood ? 2 : 1) * tierMult;
            const bonusEssenceQty =
              dropItemId !== 'monster_essence' &&
              (isBlood || guard?.tier === 'draconic_warden' || guard?.tier === 'diamond_sentinel')
                ? 1
                : 0;
            lootBundle[dropItemId] = (lootBundle[dropItemId] || 0) + dropQty;
            if (bonusEssenceQty > 0) {
              lootBundle.monster_essence = (lootBundle.monster_essence || 0) + bonusEssenceQty;
            }
            totalItemsDelivered += dropQty + bonusEssenceQty;
            totalCoins += isBlood ? 32 : 16;
          }

          let syncedStorage: Partial<Record<ResourceItemId, number>> | null = null;
          let syncedMachine: PlacedMachine | null = null;

          setActiveWorld((prev) => {
            if (!prev) return prev;
            const nextStorage = { ...prev.storageInventory };
            let storageChanged = false;
            let updatedAssignedMachine: PlacedMachine | null = null;
            let updatedChestKey: string | null = null;
            let updatedChestBag: Partial<Record<ResourceItemId, number>> | null = null;

            // 1. Check if Guard has an assigned machine in the player's claim
            if (guard?.assignedMachineId) {
              const targetMachine = prev.machines.find((m) => m.id === guard.assignedMachineId);
              if (targetMachine) {
                const targetClaim = findClaimAt(prev.claims, targetMachine.x, targetMachine.z);
                const identity = { uid: currChar.uid, displayName: currChar.characterName };
                const hasPerm = targetClaim
                  ? hasClaimPermission(targetClaim, identity, 'workerStorage')
                  : isMachinePlacedByPlayer(targetMachine, currChar.uid, prev.ownerId);
                if (hasPerm) {
                  const normKind = normalizeMachineKind(targetMachine.kind);
                  if (normKind === 'me_controller') {
                    for (const [id, q] of Object.entries(lootBundle)) {
                      const rid = id as ResourceItemId;
                      nextStorage[rid] = (nextStorage[rid] || 0) + (q || 0);
                    }
                    storageChanged = true;
                  } else if (normKind === 'hopper' || normKind === 'item_pipe') {
                    const nextContainer = { ...(targetMachine.containerInventory || {}) };
                    for (const [id, q] of Object.entries(lootBundle)) {
                      const rid = id as ResourceItemId;
                      nextContainer[rid] = (nextContainer[rid] || 0) + (q || 0);
                    }
                    updatedAssignedMachine = { ...targetMachine, containerInventory: nextContainer };
                  } else {
                    const nextOut = { ...(targetMachine.outputBuffer || {}) };
                    for (const [id, q] of Object.entries(lootBundle)) {
                      const rid = id as ResourceItemId;
                      nextOut[rid] = (nextOut[rid] || 0) + (q || 0);
                    }
                    updatedAssignedMachine = { ...targetMachine, outputBuffer: nextOut };
                  }
                }
              }
            }

            // 2. If not routed to an assigned machine, deposit into any Hopper inside the guard's claim, or any Chest inside the claim, or Base Vault Storage
            if (!updatedAssignedMachine && !storageChanged) {
              const guardClaim =
                (guard?.assignedClaimId
                  ? prev.claims.find((c) => c.id === guard.assignedClaimId)
                  : null) ||
                prev.claims.find((c) => c.ownerId === currChar.uid) ||
                null;

              const claimHopper = guardClaim
                ? prev.machines.find(
                    (m) =>
                      (m.dimensionId || 'overworld') === 'overworld' &&
                      normalizeMachineKind(m.kind) === 'hopper' &&
                      isInsideClaim12x12(guardClaim, m.x, m.z)
                  )
                : null;

              if (claimHopper) {
                const nextContainer = { ...(claimHopper.containerInventory || {}) };
                for (const [id, q] of Object.entries(lootBundle)) {
                  const rid = id as ResourceItemId;
                  nextContainer[rid] = (nextContainer[rid] || 0) + (q || 0);
                }
                updatedAssignedMachine = { ...claimHopper, containerInventory: nextContainer };
              } else if (guardClaim) {
                const claimChestDelta = Object.values(prev.voxelDeltas).find(
                  (d) =>
                    d.kind === 'chest' &&
                    (d.dimensionId || 'overworld') === 'overworld' &&
                    isInsideClaim12x12(guardClaim, d.x, d.z)
                );
                if (claimChestDelta) {
                  const ck = voxelKey(claimChestDelta.x, claimChestDelta.y, claimChestDelta.z);
                  const nextBag = { ...(prev.chestInventories?.[ck] || {}) };
                  for (const [id, q] of Object.entries(lootBundle)) {
                    const rid = id as ResourceItemId;
                    nextBag[rid] = (nextBag[rid] || 0) + (q || 0);
                  }
                  updatedChestKey = ck;
                  updatedChestBag = nextBag;
                }
              }

              // Always also mirror or fallback into Base Claim Vault Storage so it's immediately accessible in Wireless Vault & Claim Storage
              for (const [id, q] of Object.entries(lootBundle)) {
                const rid = id as ResourceItemId;
                nextStorage[rid] = (nextStorage[rid] || 0) + (q || 0);
              }
              storageChanged = true;
            }

            if (storageChanged) syncedStorage = nextStorage;
            if (updatedAssignedMachine) syncedMachine = updatedAssignedMachine;

            return {
              ...prev,
              storageInventory: storageChanged ? nextStorage : prev.storageInventory,
              machines: updatedAssignedMachine
                ? prev.machines.map((m) =>
                    m.id === updatedAssignedMachine!.id ? updatedAssignedMachine! : m
                  )
                : prev.machines,
              chestInventories:
                updatedChestKey && updatedChestBag
                  ? { ...(prev.chestInventories || {}), [updatedChestKey]: updatedChestBag }
                  : prev.chestInventories,
            };
          });
          worldDirtyRef.current = true;
          if (isMultiplayerRef.current) {
            if (syncedStorage) {
              mpClientRef.current?.send({ type: 'storage:sync', storageInventory: syncedStorage });
            }
            if (syncedMachine) {
              mpClientRef.current?.send({
                type: 'machine:update',
                machine: syncedMachine,
              });
            }
          }

          mutateCharacter((prev) => ({
            ...prev,
            credits: prev.credits + totalCoins,
            hiredGuards: (prev.hiredGuards || []).map((g) => {
              if (g.id !== guardId) return g;
              const nextKills = (g.kills ?? g.mobsSlain ?? g.totalKills ?? 0) + entries.length;
              const nextHauls = (g.totalLootHauls ?? 0) + totalItemsDelivered;
              return {
                ...g,
                kills: nextKills,
                mobsSlain: nextKills,
                totalKills: nextKills,
                totalLootHauls: nextHauls,
              };
            }),
          }));
        },
        onGuardDamaged: (guardId, newHp) => {
          mutateCharacter((prev) => ({
            ...prev,
            hiredGuards: (prev.hiredGuards || []).map((g) =>
              g.id === guardId ? { ...g, hp: Math.max(0, Math.min(g.maxHp, Math.round(newHp))) } : g
            ),
          }));
        },
        onWebglContextLost: () => setWebglLost(true),
      });
    } catch (err) {
      console.error('Failed to initialize 3D WebGL engine:', err);
      setWebglLost(true);
      return;
    }

    const derived = computeDerivedRpgStats(ch, activeBuffsRef.current);
    const mcEnch = computeMinecraftEnchantBonuses(ch.toolEnchants);
    engine.setLocalIdentity(ch.uid, ch.characterName);
    engine.setCameraMode(ch.cameraMode);
    const eqSlotsInit = getEquippedSlots(ch);
    const heldInitRaw = ch.hotbar[ch.selectedSlot];
    const isCreativeInit = getEffectivePlayerMode(wd, ch) === 'peaceful';
    const heldInitEffective =
      heldInitRaw && (isCreativeInit || (ch.inventory[heldInitRaw] || 0) > 0) ? heldInitRaw : null;
    engine.setPlayerEquipmentVisuals({
      pickaxeTier: ch.pickaxeTier,
      weaponTier: ch.weaponTier,
      armorTier: ch.armorTier,
      heldItemId: heldInitEffective,
      equippedWeaponId: eqSlotsInit.weapon || null,
      helmetItemId: eqSlotsInit.helmet || null,
      chestplateItemId: eqSlotsInit.chestplate || null,
      leggingsItemId: eqSlotsInit.leggings || null,
      bootsItemId: eqSlotsInit.boots || null,
      offhandItemId: eqSlotsInit.offhand || null,
      ring1ItemId: eqSlotsInit.ring1 || null,
      ring2ItemId: eqSlotsInit.ring2 || null,
      backEquipment: ch.backEquipment || 'none',
      hasAngelRing: hasEquippedOrCarriedItem(ch, 'angel_ring'),
      hasDraconicChest: hasEquippedOrCarriedItem(ch, 'draconic_chestplate'),
      hasCreativeFlightMatrix: hasEquippedOrCarriedItem(ch, 'creative_flight_matrix'),
    });
    engine.setBonusHarvestPower(
      derived.bonusHarvestPower + Math.round((mcEnch.miningSpeedMultiplier - 1) * 2)
    );
    engine.setMoveSpeedMultiplier(derived.moveSpeedMultiplier);
    engine.setBackEquipment(ch.backEquipment || 'none', ch.jetpackEnergy ?? 0);
    const isOpInit = isPlayerOp(wd, ch);
    const effModeInit = getEffectivePlayerMode(wd, ch);
    const initialFlyAllowed =
      wd.mapType === 'lobby'
        ? false
        : typeof wd.flyPlayerOverrides?.[ch.uid] === 'boolean'
          ? wd.flyPlayerOverrides[ch.uid]
          : typeof wd.flyAllAllowed === 'boolean'
            ? wd.flyAllAllowed
            : effModeInit === 'peaceful' || (isOpInit && opModeEnabledRef.current);
    engine.setFlyAllowed(initialFlyAllowed);
    setIsFlying(false);
    engine.setSafeBreakLock(safeBreakLock);
    const initDim: DimensionId =
      wd.mapType === 'lobby' ? 'overworld' : ch.activeDimension || 'overworld';
    engine.setDimension(initDim);
    setActiveDimension(initDim);
    activeDimensionRef.current = initDim;
    setMana(ch.mana ?? derived.maxMana);
    manaRef.current = ch.mana ?? derived.maxMana;
    engine.setClaimPreviewSize(claimSizeRef.current.sizeX, claimSizeRef.current.sizeZ);
    engine.setHungerExhausted((ch.hunger ?? 100) <= 30);
    engine.setShowClaimBorders(true);
    engine.setLowLagMode(lowLagModeRef.current);
    engine.setControlSensitivity({
      mouseLook: mouseLookSensitivity,
      touchLook: touchLookSensitivity,
      joystick: joystickSensitivity,
    });
    engine.setAutoStepAssist(autoStepAssist);
    const initialDay = getDayNightState(Date.now(), wd.createdAtMs, wd.seed, wd.timeOffsetMs || 0);
    setDayNight(initialDay);
    engine.updateThreatProfile(worldThreatRef.current);
    engine.updateDayNight(initialDay);
    lastWeatherKindRef.current = initialDay.weather.kind;
    gameAudio.setRainAmbience(initialDay.weather.rainIntensity);
    const initialGrid = evaluatePowerGrid(wd.machines, wd.cables, initialDay.solarEfficiency);
    const savedPersonalSpawn = wd.mapType === 'lobby' ? null : personalSpawnRef.current;
    const skyOwnClaim =
      wd.mapType === 'skyblock' && ch
        ? wd.claims.find((c) => c.ownerId === ch.uid)
        : null;
    const entrySpawnX =
      wd.mapType === 'lobby'
        ? LOBBY_SPAWN.x
        : savedPersonalSpawn
          ? savedPersonalSpawn.x
          : skyOwnClaim
            ? skyOwnClaim.minX + (skyOwnClaim.sizeX || 24) / 2 - 0.5
            : wd.spawnX;
    const entrySpawnZ =
      wd.mapType === 'lobby'
        ? LOBBY_SPAWN.z
        : savedPersonalSpawn
          ? savedPersonalSpawn.z
          : skyOwnClaim
            ? skyOwnClaim.minZ + (skyOwnClaim.sizeZ || 24) / 2 - 0.5
            : wd.spawnZ;
    const entrySpawnY =
      wd.mapType === 'lobby'
        ? LOBBY_SPAWN.y
        : savedPersonalSpawn
          ? wd.mapType === 'skyblock'
            ? Math.max(savedPersonalSpawn.y, 1.5)
            : wd.mapType === 'oneblock'
              ? Math.max(savedPersonalSpawn.y, 2.3)
              : Math.max(
                  savedPersonalSpawn.y,
                  getSurfaceHeight(
                    wd.seed,
                    Math.floor(savedPersonalSpawn.x),
                    Math.floor(savedPersonalSpawn.z),
                    wd.mapType
                  ) + 1.2
                )
          : wd.mapType === 'skyblock'
            ? 1.5
            : wd.mapType === 'oneblock'
              ? 2.3
              : wd.spawnY;

    engine.loadWorld({
      seed: wd.seed,
      mode: effModeInit,
      mapType: wd.mapType || 'standard',
      deltas: wd.voxelDeltas,
      machines: wd.machines,
      cables: wd.cables,
      claims: wd.claims,
      grid: initialGrid,
      spawnX: entrySpawnX,
      spawnY: entrySpawnY,
      spawnZ: entrySpawnZ,
      resetPlayerPos: true,
    });
    engine.setPersonalSpawnMarker(savedPersonalSpawn);
    engine.setStorageAndTownSellState(
      wd.storageInventory,
      wd.ae2TownSellOrders,
      wd.ae2AutoSellKeepThresholds
    );
    engine.syncHiredWorkers([]);
    engine.syncHiredGuards(wd.mapType === 'lobby' ? [] : ch.hiredGuards || []);
    prevDeltasRef.current = wd.voxelDeltas;
    prevClaimsRef.current = wd.claims;
    prevMachinesRef.current = wd.machines;
    prevCablesRef.current = wd.cables;
    prevGridRef.current = initialGrid;
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWorldId]);

  const prevDeltasRef = useRef<WorldData['voxelDeltas'] | null>(null);
  const prevClaimsRef = useRef<LandClaim12x12[] | null>(null);
  const prevMachinesRef = useRef<PlacedMachine[] | null>(null);
  const prevCablesRef = useRef<string[] | null>(null);
  const prevGridRef = useRef<ReturnType<typeof evaluatePowerGrid> | null>(null);
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng || !activeWorld) return;
    const terrainDirty = prevDeltasRef.current !== activeWorld.voxelDeltas;
    const claimsDirty = prevClaimsRef.current !== activeWorld.claims;
    const machinesDirty =
      prevMachinesRef.current !== activeWorld.machines ||
      prevCablesRef.current !== activeWorld.cables ||
      prevGridRef.current !== grid;

    prevDeltasRef.current = activeWorld.voxelDeltas;
    prevClaimsRef.current = activeWorld.claims;
    prevMachinesRef.current = activeWorld.machines;
    prevCablesRef.current = activeWorld.cables;
    prevGridRef.current = grid;

    eng.setStorageAndTownSellState(
      activeWorld.storageInventory,
      activeWorld.ae2TownSellOrders,
      activeWorld.ae2AutoSellKeepThresholds
    );
    eng.syncWorldState({
      mode: getEffectivePlayerMode(activeWorld, character),
      mapType: activeWorld.mapType || 'standard',
      deltas: activeWorld.voxelDeltas,
      machines: activeWorld.machines,
      cables: activeWorld.cables,
      claims: activeWorld.claims,
      grid,
      terrainDirty,
      machinesDirty,
      claimsDirty,
    });
  }, [activeWorld, character, getEffectivePlayerMode, grid]);

  const handleLeaveBed = useCallback(() => {
    isSleepingInBedRef.current = false;
    setIsSleepingInBed(false);
    if (isMultiplayerRef.current) {
      mpClientRef.current?.send({ type: 'world:sleep_toggle', sleeping: false });
    }
  }, []);

  useEffect(() => {
    isSleepingInBedRef.current = isSleepingInBed;
    if (!isSleepingInBed) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleLeaveBed();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSleepingInBed, handleLeaveBed]);

  useEffect(() => {
    if (isSleepingInBed && !dayNight.isNight) {
      handleLeaveBed();
    }
  }, [isSleepingInBed, dayNight.isNight, handleLeaveBed]);

  useEffect(() => {
    const anyModalOpen = Boolean(
      openMachineId ||
        showClaimModal ||
        showClassWorkersModal ||
        showShopModal ||
        workbenchMode.open ||
        openContainer ||
        showMultiplayerModal ||
        showRpgModal ||
        showGameHubModal ||
        showFtbOverviewModal ||
        showAe2WirelessModal ||
        showServerPluginsModal ||
        ftbBookMode ||
        showWaystonesModal ||
        showDraconicRitualModal ||
        showStarterTownShopModal ||
        showPrivateTownVaultModal ||
        showPersonalHelperModal ||
        showCompanionsModal ||
        showTraderModal ||
        Boolean(openPedestalId) ||
        showCharacterCreationModal ||
        showWorldHubModal ||
        isSleepingInBed
    );
    engineRef.current?.setInputPaused(anyModalOpen);
  }, [
    openMachineId,
    showClaimModal,
    showClassWorkersModal,
    showShopModal,
    workbenchMode.open,
    openContainer,
    showMultiplayerModal,
    showRpgModal,
    showGameHubModal,
    showFtbOverviewModal,
    showAe2WirelessModal,
    showServerPluginsModal,
    ftbBookMode,
    showWaystonesModal,
    showDraconicRitualModal,
    showStarterTownShopModal,
    showPrivateTownVaultModal,
    showPersonalHelperModal,
    showCompanionsModal,
    showTraderModal,
    openPedestalId,
    showCharacterCreationModal,
    showWorldHubModal,
    isSleepingInBed,
  ]);

  // Native Android Lifecycle: Immersive Status Bar + Screen Wake Lock while in 3D world
  useEffect(() => {
    const inWorld = Boolean(activeWorld);
    void configureAndroidSystemBars(inWorld);
    if (inWorld) {
      void requestAndroidWakeLock();
      const handleVisibility = () => {
        if (document.visibilityState === 'visible') {
          void requestAndroidWakeLock();
        }
      };
      document.addEventListener('visibilitychange', handleVisibility);
      return () => {
        document.removeEventListener('visibilitychange', handleVisibility);
        void releaseAndroidWakeLock();
      };
    }
    void releaseAndroidWakeLock();
    return undefined;
  }, [activeWorld?.id]);

  // Native Android Hardware/Gesture Back Button: cleanly closes open modals before minimizing
  useEffect(() => {
    return registerAndroidBackHandler(() => {
      if (showDraconicRitualModal) {
        setShowDraconicRitualModal(false);
        return true;
      }
      if (openMachineId) {
        setOpenMachineId(null);
        return true;
      }
      if (showStarterTownShopModal) {
        setShowStarterTownShopModal(false);
        return true;
      }
      if (showPrivateTownVaultModal) {
        setShowPrivateTownVaultModal(false);
        return true;
      }
      if (showPersonalHelperModal) {
        setShowPersonalHelperModal(false);
        return true;
      }
      if (workbenchMode.open) {
        setWorkbenchMode((prev) => ({ ...prev, open: false }));
        return true;
      }
      if (openContainer) {
        setOpenContainer(null);
        return true;
      }
      if (showServerPluginsModal) {
        setShowServerPluginsModal(false);
        return true;
      }
      if (showWaystonesModal) {
        setShowWaystonesModal(false);
        return true;
      }
      if (ftbBookMode) {
        setFtbBookMode(null);
        return true;
      }
      if (showClaimModal) {
        setShowClaimModal(false);
        return true;
      }
      if (showMultiplayerModal) {
        setShowMultiplayerModal(false);
        return true;
      }
      if (showShopModal) {
        setShowShopModal(false);
        return true;
      }
      if (showClassWorkersModal) {
        setShowClassWorkersModal(false);
        return true;
      }
      if (showRpgModal) {
        setShowRpgModal(false);
        return true;
      }
      if (showFtbOverviewModal) {
        setShowFtbOverviewModal(false);
        return true;
      }
      if (showAe2WirelessModal) {
        setShowAe2WirelessModal(false);
        return true;
      }
      if (showWorldHubModal) {
        setShowWorldHubModal(false);
        return true;
      }
      if (showGameHubModal) {
        setShowGameHubModal(false);
        return true;
      }
      if (activeWorld) {
        setShowGameHubModal(true);
        return true;
      }
      return false;
    });
  }, [
    activeWorld,
    ftbBookMode,
    openContainer,
    openMachineId,
    showAe2WirelessModal,
    showClaimModal,
    showClassWorkersModal,
    showDraconicRitualModal,
    showFtbOverviewModal,
    showGameHubModal,
    showMultiplayerModal,
    showPersonalHelperModal,
    showPrivateTownVaultModal,
    showRpgModal,
    showServerPluginsModal,
    showShopModal,
    showStarterTownShopModal,
    showWaystonesModal,
    showWorldHubModal,
    workbenchMode.open,
  ]);

  // Keep 3D Engine Personal Survival Helper & JourneyMap Waypoints synced
  useEffect(() => {
    if (!activeWorld || !character) return;
    engineRef.current?.setPersonalHelper(character.personalHelper ?? null);
  }, [activeWorld?.id, character?.personalHelper]);

  useEffect(() => {
    if (!activeWorld || !character) return;
    engineRef.current?.syncJourneyWaypoints(character.journeyWaypoints || []);
  }, [activeWorld?.id, character?.journeyWaypoints]);

  // 1-Second Pure FTB Ultimate + Draconic Evolution Live Simulation Loop:
  // (1) Personal Survival Helper gathering, mob combat, death & 20-second respawn
  // (2) Draconic Armor Energy Shield entropy decay & RF recharge
  // (3) Live 5-variable Draconic Reactor stability & meltdown
  // (4) Outer End Chaos Island crystal counter sync
  useEffect(() => {
    if (!activeWorld || activeWorld.mapType === 'lobby') return;
    const timer = window.setInterval(() => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      const eng = engineRef.current;
      if (!ch || !wd || wd.mapType === 'lobby') return;
      const now = Date.now();

      // 1. Sync alive Chaos Crystals count when on Chaos Island
      if (activeDimensionRef.current === 'chaos_island' && eng) {
        setAliveChaosCrystals(eng.getAliveChaosCrystalCount());
      }

      // 2. Personal Survival Helper 1-second tick (strictly 1 helper per player)
      const helper = ch.personalHelper || createDefaultPersonalHelper(ch.uid, ch.characterName);
      const stats = computeHelperStats(helper);
      let helperUpdated: typeof helper | null = null;
      let helperToast: { msg: string; tone: 'info' | 'error' } | null = null;
      const bagAdditions: Partial<Record<ResourceItemId, number>> = {};
      const vaultAdditions: Partial<Record<ResourceItemId, number>> = {};

      if (!helper.alive) {
        if (helper.respawnAtMs && now >= helper.respawnAtMs) {
          helperUpdated = {
            ...helper,
            alive: true,
            hp: stats.maxHp,
            maxHp: stats.maxHp,
            respawnAtMs: null,
            gatherProgressSec: 0,
          };
          helperToast = {
            msg: `${helper.name} respawned beside you at full HP (${stats.maxHp}/${stats.maxHp})!`,
            tone: 'info',
          };
        }
      } else {
        let nextHp = Math.min(stats.maxHp, helper.hp);
        let nextMobsSlain = helper.mobsSlain || 0;
        let nextAttackAnim = helper.attackAnimUntilMs || 0;
        let nextAlive = true;
        let nextRespawnAt: number | null = null;
        let nextGatherSec = helper.gatherProgressSec || 0;
        let nextTotalGathered = helper.totalGathered || 0;

        // Combat vs nearby hostile mobs (unless holding position)
        if (helper.stance !== 'wait' && eng) {
          const combatRes = eng.stepPersonalHelperCombat(stats.attackDamage, 14);
          if (combatRes.engaged) {
            nextAttackAnim = now + 700;
            if (combatRes.mobKilled) {
              nextMobsSlain += 1;
            }
            if (combatRes.counterDamage > 0) {
              const mitigated = Math.max(
                1,
                Math.round(combatRes.counterDamage * (1 - stats.damageReductionPct / 100))
              );
              nextHp = Math.max(0, nextHp - mitigated);
              if (nextHp <= 0) {
                nextAlive = false;
                nextRespawnAt = now + HELPER_RESPAWN_MS;
                helperToast = {
                  msg: `${helper.name} was slain fighting ${combatRes.mobName || 'hostile mobs'}! Respawning beside you in 20s...`,
                  tone: 'error',
                };
              }
            }
          } else if (nextHp < stats.maxHp) {
            // Passive out-of-combat regen (+2 HP/s)
            nextHp = Math.min(stats.maxHp, nextHp + 2);
          }
        }

        // Basic Resource / Food Gathering cycle when alive and in 'gather' stance
        if (nextAlive && helper.stance === 'gather') {
          const task = HELPER_TASK_MAP[helper.taskId];
          if (task) {
            nextGatherSec += 1;
            if (nextGatherSec >= stats.gatherCycleSec) {
              nextGatherSec = 0;
              const targetPool = helper.delivery === 'chest' ? vaultAdditions : bagAdditions;
              for (const drop of task.drops) {
                const bonus = Math.random() < stats.bonusDropChance ? 1 : 0;
                const qty = drop.qty + bonus;
                targetPool[drop.itemId] = (targetPool[drop.itemId] || 0) + qty;
                nextTotalGathered += qty;
              }
            }
          }
        }

        helperUpdated = {
          ...helper,
          hp: nextHp,
          maxHp: stats.maxHp,
          alive: nextAlive,
          respawnAtMs: nextRespawnAt,
          mobsSlain: nextMobsSlain,
          attackAnimUntilMs: nextAttackAnim,
          gatherProgressSec: nextGatherSec,
          totalGathered: nextTotalGathered,
        };
      }

      // 3. Draconic Armor Energy Shield & Entropy recharge tick
      const shieldProfile = computeDraconicArmorShieldProfile(ch.equippedSlots);
      let nextShieldPts = ch.draconicShieldPoints ?? shieldProfile.maxShield;
      let nextEntropy = ch.draconicShieldEntropy ?? 0;
      let nextArmorRf = ch.draconicArmorRf ?? shieldProfile.maxArmorRf;
      let shieldChanged = false;

      if (shieldProfile.maxShield > 0) {
        if (nextEntropy > 0) {
          nextEntropy = Math.max(0, nextEntropy - shieldProfile.entropyDecayPerSec);
          shieldChanged = true;
        }
        if (nextShieldPts < shieldProfile.maxShield && nextEntropy < 60 && nextArmorRf > 0) {
          const gain = Math.min(
            shieldProfile.shieldRechargePerSec,
            shieldProfile.maxShield - nextShieldPts
          );
          const rfCost = Math.round(gain * shieldProfile.rfPerShieldPoint);
          if (nextArmorRf >= rfCost) {
            nextShieldPts = Math.min(shieldProfile.maxShield, nextShieldPts + gain);
            nextArmorRf = Math.max(0, nextArmorRf - rfCost);
            shieldChanged = true;
          }
        }
      }

      if (
        helperUpdated ||
        shieldChanged ||
        Object.keys(bagAdditions).length > 0 ||
        Object.keys(vaultAdditions).length > 0
      ) {
        mutateCharacter((prev) => {
          const nextInv = { ...prev.inventory };
          for (const [id, qty] of Object.entries(bagAdditions)) {
            if (qty) nextInv[id as ResourceItemId] = (nextInv[id as ResourceItemId] || 0) + qty;
          }
          const nextVault = { ...(prev.personalVaultInventory || {}) };
          for (const [id, qty] of Object.entries(vaultAdditions)) {
            if (qty) nextVault[id as ResourceItemId] = (nextVault[id as ResourceItemId] || 0) + qty;
          }
          return {
            ...prev,
            inventory: nextInv,
            personalVaultInventory: nextVault,
            personalHelper: helperUpdated ?? prev.personalHelper,
            draconicShieldPoints: shieldChanged ? nextShieldPts : prev.draconicShieldPoints,
            draconicShieldEntropy: shieldChanged ? nextEntropy : prev.draconicShieldEntropy,
            draconicArmorRf: shieldChanged ? nextArmorRf : prev.draconicArmorRf,
          };
        });
      }
      if (helperToast) {
        showToast(helperToast.msg, helperToast.tone);
      }

      // 4. Live 5-Variable Draconic Reactor stability & meltdown tick
      const hasDraconicReactor = wd.machines.some((m) => m.kind === 'draconic_reactor');
      if (hasDraconicReactor) {
        let reactorChanged = false;
        const explodedIds = new Set<string>();
        const explodedCoords: { x: number; y: number; z: number }[] = [];
        const updatedMachines = wd.machines.map((m) => {
          if (m.kind !== 'draconic_reactor') return m;
          const prevState = m.draconicReactor || createInitialDraconicReactorState();
          if (prevState.phase === 'cold' || prevState.phase === 'exploded') return m;
          const res = tickDraconicReactorSecond(prevState, true);
          reactorChanged = true;
          if (res.meltedDown) {
            explodedIds.add(m.id);
            explodedCoords.push({ x: m.x, y: m.y, z: m.z });
          }
          return { ...m, draconicReactor: res.next };
        });

        if (reactorChanged) {
          const finalMachines =
            explodedIds.size > 0
              ? updatedMachines.filter((m) => !explodedIds.has(m.id))
              : updatedMachines;
          setActiveWorld((prev) => (prev ? { ...prev, machines: finalMachines } : prev));
          worldDirtyRef.current = true;
          for (const c of explodedCoords) {
            eng?.triggerDraconicCompletionBurst(c.x, c.y, c.z);
            showToast(
              `DRACONIC REACTOR MELTDOWN at (${c.x}, ${c.y}, ${c.z})! Containment failed!`,
              'error'
            );
          }
        }
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeWorld?.id, activeWorld?.mapType, mutateCharacter, showToast]);

  // Clear active 3D rituals when switching worlds and keep VoxelWorldEngine 3D VFX in sync
  useEffect(() => {
    setActiveDraconicRituals([]);
  }, [activeWorld?.id]);

  useEffect(() => {
    engineRef.current?.setActiveDraconicRituals(activeDraconicRituals);
  }, [activeDraconicRituals]);

  // Auto-complete live 3D Draconic Ritual Infusions when their timer reaches 100%
  useEffect(() => {
    if (activeDraconicRituals.length === 0) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      const finished = activeDraconicRitualsRef.current.filter(
        (r) => now >= r.startedAtMs + r.durationMs
      );
      if (finished.length === 0) return;

      const finishedIds = new Set(finished.map((r) => r.id));
      setActiveDraconicRituals((prev) => prev.filter((r) => !finishedIds.has(r.id)));

      for (const ritual of finished) {
        const recipe = DRACONIC_RITUAL_INFUSIONS.find((r) => r.id === ritual.recipeId);
        gameAudio.playPurchase();
        engineRef.current?.triggerDraconicCompletionBurst(ritual.x, ritual.y, ritual.z);

        mutateCharacter((prev) => {
          const nextInv = { ...prev.inventory };
          const nextEq = { ...(prev.equippedSlots || {}) };
          if (ritual.replacedEquippedSlot) {
            nextEq[ritual.replacedEquippedSlot] = ritual.outputId;
          } else {
            nextInv[ritual.outputId] = (nextInv[ritual.outputId] || 0) + 1;
          }
          return {
            ...prev,
            inventory: nextInv,
            equippedSlots: nextEq,
            pickaxeTier: recipe?.upgradesPickaxeTier ? 'titanium_drill' : prev.pickaxeTier,
          };
        });

        showToast(
          `Draconic Ritual Complete! Forged ${ITEMS[ritual.outputId]?.name || ritual.recipeName}${
            ritual.replacedEquippedSlot ? ' (Auto-Equipped)' : ''
          }!`,
          'info'
        );
      }
    }, 150);
    return () => window.clearInterval(timer);
  }, [activeDraconicRituals.length, mutateCharacter, showToast]);

  useEffect(() => {
    const eng = engineRef.current;
    if (!eng || !character) return;
    const derived = computeDerivedRpgStats(character, activeBuffs);
    const mcEnch = computeMinecraftEnchantBonuses(character.toolEnchants);
    const held = character.hotbar[character.selectedSlot];
    const isCreativeLive =
      activeWorld ? getEffectivePlayerMode(activeWorld, character) === 'peaceful' : false;
    const effectiveHeld =
      held && (isCreativeLive || (character.inventory[held] || 0) > 0) ? held : null;
    const eqSlotsLive = getEquippedSlots(character);
    eng.setPlayerEquipmentVisuals({
      pickaxeTier: character.pickaxeTier,
      weaponTier: character.weaponTier,
      armorTier: character.armorTier,
      heldItemId: effectiveHeld,
      equippedWeaponId: eqSlotsLive.weapon || null,
      helmetItemId: eqSlotsLive.helmet || null,
      chestplateItemId: eqSlotsLive.chestplate || null,
      leggingsItemId: eqSlotsLive.leggings || null,
      bootsItemId: eqSlotsLive.boots || null,
      offhandItemId: eqSlotsLive.offhand || null,
      ring1ItemId: eqSlotsLive.ring1 || null,
      ring2ItemId: eqSlotsLive.ring2 || null,
      backEquipment: character.backEquipment || 'none',
      hasAngelRing: hasEquippedOrCarriedItem(character, 'angel_ring'),
      hasDraconicChest: hasEquippedOrCarriedItem(character, 'draconic_chestplate'),
      hasCreativeFlightMatrix: hasEquippedOrCarriedItem(character, 'creative_flight_matrix'),
    });
    eng.setCameraMode(character.cameraMode);
    eng.setBonusHarvestPower(
      derived.bonusHarvestPower + Math.round((mcEnch.miningSpeedMultiplier - 1) * 2)
    );
    eng.setMoveSpeedMultiplier(derived.moveSpeedMultiplier);
    eng.setBackEquipment(character.backEquipment || 'none', character.jetpackEnergy ?? 0);
    eng.setHungerExhausted((character.hunger ?? 100) <= 30);
    eng.setHoldingClaimBeacon(effectiveHeld === 'claim_beacon');
  }, [character, activeBuffs, activeWorld]);

  useEffect(() => {
    engineRef.current?.setSafeBreakLock(safeBreakLock);
  }, [safeBreakLock]);

  const ftbFlightSource: FtbFlightSourceKind = useMemo(() => {
    if (!character || !activeWorld || activeWorld.mapType === 'lobby') return 'none';
    const slotFlight = computeEquippedSlotsBonus(character).grantedFlightSource;
    if (
      slotFlight === 'creative_ring' ||
      hasEquippedOrCarriedItem(character, 'creative_flight_matrix')
    ) {
      return 'creative_ring';
    }
    if (
      slotFlight === 'draconic_chestplate' ||
      hasEquippedOrCarriedItem(character, 'draconic_chestplate')
    ) {
      return 'draconic_chestplate';
    }
    if (slotFlight === 'angel_ring' || hasEquippedOrCarriedItem(character, 'angel_ring')) {
      return 'angel_ring';
    }
    if (
      character.backEquipment === 'flux_jetpack' ||
      (character.inventory.flux_jetpack || 0) > 0
    ) {
      return 'flux_jetpack';
    }
    const isOpNow = isPlayerOp(activeWorld, character);
    const effModeNow = getEffectivePlayerMode(activeWorld, character);
    const adminOrCreativeFly =
      typeof activeWorld.flyPlayerOverrides?.[character.uid] === 'boolean'
        ? activeWorld.flyPlayerOverrides[character.uid]
        : typeof activeWorld.flyAllAllowed === 'boolean'
          ? activeWorld.flyAllAllowed
          : effModeNow === 'peaceful' || (isOpNow && opModeEnabled);
    return adminOrCreativeFly ? 'creative_ring' : 'none';
  }, [
    character,
    activeWorld,
    isPlayerOp,
    getEffectivePlayerMode,
    opModeEnabled,
  ]);

  const localCanFly = ftbFlightSource !== 'none';
  const ftbHoverEnabled = character?.ftbHoverEnabled ?? true;
  const ftbFlightBoostTier = (character?.ftbFlightBoostTier ?? 1) as 1 | 2 | 3;

  useEffect(() => {
    engineRef.current?.setFlyAllowed(localCanFly);
    engineRef.current?.setFtbFlightConfig({
      hoverEnabled: ftbHoverEnabled,
      boostTier: ftbFlightBoostTier,
      source: ftbFlightSource,
    });
    if (!localCanFly) setIsFlying(false);
  }, [localCanFly, ftbHoverEnabled, ftbFlightBoostTier, ftbFlightSource]);

  // 250ms RPG Tick: Passive Mana Regen, Spell Cooldowns, Active Buff Expiry & Max Health Sync
  useEffect(() => {
    if (!activeWorldId) return;
    const timer = window.setInterval(() => {
      const ch = characterRef.current;
      if (!ch) return;
      const now = Date.now();
      setActiveBuffs((prev) => {
        if (prev.length === 0) return prev;
        const filtered = prev.filter((b) => b.expiresAtMs > now);
        return filtered.length === prev.length ? prev : filtered;
      });
      setSpellCooldowns((prev) => {
        const keys = Object.keys(prev) as SpellId[];
        if (keys.length === 0) return prev;
        const next: Partial<Record<SpellId, number>> = {};
        let changed = false;
        for (const k of keys) {
          const val = (prev[k] || 0) - 0.25;
          if (val > 0.04) {
            next[k] = Math.round(val * 100) / 100;
          }
          changed = true;
        }
        return changed ? next : prev;
      });
      const derived = computeDerivedRpgStats(ch, activeBuffsRef.current);
      const wdNow = worldRef.current;
      const posNow = engineRef.current?.getPlayerPosition() || playerPosRef.current;
      const townNow = wdNow
        ? findTownAtCoord(wdNow.seed, posNow.x, posNow.z, wdNow.mapType)
        : null;
      const inPeacefulTown = Boolean(townNow && townNow.nonPvp);
      const manaMult = inPeacefulTown ? 2.25 : 1.0;
      setMana((prev) => {
        const next = Math.min(derived.maxMana, prev + derived.manaRegenPerSec * 0.25 * manaMult);
        return Math.abs(next - prev) < 0.01 ? prev : next;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [activeWorldId]);

  useEffect(() => {
    engineRef.current?.setClaimPreviewSize(claimSize.sizeX, claimSize.sizeZ);
  }, [claimSize]);

  useEffect(() => {
    engineRef.current?.setShowClaimBorders(showClaimBorders);
  }, [showClaimBorders]);

  useEffect(() => {
    engineRef.current?.setPersonalSpawnMarker(personalSpawn);
  }, [personalSpawn, activeWorldId]);

  useEffect(() => {
    engineRef.current?.setLowLagMode(lowLagMode);
    try {
      window.localStorage.setItem('aethercraft_low_lag_mode', lowLagMode ? '1' : '0');
    } catch {
      // Ignore storage quota errors
    }
  }, [lowLagMode]);

  useEffect(() => {
    engineRef.current?.setControlSensitivity({
      mouseLook: mouseLookSensitivity,
      touchLook: touchLookSensitivity,
      joystick: joystickSensitivity,
    });
    engineRef.current?.setAutoStepAssist(autoStepAssist);
    try {
      window.localStorage.setItem('orenvale_mouse_look_sens', String(mouseLookSensitivity));
      window.localStorage.setItem('orenvale_touch_look_sens', String(touchLookSensitivity));
      window.localStorage.setItem('orenvale_joystick_sens', String(joystickSensitivity));
      window.localStorage.setItem('orenvale_auto_step_assist', autoStepAssist ? '1' : '0');
      window.localStorage.setItem('orenvale_thumbstick_size', thumbstickSize);
    } catch {
      // Ignore storage quota errors
    }
  }, [
    mouseLookSensitivity,
    touchLookSensitivity,
    joystickSensitivity,
    autoStepAssist,
    thumbstickSize,
    activeWorldId,
  ]);

  useEffect(() => {
    if (!character) return;
    engineRef.current?.syncRemotePlayers(remotePlayers, character.uid);
  }, [remotePlayers, character]);

  useEffect(() => {
    if (!activeWorldId) return;
    engineRef.current?.syncHiredWorkers([]);
  }, [activeWorldId]);

  const hiredGuardsList = character?.hiredGuards;
  const activeMapType = activeWorld?.mapType;
  useEffect(() => {
    if (!activeWorldId) return;
    engineRef.current?.syncHiredGuards(activeMapType === 'lobby' ? [] : hiredGuardsList || []);
  }, [hiredGuardsList, activeWorldId, activeMapType]);

  // --- Flux Dash Kinetic Dodge (Hotkey: V) ---
  const handleTriggerFluxDash = useCallback(() => {
    const eng = engineRef.current;
    if (!eng || activeMapType === 'lobby') return;
    const res = eng.triggerFluxDash();
    if (res.ok) {
      setDashReadyAtMs(res.readyAtMs);
    }
  }, [activeMapType]);

  // --- 3D Water Fishing Minigame (Hotkey: F) ---
  const clearFishingTimers = useCallback(() => {
    if (fishingTimerRef.current !== null) {
      window.clearTimeout(fishingTimerRef.current);
      fishingTimerRef.current = null;
    }
    if (fishingBiteTimeoutRef.current !== null) {
      window.clearTimeout(fishingBiteTimeoutRef.current);
      fishingBiteTimeoutRef.current = null;
    }
  }, []);

  const handleFishingAction = useCallback(() => {
    const eng = engineRef.current;
    if (!eng || activeMapType === 'lobby') return;
    const cur = fishingStateRef.current;

    if (cur.status === 'idle') {
      const waterSpot = eng.findNearbyWaterSurface() || cur.waterPos;
      if (!waterSpot) {
        showToast('Move closer to open water to cast your 3D fishing line!', 'error');
        return;
      }
      clearFishingTimers();
      eng.setFishingBobber(waterSpot, false);
      gameAudio.playFishCast();
      setFishingState((prev) => ({
        ...prev,
        status: 'casting',
        nearWater: true,
        waterPos: waterSpot,
        biteExpiresAtMs: null,
      }));
      showToast('🎣 Line cast! Watch the 3D bobber for a splash...', 'info');

      const waitMs = 2400 + Math.floor(Math.random() * 3100);
      fishingTimerRef.current = window.setTimeout(() => {
        const latest = fishingStateRef.current;
        if (latest.status !== 'casting' || !latest.waterPos) return;
        const expires = Date.now() + 2500;
        engineRef.current?.setFishingBobber(latest.waterPos, true);
        gameAudio.playFishBite();
        setFishingState((prev) => ({
          ...prev,
          status: 'biting',
          biteExpiresAtMs: expires,
        }));
        showToast('🐟 BITE! Press F or tap REEL IN now!', 'info');

        fishingBiteTimeoutRef.current = window.setTimeout(() => {
          if (fishingStateRef.current.status !== 'biting') return;
          engineRef.current?.setFishingBobber(null, false);
          setFishingState((prev) => ({
            ...prev,
            status: 'idle',
            streak: 0,
            biteExpiresAtMs: null,
          }));
          showToast('The fish slipped off the hook! Cast again with F.', 'error');
        }, 2500);
      }, waitMs);
      return;
    }

    if (cur.status === 'casting') {
      clearFishingTimers();
      eng.setFishingBobber(null, false);
      setFishingState((prev) => ({
        ...prev,
        status: 'idle',
        streak: 0,
        biteExpiresAtMs: null,
      }));
      showToast('Reeled in too early — wait for the splash!', 'info');
      return;
    }

    if (cur.status === 'biting') {
      clearFishingTimers();
      eng.setFishingBobber(null, false);
      const nextStreak = cur.streak + 1;
      setFishingState((prev) => ({
        ...prev,
        status: 'idle',
        streak: nextStreak,
        biteExpiresAtMs: null,
      }));
      gameAudio.playFishCatch();

      // Streak boosts rare FTB aquatic treasure odds!
      const roll = Math.random() + Math.min(0.28, nextStreak * 0.045);
      let catchItem: ResourceItemId = 'cooked_ration';
      let catchQty = 2;
      let catchLabel = 'Fresh River Catch (2× Cooked Rations)';
      let coinBonus = 35 + nextStreak * 12;
      let xpBonus = 24 + nextStreak * 6;

      if (roll > 1.05) {
        catchItem = 'loot_bag_rare';
        catchQty = 1;
        catchLabel = 'Sunken Rare FTB Loot Bag';
        coinBonus += 120;
      } else if (roll > 0.92) {
        catchItem = 'diamond';
        catchQty = 1;
        catchLabel = 'Riverbed Diamond';
        coinBonus += 90;
      } else if (roll > 0.78) {
        catchItem = 'aether_crystal';
        catchQty = 2;
        catchLabel = '2× Aether Crystals';
        coinBonus += 65;
      } else if (roll > 0.62) {
        catchItem = 'mana_crystal';
        catchQty = 2;
        catchLabel = '2× Arcane Mana Crystals';
      } else if (roll > 0.45) {
        catchItem = 'xp_tome';
        catchQty = 1;
        catchLabel = 'Waterlogged XP Tome';
        xpBonus += 45;
      } else if (roll > 0.28) {
        catchItem = 'gold_ingot';
        catchQty = 2;
        catchLabel = '2× Sunken Gold Ingots';
      }

      addItemToChar(catchItem, catchQty);
      mutateCharacter((prev) => ({
        ...prev,
        credits: prev.credits + coinBonus,
        xp: prev.xp + xpBonus,
      }));
      showToast(
        `🎣 Caught ${catchLabel}! +${coinBonus}c +${xpBonus} XP (Streak ×${nextStreak})`,
        'info'
      );
    }
  }, [activeMapType, addItemToChar, clearFishingTimers, mutateCharacter, showToast]);

  // --- Dynamic 3D World Events: Starfall Meteorite & FTB Orbital Supply Pod ---
  const handleTriggerWorldEvent = useCallback(
    (kind: DynamicWorldEventKind | 'clear') => {
      const eng = engineRef.current;
      if (kind === 'clear') {
        setActiveWorldEvent(null);
        eng?.syncDynamicWorldEvent(null);
        showToast('Cleared active 3D World Event.', 'info');
        return;
      }
      if (!eng || activeMapType === 'lobby' || activeDimensionRef.current !== 'overworld') {
        showToast('3D World Events spawn in the Overworld wilderness!', 'error');
        return;
      }
      const spot = eng.findWildernessEventSpot();
      if (!spot) {
        showToast('Could not find an open wilderness landing spot nearby — explore further out!', 'error');
        return;
      }
      const now = Date.now();
      const ev: DynamicWorldEventState =
        kind === 'meteorite'
          ? {
              id: `evt_meteor_${now.toString(36)}`,
              kind: 'meteorite',
              title: 'Starfall Meteorite Impact',
              subtitle: 'Glowing Starfall Core with rare FTB crystals & loot',
              x: spot.x,
              y: spot.y,
              z: spot.z,
              dimensionId: 'overworld',
              accentHex: '#f97316',
              spawnedAtMs: now,
              expiresAtMs: now + 4 * 60 * 1000,
            }
          : {
              id: `evt_pod_${now.toString(36)}`,
              kind: 'supply_pod',
              title: 'FTB Orbital Supply Pod',
              subtitle: 'High-tech alloy & augment drop pod',
              x: spot.x,
              y: spot.y,
              z: spot.z,
              dimensionId: 'overworld',
              accentHex: '#38bdf8',
              spawnedAtMs: now,
              expiresAtMs: now + 4 * 60 * 1000,
            };
      setActiveWorldEvent(ev);
      eng.syncDynamicWorldEvent(ev);
      const guardianCount = worldThreatRef.current.eventGuardianCount;
      if (guardianCount > 0) {
        eng.spawnEventGuardians(spot.x, spot.z, guardianCount);
      }
      gameAudio.playMeteorImpact();
      const guardNote = guardianCount > 0 ? ` (${guardianCount} Event Guardian${guardianCount > 1 ? 's' : ''} nearby!)` : '';
      showToast(
        kind === 'meteorite'
          ? `☄️ A Starfall Meteorite crashed at (${spot.x}, ${spot.z})! Follow the orange sky beacon!${guardNote}`
          : `📦 An FTB Orbital Supply Pod landed at (${spot.x}, ${spot.z})! Follow the cyan sky beacon!${guardNote}`,
        'info'
      );
    },
    [activeMapType, showToast]
  );

  const handleClaimWorldEvent = useCallback(() => {
    const ev = activeWorldEventRef.current;
    const eng = engineRef.current;
    if (!ev || !eng) return;
    if (ev.dimensionId !== activeDimensionRef.current) return;
    const pos = eng.getPlayerPosition();
    const dist = Math.hypot(pos.x - (ev.x + 0.5), pos.z - (ev.z + 0.5));
    if (dist > 6.8) {
      showToast(`Move closer to claim the ${ev.title} (${Math.round(dist)}m away).`, 'error');
      return;
    }

    eng.triggerEventClaimBurst(ev.x, ev.y, ev.z);
    eng.syncDynamicWorldEvent(null);
    setActiveWorldEvent(null);
    gameAudio.playClaimCreated();

    const threat = worldThreatRef.current;
    const reward = rollTieredWorldEventRewards(ev.kind, threat.tier);
    for (const d of reward.drops) addItemToChar(d.id, d.qty);
    mutateCharacter((prev) => ({
      ...prev,
      credits: prev.credits + reward.coins,
      xp: prev.xp + reward.xp,
    }));
    showToast(
      ev.kind === 'meteorite'
        ? `☄️ Cracked Starfall Meteorite (${threat.shortLabel})! ${reward.summaryText}!`
        : `📦 Opened FTB Supply Pod (${threat.shortLabel})! ${reward.summaryText}!`,
      'info'
    );
  }, [addItemToChar, mutateCharacter, showToast]);

  // Sync active 3D World Event to Three.js engine & run occasional (8-12 min) Overworld spawns + expiry
  useEffect(() => {
    engineRef.current?.syncDynamicWorldEvent(activeWorldEvent);
  }, [activeWorldEvent, activeDimension, activeWorldId]);

  useEffect(() => {
    if (!activeWorldId || activeMapType === 'lobby' || activeMapType === 'skyblock' || activeMapType === 'oneblock') {
      return;
    }

    let spawnTimerId: number | null = null;
    const scheduleNextEvent = (isInitial: boolean) => {
      const delayMs = rollNextWorldEventDelayMs(isInitial);
      spawnTimerId = window.setTimeout(() => {
        const cur = activeWorldEventRef.current;
        if (!cur && activeDimensionRef.current === 'overworld') {
          handleTriggerWorldEvent(Math.random() < 0.55 ? 'meteorite' : 'supply_pod');
        }
        scheduleNextEvent(false);
      }, delayMs);
    };

    scheduleNextEvent(true);

    const expiryWatcher = window.setInterval(() => {
      const cur = activeWorldEventRef.current;
      if (cur && Date.now() >= cur.expiresAtMs) {
        setActiveWorldEvent(null);
        engineRef.current?.syncDynamicWorldEvent(null);
      }
    }, 15000);

    return () => {
      if (spawnTimerId !== null) window.clearTimeout(spawnTimerId);
      window.clearInterval(expiryWatcher);
    };
  }, [activeWorldId, activeMapType, handleTriggerWorldEvent]);

  // Cleanup fishing timers on unmount or world switch
  useEffect(() => {
    return () => {
      clearFishingTimers();
      engineRef.current?.setFishingBobber(null, false);
    };
  }, [activeWorldId, clearFishingTimers]);

  // --- Frontier Expansion: Helper Counts, Ranged Combat, Base Defenses, Shrines, Companions, Trader & Trophy Pedestals ---
  const shrineLandmarks = useMemo(
    () =>
      activeWorld
        ? getWorldShrineLandmarks(activeWorld.seed, activeWorld.mapType)
        : [],
    [activeWorld?.seed, activeWorld?.mapType]
  );

  const getFrontierAvailableCount = useCallback((itemId: ResourceItemId): number => {
    const ch = characterRef.current;
    const wd = worldRef.current;
    return (ch?.inventory[itemId] || 0) + (wd?.storageInventory?.[itemId] || 0);
  }, []);

  const consumeFrontierItems = useCallback(
    (inputs: Array<{ itemId: ResourceItemId; qty: number }>): boolean => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return false;
      const isCreative = getEffectivePlayerMode(wd, ch) === 'peaceful';
      if (isCreative) return true;
      for (const inp of inputs) {
        if (getFrontierAvailableCount(inp.itemId) < inp.qty) return false;
      }
      const nextCharInv = { ...ch.inventory };
      const nextVaultInv = { ...(wd.storageInventory || {}) };
      let vaultChanged = false;
      for (const inp of inputs) {
        let rem = inp.qty;
        const fromBag = Math.min(rem, nextCharInv[inp.itemId] || 0);
        if (fromBag > 0) {
          nextCharInv[inp.itemId] = (nextCharInv[inp.itemId] || 0) - fromBag;
          rem -= fromBag;
        }
        if (rem > 0) {
          nextVaultInv[inp.itemId] = Math.max(0, (nextVaultInv[inp.itemId] || 0) - rem);
          vaultChanged = true;
        }
      }
      mutateCharacter((prev) => ({ ...prev, inventory: nextCharInv }));
      if (vaultChanged) {
        setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextVaultInv } : prev));
        worldDirtyRef.current = true;
      }
      return true;
    },
    [getFrontierAvailableCount, mutateCharacter]
  );

  const startShrineTrial = useCallback(
    (shrine: WildernessShrineLandmark) => {
      const eng = engineRef.current;
      const wd = worldRef.current;
      if (!eng || !wd) return;
      if (activeShrineTrialRef.current?.shrineId === shrine.id) {
        showToast(`${shrine.name} trial is already underway!`, 'info');
        return;
      }
      if (wd.mode !== 'survival') {
        showToast('Switch world to Survival Mode to battle Challenge Shrine guardians.', 'info');
        return;
      }
      eng.clearShrineGuardians();
      const spawned = eng.spawnShrineGuardians(shrine.x, shrine.z, shrine.tier, 1);
      const sy = eng.getPlayerPosition().y;
      setActiveShrineTrial({
        shrineId: shrine.id,
        shrineName: shrine.name,
        tier: shrine.tier,
        x: shrine.x,
        y: Math.round(sy),
        z: shrine.z,
        currentWave: 1,
        totalWaves: shrine.waveCount,
        remainingGuardians: spawned,
        accentHex: shrine.accentHex,
      });
      gameAudio.playComboMilestone();
      showToast(
        `${shrine.name} awakened! Wave 1/${shrine.waveCount} — defeat ${spawned} Shrine Guardians!`,
        'info'
      );
    },
    [showToast]
  );

  const handleInteractFrontierTarget = useCallback(
    (target: FrontierInteractTarget) => {
      if (target.kind === 'trader') {
        gameAudio.playMachineOpen();
        setShowTraderModal(true);
        return;
      }
      if (target.kind === 'pedestal') {
        gameAudio.playMachineOpen();
        setOpenPedestalId(target.id);
        return;
      }
      if (target.kind === 'shrine') {
        startShrineTrial(target.shrine);
      }
    },
    [startShrineTrial]
  );

  const handleTryFireRanged = useCallback((): boolean => {
    const ch = characterRef.current;
    const wd = worldRef.current;
    const eng = engineRef.current;
    if (!ch || !wd || !eng) return false;
    const heldId = ch.hotbar[ch.selectedSlot];
    if (!isRangedWeaponItem(heldId)) return false;

    const pos = eng.getPlayerPosition();
    const inTown =
      activeDimensionRef.current === 'overworld'
        ? findTownAtCoord(wd.seed, pos.x, pos.z, wd.mapType)
        : null;
    if (inTown && inTown.nonPvp) {
      showToast(`Safe Zone (${inTown.name}): Combat is disabled here.`, 'claim_locked');
      return true;
    }

    const spec = RANGED_WEAPON_SPECS[heldId];
    const now = Date.now();
    if (now - lastRangedFireMsRef.current < spec.cooldownMs) {
      return true;
    }

    const isCreative = getEffectivePlayerMode(wd, ch) === 'peaceful';
    const preferred: AmmoItemId = ch.selectedAmmoId ?? spec.preferredAmmo;
    let chosenAmmo: AmmoItemId | null = null;
    if (isCreative) {
      chosenAmmo = preferred;
    } else if (getFrontierAvailableCount(preferred) > 0) {
      chosenAmmo = preferred;
    } else {
      for (const fallback of AMMO_ORDER) {
        if (getFrontierAvailableCount(fallback) > 0) {
          chosenAmmo = fallback;
          break;
        }
      }
    }

    if (!chosenAmmo) {
      showToast('Out of ammo! Craft Arrows, Bolts, or Flux Cells in your Bag.', 'error');
      return true;
    }

    if (!isCreative) {
      consumeFrontierItems([{ itemId: chosenAmmo, qty: 1 }]);
    }
    lastRangedFireMsRef.current = now;
    const derived = computeDerivedRpgStats(ch, activeBuffsRef.current, wd.placedTrophies);
    const levelMult = 1 + Math.max(0, (ch.level || 1) - 1) * 0.035;
    eng.firePlayerRangedWeapon(heldId, chosenAmmo, derived.meleeDamageMultiplier * levelMult);
    gameAudio.playWeaponHit();
    return true;
  }, [consumeFrontierItems, getFrontierAvailableCount, showToast]);

  const handleTryFrontierSecondary = useCallback((): boolean => {
    const ch = characterRef.current;
    const wd = worldRef.current;
    const eng = engineRef.current;
    if (!ch || !wd || !eng) return false;
    const heldId = ch.hotbar[ch.selectedSlot];
    const isCreative = getEffectivePlayerMode(wd, ch) === 'peaceful';

    // 1. Place Base Defense Turret / Trap or Boss Trophy Pedestal
    if (isBaseDefenseItem(heldId) || heldId === 'trophy_pedestal') {
      const qty = ch.inventory[heldId] || 0;
      if (!isCreative && qty <= 0) {
        showToast(`Out of ${ITEMS[heldId]?.name || heldId}.`, 'error');
        return true;
      }
      const spot = eng.getAimedGroundPlacementSpot();
      if (!spot) return false;
      const townErr =
        activeDimensionRef.current === 'overworld'
          ? getTownProtectionError(wd.seed, spot.x, spot.z, 'place base defenses', wd.mapType)
          : null;
      if (townErr) {
        gameAudio.playClaimLocked();
        showToast(townErr, 'claim_locked');
        return true;
      }
      if (!checkClaimAccess(spot.x, spot.z, 'place defenses here', 'build')) return true;

      if (isBaseDefenseItem(heldId)) {
        const spec = BASE_DEFENSE_SPECS[heldId];
        const nextDef: PlacedBaseDefense = {
          id: `def_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          kind: heldId,
          x: spot.x,
          y: spot.y,
          z: spot.z,
          dimensionId: activeDimensionRef.current,
          ownerId: ch.uid,
          ownerName: ch.characterName,
          tier: spec.tier,
        };
        setActiveWorld((prev) =>
          prev
            ? { ...prev, placedDefenses: [...(prev.placedDefenses || []), nextDef] }
            : prev
        );
        worldDirtyRef.current = true;
        if (!isCreative) {
          mutateCharacter((prev) => ({
            ...prev,
            inventory: {
              ...prev.inventory,
              [heldId]: Math.max(0, (prev.inventory[heldId] || 0) - 1),
            },
          }));
        }
        gameAudio.playBlockPlace();
        showToast(`Deployed ${spec.name} (${spec.range}m perimeter).`, 'info');
        return true;
      }

      // trophy_pedestal
      const nextPedestal: PlacedTrophyPedestal = {
        id: `ped_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        x: spot.x,
        y: spot.y,
        z: spot.z,
        dimensionId: activeDimensionRef.current,
        ownerId: ch.uid,
        ownerName: ch.characterName,
        bossId: null,
      };
      setActiveWorld((prev) =>
        prev
          ? { ...prev, placedTrophies: [...(prev.placedTrophies || []), nextPedestal] }
          : prev
      );
      worldDirtyRef.current = true;
      if (!isCreative) {
        mutateCharacter((prev) => ({
          ...prev,
          inventory: {
            ...prev.inventory,
            trophy_pedestal: Math.max(0, (prev.inventory.trophy_pedestal || 0) - 1),
          },
        }));
      }
      gameAudio.playBlockPlace();
      showToast('Placed Boss Trophy Pedestal — interact to mount a Boss Trophy!', 'info');
      return true;
    }

    // 2. Otherwise interact with nearby Wandering Trader, Trophy Pedestal, or Challenge Shrine
    const nearby = nearbyFrontierTargetRef.current;
    if (nearby) {
      handleInteractFrontierTarget(nearby);
      return true;
    }
    return false;
  }, [checkClaimAccess, handleInteractFrontierTarget, mutateCharacter, showToast]);

  // Keep Frontier engine bridge ref fresh every render
  frontierBridgeRef.current = {
    onTryFireRanged: handleTryFireRanged,
    onTryFrontierSecondary: handleTryFrontierSecondary,
    onFrontierMobHit: (payload) => {
      if (payload.source === 'ranged' && payload.isWeakPoint) {
        gameAudio.playComboMilestone();
        showToast(`Weak-Point Crit! ${payload.damage} DMG on ${payload.mobName}`, 'info');
      }
      if (payload.killed) {
        grantMobOrBossKillRewards(
          payload.mobName,
          payload.bossId,
          Boolean(payload.bossId),
          payload.mobKind,
          {
            x: payload.x,
            y: payload.y,
            z: payload.z,
            surfaceY: payload.surfaceY,
          }
        );
        // Active companion earns XP from combat assists
        const ch = characterRef.current;
        if (ch?.activePetId) {
          const petId = ch.activePetId;
          mutateCharacter((prev) => ({
            ...prev,
            petXp: {
              ...(prev.petXp || {}),
              [petId]: ((prev.petXp || {})[petId] || 0) + (payload.source === 'pet' ? 24 : 12),
            },
          }));
        }
      }
    },
  };

  // Companion, Mount & Quiver modal handlers
  const handleUnlockPet = useCallback(
    (petId: PetKind) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return;
      const spec = PET_SPECS[petId];
      const isCreative = getEffectivePlayerMode(wd, ch) === 'peaceful';
      if (!isCreative && ch.credits < spec.unlockCoinCost) {
        showToast(`Need ${spec.unlockCoinCost}c to tame ${spec.name}.`, 'error');
        return;
      }
      if (!consumeFrontierItems(spec.unlockInputs)) {
        showToast(`Missing required taming items for ${spec.name}.`, 'error');
        return;
      }
      mutateCharacter((prev) => ({
        ...prev,
        credits: isCreative ? prev.credits : Math.max(0, prev.credits - spec.unlockCoinCost),
        unlockedPets: Array.from(new Set([...(prev.unlockedPets || []), petId])),
        activePetId: petId,
      }));
      gameAudio.playPurchase();
      showToast(`Tamed ${spec.name}! Your new companion is now by your side.`, 'info');
    },
    [consumeFrontierItems, mutateCharacter, showToast]
  );

  const handleSelectPet = useCallback(
    (petId: PetKind | null) => {
      mutateCharacter((prev) => ({ ...prev, activePetId: petId }));
      showToast(
        petId ? `Summoned ${PET_SPECS[petId].name}.` : 'Dismissed active companion.',
        'info'
      );
    },
    [mutateCharacter, showToast]
  );

  const handleFeedPet = useCallback(
    (petId: PetKind) => {
      if (!consumeFrontierItems([{ itemId: 'pet_treat', qty: 1 }])) {
        showToast('Craft Savory Companion Treats in your Bag first.', 'error');
        return;
      }
      mutateCharacter((prev) => ({
        ...prev,
        petXp: {
          ...(prev.petXp || {}),
          [petId]: ((prev.petXp || {})[petId] || 0) + 120,
        },
      }));
      gameAudio.playPurchase();
      showToast(`Fed ${PET_SPECS[petId].name}! +120 Companion XP.`, 'info');
    },
    [consumeFrontierItems, mutateCharacter, showToast]
  );

  const handleUnlockMount = useCallback(
    (mountId: MountKind) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return;
      const spec = MOUNT_SPECS[mountId];
      const isCreative = getEffectivePlayerMode(wd, ch) === 'peaceful';
      if (!isCreative && ch.credits < spec.unlockCoinCost) {
        showToast(`Need ${spec.unlockCoinCost}c to unlock ${spec.name}.`, 'error');
        return;
      }
      if (!consumeFrontierItems(spec.unlockInputs)) {
        showToast(`Missing saddle or materials for ${spec.name}.`, 'error');
        return;
      }
      mutateCharacter((prev) => ({
        ...prev,
        credits: isCreative ? prev.credits : Math.max(0, prev.credits - spec.unlockCoinCost),
        unlockedMounts: Array.from(new Set([...(prev.unlockedMounts || []), mountId])),
        activeMountId: mountId,
      }));
      setIsMounted(true);
      gameAudio.playPurchase();
      showToast(`Unlocked & mounted ${spec.name}!`, 'info');
    },
    [consumeFrontierItems, mutateCharacter, showToast]
  );

  const handleSelectMount = useCallback(
    (mountId: MountKind) => {
      mutateCharacter((prev) => ({ ...prev, activeMountId: mountId }));
      showToast(`Active steed set to ${MOUNT_SPECS[mountId].name}.`, 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleToggleMount = useCallback(() => {
    const ch = characterRef.current;
    const wd = worldRef.current;
    if (!ch || !wd) return;
    const isCreative = getEffectivePlayerMode(wd, ch) === 'peaceful';
    const activeId = ch.activeMountId ?? (isCreative ? 'meadow_steed' : ch.unlockedMounts?.[0] ?? null);
    if (!activeId) {
      setShowCompanionsModal(true);
      return;
    }
    if (!ch.activeMountId) {
      mutateCharacter((prev) => ({ ...prev, activeMountId: activeId }));
    }
    setIsMounted((prev) => {
      const next = !prev;
      showToast(
        next ? `Mounted ${MOUNT_SPECS[activeId].name}.` : 'Dismounted.',
        'info'
      );
      return next;
    });
  }, [mutateCharacter, showToast]);

  const handleSelectAmmo = useCallback(
    (ammoId: AmmoItemId) => {
      mutateCharacter((prev) => ({ ...prev, selectedAmmoId: ammoId }));
      showToast(`Quiver set to ${AMMO_SPECS[ammoId].name}.`, 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleBuyTraderOffer = useCallback(
    (offerId: string) => {
      const visit = wanderingTraderRef.current;
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!visit || !ch || !wd) return;
      const offer = visit.offers.find((o) => o.id === offerId);
      if (!offer || offer.stock <= 0) return;
      const isCreative = getEffectivePlayerMode(wd, ch) === 'peaceful';
      if (!isCreative && ch.credits < offer.coinCost) {
        showToast(`Need ${offer.coinCost}c to buy this item.`, 'error');
        return;
      }
      mutateCharacter((prev) => ({
        ...prev,
        credits: isCreative ? prev.credits : Math.max(0, prev.credits - offer.coinCost),
      }));
      addItemToChar(offer.itemId, offer.qty);
      setWanderingTrader((prev) =>
        prev
          ? {
              ...prev,
              offers: prev.offers.map((o) =>
                o.id === offerId ? { ...o, stock: Math.max(0, o.stock - 1) } : o
              ),
            }
          : null
      );
      gameAudio.playPurchase();
      showToast(
        `Bought ${ITEMS[offer.itemId]?.shortName || offer.itemId} ×${offer.qty} from Wandering Trader!`,
        'info'
      );
    },
    [addItemToChar, mutateCharacter, showToast]
  );

  const handleMountTrophy = useCallback(
    (pedestalId: string, bossId: BossId | null) => {
      setActiveWorld((prev) =>
        prev
          ? {
              ...prev,
              placedTrophies: (prev.placedTrophies || []).map((p) =>
                p.id === pedestalId ? { ...p, bossId } : p
              ),
            }
          : prev
      );
      worldDirtyRef.current = true;
      gameAudio.playPurchase();
      showToast(
        bossId
          ? `Mounted ${BOSS_TROPHY_AURAS[bossId].bossName} Trophy! Aura active: ${BOSS_TROPHY_AURAS[bossId].bonusSummary}.`
          : 'Cleared Trophy Pedestal.',
        'info'
      );
    },
    [showToast]
  );

  const handlePickUpPedestal = useCallback(
    (pedestalId: string) => {
      setActiveWorld((prev) =>
        prev
          ? {
              ...prev,
              placedTrophies: (prev.placedTrophies || []).filter((p) => p.id !== pedestalId),
            }
          : prev
      );
      worldDirtyRef.current = true;
      addItemToChar('trophy_pedestal', 1);
      showToast('Returned Boss Trophy Pedestal to your Bag.', 'info');
    },
    [addItemToChar, showToast]
  );

  // Sync Frontier 3D entities to Three.js engine
  useEffect(() => {
    engineRef.current?.syncFrontierDefenses(activeWorld?.placedDefenses || []);
  }, [activeWorld?.placedDefenses, activeDimension, activeWorldId]);

  useEffect(() => {
    engineRef.current?.syncFrontierTrophies(activeWorld?.placedTrophies || []);
  }, [activeWorld?.placedTrophies, activeDimension, activeWorldId]);

  useEffect(() => {
    engineRef.current?.syncFrontierShrines(
      shrineLandmarks,
      activeWorld?.conqueredShrineIds || [],
      activeShrineTrial
    );
  }, [shrineLandmarks, activeWorld?.conqueredShrineIds, activeShrineTrial, activeDimension, activeWorldId]);

  useEffect(() => {
    engineRef.current?.syncWanderingTrader(wanderingTrader);
  }, [wanderingTrader, activeDimension, activeWorldId]);

  useEffect(() => {
    const petId = character?.activePetId ?? null;
    const petXp = petId ? character?.petXp?.[petId] ?? 0 : 0;
    const mountId = character?.activeMountId ?? null;
    engineRef.current?.syncCompanionAndMount(petId, petXp, mountId, isMounted);
  }, [character?.activePetId, character?.petXp, character?.activeMountId, isMounted, activeWorldId]);

  // Challenge Shrine Trial Wave Progression Watcher
  useEffect(() => {
    if (!activeShrineTrial) return;
    const timer = window.setInterval(() => {
      const trial = activeShrineTrialRef.current;
      const eng = engineRef.current;
      const wd = worldRef.current;
      if (!trial || !eng || !wd) return;

      const p = eng.getPlayerPosition();
      if (
        activeDimensionRef.current !== 'overworld' ||
        Math.hypot(p.x - (trial.x + 0.5), p.z - (trial.z + 0.5)) > 38
      ) {
        eng.clearShrineGuardians();
        setActiveShrineTrial(null);
        showToast(`Left ${trial.shrineName} arena — Challenge Trial reset.`, 'info');
        return;
      }

      const alive = eng.getAliveShrineGuardianCount();
      if (alive > 0) {
        if (alive !== trial.remainingGuardians) {
          setActiveShrineTrial((prev) => (prev ? { ...prev, remainingGuardians: alive } : null));
        }
        return;
      }

      // Wave cleared!
      if (trial.currentWave < trial.totalWaves) {
        const nextWave = trial.currentWave + 1;
        const spawned = eng.spawnShrineGuardians(trial.x, trial.z, trial.tier, nextWave);
        setActiveShrineTrial((prev) =>
          prev ? { ...prev, currentWave: nextWave, remainingGuardians: spawned } : null
        );
        gameAudio.playComboMilestone();
        showToast(
          `${trial.shrineName}: Wave ${nextWave}/${trial.totalWaves} — ${spawned} Guardians incoming!`,
          'info'
        );
      } else {
        // Final wave conquered! Spawn Ruin Vault Chest + grant Coins & XP
        const landmark = shrineLandmarks.find((s) => s.id === trial.shrineId);
        const rewardCoins = landmark?.rewardCoins ?? 320 * trial.tier;
        const rewardXp = landmark?.rewardXp ?? 240 * trial.tier;
        const lootItems = rollShrineVaultLoot(trial.tier);
        const chestX = trial.x;
        const chestZ = trial.z + 2;
        const chestY = Math.max(2, trial.y);
        const ck = voxelKey(chestX, chestY, chestZ);
        const chestBag: Partial<Record<ResourceItemId, number>> = {};
        for (const item of lootItems) {
          chestBag[item.itemId] = (chestBag[item.itemId] || 0) + item.qty;
        }
        const chestDelta: WorldVoxelDelta = {
          x: chestX,
          y: chestY,
          z: chestZ,
          kind: 'chest',
          dimensionId: 'overworld',
        };
        eng.triggerEventClaimBurst(chestX + 0.5, chestY + 0.5, chestZ + 0.5);

        setActiveWorld((prev) =>
          prev
            ? {
                ...prev,
                voxelDeltas: { ...prev.voxelDeltas, [ck]: chestDelta },
                chestInventories: { ...(prev.chestInventories || {}), [ck]: chestBag },
                conqueredShrineIds: Array.from(
                  new Set([...(prev.conqueredShrineIds || []), trial.shrineId])
                ),
              }
            : prev
        );
        worldDirtyRef.current = true;
        mutateCharacter((prev) => ({
          ...prev,
          credits: prev.credits + rewardCoins,
          xp: prev.xp + rewardXp,
        }));
        setActiveShrineTrial(null);
        gameAudio.playPurchase();
        showToast(
          `Conquered ${trial.shrineName}! +${rewardCoins}c, +${rewardXp} XP & a Ruin Vault Chest appeared!`,
          'info'
        );
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeShrineTrial, mutateCharacter, showToast, shrineLandmarks]);

  // Wandering Trader Periodic Visit Scheduler (every 10-15 min, stays 5 min)
  useEffect(() => {
    if (
      !activeWorldId ||
      activeMapType === 'lobby' ||
      activeMapType === 'skyblock' ||
      activeMapType === 'oneblock'
    ) {
      setWanderingTrader(null);
      return;
    }

    let spawnTimeout: number | null = null;
    const spawnTraderNow = () => {
      const eng = engineRef.current;
      const wd = worldRef.current;
      if (!eng || !wd || activeDimensionRef.current !== 'overworld') return;
      const spot = eng.findTraderCampSpot();
      if (!spot) return;
      traderVisitCountRef.current += 1;
      const now = Date.now();
      const offers = generateWanderingTraderOffers(
        traderVisitCountRef.current,
        worldThreatRef.current.tier,
        wd.seed
      );
      setWanderingTrader({
        id: `trader_${now}`,
        x: spot.x,
        y: spot.y,
        z: spot.z,
        dimensionId: 'overworld',
        arrivedAtMs: now,
        departsAtMs: now + WANDERING_TRADER_STAY_MS,
        offers,
      });
      showToast(
        `A Wandering Frontier Caravan arrived near (${spot.x}, ${spot.z}) for 5 minutes!`,
        'info'
      );
    };

    const scheduleNext = (initial: boolean) => {
      const delay = initial
        ? 4 * 60 * 1000 + Math.floor(Math.random() * 90_000)
        : WANDERING_TRADER_INTERVAL_MIN_MS +
          Math.floor(
            Math.random() * (WANDERING_TRADER_INTERVAL_MAX_MS - WANDERING_TRADER_INTERVAL_MIN_MS)
          );
      spawnTimeout = window.setTimeout(() => {
        if (!wanderingTraderRef.current) {
          spawnTraderNow();
        }
        scheduleNext(false);
      }, delay);
    };

    scheduleNext(true);
    const expiryCheck = window.setInterval(() => {
      const cur = wanderingTraderRef.current;
      if (cur && Date.now() >= cur.departsAtMs) {
        setWanderingTrader(null);
        setShowTraderModal(false);
        showToast('The Wandering Frontier Caravan has packed up and departed.', 'info');
      }
    }, 10_000);

    return () => {
      if (spawnTimeout !== null) window.clearTimeout(spawnTimeout);
      window.clearInterval(expiryCheck);
    };
  }, [activeWorldId, activeMapType, showToast]);

  // Keyboard shortcuts (1-9 hotbar, G Wireless ME Grid, M Placed Machines Tab, N 3x3 Laser Mode, Y Building Gadget Mode, I Backpack, V Flux Dash, F Fish)
  useEffect(() => {
    if (!activeWorld) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1;
        mutateCharacter((prev) => ({ ...prev, selectedSlot: idx }));
      } else if (e.code === 'KeyG') {
        e.preventDefault();
        setShowAe2WirelessModal((v) => !v);
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        setShopInitialTab('placed_machines');
        setShowShopModal(true);
      } else if (e.code === 'KeyN') {
        e.preventDefault();
        handleCycleMiningGadgetMode();
      } else if (e.code === 'KeyY') {
        e.preventDefault();
        handleCycleBuildingGadgetMode();
      } else if (e.code === 'KeyI' || e.code === 'Tab') {
        e.preventDefault();
        setWorkbenchMode((prev) => ({
          open: !prev.open,
          is3x3: false,
          initialTab: 'crafting',
        }));
      } else if (e.code === 'KeyP') {
        e.preventDefault();
        setShowMultiplayerModal((v) => !v);
      } else if (e.code === 'KeyU') {
        e.preventDefault();
        setClassWorkersTab('guards');
        setShowClassWorkersModal((v) => !v);
      } else if (e.code === 'KeyV') {
        e.preventDefault();
        handleTriggerFluxDash();
      } else if (e.code === 'KeyF') {
        const fs = fishingStateRef.current;
        if (fs.nearWater || fs.status !== 'idle') {
          e.preventDefault();
          handleFishingAction();
        }
      } else if (e.code === 'KeyH') {
        e.preventDefault();
        handleToggleMount();
      } else if (e.code === 'KeyE') {
        const ev = activeWorldEventRef.current;
        const eng = engineRef.current;
        if (ev && eng && ev.dimensionId === activeDimensionRef.current) {
          const p = eng.getPlayerPosition();
          if (Math.hypot(p.x - (ev.x + 0.5), p.z - (ev.z + 0.5)) <= 6.5) {
            e.preventDefault();
            handleClaimWorldEvent();
            return;
          }
        }
        const nearFrontier = nearbyFrontierTargetRef.current;
        if (nearFrontier) {
          e.preventDefault();
          handleInteractFrontierTarget(nearFrontier);
        }
      } else if (e.code === 'Escape') {
        setOpenMachineId(null);
        setShowClaimModal(false);
        setShowShopModal(false);
        setShowAe2WirelessModal(false);
        setShowFtbOverviewModal(false);
        setWorkbenchMode((prev) => (prev.open ? { ...prev, open: false } : prev));
        setOpenContainer(null);
        setShowMultiplayerModal(false);
        setShowClassWorkersModal(false);
        setShowRpgModal(false);
        setShowGameHubModal(false);
        setFtbBookMode(null);
        setShowWaystonesModal(false);
        setShowDraconicRitualModal(false);
        setShowCompanionsModal(false);
        setShowTraderModal(false);
        setOpenPedestalId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    activeWorld,
    mutateCharacter,
    handleCycleMiningGadgetMode,
    handleCycleBuildingGadgetMode,
    handleTriggerFluxDash,
    handleFishingAction,
    handleClaimWorldEvent,
    handleToggleMount,
    handleInteractFrontierTarget,
  ]);

  // --- Multiplayer Session Wiring ---
  const createMpClient = useCallback(() => {
    mpClientRef.current?.disconnect();
    const client = new WorldMultiplayerClient({
      onStatus: (status) => {
        setMpStatus(status);
        if (status === 'reconnecting') {
          showToast('Connection interrupted — reconnecting to co-op server...', 'info');
        }
      },
      onReconnectNeeded: () => {
        const wd = worldRef.current;
        const ch = characterRef.current;
        const pos = engineRef.current?.getPlayerPosition() || { x: 0.5, y: 4, z: 0.5 };
        if (!wd || !ch) return;
        const playerPayload = {
          uid: ch.uid,
          name: ch.characterName,
          appearance: ch.appearance,
          x: pos.x,
          y: pos.y,
          z: pos.z,
          yaw: 0,
          heldItem: ch.hotbar[ch.selectedSlot],
          pickaxeTier: ch.pickaxeTier,
          armorTier: ch.armorTier,
          weaponTier: ch.weaponTier,
          crouching: false,
          pvpEnabled: pvpEnabledRef.current,
        };
        if (isHostingRef.current) {
          mpClientRef.current?.send({ type: 'world:host', world: wd, player: playerPayload });
        } else {
          mpClientRef.current?.send({
            type: 'world:join',
            inviteCode: wd.inviteCode,
            player: playerPayload,
          });
        }
        showToast('Reconnected to live co-op factory!', 'info');
      },
      onJoined: (clientId, room) => {
        localClientIdRef.current = clientId;
        const ch = characterRef.current;
        const alreadyInSameWorld = worldRef.current?.id === room.world.id;
        if (!alreadyInSameWorld) {
          let resolvedSpawn: PersonalSpawnPoint | null = null;
          let joinedWorld = room.world;
          if (ch) {
            if (joinedWorld.mapType === 'skyblock') {
              const ensured = ensureSkyblockPlayerIsland(joinedWorld, ch.uid, ch.characterName);
              joinedWorld = ensured.world;
            }
            const hydrated = hydrateCharacterForWorld(ch, joinedWorld);
            characterRef.current = hydrated;
            setCharacter(hydrated);
            resolvedSpawn = getSavedPersonalSpawnForWorld(ch.uid, joinedWorld);
            personalSpawnRef.current = resolvedSpawn;
            setPersonalSpawn(resolvedSpawn);
          }
          const skyOwnClaim =
            joinedWorld.mapType === 'skyblock' && ch
              ? joinedWorld.claims.find((c) => c.ownerId === ch.uid)
              : null;
          const validResolvedSpawn =
            resolvedSpawn &&
            (joinedWorld.mapType !== 'skyblock' ||
              getSurfaceHeight(
                joinedWorld.seed,
                Math.floor(resolvedSpawn.x),
                Math.floor(resolvedSpawn.z),
                'skyblock'
              ) >= -6 ||
              Boolean(
                joinedWorld.voxelDeltas[
                  voxelKey(Math.floor(resolvedSpawn.x), 0, Math.floor(resolvedSpawn.z))
                ]
              ))
              ? resolvedSpawn
              : null;
          const entryX = validResolvedSpawn
            ? validResolvedSpawn.x
            : skyOwnClaim
              ? skyOwnClaim.minX + (skyOwnClaim.sizeX || 24) / 2 + 0.5
              : joinedWorld.spawnX;
          const entryZ = validResolvedSpawn
            ? validResolvedSpawn.z
            : skyOwnClaim
              ? skyOwnClaim.minZ + (skyOwnClaim.sizeZ || 24) / 2 + 0.5
              : joinedWorld.spawnZ;
          const entryY = validResolvedSpawn
            ? joinedWorld.mapType === 'skyblock'
              ? Math.max(validResolvedSpawn.y, 1.5)
              : joinedWorld.mapType === 'oneblock'
                ? Math.max(validResolvedSpawn.y, 2.3)
                : Math.max(
                    validResolvedSpawn.y,
                    getSurfaceHeight(
                      joinedWorld.seed,
                      Math.floor(validResolvedSpawn.x),
                      Math.floor(validResolvedSpawn.z),
                      joinedWorld.mapType
                    ) + 1.2
                  )
            : joinedWorld.mapType === 'skyblock'
              ? 1.5
              : joinedWorld.mapType === 'oneblock'
                ? 2.3
                : joinedWorld.spawnY;
          const initialChunks = getClosestChunkKeys(entryX, entryZ, MAX_ACTIVE_CHUNKS);
          setActiveChunkKeys(initialChunks);
          setPlayerPos({ x: entryX, y: entryY, z: entryZ, yaw: 0 });
          setDayNight(
            getDayNightState(
              Date.now(),
              joinedWorld.createdAtMs,
              joinedWorld.seed,
              joinedWorld.timeOffsetMs || 0
            )
          );
          setActiveWorld({
            ...joinedWorld,
            exploredChunks:
              joinedWorld.exploredChunks && joinedWorld.exploredChunks.length > 0
                ? joinedWorld.exploredChunks
                : initialChunks,
          });
          if (
            joinedWorld.mapType !== 'skyblock' &&
            joinedWorld.mapType !== 'oneblock' &&
            joinedWorld.mapType !== 'lobby'
          ) {
            setShowCharacterCreationModal(true);
          }
        } else {
          setActiveWorld((prev) =>
            prev
              ? {
                  ...prev,
                  accessMode: room.world.accessMode,
                  inviteCode: room.world.inviteCode,
                }
              : room.world
          );
        }
        setRemotePlayers(room.players);
        setChatMessages(room.chat);
        const joinedSleepIds = room.sleepingClientIds || [];
        setSleepStatus({
          sleepingClientIds: joinedSleepIds,
          totalPlayers: Math.max(1, room.players.length),
          sleepingNames: room.players
            .filter((p) => joinedSleepIds.includes(p.clientId))
            .map((p) => p.name),
        });
        setIsMultiplayerSession(true);
        setHostLeftLobbyMessage(null);
        if (!isHostingRef.current && characterRef.current) {
          mpClientRef.current?.send({
            type: 'player:sync_state',
            state: extractWorldPlayerState(characterRef.current, personalSpawnRef.current),
          });
        }
      },
      onState: (room) => {
        setActiveWorld((prev) => ({
          ...room.world,
          exploredChunks:
            prev &&
            prev.id === room.world.id &&
            prev.exploredChunks &&
            prev.exploredChunks.length > (room.world.exploredChunks?.length || 0)
              ? prev.exploredChunks
              : room.world.exploredChunks,
          playerStates:
            prev && prev.id === room.world.id && prev.playerStates
              ? { ...room.world.playerStates, ...prev.playerStates }
              : room.world.playerStates,
          tradeOffers:
            room.world.tradeOffers && room.world.tradeOffers.length > 0
              ? room.world.tradeOffers
              : prev && prev.id === room.world.id
                ? prev.tradeOffers
                : room.world.tradeOffers,
        }));
        setRemotePlayers(room.players);
        setChatMessages(room.chat);
        const stateSleepIds = room.sleepingClientIds || [];
        setSleepStatus({
          sleepingClientIds: stateSleepIds,
          totalPlayers: Math.max(1, room.players.length),
          sleepingNames: room.players
            .filter((p) => stateSleepIds.includes(p.clientId))
            .map((p) => p.name),
        });
        if (
          isSleepingInBedRef.current &&
          localClientIdRef.current &&
          !stateSleepIds.includes(localClientIdRef.current)
        ) {
          isSleepingInBedRef.current = false;
          setIsSleepingInBed(false);
        }
      },
      onLeft: () => {
        localClientIdRef.current = null;
        setIsMultiplayerSession(false);
        setIsHostingMultiplayer(false);
        setRemotePlayers([]);
        isSleepingInBedRef.current = false;
        setIsSleepingInBed(false);
        setSleepStatus({ sleepingClientIds: [], totalPlayers: 1, sleepingNames: [] });
      },
      onMessage: (msg: ServerWsMessage) => {
        if (msg.type === 'player:moved') {
          setRemotePlayers((prev) =>
            prev.map((p) =>
              p.clientId === msg.clientId
                ? {
                    ...p,
                    x: msg.x,
                    y: msg.y,
                    z: msg.z,
                    yaw: msg.yaw,
                    crouching: msg.crouching,
                    heldItem: msg.heldItem,
                  }
                : p
            )
          );
        } else if (msg.type === 'player:laser') {
          engineRef.current?.pulseRemoteLaser(msg.clientId, msg.tx, msg.ty, msg.tz);
        } else if (msg.type === 'player:spell_vfx') {
          engineRef.current?.spawnSpellVfx(msg.spellId, msg.tx, msg.ty, msg.tz, {
            x: msg.x,
            y: msg.y,
            z: msg.z,
          });
        } else if (msg.type === 'player:pvp_updated') {
          setRemotePlayers((prev) =>
            prev.map((p) =>
              p.clientId === msg.clientId ? { ...p, pvpEnabled: msg.pvpEnabled } : p
            )
          );
        } else if (msg.type === 'player:damaged') {
          if (msg.targetClientId === localClientIdRef.current) {
            if (pvpEnabledRef.current) {
              engineRef.current?.triggerHurtCameraShake();
              engineRef.current?.applyPlayerKnockback(msg.knockbackX, msg.knockbackZ);
              handlePlayerDamaged(msg.damage, `${msg.attackerName} (PvP)`);
            }
          } else if (msg.attackerClientId === localClientIdRef.current) {
            showToast(`PvP Hit! Struck opponent for ${msg.damage} dmg.`, 'info');
          }
        } else if (msg.type === 'voxel:updated') {
          const key = voxelKey(msg.delta.x, msg.delta.y, msg.delta.z);
          setActiveWorld((prev) =>
            prev ? { ...prev, voxelDeltas: { ...prev.voxelDeltas, [key]: msg.delta } } : prev
          );
          worldDirtyRef.current = true;
        } else if (msg.type === 'voxel:batch_updated') {
          const patch: Record<string, WorldVoxelDelta> = {};
          for (const d of msg.deltas) {
            patch[voxelKey(d.x, d.y, d.z)] = d;
          }
          setActiveWorld((prev) =>
            prev ? { ...prev, voxelDeltas: { ...prev.voxelDeltas, ...patch } } : prev
          );
          worldDirtyRef.current = true;
        } else if (msg.type === 'cables:updated') {
          setActiveWorld((prev) => (prev ? { ...prev, cables: msg.cables } : prev));
          worldDirtyRef.current = true;
        } else if (msg.type === 'machines:updated') {
          setActiveWorld((prev) =>
            prev
              ? {
                  ...prev,
                  machines: msg.machines,
                  storageInventory: msg.storageInventory ?? prev.storageInventory,
                }
              : prev
          );
          worldDirtyRef.current = true;
        } else if (msg.type === 'storage:updated') {
          setActiveWorld((prev) =>
            prev ? { ...prev, storageInventory: msg.storageInventory } : prev
          );
          worldDirtyRef.current = true;
        } else if (msg.type === 'claims:updated') {
          setActiveWorld((prev) => (prev ? { ...prev, claims: msg.claims } : prev));
          worldDirtyRef.current = true;
        } else if (msg.type === 'waystones:updated') {
          setActiveWorld((prev) => (prev ? { ...prev, waystones: msg.waystones } : prev));
          worldDirtyRef.current = true;
        } else if (msg.type === 'chat:message') {
          setChatMessages((prev) => [...prev.slice(-39), msg.message]);
        } else if (msg.type === 'chest:updated') {
          setActiveWorld((prev) =>
            prev
              ? {
                  ...prev,
                  chestInventories: {
                    ...(prev.chestInventories || {}),
                    [msg.coordKey]: msg.inventory,
                  },
                }
              : prev
          );
          worldDirtyRef.current = true;
        } else if (msg.type === 'world:sleep_status') {
          setSleepStatus({
            sleepingClientIds: msg.sleepingClientIds,
            totalPlayers: Math.max(1, msg.totalPlayers),
            sleepingNames: msg.sleepingNames,
          });
          if (
            isSleepingInBedRef.current &&
            localClientIdRef.current &&
            !msg.sleepingClientIds.includes(localClientIdRef.current)
          ) {
            isSleepingInBedRef.current = false;
            setIsSleepingInBed(false);
          }
        } else if (msg.type === 'world:weather_updated') {
          setActiveWorld((prev) =>
            prev ? { ...prev, weatherOverride: msg.weatherOverride } : prev
          );
          const wdNow = worldRef.current;
          if (wdNow) {
            const dn = getDayNightState(
              Date.now(),
              wdNow.createdAtMs,
              wdNow.seed,
              wdNow.timeOffsetMs || 0,
              msg.weatherOverride
            );
            setDayNight(dn);
            engineRef.current?.updateDayNight(dn);
            lastWeatherKindRef.current = dn.weather.kind;
            gameAudio.setRainAmbience(dn.weather.rainIntensity);
          }
          worldDirtyRef.current = true;
        } else if (msg.type === 'command:exec') {
          if (msg.action === 'give' && msg.itemId && msg.qty) {
            addItemToChar(msg.itemId, msg.qty);
            gameAudio.playPurchase();
            showToast(
              `Received ${msg.qty}× ${ITEMS[msg.itemId]?.name || msg.itemId}${
                msg.byName ? ` (from ${msg.byName})` : ''
              }.`,
              'info'
            );
          } else if (
            msg.action === 'tp' &&
            typeof msg.x === 'number' &&
            typeof msg.y === 'number' &&
            typeof msg.z === 'number'
          ) {
            engineRef.current?.teleportTo(msg.x, msg.y, msg.z);
            gameAudio.playClaimCreated();
            showToast(
              `Teleported to (${Math.floor(msg.x)}, ${Math.floor(msg.y)}, ${Math.floor(msg.z)}).`,
              'info'
            );
          } else if (msg.action === 'heal') {
            mutateCharacter((prev) => ({
              ...prev,
              health: prev.maxHealth,
              hunger: prev.maxHunger ?? 100,
              saturation: 100,
            }));
            if (characterRef.current) {
              const maxM = computeDerivedRpgStats(characterRef.current, activeBuffsRef.current).maxMana;
              manaRef.current = maxM;
              setMana(maxM);
            }
            gameAudio.playPurchase();
            showToast('Restored full Health, Hunger & Mana!', 'info');
          } else if (msg.action === 'feed') {
            mutateCharacter((prev) => ({
              ...prev,
              hunger: prev.maxHunger ?? 100,
              saturation: 100,
            }));
            gameAudio.playPurchase();
            showToast('Restored full Hunger & Saturation!', 'info');
          } else if (msg.action === 'summon' && msg.mobKind) {
            const n = engineRef.current?.summonPassiveMobs(msg.mobKind, msg.count || 1) ?? 0;
            gameAudio.playBlockPlace();
            showToast(`Summoned ${n}× ${PASSIVE_ANIMAL_SPECS[msg.mobKind]?.name || msg.mobKind}!`, 'info');
          } else if (msg.action === 'kill_mobs') {
            const cleared = engineRef.current?.clearHostileMobs() ?? 0;
            gameAudio.playBlockBreak();
            showToast(`Cleared ${cleared} hostile mob(s).`, 'info');
          } else if (msg.action === 'coins' && msg.coins) {
            const amt = msg.coins;
            mutateCharacter((prev) => ({ ...prev, credits: prev.credits + amt }));
            gameAudio.playPurchase();
            showToast(`Granted +${amt.toLocaleString()} Coins!`, 'info');
          }
        } else if (msg.type === 'world:time_updated') {
          setActiveWorld((prev) =>
            prev ? { ...prev, timeOffsetMs: msg.timeOffsetMs } : prev
          );
          const wdNow = worldRef.current;
          if (wdNow) {
            const dn = getDayNightState(
              Date.now(),
              wdNow.createdAtMs,
              wdNow.seed,
              msg.timeOffsetMs,
              wdNow.weatherOverride ?? null
            );
            setDayNight(dn);
            engineRef.current?.updateDayNight(dn);
          }
          worldDirtyRef.current = true;
          if (msg.sleptToDay) {
            isSleepingInBedRef.current = false;
            setIsSleepingInBed(false);
            setSleepStatus({
              sleepingClientIds: [],
              totalPlayers: Math.max(1, remotePlayersRef.current.length),
              sleepingNames: [],
            });
            mutateCharacter((prev) => ({
              ...prev,
              health: Math.min(prev.maxHealth, prev.health + 25),
              hunger: Math.min(prev.maxHunger ?? 100, (prev.hunger ?? 100) + 15),
            }));
            gameAudio.playPurchase();
            showToast(
              remotePlayersRef.current.length > 1
                ? 'All players slept — Good morning! It is now Day.'
                : 'Slept through the night — Good morning! It is now Day.',
              'info'
            );
          }
          worldDirtyRef.current = true;
        } else if (msg.type === 'player:state_updated') {
          if (worldRef.current) {
            worldRef.current = {
              ...worldRef.current,
              playerStates: {
                ...(worldRef.current.playerStates || {}),
                [msg.uid]: msg.state,
              },
            };
          }
          setActiveWorld((prev) =>
            prev
              ? {
                  ...prev,
                  playerStates: {
                    ...(prev.playerStates || {}),
                    [msg.uid]: msg.state,
                  },
                }
              : prev
          );
          worldDirtyRef.current = true;
        } else if (msg.type === 'world:host_autosaved') {
          persistLocalSnapshot();
          if (characterRef.current) {
            void saveCharacterToCloud(characterRef.current, true).catch(() => {});
          }
          setAutoSaveLabel(msg.savedAtLabel);
        } else if (msg.type === 'world:host_left') {
          if (worldRef.current && msg.world) {
            worldRef.current = {
              ...msg.world,
              playerStates: {
                ...(msg.world.playerStates || {}),
                ...(worldRef.current.playerStates || {}),
              },
            };
          }
          persistLocalSnapshot();
          void flushAutoSave(true);
          gameAudio.stopRainAmbience();
          lastWeatherKindRef.current = null;
          mpClientRef.current?.disconnect();
          setOpenMachineId(null);
          setShowClaimModal(false);
          setShowShopModal(false);
          setWorkbenchMode({ open: false, is3x3: false, initialTab: 'crafting' });
          setOpenContainer(null);
          setShowMultiplayerModal(false);
          setShowClassWorkersModal(false);
          setShowRpgModal(false);
          setShowGameHubModal(false);
          setShowFtbOverviewModal(false);
          setShowAe2WirelessModal(false);
          setShowServerPluginsModal(false);
          setShowWaystonesModal(false);
          setFtbBookMode(null);
          setShowCharacterCreationModal(false);
          isSleepingInBedRef.current = false;
          setIsSleepingInBed(false);
          setSleepStatus({ sleepingClientIds: [], totalPlayers: 1, sleepingNames: [] });
          setActiveWorld(null);
          personalSpawnRef.current = null;
          setPersonalSpawn(null);
          localClientIdRef.current = null;
          setIsMultiplayerSession(false);
          setIsHostingMultiplayer(false);
          setRemotePlayers([]);
          setChatMessages([]);
          const exitMsg = `Host ${msg.hostName} has left the game — World progress was auto-saved for all players and you were returned to the lobby.`;
          setHostLeftLobbyMessage(exitMsg);
          showToast(exitMsg, 'info');
        } else if (msg.type === 'notice') {
          if (msg.tone === 'claim_locked') gameAudio.playClaimLocked();
          showToast(msg.message, msg.tone);
        }
      },
    });
    mpClientRef.current = client;
    return client;
  }, [addItemToChar, flushAutoSave, handlePlayerDamaged, mutateCharacter, persistLocalSnapshot, showToast]);

  const handleLaunchWorld = async (
    world: WorldData,
    hostMultiplayer: boolean,
    skipCharacterModal = false
  ) => {
    const ch = characterRef.current;
    if (!ch) return;

    setShowWorldHubModal(false);
    const hydrated = hydrateCharacterForWorld(ch, world);
    characterRef.current = hydrated;
    setCharacter(hydrated);

    let preparedWorld = world;
    let skySpawn: { x: number; y: number; z: number } | null = null;
    if (preparedWorld.mapType === 'skyblock') {
      const ensured = ensureSkyblockPlayerIsland(
        preparedWorld,
        hydrated.uid,
        hydrated.characterName
      );
      preparedWorld = ensured.world;
      skySpawn = { x: ensured.spawnX, y: ensured.spawnY + 0.5, z: ensured.spawnZ };
    } else if (preparedWorld.mapType === 'oneblock') {
      const originKey = `${ONEBLOCK_ORIGIN.x},${ONEBLOCK_ORIGIN.y},${ONEBLOCK_ORIGIN.z}`;
      const obState = preparedWorld.oneBlockState || createInitialOneBlockState();
      if (!preparedWorld.voxelDeltas[originKey] || preparedWorld.voxelDeltas[originKey].kind === 'air') {
        preparedWorld = {
          ...preparedWorld,
          oneBlockState: obState,
          voxelDeltas: {
            ...preparedWorld.voxelDeltas,
            [originKey]: {
              x: ONEBLOCK_ORIGIN.x,
              y: ONEBLOCK_ORIGIN.y,
              z: ONEBLOCK_ORIGIN.z,
              kind: obState.currentBlockKind || 'grass',
              dimensionId: 'overworld',
            },
          },
        };
      }
      skySpawn = { x: 0.5, y: 2.3, z: 0.5 };
    }

    const rawResolvedSpawn = getSavedPersonalSpawnForWorld(ch.uid, preparedWorld);
    const resolvedSpawn =
      rawResolvedSpawn &&
      preparedWorld.mapType !== 'oneblock' &&
      (preparedWorld.mapType !== 'skyblock' ||
        getSurfaceHeight(
          preparedWorld.seed,
          Math.floor(rawResolvedSpawn.x),
          Math.floor(rawResolvedSpawn.z),
          'skyblock'
        ) >= -6 ||
        Boolean(
          preparedWorld.voxelDeltas[
            voxelKey(Math.floor(rawResolvedSpawn.x), 0, Math.floor(rawResolvedSpawn.z))
          ]
        ))
        ? rawResolvedSpawn
        : null;
    personalSpawnRef.current = resolvedSpawn;
    setPersonalSpawn(resolvedSpawn);
    setPinnedQuestId((prev) =>
      preparedWorld.mapType === 'skyblock'
        ? prev?.startsWith('sb_')
          ? prev
          : 'sb_c1_timber_crook'
        : prev?.startsWith('ult_') || prev?.startsWith('aio_')
          ? prev
          : 'ult_rubber_circuit'
    );
    const entryX = resolvedSpawn
      ? resolvedSpawn.x
      : skySpawn
        ? skySpawn.x
        : preparedWorld.spawnX;
    const entryZ = resolvedSpawn
      ? resolvedSpawn.z
      : skySpawn
        ? skySpawn.z
        : preparedWorld.spawnZ;
    const entryY = resolvedSpawn
      ? preparedWorld.mapType === 'skyblock'
        ? Math.max(resolvedSpawn.y, 1.5)
        : Math.max(
            resolvedSpawn.y,
            getSurfaceHeight(
              preparedWorld.seed,
              Math.floor(resolvedSpawn.x),
              Math.floor(resolvedSpawn.z),
              preparedWorld.mapType
            ) + 1.2
          )
      : skySpawn
        ? skySpawn.y
        : preparedWorld.spawnY;

    const initialChunks = getClosestChunkKeys(entryX, entryZ, MAX_ACTIVE_CHUNKS);
    const seededWorld: WorldData = {
      ...preparedWorld,
      exploredChunks:
        preparedWorld.exploredChunks && preparedWorld.exploredChunks.length > 0
          ? preparedWorld.exploredChunks
          : initialChunks,
    };
    setActiveChunkKeys(initialChunks);
    setPlayerPos({ x: entryX, y: entryY, z: entryZ, yaw: 0 });
    setDayNight(
      getDayNightState(
        Date.now(),
        preparedWorld.createdAtMs,
        preparedWorld.seed,
        preparedWorld.timeOffsetMs || 0
      )
    );
    setHoverTarget(null);

    if (!hostMultiplayer) {
      mpClientRef.current?.disconnect();
      setIsMultiplayerSession(false);
      setIsHostingMultiplayer(false);
      setRemotePlayers([]);
      setChatMessages([]);
      setActiveWorld(seededWorld);
      if (
        !skipCharacterModal &&
        seededWorld.mapType !== 'skyblock' &&
        seededWorld.mapType !== 'oneblock' &&
        seededWorld.mapType !== 'lobby'
      ) {
        setShowCharacterCreationModal(true);
      }
      return;
    }

    try {
      const client = createMpClient();
      await client.connect();
      setIsHostingMultiplayer(true);
      client.send({
        type: 'world:host',
        world: seededWorld,
        player: {
          uid: hydrated.uid,
          name: hydrated.characterName,
          appearance: hydrated.appearance,
          x: entryX,
          y: entryY,
          z: entryZ,
          yaw: 0,
          heldItem: hydrated.hotbar[hydrated.selectedSlot],
          pickaxeTier: hydrated.pickaxeTier,
          armorTier: hydrated.armorTier,
          weaponTier: hydrated.weaponTier,
          crouching: false,
          pvpEnabled: pvpEnabledRef.current,
        },
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not host world.', 'error');
    }
  };

  const handleJoinByCode = async (inviteCode: string) => {
    const ch = characterRef.current;
    if (!ch) return;
    const fresh = createFreshWorldPlayerState();
    try {
      const client = createMpClient();
      await client.connect();
      setIsHostingMultiplayer(false);
      client.send({
        type: 'world:join',
        inviteCode,
        player: {
          uid: ch.uid,
          name: ch.characterName,
          appearance: ch.appearance,
          x: 0.5,
          y: 4,
          z: 0.5,
          yaw: 0,
          heldItem: fresh.hotbar[fresh.selectedSlot],
          pickaxeTier: fresh.pickaxeTier,
          armorTier: fresh.armorTier,
          weaponTier: fresh.weaponTier,
          crouching: false,
          pvpEnabled: pvpEnabledRef.current,
        },
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not join world.', 'error');
    }
  };

  const handleStartHostingLive = async (accessMode: WorldAccessMode) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const pos = engineRef.current?.getPlayerPosition() || { x: wd.spawnX, y: wd.spawnY, z: wd.spawnZ };
    const updatedWorld: WorldData = { ...wd, accessMode };
    setActiveWorld(updatedWorld);
    worldDirtyRef.current = true;
    try {
      const client = createMpClient();
      await client.connect();
      setIsHostingMultiplayer(true);
      client.send({
        type: 'world:host',
        world: updatedWorld,
        player: {
          uid: ch.uid,
          name: ch.characterName,
          appearance: ch.appearance,
          x: pos.x,
          y: pos.y,
          z: pos.z,
          yaw: 0,
          heldItem: ch.hotbar[ch.selectedSlot],
          pickaxeTier: ch.pickaxeTier,
          armorTier: ch.armorTier,
          weaponTier: ch.weaponTier,
          crouching: false,
          pvpEnabled: pvpEnabledRef.current,
        },
      });
      showToast(`Live Co-op Server opened! Invite Code: ${updatedWorld.inviteCode}`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not open co-op server.', 'error');
    }
  };

  const handleUpdateLiveAccessMode = (accessMode: WorldAccessMode) => {
    setActiveWorld((prev) => (prev ? { ...prev, accessMode } : prev));
    worldDirtyRef.current = true;
    if (isMultiplayerRef.current) {
      mpClientRef.current?.send({ type: 'world:settings', accessMode });
    }
    showToast(
      `Room visibility set to ${
        accessMode === 'public'
          ? 'Public Server Browser'
          : accessMode === 'friends'
            ? 'Friends (Invite Code)'
            : 'Private'
      }.`,
      'info'
    );
  };

  const handleTeleportToPlayer = (target: RemotePlayer) => {
    const wd = worldRef.current;
    if (!wd) return;
    const safeY =
      wd.mapType === 'skyblock'
        ? Math.max(target.y, 1.5)
        : wd.mapType === 'oneblock'
          ? Math.max(target.y, 2.3)
          : Math.max(
              target.y,
              getSurfaceHeight(wd.seed, Math.floor(target.x), Math.floor(target.z), wd.mapType) + 1.2
            );
    engineRef.current?.teleportTo(target.x + 1.2, safeY, target.z + 1.2);
    gameAudio.playClaimCreated();
    showToast(`Teleported to ${target.name} (${Math.floor(target.x)}, ${Math.floor(target.z)}).`, 'info');
  };

  const pushLocalSystemChat = useCallback((text: string) => {
    const sysMsg: RoomChatMessage = {
      id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      senderUid: 'system',
      senderName: 'World Console',
      text,
      timestampMs: Date.now(),
      system: true,
    };
    setChatMessages((prev) => [...prev.slice(-39), sysMsg]);
  }, []);

  const handleUpdateWorldMode = useCallback(
    (nextMode: WorldMode) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd || !ch) return;
      if (!isPlayerOp(wd, ch)) {
        showToast(
          'Permission denied: Ask the World Owner to grant you OP or Creative Mode.',
          'error'
        );
        pushLocalSystemChat(
          '🔒 Permission denied: Ask the World Owner to grant you OP or Creative Mode.'
        );
        return;
      }
      const isOwner = isPlayerWorldOwner(wd, ch);
      if (isMultiplayerRef.current) {
        if (isOwner) {
          mpClientRef.current?.send({ type: 'world:settings', mode: nextMode });
        } else {
          mpClientRef.current?.send({
            type: 'world:command',
            command: `/gamemode ${nextMode === 'peaceful' ? 'creative' : 'survival'}`,
          });
        }
      } else {
        setActiveWorld((prev) => {
          if (!prev) return prev;
          const overrides = { ...(prev.playerGameModes || {}) };
          delete overrides[ch.uid];
          return { ...prev, mode: nextMode, playerGameModes: overrides };
        });
        worldDirtyRef.current = true;
        pushLocalSystemChat(
          `⚡ Game mode set to ${nextMode === 'peaceful' ? 'FTB Creative Mode' : 'Survival Mode'}.`
        );
      }
      if (nextMode === 'peaceful') {
        setOpModeEnabled(true);
      }
      gameAudio.playPurchase();
      showToast(
        isOwner
          ? `Switched world mode to ${nextMode === 'peaceful' ? 'FTB Creative Mode' : 'Survival Mode'}!`
          : `Switched your gamemode to ${nextMode === 'peaceful' ? 'FTB Creative Mode' : 'Survival Mode'}!`,
        'info'
      );
    },
    [isPlayerOp, isPlayerWorldOwner, pushLocalSystemChat, showToast]
  );

  const handleToggleOpMode = useCallback(() => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    if (!isPlayerOp(wd, ch)) {
      showToast('Permission denied: Ask the World Owner to grant you OP.', 'error');
      pushLocalSystemChat('🔒 Permission denied: Ask the World Owner to grant you OP.');
      return;
    }
    const nextOp = !opModeEnabledRef.current;
    setOpModeEnabled(nextOp);
    gameAudio.playPurchase();
    pushLocalSystemChat(
      nextOp
        ? '👑 FTB OP Cheat Mode ENABLED (JEI Item Spawner, OP Flight & Admin Tools unlocked).'
        : '🛡️ FTB OP Cheat Mode DISABLED.'
    );
    showToast(
      nextOp ? 'FTB OP Cheat Mode Enabled!' : 'FTB OP Cheat Mode Disabled.',
      'info'
    );
  }, [isPlayerOp, pushLocalSystemChat, showToast]);

  const handleOpSpawnItem = useCallback(
    (itemId: ResourceItemId, qty: number) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd || !ch) return;
      const isEffCreative = getEffectivePlayerMode(wd, ch) === 'peaceful';
      const hasOp = isPlayerOp(wd, ch);
      if (!isEffCreative && !hasOp) {
        showToast(
          'Permission denied: Ask the World Owner to grant you OP or Creative Mode.',
          'error'
        );
        return;
      }
      if (!isEffCreative && !opModeEnabledRef.current) {
        showToast('Enable OP Cheat Mode (/op) or Creative Mode first to spawn items from JEI.', 'error');
        return;
      }
      const spawnQty = Math.max(1, Math.min(256, Math.floor(qty)));
      addItemToChar(itemId, spawnQty);
      const eqSpec = getEquipmentItemSpec(itemId);
      if (eqSpec) {
        mutateCharacter((prev) => {
          const nextDur = { ...(prev.gearDurability || {}) };
          delete nextDur[itemId];
          return {
            ...prev,
            gearDurability: nextDur,
            jetpackEnergy:
              itemId === 'flux_jetpack' ? (prev.maxJetpackEnergy ?? 12000) : prev.jetpackEnergy,
          };
        });
      }
      gameAudio.playPurchase();
      showToast(`JEI Spawned +${spawnQty}× ${ITEMS[itemId]?.name || itemId}!`, 'info');
    },
    [addItemToChar, getEffectivePlayerMode, isPlayerOp, mutateCharacter, showToast]
  );

  const handleAdminSetTime = useCallback(
    (target: 'day' | 'night' | 'dawn' | 'dusk') => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd || !ch) return;
      if (!isPlayerOp(wd, ch)) {
        showToast('Permission denied: You must be the World Owner or granted OP to change time.', 'error');
        return;
      }
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'world:command', command: `/time set ${target}` });
        return;
      }
      const nowMs = Date.now();
      const nextOffset = computeTimeOffsetForTarget(
        nowMs,
        wd.createdAtMs,
        wd.timeOffsetMs || 0,
        target
      );
      const nextDay = getDayNightState(
        nowMs,
        wd.createdAtMs,
        wd.seed,
        nextOffset,
        wd.weatherOverride ?? null
      );
      setDayNight(nextDay);
      engineRef.current?.updateDayNight(nextDay);
      setActiveWorld((prev) => (prev ? { ...prev, timeOffsetMs: nextOffset } : prev));
      worldDirtyRef.current = true;
      gameAudio.playPurchase();
      const label = target.charAt(0).toUpperCase() + target.slice(1);
      pushLocalSystemChat(`☀️ Set world time to ${label}.`);
      showToast(`World time set to ${label}!`, 'info');
    },
    [isPlayerOp, pushLocalSystemChat, showToast]
  );

  const handleAdminSetWeather = useCallback(
    (nextWeather: WeatherKind | null) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd || !ch) return;
      if (!isPlayerWorldOwner(wd, ch)) {
        showToast('Permission denied: Only the World Owner can set world weather.', 'error');
        pushLocalSystemChat('🔒 Permission denied: Only the World Owner can set world weather.');
        return;
      }
      if (isMultiplayerRef.current) {
        const arg =
          nextWeather === null
            ? 'auto'
            : nextWeather === 'light_rain'
              ? 'rain'
              : nextWeather;
        mpClientRef.current?.send({ type: 'world:command', command: `/weather ${arg}` });
        return;
      }
      const nextDay = getDayNightState(
        Date.now(),
        wd.createdAtMs,
        wd.seed,
        wd.timeOffsetMs || 0,
        nextWeather
      );
      setDayNight(nextDay);
      engineRef.current?.updateDayNight(nextDay);
      lastWeatherKindRef.current = nextDay.weather.kind;
      gameAudio.setRainAmbience(nextDay.weather.rainIntensity);
      setActiveWorld((prev) => (prev ? { ...prev, weatherOverride: nextWeather } : prev));
      worldDirtyRef.current = true;
      gameAudio.playPurchase();
      const label =
        nextWeather === null
          ? 'Auto Cycle'
          : nextWeather === 'light_rain'
            ? 'Rain'
            : nextWeather === 'fog'
              ? 'Fog'
              : 'Clear';
      pushLocalSystemChat(`🌤️ Weather set to ${label}.`);
      showToast(`Weather set to ${label}!`, 'info');
    },
    [isPlayerWorldOwner, pushLocalSystemChat, showToast]
  );

  const handleSetWorldAdmin = useCallback(
    (targetUid: string, targetName: string, isAdmin: boolean) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd || !ch) return;
      if (!isPlayerWorldOwner(wd, ch)) {
        showToast('Only the World Owner can grant or revoke OP on other players.', 'error');
        return;
      }
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({
          type: 'world:set_admin',
          targetUid,
          targetName,
          isAdmin,
        });
      } else {
        setActiveWorld((prev) => {
          if (!prev) return prev;
          const set = new Set(prev.adminUids || []);
          if (isAdmin) set.add(targetUid);
          else set.delete(targetUid);
          return { ...prev, adminUids: Array.from(set).slice(0, 24) };
        });
        worldDirtyRef.current = true;
      }
      gameAudio.playPurchase();
      showToast(
        isAdmin
          ? `Granted OP (Admin) to ${targetName}.`
          : `Revoked OP (Admin) from ${targetName}.`,
        'info'
      );
    },
    [isPlayerWorldOwner, showToast]
  );

  const handleSetPlayerGameMode = useCallback(
    (targetUid: string, targetName: string, mode: WorldMode | null) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd || !ch) return;
      if (!isPlayerWorldOwner(wd, ch)) {
        showToast('Only the World Owner can set another player’s gamemode.', 'error');
        return;
      }
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({
          type: 'world:set_gamemode',
          targetUid,
          targetName,
          mode,
        });
      } else {
        setActiveWorld((prev) => {
          if (!prev) return prev;
          const overrides = { ...(prev.playerGameModes || {}) };
          if (targetUid === prev.ownerId && mode !== null) {
            delete overrides[targetUid];
            return { ...prev, mode, playerGameModes: overrides };
          }
          if (mode === null) delete overrides[targetUid];
          else overrides[targetUid] = mode;
          return { ...prev, playerGameModes: overrides };
        });
        worldDirtyRef.current = true;
      }
      gameAudio.playPurchase();
      showToast(
        mode === null
          ? `Reset ${targetName}’s gamemode to world default.`
          : `Set ${targetName}’s gamemode to ${mode === 'peaceful' ? 'Creative' : 'Survival'}!`,
        'info'
      );
    },
    [isPlayerWorldOwner, showToast]
  );

  const handleSetWorldFly = useCallback(
    (targetUid: string | 'all', enabled: boolean | null, targetName?: string) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd || !ch) return;
      if (isMultiplayerRef.current && wd.ownerId !== ch.uid) {
        showToast('Only the World Owner can turn Fly ON or OFF for players.', 'error');
        return;
      }
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({
          type: 'world:set_fly',
          targetUid,
          targetName,
          enabled,
        });
      } else {
        setActiveWorld((prev) => {
          if (!prev) return prev;
          if (targetUid === 'all') {
            return { ...prev, flyAllAllowed: enabled, flyPlayerOverrides: {} };
          }
          const overrides = { ...(prev.flyPlayerOverrides || {}) };
          if (typeof enabled === 'boolean') overrides[targetUid] = enabled;
          else delete overrides[targetUid];
          return { ...prev, flyPlayerOverrides: overrides };
        });
        worldDirtyRef.current = true;
        const msg =
          enabled === null
            ? '🕊️ Reset Fly permissions to mode defaults (Creative ON, Survival OFF).'
            : targetUid === 'all'
              ? `🕊️ Turned Fly ${enabled ? 'ON' : 'OFF'} for all players.`
              : `🕊️ Turned Fly ${enabled ? 'ON' : 'OFF'} for ${targetName || ch.characterName}.`;
        pushLocalSystemChat(msg);
      }
      gameAudio.playPurchase();
      showToast(
        enabled === null
          ? 'Fly reset to mode default (Creative ON, Survival OFF).'
          : targetUid === 'all'
            ? `Fly turned ${enabled ? 'ON' : 'OFF'} for all players!`
            : `Fly turned ${enabled ? 'ON' : 'OFF'} for ${targetName || ch.characterName}!`,
        'info'
      );
    },
    [pushLocalSystemChat, showToast]
  );

  const handleClaimKit = useCallback(
    (rawKitId?: string) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd || !ch) return;

      const activeJobsList = getEffectiveActiveJobs(ch);
      const primaryActiveJob = activeJobsList[0] || normalizeToFtbJobId(ch.playerClass || 'crafter');
      const cleanedId = (rawKitId || '').trim().toLowerCase();
      const normalizedKitId: JobRoleId =
        cleanedId === '' || cleanedId === 'starter'
          ? primaryActiveJob
          : cleanedId === 'tinker'
            ? 'farmer'
            : cleanedId === 'jetpack'
              ? 'crafter'
              : normalizeToFtbJobId(cleanedId);

      const kit =
        ESSENTIALSX_KITS.find((k) => k.id === normalizedKitId) ||
        ESSENTIALSX_KITS.find((k) => k.requiredJobId === primaryActiveJob) ||
        ESSENTIALSX_KITS[0];

      const claimedMap: Record<string, number> = {
        ...(ch.kitCooldowns || {}),
        ...(ch.claimedKitTimestamps || {}),
      };
      const alreadyClaimedKit = ESSENTIALSX_KITS.find((k) => (claimedMap[k.id] || 0) > 0);
      if (alreadyClaimedKit) {
        gameAudio.playClaimLocked();
        const msg = `You can only claim 1 Server Kit per world! You already claimed "${alreadyClaimedKit.name}" in this world.`;
        pushLocalSystemChat(`⚠️ ${msg}`);
        showToast(msg, 'error');
        return;
      }

      // Starter kits are unlocked for all classes/jobs (1 kit per world)

      const nowTs = Date.now();
      const nextClaimedMap: Record<string, number> = {
        ...claimedMap,
        [kit.id]: nowTs,
      };

      mutateCharacter((prev) => {
        const nextInv = { ...prev.inventory };
        const nextHotbar = [...prev.hotbar];
        let grantedJetpack = false;
        for (const item of kit.items) {
          nextInv[item.itemId] = (nextInv[item.itemId] || 0) + item.qty;
          if (!nextHotbar.includes(item.itemId)) {
            const emptyIdx = nextHotbar.findIndex((s) => s === null);
            if (emptyIdx !== -1) {
              nextHotbar[emptyIdx] = item.itemId;
            }
          }
          if (item.itemId === 'flux_jetpack') {
            grantedJetpack = true;
          }
        }
        return {
          ...prev,
          inventory: nextInv,
          hotbar: nextHotbar,
          jetpackEnergy: grantedJetpack
            ? Math.max(prev.jetpackEnergy ?? 0, prev.maxJetpackEnergy ?? 12000)
            : prev.jetpackEnergy,
          kitCooldowns: nextClaimedMap,
          claimedKitTimestamps: nextClaimedMap,
          updatedAtMs: nowTs,
        };
      });

      worldDirtyRef.current = true;
      gameAudio.playPurchase();
      pushLocalSystemChat(
        `🎁 Claimed ${kit.requiredJobName} Job Kit "${kit.name}" (1/1 Kit for world "${wd.name}")!`
      );
      showToast(`Claimed ${kit.name}! (1/1 Kit for this world)`, 'info');
    },
    [mutateCharacter, pushLocalSystemChat, showToast]
  );

  const handleSendChatOrCommand = useCallback(
    (rawText: string) => {
      const text = rawText.trim();
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!text || !wd || !ch) return;

      if (!text.startsWith('/')) {
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'chat:send', text });
        } else {
          setChatMessages((prev) => [
            ...prev.slice(-39),
            {
              id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              senderUid: ch.uid,
              senderName: ch.characterName,
              text,
              timestampMs: Date.now(),
            },
          ]);
        }
        return;
      }

      const parts = text.slice(1).trim().split(/\s+/).filter(Boolean);
      const cmd = (parts[0] || '').toLowerCase();
      const args = parts.slice(1);

      if ((cmd === 'help' || cmd === '?') && !isMultiplayerRef.current) {
        pushLocalSystemChat(
          'FTB & Plugin Commands: /lobby (Return to 3D Portal Lobby) · /sethome [name] · /home [name] · /delhome [name] · /back · /rtp · /kit · /warp · /spawn · /bal · /ah · /gamemode <creative|survival> · /time set <day|night>'
        );
        return;
      }

      if (cmd === 'lobby' || cmd === 'hub') {
        void handleReturnToLobbyRef.current();
        return;
      }

      if (cmd === 'sethome') {
        const homeName = (args[0] || 'base').toLowerCase().slice(0, 18);
        const pos = engineRef.current?.getPlayerPosition() || playerPosRef.current;
        mutateCharacter((prev) => {
          const existing = (prev.savedHomes || []).filter((h) => h.name.toLowerCase() !== homeName);
          if (existing.length >= 3) {
            showToast('Maximum 3 EssentialsX homes reached. Delete one first with /delhome <name>.', 'error');
            return prev;
          }
          return {
            ...prev,
            savedHomes: [
              ...existing,
              {
                name: homeName,
                x: pos.x,
                y: pos.y,
                z: pos.z,
                dimensionId: activeDimensionRef.current,
              },
            ],
          };
        });
        gameAudio.playClaimCreated();
        pushLocalSystemChat(`🏠 Set EssentialsX home "${homeName}" at (${Math.floor(pos.x)}, ${Math.floor(pos.y)}, ${Math.floor(pos.z)}).`);
        showToast(`Set home "${homeName}"! Use /home ${homeName} anytime.`, 'info');
        return;
      }

      if (cmd === 'home') {
        const homeName = (args[0] || 'base').toLowerCase();
        const homes = ch.savedHomes || [];
        const match = homes.find((h) => h.name.toLowerCase() === homeName) || homes[0];
        if (!match) {
          pushLocalSystemChat('No saved home found. Stand at your base and run /sethome base.');
          showToast('No saved home yet! Run /sethome base first.', 'error');
          return;
        }
        const curPos = engineRef.current?.getPlayerPosition() || playerPosRef.current;
        mutateCharacter((prev) => ({
          ...prev,
          lastLocationBeforeTp: {
            x: curPos.x,
            y: curPos.y,
            z: curPos.z,
            dimensionId: activeDimensionRef.current,
          },
        }));
        engineRef.current?.teleportTo(match.x, match.y, match.z);
        gameAudio.playClaimCreated();
        pushLocalSystemChat(`✨ Teleported to home "${match.name}".`);
        showToast(`Teleported to home "${match.name}".`, 'info');
        return;
      }

      if (cmd === 'delhome') {
        const homeName = (args[0] || 'base').toLowerCase();
        mutateCharacter((prev) => ({
          ...prev,
          savedHomes: (prev.savedHomes || []).filter((h) => h.name.toLowerCase() !== homeName),
        }));
        pushLocalSystemChat(`Removed home "${homeName}".`);
        return;
      }

      if (cmd === 'back') {
        const backLoc = ch.lastLocationBeforeTp;
        if (!backLoc) {
          pushLocalSystemChat('No previous /back location recorded yet.');
          return;
        }
        engineRef.current?.teleportTo(backLoc.x, backLoc.y, backLoc.z);
        gameAudio.playClaimCreated();
        pushLocalSystemChat(`↩️ Returned to (${Math.floor(backLoc.x)}, ${Math.floor(backLoc.y)}, ${Math.floor(backLoc.z)}).`);
        return;
      }

      if (cmd === 'rtp') {
        if (wd.mapType === 'skyblock' || wd.mapType === 'oneblock' || wd.mapType === 'lobby') {
          pushLocalSystemChat('/rtp is disabled on Skyblock, OneBlock, and Lobby maps.');
          return;
        }
        const curPos = engineRef.current?.getPlayerPosition() || playerPosRef.current;
        const angle = Math.random() * Math.PI * 2;
        const dist = 160 + Math.random() * 280;
        const rx = Math.floor(Math.cos(angle) * dist);
        const rz = Math.floor(Math.sin(angle) * dist);
        const ry = getSurfaceHeight(wd.seed, rx, rz, wd.mapType) + 2;
        mutateCharacter((prev) => ({
          ...prev,
          lastLocationBeforeTp: {
            x: curPos.x,
            y: curPos.y,
            z: curPos.z,
            dimensionId: activeDimensionRef.current,
          },
        }));
        engineRef.current?.teleportTo(rx + 0.5, ry, rz + 0.5);
        gameAudio.playClaimCreated();
        pushLocalSystemChat(`🧭 Wilderness /rtp teleported you to (${rx}, ${ry}, ${rz})!`);
        showToast(`Wilderness /rtp → (${rx}, ${rz})`, 'info');
        return;
      }

      if (cmd === 'kit' || cmd === 'kits') {
        handleClaimKit(args[0] || 'starter');
        return;
      }

      if (cmd === 'ah' || cmd === 'auction') {
        setServerPluginsTab('auction');
        setShowServerPluginsModal(true);
        return;
      }

      if (cmd === 'mcmmo' || cmd === 'skills') {
        setServerPluginsTab('mcmmo');
        setShowServerPluginsModal(true);
        return;
      }

      if (cmd === 'jobs') {
        pushLocalSystemChat('Pure FTB Minecraft has no classes — craft, automate, and progress freely through every mod.');
        showToast('Pure FTB Minecraft has no classes.', 'info');
        return;
      }

      if (cmd === 'warp' || cmd === 'spawn') {
        handleReturnToTown();
        return;
      }

      const isOwnerCmd = isPlayerWorldOwner(wd, ch);
      const isOpCmd = isPlayerOp(wd, ch);

      if (cmd === 'weather' && !isOwnerCmd) {
        pushLocalSystemChat('🔒 Permission denied: Only the World Owner can set world weather.');
        showToast('Permission denied: Only the World Owner can set world weather.', 'error');
        return;
      }

      const isOpProtectedCommand =
        cmd === 'op' ||
        cmd === 'deop' ||
        cmd === 'gamemode' ||
        cmd === 'gm' ||
        cmd === 'time' ||
        cmd === 'day' ||
        cmd === 'night' ||
        cmd === 'give' ||
        cmd === 'tp' ||
        cmd === 'teleport' ||
        cmd === 'heal' ||
        cmd === 'feed' ||
        cmd === 'summon' ||
        cmd === 'kill' ||
        cmd === 'coins' ||
        cmd === 'eco' ||
        cmd === 'xp' ||
        cmd === 'event' ||
        cmd === 'god';

      if (isOpProtectedCommand && !isOpCmd) {
        pushLocalSystemChat(
          '🔒 Permission denied: Ask the World Owner to grant you OP or Creative Mode.'
        );
        showToast(
          'Permission denied: Ask the World Owner to grant you OP or Creative Mode.',
          'error'
        );
        return;
      }

      if ((cmd === 'op' || cmd === 'deop') && isOpCmd) {
        const arg0 = (args[0] || '').toLowerCase();
        if (
          !arg0 ||
          arg0 === 'on' ||
          arg0 === 'off' ||
          arg0 === 'me' ||
          arg0 === ch.characterName.toLowerCase()
        ) {
          const nextOp =
            cmd === 'deop' || arg0 === 'off'
              ? false
              : arg0 === 'on'
                ? true
                : !opModeEnabledRef.current;
          setOpModeEnabled(nextOp);
          gameAudio.playPurchase();
          pushLocalSystemChat(
            nextOp
              ? '👑 FTB OP Cheat Mode ENABLED (JEI Item Spawner, OP Flight & Admin Tools unlocked).'
              : '🛡️ FTB OP Cheat Mode DISABLED.'
          );
          showToast(
            nextOp ? 'FTB OP Cheat Mode Enabled!' : 'FTB OP Cheat Mode Disabled.',
            'info'
          );
          return;
        }
        if (!isOwnerCmd) {
          pushLocalSystemChat('🔒 Permission denied: Only the World Owner can OP or De-OP other players.');
          showToast('Only the World Owner can OP or De-OP other players.', 'error');
          return;
        }
      }

      if (cmd === 'god' && isOpCmd) {
        const curEff = getEffectivePlayerMode(wd, ch);
        handleUpdateWorldMode(curEff === 'peaceful' ? 'survival' : 'peaceful');
        return;
      }

      if (cmd === 'xp' && isOpCmd) {
        const levels = Math.max(1, Math.min(100, Number.parseInt(args[0] || '10', 10) || 10));
        mutateCharacter((prev) => ({
          ...prev,
          level: prev.level + levels,
        }));
        gameAudio.playPurchase();
        pushLocalSystemChat(`✨ Granted +${levels} XP Levels (now Lv.${ch.level + levels}).`);
        showToast(`Granted +${levels} XP Levels!`, 'info');
        return;
      }

      if (cmd === 'event' && isOwnerCmd) {
        const arg0 = (args[0] || 'meteor').toLowerCase();
        if (arg0 === 'clear' || arg0 === 'stop' || arg0 === 'off') {
          handleTriggerWorldEvent('clear');
        } else if (arg0 === 'supply' || arg0 === 'pod' || arg0 === 'airdrop') {
          handleTriggerWorldEvent('supply_pod');
        } else {
          handleTriggerWorldEvent('meteorite');
        }
        return;
      }

      // Multiplayer world/admin slash commands are executed authoritatively on the server!
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'world:command', command: text });
        return;
      }

      if (cmd === 'bal' || cmd === 'balance' || cmd === 'money') {
        pushLocalSystemChat(`💰 Vault Balance: ${ch.credits.toLocaleString()} Coins`);
        return;
      }

      if (cmd === 'fly') {
        if (!localCanFly) {
          pushLocalSystemChat(
            '🪽 FTB Modded Flight requires an Extra Utilities Angel Ring, Flux Jetpack, or Draconic Flight Chestplate (or World Owner OP/Creative Mode).'
          );
          showToast(
            'Craft or equip an Angel Ring, Flux Jetpack, or Draconic Chestplate (or use World Owner OP/Creative Mode) to fly!',
            'error'
          );
          return;
        }
        engineRef.current?.toggleFlying();
        pushLocalSystemChat(`🪽 Toggled FTB Modded Flight (${ftbFlightSource}).`);
        return;
      }

      if (cmd === 'seed') {
        pushLocalSystemChat(`World Seed: ${wd.seed}`);
        return;
      }

      if (cmd === 'list') {
        pushLocalSystemChat(`Online (Solo): ${ch.characterName} [Owner]`);
        return;
      }

      if (cmd === 'admins') {
        pushLocalSystemChat(
          `World Owner: ${wd.ownerName} · OP Cheat Mode: ${opModeEnabledRef.current || wd.mode === 'peaceful' ? 'ACTIVE' : 'OFF'}`
        );
        return;
      }

      if (cmd === 'gamemode' || cmd === 'gm') {
        const modeArg = (args[0] || '').toLowerCase();
        if (modeArg === 'creative' || modeArg === 'c' || modeArg === '1' || modeArg === 'peaceful') {
          handleUpdateWorldMode('peaceful');
          return;
        }
        if (modeArg === 'survival' || modeArg === 's' || modeArg === '0') {
          handleUpdateWorldMode('survival');
          return;
        }
        pushLocalSystemChat('Usage: /gamemode <creative|survival>');
        return;
      }

      if (cmd === 'time' || cmd === 'day' || cmd === 'night') {
        let target: 'day' | 'night' | 'dawn' | 'dusk' | null = null;
        if (cmd === 'day') target = 'day';
        else if (cmd === 'night') target = 'night';
        else {
          const rawArg = (args[0] === 'set' ? args[1] : args[0] || '').toLowerCase();
          if (rawArg === 'day' || rawArg === 'morning' || rawArg === 'noon' || rawArg === '1000') target = 'day';
          else if (rawArg === 'night' || rawArg === 'midnight' || rawArg === '13000') target = 'night';
          else if (rawArg === 'dawn' || rawArg === 'sunrise' || rawArg === '0') target = 'dawn';
          else if (rawArg === 'dusk' || rawArg === 'sunset' || rawArg === '12000') target = 'dusk';
        }
        if (!target) {
          pushLocalSystemChat('Usage: /time set <day|night|dawn|dusk>');
          return;
        }
        handleAdminSetTime(target);
        return;
      }

      if (cmd === 'weather') {
        const wArg = (args[0] || '').toLowerCase();
        let nextWeather: WeatherKind | null | undefined;
        if (wArg === 'clear' || wArg === 'sun') nextWeather = 'clear';
        else if (wArg === 'rain' || wArg === 'light_rain' || wArg === 'storm') nextWeather = 'light_rain';
        else if (wArg === 'fog' || wArg === 'mist') nextWeather = 'fog';
        else if (wArg === 'auto' || wArg === 'reset') nextWeather = null;
        if (nextWeather === undefined) {
          pushLocalSystemChat('Usage: /weather <clear|rain|fog|auto>');
          return;
        }
        handleAdminSetWeather(nextWeather);
        return;
      }

      if (cmd === 'give') {
        const rawItem = (args[0] || '').toLowerCase().replace(/\s+/g, '_');
        if (!rawItem) {
          pushLocalSystemChat('Usage: /give <item_id> [qty] (e.g. /give bed 1, /give chest 2, /give wool 6)');
          return;
        }
        const aliases: Record<string, ResourceItemId> = {
          planks: 'wood_planks',
          oak_planks: 'wood_planks',
          log: 'wood_log',
          wood: 'wood_log',
          cobble: 'cobblestone',
          iron: 'iron_ingot',
          gold: 'gold_ingot',
          copper: 'copper_ingot',
          ration: 'cooked_ration',
          steak: 'cooked_beef',
          porkchop: 'cooked_pork',
          seeds: 'wheat_seeds',
          table: 'crafting_table',
          workbench: 'crafting_table',
          cooker: 'auto_cooker',
          autocooker: 'auto_cooker',
        };
        let resolved: ResourceItemId | null =
          rawItem in ITEMS ? (rawItem as ResourceItemId) : aliases[rawItem] || null;
        if (!resolved) {
          for (const [id, meta] of Object.entries(ITEMS)) {
            if (
              meta.name.toLowerCase().replace(/\s+/g, '_') === rawItem ||
              meta.shortName.toLowerCase() === rawItem
            ) {
              resolved = id as ResourceItemId;
              break;
            }
          }
        }
        if (!resolved) {
          pushLocalSystemChat(`Unknown item "${args[0]}". Try e.g. bed, chest, wood_planks, wool, diamond.`);
          return;
        }
        const qty = Math.max(1, Math.min(256, Number.parseInt(args[1] || '1', 10) || 1));
        addItemToChar(resolved, qty);
        gameAudio.playPurchase();
        pushLocalSystemChat(`🎁 Gave ${qty}× ${ITEMS[resolved].name}.`);
        showToast(`Gave ${qty}× ${ITEMS[resolved].name}.`, 'info');
        return;
      }

      if (cmd === 'tp' || cmd === 'teleport') {
        if (args.length === 1 && args[0].toLowerCase() === 'spawn') {
          engineRef.current?.teleportTo(wd.spawnX, wd.spawnY, wd.spawnZ);
          gameAudio.playClaimCreated();
          pushLocalSystemChat('Teleported to World Spawn.');
          return;
        }
        if (args.length >= 3) {
          const tx = Number(args[0]);
          const ty = Number(args[1]);
          const tz = Number(args[2]);
          if (Number.isFinite(tx) && Number.isFinite(ty) && Number.isFinite(tz)) {
            engineRef.current?.teleportTo(tx, ty, tz);
            gameAudio.playClaimCreated();
            pushLocalSystemChat(`Teleported to (${Math.floor(tx)}, ${Math.floor(ty)}, ${Math.floor(tz)}).`);
            return;
          }
        }
        pushLocalSystemChat('Usage: /tp <x> <y> <z> | /tp spawn');
        return;
      }

      if (cmd === 'heal') {
        mutateCharacter((prev) => ({
          ...prev,
          health: prev.maxHealth,
          hunger: prev.maxHunger ?? 100,
          saturation: 100,
        }));
        const maxM = computeDerivedRpgStats(ch, activeBuffsRef.current).maxMana;
        manaRef.current = maxM;
        setMana(maxM);
        gameAudio.playPurchase();
        pushLocalSystemChat('Restored full Health, Hunger & Mana.');
        return;
      }

      if (cmd === 'feed') {
        mutateCharacter((prev) => ({
          ...prev,
          hunger: prev.maxHunger ?? 100,
          saturation: 100,
        }));
        gameAudio.playPurchase();
        pushLocalSystemChat('Restored full Hunger & Saturation.');
        return;
      }

      if (cmd === 'summon') {
        const rawKind = (args[0] || '').toLowerCase();
        const validKinds: PassiveAnimalKind[] = ['sheep', 'cow', 'pig', 'chicken'];
        if (!validKinds.includes(rawKind as PassiveAnimalKind)) {
          pushLocalSystemChat('Usage: /summon <sheep|cow|pig|chicken> [count]');
          return;
        }
        const count = Math.max(1, Math.min(6, Number.parseInt(args[1] || '1', 10) || 1));
        const spawned = engineRef.current?.summonPassiveMobs(rawKind as PassiveAnimalKind, count) ?? 0;
        gameAudio.playBlockPlace();
        pushLocalSystemChat(
          `Summoned ${spawned}× ${PASSIVE_ANIMAL_SPECS[rawKind as PassiveAnimalKind].name}.`
        );
        return;
      }

      if (cmd === 'kill') {
        const target = (args[0] || 'mobs').toLowerCase();
        if (target === 'mobs' || target === '@e' || target === 'hostiles') {
          const cleared = engineRef.current?.clearHostileMobs() ?? 0;
          gameAudio.playBlockBreak();
          pushLocalSystemChat(`Cleared ${cleared} hostile mob(s).`);
        } else {
          pushLocalSystemChat('Usage: /kill mobs');
        }
        return;
      }

      if (cmd === 'coins' || cmd === 'eco') {
        const amt = Math.max(1, Math.min(100000, Number.parseInt(args[0] || '500', 10) || 500));
        mutateCharacter((prev) => ({ ...prev, credits: prev.credits + amt }));
        gameAudio.playPurchase();
        pushLocalSystemChat(`Granted +${amt.toLocaleString()} Coins.`);
        return;
      }

      pushLocalSystemChat(`Unknown command "/${cmd}". Type /help for available commands.`);
    },
    [
      addItemToChar,
      ftbFlightSource,
      getEffectivePlayerMode,
      handleAdminSetTime,
      handleAdminSetWeather,
      handleClaimKit,
      handleTriggerWorldEvent,
      handleUpdateWorldMode,
      isPlayerOp,
      isPlayerWorldOwner,
      localCanFly,
      mutateCharacter,
      pushLocalSystemChat,
      showToast,
    ]
  );

  const handleShareLocationInChat = () => {
    if (!isMultiplayerRef.current) return;
    const pos = engineRef.current?.getPlayerPosition() || playerPos;
    mpClientRef.current?.send({
      type: 'chat:send',
      text: `📍 Factory Ping: I'm at X ${Math.floor(pos.x)}, Y ${Math.floor(pos.y)}, Z ${Math.floor(pos.z)}!`,
    });
    showToast('Shared your coordinates in Team Chat.', 'info');
  };

  const handleDisconnectMultiplayer = async () => {
    if (isHostingRef.current) {
      await flushAutoSave(true);
    } else {
      persistLocalSnapshot();
    }
    mpClientRef.current?.disconnect();
    setIsMultiplayerSession(false);
    setIsHostingMultiplayer(false);
    setRemotePlayers([]);
    isSleepingInBedRef.current = false;
    setIsSleepingInBed(false);
    setSleepStatus({ sleepingClientIds: [], totalPlayers: 1, sleepingNames: [] });
    showToast('Switched back to Offline Solo mode. Factory progress preserved.', 'info');
  };

  const handleSaveAndExit = async () => {
    gameAudio.stopRainAmbience();
    lastWeatherKindRef.current = null;
    await flushAutoSave(true);
    mpClientRef.current?.disconnect();
    setOpenMachineId(null);
    setShowClaimModal(false);
    setShowShopModal(false);
    setWorkbenchMode({ open: false, is3x3: false, initialTab: 'crafting' });
    setOpenContainer(null);
    setShowMultiplayerModal(false);
    setShowClassWorkersModal(false);
    setShowRpgModal(false);
    setShowWaystonesModal(false);
    setFtbBookMode(null);
    setShowCharacterCreationModal(false);
    isSleepingInBedRef.current = false;
    setIsSleepingInBed(false);
    setSleepStatus({ sleepingClientIds: [], totalPlayers: 1, sleepingNames: [] });
    setActiveWorld(null);
    personalSpawnRef.current = null;
    setPersonalSpawn(null);
    localClientIdRef.current = null;
    setIsMultiplayerSession(false);
    setIsHostingMultiplayer(false);
    setRemotePlayers([]);
    setChatMessages([]);
  };

  const handleReturnToLobby = useCallback(async () => {
    const ch = characterRef.current;
    if (!ch) return;
    gameAudio.stopRainAmbience();
    lastWeatherKindRef.current = null;
    if (worldRef.current && worldRef.current.mapType !== 'lobby') {
      await flushAutoSave(true);
    }
    mpClientRef.current?.disconnect();
    setOpenMachineId(null);
    setShowClaimModal(false);
    setShowShopModal(false);
    setShowGameHubModal(false);
    setWorkbenchMode({ open: false, is3x3: false, initialTab: 'crafting' });
    setOpenContainer(null);
    setShowMultiplayerModal(false);
    setShowClassWorkersModal(false);
    setShowRpgModal(false);
    setShowWaystonesModal(false);
    setFtbBookMode(null);
    setShowCharacterCreationModal(false);
    setShowWorldHubModal(false);
    isSleepingInBedRef.current = false;
    setIsSleepingInBed(false);
    setSleepStatus({ sleepingClientIds: [], totalPlayers: 1, sleepingNames: [] });
    personalSpawnRef.current = null;
    setPersonalSpawn(null);
    localClientIdRef.current = null;
    setIsMultiplayerSession(false);
    setIsHostingMultiplayer(false);
    setRemotePlayers([]);
    setChatMessages([]);
    setLobbyNearPortal(null);
    setLobbyNearTerminal(false);
    setActiveDimension('overworld');
    activeDimensionRef.current = 'overworld';
    setActiveWorld(createLobbyWorld(ch.uid, ch.characterName));
    showToast('Returned to FTB Ultimate 3D Portal Lobby. Walk into any portal to continue!', 'info');
  }, [createLobbyWorld, flushAutoSave, showToast]);

  const handleReturnToLobbyRef = useRef(handleReturnToLobby);
  handleReturnToLobbyRef.current = handleReturnToLobby;

  const handleEnterLobbyPortal = useCallback(
    async (portalId: LobbyPortalId) => {
      if (portalEnteringRef.current) return;
      const ch = characterRef.current;
      if (!ch) return;
      portalEnteringRef.current = true;

      const portalMeta = LOBBY_PORTALS.find((p) => p.id === portalId) || LOBBY_PORTALS[0];
      setPortalWarpBanner({ title: portalMeta.title, accent: portalMeta.accentHex });
      gameAudio.playPurchase();

      try {
        let targetWorld = myWorldsRef.current.find((w) =>
          matchesLobbyPortalWorld(w, portalMeta)
        );

        if (!targetWorld) {
          targetWorld = await createNewWorldInCloud({
            ownerId: ch.uid,
            ownerName: ch.characterName,
            name: portalMeta.defaultWorldName,
            seed: Math.floor(Math.random() * 899999) + 100000,
            mode: 'survival',
            mapType: portalMeta.mapType,
            modpackId: portalMeta.modpackId,
            accessMode: 'private',
            playerClass: ch.playerClass || 'crafter',
            secondaryClass: ch.secondaryClass ?? null,
          });
          setMyWorlds((prev) => {
            const next = [targetWorld!, ...prev.filter((w) => w.id !== targetWorld!.id)];
            myWorldsRef.current = next;
            return next;
          });
        }

        await handleLaunchWorld(targetWorld, false, true);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : `Could not enter ${portalMeta.title}.`,
          'error'
        );
      } finally {
        window.setTimeout(() => {
          setPortalWarpBanner(null);
          portalEnteringRef.current = false;
        }, 950);
      }
    },
    [showToast]
  );

  const handleEnterLobbyPortalRef = useRef(handleEnterLobbyPortal);
  handleEnterLobbyPortalRef.current = handleEnterLobbyPortal;

  // --- Machine Console, Placed Machine Command Drawer & 3-Slot Augment Addon Handlers ---
  const handleUpdateMachine = (updated: PlacedMachine) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const normKind = normalizeMachineKind(updated.kind);
    const reqPerm: ClaimPermissionKey = normKind === 'hopper' ? 'openChests' : 'toggleMachines';
    if (!checkClaimAccess(updated.x, updated.z, 'operate this machine', reqPerm)) return;
    if (!canControlMachineInWorld(updated, ch, wd, reqPerm)) {
      gameAudio.playClaimLocked();
      showToast(
        `Locked: Only ${updated.ownerName || 'the player who placed this machine'} (or a Trusted Friend with Machine permission) can control it.`,
        'claim_locked'
      );
      return;
    }
    const nextMachines = wd.machines.map((m) => (m.id === updated.id ? updated : m));
    if (worldRef.current) {
      worldRef.current = { ...worldRef.current, machines: nextMachines };
    }
    setActiveWorld((prev) =>
      prev
        ? { ...prev, machines: prev.machines.map((m) => (m.id === updated.id ? updated : m)) }
        : prev
    );
    worldDirtyRef.current = true;
    if (isMultiplayerRef.current) {
      mpClientRef.current?.send({ type: 'machine:update', machine: updated });
    }
  };

  const handleBotaniaInfuse = (machineId: string, recipeId: string) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const clonedMachines = wd.machines.map((m) => ({ ...m }));
    const station = clonedMachines.find((m) => m.id === machineId);
    if (!station) return;
    if (!canControlMachineInWorld(station, ch, wd, 'toggleMachines')) {
      showToast('You do not have permission to operate this Botania station.', 'claim_locked');
      return;
    }
    const nextBag = { ...ch.inventory };
    const nextStorage = { ...wd.storageInventory };
    const res = executeBotaniaInfusion(station, clonedMachines, recipeId, nextBag, nextStorage);
    if (!res.ok) {
      showToast(res.error || 'Botania infusion failed.', 'error');
      return;
    }
    gameAudio.playPurchase();
    mutateCharacter((prev) => ({ ...prev, inventory: nextBag }));
    setActiveWorld((prev) =>
      prev ? { ...prev, machines: clonedMachines, storageInventory: nextStorage } : prev
    );
    if (worldRef.current) {
      worldRef.current = {
        ...worldRef.current,
        machines: clonedMachines,
        storageInventory: nextStorage,
      };
    }
    worldDirtyRef.current = true;
    showToast(
      `Infused ${res.outputQty || 1}× ${ITEMS[res.outputId!]?.name || res.outputId}!`,
      'info'
    );
  };

  const handleDraconicRitualInfuse = (
    machineId: string,
    recipeId: string,
    catalystChoice: RitualCatalystChoice
  ) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const station = wd.machines.find((m) => m.id === machineId);
    if (!station) return;
    if (!canControlMachineInWorld(station, ch, wd, 'toggleMachines')) {
      showToast('You do not have permission to operate this Draconic Altar.', 'claim_locked');
      return;
    }

    const recipe = DRACONIC_RITUAL_INFUSIONS.find((r) => r.id === recipeId);
    if (!recipe) return;

    const isCreative = getEffectivePlayerMode(wd, ch) === 'peaceful';
    const normStationKind = normalizeMachineKind(station.kind);
    const stationPowered =
      isCreative ||
      Boolean(grid.machinePowered[station.id]) ||
      normStationKind === 'draconic_reactor' ||
      normStationKind === 'draconic_energy_core';
    if (!stationPowered) {
      showToast('Power the Draconic Fusion Crafting Core (480 GF/t) before starting Ritual Infusion.', 'error');
      return;
    }

    const nextBag = { ...ch.inventory };
    const nextStorage = { ...wd.storageInventory };
    const nextMachines = wd.machines.map((m) =>
      m.id === machineId && m.containerInventory
        ? { ...m, containerInventory: { ...m.containerInventory } }
        : m
    );
    const nextStation = nextMachines.find((m) => m.id === machineId);

    const getAvail = (id: ResourceItemId): number =>
      (nextBag[id] || 0) +
      (nextStorage[id] || 0) +
      (nextStation?.containerInventory?.[id] || 0);

    const consumeFromPools = (id: ResourceItemId, qty: number): boolean => {
      if (isCreative) return true;
      if (getAvail(id) < qty) return false;
      let rem = qty;
      const fromBag = Math.min(nextBag[id] || 0, rem);
      if (fromBag > 0) {
        const left = (nextBag[id] || 0) - fromBag;
        if (left <= 0) delete nextBag[id];
        else nextBag[id] = left;
        rem -= fromBag;
      }
      if (rem > 0 && nextStation?.containerInventory) {
        const fromMachine = Math.min(nextStation.containerInventory[id] || 0, rem);
        if (fromMachine > 0) {
          const left = (nextStation.containerInventory[id] || 0) - fromMachine;
          if (left <= 0) delete nextStation.containerInventory[id];
          else nextStation.containerInventory[id] = left;
          rem -= fromMachine;
        }
      }
      if (rem > 0) {
        const fromVault = Math.min(nextStorage[id] || 0, rem);
        if (fromVault > 0) {
          const left = (nextStorage[id] || 0) - fromVault;
          if (left <= 0) delete nextStorage[id];
          else nextStorage[id] = left;
          rem -= fromVault;
        }
      }
      return rem === 0;
    };

    // Validate reagents (Chaos Shards + Awakened Draconium / Cores)
    if (!isCreative) {
      if (getAvail('chaos_shard') < recipe.chaosShardCost) {
        showToast(`Need ${recipe.chaosShardCost}× Chaos Shard for Ritual Infusion.`, 'error');
        return;
      }
      for (const req of recipe.extraReagents) {
        if (getAvail(req.itemId) < req.qty) {
          showToast(
            `Need ${req.qty}× ${ITEMS[req.itemId]?.name || req.itemId} for Ritual Infusion.`,
            'error'
          );
          return;
        }
      }
    }

    // Validate & locate standard tool/armor catalyst (Bag/Vault/Machine OR Equipped Gear Slot OR Pickaxe Tier)
    const nextEquippedSlots = { ...(ch.equippedSlots || {}) };
    let replacedEquippedSlot: EquipmentSlotKey | null = null;

    if (catalystChoice === '__pickaxe_tier__') {
      const rank: Record<CharacterProfile['pickaxeTier'], number> = {
        wood: 1,
        stone: 2,
        iron: 3,
        diamond: 4,
        titanium_drill: 5,
      };
      if (!isCreative && (!recipe.allowsPickaxeTierCatalyst || rank[ch.pickaxeTier] < 3)) {
        showToast('Requires an Iron+ Pickaxe Tier or an eligible mining tool catalyst.', 'error');
        return;
      }
    } else {
      if (!recipe.acceptedCatalysts.includes(catalystChoice)) {
        showToast('Selected catalyst is not compatible with this Ritual Infusion.', 'error');
        return;
      }
      if (!isCreative) {
        if (getAvail(catalystChoice) >= 1) {
          consumeFromPools(catalystChoice, 1);
        } else {
          const slotKeys: EquipmentSlotKey[] = [
            'weapon',
            'helmet',
            'chestplate',
            'leggings',
            'boots',
            'offhand',
            'ring1',
            'ring2',
          ];
          const foundSlot = slotKeys.find((k) => nextEquippedSlots[k] === catalystChoice) || null;
          if (!foundSlot) {
            showToast(`Missing catalyst: ${ITEMS[catalystChoice]?.name || catalystChoice}.`, 'error');
            return;
          }
          replacedEquippedSlot = foundSlot;
        }
      }
    }

    // Prevent starting a second ritual on an already fusing altar
    if (activeDraconicRitualsRef.current.some((r) => r.machineId === station.id)) {
      showToast('This Draconic Altar is already channeling a live 3D Ritual Infusion.', 'error');
      return;
    }

    // Consume Chaos Shards & extra reagents immediately; hold equipped slot until completion
    consumeFromPools('chaos_shard', recipe.chaosShardCost);
    for (const req of recipe.extraReagents) {
      consumeFromPools(req.itemId, req.qty);
    }

    const scannedInjectors = scanPhysicalFusionInjectors(station, wd.machines);
    const durationMs = recipe.chaosShardCost >= 4 ? 14000 : 10000;
    const newRitual: ActiveDraconicRitual = {
      id: `drac_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      machineId: station.id,
      machineName: MACHINE_SPECS[normStationKind]?.name || 'Draconic Fusion Core',
      x: station.x,
      y: station.y,
      z: station.z,
      recipeId: recipe.id,
      recipeName: recipe.name,
      outputId: recipe.outputId,
      catalystChoice,
      replacedEquippedSlot,
      chaosShardCost: isCreative ? 0 : recipe.chaosShardCost,
      extraReagents: isCreative ? [] : recipe.extraReagents.map((r) => ({ ...r })),
      startedAtMs: Date.now(),
      durationMs,
      accentHex: ITEMS[recipe.outputId]?.color || '#f97316',
      injectorCoords: scannedInjectors.coords,
    };

    gameAudio.playMachineOpen();
    mutateCharacter((prev) => ({
      ...prev,
      inventory: nextBag,
      equippedSlots: nextEquippedSlots,
    }));
    setActiveWorld((prev) =>
      prev ? { ...prev, machines: nextMachines, storageInventory: nextStorage } : prev
    );
    if (worldRef.current) {
      worldRef.current = {
        ...worldRef.current,
        machines: nextMachines,
        storageInventory: nextStorage,
      };
    }
    worldDirtyRef.current = true;
    setActiveDraconicRituals((prev) => [...prev, newRitual]);
    showToast(
      `Draconic Ritual Ignited: ${recipe.name} at (${station.x}, ${station.y}, ${station.z}) — watch the 3D fusion live!`,
      'info'
    );
  };

  const handleCancelDraconicRitualInfusion = (ritualId: string) => {
    const target = activeDraconicRitualsRef.current.find((r) => r.id === ritualId);
    if (!target) return;
    setActiveDraconicRituals((prev) => prev.filter((r) => r.id !== ritualId));

    mutateCharacter((prev) => {
      const nextInv = { ...prev.inventory };
      if (target.chaosShardCost > 0) {
        nextInv.chaos_shard = (nextInv.chaos_shard || 0) + target.chaosShardCost;
      }
      for (const req of target.extraReagents) {
        if (req.qty > 0) {
          nextInv[req.itemId] = (nextInv[req.itemId] || 0) + req.qty;
        }
      }
      // Refund loose catalyst item if one was consumed from bag/vault/machine
      if (
        target.catalystChoice !== '__pickaxe_tier__' &&
        !target.replacedEquippedSlot &&
        target.chaosShardCost > 0
      ) {
        nextInv[target.catalystChoice] = (nextInv[target.catalystChoice] || 0) + 1;
      }
      return {
        ...prev,
        inventory: nextInv,
      };
    });

    showToast(`Aborted ${target.recipeName} and refunded ritual reagents.`, 'info');
  };

  const handleLoadRemakeMachineItem = (
    machineId: string,
    mode: 'fuel' | 'turtle_fuel' | 'cryotheum' | 'water' | 'lava' | 'mana_fluid'
  ) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const target = wd.machines.find((m) => m.id === machineId);
    if (!target) return;
    if (!canControlMachineInWorld(target, ch, wd, 'toggleMachines')) {
      showToast('You do not have permission to load this machine.', 'claim_locked');
      return;
    }

    const isCreative = getEffectivePlayerMode(wd, ch) === 'peaceful';
    const tryConsume = (candidates: ResourceItemId[]): ResourceItemId | null => {
      if (isCreative) return candidates[0];
      for (const id of candidates) {
        if ((ch.inventory[id] || 0) >= 1) {
          mutateCharacter((prev) => {
            const inv = { ...prev.inventory };
            const next = (inv[id] || 0) - 1;
            if (next <= 0) delete inv[id];
            else inv[id] = next;
            return { ...prev, inventory: inv };
          });
          return id;
        }
      }
      return null;
    };

    if (mode === 'fuel') {
      const used = tryConsume(['yellorium_ingot', 'uranium_fuel_rod', 'coal', 'firewood_bundle', 'blaze_rod']);
      if (!used) {
        showToast('Need Yellorium, Coal, Firewood, or Blaze Rod in your backpack.', 'error');
        return;
      }
      handleUpdateMachine({ ...target, coalBuffer: (target.coalBuffer || 0) + 1 });
      showToast(`Loaded 1× ${ITEMS[used]?.shortName || used} into ${MACHINE_SPECS[target.kind]?.name}.`, 'info');
    } else if (mode === 'turtle_fuel') {
      const used = tryConsume(['coal', 'firewood_bundle', 'wood_log']);
      if (!used) {
        showToast('Need Coal, Firewood, or Wood Log in your backpack to refuel turtle.', 'error');
        return;
      }
      handleUpdateMachine({
        ...target,
        turtleFuel: (target.turtleFuel || 0) + 80,
        turtleLogs: [...(target.turtleLogs || []).slice(-12), `Refueled +80 using ${used}.`],
      });
      showToast('Refueled ComputerCraft Turtle (+80 fuel).', 'info');
    } else if (mode === 'cryotheum') {
      const used = tryConsume(['cryotheum_dust', 'aether_crystal']);
      if (!used) {
        showToast('Need Cryotheum Dust (or Charged Virex Crystal) in backpack.', 'error');
        return;
      }
      const cap = target.maxFluidMb || (target.kind === 'fluid_tank' ? 64000 : 16000);
      handleUpdateMachine({
        ...target,
        fluidKind: 'coolant',
        maxFluidMb: cap,
        fluidMb: Math.min(cap, (target.fluidMb || 0) + 4000),
      });
      showToast('Injected +4,000 mB Gelid Cryotheum Coolant.', 'info');
    } else if (mode === 'water') {
      const cap = target.maxFluidMb || (target.kind === 'fluid_tank' ? 64000 : 16000);
      handleUpdateMachine({
        ...target,
        fluidKind: 'water',
        maxFluidMb: cap,
        fluidMb: Math.min(cap, (target.fluidMb || 0) + 4000),
      });
      showToast('Pumped +4,000 mB Water into chamber.', 'info');
    } else if (mode === 'lava') {
      const used = tryConsume(['lava_bucket', 'coal']);
      if (!used) {
        showToast('Need Lava Bucket or Coal in backpack.', 'error');
        return;
      }
      const cap = target.maxFluidMb || (target.kind === 'fluid_tank' ? 64000 : 16000);
      handleUpdateMachine({
        ...target,
        fluidKind: 'lava',
        maxFluidMb: cap,
        fluidMb: Math.min(cap, (target.fluidMb || 0) + 4000),
      });
      showToast('Loaded +4,000 mB Molten Lava.', 'info');
    } else if (mode === 'mana_fluid') {
      const used = tryConsume(['mana_crystal', 'manasteel_ingot']);
      if (!used) {
        showToast('Need Mana Crystal or Manasteel in backpack.', 'error');
        return;
      }
      const cap = target.maxFluidMb || (target.kind === 'fluid_tank' ? 64000 : 16000);
      handleUpdateMachine({
        ...target,
        fluidKind: 'liquid_mana',
        maxFluidMb: cap,
        fluidMb: Math.min(cap, (target.fluidMb || 0) + 4000),
      });
      showToast('Loaded +4,000 mB Liquid Mana.', 'info');
    }
  };

  const handleFeedFuel = (machineId: string, fuelItemId: ResourceItemId, qty: number) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const m = wd.machines.find((x) => x.id === machineId);
    if (!m) return;
    if (!checkClaimAccess(m.x, m.z, 'fuel this machine', 'toggleMachines')) return;
    if (!canControlMachineInWorld(m, ch, wd, 'toggleMachines')) {
      gameAudio.playClaimLocked();
      showToast(
        `Locked: Only ${m.ownerName || 'the player who placed this machine'} (or a Trusted Friend with Toggle Machines permission) can fuel it.`,
        'claim_locked'
      );
      return;
    }
    const isCreative = wd.mode === 'peaceful';
    const inBag = ch.inventory[fuelItemId] || 0;
    const inMe = wd.storageInventory[fuelItemId] || 0;
    const available = isCreative ? qty : inBag + inMe;
    const toLoad = Math.min(qty, available);
    if (toLoad <= 0) {
      showToast(`No ${ITEMS[fuelItemId].name} in Backpack or Vault Drive.`, 'error');
      return;
    }

    gameAudio.playCoalLoad();
    if (!isCreative) {
      const fromBag = Math.min(toLoad, inBag);
      const fromMe = toLoad - fromBag;
      if (fromBag > 0) {
        mutateCharacter((prev) => {
          const inv = { ...prev.inventory };
          inv[fuelItemId] = Math.max(0, (inv[fuelItemId] || 0) - fromBag);
          if (inv[fuelItemId] === 0) delete inv[fuelItemId];
          return { ...prev, inventory: inv };
        });
      }
      if (fromMe > 0) {
        const nextStorage = { ...wd.storageInventory };
        nextStorage[fuelItemId] = Math.max(0, (nextStorage[fuelItemId] || 0) - fromMe);
        if (nextStorage[fuelItemId] === 0) delete nextStorage[fuelItemId];
        setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
        }
      }
    }

    if (fuelItemId === 'water_bucket') {
      const maxFluid = m.maxFluidMb || 12000;
      const nextMb = Math.min(maxFluid, (m.fluidMb || 0) + toLoad * 2000);
      handleUpdateMachine({ ...m, fluidKind: 'water', fluidMb: nextMb, maxFluidMb: maxFluid });
      if (!isCreative) {
        addItemToChar('empty_bucket', toLoad);
      }
      showToast(
        `Poured ${toLoad * 2000} mB Water Coolant into ${MACHINE_SPECS[normalizeMachineKind(m.kind)].name}.`,
        'info'
      );
      return;
    }

    // Woodcutter FTB Job Bonus: +35% Firewood burn time
    const firewoodBonus = hasActiveJob(ch, 'woodcutter') ? 1.35 : 1;
    const burnPerUnit =
      fuelItemId === 'uranium_fuel_rod'
        ? 120
        : fuelItemId === 'blazegold_ingot'
          ? 90
          : fuelItemId === 'firewood_bundle'
            ? Math.round(COAL_BURN_SECONDS_PER_UNIT * firewoodBonus)
            : 25;
    const needsInstantIgnite = m.coalFuelSeconds <= 0;
    const nextMachine: PlacedMachine = {
      ...m,
      coalFuelSeconds: needsInstantIgnite ? burnPerUnit : m.coalFuelSeconds,
      coalBuffer: m.coalBuffer + (needsInstantIgnite ? toLoad - 1 : toLoad),
    };
    handleUpdateMachine(nextMachine);
    const normKind = normalizeMachineKind(m.kind);
    showToast(`Loaded ${toLoad}× ${ITEMS[fuelItemId].name} into ${MACHINE_SPECS[normKind].name}.`, 'info');
  };

  // --- Shared Bag + Omni-Vault Consumption Helper for Skyblock & FTB Machines ---
  const consumeItemFromBagOrVault = (itemId: ResourceItemId, qty: number): boolean => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch || qty <= 0) return false;
    if (wd.mode === 'peaceful') return true;
    const inBag = ch.inventory[itemId] || 0;
    const inVault = wd.storageInventory[itemId] || 0;
    if (inBag + inVault < qty) return false;
    const fromBag = Math.min(qty, inBag);
    const fromVault = qty - fromBag;
    if (fromBag > 0) {
      mutateCharacter((prev) => {
        const inv = { ...prev.inventory };
        inv[itemId] = Math.max(0, (inv[itemId] || 0) - fromBag);
        if (inv[itemId] === 0) delete inv[itemId];
        return { ...prev, inventory: inv };
      });
    }
    if (fromVault > 0) {
      const nextStorage = { ...wd.storageInventory };
      nextStorage[itemId] = Math.max(0, (nextStorage[itemId] || 0) - fromVault);
      if (nextStorage[itemId] === 0) delete nextStorage[itemId];
      setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
      worldDirtyRef.current = true;
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
      }
    }
    return true;
  };

  // --- Skyblock Ex Nihilo Barrel Actions ---
  const handleBarrelAction = (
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
  ) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const m = wd.machines.find((x) => x.id === machineId);
    if (!m) return;
    const fluidMb = m.fluidMb || 0;
    const fluidKind = m.fluidKind || 'water';

    if (action === 'compost') {
      const orgId = (Object.keys(BARREL_COMPOST_VALUES) as ResourceItemId[]).find(
        (id) => (ch.inventory[id] || 0) + (wd.storageInventory[id] || 0) > 0
      );
      if (!orgId) {
        showToast('Need Leaves, Saplings, or Crops to compost.', 'error');
        return;
      }
      if (!consumeItemFromBagOrVault(orgId, 1)) return;
      const gain = BARREL_COMPOST_VALUES[orgId] || 15;
      const totalPct = (m.compostPct || 0) + gain;
      gameAudio.playBlockPlace();
      if (totalPct >= 100) {
        handleUpdateMachine({ ...m, compostPct: totalPct - 100 });
        addItemToChar('dirt', 1);
        showToast(`Composted ${ITEMS[orgId]?.shortName} → Produced +1 Dirt Block!`, 'info');
      } else {
        handleUpdateMachine({ ...m, compostPct: totalPct });
        showToast(`Added ${ITEMS[orgId]?.shortName} to Oak Barrel (${totalPct}% compost).`, 'info');
      }
      return;
    }

    if (action === 'fill_water') {
      if (!consumeItemFromBagOrVault('water_bucket', 1)) return;
      addItemToChar('empty_bucket', 1);
      handleUpdateMachine({ ...m, fluidKind: 'water', fluidMb: Math.min(2000, fluidMb + 1000) });
      gameAudio.playPurchase();
      showToast('Poured 1,000 mB Water into Barrel.', 'info');
      return;
    }

    if (action === 'fill_lava') {
      if (!consumeItemFromBagOrVault('lava_bucket', 1)) return;
      addItemToChar('empty_bucket', 1);
      handleUpdateMachine({ ...m, fluidKind: 'lava', fluidMb: Math.min(2000, fluidMb + 1000) });
      gameAudio.playPurchase();
      showToast('Poured 1,000 mB Lava into Stone Barrel.', 'info');
      return;
    }

    if (action === 'make_clay') {
      if (fluidKind !== 'water' || fluidMb < 1000) return;
      if (!consumeItemFromBagOrVault('dust', 1)) return;
      handleUpdateMachine({ ...m, fluidMb: fluidMb - 1000 });
      addItemToChar('clay_ball', 2);
      gameAudio.playPurchase();
      showToast('Mixed Water + Dust → +2 Clay Balls!', 'info');
      return;
    }

    if (action === 'make_witch_water') {
      if (fluidKind !== 'water' || fluidMb < 1000) return;
      if (!consumeItemFromBagOrVault('ancient_spores', 1)) return;
      handleUpdateMachine({ ...m, fluidKind: 'witch_water', fluidMb });
      gameAudio.playPurchase();
      showToast('Brewed Witch Water inside Barrel!', 'info');
      return;
    }

    if (action === 'make_soul_sand') {
      if (fluidKind !== 'witch_water' || fluidMb < 1000) return;
      if (!consumeItemFromBagOrVault('sand', 1)) return;
      handleUpdateMachine({ ...m, fluidMb: fluidMb - 1000 });
      addItemToChar('soul_sand', 2);
      gameAudio.playPurchase();
      showToast('Infused Sand in Witch Water → +2 Soul Sand!', 'info');
      return;
    }

    if (action === 'make_obsidian') {
      if (fluidKind !== 'lava' || fluidMb < 1000) return;
      if (!consumeItemFromBagOrVault('water_bucket', 1)) return;
      addItemToChar('empty_bucket', 1);
      handleUpdateMachine({ ...m, fluidMb: fluidMb - 1000 });
      addItemToChar('obsidian', 2);
      gameAudio.playPurchase();
      showToast('Quenched Lava in Stone Barrel → +2 Obsidian!', 'info');
      return;
    }

    if (action === 'collect_fluid') {
      if (fluidMb < 1000) return;
      if (!consumeItemFromBagOrVault('empty_bucket', 1)) return;
      const outBucket: ResourceItemId =
        fluidKind === 'lava'
          ? 'lava_bucket'
          : fluidKind === 'witch_water'
            ? 'witch_water_bucket'
            : 'water_bucket';
      handleUpdateMachine({ ...m, fluidMb: fluidMb - 1000 });
      addItemToChar(outBucket, 1);
      gameAudio.playPurchase();
      showToast(`Scooped 1× ${ITEMS[outBucket]?.name || outBucket}.`, 'info');
    }
  };

  // --- Skyblock Ex Nihilo Sieve Mesh Install & Manual Sift ---
  const handleInstallSieveMesh = (machineId: string, tier: SieveMeshTier) => {
    const wd = worldRef.current;
    if (!wd) return;
    const m = wd.machines.find((x) => x.id === machineId);
    if (!m) return;
    const spec = SIEVE_MESH_SPECS[tier];
    if (tier !== 'string' && !consumeItemFromBagOrVault(spec.itemId, 1)) {
      showToast(`Craft ${spec.name} first to upgrade this Sieve.`, 'error');
      return;
    }
    handleUpdateMachine({ ...m, meshTier: tier });
    gameAudio.playPurchase();
    showToast(`Installed ${spec.name} into Sieve!`, 'info');
  };

  const handleManualSift = (machineId: string, inputKind: SieveInputKind, count: number) => {
    const wd = worldRef.current;
    if (!wd) return;
    const m = wd.machines.find((x) => x.id === machineId);
    if (!m || count <= 0) return;
    if (!consumeItemFromBagOrVault(inputKind, count)) {
      showToast(`Not enough ${ITEMS[inputKind]?.name || inputKind} to sift.`, 'error');
      return;
    }
    const meshTier: SieveMeshTier = m.meshTier || 'string';
    const totals: Partial<Record<ResourceItemId, number>> = {};
    for (let i = 0; i < count; i++) {
      const drops = rollSkyblockSieveDrops(inputKind, meshTier, Date.now() + i * 313);
      for (const [id, q] of Object.entries(drops) as [ResourceItemId, number][]) {
        if (q > 0) totals[id] = (totals[id] || 0) + q;
      }
    }
    const summaryParts: string[] = [];
    for (const [id, q] of Object.entries(totals) as [ResourceItemId, number][]) {
      addItemToChar(id, q);
      summaryParts.push(`+${q} ${ITEMS[id]?.shortName || id}`);
    }
    gameAudio.playBlockBreak();
    showToast(`Sifted ${count}× ${ITEMS[inputKind]?.shortName}: ${summaryParts.slice(0, 4).join(', ')}`, 'info');
  };

  // --- Skyblock Cobblestone Generator Tier Upgrade ---
  const handleUpgradeCobbleGen = (machineId: string) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const m = wd.machines.find((x) => x.id === machineId);
    if (!m) return;
    const curTier = m.cobbleGenTier || 1;
    const nextSpec = COBBLE_GEN_TIERS.find((t) => t.tier === curTier + 1);
    if (!nextSpec) return;
    if (wd.mode !== 'peaceful') {
      if (ch.credits < nextSpec.upgradeCoins) {
        showToast(`Need ${nextSpec.upgradeCoins} Coins to upgrade Cobble Gen.`, 'error');
        return;
      }
      for (const req of nextSpec.upgradeItems) {
        if ((ch.inventory[req.itemId] || 0) + (wd.storageInventory[req.itemId] || 0) < req.qty) {
          showToast(`Missing ${req.qty}× ${ITEMS[req.itemId]?.name} for upgrade.`, 'error');
          return;
        }
      }
      mutateCharacter((prev) => ({
        ...prev,
        credits: Math.max(0, prev.credits - nextSpec.upgradeCoins),
      }));
      for (const req of nextSpec.upgradeItems) {
        consumeItemFromBagOrVault(req.itemId, req.qty);
      }
    }
    handleUpdateMachine({ ...m, cobbleGenTier: nextSpec.tier });
    gameAudio.playPurchase();
    showToast(`Upgraded Cobblestone Generator to ${nextSpec.name} (${nextSpec.cobblePerSec} Cobble/s)!`, 'info');
  };

  // --- Skyblock Hopping Bonsai Configuration ---
  const handleConfigureBonsai = (
    machineId: string,
    saplingId?: BonsaiSaplingId,
    upgradeSoil?: boolean
  ) => {
    const wd = worldRef.current;
    if (!wd) return;
    const m = wd.machines.find((x) => x.id === machineId);
    if (!m) return;
    if (saplingId) {
      if (saplingId !== 'oak_sapling' && !consumeItemFromBagOrVault(saplingId, 1)) {
        showToast(`Need 1× ${ITEMS[saplingId]?.name} to plant this Bonsai.`, 'error');
        return;
      }
      handleUpdateMachine({ ...m, bonsaiSaplingId: saplingId, progress: 0 });
      gameAudio.playBlockPlace();
      showToast(`Planted ${BONSAI_SAPLING_SPECS[saplingId].name} in Hopping Bonsai Pot!`, 'info');
      return;
    }
    if (upgradeSoil) {
      const curSoil = m.bonsaiSoilTier || 'dirt';
      const nextTier = BONSAI_SOIL_ORDER[BONSAI_SOIL_ORDER.indexOf(curSoil) + 1];
      if (!nextTier) return;
      const spec = BONSAI_SOIL_SPECS[nextTier];
      if (spec.upgradeItem && !consumeItemFromBagOrVault(spec.upgradeItem, spec.upgradeQty)) {
        showToast(`Need ${spec.upgradeQty}× ${ITEMS[spec.upgradeItem]?.name} to upgrade soil.`, 'error');
        return;
      }
      handleUpdateMachine({ ...m, bonsaiSoilTier: nextTier });
      gameAudio.playPurchase();
      showToast(`Upgraded Bonsai Soil to ${spec.name} (${spec.speedMult}× speed)!`, 'info');
    }
  };

  // --- AE2 Storage Drives & Autocrafting Pattern Handlers ---
  const handleInstallAe2Drive = (driveId: Ae2StorageDriveId) => {
    const wd = worldRef.current;
    if (!wd) return;
    const curDrives = wd.ae2Drives || [];
    if (curDrives.length >= 10) return;
    if (!consumeItemFromBagOrVault(driveId, 1)) return;
    setActiveWorld((prev) =>
      prev ? { ...prev, ae2Drives: [...(prev.ae2Drives || []), driveId] } : prev
    );
    worldDirtyRef.current = true;
    gameAudio.playPurchase();
    showToast(`Installed ${ITEMS[driveId]?.name} into AE2 ME Drive Bay!`, 'info');
  };

  const handleRemoveAe2Drive = (slotIdx: number) => {
    const wd = worldRef.current;
    if (!wd) return;
    const curDrives = [...(wd.ae2Drives || [])];
    const removed = curDrives[slotIdx];
    if (!removed) return;
    curDrives.splice(slotIdx, 1);
    setActiveWorld((prev) => (prev ? { ...prev, ae2Drives: curDrives } : prev));
    worldDirtyRef.current = true;
    addItemToChar(removed, 1);
    gameAudio.playBlockBreak();
    showToast(`Ejected ${ITEMS[removed]?.name} to Backpack.`, 'info');
  };

  const handleToggleAe2Pattern = (recipeId: string) => {
    setActiveWorld((prev) => {
      if (!prev) return prev;
      const cur = prev.ae2Patterns || [];
      const exists = cur.some((p) => p.recipeId === recipeId);
      const nextPatterns: Ae2PatternEntry[] = exists
        ? cur.filter((p) => p.recipeId !== recipeId)
        : [...cur, { recipeId, autoStockTarget: 0 }];
      const nextWorld = { ...prev, ae2Patterns: nextPatterns };
      worldRef.current = nextWorld;
      return nextWorld;
    });
    worldDirtyRef.current = true;
    gameAudio.playPurchase();
  };

  const handleSetAe2AutoStock = (recipeId: string, target: number) => {
    setActiveWorld((prev) => {
      if (!prev) return prev;
      const cur = prev.ae2Patterns || [];
      const nextPatterns = cur.map((p) =>
        p.recipeId === recipeId ? { ...p, autoStockTarget: Math.max(0, target) } : p
      );
      const nextWorld = { ...prev, ae2Patterns: nextPatterns };
      worldRef.current = nextWorld;
      return nextWorld;
    });
    worldDirtyRef.current = true;
  };

  const handleQueueAe2Craft = (recipeId: string, qty: number) => {
    if (qty <= 0) return;
    const rec = findAutocraftRecipe(recipeId);
    const outName = rec ? ITEMS[rec.outputId]?.name || rec.name : recipeId;
    const newJob: Ae2CraftJob = {
      id: `job_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      recipeId,
      remainingQty: qty,
      progressSec: 0,
    };
    setActiveWorld((prev) => {
      if (!prev) return prev;
      const nextWorld = { ...prev, ae2CraftQueue: [...(prev.ae2CraftQueue || []), newJob] };
      worldRef.current = nextWorld;
      return nextWorld;
    });
    worldDirtyRef.current = true;
    gameAudio.playPurchase();

    const wd = worldRef.current;
    const hasPoweredCrafter = Boolean(
      wd &&
        wd.machines.some((m) => {
          const nk = normalizeMachineKind(m.kind);
          return (
            m.enabled &&
            (nk === 'molecular_assembler' || nk === 'me_crafting_cpu') &&
            grid.machinePowered[m.id]
          );
        })
    );
    if (!hasPoweredCrafter) {
      showToast(
        `Queued ${qty}× ${outName} — place & power a Molecular Assembler or ME Crafting CPU to start autocrafting!`,
        'info'
      );
    } else {
      showToast(`Queued ${qty}× ${outName} in AE2 Autocrafting Queue.`, 'info');
    }
  };

  const handleCancelAe2Job = (jobId: string) => {
    setActiveWorld((prev) => {
      if (!prev) return prev;
      const nextWorld = {
        ...prev,
        ae2CraftQueue: (prev.ae2CraftQueue || []).filter((j) => j.id !== jobId),
      };
      worldRef.current = nextWorld;
      return nextWorld;
    });
    worldDirtyRef.current = true;
  };

  // --- Productive Apiary, Void Ore Miner & Singularity Compressor Handlers ---
  const handleSocketApiaryBee = (machineId: string, beeId: ResourceBeeId) => {
    const wd = worldRef.current;
    if (!wd) return;
    const m = wd.machines.find((x) => x.id === machineId);
    if (!m) return;
    const slots = [...(m.beeSlots || [null, null, null])];
    while (slots.length < 3) slots.push(null);
    const emptyIdx = slots.findIndex((s) => !s);
    if (emptyIdx === -1) return;
    if (!consumeItemFromBagOrVault(beeId, 1)) return;
    slots[emptyIdx] = beeId;
    handleUpdateMachine({ ...m, beeSlots: slots });
    gameAudio.playPurchase();
    showToast(`Socketed ${ITEMS[beeId]?.name} into Productive Apiary!`, 'info');
  };

  const handleEjectApiaryBee = (machineId: string, slotIdx: number) => {
    const wd = worldRef.current;
    if (!wd) return;
    const m = wd.machines.find((x) => x.id === machineId);
    if (!m) return;
    const slots = [...(m.beeSlots || [null, null, null])];
    const beeId = slots[slotIdx];
    if (!beeId) return;
    slots[slotIdx] = null;
    handleUpdateMachine({ ...m, beeSlots: slots });
    addItemToChar(beeId, 1);
    gameAudio.playBlockBreak();
  };

  const handleUpgradeVoidMiner = (machineId: string) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const m = wd.machines.find((x) => x.id === machineId);
    if (!m) return;
    const curTier = m.voidTier || 1;
    const nextSpec = VOID_MINER_TIERS.find((t) => t.tier === curTier + 1);
    if (!nextSpec) return;
    if (wd.mode !== 'peaceful') {
      if (ch.credits < nextSpec.upgradeCoinCost) {
        showToast(`Need ${nextSpec.upgradeCoinCost} Coins to upgrade Void Ore Miner.`, 'error');
        return;
      }
      for (const req of nextSpec.upgradeInputs) {
        if ((ch.inventory[req.itemId] || 0) + (wd.storageInventory[req.itemId] || 0) < req.qty) {
          showToast(`Missing ${req.qty}× ${ITEMS[req.itemId]?.name}.`, 'error');
          return;
        }
      }
      mutateCharacter((prev) => ({
        ...prev,
        credits: Math.max(0, prev.credits - nextSpec.upgradeCoinCost),
      }));
      for (const req of nextSpec.upgradeInputs) {
        consumeItemFromBagOrVault(req.itemId, req.qty);
      }
    }
    handleUpdateMachine({ ...m, voidTier: nextSpec.tier });
    gameAudio.playPurchase();
    showToast(`Upgraded Void Ore Miner to ${nextSpec.label} (${nextSpec.yieldMult}× Yield)!`, 'info');
  };

  const handleFeedSingularityBulk = (machineId: string, target: SingularityTargetId) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const m = wd.machines.find((x) => x.id === machineId);
    if (!m) return;
    const sSpec = SINGULARITY_SPECS[target];
    const curMap = { ...(m.singularityProgress || {}) };
    let curVal = curMap[target] || 0;
    let fedTotal = 0;
    for (const itemId of sSpec.acceptedInputs) {
      if (curVal >= sSpec.requiredUnits) break;
      const avail = (ch.inventory[itemId] || 0) + (wd.storageInventory[itemId] || 0);
      if (avail <= 0) continue;
      const take = Math.min(avail, sSpec.requiredUnits - curVal);
      if (consumeItemFromBagOrVault(itemId, take)) {
        curVal += take;
        fedTotal += take;
      }
    }
    if (fedTotal <= 0) {
      showToast(`No accepted materials in Bag or Vault for ${sSpec.name}.`, 'error');
      return;
    }
    if (curVal >= sSpec.requiredUnits) {
      curMap[target] = curVal - sSpec.requiredUnits;
      handleUpdateMachine({ ...m, singularityProgress: curMap });
      addItemToChar(target, 1);
      gameAudio.playPurchase();
      showToast(`COMPRESSED 1× ${sSpec.name}!`, 'info');
    } else {
      curMap[target] = curVal;
      handleUpdateMachine({ ...m, singularityProgress: curMap });
      gameAudio.playCoalLoad();
      showToast(`Fed +${fedTotal} units into ${sSpec.name} (${curVal}/${sSpec.requiredUnits}).`, 'info');
    }
  };

  // --- Soft-Lock Safeguard: Skyblock Emergency Sapling & Crook Recovery ---
  const handleEmergencySkyblockRecovery = () => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch || (wd.mapType !== 'skyblock' && wd.mapType !== 'oneblock')) return;
    const hasWood =
      (ch.inventory.oak_sapling || 0) +
        (wd.storageInventory.oak_sapling || 0) +
        (ch.inventory.wood_log || 0) +
        (wd.storageInventory.wood_log || 0) >
      0;
    if (hasWood) {
      showToast('You already have Oak Saplings or Wood Logs available.', 'info');
      return;
    }
    addItemToChar('oak_sapling', 1);
    addItemToChar('stone_pebble', 4);
    if ((ch.inventory.wooden_crook || 0) === 0 && (ch.inventory.bone_crook || 0) === 0) {
      addItemToChar('wooden_crook', 1);
    }
    gameAudio.playPurchase();
    showToast('Emergency Skyblock Recovery: Granted +1 Oak Sapling, +4 Pebbles & Wooden Crook!', 'info');
  };

  const handleInstallAugment = (machineId: string, augmentId: AugmentId) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const m = wd.machines.find((x) => x.id === machineId);
    if (!m) return;
    if (!canControlMachineInWorld(m, ch, wd, 'toggleMachines')) {
      gameAudio.playClaimLocked();
      showToast(
        `Locked: Only ${m.ownerName || 'the player who placed this machine'} can install augments.`,
        'claim_locked'
      );
      return;
    }
    const currentAugs = m.augments || [];
    if (currentAugs.length >= 3) {
      showToast('All 3 Augment Addon slots are full — eject one first.', 'error');
      return;
    }

    const isCreative = wd.mode === 'peaceful';
    const inBag = ch.inventory[augmentId] || 0;
    const inMe = wd.storageInventory[augmentId] || 0;
    if (!isCreative && inBag + inMe <= 0) {
      showToast(`No ${AUGMENT_SPECS[augmentId].name} in Backpack or Vault Storage.`, 'error');
      return;
    }

    if (!isCreative) {
      if (inBag > 0) {
        mutateCharacter((prev) => {
          const inv = { ...prev.inventory };
          inv[augmentId] = Math.max(0, (inv[augmentId] || 1) - 1);
          if (inv[augmentId] === 0) delete inv[augmentId];
          return { ...prev, inventory: inv };
        });
      } else {
        const nextStorage = { ...wd.storageInventory };
        nextStorage[augmentId] = Math.max(0, (nextStorage[augmentId] || 1) - 1);
        if (nextStorage[augmentId] === 0) delete nextStorage[augmentId];
        setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
        }
      }
    }

    const updated: PlacedMachine = {
      ...m,
      augments: [...currentAugs, augmentId],
    };
    handleUpdateMachine(updated);
    gameAudio.playCableConnect();
    showToast(`Installed ${AUGMENT_SPECS[augmentId].name}!`, 'info');
  };

  const handleRemoveAugment = (machineId: string, slotIndex: number) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const m = wd.machines.find((x) => x.id === machineId);
    if (!m || !m.augments || !m.augments[slotIndex]) return;
    if (!canControlMachineInWorld(m, ch, wd, 'toggleMachines')) {
      gameAudio.playClaimLocked();
      showToast(
        `Locked: Only ${m.ownerName || 'the player who placed this machine'} can eject augments.`,
        'claim_locked'
      );
      return;
    }
    const removedAug = m.augments[slotIndex];
    const nextAugs = m.augments.filter((_, idx) => idx !== slotIndex);
    handleUpdateMachine({ ...m, augments: nextAugs });
    addItemToChar(removedAug, 1);
    gameAudio.playBlockPlace();
    showToast(`Ejected ${AUGMENT_SPECS[removedAug].name} to Backpack.`, 'info');
  };

  const handleCollectHopper = (machineId: string) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const m = wd.machines.find((x) => x.id === machineId);
    if (!m) return;
    if (!checkClaimAccess(m.x, m.z, 'collect outputs from this machine', 'openChests')) return;
    if (!canControlMachineInWorld(m, ch, wd, 'openChests')) {
      gameAudio.playClaimLocked();
      showToast(
        `Locked: Only ${m.ownerName || 'the player who placed this machine'} (or a Trusted Friend with Open Chests permission) can collect its hopper.`,
        'claim_locked'
      );
      return;
    }

    const entries = Object.entries(m.outputBuffer || {}).filter(([, q]) => (q || 0) > 0);
    if (entries.length === 0) return;

    mutateCharacter((prev) => {
      const inv = { ...prev.inventory };
      for (const [id, q] of entries) {
        const itemId = id as ResourceItemId;
        inv[itemId] = (inv[itemId] || 0) + (q || 0);
      }
      return { ...prev, inventory: inv };
    });

    handleUpdateMachine({ ...m, outputBuffer: {} });
    gameAudio.playPurchase();
    showToast('Collected machine hopper outputs into backpack.', 'info');
  };

  // --- Remote Placed-Machine Command Drawer Batch & Teleport Handlers (Owner-Only) ---
  const handleTeleportToMachine = useCallback(
    (machine: PlacedMachine) => {
      const wd = worldRef.current;
      if (!wd) return;
      const safeY = Math.max(
        machine.y + 1.2,
        getSurfaceHeight(wd.seed, Math.floor(machine.x), Math.floor(machine.z)) + 1.2
      );
      engineRef.current?.teleportTo(machine.x + 0.5, safeY, machine.z + 1.5);
      gameAudio.playClaimCreated();
      const normKind = normalizeMachineKind(machine.kind);
      showToast(
        `Teleported to ${MACHINE_SPECS[normKind]?.name || normKind} at (${machine.x}, ${machine.y}, ${machine.z}).`,
        'info'
      );
    },
    [showToast]
  );

  const handleBatchFuelMyMachines = useCallback(() => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;

    const myGenerators = wd.machines.filter((m) => {
      const nk = normalizeMachineKind(m.kind);
      return (
        (nk === 'firewood_boiler' || nk === 'coal_generator' || nk === 'powah_reactor') &&
        isMachinePlacedByPlayer(m, ch.uid, wd.ownerId)
      );
    });

    if (myGenerators.length === 0) {
      showToast('You have no placed Firewood Boilers, Dynamos, or Helio-Core Reactors to fuel.', 'error');
      return;
    }

    const isCreative = wd.mode === 'peaceful';
    const nextInv = { ...ch.inventory };
    const nextStorage = { ...wd.storageInventory };
    let storageChanged = false;
    let invChanged = false;
    let fueledMachinesCount = 0;
    let totalFuelLoaded = 0;

    const updatedMachines = wd.machines.map((m) => {
      const nk = normalizeMachineKind(m.kind);
      const isGen = nk === 'firewood_boiler' || nk === 'coal_generator' || nk === 'powah_reactor';
      if (!isGen || !isMachinePlacedByPlayer(m, ch.uid, wd.ownerId)) return m;

      const candidates: ResourceItemId[] =
        nk === 'powah_reactor'
          ? ['blazegold_ingot', 'coal']
          : nk === 'firewood_boiler'
            ? ['firewood_bundle', 'coal']
            : ['coal', 'firewood_bundle'];

      let chosenFuel: ResourceItemId = candidates[0];
      let avail = isCreative ? 4 : 0;

      if (!isCreative) {
        for (const cand of candidates) {
          const count = (nextInv[cand] || 0) + (nextStorage[cand] || 0);
          if (count > 0) {
            chosenFuel = cand;
            avail = count;
            break;
          }
        }
      }

      const toLoad = Math.min(4, avail);
      if (toLoad <= 0) return m;

      if (!isCreative) {
        const fromBag = Math.min(toLoad, nextInv[chosenFuel] || 0);
        const fromMe = toLoad - fromBag;
        if (fromBag > 0) {
          nextInv[chosenFuel] = Math.max(0, (nextInv[chosenFuel] || 0) - fromBag);
          if (nextInv[chosenFuel] === 0) delete nextInv[chosenFuel];
          invChanged = true;
        }
        if (fromMe > 0) {
          nextStorage[chosenFuel] = Math.max(0, (nextStorage[chosenFuel] || 0) - fromMe);
          if (nextStorage[chosenFuel] === 0) delete nextStorage[chosenFuel];
          storageChanged = true;
        }
      }

      const burnPerUnit =
        chosenFuel === 'blazegold_ingot'
          ? 90
          : chosenFuel === 'firewood_bundle'
            ? COAL_BURN_SECONDS_PER_UNIT
            : 25;
      const needsInstantIgnite = m.coalFuelSeconds <= 0;
      const nextM: PlacedMachine = {
        ...m,
        coalFuelSeconds: needsInstantIgnite ? burnPerUnit : m.coalFuelSeconds,
        coalBuffer: m.coalBuffer + (needsInstantIgnite ? toLoad - 1 : toLoad),
      };
      fueledMachinesCount++;
      totalFuelLoaded += toLoad;
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'machine:update', machine: nextM });
      }
      return nextM;
    });

    if (fueledMachinesCount === 0) {
      showToast('No Firewood Bundles, Coal, or Pyrosteel available in Backpack or Vault Drive.', 'error');
      return;
    }

    if (invChanged) {
      mutateCharacter((prev) => ({ ...prev, inventory: nextInv }));
    }
    setActiveWorld((prev) =>
      prev
        ? {
            ...prev,
            machines: updatedMachines,
            storageInventory: storageChanged ? nextStorage : prev.storageInventory,
          }
        : prev
    );
    worldDirtyRef.current = true;
    if (storageChanged && isMultiplayerRef.current) {
      mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
    }
    gameAudio.playCoalLoad();
    showToast(
      `Loaded ${totalFuelLoaded} fuel units across ${fueledMachinesCount} of your generators!`,
      'info'
    );
  }, [mutateCharacter, showToast]);

  const handleBatchCollectMyHoppers = useCallback(() => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;

    let collectedTotal = 0;
    let machinesCleared = 0;
    const nextInv = { ...ch.inventory };

    const updatedMachines = wd.machines.map((m) => {
      if (!isMachinePlacedByPlayer(m, ch.uid, wd.ownerId)) return m;
      const entries = Object.entries(m.outputBuffer || {}).filter(([, q]) => (q || 0) > 0);
      if (entries.length === 0) return m;
      for (const [id, q] of entries) {
        const itemId = id as ResourceItemId;
        const count = q || 0;
        nextInv[itemId] = (nextInv[itemId] || 0) + count;
        collectedTotal += count;
      }
      machinesCleared++;
      const nextM: PlacedMachine = { ...m, outputBuffer: {} };
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'machine:update', machine: nextM });
      }
      return nextM;
    });

    if (collectedTotal === 0) {
      showToast('All of your placed machine hoppers are currently empty.', 'info');
      return;
    }

    mutateCharacter((prev) => ({ ...prev, inventory: nextInv }));
    setActiveWorld((prev) => (prev ? { ...prev, machines: updatedMachines } : prev));
    worldDirtyRef.current = true;
    gameAudio.playPurchase();
    showToast(
      `Collected ${collectedTotal} items from ${machinesCleared} of your placed machines!`,
      'info'
    );
  }, [mutateCharacter, showToast]);

  const handleBatchToggleMyMachines = useCallback(
    (enable: boolean) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd || !ch) return;

      let toggledCount = 0;
      const updatedMachines = wd.machines.map((m) => {
        if (m.kind === 'claim_beacon') return m;
        if (!isMachinePlacedByPlayer(m, ch.uid, wd.ownerId)) return m;
        if (m.enabled === enable) return m;
        toggledCount++;
        const nextM: PlacedMachine = { ...m, enabled: enable };
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'machine:update', machine: nextM });
        }
        return nextM;
      });

      if (toggledCount === 0) {
        showToast(
          enable
            ? 'All of your placed machines are already running.'
            : 'All of your placed machines are already paused.',
          'info'
        );
        return;
      }

      setActiveWorld((prev) => (prev ? { ...prev, machines: updatedMachines } : prev));
      worldDirtyRef.current = true;
      gameAudio.playMachineOpen();
      showToast(
        `${enable ? 'Started' : 'Paused'} ${toggledCount} of your placed machines.`,
        'info'
      );
    },
    [showToast]
  );

  // --- FTB Quest Book Milestone Claim Handler ---
  const handleClaimQuestReward = useCallback(
    (questId: string) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd || !ch) return;

      const quest =
        FTB_MINECRAFT_QUESTS.find((q) => q.id === questId) ||
        FTB_REMAKE_QUESTS.find((q) => q.id === questId) ||
        FTB_MODPACK_EXTRA_QUESTS.find((q) => q.id === questId) ||
        SKYBLOCK_ALL_IN_ONE_QUESTS.find((q) => q.id === questId) ||
        ALL_IN_ONE_QUESTS.find((q) => q.id === questId) ||
        FTB_QUESTS.find((q) => q.id === questId);
      if (!quest) return;
      if ((ch.claimedQuestIds || []).includes(questId)) return;
      if (!quest.isCompleted(ch, wd)) {
        showToast(`Complete "${quest.objectiveSummary}" first to claim this Frontier Quest reward.`, 'error');
        return;
      }

      gameAudio.playPurchase();
      mutateCharacter((prev) => {
        const nextInv = { ...prev.inventory };
        const nextHotbar = [...prev.hotbar];
        for (const reward of quest.rewardItems) {
          nextInv[reward.itemId] = (nextInv[reward.itemId] || 0) + reward.qty;
          if (!nextHotbar.includes(reward.itemId)) {
            const emptyIdx = nextHotbar.findIndex((s) => s === null);
            if (emptyIdx !== -1) nextHotbar[emptyIdx] = reward.itemId;
          }
        }
        let xp = prev.xp + quest.rewardXp;
        let level = prev.level;
        let maxHealth = prev.maxHealth;
        let health = prev.health;
        let skillPoints = prev.skillPoints ?? 1;
        while (xp >= xpForNextLevel(level)) {
          xp -= xpForNextLevel(level);
          level += 1;
          maxHealth += 5;
          health = Math.min(maxHealth, health + 5);
          skillPoints += 1;
        }
        return {
          ...prev,
          credits: prev.credits + quest.rewardCredits,
          xp,
          level,
          health,
          maxHealth,
          skillPoints,
          inventory: nextInv,
          hotbar: nextHotbar,
          claimedQuestIds: [...(prev.claimedQuestIds || []), questId],
        };
      });

      showToast(
        `Frontier Quest Completed: "${quest.title}" (+${quest.rewardCredits} Coins, +${quest.rewardXp} XP)!`,
        'info'
      );
    },
    [mutateCharacter, showToast]
  );

  // --- Resource-Crafted Pickaxe Upgrade Handler ---
  const handleCraftPickaxe = useCallback(
    (tier: PickaxeTier) => {
      const meta = PICKAXE_TIERS.find((t) => t.tier === tier);
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!meta || !ch || !wd) return;
      const inputs = meta.craftInputs || [];
      const isCreative = wd.mode === 'peaceful';

      if (!isCreative && inputs.length > 0) {
        const canAfford = inputs.every(
          (inp) => (ch.inventory[inp.itemId] || 0) + (wd.storageInventory[inp.itemId] || 0) >= inp.qty
        );
        if (!canAfford) {
          showToast(`Missing materials to craft ${meta.name}.`, 'error');
          return;
        }
      }

      const nextStorage = { ...wd.storageInventory };
      let storageChanged = false;
      const bagDeductions: Partial<Record<ResourceItemId, number>> = {};

      if (!isCreative) {
        for (const inp of inputs) {
          let rem = inp.qty;
          const availBag = Math.max(0, (ch.inventory[inp.itemId] || 0) - (bagDeductions[inp.itemId] || 0));
          const fromBag = Math.min(rem, availBag);
          if (fromBag > 0) {
            bagDeductions[inp.itemId] = (bagDeductions[inp.itemId] || 0) + fromBag;
            rem -= fromBag;
          }
          if (rem > 0) {
            nextStorage[inp.itemId] = Math.max(0, (nextStorage[inp.itemId] || 0) - rem);
            if (nextStorage[inp.itemId] === 0) delete nextStorage[inp.itemId];
            storageChanged = true;
          }
        }
      }

      mutateCharacter((prev) => {
        const inv = { ...prev.inventory };
        for (const [itemId, amt] of Object.entries(bagDeductions) as [ResourceItemId, number][]) {
          inv[itemId] = Math.max(0, (inv[itemId] || 0) - amt);
          if (inv[itemId] === 0) delete inv[itemId];
        }
        return {
          ...prev,
          inventory: inv,
          pickaxeTier: tier,
        };
      });

      if (storageChanged) {
        setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
        }
      }
      gameAudio.playPurchase();
      showToast(`Crafted & equipped ${meta.name} (Harvest Power ${meta.harvestPower})!`, 'info');
    },
    [mutateCharacter, showToast]
  );

  // --- Minecraft-Style Survival Food / Saturation / Hunger Handler (Smart Eat Best Meal · R) ---
  const handleEatRation = useCallback(() => {
    const ch = characterRef.current;
    const wd = worldRef.current;
    if (!ch || !wd) return;
    const isCreative = wd.mode === 'peaceful';

    let chosenId: ResourceItemId | null = null;
    let source: 'bag' | 'storage' | 'creative' = 'creative';
    if (isCreative) {
      chosenId = 'cooked_beef';
    } else {
      for (const id of PLAYER_EAT_MEAL_ORDER) {
        if ((ch.inventory[id] || 0) > 0) {
          chosenId = id;
          source = 'bag';
          break;
        }
        if ((wd.storageInventory[id] || 0) > 0) {
          chosenId = id;
          source = 'storage';
          break;
        }
      }
    }

    if (!chosenId) {
      showToast(
        'No food available! Plant crops, cook Bread/Baked Potatoes/Steak in the Kitchen or Workbench, or forage Field Rations.',
        'error'
      );
      return;
    }

    const foodSpec = EDIBLE_FOOD_STATS[chosenId] || EDIBLE_FOOD_STATS.cooked_ration!;
    const isFarmerActive = hasActiveJob(ch, 'farmer');
    const classMult = isFarmerActive ? 1.25 : 1;
    const hungerGain = Math.round(foodSpec.hunger * classMult);
    const saturationGain = Math.round(foodSpec.saturation * classMult);
    const hpGain = Math.round(foodSpec.heal * classMult);

    gameAudio.playPurchase();
    if (source === 'storage') {
      const nextStorage = { ...wd.storageInventory };
      nextStorage[chosenId] = Math.max(0, (nextStorage[chosenId] || 1) - 1);
      if (nextStorage[chosenId] === 0) delete nextStorage[chosenId];
      setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
      worldDirtyRef.current = true;
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
      }
    }

    mutateCharacter((prev) => {
      const inv = { ...prev.inventory };
      if (source === 'bag' && (inv[chosenId!] || 0) > 0) {
        inv[chosenId!] = Math.max(0, (inv[chosenId!] || 1) - 1);
        if (inv[chosenId!] === 0) delete inv[chosenId!];
      }
      return {
        ...prev,
        inventory: inv,
        hunger: Math.min(prev.maxHunger ?? 100, Math.round((prev.hunger ?? 100) + hungerGain)),
        saturation: Math.min(100, Math.round((prev.saturation ?? 40) + saturationGain)),
        health: Math.min(prev.maxHealth, prev.health + hpGain),
      };
    });
    showToast(
      `Ate ${foodSpec.label} (+${hungerGain}% Hunger, +${saturationGain}% Saturation, +${hpGain} HP).`,
      'info'
    );
  }, [mutateCharacter, showToast]);

  // --- Active Minecraft Hunger / Saturation / Natural Health Regen & Hired Workers Loop ---
  useEffect(() => {
    if (!activeWorld) return;
    const timer = window.setInterval(() => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      const eng = engineRef.current;
      if (!wd || !ch) return;

      workerTickCounterRef.current += 1;
      const isStarvationTick = workerTickCounterRef.current % 3 === 0; // Every 6 seconds
      const isWorkerCycle = workerTickCounterRef.current % 6 === 0; // Every 12 seconds (balanced vs placed machines)

      // 1. Minecraft-Authentic Player Hunger, Saturation, Natural Health Regen & Starvation (Survival Mode)
      if (wd.mode === 'survival') {
        const pos = eng?.getPlayerPosition() || { x: 0.5, y: 4, z: 0.5 };
        const movedDist = Math.hypot(
          pos.x - lastHungerPosRef.current.x,
          pos.z - lastHungerPosRef.current.z
        );
        lastHungerPosRef.current = { x: pos.x, z: pos.z };

        const isFarmerActive = hasActiveJob(ch, 'farmer');
        const farmerLvl = getJobLevel(ch, 'farmer');
        const threat = worldThreatRef.current;
        const dimDrainMult =
          activeDimensionRef.current === 'chaos_island'
            ? 1.2
            : activeDimensionRef.current === 'nether' || activeDimensionRef.current === 'the_end'
              ? 1.12
              : 1.0;
        // Movement + baseline metabolic exhaustion scaled cleanly by World Threat Tier & Dimension
        const baseExhaustion =
          movedDist > 0.25
            ? isFarmerActive
              ? farmerLvl >= 2
                ? 0.36
                : 0.45
              : 0.9
            : isFarmerActive
              ? 0.15
              : 0.3;
        const moveExhaustion = Math.round(baseExhaustion * threat.hungerDrainMult * dimDrainMult * 100) / 100;

        let currHunger = ch.hunger ?? 100;
        let currSat = ch.saturation ?? 60;
        let currHp = ch.health;
        const maxHp = ch.maxHealth;
        const maxHunger = ch.maxHunger ?? 100;

        const standingSafeTown = findTownAtCoord(wd.seed, pos.x, pos.z, wd.mapType);
        const inPeacefulSanctuary = Boolean(standingSafeTown && standingSafeTown.nonPvp);

        if (inPeacefulSanctuary) {
          // Safe Zone Town Sanctuary Aura: no hunger drain + passive HP & Hunger recovery!
          if (currHp > 0 && currHp < maxHp) {
            currHp = Math.min(maxHp, currHp + 6);
          }
          if (currHunger < maxHunger) {
            currHunger = Math.min(maxHunger, Math.round((currHunger + 3) * 10) / 10);
          }
        } else {
          // Drain saturation first, then hunger drumsticks
          if (currSat >= moveExhaustion) {
            currSat = Math.max(0, Math.round((currSat - moveExhaustion) * 10) / 10);
          } else {
            const rem = moveExhaustion - currSat;
            currSat = 0;
            currHunger = Math.max(0, Math.round((currHunger - rem) * 10) / 10);
          }

          // Natural Health Regeneration: starts earlier (75%) during Days 1-2 Safe Opening, then 85% from Tier I+
          if (currHunger >= threat.naturalRegenHungerThreshold && currHp < maxHp && currHp > 0) {
            const healAmt = isFarmerActive ? 5 : 4;
            currHp = Math.min(maxHp, currHp + healAmt);
            if (currSat >= 4) {
              currSat = Math.max(0, currSat - 4);
            } else {
              currHunger = Math.max(0, currHunger - 2);
            }
          }
        }

        // Starvation at 0% Hunger (scales gently from 2 dmg in Safe Opening up to 10 dmg in Tier V Endgame)
        if (!inPeacefulSanctuary && currHunger <= 0 && isStarvationTick) {
          eng?.triggerHurtCameraShake();
          handlePlayerDamaged(threat.starvationDamage, 'Starvation — Eat Food (R)!');
        } else if (
          currHunger !== (ch.hunger ?? 100) ||
          currSat !== (ch.saturation ?? 60) ||
          currHp !== ch.health
        ) {
          mutateCharacter((prev) => ({
            ...prev,
            hunger: currHunger,
            saturation: currSat,
            health: currHp,
          }));
        }
      }

      // 2. Direct AE2 Wireless Town Market Auto-Sell (runs every 12s without needing workers)
      if (isWorkerCycle) {
        const orders = wd.ae2TownSellOrders || {};
        const keeps = wd.ae2AutoSellKeepThresholds || {};
        const hasAnySellRule =
          Object.keys(orders).length > 0 || Object.keys(keeps).length > 0;
        if (hasAnySellRule) {
          const nextStorage = { ...wd.storageInventory };
          const nextOrders: Partial<Record<ResourceItemId, number>> = { ...orders };
          let totalCoinsEarned = 0;
          let storageChanged = false;
          let ordersChanged = false;
          const hasCrafter = hasActiveJob(ch, 'crafter');
          const crafterLvl = getJobLevel(ch, 'crafter');
          const classMult = hasCrafter ? 1.2 + Math.min(0.15, (crafterLvl - 1) * 0.03) : 1.0;

          const candidateIds = new Set<ResourceItemId>([
            ...(Object.keys(orders) as ResourceItemId[]),
            ...(Object.keys(keeps) as ResourceItemId[]),
          ]);

          for (const itemId of candidateIds) {
            const avail = nextStorage[itemId] || 0;
            if (avail <= 0) continue;
            const basePrice = ITEMS[itemId]?.sellPrice || 0;
            if (basePrice <= 0) continue;
            const unitPrice = Math.max(
              1,
              Math.round(basePrice * classMult * worldThreatRef.current.autoSellMarginMult)
            );

            let sellAmt = 0;
            const orderedQty = nextOrders[itemId] || 0;
            if (orderedQty > 0) {
              sellAmt = Math.min(avail, orderedQty);
              const remOrder = orderedQty - sellAmt;
              if (remOrder > 0) nextOrders[itemId] = remOrder;
              else delete nextOrders[itemId];
              ordersChanged = true;
            } else if (typeof keeps[itemId] === 'number' && keeps[itemId]! >= 0) {
              const surplus = avail - keeps[itemId]!;
              if (surplus > 0) sellAmt = surplus;
            }

            if (sellAmt > 0) {
              const nextQty = avail - sellAmt;
              if (nextQty > 0) nextStorage[itemId] = nextQty;
              else delete nextStorage[itemId];
              totalCoinsEarned += sellAmt * unitPrice;
              storageChanged = true;
            }
          }

          if (storageChanged && totalCoinsEarned > 0) {
            setActiveWorld((prev) =>
              prev
                ? {
                    ...prev,
                    storageInventory: nextStorage,
                    ...(ordersChanged ? { ae2TownSellOrders: nextOrders } : {}),
                  }
                : prev
            );
            worldDirtyRef.current = true;
            if (isMultiplayerRef.current) {
              mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
            }
            mutateCharacter((prev) => ({
              ...prev,
              credits: prev.credits + totalCoinsEarned,
            }));
          }
        }
      }
    }, 2000);

    return () => window.clearInterval(timer);
  }, [activeWorld?.id, handlePlayerDamaged, mutateCharacter]);

  const handleWirelessMeTransfer = useCallback(
    (itemId: ResourceItemId, deltaToStorage: number) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd || !ch || deltaToStorage === 0) return;

      if (deltaToStorage > 0) {
        const avail = ch.inventory[itemId] || 0;
        const amt = Math.min(avail, deltaToStorage);
        if (amt <= 0) return;
        mutateCharacter((prev) => {
          const inv = { ...prev.inventory };
          inv[itemId] = Math.max(0, (inv[itemId] || 0) - amt);
          if (inv[itemId] === 0) delete inv[itemId];
          return { ...prev, inventory: inv };
        });
        setActiveWorld((prev) =>
          prev
            ? {
                ...prev,
                storageInventory: {
                  ...prev.storageInventory,
                  [itemId]: (prev.storageInventory[itemId] || 0) + amt,
                },
              }
            : prev
        );
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'storage:update', itemId, delta: amt });
        }
      } else {
        const avail = wd.storageInventory[itemId] || 0;
        const amt = Math.min(avail, Math.abs(deltaToStorage));
        if (amt <= 0) return;
        setActiveWorld((prev) => {
          if (!prev) return prev;
          const nextStorage = { ...prev.storageInventory };
          nextStorage[itemId] = Math.max(0, (nextStorage[itemId] || 0) - amt);
          if (nextStorage[itemId] === 0) delete nextStorage[itemId];
          return { ...prev, storageInventory: nextStorage };
        });
        worldDirtyRef.current = true;
        addItemToChar(itemId, amt);
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'storage:update', itemId, delta: -amt });
        }
      }
    },
    [addItemToChar, mutateCharacter]
  );

  const handleStorageTransfer = (
    _machineId: string,
    itemId: ResourceItemId,
    deltaToStorage: number
  ) => {
    handleWirelessMeTransfer(itemId, deltaToStorage);
  };

  const handleDepositAllToMe = useCallback(() => {
    const ch = characterRef.current;
    const wd = worldRef.current;
    if (!ch || !wd) return;
    let movedCount = 0;
    const toDeposit: [ResourceItemId, number][] = [];
    for (const [id, qty] of Object.entries(ch.inventory)) {
      const meta = ITEMS[id as ResourceItemId];
      if (
        qty &&
        qty > 0 &&
        meta &&
        (meta.category === 'ore' ||
          meta.category === 'clump' ||
          meta.category === 'ingot' ||
          meta.category === 'fuel')
      ) {
        toDeposit.push([id as ResourceItemId, qty]);
        movedCount += qty;
      }
    }
    if (movedCount > 0) {
      const nextStorage = { ...wd.storageInventory };
      for (const [itemId, qty] of toDeposit) {
        nextStorage[itemId] = (nextStorage[itemId] || 0) + qty;
      }
      mutateCharacter((prev) => {
        const inv = { ...prev.inventory };
        for (const [itemId, qty] of toDeposit) {
          inv[itemId] = Math.max(0, (inv[itemId] || 0) - qty);
          if (inv[itemId] === 0) delete inv[itemId];
        }
        return { ...prev, inventory: inv };
      });
      setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
      worldDirtyRef.current = true;
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
      }
      gameAudio.playPurchase();
      showToast(`Deposited ${movedCount} ores, clumps, ingots & firewood into Omni-Vault Drive.`, 'info');
    } else {
      showToast('No raw ores, clumps, ingots, or firewood in backpack to deposit.', 'info');
    }
  }, [mutateCharacter, showToast]);

  const handleDepositAllOres = (_machineId: string) => {
    handleDepositAllToMe();
  };

  // --- Claim Manager Handlers (with Multiplayer Sync & Granular Trusted Permissions) ---
  const handleAddTrustedFriend = (claimId: string, friend: TrustedFriend) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const claim = wd.claims.find((c) => c.id === claimId);
    if (!claim || !isClaimOwner(claim, { uid: ch.uid, displayName: ch.characterName })) return;
    setActiveWorld((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        claims: prev.claims.map((c) => {
          if (c.id !== claimId) return c;
          return { ...c, trustedFriends: [...c.trustedFriends, friend] };
        }),
      };
    });
    worldDirtyRef.current = true;
    if (isMultiplayerRef.current) {
      mpClientRef.current?.send({ type: 'claim:add_trusted', claimId, friend });
    }
    showToast(`Added ${friend.displayName} to Trusted Friends on "${claim.label}".`, 'info');
  };

  const handleUpdateTrustedFriendPermissions = (
    claimId: string,
    friendUidOrName: string,
    permissions: TrustedFriendPermissions
  ) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const claim = wd.claims.find((c) => c.id === claimId);
    if (!claim || !isClaimOwner(claim, { uid: ch.uid, displayName: ch.characterName })) return;
    const keyLower = friendUidOrName.toLowerCase();
    setActiveWorld((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        claims: prev.claims.map((c) => {
          if (c.id !== claimId) return c;
          return {
            ...c,
            trustedFriends: c.trustedFriends.map((f) =>
              f.uid === friendUidOrName || f.displayName.toLowerCase() === keyLower
                ? { ...f, permissions }
                : f
            ),
          };
        }),
      };
    });
    worldDirtyRef.current = true;
    if (isMultiplayerRef.current) {
      mpClientRef.current?.send({
        type: 'claim:update_trusted_perms',
        claimId,
        friendUid: friendUidOrName,
        permissions,
      });
    }
  };

  const handleRemoveTrustedFriend = (claimId: string, friendUidOrName: string) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const claim = wd.claims.find((c) => c.id === claimId);
    if (!claim || !isClaimOwner(claim, { uid: ch.uid, displayName: ch.characterName })) return;
    setActiveWorld((prev) =>
      prev
        ? {
            ...prev,
            claims: prev.claims.map((c) =>
              c.id === claimId
                ? {
                    ...c,
                    trustedFriends: c.trustedFriends.filter(
                      (f) =>
                        f.uid !== friendUidOrName &&
                        f.displayName.toLowerCase() !== friendUidOrName.toLowerCase()
                    ),
                  }
                : c
            ),
          }
        : prev
    );
    worldDirtyRef.current = true;
    if (isMultiplayerRef.current) {
      mpClientRef.current?.send({ type: 'claim:remove_trusted', claimId, friendUid: friendUidOrName });
    }
  };

  const handleRenameClaim = (claimId: string, label: string) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const claim = wd.claims.find((c) => c.id === claimId);
    if (!claim || !isClaimOwner(claim, { uid: ch.uid, displayName: ch.characterName })) return;
    setActiveWorld((prev) =>
      prev
        ? { ...prev, claims: prev.claims.map((c) => (c.id === claimId ? { ...c, label } : c)) }
        : prev
    );
    worldDirtyRef.current = true;
    if (isMultiplayerRef.current) {
      mpClientRef.current?.send({ type: 'claim:rename', claimId, label });
    }
  };

  const handleDeleteClaim = (claimId: string) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const claim = wd.claims.find((c) => c.id === claimId);
    if (!claim || !isClaimOwner(claim, { uid: ch.uid, displayName: ch.characterName })) return;
    setActiveWorld((prev) =>
      prev
        ? {
            ...prev,
            claims: prev.claims.filter((c) => c.id !== claimId),
            machines: prev.machines.filter(
              (m) =>
                m.id !== `m_beacon_${claimId}` &&
                !(m.kind === 'claim_beacon' && m.x === claim.beaconX && m.z === claim.beaconZ)
            ),
          }
        : prev
    );
    worldDirtyRef.current = true;
    if (isMultiplayerRef.current) {
      mpClientRef.current?.send({ type: 'claim:delete', claimId });
    }
  };

  const handleSyncFtbChunks = useCallback(
    (
      claimId: string,
      claimedChunks: FtbClaimedChunk[],
      teamColor?: string
    ) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd || !ch) return;
      const claim = wd.claims.find((c) => c.id === claimId);
      if (!claim || !isClaimOwner(claim, { uid: ch.uid, displayName: ch.characterName })) return;
      if (claimedChunks.length === 0) return;

      const forceLoadedChunks = claimedChunks.filter((c) => c.forceLoaded);
      const bbox = computeBoundingBoxFromChunks(claimedChunks);
      const updatedClaim: LandClaim12x12 = {
        ...claim,
        minX: bbox.minX,
        minZ: bbox.minZ,
        sizeX: bbox.sizeX,
        sizeZ: bbox.sizeZ,
        claimedChunks,
        forceLoadedChunks,
        teamColor: teamColor || claim.teamColor,
      };
      setActiveWorld((prev) =>
        prev
          ? {
              ...prev,
              claims: prev.claims.map((c) => (c.id === claimId ? updatedClaim : c)),
            }
          : prev
      );
      worldDirtyRef.current = true;
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({
          type: 'claim:sync_chunks',
          claimId,
          claimedChunks,
          teamColor: updatedClaim.teamColor,
        });
      }
      gameAudio.playClaimCreated();
    },
    []
  );

  const handleExpandClaim = (claimId: string, nextSize: number) => {
    const wd = worldRef.current;
    const ch = characterRef.current;
    if (!wd || !ch) return;
    const claim = wd.claims.find((c) => c.id === claimId);
    if (!claim || !isClaimOwner(claim, { uid: ch.uid, displayName: ch.characterName })) return;

    const dims = getClaimDimensions(claim);
    const tierSpec = getNextBuildZoneTier(dims.sizeX, dims.sizeZ);
    if (!tierSpec || tierSpec.size !== nextSize) return;

    const isCreative = wd.mode === 'peaceful';
    if (!isCreative) {
      if (ch.credits < tierSpec.coinCost) {
        showToast(`Need ${tierSpec.coinCost.toLocaleString()} Coins to expand your Build Zone.`, 'error');
        return;
      }
      const hasMats = tierSpec.resourceCosts.every(
        (m) => (ch.inventory[m.itemId] || 0) + (wd.storageInventory[m.itemId] || 0) >= m.qty
      );
      if (!hasMats) {
        showToast('Missing required materials in Backpack or Vault Drive to expand your Build Zone.', 'error');
        return;
      }
    }

    const { minX, minZ, sizeX, sizeZ } = computeClaimOrigin12x12(
      claim.beaconX,
      claim.beaconZ,
      tierSpec.size,
      tierSpec.size
    );
    const err = validateClaimExpansion(wd.claims, claimId, minX, minZ, sizeX, sizeZ);
    if (err) {
      gameAudio.playClaimLocked();
      showToast(err, 'claim_locked');
      return;
    }

    const candidate: LandClaim12x12 = {
      ...claim,
      minX,
      minZ,
      sizeX,
      sizeZ,
    };

    const nextStorage = { ...wd.storageInventory };
    let storageChanged = false;
    const bagDeductions: Partial<Record<ResourceItemId, number>> = {};

    if (!isCreative) {
      for (const inp of tierSpec.resourceCosts) {
        let rem = inp.qty;
        const availBag = Math.max(0, (ch.inventory[inp.itemId] || 0) - (bagDeductions[inp.itemId] || 0));
        const fromBag = Math.min(rem, availBag);
        if (fromBag > 0) {
          bagDeductions[inp.itemId] = (bagDeductions[inp.itemId] || 0) + fromBag;
          rem -= fromBag;
        }
        if (rem > 0) {
          nextStorage[inp.itemId] = Math.max(0, (nextStorage[inp.itemId] || 0) - rem);
          if ((nextStorage[inp.itemId] || 0) <= 0) delete nextStorage[inp.itemId];
          storageChanged = true;
        }
      }
    }

    mutateCharacter((prev) => {
      const inv = { ...prev.inventory };
      for (const [itemId, amt] of Object.entries(bagDeductions) as [ResourceItemId, number][]) {
        inv[itemId] = Math.max(0, (inv[itemId] || 0) - amt);
        if ((inv[itemId] || 0) <= 0) delete inv[itemId];
      }
      return {
        ...prev,
        credits: isCreative ? prev.credits : prev.credits - tierSpec.coinCost,
        inventory: inv,
      };
    });

    setActiveWorld((prev) =>
      prev
        ? {
            ...prev,
            claims: prev.claims.map((c) => (c.id === claimId ? candidate : c)),
            storageInventory: storageChanged ? nextStorage : prev.storageInventory,
          }
        : prev
    );
    worldDirtyRef.current = true;
    if (isMultiplayerRef.current) {
      mpClientRef.current?.send({
        type: 'claim:expand',
        claimId,
        minX,
        minZ,
        sizeX,
        sizeZ,
      });
      if (storageChanged) {
        mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
      }
    }
    gameAudio.playClaimCreated();
    showToast(
      `Expanded Build Zone "${claim.label}" to Tier ${tierSpec.tier} (${sizeX}×${sizeZ} Protected Sanctuary)!`,
      'info'
    );
  };

  // --- Player Character Customizer, Class, Hired Workers (1,000 Coins) & Trade Exchange Handlers ---
  const handleUpdateCharacterCustomization = useCallback(
    (name: string, appearance: CharacterProfile['appearance']) => {
      const cleanedName = name.trim().slice(0, 28) || 'Builder';
      gameAudio.playClaimCreated();
      mutateCharacter((prev) => ({
        ...prev,
        characterName: cleanedName,
        appearance,
      }));
      engineRef.current?.updateAppearance(appearance);
      engineRef.current?.setLocalIdentity(characterRef.current?.uid || '', cleanedName);
      showToast(`Saved 3D character appearance & display name (${cleanedName})!`, 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleToggleFtbJob = useCallback(
    (jobId: JobRoleId) => {
      const ch = characterRef.current;
      if (!ch) return;
      const spec = JOBS_REBORN_SPECS.find((c) => c.id === jobId);
      if (!spec) return;
      const maxSlots = JOBS_REBORN_SPECS.length;
      const cur = getEffectiveActiveJobs(ch);

      if (cur.includes(jobId)) {
        if (cur.length <= 1) {
          showToast('You must keep at least 1 active FTB Job role at all times!', 'error');
          return;
        }
        const nextJobs = cur.filter((j) => j !== jobId);
        gameAudio.playBlockBreak();
        mutateCharacter((prev) => ({
          ...prev,
          activeJobs: nextJobs,
          playerClass: nextJobs[0] || 'crafter',
          secondaryClass: nextJobs[1] || null,
        }));
        showToast(`Left ${spec.name} FTB Job (${nextJobs.length}/${maxSlots} active).`, 'info');
        return;
      }

      const nextJobs = [...cur, jobId];
      gameAudio.playClaimCreated();
      mutateCharacter((prev) => ({
        ...prev,
        activeJobs: nextJobs,
        playerClass: nextJobs[0] || 'crafter',
        secondaryClass: nextJobs[1] || null,
      }));
      showToast(`Joined ${spec.name} FTB Job — ${spec.tagline}!`, 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleSelectClass = useCallback(
    (classId: PlayerClassId) => {
      handleToggleFtbJob(normalizeToFtbJobId(classId));
    },
    [handleToggleFtbJob]
  );

  const handleClaimJobContract = useCallback(
    (contractId: string) => {
      const ch = characterRef.current;
      if (!ch) return;
      const contracts = ch.activeJobContracts || createDefaultJobContracts();
      const target = contracts.find((c) => c.id === contractId);
      if (!target || target.claimed || target.currentCount < target.targetCount) return;

      const jobSpec = JOBS_REBORN_SPECS.find((j) => j.id === target.jobId);
      gameAudio.playPurchase();
      mutateCharacter((prev) => {
        const nextJobProgress = {
          ...createInitialJobProgress(),
          ...(prev.jobProgress || {}),
        };
        const curProg = nextJobProgress[target.jobId] || { level: 1, xp: 0, totalActions: 0 };
        let level = Math.max(1, curProg.level || 1);
        let xp = (curProg.xp || 0) + target.rewardJobXp;
        while (xp >= getJobXpRequired(level)) {
          xp -= getJobXpRequired(level);
          level += 1;
        }
        nextJobProgress[target.jobId] = { ...curProg, level, xp };

        return {
          ...prev,
          credits: prev.credits + target.rewardCoins,
          jobProgress: nextJobProgress,
          guildRankXp: (prev.guildRankXp ?? 0) + (target.rewardGuildXp || 30),
          activeJobContracts: (prev.activeJobContracts || contracts).map((c) =>
            c.id === contractId ? { ...c, completed: true, claimed: true } : c
          ),
        };
      });
      showToast(
        `Job Contract Completed: ${target.title}! +${target.rewardCoins}c, +${target.rewardJobXp} ${jobSpec?.name || ''} XP & +${target.rewardGuildXp || 30} Guild XP!`,
        'info'
      );
    },
    [mutateCharacter, showToast]
  );

  const handleRefreshJobContracts = useCallback(() => {
    const ch = characterRef.current;
    const wd = worldRef.current;
    if (!ch || !wd) return;
    const isCreative = wd.mode === 'peaceful';
    if (!isCreative && ch.credits < 50) {
      showToast('Need 50 Coins to post fresh Town Job Board contracts.', 'error');
      return;
    }
    const freshSeed = Math.floor(Date.now() / 1000);
    gameAudio.playPurchase();
    mutateCharacter((prev) => ({
      ...prev,
      credits: isCreative ? prev.credits : Math.max(0, prev.credits - 50),
      activeJobContracts: createDefaultJobContracts(freshSeed),
    }));
    showToast('Posted 6 fresh Town Job Board Contracts!', 'info');
  }, [mutateCharacter, showToast]);

  const handleFulfillTownCommission = useCallback(
    (commissionId: string) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return;
      const orders = ch.townCommissions || createDefaultTownCommissions();
      const order = orders.find((o) => o.id === commissionId);
      if (!order || order.fulfilled) return;

      const isCreative = wd.mode === 'peaceful';
      const haveBag = ch.inventory[order.itemId] || 0;
      const haveVault = wd.storageInventory[order.itemId] || 0;
      if (!isCreative && haveBag + haveVault < order.qty) {
        showToast(
          `Need ${order.qty}× ${ITEMS[order.itemId]?.name || order.itemId} to fulfill ${order.npcName}'s commission.`,
          'error'
        );
        return;
      }

      const nextStorage = { ...wd.storageInventory };
      let storageChanged = false;
      let fromBag = 0;

      if (!isCreative) {
        fromBag = Math.min(order.qty, haveBag);
        const fromVault = order.qty - fromBag;
        if (fromVault > 0) {
          nextStorage[order.itemId] = Math.max(0, (nextStorage[order.itemId] || 0) - fromVault);
          if (nextStorage[order.itemId] === 0) delete nextStorage[order.itemId];
          storageChanged = true;
        }
      }

      gameAudio.playPurchase();
      mutateCharacter((prev) => {
        const nextInv = { ...prev.inventory };
        if (!isCreative && fromBag > 0) {
          nextInv[order.itemId] = Math.max(0, (nextInv[order.itemId] || 0) - fromBag);
          if (nextInv[order.itemId] === 0) delete nextInv[order.itemId];
        }
        if (order.bonusItemId && order.bonusItemQty) {
          nextInv[order.bonusItemId] = (nextInv[order.bonusItemId] || 0) + order.bonusItemQty;
        }
        return {
          ...prev,
          credits: prev.credits + order.rewardCoins,
          inventory: nextInv,
          guildRankXp: (prev.guildRankXp ?? 0) + order.rewardGuildXp,
          townCommissions: (prev.townCommissions || orders).map((o) =>
            o.id === commissionId ? { ...o, fulfilled: true } : o
          ),
        };
      });

      if (storageChanged) {
        setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
        }
      }

      awardFtbJobAction('crafter', 2, 0);
      showToast(
        `Commission Fulfilled for ${order.npcName}! +${order.rewardCoins} Coins & +${order.rewardGuildXp} Artisan Guild XP!`,
        'info'
      );
    },
    [awardFtbJobAction, mutateCharacter, showToast]
  );

  const handleRefreshTownCommissions = useCallback(() => {
    const ch = characterRef.current;
    const wd = worldRef.current;
    if (!ch || !wd) return;
    const isCreative = wd.mode === 'peaceful';
    if (!isCreative && ch.credits < 60) {
      showToast('Need 60 Coins to request a new slate of Town NPC Commissions.', 'error');
      return;
    }
    const dayBucket = Math.floor(Date.now() / 1000);
    gameAudio.playPurchase();
    mutateCharacter((prev) => ({
      ...prev,
      credits: isCreative ? prev.credits : Math.max(0, prev.credits - 60),
      townCommissions: createDefaultTownCommissions(dayBucket),
    }));
    showToast('Spawn Town Guild Board posted 4 new NPC Commissions!', 'info');
  }, [mutateCharacter, showToast]);

  const handleActivateTownShrine = useCallback(
    (shrineId: TownShrineId) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return;
      const spec = TOWN_SHRINE_SPECS.find((s) => s.id === shrineId);
      if (!spec) return;

      const isCreative = wd.mode === 'peaceful';
      const pos = engineRef.current?.getPlayerPosition() || playerPosRef.current;
      const town = findTownAtCoord(wd.seed, pos.x, pos.z, wd.mapType);
      const inSafeTown =
        wd.mapType === 'skyblock' || wd.mapType === 'oneblock' || Boolean(town && town.nonPvp);

      if (!isCreative && !inSafeTown) {
        gameAudio.playClaimLocked();
        showToast('Travel to Safe Zone Spawn Town (0, 0) to pray at the Town Buff Shrines!', 'claim_locked');
        return;
      }
      if (!isCreative && ch.credits < spec.coinCost) {
        showToast(`Need ${spec.coinCost} Coins to activate ${spec.name}.`, 'error');
        return;
      }

      const now = Date.now();
      const expiresAtMs = now + spec.durationSec * 1000;
      const newBuff: ActiveCombatBuff = {
        id: shrineId,
        label: spec.name,
        colorHex: spec.colorHex,
        expiresAtMs,
        ...(shrineId === 'shrine_forgefire'
          ? { craftSaveChanceBonus: 0.2, speedMultiplier: 1.2 }
          : shrineId === 'shrine_quarry'
            ? { bonusHarvestPower: 2, speedMultiplier: 1.15 }
            : shrineId === 'shrine_aegis'
              ? { defenseBonus: 0.25 }
              : { spellPowerMultiplier: 1.35, damageMultiplier: 1.2 }),
      };

      setActiveBuffs((prev) => [...prev.filter((b) => b.id !== shrineId), newBuff]);
      if (!isCreative) {
        mutateCharacter((prev) => ({
          ...prev,
          credits: Math.max(0, prev.credits - spec.coinCost),
          guildRankXp: (prev.guildRankXp ?? 0) + 15,
        }));
      }
      gameAudio.playClaimCreated();
      showToast(`Activated ${spec.name} (${spec.effectSummary}) for 3 minutes!`, 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleTownBankDeposit = useCallback(
    (amount: number) => {
      const ch = characterRef.current;
      if (!ch || amount <= 0) return;
      const take = Math.min(Math.floor(amount), ch.credits);
      if (take <= 0) {
        showToast('No Vault Coins in wallet to deposit.', 'error');
        return;
      }
      gameAudio.playPurchase();
      mutateCharacter((prev) => ({
        ...prev,
        credits: Math.max(0, prev.credits - take),
        townBankCoins: (prev.townBankCoins ?? 0) + take,
      }));
      showToast(`Deposited ${take.toLocaleString()} Coins into Spawn Town Bank Vault!`, 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleTownBankWithdraw = useCallback(
    (amount: number) => {
      const ch = characterRef.current;
      if (!ch || amount <= 0) return;
      const bank = ch.townBankCoins ?? 0;
      const take = Math.min(Math.floor(amount), bank);
      if (take <= 0) {
        showToast('Town Bank Vault is empty.', 'error');
        return;
      }
      gameAudio.playPurchase();
      mutateCharacter((prev) => ({
        ...prev,
        credits: prev.credits + take,
        townBankCoins: Math.max(0, (prev.townBankCoins ?? 0) - take),
      }));
      showToast(`Withdrew ${take.toLocaleString()} Coins from Spawn Town Bank Vault!`, 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleClaimTownBankDividend = useCallback(() => {
    const ch = characterRef.current;
    if (!ch) return;
    const bank = ch.townBankCoins ?? 0;
    if (bank < 50) {
      showToast('Deposit at least 50 Coins in the Town Bank Vault to earn daily Guild interest!', 'error');
      return;
    }
    const guildRank = getGuildRankInfo(ch.guildRankXp ?? 0);
    const dividend = Math.min(600, Math.max(25, Math.round(bank * guildRank.bankInterestRate)));
    gameAudio.playPurchase();
    mutateCharacter((prev) => ({
      ...prev,
      townBankCoins: (prev.townBankCoins ?? 0) + dividend,
      guildRankXp: (prev.guildRankXp ?? 0) + 10,
    }));
    showToast(
      `Collected +${dividend.toLocaleString()} Coins Town Bank Guild Dividend (${Math.round(guildRank.bankInterestRate * 100)}% ${guildRank.title} rate)!`,
      'info'
    );
  }, [mutateCharacter, showToast]);

  const handlePublicFoundrySmelt = useCallback(() => {
    const ch = characterRef.current;
    const wd = worldRef.current;
    if (!ch || !wd) return;
    const isCreative = wd.mode === 'peaceful';
    const pos = engineRef.current?.getPlayerPosition() || playerPosRef.current;
    const town = findTownAtCoord(wd.seed, pos.x, pos.z, wd.mapType);
    const inSafeTown =
      wd.mapType === 'skyblock' || wd.mapType === 'oneblock' || Boolean(town && town.nonPvp);

    if (!isCreative && !inSafeTown) {
      gameAudio.playClaimLocked();
      showToast('Step inside Safe Zone Spawn Town (0, 0) to use the Public Blast Foundry!', 'claim_locked');
      return;
    }
    if (!isCreative && ch.credits < 15) {
      showToast('Need 15 Coins service fee to run the Town Public Blast Foundry.', 'error');
      return;
    }

    const candidates: { oreId: ResourceItemId; ingotId: ResourceItemId; label: string }[] = [
      { oreId: 'iron_ore', ingotId: 'iron_ingot', label: 'Iron Ingots' },
      { oreId: 'copper_ore', ingotId: 'copper_ingot', label: 'Copper Ingots' },
      { oreId: 'gold_ore', ingotId: 'gold_ingot', label: 'Gold Ingots' },
    ];
    const nextInv = { ...ch.inventory };
    const nextStorage = { ...wd.storageInventory };
    let chosen = candidates[0];
    let found = isCreative;

    if (!isCreative) {
      for (const cand of candidates) {
        const total = (nextInv[cand.oreId] || 0) + (nextStorage[cand.oreId] || 0);
        if (total >= 2) {
          chosen = cand;
          found = true;
          break;
        }
      }
    }

    if (!found) {
      showToast('Need at least 2× Raw Iron, Copper, or Gold Ore in Backpack or Vault Drive!', 'error');
      return;
    }

    let storageChanged = false;
    if (!isCreative) {
      let rem = 2;
      const fromBag = Math.min(rem, nextInv[chosen.oreId] || 0);
      if (fromBag > 0) {
        nextInv[chosen.oreId] = Math.max(0, (nextInv[chosen.oreId] || 0) - fromBag);
        if (nextInv[chosen.oreId] === 0) delete nextInv[chosen.oreId];
        rem -= fromBag;
      }
      if (rem > 0) {
        nextStorage[chosen.oreId] = Math.max(0, (nextStorage[chosen.oreId] || 0) - rem);
        if (nextStorage[chosen.oreId] === 0) delete nextStorage[chosen.oreId];
        storageChanged = true;
      }
    }

    nextInv[chosen.ingotId] = (nextInv[chosen.ingotId] || 0) + 3;
    if (storageChanged) {
      setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
      worldDirtyRef.current = true;
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
      }
    }

    mutateCharacter((prev) => ({
      ...prev,
      credits: isCreative ? prev.credits : Math.max(0, prev.credits - 15),
      inventory: nextInv,
    }));
    awardFtbJobAction('crafter', 1, 15);
    gameAudio.playCoalLoad();
    showToast(`Town Public Blast Foundry smelted 2× Ore into 3× ${chosen.label} (+15 Guild XP)!`, 'info');
  }, [awardFtbJobAction, mutateCharacter, showToast]);

  const handleConfirmCharacterCreation = useCallback(
    (result: {
      characterName: string;
      appearance: CharacterProfile['appearance'];
      playerClass: PlayerClassId;
      secondaryClass: PlayerClassId | null;
    }) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) {
        setShowCharacterCreationModal(false);
        return;
      }
      const cleanedName = result.characterName.trim().slice(0, 28) || ch.characterName || 'Builder';
      const finalMainClass = normalizeToFtbJobId(result.playerClass || 'crafter');
      const rawSecondary = result.secondaryClass ? normalizeToFtbJobId(result.secondaryClass) : null;
      const finalSecondaryClass =
        rawSecondary && rawSecondary !== finalMainClass ? rawSecondary : null;
      const nextActiveJobs: JobRoleId[] = finalSecondaryClass
        ? [finalMainClass, finalSecondaryClass]
        : [finalMainClass];

      const updatedChar: CharacterProfile = {
        ...ch,
        characterName: cleanedName,
        appearance: result.appearance,
        playerClass: finalMainClass,
        secondaryClass: finalSecondaryClass,
        activeJobs: nextActiveJobs,
        classLocked: false,
      };
      characterRef.current = updatedChar;
      setCharacter(updatedChar);
      engineRef.current?.updateAppearance(result.appearance);
      engineRef.current?.setLocalIdentity(updatedChar.uid, cleanedName);

      const pState = extractWorldPlayerState(updatedChar, personalSpawnRef.current);
      saveLocalWorldPlayerState(updatedChar.uid, wd.id, pState);
      setActiveWorld((prev) =>
        prev
          ? {
              ...prev,
              playerStates: {
                ...(prev.playerStates || {}),
                [updatedChar.uid]: pState,
              },
            }
          : prev
      );
      cacheCharacterLocal(updatedChar);
      charDirtyRef.current = true;
      worldDirtyRef.current = true;

      gameAudio.playClaimCreated();
      setShowCharacterCreationModal(false);
      showToast(`Character Ready: ${cleanedName}!`, 'info');
    },
    [showToast]
  );

  const handleHireWorker = useCallback(
    (task: WorkerTask) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return;
      const existingWorkers = ch.hiredWorkers || [];
      if (existingWorkers.length >= MAX_HIRED_WORKERS) {
        showToast(
          `Worker roster full (${MAX_HIRED_WORKERS}/${MAX_HIRED_WORKERS}). Promote or dismiss a worker to hire another.`,
          'error'
        );
        return;
      }
      const isSkyblock = wd.mapType === 'skyblock' || wd.mapType === 'oneblock';
      const taskSpec = WORKER_TASK_SPECS.find((s) => s.task === task) || WORKER_TASK_SPECS[0];
      const existingInTask = existingWorkers.filter((w) => w.task === task).length;
      if (existingInTask >= 1) {
        showToast(
          `Job Limit: You can only hire 1 worker per job (${taskSpec.label} is already 1/1 staffed).`,
          'error'
        );
        return;
      }
      const isCreative = wd.mode === 'peaceful';
      const hireCost = taskSpec.hireCost ?? WORKER_HIRE_COST;
      if (!isCreative && ch.credits < hireCost) {
        showToast(
          `Need ${hireCost.toLocaleString()} Foundry Coins to hire ${taskSpec.label} (you have ${ch.credits.toLocaleString()}).`,
          'error'
        );
        return;
      }
      const workerNum = existingWorkers.length + 1;
      const rolePrefixMap: Record<WorkerTask, string> = {
        wood: 'Lumberjack',
        carpenter: 'Carpenter',
        stone: 'Quarry Mason',
        iron: 'Ore Miner',
        smelter: 'Foundry Smith',
        food: 'Crop Farmer',
        hunter: 'Ranger',
        alchemist: 'Alchemist',
        engineer: 'Tech Salvager',
        courier: 'Courier',
        rare: 'Rare Prospector',
        arcanist: 'Artificer',
      };
      const newWorker: HiredWorker = {
        id: `worker_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        name: `${rolePrefixMap[task] || 'Dire Worker'} #${workerNum}`,
        task,
        ownerId: ch.uid,
        ownerName: ch.characterName,
        active: true,
        totalGathered: 0,
        hiredAtMs: Date.now(),
        hunger: 100,
        starving: false,
        rareUnlocked: task === 'rare' || task === 'arcanist' ? true : undefined,
        unlockedTierCost: hireCost,
      };
      gameAudio.playPurchase();
      mutateCharacter((prev) => ({
        ...prev,
        credits: isCreative ? prev.credits : prev.credits - hireCost,
        hiredWorkers: [...(prev.hiredWorkers || []), newWorker],
      }));
      showToast(
        isCreative
          ? `Hired ${newWorker.name} (${taskSpec.label}) for free (Creative Mode)!`
          : `Hired ${newWorker.name} (${taskSpec.label}) for ${hireCost.toLocaleString()} Foundry Coins!`,
        'info'
      );
    },
    [mutateCharacter, showToast]
  );

  const handleChangeWorkerTask = useCallback(
    (workerId: string, task: WorkerTask) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return;
      const targetWorker = (ch.hiredWorkers || []).find((w) => w.id === workerId);
      if (!targetWorker || targetWorker.task === task) return;

      const isSkyblock = wd.mapType === 'skyblock' || wd.mapType === 'oneblock';
      const targetSpec = WORKER_TASK_SPECS.find((s) => s.task === task) || WORKER_TASK_SPECS[0];
      const otherWorkersInTask = (ch.hiredWorkers || []).filter(
        (w) => w.id !== workerId && w.task === task
      ).length;
      if (otherWorkersInTask >= 1) {
        showToast(
          `Job Limit: You can only have 1 worker per job (${targetSpec.label} is already 1/1 active).`,
          'error'
        );
        return;
      }

      const isCreative = wd.mode === 'peaceful';
      const currentUnlockedCost = getWorkerUnlockedTierCost(targetWorker);
      const upgradeCost = !isCreative
        ? Math.max(0, targetSpec.hireCost - currentUnlockedCost)
        : 0;

      if (upgradeCost > 0 && ch.credits < upgradeCost) {
        showToast(
          `Need ${upgradeCost.toLocaleString()} Foundry Coins to promote ${targetWorker.name} to ${targetSpec.label} (${targetSpec.hireCost.toLocaleString()}c tier).`,
          'error'
        );
        return;
      }

      if (upgradeCost > 0) {
        gameAudio.playPurchase();
      }

      const nextUnlockedTierCost = Math.max(currentUnlockedCost, targetSpec.hireCost);

      mutateCharacter((prev) => ({
        ...prev,
        credits: upgradeCost > 0 ? Math.max(0, prev.credits - upgradeCost) : prev.credits,
        hiredWorkers: (prev.hiredWorkers || []).map((w) =>
          w.id === workerId
            ? {
                ...w,
                task,
                rareUnlocked: w.rareUnlocked || task === 'rare' ? true : undefined,
                unlockedTierCost: nextUnlockedTierCost,
                starving: task === 'food' ? false : w.starving,
                hunger: task === 'food' ? 100 : w.hunger,
              }
            : w
        ),
      }));

      if (upgradeCost > 0) {
        showToast(
          `Promoted ${targetWorker.name} to ${targetSpec.label} for ${upgradeCost.toLocaleString()} Foundry Coins!`,
          'info'
        );
      }
    },
    [mutateCharacter, showToast]
  );

  const handleToggleWorkerActive = useCallback(
    (workerId: string) => {
      mutateCharacter((prev) => ({
        ...prev,
        hiredWorkers: (prev.hiredWorkers || []).map((w) =>
          w.id === workerId ? { ...w, active: !w.active } : w
        ),
      }));
    },
    [mutateCharacter]
  );

  const handleAssignWorkerMachine = useCallback(
    (workerId: string | 'all', machineId: string | null) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return;
      const workers = ch.hiredWorkers || [];
      if (workers.length === 0) return;

      if (!machineId) {
        mutateCharacter((prev) => ({
          ...prev,
          hiredWorkers: (prev.hiredWorkers || []).map((w) =>
            workerId === 'all' || w.id === workerId
              ? {
                  ...w,
                  assignedMachineId: undefined,
                  assignedMachineLabel: undefined,
                  assignedClaimId: undefined,
                  assignedClaimLabel: undefined,
                }
              : w
          ),
        }));
        showToast(
          workerId === 'all'
            ? 'All workers reset to default Base Vault drop-off.'
            : 'Worker reset to default Base Vault drop-off.',
          'info'
        );
        return;
      }

      const machine = wd.machines.find((m) => m.id === machineId);
      if (!machine) {
        showToast('Machine not found.', 'error');
        return;
      }
      const normKind = normalizeMachineKind(machine.kind);
      if (
        normKind === 'claim_beacon' ||
        normKind === 'waystone' ||
        normKind === 'nether_portal' ||
        normKind === 'twilight_portal'
      ) {
        showToast('Workers cannot store items inside portals, waystones, or beacons.', 'error');
        return;
      }

      const specName = MACHINE_SPECS[normKind]?.name || normKind;
      const claim = findClaimAt(wd.claims, machine.x, machine.z);
      const identity = { uid: ch.uid, displayName: ch.characterName };

      if (claim) {
        if (!hasClaimPermission(claim, identity, 'workerStorage')) {
          gameAudio.playClaimLocked();
          showToast(
            `Permission locked: Ask ${claim.ownerName} to enable "Workers Store in Machines" for you in "${claim.label}".`,
            'claim_locked'
          );
          return;
        }
        const pos = engineRef.current?.getPlayerPosition() || playerPosRef.current;
        if (!isInsideClaim12x12(claim, pos.x, pos.z)) {
          gameAudio.playClaimLocked();
          showToast(
            `Step inside "${claim.label}" to tell your worker to store items in this ${specName}.`,
            'claim_locked'
          );
          return;
        }
      } else if (!isMachinePlacedByPlayer(machine, ch.uid, wd.ownerId)) {
        gameAudio.playClaimLocked();
        showToast(
          `Locked: Only ${machine.ownerName || 'the machine owner'} can assign workers to an unclaimed machine.`,
          'claim_locked'
        );
        return;
      }

      const machineLabel = `${specName} (${machine.x}, ${machine.z})`;
      mutateCharacter((prev) => ({
        ...prev,
        hiredWorkers: (prev.hiredWorkers || []).map((w) =>
          workerId === 'all' || w.id === workerId
            ? {
                ...w,
                assignedMachineId: machine.id,
                assignedMachineLabel: machineLabel,
                assignedClaimId: claim?.id,
                assignedClaimLabel: claim?.label,
              }
            : w
        ),
      }));
      gameAudio.playPurchase();
      const targetWorker = workers.find((w) => w.id === workerId);
      showToast(
        workerId === 'all'
          ? `Told all ${workers.length} workers to store items in ${specName}${claim ? ` inside "${claim.label}"` : ''}!`
          : `Told ${targetWorker?.name || 'Worker'} to store items in ${specName}${claim ? ` inside "${claim.label}"` : ''}!`,
        'info'
      );
    },
    [mutateCharacter, showToast]
  );

  const handleFeedWorker = useCallback(
    (workerId: string, preferredFoodId?: ResourceItemId) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return;
      const mealPriority: WorkerMealPriority = ch.workerMealPriority || 'best_first';

      let chosenId: ResourceItemId | null = null;
      let source: 'storage' | 'bag' = 'storage';
      if (preferredFoodId && WORKER_MEAL_SPECS[preferredFoodId]) {
        if ((wd.storageInventory[preferredFoodId] || 0) > 0) {
          chosenId = preferredFoodId;
          source = 'storage';
        } else if ((ch.inventory[preferredFoodId] || 0) > 0) {
          chosenId = preferredFoodId;
          source = 'bag';
        }
      }
      if (!chosenId) {
        const fromStorage = pickWorkerMealId(wd.storageInventory, mealPriority);
        if (fromStorage) {
          chosenId = fromStorage;
          source = 'storage';
        } else {
          const fromBag = pickWorkerMealId(ch.inventory, mealPriority);
          if (fromBag) {
            chosenId = fromBag;
            source = 'bag';
          }
        }
      }

      if (!chosenId) {
        showToast(
          'No cooked meals available! Cook Bread, Baked Potatoes, Roast Pork, or Steak in the Quick Kitchen below.',
          'error'
        );
        return;
      }

      const mealSpec = WORKER_MEAL_SPECS[chosenId];
      if (source === 'storage') {
        const nextStorage = { ...wd.storageInventory };
        nextStorage[chosenId] = Math.max(0, (nextStorage[chosenId] || 1) - 1);
        if (nextStorage[chosenId] === 0) delete nextStorage[chosenId];
        setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
        }
      }
      mutateCharacter((prev) => {
        const inv = { ...prev.inventory };
        if (source === 'bag' && (inv[chosenId!] || 0) > 0) {
          inv[chosenId!] = Math.max(0, (inv[chosenId!] || 1) - 1);
          if (inv[chosenId!] === 0) delete inv[chosenId!];
        }
        return {
          ...prev,
          inventory: inv,
          hiredWorkers: (prev.hiredWorkers || []).map((w) =>
            w.id === workerId
              ? {
                  ...w,
                  hunger: mealSpec.staminaRestore,
                  starving: false,
                  foragingUntilMs: undefined,
                  lastMealId: chosenId!,
                  staminaDrainPerTrip: mealSpec.drainPerTrip,
                  mealBoostCycles: mealSpec.boostTrips,
                  mealBoostChance: mealSpec.boostChance,
                  active: true,
                }
              : w
          ),
        };
      });
      gameAudio.playPurchase();
      showToast(
        mealSpec.boostTrips > 0
          ? `Fed worker 1× ${mealSpec.label} (${mealSpec.staminaRestore}% stamina · ${mealSpec.boostLabel} for ${mealSpec.boostTrips} trips)!`
          : `Fed worker 1× ${mealSpec.label} (${mealSpec.staminaRestore}% stamina restored)!`,
        'info'
      );
    },
    [mutateCharacter, showToast]
  );

  const handleToggleWorkerMealPriority = useCallback(() => {
    mutateCharacter((prev) => {
      const next: WorkerMealPriority =
        (prev.workerMealPriority || 'best_first') === 'best_first' ? 'basic_first' : 'best_first';
      return { ...prev, workerMealPriority: next };
    });
  }, [mutateCharacter]);

  const handleDepositMealsToStorage = useCallback(() => {
    const ch = characterRef.current;
    const wd = worldRef.current;
    if (!ch || !wd) return;
    const nextInv = { ...ch.inventory };
    const nextStorage = { ...wd.storageInventory };
    let moved = 0;
    for (const id of WORKER_MEAL_ORDER_BEST_FIRST) {
      const qty = nextInv[id] || 0;
      if (qty > 0) {
        nextStorage[id] = (nextStorage[id] || 0) + qty;
        delete nextInv[id];
        moved += qty;
      }
    }
    if (moved <= 0) {
      showToast('No cooked meals in your Backpack to deposit into Base Storage.', 'info');
      return;
    }
    setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
    worldDirtyRef.current = true;
    if (isMultiplayerRef.current) {
      mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
    }
    mutateCharacter((prev) => ({ ...prev, inventory: nextInv }));
    gameAudio.playPurchase();
    showToast(`Deposited ${moved}× cooked meals into Base Storage for your workers!`, 'info');
  }, [mutateCharacter, showToast]);

  const handleQuickCookMeal = useCallback(
    (mealId: 'bread' | 'baked_potato' | 'cooked_pork' | 'cooked_beef' | 'cooked_ration') => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return;
      const isCreative = wd.mode === 'peaceful';

      const nextInv = { ...ch.inventory };
      const nextStorage = { ...wd.storageInventory };
      const countTotal = (id: ResourceItemId) => (nextInv[id] || 0) + (nextStorage[id] || 0);
      const consumeCombined = (id: ResourceItemId, qty: number): boolean => {
        if (isCreative) return true;
        if (countTotal(id) < qty) return false;
        let rem = qty;
        const fromStorage = Math.min(rem, nextStorage[id] || 0);
        if (fromStorage > 0) {
          nextStorage[id] = Math.max(0, (nextStorage[id] || 0) - fromStorage);
          if (nextStorage[id] === 0) delete nextStorage[id];
          rem -= fromStorage;
        }
        if (rem > 0) {
          nextInv[id] = Math.max(0, (nextInv[id] || 0) - rem);
          if (nextInv[id] === 0) delete nextInv[id];
        }
        return true;
      };

      let label = '';
      let outQty = 2;
      if (mealId === 'bread') {
        if (!isCreative && countTotal('wheat') < 3) {
          showToast('Need 3× Wheat to bake 2× Fresh Bread!', 'error');
          return;
        }
        consumeCombined('wheat', 3);
        label = 'Fresh Bread';
      } else if (mealId === 'baked_potato') {
        const fuelId: ResourceItemId | null =
          countTotal('firewood_bundle') > 0 ? 'firewood_bundle' : countTotal('coal') > 0 ? 'coal' : null;
        if (!isCreative && (countTotal('potato') < 2 || !fuelId)) {
          showToast('Need 2× Raw Potatoes + 1× Firewood (or Coal) to bake 2× Baked Potatoes!', 'error');
          return;
        }
        consumeCombined('potato', 2);
        if (fuelId) consumeCombined(fuelId, 1);
        label = 'Baked Potato';
      } else if (mealId === 'cooked_pork') {
        const fuelId: ResourceItemId | null =
          countTotal('firewood_bundle') > 0 ? 'firewood_bundle' : countTotal('coal') > 0 ? 'coal' : null;
        if (!isCreative && (countTotal('raw_pork') < 2 || !fuelId)) {
          showToast('Need 2× Raw Pork + 1× Firewood (or Coal) to roast 2× Roast Porkchops!', 'error');
          return;
        }
        consumeCombined('raw_pork', 2);
        if (fuelId) consumeCombined(fuelId, 1);
        label = 'Roast Porkchop';
      } else if (mealId === 'cooked_beef') {
        const fuelId: ResourceItemId | null =
          countTotal('firewood_bundle') > 0 ? 'firewood_bundle' : countTotal('coal') > 0 ? 'coal' : null;
        if (!isCreative && (countTotal('raw_beef') < 2 || !fuelId)) {
          showToast('Need 2× Raw Beef + 1× Firewood (or Coal) to sear 2× Cooked Steaks!', 'error');
          return;
        }
        consumeCombined('raw_beef', 2);
        if (fuelId) consumeCombined(fuelId, 1);
        label = 'Cooked Steak';
      } else {
        if (!isCreative && (countTotal('leaves') < 4 || countTotal('firewood_bundle') < 1)) {
          showToast('Need 4× Canopy Leaves + 1× Firewood to forage 2× Field Rations!', 'error');
          return;
        }
        consumeCombined('leaves', 4);
        consumeCombined('firewood_bundle', 1);
        label = 'Field Ration';
      }

      // Deposit freshly cooked meals straight into Base Storage so workers can self-feed immediately!
      nextStorage[mealId] = (nextStorage[mealId] || 0) + outQty;
      setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
      worldDirtyRef.current = true;
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
      }
      mutateCharacter((prev) => ({ ...prev, inventory: nextInv }));
      awardFtbJobAction('farmer', 1, 6);
      gameAudio.playPurchase();
      showToast(`Cooked +${outQty}× ${label} into Base Storage!`, 'info');
    },
    [awardFtbJobAction, mutateCharacter, showToast]
  );

  const handleDismissWorker = useCallback(
    (workerId: string) => {
      mutateCharacter((prev) => ({
        ...prev,
        hiredWorkers: (prev.hiredWorkers || []).filter((w) => w.id !== workerId),
      }));
      showToast('Dismissed worker.', 'info');
    },
    [mutateCharacter, showToast]
  );

  // --- Tiered Hired Base Guards (1,800 - 5,000 Coins) ---
  const handleHireGuard = useCallback(
    (tier: GuardTierId) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return;
      const existing = ch.hiredGuards || [];
      if (existing.length >= MAX_HIRED_GUARDS) {
        showToast(`Base Guard roster full (${MAX_HIRED_GUARDS}/${MAX_HIRED_GUARDS}).`, 'error');
        return;
      }
      const spec = GUARD_TIER_SPECS.find((s) => s.tier === tier) || GUARD_TIER_SPECS[0];
      const isCreative = wd.mode === 'peaceful';
      if (!isCreative && ch.credits < spec.hireCost) {
        showToast(
          `Need ${spec.hireCost.toLocaleString()} Coins to hire ${spec.name} (you have ${ch.credits.toLocaleString()}).`,
          'error'
        );
        return;
      }
      const myClaim = wd.claims.find((c) => c.ownerId === ch.uid) || null;
      const guardNum = existing.length + 1;
      const newGuard: HiredGuard = {
        id: `guard_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        name: `${spec.shortLabel} #${guardNum}`,
        tier: spec.tier,
        stance: 'patrol_claim',
        ownerId: ch.uid,
        ownerName: ch.characterName,
        active: true,
        hp: spec.maxHp,
        maxHp: spec.maxHp,
        attackDamage: spec.attackDamage,
        patrolRadius: spec.patrolRadius,
        hireCost: spec.hireCost,
        upkeepCost: spec.upkeepCost,
        kills: 0,
        mobsSlain: 0,
        totalKills: 0,
        hiredAtMs: Date.now(),
        assignedClaimId: myClaim?.id,
      };
      gameAudio.playPurchase();
      mutateCharacter((prev) => ({
        ...prev,
        credits: isCreative ? prev.credits : prev.credits - spec.hireCost,
        hiredGuards: [...(prev.hiredGuards || []), newGuard],
      }));
      showToast(
        isCreative
          ? `Hired ${newGuard.name} (${spec.name}) in Creative Mode!`
          : `Hired ${newGuard.name} (${spec.name}) for ${spec.hireCost.toLocaleString()} Coins!`,
        'info'
      );
    },
    [mutateCharacter, showToast]
  );

  const handleChangeGuardStance = useCallback(
    (guardId: string, stance: GuardPatrolStance) => {
      mutateCharacter((prev) => ({
        ...prev,
        hiredGuards: (prev.hiredGuards || []).map((g) =>
          g.id === guardId ? { ...g, stance } : g
        ),
      }));
      showToast(`Updated Base Guard patrol stance to ${stance.replace(/_/g, ' ')}.`, 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleToggleGuardActive = useCallback(
    (guardId: string) => {
      mutateCharacter((prev) => ({
        ...prev,
        hiredGuards: (prev.hiredGuards || []).map((g) =>
          g.id === guardId ? { ...g, active: !g.active } : g
        ),
      }));
    },
    [mutateCharacter]
  );

  const handleHealGuard = useCallback(
    (guardId: string) => {
      mutateCharacter((prev) => ({
        ...prev,
        hiredGuards: (prev.hiredGuards || []).map((g) =>
          g.id === guardId ? { ...g, hp: g.maxHp } : g
        ),
      }));
      gameAudio.playPurchase();
      showToast('Healed Base Guard to full HP!', 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleDismissGuard = useCallback(
    (guardId: string) => {
      mutateCharacter((prev) => ({
        ...prev,
        hiredGuards: (prev.hiredGuards || []).filter((g) => g.id !== guardId),
      }));
      showToast('Dismissed Base Guard.', 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleAssignGuardMachine = useCallback(
    (guardId: string | 'all', machineId: string | null) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return;
      const guards = ch.hiredGuards || [];
      if (guards.length === 0) return;

      if (!machineId) {
        const myClaim = wd.claims.find((c) => c.ownerId === ch.uid) || null;
        mutateCharacter((prev) => ({
          ...prev,
          hiredGuards: (prev.hiredGuards || []).map((g) =>
            guardId === 'all' || g.id === guardId
              ? {
                  ...g,
                  assignedMachineId: undefined,
                  assignedMachineLabel: undefined,
                  assignedClaimId: myClaim?.id,
                  assignedClaimLabel: myClaim?.label,
                }
              : g
          ),
        }));
        showToast(
          guardId === 'all'
            ? 'All guards set to deposit mob loot into your Claim Storage & Vault.'
            : 'Guard set to deposit mob loot into your Claim Storage & Vault.',
          'info'
        );
        return;
      }

      const machine = wd.machines.find((m) => m.id === machineId);
      if (!machine) {
        showToast('Machine not found.', 'error');
        return;
      }
      const normKind = normalizeMachineKind(machine.kind);
      const specName = MACHINE_SPECS[normKind]?.name || normKind;
      const claim = findClaimAt(wd.claims, machine.x, machine.z);
      const machineLabel = `${specName} (${machine.x}, ${machine.z})`;

      mutateCharacter((prev) => ({
        ...prev,
        hiredGuards: (prev.hiredGuards || []).map((g) =>
          guardId === 'all' || g.id === guardId
            ? {
                ...g,
                assignedMachineId: machine.id,
                assignedMachineLabel: machineLabel,
                assignedClaimId: claim?.id,
                assignedClaimLabel: claim?.label,
              }
            : g
        ),
      }));
      gameAudio.playPurchase();
      showToast(
        `Guard will now deposit gathered mob loot into ${specName}${claim ? ` in "${claim.label}"` : ''}!`,
        'info'
      );
    },
    [mutateCharacter, showToast]
  );

  const handleExecuteTraderDeal = useCallback(
    (dealId: string) => {
      const deal = DIRE_TRADER_DEALS.find((d) => d.id === dealId);
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!deal || !ch || !wd) return;

      const haveCost =
        deal.costItemId === 'credits'
          ? ch.credits
          : (ch.inventory[deal.costItemId] || 0) + (wd.storageInventory[deal.costItemId] || 0);
      if (haveCost < deal.costQty) {
        showToast('Insufficient items or Foundry Coins for this trade contract.', 'error');
        return;
      }

      const nextStorage = { ...wd.storageInventory };
      let storageChanged = false;
      let bagDeduct = 0;

      if (deal.costItemId !== 'credits') {
        const fromBag = Math.min(deal.costQty, ch.inventory[deal.costItemId] || 0);
        bagDeduct = fromBag;
        const fromStorage = deal.costQty - fromBag;
        if (fromStorage > 0) {
          nextStorage[deal.costItemId] = Math.max(0, (nextStorage[deal.costItemId] || 0) - fromStorage);
          if (nextStorage[deal.costItemId] === 0) delete nextStorage[deal.costItemId];
          storageChanged = true;
        }
      }

      mutateCharacter((prev) => {
        const inv = { ...prev.inventory };
        let nextCredits = prev.credits;

        if (deal.costItemId === 'credits') {
          nextCredits = Math.max(0, nextCredits - deal.costQty);
        } else if (bagDeduct > 0) {
          inv[deal.costItemId] = Math.max(0, (inv[deal.costItemId] || 0) - bagDeduct);
          if (inv[deal.costItemId] === 0) delete inv[deal.costItemId];
        }

        if (deal.rewardItemId === 'credits') {
          nextCredits += deal.rewardQty;
        } else {
          inv[deal.rewardItemId] = (inv[deal.rewardItemId] || 0) + deal.rewardQty;
        }

        return {
          ...prev,
          credits: nextCredits,
          inventory: inv,
        };
      });

      if (storageChanged) {
        setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
        }
      }

      gameAudio.playPurchase();
      showToast(`Completed Trade: ${deal.title}!`, 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleCreateTradeOffer = useCallback(
    (
      offerItemId: ResourceItemId | 'credits',
      offerQty: number,
      requestItemId: ResourceItemId | 'credits',
      requestQty: number
    ) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd || offerQty <= 0 || requestQty <= 0) return;

      const have =
        offerItemId === 'credits'
          ? ch.credits
          : (ch.inventory[offerItemId] || 0) + (wd.storageInventory[offerItemId] || 0);
      if (have < offerQty) {
        showToast('You do not have enough of the offered item/coins to post this trade.', 'error');
        return;
      }

      const nextStorage = { ...wd.storageInventory };
      let storageChanged = false;
      let bagDeduct = 0;

      if (offerItemId !== 'credits') {
        const fromBag = Math.min(offerQty, ch.inventory[offerItemId] || 0);
        bagDeduct = fromBag;
        const fromStorage = offerQty - fromBag;
        if (fromStorage > 0) {
          nextStorage[offerItemId] = Math.max(0, (nextStorage[offerItemId] || 0) - fromStorage);
          if (nextStorage[offerItemId] === 0) delete nextStorage[offerItemId];
          storageChanged = true;
        }
      }

      mutateCharacter((prev) => {
        const inv = { ...prev.inventory };
        let nextCredits = prev.credits;
        if (offerItemId === 'credits') {
          nextCredits = Math.max(0, nextCredits - offerQty);
        } else if (bagDeduct > 0) {
          inv[offerItemId] = Math.max(0, (inv[offerItemId] || 0) - bagDeduct);
          if (inv[offerItemId] === 0) delete inv[offerItemId];
        }
        return { ...prev, credits: nextCredits, inventory: inv };
      });

      const newOffer: TradeOffer = {
        id: `trade_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        senderUid: ch.uid,
        senderName: ch.characterName,
        offerItemId,
        offerQty,
        requestItemId,
        requestQty,
        createdAtMs: Date.now(),
      };

      setActiveWorld((prev) =>
        prev
          ? {
              ...prev,
              storageInventory: storageChanged ? nextStorage : prev.storageInventory,
              tradeOffers: [...(prev.tradeOffers || []), newOffer],
            }
          : prev
      );
      worldDirtyRef.current = true;
      if (storageChanged && isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
      }
      gameAudio.playPurchase();
      showToast('Posted trade offer to world trade board!', 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleAcceptTradeOffer = useCallback(
    (offerId: string) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return;
      const offer = (wd.tradeOffers || []).find((o) => o.id === offerId);
      if (!offer || offer.senderUid === ch.uid) return;

      const have =
        offer.requestItemId === 'credits'
          ? ch.credits
          : (ch.inventory[offer.requestItemId] || 0) +
            (wd.storageInventory[offer.requestItemId] || 0);
      if (have < offer.requestQty) {
        showToast('Insufficient items or Foundry Coins to accept this trade.', 'error');
        return;
      }

      const nextStorage = { ...wd.storageInventory };
      let storageChanged = false;
      let bagDeduct = 0;

      if (offer.requestItemId !== 'credits') {
        const fromBag = Math.min(offer.requestQty, ch.inventory[offer.requestItemId] || 0);
        bagDeduct = fromBag;
        const fromStorage = offer.requestQty - fromBag;
        if (fromStorage > 0) {
          nextStorage[offer.requestItemId] = Math.max(
            0,
            (nextStorage[offer.requestItemId] || 0) - fromStorage
          );
          if (nextStorage[offer.requestItemId] === 0) delete nextStorage[offer.requestItemId];
          storageChanged = true;
        }
        // Deposit the requested payment into shared storage so the sender receives it
        nextStorage[offer.requestItemId] =
          (nextStorage[offer.requestItemId] || 0) + offer.requestQty;
        storageChanged = true;
      }

      mutateCharacter((prev) => {
        const inv = { ...prev.inventory };
        let nextCredits = prev.credits;
        if (offer.requestItemId === 'credits') {
          nextCredits = Math.max(0, nextCredits - offer.requestQty);
        } else if (bagDeduct > 0) {
          inv[offer.requestItemId] = Math.max(0, (inv[offer.requestItemId] || 0) - bagDeduct);
          if (inv[offer.requestItemId] === 0) delete inv[offer.requestItemId];
        }

        if (offer.offerItemId === 'credits') {
          nextCredits += offer.offerQty;
        } else {
          inv[offer.offerItemId] = (inv[offer.offerItemId] || 0) + offer.offerQty;
        }

        return { ...prev, credits: nextCredits, inventory: inv };
      });

      setActiveWorld((prev) =>
        prev
          ? {
              ...prev,
              storageInventory: storageChanged ? nextStorage : prev.storageInventory,
              tradeOffers: (prev.tradeOffers || []).filter((o) => o.id !== offerId),
            }
          : prev
      );
      worldDirtyRef.current = true;
      if (storageChanged && isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
      }
      gameAudio.playPurchase();
      showToast(`Accepted trade offer from ${offer.senderName}!`, 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleCancelTradeOffer = useCallback(
    (offerId: string) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return;
      const offer = (wd.tradeOffers || []).find((o) => o.id === offerId);
      if (!offer || offer.senderUid !== ch.uid) return;

      mutateCharacter((prev) => {
        const inv = { ...prev.inventory };
        let nextCredits = prev.credits;
        if (offer.offerItemId === 'credits') {
          nextCredits += offer.offerQty;
        } else {
          inv[offer.offerItemId] = (inv[offer.offerItemId] || 0) + offer.offerQty;
        }
        return { ...prev, credits: nextCredits, inventory: inv };
      });

      setActiveWorld((prev) =>
        prev
          ? {
              ...prev,
              tradeOffers: (prev.tradeOffers || []).filter((o) => o.id !== offerId),
            }
          : prev
      );
      worldDirtyRef.current = true;
      showToast('Cancelled trade offer and refunded items.', 'info');
    },
    [mutateCharacter, showToast]
  );

  // --- Wireless ME Terminal, Safe Town Resource Shop Kiosk, JEI & Crafting Handlers ---
  const handleSellItem = (
    itemId: ResourceItemId,
    qty: number,
    source: 'backpack' | 'vault' | 'both' = 'both'
  ) => {
    const ch = characterRef.current;
    const wd = worldRef.current;
    const meta = ITEMS[itemId];
    if (!ch || !wd || !meta || (meta.sellPrice ?? 0) <= 0) return;

    const bagAvail = source === 'vault' ? 0 : ch.inventory[itemId] || 0;
    const vaultAvail = source === 'backpack' ? 0 : wd.storageInventory[itemId] || 0;
    const totalAvail = bagAvail + vaultAvail;
    const sellQty = Math.min(qty, totalAvail);
    if (sellQty <= 0) return;

    const pos = engineRef.current?.getPlayerPosition() || playerPosRef.current;
    const town = findTownAtCoord(wd.seed, pos.x, pos.z, wd.mapType);
    const inSafeTown =
      wd.mapType === 'skyblock' || wd.mapType === 'oneblock' || Boolean(town && town.nonPvp);

    // FTB Crafter Job Bonus (+25%) + Safe Town Merchant Kiosk Bonus (+10%)
    const classMult = hasActiveJob(ch, 'crafter') ? 1.25 : 1.0;
    const townMult = inSafeTown ? 1.1 : 1.0;
    const unitPrice = Math.max(1, Math.round(meta.sellPrice * classMult * townMult));
    const earned = sellQty * unitPrice;

    const fromBag = Math.min(bagAvail, sellQty);
    const fromVault = sellQty - fromBag;

    gameAudio.playPurchase();
    mutateCharacter((prev) => {
      const inv = { ...prev.inventory };
      if (fromBag > 0) {
        inv[itemId] = Math.max(0, (inv[itemId] || 0) - fromBag);
        if (inv[itemId] === 0) delete inv[itemId];
      }
      return { ...prev, credits: prev.credits + earned, inventory: inv };
    });

    if (fromVault > 0) {
      const nextStorage = { ...wd.storageInventory };
      nextStorage[itemId] = Math.max(0, (nextStorage[itemId] || 0) - fromVault);
      if (nextStorage[itemId] === 0) delete nextStorage[itemId];
      setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
      worldDirtyRef.current = true;
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({
          type: 'storage:sync',
          storageInventory: nextStorage,
        });
      }
    }
  };

  const handleSanctuaryRest = () => {
    const ch = characterRef.current;
    const wd = worldRef.current;
    if (!ch || !wd) return;
    const pos = engineRef.current?.getPlayerPosition() || playerPosRef.current;
    const town = findTownAtCoord(wd.seed, pos.x, pos.z, wd.mapType);
    if (
      wd.mapType !== 'skyblock' &&
      wd.mapType !== 'oneblock' &&
      (!town || !town.nonPvp)
    ) {
      showToast('Return to Safe Zone Spawn Town (0, 0) to rest at the Sanctuary Fountain!', 'error');
      return;
    }
    const derived = computeDerivedRpgStats(ch, activeBuffsRef.current);
    gameAudio.playPurchase();
    setMana(derived.maxMana);
    manaRef.current = derived.maxMana;
    mutateCharacter((prev) => ({
      ...prev,
      health: prev.maxHealth,
      hunger: prev.maxHunger ?? 100,
      saturation: 80,
    }));
    showToast(
      `Rested at ${
        wd.mapType === 'skyblock'
          ? 'Skyblock Island Hub'
          : wd.mapType === 'oneblock'
            ? 'OneBlock Island Hub'
            : town?.name || 'Spawn Town'
      } Sanctuary Fountain — Restored 100% Health, Mana & Hunger!`,
      'info'
    );
  };

  const handleBuyItem = (itemId: ResourceItemId, qty: number) => {
    const ch = characterRef.current;
    const wd = worldRef.current;
    const meta = ITEMS[itemId];
    if (!ch || !wd || !meta) return;
    const isCreative = wd.mode === 'peaceful';
    if (!isCreative && !isStarterCoinItem(itemId)) {
      gameAudio.playClaimLocked();
      showToast(
        `${meta.name} is Craft-Only! Coins can only buy Base Guards and Tier 1 Starter Machines.`,
        'error'
      );
      return;
    }
    const unitPrice = meta.buyPrice ?? 25;
    const totalCost = isCreative ? 0 : unitPrice * qty;
    if (!isCreative && ch.credits < totalCost) {
      showToast(`Need ${totalCost.toLocaleString()} Coins to buy ${meta.name}.`, 'error');
      return;
    }
    gameAudio.playPurchase();
    mutateCharacter((prev) => {
      const inv = { ...prev.inventory, [itemId]: (prev.inventory[itemId] || 0) + qty };
      const hotbar = [...prev.hotbar];
      if (!hotbar.includes(itemId)) {
        const empty = hotbar.findIndex((s) => s === null);
        if (empty !== -1) hotbar[empty] = itemId;
      }
      return { ...prev, credits: prev.credits - totalCost, inventory: inv, hotbar };
    });
    showToast(`Purchased ${qty}× ${meta.name} (Starter Supply) — added to Backpack.`, 'info');
  };

  // Strict FTB Coin Policy: Coins can ONLY buy Tier 1 Starter Machines (plus Base Guards).
  // All Tier 2-4 machines, conduits, augments, tools, weapons, armor & multiblocks MUST BE CRAFTED.
  const handleBuyMachineDualCost = (kind: MachineKind) => {
    const ch = characterRef.current;
    const wd = worldRef.current;
    const costSpec = getMachineMarketEntry(kind);
    const meta = ITEMS[kind as ResourceItemId];
    if (!ch || !wd || !meta) return;

    const isCreative = wd.mode === 'peaceful';
    if (!isCreative && !isStarterCoinMachine(kind)) {
      gameAudio.playClaimLocked();
      showToast(
        `${meta.name} is Craft-Only! Coins can only buy Base Guards and Tier 1 Starter Machines.`,
        'error'
      );
      return;
    }

    if (normalizeMachineKind(kind) === 'auto_cooker') {
      const placedCookers = wd.machines.filter(
        (m) =>
          normalizeMachineKind(m.kind) === 'auto_cooker' &&
          isMachinePlacedByPlayer(m, ch.uid, wd.ownerId)
      ).length;
      const inBag = ch.inventory.auto_cooker || 0;
      if (placedCookers + inBag >= MAX_AUTO_COOKERS_PER_PLAYER) {
        showToast(
          `Auto-Cooker Limit (${placedCookers} placed, ${inBag} in bag): Maximum of ${MAX_AUTO_COOKERS_PER_PLAYER} Starter Furnaces allowed.`,
          'error'
        );
        return;
      }
    }

    const baseCoinCost = costSpec?.coinCost ?? meta.buyPrice ?? 250;
    const guildRank = getGuildRankInfo(ch.guildRankXp ?? 0);
    const discountedCost = Math.max(
      50,
      Math.round(baseCoinCost * (1 - guildRank.shopDiscount))
    );

    if (!isCreative && ch.credits < discountedCost) {
      showToast(
        `Need ${discountedCost.toLocaleString()} Coins to buy ${meta.name}.`,
        'error'
      );
      return;
    }

    gameAudio.playPurchase();
    mutateCharacter((prev) => {
      const inv = { ...prev.inventory };
      const itemId = kind as ResourceItemId;
      inv[itemId] = (inv[itemId] || 0) + 1;
      const hotbar = [...prev.hotbar];
      if (!hotbar.includes(itemId)) {
        const empty = hotbar.findIndex((s) => s === null);
        if (empty !== -1) hotbar[empty] = itemId;
      }
      return {
        ...prev,
        credits: isCreative ? prev.credits : prev.credits - discountedCost,
        inventory: inv,
        hotbar,
      };
    });

    showToast(
      isCreative
        ? `Requisitioned 1× ${meta.name} (Creative) — added to Backpack!`
        : `Purchased Starter Machine: 1× ${meta.name} for ${discountedCost.toLocaleString()} Coins!`,
      'info'
    );
  };

  const handleCraftMachineWithResources = (kind: MachineKind) => {
    const ch = characterRef.current;
    const wd = worldRef.current;
    const costSpec = getMachineMarketEntry(kind);
    const meta = ITEMS[kind as ResourceItemId];
    if (!ch || !wd || !costSpec || !meta) return;

    const isCreative = wd.mode === 'peaceful';

    if (normalizeMachineKind(kind) === 'auto_cooker') {
      const placedCookers = wd.machines.filter(
        (m) =>
          normalizeMachineKind(m.kind) === 'auto_cooker' &&
          isMachinePlacedByPlayer(m, ch.uid, wd.ownerId)
      ).length;
      const inBag = ch.inventory.auto_cooker || 0;
      if (placedCookers + inBag >= MAX_AUTO_COOKERS_PER_PLAYER) {
        showToast(
          `Auto-Cooker Limit (${placedCookers} placed, ${inBag} in bag): Maximum of ${MAX_AUTO_COOKERS_PER_PLAYER} Foundry Auto-Cookers allowed.`,
          'error'
        );
        return;
      }
    }

    if (!isCreative) {
      for (const req of costSpec.resourceCosts) {
        const have = (ch.inventory[req.itemId] || 0) + (wd.storageInventory[req.itemId] || 0);
        if (have < req.qty) {
          showToast(
            `Missing ${req.qty - have}× ${ITEMS[req.itemId]?.name || req.itemId} to craft ${meta.name}.`,
            'error'
          );
          return;
        }
      }
    }

    const pos = engineRef.current?.getPlayerPosition() || playerPosRef.current;
    const town = findTownAtCoord(wd.seed, pos.x, pos.z, wd.mapType);
    const inSafeTown =
      wd.mapType === 'skyblock' || wd.mapType === 'oneblock' || Boolean(town && town.nonPvp);
    const shrineSaveBonus = activeBuffsRef.current.reduce(
      (acc, b) => acc + (b.craftSaveChanceBonus || 0),
      0
    );
    const crafterSaveBonus =
      hasActiveJob(ch, 'crafter') && getJobLevel(ch, 'crafter') >= 2 ? 0.15 : 0;
    const townAnvilBonus = inSafeTown ? 0.12 : 0;
    const totalSaveChance = Math.min(0.45, shrineSaveBonus + crafterSaveBonus + townAnvilBonus);
    const refundedMaterials = !isCreative && totalSaveChance > 0 && Math.random() < totalSaveChance;

    const nextStorage = { ...wd.storageInventory };
    let storageChanged = false;
    const bagDeductions: Partial<Record<ResourceItemId, number>> = {};

    if (!isCreative) {
      for (const req of costSpec.resourceCosts) {
        let rem = refundedMaterials ? Math.max(1, Math.floor(req.qty * 0.5)) : req.qty;
        const availBag = Math.max(
          0,
          (ch.inventory[req.itemId] || 0) - (bagDeductions[req.itemId] || 0)
        );
        const fromBag = Math.min(rem, availBag);
        if (fromBag > 0) {
          bagDeductions[req.itemId] = (bagDeductions[req.itemId] || 0) + fromBag;
          rem -= fromBag;
        }
        if (rem > 0) {
          nextStorage[req.itemId] = Math.max(0, (nextStorage[req.itemId] || 0) - rem);
          if ((nextStorage[req.itemId] || 0) <= 0) delete nextStorage[req.itemId];
          storageChanged = true;
        }
      }
    }

    gameAudio.playBlockPlace();
    mutateCharacter((prev) => {
      const inv = { ...prev.inventory };
      for (const [itemId, amt] of Object.entries(bagDeductions) as [ResourceItemId, number][]) {
        inv[itemId] = Math.max(0, (inv[itemId] || 0) - amt);
        if ((inv[itemId] || 0) <= 0) delete inv[itemId];
      }
      const outId = kind as ResourceItemId;
      inv[outId] = (inv[outId] || 0) + 1;
      const hotbar = [...prev.hotbar];
      if (!hotbar.includes(outId)) {
        const empty = hotbar.findIndex((s) => s === null);
        if (empty !== -1) hotbar[empty] = outId;
      }
      return { ...prev, inventory: inv, hotbar };
    });

    if (storageChanged) {
      setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
      worldDirtyRef.current = true;
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
      }
    }

    awardFtbJobAction('crafter', 1, 22);
    showToast(
      `Crafted 1× ${meta.name} with resources${refundedMaterials ? ' (Anvil/Forgefire saved 50% materials!)' : ''}!`,
      'info'
    );
  };

  // --- RPG Spell Casting, Skill Trees, Tinkers Forge, Runic Infuser, Elixirs, Loot Bags & Dimensions ---
  const handleCastSpell = useCallback(
    (slotIndex: number) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return;

      const equipped = ch.equippedSpells || ['arcane_bolt', null, null, null];
      const spellId = equipped[slotIndex];
      if (!spellId) {
        showToast(`Spell Slot [Z/X/V/G #${slotIndex + 1}] is empty — equip a spell in the RPG Modal (K)!`, 'info');
        return;
      }
      const spell = RPG_SPELLS[spellId];
      if (!spell) return;

      const now = Date.now();
      const cdLeft = spellCooldownsRef.current[spellId] || 0;
      if (cdLeft > 0) {
        showToast(`${spell.name} is recharging (${cdLeft.toFixed(1)}s remaining).`, 'info');
        return;
      }

      const currMana = manaRef.current;
      if (currMana < spell.manaCost) {
        showToast(`Need ${spell.manaCost} Mana to cast ${spell.name} (current: ${Math.floor(currMana)} MP).`, 'error');
        return;
      }

      const rpgStats = computeDerivedRpgStats(ch, activeBuffsRef.current);
      const nextMana = Math.max(0, currMana - spell.manaCost);
      manaRef.current = nextMana;
      setMana(nextMana);

      const effectiveCdSec = Math.max(
        0.4,
        Math.round(spell.cooldownSec * rpgStats.cooldownMultiplier * 10) / 10
      );
      spellCooldownsRef.current = {
        ...spellCooldownsRef.current,
        [spellId]: effectiveCdSec,
      };
      setSpellCooldowns((prev) => ({
        ...prev,
        [spellId]: effectiveCdSec,
      }));

      const pos = engineRef.current?.getPlayerPosition() || playerPosRef.current;
      let targetX = pos.x;
      let targetY = pos.y + 1.1;
      let targetZ = pos.z;

      if (spellId === 'healing_nova') {
        const healAmt = Math.round(spell.basePower * rpgStats.spellPowerMultiplier);
        mutateCharacter((prev) => ({
          ...prev,
          health: Math.min(rpgStats.maxHealth, prev.health + healAmt),
        }));
        setActiveBuffs((prev) => [
          ...prev.filter((b) => b.id !== 'ironskin'),
          {
            id: 'ironskin',
            label: 'Radiant Ward (+20% DR)',
            expiresAtMs: now + 8000,
            defenseBonus: 0.2,
          },
        ]);
        engineRef.current?.spawnSpellVfx(spellId, pos.x, pos.y + 1, pos.z, pos);
        gameAudio.playClaimCreated();
        showToast(`Cast ${spell.name}: Restored +${healAmt} HP & granted Radiant Ward!`, 'info');
      } else if (spellId === 'blink_step') {
        engineRef.current?.blinkForward(spell.basePower);
        const dest = engineRef.current?.getPlayerPosition() || pos;
        targetX = dest.x;
        targetY = dest.y;
        targetZ = dest.z;
        setActiveBuffs((prev) => [
          ...prev.filter((b) => b.id !== 'haste'),
          {
            id: 'haste',
            label: 'Phase Stride (+25% Speed)',
            expiresAtMs: now + 4000,
            speedMultiplier: 1.25,
          },
        ]);
        engineRef.current?.spawnSpellVfx(spellId, targetX, targetY + 0.5, targetZ, pos);
        gameAudio.playCableConnect();
        showToast(`Cast ${spell.name}: Teleported forward +25% Speed!`, 'info');
      } else if (spellId === 'flux_overdrive') {
        setActiveBuffs((prev) => [
          ...prev.filter((b) => b.id !== 'flux_overdrive'),
          {
            id: 'flux_overdrive',
            label: 'Flux Overdrive (+45% Dmg & Speed)',
            expiresAtMs: now + 12000,
            damageMultiplier: 1.45,
            spellPowerMultiplier: 1.45,
            speedMultiplier: 1.2,
          },
        ]);
        engineRef.current?.spawnSpellVfx(spellId, pos.x, pos.y + 1, pos.z, pos);
        gameAudio.playCableConnect();
        showToast(`Cast ${spell.name}: +45% Combat Overdrive for 12s!`, 'info');
      } else {
        // Offensive Spells: arcane_bolt, chain_lightning, tectonic_pulse
        const baseRadius =
          spellId === 'tectonic_pulse' ? 7.5 : spellId === 'chain_lightning' ? 9.5 : 8.5;
        const rawDamage = Math.round(spell.basePower * rpgStats.spellPowerMultiplier);
        const currHover = hoverTargetRef.current;
        const aimedPoint = engineRef.current?.getSpellTargetPoint(14);
        const hitCenter =
          spellId === 'tectonic_pulse'
            ? { x: pos.x, y: pos.y + 1, z: pos.z }
            : currHover
              ? { x: currHover.x + 0.5, y: currHover.y + 0.5, z: currHover.z + 0.5 }
              : aimedPoint || { x: pos.x, y: pos.y + 1, z: pos.z };
        targetX = hitCenter.x;
        targetY = hitCenter.y;
        targetZ = hitCenter.z;

        engineRef.current?.spawnSpellVfx(spellId, hitCenter.x, hitCenter.y, hitCenter.z, pos);
        const hits =
          engineRef.current?.damageMobsInRadius(
            hitCenter.x,
            hitCenter.y,
            hitCenter.z,
            baseRadius,
            rawDamage
          ) || [];
        gameAudio.playBlockBreak();

        const kills = hits.filter((h) => h.killed);
        if (kills.length > 0) {
          for (const kill of kills) {
            grantMobOrBossKillRewards(
              kill.mobName,
              kill.bossId,
              Boolean(kill.bossId),
              kill.mobKind,
              {
                x: kill.x,
                y: kill.y,
                z: kill.z,
                surfaceY: kill.surfaceY,
              }
            );
          }
        } else if (hits.length > 0) {
          showToast(
            `${spell.name} struck ${hits.length} target${hits.length > 1 ? 's' : ''} for ${rawDamage} Arcane Damage!`,
            'info'
          );
        } else {
          showToast(`Cast ${spell.name}!`, 'info');
        }

        // Mutual Opt-In PvP Spell Damage check against remote players in range
        if (isMultiplayerRef.current && pvpEnabledRef.current) {
          for (const rp of remotePlayersRef.current) {
            if (!rp.pvpEnabled) continue;
            const dist = Math.hypot(rp.x - hitCenter.x, rp.z - hitCenter.z);
            if (dist <= baseRadius) {
              const rpTown =
                activeDimensionRef.current === 'overworld'
                  ? findTownAtCoord(wd.seed, rp.x, rp.z, wd.mapType)
                  : null;
              if ((rpTown && rpTown.nonPvp) || Boolean(findClaimAt(wd.claims, rp.x, rp.z))) {
                continue;
              }
              mpClientRef.current?.send({
                type: 'player:spell_attack',
                targetClientId: rp.clientId,
                spellId,
                damage: Math.min(45, Math.round(rawDamage * 0.55)),
              });
            }
          }
        }
      }

      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({
          type: 'player:spell_cast',
          spellId,
          x: pos.x,
          y: pos.y,
          z: pos.z,
          tx: targetX,
          ty: targetY,
          tz: targetZ,
        });
      }
    },
    [grantMobOrBossKillRewards, mutateCharacter, showToast]
  );

  const handleAllocateSkill = useCallback(
    (skillId: SkillNodeId) => {
      const node = RPG_SKILL_TREE.find((s) => s.id === skillId);
      if (!node) return;
      mutateCharacter((prev) => {
        const pts = prev.skillPoints ?? 0;
        const currRank = prev.allocatedSkills?.[skillId] || 0;
        if (pts <= 0 || currRank >= node.maxRank) return prev;
        if (node.requires && (prev.allocatedSkills?.[node.requires] || 0) <= 0) {
          return prev;
        }
        return {
          ...prev,
          skillPoints: pts - 1,
          allocatedSkills: {
            ...(prev.allocatedSkills || {}),
            [skillId]: currRank + 1,
          },
        };
      });
      gameAudio.playClaimCreated();
      showToast(`Upgraded ${node.name}!`, 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleRespecSkills = useCallback(() => {
    const ch = characterRef.current;
    if (!ch) return;
    if (ch.credits < 250) {
      showToast('Need 250 Coins to reset your RPG Skill Tree.', 'error');
      return;
    }
    const spent = Object.values(ch.allocatedSkills || {}).reduce((acc, v) => acc + (v || 0), 0);
    if (spent <= 0) return;
    mutateCharacter((prev) => ({
      ...prev,
      credits: prev.credits - 250,
      skillPoints: (prev.skillPoints ?? 0) + spent,
      allocatedSkills: {},
    }));
    gameAudio.playPurchase();
    showToast(`Reset Skill Tree and refunded ${spent} Skill Points!`, 'info');
  }, [mutateCharacter, showToast]);

  const handleEquipSpellSlot = useCallback(
    (slotIndex: number, spellId: SpellId | null) => {
      mutateCharacter((prev) => {
        const next = [...(prev.equippedSpells || ['arcane_bolt', null, null, null])];
        next[slotIndex] = spellId;
        return { ...prev, equippedSpells: next };
      });
      if (spellId) {
        showToast(`Equipped ${RPG_SPELLS[spellId].name} to Spell Slot #${slotIndex + 1}!`, 'info');
      }
    },
    [mutateCharacter, showToast]
  );

  const handleDrinkElixir = useCallback(
    (elixirId: ElixirId) => {
      const ch = characterRef.current;
      const spec = ELIXIR_SPECS[elixirId];
      if (!ch || !spec) return;
      if ((ch.inventory[elixirId] || 0) <= 0) {
        showToast(`No ${ITEMS[elixirId].name} in Backpack! Brew more in an Alchemical Brewer.`, 'error');
        return;
      }

      const rpgStats = computeDerivedRpgStats(ch, activeBuffs);
      const healPotency = Math.round(65 * rpgStats.elixirPowerMultiplier);
      const manaPotency = Math.round(75 * rpgStats.elixirPowerMultiplier);
      const durMs = Math.round(60000 * rpgStats.elixirPowerMultiplier);

      mutateCharacter((prev) => {
        const inv = { ...prev.inventory };
        inv[elixirId] = Math.max(0, (inv[elixirId] || 1) - 1);
        if (inv[elixirId] === 0) delete inv[elixirId];
        return {
          ...prev,
          inventory: inv,
          health:
            elixirId === 'elixir_health'
              ? Math.min(rpgStats.maxHealth, prev.health + healPotency)
              : prev.health,
        };
      });

      if (elixirId === 'elixir_mana') {
        setMana((prev) => Math.min(rpgStats.maxMana, prev + manaPotency));
      } else if (elixirId === 'elixir_strength') {
        const now = Date.now();
        setActiveBuffs((prev) => [
          ...prev.filter((b) => b.id !== 'strength'),
          {
            id: 'strength',
            label: ITEMS[elixirId].name,
            expiresAtMs: now + durMs,
            damageMultiplier: 1.35,
            spellPowerMultiplier: 1.35,
          },
        ]);
      } else if (elixirId === 'elixir_haste') {
        const now = Date.now();
        setActiveBuffs((prev) => [
          ...prev.filter((b) => b.id !== 'haste'),
          {
            id: 'haste',
            label: ITEMS[elixirId].name,
            expiresAtMs: now + durMs,
            speedMultiplier: 1.25,
          },
        ]);
      } else if (elixirId === 'elixir_ironskin') {
        const now = Date.now();
        setActiveBuffs((prev) => [
          ...prev.filter((b) => b.id !== 'ironskin'),
          {
            id: 'ironskin',
            label: ITEMS[elixirId].name,
            expiresAtMs: now + durMs,
            defenseBonus: 0.2,
          },
        ]);
      }

      gameAudio.playPurchase();
      showToast(`Consumed ${ITEMS[elixirId].name}: ${spec.effectLabel}!`, 'info');
    },
    [activeBuffs, mutateCharacter, showToast]
  );

  const handleUseXpTome = useCallback(() => {
    const ch = characterRef.current;
    if (!ch || (ch.inventory.xp_tome || 0) <= 0) {
      showToast('No Soul XP Tomes in Backpack! Extract Soul Shards in a Soul Extractor.', 'error');
      return;
    }
    gameAudio.playClaimCreated();
    mutateCharacter((prev) => {
      const inv = { ...prev.inventory };
      inv.xp_tome = Math.max(0, (inv.xp_tome || 1) - 1);
      if (inv.xp_tome === 0) delete inv.xp_tome;

      let xp = prev.xp + 250;
      let level = prev.level;
      let maxHealth = prev.maxHealth;
      let health = prev.health;
      let skillPoints = prev.skillPoints ?? 1;
      while (xp >= xpForNextLevel(level)) {
        xp -= xpForNextLevel(level);
        level += 1;
        maxHealth += 5;
        health = Math.min(maxHealth, health + 5);
        skillPoints += 1;
      }
      return {
        ...prev,
        inventory: inv,
        xp,
        level,
        maxHealth,
        health,
        skillPoints,
        maxMana: (prev.maxMana ?? 100) + (level > prev.level ? (level - prev.level) * 10 : 0),
      };
    });
    showToast('Read Soul XP Tome: +250 RPG XP!', 'info');
  }, [mutateCharacter, showToast]);

  const handleOpenLootBag = useCallback(
    (rarity: LootBagRarity) => {
      const ch = characterRef.current;
      const bagId: ResourceItemId =
        rarity === 'epic'
          ? 'loot_bag_epic'
          : rarity === 'rare'
            ? 'loot_bag_rare'
            : 'loot_bag_common';
      if (!ch || (ch.inventory[bagId] || 0) <= 0) return;
      const roll = rollLootBagRewards(rarity);
      const bonusXp = rarity === 'epic' ? 280 : rarity === 'rare' ? 140 : 65;
      gameAudio.playPurchase();

      mutateCharacter((prev) => {
        const inv = { ...prev.inventory };
        inv[bagId] = Math.max(0, (inv[bagId] || 1) - 1);
        if (inv[bagId] === 0) delete inv[bagId];

        for (const it of roll.items) {
          inv[it.itemId] = (inv[it.itemId] || 0) + it.qty;
        }

        let xp = prev.xp + bonusXp;
        let level = prev.level;
        let maxHealth = prev.maxHealth;
        let health = prev.health;
        let skillPoints = prev.skillPoints ?? 1;
        while (xp >= xpForNextLevel(level)) {
          xp -= xpForNextLevel(level);
          level += 1;
          maxHealth += 5;
          health = Math.min(maxHealth, health + 5);
          skillPoints += 1;
        }
        return {
          ...prev,
          credits: prev.credits + roll.coins,
          xp,
          level,
          maxHealth,
          health,
          skillPoints,
          inventory: inv,
        };
      });

      const itemsSummary = roll.items
        .map((i) => `${i.qty}× ${ITEMS[i.itemId]?.name || i.itemId}`)
        .join(', ');
      showToast(
        `Opened ${ITEMS[bagId].name}: +${roll.coins} Coins, +${bonusXp} XP, ${itemsSummary}!`,
        'info'
      );
    },
    [mutateCharacter, showToast]
  );

  // --- Placed RPG Machine Console Handlers (Tinkers' Forge, Runic Infuser, Mana Condenser) ---
  const handleUpgradeGearRarity = useCallback(
    (slot: 'weapon' | 'armor') => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      if (!ch || !wd) return;
      const currentRarity = (slot === 'weapon' ? ch.weaponRarity : ch.armorRarity) || 'common';
      const currIdx = GEAR_RARITIES.findIndex((r) => r.rarity === currentRarity);
      const spec = currIdx >= 0 && currIdx + 1 < GEAR_RARITIES.length ? GEAR_RARITIES[currIdx + 1] : null;
      if (!spec) return;

      const isCreative = wd.mode === 'peaceful';
      if (!isCreative) {
        if (ch.credits < spec.upgradeCoinCost) {
          showToast(`Need ${spec.upgradeCoinCost} Coins to reforge ${slot} to ${spec.label}.`, 'error');
          return;
        }
        const canAfford = spec.upgradeInputs.every(
          (m) => (ch.inventory[m.itemId] || 0) + (wd.storageInventory[m.itemId] || 0) >= m.qty
        );
        if (!canAfford) {
          showToast(`Missing materials in Backpack or Vault Drive for ${spec.label} Reforge.`, 'error');
          return;
        }
      }

      const nextStorage = { ...wd.storageInventory };
      let storageChanged = false;
      const bagDeductions: Partial<Record<ResourceItemId, number>> = {};

      if (!isCreative) {
        for (const inp of spec.upgradeInputs) {
          let rem = inp.qty;
          const availBag = Math.max(0, (ch.inventory[inp.itemId] || 0) - (bagDeductions[inp.itemId] || 0));
          const fromBag = Math.min(rem, availBag);
          if (fromBag > 0) {
            bagDeductions[inp.itemId] = (bagDeductions[inp.itemId] || 0) + fromBag;
            rem -= fromBag;
          }
          if (rem > 0) {
            nextStorage[inp.itemId] = Math.max(0, (nextStorage[inp.itemId] || 0) - rem);
            if ((nextStorage[inp.itemId] || 0) <= 0) delete nextStorage[inp.itemId];
            storageChanged = true;
          }
        }
      }

      mutateCharacter((prev) => {
        const inv = { ...prev.inventory };
        for (const [itemId, amt] of Object.entries(bagDeductions) as [ResourceItemId, number][]) {
          inv[itemId] = Math.max(0, (inv[itemId] || 0) - amt);
          if ((inv[itemId] || 0) <= 0) delete inv[itemId];
        }
        return {
          ...prev,
          credits: isCreative ? prev.credits : prev.credits - spec.upgradeCoinCost,
          inventory: inv,
          ...(slot === 'weapon' ? { weaponRarity: spec.rarity } : { armorRarity: spec.rarity }),
        };
      });

      if (storageChanged) {
        setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
        }
      }
      gameAudio.playClaimCreated();
      showToast(`Reforged ${slot === 'weapon' ? 'Weapon' : 'Armor'} to ${spec.label} Rarity!`, 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleSocketTinkersModifier = useCallback(
    (modId: TinkersModifierId) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      const spec = TINKERS_MODIFIERS.find((m) => m.id === modId);
      if (!ch || !wd || !spec) return;
      if ((ch.tinkersModifiers || []).includes(modId)) return;

      const isCreative = wd.mode === 'peaceful';
      if (!isCreative) {
        if (ch.credits < spec.coinCost) {
          showToast(`Need ${spec.coinCost} Coins to socket ${spec.name}.`, 'error');
          return;
        }
        const canAfford = spec.inputs.every(
          (m) => (ch.inventory[m.itemId] || 0) + (wd.storageInventory[m.itemId] || 0) >= m.qty
        );
        if (!canAfford) {
          showToast(`Missing materials in Backpack or Vault Drive to socket ${spec.name}.`, 'error');
          return;
        }
      }

      const nextStorage = { ...wd.storageInventory };
      let storageChanged = false;
      const bagDeductions: Partial<Record<ResourceItemId, number>> = {};

      if (!isCreative) {
        for (const inp of spec.inputs) {
          let rem = inp.qty;
          const availBag = Math.max(0, (ch.inventory[inp.itemId] || 0) - (bagDeductions[inp.itemId] || 0));
          const fromBag = Math.min(rem, availBag);
          if (fromBag > 0) {
            bagDeductions[inp.itemId] = (bagDeductions[inp.itemId] || 0) + fromBag;
            rem -= fromBag;
          }
          if (rem > 0) {
            nextStorage[inp.itemId] = Math.max(0, (nextStorage[inp.itemId] || 0) - rem);
            if ((nextStorage[inp.itemId] || 0) <= 0) delete nextStorage[inp.itemId];
            storageChanged = true;
          }
        }
      }

      mutateCharacter((prev) => {
        const inv = { ...prev.inventory };
        for (const [itemId, amt] of Object.entries(bagDeductions) as [ResourceItemId, number][]) {
          inv[itemId] = Math.max(0, (inv[itemId] || 0) - amt);
          if ((inv[itemId] || 0) <= 0) delete inv[itemId];
        }
        return {
          ...prev,
          credits: isCreative ? prev.credits : prev.credits - spec.coinCost,
          inventory: inv,
          tinkersModifiers: [...(prev.tinkersModifiers || []), modId],
        };
      });

      if (storageChanged) {
        setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
        }
      }
      gameAudio.playCableConnect();
      showToast(`Socketed Artificer Modifier: ${spec.name} (${spec.effectLabel})!`, 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleUnlockSpell = useCallback(
    (spellId: SpellId) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      const spec = RPG_SPELLS[spellId];
      if (!ch || !wd || !spec) return;
      if ((ch.unlockedSpellIds || []).includes(spellId)) return;

      const unlockInputs: { itemId: ResourceItemId; qty: number }[] = [
        ...(spec.unlockCostRunes > 0
          ? [{ itemId: 'arcane_rune' as ResourceItemId, qty: spec.unlockCostRunes }]
          : []),
        ...(spec.unlockCostManaCrystals > 0
          ? [{ itemId: 'mana_crystal' as ResourceItemId, qty: spec.unlockCostManaCrystals }]
          : []),
      ];

      const isCreative = wd.mode === 'peaceful';
      if (!isCreative) {
        if (ch.credits < spec.unlockCostCoins) {
          showToast(`Need ${spec.unlockCostCoins} Coins to attune ${spec.name}.`, 'error');
          return;
        }
        const canAfford = unlockInputs.every(
          (m) => (ch.inventory[m.itemId] || 0) + (wd.storageInventory[m.itemId] || 0) >= m.qty
        );
        if (!canAfford) {
          showToast(`Missing runic reagents in Backpack or Vault Drive to attune ${spec.name}.`, 'error');
          return;
        }
      }

      const nextStorage = { ...wd.storageInventory };
      let storageChanged = false;
      const bagDeductions: Partial<Record<ResourceItemId, number>> = {};

      if (!isCreative) {
        for (const inp of unlockInputs) {
          let rem = inp.qty;
          const availBag = Math.max(0, (ch.inventory[inp.itemId] || 0) - (bagDeductions[inp.itemId] || 0));
          const fromBag = Math.min(rem, availBag);
          if (fromBag > 0) {
            bagDeductions[inp.itemId] = (bagDeductions[inp.itemId] || 0) + fromBag;
            rem -= fromBag;
          }
          if (rem > 0) {
            nextStorage[inp.itemId] = Math.max(0, (nextStorage[inp.itemId] || 0) - rem);
            if ((nextStorage[inp.itemId] || 0) <= 0) delete nextStorage[inp.itemId];
            storageChanged = true;
          }
        }
      }

      mutateCharacter((prev) => {
        const inv = { ...prev.inventory };
        for (const [itemId, amt] of Object.entries(bagDeductions) as [ResourceItemId, number][]) {
          inv[itemId] = Math.max(0, (inv[itemId] || 0) - amt);
          if ((inv[itemId] || 0) <= 0) delete inv[itemId];
        }
        const nextUnlocked = [...(prev.unlockedSpellIds || ['arcane_bolt']), spellId];
        const nextEquipped = [...(prev.equippedSpells || ['arcane_bolt', null, null, null])];
        if (!nextEquipped.includes(spellId)) {
          const emptyIdx = nextEquipped.findIndex((s) => s === null);
          if (emptyIdx !== -1) nextEquipped[emptyIdx] = spellId;
        }
        return {
          ...prev,
          credits: isCreative ? prev.credits : prev.credits - spec.unlockCostCoins,
          inventory: inv,
          unlockedSpellIds: nextUnlocked,
          equippedSpells: nextEquipped,
        };
      });

      if (storageChanged) {
        setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
        }
      }
      gameAudio.playClaimCreated();
      showToast(`Unlocked Spell: ${spec.name} — ready on your Spell Hotbar!`, 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleApplyRunicEnchant = useCallback(
    (enchantId: RunicEnchantId) => {
      const ch = characterRef.current;
      const wd = worldRef.current;
      const spec = RUNIC_ENCHANTS.find((e) => e.id === enchantId);
      if (!ch || !wd || !spec) return;
      if ((ch.runicEnchants || []).includes(enchantId)) return;

      const isCreative = wd.mode === 'peaceful';
      if (!isCreative) {
        if (ch.credits < spec.coinCost) {
          showToast(`Need ${spec.coinCost} Coins to inscribe ${spec.name}.`, 'error');
          return;
        }
        const canAfford = spec.inputs.every(
          (m) => (ch.inventory[m.itemId] || 0) + (wd.storageInventory[m.itemId] || 0) >= m.qty
        );
        if (!canAfford) {
          showToast(`Missing runic materials in Backpack or Vault Drive to inscribe ${spec.name}.`, 'error');
          return;
        }
      }

      const nextStorage = { ...wd.storageInventory };
      let storageChanged = false;
      const bagDeductions: Partial<Record<ResourceItemId, number>> = {};

      if (!isCreative) {
        for (const inp of spec.inputs) {
          let rem = inp.qty;
          const availBag = Math.max(0, (ch.inventory[inp.itemId] || 0) - (bagDeductions[inp.itemId] || 0));
          const fromBag = Math.min(rem, availBag);
          if (fromBag > 0) {
            bagDeductions[inp.itemId] = (bagDeductions[inp.itemId] || 0) + fromBag;
            rem -= fromBag;
          }
          if (rem > 0) {
            nextStorage[inp.itemId] = Math.max(0, (nextStorage[inp.itemId] || 0) - rem);
            if ((nextStorage[inp.itemId] || 0) <= 0) delete nextStorage[inp.itemId];
            storageChanged = true;
          }
        }
      }

      mutateCharacter((prev) => {
        const inv = { ...prev.inventory };
        for (const [itemId, amt] of Object.entries(bagDeductions) as [ResourceItemId, number][]) {
          inv[itemId] = Math.max(0, (inv[itemId] || 0) - amt);
          if ((inv[itemId] || 0) <= 0) delete inv[itemId];
        }
        return {
          ...prev,
          credits: isCreative ? prev.credits : prev.credits - spec.coinCost,
          inventory: inv,
          runicEnchants: [...(prev.runicEnchants || []), enchantId],
        };
      });

      if (storageChanged) {
        setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
        worldDirtyRef.current = true;
        if (isMultiplayerRef.current) {
          mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
        }
      }
      gameAudio.playClaimCreated();
      showToast(`Inscribed Runic Enchantment: ${spec.name} (${spec.effectLabel})!`, 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleAbsorbMana = useCallback(() => {
    const ch = characterRef.current;
    if (!ch) return;
    const rpgStats = computeDerivedRpgStats(ch, activeBuffs);
    setMana(rpgStats.maxMana);
    gameAudio.playCableConnect();
    showToast(`Mana Condenser recharged your Arcane Pool to ${rpgStats.maxMana} MP!`, 'info');
  }, [activeBuffs, showToast]);

  // --- Waystones, Dimensions & Boss Arena Fast-Travel Handlers ---
  const handleWarpToWaystone = useCallback(
    (dim: DimensionId, x: number, y: number, z: number, label: string) => {
      const wd = worldRef.current;
      if (!wd) return;
      if (dim !== activeDimension) {
        setActiveDimension(dim);
        mutateCharacter((prev) => ({ ...prev, activeDimension: dim }));
        engineRef.current?.setDimension(dim);
      }
      const safeY = Math.max(
        y + 1.2,
        getDimensionSurfaceHeight(wd.seed, Math.floor(x), Math.floor(z), dim) + 1.2
      );
      engineRef.current?.teleportTo(x + 0.5, safeY, z + 1.5);
      setShowWaystonesModal(false);
      gameAudio.playClaimCreated();
      showToast(`Warped to Obelisk "${label}" (${DIMENSION_SPECS[dim].name})!`, 'info');
    },
    [activeDimension, mutateCharacter, showToast]
  );

  const handleTravelDimension = useCallback(
    (dimensionId: DimensionId) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      if (!wd || !ch) return;

      const spec = DIMENSION_SPECS[dimensionId];
      if (!spec) return;

      if (dimensionId !== 'overworld') {
        const hasPortal = wd.machines.some(
          (m) =>
            (dimensionId === 'nether' && m.kind === 'nether_portal') ||
            (dimensionId === 'twilight' && m.kind === 'twilight_portal')
        );
        const hasPortalInBag =
          (dimensionId === 'nether' && (ch.inventory.nether_portal || 0) > 0) ||
          (dimensionId === 'twilight' && (ch.inventory.twilight_portal || 0) > 0);
        if (!hasPortal && !hasPortalInBag && wd.mode !== 'peaceful') {
          showToast(
            `Place or acquire a ${dimensionId === 'nether' ? 'Caldera Rift Gate' : 'Starveil Rift Gate'} first!`,
            'error'
          );
          return;
        }
      }

      setActiveDimension(dimensionId);
      mutateCharacter((prev) => ({ ...prev, activeDimension: dimensionId }));
      engineRef.current?.setDimension(dimensionId);
      setShowWaystonesModal(false);
      gameAudio.playClaimCreated();
      showToast(`Entered ${spec.name} — ${spec.subtitle}!`, 'info');
    },
    [mutateCharacter, showToast]
  );

  const handleWarpToBossArena = useCallback(
    (bossId: BossId, summonWithKey?: boolean) => {
      const wd = worldRef.current;
      const ch = characterRef.current;
      const boss = WORLD_BOSSES[bossId];
      if (!wd || !ch || !boss) return;

      if (summonWithKey) {
        const inBag = ch.inventory.boss_key || 0;
        const inMe = wd.storageInventory.boss_key || 0;
        if (wd.mode !== 'peaceful' && inBag + inMe <= 0) {
          showToast('No Astral Boss Sigil Key in Backpack or Vault Drive!', 'error');
          return;
        }
        if (wd.mode !== 'peaceful') {
          if (inBag > 0) {
            mutateCharacter((prev) => {
              const inv = { ...prev.inventory };
              inv.boss_key = Math.max(0, (inv.boss_key || 1) - 1);
              if (inv.boss_key === 0) delete inv.boss_key;
              return { ...prev, inventory: inv };
            });
          } else {
            const nextStorage = { ...wd.storageInventory };
            nextStorage.boss_key = Math.max(0, (nextStorage.boss_key || 1) - 1);
            if (nextStorage.boss_key === 0) delete nextStorage.boss_key;
            setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
            worldDirtyRef.current = true;
            if (isMultiplayerRef.current) {
              mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
            }
          }
        }
      }

      if (boss.dimensionId !== activeDimension) {
        setActiveDimension(boss.dimensionId);
        mutateCharacter((prev) => ({ ...prev, activeDimension: boss.dimensionId }));
        engineRef.current?.setDimension(boss.dimensionId);
      }

      const arenaY =
        getDimensionSurfaceHeight(wd.seed, boss.arenaX, boss.arenaZ, boss.dimensionId) + 2;
      engineRef.current?.teleportTo(boss.arenaX - 6, arenaY, boss.arenaZ - 6);
      if (summonWithKey) {
        engineRef.current?.summonBoss(bossId);
      }
      setShowWaystonesModal(false);
      gameAudio.playClaimCreated();
      showToast(`Warped to ${boss.name} Boss Arena (${boss.title})!`, 'info');
    },
    [activeDimension, mutateCharacter, showToast]
  );

  const handleBuyPickaxe = (tier: PickaxeTier) => {
    const meta = PICKAXE_TIERS.find((t) => t.tier === tier);
    const ch = characterRef.current;
    const wd = worldRef.current;
    if (!meta || !ch || !wd) return;
    const isCreative = wd.mode === 'peaceful';
    if (!isCreative) {
      gameAudio.playClaimLocked();
      showToast(
        `${meta.name} is Craft-Only! Craft pickaxes & drills with resources — Coins only buy Base Guards and Tier 1 Starter Machines.`,
        'error'
      );
      return;
    }
    gameAudio.playPurchase();
    mutateCharacter((prev) => ({
      ...prev,
      pickaxeTier: tier,
    }));
    showToast(`Equipped ${meta.name} (Creative)!`, 'info');
  };

  // 1-Click ME Auto-Crafting: pulls ingredients seamlessly from Backpack + AE2 ME Storage!
  const handleCraftRecipe = (recipeId: string) => {
    const recipe = findAutocraftRecipe(recipeId);
    const ch = characterRef.current;
    const wd = worldRef.current;
    if (!recipe || !ch || !wd) return;

    if (recipe.outputId === 'auto_cooker') {
      const placedCookers = wd.machines.filter(
        (m) =>
          normalizeMachineKind(m.kind) === 'auto_cooker' &&
          isMachinePlacedByPlayer(m, ch.uid, wd.ownerId)
      ).length;
      const inBag = ch.inventory.auto_cooker || 0;
      if (placedCookers + inBag >= MAX_AUTO_COOKERS_PER_PLAYER) {
        showToast(
          `Auto-Cooker Limit (${placedCookers} placed, ${inBag} in bag): Maximum of ${MAX_AUTO_COOKERS_PER_PLAYER} Foundry Auto-Cookers allowed.`,
          'error'
        );
        return;
      }
    }

    const isCreative = wd.mode === 'peaceful';

    if (!isCreative) {
      const canAfford = recipe.inputs.every(
        (i) => (ch.inventory[i.itemId] || 0) + (wd.storageInventory[i.itemId] || 0) >= i.qty
      );
      if (!canAfford) return;
    }

    // FTB Job Special Crafting Bonuses
    let bonusQty = 0;
    if (recipe.outputId === 'power_cable' && hasActiveJob(ch, 'crafter')) {
      bonusQty = 2;
    } else if (recipe.outputId === 'firewood_bundle' && hasActiveJob(ch, 'woodcutter')) {
      bonusQty = 2;
    } else if (recipe.outputId === 'cooked_ration' && hasActiveJob(ch, 'farmer')) {
      bonusQty = 1;
    }
    const totalOutQty = recipe.outputQty + bonusQty;

    // Town Community Anvil / FTB Crafter Lv.2+ / Forgefire Shrine material save chance
    const pos = engineRef.current?.getPlayerPosition() || playerPosRef.current;
    const town = findTownAtCoord(wd.seed, pos.x, pos.z, wd.mapType);
    const inSafeTown =
      wd.mapType === 'skyblock' || wd.mapType === 'oneblock' || Boolean(town && town.nonPvp);
    const shrineSaveBonus = activeBuffsRef.current.reduce(
      (acc, b) => acc + (b.craftSaveChanceBonus || 0),
      0
    );
    const crafterSaveBonus =
      hasActiveJob(ch, 'crafter') && getJobLevel(ch, 'crafter') >= 2 ? 0.15 : 0;
    const townAnvilBonus = inSafeTown ? 0.12 : 0;
    const totalSaveChance = Math.min(0.45, shrineSaveBonus + crafterSaveBonus + townAnvilBonus);
    const refundedMaterials = !isCreative && totalSaveChance > 0 && Math.random() < totalSaveChance;

    gameAudio.playBlockPlace();
    const nextStorage = { ...wd.storageInventory };
    let storageChanged = false;
    const bagDeductions: Partial<Record<ResourceItemId, number>> = {};

    if (!isCreative) {
      for (const inp of recipe.inputs) {
        let rem = refundedMaterials ? Math.max(1, Math.floor(inp.qty * 0.5)) : inp.qty;
        const availBag = Math.max(0, (ch.inventory[inp.itemId] || 0) - (bagDeductions[inp.itemId] || 0));
        const fromBag = Math.min(rem, availBag);
        if (fromBag > 0) {
          bagDeductions[inp.itemId] = (bagDeductions[inp.itemId] || 0) + fromBag;
          rem -= fromBag;
        }
        if (rem > 0) {
          nextStorage[inp.itemId] = Math.max(0, (nextStorage[inp.itemId] || 0) - rem);
          if ((nextStorage[inp.itemId] || 0) <= 0) delete nextStorage[inp.itemId];
          storageChanged = true;
        }
      }
    }

    mutateCharacter((prev) => {
      const inv = { ...prev.inventory };
      for (const [itemId, amt] of Object.entries(bagDeductions) as [ResourceItemId, number][]) {
        inv[itemId] = Math.max(0, (inv[itemId] || 0) - amt);
        if ((inv[itemId] || 0) <= 0) delete inv[itemId];
      }
      inv[recipe.outputId] = (inv[recipe.outputId] || 0) + totalOutQty;
      const hotbar = [...prev.hotbar];
      if (!hotbar.includes(recipe.outputId)) {
        const empty = hotbar.findIndex((s) => s === null);
        if (empty !== -1) hotbar[empty] = recipe.outputId;
      }
      return { ...prev, inventory: inv, hotbar };
    });

    if (storageChanged) {
      setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
      worldDirtyRef.current = true;
      if (isMultiplayerRef.current) {
        mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
      }
    }

    const isStructuralOrMachine =
      recipe.outputId === 'machine_frame' ||
      recipe.outputId === 'copper_coil' ||
      recipe.outputId === 'gear_assembly' ||
      MACHINE_KINDS.has(recipe.outputId as MachineKind);
    awardFtbJobAction('crafter', 1, isStructuralOrMachine ? 22 : 12);

    showToast(
      `Crafted ${totalOutQty}× ${ITEMS[recipe.outputId].name}${bonusQty > 0 ? ` (+${bonusQty} FTB Job Bonus)` : ''}${refundedMaterials ? ' (Anvil/Forgefire saved 50% materials!)' : ''}!`,
      'info'
    );
  };

  // --- World Hub CRUD ---
  const handleCreateWorld = async (params: {
    name: string;
    seed: number;
    mode: WorldMode;
    mapType?: WorldMapType;
    modpackId?: FtbModpackId;
    accessMode: WorldAccessMode;
    playerClass?: PlayerClassId;
    secondaryClass?: PlayerClassId | null;
  }): Promise<WorldData | null> => {
    if (!firebaseUser || !character) return null;
    try {
      const created = await createNewWorldInCloud({
        ownerId: firebaseUser.uid,
        ownerName: character.characterName,
        ...params,
      });
      const normMain = normalizeToFtbJobId(params.playerClass || character.playerClass || 'crafter');
      const normSec =
        params.secondaryClass && normalizeToFtbJobId(params.secondaryClass) !== normMain
          ? normalizeToFtbJobId(params.secondaryClass)
          : null;
      const freshNewWorldChar = hydrateCharacterForWorld(
        {
          ...character,
          playerClass: normMain,
          secondaryClass: normSec,
          activeJobs: normSec ? [normMain, normSec] : [normMain],
          hiredWorkers: [],
          hiredGuards: [],
          inventory: {},
          hotbar: [null, null, null, null, null, null, null, null, null],
          kitCooldowns: {},
          claimedKitTimestamps: {},
        },
        created
      );
      characterRef.current = freshNewWorldChar;
      setCharacter(freshNewWorldChar);
      setMyWorlds((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create world.', 'error');
      return null;
    }
  };

  const handleDeleteWorld = async (worldId: string) => {
    try {
      await deleteWorldFromCloud(worldId);
      setMyWorlds((prev) => prev.filter((w) => w.id !== worldId));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete world.', 'error');
    }
  };

  const handleUpdateWorldAccess = async (
    world: WorldData,
    mode: WorldMode,
    accessMode: WorldAccessMode
  ) => {
    const updated = { ...world, mode, accessMode };
    setMyWorlds((prev) => prev.map((w) => (w.id === world.id ? updated : w)));
    try {
      await saveWorldToCloud(updated);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update world settings.', 'error');
    }
  };

  const handleSaveCharacterFromHub = async (updated: CharacterProfile) => {
    setCharacter(updated);
    await saveCharacterToCloud(updated, true);
  };

  const handleExportLocalBackup = useCallback(() => {
    const latestWorldSnap = persistLocalSnapshot();
    const ch = characterRef.current;
    const mergedWorlds = myWorlds.map((w) =>
      latestWorldSnap && w.id === latestWorldSnap.id ? latestWorldSnap : w
    );
    if (latestWorldSnap && !mergedWorlds.some((w) => w.id === latestWorldSnap.id)) {
      mergedWorlds.unshift(latestWorldSnap);
    }
    downloadLocalDeviceBackupFile(ch, mergedWorlds);
    showToast(
      `Downloaded backup file (${mergedWorlds.length} world${mergedWorlds.length === 1 ? '' : 's'}) to your device.`,
      'info'
    );
  }, [myWorlds, persistLocalSnapshot, showToast]);

  const handleImportLocalBackup = useCallback(
    async (file: File) => {
      if (!firebaseUser) return;
      try {
        const rawText = await file.text();
        const { character: importedChar, worlds: importedWorlds } = parseLocalDeviceBackupFile(
          rawText,
          firebaseUser.uid
        );
        if (importedChar) {
          await saveCharacterToLocalDevice(importedChar);
          setCharacter(importedChar);
          if (!isCloudWritePaused()) {
            await saveCharacterToCloud(importedChar, true);
          }
        }
        if (importedWorlds.length > 0) {
          for (const w of importedWorlds) {
            await saveWorldToLocalDevice(w);
            if (!isCloudWritePaused()) {
              await saveWorldToCloud(w);
            }
          }
          setMyWorlds((prev) => {
            const byId = new Map<string, WorldData>(prev.map((w) => [w.id, w]));
            for (const w of importedWorlds) {
              byId.set(w.id, w);
            }
            return Array.from(byId.values()).sort(
              (a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0)
            );
          });
        }
        showToast(
          `Imported ${importedWorlds.length} world${importedWorlds.length === 1 ? '' : 's'} onto this device.`,
          'info'
        );
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Failed to import backup file.',
          'error'
        );
      }
    },
    [firebaseUser, showToast]
  );

  const handleRetryCloudSync = useCallback(async () => {
    quotaToastShownRef.current = false;
    await retryCloudSyncNow();
    setCloudQuotaPaused(false);
    lastCloudSaveMsRef.current = 0;
    charDirtyRef.current = true;
    worldDirtyRef.current = true;
    if (activeWorld) {
      await flushAutoSave(true);
    } else if (characterRef.current) {
      await saveCharacterToCloud(characterRef.current, true);
      for (const w of myWorlds) {
        if (isCloudWritePaused()) break;
        await saveWorldToCloud(w);
      }
    }
    if (isCloudWritePaused()) {
      setCloudQuotaPaused(true);
      showToast(
        'Cloud quota is still full today — continuing automatic local device saves.',
        'info'
      );
    } else {
      showToast('Cloud sync resumed and local device saves synced!', 'info');
    }
  }, [activeWorld, flushAutoSave, myWorlds, showToast]);

  const handleTouchAttack = useCallback(() => {
    if (handleTryFireRanged()) return;
    engineRef.current?.triggerAttackSwipe();
  }, [handleTryFireRanged]);
  const handleTouchMove = useCallback(
    (x: number, y: number, sprinting = false) => engineRef.current?.setTouchMove(x, y, sprinting),
    []
  );
  const handleTouchLookVelocity = useCallback(
    (vx: number, vy: number) => engineRef.current?.setTouchLookVelocity(vx, vy),
    []
  );
  const handleTouchMine = useCallback(() => engineRef.current?.triggerMineCenter(), []);
  const handleTouchMineStart = useCallback(() => engineRef.current?.setTouchMining(true), []);
  const handleTouchMineStop = useCallback(() => engineRef.current?.setTouchMining(false), []);
  const handleTouchLookDelta = useCallback(
    (dx: number, dy: number) => engineRef.current?.applyTouchLookDelta(dx, dy),
    []
  );
  const handleTouchPlace = useCallback(() => engineRef.current?.triggerPlaceCenter(), []);
  const handleTouchInteract = useCallback(() => engineRef.current?.triggerPrimaryInteract(), []);
  const handleTouchJump = useCallback(() => engineRef.current?.triggerJump(), []);
  const handleResetControlSensitivity = useCallback(() => {
    setMouseLookSensitivity(1.0);
    setTouchLookSensitivity(1.0);
    setJoystickSensitivity(1.0);
    setAutoStepAssist(true);
    setThumbstickSize('large');
  }, []);

  if (!firebaseUser || !character || !activeWorld) {
    return (
      <>
        <AuthHub
          authLoading={authLoading}
          isSignedIn={Boolean(firebaseUser && character)}
          userEmail={firebaseUser?.email || null}
          authError={authError}
          character={character}
          myWorlds={myWorlds}
          worldsLoading={worldsLoading}
          cloudQuotaPaused={cloudQuotaPaused}
          initialInviteCode={initialInviteCode}
          onSignInGoogle={handleSignInGoogle}
          onSignOut={handleSignOut}
          onSaveCharacter={handleSaveCharacterFromHub}
          onCreateWorld={handleCreateWorld}
          onDeleteWorld={handleDeleteWorld}
          onUpdateWorldAccess={handleUpdateWorldAccess}
          onLaunchWorld={handleLaunchWorld}
          onJoinByCode={handleJoinByCode}
          onExportLocalBackup={handleExportLocalBackup}
          onImportLocalBackup={handleImportLocalBackup}
          onRetryCloudSync={handleRetryCloudSync}
        />
        {hostLeftLobbyMessage && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div className="max-w-md w-full rounded-xl bg-slate-900 border-2 border-amber-500/80 p-5 shadow-2xl text-center space-y-3">
              <div className="inline-flex items-center justify-center px-3 py-1 rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-bold uppercase tracking-wider">
                Host Left Game
              </div>
              <h2 className="font-display text-lg font-bold text-slate-100">
                Co-op Session Ended
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                {hostLeftLobbyMessage}
              </p>
              <button
                type="button"
                onClick={() => setHostLeftLobbyMessage(null)}
                className="w-full min-h-[42px] rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer transition-colors"
              >
                Return to World Lobby
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  const openMachine = openMachineId
    ? activeWorld.machines.find((m) => m.id === openMachineId) || null
    : null;
  const rpgStatsForHud = computeDerivedRpgStats(character, activeBuffs, activeWorld.placedTrophies);
  const localIsCreative = getEffectivePlayerMode(activeWorld, character) === 'peaceful';
  const selectedHotbarItem = character.hotbar[character.selectedSlot] ?? null;
  const isHoldingRangedWeapon = isRangedWeaponItem(selectedHotbarItem);
  const activeAmmoId: AmmoItemId =
    character.selectedAmmoId ??
    (isHoldingRangedWeapon ? RANGED_WEAPON_SPECS[selectedHotbarItem].preferredAmmo : 'arrow');
  const rangedAmmoCount = localIsCreative
    ? 999
    : getFrontierAvailableCount(activeAmmoId) ||
      AMMO_ORDER.reduce((acc, id) => acc + getFrontierAvailableCount(id), 0);
  const rangedAmmoLabel = AMMO_SPECS[activeAmmoId].shortName;
  const activeTrophyAuraCount = computePlacedTrophyBonuses(activeWorld.placedTrophies).activeBossIds.length;
  const openPedestal = openPedestalId
    ? (activeWorld.placedTrophies || []).find((p) => p.id === openPedestalId) || null
    : null;

  return (
    <div className="fixed inset-0 bg-[#10141b] overflow-hidden">
      {/* Dedicated Isolated WebGL Canvas Container */}
      <div ref={canvasHostRef} className="w-full h-full" />

      {webglLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10141b]/95 p-6">
          <div className="mc-panel p-6 max-w-md text-center space-y-3">
            <h2 className="font-display text-lg font-bold text-[#f59e0b]">
              3D Graphics Context Interrupted
            </h2>
            <p className="text-xs text-[#a3b0c2]">
              Your Orenvale foundry world and Omni-Vault network remain safely auto-saved. Return to the World Hub to reload the renderer.
            </p>
            <button
              type="button"
              onClick={() => void handleSaveAndExit()}
              className="bg-[#f59e0b] px-4 py-2 text-xs font-semibold text-[#10141b] cursor-pointer"
            >
              Return to World Hub
            </button>
          </div>
        </div>
      )}

      {/* DireCraft FTB Direwolf20 All-in-One + RPG HUD */}
      <MinecraftHud
        character={character}
        world={activeWorld}
        grid={grid}
        dayNight={dayNight}
        playerPos={playerPos}
        hoverTarget={hoverTarget}
        remotePlayers={remotePlayers}
        isMultiplayer={isMultiplayerSession}
        mpStatus={mpStatus}
        chatMessages={chatMessages}
        cameraMode={character.cameraMode}
        muted={muted}
        showClaimBorders={showClaimBorders}
        lowLagMode={lowLagMode}
        activeChunkKeys={activeChunkKeys}
        exploredChunks={activeWorld.exploredChunks || activeChunkKeys}
        personalSpawn={personalSpawn}
        autoSaveLabel={autoSaveLabel}
        cloudQuotaPaused={cloudQuotaPaused}
        onExportLocalBackup={handleExportLocalBackup}
        onRetryCloudSync={() => void handleRetryCloudSync()}
        toast={toast}
        onSelectSlot={(idx) => mutateCharacter((prev) => ({ ...prev, selectedSlot: idx }))}
        onOpenInventory={() =>
          setWorkbenchMode({ open: true, is3x3: false, initialTab: 'crafting' })
        }
        onClearHotbar={() => {
          mutateCharacter((prev) => ({
            ...prev,
            hotbar: [null, null, null, null, null, null, null, null, null],
          }));
          showToast('Hotbar cleared (items remain safely in your backpack).', 'info');
        }}
        onClearHotbarSlot={(slotIdx) => {
          mutateCharacter((prev) => {
            if (!prev.hotbar[slotIdx]) return prev;
            const hotbar = [...prev.hotbar];
            hotbar[slotIdx] = null;
            return { ...prev, hotbar };
          });
        }}
        onOpenShop={(tab = 'me_terminal') => {
          setShopInitialTab(tab);
          setShowShopModal(true);
        }}
        onOpenMultiplayer={() => setShowMultiplayerModal(true)}
        onOpenClaims={() => {
          const standing = findClaimAt(activeWorld.claims, playerPos.x, playerPos.z);
          setFocusedClaimId(standing?.id || null);
          setShowClaimModal(true);
        }}
        onOpenClassWorkersTrade={(tab = 'class') => {
          setClassWorkersTab(tab);
          setShowClassWorkersModal(true);
        }}
        onQuickClaimHere={() =>
          handleCreateClaimAt(
            Math.floor(playerPos.x),
            Math.floor(playerPos.y),
            Math.floor(playerPos.z),
            false
          )
        }
        onSetSpawnHere={handleSetPersonalSpawnHere}
        onReturnToBaseSpawn={handleReturnToBaseSpawn}
        onReturnToTown={handleReturnToTown}
        onToggleClaimBorders={() => setShowClaimBorders((v) => !v)}
        onToggleLowLagMode={() => {
          const next = !lowLagMode;
          setLowLagMode(next);
          showToast(
            next
              ? 'Low-Lag Mode enabled (shadows off, lower resolution).'
              : 'Standard graphics restored.',
            'info'
          );
        }}
        onToggleCamera={() =>
          mutateCharacter((prev) => ({
            ...prev,
            cameraMode: prev.cameraMode === 'first' ? 'third' : 'first',
          }))
        }
        onToggleMute={() => setMuted(gameAudio.toggleMute())}
        onEatRation={handleEatRation}
        onSaveAndExit={() => void handleSaveAndExit()}
        onReturnToLobby={() => void handleReturnToLobby()}
        lobbyNearPortal={lobbyNearPortal}
        lobbyNearTerminal={lobbyNearTerminal}
        portalWarpBanner={portalWarpBanner}
        myWorlds={myWorlds}
        onEnterLobbyPortal={(pid) => void handleEnterLobbyPortal(pid)}
        onOpenWorldHubOverlay={() => setShowWorldHubModal(true)}
        onSendChat={handleSendChatOrCommand}
        onShareLocationInChat={handleShareLocationInChat}
        onCycleMiningGadgetMode={handleCycleMiningGadgetMode}
        onCycleBuildingGadgetMode={handleCycleBuildingGadgetMode}
        onUpdateMachine={handleUpdateMachine}
        onFeedFuel={handleFeedFuel}
        onInstallAugment={handleInstallAugment}
        onRemoveAugment={handleRemoveAugment}
        onCollectHopper={handleCollectHopper}
        onDismantleMachine={handleRemoveMachine}
        onTeleportToMachine={handleTeleportToMachine}
        onOpenMachineConsole={(machineId) => {
          gameAudio.playMachineOpen();
          setOpenMachineId(machineId);
        }}
        onBatchFuelMyMachines={handleBatchFuelMyMachines}
        onBatchCollectMyHoppers={handleBatchCollectMyHoppers}
        onBatchToggleMyMachines={handleBatchToggleMyMachines}
        onClaimQuestReward={handleClaimQuestReward}
        touchCrouching={touchCrouching}
        playerHurtFlash={playerHurtFlash}
        playerHazard={playerHazard}
        mineProgress={mineProgress}
        mineBlockKind={mineBlockKind}
        mineScreenPos={mineScreenPos}
        pvpEnabled={pvpEnabled}
        onTogglePvp={handleTogglePvp}
        onToggleTouchCrouch={() => {
          const next = !touchCrouching;
          setTouchCrouching(next);
          engineRef.current?.setTouchCrouch(next);
        }}
        onTouchAttack={handleTouchAttack}
        onTouchMove={handleTouchMove}
        onTouchLookVelocity={handleTouchLookVelocity}
        onTouchMine={handleTouchMine}
        onTouchMineStart={handleTouchMineStart}
        onTouchMineStop={handleTouchMineStop}
        onTouchLookDelta={handleTouchLookDelta}
        onTouchPlace={handleTouchPlace}
        onTouchInteract={handleTouchInteract}
        onTouchJump={handleTouchJump}
        mouseLookSensitivity={mouseLookSensitivity}
        touchLookSensitivity={touchLookSensitivity}
        joystickSensitivity={joystickSensitivity}
        onChangeMouseLookSensitivity={setMouseLookSensitivity}
        onChangeTouchLookSensitivity={setTouchLookSensitivity}
        onChangeJoystickSensitivity={setJoystickSensitivity}
        onResetControlSensitivity={handleResetControlSensitivity}
        autoStepAssist={autoStepAssist}
        onToggleAutoStepAssist={() => setAutoStepAssist((v) => !v)}
        thumbstickSize={thumbstickSize}
        onChangeThumbstickSize={setThumbstickSize}
        canFly={localCanFly}
        isFlying={isFlying}
        onToggleFly={() => engineRef.current?.toggleFlying()}
        onTouchFlyVertical={(dir) => engineRef.current?.setTouchFlyVertical(dir)}
        ftbFlightSource={ftbFlightSource}
        ftbHoverEnabled={ftbHoverEnabled}
        ftbFlightBoostTier={ftbFlightBoostTier}
        onToggleFtbHover={() =>
          mutateCharacter((prev) => ({
            ...prev,
            ftbHoverEnabled: !(prev.ftbHoverEnabled ?? true),
          }))
        }
        onCycleFtbBoostTier={() =>
          mutateCharacter((prev) => {
            const cur = prev.ftbFlightBoostTier ?? 1;
            const nextTier: 1 | 2 | 3 = cur === 1 ? 2 : cur === 2 ? 3 : 1;
            return { ...prev, ftbFlightBoostTier: nextTier };
          })
        }
        isWorldOwner={isPlayerWorldOwner(activeWorld, character)}
        onOpenServerPlugins={(tab = 'essentials') => {
          const safeTab =
            tab === 'owner_op' && !isPlayerWorldOwner(activeWorld, character)
              ? 'essentials'
              : tab;
          setServerPluginsTab(safeTab);
          setShowServerPluginsModal(true);
        }}
        mana={mana}
        maxMana={rpgStatsForHud.maxMana}
        activeBuffs={activeBuffs}
        spellCooldowns={spellCooldowns}
        activeBoss={activeBoss}
        activeDimension={activeDimension}
        safeBreakLock={safeBreakLock}
        onToggleSafeBreakLock={() => {
          const next = !safeBreakLock;
          setSafeBreakLock(next);
          showToast(
            next
              ? 'Safe Mode ON: Block breaking is locked (prevents accidental mobile/tablet taps).'
              : 'Safe Mode OFF: Hold-to-Mine re-enabled.',
            'info'
          );
        }}
        onCastSpell={handleCastSpell}
        onOpenRpgCharacter={() => setShowRpgModal(true)}
        onOpenGameHub={() => setShowGameHubModal(true)}
        onOpenFtbQuests={() => setFtbBookMode('quests')}
        onOpenJeiExplorer={() => setFtbBookMode('jei')}
        onOpenWaystones={() => {
          if (activeWorld.mapType === 'skyblock' || activeWorld.mapType === 'oneblock') return;
          setShowWaystonesModal(true);
        }}
        ftbRemakeSnapshot={ftbRemakeSnapshot}
        onOpenFtbOverview={() => setShowFtbOverviewModal(true)}
        onOpenAe2Terminal={() => setShowAe2WirelessModal(true)}
        activeDraconicRituals={activeDraconicRituals}
        onOpenDraconicRituals={(machineId) => {
          setDraconicModalMachineId(machineId ?? null);
          setShowDraconicRitualModal(true);
        }}
        onOpenPersonalHelper={() => setShowPersonalHelperModal(true)}
        onOpenStarterTownShop={() => setShowStarterTownShopModal(true)}
        onOpenPrivateTownVault={() => setShowPrivateTownVaultModal(true)}
        aliveChaosCrystals={aliveChaosCrystals}
        onShatterChaosCrystal={() => {
          const eng = engineRef.current;
          if (!eng) return;
          const res = eng.tryShatterNearestChaosCrystal();
          if (res.shattered) {
            setAliveChaosCrystals(res.remaining);
            gameAudio.playPurchase();
            showToast(
              res.remaining > 0
                ? `Shattered a Chaos Crystal! ${res.remaining}/4 remaining.`
                : 'All 4 Chaos Crystals shattered! The Chaos Guardian shield is BROKEN!',
              'info'
            );
          } else {
            showToast('Move within 18 blocks of an obsidian Chaos Crystal pillar to shatter it!', 'error');
          }
        }}
        onRecoverGravestone={() => {
          const ch = characterRef.current;
          if (!ch?.deathGravestone) return;
          const grave = ch.deathGravestone;
          mutateCharacter((prev) => {
            const nextInv = { ...prev.inventory };
            for (const [k, q] of Object.entries(grave.items || {})) {
              if (q) nextInv[k as ResourceItemId] = (nextInv[k as ResourceItemId] || 0) + q;
            }
            return { ...prev, inventory: nextInv, deathGravestone: null };
          });
          gameAudio.playPurchase();
          showToast('Recovered all items from your Death Gravestone!', 'info');
        }}
        isSleepingInBed={isSleepingInBed}
        sleepStatus={sleepStatus}
        onLeaveBed={handleLeaveBed}
        activeWorldEvent={activeWorldEvent}
        onClaimWorldEvent={handleClaimWorldEvent}
        dashReadyAtMs={dashReadyAtMs}
        onTriggerFluxDash={handleTriggerFluxDash}
        fishingState={fishingState}
        onFishingAction={handleFishingAction}
        combatCombo={combatCombo}
        worldThreat={worldThreat}
        activeShrineTrial={activeShrineTrial}
        nearbyFrontierTarget={nearbyFrontierTarget}
        onInteractFrontierTarget={() =>
          nearbyFrontierTarget && handleInteractFrontierTarget(nearbyFrontierTarget)
        }
        isMounted={isMounted}
        hasUnlockedMount={Boolean((character.unlockedMounts?.length ?? 0) > 0 || localIsCreative)}
        onToggleMount={handleToggleMount}
        onOpenCompanions={() => setShowCompanionsModal(true)}
        isHoldingRangedWeapon={isHoldingRangedWeapon}
        rangedAmmoCount={rangedAmmoCount}
        rangedAmmoLabel={rangedAmmoLabel}
        activeTrophyAuraCount={activeTrophyAuraCount}
      />

      {/* Placed 3D FTB + RPG Machine Console + 3-Slot Augment Rack */}
      {openMachine && (() => {
        const openMachineClaim = findClaimAt(activeWorld.claims, openMachine.x, openMachine.z);
        const localIdentity = { uid: character.uid, displayName: character.characterName };
        const canAssignHere = openMachineClaim
          ? hasClaimPermission(openMachineClaim, localIdentity, 'workerStorage')
          : isMachinePlacedByPlayer(openMachine, character.uid, activeWorld.ownerId);
        const standingInOpenMachineClaim = openMachineClaim
          ? isInsideClaim12x12(openMachineClaim, playerPos.x, playerPos.z)
          : true;
        return (
          <MachineConsoleModal
            machine={openMachine}
            world={activeWorld}
            isOwner={isMachinePlacedByPlayer(openMachine, character.uid, activeWorld.ownerId)}
            grid={grid}
            dayNight={dayNight}
            character={character}
            storageInventory={activeWorld.storageInventory}
            onClose={() => setOpenMachineId(null)}
            onUpdateMachine={handleUpdateMachine}
            onFeedFuel={handleFeedFuel}
            onInstallAugment={handleInstallAugment}
            onRemoveAugment={handleRemoveAugment}
            onCollectHopper={handleCollectHopper}
            onStorageTransfer={handleStorageTransfer}
            onDepositAllOres={handleDepositAllOres}
            onDismantleMachine={handleRemoveMachine}
            onUpgradeGearRarity={handleUpgradeGearRarity}
            onSocketTinkersModifier={handleSocketTinkersModifier}
            onUnlockSpell={handleUnlockSpell}
            onApplyRunicEnchant={handleApplyRunicEnchant}
            onOpenWaystones={() => {
              setOpenMachineId(null);
              setShowWaystonesModal(true);
            }}
            onTravelDimension={(dim) => {
              setOpenMachineId(null);
              handleTravelDimension(dim);
            }}
            onAbsorbMana={handleAbsorbMana}
            machineClaim={openMachineClaim}
            standingInMachineClaim={standingInOpenMachineClaim}
            canControlInClaim={canAssignHere}
            onBarrelAction={handleBarrelAction}
            onInstallSieveMesh={handleInstallSieveMesh}
            onManualSift={handleManualSift}
            onUpgradeCobbleGen={handleUpgradeCobbleGen}
            onConfigureBonsai={handleConfigureBonsai}
            onInstallAe2Drive={handleInstallAe2Drive}
            onRemoveAe2Drive={handleRemoveAe2Drive}
            onToggleAe2Pattern={handleToggleAe2Pattern}
            onSetAe2AutoStock={handleSetAe2AutoStock}
            onQueueAe2Craft={handleQueueAe2Craft}
            onCancelAe2Job={handleCancelAe2Job}
            onSocketApiaryBee={handleSocketApiaryBee}
            onEjectApiaryBee={handleEjectApiaryBee}
            onUpgradeVoidMiner={handleUpgradeVoidMiner}
            onFeedSingularityBulk={handleFeedSingularityBulk}
            ftbRemakeSnapshot={ftbRemakeSnapshot}
            isCreative={getEffectivePlayerMode(activeWorld, character) === 'peaceful'}
            onBotaniaInfuse={handleBotaniaInfuse}
            onDraconicRitualInfuse={handleDraconicRitualInfuse}
            onOpenDraconicRitualModal={(machineId) => {
              setDraconicModalMachineId(machineId);
              setShowDraconicRitualModal(true);
            }}
            onLoadMachineItem={handleLoadRemakeMachineItem}
            onLoadDraconicReactorFuel={(machineId) => {
              const ch = characterRef.current;
              const wd = worldRef.current;
              if (!ch || !wd) return;
              const m = wd.machines.find((x) => x.id === machineId);
              if (!m) return;
              const isCreative = getEffectivePlayerMode(wd, ch) === 'peaceful';
              if (!isCreative && (ch.inventory.awakened_draconium || 0) < 1) {
                showToast('Need 1× Awakened Draconium in Backpack to load Reactor fuel.', 'error');
                return;
              }
              const curR = m.draconicReactor || createInitialDraconicReactorState();
              if (curR.fuelBlocksLoaded >= 8) return;
              if (!isCreative) {
                mutateCharacter((prev) => {
                  const inv = { ...prev.inventory };
                  inv.awakened_draconium = Math.max(0, (inv.awakened_draconium || 0) - 1);
                  if (inv.awakened_draconium === 0) delete inv.awakened_draconium;
                  return { ...prev, inventory: inv };
                });
              }
              handleUpdateMachine({
                ...m,
                draconicReactor: {
                  ...curR,
                  fuelBlocksLoaded: curR.fuelBlocksLoaded + 1,
                },
              });
              gameAudio.playPurchase();
              showToast(`Loaded Awakened Draconium (${curR.fuelBlocksLoaded + 1}/8) into Draconic Reactor!`, 'info');
            }}
            onUpgradeDraconicEnergyCore={(machineId) => {
              const ch = characterRef.current;
              const wd = worldRef.current;
              if (!ch || !wd) return;
              const m = wd.machines.find((x) => x.id === machineId);
              if (!m) return;
              const nextTierNum = Math.min(8, (m.energyCoreTier || 1) + 1);
              const nextSpec = DRACONIC_ENERGY_CORE_TIERS.find((t) => t.tier === nextTierNum);
              if (!nextSpec) return;
              const isCreative = getEffectivePlayerMode(wd, ch) === 'peaceful';
              if (!isCreative) {
                for (const c of nextSpec.upgradeCost) {
                  if ((ch.inventory[c.itemId] || 0) < c.qty) {
                    showToast(`Need ${c.qty}× ${ITEMS[c.itemId]?.name || c.itemId} to upgrade Energy Core.`, 'error');
                    return;
                  }
                }
                mutateCharacter((prev) => {
                  const inv = { ...prev.inventory };
                  for (const c of nextSpec.upgradeCost) {
                    inv[c.itemId] = Math.max(0, (inv[c.itemId] || 0) - c.qty);
                    if (inv[c.itemId] === 0) delete inv[c.itemId];
                  }
                  return { ...prev, inventory: inv };
                });
              }
              handleUpdateMachine({
                ...m,
                energyCoreTier: nextTierNum as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8,
              });
              gameAudio.playPurchase();
              showToast(`Upgraded Draconic Energy Core to Tier ${nextTierNum} (${nextSpec.capacityDisplay})!`, 'info');
            }}
            onRechargeDraconicArmor={() => {
              const ch = characterRef.current;
              if (!ch) return;
              const prof = computeDraconicArmorShieldProfile(ch.equippedSlots);
              if (prof.maxShield <= 0) {
                showToast('Equip Wyvern or Draconic Armor to charge its Energy Shield RF.', 'error');
                return;
              }
              mutateCharacter((prev) => ({
                ...prev,
                draconicArmorRf: prof.maxArmorRf,
                draconicShieldPoints: prof.maxShield,
                draconicShieldEntropy: 0,
              }));
              gameAudio.playPurchase();
              showToast(`Wirelessly recharged ${prof.tierLabel} Armor RF & Energy Shield to 100%!`, 'info');
            }}
          />
        );
      })()}

      {showDraconicRitualModal && (
        <DraconicRitualInfusionModal
          character={character}
          machines={activeWorld.machines}
          grid={grid}
          storageInventory={activeWorld.storageInventory}
          isCreative={getEffectivePlayerMode(activeWorld, character) === 'peaceful'}
          initialMachineId={draconicModalMachineId}
          playerCoords={playerPos}
          activeRituals={activeDraconicRituals}
          onStartRitual={handleDraconicRitualInfuse}
          onCancelRitual={handleCancelDraconicRitualInfusion}
          onClose={() => setShowDraconicRitualModal(false)}
        />
      )}

      {showFtbOverviewModal && (
        <FtbNetworkOverviewModal
          world={activeWorld}
          snapshot={ftbRemakeSnapshot}
          onClose={() => setShowFtbOverviewModal(false)}
          onOpenMachine={(machineId) => {
            gameAudio.playMachineOpen();
            setOpenMachineId(machineId);
          }}
          onTeleportToMachine={handleTeleportToMachine}
        />
      )}

      {showAe2WirelessModal && (
        <Ae2WirelessTerminalModal
          world={activeWorld}
          character={character}
          playerPos={playerPos}
          standingClaim={findClaimAt(activeWorld.claims, playerPos.x, playerPos.z)}
          grid={grid}
          ftbRemakeSnapshot={ftbRemakeSnapshot}
          onClose={() => setShowAe2WirelessModal(false)}
          onTransferItem={handleWirelessMeTransfer}
          onDepositAllOres={handleDepositAllToMe}
          onCraftRecipe={handleCraftRecipe}
          onToggleAe2Pattern={handleToggleAe2Pattern}
          onSetAe2AutoStock={handleSetAe2AutoStock}
          onQueueAe2Craft={handleQueueAe2Craft}
          onCancelAe2Job={handleCancelAe2Job}
          onInstallAe2Drive={handleInstallAe2Drive}
          onRemoveAe2Drive={handleRemoveAe2Drive}
          onSetAe2TownSellOrder={(itemId, qtyToSell) => {
            const cleaned = Math.max(0, Math.floor(qtyToSell));
            setActiveWorld((prev) => {
              if (!prev) return prev;
              const nextOrders: Partial<Record<ResourceItemId, number>> = {
                ...(prev.ae2TownSellOrders || {}),
              };
              if (cleaned > 0) {
                nextOrders[itemId] = cleaned;
              } else {
                delete nextOrders[itemId];
              }
              return { ...prev, ae2TownSellOrders: nextOrders };
            });
            worldDirtyRef.current = true;
            if (cleaned > 0) {
              showToast(
                `AE2 Town Auto-Sell: Queued ${cleaned}× ${ITEMS[itemId]?.name || itemId} — sells automatically to Town Market every 12s!`,
                'info'
              );
            } else {
              showToast(
                `Cleared AE2 Town Auto-Sell order for ${ITEMS[itemId]?.name || itemId}.`,
                'info'
              );
            }
          }}
          onSetAe2AutoSellKeepThreshold={(itemId, keepMinQty) => {
            setActiveWorld((prev) => {
              if (!prev) return prev;
              const nextKeep: Partial<Record<ResourceItemId, number>> = {
                ...(prev.ae2AutoSellKeepThresholds || {}),
              };
              if (typeof keepMinQty === 'number' && keepMinQty >= 0) {
                nextKeep[itemId] = Math.floor(keepMinQty);
              } else {
                delete nextKeep[itemId];
              }
              return { ...prev, ae2AutoSellKeepThresholds: nextKeep };
            });
            worldDirtyRef.current = true;
            if (typeof keepMinQty === 'number' && keepMinQty >= 0) {
              showToast(
                `AE2 Surplus Auto-Sell: Keeping ${keepMinQty}× ${ITEMS[itemId]?.name || itemId} in Vault and auto-selling surplus to Town Market!`,
                'info'
              );
            } else {
              showToast(
                `Disabled AE2 Surplus Auto-Sell reserve for ${ITEMS[itemId]?.name || itemId}.`,
                'info'
              );
            }
          }}
          onQuickClaimHere={() =>
            handleCreateClaimAt(
              Math.floor(playerPos.x),
              Math.floor(playerPos.y),
              Math.floor(playerPos.z),
              false
            )
          }
        />
      )}

      {/* Interactive 9x9 FTB Chunks & FTB Teams Map GUI */}
      {showClaimModal && (
        <ClaimManagerModal
          claims={activeWorld.claims}
          focusedClaimId={focusedClaimId}
          localUid={character.uid}
          localDisplayName={character.characterName}
          character={character}
          storageInventory={activeWorld.storageInventory}
          playerX={playerPos.x}
          playerZ={playerPos.z}
          seed={activeWorld.seed}
          onlinePlayers={remotePlayers}
          showClaimBorders={showClaimBorders}
          personalSpawn={personalSpawn}
          claimSizeX={claimSize.sizeX}
          claimSizeZ={claimSize.sizeZ}
          onChangeClaimSize={(sizeX, sizeZ) => setClaimSize({ sizeX, sizeZ })}
          onToggleClaimBorders={() => setShowClaimBorders((v) => !v)}
          onClaimHere={() =>
            handleCreateClaimAt(
              Math.floor(playerPos.x),
              Math.floor(playerPos.y),
              Math.floor(playerPos.z),
              false
            )
          }
          onExpandClaim={handleExpandClaim}
          onSyncFtbChunks={handleSyncFtbChunks}
          onSetSpawnHere={handleSetPersonalSpawnHere}
          onSetSpawnAtClaim={handleSetPersonalSpawnInClaim}
          onClearPersonalSpawn={handleClearPersonalSpawn}
          onTeleportToSpawn={() => {
            handleReturnToBaseSpawn();
            setShowClaimModal(false);
          }}
          onAddTrustedFriend={handleAddTrustedFriend}
          onUpdateTrustedFriendPermissions={handleUpdateTrustedFriendPermissions}
          onRemoveTrustedFriend={handleRemoveTrustedFriend}
          onRenameClaim={handleRenameClaim}
          onDeleteClaim={handleDeleteClaim}
          onClose={() => setShowClaimModal(false)}
        />
      )}

      {/* Character Customizer · Player Class Selection · Hired Workers & Tiered Base Guards (1.8k-5k) · Safe Town Resource Shop Kiosk & Trade Exchange */}
      {showClassWorkersModal && (() => {
        const standingTownNow = findTownAtCoord(
          activeWorld.seed,
          playerPos.x,
          playerPos.z,
          activeWorld.mapType
        );
        const isStandingInSafeTown =
          activeWorld.mapType === 'skyblock' ||
          activeWorld.mapType === 'oneblock' ||
          Boolean(standingTownNow && standingTownNow.nonPvp);
        const standingClaimNow = findClaimAt(activeWorld.claims, playerPos.x, playerPos.z);
        const localIdentityNow = { uid: character.uid, displayName: character.characterName };
        const standingClaimCanAssign = standingClaimNow
          ? hasClaimPermission(standingClaimNow, localIdentityNow, 'workerStorage')
          : false;
        const assignableMachinesHere =
          standingClaimNow && standingClaimCanAssign
            ? activeWorld.machines.filter((m) => {
                if ((m.dimensionId || 'overworld') !== 'overworld') return false;
                if (!isInsideClaim12x12(standingClaimNow, m.x, m.z)) return false;
                const nk = normalizeMachineKind(m.kind);
                return (
                  nk !== 'claim_beacon' &&
                  nk !== 'waystone' &&
                  nk !== 'nether_portal' &&
                  nk !== 'twilight_portal'
                );
              })
            : [];
        return (
          <ClassTradeWorkersModal
            initialTab={classWorkersTab}
            characterName={character.characterName}
            appearance={character.appearance}
            playerClass={normalizeToFtbJobId(character.playerClass || 'crafter')}
            secondaryClass={
              character.secondaryClass ? normalizeToFtbJobId(character.secondaryClass) : null
            }
            classLocked={false}
            activeJobs={getEffectiveActiveJobs(character)}
            jobProgress={character.jobProgress || createInitialJobProgress()}
            activeJobContracts={character.activeJobContracts || createDefaultJobContracts()}
            onToggleJob={handleToggleFtbJob}
            onClaimJobContract={handleClaimJobContract}
            onRefreshJobContracts={handleRefreshJobContracts}
            guildRankXp={character.guildRankXp ?? 0}
            townBankCoins={character.townBankCoins ?? 0}
            townCommissions={character.townCommissions || createDefaultTownCommissions()}
            activeBuffs={activeBuffs}
            onFulfillTownCommission={handleFulfillTownCommission}
            onRefreshTownCommissions={handleRefreshTownCommissions}
            onActivateTownShrine={handleActivateTownShrine}
            onTownBankDeposit={handleTownBankDeposit}
            onTownBankWithdraw={handleTownBankWithdraw}
            onClaimTownBankDividend={handleClaimTownBankDividend}
            onPublicFoundrySmelt={handlePublicFoundrySmelt}
            isCreative={getEffectivePlayerMode(activeWorld, character) === 'peaceful'}
            hiredGuards={character.hiredGuards || []}
            onHireGuard={handleHireGuard}
            onChangeGuardStance={handleChangeGuardStance}
            onToggleGuardActive={handleToggleGuardActive}
            onHealGuard={handleHealGuard}
            onDismissGuard={handleDismissGuard}
            credits={character.credits}
            playerHunger={character.hunger ?? 100}
            playerMaxHunger={character.maxHunger ?? 100}
            playerSaturation={character.saturation ?? 60}
            playerHealth={character.health}
            playerMaxHealth={character.maxHealth}
            inventory={character.inventory}
            sharedStorage={activeWorld.storageInventory}
            tradeOffers={activeWorld.tradeOffers || []}
            onlinePlayers={remotePlayers}
            localUid={character.uid}
            onUpdateCharacterCustomization={handleUpdateCharacterCustomization}
            onSelectClass={handleSelectClass}
            onEatRation={handleEatRation}
            onQuickCookRation={() => handleQuickCookMeal('cooked_ration')}
            onQuickCookMeal={handleQuickCookMeal}
            onDepositMealsToStorage={handleDepositMealsToStorage}
            standingClaim={standingClaimNow}
            standingClaimCanAssignGuards={standingClaimCanAssign}
            assignableMachinesInStandingClaim={assignableMachinesHere}
            onAssignGuardMachine={handleAssignGuardMachine}
            mapType={activeWorld.mapType}
            placedAutoCookersCount={
              activeWorld.machines.filter(
                (m) =>
                  normalizeMachineKind(m.kind) === 'auto_cooker' &&
                  isMachinePlacedByPlayer(m, character.uid, activeWorld.ownerId)
              ).length
            }
            onExecuteTraderDeal={handleExecuteTraderDeal}
            onCreateTradeOffer={handleCreateTradeOffer}
            onAcceptTradeOffer={handleAcceptTradeOffer}
            onCancelTradeOffer={handleCancelTradeOffer}
            onSellItem={handleSellItem}
            onBuyMachineWithCoins={handleBuyMachineDualCost}
            onCraftMachineWithResources={handleCraftMachineWithResources}
            inSafeTown={isStandingInSafeTown}
            safeTownName={
              activeWorld.mapType === 'skyblock'
                ? 'Skyblock Island Claim'
                : activeWorld.mapType === 'oneblock'
                  ? 'OneBlock Origin Island'
                  : standingTownNow?.name || 'Orenvale Haven (Spawn Town)'
            }
            onSanctuaryRest={handleSanctuaryRest}
            onOpenTownWorkbench={() => {
              setShowClassWorkersModal(false);
              setWorkbenchMode({ open: true, is3x3: true, initialTab: 'crafting' });
            }}
            onOpenSupplyShop={() => {
              setShowClassWorkersModal(false);
              setShopInitialTab('gadgets');
              setShowShopModal(true);
            }}
            onWarpToSafeTown={() => {
              handleReturnToTown();
            }}
            skillPoints={character.skillPoints ?? 0}
            onOpenRpgSkills={() => {
              setShowClassWorkersModal(false);
              setShowRpgModal(true);
            }}
            onClose={() => setShowClassWorkersModal(false)}
          />
        );
      })()}

      {/* FTB Server Plugins Hub: EssentialsX, Vault & AuctionHouse (/ah), McMMO & Jobs Reborn */}
      {showServerPluginsModal && (
        <ServerPluginsModal
          initialTab={serverPluginsTab}
          mapType={activeWorld.mapType}
          credits={character.credits}
          inventory={character.inventory}
          savedHomes={character.savedHomes || []}
          kitCooldowns={{
            ...(character.kitCooldowns || {}),
            ...(character.claimedKitTimestamps || {}),
          }}
          mcmmoSkills={{
            mining: character.mcmmoSkills?.mining || { level: 1, xp: 0 },
            woodcutting: character.mcmmoSkills?.woodcutting || { level: 1, xp: 0 },
            swords: character.mcmmoSkills?.swords || { level: 1, xp: 0 },
            herbalism: character.mcmmoSkills?.herbalism || { level: 1, xp: 0 },
            excavation: character.mcmmoSkills?.excavation || { level: 1, xp: 0 },
          }}
          activeMcmmoAbility={null}
          activeJobs={getEffectiveActiveJobs(character)}
          jobProgress={character.jobProgress || createInitialJobProgress()}
          activeJobContracts={character.activeJobContracts || createDefaultJobContracts()}
          maxActiveJobs={getGuildRankInfo(character.guildRankXp ?? 0).maxActiveJobs}
          onClaimJobContract={handleClaimJobContract}
          onRefreshJobContracts={handleRefreshJobContracts}
          auctionListings={activeWorld.auctionListings || []}
          onlinePlayers={remotePlayers}
          localUid={character.uid}
          onSetHome={(name) => handleSendChatOrCommand(`/sethome ${name}`)}
          onTeleportHome={(name) => {
            handleSendChatOrCommand(`/home ${name}`);
            setShowServerPluginsModal(false);
          }}
          onDeleteHome={(name) => handleSendChatOrCommand(`/delhome ${name}`)}
          onClaimKit={handleClaimKit}
          onServerWarp={(target) => {
            if (target === 'spawn') {
              handleReturnToTown();
            } else if (target === 'back') {
              handleSendChatOrCommand('/back');
            } else if (target === 'rtp') {
              handleSendChatOrCommand('/rtp');
            } else {
              handleSendChatOrCommand(`/warp ${target}`);
            }
            setShowServerPluginsModal(false);
          }}
          onToggleJob={handleToggleFtbJob}
          onActivateMcmmoAbility={(skillId: McmmoSkillId) => {
            const spec =
              MCMMO_SKILL_SPECS.find((s) => s.id === skillId) || MCMMO_SKILL_SPECS[0];
            setActiveBuffs((prev) => [
              ...prev.filter((b) => b.id !== `mcmmo_${skillId}`),
              {
                id: `mcmmo_${skillId}`,
                label: spec.activeAbilityName,
                colorHex: '#10b981',
                expiresAtMs: Date.now() + 25000,
                attackMultiplier: skillId === 'swords' ? 1.45 : 1.0,
                moveSpeedMultiplier: 1.2,
                bonusHarvestPower: skillId === 'mining' ? 2 : 0,
              },
            ]);
            gameAudio.playPurchase();
            showToast(`Activated McMMO ${spec.activeAbilityName} for 25s!`, 'info');
          }}
          onListAuctionItem={(itemId, qty, priceCoins) => {
            if ((character.inventory[itemId] || 0) < qty) {
              showToast(`Not enough ${ITEMS[itemId]?.name || itemId} in your Backpack.`, 'error');
              return;
            }
            const listing = {
              id: `ah_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
              sellerUid: character.uid,
              sellerName: character.characterName,
              itemId,
              qty,
              priceCoins,
              createdAtMs: Date.now(),
            };
            mutateCharacter((prev) => {
              const inv = { ...prev.inventory };
              inv[itemId] = Math.max(0, (inv[itemId] || 0) - qty);
              if (inv[itemId] === 0) delete inv[itemId];
              return { ...prev, inventory: inv };
            });
            setActiveWorld((prev) =>
              prev
                ? {
                    ...prev,
                    auctionListings: [listing, ...(prev.auctionListings || [])],
                  }
                : prev
            );
            worldDirtyRef.current = true;
            gameAudio.playPurchase();
            showToast(`Listed ${qty}× ${ITEMS[itemId]?.name} on /ah for ${priceCoins.toLocaleString()} Coins!`, 'info');
          }}
          onBuyAuctionListing={(listingId) => {
            const listing = (activeWorld.auctionListings || []).find((l) => l.id === listingId);
            if (!listing) return;
            if (listing.sellerUid === character.uid) {
              addItemToChar(listing.itemId, listing.qty);
              setActiveWorld((prev) =>
                prev
                  ? {
                      ...prev,
                      auctionListings: (prev.auctionListings || []).filter((l) => l.id !== listingId),
                    }
                  : prev
              );
              worldDirtyRef.current = true;
              showToast('Cancelled AuctionHouse listing and returned items to your Backpack.', 'info');
              return;
            }
            if (character.credits < listing.priceCoins) {
              showToast(`Need ${listing.priceCoins.toLocaleString()} Coins to buy this listing.`, 'error');
              return;
            }
            addItemToChar(listing.itemId, listing.qty);
            mutateCharacter((prev) => ({
              ...prev,
              credits: Math.max(0, prev.credits - listing.priceCoins),
            }));
            setActiveWorld((prev) =>
              prev
                ? {
                    ...prev,
                    auctionListings: (prev.auctionListings || []).filter((l) => l.id !== listingId),
                  }
                : prev
            );
            worldDirtyRef.current = true;
            gameAudio.playPurchase();
            showToast(`Purchased ${listing.qty}× ${ITEMS[listing.itemId]?.name} from AuctionHouse!`, 'info');
          }}
          onPayPlayer={(targetName, amount) => {
            if (character.credits < amount) {
              showToast('Insufficient Vault Coins.', 'error');
              return;
            }
            mutateCharacter((prev) => ({
              ...prev,
              credits: Math.max(0, prev.credits - amount),
            }));
            gameAudio.playPurchase();
            showToast(`Sent ${amount.toLocaleString()} Coins to ${targetName} via Vault /pay!`, 'info');
          }}
          journeyWaypoints={character.journeyWaypoints || []}
          onCreateWaypoint={(name, color) => {
            const pos = engineRef.current?.getPlayerPosition() || playerPos;
            const wp = {
              id: `wp_${Date.now().toString(36)}`,
              name,
              x: Math.round(pos.x),
              y: Math.round(pos.y),
              z: Math.round(pos.z),
              dimensionId: activeDimension,
              colorHex: color,
              enabled: true,
            };
            mutateCharacter((prev) => ({
              ...prev,
              journeyWaypoints: [...(prev.journeyWaypoints || []), wp],
            }));
            showToast(`Added JourneyMap Waypoint "${name}"!`, 'info');
          }}
          onDeleteWaypoint={(id) => {
            mutateCharacter((prev) => ({
              ...prev,
              journeyWaypoints: (prev.journeyWaypoints || []).filter((w) => w.id !== id),
            }));
          }}
          onToggleWaypointBeam={(id) => {
            mutateCharacter((prev) => ({
              ...prev,
              journeyWaypoints: (prev.journeyWaypoints || []).map((w) =>
                w.id === id ? { ...w, enabled: !w.enabled } : w
              ),
            }));
          }}
          onTeleportWaypoint={(wp) => {
            if (wp.dimensionId !== activeDimension) {
              handleTravelDimension(wp.dimensionId);
            }
            engineRef.current?.teleportTo(wp.x, wp.y + 1, wp.z);
            showToast(`Warped to Waypoint "${wp.name}"!`, 'info');
          }}
          deathGravestone={character.deathGravestone ?? null}
          onRecoverGravestone={() => {
            const ch = characterRef.current;
            if (!ch?.deathGravestone) return;
            const grave = ch.deathGravestone;
            mutateCharacter((prev) => {
              const nextInv = { ...prev.inventory };
              for (const [k, q] of Object.entries(grave.items || {})) {
                if (q) nextInv[k as ResourceItemId] = (nextInv[k as ResourceItemId] || 0) + q;
              }
              return { ...prev, inventory: nextInv, deathGravestone: null };
            });
            gameAudio.playPurchase();
            showToast('Recovered all items from your Death Gravestone!', 'info');
          }}
          treeCapitatorEnabled={character.treeCapitatorEnabled ?? true}
          onToggleTreeCapitator={() => {
            mutateCharacter((prev) => ({
              ...prev,
              treeCapitatorEnabled: !(prev.treeCapitatorEnabled ?? true),
            }));
          }}
          veinMineEnabled={character.veinMineEnabled ?? true}
          onToggleVeinMine={() => {
            mutateCharacter((prev) => ({
              ...prev,
              veinMineEnabled: !(prev.veinMineEnabled ?? true),
            }));
          }}
          onOpenPortableWorkbench={() =>
            setWorkbenchMode({ open: true, is3x3: true, initialTab: 'crafting' })
          }
          onOpenPrivateTownVault={() => setShowPrivateTownVaultModal(true)}
          isWorldOwner={isPlayerWorldOwner(activeWorld, character)}
          worldName={activeWorld.name}
          worldSeed={activeWorld.seed}
          worldMode={getEffectivePlayerMode(activeWorld, character)}
          opModeEnabled={opModeEnabled}
          weatherOverride={activeWorld.weatherOverride ?? null}
          flyAllAllowed={activeWorld.flyAllAllowed ?? null}
          adminUids={activeWorld.adminUids || []}
          playerGameModes={activeWorld.playerGameModes || {}}
          flyPlayerOverrides={activeWorld.flyPlayerOverrides || {}}
          activeDimension={activeDimension}
          playerPos={playerPos}
          playerLevel={character.level}
          helperAlive={character.personalHelper?.alive ?? true}
          onToggleOpMode={handleToggleOpMode}
          onSetWorldMode={handleUpdateWorldMode}
          onSetTime={handleAdminSetTime}
          onSetWeather={handleAdminSetWeather}
          onExecuteOpCommand={(cmd) => {
            if (!isPlayerWorldOwner(activeWorld, character)) return;
            handleSendChatOrCommand(cmd);
          }}
          onGiveOpItem={(itemId, qty) => {
            if (!isPlayerWorldOwner(activeWorld, character)) return;
            handleSendChatOrCommand(`/give ${itemId} ${qty}`);
          }}
          onGrantXpLevels={(levels) => {
            if (!isPlayerWorldOwner(activeWorld, character)) return;
            const safeLevels = Math.max(1, Math.min(100, Math.floor(levels)));
            mutateCharacter((prev) => ({ ...prev, level: prev.level + safeLevels }));
            gameAudio.playPurchase();
            showToast(`Granted +${safeLevels} XP Levels!`, 'info');
          }}
          onReviveHelper={() => {
            if (!isPlayerWorldOwner(activeWorld, character)) return;
            mutateCharacter((prev) => {
              if (!prev.personalHelper) return prev;
              const stats = computeHelperStats(prev.personalHelper);
              return {
                ...prev,
                personalHelper: {
                  ...prev.personalHelper,
                  alive: true,
                  hp: stats.maxHp,
                  maxHp: stats.maxHp,
                  respawnAtMs: null,
                },
              };
            });
            gameAudio.playPurchase();
            showToast('Your Personal Helper has been fully healed & revived at your side!', 'info');
          }}
          onSetWorldAdmin={handleSetWorldAdmin}
          onSetPlayerGameMode={handleSetPlayerGameMode}
          onSetWorldFly={handleSetWorldFly}
          onTravelDimension={(dim) => {
            if (!isPlayerWorldOwner(activeWorld, character)) return;
            handleTravelDimension(dim);
            setShowServerPluginsModal(false);
          }}
          onTriggerWorldEvent={(kind) => {
            if (!isPlayerWorldOwner(activeWorld, character)) return;
            handleTriggerWorldEvent(kind);
          }}
          onClose={() => setShowServerPluginsModal(false)}
        />
      )}

      {/* Wireless AE2 ME Crafting Grid, Unified Placed Machines Tab (M), Town Shop Machine Market & Direwolf20 Gadgets */}
      {showShopModal && (() => {
        const shopTownNow =
          activeDimension === 'overworld'
            ? findTownAtCoord(activeWorld.seed, playerPos.x, playerPos.z, activeWorld.mapType)
            : null;
        const isInTownForShop =
          activeWorld.mapType === 'skyblock' ||
          activeWorld.mapType === 'oneblock' ||
          Boolean(shopTownNow && shopTownNow.nonPvp);
        return (
        <ShopModal
          character={character}
          world={activeWorld}
          grid={grid}
          dayNight={dayNight}
          worldMode={getEffectivePlayerMode(activeWorld, character)}
          storageInventory={activeWorld.storageInventory}
          initialTab={shopInitialTab}
          inSafeTown={isInTownForShop}
          safeTownName={
            activeWorld.mapType === 'skyblock'
              ? 'Skyblock Island Hub'
              : activeWorld.mapType === 'oneblock'
                ? 'OneBlock Island Hub'
                : shopTownNow?.name || 'Orenvale Haven (Spawn Town)'
          }
          onWarpToSafeTown={() => {
            handleReturnToTown();
          }}
          onOpenGuards={() => {
            setShowShopModal(false);
            setClassWorkersTab('guards');
            setShowClassWorkersModal(true);
          }}
          onOpenJei={() => {
            setShowShopModal(false);
            setFtbBookMode('jei');
          }}
          onClose={() => setShowShopModal(false)}
          onSellItem={handleSellItem}
          onBuyItem={handleBuyItem}
          onBuyMachineDualCost={handleBuyMachineDualCost}
          onCraftMachineWithResources={handleCraftMachineWithResources}
          onBuyPickaxe={handleBuyPickaxe}
          onCraftPickaxe={handleCraftPickaxe}
          onCraftRecipe={handleCraftRecipe}
          onCraftTableRecipe={(recipe: CraftingTableRecipe) => {
            if (recipe.outputId === 'auto_cooker') {
              const placedCookers = activeWorld.machines.filter(
                (m) =>
                  normalizeMachineKind(m.kind) === 'auto_cooker' &&
                  isMachinePlacedByPlayer(m, character.uid, activeWorld.ownerId)
              ).length;
              const inBag = character.inventory.auto_cooker || 0;
              if (placedCookers + inBag + recipe.outputQty > MAX_AUTO_COOKERS_PER_PLAYER) {
                showToast(
                  `Auto-Cooker Limit (${placedCookers} placed, ${inBag} in bag): Maximum of ${MAX_AUTO_COOKERS_PER_PLAYER} Foundry Auto-Cookers allowed.`,
                  'error'
                );
                return;
              }
            }
            const isCreative = getEffectivePlayerMode(activeWorld, character) === 'peaceful';
            const reqInputs: Partial<Record<ResourceItemId, number>> = {};
            for (const cell of recipe.pattern) {
              if (cell) reqInputs[cell] = (reqInputs[cell] || 0) + 1;
            }
            const nextStorage = { ...activeWorld.storageInventory };
            let storageChanged = false;
            const bagDeductions: Partial<Record<ResourceItemId, number>> = {};

            if (!isCreative) {
              for (const [reqId, reqQty] of Object.entries(reqInputs)) {
                const id = reqId as ResourceItemId;
                const needed = reqQty || 0;
                const haveBag = character.inventory[id] || 0;
                const haveVault = activeWorld.storageInventory[id] || 0;
                if (haveBag + haveVault < needed) {
                  showToast(`Need ${needed}× ${ITEMS[id]?.name || id}.`, 'error');
                  return;
                }
                const fromBag = Math.min(needed, haveBag);
                if (fromBag > 0) {
                  bagDeductions[id] = fromBag;
                }
                const fromVault = needed - fromBag;
                if (fromVault > 0) {
                  nextStorage[id] = Math.max(0, (nextStorage[id] || 0) - fromVault);
                  if (nextStorage[id] === 0) delete nextStorage[id];
                  storageChanged = true;
                }
              }
            }
            gameAudio.playPurchase();
            mutateCharacter((prev) => {
              const nextInv = { ...prev.inventory };
              if (!isCreative) {
                for (const [reqId, amt] of Object.entries(bagDeductions)) {
                  const id = reqId as ResourceItemId;
                  nextInv[id] = Math.max(0, (nextInv[id] || 0) - (amt || 0));
                  if (nextInv[id] === 0) delete nextInv[id];
                }
              }
              nextInv[recipe.outputId] = (nextInv[recipe.outputId] || 0) + recipe.outputQty;
              const nextHotbar = [...prev.hotbar];
              if (!nextHotbar.includes(recipe.outputId)) {
                const emptyIdx = nextHotbar.findIndex((s) => s === null);
                if (emptyIdx !== -1) nextHotbar[emptyIdx] = recipe.outputId;
              }
              return { ...prev, inventory: nextInv, hotbar: nextHotbar };
            });
            if (storageChanged) {
              setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
              worldDirtyRef.current = true;
              if (isMultiplayerRef.current) {
                mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
              }
            }
            awardFtbJobAction('crafter', 1, 20);
            showToast(
              `Crafted ${recipe.outputQty}× ${ITEMS[recipe.outputId]?.name || recipe.outputId} (+20 Guild XP)!`,
              'info'
            );
          }}
          onWirelessMeTransfer={handleWirelessMeTransfer}
          onDepositAllToMe={handleDepositAllToMe}
          onSetMiningGadgetMode={(mode) => {
            const canUse3x3 =
              getEffectivePlayerMode(activeWorld, character) === 'peaceful' ||
              getPickaxeMeta(character.pickaxeTier).supports3x3Bore;
            if (mode === 'bore_3x3' && !canUse3x3) {
              gameAudio.playClaimLocked();
              showToast(
                'Craft or equip Mining Gadget MK-III (Tier 4) to unlock the 3×3 Tunnel Bore Laser!',
                'error'
              );
              return;
            }
            mutateCharacter((prev) => ({ ...prev, miningGadgetMode: mode }));
          }}
          onSetBuildingGadgetMode={(mode) =>
            mutateCharacter((prev) => ({ ...prev, buildingGadgetMode: mode }))
          }
          onUpdateMachine={handleUpdateMachine}
          onFeedFuel={handleFeedFuel}
          onInstallAugment={handleInstallAugment}
          onRemoveAugment={handleRemoveAugment}
          onCollectHopper={handleCollectHopper}
          onDismantleMachine={handleRemoveMachine}
          onTeleportToMachine={(m) => {
            handleTeleportToMachine(m);
            setShowShopModal(false);
          }}
          onOpenMachineConsole={(machineId) => {
            setShowShopModal(false);
            gameAudio.playMachineOpen();
            setOpenMachineId(machineId);
          }}
          onBatchFuelMyMachines={handleBatchFuelMyMachines}
          onBatchCollectMyHoppers={handleBatchCollectMyHoppers}
          onBatchToggleMyMachines={handleBatchToggleMyMachines}
          onClaimQuestReward={handleClaimQuestReward}
        />
        );
      })()}

      {/* Unified Game Hub Modal (Hotkey: O) */}
      {showGameHubModal && (
        <GameHubModal
          character={character}
          world={activeWorld}
          grid={grid}
          myPlacedMachinesCount={
            activeWorld.machines.filter((m) =>
              isMachinePlacedByPlayer(m, character.uid, activeWorld.ownerId)
            ).length
          }
          totalMeItems={Object.values(activeWorld.storageInventory || {}).reduce(
            (sum, q) => sum + (q || 0),
            0
          )}
          isMultiplayer={isMultiplayerSession}
          remotePlayersCount={remotePlayers.length}
          onOpenRpgSkills={() =>
            setWorkbenchMode({ open: true, is3x3: true, initialTab: 'enchant' })
          }
          onOpenEnchanting={() =>
            setWorkbenchMode({ open: true, is3x3: true, initialTab: 'enchant' })
          }
          onOpenInventory={() =>
            setWorkbenchMode({ open: true, is3x3: true, initialTab: 'crafting' })
          }
          onOpenShop={(tab = 'me_terminal') => {
            setShopInitialTab(tab);
            setShowShopModal(true);
          }}
          onOpenClassWorkersTrade={(tab = 'guards') => {
            setClassWorkersTab(tab);
            setShowClassWorkersModal(true);
          }}
          onOpenFtbQuests={() => setFtbBookMode('quests')}
          onOpenJeiExplorer={() => setFtbBookMode('jei')}
          onOpenClaims={() => setShowClaimModal(true)}
          onOpenWaystones={() => {
            if (activeWorld.mapType === 'skyblock' || activeWorld.mapType === 'oneblock') return;
            setShowWaystonesModal(true);
          }}
          onOpenMultiplayer={() => setShowMultiplayerModal(true)}
          activeDraconicRitualsCount={activeDraconicRituals.length}
          onOpenDraconicRituals={() => {
            setDraconicModalMachineId(null);
            setShowDraconicRitualModal(true);
          }}
          onOpenPersonalHelper={() => setShowPersonalHelperModal(true)}
          onOpenStarterTownShop={() => setShowStarterTownShopModal(true)}
          onOpenPrivateTownVault={() => setShowPrivateTownVaultModal(true)}
          onOpenServerPlugins={() => {
            setServerPluginsTab('essentials');
            setShowServerPluginsModal(true);
          }}
          isWorldOwner={isPlayerWorldOwner(activeWorld, character)}
          onOpenOwnerOpTab={() => {
            if (!isPlayerWorldOwner(activeWorld, character)) return;
            setServerPluginsTab('owner_op');
            setShowServerPluginsModal(true);
          }}
          onClose={() => setShowGameHubModal(false)}
        />
      )}

      {/* Starter Town Scoped Coin Shop (Basic Resources & Starter Tools ONLY) */}
      {showStarterTownShopModal && (
        <StarterTownShopModal
          credits={character.credits}
          inventory={character.inventory}
          onBuyItem={(itemId, qty, totalCost) => {
            if (character.credits < totalCost) {
              showToast(`Need ${totalCost.toLocaleString()} Coins.`, 'error');
              return;
            }
            mutateCharacter((prev) => {
              const nextInv = { ...prev.inventory };
              nextInv[itemId] = (nextInv[itemId] || 0) + qty;
              return {
                ...prev,
                credits: Math.max(0, prev.credits - totalCost),
                inventory: nextInv,
              };
            });
            gameAudio.playPurchase();
            showToast(`Bought ${qty}× ${ITEMS[itemId]?.name || itemId} for ${totalCost} Coins!`, 'info');
          }}
          onSellItem={(itemId, qty, totalEarned) => {
            const have = character.inventory[itemId] || 0;
            const sellQty = Math.min(have, qty);
            if (sellQty <= 0 || totalEarned <= 0) return;
            const unitRate = STARTER_TOWN_SELL_RATES.find((r) => r.itemId === itemId)?.unitPrice || 0;
            const earned = unitRate > 0 ? sellQty * unitRate : totalEarned;
            mutateCharacter((prev) => {
              const nextInv = { ...prev.inventory };
              nextInv[itemId] = Math.max(0, (nextInv[itemId] || 0) - sellQty);
              if (nextInv[itemId] === 0) delete nextInv[itemId];
              return {
                ...prev,
                credits: prev.credits + earned,
                inventory: nextInv,
              };
            });
            gameAudio.playPurchase();
            showToast(`Sold ${sellQty}× ${ITEMS[itemId]?.name || itemId} for +${earned} Coins!`, 'info');
          }}
          onClose={() => setShowStarterTownShopModal(false)}
        />
      )}

      {/* Private Per-Player Town Vault Chest (Strictly UID-Private, Never Shared in Multiplayer) */}
      {showPrivateTownVaultModal && (
        <PrivateTownVaultModal
          ownerName={character.characterName}
          playerInventory={character.inventory}
          vaultInventory={character.personalVaultInventory || {}}
          onDeposit={(itemId, qty) => {
            const have = character.inventory[itemId] || 0;
            const moveQty = Math.min(have, qty);
            if (moveQty <= 0) return;
            mutateCharacter((prev) => {
              const nextBag = { ...prev.inventory };
              nextBag[itemId] = Math.max(0, (nextBag[itemId] || 0) - moveQty);
              if (nextBag[itemId] === 0) delete nextBag[itemId];
              const nextVault = { ...(prev.personalVaultInventory || {}) };
              nextVault[itemId] = (nextVault[itemId] || 0) + moveQty;
              return { ...prev, inventory: nextBag, personalVaultInventory: nextVault };
            });
            gameAudio.playBlockPlace();
          }}
          onWithdraw={(itemId, qty) => {
            const have = character.personalVaultInventory?.[itemId] || 0;
            const moveQty = Math.min(have, qty);
            if (moveQty <= 0) return;
            mutateCharacter((prev) => {
              const nextVault = { ...(prev.personalVaultInventory || {}) };
              nextVault[itemId] = Math.max(0, (nextVault[itemId] || 0) - moveQty);
              if (nextVault[itemId] === 0) delete nextVault[itemId];
              const nextBag = { ...prev.inventory };
              nextBag[itemId] = (nextBag[itemId] || 0) + moveQty;
              return { ...prev, inventory: nextBag, personalVaultInventory: nextVault };
            });
            gameAudio.playBlockPlace();
          }}
          onClose={() => setShowPrivateTownVaultModal(false)}
        />
      )}

      {/* Personal Survival Helper Modal (Strictly 1 Per Joining Player) */}
      {showPersonalHelperModal && (
        <PersonalHelperModal
          helper={
            character.personalHelper ||
            createDefaultPersonalHelper(character.uid, character.characterName)
          }
          inventory={character.inventory}
          nowMs={Date.now()}
          onSelectTask={(taskId, category) => {
            mutateCharacter((prev) => {
              const cur =
                prev.personalHelper ||
                createDefaultPersonalHelper(prev.uid, prev.characterName);
              return {
                ...prev,
                personalHelper: {
                  ...cur,
                  ownerUid: prev.uid,
                  taskId,
                  category,
                  gatherProgressSec: 0,
                  lastActionLabel: `Assigned to ${HELPER_TASK_MAP[taskId]?.label || taskId}`,
                },
              };
            });
            showToast(`Helper assigned to ${HELPER_TASK_MAP[taskId]?.label || taskId}!`, 'info');
          }}
          onSetStance={(stance) => {
            mutateCharacter((prev) => {
              const cur =
                prev.personalHelper ||
                createDefaultPersonalHelper(prev.uid, prev.characterName);
              return {
                ...prev,
                personalHelper: {
                  ...cur,
                  ownerUid: prev.uid,
                  stance,
                },
              };
            });
          }}
          onSetDelivery={(delivery) => {
            mutateCharacter((prev) => {
              const cur =
                prev.personalHelper ||
                createDefaultPersonalHelper(prev.uid, prev.characterName);
              return {
                ...prev,
                personalHelper: {
                  ...cur,
                  ownerUid: prev.uid,
                  delivery,
                },
              };
            });
          }}
          onEquipGear={(slot, itemId) => {
            const curHelper =
              character.personalHelper ||
              createDefaultPersonalHelper(character.uid, character.characterName);
            const prevEquipped =
              slot === 'armor'
                ? curHelper.equippedArmor
                : slot === 'weapon'
                  ? curHelper.equippedWeapon
                  : curHelper.equippedTool;
            if (prevEquipped === itemId) return;

            const isCreative = getEffectivePlayerMode(activeWorld, character) === 'peaceful';
            if (itemId !== null) {
              const catalog =
                slot === 'armor'
                  ? HELPER_ARMOR_CATALOG
                  : slot === 'weapon'
                    ? HELPER_WEAPON_CATALOG
                    : HELPER_TOOL_CATALOG;
              const spec = catalog[itemId];
              if (!spec) return;
              const ownedInBag = (character.inventory[itemId] || 0) > 0;
              if (!ownedInBag && !isCreative) {
                showToast(
                  `You need 1× ${ITEMS[itemId]?.name || itemId} in your Backpack to equip it on your Helper.`,
                  'error'
                );
                return;
              }
            }

            mutateCharacter((prev) => {
              const nextInv = { ...prev.inventory };
              const baseHelper =
                prev.personalHelper ||
                createDefaultPersonalHelper(prev.uid, prev.characterName);
              const oldItem =
                slot === 'armor'
                  ? baseHelper.equippedArmor
                  : slot === 'weapon'
                    ? baseHelper.equippedWeapon
                    : baseHelper.equippedTool;

              if (oldItem && !isCreative) {
                nextInv[oldItem] = (nextInv[oldItem] || 0) + 1;
              }
              if (itemId && !isCreative) {
                nextInv[itemId] = Math.max(0, (nextInv[itemId] || 0) - 1);
                if (nextInv[itemId] === 0) delete nextInv[itemId];
              }

              const nextHelper = {
                ...baseHelper,
                ownerUid: prev.uid,
                ...(slot === 'armor'
                  ? { equippedArmor: itemId }
                  : slot === 'weapon'
                    ? { equippedWeapon: itemId }
                    : { equippedTool: itemId }),
              };
              const newStats = computeHelperStats(nextHelper);
              nextHelper.maxHp = newStats.maxHp;
              if (nextHelper.alive) {
                nextHelper.hp = Math.min(newStats.maxHp, Math.max(nextHelper.hp, newStats.maxHp));
              }
              return {
                ...prev,
                inventory: nextInv,
                personalHelper: nextHelper,
              };
            });
            gameAudio.playPurchase();
            showToast(
              itemId
                ? `Equipped ${ITEMS[itemId]?.name || itemId} on your Survival Helper!`
                : `Unequipped Helper ${slot} back to your Backpack.`,
              'info'
            );
          }}
          onSummonToPlayer={() => {
            const pos = engineRef.current?.getPlayerPosition() || playerPos;
            mutateCharacter((prev) => {
              const cur =
                prev.personalHelper ||
                createDefaultPersonalHelper(prev.uid, prev.characterName, pos.x, pos.y, pos.z);
              return {
                ...prev,
                personalHelper: {
                  ...cur,
                  x: pos.x + 1.8,
                  y: pos.y,
                  z: pos.z + 1.2,
                },
              };
            });
            showToast('Called your Survival Helper to your side!', 'info');
          }}
          onClose={() => setShowPersonalHelperModal(false)}
        />
      )}

      {/* Worlds & Co-op Terminal Overlay (opened from inside the 3D Portal Lobby) */}
      {showWorldHubModal && firebaseUser && character && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0b1019]/95">
          <AuthHub
            authLoading={authLoading}
            isSignedIn={Boolean(firebaseUser && character)}
            userEmail={firebaseUser?.email || null}
            authError={authError}
            character={character}
            myWorlds={myWorlds}
            worldsLoading={worldsLoading}
            cloudQuotaPaused={cloudQuotaPaused}
            initialInviteCode={initialInviteCode}
            onSignInGoogle={handleSignInGoogle}
            onSignOut={handleSignOut}
            onSaveCharacter={handleSaveCharacterFromHub}
            onCreateWorld={handleCreateWorld}
            onDeleteWorld={handleDeleteWorld}
            onUpdateWorldAccess={handleUpdateWorldAccess}
            onLaunchWorld={(w, host) => handleLaunchWorld(w, host, false)}
            onJoinByCode={handleJoinByCode}
            onExportLocalBackup={handleExportLocalBackup}
            onImportLocalBackup={handleImportLocalBackup}
            onRetryCloudSync={handleRetryCloudSync}
            onReturnTo3DLobby={() => setShowWorldHubModal(false)}
          />
        </div>
      )}

      {/* RPG Hero Sheet, 3-Branch Skill Tree, Spell Loadout, Elixirs & Loot Bags Modal (K · Enabled on all maps) */}
      {showRpgModal && (
        <RpgCharacterModal
          character={character}
          storageInventory={activeWorld.storageInventory}
          activeBuffs={activeBuffs}
          onAllocateSkill={handleAllocateSkill}
          onRespecSkills={handleRespecSkills}
          onEquipSpellSlot={handleEquipSpellSlot}
          onDrinkElixir={handleDrinkElixir}
          onUseXpTome={handleUseXpTome}
          onOpenLootBag={handleOpenLootBag}
          onOpenGameHub={() => {
            setShowRpgModal(false);
            setShowGameHubModal(true);
          }}
          onOpenGuards={() => {
            setShowRpgModal(false);
            setClassWorkersTab('guards');
            setShowClassWorkersModal(true);
          }}
          onClose={() => setShowRpgModal(false)}
        />
      )}

      {/* 6-Chapter FTB Quests Book (Q) & Live JEI Recipe/Drop Explorer (J) */}
      {ftbBookMode && (
        <FtbQuestsJeiModal
          initialMode={ftbBookMode}
          character={character}
          world={activeWorld}
          pinnedQuestId={pinnedQuestId}
          onPinQuest={(id) => setPinnedQuestId(id)}
          onClaimQuest={handleClaimQuestReward}
          onCraftRecipe={handleCraftRecipe}
          onOpenShop={() => {
            setFtbBookMode(null);
            setShopInitialTab('machines_augments');
            setShowShopModal(true);
          }}
          onEmergencySkyblockRecovery={handleEmergencySkyblockRecovery}
          onClose={() => setFtbBookMode(null)}
        />
      )}

      {/* Subtle Skyblock Floating Satellite Islands Directional Telemetry Strip */}
      {activeWorld.mapType === 'skyblock' &&
        !openMachine &&
        !ftbBookMode &&
        !showClaimModal &&
        !showShopModal &&
        !showRpgModal && (() => {
          const ownClaim =
            activeWorld.claims.find((c) => isClaimOwner(c, character)) ||
            activeWorld.claims[0] ||
            null;
          if (!ownClaim) return null;
          const sats = getSkyblockSatelliteWorldCoords(
            ownClaim.minX + (ownClaim.sizeX || 24) / 2,
            ownClaim.minZ + (ownClaim.sizeZ || 24) / 2
          );
          return (
            <div className="pointer-events-none fixed top-14 left-1/2 -translate-x-1/2 z-20 hidden md:flex items-center gap-2 bg-[#0d1117]/90 border border-[#2b3340] px-3 py-1 text-[11px] font-mono tabular-nums text-[#cbd5e1]">
              {sats.map((s, idx) => {
                const dist = Math.round(
                  Math.hypot(playerPos.x - s.x, playerPos.z - s.z)
                );
                const spec = SKYBLOCK_SATELLITE_ISLANDS.find((x) => x.kind === s.kind);
                return (
                  <React.Fragment key={s.kind}>
                    {idx > 0 && <span className="text-[#475569]">·</span>}
                    <span>
                      <strong style={{ color: spec?.colorHex || s.colorHex || '#38bdf8' }}>
                        {s.directionLabel}
                      </strong>{' '}
                      {spec?.name || s.name}{' '}
                      <span className="text-[#94a3b8]">{dist}m</span>
                    </span>
                  </React.Fragment>
                );
              })}
            </div>
          );
        })()}

      {/* Waystones Fast-Travel Network, Biomes, Far-Apart Villages & World Boss Arena Atlas (B) */}
      {showWaystonesModal &&
        activeWorld.mapType !== 'skyblock' &&
        activeWorld.mapType !== 'oneblock' && (
        <WaystonesDimensionModal
          seed={activeWorld.seed}
          playerPos={{ x: playerPos.x, z: playerPos.z }}
          activeDimension={activeDimension}
          waystones={activeWorld.waystones || []}
          machines={activeWorld.machines}
          defeatedBossIds={character.defeatedBossIds || []}
          inventory={character.inventory}
          storageInventory={activeWorld.storageInventory}
          onWarpToWaystone={handleWarpToWaystone}
          onTravelDimension={handleTravelDimension}
          onWarpToBossArena={handleWarpToBossArena}
          onClose={() => setShowWaystonesModal(false)}
        />
      )}

      {/* Unified Inventory + 2x2 / 3x3 Crafting Table + Anvil/Enchanting + Dank Pack + JEI Sidebar */}
      {workbenchMode.open && (
        <UnifiedWorkbenchModal
          character={character}
          storageInventory={activeWorld.storageInventory}
          machines={activeWorld.machines}
          isCreative={getEffectivePlayerMode(activeWorld, character) === 'peaceful'}
          isWorldOwner={isPlayerWorldOwner(activeWorld, character)}
          isOpGranted={isPlayerOp(activeWorld, character)}
          isOpMode={opModeEnabled}
          weatherOverride={activeWorld.weatherOverride ?? null}
          is3x3Table={workbenchMode.is3x3}
          initialTab={workbenchMode.initialTab}
          gridStoredFe={grid.totalStoredEnergy}
          onClose={() => setWorkbenchMode((prev) => ({ ...prev, open: false }))}
          onCraftFromGrid={(recipe: CraftingTableRecipe, times: number) => {
            const count = Math.max(1, Math.floor(times));
            if (recipe.outputId === 'auto_cooker') {
              const placedCookers = activeWorld.machines.filter(
                (m) =>
                  normalizeMachineKind(m.kind) === 'auto_cooker' &&
                  isMachinePlacedByPlayer(m, character.uid, activeWorld.ownerId)
              ).length;
              const inBag = character.inventory.auto_cooker || 0;
              if (placedCookers + inBag + recipe.outputQty * count > MAX_AUTO_COOKERS_PER_PLAYER) {
                showToast(
                  `Auto-Cooker Limit (${placedCookers} placed, ${inBag} in bag): Maximum of ${MAX_AUTO_COOKERS_PER_PLAYER} Foundry Auto-Cookers allowed.`,
                  'error'
                );
                return;
              }
            }
            const isCreative =
              getEffectivePlayerMode(activeWorld, character) === 'peaceful' ||
              (isPlayerOp(activeWorld, character) && opModeEnabled);
            const reqInputs: Partial<Record<ResourceItemId, number>> = {};
            for (const cell of recipe.pattern) {
              if (cell) reqInputs[cell] = (reqInputs[cell] || 0) + 1;
            }
            const nextStorage = { ...activeWorld.storageInventory };
            let storageChanged = false;
            const bagDeductions: Partial<Record<ResourceItemId, number>> = {};

            if (!isCreative) {
              for (const [reqId, reqQty] of Object.entries(reqInputs)) {
                const id = reqId as ResourceItemId;
                const needed = (reqQty || 0) * count;
                const haveBag = character.inventory[id] || 0;
                const haveVault = activeWorld.storageInventory[id] || 0;
                if (haveBag + haveVault < needed) {
                  showToast(
                    `Need ${needed}× ${ITEMS[id]?.name || id}.`,
                    'error'
                  );
                  return;
                }
                const fromBag = Math.min(needed, haveBag);
                if (fromBag > 0) {
                  bagDeductions[id] = fromBag;
                }
                const fromVault = needed - fromBag;
                if (fromVault > 0) {
                  nextStorage[id] = Math.max(0, (nextStorage[id] || 0) - fromVault);
                  if (nextStorage[id] === 0) delete nextStorage[id];
                  storageChanged = true;
                }
              }
            }
            gameAudio.playPurchase();
            mutateCharacter((prev) => {
              const nextInv = { ...prev.inventory };
              if (!isCreative) {
                for (const [reqId, amt] of Object.entries(bagDeductions)) {
                  const id = reqId as ResourceItemId;
                  nextInv[id] = Math.max(0, (nextInv[id] || 0) - (amt || 0));
                  if (nextInv[id] === 0) delete nextInv[id];
                }
              }
              const outQty = recipe.outputQty * count;
              nextInv[recipe.outputId] = (nextInv[recipe.outputId] || 0) + outQty;
              const nextHotbar = [...prev.hotbar];
              if (!nextHotbar.includes(recipe.outputId)) {
                const emptyIdx = nextHotbar.findIndex((s) => s === null);
                if (emptyIdx !== -1) nextHotbar[emptyIdx] = recipe.outputId;
              }
              return { ...prev, inventory: nextInv, hotbar: nextHotbar };
            });
            if (storageChanged) {
              setActiveWorld((prev) => (prev ? { ...prev, storageInventory: nextStorage } : prev));
              worldDirtyRef.current = true;
              if (isMultiplayerRef.current) {
                mpClientRef.current?.send({ type: 'storage:sync', storageInventory: nextStorage });
              }
            }
            const is3x3ComponentOrMachine =
              recipe.outputId === 'machine_frame' ||
              recipe.outputId === 'copper_coil' ||
              recipe.outputId === 'gear_assembly' ||
              recipe.outputId === 'tool_rod' ||
              MACHINE_KINDS.has(recipe.outputId as MachineKind);
            awardFtbJobAction(
              'crafter',
              count,
              (is3x3ComponentOrMachine ? 20 : 10) * count
            );
            showToast(
              `Crafted ${recipe.outputQty * count}× ${ITEMS[recipe.outputId]?.name || recipe.outputId} (+${(is3x3ComponentOrMachine ? 20 : 10) * count} Guild XP)!`,
              'info'
            );
          }}
          onAssignHotbar={(slotIdx, itemId) =>
            mutateCharacter((prev) => {
              const hotbar = [...prev.hotbar];
              hotbar[slotIdx] = itemId;
              return { ...prev, hotbar };
            })
          }
          onClearHotbar={() => {
            mutateCharacter((prev) => ({
              ...prev,
              hotbar: [null, null, null, null, null, null, null, null, null],
            }));
            showToast('Hotbar cleared (items remain safely in your backpack).', 'info');
          }}
          onEatFood={handleEatFood}
          onEquipGearSlot={(slot: EquipmentSlotKey, itemId: ResourceItemId | null) => {
            const slotLabels: Record<EquipmentSlotKey, string> = {
              helmet: 'Helmet',
              chestplate: 'Chestplate',
              leggings: 'Leggings',
              boots: 'Boots',
              weapon: 'Weapon',
              offhand: 'Offhand',
              ring1: 'Ring 1',
              ring2: 'Ring 2',
            };
            const isCreativeMode = getEffectivePlayerMode(activeWorld, character) === 'peaceful';
            const normalizedCur = getEquippedSlots(character);
            if (itemId !== null) {
              if (!itemFitsSlot(itemId, slot)) {
                showToast(`That item cannot be equipped in the ${slotLabels[slot]} slot.`, 'error');
                return;
              }
              if (normalizedCur[slot] === itemId) return;
              if (!isCreativeMode && (character.inventory[itemId] || 0) <= 0) {
                showToast(`You need ${ITEMS[itemId]?.name || itemId} in your backpack first.`, 'error');
                return;
              }
            } else if (!normalizedCur[slot]) {
              return;
            }

            const prevEquipped = normalizedCur[slot] || null;
            gameAudio.playPurchase();
            mutateCharacter((prev) => {
              const nextInv = { ...prev.inventory };
              const nextHotbar = [...prev.hotbar];
              const nextSlots = { ...getEquippedSlots(prev), armor: null };
              const prevItem = nextSlots[slot] || null;

              if (itemId) {
                if ((nextInv[itemId] || 0) > 0) {
                  const remaining = (nextInv[itemId] || 0) - 1;
                  if (remaining <= 0) {
                    delete nextInv[itemId];
                    for (let i = 0; i < nextHotbar.length; i++) {
                      if (nextHotbar[i] === itemId) nextHotbar[i] = null;
                    }
                  } else {
                    nextInv[itemId] = remaining;
                  }
                }
                if (prevItem) {
                  nextInv[prevItem] = (nextInv[prevItem] || 0) + 1;
                }
                nextSlots[slot] = itemId;
              } else {
                if (prevItem) {
                  nextInv[prevItem] = (nextInv[prevItem] || 0) + 1;
                }
                nextSlots[slot] = null;
              }

              return {
                ...prev,
                inventory: nextInv,
                hotbar: nextHotbar,
                equippedSlots: nextSlots,
              };
            });

            if (itemId) {
              showToast(
                `Equipped ${ITEMS[itemId]?.shortName || itemId} in ${slotLabels[slot]} slot (freed bag space).`,
                'info'
              );
            } else if (prevEquipped) {
              showToast(
                `Returned ${ITEMS[prevEquipped]?.shortName || prevEquipped} to your Backpack.`,
                'info'
              );
            }
          }}
          onQuickEquipItem={(itemId: ResourceItemId) => {
            const cat = getItemEquipCategory(itemId);
            if (!cat) return;
            const isCreativeMode = getEffectivePlayerMode(activeWorld, character) === 'peaceful';
            if (cat === 'back') {
              const backKind: BackEquipmentKind =
                itemId === 'flux_jetpack' ? 'flux_jetpack' : 'hang_glider';
              if (character.backEquipment === backKind) return;
              if (!isCreativeMode && (character.inventory[itemId] || 0) <= 0) return;
              gameAudio.playPurchase();
              mutateCharacter((prev) => {
                const nextInv = { ...prev.inventory };
                const nextHotbar = [...prev.hotbar];
                const prevBack = prev.backEquipment || 'none';
                if ((nextInv[itemId] || 0) > 0) {
                  const rem = (nextInv[itemId] || 0) - 1;
                  if (rem <= 0) {
                    delete nextInv[itemId];
                    for (let i = 0; i < nextHotbar.length; i++) {
                      if (nextHotbar[i] === itemId) nextHotbar[i] = null;
                    }
                  } else {
                    nextInv[itemId] = rem;
                  }
                }
                if (prevBack !== 'none') {
                  nextInv[prevBack] = (nextInv[prevBack] || 0) + 1;
                }
                return {
                  ...prev,
                  inventory: nextInv,
                  hotbar: nextHotbar,
                  backEquipment: backKind,
                  jetpackEnergy:
                    backKind === 'flux_jetpack' && (prev.jetpackEnergy ?? 0) === 0
                      ? Math.max(prev.jetpackEnergy ?? 0, 4000)
                      : prev.jetpackEnergy ?? 0,
                  maxJetpackEnergy: prev.maxJetpackEnergy ?? 12000,
                };
              });
              showToast(`Equipped ${ITEMS[itemId]?.shortName || itemId} in Back slot (freed bag space).`, 'info');
              return;
            }

            const slots = getEquippedSlots(character);
            const targetSlot: EquipmentSlotKey =
              cat === 'helmet'
                ? 'helmet'
                : cat === 'chestplate'
                  ? 'chestplate'
                  : cat === 'leggings'
                    ? 'leggings'
                    : cat === 'boots'
                      ? 'boots'
                      : cat === 'weapon'
                        ? 'weapon'
                        : cat === 'offhand'
                          ? 'offhand'
                          : !slots.ring1
                            ? 'ring1'
                            : !slots.ring2
                              ? 'ring2'
                              : 'ring1';

            if (!isCreativeMode && (character.inventory[itemId] || 0) <= 0) return;
            gameAudio.playPurchase();
            mutateCharacter((prev) => {
              const nextInv = { ...prev.inventory };
              const nextHotbar = [...prev.hotbar];
              const nextSlots = { ...getEquippedSlots(prev), armor: null };
              const prevItem = nextSlots[targetSlot] || null;
              if ((nextInv[itemId] || 0) > 0) {
                const rem = (nextInv[itemId] || 0) - 1;
                if (rem <= 0) {
                  delete nextInv[itemId];
                  for (let i = 0; i < nextHotbar.length; i++) {
                    if (nextHotbar[i] === itemId) nextHotbar[i] = null;
                  }
                } else {
                  nextInv[itemId] = rem;
                }
              }
              if (prevItem) {
                nextInv[prevItem] = (nextInv[prevItem] || 0) + 1;
              }
              nextSlots[targetSlot] = itemId;
              return {
                ...prev,
                inventory: nextInv,
                hotbar: nextHotbar,
                equippedSlots: nextSlots,
              };
            });
            const slotLabels: Record<EquipmentSlotKey, string> = {
              helmet: 'Helmet',
              chestplate: 'Chestplate',
              leggings: 'Leggings',
              boots: 'Boots',
              weapon: 'Weapon',
              offhand: 'Offhand',
              ring1: 'Ring 1',
              ring2: 'Ring 2',
            };
            showToast(
              `Equipped ${ITEMS[itemId]?.shortName || itemId} in ${slotLabels[targetSlot]} slot (freed bag space).`,
              'info'
            );
          }}
          onEquipBack={(kind: BackEquipmentKind) => {
            const currentBack = character.backEquipment || 'none';
            if (kind === currentBack) return;
            const isEffCreativeBack = getEffectivePlayerMode(activeWorld, character) === 'peaceful';
            if (kind === 'flux_jetpack' && !isEffCreativeBack && (character.inventory.flux_jetpack || 0) <= 0) {
              showToast('Craft a Flux Jetpack in the 3×3 Crafting Table first!', 'error');
              return;
            }
            if (kind === 'hang_glider' && !isEffCreativeBack && (character.inventory.hang_glider || 0) <= 0) {
              showToast('Craft a Hang Glider in the 3×3 Crafting Table first!', 'error');
              return;
            }
            gameAudio.playPurchase();
            mutateCharacter((prev) => {
              const nextInv = { ...prev.inventory };
              const nextHotbar = [...prev.hotbar];
              const prevBack = prev.backEquipment || 'none';
              if (kind !== 'none' && (nextInv[kind] || 0) > 0) {
                const rem = (nextInv[kind] || 0) - 1;
                if (rem <= 0) {
                  delete nextInv[kind];
                  for (let i = 0; i < nextHotbar.length; i++) {
                    if (nextHotbar[i] === kind) nextHotbar[i] = null;
                  }
                } else {
                  nextInv[kind] = rem;
                }
              }
              if (prevBack !== 'none') {
                nextInv[prevBack] = (nextInv[prevBack] || 0) + 1;
              }
              return {
                ...prev,
                inventory: nextInv,
                hotbar: nextHotbar,
                backEquipment: kind,
                jetpackEnergy:
                  kind === 'flux_jetpack' && (prev.jetpackEnergy ?? 0) === 0
                    ? Math.max(prev.jetpackEnergy ?? 0, 4000)
                    : prev.jetpackEnergy ?? 0,
                maxJetpackEnergy: prev.maxJetpackEnergy ?? 12000,
              };
            });
            showToast(
              kind === 'none'
                ? 'Returned Back Mobility Gear to your Backpack.'
                : kind === 'flux_jetpack'
                  ? 'Equipped Flux Jetpack in Back slot! Hold Space in mid-air to thrust.'
                  : 'Equipped Hang Glider in Back slot! Hold Space while falling to glide.',
              'info'
            );
          }}
          onRechargeJetpack={() => {
            const maxFe = character.maxJetpackEnergy ?? 12000;
            const currentFe = character.jetpackEnergy ?? 0;
            const missing = Math.max(0, maxFe - currentFe);
            if (missing <= 0) {
              showToast('Flux Jetpack is already at 100% FE!', 'info');
              return;
            }
            const canDrawFromGrid = Math.min(missing, Math.floor(grid.totalStoredEnergy));
            const isCreative = getEffectivePlayerMode(activeWorld, character) === 'peaceful';
            if (isCreative || canDrawFromGrid > 0) {
              const chargeAmt = isCreative ? missing : canDrawFromGrid;
              if (!isCreative) {
                let remaining = chargeAmt;
                const updatedMachines = activeWorld.machines.map((m) => {
                  if (remaining <= 0 || m.storedEnergy <= 0) return m;
                  const take = Math.min(remaining, m.storedEnergy);
                  remaining -= take;
                  return { ...m, storedEnergy: Math.max(0, m.storedEnergy - take) };
                });
                setActiveWorld((prev) =>
                  prev ? { ...prev, machines: updatedMachines } : prev
                );
                worldDirtyRef.current = true;
              }
              mutateCharacter((prev) => ({
                ...prev,
                jetpackEnergy: Math.min(maxFe, (prev.jetpackEnergy ?? 0) + chargeAmt),
              }));
              gameAudio.playPurchase();
              showToast(`Recharged Flux Jetpack (+${chargeAmt.toLocaleString()} FE)!`, 'info');
              return;
            }
            if ((character.inventory.coal || 0) > 0) {
              mutateCharacter((prev) => {
                const nextInv = { ...prev.inventory };
                nextInv.coal = Math.max(0, (nextInv.coal || 1) - 1);
                if (nextInv.coal === 0) delete nextInv.coal;
                return {
                  ...prev,
                  inventory: nextInv,
                  jetpackEnergy: Math.min(maxFe, (prev.jetpackEnergy ?? 0) + 3000),
                };
              });
              gameAudio.playPurchase();
              showToast('Burned 1 Coal for emergency +3,000 FE Jetpack charge!', 'info');
              return;
            }
            showToast('No grid FE or Coal available to charge Flux Jetpack.', 'error');
          }}
          onUnlockOrToggleDank={(action) => {
            if (action === 'unlock') {
              const isCreative = getEffectivePlayerMode(activeWorld, character) === 'peaceful';
              if (!isCreative && (character.inventory.dank_backpack || 0) <= 0) {
                showToast('Craft a Dank Bulk Pack in the 3×3 Crafting Table first!', 'error');
                return;
              }
              gameAudio.playPurchase();
              mutateCharacter((prev) => {
                const nextInv = { ...prev.inventory };
                if (!isCreative) {
                  nextInv.dank_backpack = Math.max(0, (nextInv.dank_backpack || 1) - 1);
                  if (nextInv.dank_backpack === 0) delete nextInv.dank_backpack;
                }
                return { ...prev, inventory: nextInv, dankUnlocked: true, dankAutoPickup: true };
              });
              showToast('Dank Bulk Backpack equipped & Auto-Pickup enabled!', 'info');
            } else {
              mutateCharacter((prev) => ({
                ...prev,
                dankAutoPickup: !prev.dankAutoPickup,
              }));
            }
          }}
          onTransferDank={(itemId, direction, qty) => {
            const amount = Math.max(1, Math.floor(qty));
            mutateCharacter((prev) => {
              const nextInv = { ...prev.inventory };
              const nextDank = { ...(prev.dankInventory || {}) };
              if (direction === 'to_dank') {
                const take = Math.min(amount, nextInv[itemId] || 0);
                if (take <= 0) return prev;
                nextInv[itemId] = (nextInv[itemId] || 0) - take;
                if (nextInv[itemId] === 0) delete nextInv[itemId];
                nextDank[itemId] = (nextDank[itemId] || 0) + take;
              } else {
                const take = Math.min(amount, nextDank[itemId] || 0);
                if (take <= 0) return prev;
                nextDank[itemId] = (nextDank[itemId] || 0) - take;
                if (nextDank[itemId] === 0) delete nextDank[itemId];
                nextInv[itemId] = (nextInv[itemId] || 0) + take;
              }
              return { ...prev, inventory: nextInv, dankInventory: nextDank };
            });
          }}
          onDepositAllToDank={() => {
            const bulkIds: ResourceItemId[] = [
              'cobblestone',
              'dirt',
              'stone',
              'gravel',
              'sand',
              'dust',
            ];
            mutateCharacter((prev) => {
              const nextInv = { ...prev.inventory };
              const nextDank = { ...(prev.dankInventory || {}) };
              let moved = 0;
              for (const id of bulkIds) {
                const qty = nextInv[id] || 0;
                if (qty > 0) {
                  nextDank[id] = (nextDank[id] || 0) + qty;
                  delete nextInv[id];
                  moved += qty;
                }
              }
              if (moved === 0) return prev;
              return { ...prev, inventory: nextInv, dankInventory: nextDank };
            });
            gameAudio.playPurchase();
            showToast('Swept bulk terrain blocks into Dank Pack!', 'info');
          }}
          onApplyMinecraftEnchant={(enchantId: MinecraftEnchantId) => {
            const spec = MINECRAFT_ENCHANTS.find((e) => e.id === enchantId);
            if (!spec) return;
            const currentLvl = character.toolEnchants?.[enchantId] || 0;
            if (currentLvl >= spec.maxLevel) {
              showToast(`${spec.name} is already at Max Level!`, 'info');
              return;
            }
            const nextLvl = currentLvl + 1;
            const levelCost = spec.baseLevelCost * nextLvl;
            const lapisCost = spec.lapisCost * nextLvl;
            const isCreative = getEffectivePlayerMode(activeWorld, character) === 'peaceful';
            if (!isCreative) {
              if (character.level < levelCost) {
                showToast(`Need Character Level ${levelCost} to enchant ${spec.name} ${nextLvl}.`, 'error');
                return;
              }
              if ((character.inventory.lapis_lazuli || 0) < lapisCost) {
                showToast(`Need ${lapisCost}× Lapis Lazuli to enchant.`, 'error');
                return;
              }
            }
            gameAudio.playPurchase();
            mutateCharacter((prev) => {
              const nextInv = { ...prev.inventory };
              if (!isCreative) {
                nextInv.lapis_lazuli = Math.max(0, (nextInv.lapis_lazuli || 0) - lapisCost);
                if (nextInv.lapis_lazuli === 0) delete nextInv.lapis_lazuli;
              }
              return {
                ...prev,
                inventory: nextInv,
                toolEnchants: {
                  ...(prev.toolEnchants || {}),
                  [enchantId]: nextLvl,
                },
              };
            });
            showToast(`Enchanted gear with ${spec.name} ${nextLvl}!`, 'info');
          }}
          onRenameCustomTool={(newName: string) => {
            const trimmed = newName.trim().slice(0, 32);
            mutateCharacter((prev) => ({
              ...prev,
              customToolName: trimmed || undefined,
            }));
            gameAudio.playPurchase();
            showToast(trimmed ? `Renamed tool to "${trimmed}"!` : 'Reset custom tool name.', 'info');
          }}
          onAnvilRepairGear={(itemId: ResourceItemId, mode: 'unit' | 'full' | 'combine') => {
            const spec = getEquipmentItemSpec(itemId);
            const durStatus = getGearDurabilityStatus(character, itemId);
            if (!spec || !durStatus.hasDurability || durStatus.poweredByFe) {
              showToast('FE-Powered equipment does not use durability and never breaks.', 'info');
              return;
            }
            if (durStatus.current >= durStatus.max) {
              showToast(`${ITEMS[itemId]?.name || itemId} is already at 100% durability!`, 'info');
              return;
            }
            const isCreative = getEffectivePlayerMode(activeWorld, character) === 'peaceful';
            const matId = durStatus.repairMaterial;

            if (mode === 'combine') {
              const isEquipped = hasEquippedOrCarriedItem(character, itemId) && (character.inventory[itemId] || 0) >= (
                getEquippedSlots(character).helmet === itemId ||
                getEquippedSlots(character).chestplate === itemId ||
                getEquippedSlots(character).leggings === itemId ||
                getEquippedSlots(character).boots === itemId ||
                getEquippedSlots(character).weapon === itemId ||
                getEquippedSlots(character).offhand === itemId
                  ? 1
                  : 2
              );
              if (!isCreative && !isEquipped) {
                showToast(`You need a spare ${ITEMS[itemId]?.name || itemId} in your backpack to combine on the Anvil.`, 'error');
                return;
              }
              gameAudio.playPurchase();
              mutateCharacter((prev) => {
                const nextInv = { ...prev.inventory };
                const nextHotbar = [...prev.hotbar];
                if (!isCreative && (nextInv[itemId] || 0) > 0) {
                  nextInv[itemId] = Math.max(0, (nextInv[itemId] || 0) - 1);
                  if (nextInv[itemId] === 0) {
                    delete nextInv[itemId];
                    for (let i = 0; i < nextHotbar.length; i++) {
                      if (nextHotbar[i] === itemId) nextHotbar[i] = null;
                    }
                  }
                }
                const nextDur = { ...(prev.gearDurability || {}) };
                delete nextDur[itemId];
                return {
                  ...prev,
                  inventory: nextInv,
                  hotbar: nextHotbar,
                  gearDurability: nextDur,
                };
              });
              showToast(`Anvil Combined: Restored ${ITEMS[itemId]?.name || itemId} to 100% durability!`, 'info');
              return;
            }

            const missing = durStatus.max - durStatus.current;
            const restorePerMat = Math.max(1, Math.ceil(durStatus.max * 0.5));
            const neededMats = mode === 'full' ? Math.max(1, Math.ceil(missing / restorePerMat)) : 1;
            const haveMats = matId ? character.inventory[matId] || 0 : 0;

            if (!isCreative && matId && haveMats < 1) {
              showToast(
                `Need ${ITEMS[matId]?.name || matId} in your Backpack to repair ${ITEMS[itemId]?.name || itemId} at the Anvil.`,
                'error'
              );
              return;
            }

            const consumeMats = isCreative || !matId ? 0 : Math.min(neededMats, haveMats);
            const restoredAmt =
              isCreative || !matId ? missing : consumeMats * restorePerMat;
            const nextVal = Math.min(durStatus.max, durStatus.current + restoredAmt);

            gameAudio.playPurchase();
            mutateCharacter((prev) => {
              const nextInv = { ...prev.inventory };
              const nextHotbar = [...prev.hotbar];
              if (matId && consumeMats > 0) {
                nextInv[matId] = Math.max(0, (nextInv[matId] || 0) - consumeMats);
                if (nextInv[matId] === 0) {
                  delete nextInv[matId];
                  for (let i = 0; i < nextHotbar.length; i++) {
                    if (nextHotbar[i] === matId) nextHotbar[i] = null;
                  }
                }
              }
              const nextDur = { ...(prev.gearDurability || {}) };
              if (nextVal >= durStatus.max) {
                delete nextDur[itemId];
              } else {
                nextDur[itemId] = nextVal;
              }
              return {
                ...prev,
                inventory: nextInv,
                hotbar: nextHotbar,
                gearDurability: nextDur,
              };
            });

            showToast(
              `Anvil Repaired ${ITEMS[itemId]?.name || itemId} (${nextVal}/${durStatus.max} Durability)${
                matId && consumeMats > 0 ? ` using ${consumeMats}× ${ITEMS[matId]?.shortName || matId}` : ''
              }!`,
              'info'
            );
          }}
          onToggleOpMode={handleToggleOpMode}
          onToggleCreativeMode={() =>
            handleUpdateWorldMode(
              getEffectivePlayerMode(activeWorld, character) === 'peaceful'
                ? 'survival'
                : 'peaceful'
            )
          }
          onSetWeather={handleAdminSetWeather}
          onOpSpawnItem={handleOpSpawnItem}
          onOpQuickAction={(action) => {
            if (!isPlayerOp(activeWorld, character)) {
              showToast('Permission denied: Ask the World Owner to grant you OP.', 'error');
              return;
            }
            if (action === 'day' || action === 'night') {
              handleAdminSetTime(action);
              return;
            }
            if (action === 'heal') {
              mutateCharacter((prev) => ({
                ...prev,
                health: prev.maxHealth,
                hunger: prev.maxHunger ?? 100,
                saturation: 100,
              }));
              const maxM = computeDerivedRpgStats(character, activeBuffsRef.current).maxMana;
              manaRef.current = maxM;
              setMana(maxM);
              gameAudio.playPurchase();
              showToast('OP: Restored full Health, Hunger & Mana!', 'info');
              return;
            }
            if (action === 'repair_rf') {
              mutateCharacter((prev) => ({
                ...prev,
                gearDurability: {},
                jetpackEnergy: prev.maxJetpackEnergy ?? 12000,
              }));
              gameAudio.playPurchase();
              showToast('OP: Fully repaired all gear & charged Flux Jetpack to 100% RF!', 'info');
              return;
            }
            if (action === 'clear_mobs') {
              const cleared = engineRef.current?.clearHostileMobs() ?? 0;
              gameAudio.playBlockBreak();
              showToast(`OP: Cleared ${cleared} hostile mob(s)!`, 'info');
              return;
            }
            if (action === 'coins') {
              mutateCharacter((prev) => ({ ...prev, credits: prev.credits + 10000 }));
              gameAudio.playPurchase();
              showToast('OP: Granted +10,000 Foundry Coins!', 'info');
            }
          }}
        />
      )}

      {/* Physical 3D Chest & Auto-Sorting Hopper Container Modal */}
      {openContainer && (() => {
        if (openContainer.mode === 'chest') {
          const chestInv = activeWorld.chestInventories?.[openContainer.chestKey] || {};
          const updateChestInv = (nextChest: Partial<Record<ResourceItemId, number>>) => {
            setActiveWorld((prev) =>
              prev
                ? {
                    ...prev,
                    chestInventories: {
                      ...(prev.chestInventories || {}),
                      [openContainer.chestKey]: nextChest,
                    },
                  }
                : prev
            );
            worldDirtyRef.current = true;
            if (isMultiplayerRef.current) {
              mpClientRef.current?.send({
                type: 'chest:sync',
                coordKey: openContainer.chestKey,
                inventory: nextChest,
              });
            }
          };
          return (
            <ContainerModal
              mode="chest"
              title="Wooden Chest"
              coordLabel={`X ${openContainer.x}, Y ${openContainer.y}, Z ${openContainer.z}`}
              containerInventory={chestInv}
              playerInventory={character.inventory}
              onClose={() => setOpenContainer(null)}
              onDeposit={(itemId, qty) => {
                const take = Math.min(qty, character.inventory[itemId] || 0);
                if (take <= 0) return;
                const nextChest = { ...chestInv, [itemId]: (chestInv[itemId] || 0) + take };
                updateChestInv(nextChest);
                mutateCharacter((prev) => {
                  const nextInv = { ...prev.inventory };
                  nextInv[itemId] = Math.max(0, (nextInv[itemId] || 0) - take);
                  if (nextInv[itemId] === 0) delete nextInv[itemId];
                  return { ...prev, inventory: nextInv };
                });
              }}
              onWithdraw={(itemId, qty) => {
                const take = Math.min(qty, chestInv[itemId] || 0);
                if (take <= 0) return;
                const nextChest = { ...chestInv };
                nextChest[itemId] = Math.max(0, (nextChest[itemId] || 0) - take);
                if (nextChest[itemId] === 0) delete nextChest[itemId];
                updateChestInv(nextChest);
                addItemToChar(itemId, take);
              }}
              onWithdrawAll={() => {
                const entries = Object.entries(chestInv).filter(([, q]) => (q || 0) > 0);
                if (entries.length === 0) return;
                updateChestInv({});
                for (const [rawId, q] of entries) {
                  addItemToChar(rawId as ResourceItemId, q || 0);
                }
                gameAudio.playPurchase();
                showToast('Claimed all items from Chest!', 'info');
              }}
              onDepositMatching={() => {
                const nextChest = { ...chestInv };
                const movedIds: Partial<Record<ResourceItemId, number>> = {};
                let totalMoved = 0;
                for (const id of Object.keys(chestInv) as ResourceItemId[]) {
                  if ((chestInv[id] || 0) <= 0) continue;
                  const bagQty = character.inventory[id] || 0;
                  if (bagQty > 0) {
                    nextChest[id] = (nextChest[id] || 0) + bagQty;
                    movedIds[id] = bagQty;
                    totalMoved += bagQty;
                  }
                }
                if (totalMoved <= 0) return;
                updateChestInv(nextChest);
                mutateCharacter((prev) => {
                  const nextInv = { ...prev.inventory };
                  for (const [id, q] of Object.entries(movedIds)) {
                    const rid = id as ResourceItemId;
                    nextInv[rid] = Math.max(0, (nextInv[rid] || 0) - (q || 0));
                    if (nextInv[rid] === 0) delete nextInv[rid];
                  }
                  return { ...prev, inventory: nextInv };
                });
                gameAudio.playPurchase();
                showToast(`Quick-stacked ${totalMoved} matching items into Chest.`, 'info');
              }}
              onAutoSortBackpack={() => {
                mutateCharacter((prev) => ({
                  ...prev,
                  inventory: sortBackpackInventoryByCategory(prev.inventory),
                }));
                gameAudio.playPurchase();
                showToast('Backpack auto-sorted by category (Ore, Ingot, Fuel, Tools, Armor, Mob Drops)!', 'info');
              }}
            />
          );
        }

        const hopperMachine = activeWorld.machines.find((m) => m.id === openContainer.machineId);
        if (!hopperMachine) return null;
        const poweredCoords = computeRedstonePoweredCoords(activeWorld.voxelDeltas);
        const hopperLocked = poweredCoords.has(
          voxelKey(hopperMachine.x, hopperMachine.y, hopperMachine.z)
        );
        // Merge containerInventory (used by powerGrid logistics) with any legacy outputBuffer entries
        const hopperInv: Partial<Record<ResourceItemId, number>> = {
          ...(hopperMachine.containerInventory || {}),
        };
        for (const [legacyId, legacyQty] of Object.entries(hopperMachine.outputBuffer || {})) {
          if (legacyQty && legacyQty > 0) {
            const rid = legacyId as ResourceItemId;
            hopperInv[rid] = (hopperInv[rid] || 0) + legacyQty;
          }
        }
        const hopperClaim = findClaimAt(activeWorld.claims, hopperMachine.x, hopperMachine.z);
        const hopperIdentity = { uid: character.uid, displayName: character.characterName };
        const hopperCanAssignWorkers = hopperClaim
          ? hasClaimPermission(hopperClaim, hopperIdentity, 'workerStorage')
          : isMachinePlacedByPlayer(hopperMachine, character.uid, activeWorld.ownerId);
        const standingInHopperClaim = hopperClaim
          ? isInsideClaim12x12(hopperClaim, playerPos.x, playerPos.z)
          : true;
        return (
          <ContainerModal
            mode="hopper"
            title="Auto-Sorting Hopper"
            coordLabel={`X ${hopperMachine.x}, Y ${hopperMachine.y}, Z ${hopperMachine.z}`}
            containerInventory={hopperInv}
            playerInventory={character.inventory}
            filterItemId={hopperMachine.filterItemId ?? null}
            redstoneLocked={hopperLocked}
            machineId={hopperMachine.id}
            machineClaim={hopperClaim}
            standingInMachineClaim={standingInHopperClaim}
            onClose={() => setOpenContainer(null)}
            onDeposit={(itemId, qty) => {
              const take = Math.min(qty, character.inventory[itemId] || 0);
              if (take <= 0) return;
              const nextBuf = { ...hopperInv, [itemId]: (hopperInv[itemId] || 0) + take };
              handleUpdateMachine({
                ...hopperMachine,
                containerInventory: nextBuf,
                outputBuffer: {},
              });
              mutateCharacter((prev) => {
                const nextInv = { ...prev.inventory };
                nextInv[itemId] = Math.max(0, (nextInv[itemId] || 0) - take);
                if (nextInv[itemId] === 0) delete nextInv[itemId];
                return { ...prev, inventory: nextInv };
              });
            }}
            onWithdraw={(itemId, qty) => {
              const take = Math.min(qty, hopperInv[itemId] || 0);
              if (take <= 0) return;
              const nextBuf = { ...hopperInv };
              nextBuf[itemId] = Math.max(0, (nextBuf[itemId] || 0) - take);
              if (nextBuf[itemId] === 0) delete nextBuf[itemId];
              handleUpdateMachine({
                ...hopperMachine,
                containerInventory: nextBuf,
                outputBuffer: {},
              });
              addItemToChar(itemId, take);
            }}
            onDepositMatching={() => {
              const nextBuf = { ...hopperInv };
              const movedIds: Partial<Record<ResourceItemId, number>> = {};
              let totalMoved = 0;
              for (const id of Object.keys(hopperInv) as ResourceItemId[]) {
                if ((hopperInv[id] || 0) <= 0) continue;
                const bagQty = character.inventory[id] || 0;
                if (bagQty > 0) {
                  nextBuf[id] = (nextBuf[id] || 0) + bagQty;
                  movedIds[id] = bagQty;
                  totalMoved += bagQty;
                }
              }
              if (totalMoved <= 0) return;
              handleUpdateMachine({
                ...hopperMachine,
                containerInventory: nextBuf,
                outputBuffer: {},
              });
              mutateCharacter((prev) => {
                const nextInv = { ...prev.inventory };
                for (const [id, q] of Object.entries(movedIds)) {
                  const rid = id as ResourceItemId;
                  nextInv[rid] = Math.max(0, (nextInv[rid] || 0) - (q || 0));
                  if (nextInv[rid] === 0) delete nextInv[rid];
                }
                return { ...prev, inventory: nextInv };
              });
            }}
            onAutoSortBackpack={() => {
              mutateCharacter((prev) => ({
                ...prev,
                inventory: sortBackpackInventoryByCategory(prev.inventory),
              }));
              gameAudio.playPurchase();
              showToast('Backpack auto-sorted by category (Ore, Ingot, Fuel, Tools, Armor, Mob Drops)!', 'info');
            }}
            onSetHopperFilter={(itemId) => {
              handleUpdateMachine({ ...hopperMachine, filterItemId: itemId });
              showToast(
                itemId
                  ? `Hopper whitelist set to ${ITEMS[itemId]?.name || itemId}.`
                  : 'Hopper whitelist cleared (accepts all items).',
                'info'
              );
            }}
          />
        );
      })()}

      {/* Live Co-op Multiplayer Session Manager */}
      {showMultiplayerModal && (
        <MultiplayerModal
          world={activeWorld}
          localUid={character.uid}
          isMultiplayer={isMultiplayerSession}
          isHost={isHostingMultiplayer || activeWorld.ownerId === character.uid}
          connectionStatus={mpStatus}
          remotePlayers={remotePlayers}
          playerPos={playerPos}
          pvpEnabled={pvpEnabled}
          onTogglePvp={handleTogglePvp}
          onClose={() => setShowMultiplayerModal(false)}
          onStartHostingLive={handleStartHostingLive}
          onUpdateAccessMode={handleUpdateLiveAccessMode}
          onUpdateWorldMode={handleUpdateWorldMode}
          onAdminSetTime={handleAdminSetTime}
          onAdminSetWeather={handleAdminSetWeather}
          onSetPlayerAdmin={handleSetWorldAdmin}
          onSetPlayerGameMode={handleSetPlayerGameMode}
          onSetPlayerFly={handleSetWorldFly}
          onTeleportToPlayer={handleTeleportToPlayer}
          onShareLocationInChat={handleShareLocationInChat}
          onDisconnectMultiplayer={handleDisconnectMultiplayer}
        />
      )}

      {/* Character Creation & FTB Jobs Loadout Window (opens whenever joining a game) */}
      {showCharacterCreationModal && (
        <CharacterCreationModal
          worldName={activeWorld.name}
          mapType={activeWorld.mapType || 'standard'}
          initialName={character.characterName}
          initialAppearance={character.appearance}
          initialMainClass={normalizeToFtbJobId(character.playerClass || 'crafter')}
          initialSecondaryClass={
            character.secondaryClass ? normalizeToFtbJobId(character.secondaryClass) : null
          }
          classLocked={false}
          onConfirm={handleConfirmCharacterCreation}
        />
      )}
      {/* Frontier Expansion Bottom-Sheet Modals (Companions & Mounts, Wandering Trader, Trophy Pedestal) */}
      <CompanionsMountsModal
        isOpen={showCompanionsModal}
        onClose={() => setShowCompanionsModal(false)}
        character={character}
        isMounted={isMounted}
        isCreative={localIsCreative}
        getAvailableCount={getFrontierAvailableCount}
        onUnlockPet={handleUnlockPet}
        onSelectPet={handleSelectPet}
        onFeedPet={handleFeedPet}
        onUnlockMount={handleUnlockMount}
        onSelectMount={handleSelectMount}
        onToggleMount={handleToggleMount}
        onSelectAmmo={handleSelectAmmo}
      />

      <WanderingTraderModal
        isOpen={showTraderModal}
        onClose={() => setShowTraderModal(false)}
        visit={wanderingTrader}
        playerCoins={character.credits}
        isCreative={localIsCreative}
        onBuyOffer={handleBuyTraderOffer}
      />

      <TrophyPedestalModal
        isOpen={Boolean(openPedestal)}
        onClose={() => setOpenPedestalId(null)}
        pedestal={openPedestal}
        allPlacedTrophies={activeWorld.placedTrophies || []}
        defeatedBossIds={character.defeatedBossIds || []}
        isCreative={localIsCreative}
        getAvailableCount={getFrontierAvailableCount}
        onMountTrophy={handleMountTrophy}
        onPickUpPedestal={handlePickUpPedestal}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <InnerApp />
      <OfflineIndicator />
    </ErrorBoundary>
  );
}
