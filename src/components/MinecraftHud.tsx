import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  Backpack,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  CloudFog,
  CloudRain,
  Coins,
  Compass,
  Cpu,
  Crosshair,
  Crown,
  Download,
  Eye,
  EyeOff,
  Flame,
  Gamepad2,
  Gauge,
  Grid,
  HardDrive,
  HelpCircle,
  Home,
  LayoutGrid,
  Lock,
  LogOut,
  Map as MapIcon,
  MapPin,
  Menu,
  MessageSquare,
  Moon,
  PawPrint,
  Pickaxe,
  RefreshCw,
  Send,
  Settings,
  ShieldCheck,
  Skull,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Sword,
  Trash2,
  Unlock,
  Users,
  Utensils,
  Volume2,
  VolumeX,
  Wand2,
  Wifi,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { FtbGearArtwork, isFtbGearOrToolItem } from './FtbGearArtwork';
import {
  BLOCK_HARDNESS,
  getEffectiveActiveJobs,
  getJobLevel,
  getPickaxeMeta,
  hasActiveJob,
  isMachinePlacedByPlayer,
  ITEMS,
  MACHINE_SPECS,
  PLAYER_CLASSES,
} from '../data/catalog';
import { countCookedMealsInPool } from '../data/minecraftModData';
import { FTB_MINECRAFT_QUESTS } from '../data/ftbMinecraftData';
import {
  FTB_MODPACK_EXTRA_QUESTS,
  getFtbModpackProfile,
} from '../data/ftbModpacksData';
import { FTB_REMAKE_QUESTS } from '../data/ftbRemakeData';
import {
  DIMENSION_SPECS,
  SKYBLOCK_ALL_IN_ONE_QUESTS,
} from '../data/rpgFtbData';
import {
  computeEquippedSlotsBonus,
  getEquipmentItemSpec,
  getEquippedSlots,
  getGearDurabilityStatus,
  hasEquippedOrCarriedItem,
} from '../data/equipmentSlots';
import { findClaimAt, getClaimDimensions, isTrustedFriendOnClaim } from '../engine/claims';
import { getMachineEffectiveFeStats, normalizeMachineKind } from '../engine/powerGrid';
import { findTownAtCoord } from '../engine/safeZones';
import { getBiomeAt, HOSTILE_MOB_SPECS } from '../engine/terrain';
import { useFullscreen } from '../hooks/useFullscreen';
import { useMobileDevice } from '../hooks/useMobileDevice';
import type { ClassWorkersTradeTab } from './ClassTradeWorkersModal';
import { FullscreenToggleButton } from './FullscreenToggleButton';
import { PlacedMachinesDrawer, type DrawerActiveSection } from './PlacedMachinesDrawer';
import type { ShopModalTab } from './ShopModal';
import { TouchJoystick, type ThumbstickSizePreset } from './TouchJoystick';
import { VoxelMinimap } from './VoxelMinimap';
import type { HoverTarget } from '../engine/three/VoxelWorldEngine';
import type { FrontierInteractTarget } from '../engine/three/frontierExpansion3d';
import type { WorldThreatProfile } from '../engine/progressionBalance';
import type { WsConnectionStatus } from '../services/multiplayerClient';
import { FLUID_DISPLAY_META, getFtbRemakeSystemGroup } from '../data/ftbRemakeData';
import {
  createInitialOneBlockState,
  getOneBlockPhaseForCount,
  ONEBLOCK_PHASES,
} from '../data/oneBlockData';
import { LOBBY_PORTALS } from '../engine/three/lobbyPortals';
import { getDraconicFusionPhaseLabel } from '../engine/three/draconicRitualVfx';
import {
  HELPER_TASK_MAP,
  computeDraconicArmorShieldProfile,
  computeHelperStats,
} from '../data/ftbUltimateRedesignData';
import type {
  ActiveBossHudState,
  ActiveCombatBuff,
  ActiveDraconicRitual,
  ActiveShrineTrialState,
  AugmentId,
  BuildingGadgetMode,
  CameraMode,
  CharacterProfile,
  CombatComboState,
  DayNightState,
  DimensionId,
  DynamicWorldEventState,
  FishingHudState,
  FtbFlightSourceKind,
  FtbRemakeSnapshot,
  LobbyPortalId,
  MiningGadgetMode,
  PersonalSpawnPoint,
  PlacedMachine,
  PowerGridSnapshot,
  RemotePlayer,
  ResourceItemId,
  RoomChatMessage,
  SpellId,
  TerrainBlockKind,
  WorldData,
} from '../types/game';

interface MinecraftHudProps {
  character: CharacterProfile;
  world: WorldData;
  grid: PowerGridSnapshot;
  dayNight: DayNightState;
  playerPos: { x: number; y: number; z: number; yaw: number };
  hoverTarget: HoverTarget | null;
  remotePlayers: RemotePlayer[];
  isMultiplayer: boolean;
  mpStatus: WsConnectionStatus;
  chatMessages: RoomChatMessage[];
  cameraMode: CameraMode;
  muted: boolean;
  showClaimBorders: boolean;
  lowLagMode: boolean;
  activeChunkKeys: string[];
  exploredChunks: string[];
  personalSpawn: PersonalSpawnPoint | null;
  autoSaveLabel: string;
  cloudQuotaPaused?: boolean;
  onExportLocalBackup?: () => void;
  onRetryCloudSync?: () => void;
  toast: { message: string; tone: 'info' | 'error' | 'claim_locked' } | null;
  onSelectSlot: (slotIndex: number) => void;
  onOpenInventory: () => void;
  onClearHotbar?: () => void;
  onClearHotbarSlot?: (slotIndex: number) => void;
  onOpenShop: (initialTab?: ShopModalTab) => void;
  onOpenMultiplayer: () => void;
  onOpenClaims: () => void;
  onOpenClassWorkersTrade: (tab?: ClassWorkersTradeTab) => void;
  onQuickClaimHere: () => void;
  onSetSpawnHere: () => void;
  onReturnToBaseSpawn: () => void;
  onReturnToTown: () => void;
  onToggleClaimBorders: () => void;
  onToggleLowLagMode: () => void;
  onToggleCamera: () => void;
  onToggleMute: () => void;
  onEatRation: () => void;
  onSaveAndExit: () => void;
  onReturnToLobby?: () => void;
  lobbyNearPortal?: LobbyPortalId | null;
  lobbyNearTerminal?: boolean;
  portalWarpBanner?: { title: string; accent: string } | null;
  myWorlds?: WorldData[];
  onEnterLobbyPortal?: (portalId: LobbyPortalId) => void;
  onOpenWorldHubOverlay?: () => void;
  onSendChat: (text: string) => void;
  onShareLocationInChat: () => void;
  onCycleMiningGadgetMode: () => void;
  onCycleBuildingGadgetMode: () => void;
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
  touchCrouching: boolean;
  playerHurtFlash: boolean;
  playerHazard?: {
    inWater: boolean;
    headInWater?: boolean;
    inLava: boolean;
    headInLava?: boolean;
    onFire: boolean;
    oxygen?: number;
  };
  mineProgress?: number;
  mineBlockKind?: TerrainBlockKind | null;
  mineScreenPos?: { x: number; y: number } | null;
  pvpEnabled: boolean;
  onTogglePvp: () => void;
  mana: number;
  maxMana: number;
  activeBuffs: ActiveCombatBuff[];
  spellCooldowns: Partial<Record<SpellId, number>>;
  activeBoss: ActiveBossHudState | null;
  activeDimension: DimensionId;
  safeBreakLock: boolean;
  onToggleSafeBreakLock: () => void;
  onCastSpell: (slotIndex: number) => void;
  onOpenRpgCharacter: () => void;
  onOpenGameHub: () => void;
  onOpenFtbQuests: () => void;
  onOpenJeiExplorer: () => void;
  onOpenWaystones: () => void;
  ftbRemakeSnapshot?: FtbRemakeSnapshot;
  onOpenFtbOverview?: () => void;
  onOpenAe2Terminal?: () => void;
  activeDraconicRituals?: ActiveDraconicRitual[];
  onOpenDraconicRituals?: (machineId?: string) => void;
  onToggleTouchCrouch: () => void;
  onTouchAttack: () => void;
  onTouchMove: (x: number, y: number, sprinting?: boolean) => void;
  onTouchLookVelocity?: (vx: number, vy: number) => void;
  onTouchMine: () => void;
  onTouchMineStart?: () => void;
  onTouchMineStop?: () => void;
  onTouchLookDelta?: (dx: number, dy: number) => void;
  onTouchPlace: () => void;
  onTouchInteract: () => void;
  onTouchJump: () => void;
  mouseLookSensitivity?: number;
  touchLookSensitivity?: number;
  joystickSensitivity?: number;
  onChangeMouseLookSensitivity?: (val: number) => void;
  onChangeTouchLookSensitivity?: (val: number) => void;
  onChangeJoystickSensitivity?: (val: number) => void;
  onResetControlSensitivity?: () => void;
  autoStepAssist?: boolean;
  onToggleAutoStepAssist?: () => void;
  thumbstickSize?: ThumbstickSizePreset;
  onChangeThumbstickSize?: (size: ThumbstickSizePreset) => void;
  canFly?: boolean;
  isFlying?: boolean;
  onToggleFly?: () => void;
  onTouchFlyVertical?: (dir: -1 | 0 | 1) => void;
  ftbFlightSource?: FtbFlightSourceKind;
  ftbHoverEnabled?: boolean;
  ftbFlightBoostTier?: 1 | 2 | 3;
  onToggleFtbHover?: () => void;
  onCycleFtbBoostTier?: () => void;
  onOpenServerPlugins?: (
    tab?: 'essentials' | 'waypoints' | 'auction' | 'mcmmo' | 'jobs' | 'owner_op'
  ) => void;
  isWorldOwner?: boolean;
  onOpenPersonalHelper?: () => void;
  onOpenStarterTownShop?: () => void;
  onOpenPrivateTownVault?: () => void;
  aliveChaosCrystals?: number;
  onShatterChaosCrystal?: () => void;
  onRecoverGravestone?: () => void;
  isSleepingInBed?: boolean;
  sleepStatus?: {
    sleepingClientIds: string[];
    totalPlayers: number;
    sleepingNames: string[];
  };
  onLeaveBed?: () => void;
  activeWorldEvent?: DynamicWorldEventState | null;
  onClaimWorldEvent?: () => void;
  dashReadyAtMs?: number;
  onTriggerFluxDash?: () => void;
  fishingState?: FishingHudState | null;
  onFishingAction?: () => void;
  combatCombo?: CombatComboState | null;
  worldThreat?: WorldThreatProfile;
  activeShrineTrial?: ActiveShrineTrialState | null;
  nearbyFrontierTarget?: FrontierInteractTarget | null;
  onInteractFrontierTarget?: () => void;
  isMounted?: boolean;
  hasUnlockedMount?: boolean;
  onToggleMount?: () => void;
  onOpenCompanions?: () => void;
  isHoldingRangedWeapon?: boolean;
  rangedAmmoCount?: number;
  rangedAmmoLabel?: string;
  activeTrophyAuraCount?: number;
}

const BUILDING_MODE_LABELS: Record<BuildingGadgetMode, string> = {
  single: '1×1',
  floor_3x3: '3×3 Floor',
  wall_3x3: '3×3 Wall',
  line_5: '5-Line',
  stairs_4: '4-Stairs',
  arch_bridge: 'Arch Bridge',
  watchtower_shell: '3×3 Tower',
  cottage_hut: '5×5 Cabin',
};

export const MinecraftHud: React.FC<MinecraftHudProps> = ({
  character,
  world,
  grid,
  dayNight,
  playerPos,
  hoverTarget,
  remotePlayers,
  isMultiplayer,
  mpStatus,
  chatMessages,
  cameraMode,
  muted,
  lowLagMode,
  activeChunkKeys,
  exploredChunks,
  personalSpawn,
  autoSaveLabel,
  cloudQuotaPaused = false,
  onExportLocalBackup,
  onRetryCloudSync,
  toast,
  onSelectSlot,
  onOpenInventory,
  onClearHotbar,
  onClearHotbarSlot,
  onOpenShop,
  onOpenMultiplayer,
  onOpenClaims,
  onOpenClassWorkersTrade,
  onQuickClaimHere,
  onSetSpawnHere,
  onReturnToBaseSpawn,
  onReturnToTown,
  onToggleLowLagMode,
  onToggleCamera,
  onToggleMute,
  onEatRation,
  onSaveAndExit,
  onReturnToLobby,
  lobbyNearPortal = null,
  lobbyNearTerminal = false,
  portalWarpBanner = null,
  myWorlds = [],
  onEnterLobbyPortal,
  onOpenWorldHubOverlay,
  onSendChat,
  onShareLocationInChat,
  onCycleMiningGadgetMode,
  onCycleBuildingGadgetMode,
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
  touchCrouching,
  playerHurtFlash,
  playerHazard,
  mineProgress = 0,
  mineBlockKind = null,
  mineScreenPos = null,
  pvpEnabled,
  onTogglePvp,
  mana,
  maxMana,
  activeBuffs,
  spellCooldowns,
  activeBoss,
  activeDimension,
  safeBreakLock,
  onToggleSafeBreakLock,
  onCastSpell,
  onOpenRpgCharacter,
  onOpenGameHub,
  onOpenFtbQuests,
  onOpenJeiExplorer,
  onOpenWaystones,
  ftbRemakeSnapshot,
  onOpenFtbOverview,
  onOpenAe2Terminal,
  activeDraconicRituals = [],
  onOpenDraconicRituals,
  onToggleTouchCrouch,
  onTouchAttack,
  onTouchMove,
  onTouchLookVelocity,
  onTouchMine,
  onTouchMineStart,
  onTouchMineStop,
  onTouchPlace,
  onTouchInteract,
  onTouchJump,
  onTouchLookDelta,
  mouseLookSensitivity = 1,
  touchLookSensitivity = 1,
  joystickSensitivity = 1,
  onChangeMouseLookSensitivity,
  onChangeTouchLookSensitivity,
  onChangeJoystickSensitivity,
  onResetControlSensitivity,
  autoStepAssist = true,
  onToggleAutoStepAssist,
  thumbstickSize = 'large',
  onChangeThumbstickSize,
  canFly = false,
  isFlying = false,
  onToggleFly,
  onTouchFlyVertical,
  ftbFlightSource = 'none',
  ftbHoverEnabled = true,
  ftbFlightBoostTier = 1,
  onToggleFtbHover,
  onCycleFtbBoostTier,
  onOpenServerPlugins,
  isWorldOwner = false,
  onOpenPersonalHelper,
  onOpenStarterTownShop,
  onOpenPrivateTownVault,
  aliveChaosCrystals = 0,
  onShatterChaosCrystal,
  onRecoverGravestone,
  isSleepingInBed = false,
  sleepStatus,
  onLeaveBed,
  activeWorldEvent = null,
  onClaimWorldEvent,
  dashReadyAtMs = 0,
  onTriggerFluxDash,
  fishingState = null,
  onFishingAction,
  combatCombo = null,
  worldThreat,
  activeShrineTrial = null,
  nearbyFrontierTarget = null,
  onInteractFrontierTarget,
  isMounted = false,
  hasUnlockedMount = false,
  onToggleMount,
  onOpenCompanions,
  isHoldingRangedWeapon = false,
  rangedAmmoCount = 0,
  rangedAmmoLabel = 'Arrows',
  activeTrophyAuraCount = 0,
}) => {
  const {
    isTouchDevice,
    isCompactViewport,
    isTablet,
    isPortraitPhone,
    isLandscapePhone,
    isSmallPhone,
  } = useMobileDevice();
  const isCompactPhone = isPortraitPhone || isLandscapePhone;
  const { isFallbackImmersive } = useFullscreen();
  const isLocalOwner = world.ownerId === character.uid || !isMultiplayer;
  const isLocalOp = isLocalOwner || (world.adminUids || []).includes(character.uid);
  const effectiveMode =
    world.playerGameModes?.[character.uid] === 'peaceful' ||
    world.playerGameModes?.[character.uid] === 'survival'
      ? world.playerGameModes[character.uid]
      : isLocalOp
        ? world.mode
        : 'survival';

  const [hudMinimized, setHudMinimized] = useState(false);
  const [minimapMinimized, setMinimapMinimized] = useState(true);
  const [machineDrawerOpen, setMachineDrawerOpen] = useState(false);
  const [drawerSection, setDrawerSection] = useState<DrawerActiveSection>('machines');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuTab, setMenuTab] = useState<'world' | 'tools' | 'settings'>('world');
  const [actionBarOpen, setActionBarOpen] = useState(false);
  const [showControlsGuide, setShowControlsGuide] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatDraft, setChatDraft] = useState('');
  const [copiedCodeQuick, setCopiedCodeQuick] = useState(false);
  const [touchControlsOverride, setTouchControlsOverride] = useState<boolean | null>(null);
  const [ritualNowMs, setRitualNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const now = Date.now();
    const needsTick =
      activeDraconicRituals.length > 0 ||
      Boolean(character.personalHelper && !character.personalHelper.alive) ||
      Boolean(activeWorldEvent) ||
      dashReadyAtMs > now ||
      Boolean(combatCombo && combatCombo.expiresAtMs > now) ||
      fishingState?.status === 'biting';
    if (!needsTick) return;
    setRitualNowMs(Date.now());
    const id = window.setInterval(() => setRitualNowMs(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [
    activeDraconicRituals.length,
    character.personalHelper?.alive,
    activeWorldEvent,
    dashReadyAtMs,
    combatCombo,
    fishingState?.status,
  ]);

  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const lastTouchFireRef = useRef<number>(0);
  const holdRepeatTimerRef = useRef<number | null>(null);
  const minePointerIdRef = useRef<number | null>(null);
  const lastMineTouchPosRef = useRef<{ x: number; y: number } | null>(null);
  const onTouchMineStopRef = useRef(onTouchMineStop);
  onTouchMineStopRef.current = onTouchMineStop;

  const effectiveHudMinimized = hudMinimized || isFallbackImmersive;
  const showMobileControls =
    touchControlsOverride !== null
      ? touchControlsOverride
      : isTouchDevice || isCompactViewport || isTablet;
  const isUltraCleanMobile = showMobileControls;

  useEffect(() => {
    return () => {
      if (holdRepeatTimerRef.current) {
        window.clearInterval(holdRepeatTimerRef.current);
      }
      if (minePointerIdRef.current !== null) {
        minePointerIdRef.current = null;
        lastMineTouchPosRef.current = null;
        onTouchMineStopRef.current?.();
      }
    };
  }, []);

  useEffect(() => {
    if (safeBreakLock && minePointerIdRef.current !== null) {
      minePointerIdRef.current = null;
      lastMineTouchPosRef.current = null;
      onTouchMineStopRef.current?.();
    }
  }, [safeBreakLock]);

  const stopHoldRepeat = () => {
    if (holdRepeatTimerRef.current !== null) {
      window.clearInterval(holdRepeatTimerRef.current);
      holdRepeatTimerRef.current = null;
    }
  };

  const bindHoldRepeat = (action: () => void) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      e.preventDefault();
      lastTouchFireRef.current = performance.now();
      action();
      stopHoldRepeat();
      holdRepeatTimerRef.current = window.setInterval(() => {
        action();
      }, 240);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      stopHoldRepeat();
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      stopHoldRepeat();
    },
    onPointerLeave: () => {
      stopHoldRepeat();
    },
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (performance.now() - lastTouchFireRef.current < 450) return;
      action();
    },
  });

  const bindInstantTap = (action: () => void) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (e.pointerType !== 'mouse') {
        e.preventDefault();
        lastTouchFireRef.current = performance.now();
        action();
      }
    },
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (performance.now() - lastTouchFireRef.current < 450) return;
      action();
    },
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        if (e.code === 'Escape' && chatOpen) {
          setChatOpen(false);
        }
        return;
      }
      if (e.code === 'KeyH') {
        setHudMinimized((v) => !v);
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        setDrawerSection('machines');
        setMachineDrawerOpen((v) => !v);
      } else if (e.code === 'KeyQ') {
        e.preventDefault();
        onOpenFtbQuests();
      } else if (e.code === 'KeyJ') {
        e.preventDefault();
        onOpenJeiExplorer();
      } else if (
        e.code === 'KeyB' &&
        world.mapType !== 'skyblock' &&
        world.mapType !== 'oneblock' &&
        world.mapType !== 'lobby'
      ) {
        e.preventDefault();
        onOpenWaystones();
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        onEatRation();
      } else if (e.code === 'KeyO') {
        e.preventDefault();
        onOpenGameHub();
      } else if (e.code === 'KeyL') {
        e.preventDefault();
        onOpenClaims();
      } else if (e.code === 'KeyK') {
        e.preventDefault();
        onOpenRpgCharacter();
      } else if (e.code === 'KeyZ') {
        e.preventDefault();
        onCastSpell(0);
      } else if (e.code === 'KeyX') {
        e.preventDefault();
        onCastSpell(1);
      } else if (e.code === 'KeyC') {
        e.preventDefault();
        onCastSpell(2);
      } else if (e.code === 'KeyV') {
        e.preventDefault();
        onCastSpell(3);
      } else if (e.code === 'KeyT') {
        e.preventDefault();
        setChatOpen(true);
        window.setTimeout(() => chatInputRef.current?.focus(), 20);
      } else if (e.code === 'Slash' && !e.shiftKey) {
        e.preventDefault();
        setChatDraft('/');
        setChatOpen(true);
        window.setTimeout(() => {
          const el = chatInputRef.current;
          if (el) {
            el.focus();
            el.setSelectionRange(el.value.length, el.value.length);
          }
        }, 20);
      } else if (e.code === 'Slash' && e.shiftKey) {
        e.preventDefault();
        setShowControlsGuide((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    chatOpen,
    world.mapType,
    onEatRation,
    onOpenClaims,
    onOpenRpgCharacter,
    onOpenGameHub,
    onOpenFtbQuests,
    onOpenJeiExplorer,
    onOpenWaystones,
    onCastSpell,
  ]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages.length, chatOpen]);

  const handleSubmitChat = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = chatDraft.trim();
    if (!cleaned) {
      setChatOpen(false);
      return;
    }
    onSendChat(cleaned);
    setChatDraft('');
    setChatOpen(false);
  };

  const handleQuickCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(world.inviteCode);
      setCopiedCodeQuick(true);
      window.setTimeout(() => setCopiedCodeQuick(false), 1800);
    } catch {
      onOpenMultiplayer();
    }
  };

  const isSkyblock = world.mapType === 'skyblock';
  const selectedItemId = character.hotbar[character.selectedSlot];
  const selectedItemMeta = selectedItemId ? ITEMS[selectedItemId] : null;
  const pickMeta = getPickaxeMeta(character.pickaxeTier);
  const miningMode: MiningGadgetMode = character.miningGadgetMode || 'single_1x1';
  const buildingMode: BuildingGadgetMode = character.buildingGadgetMode || 'single';

  const totalMeItems = Object.values(world.storageInventory || {}).reduce(
    (acc, q) => acc + (q || 0),
    0
  );
  const netFe = grid.totalGenKw - grid.totalDemandKw;
  const batteryPct =
    grid.totalMaxEnergy > 0
      ? Math.min(100, Math.round((grid.totalStoredEnergy / grid.totalMaxEnergy) * 100))
      : 0;

  // WAILA / Jade Target Inspector Data
  const hoveredMachine =
    hoverTarget?.kind === 'machine' && hoverTarget.machineId
      ? world.machines.find((m) => m.id === hoverTarget.machineId) || null
      : null;
  const hoveredMachineNormKind = hoveredMachine ? normalizeMachineKind(hoveredMachine.kind) : null;
  const hoveredMachineSpec = hoveredMachineNormKind ? MACHINE_SPECS[hoveredMachineNormKind] : null;
  const hoveredMachinePowered = hoveredMachine ? Boolean(grid.machinePowered[hoveredMachine.id]) : false;
  const hoveredMachineFe = hoveredMachine
    ? getMachineEffectiveFeStats(hoveredMachine, dayNight.solarEfficiency)
    : null;
  const hoveredMachineIsMine = hoveredMachine
    ? isMachinePlacedByPlayer(hoveredMachine, character.uid, world.ownerId)
    : false;
  const hoveredBlockMeta =
    hoverTarget?.kind === 'block' && hoverTarget.blockKind
      ? ITEMS[hoverTarget.blockKind as ResourceItemId] || null
      : null;
  const hoveredBlockHardness =
    hoverTarget?.kind === 'block' && hoverTarget.blockKind
      ? BLOCK_HARDNESS[hoverTarget.blockKind as TerrainBlockKind] || null
      : null;
  const hasQuarryShrine = activeBuffs.some(
    (b) => b.id === 'shrine_quarry' && b.expiresAtMs > Date.now()
  );
  const bonusHarvestPower = (hasActiveJob(character, 'miner') ? 1 : 0) + (hasQuarryShrine ? 1 : 0);
  const canHarvestHoveredBlock = hoveredBlockHardness
    ? pickMeta.harvestPower + bonusHarvestPower >= hoveredBlockHardness.minPower
    : true;

  const hungerPct = Math.max(
    0,
    Math.min(100, Math.round(((character.hunger ?? 100) / (character.maxHunger ?? 100)) * 100))
  );
  const saturationPct = Math.max(0, Math.min(100, Math.round(character.saturation ?? 60)));
  const healthHearts = Math.max(0, Math.min(10, Math.ceil((character.health / Math.max(1, character.maxHealth)) * 10)));
  const hungerShanks = Math.max(0, Math.min(10, Math.ceil((hungerPct / 100) * 10)));
  const rationCount = countCookedMealsInPool(character.inventory, world.storageInventory);
  const myPlacedMachinesCount = world.machines.filter((m) =>
    isMachinePlacedByPlayer(m, character.uid, world.ownerId)
  ).length;
  const effectiveJobs = getEffectiveActiveJobs(character);
  const activeClassSpec =
    PLAYER_CLASSES.find((c) => c.id === (effectiveJobs[0] || 'crafter')) ||
    PLAYER_CLASSES[5];
  const secondaryClassSpec =
    effectiveJobs[1]
      ? PLAYER_CLASSES.find((c) => c.id === effectiveJobs[1]) || null
      : null;
  const guards = character.hiredGuards || [];
  const standingClaim = findClaimAt(world.claims, playerPos.x, playerPos.z);
  const standingClaimTrusted = standingClaim
    ? isTrustedFriendOnClaim(standingClaim, {
        uid: character.uid,
        displayName: character.characterName,
      })
    : false;
  const standingClaimDims = standingClaim ? getClaimDimensions(standingClaim) : null;
  const myOwnedClaim = world.claims.find((c) => c.ownerId === character.uid) || null;
  const standingTown = findTownAtCoord(world.seed, playerPos.x, playerPos.z, world.mapType);
  const hoveredInTown =
    hoverTarget && (hoverTarget.kind === 'block' || hoverTarget.kind === 'cable')
      ? Boolean(findTownAtCoord(world.seed, hoverTarget.x + 0.5, hoverTarget.z + 0.5, world.mapType))
      : false;
  const miningBlockLabel = mineBlockKind
    ? ITEMS[mineBlockKind as ResourceItemId]?.name || mineBlockKind.replace(/_/g, ' ')
    : 'Block';
  const dimSpec = DIMENSION_SPECS[activeDimension] || DIMENSION_SPECS.overworld;
  const currentBiome = getBiomeAt(world.seed, playerPos.x, playerPos.z);
  const manaPct = Math.max(0, Math.min(100, Math.round((mana / Math.max(1, maxMana)) * 100)));
  const skillPointsAvail = character.skillPoints || 0;
  const equippedSpells: (SpellId | null)[] =
    Array.isArray(character.equippedSpells) && character.equippedSpells.length === 4
      ? character.equippedSpells
      : ['arcane_bolt', null, null, null];
  const spellKeys = ['Z', 'X', 'C', 'V'];

  const visibleChatMessages = chatOpen ? chatMessages.slice(-24) : chatMessages.slice(-4);

  // Dedicated 3D Portal Lobby Sanctuary HUD — strictly walk-through portals with no on-screen text overlays
  if (world.mapType === 'lobby') {
    return (
      <div
        className="pointer-events-none fixed inset-0 h-[100dvh] w-full box-border z-20 flex flex-col justify-end p-3 sm:p-4 select-none"
      >
        {/* Crisp Crosshair in First Person */}
        {cameraMode === 'first' && (
          <div
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10"
            aria-hidden="true"
          >
            <div className="relative w-5 h-5">
              <div className="absolute left-1/2 top-0 h-1.5 w-[2px] -translate-x-1/2 bg-white/90" />
              <div className="absolute left-1/2 bottom-0 h-1.5 w-[2px] -translate-x-1/2 bg-white/90" />
              <div className="absolute top-1/2 left-0 w-1.5 h-[2px] -translate-y-1/2 bg-white/90" />
              <div className="absolute top-1/2 right-0 w-1.5 h-[2px] -translate-y-1/2 bg-white/90" />
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-1 rounded-full bg-[#f59e0b]" />
            </div>
          </div>
        )}

        {/* Mobile Dual Thumbsticks in 3D Lobby (Move + Smooth Look) */}
        {showMobileControls && (
          <div className="w-full flex items-end justify-between pb-2 px-1">
            <div className="pointer-events-auto">
              <TouchJoystick
                mode="move"
                onMove={onTouchMove}
                compact={isLandscapePhone}
                smallPhone={isSmallPhone}
                tablet={isTablet}
                sizePreset={thumbstickSize}
              />
            </div>
            <div className="pointer-events-auto">
              <TouchJoystick
                mode="look"
                onLookVelocity={onTouchLookVelocity}
                compact={isLandscapePhone}
                smallPhone={isSmallPhone}
                tablet={isTablet}
                sizePreset={thumbstickSize}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`pointer-events-none fixed inset-0 h-[100dvh] w-full box-border z-20 flex flex-col justify-between overflow-hidden ${
        isCompactPhone
          ? 'pt-[calc(0.35rem+env(safe-area-inset-top,0px))] pb-[calc(0.35rem+env(safe-area-inset-bottom,0px))] pl-[calc(0.35rem+env(safe-area-inset-left,0px))] pr-[calc(0.35rem+env(safe-area-inset-right,0px))]'
          : 'pt-[calc(0.5rem+env(safe-area-inset-top,0px))] pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] pl-[calc(0.5rem+env(safe-area-inset-left,0px))] pr-[calc(0.5rem+env(safe-area-inset-right,0px))] md:pt-[calc(1rem+env(safe-area-inset-top,0px))] md:pb-[calc(1rem+env(safe-area-inset-bottom,0px))] md:pl-[calc(1rem+env(safe-area-inset-left,0px))] md:pr-[calc(1rem+env(safe-area-inset-right,0px))]'
      } select-none`}
    >
      {/* 10-Phase OneBlock Progression Readout (Top-Center, Zero-Pill) */}
      {world.mapType === 'oneblock' && (() => {
        const ob = world.oneBlockState || createInitialOneBlockState();
        const phase = getOneBlockPhaseForCount(ob.blocksMined);
        const nextPhase = ONEBLOCK_PHASES.find((p) => p.phase === phase.phase + 1) || null;
        const phaseStart = phase.minBlocks;
        const phaseEnd = phase.nextPhaseBlocks ?? phase.minBlocks + 100;
        const phasePct = nextPhase
          ? Math.min(100, Math.round(((ob.blocksMined - phaseStart) / Math.max(1, phaseEnd - phaseStart)) * 100))
          : 100;
        const blocksToChest = Math.max(1, (ob.nextChestAt || ob.blocksMined + 15) - ob.blocksMined);
        return (
          <div className="pointer-events-none fixed top-[calc(3.1rem+env(safe-area-inset-top,0px))] md:top-3 left-1/2 -translate-x-1/2 z-20 w-[min(92vw,310px)]">
            <div className="ftb-panel bg-[#141922]/92 px-2.5 sm:px-3 py-1 sm:py-1.5 border border-[#38bdf8]/50">
              <div className="flex items-center justify-between gap-2 font-mono text-[10px] sm:text-[11px] tabular-nums">
                <span className="font-bold truncate" style={{ color: phase.accentColor }}>
                  {phase.title}
                </span>
                <span className="text-[#cbd5e1] shrink-0">
                  {ob.blocksMined.toLocaleString()} mined
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full bg-[#0b0f17] border border-white/10 overflow-hidden">
                <div
                  className="h-full transition-[width] duration-150"
                  style={{ width: `${phasePct}%`, backgroundColor: phase.accentColor }}
                />
              </div>
              <div className="mt-1 flex items-center justify-between font-mono text-[9px] text-[#94a3b8] tabular-nums">
                <span className="truncate">
                  {nextPhase ? `Next: ${nextPhase.shortTitle} (${phaseEnd})` : 'Max FTB Ultimate & Draconic Phase'}
                </span>
                <span className="text-[#fbbf24] shrink-0">Chest in {blocksToChest}</span>
              </div>
            </div>
          </div>
        );
      })()}
      {/* Survival Combat Hurt Vignette Flash */}
      {playerHurtFlash && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 border-[6px] border-[#ef4444]/80 bg-[#ef4444]/18 transition-opacity"
        />
      )}

      {/* Environmental Lava / Fire / Underwater Screen Feedback */}
      {(playerHazard?.inLava || playerHazard?.onFire) && (
        <>
          <div
            aria-hidden="true"
            className={`pointer-events-none fixed inset-0 z-20 ${
              playerHazard.headInLava
                ? 'border-[10px] border-[#ff6b1a]/90 bg-[radial-gradient(circle_at_center,rgba(234,88,12,0.28)_0%,rgba(124,29,8,0.68)_100%)]'
                : playerHazard.inLava
                  ? 'border-[8px] border-[#f97316]/85 bg-[radial-gradient(circle_at_center,rgba(234,88,12,0.12)_35%,rgba(194,65,12,0.44)_100%)]'
                  : 'border-[5px] border-[#f59e0b]/70 bg-[#f97316]/14'
            }`}
          />
          <div className="pointer-events-none fixed bottom-[calc(7.5rem+env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-30 px-3 py-1 rounded-lg bg-[#7c2d12]/92 border border-[#fb923c]/65 text-[#ffedd5] font-mono text-[11px] font-bold tracking-wide">
            {playerHazard.inLava
              ? 'MOLTEN LAVA · -3 HEARTS — SCRAMBLE OUT (SPACE)'
              : 'ON FIRE · -3 HEARTS — JUMP IN WATER TO EXTINGUISH'}
          </div>
        </>
      )}
      {playerHazard?.inWater && !playerHazard?.inLava && !playerHazard?.onFire && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-20 ${
            playerHazard.headInWater
              ? 'border-[6px] border-[#0284c7]/55 bg-[radial-gradient(circle_at_center,rgba(14,116,144,0.18)_20%,rgba(7,60,96,0.52)_100%)]'
              : 'border-[3px] border-[#38bdf8]/40 bg-[#0ea5e9]/10'
          }`}
        />
      )}
      {(playerHazard?.headInWater || (playerHazard?.oxygen ?? 100) < 100) &&
        !playerHazard?.inLava &&
        effectiveMode === 'survival' && (
          <div
            aria-label={`Breath ${playerHazard?.oxygen ?? 100}%`}
            className="pointer-events-none fixed bottom-[calc(7.5rem+env(safe-area-inset-bottom,0px))] sm:bottom-[calc(8rem+env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1"
          >
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#082f49]/90 border border-[#38bdf8]/50 shadow-[0_3px_10px_rgba(0,0,0,0.55)]">
              <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#bae6fd] mr-0.5">
                Air
              </span>
              {Array.from({ length: 10 }, (_, idx) => {
                const oxy = playerHazard?.oxygen ?? 100;
                const threshold = (idx + 1) * 10;
                const full = oxy >= threshold;
                const half = !full && oxy >= threshold - 5;
                return (
                  <span
                    key={idx}
                    className={`inline-block w-2.5 h-2.5 rounded-full border ${
                      full
                        ? 'bg-[#38bdf8] border-[#e0f2fe] shadow-[inset_-1px_-1px_2px_rgba(2,132,199,0.9),inset_1px_1px_2px_rgba(255,255,255,0.85)]'
                        : half
                          ? 'bg-[#0ea5e9]/55 border-[#7dd3fc]'
                          : 'bg-transparent border-[#38bdf8]/35'
                    }`}
                  />
                );
              })}
            </div>
            {(playerHazard?.oxygen ?? 100) <= 25 && (
              <div className="px-2.5 py-0.5 rounded bg-[#7f1d1d]/92 border border-[#fca5a5]/55 text-[#fee2e2] font-mono text-[10px] font-bold tracking-wide">
                LOW OXYGEN — SWIM UP (SPACE)
              </div>
            )}
          </div>
        )}

      {/* Crisp Precision First-Person Crosshair */}
      {cameraMode === 'first' && (
        <div
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10"
          aria-hidden="true"
        >
          <div className="relative w-5 h-5">
            <div className="absolute left-1/2 top-0 h-1.5 w-[2px] -translate-x-1/2 bg-white/90 shadow-[0_0_4px_rgba(0,0,0,0.95)]" />
            <div className="absolute left-1/2 bottom-0 h-1.5 w-[2px] -translate-x-1/2 bg-white/90 shadow-[0_0_4px_rgba(0,0,0,0.95)]" />
            <div className="absolute top-1/2 left-0 w-1.5 h-[2px] -translate-y-1/2 bg-white/90 shadow-[0_0_4px_rgba(0,0,0,0.95)]" />
            <div className="absolute top-1/2 right-0 w-1.5 h-[2px] -translate-y-1/2 bg-white/90 shadow-[0_0_4px_rgba(0,0,0,0.95)]" />
            <div
              className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-1 rounded-full ${
                mineProgress > 0
                  ? 'bg-[#f59e0b]'
                  : miningMode === 'bore_3x3'
                    ? 'bg-[#f59e0b]'
                    : 'bg-[#22d3ee]'
              }`}
            />
          </div>
        </div>
      )}

      {/* Hold-to-Mine Progress Feedback: Radial Ring at Touch Point on Mobile, Bar below Crosshair on Desktop */}
      {mineProgress > 0 && mineScreenPos ? (
        <div
          className="fixed pointer-events-none z-30 flex flex-col items-center gap-1"
          style={{
            left: Math.max(44, Math.min((typeof window !== 'undefined' ? window.innerWidth : 400) - 44, mineScreenPos.x)),
            top: Math.max(54, Math.min((typeof window !== 'undefined' ? window.innerHeight : 700) - 54, mineScreenPos.y - 26)),
            transform: 'translate(-50%, -50%)',
          }}
          aria-hidden="true"
        >
          <div className="relative w-14 h-14 flex items-center justify-center">
            <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
              <circle
                cx="28"
                cy="28"
                r="22"
                fill="rgba(8,12,20,0.52)"
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="4"
              />
              <circle
                cx="28"
                cy="28"
                r="22"
                fill="none"
                stroke={mineProgress > 0.65 ? '#ef4444' : '#f59e0b'}
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 22}
                strokeDashoffset={2 * Math.PI * 22 * (1 - Math.max(0, Math.min(1, mineProgress)))}
              />
            </svg>
            <Pickaxe className="w-4 h-4 text-white absolute drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]" />
          </div>
          <span className="font-mono text-[10px] font-bold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.98)] whitespace-nowrap">
            {miningBlockLabel}
          </span>
        </div>
      ) : mineProgress > 0 ? (
        <div
          className="fixed left-1/2 top-[calc(50%+22px)] -translate-x-1/2 pointer-events-none z-20 flex flex-col items-center gap-1"
          aria-hidden="true"
        >
          <div className="w-28 h-2 rounded-full bg-black/70 border border-white/25 overflow-hidden shadow-[0_2px_8px_rgba(0,0,0,0.7)]">
            <div
              className={`h-full transition-[width] duration-75 ${
                mineProgress > 0.65 ? 'bg-[#ef4444]' : 'bg-[#f59e0b]'
              }`}
              style={{ width: `${Math.min(100, Math.round(mineProgress * 100))}%` }}
            />
          </div>
          <span className="font-mono text-[10px] font-semibold text-white/95 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
            Mining {miningBlockLabel}…
          </span>
        </div>
      ) : null}

      {/* TOP ROW: Ultra-Clean Mobile (Bag + Menu Only) OR Desktop Telemetry Strip + Action Dock */}
      <div className="flex flex-row items-start justify-between gap-1.5 sm:gap-2 relative w-full min-w-0">
        {/* TOP-LEFT: Desktop Telemetry Strip + On-Demand Info/Machines Drawers (Hidden on Ultra-Clean Mobile during gameplay) */}
        <div
          className={`pointer-events-auto flex flex-col gap-1 min-w-0 ${
            isUltraCleanMobile ? '' : isCompactPhone ? 'max-w-[46vw]' : 'max-w-[360px]'
          }`}
        >
          {!isUltraCleanMobile && (
          <>
          <div
            className={`hud-glass rounded-xl flex items-center justify-between min-w-0 font-mono tabular-nums text-[11px] ${
              isCompactPhone ? 'px-1.5 py-0.5 gap-1' : 'px-2.5 py-1.5 gap-2'
            }`}
          >
            <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 overflow-hidden">
              {!isCompactPhone && (
                <>
                  <span className="font-display text-xs font-bold text-white truncate max-w-[110px]">
                    {world.name}
                  </span>
                  <span className="text-[#475569] shrink-0" aria-hidden="true">
                    ·
                  </span>
                </>
              )}

              <span
                className={`inline-flex items-center gap-1 shrink-0 ${
                  dayNight.isBloodMoon ? 'text-[#f87171] font-bold' : 'text-[#cbd5e1]'
                }`}
                title={`Day ${dayNight.minecraftDay || 1} · ${dayNight.clockLabel || (dayNight.isNight ? 'Night' : 'Day')} · ${dayNight.weather.label}${
                  worldThreat
                    ? ` · ${worldThreat.shortLabel} (${worldThreat.label})${worldThreat.isGracePeriod ? ` · Safe Grace (${worldThreat.graceDaysRemaining}d)` : ` · Blood Moon: Night ${worldThreat.nextBloodMoonDay}`}`
                    : ''
                }`}
              >
                {dayNight.isNight ? (
                  <Moon
                    className={`w-3 h-3 shrink-0 ${
                      dayNight.isBloodMoon ? 'text-[#ef4444]' : 'text-[#38bdf8]'
                    }`}
                  />
                ) : (
                  <Sun className="w-3 h-3 shrink-0 text-[#f59e0b]" />
                )}
                <span className="text-[10px] sm:text-[11px]">
                  {dayNight.isBloodMoon
                    ? 'Blood'
                    : dayNight.clockLabel || (dayNight.isNight ? 'Night' : 'Day')}
                </span>
              </span>

              {!isSmallPhone && (
                <>
                  <span className="text-[#475569] shrink-0" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className="text-[#94a3b8] text-[10px] sm:text-[11px] shrink-0"
                    title="Altitude / Depth (-255 to +255)"
                  >
                    Y:{Math.floor(playerPos.y)}
                  </span>
                </>
              )}

              {!isCompactPhone && (
                <>
                  <span className="text-[#475569] shrink-0" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#fbbf24] text-[10px] sm:text-[11px] shrink-0">
                    {character.credits.toLocaleString()}c
                  </span>
                </>
              )}

              {activeDimension !== 'overworld' && (
                <>
                  <span className="text-[#475569] shrink-0" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className="text-[10px] font-semibold shrink-0 truncate"
                    style={{ color: dimSpec.accentColor }}
                  >
                    {dimSpec.shortName}
                  </span>
                </>
              )}

              {effectiveMode === 'peaceful' && !isCompactPhone && (
                <>
                  <span className="text-[#475569] shrink-0" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[10px] font-semibold text-[#fde68a] shrink-0">
                    Creative
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              {!effectiveHudMinimized && (
                <button
                  type="button"
                  onClick={() => {
                    setDetailsOpen((v) => {
                      const next = !v;
                      if (next) setMenuOpen(false);
                      return next;
                    });
                  }}
                  title={detailsOpen ? 'Collapse World Info' : 'Expand World Info & Quick Actions'}
                  aria-label={detailsOpen ? 'Collapse World Info' : 'Expand World Info'}
                  className={`min-h-[32px] min-w-[32px] sm:min-h-[28px] sm:min-w-[28px] p-1 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
                    detailsOpen
                      ? 'bg-[#22d3ee]/20 text-[#22d3ee]'
                      : 'text-[#94a3b8] hover:text-white hover:bg-white/10'
                  }`}
                >
                  {detailsOpen ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => setHudMinimized((v) => !v)}
                title={effectiveHudMinimized ? 'Show HUD (H)' : 'Hide HUD (H)'}
                aria-label={effectiveHudMinimized ? 'Show HUD' : 'Hide HUD'}
                className="min-h-[32px] min-w-[32px] sm:min-h-[28px] sm:min-w-[28px] p-1 rounded-lg inline-flex items-center justify-center text-[#94a3b8] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                {effectiveHudMinimized ? (
                  <Eye className="w-3.5 h-3.5" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Subtle single-line location / claim context strip only when standing inside a Town, Claim, or Co-op */}
          {!effectiveHudMinimized && !detailsOpen && (standingTown || standingClaim || isMultiplayer) && (
            <div className="flex items-center gap-2 px-1 text-[10px] font-mono text-[#cbd5e1] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              {standingTown ? (
                <button
                  type="button"
                  onClick={() =>
                    standingTown.isHardVillage
                      ? onOpenWaystones()
                      : onOpenClassWorkersTrade('trade')
                  }
                  className={`inline-flex items-center gap-1 font-semibold cursor-pointer hover:underline ${
                    standingTown.isHardVillage ? 'text-[#fca5a5]' : 'text-[#6ee7b7]'
                  }`}
                >
                  {standingTown.isHardVillage ? (
                    <Skull className="w-3 h-3 shrink-0" />
                  ) : (
                    <ShieldCheck className="w-3 h-3 shrink-0" />
                  )}
                  <span className="truncate max-w-[180px]">
                    {standingTown.isMainSpawn ? 'Spawn Sanctuary' : standingTown.name}
                  </span>
                </button>
              ) : standingClaim && standingClaimDims ? (
                <button
                  type="button"
                  onClick={onOpenClaims}
                  className={`inline-flex items-center gap-1 font-semibold cursor-pointer hover:underline ${
                    standingClaimTrusted ? 'text-[#6ee7b7]' : 'text-[#fca5a5]'
                  }`}
                >
                  {standingClaimTrusted ? (
                    <ShieldCheck className="w-3 h-3 shrink-0" />
                  ) : (
                    <Lock className="w-3 h-3 shrink-0" />
                  )}
                  <span className="truncate max-w-[180px]">
                    {standingClaim.label} ({standingClaimDims.sizeX}×{standingClaimDims.sizeZ})
                  </span>
                </button>
              ) : null}

              {isMultiplayer && (
                <button
                  type="button"
                  onClick={onOpenMultiplayer}
                  className="inline-flex items-center gap-1 text-[#22d3ee] hover:underline cursor-pointer shrink-0"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      mpStatus === 'connected'
                        ? 'bg-[#10b981]'
                        : mpStatus === 'reconnecting'
                          ? 'bg-[#f59e0b]'
                          : 'bg-[#ef4444]'
                    }`}
                  />
                  <span>{world.inviteCode}</span>
                  <span className="text-[#94a3b8]">({remotePlayers.length})</span>
                </button>
              )}
            </div>
          )}

          {/* Expandable World Info & Status Drawer (Bottom Sheet on Portrait & Landscape Phones, Floating Card on Desktop) */}
          {!effectiveHudMinimized && detailsOpen && (
            <>
              {isCompactPhone && (
                <div
                  className="fixed inset-0 z-30 bg-black/55"
                  onClick={() => setDetailsOpen(false)}
                />
              )}
              <div
                className={
                  isCompactPhone
                    ? 'fixed inset-x-0 bottom-0 z-40 hud-glass rounded-t-2xl p-3.5 pb-[calc(0.85rem+env(safe-area-inset-bottom,0px))] space-y-2 text-xs w-full max-h-[86dvh] overflow-y-auto overscroll-contain touch-pan-y'
                    : 'static z-40 hud-glass rounded-xl p-3 space-y-2.5 text-xs w-[min(19.5rem,calc(100vw-1rem))] max-h-[calc(100dvh-8.5rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))] overflow-y-auto overscroll-contain touch-pan-y'
                }
              >
                {isCompactPhone && !isLandscapePhone && (
                  <div className="mobile-sheet-handle -mt-1 mb-1" aria-hidden="true" />
                )}
                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2 sm:pb-1.5">
                  <div className="min-w-0">
                    <div className="font-display text-sm sm:text-xs font-bold text-white truncate">
                      {world.name}
                      {isSkyblock ? ' · Skyblock' : ''}
                    </div>
                    <div className="font-mono text-[10px] text-[#94a3b8] flex items-center gap-1.5">
                      <span>
                        Day {dayNight.minecraftDay || 1} · {dayNight.clockLabel || '12:00'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        {dayNight.weather.kind === 'light_rain' ? (
                          <CloudRain className="w-3 h-3 text-[#38bdf8]" />
                        ) : dayNight.weather.kind === 'fog' ? (
                          <CloudFog className="w-3 h-3 text-[#cbd5e1]" />
                        ) : null}
                        {dayNight.weather.kind === 'clear'
                          ? 'Clear'
                          : `${dayNight.weather.shortLabel} (${Math.round(dayNight.solarEfficiency * 100)}%)`}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailsOpen(false)}
                    aria-label="Close World Info"
                    className="min-h-[40px] min-w-[40px] sm:min-h-[28px] sm:min-w-[28px] p-1 rounded-lg text-[#94a3b8] hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                  </button>
                </div>

              {/* Clean 2-column Telemetry Readout */}
              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono text-[11px] tabular-nums">
                <div
                  className={`flex items-center gap-1.5 font-semibold ${
                    netFe >= 0 ? 'text-[#f59e0b]' : 'text-[#f87171]'
                  }`}
                >
                  <Flame className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    +{grid.totalGenKw}/-{grid.totalDemandKw} FE/t
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onOpenShop('me_terminal');
                    setDetailsOpen(false);
                  }}
                  className="flex items-center gap-1.5 text-[#22d3ee] hover:text-white cursor-pointer text-left"
                >
                  <Cpu className="w-3 h-3 shrink-0" />
                  <span className="truncate">Vault {totalMeItems.toLocaleString()}</span>
                </button>

                <div className="flex items-center gap-1.5 text-[#fde68a]">
                  <Coins className="w-3 h-3 shrink-0 text-[#fbbf24]" />
                  <span>{character.credits.toLocaleString()}c</span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onOpenFtbQuests();
                    setDetailsOpen(false);
                  }}
                  className="flex items-center gap-1.5 text-[#a3e635] hover:text-white cursor-pointer text-left truncate"
                >
                  <BookOpen className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    {getFtbModpackProfile(world.modpackId, world.mapType).shortName} · Lv.{character.level}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenShop('gadgets');
                    setDetailsOpen(false);
                  }}
                  className="flex items-center gap-1.5 text-[#38bdf8] hover:text-white cursor-pointer text-left truncate"
                >
                  <Pickaxe className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    Pwr {pickMeta.harvestPower + bonusHarvestPower} · {pickMeta.name.split(' (')[0]}
                  </span>
                </button>

                {!isSkyblock ? (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenWaystones();
                      setDetailsOpen(false);
                    }}
                    className="flex items-center gap-1.5 font-semibold cursor-pointer text-left truncate"
                    style={{
                      color:
                        activeDimension === 'overworld'
                          ? currentBiome.accentColor
                          : dimSpec.accentColor,
                    }}
                  >
                    <Compass className="w-3 h-3 shrink-0" />
                    <span className="truncate">
                      {activeDimension === 'overworld' ? currentBiome.shortName : dimSpec.shortName}
                    </span>
                  </button>
                ) : (
                  <div className="text-[#94a3b8]">Saturation {saturationPct}%</div>
                )}
              </div>

              {/* Mana & Active Buffs + Optional Battery */}
              <div className="space-y-1.5 pt-1.5 border-t border-white/10 font-mono text-[10px] tabular-nums">
                <div className="flex items-center gap-2">
                  <Wand2 className="w-3 h-3 text-[#38bdf8] shrink-0" />
                  <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-[#38bdf8] transition-all duration-150"
                      style={{ width: `${manaPct}%` }}
                    />
                  </div>
                  <span className="text-[#7dd3fc] shrink-0">
                    {Math.round(mana)}/{Math.round(maxMana)} MP
                  </span>
                </div>
                {grid.totalMaxEnergy > 0 && (
                  <div className="flex items-center gap-2">
                    <Zap className="w-3 h-3 text-[#f59e0b] shrink-0" />
                    <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#f59e0b] transition-all duration-300"
                        style={{ width: `${batteryPct}%` }}
                      />
                    </div>
                    <span className="text-[#fde68a] shrink-0">{batteryPct}% Cap</span>
                  </div>
                )}
                {activeBuffs.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-[#e9d5ff]">
                    {activeBuffs.slice(0, 3).map((b) => (
                      <span key={b.id}>
                        {b.label} {Math.max(1, Math.ceil((b.expiresAtMs - Date.now()) / 1000))}s
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick World Actions Grid */}
              <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-white/10 text-xs sm:text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    if (!myOwnedClaim && !standingTown) onQuickClaimHere();
                    else onOpenClaims();
                    setDetailsOpen(false);
                  }}
                  className={`min-h-[44px] sm:min-h-[34px] rounded-lg px-2.5 py-1.5 font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    !myOwnedClaim && !standingTown
                      ? 'bg-[#10b981] text-[#05140e] hover:bg-[#34d399]'
                      : 'bg-white/6 hover:bg-white/12 text-[#6ee7b7]'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {!myOwnedClaim && !standingTown ? 'Claim Land' : 'Land Claims'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDrawerSection('machines');
                    setMachineDrawerOpen((v) => !v);
                    setDetailsOpen(false);
                  }}
                  className="min-h-[44px] sm:min-h-[34px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-1.5 font-semibold text-[#e2e8f0] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Cpu className="w-3.5 h-3.5 text-[#22d3ee] shrink-0" />
                  <span className="truncate">Machines ({myPlacedMachinesCount})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (onOpenPersonalHelper) onOpenPersonalHelper();
                    else onOpenClassWorkersTrade('guards');
                    setDetailsOpen(false);
                  }}
                  className="min-h-[44px] sm:min-h-[34px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-1.5 font-semibold text-[#34d399] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#34d399] shrink-0" />
                  <span className="truncate">My Helper (1/1)</span>
                </button>

                {onOpenCompanions && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenCompanions();
                      setDetailsOpen(false);
                    }}
                    className="min-h-[44px] sm:min-h-[34px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-1.5 font-semibold text-[#fbbf24] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <PawPrint className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />
                    <span className="truncate">
                      Pets & Mounts{activeTrophyAuraCount > 0 ? ` · ${activeTrophyAuraCount} Aura` : ''}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onOpenJeiExplorer();
                    setDetailsOpen(false);
                  }}
                  className="min-h-[44px] sm:min-h-[34px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-1.5 font-semibold text-[#34d399] inline-flex items-center gap-1.5 cursor-pointer truncate"
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">NEI Recipes</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (onOpenStarterTownShop) onOpenStarterTownShop();
                    else onOpenClassWorkersTrade('trade');
                    setDetailsOpen(false);
                  }}
                  className="min-h-[44px] sm:min-h-[34px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-1.5 font-semibold text-[#fbbf24] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Coins className="w-3.5 h-3.5 shrink-0" />
                  <span>Town Shop</span>
                </button>

                {onOpenPrivateTownVault && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenPrivateTownVault();
                      setDetailsOpen(false);
                    }}
                    className="min-h-[44px] sm:min-h-[34px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-1.5 font-semibold text-[#d8b4fe] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>Private Vault</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onEatRation}
                  className="min-h-[44px] sm:min-h-[34px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-1.5 font-semibold text-[#6ee7b7] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Utensils className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Eat ({rationCount})</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleSafeBreakLock}
                  className={`min-h-[44px] sm:min-h-[34px] rounded-lg px-2.5 py-1.5 font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                    safeBreakLock
                      ? 'bg-[#10b981]/20 text-[#6ee7b7]'
                      : 'bg-white/6 hover:bg-white/12 text-[#cbd5e1]'
                  }`}
                >
                  {safeBreakLock ? <Lock className="w-3.5 h-3.5 shrink-0" /> : <Unlock className="w-3.5 h-3.5 shrink-0" />}
                  <span>{safeBreakLock ? 'Safe: ON' : 'Safe: OFF'}</span>
                </button>

                <button
                  type="button"
                  onClick={onTogglePvp}
                  className={`min-h-[44px] sm:min-h-[34px] rounded-lg px-2.5 py-1.5 font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                    pvpEnabled
                      ? 'bg-[#ef4444]/22 text-[#fca5a5]'
                      : 'bg-white/6 hover:bg-white/12 text-[#cbd5e1]'
                  }`}
                >
                  <Sword className="w-3.5 h-3.5 shrink-0" />
                  <span>{pvpEnabled ? 'PvP: ON' : 'PvP: OFF'}</span>
                </button>

                {onOpenServerPlugins && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenServerPlugins('essentials');
                      setDetailsOpen(false);
                    }}
                    className="col-span-2 min-h-[44px] sm:min-h-[34px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-1.5 font-semibold text-[#e9d5ff] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>Server Plugins &amp; Auctions</span>
                  </button>
                )}

                {isWorldOwner && onOpenServerPlugins && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenServerPlugins('owner_op');
                      setDetailsOpen(false);
                    }}
                    className="col-span-2 min-h-[44px] sm:min-h-[34px] rounded-lg bg-[#f59e0b]/20 hover:bg-[#f59e0b]/30 border border-[#fbbf24]/50 px-2.5 py-1.5 font-semibold text-[#fde68a] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Crown className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />
                    <span>OP Commands (Owner)</span>
                  </button>
                )}
              </div>

              {isMultiplayer && (
                <div className="pt-1.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenMultiplayer();
                      setDetailsOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 text-[#cbd5e1] hover:text-white cursor-pointer truncate"
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        mpStatus === 'connected'
                          ? 'bg-[#10b981]'
                          : mpStatus === 'reconnecting'
                            ? 'bg-[#f59e0b]'
                            : 'bg-[#ef4444]'
                      }`}
                    />
                    <span className="font-mono text-[#22d3ee] font-semibold">
                      {world.inviteCode}
                    </span>
                    <span className="text-[#94a3b8]">· {remotePlayers.length} online</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleQuickCopyCode()}
                    className="min-h-[36px] px-2 text-[11px] font-medium text-[#94a3b8] hover:text-[#22d3ee] cursor-pointer shrink-0 inline-flex items-center gap-1"
                  >
                    {copiedCodeQuick ? (
                      <>
                        <Check className="w-3 h-3 text-[#10b981]" />
                        Copied
                      </>
                    ) : (
                      'Copy'
                    )}
                  </button>
                </div>
              )}
              </div>
            </>
          )}
          </>
          )}

          {/* On-Demand Placed-Machine & Quest Drawer (Only Rendered When Opened via F or Menu) */}
          {!effectiveHudMinimized && machineDrawerOpen && (
            <PlacedMachinesDrawer
              variant="drawer"
              isOpen={machineDrawerOpen}
              activeSection={drawerSection}
              onToggleOpen={() => setMachineDrawerOpen((v) => !v)}
              onChangeSection={(sec) => setDrawerSection(sec)}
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
              onOpenMachineConsole={onOpenMachineConsole}
              onTeleportToMachine={onTeleportToMachine}
              onBatchFuelMyMachines={onBatchFuelMyMachines}
              onBatchCollectMyHoppers={onBatchCollectMyHoppers}
              onBatchToggleMyMachines={onBatchToggleMyMachines}
              onClaimQuestReward={onClaimQuestReward}
              onOpenCraftingTerminal={() => onOpenShop('me_terminal')}
            />
          )}
        </div>

        {/* CRITICAL DRACONIC REACTOR MELTDOWN WARNING BANNER */}
        {!effectiveHudMinimized && (() => {
          const criticalReactor = world.machines.find(
            (m) => m.kind === 'draconic_reactor' && m.draconicReactor?.phase === 'critical'
          );
          if (!criticalReactor || !criticalReactor.draconicReactor) return null;
          return (
            <div className="fixed left-1/2 top-[calc(3.1rem+env(safe-area-inset-top,0px))] md:top-[calc(0.5rem+env(safe-area-inset-top,0px))] -translate-x-1/2 z-30 pointer-events-auto w-[min(460px,94vw)]">
              <button
                type="button"
                onClick={() => onOpenMachineConsole(criticalReactor.id)}
                className="w-full bg-[#450a0a]/95 border-2 border-[#ef4444] px-3 py-1.5 sm:px-3.5 sm:py-2 text-left cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] sm:text-xs font-bold text-[#fecaca] tabular-nums">
                  <span className="text-[#f87171] truncate">DRACONIC REACTOR CRITICAL!</span>
                  <span className="text-[#fbbf24] shrink-0">
                    {criticalReactor.draconicReactor.criticalCountdownSec}s TO MELTDOWN
                  </span>
                </div>
                <div className="text-[10px] font-mono text-[#fca5a5] truncate">
                  Tap for Reactor Console ({criticalReactor.x}, {criticalReactor.y}, {criticalReactor.z}) &amp; Safe Shutdown!
                </div>
              </button>
            </div>
          );
        })()}

        {/* CHAOS ISLAND: DESTRUCTIBLE CHAOS CRYSTALS ACTION BAR */}
        {!effectiveHudMinimized && activeDimension === 'chaos_island' && (
          <div className="fixed left-1/2 top-[calc(3.15rem+env(safe-area-inset-top,0px))] md:top-[calc(5.2rem+env(safe-area-inset-top,0px))] -translate-x-1/2 z-20 pointer-events-auto w-[min(420px,92vw)]">
            <div className="bg-[#1b0b18]/95 border border-[#dc2626]/75 px-2.5 sm:px-3 py-1.5 sm:py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-mono text-[10px] sm:text-[11px] font-bold text-[#fca5a5] tabular-nums truncate">
                  Chaos Island · {aliveChaosCrystals}/4 Crystals Alive
                </div>
                <div className="text-[9px] sm:text-[10px] text-[#e2e8f0] truncate">
                  {aliveChaosCrystals > 0
                    ? 'Guardian shielded (-90% DMG) while Crystals stand!'
                    : 'All Chaos Crystals shattered — Guardian shield BROKEN!'}
                </div>
              </div>
              {aliveChaosCrystals > 0 && onShatterChaosCrystal && (
                <button
                  type="button"
                  onClick={onShatterChaosCrystal}
                  className="min-h-[34px] sm:min-h-[38px] px-2.5 py-1 bg-[#dc2626] hover:bg-[#ef4444] text-white font-mono text-[10px] sm:text-[11px] font-bold shrink-0 cursor-pointer"
                >
                  Shatter
                </button>
              )}
            </div>
          </div>
        )}

        {/* TOP-CENTER: World Boss Health Bar + WAILA Target Inspector */}
        {!effectiveHudMinimized && !isSkyblock && activeBoss && (
          <div className="fixed left-1/2 top-[calc(3.1rem+env(safe-area-inset-top,0px))] md:top-[calc(1rem+env(safe-area-inset-top,0px))] -translate-x-1/2 z-20 pointer-events-none w-[min(420px,92vw)]">
            <div className="waila-hud px-2.5 sm:px-3.5 py-1.5 sm:py-2 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs">
                <span className="font-display font-bold text-[#fca5a5] inline-flex items-center gap-1.5 truncate">
                  <Skull className="w-3.5 h-3.5 text-[#ef4444] shrink-0" />
                  {activeBoss.name}
                </span>
                <span className="font-mono text-[10px] sm:text-[11px] text-white tabular-nums shrink-0">
                  {Math.max(0, Math.round(activeBoss.hp))}/{activeBoss.maxHp} · P{activeBoss.phase}
                </span>
              </div>
              <div className="w-full h-2 sm:h-2.5 rounded-xs bg-[#18121a] border border-[#ef4444]/40 overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    activeBoss.telegraphLabel ? 'bg-[#f59e0b]' : 'bg-[#ef4444]'
                  }`}
                  style={{
                    width: `${Math.max(0, Math.min(100, (activeBoss.hp / Math.max(1, activeBoss.maxHp)) * 100))}%`,
                  }}
                />
              </div>
              {activeBoss.telegraphLabel && (
                <div className="text-[9px] sm:text-[10px] font-mono font-bold text-[#fbbf24] text-center truncate">
                  {activeBoss.telegraphLabel}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TOP-CENTER: Live 3D Dynamic World Event Tracker (Starfall Meteorite / FTB Orbital Supply Pod) */}
        {!effectiveHudMinimized &&
          !isSkyblock &&
          activeWorldEvent &&
          activeWorldEvent.dimensionId === activeDimension && (() => {
            const dist = Math.hypot(
              playerPos.x - (activeWorldEvent.x + 0.5),
              playerPos.z - (activeWorldEvent.z + 0.5)
            );
            const inClaimRange = dist <= 6.5;
            const remSec = Math.max(0, Math.ceil((activeWorldEvent.expiresAtMs - ritualNowMs) / 1000));
            const isMeteor = activeWorldEvent.kind === 'meteorite';
            return (
              <div
                className={`fixed left-1/2 -translate-x-1/2 z-20 pointer-events-auto w-[min(430px,92vw)] ${
                  activeBoss
                    ? 'top-[calc(6.5rem+env(safe-area-inset-top,0px))] md:top-[calc(5.3rem+env(safe-area-inset-top,0px))]'
                    : 'top-[calc(3.1rem+env(safe-area-inset-top,0px))] md:top-[calc(1rem+env(safe-area-inset-top,0px))]'
                }`}
              >
                <div
                  className={`px-2.5 sm:px-3 py-1.5 sm:py-2 border flex items-center justify-between gap-2 ${
                    isMeteor
                      ? 'bg-[#1f1215]/95 border-[#f97316]/75 text-[#fff7ed]'
                      : 'bg-[#0e1b29]/95 border-[#38bdf8]/75 text-[#e0f2fe]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-display font-bold truncate">
                      <span>{isMeteor ? '☄️' : '📦'}</span>
                      <span className="truncate">{activeWorldEvent.title}</span>
                      {!isSmallPhone && (
                        <span className="font-mono text-[10px] opacity-80 shrink-0 tabular-nums">
                          ({activeWorldEvent.x}, {activeWorldEvent.z})
                        </span>
                      )}
                    </div>
                    <div className="text-[9px] sm:text-[10px] font-mono opacity-85 tabular-nums truncate">
                      {inClaimRange
                        ? 'In range — Crack open for FTB loot!'
                        : `${Math.round(dist)}m away · Sky beacon · ${Math.floor(remSec / 60)}m ${String(remSec % 60).padStart(2, '0')}s`}
                    </div>
                  </div>
                  {inClaimRange && onClaimWorldEvent ? (
                    <button
                      type="button"
                      onClick={onClaimWorldEvent}
                      className={`min-h-[34px] px-2.5 sm:px-3 py-1 font-mono text-[10px] sm:text-[11px] font-bold shrink-0 cursor-pointer border ${
                        isMeteor
                          ? 'bg-[#ea580c] hover:bg-[#f97316] border-[#fdba74]/60 text-white'
                          : 'bg-[#0284c7] hover:bg-[#0ea5e9] border-[#7dd3fc]/60 text-white'
                      }`}
                    >
                      Claim{isCompactPhone ? '' : ' (E)'}
                    </button>
                  ) : (
                    <span
                      className={`font-mono text-[10px] sm:text-[11px] font-bold tabular-nums px-1.5 sm:px-2 py-0.5 sm:py-1 border shrink-0 ${
                        isMeteor
                          ? 'border-[#f97316]/40 bg-[#f97316]/15 text-[#fdba74]'
                          : 'border-[#38bdf8]/40 bg-[#38bdf8]/15 text-[#7dd3fc]'
                      }`}
                    >
                      {Math.round(dist)}m
                    </span>
                  )}
                </div>
              </div>
            );
          })()}

        {/* TOP-CENTER: Active Wilderness Challenge Shrine Trial Wave Tracker */}
        {!effectiveHudMinimized && activeShrineTrial && (
          <div
            className={`fixed left-1/2 -translate-x-1/2 z-20 pointer-events-none w-[min(390px,90vw)] ${
              activeBoss || (activeWorldEvent && activeWorldEvent.dimensionId === activeDimension)
                ? 'top-[calc(6.5rem+env(safe-area-inset-top,0px))] md:top-[calc(5.2rem+env(safe-area-inset-top,0px))]'
                : 'top-[calc(3.1rem+env(safe-area-inset-top,0px))] md:top-[calc(1rem+env(safe-area-inset-top,0px))]'
            }`}
          >
            <div
              className="px-3 py-2 border bg-[#111624]/95 text-[#f8fafc] flex items-center justify-between gap-2"
              style={{ borderColor: activeShrineTrial.accentHex }}
            >
              <div className="min-w-0">
                <div className="font-display text-xs font-bold truncate">
                  {activeShrineTrial.shrineName}
                </div>
                <div className="font-mono text-[10px] text-[#cbd5e1] tabular-nums">
                  Wave {activeShrineTrial.currentWave}/{activeShrineTrial.totalWaves} ·{' '}
                  {activeShrineTrial.remainingGuardians} guardian
                  {activeShrineTrial.remainingGuardians === 1 ? '' : 's'} remaining
                </div>
              </div>
              <span
                className="font-mono text-[10px] font-bold px-2 py-0.5 border shrink-0"
                style={{
                  borderColor: activeShrineTrial.accentHex,
                  color: activeShrineTrial.accentHex,
                }}
              >
                TIER {activeShrineTrial.tier}
              </span>
            </div>
          </div>
        )}

        {/* TOP-CENTER: Live 3D World Draconic Ritual Infusion Progress Tracker */}
        {!effectiveHudMinimized && activeDraconicRituals.length > 0 && (() => {
          const primaryRitual = activeDraconicRituals[0];
          const p01 = Math.max(
            0,
            Math.min(
              1,
              (ritualNowMs - primaryRitual.startedAtMs) / Math.max(1000, primaryRitual.durationMs)
            )
          );
          const pct = Math.round(p01 * 100);
          const phase = getDraconicFusionPhaseLabel(p01);
          const remSec = Math.max(
            0,
            (primaryRitual.startedAtMs + primaryRitual.durationMs - ritualNowMs) / 1000
          );
          return (
            <div
              className={`fixed left-1/2 -translate-x-1/2 z-20 pointer-events-auto w-[min(420px,92vw)] ${
                activeBoss && !isSkyblock
                  ? 'top-[calc(6.5rem+env(safe-area-inset-top,0px))] md:top-[calc(5.2rem+env(safe-area-inset-top,0px))]'
                  : 'top-[calc(3.1rem+env(safe-area-inset-top,0px))] md:top-[calc(1rem+env(safe-area-inset-top,0px))]'
              }`}
            >
              <button
                type="button"
                onClick={() => onOpenDraconicRituals?.(primaryRitual.machineId)}
                className="w-full text-left bg-[#10111a]/95 border border-[#f97316]/75 hover:border-[#facc15] px-2.5 sm:px-3.5 py-1.5 sm:py-2 space-y-1 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs">
                  <span className="font-display font-bold text-[#fed7aa] inline-flex items-center gap-1.5 truncate">
                    <Flame className="w-3.5 h-3.5 text-[#f97316] shrink-0" />
                    <span className="truncate">{primaryRitual.recipeName}</span>
                  </span>
                  <span className="font-mono text-[10px] sm:text-[11px] font-bold text-[#facc15] tabular-nums shrink-0">
                    {pct}% · {remSec.toFixed(1)}s
                  </span>
                </div>
                <div className="w-full h-1.5 sm:h-2 bg-[#1c1f2e] border border-[#f97316]/40 overflow-hidden">
                  <div
                    className="h-full transition-all duration-150"
                    style={{
                      width: `${pct}%`,
                      background: 'linear-gradient(90deg, #ef4444 0%, #f97316 55%, #facc15 100%)',
                    }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-[9px] sm:text-[10px] font-mono text-[#94a3b8] tabular-nums">
                  <span className="truncate">
                    Phase {phase.index + 1}/4 · {phase.shortLabel}
                    {activeDraconicRituals.length > 1
                      ? ` · +${activeDraconicRituals.length - 1} more`
                      : ''}
                  </span>
                  <span className="shrink-0 text-[#cbd5e1]">
                    ({primaryRitual.x}, {primaryRitual.y}, {primaryRitual.z})
                  </span>
                </div>
              </button>
            </div>
          );
        })()}

        {/* MOBILE COMPACT WAILA STRIP (Disabled in Ultra-Clean Mobile HUD to keep 3D world unobstructed) */}
        {!effectiveHudMinimized &&
          !isUltraCleanMobile &&
          !isLandscapePhone &&
          !menuOpen &&
          !detailsOpen &&
          !chatOpen &&
          !(activeWorldEvent && activeWorldEvent.dimensionId === activeDimension) &&
          activeDraconicRituals.length === 0 &&
          world.mapType !== 'oneblock' &&
          hoverTarget && (
            <div
              className={`flex md:hidden fixed left-1/2 -translate-x-1/2 z-20 pointer-events-none max-w-[92vw] ${
                activeBoss && !isSkyblock
                  ? 'top-[calc(6.6rem+env(safe-area-inset-top,0px))]'
                  : 'top-[calc(3.15rem+env(safe-area-inset-top,0px))]'
              }`}
            >
              <div className="hud-glass rounded-lg px-2.5 py-1 flex items-center gap-2 text-[11px] font-mono max-w-full">
                {hoverTarget.kind === 'machine' && hoveredMachine && hoveredMachineSpec ? (
                  <>
                    <span className="font-display font-bold text-white truncate max-w-[140px]">
                      {hoveredMachineSpec.name}
                    </span>
                    <span aria-hidden="true" className="text-[#475569]">·</span>
                    <span
                      className={`shrink-0 font-semibold ${
                        hoveredMachinePowered ? 'text-[#10b981]' : 'text-[#f87171]'
                      }`}
                    >
                      {getFtbRemakeSystemGroup(hoveredMachine.kind) === 'create'
                        ? hoveredMachine.overstressed
                          ? 'STALLED'
                          : `${hoveredMachine.kineticRpm || 0} RPM`
                        : getFtbRemakeSystemGroup(hoveredMachine.kind) === 'ae2_deep'
                          ? `${hoveredMachine.ae2ChannelUsed || 0}/${hoveredMachine.ae2ChannelMax || 8} ch`
                          : getFtbRemakeSystemGroup(hoveredMachine.kind) === 'botania'
                            ? `${Math.round(hoveredMachine.manaStored || 0)} M`
                            : hoveredMachine.kind === 'reactor_controller'
                              ? `${hoveredMachine.coreTempC || 25}°C`
                              : hoveredMachine.turtleRole
                                ? hoveredMachine.turtleRunning
                                  ? 'RUN'
                                  : 'IDLE'
                                : hoveredMachinePowered
                                  ? 'ON'
                                  : 'OFF'}
                    </span>
                  </>
                ) : hoverTarget.kind === 'mob' ? (
                  <span className="font-display font-bold text-[#fca5a5] truncate">
                    Hostile Mob · Tap Hit
                  </span>
                ) : hoverTarget.kind === 'animal' ? (
                  <span className="font-display font-bold text-[#86efac] truncate">
                    {hoverTarget.animalName || 'Animal'}
                  </span>
                ) : hoverTarget.kind === 'player' ? (
                  <span className="font-display font-bold text-white truncate">
                    {hoverTarget.playerName || 'Player'}
                  </span>
                ) : hoverTarget.kind === 'trade_shop' ||
                  hoverTarget.kind === 'supply_shop' ||
                  hoverTarget.kind === 'raid_vault' ? (
                  <span className="font-display font-bold text-[#fbbf24] truncate">
                    {hoverTarget.shopName || 'Shop'} · Tap Use
                  </span>
                ) : (
                  <span className="font-display font-semibold text-[#e2e8f0] truncate max-w-[200px]">
                    {hoveredBlockMeta?.name || hoverTarget.blockKind || 'Block'}
                  </span>
                )}
              </div>
            </div>
          )}

        {/* TOP-CENTER: Classic Modded Minecraft WAILA Target Inspector (Zero backdrop-filter) */}
        {!effectiveHudMinimized && !isLandscapePhone && !menuOpen && !detailsOpen && hoverTarget && (
          <div
            className={`hidden md:flex fixed left-1/2 -translate-x-1/2 z-20 pointer-events-none ${
              activeBoss && !isSkyblock
                ? 'top-[calc(5rem+env(safe-area-inset-top,0px))]'
                : 'top-[calc(1rem+env(safe-area-inset-top,0px))]'
            }`}
          >
            <div className="waila-hud px-3.5 py-2 min-w-[250px] max-w-[400px]">
              {hoverTarget.kind === 'trade_shop' ? (
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-bold text-[#fbbf24]">
                      {hoverTarget.shopName || 'Starter Town Resource & Tool Shop'}
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-[#34d399]">
                      STARTER TOWN
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-[#cbd5e1]">
                    Basic Resources · Starter Tools · Raw Surplus Sell
                  </div>
                  <div className="text-[10px] italic text-[#93c5fd]">
                    FTB Ultimate Starter Town · Click or press E
                  </div>
                </div>
              ) : hoverTarget.kind === 'supply_shop' ? (
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-bold text-[#c084fc]">
                      {hoverTarget.shopName || 'Private Personal Town Vault Chest'}
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-[#34d399]">
                      PRIVATE TO YOU
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-[#cbd5e1]">
                    Only you can see or access items stored inside
                  </div>
                  <div className="text-[10px] italic text-[#d8b4fe]">
                    EnderStorage / Town Vault · Click or press E
                  </div>
                </div>
              ) : hoverTarget.kind === 'raid_vault' ? (
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-bold text-[#fca5a5]">
                      {hoverTarget.shopName || 'Stronghold Raid Vault'}
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-[#ef4444]">
                      HARD RAID STRONGHOLD · HOSTILE
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-[#cbd5e1]">
                    {hoverTarget.townName || 'Hard Raid Village Stronghold'}
                  </div>
                  <div className="text-[10px] text-[#fbbf24]">
                    Click or press E to Plunder Raid Vault (+460 Coins, +320 XP, Cobaltite &amp; Epic Loot Bag)
                  </div>
                </div>
              ) : hoverTarget.kind === 'player' ? (
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-bold text-white truncate">
                      {hoverTarget.playerName || 'Player'}
                    </span>
                    <span
                      className={`font-mono text-[10px] font-semibold shrink-0 ${
                        hoverTarget.playerPvpEnabled ? 'text-[#f87171]' : 'text-[#34d399]'
                      }`}
                    >
                      {hoverTarget.playerPvpEnabled ? 'PVP ON' : 'PVP OFF'}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-[#cbd5e1]">
                    {standingTown
                      ? 'Inside Safe Zone — Non-PvP Sanctuary'
                      : hoverTarget.playerPvpEnabled && pvpEnabled
                        ? 'Both Players PvP ON · Click to Duel!'
                        : !pvpEnabled
                          ? 'Your PvP is OFF — Enable PvP to Duel'
                          : 'Target PvP is OFF — Cannot Attack Player'}
                  </div>
                  <div className="text-[10px] text-[#94a3b8]">
                    {standingTown
                      ? 'Safe Zone Active — Hostile mobs & PvP cannot harm you here'
                      : 'Mutual opt-in required for PvP · Mobs attack outside safe zones'}
                  </div>
                </div>
              ) : hoverTarget.kind === 'animal' ? (
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-bold text-[#86efac] truncate">
                      {hoverTarget.animalName || 'Farm Animal'}
                    </span>
                    <span className="font-mono text-[10px] text-[#cbd5e1] tabular-nums shrink-0">
                      HP {hoverTarget.animalHp ?? 10}/{hoverTarget.animalMaxHp ?? 10}
                      {hoverTarget.animalSheared ? ' · Sheared' : ''}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#94a3b8]">
                    R-Click: Feed / Breed{hoverTarget.animalKind === 'sheep' ? ' / Shear Wool' : ''} · L-Click: Harvest
                  </div>
                </div>
              ) : hoverTarget.kind === 'machine' && hoveredMachine && hoveredMachineSpec ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-xs border border-white/25 shrink-0"
                        style={{ backgroundColor: ITEMS[hoveredMachineNormKind!]?.color || '#22d3ee' }}
                      />
                      <span className="font-display text-xs font-bold text-white truncate">
                        {hoveredMachineSpec.name}
                      </span>
                    </div>
                    <span
                      className={`font-mono text-[10px] font-semibold shrink-0 ${
                        hoveredMachinePowered ? 'text-[#10b981]' : 'text-[#f87171]'
                      }`}
                    >
                      {hoveredMachinePowered ? 'ONLINE' : 'NO FE'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#94a3b8] tabular-nums">
                    <span className="text-[#38bdf8] truncate">{hoveredMachineSpec.modSuite}</span>
                    <span>
                      {hoveredMachineFe && hoveredMachineFe.genFe > 0
                        ? `+${hoveredMachineFe.genFe} FE/t`
                        : hoveredMachineFe && hoveredMachineFe.demandFe > 0
                          ? `-${hoveredMachineFe.demandFe} FE/t`
                          : '0 FE/t'}
                      {' · '}
                      {(hoveredMachine.augments || []).length}/3 Augs
                    </span>
                  </div>

                  {hoveredMachineNormKind === 'crucible' && (
                    <div className="flex items-center justify-between text-[10px] font-mono text-[#fb923c] tabular-nums">
                      <span>
                        Lava: {hoveredMachine.fluidMb || 0} / {hoveredMachine.maxFluidMb || 4000} mB
                      </span>
                      <span>Cobble Queued: {hoveredMachine.coalBuffer || 0}</span>
                    </div>
                  )}
                  {hoveredMachineNormKind === 'hopper' && (
                    <div className="text-[10px] font-mono text-[#7dd3fc]">
                      Filter:{' '}
                      {hoveredMachine.filterItemId
                        ? ITEMS[hoveredMachine.filterItemId]?.name || hoveredMachine.filterItemId
                        : 'Any Item'}
                    </div>
                  )}
                  {getFtbRemakeSystemGroup(hoveredMachine.kind) === 'create' && (
                    <div className="text-[10px] font-mono text-[#fbbf24] tabular-nums">
                      {hoveredMachine.overstressed
                        ? 'OVERSTRESSED (STALLED)'
                        : `${hoveredMachine.kineticRpm || 0} RPM · ${hoveredMachine.stressLoad || 0}/${hoveredMachine.stressCapacity || 0} SU`}
                    </div>
                  )}
                  {getFtbRemakeSystemGroup(hoveredMachine.kind) === 'ae2_deep' && (
                    <div className="text-[10px] font-mono text-[#c084fc] tabular-nums">
                      Channels: {hoveredMachine.ae2ChannelUsed || 0}/{hoveredMachine.ae2ChannelMax || 8} ch
                      {hoveredMachine.filterItemId
                        ? ` · Filter: ${ITEMS[hoveredMachine.filterItemId]?.shortName || hoveredMachine.filterItemId}`
                        : ''}
                    </div>
                  )}
                  {getFtbRemakeSystemGroup(hoveredMachine.kind) === 'botania' && (
                    <div className="text-[10px] font-mono text-[#22d3ee] tabular-nums">
                      Mana: {Math.round(hoveredMachine.manaStored || 0).toLocaleString()}
                      {hoveredMachine.floraBurnSec ? ` · Burn ${Math.round(hoveredMachine.floraBurnSec)}s` : ''}
                    </div>
                  )}
                  {getFtbRemakeSystemGroup(hoveredMachine.kind) === 'reactor_fluid' && (
                    <div className="text-[10px] font-mono text-[#fde047] tabular-nums">
                      {hoveredMachine.kind === 'reactor_controller'
                        ? `${hoveredMachine.reactorValid ? 'VALID' : 'INCOMPLETE'} · ${hoveredMachine.coreTempC || 25}°C · Rod ${hoveredMachine.controlRodPct ?? 35}%`
                        : hoveredMachine.fluidKind
                          ? `${FLUID_DISPLAY_META[hoveredMachine.fluidKind].label}: ${Math.round(hoveredMachine.fluidMb || 0)} mB`
                          : 'Fluid Empty'}
                    </div>
                  )}
                  {getFtbRemakeSystemGroup(hoveredMachine.kind) === 'turtle_redstone' && (
                    <div className="text-[10px] font-mono text-[#34d399] tabular-nums">
                      {hoveredMachine.turtleRole
                        ? `${hoveredMachine.turtleRunning ? 'RUNNING' : 'IDLE'} · Fuel ${hoveredMachine.turtleFuel ?? 120} · Facing ${hoveredMachine.turtleFacing || 'N'}`
                        : `Redstone Power ${hoveredMachine.redstonePower || 0}/15${hoveredMachine.redstoneChannel ? ` · Ch: ${hoveredMachine.redstoneChannel}` : ''}`}
                    </div>
                  )}
                  {hoveredMachine.progress > 0 && (
                    <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#22d3ee]"
                        style={{ width: `${Math.min(100, hoveredMachine.progress)}%` }}
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    {hoveredMachineIsMine ? (
                      <>
                        <span className="text-[#10b981] font-medium">Placed by You</span>
                        <span className="text-[#94a3b8]">
                          Tap/Click to Open Console (Safe From Breaking)
                        </span>
                      </>
                    ) : (
                      <span className="text-[#fca5a5] inline-flex items-center gap-1 font-medium">
                        <Lock className="w-3 h-3" />
                        Locked · Placed by {hoveredMachine.ownerName || 'Teammate'}
                      </span>
                    )}
                  </div>
                </div>
              ) : hoverTarget.kind === 'cable' ? (
                <div className="space-y-0.5">
                  <div className="font-display text-xs font-bold text-[#f59e0b]">
                    Tri-Channel Conduit
                  </div>
                  <div className="text-[11px] font-mono text-[#94a3b8]">
                    3-in-1 FE Power · Item Pipe · AE2 ME Conduit
                  </div>
                  <div className="text-[10px] text-[#94a3b8]">
                    L-Click Remove · R-Click Branch Conduit
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-4 h-4 rounded-xs border border-white/25 shrink-0"
                    style={{ backgroundColor: hoveredBlockMeta?.color || '#64748b' }}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-xs font-bold text-white truncate">
                        {hoveredBlockMeta?.name || hoverTarget.blockKind}
                      </span>
                      {hoveredBlockHardness && hoveredBlockHardness.minPower < 999 && (
                        <span
                          className={`font-mono text-[10px] shrink-0 ${
                            canHarvestHoveredBlock ? 'text-[#10b981]' : 'text-[#f87171]'
                          }`}
                        >
                          {canHarvestHoveredBlock
                            ? `Harvestable (Pwr ${hoveredBlockHardness.minPower})`
                            : `Requires Pickaxe Pwr ${hoveredBlockHardness.minPower}+`}
                        </span>
                      )}
                    </div>
                    {hoverTarget.blockKind === 'mob_spawner' ? (
                      <div className="space-y-0.5 mt-0.5">
                        <div className="flex items-center gap-2 text-[10px] font-mono">
                          <span className="text-[#fb923c] font-semibold">
                            {`${HOSTILE_MOB_SPECS[hoverTarget.spawnerMobKind ?? 'night_stalker'].name} Cage`}
                          </span>
                          <span className="text-[#64748b]">·</span>
                          <span
                            className={
                              hoverTarget.spawnerStatus === 'active'
                                ? 'text-[#f97316] font-bold'
                                : hoverTarget.spawnerStatus === 'torch_suppressed'
                                  ? 'text-[#10b981]'
                                  : 'text-[#94a3b8]'
                            }
                          >
                            {hoverTarget.spawnerStatus === 'active'
                              ? 'ACTIVE (Dark Unlit Area · ≤16m)'
                              : hoverTarget.spawnerStatus === 'torch_suppressed'
                                ? 'SUPPRESSED (Lit by Torch / Light)'
                                : hoverTarget.spawnerStatus === 'mob_cap'
                                  ? 'PAUSED (Local Mob Cap)'
                                  : hoverTarget.spawnerStatus === 'out_of_range'
                                    ? 'IDLE (Move Within 16m)'
                                    : hoverTarget.spawnerStatus === 'creative_peaceful'
                                      ? 'INACTIVE (Creative Mode)'
                                      : 'DORMANT (Spawns Only in Dark Unlit Areas)'}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#94a3b8]">
                          Place Torch within 8 blocks to light up &amp; suppress · Hold L-Click Mine (Pwr 2+)
                        </div>
                      </div>
                    ) : hoveredInTown ? (
                      <div className="text-[10px] text-[#34d399] font-medium">
                        Protected Safe Zone · Indestructible &amp; No Build (Non-PvP)
                      </div>
                    ) : hoverTarget.blockKind === 'chest' ? (
                      <div className="text-[10px] text-[#34d399]">
                        Click or press E to Open Wooden Chest Storage · Shift+Hold Break
                      </div>
                    ) : hoverTarget.blockKind === 'crafting_table' ? (
                      <div className="text-[10px] text-[#fbbf24]">
                        Click or press E to Open 3×3 Crafting Table &amp; JEI Autofill
                      </div>
                    ) : hoverTarget.blockKind === 'anvil' || hoverTarget.blockKind === 'enchanting_table' ? (
                      <div className="text-[10px] text-[#38bdf8]">
                        Click or press E to Open Anvil &amp; Arcane Enchanting Station
                      </div>
                    ) : hoverTarget.blockKind === 'bed' ? (
                      <div
                        className={`text-[10px] ${
                          dayNight.isNight ? 'text-[#7dd3fc]' : 'text-[#fca5a5]'
                        }`}
                      >
                        {dayNight.isNight
                          ? isMultiplayer && remotePlayers.length > 1
                            ? 'Hold L-Click or Mine to Pick Up Bed · R-Click or E to Sleep (All players)'
                            : 'Hold L-Click or Mine to Pick Up Bed · R-Click or E to Sleep & Set Respawn'
                          : 'Hold L-Click or Mine to Pick Up Bed · R-Click or E to Set Respawn'}
                      </div>
                    ) : hoverTarget.blockKind === 'wheat_crop' ||
                      hoverTarget.blockKind === 'carrot_crop' ||
                      hoverTarget.blockKind === 'potato_crop' ? (
                      <div className="text-[10px] text-[#86efac] font-mono tabular-nums">
                        {(hoverTarget.cropStage ?? 0) >= 3
                          ? 'Mature (Stage 3/3) — Mine to Harvest!'
                          : `Growing (Stage ${hoverTarget.cropStage ?? 0}/3) — R-Click Bonemeal to Grow`}
                      </div>
                    ) : hoverTarget.blockKind === 'oak_sapling' ? (
                      <div className="text-[10px] text-[#86efac]">
                        Oak Sapling — Grows into Voxel Tree · R-Click Bonemeal to Instant Grow
                      </div>
                    ) : hoverTarget.blockKind === 'farmland' ? (
                      <div className="text-[10px] text-[#a3e635]">
                        Tilled Farmland — R-Click with Wheat Seeds, Carrot, or Potato to Plant
                      </div>
                    ) : hoverTarget.blockKind === 'redstone_lamp' ||
                      hoverTarget.blockKind === 'redstone_dust' ? (
                      <div className="text-[10px] text-[#f87171] font-mono">
                        Redstone Signal: {hoverTarget.redstonePowered ? 'POWERED (ON)' : 'OFF'}
                      </div>
                    ) : hoverTarget.blockKind === 'cursed_earth' ? (
                      <div className="text-[10px] text-[#c084fc]">
                        Cursed Dark-Room Earth — Accelerates Hostile Mob Spawns in Darkness
                      </div>
                    ) : hoverTarget.blockKind === 'lever' ? (
                      <div className="text-[10px] text-[#fbbf24]">
                        Click or press E to Flip Redstone Lever · Shift+Hold Break
                      </div>
                    ) : (
                      <div className="text-[10px] text-[#94a3b8]">
                        Hold L-Click to Break ({miningMode === 'bore_3x3' ? '3×3 Bore' : '1×1'}) · R-Click{' '}
                        {BUILDING_MODE_LABELS[buildingMode]}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TOP-RIGHT: Minimal Action Dock (Bag · Hub · Chat · Map · Menu) + Organized 3-Tab Drawer */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0 relative">
          {(() => {
            const claimedSet = new Set(character.claimedQuestIds || []);
            const activeQuests =
              world.modpackId === 'all_in_one'
                ? [
                    ...FTB_MINECRAFT_QUESTS,
                    ...FTB_REMAKE_QUESTS,
                    ...SKYBLOCK_ALL_IN_ONE_QUESTS,
                    ...FTB_MODPACK_EXTRA_QUESTS,
                  ]
                : world.mapType === 'skyblock'
                  ? [...SKYBLOCK_ALL_IN_ONE_QUESTS, ...FTB_MODPACK_EXTRA_QUESTS]
                  : [...FTB_MINECRAFT_QUESTS, ...FTB_REMAKE_QUESTS, ...FTB_MODPACK_EXTRA_QUESTS];
            const claimableCount = activeQuests.filter(
              (q) => !claimedSet.has(q.id) && q.isCompleted(character, world)
            ).length;
            const hubAlerts = claimableCount;
            return isUltraCleanMobile ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenInventory}
                  title="Backpack & Crafting (I)"
                  aria-label="Open Backpack"
                  className="hud-glass min-h-[44px] min-w-[44px] px-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#fbbf24] active:scale-95 transition-transform cursor-pointer shrink-0"
                >
                  <Backpack className="w-4 h-4 shrink-0" />
                  {!isSmallPhone && <span>Bag</span>}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen((v) => {
                      const next = !v;
                      if (next) setDetailsOpen(false);
                      return next;
                    });
                  }}
                  title="Menu, World, Chat, Tools & Settings"
                  aria-label="Open Menu"
                  className={`hud-glass relative min-h-[44px] min-w-[44px] px-2.5 rounded-xl inline-flex items-center justify-center gap-1 text-xs font-bold active:scale-95 transition-colors cursor-pointer shrink-0 ${
                    menuOpen ? 'border-[#22d3ee] bg-[#0e2230]/95 text-[#22d3ee]' : 'text-white'
                  }`}
                >
                  <Menu className="w-4 h-4 shrink-0" />
                  {hubAlerts > 0 && (
                    <span className="font-mono text-[10px] font-bold text-[#fbbf24] tabular-nums">
                      {hubAlerts}
                    </span>
                  )}
                </button>
              </div>
            ) : (
              <div className={`hud-glass rounded-xl flex items-center ${isCompactPhone ? 'p-0.5 gap-0.5' : 'p-1 gap-1'}`}>
                <button
                  type="button"
                  onClick={onOpenInventory}
                  title="Backpack & Hotbar (I)"
                  aria-label="Open Backpack"
                  className={`${
                    isCompactPhone
                      ? 'min-h-[34px] min-w-[34px] px-1.5 py-0.5'
                      : 'min-h-[34px] px-2.5 py-1'
                  } rounded-lg inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#fbbf24] hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0`}
                >
                  <Backpack className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                  {!isCompactPhone && <span>Bag</span>}
                </button>

                <button
                  type="button"
                  onClick={onOpenGameHub}
                  title="Game Hub — Quests, Codex, Guards, Machines & Co-op (O)"
                  aria-label="Open Game Hub"
                  className={`${
                    isCompactPhone
                      ? 'min-h-[34px] min-w-[34px] px-2 py-0.5'
                      : 'min-h-[34px] px-2.5 py-1'
                  } rounded-lg inline-flex items-center justify-center gap-1 text-xs font-semibold text-[#f8fafc] bg-white/8 hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap shrink-0`}
                >
                  <LayoutGrid className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#38bdf8] shrink-0" />
                  {!isSmallPhone && <span>Hub</span>}
                  {hubAlerts > 0 && (
                    <span className="font-mono text-[10px] font-bold text-[#fbbf24] tabular-nums">
                      {hubAlerts}
                    </span>
                  )}
                </button>

                {onOpenFtbOverview && !isCompactPhone && (
                  <button
                    type="button"
                    onClick={onOpenFtbOverview}
                    title="FTB Kitchen-Sink Systems Overview (Create, AE2, Botania, Reactors, Turtles)"
                    aria-label="Open FTB Systems Overview"
                    className="inline-flex min-h-[34px] px-2.5 py-1 rounded-lg items-center justify-center gap-1.5 text-xs font-semibold text-[#cbd5e1] hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Cpu className="w-3.5 h-3.5 text-[#a78bfa] shrink-0" />
                    <span>FTB</span>
                    {ftbRemakeSnapshot && ftbRemakeSnapshot.activeTurtles > 0 && (
                      <span className="font-mono text-[10px] text-[#34d399] tabular-nums">
                        {ftbRemakeSnapshot.activeTurtles}
                      </span>
                    )}
                  </button>
                )}

                {onOpenAe2Terminal && !isCompactPhone && (() => {
                  const inOwnClaim = Boolean(
                    standingClaim &&
                      (standingClaim.ownerId === character.uid ||
                        isTrustedFriendOnClaim(standingClaim, {
                          uid: character.uid,
                          displayName: character.characterName,
                        }))
                  );
                  const activeQueueCount = (world.ae2CraftQueue || []).length;
                  return (
                    <button
                      type="button"
                      onClick={onOpenAe2Terminal}
                      title={
                        inOwnClaim
                          ? 'AE2 Wireless Crafting Terminal (G) — Linked to your Claim'
                          : 'AE2 Wireless Crafting Terminal (G) — Step inside your Claim to link'
                      }
                      aria-label="Open AE2 Wireless Crafting Terminal"
                      className={`min-h-[34px] px-2.5 py-1 rounded-lg inline-flex items-center justify-center gap-1.5 text-xs font-semibold hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        inOwnClaim ? 'text-[#22d3ee]' : 'text-[#94a3b8] hover:text-white'
                      }`}
                    >
                      <Wifi className="w-3.5 h-3.5 shrink-0" />
                      <span>ME</span>
                      {activeQueueCount > 0 && (
                        <span className="font-mono text-[10px] text-[#34d399] tabular-nums">
                          {activeQueueCount}
                        </span>
                      )}
                    </button>
                  );
                })()}

                <button
                  type="button"
                  onClick={() => {
                    setChatOpen((v) => !v);
                    window.setTimeout(() => chatInputRef.current?.focus(), 20);
                  }}
                  title={isMultiplayer ? 'Chat & Commands (T or /)' : 'Commands (/ or T)'}
                  aria-label="Toggle Chat and Commands"
                  className={`${
                    isCompactPhone
                      ? 'min-h-[34px] min-w-[34px] px-1.5 py-0.5'
                      : 'min-h-[34px] min-w-[34px] px-2 py-1'
                  } rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                    chatOpen
                      ? 'bg-[#22d3ee]/20 text-[#22d3ee]'
                      : 'text-[#cbd5e1] hover:text-white hover:bg-white/10'
                  }`}
                >
                  <MessageSquare className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                </button>

                {!isCompactPhone && (
                  <button
                    type="button"
                    onClick={() => setMinimapMinimized((v) => !v)}
                    title={minimapMinimized ? 'Show Minimap' : 'Hide Minimap'}
                    aria-label={minimapMinimized ? 'Show Minimap' : 'Hide Minimap'}
                    className={`inline-flex min-h-[34px] min-w-[34px] px-2 py-1 rounded-lg items-center justify-center transition-colors cursor-pointer shrink-0 ${
                      !minimapMinimized
                        ? 'bg-[#22d3ee]/20 text-[#22d3ee]'
                        : 'text-[#cbd5e1] hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <MapIcon className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen((v) => {
                      const next = !v;
                      if (next) setDetailsOpen(false);
                      return next;
                    });
                  }}
                  title="World Actions, Tools & Settings"
                  aria-label="Open Menu and Settings"
                  className={`${
                    isCompactPhone
                      ? 'min-h-[34px] min-w-[34px] px-1.5 py-0.5'
                      : 'min-h-[34px] min-w-[34px] px-2 py-1'
                  } rounded-lg inline-flex items-center justify-center gap-1 transition-colors cursor-pointer shrink-0 border-l border-white/10 ${
                    menuOpen
                      ? 'bg-[#22d3ee]/20 text-[#22d3ee]'
                      : 'text-[#cbd5e1] hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Settings className="w-4 h-4 shrink-0" />
                </button>
              </div>
            );
          })()}

          {/* Organized 3-Tab Menu Drawer (Bottom Sheet on Mobile, Floating Panel on Desktop) */}
          {menuOpen && (
            <>
              {(isCompactPhone || isUltraCleanMobile) && (
                <div
                  className="fixed inset-0 z-30 bg-black/60"
                  onClick={() => setMenuOpen(false)}
                />
              )}
              <div
                className={
                  isCompactPhone || isUltraCleanMobile
                    ? 'fixed inset-x-0 bottom-0 hud-glass rounded-t-2xl p-3.5 pb-[calc(0.95rem+env(safe-area-inset-bottom,0px))] w-full max-w-2xl mx-auto max-h-[86dvh] overflow-y-auto overscroll-contain touch-pan-y space-y-2.5 text-xs z-40'
                    : 'static hud-glass rounded-xl p-3 w-72 max-h-[calc(100dvh-5rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))] overflow-y-auto overscroll-contain touch-pan-y space-y-2.5 text-xs z-40'
                }
              >
                {(isCompactPhone || isUltraCleanMobile) && !isLandscapePhone && (
                  <div className="mobile-sheet-handle -mt-1 mb-1" aria-hidden="true" />
                )}
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-display text-sm sm:text-xs font-bold text-white">Menu</span>
                    {isUltraCleanMobile && (
                      <div className="font-mono text-[10px] text-[#94a3b8] tabular-nums truncate mt-0.5">
                        {world.name} · Day {dayNight.minecraftDay || 1} {dayNight.isBloodMoon ? 'Blood Moon' : dayNight.clockLabel || (dayNight.isNight ? 'Night' : 'Day')} · {Math.floor(playerPos.x)},{Math.floor(playerPos.y)},{Math.floor(playerPos.z)} · <span className="text-[#fbbf24]">{character.credits.toLocaleString()}c</span> · <span className={netFe >= 0 ? 'text-[#34d399]' : 'text-[#f87171]'}>{netFe >= 0 ? '+' : ''}{netFe} FE</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`font-mono text-[10px] ${
                        cloudQuotaPaused ? 'text-[#f59e0b]' : 'text-[#10b981]'
                      }`}
                    >
                      {autoSaveLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => setMenuOpen(false)}
                      aria-label="Close Menu"
                      className="min-h-[44px] min-w-[44px] sm:min-h-[30px] sm:min-w-[30px] rounded-lg text-[#94a3b8] hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Clean Segmented Tab Control */}
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-white/5 border border-white/10">
                  {(
                    [
                      { id: 'world', label: 'World' },
                      { id: 'tools', label: 'Tools' },
                      { id: 'settings', label: 'Settings' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setMenuTab(tab.id)}
                      className={`min-h-[40px] sm:min-h-[30px] py-1.5 rounded-md text-xs sm:text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        menuTab === tab.id
                          ? 'bg-[#22d3ee]/20 text-[#22d3ee]'
                          : 'text-[#94a3b8] hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {menuTab === 'world' && (
                  <div className="space-y-2">
                    {worldThreat && (
                      <div className="rounded-lg bg-white/5 border border-white/10 px-2.5 py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="inline-block w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: worldThreat.accentColor }}
                            />
                            <span className="text-[11px] font-bold text-white truncate">
                              {worldThreat.shortLabel} · {worldThreat.label}
                            </span>
                          </div>
                          <div className="text-[10px] text-[#94a3b8] truncate mt-0.5">
                            {worldThreat.isGracePeriod
                              ? `Safe Opening (${worldThreat.graceDaysRemaining}d left) · Mobs weakened`
                              : `Mobs ×${worldThreat.mobHpMult.toFixed(2)} HP · Boss ×${worldThreat.bossHpMult.toFixed(2)} · Hunger ×${worldThreat.hungerDrainMult.toFixed(2)}`}
                          </div>
                        </div>
                        <div className="text-right shrink-0 font-mono text-[10px] text-[#cbd5e1]">
                          <div>Day {dayNight.minecraftDay || 1}</div>
                          <div className={dayNight.isBloodMoon ? 'text-[#f87171] font-bold' : 'text-[#94a3b8]'}>
                            {dayNight.isBloodMoon ? 'Blood Moon' : `BM Night ${worldThreat.nextBloodMoonDay}`}
                          </div>
                        </div>
                      </div>
                    )}
                    {!myOwnedClaim && !standingTown && (
                      <button
                        type="button"
                        onClick={() => {
                          onQuickClaimHere();
                          setMenuOpen(false);
                        }}
                        className="w-full min-h-[44px] sm:min-h-[36px] rounded-lg bg-[#10b981] hover:bg-[#34d399] px-3 py-2 text-left text-[#05140e] font-bold flex items-center gap-2 cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        Claim Land Here (12×12)
                      </button>
                    )}

                    <div className="grid grid-cols-2 gap-1.5">
                      {isUltraCleanMobile && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onOpenGameHub();
                              setMenuOpen(false);
                            }}
                            className="min-h-[44px] rounded-lg bg-[#38bdf8]/18 hover:bg-[#38bdf8]/28 border border-[#38bdf8]/40 px-2.5 py-2 text-left text-[#e0f2fe] font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <LayoutGrid className="w-4 h-4 text-[#38bdf8] shrink-0" />
                            <span className="truncate">Game Hub</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setMenuOpen(false);
                              setChatOpen(true);
                              window.setTimeout(() => chatInputRef.current?.focus(), 40);
                            }}
                            className="min-h-[44px] rounded-lg bg-white/8 hover:bg-white/14 border border-white/15 px-2.5 py-2 text-left text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            <MessageSquare className="w-4 h-4 text-[#22d3ee] shrink-0" />
                            <span className="truncate">Chat &amp; /Cmd</span>
                          </button>
                        </>
                      )}

                      {onOpenAe2Terminal && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenAe2Terminal();
                            setMenuOpen(false);
                          }}
                          className="min-h-[44px] sm:min-h-[36px] rounded-lg bg-[#22d3ee]/15 hover:bg-[#22d3ee]/25 border border-[#22d3ee]/35 px-2.5 py-2 text-left text-[#67e8f9] font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Wifi className="w-3.5 h-3.5 text-[#22d3ee] shrink-0" />
                          <span className="truncate">AE2 Terminal</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          onOpenShop('machines_augments');
                          setMenuOpen(false);
                        }}
                        className="min-h-[44px] sm:min-h-[36px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-2 text-left text-[#e2e8f0] font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Cpu className="w-3.5 h-3.5 text-[#22d3ee] shrink-0" />
                        <span className="truncate">Starters &amp; ME</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onOpenFtbQuests();
                          setMenuOpen(false);
                        }}
                        className="min-h-[44px] sm:min-h-[36px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-2 text-left text-[#fde68a] font-semibold flex items-center justify-between gap-1 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <BookOpen className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />
                          <span>FTB Quests</span>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onOpenClaims();
                          setMenuOpen(false);
                        }}
                        className="min-h-[44px] sm:min-h-[36px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-2 text-left text-[#6ee7b7] font-semibold flex items-center justify-between gap-1 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>Claims</span>
                        </span>
                        <span className="font-mono text-[10px] text-[#34d399]">
                          {myOwnedClaim ? '1/1' : '0/1'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setDrawerSection('machines');
                          setMachineDrawerOpen((v) => !v);
                          setMenuOpen(false);
                        }}
                        className="min-h-[44px] sm:min-h-[36px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-2 text-left text-[#e2e8f0] font-semibold flex items-center justify-between gap-1 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <BookOpen className="w-3.5 h-3.5 text-[#f59e0b] shrink-0" />
                          <span>Machines</span>
                        </span>
                        <span className="font-mono text-[10px] text-[#94a3b8]">
                          {myPlacedMachinesCount}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (onOpenPersonalHelper) onOpenPersonalHelper();
                          else onOpenClassWorkersTrade('guards');
                          setMenuOpen(false);
                        }}
                        className="min-h-[44px] sm:min-h-[36px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-2 text-left text-[#34d399] font-semibold flex items-center justify-between gap-1 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#34d399] shrink-0" />
                          <span>My Helper</span>
                        </span>
                        <span className="font-mono text-[10px]">1/1</span>
                      </button>

                      {onOpenCompanions && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenCompanions();
                            setMenuOpen(false);
                          }}
                          className="min-h-[44px] sm:min-h-[36px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-2 text-left text-[#fbbf24] font-semibold flex items-center justify-between gap-1 cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <PawPrint className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />
                            <span>Pets & Mounts</span>
                          </span>
                          {activeTrophyAuraCount > 0 && (
                            <span className="font-mono text-[10px] text-[#34d399]">
                              {activeTrophyAuraCount} Aura
                            </span>
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (onOpenPrivateTownVault) onOpenPrivateTownVault();
                          setMenuOpen(false);
                        }}
                        className="min-h-[44px] sm:min-h-[36px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-2 text-left text-[#d8b4fe] font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Private Vault</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (onOpenStarterTownShop) onOpenStarterTownShop();
                          else onOpenClassWorkersTrade('trade');
                          setMenuOpen(false);
                        }}
                        className="min-h-[44px] sm:min-h-[36px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-2 text-left text-[#fbbf24] font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Coins className="w-3.5 h-3.5 shrink-0" />
                        <span>Town Shop</span>
                      </button>

                      {onOpenFtbOverview && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenFtbOverview();
                            setMenuOpen(false);
                          }}
                          className="sm:hidden min-h-[44px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-2 text-left text-[#a78bfa] font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Cpu className="w-3.5 h-3.5 shrink-0" />
                          <span>FTB Grid</span>
                        </button>
                      )}

                      {!isSkyblock && world.mapType !== 'oneblock' && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenWaystones();
                            setMenuOpen(false);
                          }}
                          className="min-h-[44px] sm:min-h-[36px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-2 text-left text-[#22d3ee] font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Compass className="w-3.5 h-3.5 shrink-0" />
                          <span>Realms</span>
                        </button>
                      )}

                      {onOpenDraconicRituals && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenDraconicRituals();
                            setMenuOpen(false);
                          }}
                          className="min-h-[44px] sm:min-h-[36px] rounded-lg bg-[#2a171f] hover:bg-[#381d27] border border-[#f97316]/50 px-2.5 py-2 text-left text-[#fdba74] font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Flame className="w-3.5 h-3.5 text-[#f97316] shrink-0" />
                          <span>
                            {activeDraconicRituals.length > 0
                              ? `Rituals (${activeDraconicRituals.length})`
                              : 'Draconic'}
                          </span>
                        </button>
                      )}

                      {onOpenServerPlugins && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenServerPlugins('essentials');
                            setMenuOpen(false);
                          }}
                          className="min-h-[44px] sm:min-h-[36px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-2 text-left text-[#e9d5ff] font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>Plugins</span>
                        </button>
                      )}

                      {isWorldOwner && onOpenServerPlugins && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenServerPlugins('owner_op');
                            setMenuOpen(false);
                          }}
                          className="min-h-[44px] sm:min-h-[36px] rounded-lg bg-[#2a2112] hover:bg-[#3a2d16] border border-[#fbbf24]/55 px-2.5 py-2 text-left text-[#fde68a] font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Crown className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />
                          <span>OP Console</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          onOpenMultiplayer();
                          setMenuOpen(false);
                        }}
                        className="min-h-[44px] sm:min-h-[36px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-2 text-left text-[#34d399] font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5 shrink-0" />
                        <span>Co-op</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setMinimapMinimized((v) => !v);
                          setMenuOpen(false);
                        }}
                        className={`${isUltraCleanMobile ? '' : 'sm:hidden'} min-h-[44px] sm:min-h-[36px] rounded-lg bg-white/6 hover:bg-white/12 px-2.5 py-2 text-left text-[#38bdf8] font-semibold flex items-center gap-1.5 cursor-pointer`}
                      >
                        <MapIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{minimapMinimized ? 'Show Map' : 'Hide Map'}</span>
                      </button>

                      {onClearHotbar && (
                        <button
                          type="button"
                          disabled={!character.hotbar.some((s) => s !== null)}
                          onClick={() => {
                            onClearHotbar();
                            setMenuOpen(false);
                          }}
                          className="min-h-[44px] sm:min-h-[36px] rounded-lg bg-red-950/50 hover:bg-red-900/60 border border-red-500/30 px-2.5 py-2 text-left text-red-200 font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Clear Hotbar</span>
                        </button>
                      )}
                    </div>

                  {/* Waypoints & Recall */}
                  <div className="border-t border-white/10 pt-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        onReturnToTown();
                        setMenuOpen(false);
                      }}
                      className="w-full rounded-lg px-2.5 py-1.5 text-left text-[#fbbf24] hover:bg-white/8 flex items-center gap-2 cursor-pointer"
                    >
                      <Home className="w-3.5 h-3.5 shrink-0" />
                      {isSkyblock ? 'Teleport to My Skyblock Island' : 'Teleport to Workshop Pad'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onSetSpawnHere();
                        setMenuOpen(false);
                      }}
                      className="w-full rounded-lg px-2.5 py-1.5 text-left text-[#38bdf8] hover:bg-white/8 flex items-center gap-2 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      Set Personal Waypoint Here
                    </button>

                    {personalSpawn && (
                      <button
                        type="button"
                        onClick={() => {
                          onReturnToBaseSpawn();
                          setMenuOpen(false);
                        }}
                        className="w-full rounded-lg px-2.5 py-1.5 text-left text-[#10b981] hover:bg-white/8 flex items-center gap-2 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        Recall Waypoint ({Math.floor(personalSpawn.x)}, {Math.floor(personalSpawn.z)})
                      </button>
                    )}
                  </div>
                </div>
              )}

              {menuTab === 'tools' && (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={onCycleMiningGadgetMode}
                    className="w-full rounded-lg px-2.5 py-1.5 text-left text-[#e2e8f0] hover:bg-white/8 flex items-center justify-between cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Zap className="w-3.5 h-3.5 text-[#f59e0b]" />
                      Mining Mode (N)
                    </span>
                    <span className="font-mono text-[11px] text-[#22d3ee]">
                      {miningMode === 'bore_3x3' ? '3×3 Bore' : '1×1 Laser'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onCycleBuildingGadgetMode}
                    className="w-full rounded-lg px-2.5 py-1.5 text-left text-[#e2e8f0] hover:bg-white/8 flex items-center justify-between cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Grid className="w-3.5 h-3.5 text-[#10b981]" />
                      Build Template (Y)
                    </span>
                    <span className="font-mono text-[11px] text-[#34d399]">
                      {BUILDING_MODE_LABELS[buildingMode]}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleSafeBreakLock}
                    className="w-full rounded-lg px-2.5 py-1.5 text-left text-[#e2e8f0] hover:bg-white/8 flex items-center justify-between cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      {safeBreakLock ? (
                        <Lock className="w-3.5 h-3.5 text-[#10b981]" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5 text-[#94a3b8]" />
                      )}
                      Safe Break Lock
                    </span>
                    <span
                      className={`font-mono text-[11px] ${
                        safeBreakLock ? 'text-[#10b981]' : 'text-[#94a3b8]'
                      }`}
                    >
                      {safeBreakLock ? 'Locked' : 'Free'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onTogglePvp}
                    className="w-full rounded-lg px-2.5 py-1.5 text-left text-[#e2e8f0] hover:bg-white/8 flex items-center justify-between cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Sword className="w-3.5 h-3.5 text-[#f87171]" />
                      PvP Combat
                    </span>
                    <span
                      className={`font-mono text-[11px] ${
                        pvpEnabled ? 'text-[#f87171]' : 'text-[#94a3b8]'
                      }`}
                    >
                      {pvpEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onEatRation}
                    className="w-full min-h-[42px] sm:min-h-[34px] rounded-lg px-2.5 py-1.5 text-left text-[#6ee7b7] hover:bg-white/8 flex items-center justify-between cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Utensils className="w-3.5 h-3.5" />
                      Eat Best Meal (R)
                    </span>
                    <span className="font-mono text-[11px]">{rationCount} left</span>
                  </button>

                  {onTriggerFluxDash && (
                    <button
                      type="button"
                      onClick={() => {
                        onTriggerFluxDash();
                        setMenuOpen(false);
                      }}
                      className="w-full min-h-[42px] sm:min-h-[34px] rounded-lg px-2.5 py-1.5 text-left text-[#7dd3fc] hover:bg-white/8 flex items-center justify-between cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Wind className="w-3.5 h-3.5" />
                        Flux Dash (V)
                      </span>
                      <span className="font-mono text-[11px]">
                        {Math.max(0, dashReadyAtMs - ritualNowMs) <= 0
                          ? 'Ready'
                          : `${(Math.max(0, dashReadyAtMs - ritualNowMs) / 1000).toFixed(1)}s`}
                      </span>
                    </button>
                  )}

                  {onFishingAction && fishingState && (fishingState.nearWater || fishingState.status !== 'idle') && (
                    <button
                      type="button"
                      onClick={() => {
                        onFishingAction();
                        setMenuOpen(false);
                      }}
                      className="w-full min-h-[42px] sm:min-h-[34px] rounded-lg px-2.5 py-1.5 text-left text-[#fde68a] hover:bg-white/8 flex items-center justify-between cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <span>🎣</span>
                        {fishingState.status === 'biting' ? 'Reel In Catch!' : 'Cast / Reel Fishing Line'}
                      </span>
                      <span className="font-mono text-[11px] uppercase">{fishingState.status}</span>
                    </button>
                  )}

                  {canFly && (
                    <div className="border-t border-white/10 pt-1.5 space-y-1">
                      <button
                        type="button"
                        onClick={onToggleFly}
                        className="w-full rounded-lg px-2.5 py-1.5 text-left text-[#e2e8f0] hover:bg-white/8 flex items-center justify-between cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Wind className="w-3.5 h-3.5 text-[#38bdf8]" />
                          FTB Flight
                        </span>
                        <span
                          className={`font-mono text-[11px] ${
                            isFlying ? 'text-[#fbbf24]' : 'text-[#94a3b8]'
                          }`}
                        >
                          {isFlying ? 'Active' : 'Ready'}
                        </span>
                      </button>

                      {isFlying && (
                        <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                          <button
                            type="button"
                            onClick={onToggleFtbHover}
                            className="rounded-lg bg-white/6 hover:bg-white/12 px-2 py-1.5 font-mono text-[10px] text-[#a7f3d0] cursor-pointer"
                          >
                            Hover: {ftbHoverEnabled ? 'ON' : 'OFF'}
                          </button>
                          <button
                            type="button"
                            onClick={onCycleFtbBoostTier}
                            className="rounded-lg bg-white/6 hover:bg-white/12 px-2 py-1.5 font-mono text-[10px] text-[#e9d5ff] cursor-pointer"
                          >
                            Boost: {ftbFlightBoostTier === 3 ? '3.5×' : ftbFlightBoostTier === 2 ? '2×' : '1×'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="border-t border-white/10 pt-1.5 space-y-1">
                    <button
                      type="button"
                      onClick={() => setActionBarOpen((v) => !v)}
                      className="w-full rounded-lg px-2.5 py-1.5 text-left text-[#e2e8f0] hover:bg-white/8 flex items-center justify-between cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Wand2 className="w-3.5 h-3.5 text-[#c084fc]" />
                        Bottom Spell &amp; Tool Tray
                      </span>
                      <span className="font-mono text-[11px] text-[#22d3ee]">
                        {actionBarOpen ? 'Shown' : 'Hidden'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setHudMinimized((v) => !v)}
                      className="w-full rounded-lg px-2.5 py-1.5 text-left text-[#e2e8f0] hover:bg-white/8 flex items-center justify-between cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        {effectiveHudMinimized ? (
                          <Eye className="w-3.5 h-3.5 text-[#94a3b8]" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 text-[#94a3b8]" />
                        )}
                        Hide HUD (H)
                      </span>
                      <span className="font-mono text-[11px] text-[#94a3b8]">
                        {effectiveHudMinimized ? 'Hidden' : 'Visible'}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {menuTab === 'settings' && (
                <div className="space-y-1.5">
                  {cloudQuotaPaused && (
                    <div className="rounded-lg border border-[#f59e0b]/40 bg-[#f59e0b]/10 px-2.5 py-2 text-[11px] text-[#fde68a] space-y-1">
                      <div className="font-semibold flex items-center gap-1.5 text-[#fbbf24]">
                        <HardDrive className="w-3.5 h-3.5 shrink-0" />
                        Auto-Saving to This Device
                      </div>
                      <p className="text-[10px] text-[#fcd34d]/90 leading-snug">
                        Cloud quota reached today. Progress stays safely saved locally.
                      </p>
                    </div>
                  )}

                  {/* Controls Sensitivity Sliders */}
                  <div className="pb-1.5 border-b border-white/10 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#e2e8f0]">
                        <SlidersHorizontal className="w-3.5 h-3.5 text-[#22d3ee]" />
                        Sensitivity
                      </span>
                      {onResetControlSensitivity &&
                        (Math.abs(mouseLookSensitivity - 1) > 0.01 ||
                          Math.abs(touchLookSensitivity - 1) > 0.01 ||
                          Math.abs(joystickSensitivity - 1) > 0.01) && (
                          <button
                            type="button"
                            onClick={onResetControlSensitivity}
                            className="text-[10px] font-mono text-[#38bdf8] hover:text-white cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                    </div>

                    {onChangeMouseLookSensitivity && (
                      <label className="block space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-[#cbd5e1]">
                          <span>Mouse Look</span>
                          <span className="font-mono text-[#22d3ee] tabular-nums">
                            {Math.round(mouseLookSensitivity * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.25}
                          max={2.5}
                          step={0.05}
                          value={mouseLookSensitivity}
                          onChange={(e) => onChangeMouseLookSensitivity(Number(e.target.value))}
                          aria-label="Mouse Look Sensitivity"
                          className="w-full h-2 accent-[#22d3ee] cursor-pointer touch-pan-x"
                        />
                      </label>
                    )}

                    {onChangeTouchLookSensitivity && (
                      <label className="block space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-[#cbd5e1]">
                          <span>Touch Look</span>
                          <span className="font-mono text-[#22d3ee] tabular-nums">
                            {Math.round(touchLookSensitivity * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.25}
                          max={2.5}
                          step={0.05}
                          value={touchLookSensitivity}
                          onChange={(e) => onChangeTouchLookSensitivity(Number(e.target.value))}
                          aria-label="Touch Look Sensitivity"
                          className="w-full h-2 accent-[#22d3ee] cursor-pointer touch-pan-x"
                        />
                      </label>
                    )}

                    {onChangeJoystickSensitivity && (
                      <label className="block space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-[#cbd5e1]">
                          <span>Move Stick Speed</span>
                          <span className="font-mono text-[#f59e0b] tabular-nums">
                            {Math.round(joystickSensitivity * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.4}
                          max={2.0}
                          step={0.05}
                          value={joystickSensitivity}
                          onChange={(e) => onChangeJoystickSensitivity(Number(e.target.value))}
                          aria-label="Move Stick Speed"
                          className="w-full h-2 accent-[#f59e0b] cursor-pointer touch-pan-x"
                        />
                      </label>
                    )}

                    {onChangeThumbstickSize && (
                      <div className="space-y-1 pt-0.5">
                        <div className="flex items-center justify-between text-[11px] text-[#cbd5e1]">
                          <span>Thumbstick Size</span>
                          <span className="font-mono text-[#22d3ee] uppercase">{thumbstickSize}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-white/5 border border-white/10">
                          {(['standard', 'large', 'xl'] as const).map((sz) => (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => onChangeThumbstickSize(sz)}
                              className={`min-h-[36px] sm:min-h-[28px] rounded-md text-[11px] font-semibold uppercase transition-colors cursor-pointer ${
                                thumbstickSize === sz
                                  ? 'bg-[#22d3ee]/22 text-[#22d3ee]'
                                  : 'text-[#94a3b8] hover:text-white'
                              }`}
                            >
                              {sz}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {onToggleAutoStepAssist && (
                      <button
                        type="button"
                        onClick={onToggleAutoStepAssist}
                        className="w-full min-h-[40px] sm:min-h-[32px] rounded-lg px-2 py-1 text-left text-[#e2e8f0] hover:bg-white/8 flex items-center justify-between cursor-pointer"
                      >
                        <span className="text-[11px]">Auto-Step 1-Block Assist</span>
                        <span
                          className={`font-mono text-[11px] font-bold ${
                            autoStepAssist ? 'text-[#10b981]' : 'text-[#94a3b8]'
                          }`}
                        >
                          {autoStepAssist ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={onToggleCamera}
                    className="w-full rounded-lg px-2.5 py-1.5 text-left text-[#e2e8f0] hover:bg-white/8 flex items-center justify-between cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Camera className="w-3.5 h-3.5 text-[#94a3b8]" />
                      Camera View
                    </span>
                    <span className="font-mono text-[11px] text-[#22d3ee]">
                      {cameraMode === 'first' ? '1st Person' : '3rd Person'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleLowLagMode}
                    className="w-full rounded-lg px-2.5 py-1.5 text-left text-[#e2e8f0] hover:bg-white/8 flex items-center justify-between cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Gauge className="w-3.5 h-3.5 text-[#94a3b8]" />
                      Performance Mode
                    </span>
                    <span
                      className={`font-mono text-[11px] ${
                        lowLagMode ? 'text-[#10b981]' : 'text-[#94a3b8]'
                      }`}
                    >
                      {lowLagMode ? 'Low-Lag' : 'Standard'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleMute}
                    className="w-full rounded-lg px-2.5 py-1.5 text-left text-[#e2e8f0] hover:bg-white/8 flex items-center justify-between cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      {muted ? (
                        <VolumeX className="w-3.5 h-3.5 text-[#94a3b8]" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5 text-[#94a3b8]" />
                      )}
                      Audio
                    </span>
                    <span className="font-mono text-[11px] text-[#cbd5e1]">
                      {muted ? 'Muted' : 'On'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setTouchControlsOverride((prev) =>
                        prev === null ? !showMobileControls : !prev
                      )
                    }
                    className="w-full rounded-lg px-2.5 py-1.5 text-left text-[#e2e8f0] hover:bg-white/8 flex items-center justify-between cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Gamepad2 className="w-3.5 h-3.5 text-[#94a3b8]" />
                      Touch Controls
                    </span>
                    <span
                      className={`font-mono text-[11px] ${
                        showMobileControls ? 'text-[#10b981]' : 'text-[#94a3b8]'
                      }`}
                    >
                      {showMobileControls ? 'Enabled' : 'Hidden'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowControlsGuide((v) => !v);
                      setMenuOpen(false);
                    }}
                    className="w-full rounded-lg px-2.5 py-1.5 text-left text-[#e2e8f0] hover:bg-white/8 flex items-center gap-2 cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-[#94a3b8]" />
                    Controls &amp; Shortcuts
                  </button>

                  {onExportLocalBackup && (
                    <button
                      type="button"
                      onClick={() => {
                        onExportLocalBackup();
                        setMenuOpen(false);
                      }}
                      className="w-full rounded-lg px-2.5 py-1.5 text-left text-[#cbd5e1] hover:bg-white/8 flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#22d3ee]" />
                      Download Local Backup (.json)
                    </button>
                  )}

                  {cloudQuotaPaused && onRetryCloudSync && (
                    <button
                      type="button"
                      onClick={() => {
                        onRetryCloudSync();
                        setMenuOpen(false);
                      }}
                      className="w-full rounded-lg px-2.5 py-1.5 text-left text-[#fde68a] hover:bg-[#f59e0b]/15 flex items-center gap-2 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-[#f59e0b]" />
                      Retry Cloud Sync
                    </button>
                  )}

                  <div className="pt-1.5 border-t border-white/10 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <FullscreenToggleButton variant="hud" />
                      <button
                        type="button"
                        onClick={onSaveAndExit}
                        className="flex-1 min-h-[44px] sm:min-h-[36px] rounded-lg border border-[#ef4444]/40 bg-[#ef4444]/12 hover:bg-[#ef4444]/22 px-3 py-1.5 text-xs font-semibold text-[#fca5a5] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Save &amp; Exit
                      </button>
                    </div>
                  </div>
                </div>
              )}
              </div>
            </>
          )}

          {/* On-Demand FTB Minimap (Toggled via Top-Right Map Icon) */}
          {!effectiveHudMinimized && !menuOpen && !minimapMinimized && (
            <div className="self-end">
              <VoxelMinimap
                seed={world.seed}
                playerX={playerPos.x}
                playerZ={playerPos.z}
                playerYaw={playerPos.yaw}
                localUid={character.uid}
                localDisplayName={character.characterName}
                machines={world.machines}
                claims={world.claims}
                voxelDeltas={world.voxelDeltas}
                remotePlayers={remotePlayers}
                activeChunkKeys={activeChunkKeys}
                exploredChunks={exploredChunks}
                personalSpawn={personalSpawn}
                onMinimize={() => setMinimapMinimized(true)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Optional Controls Guide Popover */}
      {showControlsGuide && (
        <div className="pointer-events-auto fixed left-1/2 top-[calc(5rem+env(safe-area-inset-top,0px))] sm:top-[calc(6rem+env(safe-area-inset-top,0px))] -translate-x-1/2 z-40 w-[92vw] max-w-md max-h-[calc(100dvh-6rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))] overflow-y-auto overscroll-contain touch-pan-y hud-glass rounded-xl p-4 text-xs space-y-2.5">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <span className="font-display font-bold text-sm text-white">Controls &amp; Hotkeys</span>
            <button
              type="button"
              onClick={() => setShowControlsGuide(false)}
              className="p-1 text-[#94a3b8] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-y-1.5 gap-x-4 font-mono text-[11px]">
            <span className="text-[#94a3b8]">Touch Move / Sprint</span>
            <span className="text-[#fbbf24]">Left Stick (Push &gt;80% Sprint)</span>
            <span className="text-[#94a3b8]">Touch Camera Look</span>
            <span className="text-[#38bdf8]">Right Look Thumbstick</span>
            <span className="text-[#94a3b8]">Touch Mine / Place</span>
            <span className="text-white">Hold Screen Mine · Tap Place/Use</span>
            <span className="text-[#94a3b8]">Desktop Move / Jump</span>
            <span className="text-white">WASD · Space</span>
            <span className="text-[#94a3b8]">Fly (Creative / /fly)</span>
            <span className="text-[#38bdf8]">2× Space · Shift Down</span>
            <span className="text-[#94a3b8]">Desktop Mine / Place</span>
            <span className="text-white">Hold L-Click · R-Click</span>
            <span className="text-[#94a3b8]">FTB Command Hub</span>
            <span className="text-[#38bdf8]">O</span>
            <span className="text-[#94a3b8]">Enchanting &amp; Anvil</span>
            <span className="text-[#c084fc]">K</span>
            <span className="text-[#94a3b8]">FE Machines Console</span>
            <span className="text-[#38bdf8]">M (Side Drawer: F)</span>
            <span className="text-[#94a3b8]">Base Guard Barracks</span>
            <span className="text-[#fbbf24]">U</span>
            <span className="text-[#94a3b8]">FTB Quests / JEI</span>
            <span className="text-[#f59e0b]">Q · J</span>
            {!isSkyblock && (
              <>
                <span className="text-[#94a3b8]">Waystones / Dimensions</span>
                <span className="text-[#22d3ee]">B</span>
              </>
            )}
            <span className="text-[#94a3b8]">FTB Chunks &amp; Claims</span>
            <span className="text-[#10b981]">L</span>
            <span className="text-[#94a3b8]">Starter Depot &amp; AE2 ME</span>
            <span className="text-[#22d3ee]">G</span>
            <span className="text-[#94a3b8]">Eat Field Ration</span>
            <span className="text-[#6ee7b7]">R</span>
            <span className="text-[#94a3b8]">Co-op Multiplayer / Chat</span>
            <span className="text-[#34d399]">P · T</span>
            <span className="text-[#94a3b8]">3×3 Bore / Build Mode</span>
            <span className="text-[#a855f7]">N · Y</span>
            <span className="text-[#94a3b8]">Backpack / Hide HUD</span>
            <span className="text-white">I · H</span>
          </div>
        </div>
      )}

      {/* Transient Toast Notification */}
      {toast && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-30 pointer-events-none max-w-[94vw] ${
            isLandscapePhone
              ? 'top-[calc(3.15rem+env(safe-area-inset-top,0px))]'
              : isPortraitPhone
                ? 'top-[calc(6.2rem+env(safe-area-inset-top,0px))]'
                : 'top-[calc(6rem+env(safe-area-inset-top,0px))] md:top-[calc(7rem+env(safe-area-inset-top,0px))]'
          }`}
        >
          <div
            className={`hud-glass rounded-xl px-3 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-xs font-medium text-center ${
              toast.tone === 'claim_locked' || toast.tone === 'error'
                ? 'border-[#ef4444]/60 text-[#fca5a5]'
                : 'border-[#22d3ee]/50 text-[#e0f2fe]'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}

      {/* LIVE CHAT & MINECRAFT COMMANDS OVERLAY (Only Shown When Opened or Active Messages Arrive) */}
      {!effectiveHudMinimized && (chatOpen || (visibleChatMessages.length > 0 && !showMobileControls)) && (
        <div
          className={`pointer-events-auto fixed z-30 flex flex-col gap-1.5 ${
            showMobileControls
              ? isLandscapePhone
                ? 'left-1/2 -translate-x-1/2 bottom-[calc(4.6rem+env(safe-area-inset-bottom,0px))] w-[min(360px,80vw)]'
                : isSmallPhone
                  ? 'left-1/2 -translate-x-1/2 bottom-[calc(7.5rem+env(safe-area-inset-bottom,0px))] w-[94vw] max-w-xs'
                  : 'left-1/2 -translate-x-1/2 bottom-[calc(8.5rem+env(safe-area-inset-bottom,0px))] w-[90vw] max-w-xs'
              : 'left-[calc(1rem+env(safe-area-inset-left,0px))] bottom-[calc(6rem+env(safe-area-inset-bottom,0px))] w-72 sm:w-80'
          }`}
        >
          {visibleChatMessages.length > 0 && (
            <div
              ref={chatScrollRef}
              className={`rounded-xl px-3 py-2 space-y-1 text-xs overflow-y-auto transition-all ${
                chatOpen
                  ? 'hud-glass max-h-44'
                  : 'bg-[#0b0f18]/55 border border-white/5 max-h-24 pointer-events-none'
              }`}
            >
              {visibleChatMessages.map((m) => (
                <div key={m.id} className="leading-snug break-words">
                  {m.system ? (
                    <span className="text-[#94a3b8] italic">{m.text}</span>
                  ) : (
                    <>
                      <span className="font-semibold text-[#22d3ee]">{m.senderName}: </span>
                      <span className="text-[#f1f5f9]">{m.text}</span>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}

          {chatOpen && (
            <div className="space-y-1">
              {chatDraft.startsWith('/') && (
                <div className="flex flex-wrap gap-1 px-0.5">
                  {(isLocalOp
                    ? [
                        '/sethome base',
                        '/home base',
                        '/ah',
                        '/mcmmo',
                        '/kit starter',
                        '/rtp',
                        '/time set day',
                        ...(isLocalOwner ? ['/weather clear', '/weather rain'] : []),
                        effectiveMode === 'peaceful' ? '/gamemode survival' : '/gamemode creative',
                        '/help',
                      ]
                    : ['/sethome base', '/home base', '/ah', '/mcmmo', '/rtp', '/help']
                  ).map((cmdChip) => (
                    <button
                      key={cmdChip}
                      type="button"
                      onClick={() => {
                        onSendChat(cmdChip);
                        setChatDraft('');
                        setChatOpen(false);
                      }}
                      className="rounded-md border border-[#38bdf8]/40 bg-[#0d1628]/90 hover:bg-[#172540] px-2 py-0.5 font-mono text-[10px] text-[#7dd3fc] cursor-pointer"
                    >
                      {cmdChip}
                    </button>
                  ))}
                </div>
              )}
              <form onSubmit={handleSubmitChat} className="hud-glass rounded-xl p-1.5 flex items-center gap-1.5">
                <input
                  ref={chatInputRef}
                  type="text"
                  value={chatDraft}
                  onChange={(e) => setChatDraft(e.target.value)}
                  maxLength={180}
                  placeholder="Chat or /command (e.g. /time set day, /help)..."
                  className="flex-1 min-w-0 bg-transparent px-2 py-1.5 text-base sm:text-xs text-white placeholder-[#64748b] focus:outline-none"
                />
                {isMultiplayer && (
                  <button
                    type="button"
                    onClick={() => {
                      onShareLocationInChat();
                      setChatOpen(false);
                    }}
                    title="Share your coordinates in chat"
                    className="min-h-[40px] min-w-[40px] sm:min-h-[30px] sm:min-w-[30px] flex items-center justify-center rounded-lg text-[#94a3b8] hover:text-[#22d3ee] hover:bg-white/10 cursor-pointer shrink-0"
                  >
                    <MapPin className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                  </button>
                )}
                <button
                  type="submit"
                  aria-label="Send chat or command"
                  className="min-h-[40px] min-w-[40px] sm:min-h-[30px] sm:min-w-[30px] flex items-center justify-center rounded-lg bg-[#22d3ee] text-[#06131a] hover:bg-[#38bdf8] cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setChatOpen(false)}
                  aria-label="Close chat"
                  className="min-h-[40px] min-w-[40px] sm:min-h-[30px] sm:min-w-[30px] flex items-center justify-center rounded-lg text-[#94a3b8] hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* BOTTOM AREA: Twin-Stick Ultra-Clean Mobile HUD OR Desktop Vitals + Hotbar */}
      {(() => {
        const leftTouchCluster = showMobileControls ? (
          <div className="pointer-events-auto flex flex-col items-start gap-2 shrink-0 pl-1 pb-0.5">
            <button
              type="button"
              {...bindInstantTap(onToggleTouchCrouch)}
              title="Toggle Sneak / Crouch (Edge-safe bridging, shield block, & crouch-placing)"
              aria-label="Toggle Sneak"
              className={`hud-glass rounded-full font-bold active:scale-95 transition-all select-none touch-manipulation inline-flex items-center justify-center ${
                isLandscapePhone
                  ? 'min-h-[40px] px-3.5 text-[11px]'
                  : 'min-h-[44px] px-4 text-xs'
              } ${
                touchCrouching
                  ? 'border-[#22d3ee] bg-[#0c2d3b]/92 text-[#cffafe]'
                  : 'border-white/25 bg-[#0a0f18]/72 text-[#e2e8f0]'
              }`}
            >
              <span>{touchCrouching ? 'Sneak · ON' : 'Sneak'}</span>
            </button>
            <TouchJoystick
              mode="move"
              onMove={onTouchMove}
              compact={isLandscapePhone}
              smallPhone={isSmallPhone}
              tablet={isTablet}
              sizePreset={thumbstickSize}
            />
          </div>
        ) : null;

        const actionCircleSize = isLandscapePhone
          ? 'w-[46px] h-[46px] text-[10px]'
          : isSmallPhone
            ? 'w-[48px] h-[48px] text-[10px]'
            : 'w-[52px] h-[52px] text-[11px]';

        const jumpCircleSize = isLandscapePhone
          ? 'w-[50px] h-[50px] text-[11px]'
          : isSmallPhone
            ? 'w-[54px] h-[54px] text-xs'
            : 'w-[60px] h-[60px] text-xs';

        const rightTouchCluster = showMobileControls ? (
          <div className="pointer-events-auto flex flex-col items-end gap-2 shrink-0 pr-1 pb-0.5">
            {/* Contextual Flight Controls: ONLY visible when flight is available/active */}
            {canFly && (
              <div className="flex items-center justify-end gap-1.5">
                {isFlying && (
                  <>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onTouchFlyVertical?.(1);
                      }}
                      onPointerUp={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onTouchFlyVertical?.(0);
                      }}
                      onPointerLeave={() => onTouchFlyVertical?.(0)}
                      onPointerCancel={() => onTouchFlyVertical?.(0)}
                      aria-label="Fly Up"
                      className="hud-glass min-h-[40px] min-w-[44px] rounded-full border-[#38bdf8]/75 bg-[#082f49]/85 font-bold text-[#e0f2fe] text-xs active:scale-95 select-none touch-manipulation inline-flex items-center justify-center"
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onTouchFlyVertical?.(-1);
                      }}
                      onPointerUp={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onTouchFlyVertical?.(0);
                      }}
                      onPointerLeave={() => onTouchFlyVertical?.(0)}
                      onPointerCancel={() => onTouchFlyVertical?.(0)}
                      aria-label="Fly Down"
                      className="hud-glass min-h-[40px] min-w-[44px] rounded-full border-[#38bdf8]/60 bg-[#0c273b]/85 font-bold text-[#bae6fd] text-xs active:scale-95 select-none touch-manipulation inline-flex items-center justify-center"
                    >
                      ▼
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onToggleFly?.();
                  }}
                  aria-label="Toggle Flight"
                  className={`hud-glass min-h-[40px] px-3 rounded-full font-bold text-[11px] active:scale-95 transition-all select-none touch-manipulation inline-flex items-center justify-center gap-1 ${
                    isFlying
                      ? 'border-[#fbbf24] bg-[#451a03]/88 text-[#fef3c7]'
                      : 'border-[#38bdf8]/45 bg-[#0a0f18]/72 text-[#7dd3fc]'
                  }`}
                >
                  <Wind className="w-3.5 h-3.5 shrink-0" />
                  <span>{isFlying ? 'Fly' : 'Fly'}</span>
                </button>
              </div>
            )}

            {/* Upper Thumb-Arc: Attack & Place/Use ONLY */}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                {...bindHoldRepeat(onTouchAttack)}
                aria-label={isHoldingRangedWeapon ? 'Fire Ranged Weapon' : 'Attack'}
                className={`hud-glass rounded-full font-bold active:scale-95 transition-transform select-none touch-manipulation flex flex-col items-center justify-center gap-0.5 ${actionCircleSize} ${
                  isHoldingRangedWeapon
                    ? 'border-[#38bdf8]/85 bg-[#0c2338]/88 text-[#bae6fd]'
                    : hoverTarget?.kind === 'mob' || (effectiveMode === 'survival' && dayNight.isNight)
                      ? 'border-[#ef4444]/85 bg-[#3b0d14]/88 text-[#fecaca]'
                      : 'border-[#f87171]/55 bg-[#1a0d12]/78 text-[#fca5a5]'
                }`}
              >
                {isHoldingRangedWeapon ? (
                  <>
                    <Crosshair className="w-4 h-4 shrink-0" />
                    <span className="leading-none">Fire</span>
                    <span className="font-mono text-[8px] leading-none text-[#7dd3fc] tabular-nums">
                      {rangedAmmoCount >= 999 ? 'INF' : rangedAmmoCount}
                    </span>
                  </>
                ) : (
                  <>
                    <Sword className="w-4 h-4 shrink-0" />
                    <span className="leading-none">Atk</span>
                  </>
                )}
              </button>

              <button
                type="button"
                {...bindInstantTap(onTouchPlace)}
                aria-label="Place or Use"
                className={`hud-glass rounded-full font-bold border-[#10b981]/65 bg-[#07261e]/82 text-[#6ee7b7] active:scale-95 transition-transform select-none touch-manipulation flex flex-col items-center justify-center gap-0.5 ${actionCircleSize}`}
              >
                <span className="leading-none">Use</span>
                <span className="font-mono text-[8px] leading-none text-[#a7f3d0]/80">Place</span>
              </button>
            </div>

            {/* Primary Right Thumb Zone: Large Fixed Look Thumbstick + Jump Button */}
            <div className="flex items-end gap-2">
              <TouchJoystick
                mode="look"
                onLookVelocity={onTouchLookVelocity}
                compact={isLandscapePhone}
                smallPhone={isSmallPhone}
                tablet={isTablet}
                sizePreset={thumbstickSize}
              />

              <button
                type="button"
                {...bindInstantTap(onTouchJump)}
                aria-label="Jump"
                className={`hud-glass rounded-full font-extrabold border-white/40 bg-[#111927]/85 text-white active:scale-95 transition-transform select-none touch-manipulation flex items-center justify-center shadow-[0_8px_20px_rgba(0,0,0,0.55)] ${jumpCircleSize}`}
              >
                <span>Jump</span>
              </button>
            </div>
          </div>
        ) : null;

        const centerHudStack = (
          <div
            className={`flex flex-col items-center min-w-0 ${
              isLandscapePhone && showMobileControls
                ? 'flex-1 max-w-[420px] gap-0.5'
                : isCompactPhone
                  ? 'w-full gap-1'
                  : 'w-full gap-1.5'
            }`}
          >
            {/* CONTEXTUAL FRONTIER INTERACT PROMPT (Only shown when standing right next to a Shrine, Wandering Trader, or Pedestal, or while riding a mount) */}
            {!effectiveHudMinimized && (nearbyFrontierTarget || isMounted) && (
              <div className="pointer-events-auto flex items-center justify-center gap-1.5 flex-wrap">
                {nearbyFrontierTarget && onInteractFrontierTarget && (
                  <button
                    type="button"
                    onClick={onInteractFrontierTarget}
                    className="min-h-[38px] px-3 py-1 rounded-lg bg-[#111827]/95 border border-[#fbbf24]/75 text-[#fef3c7] hover:bg-[#1e293b] text-xs font-semibold flex items-center gap-1.5 shadow-lg cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />
                    <span className="truncate max-w-[200px]">
                      {nearbyFrontierTarget.kind === 'trader'
                        ? `Trade: ${nearbyFrontierTarget.label}`
                        : nearbyFrontierTarget.kind === 'pedestal'
                          ? `Inspect: ${nearbyFrontierTarget.label}`
                          : `Challenge: ${nearbyFrontierTarget.label}`}
                    </span>
                    {!isCompactPhone && (
                      <span className="font-mono text-[10px] text-[#fbbf24]">(E)</span>
                    )}
                  </button>
                )}
                {isMounted && onToggleMount && (
                  <button
                    type="button"
                    onClick={onToggleMount}
                    className="min-h-[38px] px-3 py-1 rounded-lg bg-[#0c2338]/95 border border-[#38bdf8]/75 text-[#bae6fd] hover:bg-[#163654] text-xs font-semibold flex items-center gap-1.5 shadow-lg cursor-pointer"
                  >
                    <Wind className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                    <span>Dismount{isCompactPhone ? '' : ' (H)'}</span>
                  </button>
                )}
              </div>
            )}

            {/* ON-DEMAND FTB GADGET & TOOL TRAY (Collapsed by Default for Maximum 3D Viewport Clarity) */}
            {!effectiveHudMinimized && actionBarOpen && (
              <div className="pointer-events-auto hud-glass rounded-xl px-1.5 sm:px-2 py-1 flex items-center gap-1 sm:gap-1.5 max-w-full overflow-x-auto no-scrollbar touch-pan-x flex-nowrap">
                {hasUnlockedMount && onToggleMount && (
                  <button
                    type="button"
                    onClick={onToggleMount}
                    title="Mount or Dismount Steed (H)"
                    className={`rounded-lg bg-white/6 hover:bg-white/12 px-2 py-1 min-h-[28px] inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      isMounted ? 'text-[#38bdf8]' : 'text-[#bae6fd]'
                    }`}
                  >
                    <Wind className="w-3 h-3 shrink-0" />
                    {isMounted ? 'Dismount' : 'Mount'}
                  </button>
                )}

                {isHoldingRangedWeapon && onOpenCompanions && (
                  <button
                    type="button"
                    onClick={onOpenCompanions}
                    title="Open Quiver Ammo Selector"
                    className="rounded-lg bg-white/6 hover:bg-white/12 px-2 py-1 min-h-[28px] inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold text-[#7dd3fc] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Crosshair className="w-3 h-3 shrink-0" />
                    {rangedAmmoLabel}: {rangedAmmoCount >= 999 ? 'INF' : rangedAmmoCount}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onCycleMiningGadgetMode}
                  title={`Toggle ${pickMeta.name} Mode (N)`}
                  className={`rounded-lg bg-white/6 hover:bg-white/12 px-2 py-1 min-h-[28px] inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    miningMode === 'bore_3x3' ? 'text-[#fbbf24]' : 'text-[#22d3ee]'
                  }`}
                >
                  <Zap className="w-3 h-3 shrink-0" />
                  {miningMode === 'bore_3x3' ? '3×3 Bore' : '1×1'}
                </button>

                <button
                  type="button"
                  onClick={onCycleBuildingGadgetMode}
                  title="Cycle Building Gadget Template (Y)"
                  className={`rounded-lg bg-white/6 hover:bg-white/12 px-2 py-1 min-h-[28px] inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    buildingMode !== 'single' ? 'text-[#34d399]' : 'text-[#cbd5e1]'
                  }`}
                >
                  <Grid className="w-3 h-3 shrink-0" />
                  {BUILDING_MODE_LABELS[buildingMode]}
                </button>

                <button
                  type="button"
                  onClick={onEatRation}
                  title="Eat Best Meal (R)"
                  className="rounded-lg bg-white/6 hover:bg-white/12 px-2 py-1 min-h-[28px] inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold text-[#6ee7b7] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Utensils className="w-3 h-3 shrink-0" />
                  Eat ({rationCount})
                </button>

                {isCompactPhone && onOpenPersonalHelper && character.personalHelper && (
                  <button
                    type="button"
                    onClick={onOpenPersonalHelper}
                    className="rounded-lg bg-[#10b981]/18 hover:bg-[#10b981]/28 border border-[#34d399]/40 px-2 py-1 min-h-[28px] inline-flex items-center gap-1 text-[10px] font-semibold text-[#a7f3d0] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck className="w-3 h-3 shrink-0" />
                    Helper
                  </button>
                )}

                {canFly && !showMobileControls && (
                  <button
                    type="button"
                    onClick={onToggleFly}
                    className={`rounded-lg bg-white/6 hover:bg-white/12 px-2 py-1 min-h-[28px] inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      isFlying ? 'text-[#fbbf24]' : 'text-[#7dd3fc]'
                    }`}
                  >
                    <Wind className="w-3 h-3 shrink-0" />
                    {isFlying ? 'Fly: ON' : 'Fly'}
                  </button>
                )}
              </div>
            )}

            {/* URGENT MOBILE PROMPTS ONLY (Eat when starving / Reel when fish bites) */}
            {!effectiveHudMinimized && isUltraCleanMobile && (
              (hungerPct <= 30 && rationCount > 0) ||
              (onFishingAction && fishingState?.status === 'biting')
            ) && (
              <div className="pointer-events-auto flex items-center justify-center gap-2">
                {hungerPct <= 30 && rationCount > 0 && (
                  <button
                    type="button"
                    onClick={onEatRation}
                    className="min-h-[36px] rounded-lg bg-[#92400e]/92 border border-[#f59e0b] px-3 py-1 font-mono text-[11px] font-bold text-[#fef3c7] cursor-pointer"
                  >
                    Low Food · Eat ({rationCount})
                  </button>
                )}
                {onFishingAction && fishingState?.status === 'biting' && (
                  <button
                    type="button"
                    onClick={onFishingAction}
                    className="min-h-[36px] rounded-lg bg-[#d97706] border border-[#fde68a] px-3 py-1 font-mono text-[11px] font-bold text-[#111419] cursor-pointer"
                  >
                    🎣 REEL IN!
                  </button>
                )}
              </div>
            )}

            {/* CONTEXTUAL MICRO-LINE: Desktop Only (Moved to Menu on Mobile for Ultra-Clean 3D Viewport) */}
            {!effectiveHudMinimized && !isUltraCleanMobile && (
              <div className="pointer-events-auto flex items-center justify-start sm:justify-center gap-1.5 sm:gap-2.5 max-w-full overflow-x-auto no-scrollbar touch-pan-x flex-nowrap px-1 text-[10px] sm:text-[11px] font-medium drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                {selectedItemMeta && (
                  <span className="text-[#f1f5f9] truncate max-w-[110px] sm:max-w-[180px] shrink-0">
                    {isCompactPhone ? selectedItemMeta.shortName || selectedItemMeta.name : selectedItemMeta.name}
                  </span>
                )}

                {!actionBarOpen && miningMode === 'bore_3x3' && (
                  <button
                    type="button"
                    onClick={onCycleMiningGadgetMode}
                    className="font-mono text-[#fbbf24] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    3×3
                  </button>
                )}

                {!actionBarOpen && buildingMode !== 'single' && (
                  <button
                    type="button"
                    onClick={onCycleBuildingGadgetMode}
                    className="font-mono text-[#34d399] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    {BUILDING_MODE_LABELS[buildingMode]}
                  </button>
                )}

                {!actionBarOpen && isFlying && !showMobileControls && (
                  <button
                    type="button"
                    onClick={onToggleFly}
                    className="font-mono text-[#7dd3fc] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    Flying · {ftbFlightBoostTier === 3 ? '3.5×' : ftbFlightBoostTier === 2 ? '2×' : '1×'}
                  </button>
                )}

                {hungerPct <= 30 && rationCount > 0 && (
                  <button
                    type="button"
                    onClick={onEatRation}
                    className="rounded-md bg-[#f59e0b]/25 border border-[#f59e0b]/70 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#fde68a] cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    {isCompactPhone ? 'Eat!' : 'Low Food · Eat (R)'}
                  </button>
                )}

                {/* Live Combat Combo Multiplier Badge (shown only during active hit streak) */}
                {combatCombo && combatCombo.hits >= 2 && combatCombo.expiresAtMs > ritualNowMs && (
                  <div className="rounded-md bg-[#2b1218]/92 border border-[#f43f5e]/75 px-1.5 sm:px-2 py-0.5 font-mono text-[10px] font-bold text-[#fda4af] inline-flex items-center gap-1 shrink-0 tabular-nums whitespace-nowrap">
                    <Flame className="w-3 h-3 text-[#fb923c] shrink-0" />
                    <span>
                      {isCompactPhone
                        ? `${combatCombo.hits}× (×${combatCombo.multiplier.toFixed(1)})`
                        : `${combatCombo.hits}× ${combatCombo.tierLabel} · ×${combatCombo.multiplier.toFixed(2)} DMG`}
                    </span>
                  </div>
                )}

                {/* Flux Dash Kinetic Dodge Button (Hotkey: V) */}
                {onTriggerFluxDash && (() => {
                  const remMs = Math.max(0, dashReadyAtMs - ritualNowMs);
                  const ready = remMs <= 0;
                  return (
                    <button
                      type="button"
                      onClick={onTriggerFluxDash}
                      disabled={!ready}
                      title="Flux Dash & Dodge i-Frames (V)"
                      className={`rounded-md px-1.5 sm:px-2 py-0.5 font-mono text-[10px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors tabular-nums border whitespace-nowrap ${
                        ready
                          ? 'bg-[#0c2738]/90 hover:bg-[#103850] border-[#38bdf8]/70 text-[#7dd3fc] cursor-pointer'
                          : 'bg-[#141922]/85 border-white/10 text-[#64748b] cursor-not-allowed'
                      }`}
                    >
                      <Wind className="w-2.5 h-2.5 shrink-0" />
                      <span>
                        {ready
                          ? isCompactPhone
                            ? 'Dash'
                            : 'Dash (V)'
                          : `${(remMs / 1000).toFixed(1)}s`}
                      </span>
                    </button>
                  );
                })()}

                {/* Contextual 3D Water Fishing Button (Hotkey: F) — appears only when near water or fishing */}
                {onFishingAction &&
                  fishingState &&
                  (fishingState.nearWater || fishingState.status !== 'idle') && (
                    <button
                      type="button"
                      onClick={onFishingAction}
                      title="Cast or Reel 3D Fishing Line (F)"
                      className={`rounded-md px-1.5 sm:px-2 py-0.5 font-mono text-[10px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer border whitespace-nowrap ${
                        fishingState.status === 'biting'
                          ? 'bg-[#d97706] hover:bg-[#f59e0b] border-[#fde68a] text-[#111419]'
                          : fishingState.status === 'casting'
                            ? 'bg-[#0e2a35]/95 hover:bg-[#133947] border-[#22d3ee]/70 text-[#67e8f9]'
                            : 'bg-[#0f2633]/90 hover:bg-[#16384a] border-[#38bdf8]/60 text-[#bae6fd]'
                      }`}
                    >
                      <span>🎣</span>
                      <span>
                        {fishingState.status === 'biting'
                          ? isCompactPhone
                            ? 'REEL!'
                            : 'REEL IN! (F)'
                          : fishingState.status === 'casting'
                            ? isCompactPhone
                              ? 'Wait…'
                              : `Waiting${fishingState.streak > 0 ? ` · ${fishingState.streak}🔥` : ''} (F)`
                            : isCompactPhone
                              ? 'Fish'
                              : 'Fish (F)'}
                      </span>
                    </button>
                  )}

                <button
                  type="button"
                  onClick={() => setActionBarOpen((v) => !v)}
                  title={actionBarOpen ? 'Hide Spells & Tool Modes' : 'Show Spells & Tool Modes'}
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0 whitespace-nowrap ${
                    actionBarOpen
                      ? 'bg-[#22d3ee]/20 text-[#22d3ee]'
                      : 'bg-black/45 text-[#cbd5e1] hover:text-white border border-white/10'
                  }`}
                >
                  <Zap className="w-2.5 h-2.5 shrink-0" />
                  <span>
                    {actionBarOpen
                      ? 'Hide'
                      : isCompactPhone
                        ? 'Tools'
                        : 'Spells & Tools'}
                  </span>
                </button>
              </div>
            )}

            {/* LIVE EQUIPPED ITEMS STRIP: Desktop only (keeps mobile gameplay ultra-clean) */}
            {!effectiveHudMinimized && !isUltraCleanMobile && (!isCompactPhone || actionBarOpen) && (() => {
              const eq = getEquippedSlots(character);
              const backId: ResourceItemId | null =
                character.backEquipment && character.backEquipment !== 'none'
                  ? (character.backEquipment as ResourceItemId)
                  : null;
              const entries: { tag: string; label: string; itemId: ResourceItemId }[] = [];
              if (eq.helmet) entries.push({ tag: 'HLM', label: 'Helmet', itemId: eq.helmet });
              if (eq.chestplate) entries.push({ tag: 'CHS', label: 'Chestplate', itemId: eq.chestplate });
              if (eq.leggings) entries.push({ tag: 'LEG', label: 'Leggings', itemId: eq.leggings });
              if (eq.boots) entries.push({ tag: 'BTS', label: 'Boots', itemId: eq.boots });
              if (eq.weapon) entries.push({ tag: 'WPN', label: 'Weapon', itemId: eq.weapon });
              if (eq.offhand) entries.push({ tag: 'OH', label: 'Offhand', itemId: eq.offhand });
              if (eq.ring1) entries.push({ tag: 'R1', label: 'Ring 1', itemId: eq.ring1 });
              if (eq.ring2) entries.push({ tag: 'R2', label: 'Ring 2', itemId: eq.ring2 });
              if (backId) entries.push({ tag: 'BCK', label: 'Back', itemId: backId });
              if (entries.length === 0) return null;

              return (
                <div className="pointer-events-auto flex items-center justify-center gap-1 max-w-full overflow-x-auto no-scrollbar px-1">
                  {entries.map((entry) => {
                    const meta = ITEMS[entry.itemId];
                    const spec = getEquipmentItemSpec(entry.itemId);
                    const dur = getGearDurabilityStatus(character, entry.itemId);
                    return (
                      <button
                        key={`${entry.tag}_${entry.itemId}`}
                        type="button"
                        onClick={onOpenInventory}
                        title={`${entry.label}: ${meta?.name || entry.itemId}${spec?.shortBonus ? ` · ${spec.shortBonus}` : ''}${dur.hasDurability ? ` · ${dur.current}/${dur.max}` : dur.poweredByFe ? ' · FE Powered' : ''} (Click to manage gear)`}
                        className="relative flex items-center gap-1 bg-[#18181b]/90 hover:bg-[#27272a]/95 border border-[#52525b] hover:border-[#38bdf8] rounded px-1.5 py-0.5 cursor-pointer transition-colors shrink-0"
                      >
                        <span className="font-mono text-[8px] font-bold text-[#94a3b8] leading-none">
                          {entry.tag}
                        </span>
                        <FtbGearArtwork
                          visual={{ category: 'item', itemId: entry.itemId }}
                          size={isSmallPhone ? 13 : 15}
                        />
                        {!isCompactPhone && (
                          <span className="text-[9px] font-medium text-[#e4e4e7] leading-none max-w-[68px] truncate">
                            {meta?.shortName || entry.itemId}
                          </span>
                        )}
                        {(dur.hasDurability || dur.poweredByFe) && (
                          <div className="absolute left-0.5 right-0.5 bottom-0 h-[2px] bg-black/85 overflow-hidden">
                            <div
                              className="h-full"
                              style={{
                                width: `${dur.poweredByFe ? 100 : dur.percent}%`,
                                backgroundColor: dur.barColorHex,
                              }}
                            />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })()}

            {/* PERSONAL SURVIVAL HELPER + GRAVESTONE + DRACONIC ARMOR SHIELD STRIPS */}
            {!effectiveHudMinimized && (() => {
              const helper = character.personalHelper;
              const showHelperStrip =
                Boolean(helper) &&
                (!isUltraCleanMobile || !helper?.alive || Boolean(character.deathGravestone));
              const draconicProfile = computeDraconicArmorShieldProfile(character.equippedSlots);
              const showDraconicStrip = !isUltraCleanMobile && draconicProfile.maxShield > 0;
              if (!showHelperStrip && !showDraconicStrip) return null;
              return (
                <div className="pointer-events-auto w-full max-w-[490px] px-1 flex flex-col gap-1">
                  {showHelperStrip && helper && (() => {
                    const stats = computeHelperStats(helper);
                    const task = HELPER_TASK_MAP[helper.taskId];
                    const respawnSec =
                      !helper.alive && helper.respawnAtMs
                        ? Math.max(0, Math.ceil((helper.respawnAtMs - ritualNowMs) / 1000))
                        : 0;
                    return (
                      <div className="flex items-center justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenPersonalHelper?.()}
                          className={`flex-1 min-w-0 flex items-center justify-between gap-2 px-2 py-0.5 sm:px-2.5 sm:py-1 border text-[10px] font-mono tabular-nums cursor-pointer transition-colors ${
                            helper.alive
                              ? 'bg-[#10191d]/92 border-[#34d399]/55 hover:border-[#34d399] text-[#d1fae5]'
                              : 'bg-[#2a0f14]/92 border-[#ef4444]/65 hover:border-[#f87171] text-[#fecaca]'
                          }`}
                        >
                          <span className="truncate font-bold">
                            {helper.name}:{' '}
                            {helper.alive
                              ? `${Math.round(helper.hp)}/${stats.maxHp} HP · ${task?.label || helper.taskId}`
                              : `SLAIN · Respawn ${respawnSec}s`}
                          </span>
                          <span className="shrink-0 text-[#fbbf24]">Manage</span>
                        </button>
                        {character.deathGravestone && onRecoverGravestone && (
                          <button
                            type="button"
                            onClick={onRecoverGravestone}
                            className="px-2 py-0.5 sm:py-1 bg-[#7f1d1d]/92 hover:bg-[#991b1b] border border-[#f87171]/70 text-[10px] font-mono font-bold text-[#fee2e2] shrink-0 cursor-pointer"
                          >
                            Grave
                          </button>
                        )}
                      </div>
                    );
                  })()}

                  {showDraconicStrip && (() => {
                    const shieldPts = Math.min(
                      draconicProfile.maxShield,
                      Math.max(0, character.draconicShieldPoints ?? draconicProfile.maxShield)
                    );
                    const entropy = Math.min(100, Math.max(0, character.draconicShieldEntropy ?? 0));
                    const shieldPct = Math.round((shieldPts / Math.max(1, draconicProfile.maxShield)) * 100);
                    const rfPct = Math.round(
                      ((character.draconicArmorRf ?? draconicProfile.maxArmorRf) / Math.max(1, draconicProfile.maxArmorRf)) * 100
                    );
                    return (
                      <div className="bg-[#0e101c]/92 border border-[#38bdf8]/65 px-2 py-0.5 sm:py-1 space-y-0.5 font-mono text-[9px] tabular-nums">
                        <div className="flex items-center justify-between gap-2 text-[#7dd3fc]">
                          <span className="font-bold truncate">
                            {isCompactPhone ? 'Shield' : `${draconicProfile.tierLabel} Shield`}: {Math.round(shieldPts)}/{draconicProfile.maxShield}
                          </span>
                          <span className={`shrink-0 ${entropy >= 60 ? 'text-[#f87171] font-bold' : 'text-[#fbbf24]'}`}>
                            Ent {Math.round(entropy)}% · RF {rfPct}%
                          </span>
                        </div>
                        <div className="w-full h-1 sm:h-1.5 bg-[#070a12] border border-black overflow-hidden">
                          <div
                            className="h-full bg-[#38bdf8] transition-all duration-150"
                            style={{ width: `${shieldPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>
              );
            })()}

            {/* SURVIVAL VITALS: Ultra-Slim Single Bar on Landscape Phones, Classic Hearts/Hunger on Portrait & Desktop */}
            {!effectiveHudMinimized && (
              isLandscapePhone ? (
                <div className="pointer-events-none w-full px-0.5 flex flex-col gap-0.5">
                  <div className="flex items-center gap-1.5 font-mono text-[9px] font-bold tabular-nums">
                    <div className="flex-1 flex items-center gap-1 bg-[#141417]/90 border border-black px-1 py-0.5">
                      <span className="text-[#f87171] shrink-0">♥</span>
                      <div className="flex-1 h-1.5 bg-[#27272a] overflow-hidden">
                        <div
                          className="h-full bg-[#dc2626] transition-all duration-150"
                          style={{ width: `${Math.max(0, Math.min(100, (character.health / Math.max(1, character.maxHealth)) * 100))}%` }}
                        />
                      </div>
                      <span className="text-white shrink-0">{healthHearts}/10</span>
                    </div>
                    <span className="px-1 py-0.5 bg-[#141417]/95 border border-[#4ade80]/50 text-[#86efac] shrink-0">
                      Lv{character.level}
                    </span>
                    <div className="flex-1 flex items-center gap-1 bg-[#141417]/90 border border-black px-1 py-0.5">
                      <div className="flex-1 h-1.5 bg-[#27272a] overflow-hidden">
                        <div
                          className="h-full bg-[#d97706] transition-all duration-150"
                          style={{ width: `${hungerPct}%` }}
                        />
                      </div>
                      <span className="text-[#fcd34d] shrink-0">{hungerShanks}/10</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="pointer-events-none w-full max-w-[490px] px-0.5 sm:px-1 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between gap-1 sm:gap-2 px-0.5">
                    {/* Left: 10 Classic Minecraft Red Pixel Hearts + Armor Shield Pip Count */}
                    <div className="flex items-center gap-1 min-w-0">
                      <div
                        className={`flex items-center ${isSmallPhone ? 'gap-[1.5px]' : 'gap-[2px]'}`}
                        title={`Health: ${Math.round(character.health)}/${character.maxHealth}`}
                      >
                        {Array.from({ length: 10 }).map((_, i) => {
                          const filled = i < healthHearts;
                          return (
                            <span
                              key={i}
                              className={`inline-block ${
                                isSmallPhone ? 'w-2.5 h-2.5' : 'w-3 h-3 sm:w-3.5 sm:h-3.5'
                              } border border-black ${
                                filled
                                  ? 'bg-[#dc2626] shadow-[inset_1px_1px_0_#fca5a5,inset_-1px_-1px_0_#7f1d1d]'
                                  : 'bg-[#18181b]/90 shadow-[inset_1px_1px_0_#3f3f46]'
                              }`}
                              style={{
                                clipPath:
                                  'polygon(15% 0%, 40% 0%, 50% 18%, 60% 0%, 85% 0%, 100% 20%, 100% 55%, 50% 100%, 0% 55%, 0% 20%)',
                              }}
                            />
                          );
                        })}
                      </div>
                      {(() => {
                        const slotBonus = computeEquippedSlotsBonus(character);
                        const eqSlots = getEquippedSlots(character);
                        const displayArmorItem =
                          eqSlots.chestplate || eqSlots.helmet || eqSlots.leggings || eqSlots.boots || null;
                        const hasDraconic = hasEquippedOrCarriedItem(character, 'draconic_chestplate');
                        const baseArmorPts =
                          character.armorTier === 'none'
                            ? 0
                            : character.armorTier === 'leather'
                              ? 6
                              : character.armorTier === 'iron'
                                ? 12
                                : 16;
                        const totalArmorPts = Math.min(
                          20,
                          Math.max(hasDraconic ? 20 : 0, baseArmorPts + slotBonus.hudArmorPoints)
                        );
                        if (totalArmorPts <= 0) return null;
                        return (
                          <span
                            className="ml-0.5 px-1 bg-[#27272a]/90 border border-[#71717a] font-mono text-[8px] sm:text-[9px] font-bold text-[#e4e4e7] inline-flex items-center gap-0.5 shrink-0"
                            title={
                              slotBonus.activeSetBonus
                                ? `Armor ${totalArmorPts}/20 · ${slotBonus.activeSetBonus.setName} (${slotBonus.activeSetBonus.bonusSummary})`
                                : `Armor Defense Rating: ${totalArmorPts}/20`
                            }
                          >
                            <FtbGearArtwork
                              visual={
                                displayArmorItem
                                  ? { category: 'item', itemId: displayArmorItem }
                                  : hasDraconic
                                    ? { category: 'item', itemId: 'draconic_chestplate' }
                                    : { category: 'armor', tier: character.armorTier }
                              }
                              size={isSmallPhone ? 10 : 12}
                            />
                            <span>{totalArmorPts}</span>
                          </span>
                        );
                      })()}
                    </div>

                    {/* Right: 10 Classic Minecraft Hunger Drumsticks */}
                    <div
                      className={`flex items-center ${isSmallPhone ? 'gap-[1.5px]' : 'gap-[2px]'} shrink-0`}
                      title={`Hunger: ${hungerPct}%`}
                    >
                      {Array.from({ length: 10 }).map((_, i) => {
                        const filled = i < hungerShanks;
                        return (
                          <span
                            key={i}
                            className={`inline-block ${
                              isSmallPhone ? 'w-2.5 h-2.5' : 'w-3 h-3 sm:w-3.5 sm:h-3.5'
                            } border ${
                              filled
                                ? 'bg-[#b45309] border-[#fbbf24] shadow-[inset_1px_1px_0_#fcd34d,inset_-1px_-1px_0_#78350f]'
                                : 'bg-[#18181b]/90 border-black'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Classic Minecraft Emerald Green XP Level Bar + 2px Arcane Mana Micro-Line */}
                  <div className="relative w-full h-2 sm:h-2.5 bg-[#141417]/95 border border-black shadow-[inset_0_1px_2px_rgba(0,0,0,0.9)] flex items-center">
                    <div
                      className="h-full bg-[#4ade80] shadow-[inset_0_1px_0_#bbf7d0,inset_0_-1px_0_#15803d] transition-all duration-200"
                      style={{ width: `${Math.max(8, Math.min(100, ((character.xp || 0) % 500) / 5))}%` }}
                    />
                    <span className="absolute left-1/2 -translate-x-1/2 -top-2 font-mono text-[10px] sm:text-[11px] font-extrabold text-[#86efac] drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">
                      {character.level}
                    </span>
                  </div>
                  <div
                    className="w-full h-[2.5px] sm:h-[3px] bg-[#0b1220]/90 overflow-hidden"
                    title={`Mana: ${Math.round(mana)}/${Math.round(maxMana)} MP`}
                  >
                    <div
                      className="h-full bg-[#38bdf8] transition-all duration-150"
                      style={{ width: `${manaPct}%` }}
                    />
                  </div>
                </div>
              )
            )}

            {/* Classic Minecraft Offhand Slot + Bevelled Stone 9-Slot Hotbar */}
            <div
              className={`flex items-center justify-center max-w-full ${
                isCompactPhone ? 'w-full gap-1' : 'gap-2'
              }`}
            >
              {(() => {
                const offhandId = getEquippedSlots(character).offhand || null;
                if (!offhandId) return null;
                const offMeta = ITEMS[offhandId];
                const offDur = getGearDurabilityStatus(character, offhandId);
                return (
                  <button
                    type="button"
                    onClick={onOpenInventory}
                    title={`${offMeta?.name || 'Offhand Shield'} (${offDur.current}/${offDur.max} Durability) · Hold Shift/Crouch to Block 70% DMG`}
                    className={`pointer-events-auto relative shrink-0 bg-[#26262b]/95 border-2 border-[#71717a] shadow-[inset_0_2px_0_#3f3f46,inset_0_-2px_0_#18181b,0_6px_16px_rgba(0,0,0,0.85)] flex flex-col items-center justify-center hover:border-[#a1a1aa] transition-colors ${
                      isLandscapePhone
                        ? 'w-9 h-9 p-0.5'
                        : isPortraitPhone
                          ? isSmallPhone
                            ? 'w-9 h-9 p-0.5'
                            : 'w-10 h-10 p-0.5'
                          : 'w-[54px] h-[54px] sm:w-[60px] sm:h-[60px] p-1'
                    }`}
                  >
                    <div className="w-full h-full bg-[#18181b]/95 border-2 border-[#3f3f46] shadow-[inset_2px_2px_0_#09090b] flex flex-col items-center justify-center relative">
                      <span className="absolute left-0.5 top-0.5 font-mono text-[6px] sm:text-[8px] leading-none text-emerald-300 font-bold">
                        OH
                      </span>
                      <FtbGearArtwork
                        visual={{ category: 'item', itemId: offhandId }}
                        size={isCompactPhone ? 16 : 24}
                      />
                      {offDur.hasDurability && (
                        <div className="absolute left-1 right-1 bottom-0.5 h-[2.5px] bg-black/90 overflow-hidden">
                          <div
                            className="h-full transition-all duration-200"
                            style={{
                              width: `${offDur.percent}%`,
                              backgroundColor: offDur.barColorHex,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })()}

              <div
                className={`pointer-events-auto bg-[#26262b]/95 border-2 border-[#71717a] shadow-[inset_0_2px_0_#3f3f46,inset_0_-2px_0_#18181b,0_6px_16px_rgba(0,0,0,0.85)] max-w-full ${
                  isCompactPhone
                    ? 'flex-1 min-w-0 grid grid-cols-9 gap-0.5 p-0.5'
                    : 'p-1 flex items-center gap-1 overflow-x-auto no-scrollbar touch-pan-x'
                }`}
              >
                {character.hotbar.map((itemId, index) => {
                  const meta = itemId ? ITEMS[itemId] : null;
                  const qty = itemId ? character.inventory[itemId] || 0 : 0;
                  const active = character.selectedSlot === index;
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => onSelectSlot(index)}
                      onContextMenu={(e) => {
                        if (itemId && onClearHotbarSlot) {
                          e.preventDefault();
                          onClearHotbarSlot(index);
                        }
                      }}
                      className={`relative flex flex-col items-center justify-center cursor-pointer transition-transform ${
                        isLandscapePhone
                          ? 'w-full h-9 min-w-0'
                          : isPortraitPhone
                            ? isSmallPhone
                              ? 'w-full h-9 min-w-0'
                              : 'w-full h-10 min-w-0'
                            : 'w-11 h-11 sm:w-[50px] sm:h-[50px] shrink-0'
                      } ${
                        active
                          ? 'bg-[#3f3f46] border-2 border-[#f4f4f5] shadow-[inset_0_0_0_1px_#18181b,0_0_8px_rgba(255,255,255,0.35)] -translate-y-0.5'
                          : 'bg-[#18181b]/95 border-2 border-[#3f3f46] shadow-[inset_2px_2px_0_#09090b] hover:border-[#a1a1aa]'
                      }`}
                      title={
                        meta
                          ? `${meta.name} (${qty}) · Right-click to clear slot`
                          : `Empty Slot ${index + 1}`
                      }
                    >
                      <span
                        className={`absolute left-0.5 sm:left-1 top-0.5 font-mono ${
                          isCompactPhone ? 'text-[7px]' : 'text-[9px]'
                        } leading-none ${
                          active ? 'text-[#fef08a] font-bold' : 'text-[#71717a]'
                        }`}
                      >
                        {index + 1}
                      </span>
                      {meta && (qty > 0 || effectiveMode === 'peaceful') ? (
                        <>
                          {itemId && isFtbGearOrToolItem(itemId) ? (
                            <FtbGearArtwork
                              visual={{ category: 'item', itemId }}
                              size={isCompactPhone ? 15 : 20}
                            />
                          ) : (
                            <span
                              className={`${isCompactPhone ? 'w-3.5 h-3.5' : 'w-4 h-4 sm:w-5 sm:h-5'} border border-black/80`}
                              style={{
                                backgroundColor: meta.color,
                                boxShadow: `inset -3px -3px 0 ${meta.accentColor}, inset 1px 1px 0 rgba(255,255,255,0.35)`,
                              }}
                            />
                          )}
                          {!isCompactPhone && (
                            <span className="hidden sm:block mt-0.5 text-[9px] text-[#e4e4e7] leading-none truncate max-w-[44px]">
                              {meta.shortName}
                            </span>
                          )}
                          <span className="absolute right-0.5 sm:right-1 bottom-0.5 font-mono text-[8px] sm:text-[10px] leading-none font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,1)] tabular-nums">
                            {effectiveMode === 'peaceful' && qty <= 0 ? '∞' : qty}
                          </span>
                        </>
                      ) : (
                        <FtbGearArtwork
                          visual={{ category: 'pickaxe', tier: character.pickaxeTier }}
                          size={isCompactPhone ? 13 : 16}
                          className="opacity-45"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {onClearHotbar && !isCompactPhone && character.hotbar.some((s) => s !== null) && (
                <button
                  type="button"
                  onClick={onClearHotbar}
                  title="Clear Hotbar (items stay safely in your backpack)"
                  aria-label="Clear Hotbar"
                  className="pointer-events-auto shrink-0 bg-[#26262b]/95 hover:bg-red-950/90 border-2 border-[#71717a] hover:border-red-400/80 text-slate-300 hover:text-red-200 shadow-[inset_0_2px_0_#3f3f46,inset_0_-2px_0_#18181b,0_6px_16px_rgba(0,0,0,0.85)] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors w-11 h-11 sm:w-[54px] sm:h-[58px] p-1"
                >
                  <Trash2 className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:block text-[8px] font-mono uppercase tracking-tight leading-none">
                    Clear
                  </span>
                </button>
              )}
            </div>
          </div>
        );

        // Landscape Phone: 3-zone side-by-side bottom bar (Joystick | Center Vitals+Hotbar | Action Pad)
        if (isLandscapePhone && showMobileControls) {
          return (
            <div className="w-full flex items-end justify-between gap-2 px-0.5">
              {leftTouchCluster}
              {centerHudStack}
              {rightTouchCluster}
            </div>
          );
        }

        // Portrait Phone & Desktop: Touch controls cleanly above vitals + hotbar
        return (
          <div className={`w-full flex flex-col items-center ${isSmallPhone ? 'gap-1' : 'gap-1.5'}`}>
            {showMobileControls && (
              <div className="w-full flex items-end justify-between gap-1.5 sm:gap-2 px-0.5 sm:px-2">
                {leftTouchCluster}
                {rightTouchCluster}
              </div>
            )}
            {centerHudStack}
          </div>
        );
      })()}

      {/* Multiplayer Sleep Consensus Banner (shown to awake players at night when teammates are in bed) */}
      {isMultiplayer &&
        dayNight.isNight &&
        !isSleepingInBed &&
        sleepStatus &&
        sleepStatus.sleepingClientIds.length > 0 && (
          <div className="pointer-events-none fixed top-[calc(4rem+env(safe-area-inset-top,0px))] left-1/2 -translate-x-1/2 z-30 px-3">
            <div className="hud-glass rounded-xl border border-[#38bdf8]/45 bg-[#0b1324]/90 px-3.5 py-2 shadow-xl flex items-center gap-2 text-xs text-[#e0f2fe]">
              <Moon className="w-4 h-4 text-[#38bdf8] shrink-0" />
              <span className="font-mono font-bold tabular-nums text-[#7dd3fc]">
                {sleepStatus.sleepingClientIds.length}/{sleepStatus.totalPlayers}
              </span>
              <span className="font-medium">
                players sleeping — Sleep in a Bed to make it Day
              </span>
            </div>
          </div>
        )}

      {/* Sleeping in Bed Overlay (Active while resting in multiplayer waiting for all players to sleep) */}
      {isSleepingInBed && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-[#050a18]/86 flex items-center justify-center pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pl-[calc(1rem+env(safe-area-inset-left,0px))] pr-[calc(1rem+env(safe-area-inset-right,0px))]">
          <div className="w-full max-w-md rounded-2xl border border-[#38bdf8]/40 bg-[#0d1526]/95 p-5 shadow-2xl text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-[#38bdf8]/15 border border-[#38bdf8]/40 flex items-center justify-center">
              <Moon className="w-6 h-6 text-[#7dd3fc]" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-white">Sleeping in Bed</h2>
              <p className="text-xs text-[#94a3b8]">
                {isMultiplayer && sleepStatus && sleepStatus.totalPlayers > 1
                  ? 'All players in this world must sleep in a Bed to skip Night to Day.'
                  : 'Resting until sunrise...'}
              </p>
            </div>
            {isMultiplayer && sleepStatus && (
              <div className="rounded-xl border border-white/10 bg-[#09101e] px-3.5 py-2.5 space-y-1.5">
                <div className="font-mono text-sm font-bold text-[#7dd3fc] tabular-nums">
                  {Math.max(1, sleepStatus.sleepingClientIds.length)} / {Math.max(1, sleepStatus.totalPlayers)} Players Sleeping
                </div>
                {sleepStatus.sleepingNames.length > 0 && (
                  <div className="text-[11px] text-[#cbd5e1] truncate">
                    In Bed: {sleepStatus.sleepingNames.join(', ')}
                  </div>
                )}
              </div>
            )}
            <button
              type="button"
              onClick={onLeaveBed}
              className="w-full min-h-[42px] rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 text-sm font-semibold text-white cursor-pointer transition-colors"
            >
              Leave Bed (Esc)
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
