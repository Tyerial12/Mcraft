import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gameAudio } from '../audio';
import { BLOCK_HARDNESS, DOOR_KINDS, getPickaxeMeta } from '../../data/catalog';
import {
  computeBoundingBoxFromChunks,
  computeClaimOrigin12x12,
  findClaimAt,
  getClaimDimensions,
  getClaimedChunksForClaim,
  hasClaimPermission,
  isTrustedFriendOnClaim,
} from '../claims';
import {
  canMobSpawnInBiome,
  CHUNK_SIZE,
  chunkKey,
  getBiomeIdAt,
  getChunkBlockBounds,
  getClosestChunkKeys,
  getDimensionBaseVoxel,
  getDimensionSurfaceHeight,
  getNaturalSpawnerNear,
  HOSTILE_MOB_SPECS,
  isVoidMapType,
  isWithinWorldBounds,
  MAX_ACTIVE_CHUNKS,
  parseChunkKey,
  parseVoxelKey,
  pickHostileMobForLocation,
  SPAWN_TOWN_RADIUS,
  voxelKey,
  WORLD_MAX_XZ,
  WORLD_MAX_Y,
  WORLD_MIN_XZ,
  WORLD_MIN_Y,
  worldToChunk,
} from '../terrain';
import {
  buildLobbySanctuaryProps,
  getNearestLobbyPortal,
  isNearLobbyTerminal,
  LOBBY_SPAWN,
  type LobbySanctuaryController,
} from './lobbyPortals';
import {
  evaluateSpawnSafety,
  extractTorchPositions,
  findTownAt,
  findTownAtCoord,
  getTownProtectionError,
  getWorldTowns,
  isProtectedByTorch,
  validateNewClaimOutsideSafeZones,
  type TorchCoord,
  type TownSafeZone,
} from '../safeZones';
import {
  buildClaimPerimeter12x12,
  buildClaimPreview12x12,
  buildFirstPersonOffhandShieldRig,
  buildFirstPersonToolRig,
  buildGuardNameplateSprite,
  buildHiredGuardRig,
  buildHiredWorkerRig,
  buildHostileMobRig,
  buildLeverMesh,
  buildMachineMesh,
  buildMeleeSlashArcMesh,
  buildMobSpawnerMesh,
  buildPassiveAnimalMesh,
  buildPersonalSpawnMarker,
  buildPlayerNameplateSprite,
  buildPowerCableMesh,
  buildTownSafeZoneVisual,
  buildVoxelCharacterRig,
  buildWorkerCropProtectionPerimeter,
  buildWorldBossRig,
  clearGroupAndDispose,
  disposeObject3D,
  getTownSolidBoxes,
  updateHostileMobRigVisuals,
  updateMobSpawnerVisuals,
  updateWorkerNameplateSprite,
  type HiredGuardRigParts,
  type HiredWorkerRigParts,
  type HostileMobRigParts,
  type PlayerEquipmentVisualConfig,
  type TownSolidBox,
} from './machineMeshes';
import { createVoxelMaterialLibrary, type VoxelMaterialLibrary } from './textures';
import { DraconicRitualVfxManager } from './draconicRitualVfx';
import {
  PersonalHelperAndChaosVfxManager,
  type HelperGatherSpot,
} from './personalHelperAndChaosVfx';
import { DynamicWorldMechanicsVfxManager } from './dynamicWorldMechanicsVfx';
import {
  FrontierExpansion3DManager,
  type FrontierInteractTarget,
  type FrontierMobSnapshot,
} from './frontierExpansion3d';
import { DIMENSION_SPECS, WORLD_BOSSES, WORLD_BOSS_LIST } from '../../data/rpgFtbData';
import { MOUNT_SPECS } from '../../data/frontierExpansionData';
import { PASSIVE_ANIMAL_SPECS } from '../../data/minecraftModData';
import { computeRedstonePoweredCoords } from '../powerGrid';
import { getDefaultWorldThreatProfile, type WorldThreatProfile } from '../progressionBalance';
import type {
  ActiveBossHudState,
  ActiveDraconicRitual,
  ActiveShrineTrialState,
  AmmoItemId,
  BackEquipmentKind,
  BaseDefenseKind,
  BossId,
  CameraMode,
  CharacterAppearance,
  DayNightState,
  DimensionId,
  DynamicWorldEventState,
  FtbFlightSourceKind,
  GuardPatrolStance,
  GuardTierId,
  HiredGuard,
  HiredWorker,
  HostileMob,
  JourneyWaypoint,
  LandClaim12x12,
  MountKind,
  PassiveAnimal,
  PassiveAnimalKind,
  PersonalSpawnPoint,
  PersonalSurvivalHelper,
  PetKind,
  PickaxeTier,
  PlacedBaseDefense,
  PlacedMachine,
  PlacedTrophyPedestal,
  PowerGridSnapshot,
  RangedWeaponId,
  RegularHostileMobKind,
  RemotePlayer,
  ResourceItemId,
  SpellId,
  WanderingTraderVisitState,
  WildernessShrineLandmark,
  TerrainBlockKind,
  WorkerExpeditionStatus,
  WorkerTask,
  WorldMapType,
  WorldMode,
  WorldVoxelDelta,
} from '../../types/game';

export type MobSpawnerStatus =
  | 'active'
  | 'daylight'
  | 'out_of_range'
  | 'torch_suppressed'
  | 'mob_cap'
  | 'creative_peaceful';

export interface HoverTarget {
  kind:
    | 'block'
    | 'machine'
    | 'cable'
    | 'mob'
    | 'animal'
    | 'player'
    | 'trade_shop'
    | 'supply_shop'
    | 'raid_vault';
  x: number;
  y: number;
  z: number;
  placeX?: number;
  placeY?: number;
  placeZ?: number;
  blockKind?: TerrainBlockKind;
  cropStage?: number;
  redstonePowered?: boolean;
  machineId?: string;
  mobId?: string;
  animalId?: string;
  animalKind?: PassiveAnimalKind;
  animalName?: string;
  animalHp?: number;
  animalMaxHp?: number;
  animalSheared?: boolean;
  playerClientId?: string;
  playerName?: string;
  playerPvpEnabled?: boolean;
  shopName?: string;
  townName?: string;
  villageId?: string;
  spawnerStatus?: MobSpawnerStatus;
  spawnerMobKind?: RegularHostileMobKind;
}

export interface VoxelEngineCallbacks {
  onPlayerMove: (x: number, y: number, z: number, yaw: number, crouching: boolean) => void;
  onActiveChunksChanged?: (activeChunkKeys: string[]) => void;
  onMineBlock: (x: number, y: number, z: number, kind: TerrainBlockKind) => void;
  onPlaceAt: (x: number, y: number, z: number) => void;
  onSecondaryBlockInteract?: (
    x: number,
    y: number,
    z: number,
    blockKind: TerrainBlockKind,
    placeX?: number,
    placeY?: number,
    placeZ?: number
  ) => boolean;
  onClickMachine: (machineId: string) => void;
  onToggleDoor: (x: number, y: number, z: number) => void;
  onOpenChest?: (x: number, y: number, z: number) => void;
  onOpenTradeShop?: (shopName?: string) => void;
  onOpenSupplyShop?: (shopName?: string) => void;
  onOpenRaidVault?: (villageId: string, shopName?: string) => void;
  onMineProgress?: (
    progress: number,
    blockKind: TerrainBlockKind | null,
    screenPos?: { x: number; y: number } | null
  ) => void;
  onSafeZoneBlocked?: (message: string) => void;
  onLockedClaimBump?: (claim: LandClaim12x12) => void;
  onRemoveCable: (x: number, y: number, z: number) => void;
  onRemoveMachine: (machineId: string) => void;
  onStrikeMob: (mobId: string) => void;
  onInteractAnimal?: (animalId: string, kind: PassiveAnimalKind) => void;
  onStrikeAnimal?: (animalId: string, kind: PassiveAnimalKind) => void;
  onConsumeJetpackFe?: (amount: number) => void;
  onFluidBlockFormed?: (x: number, y: number, z: number, kind: 'cobblestone' | 'obsidian') => void;
  onStrikePlayer?: (targetClientId: string, targetName: string, targetPvpEnabled: boolean) => void;
  onPlayerDamaged: (damage: number, sourceName: string) => void;
  onPlayerHazardChanged?: (hazard: {
    inWater: boolean;
    headInWater: boolean;
    inLava: boolean;
    headInLava: boolean;
    onFire: boolean;
    oxygen: number;
  }) => void;
  onHoverChanged: (target: HoverTarget | null) => void;
  onFlyingChanged?: (flying: boolean) => void;
  onSkyblockVoidRescue?: () => void;
  onLobbyPortalProximity?: (
    portalId: import('../../types/game').LobbyPortalId | null,
    nearTerminal: boolean
  ) => void;
  onEnterLobbyPortal?: (portalId: import('../../types/game').LobbyPortalId) => void;
  onOpenLobbyTerminal?: () => void;
  onBossStateChanged?: (boss: ActiveBossHudState | null) => void;
  onWorkerDeliveredHaul?: (
    workerId: string,
    task: WorkerTask,
    harvestedCropKind?: 'wheat_crop' | 'carrot_crop' | 'potato_crop',
    extra?: {
      huntedAnimalKind?: PassiveAnimalKind;
      courierTownRun?: boolean;
      harvestedWorldBlockKind?: TerrainBlockKind;
      foragedBankruptInput?: boolean;
    }
  ) => void;
  onWorkerCropAction?: (
    workerId: string,
    action: 'break_grass' | 'plant' | 'harvest',
    coords: {
      x: number;
      y: number;
      z: number;
      cropKind: 'wheat_crop' | 'carrot_crop' | 'potato_crop';
    }
  ) => void;
  onWorkerHarvestWorldBlock?: (
    workerId: string,
    x: number,
    y: number,
    z: number,
    harvestedKind: TerrainBlockKind,
    replaceWithKind: TerrainBlockKind
  ) => void;
  onWorkerStatusChanged?: (workerId: string, status: WorkerExpeditionStatus) => void;
  onGuardSlayMob?: (
    guardId: string,
    mobName: string,
    mobKind: RegularHostileMobKind,
    lootBatch?: Array<{ mobName: string; mobKind: RegularHostileMobKind; wasBloodMoon: boolean }>
  ) => void;
  onGuardDamaged?: (guardId: string, newHp: number) => void;
  onCreeperHiss?: () => void;
  onCreeperExplode?: (payload: {
    x: number;
    y: number;
    z: number;
    playerDamage: number;
    blastedBlocks: { x: number; y: number; z: number; kind: TerrainBlockKind }[];
  }) => void;
  onNearWaterChanged?: (waterPos: { x: number; y: number; z: number } | null) => void;
  onRangedHitMob?: (payload: {
    mobId: string;
    damage: number;
    isWeakPoint: boolean;
    ammoId: AmmoItemId;
    killed: boolean;
    mobName: string;
    bossId?: BossId;
    mobKind: HostileMob['kind'];
    x: number;
    y: number;
    z: number;
    surfaceY: number;
  }) => void;
  onDefenseHitMob?: (payload: {
    mobId: string;
    damage: number;
    defenseKind: BaseDefenseKind;
    killed: boolean;
    mobName: string;
    bossId?: BossId;
    mobKind: HostileMob['kind'];
    x: number;
    y: number;
    z: number;
    surfaceY: number;
  }) => void;
  onPetHitMob?: (payload: {
    mobId: string;
    damage: number;
    petKind: PetKind;
    killed: boolean;
    mobName: string;
    bossId?: BossId;
    mobKind: HostileMob['kind'];
    x: number;
    y: number;
    z: number;
    surfaceY: number;
  }) => void;
  onNearbyFrontierInteractChanged?: (target: FrontierInteractTarget | null) => void;
  onTryFireRanged?: () => boolean;
  onTryFrontierSecondary?: () => boolean;
  onWebglContextLost?: () => void;
}

interface RemoteRigEntry {
  clientId: string;
  name: string;
  pvpEnabled: boolean;
  group: THREE.Group;
  targetPos: THREE.Vector3;
  targetYaw: number;
  appearanceKey: string;
}

interface PendingWorkerFarmAction {
  kind: 'break_grass' | 'plant' | 'harvest';
  x: number;
  y: number;
  z: number;
  cropKind: 'wheat_crop' | 'carrot_crop' | 'potato_crop';
}

interface HiredWorkerEntity {
  id: string;
  name: string;
  task: WorkerTask;
  active: boolean;
  starving: boolean;
  foragingUntilMs: number;
  labelKey: string;
  statusLabel: string;
  reportedStatus: WorkerExpeditionStatus;
  rig: HiredWorkerRigParts;
  x: number;
  y: number;
  z: number;
  yaw: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  aiState: 'idle' | 'outbound' | 'working' | 'returning' | 'depositing' | 'foraging';
  carryingHaul: boolean;
  carryingCropKind?: 'wheat_crop' | 'carrot_crop' | 'potato_crop';
  pendingFarmAction: PendingWorkerFarmAction | null;
  seedPouch?: number;
  targetAnimalId?: string;
  huntedAnimalKind?: PassiveAnimalKind;
  hunterAttackTimer?: number;
  courierTownRun?: boolean;
  targetWorldBlock?: { x: number; y: number; z: number; kind: TerrainBlockKind };
  harvestedWorldBlockKind?: TerrainBlockKind;
  foragingBankruptInput?: boolean;
  targetX: number;
  targetY: number;
  targetZ: number;
  workLookX: number;
  workLookZ: number;
  stateTimer: number;
  walkPhase: number;
  workPhase: number;
  particleTimer: number;
  retargetCooldown: number;
  stuckSeconds: number;
  slotIndex: number;
  assignedMachineId?: string;
  assignedClaimId?: string;
  cachedSteerYaw: number;
  steerCheckTimer: number;
  cachedGroundY: number;
  lastCellX: number;
  lastCellZ: number;
  inClaimCached: boolean;
  claimCheckTimer: number;
  animTimer: number;
  exitingClaim: boolean;
  nameplateDirty: boolean;
  nameplatePendingStatus: string;
  nameplatePendingForaging: boolean;
}

interface HiredGuardEntity {
  id: string;
  name: string;
  tier: GuardTierId;
  active: boolean;
  stance: GuardPatrolStance;
  hp: number;
  maxHp: number;
  attackDamage: number;
  kills: number;
  rig: HiredGuardRigParts;
  x: number;
  y: number;
  z: number;
  yaw: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  targetX: number;
  targetZ: number;
  patrolAngle: number;
  attackCooldown: number;
  attackAnim: number;
  walkPhase: number;
  labelSig: string;
  slotIndex: number;
  assignedMachineId?: string;
  assignedClaimId?: string;
  carryingLoot: boolean;
  pendingLoots: Array<{ mobKind: RegularHostileMobKind; mobName: string; wasBloodMoon: boolean }>;
  depositTimer: number;
  forageLootTimer: number;
  lastAttackerMobId: string | null;
  underAttackTimer: number;
  hurtTimer: number;
}

interface AnimatedMachineNode {
  machineId: string;
  machineKind: string;
  root: THREE.Object3D;
  spinner: THREE.Object3D | null;
  bobber: THREE.Object3D | null;
  baseBobY: number;
  kineticRpm: number;
  alwaysAnimate: boolean;
}

interface ChunkInstancedEntry {
  mesh: THREE.InstancedMesh;
  kind: TerrainBlockKind;
  coords: [number, number, number][];
}

interface ChunkVoxelData {
  cx: number;
  cz: number;
  key: string;
  minX: number;
  minZ: number;
  heights: Int16Array; // 12 * 12 = 144 (supports ±255 vertical range)
  baseVoxels: Uint8Array; // 12 * 12 * 511
  liveVoxels: Uint8Array; // 12 * 12 * 511
  doorOpen: Set<number>;
  generatedMinY: number;
  lastUsed: number;
}

interface RuntimeVoxelOverride {
  x: number;
  y: number;
  z: number;
  id: number;
  level: number; // 0 = source/falling, 1..6 = flowing water spread, 1..3 = flowing lava spread
  age: number; // fire burn ticks
  chunkKey: string;
}

interface LoadedSpawnerEntry {
  key: string;
  x: number;
  y: number;
  z: number;
  mobKind: RegularHostileMobKind;
  mesh: THREE.Group;
  cooldown: number;
  maxCooldown: number;
  spinAngle: number;
  flameBurstTimer: number;
  isActive: boolean;
  status: MobSpawnerStatus;
}

interface LoadedChunkMesh {
  cx: number;
  cz: number;
  key: string;
  group: THREE.Group;
  instancedMeshes: ChunkInstancedEntry[];
  doorMeshes: THREE.Object3D[];
  spawnerEntries: LoadedSpawnerEntry[];
}

// Compact integer mapping for O(1) Uint8Array per-chunk voxel caches
const BLOCK_KINDS: readonly TerrainBlockKind[] = [
  'air',
  'grass',
  'dirt',
  'farmland',
  'wheat_crop',
  'carrot_crop',
  'potato_crop',
  'oak_sapling',
  'tall_grass',
  'stone',
  'cobblestone',
  'gravel',
  'dust',
  'obsidian',
  'wood_log',
  'wood_planks',
  'leaves',
  'sand',
  'brick',
  'glass',
  'iron_block',
  'torch',
  'wood_door',
  'iron_door',
  'chest',
  'lever',
  'redstone_dust',
  'redstone_lamp',
  'crafting_table',
  'anvil',
  'enchanting_table',
  'bed',
  'cursed_earth',
  'coal_ore',
  'copper_ore',
  'iron_ore',
  'gold_ore',
  'crystal_ore',
  'diamond_ore',
  'mob_spawner',
  'water',
  'lava',
  'fire',
  'bedrock',
  'deepslate',
  'netherrack',
  'glowstone',
  'end_stone',
  'bookshelf',
  'sandstone',
  'mossy_cobble',
  'spruce_log',
  'spruce_leaves',
  'birch_log',
  'cactus',
  'furnace_block',
  'end_portal_frame',
];

const BLOCK_KIND_TO_ID: Record<TerrainBlockKind, number> = (() => {
  const map = {} as Record<TerrainBlockKind, number>;
  for (let i = 0; i < BLOCK_KINDS.length; i++) {
    map[BLOCK_KINDS[i]] = i;
  }
  return map;
})();

const ID_AIR = BLOCK_KIND_TO_ID.air;
const ID_GRASS = BLOCK_KIND_TO_ID.grass;
const ID_WHEAT_CROP = BLOCK_KIND_TO_ID.wheat_crop;
const ID_CARROT_CROP = BLOCK_KIND_TO_ID.carrot_crop;
const ID_POTATO_CROP = BLOCK_KIND_TO_ID.potato_crop;
const ID_OAK_SAPLING = BLOCK_KIND_TO_ID.oak_sapling;
const ID_TALL_GRASS = BLOCK_KIND_TO_ID.tall_grass;
const ID_STONE = BLOCK_KIND_TO_ID.stone;
const ID_COBBLESTONE = BLOCK_KIND_TO_ID.cobblestone;
const ID_OBSIDIAN = BLOCK_KIND_TO_ID.obsidian;
const ID_WOOD_LOG = BLOCK_KIND_TO_ID.wood_log;
const ID_WOOD_PLANKS = BLOCK_KIND_TO_ID.wood_planks;
const ID_LEAVES = BLOCK_KIND_TO_ID.leaves;
const ID_GLASS = BLOCK_KIND_TO_ID.glass;
const ID_TORCH = BLOCK_KIND_TO_ID.torch;
const ID_WOOD_DOOR = BLOCK_KIND_TO_ID.wood_door;
const ID_IRON_DOOR = BLOCK_KIND_TO_ID.iron_door;
const ID_CHEST = BLOCK_KIND_TO_ID.chest;
const ID_LEVER = BLOCK_KIND_TO_ID.lever;
const ID_REDSTONE_DUST = BLOCK_KIND_TO_ID.redstone_dust;
const ID_REDSTONE_LAMP = BLOCK_KIND_TO_ID.redstone_lamp;
const ID_ANVIL = BLOCK_KIND_TO_ID.anvil;
const ID_ENCHANTING_TABLE = BLOCK_KIND_TO_ID.enchanting_table;
const ID_BED = BLOCK_KIND_TO_ID.bed;
const ID_CURSED_EARTH = BLOCK_KIND_TO_ID.cursed_earth;
const ID_MOB_SPAWNER = BLOCK_KIND_TO_ID.mob_spawner;
const ID_WATER = BLOCK_KIND_TO_ID.water;
const ID_LAVA = BLOCK_KIND_TO_ID.lava;
const ID_FIRE = BLOCK_KIND_TO_ID.fire;
const ID_BEDROCK = BLOCK_KIND_TO_ID.bedrock;

const ID_SPRUCE_LOG = BLOCK_KIND_TO_ID.spruce_log;
const ID_SPRUCE_LEAVES = BLOCK_KIND_TO_ID.spruce_leaves;
const ID_BIRCH_LOG = BLOCK_KIND_TO_ID.birch_log;

const CHUNK_AREA = CHUNK_SIZE * CHUNK_SIZE; // 144
const GRID_HEIGHT = WORLD_MAX_Y - WORLD_MIN_Y + 1; // 511 (-255..+255)
const CHUNK_VOLUME = CHUNK_AREA * GRID_HEIGHT;
const MAX_CACHED_CHUNK_DATA = 28;
const CHUNKS_BUILT_PER_FRAME = 1;

function isFluidId(id: number): boolean {
  return id === ID_WATER || id === ID_LAVA;
}

function isCropId(id: number): boolean {
  return id === ID_WHEAT_CROP || id === ID_CARROT_CROP || id === ID_POTATO_CROP;
}

function isFlammableId(id: number): boolean {
  return (
    id === ID_WOOD_LOG ||
    id === ID_SPRUCE_LOG ||
    id === ID_BIRCH_LOG ||
    id === ID_LEAVES ||
    id === ID_SPRUCE_LEAVES ||
    id === ID_WOOD_PLANKS
  );
}

function isTransparentId(id: number): boolean {
  return (
    id === ID_AIR ||
    id === ID_GLASS ||
    id === ID_TORCH ||
    id === ID_WOOD_DOOR ||
    id === ID_IRON_DOOR ||
    id === ID_LEVER ||
    id === ID_REDSTONE_DUST ||
    id === ID_WHEAT_CROP ||
    id === ID_CARROT_CROP ||
    id === ID_POTATO_CROP ||
    id === ID_OAK_SAPLING ||
    id === ID_TALL_GRASS ||
    id === ID_BED ||
    id === ID_ANVIL ||
    id === ID_ENCHANTING_TABLE ||
    id === ID_MOB_SPAWNER ||
    id === ID_WATER ||
    id === ID_LAVA ||
    id === ID_FIRE
  );
}

function packLocalSurface(lx: number, lz: number): number {
  return lz * CHUNK_SIZE + lx;
}

function packLocalVoxel(lx: number, gy: number, lz: number): number {
  return gy * CHUNK_AREA + lz * CHUNK_SIZE + lx;
}

// Reusable math scratchpad (zero GC allocations in animation & raycast loops)
const _dummy = new THREE.Object3D();
const _vForward = new THREE.Vector3();
const _vRight = new THREE.Vector3();
const _vCamTarget = new THREE.Vector3();
const _vCamPos = new THREE.Vector3();
const _ndc = new THREE.Vector2();
const _hitNormal = new THREE.Vector3();
const _underwaterBgColor = new THREE.Color('#084b73');
const _underwaterFogColor = new THREE.Color('#0c5e8a');
const _underlavaBgColor = new THREE.Color('#6b1806');
const _underlavaFogColor = new THREE.Color('#8f2408');
const _fluidColors = {
  splash: new THREE.Color('#d8f4ff'),
  bubble: new THREE.Color('#8be6ff'),
  ember: new THREE.Color('#ff8414'),
  emberHot: new THREE.Color('#fff29c'),
  steam: new THREE.Color('#e4eff7'),
};

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class VoxelWorldEngine {
  private container: HTMLElement;
  private callbacks: VoxelEngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private lowLagMode = false;
  private materials: VoxelMaterialLibrary;

  private sunLight: THREE.DirectionalLight;
  private sunOffset = new THREE.Vector3(24, 38, 18);
  private lastShadowSnapX = Number.NaN;
  private lastShadowSnapZ = Number.NaN;
  private hemiLight: THREE.HemisphereLight;
  private pmremTex: THREE.Texture | null = null;
  private bgColor = new THREE.Color('#7eb8e8');
  private fogObj = new THREE.Fog('#9ac9ee', 17, 33);
  private targetBgColor = new THREE.Color('#7eb8e8');
  private targetFogColor = new THREE.Color('#9ac9ee');
  private targetSunColor = new THREE.Color('#fff4d6');
  private targetSunIntensity = 1.38;
  private targetHemiIntensity = 0.82;
  private weatherFogNearFactor = 1.0;
  private weatherFogFarFactor = 1.0;
  private targetRainIntensity = 0;
  private currentRainOpacity = 0;
  private weatherKind: DayNightState['weather']['kind'] = 'clear';
  private rainLines: THREE.LineSegments;
  private rainPositions: Float32Array;
  private rainSpeeds: Float32Array;
  private readonly rainMaxDrops = 260;

  private terrainGroup = new THREE.Group();
  private machinesGroup = new THREE.Group();
  private cablesGroup = new THREE.Group();
  private claimsGroup = new THREE.Group();
  private workerCropsProtectionGroup = new THREE.Group();
  private townsGroup = new THREE.Group();
  private personalSpawnGroup = new THREE.Group();
  private claimPreviewGroup = new THREE.Group();
  private remotePlayersGroup = new THREE.Group();
  private mobsGroup = new THREE.Group();
  private draconicRitualVfx = new DraconicRitualVfxManager();
  private helperAndChaosVfx = new PersonalHelperAndChaosVfxManager();
  private dynamicWorldVfx = new DynamicWorldMechanicsVfxManager();
  private frontierExpansion3d = new FrontierExpansion3DManager();
  private mountedKind: MountKind | null = null;
  private isPlayerMounted = false;
  private frontierMobSnapshotPool: FrontierMobSnapshot[] = [];
  private frontierInteractProbeAccum = 0;
  private lastFrontierInteractKey = '';
  private shrineGuardianIds = new Set<string>();
  private lastPlayerHorizSpeed = 0;
  private dashVelX = 0;
  private dashVelZ = 0;
  private dashTimeLeft = 0;
  private dashCooldownUntilMs = 0;
  private dashIframeUntilMs = 0;
  private nearWaterProbeAccum = 0;
  private lastNearWaterKey = '';
  private playerRig: THREE.Group;
  private playerLeftArm: THREE.Object3D | null = null;
  private playerRightArm: THREE.Object3D | null = null;
  private fpHandGroup: THREE.Group;
  private fpOffhandGroup: THREE.Group | null = null;
  private shieldBlockAnim = 0;
  private shieldRaiseLerp = 0;
  private playerAppearance: CharacterAppearance;
  private playerEquipmentVisuals: PlayerEquipmentVisualConfig = {};
  private lastEquipmentSig = '';
  private slashArcMesh: THREE.Mesh;
  private slashArcTimer = 0;
  private hurtCameraTimer = 0;

  private holdingClaimBeacon = false;
  private claimPreviewSizeX = 12;
  private claimPreviewSizeZ = 12;
  private bonusHarvestPower = 0;
  private hungerExhausted = false;
  private safeBreakLock = false;
  private moveSpeedMultiplier = 1;
  private activeDimension: DimensionId = 'overworld';
  private bossRespawnAt = new Map<BossId, number>();
  private lastBossHudSig = '';
  private spellVfxEffects: Array<{
    mesh: THREE.Object3D;
    age: number;
    maxAge: number;
    kind: 'nova' | 'bolt';
    vel?: THREE.Vector3;
  }> = [];
  private lastLockedBumpMs = 0;
  private lastPreviewOriginKey = '';
  private inputPaused = false;
  private tabHidden = false;

  // Dynamic Town & Far-Apart Village streaming + solid collision + anti-misclick Hold-to-Mine
  private townSolidBoxes: TownSolidBox[] = [];
  private townInteractiveTargets: THREE.Object3D[] = [];
  private lastTownSetSig = '';
  private primaryButtonHeld = false;
  private touchMiningHeld = false;
  private primaryPointerType = 'mouse';
  private holdMineTargetKey = '';
  private holdMineElapsed = 0;

  // Dynamic Water/Lava flow & Tree Fire simulation + Player Environmental Hazard State
  private runtimeVoxels = new Map<string, RuntimeVoxelOverride>();
  private runtimeVoxelsByChunk = new Map<string, Set<string>>();
  private activeFluidQueue = new Set<string>();
  private activeFireKeys = new Set<string>();
  private dirtyFluidChunks = new Set<string>();
  private waterTickAccum = 0;
  private lavaTickAccum = 0;
  private fireTickAccum = 0;
  private playerInWater = false;
  private playerHeadInWater = false;
  private playerInLava = false;
  private playerHeadInLava = false;
  private playerOxygen = 100;
  private playerDrownCooldown = 0;
  private swimSoundCooldown = 0;
  private playerOnFireTimer = 0;
  private playerLavaDamageCooldown = 0;
  private playerFireDamageCooldown = 0;
  private lastHazardSig = '';
  private lavaGlowLight: THREE.PointLight;
  private lavaGlowScanAccum = 0;
  private lavaGlowTargetPos = new THREE.Vector3();
  private lavaGlowTargetIntensity = 0;
  private lavaEmberSpawnAccum = 0;
  private nearbyLavaSurfaceCache: Array<[number, number, number]> = [];
  private readonly maxFluidParticles = 96;
  private fluidParticleMesh: THREE.InstancedMesh;
  private fluidParticles: Array<{
    active: boolean;
    kind: 'splash' | 'bubble' | 'ember' | 'steam';
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    age: number;
    maxAge: number;
    size: number;
  }> = [];
  private fluidParticleCursor = 0;
  private holdMineDuration = 0.48;
  private lastReportedMineProgress = 0;
  private holdMineDidComplete = false;
  private lastSafeZoneNoticeMs = 0;

  private highlightBox: THREE.LineSegments;
  private laserBeamLine: THREE.Line;
  private laserBeamTimer = 0;
  private remoteLaserLines = new Map<string, { line: THREE.Line; timer: number }>();
  private unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  private doorBoxGeo = new THREE.BoxGeometry(0.96, 1.0, 0.2);
  private torchBoxGeo = new THREE.BoxGeometry(0.18, 0.65, 0.18);

  // Lazy 12x12 chunk streaming state (strictly <= MAX_ACTIVE_CHUNKS = 12 rendered)
  private chunkDataCache = new Map<string, ChunkVoxelData>();
  private loadedChunks = new Map<string, LoadedChunkMesh>();
  private instancedEntryLookup = new WeakMap<THREE.Object3D, ChunkInstancedEntry>();
  private activeChunkKeys: string[] = [];
  private activeChunkSet = new Set<string>();
  private chunkBuildQueue: string[] = [];
  private lastChunkEvalX = Number.NaN;
  private lastChunkEvalY = Number.NaN;
  private lastChunkEvalZ = Number.NaN;
  private lastRayChunkKey = '';
  private lastRayCamX = Number.NaN;
  private lastRayCamY = Number.NaN;
  private lastRayCamZ = Number.NaN;
  private lastRayYaw = Number.NaN;
  private lastRayPitch = Number.NaN;
  private deltasByChunk = new Map<string, WorldVoxelDelta[]>();
  private prevDeltasSnapshot: Record<string, WorldVoxelDelta> = {};

  private rayTargets: THREE.Object3D[] = [];
  private animatedMachines: AnimatedMachineNode[] = [];
  private decayingLeafMeshes: Array<{
    mesh: THREE.Mesh;
    baseY: number;
    age: number;
    maxAge: number;
    spinSpeed: number;
  }> = [];
  private machineCoordSet = new Set<string>();
  private lastMachinesVisualSig = '';

  // World data mirror
  private seed = 1001;
  private worldMode: WorldMode = 'survival';
  private mapType: WorldMapType = 'standard';
  private lobbySanctuary: LobbySanctuaryController | null = null;
  private lobbySpawnGraceUntilMs = 0;
  private lobbyPortalCooldownUntilMs = 0;
  private lastLobbyNearPortal: import('../../types/game').LobbyPortalId | null = null;
  private lastLobbyNearTerminal = false;
  private deltas: Record<string, WorldVoxelDelta> = {};
  private torchPositions: TorchCoord[] = [];
  private cursedEarthCoords: Array<{ x: number; y: number; z: number }> = [];
  private towns: TownSafeZone[] = [];
  private machines: PlacedMachine[] = [];
  private cables: string[] = [];
  private claims: LandClaim12x12[] = [];
  private grid: PowerGridSnapshot | null = null;
  private localUid = '';
  private localDisplayName = '';
  private showClaimBorders = true;
  private cameraMode: CameraMode = 'first';
  private pickaxeTier: PickaxeTier = 'wood';
  private pendingWorkerPlantKeys = new Map<string, number>();
  private storageInventory: Partial<Record<ResourceItemId, number>> = {};
  private ae2TownSellOrders: Partial<Record<ResourceItemId, number>> = {};
  private ae2AutoSellKeepThresholds: Partial<Record<ResourceItemId, number>> = {};

  // Player kinematics
  private playerPos = new THREE.Vector3(0.5, 4, 0.5);
  private playerVel = new THREE.Vector3(0, 0, 0);
  private yaw = 0;
  private pitch = -0.22;
  private onGround = false;
  private keys = new Set<string>();
  private touchMove = { x: 0, y: 0 };
  private touchSprinting = false;
  private touchLookVel = { x: 0, y: 0 };
  private autoStepAssistEnabled = true;
  private touchCanvasMining = false;
  private touchCanvasMineScreenPos: { x: number; y: number } | null = null;
  private stepSmoothOffsetY = 0;
  private currentFov = 70;
  private touchCrouching = false;
  private mouseLookSensitivity = 1.0;
  private touchLookSensitivity = 1.0;
  private joystickSensitivity = 1.0;
  private startedHoldOnBreakable = false;
  private isDraggingLook = false;
  private activePointerId: number | null = null;
  private isPointerLocked = false;
  private pointerDownPos = { x: 0, y: 0 };
  private lastPointerPos = { x: 0, y: 0 };
  private dragMoved = false;
  private longPressTimer: number | null = null;
  private longPressTriggered = false;
  private lastMoveBroadcast = 0;
  private lastSentPos = { x: Number.NaN, y: Number.NaN, z: Number.NaN, yaw: Number.NaN, crouching: false };
  private lastRaycastTime = 0;
  private currentHover: HoverTarget | null = null;
  private swingAnim = 0;
  private walkCyclePhase = 0;
  private currentEyeHeight = 1.62;

  // Remote players, Hired Workers, Hired Base Guards, Passive Farm Animals, FTB Flight & Survival night mobs
  private remoteRigs = new Map<string, RemoteRigEntry>();
  private workersGroup = new THREE.Group();
  private workerEntries = new Map<string, HiredWorkerEntity>();
  private guardsGroup = new THREE.Group();
  private guardEntries = new Map<string, HiredGuardEntity>();
  private workerParticlePos = new THREE.Vector3();
  private mobs: HostileMob[] = [];
  private mobMeshes = new Map<string, THREE.Group>();
  private animalsGroup = new THREE.Group();
  private animals: PassiveAnimal[] = [];
  private animalMeshes = new Map<string, THREE.Group>();
  private lastAnimalSpawnCheck = 0;
  private backEquipment: BackEquipmentKind = 'none';
  private jetpackEnergy = 0;
  private jetpackDrainAccum = 0;
  private flyAllowed = false;
  private isFlying = false;
  private ftbHoverEnabled = true;
  private ftbFlightBoostTier: 1 | 2 | 3 = 1;
  private ftbFlightSource: FtbFlightSourceKind = 'none';
  private lastSpaceDownMs = 0;
  private lastTouchJumpMs = 0;
  private touchFlyUp = false;
  private touchFlyDown = false;
  private redstonePoweredCoords = new Set<string>();
  private isNight = false;
  private isBloodMoon = false;
  private threatProfile: WorldThreatProfile = getDefaultWorldThreatProfile(1001);
  private lastMobSpawnCheck = 0;
  private spawnerLookup = new Map<string, LoadedSpawnerEntry>();
  private lastMobAttackMs = 0;

  private raycaster = new THREE.Raycaster();
  private clock = new THREE.Clock();
  private elapsed = 0;
  private frameId = 0;
  private pendingSync: WebGLSync | null = null;
  private disposed = false;
  private consecutiveTickErrors = 0;

  constructor(
    container: HTMLElement,
    appearance: CharacterAppearance,
    callbacks: VoxelEngineCallbacks
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.playerAppearance = appearance;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.scene = new THREE.Scene();
    this.scene.background = this.bgColor;
    this.scene.fog = this.fogObj;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(68, w / h, 0.1, 54);
    this.camera.rotation.order = 'YXZ';

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      this.isSoftwareGl = true;
      this.renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'default',
      });
    }
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    // Use 1:1 CSS pixel ratio for crisp nearest-neighbor voxel rendering and up to 55% less GPU fragment load on Retina screens
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    // Procedural studio environment map (guarded so older mobile WebGL drivers never crash on PMREM)
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const roomEnv = new RoomEnvironment();
      this.pmremTex = pmrem.fromScene(roomEnv, 0.04).texture;
      roomEnv.dispose();
      this.scene.environment = this.pmremTex;
      pmrem.dispose();
    } catch {
      this.pmremTex = null;
    }

    // Balanced warm sun + cool hemisphere fill
    this.hemiLight = new THREE.HemisphereLight('#c7e4ff', '#3a4635', 0.8);
    this.scene.add(this.hemiLight);

    // Tight player-following shadow frustum (512x512 = 4x fewer shadow texels than 1024x1024)
    this.sunLight = new THREE.DirectionalLight('#fff4d6', 1.35);
    this.sunLight.position.copy(this.sunOffset);
    this.sunLight.castShadow = !this.isSoftwareGl;
    if (!this.isSoftwareGl) {
      this.sunLight.shadow.mapSize.set(512, 512);
      this.sunLight.shadow.camera.left = -20;
      this.sunLight.shadow.camera.right = 20;
      this.sunLight.shadow.camera.top = 20;
      this.sunLight.shadow.camera.bottom = -20;
      this.sunLight.shadow.camera.near = 4;
      this.sunLight.shadow.camera.far = 92;
      this.sunLight.shadow.bias = -0.0008;
      this.sunLight.shadow.normalBias = 0.035;
    }
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    this.materials = createVoxelMaterialLibrary(maxAniso);

    this.scene.add(
      this.terrainGroup,
      this.machinesGroup,
      this.cablesGroup,
      this.claimsGroup,
      this.workerCropsProtectionGroup,
      this.townsGroup,
      this.personalSpawnGroup,
      this.claimPreviewGroup,
      this.remotePlayersGroup,
      this.workersGroup,
      this.guardsGroup,
      this.mobsGroup,
      this.animalsGroup,
      this.draconicRitualVfx.group,
      this.helperAndChaosVfx.group,
      this.dynamicWorldVfx.group,
      this.frontierExpansion3d.group
    );

    // Local player voxel rig (visible in 3rd-person view)
    this.playerRig = buildVoxelCharacterRig(appearance);
    this.playerLeftArm = this.playerRig.getObjectByName('leftArm') ?? null;
    this.playerRightArm = this.playerRig.getObjectByName('rightArm') ?? null;
    this.playerRig.visible = false;
    this.scene.add(this.playerRig);

    // First-person held tool/weapon viewmodel & melee slash arc attached to camera
    this.scene.add(this.camera);
    this.fpHandGroup = buildFirstPersonToolRig(
      this.pickaxeTier,
      null,
      undefined,
      null,
      this.playerEquipmentVisuals,
      appearance
    );
    this.fpHandGroup.position.set(0.42, -0.34, -0.56);
    this.fpHandGroup.rotation.set(0.08, -0.24, 0.05);
    this.camera.add(this.fpHandGroup);

    this.slashArcMesh = buildMeleeSlashArcMesh();
    this.slashArcMesh.position.set(0, -0.02, -0.78);
    this.slashArcMesh.visible = false;
    this.camera.add(this.slashArcMesh);

    // Minecraft-style crisp block selection wireframe (dispose temp box immediately)
    const tempBox = new THREE.BoxGeometry(1.015, 1.015, 1.015);
    const edges = new THREE.EdgesGeometry(tempBox);
    tempBox.dispose();
    this.highlightBox = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.95 })
    );
    this.highlightBox.visible = false;
    this.scene.add(this.highlightBox);

    // Direwolf20 Mining Gadget 3D Laser Beam
    const laserGeo = new THREE.BufferGeometry();
    laserGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3));
    const laserMat = new THREE.LineBasicMaterial({
      color: '#22d3ee',
      transparent: true,
      opacity: 0.95,
    });
    this.laserBeamLine = new THREE.Line(laserGeo, laserMat);
    this.laserBeamLine.visible = false;
    this.laserBeamLine.frustumCulled = false;
    this.scene.add(this.laserBeamLine);

    // Single-draw-call 3D Light Rain streak field (follows player seamlessly with zero per-frame allocations)
    this.rainPositions = new Float32Array(this.rainMaxDrops * 6);
    this.rainSpeeds = new Float32Array(this.rainMaxDrops);
    for (let i = 0; i < this.rainMaxDrops; i++) {
      const rx = (Math.random() - 0.5) * 26;
      const ry = Math.random() * 18;
      const rz = (Math.random() - 0.5) * 26;
      const idx = i * 6;
      this.rainPositions[idx] = rx;
      this.rainPositions[idx + 1] = ry;
      this.rainPositions[idx + 2] = rz;
      this.rainPositions[idx + 3] = rx + 0.08;
      this.rainPositions[idx + 4] = ry - 0.62;
      this.rainPositions[idx + 5] = rz + 0.04;
      this.rainSpeeds[i] = 13.5 + Math.random() * 5.5;
    }
    const rainGeo = new THREE.BufferGeometry();
    const rainAttr = new THREE.BufferAttribute(this.rainPositions, 3);
    rainAttr.setUsage(THREE.DynamicDrawUsage);
    rainGeo.setAttribute('position', rainAttr);
    const rainMat = new THREE.LineBasicMaterial({
      color: '#cfe8ff',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.rainLines.visible = false;
    this.rainLines.frustumCulled = false;
    this.scene.add(this.rainLines);

    // Dynamic flickering molten magma glow light tracking nearest exposed lava block
    this.lavaGlowLight = new THREE.PointLight('#ff6a18', 0, 15, 1.7);
    this.lavaGlowLight.castShadow = false;
    this.scene.add(this.lavaGlowLight);

    // Pooled 3D fluid particle system (water splashes, bubbles, lava embers, water+lava steam)
    const fpGeo = new THREE.BoxGeometry(1, 1, 1);
    const fpMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    this.fluidParticleMesh = new THREE.InstancedMesh(fpGeo, fpMat, this.maxFluidParticles);
    this.fluidParticleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.fluidParticleMesh.frustumCulled = false;
    _dummy.position.set(0, -9999, 0);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(0, 0, 0);
    _dummy.updateMatrix();
    for (let i = 0; i < this.maxFluidParticles; i++) {
      this.fluidParticles.push({
        active: false,
        kind: 'splash',
        x: 0,
        y: -9999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        maxAge: 1,
        size: 0.1,
      });
      this.fluidParticleMesh.setMatrixAt(i, _dummy.matrix);
      this.fluidParticleMesh.setColorAt(i, _fluidColors.splash);
    }
    this.fluidParticleMesh.instanceMatrix.needsUpdate = true;
    if (this.fluidParticleMesh.instanceColor) {
      this.fluidParticleMesh.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.fluidParticleMesh);

    this.applyPerformanceSettings();
    this.bindEvents();
    this.startLoop();
  }

  private applyPerformanceSettings() {
    const low = this.lowLagMode || this.isSoftwareGl;
    this.renderer.setPixelRatio(1);
    const shadowsOn = !low;
    if (this.renderer.shadowMap.enabled !== shadowsOn) {
      this.renderer.shadowMap.enabled = shadowsOn;
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.sunLight.castShadow = shadowsOn;

    // Tight chunk-horizon fog & camera far plane smoothly mask the 12-chunk frontier
    const baseNear = low ? 13 : 17;
    const baseFar = low ? 26 : 33;
    this.fogObj.near = Math.max(3.5, baseNear * this.weatherFogNearFactor);
    this.fogObj.far = Math.max(this.fogObj.near + 8, baseFar * this.weatherFogFarFactor);
    const activeRainDrops = low ? 110 : this.rainMaxDrops;
    this.rainLines.geometry.setDrawRange(0, activeRainDrops * 2);
    this.camera.far = low ? 42 : 54;
    this.camera.updateProjectionMatrix();
  }

  public setLowLagMode(enabled: boolean) {
    if (this.lowLagMode === enabled) return;
    this.lowLagMode = enabled;
    this.applyPerformanceSettings();
  }

  // --- Lazy 12x12 Chunk Data Cache (chunks never generate until player approaches) ---

  private rebuildDeltasByChunkIndex() {
    this.deltasByChunk.clear();
    const dimDeltas: Record<string, WorldVoxelDelta> = {};
    for (const key in this.deltas) {
      const d = this.deltas[key];
      if ((d.dimensionId || 'overworld') !== this.activeDimension) continue;
      dimDeltas[key] = d;
      if (!isWithinWorldBounds(d.x, d.y, d.z)) continue;
      const ck = chunkKey(worldToChunk(d.x), worldToChunk(d.z));
      let arr = this.deltasByChunk.get(ck);
      if (!arr) {
        arr = [];
        this.deltasByChunk.set(ck, arr);
      }
      arr.push(d);
    }
    this.redstonePoweredCoords = computeRedstonePoweredCoords(dimDeltas);
    const torches = extractTorchPositions(dimDeltas);
    const cursed: Array<{ x: number; y: number; z: number }> = [];
    for (const d of Object.values(dimDeltas)) {
      if (d.kind === 'redstone_lamp' && this.redstonePoweredCoords.has(voxelKey(d.x, d.y, d.z))) {
        torches.push({ x: d.x, y: d.y, z: d.z });
      } else if (d.kind === 'cursed_earth') {
        cursed.push({ x: d.x, y: d.y, z: d.z });
      }
    }
    this.torchPositions = torches;
    this.cursedEarthCoords = cursed;
  }

  private applyDeltasToChunkData(data: ChunkVoxelData) {
    data.liveVoxels.set(data.baseVoxels);
    data.doorOpen.clear();
    const list = this.deltasByChunk.get(data.key);
    if (list) {
      for (let i = 0; i < list.length; i++) {
        const d = list[i];
        const lx = d.x - data.minX;
        const lz = d.z - data.minZ;
        const gy = d.y - WORLD_MIN_Y;
        if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || gy < 0 || gy >= GRID_HEIGHT) {
          continue;
        }
        const idx = packLocalVoxel(lx, gy, lz);
        const id = BLOCK_KIND_TO_ID[d.kind] ?? ID_AIR;
        data.liveVoxels[idx] = id;
        if ((id === ID_WOOD_DOOR || id === ID_IRON_DOOR || id === ID_LEVER) && d.open) {
          data.doorOpen.add(idx);
        }
      }
    }

    const rtSet = this.runtimeVoxelsByChunk.get(data.key);
    if (rtSet && rtSet.size > 0) {
      for (const rk of rtSet) {
        const rv = this.runtimeVoxels.get(rk);
        if (!rv) continue;
        const lx = rv.x - data.minX;
        const lz = rv.z - data.minZ;
        const gy = rv.y - WORLD_MIN_Y;
        if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || gy < 0 || gy >= GRID_HEIGHT) {
          continue;
        }
        data.liveVoxels[packLocalVoxel(lx, gy, lz)] = rv.id;
      }
    }

    // Ironclad OneBlock Origin Safeguard: the regenerating Origin Block at (0, 1, 0)
    // can NEVER become air even under rapid mining, 3x3 bore, or leaf decay.
    if (this.mapType === 'oneblock' && this.activeDimension === 'overworld') {
      const olx = 0 - data.minX;
      const olz = 0 - data.minZ;
      const ogy = 1 - WORLD_MIN_Y;
      if (
        olx >= 0 &&
        olx < CHUNK_SIZE &&
        olz >= 0 &&
        olz < CHUNK_SIZE &&
        ogy >= 0 &&
        ogy < GRID_HEIGHT
      ) {
        const oIdx = packLocalVoxel(olx, ogy, olz);
        if (data.liveVoxels[oIdx] === ID_AIR) {
          data.liveVoxels[oIdx] = ID_GRASS;
        }
      }
    }
  }

  private getOrCreateChunkData(cx: number, cz: number): ChunkVoxelData {
    const key = chunkKey(cx, cz);
    const isSkyblock = isVoidMapType(this.mapType);
    const targetMinY = isSkyblock
      ? -6
      : Math.max(WORLD_MIN_Y, Math.min(-38, Math.floor(this.playerPos.y) - 34));

    const existing = this.chunkDataCache.get(key);
    if (existing) {
      existing.lastUsed = performance.now();
      if (!isSkyblock && targetMinY < existing.generatedMinY) {
        for (let lz = 0; lz < CHUNK_SIZE; lz++) {
          const wz = existing.minZ + lz;
          for (let lx = 0; lx < CHUNK_SIZE; lx++) {
            const wx = existing.minX + lx;
            const surf = existing.heights[packLocalSurface(lx, lz)];
            for (let y = targetMinY; y < existing.generatedMinY; y++) {
              const gy = y - WORLD_MIN_Y;
              existing.baseVoxels[packLocalVoxel(lx, gy, lz)] =
                BLOCK_KIND_TO_ID[
                  getDimensionBaseVoxel(
                    this.seed,
                    wx,
                    y,
                    wz,
                    this.activeDimension,
                    this.mapType,
                    surf
                  )
                ];
            }
          }
        }
        existing.generatedMinY = targetMinY;
        this.applyDeltasToChunkData(existing);
      }
      return existing;
    }

    const bounds = getChunkBlockBounds(cx, cz);
    const heights = new Int16Array(CHUNK_AREA);
    const baseVoxels = new Uint8Array(CHUNK_VOLUME);

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const wz = bounds.minZ + lz;
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = bounds.minX + lx;
        const surf = getDimensionSurfaceHeight(
          this.seed,
          wx,
          wz,
          this.activeDimension,
          this.mapType
        );
        heights[packLocalSurface(lx, lz)] = surf;
        if (!isSkyblock) {
          baseVoxels[packLocalVoxel(lx, 0, lz)] = ID_BEDROCK;
          const fillTopGy = targetMinY - WORLD_MIN_Y;
          for (let gy = 1; gy < fillTopGy; gy++) {
            baseVoxels[packLocalVoxel(lx, gy, lz)] = ID_STONE;
          }
        }
        const maxBaseY = isSkyblock ? 8 : Math.min(WORLD_MAX_Y, surf + 10);
        for (let y = targetMinY; y <= maxBaseY; y++) {
          const gy = y - WORLD_MIN_Y;
          baseVoxels[packLocalVoxel(lx, gy, lz)] =
            BLOCK_KIND_TO_ID[
              getDimensionBaseVoxel(
                this.seed,
                wx,
                y,
                wz,
                this.activeDimension,
                this.mapType,
                surf
              )
            ];
        }
      }
    }

    const liveVoxels = new Uint8Array(CHUNK_VOLUME);
    const data: ChunkVoxelData = {
      cx,
      cz,
      key,
      minX: bounds.minX,
      minZ: bounds.minZ,
      heights,
      baseVoxels,
      liveVoxels,
      doorOpen: new Set<number>(),
      generatedMinY: targetMinY,
      lastUsed: performance.now(),
    };
    this.applyDeltasToChunkData(data);
    this.chunkDataCache.set(key, data);
    this.evictStaleChunkData();
    return data;
  }

  private evictStaleChunkData() {
    while (this.chunkDataCache.size > MAX_CACHED_CHUNK_DATA) {
      let oldestKey: string | null = null;
      let oldestTime = Infinity;
      for (const [k, data] of this.chunkDataCache.entries()) {
        if (this.activeChunkSet.has(k)) continue;
        if (data.lastUsed < oldestTime) {
          oldestTime = data.lastUsed;
          oldestKey = k;
        }
      }
      if (!oldestKey) break;
      this.chunkDataCache.delete(oldestKey);
    }
  }

  private getSurfaceYCached(x: number, z: number): number {
    const ix = Math.max(WORLD_MIN_XZ, Math.min(WORLD_MAX_XZ, Math.floor(x)));
    const iz = Math.max(WORLD_MIN_XZ, Math.min(WORLD_MAX_XZ, Math.floor(z)));
    const cx = worldToChunk(ix);
    const cz = worldToChunk(iz);
    const cached = this.chunkDataCache.get(chunkKey(cx, cz));
    if (cached) {
      return cached.heights[packLocalSurface(ix - cached.minX, iz - cached.minZ)];
    }
    return getDimensionSurfaceHeight(this.seed, ix, iz, this.activeDimension, this.mapType);
  }

  private getVoxelIdAtWorld(wx: number, wy: number, wz: number): number {
    if (wy < WORLD_MIN_Y || wy > WORLD_MAX_Y) return ID_AIR;
    if (wx < WORLD_MIN_XZ || wx > WORLD_MAX_XZ || wz < WORLD_MIN_XZ || wz > WORLD_MAX_XZ) {
      return ID_AIR;
    }
    const cx = worldToChunk(wx);
    const cz = worldToChunk(wz);
    const data = this.getOrCreateChunkData(cx, cz);
    return data.liveVoxels[packLocalVoxel(wx - data.minX, wy - WORLD_MIN_Y, wz - data.minZ)];
  }

  private getVoxelIdIfLoaded(wx: number, wy: number, wz: number): number | null {
    if (wy < WORLD_MIN_Y || wy > WORLD_MAX_Y) return ID_AIR;
    if (wx < WORLD_MIN_XZ || wx > WORLD_MAX_XZ || wz < WORLD_MIN_XZ || wz > WORLD_MAX_XZ) {
      return null;
    }
    const cx = worldToChunk(wx);
    const cz = worldToChunk(wz);
    const data = this.chunkDataCache.get(chunkKey(cx, cz));
    if (!data) return null;
    return data.liveVoxels[packLocalVoxel(wx - data.minX, wy - WORLD_MIN_Y, wz - data.minZ)];
  }

  public getVoxelKindAt(wx: number, wy: number, wz: number): TerrainBlockKind {
    return BLOCK_KINDS[this.getVoxelIdAtWorld(Math.floor(wx), Math.floor(wy), Math.floor(wz))] || 'air';
  }

  public pulseMiningLaser(tx: number, ty: number, tz: number) {
    const posAttr = this.laserBeamLine.geometry.getAttribute('position') as THREE.BufferAttribute;
    const rightX = Math.cos(this.yaw) * 0.28;
    const rightZ = -Math.sin(this.yaw) * 0.28;
    const fwdX = -Math.sin(this.yaw) * 0.35;
    const fwdZ = -Math.cos(this.yaw) * 0.35;
    const startX = this.playerPos.x + rightX + fwdX;
    const startY = this.playerPos.y + 1.36;
    const startZ = this.playerPos.z + rightZ + fwdZ;
    posAttr.setXYZ(0, startX, startY, startZ);
    posAttr.setXYZ(1, tx + 0.5, ty + 0.5, tz + 0.5);
    posAttr.needsUpdate = true;
    this.laserBeamLine.visible = true;
    this.laserBeamTimer = 0.16;
  }

  public pulseRemoteLaser(clientId: string, tx: number, ty: number, tz: number) {
    const rigEntry = this.remoteRigs.get(clientId);
    if (!rigEntry) return;
    let entry = this.remoteLaserLines.get(clientId);
    if (!entry) {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(),
      ]);
      const mat = new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.9,
      });
      const line = new THREE.Line(geo, mat);
      line.frustumCulled = false;
      this.scene.add(line);
      entry = { line, timer: 0 };
      this.remoteLaserLines.set(clientId, entry);
    }
    const pos = rigEntry.group.position;
    const posAttr = entry.line.geometry.getAttribute('position') as THREE.BufferAttribute;
    posAttr.setXYZ(0, pos.x, pos.y + 1.32, pos.z);
    posAttr.setXYZ(1, tx + 0.5, ty + 0.5, tz + 0.5);
    posAttr.needsUpdate = true;
    entry.line.visible = true;
    entry.timer = 0.22;
  }

  private isNeighborTransparent(
    localData: ChunkVoxelData,
    lx: number,
    gy: number,
    lz: number
  ): boolean {
    if (gy < 0 || gy >= GRID_HEIGHT) return true;
    if (lx >= 0 && lx < CHUNK_SIZE && lz >= 0 && lz < CHUNK_SIZE) {
      return isTransparentId(localData.liveVoxels[packLocalVoxel(lx, gy, lz)]);
    }

    const wx = localData.minX + lx;
    const wz = localData.minZ + lz;
    const wy = WORLD_MIN_Y + gy;
    if (wx < WORLD_MIN_XZ || wx > WORLD_MAX_XZ || wz < WORLD_MIN_XZ || wz > WORLD_MAX_XZ) {
      return wy > getDimensionSurfaceHeight(
        this.seed,
        Math.max(WORLD_MIN_XZ, Math.min(WORLD_MAX_XZ, wx)),
        Math.max(WORLD_MIN_XZ, Math.min(WORLD_MAX_XZ, wz)),
        this.activeDimension,
        this.mapType
      );
    }

    const ncx = worldToChunk(wx);
    const ncz = worldToChunk(wz);
    const neighborKey = chunkKey(ncx, ncz);
    const neighborData = this.chunkDataCache.get(neighborKey);
    if (neighborData) {
      return isTransparentId(
        neighborData.liveVoxels[packLocalVoxel(wx - neighborData.minX, gy, wz - neighborData.minZ)]
      );
    }

    // Neighbor chunk is NOT loaded yet: never eagerly generate its terrain!
    if (isVoidMapType(this.mapType)) {
      return true;
    }
    const nSurf = getDimensionSurfaceHeight(this.seed, wx, wz, this.activeDimension, this.mapType);
    return wy >= nSurf - 1;
  }

  // --- Chunk Mesh Building & Disposal (Zero GPU Memory Leaks) ---

  private resolveSpawnerMobKind(wx: number, wy: number, wz: number): RegularHostileMobKind {
    const biomeId = getBiomeIdAt(this.seed, wx, wz);
    const sp = getNaturalSpawnerNear(this.seed, wx, wz);
    if (
      sp &&
      sp.x === wx &&
      sp.y === wy &&
      sp.z === wz &&
      canMobSpawnInBiome(sp.mobKind, biomeId, this.activeDimension)
    ) {
      return sp.mobKind;
    }
    const h = Math.abs(Math.imul(wx, 374761393) ^ Math.imul(wz, 668265263) ^ Math.imul(wy, 1442695041));
    const roll = (h % 1000) / 1000;
    return pickHostileMobForLocation(this.seed, wx, wz, this.activeDimension, roll);
  }

  private createLoadedSpawnerEntry(wx: number, wy: number, wz: number): LoadedSpawnerEntry {
    const key = voxelKey(wx, wy, wz);
    const mobKind = this.resolveSpawnerMobKind(wx, wy, wz);
    const mesh = buildMobSpawnerMesh(wx, wy, wz, mobKind);
    const entry: LoadedSpawnerEntry = {
      key,
      x: wx,
      y: wy,
      z: wz,
      mobKind,
      mesh,
      cooldown: 3.5,
      maxCooldown: 10,
      spinAngle: ((wx * 13 + wz * 29) & 15) * 0.4,
      flameBurstTimer: 0,
      isActive: false,
      status: 'daylight',
    };
    this.spawnerLookup.set(key, entry);
    return entry;
  }

  private disposeLoadedChunk(key: string) {
    const chunk = this.loadedChunks.get(key);
    if (!chunk) return;
    for (let i = 0; i < chunk.instancedMeshes.length; i++) {
      const entry = chunk.instancedMeshes[i];
      this.instancedEntryLookup.delete(entry.mesh);
      chunk.group.remove(entry.mesh);
      entry.mesh.dispose();
    }
    chunk.instancedMeshes.length = 0;
    for (let i = 0; i < chunk.doorMeshes.length; i++) {
      const obj = chunk.doorMeshes[i];
      if (obj instanceof THREE.Group) {
        chunk.group.remove(obj);
        disposeObject3D(obj);
      }
    }
    chunk.doorMeshes.length = 0;
    for (let i = 0; i < chunk.spawnerEntries.length; i++) {
      const sp = chunk.spawnerEntries[i];
      chunk.group.remove(sp.mesh);
      disposeObject3D(sp.mesh);
      this.spawnerLookup.delete(sp.key);
    }
    chunk.spawnerEntries.length = 0;
    chunk.group.clear();
    this.terrainGroup.remove(chunk.group);
    this.loadedChunks.delete(key);
  }

  private clearAllLoadedChunks() {
    for (const key of Array.from(this.loadedChunks.keys())) {
      this.disposeLoadedChunk(key);
    }
    this.chunkBuildQueue.length = 0;
  }

  private buildChunkMesh(key: string) {
    const parsed = parseChunkKey(key);
    if (!parsed) return;
    const { cx, cz } = parsed;

    // Dispose prior version if rebuilding after block mine/place
    if (this.loadedChunks.has(key)) {
      this.disposeLoadedChunk(key);
    }

    const data = this.getOrCreateChunkData(cx, cz);
    const live = data.liveVoxels;
    const buckets: [number, number, number][][] = Array.from(
      { length: BLOCK_KINDS.length },
      () => []
    );
    const group = new THREE.Group();
    const doorMeshes: THREE.Object3D[] = [];
    const spawnerEntries: LoadedSpawnerEntry[] = [];

    const chunkDeltas = this.deltasByChunk.get(key);
    const chunkRuntimeSet = this.runtimeVoxelsByChunk.get(key);
    let extraMaxY = -9999;
    let extraMinY = 9999;
    if (chunkDeltas) {
      for (let i = 0; i < chunkDeltas.length; i++) {
        const dy = chunkDeltas[i].y;
        if (dy > extraMaxY) extraMaxY = dy;
        if (dy < extraMinY) extraMinY = dy;
      }
    }
    if (chunkRuntimeSet) {
      for (const rk of chunkRuntimeSet) {
        const rv = this.runtimeVoxels.get(rk);
        if (rv) {
          if (rv.y > extraMaxY) extraMaxY = rv.y;
          if (rv.y < extraMinY) extraMinY = rv.y;
        }
      }
    }

    const isVoid = isVoidMapType(this.mapType);
    const minScanY = isVoid
      ? -8
      : Math.max(
          WORLD_MIN_Y,
          Math.min(-26, Math.floor(this.playerPos.y) - 26, extraMinY - 2)
        );

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const wz = data.minZ + lz;
      const zInterior = lz > 0 && lz < CHUNK_SIZE - 1;
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = data.minX + lx;
        const xInterior = lx > 0 && lx < CHUNK_SIZE - 1;
        const surf = data.heights[packLocalSurface(lx, lz)];
        const maxScanY = Math.min(
          WORLD_MAX_Y,
          Math.max(isVoid ? 12 : -9999, surf + 10, extraMaxY)
        );

        for (let y = minScanY; y <= maxScanY; y++) {
          const gy = y - WORLD_MIN_Y;
          const idx = gy * CHUNK_AREA + lz * CHUNK_SIZE + lx;
          const id = live[idx];
          if (id === ID_AIR) continue;

          if (id === ID_WOOD_DOOR || id === ID_IRON_DOOR) {
            const isOpen = data.doorOpen.has(idx);
            const kind = BLOCK_KINDS[id];
            const doorMat = this.materials.getMaterial(kind);
            const doorMesh = new THREE.Mesh(this.doorBoxGeo, doorMat);
            doorMesh.position.set(
              wx + (isOpen ? 0.14 : 0.5),
              y + 0.5,
              wz + (isOpen ? 0.84 : 0.5)
            );
            doorMesh.rotation.y = isOpen ? Math.PI / 2 : 0;
            doorMesh.castShadow = true;
            doorMesh.receiveShadow = true;
            doorMesh.userData = {
              interactKind: 'door',
              blockX: wx,
              blockY: y,
              blockZ: wz,
              blockKind: kind,
            };
            group.add(doorMesh);
            doorMeshes.push(doorMesh);
            continue;
          }

          if (id === ID_LEVER) {
            const isOpen = data.doorOpen.has(idx);
            const leverGroup = buildLeverMesh(wx, y, wz, isOpen);
            group.add(leverGroup);
            doorMeshes.push(leverGroup);
            continue;
          }

          if (id === ID_MOB_SPAWNER) {
            const spEntry = this.createLoadedSpawnerEntry(wx, y, wz);
            group.add(spEntry.mesh);
            spawnerEntries.push(spEntry);
            continue;
          }

          if (id === ID_FIRE) {
            buckets[id].push([wx, y, wz]);
            continue;
          }

          let exposed = false;
          if (xInterior && zInterior && gy > 0 && gy < GRID_HEIGHT - 1) {
            const nPx = live[idx + 1];
            const nNx = live[idx - 1];
            const nPy = live[idx + CHUNK_AREA];
            const nNy = y === minScanY && !isVoid ? ID_STONE : live[idx - CHUNK_AREA];
            const nPz = live[idx + CHUNK_SIZE];
            const nNz = live[idx - CHUNK_SIZE];
            if (isFluidId(id)) {
              exposed =
                (nPx !== id && isTransparentId(nPx)) ||
                (nNx !== id && isTransparentId(nNx)) ||
                (nPy !== id && isTransparentId(nPy)) ||
                (nNy !== id && isTransparentId(nNy)) ||
                (nPz !== id && isTransparentId(nPz)) ||
                (nNz !== id && isTransparentId(nNz));
              if (exposed && this.activeFluidQueue.size < 240) {
                const vk = voxelKey(wx, y, wz);
                if (
                  (this.runtimeVoxels.has(vk) || Boolean(this.deltas[vk])) &&
                  this.shouldQueueFluidNeighbors(wx, y, wz, id, nPx, nNx, nPy, nNy, nPz, nNz)
                ) {
                  this.activeFluidQueue.add(vk);
                }
              }
            } else {
              exposed =
                isTransparentId(nPx) ||
                isTransparentId(nNx) ||
                isTransparentId(nPy) ||
                isTransparentId(nNy) ||
                isTransparentId(nPz) ||
                isTransparentId(nNz);
            }
          } else {
            exposed =
              this.isNeighborTransparent(data, lx + 1, gy, lz) ||
              this.isNeighborTransparent(data, lx - 1, gy, lz) ||
              this.isNeighborTransparent(data, lx, gy + 1, lz) ||
              (y > minScanY || isVoid
                ? this.isNeighborTransparent(data, lx, gy - 1, lz)
                : false) ||
              this.isNeighborTransparent(data, lx, gy, lz + 1) ||
              this.isNeighborTransparent(data, lx, gy, lz - 1);
            if (exposed && isFluidId(id) && this.activeFluidQueue.size < 240) {
              const vk = voxelKey(wx, y, wz);
              if (
                (this.runtimeVoxels.has(vk) || Boolean(this.deltas[vk])) &&
                this.shouldQueueFluidAt(wx, y, wz, id)
              ) {
                this.activeFluidQueue.add(vk);
              }
            }
          }
          if (!exposed) continue;

          buckets[id].push([wx, y, wz]);
        }
      }
    }

    const instancedMeshes: ChunkInstancedEntry[] = [];
    for (let id = 1; id < buckets.length; id++) {
      const coords = buckets[id];
      if (coords.length === 0) continue;
      const kind = BLOCK_KINDS[id];
      const mat = this.materials.getMaterial(kind);
      const geo = id === ID_TORCH ? this.torchBoxGeo : this.unitBoxGeo;
      const inst = new THREE.InstancedMesh(geo, mat, coords.length);
      inst.castShadow =
        id === ID_WOOD_LOG ||
        id === ID_LEAVES ||
        id === ID_WOOD_PLANKS ||
        id === ID_COBBLESTONE ||
        id === ID_OBSIDIAN ||
        id === ID_CHEST ||
        id === ID_BED ||
        id === ID_ANVIL ||
        id === ID_ENCHANTING_TABLE;
      inst.receiveShadow = id !== ID_FIRE && id !== ID_LAVA;
      inst.userData = { interactKind: 'terrain', blockKind: kind, chunkKey: key };

      const isFire = id === ID_FIRE;
      const isFluid = isFluidId(id);
      const isCrop = isCropId(id);
      const cropStageColors = isCrop
        ? [
            new THREE.Color('#7ef79c'),
            new THREE.Color('#b7f7a3'),
            new THREE.Color('#e5f7a8'),
            new THREE.Color('#ffffff'),
          ]
        : null;
      const baseYOff = id === ID_TORCH ? 0.34 : isFire ? 0.44 : 0.5;
      for (let i = 0; i < coords.length; i++) {
        const [bx, by, bz] = coords[i];
        _dummy.rotation.set(0, 0, 0);
        if (isFire) {
          _dummy.position.set(bx + 0.5, by + baseYOff, bz + 0.5);
          _dummy.scale.set(0.84, 0.88, 0.84);
        } else if (isCrop) {
          const d = this.deltas[voxelKey(bx, by, bz)];
          const stg = Math.max(0, Math.min(3, d?.stage ?? 0));
          const h = 0.28 + stg * 0.24;
          const w = 0.58 + stg * 0.12;
          _dummy.position.set(bx + 0.5, by + h * 0.5, bz + 0.5);
          _dummy.scale.set(w, h, w);
          if (cropStageColors) {
            inst.setColorAt(i, cropStageColors[stg]);
          }
        } else if (id === ID_OAK_SAPLING) {
          _dummy.position.set(bx + 0.5, by + 0.36, bz + 0.5);
          _dummy.scale.set(0.62, 0.72, 0.62);
        } else if (id === ID_TALL_GRASS) {
          _dummy.position.set(bx + 0.5, by + 0.28, bz + 0.5);
          _dummy.scale.set(0.68, 0.56, 0.68);
        } else if (id === ID_REDSTONE_DUST) {
          _dummy.position.set(bx + 0.5, by + 0.045, bz + 0.5);
          _dummy.scale.set(0.88, 0.07, 0.88);
        } else if (id === ID_BED) {
          _dummy.position.set(bx + 0.5, by + 0.27, bz + 0.5);
          _dummy.scale.set(0.96, 0.54, 0.96);
        } else if (id === ID_ENCHANTING_TABLE) {
          _dummy.position.set(bx + 0.5, by + 0.375, bz + 0.5);
          _dummy.scale.set(0.98, 0.75, 0.98);
        } else if (id === ID_ANVIL) {
          _dummy.position.set(bx + 0.5, by + 0.44, bz + 0.5);
          _dummy.scale.set(0.76, 0.88, 0.94);
        } else if (isFluid) {
          // Full-height columns when submerged or falling; smooth stepped heights along flowing surfaces
          const sameFluidAbove = this.getVoxelIdAtWorld(bx, by + 1, bz) === id;
          let fluidHeight = 1.0;
          if (!sameFluidAbove) {
            const rt = this.runtimeVoxels.get(voxelKey(bx, by, bz));
            const lvl = rt && rt.id === id ? rt.level : 0;
            fluidHeight =
              id === ID_WATER
                ? Math.max(0.24, 0.88 - lvl * 0.105)
                : Math.max(0.24, 0.88 - lvl * 0.155);
          }
          _dummy.position.set(bx + 0.5, by + fluidHeight * 0.5, bz + 0.5);
          _dummy.scale.set(1, fluidHeight, 1);
        } else {
          _dummy.position.set(bx + 0.5, by + baseYOff, bz + 0.5);
          _dummy.scale.set(1, 1, 1);
        }
        _dummy.updateMatrix();
        inst.setMatrixAt(i, _dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) {
        inst.instanceColor.needsUpdate = true;
      }
      inst.computeBoundingSphere();
      group.add(inst);
      const entry: ChunkInstancedEntry = { mesh: inst, kind, coords };
      instancedMeshes.push(entry);
      this.instancedEntryLookup.set(inst, entry);
    }

    this.terrainGroup.add(group);
    this.loadedChunks.set(key, {
      cx,
      cz,
      key,
      group,
      instancedMeshes,
      doorMeshes,
      spawnerEntries,
    });
  }

  /**
   * Streams the strictly 12 closest 12x12 chunks around the player.
   * Immediately unloads & disposes distant chunks outside the 12-chunk window.
   */
  private updateActiveChunks(immediate: boolean) {
    const px = this.playerPos.x;
    const py = this.playerPos.y;
    const pz = this.playerPos.z;
    const depthShifted =
      !Number.isNaN(this.lastChunkEvalY) &&
      py < -4 &&
      Math.abs(py - this.lastChunkEvalY) >= 12;
    if (
      !immediate &&
      !depthShifted &&
      !Number.isNaN(this.lastChunkEvalX) &&
      Math.hypot(px - this.lastChunkEvalX, pz - this.lastChunkEvalZ) < 1.5
    ) {
      return;
    }
    this.lastChunkEvalX = px;
    this.lastChunkEvalY = py;
    this.lastChunkEvalZ = pz;

    const desiredKeys = getClosestChunkKeys(px, pz, MAX_ACTIVE_CHUNKS);
    const desiredSet = new Set(desiredKeys);
    const setChanged =
      depthShifted ||
      desiredKeys.length !== this.activeChunkKeys.length ||
      desiredKeys.some((k) => !this.activeChunkSet.has(k));

    if (!setChanged && !immediate) {
      // Still check if player crossed into a new center chunk for tighter raycast targets
      const curCenterKey = chunkKey(worldToChunk(px), worldToChunk(pz));
      if (curCenterKey !== this.lastRayChunkKey) {
        this.rebuildRayTargets();
      }
      return;
    }

    this.activeChunkKeys = desiredKeys;
    this.activeChunkSet = desiredSet;

    if (depthShifted) {
      for (const k of desiredKeys) {
        if (!this.chunkBuildQueue.includes(k)) {
          this.chunkBuildQueue.push(k);
        }
      }
    }

    // 1. Unload & dispose any chunks outside the active 12-chunk window immediately
    let unloadedAny = false;
    for (const loadedKey of Array.from(this.loadedChunks.keys())) {
      if (!desiredSet.has(loadedKey)) {
        this.disposeLoadedChunk(loadedKey);
        unloadedAny = true;
      }
    }

    // 2. Queue missing chunks (closest-first order from getClosestChunkKeys)
    const missing: string[] = [];
    for (let i = 0; i < desiredKeys.length; i++) {
      const k = desiredKeys[i];
      if (!this.loadedChunks.has(k)) {
        missing.push(k);
      }
    }

    if (immediate) {
      this.chunkBuildQueue.length = 0;
      for (let i = 0; i < missing.length; i++) {
        this.buildChunkMesh(missing[i]);
      }
    } else {
      this.chunkBuildQueue = missing;
    }

    // 3. Stream nearby far-apart Villages & cull distant machines, cables, and claim borders
    this.refreshNearbyTowns(false);
    this.applyActiveChunkCulling();

    if (immediate || unloadedAny || setChanged) {
      this.rebuildRayTargets();
    }

    if (setChanged || immediate) {
      this.callbacks.onActiveChunksChanged?.(desiredKeys);
    }
  }

  private processChunkBuildQueue() {
    if (this.chunkBuildQueue.length === 0) return;
    let built = 0;
    while (built < CHUNKS_BUILT_PER_FRAME && this.chunkBuildQueue.length > 0) {
      const key = this.chunkBuildQueue.shift()!;
      if (!this.activeChunkSet.has(key)) continue;
      if (this.loadedChunks.has(key)) continue;
      this.buildChunkMesh(key);
      built++;
    }
    if (built > 0) {
      this.rebuildRayTargets();
    }
  }

  /**
   * Incrementally rebuilds ONLY the 1-2 active chunks touched by recent voxel edits
   * instead of rebuilding the entire world on every block mine/place.
   */
  private applyIncrementalDeltaChanges() {
    const affectedChunks = new Set<string>();
    const prev = this.prevDeltasSnapshot;
    const next = this.deltas;

    const markVoxelChunk = (d: WorldVoxelDelta) => {
      if (!isWithinWorldBounds(d.x, d.y, d.z)) return;
      const cx = worldToChunk(d.x);
      const cz = worldToChunk(d.z);
      affectedChunks.add(chunkKey(cx, cz));
      const lx = d.x - cx * CHUNK_SIZE;
      const lz = d.z - cz * CHUNK_SIZE;
      if (lx === 0) affectedChunks.add(chunkKey(cx - 1, cz));
      if (lx === CHUNK_SIZE - 1) affectedChunks.add(chunkKey(cx + 1, cz));
      if (lz === 0) affectedChunks.add(chunkKey(cx, cz - 1));
      if (lz === CHUNK_SIZE - 1) affectedChunks.add(chunkKey(cx, cz + 1));

      // Clear any runtime fluid/fire override at a player-edited coordinate (e.g. blocking lava/water with a solid block or punching out fire)
      this.removeRuntimeVoxel(d.x, d.y, d.z);
      // Wake adjacent fluid/fire cells so water & lava immediately flow into mined openings or drain when blocked
      this.wakeFluidNeighborhood(d.x, d.y, d.z);
    };

    for (const k in next) {
      const nd = next[k];
      const pd = prev[k];
      if (
        !pd ||
        pd.kind !== nd.kind ||
        Boolean(pd.open) !== Boolean(nd.open) ||
        (pd.stage ?? 0) !== (nd.stage ?? 0)
      ) {
        markVoxelChunk(nd);
      }
    }
    for (const k in prev) {
      if (!(k in next)) {
        markVoxelChunk(prev[k]);
      }
    }

    this.prevDeltasSnapshot = next;
    this.rebuildDeltasByChunkIndex();

    if (affectedChunks.size === 0) return;

    let rebuiltMesh = false;
    for (const ck of affectedChunks) {
      const cached = this.chunkDataCache.get(ck);
      if (cached) {
        this.applyDeltasToChunkData(cached);
      }
      if (this.loadedChunks.has(ck) && this.activeChunkSet.has(ck)) {
        this.buildChunkMesh(ck);
        rebuiltMesh = true;
      }
    }

    if (rebuiltMesh) {
      this.rebuildRayTargets();
    }
    this.rebuildWorkerCropProtection();
  }

  private applyActiveChunkCulling() {
    for (let i = 0; i < this.machinesGroup.children.length; i++) {
      const child = this.machinesGroup.children[i];
      const ck = child.userData.chunkKey as string | undefined;
      child.visible = !ck || this.activeChunkSet.has(ck);
    }
    for (let i = 0; i < this.cablesGroup.children.length; i++) {
      const child = this.cablesGroup.children[i];
      const ck = child.userData.chunkKey as string | undefined;
      child.visible = !ck || this.activeChunkSet.has(ck);
    }
    for (let i = 0; i < this.claimsGroup.children.length; i++) {
      const child = this.claimsGroup.children[i];
      const keys = child.userData.claimChunkKeys as string[] | undefined;
      child.visible = !keys || keys.some((k) => this.activeChunkSet.has(k));
    }
    for (let i = 0; i < this.townsGroup.children.length; i++) {
      const child = this.townsGroup.children[i];
      const keys = child.userData.townChunkKeys as string[] | undefined;
      child.visible = !keys || keys.some((k) => this.activeChunkSet.has(k));
    }
    for (let i = 0; i < this.personalSpawnGroup.children.length; i++) {
      const child = this.personalSpawnGroup.children[i];
      const ck = child.userData.chunkKey as string | undefined;
      child.visible = !ck || this.activeChunkSet.has(ck);
    }
  }

  private rebuildMachineCoordIndex() {
    this.machineCoordSet.clear();
    for (const m of this.machines) {
      if (isWithinWorldBounds(m.x, m.y, m.z)) {
        this.machineCoordSet.add(voxelKey(m.x, m.y, m.z));
      }
    }
  }

  /**
   * Distance-culled raycasting: only test visible machines/cables and loaded chunks
   * within Chebyshev chunk distance <= 1 of the player (covers 100% of reach distance).
   */
  private rebuildRayTargets() {
    this.rayTargets.length = 0;
    const pcx = worldToChunk(this.playerPos.x);
    const pcz = worldToChunk(this.playerPos.z);
    this.lastRayChunkKey = chunkKey(pcx, pcz);

    for (let i = 0; i < this.townInteractiveTargets.length; i++) {
      const target = this.townInteractiveTargets[i];
      if (target.parent?.parent?.visible !== false) {
        this.rayTargets.push(target);
      }
    }
    for (let i = 0; i < this.machinesGroup.children.length; i++) {
      const child = this.machinesGroup.children[i];
      if (child.visible) this.rayTargets.push(child);
    }
    for (let i = 0; i < this.cablesGroup.children.length; i++) {
      const child = this.cablesGroup.children[i];
      if (child.visible) this.rayTargets.push(child);
    }
    for (const chunk of this.loadedChunks.values()) {
      if (Math.abs(chunk.cx - pcx) > 1 || Math.abs(chunk.cz - pcz) > 1) continue;
      for (let i = 0; i < chunk.doorMeshes.length; i++) {
        this.rayTargets.push(chunk.doorMeshes[i]);
      }
      for (let i = 0; i < chunk.spawnerEntries.length; i++) {
        this.rayTargets.push(chunk.spawnerEntries[i].mesh);
      }
      for (let i = 0; i < chunk.instancedMeshes.length; i++) {
        const entry = chunk.instancedMeshes[i];
        // Skip water & lava from rayTargets so players can mine through fluids & place solid blocks inside fluid cells to block flow!
        if (entry.kind === 'water' || entry.kind === 'lava') continue;
        this.rayTargets.push(entry.mesh);
      }
    }
  }

  // --- Dynamic Flowing Water, Flowing Lava & Burning Tree Fire Simulation ---

  private clearRuntimeFluidsAndFire() {
    this.runtimeVoxels.clear();
    this.runtimeVoxelsByChunk.clear();
    this.activeFluidQueue.clear();
    this.activeFireKeys.clear();
    this.dirtyFluidChunks.clear();
    this.waterTickAccum = 0;
    this.lavaTickAccum = 0;
    this.fireTickAccum = 0;
  }

  private markFluidChunkDirty(wx: number, wz: number) {
    const cx = worldToChunk(wx);
    const cz = worldToChunk(wz);
    const ck = chunkKey(cx, cz);
    this.dirtyFluidChunks.add(ck);
    const lx = wx - cx * CHUNK_SIZE;
    const lz = wz - cz * CHUNK_SIZE;
    if (lx === 0) this.dirtyFluidChunks.add(chunkKey(cx - 1, cz));
    if (lx === CHUNK_SIZE - 1) this.dirtyFluidChunks.add(chunkKey(cx + 1, cz));
    if (lz === 0) this.dirtyFluidChunks.add(chunkKey(cx, cz - 1));
    if (lz === CHUNK_SIZE - 1) this.dirtyFluidChunks.add(chunkKey(cx, cz + 1));
  }

  private setRuntimeVoxel(wx: number, wy: number, wz: number, id: number, level = 0, age = 0) {
    if (!isWithinWorldBounds(wx, wy, wz) || wy <= WORLD_MIN_Y || wy >= WORLD_MAX_Y) return;
    const cx = worldToChunk(wx);
    const cz = worldToChunk(wz);
    const ck = chunkKey(cx, cz);
    const vk = voxelKey(wx, wy, wz);
    const prev = this.runtimeVoxels.get(vk);
    if (prev && prev.id === id && prev.level === level && prev.age === age) return;

    const entry: RuntimeVoxelOverride = { x: wx, y: wy, z: wz, id, level, age, chunkKey: ck };
    this.runtimeVoxels.set(vk, entry);
    let set = this.runtimeVoxelsByChunk.get(ck);
    if (!set) {
      set = new Set<string>();
      this.runtimeVoxelsByChunk.set(ck, set);
    }
    set.add(vk);

    if (id === ID_FIRE) {
      this.activeFireKeys.add(vk);
    } else {
      this.activeFireKeys.delete(vk);
    }

    const cached = this.chunkDataCache.get(ck);
    if (cached) {
      const lx = wx - cached.minX;
      const lz = wz - cached.minZ;
      const gy = wy - WORLD_MIN_Y;
      if (lx >= 0 && lx < CHUNK_SIZE && lz >= 0 && lz < CHUNK_SIZE && gy >= 0 && gy < GRID_HEIGHT) {
        cached.liveVoxels[packLocalVoxel(lx, gy, lz)] = id;
      }
    }
    this.markFluidChunkDirty(wx, wz);
  }

  private removeRuntimeVoxel(wx: number, wy: number, wz: number) {
    const vk = voxelKey(wx, wy, wz);
    const existing = this.runtimeVoxels.get(vk);
    if (!existing) return;
    this.runtimeVoxels.delete(vk);
    this.activeFireKeys.delete(vk);
    const set = this.runtimeVoxelsByChunk.get(existing.chunkKey);
    if (set) {
      set.delete(vk);
      if (set.size === 0) this.runtimeVoxelsByChunk.delete(existing.chunkKey);
    }
  }

  private wakeFluidNeighborhood(wx: number, wy: number, wz: number) {
    let wokeLava = false;
    let wokeWater = false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          const nx = wx + dx;
          const ny = wy + dy;
          const nz = wz + dz;
          if (!isWithinWorldBounds(nx, ny, nz)) continue;
          if (!this.activeChunkSet.has(chunkKey(worldToChunk(nx), worldToChunk(nz)))) continue;
          const id = this.getVoxelIdAtWorld(nx, ny, nz);
          if (isFluidId(id) || id === ID_FIRE) {
            this.activeFluidQueue.add(voxelKey(nx, ny, nz));
            if (id === ID_LAVA) wokeLava = true;
            if (id === ID_WATER) wokeWater = true;
          }
        }
      }
    }
    if (wokeLava) {
      this.lavaTickAccum = Math.max(this.lavaTickAccum, 0.3);
    }
    if (wokeWater) {
      this.waterTickAccum = Math.max(this.waterTickAccum, 0.22);
    }
  }

  private shouldQueueFluidNeighbors(
    wx: number,
    wy: number,
    wz: number,
    id: number,
    nPx: number,
    nNx: number,
    nPy: number,
    nNy: number,
    nPz: number,
    nNz: number
  ): boolean {
    if (Math.abs(wy - this.playerPos.y) > 48) return false;
    const vk = voxelKey(wx, wy, wz);
    const rt = this.runtimeVoxels.get(vk);
    const level = rt && rt.id === id ? rt.level : 0;
    if (rt && rt.id === id && !this.hasFluidFeeder(wx, wy, wz, id, level)) {
      return true;
    }
    const otherFluid = id === ID_WATER ? ID_LAVA : ID_WATER;
    const canFlowDown = nNy === ID_AIR || nNy === ID_FIRE || nNy === otherFluid;
    if (canFlowDown) return true;

    const maxSpread = id === ID_WATER ? 6 : 4;
    const belowRt = this.runtimeVoxels.get(voxelKey(wx, wy - 1, wz));
    const isMidAirFallingColumn = Boolean(rt && nNy === id && belowRt && belowRt.id === id);
    if (
      level < maxSpread &&
      !isMidAirFallingColumn &&
      (nPx === ID_AIR ||
        nNx === ID_AIR ||
        nPz === ID_AIR ||
        nNz === ID_AIR ||
        nPx === ID_FIRE ||
        nNx === ID_FIRE ||
        nPz === ID_FIRE ||
        nNz === ID_FIRE ||
        nPx === otherFluid ||
        nNx === otherFluid ||
        nPz === otherFluid ||
        nNz === otherFluid)
    ) {
      return true;
    }

    if (
      id === ID_LAVA &&
      (isFlammableId(nPx) ||
        isFlammableId(nNx) ||
        isFlammableId(nPy) ||
        isFlammableId(nNy) ||
        isFlammableId(nPz) ||
        isFlammableId(nNz))
    ) {
      return true;
    }
    return false;
  }

  private shouldQueueFluidAt(wx: number, wy: number, wz: number, id: number): boolean {
    if (!isWithinWorldBounds(wx, wy, wz) || wy <= WORLD_MIN_Y + 1 || wy >= WORLD_MAX_Y) {
      return false;
    }
    return this.shouldQueueFluidNeighbors(
      wx,
      wy,
      wz,
      id,
      this.getVoxelIdAtWorld(wx + 1, wy, wz),
      this.getVoxelIdAtWorld(wx - 1, wy, wz),
      this.getVoxelIdAtWorld(wx, wy + 1, wz),
      this.getVoxelIdAtWorld(wx, wy - 1, wz),
      this.getVoxelIdAtWorld(wx, wy, wz + 1),
      this.getVoxelIdAtWorld(wx, wy, wz - 1)
    );
  }

  private getFluidLevelAt(wx: number, wy: number, wz: number, expectedFluidId: number): number {
    const id = this.getVoxelIdAtWorld(wx, wy, wz);
    if (id !== expectedFluidId) return 99;
    const rt = this.runtimeVoxels.get(voxelKey(wx, wy, wz));
    return rt && rt.id === expectedFluidId ? rt.level : 0;
  }

  private hasFluidFeeder(wx: number, wy: number, wz: number, fluidId: number, level: number): boolean {
    if (level <= 0) {
      // Level 0 flowing column (not natural base fluid) needs same fluid directly above
      const rt = this.runtimeVoxels.get(voxelKey(wx, wy, wz));
      if (!rt) return true; // Natural world source
      return this.getVoxelIdAtWorld(wx, wy + 1, wz) === fluidId;
    }
    if (this.getVoxelIdAtWorld(wx, wy + 1, wz) === fluidId) return true;
    const dirs: [number, number][] = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (let i = 0; i < dirs.length; i++) {
      const nx = wx + dirs[i][0];
      const nz = wz + dirs[i][1];
      if (this.getFluidLevelAt(nx, wy, nz, fluidId) < level) {
        return true;
      }
    }
    return false;
  }

  private igniteFlammableTreesNear(wx: number, wy: number, wz: number) {
    if (this.activeFireKeys.size >= 160) return;
    let lit = 0;
    for (let dx = -2; dx <= 2 && lit < 2; dx++) {
      for (let dz = -2; dz <= 2 && lit < 2; dz++) {
        for (let dy = -1; dy <= 3 && lit < 2; dy++) {
          if (dx === 0 && dy === 0 && dz === 0) continue;
          if (Math.abs(dx) + Math.abs(dz) > 3) continue;
          const tx = wx + dx;
          const ty = wy + dy;
          const tz = wz + dz;
          if (!isWithinWorldBounds(tx, ty, tz)) continue;
          if (!this.activeChunkSet.has(chunkKey(worldToChunk(tx), worldToChunk(tz)))) continue;
          const tid = this.getVoxelIdAtWorld(tx, ty, tz);
          if (!isFlammableId(tid)) continue;

          // Ignite adjacent air right above or beside the tree block, or directly engulf exposed leaves
          const aboveId = this.getVoxelIdAtWorld(tx, ty + 1, tz);
          if (aboveId === ID_AIR) {
            this.setRuntimeVoxel(tx, ty + 1, tz, ID_FIRE, 0, 0);
            lit++;
            continue;
          }
          if (tid === ID_LEAVES) {
            this.setRuntimeVoxel(tx, ty, tz, ID_FIRE, 0, 0);
            lit++;
            continue;
          }
          const sideDirs: [number, number][] = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ];
          for (let s = 0; s < sideDirs.length; s++) {
            const sx = tx + sideDirs[s][0];
            const sz = tz + sideDirs[s][1];
            if (this.getVoxelIdAtWorld(sx, ty, sz) === ID_AIR) {
              this.setRuntimeVoxel(sx, ty, sz, ID_FIRE, 0, 0);
              lit++;
              break;
            }
          }
        }
      }
    }
  }

  private stepFluidCell(vk: string, targetFluidId: number, maxSpread: number): boolean {
    const parsed = parseVoxelKey(vk);
    if (!parsed) return false;
    const { x, y, z } = parsed;
    if (!isWithinWorldBounds(x, y, z) || y <= WORLD_MIN_Y + 1 || y >= WORLD_MAX_Y) return false;
    if (!this.activeChunkSet.has(chunkKey(worldToChunk(x), worldToChunk(z)))) return false;
    if (
      Math.hypot(x + 0.5 - this.playerPos.x, z + 0.5 - this.playerPos.z) > 36 ||
      Math.abs(y - this.playerPos.y) > 48
    ) {
      return false;
    }

    const curId = this.getVoxelIdAtWorld(x, y, z);
    if (curId !== targetFluidId) return false;

    const rt = this.runtimeVoxels.get(vk);
    const level = rt && rt.id === targetFluidId ? rt.level : 0;

    // 1. If this is dynamically flowed fluid whose feeder got blocked by a solid block, drain it!
    if (rt && rt.id === targetFluidId && !this.hasFluidFeeder(x, y, z, targetFluidId, level)) {
      this.setRuntimeVoxel(x, y, z, ID_AIR, 0, 0);
      this.wakeFluidNeighborhood(x, y, z);
      return true;
    }

    // 2. Lava ignites any nearby trees (wood_log / leaves / wood_planks)!
    if (targetFluidId === ID_LAVA) {
      this.igniteFlammableTreesNear(x, y, z);
    }

    if (this.runtimeVoxels.size - this.activeFireKeys.size >= 480) return false;

    const otherFluid = targetFluidId === ID_WATER ? ID_LAVA : ID_WATER;
    let changed = false;

    // 3. Gravity first: flow straight down into air or fire (resets level to 0 for the vertical column)
    const belowId = this.getVoxelIdAtWorld(x, y - 1, z);
    if (belowId === ID_AIR || belowId === ID_FIRE) {
      this.setRuntimeVoxel(x, y - 1, z, targetFluidId, 0, 1);
      this.activeFluidQueue.add(voxelKey(x, y - 1, z));
      this.wakeFluidNeighborhood(x, y - 1, z);
      return true;
    }
    if (belowId === otherFluid) {
      this.setRuntimeVoxel(x, y - 1, z, ID_STONE, 0, 0);
      this.wakeFluidNeighborhood(x, y - 1, z);
      this.spawnSteamPlume(x + 0.5, y - 0.1, z + 0.5, 6);
      if (Math.hypot(x + 0.5 - this.playerPos.x, z + 0.5 - this.playerPos.z) < 16) {
        gameAudio.playLavaSizzle();
      }
      return true;
    }
    // If a runtime-flowed stream is pouring straight down into a runtime column below it,
    // let it fall straight down instead of sprawling sideways mid-air.
    // Natural multi-block-deep pool blocks (!rt) DO spread horizontally out of the pool!
    if (belowId === targetFluidId) {
      const belowRt = this.runtimeVoxels.get(voxelKey(x, y - 1, z));
      if (rt && belowRt && belowRt.id === targetFluidId) {
        return false;
      }
    }

    // 4. Spread horizontally up to maxSpread if not blocked!
    if (level < maxSpread) {
      const dirs: [number, number][] = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      for (let i = 0; i < dirs.length; i++) {
        const nx = x + dirs[i][0];
        const nz = z + dirs[i][1];
        if (!isWithinWorldBounds(nx, y, nz)) continue;
        if (!this.activeChunkSet.has(chunkKey(worldToChunk(nx), worldToChunk(nz)))) continue;
        const nid = this.getVoxelIdAtWorld(nx, y, nz);
        if (nid === ID_AIR || nid === ID_FIRE) {
          this.setRuntimeVoxel(nx, y, nz, targetFluidId, level + 1, 0);
          this.activeFluidQueue.add(voxelKey(nx, y, nz));
          this.wakeFluidNeighborhood(nx, y, nz);
          changed = true;
        } else if (nid === targetFluidId) {
          const nvk = voxelKey(nx, y, nz);
          const nrt = this.runtimeVoxels.get(nvk);
          if (nrt && nrt.id === targetFluidId && nrt.level > level + 1) {
            this.setRuntimeVoxel(nx, y, nz, targetFluidId, level + 1, 0);
            this.activeFluidQueue.add(nvk);
            changed = true;
          }
        } else if (nid === otherFluid) {
          // Authentic Minecraft fluid reaction:
          // Water touching a Lava SOURCE block (level 0) creates Obsidian; Water touching flowing Lava creates Cobblestone!
          const nvk = voxelKey(nx, y, nz);
          const nrt = this.runtimeVoxels.get(nvk);
          const isLavaSource =
            targetFluidId === ID_WATER && (!nrt || (nrt.id === ID_LAVA && nrt.level === 0));
          const formedId = isLavaSource ? ID_OBSIDIAN : ID_COBBLESTONE;
          this.setRuntimeVoxel(nx, y, nz, formedId, 0, 0);
          this.wakeFluidNeighborhood(nx, y, nz);
          this.spawnSteamPlume(nx + 0.5, y + 0.85, nz + 0.5, 6);
          this.callbacks.onFluidBlockFormed?.(nx, y, nz, isLavaSource ? 'obsidian' : 'cobblestone');
          if (Math.hypot(nx + 0.5 - this.playerPos.x, nz + 0.5 - this.playerPos.z) < 16) {
            gameAudio.playLavaSizzle();
          }
          changed = true;
        } else if (targetFluidId === ID_LAVA && isFlammableId(nid)) {
          this.igniteFlammableTreesNear(x, y, z);
        }
      }
    }
    return changed;
  }

  private stepActiveFires() {
    if (this.activeFireKeys.size === 0) return;
    const fireList = Array.from(this.activeFireKeys);
    let ops = 0;
    for (let i = 0; i < fireList.length && ops < 48; i++) {
      const fk = fireList[i];
      const entry = this.runtimeVoxels.get(fk);
      if (!entry || entry.id !== ID_FIRE) {
        this.activeFireKeys.delete(fk);
        continue;
      }
      const { x, y, z } = entry;
      if (!this.activeChunkSet.has(entry.chunkKey)) continue;
      ops++;

      // Water immediately extinguishes fire!
      const adjacentWater =
        this.getVoxelIdAtWorld(x + 1, y, z) === ID_WATER ||
        this.getVoxelIdAtWorld(x - 1, y, z) === ID_WATER ||
        this.getVoxelIdAtWorld(x, y + 1, z) === ID_WATER ||
        this.getVoxelIdAtWorld(x, y - 1, z) === ID_WATER ||
        this.getVoxelIdAtWorld(x, y, z + 1) === ID_WATER ||
        this.getVoxelIdAtWorld(x, y, z - 1) === ID_WATER;
      if (adjacentWater) {
        this.setRuntimeVoxel(x, y, z, ID_AIR, 0, 0);
        continue;
      }

      const adjacentLava =
        this.getVoxelIdAtWorld(x + 1, y, z) === ID_LAVA ||
        this.getVoxelIdAtWorld(x - 1, y, z) === ID_LAVA ||
        this.getVoxelIdAtWorld(x, y + 1, z) === ID_LAVA ||
        this.getVoxelIdAtWorld(x, y - 1, z) === ID_LAVA ||
        this.getVoxelIdAtWorld(x, y, z + 1) === ID_LAVA ||
        this.getVoxelIdAtWorld(x, y, z - 1) === ID_LAVA;

      // Scan full 3x3x3 neighborhood so fire NEVER misses diagonal leaves, branches, or vertical trunks
      const flammableNeighbors: { x: number; y: number; z: number; id: number; distSq: number }[] = [];
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          for (let dz = -1; dz <= 1; dz++) {
            if (dx === 0 && dy === 0 && dz === 0) continue;
            const nx = x + dx;
            const ny = y + dy;
            const nz = z + dz;
            if (!isWithinWorldBounds(nx, ny, nz)) continue;
            if (!this.activeChunkSet.has(chunkKey(worldToChunk(nx), worldToChunk(nz)))) continue;
            const nid = this.getVoxelIdAtWorld(nx, ny, nz);
            if (isFlammableId(nid)) {
              flammableNeighbors.push({
                x: nx,
                y: ny,
                z: nz,
                id: nid,
                distSq: dx * dx + dy * dy + dz * dz,
              });
            }
          }
        }
      }

      // Trees STAY ON FIRE until every connected wood log, plank, and leaf block is destroyed!
      if (flammableNeighbors.length > 0) {
        entry.age += 1;
        // Prefer directly touching cardinal neighbors first (distSq === 1), then diagonals
        flammableNeighbors.sort((a, b) => a.distSq - b.distSq);

        // Spread visible flames onto air directly above/beside burning wood so the whole tree blazes
        if (this.activeFireKeys.size < 140) {
          const sample = flammableNeighbors[0];
          const aboveSample = this.getVoxelIdAtWorld(sample.x, sample.y + 1, sample.z);
          if (aboveSample === ID_AIR && Math.random() < 0.45) {
            this.setRuntimeVoxel(sample.x, sample.y + 1, sample.z, ID_FIRE, 0, 0);
          }
        }

        // Consume & destroy adjacent leaves quickly (tick >= 1) and wood logs/planks steadily (tick >= 2)
        if (this.activeFireKeys.size < 160) {
          let burned = 0;
          for (let n = 0; n < flammableNeighbors.length && burned < 2; n++) {
            const target = flammableNeighbors[n];
            const readyToDestroy = target.id === ID_LEAVES ? entry.age >= 1 : entry.age >= 2;
            if (!readyToDestroy) continue;
            // Replace the wood/leaf block with active fire so the blaze continues up/down the entire tree
            this.setRuntimeVoxel(target.x, target.y, target.z, ID_FIRE, 0, 0);
            burned++;
          }
          if (burned > 0) {
            entry.age = 0;
          }
        }
        // Never extinguish while adjacent wood or leaves still remain!
        continue;
      }

      // If lava is right beside this flame, keep flickering indefinitely
      if (adjacentLava) {
        entry.age = 0;
        continue;
      }

      // All adjacent wood & leaves have been completely destroyed — flicker briefly as embers, then go out
      entry.age += 1;
      if (entry.age >= 3) {
        this.setRuntimeVoxel(x, y, z, ID_AIR, 0, 0);
      }
    }
  }

  private updateFluidsAndFire(dt: number) {
    this.waterTickAccum += dt;
    this.lavaTickAccum += dt;
    this.fireTickAccum += dt;

    if (this.waterTickAccum >= 0.32) {
      this.waterTickAccum = 0;
      if (this.activeFluidQueue.size > 0) {
        const keys = Array.from(this.activeFluidQueue);
        let ops = 0;
        for (let i = 0; i < keys.length && ops < 28; i++) {
          const vk = keys[i];
          const parsed = parseVoxelKey(vk);
          if (!parsed) {
            this.activeFluidQueue.delete(vk);
            continue;
          }
          const id = this.getVoxelIdAtWorld(parsed.x, parsed.y, parsed.z);
          if (id === ID_WATER) {
            ops++;
            const moved = this.stepFluidCell(vk, ID_WATER, 6);
            if (!moved && !this.shouldQueueFluidAt(parsed.x, parsed.y, parsed.z, ID_WATER)) {
              this.activeFluidQueue.delete(vk);
            }
          } else if (id !== ID_LAVA) {
            this.activeFluidQueue.delete(vk);
          }
        }
      }
    }

    if (this.lavaTickAccum >= 0.46) {
      this.lavaTickAccum = 0;
      if (this.activeFluidQueue.size > 0) {
        const keys = Array.from(this.activeFluidQueue);
        let ops = 0;
        for (let i = 0; i < keys.length && ops < 28; i++) {
          const vk = keys[i];
          const parsed = parseVoxelKey(vk);
          if (!parsed) {
            this.activeFluidQueue.delete(vk);
            continue;
          }
          const id = this.getVoxelIdAtWorld(parsed.x, parsed.y, parsed.z);
          if (id === ID_LAVA) {
            ops++;
            const moved = this.stepFluidCell(vk, ID_LAVA, 4);
            if (!moved && !this.shouldQueueFluidAt(parsed.x, parsed.y, parsed.z, ID_LAVA)) {
              this.activeFluidQueue.delete(vk);
            }
          } else if (id !== ID_WATER) {
            this.activeFluidQueue.delete(vk);
          }
        }
      }
    }

    if (this.fireTickAccum >= 0.78) {
      this.fireTickAccum = 0;
      this.stepActiveFires();
    }

    // Flush up to 2 dirty fluid/fire chunks per frame for buttery-smooth FPS
    if (this.dirtyFluidChunks.size > 0) {
      let rebuilt = 0;
      for (const ck of Array.from(this.dirtyFluidChunks)) {
        this.dirtyFluidChunks.delete(ck);
        if (this.loadedChunks.has(ck) && this.activeChunkSet.has(ck)) {
          this.buildChunkMesh(ck);
          rebuilt++;
          if (rebuilt >= 2) break;
        }
      }
      if (rebuilt > 0) {
        this.rebuildRayTargets();
      }
    }
  }

  private updateShadowTarget() {
    if (!this.sunLight.castShadow) return;
    const snapX = Math.floor(this.playerPos.x / 2) * 2;
    const snapZ = Math.floor(this.playerPos.z / 2) * 2;
    if (snapX === this.lastShadowSnapX && snapZ === this.lastShadowSnapZ) return;
    this.lastShadowSnapX = snapX;
    this.lastShadowSnapZ = snapZ;
    this.sunLight.target.position.set(snapX, 2, snapZ);
    this.sunLight.position.set(
      snapX + this.sunOffset.x,
      this.sunOffset.y,
      snapZ + this.sunOffset.z
    );
    this.sunLight.target.updateMatrixWorld();
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);

    const dom = this.renderer.domElement;
    dom.style.touchAction = 'none';
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerCancel);
    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onPointerLockChange = () => {
    this.isPointerLocked = document.pointerLockElement === this.renderer.domElement;
    if (this.isPointerLocked) {
      this.isDraggingLook = false;
    } else {
      this.primaryButtonHeld = false;
      this.resetHoldMining();
    }
  };

  public togglePointerLock() {
    const dom = this.renderer.domElement;
    try {
      if (document.pointerLockElement === dom) {
        document.exitPointerLock?.();
      } else {
        dom.requestPointerLock?.();
      }
    } catch {
      // Gracefully ignore if browser/iframe blocks pointer lock; drag-look & arrow keys always work
    }
  }

  private onVisibilityChange = () => {
    this.tabHidden = document.hidden;
    if (this.tabHidden) {
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
      this.frameId = 0;
    } else if (!this.disposed && this.frameId === 0) {
      this.clock.getDelta();
      this.scheduleNextTick();
    }
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onWebglContextLost?.();
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      (e.code === 'Space' && this.isFlying)
    ) {
      e.preventDefault();
    }
    if (e.code === 'Space' && !e.repeat && !this.inputPaused && this.flyAllowed) {
      const now = performance.now();
      if (now - this.lastSpaceDownMs <= 320) {
        this.lastSpaceDownMs = 0;
        this.toggleFlying();
      } else {
        this.lastSpaceDownMs = now;
      }
    }
    this.keys.add(e.code);
    if (e.code === 'KeyE' && !this.inputPaused) {
      this.triggerPrimaryInteract();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private emitSafeZoneNotice(message: string) {
    const now = performance.now();
    if (now - this.lastSafeZoneNoticeMs < 1800) return;
    this.lastSafeZoneNoticeMs = now;
    this.callbacks.onSafeZoneBlocked?.(message);
  }

  private computeHoldMineDuration(kind: TerrainBlockKind): number {
    if (this.worldMode === 'peaceful') return 0.08;
    const hard = BLOCK_HARDNESS[kind];
    const minPwr = hard?.minPower ?? 1;
    let baseSec = 0.42;
    if (
      kind === 'tall_grass' ||
      kind === 'wheat_crop' ||
      kind === 'carrot_crop' ||
      kind === 'potato_crop' ||
      kind === 'oak_sapling'
    ) {
      baseSec = 0.28;
    } else if (kind === 'bed') {
      baseSec = 0.32;
    } else if (kind === 'dirt' || kind === 'grass' || kind === 'sand' || kind === 'leaves' || kind === 'torch' || kind === 'lever' || kind === 'glass') {
      baseSec = 0.36;
    } else if (kind === 'wood_log' || kind === 'wood_planks' || kind === 'cobblestone' || kind === 'brick' || kind === 'wood_door' || kind === 'chest') {
      baseSec = 0.46;
    } else if (minPwr >= 3 || kind === 'mob_spawner') {
      baseSec = 0.68;
    } else if (minPwr >= 2) {
      baseSec = 0.56;
    }
    const pick = getPickaxeMeta(this.pickaxeTier);
    const powerAdvantage = Math.max(0, pick.harvestPower + this.bonusHarvestPower - minPwr);
    const speedScale = Math.max(0.68, 1 - powerAdvantage * 0.08);
    // Always require at least 0.28s intentional hold so accidental misclicks NEVER break blocks
    return Math.max(0.28, baseSec * speedScale);
  }

  private resetHoldMining() {
    this.holdMineTargetKey = '';
    this.holdMineElapsed = 0;
    const mat = this.highlightBox.material as THREE.LineBasicMaterial;
    mat.color.setHex(0xffffff);
    if (this.lastReportedMineProgress !== 0) {
      this.lastReportedMineProgress = 0;
      this.callbacks.onMineProgress?.(0, null, null);
    }
  }

  private isTargetBreakableOnHold(target: HoverTarget): boolean {
    if (this.safeBreakLock) return false;
    // Machines are NEVER broken in-world by clicking or holding; dismantle cleanly inside the Machine Console or Machines Tab.
    if (target.kind === 'machine') return false;
    if (target.kind === 'cable') return true;
    if (target.kind === 'block' && target.blockKind) {
      if (target.blockKind === 'chest' && !this.isSneaking()) return false;
      if (DOOR_KINDS.has(target.blockKind) && !this.isSneaking()) return false;
      return true;
    }
    return false;
  }

  private isPlayerMovingInput(): boolean {
    return (
      this.keys.has('KeyW') ||
      this.keys.has('KeyS') ||
      this.keys.has('KeyA') ||
      this.keys.has('KeyD') ||
      Math.hypot(this.touchMove.x, this.touchMove.y) > 0.08
    );
  }

  private updateHoldMining(dt: number) {
    if (this.mapType === 'lobby') {
      this.resetHoldMining();
      return;
    }
    const canMouseHoldMine =
      this.primaryButtonHeld &&
      (this.isPointerLocked ||
        (this.primaryPointerType !== 'touch' &&
          (!this.dragMoved || this.startedHoldOnBreakable || this.isPlayerMovingInput())));

    const active =
      !this.inputPaused && (this.touchMiningHeld || this.touchCanvasMining || canMouseHoldMine);

    if (!active) {
      this.resetHoldMining();
      return;
    }

    if (this.safeBreakLock) {
      this.emitSafeZoneNotice('Safe Mode ON: Block breaking is locked. Toggle Safe Mode in Menu → Tools to mine.');
      this.resetHoldMining();
      return;
    }

    const target =
      this.touchCanvasMining && this.touchCanvasMineScreenPos
        ? this.raycastFromClient(this.touchCanvasMineScreenPos.x, this.touchCanvasMineScreenPos.y) ??
          this.raycastCenter()
        : this.isPointerLocked ||
            this.touchMiningHeld ||
            (this.cameraMode === 'first' && (this.dragMoved || this.isPlayerMovingInput()))
          ? this.raycastCenter()
          : this.raycastFromClient(this.lastPointerPos.x, this.lastPointerPos.y);

    if (!target || !this.isTargetBreakableOnHold(target)) {
      this.resetHoldMining();
      return;
    }

    // Indestructible Town / Village Safe Zone check BEFORE breaking any block/cable (never in void maps)
    if (this.activeDimension === 'overworld' && !isVoidMapType(this.mapType)) {
      const townErr = getTownProtectionError(this.seed, target.x, target.z, 'mine or dismantle', this.mapType);
      if (townErr) {
        this.emitSafeZoneNotice(townErr);
        this.resetHoldMining();
        return;
      }
    }

    const key = `${target.kind}:${target.x},${target.y},${target.z}`;
    if (key !== this.holdMineTargetKey) {
      this.holdMineTargetKey = key;
      this.holdMineElapsed = 0;
      this.holdMineDuration =
        this.worldMode === 'peaceful'
          ? 0.08
          : target.kind === 'block' && target.blockKind
            ? this.computeHoldMineDuration(target.blockKind)
            : 0.42;
    }

    this.holdMineElapsed += dt;
    const progress = Math.min(1, this.holdMineElapsed / Math.max(0.08, this.holdMineDuration));

    // Tactile pickaxe swing + color-shifting target wireframe while holding to mine
    if (this.swingAnim < 0.12) {
      this.triggerSwingAnimation(false);
    }
    const hlMat = this.highlightBox.material as THREE.LineBasicMaterial;
    hlMat.color.setHex(progress > 0.65 ? 0xef4444 : 0xf59e0b);

    if (Math.abs(progress - this.lastReportedMineProgress) >= 0.02 || progress >= 1) {
      this.lastReportedMineProgress = progress;
      this.callbacks.onMineProgress?.(
        progress,
        target.blockKind ?? null,
        this.touchCanvasMining ? this.touchCanvasMineScreenPos : null
      );
    }

    if (this.holdMineElapsed >= this.holdMineDuration) {
      this.holdMineDidComplete = true;
      this.holdMineElapsed = 0;
      this.holdMineTargetKey = '';
      this.lastReportedMineProgress = 0;
      this.callbacks.onMineProgress?.(0, null, null);
      hlMat.color.setHex(0xffffff);

      if (target.kind === 'machine' && target.machineId) {
        this.triggerSwingAnimation(false);
        this.callbacks.onRemoveMachine(target.machineId);
      } else if (target.kind === 'cable') {
        this.triggerSwingAnimation(false);
        this.callbacks.onRemoveCable(target.x, target.y, target.z);
      } else if (target.kind === 'block' && target.blockKind) {
        this.triggerSwingAnimation(false);
        this.pulseMiningLaser(target.x, target.y, target.z);
        this.callbacks.onMineBlock(target.x, target.y, target.z, target.blockKind);
      }
    }
  }

  public setTouchMining(active: boolean) {
    this.touchMiningHeld = active;
    if (!active) {
      this.resetHoldMining();
    }
  }

  private onPointerDown = (e: PointerEvent) => {
    if (this.inputPaused) return;
    // When in free Pointer-Lock mouse-look mode, safe clicks act immediately; mining blocks requires holding LMB!
    if (this.isPointerLocked) {
      const target = this.raycastCenter();
      if (e.button === 2) {
        if (this.callbacks.onTryFrontierSecondary?.()) return;
        if (target) this.handleSecondaryAction(target);
        return;
      }
      if (e.button === 0) {
        if (this.callbacks.onTryFireRanged?.()) return;
        this.primaryPointerType = e.pointerType || 'mouse';
        this.holdMineDidComplete = false;
        if (target && this.tryHandleSafePrimaryInteraction(target)) {
          return;
        }
        if (!target) {
          const coneMob = this.findClosestMobInMeleeCone(3.6);
          if (coneMob) {
            const inTown = findTownAt(this.towns, this.playerPos.x, this.playerPos.z);
            if (inTown && inTown.nonPvp) {
              this.emitSafeZoneNotice(`Safe Zone (${inTown.name}): Non-PvP sanctuary — combat is disabled here.`);
            } else {
              this.triggerSwingAnimation(true);
              this.callbacks.onStrikeMob(coneMob.id);
            }
            return;
          }
          const coneAnimal = this.findClosestAnimalInMeleeCone(3.6);
          if (coneAnimal) {
            this.triggerSwingAnimation(true);
            this.callbacks.onStrikeAnimal?.(coneAnimal.id, coneAnimal.kind);
            return;
          }
          const conePlayer = this.findClosestRemotePlayerInMeleeCone(3.6);
          if (conePlayer) {
            this.triggerSwingAnimation(true);
            this.callbacks.onStrikePlayer?.(conePlayer.clientId, conePlayer.name, conePlayer.pvpEnabled);
            return;
          }
        }
        // Hold Left-Click to break blocks/cables (prevents accidental misclicks!)
        this.primaryButtonHeld = true;
      }
      return;
    }

    // Multi-touch safety on Android/iPad: keep tracking the primary look finger if already dragging
    if (this.isDraggingLook && this.activePointerId !== null) return;

    this.isDraggingLook = true;
    this.activePointerId = e.pointerId;
    this.dragMoved = false;
    this.longPressTriggered = false;
    this.holdMineDidComplete = false;
    this.primaryPointerType = e.pointerType || 'mouse';
    this.clearLongPressTimer();
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.lastPointerPos = { x: e.clientX, y: e.clientY };

    // Mouse left-button hold-to-mine (supports mining while walking & adjusting aim!)
    this.startedHoldOnBreakable = false;
    if (e.button === 0 && e.pointerType !== 'touch') {
      const initialTarget =
        this.cameraMode === 'first' && this.isPlayerMovingInput()
          ? this.raycastCenter() ?? this.raycastFromClient(e.clientX, e.clientY)
          : this.raycastFromClient(e.clientX, e.clientY);
      this.startedHoldOnBreakable = Boolean(
        initialTarget && this.isTargetBreakableOnHold(initialTarget)
      );
      this.primaryButtonHeld = true;
    }

    // On touch devices: Hold directly on 3D canvas (>= 170ms) -> Continuous Hold-to-Mine!
    // Quick tap (< 170ms) -> Place block or Use/Interact (handled cleanly on pointerup).
    this.touchCanvasMining = false;
    this.touchCanvasMineScreenPos = null;
    if (e.pointerType === 'touch') {
      this.longPressTimer = window.setTimeout(() => {
        this.longPressTimer = null;
        if (this.isDraggingLook && !this.dragMoved && !this.inputPaused) {
          this.longPressTriggered = true;
          this.touchCanvasMining = true;
          this.touchCanvasMineScreenPos = {
            x: this.lastPointerPos.x,
            y: this.lastPointerPos.y,
          };
          this.triggerSwingAnimation(false);
        }
      }, 170);
    }

    try {
      this.renderer.domElement.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic or unsupported pointer capture
    }
  };

  private clearLongPressTimer() {
    if (this.longPressTimer !== null) {
      clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }
  }

  private onPointerMove = (e: PointerEvent) => {
    if (this.inputPaused) return;

    // Free Pointer-Lock mouse look (instant 1:1 Minecraft feel, scaled by sensitivity)
    if (this.isPointerLocked) {
      const lockSens = 0.0036 * this.mouseLookSensitivity;
      this.yaw -= (e.movementX || 0) * lockSens;
      this.pitch = Math.max(-1.48, Math.min(1.45, this.pitch - (e.movementY || 0) * lockSens));
      return;
    }

    if (!this.isDraggingLook) {
      if (this.cameraMode === 'third' && e.pointerType === 'mouse') {
        this.updateHoverFromClient(e.clientX, e.clientY);
      }
      return;
    }

    // Multi-touch safety on Android/iPad: ignore movement from thumbsticks or secondary fingers
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;

    const dx = e.clientX - this.lastPointerPos.x;
    const dy = e.clientY - this.lastPointerPos.y;
    this.lastPointerPos = { x: e.clientX, y: e.clientY };

    // While actively Hold-to-Mining on touch canvas, keep mining locked onto the finger position
    // so slight drift sweeps across adjacent blocks without accidentally spinning the camera
    if (e.pointerType === 'touch' && this.touchCanvasMining) {
      this.touchCanvasMineScreenPos = { x: e.clientX, y: e.clientY };
      return;
    }

    const moveThreshold = e.pointerType === 'touch' ? 18 : 5;
    if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > moveThreshold) {
      this.dragMoved = true;
      this.clearLongPressTimer();
      // Keep mining uninterrupted if touch-mining, moving with WASD, or started holding on a breakable block!
      if (!this.touchMiningHeld && !this.startedHoldOnBreakable && !this.isPlayerMovingInput()) {
        this.primaryButtonHeld = false;
        this.resetHoldMining();
      }
    }

    // Touch pre-hold deadzone: don't jitter camera during the first 170ms hold-to-mine intent window
    if (e.pointerType === 'touch' && !this.dragMoved) {
      return;
    }

    // Snappy, responsive look sensitivity scaled by user settings
    const sensScale =
      e.pointerType === 'touch' ? this.touchLookSensitivity : this.mouseLookSensitivity;
    const sensX = (e.pointerType === 'touch' ? 0.0068 : 0.0098) * sensScale;
    const sensY = (e.pointerType === 'touch' ? 0.0062 : 0.0088) * sensScale;
    this.yaw -= dx * sensX;
    this.pitch = Math.max(-1.48, Math.min(1.45, this.pitch - dy * sensY));
  };

  private onPointerCancel = (e: PointerEvent) => {
    if (this.isPointerLocked || this.activePointerId === e.pointerId) {
      this.primaryButtonHeld = false;
      this.startedHoldOnBreakable = false;
      this.touchCanvasMining = false;
      this.touchCanvasMineScreenPos = null;
      if (!this.touchMiningHeld) {
        this.resetHoldMining();
      }
    }
    if (this.activePointerId === e.pointerId) {
      this.clearLongPressTimer();
      this.isDraggingLook = false;
      this.activePointerId = null;
    }
  };

  private isSneaking(): boolean {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchCrouching;
  }

  public isPlayerSneaking(): boolean {
    return this.isSneaking();
  }

  private triggerSwingAnimation(withSlashArc = false) {
    this.swingAnim = 1;
    if (withSlashArc) {
      this.slashArcTimer = 0.24;
      this.slashArcMesh.visible = true;
      this.slashArcMesh.rotation.z = (Math.random() - 0.5) * 0.7;
    }
  }

  private findClosestMobInMeleeCone(maxDist = 3.7): HostileMob | null {
    if (this.mobs.length === 0) return null;
    const lookX = -Math.sin(this.yaw);
    const lookZ = -Math.cos(this.yaw);
    let best: HostileMob | null = null;
    let bestDist = maxDist;
    for (const mob of this.mobs) {
      if ((mob.deathTimer ?? 0) > 0 || mob.hp <= 0) continue;
      const dx = mob.x - this.playerPos.x;
      const dz = mob.z - this.playerPos.z;
      const dy = Math.abs(mob.y - this.playerPos.y);
      if (dy > 2.4) continue;
      const dist = Math.hypot(dx, dz);
      if (dist > bestDist) continue;
      if (dist > 0.85) {
        const dot = (dx / dist) * lookX + (dz / dist) * lookZ;
        if (dot < 0.45) continue; // ~63 deg half-cone in front of player
      }
      bestDist = dist;
      best = mob;
    }
    return best;
  }

  private findClosestRemotePlayerInMeleeCone(maxDist = 3.7): RemoteRigEntry | null {
    if (this.remoteRigs.size === 0) return null;
    const lookX = -Math.sin(this.yaw);
    const lookZ = -Math.cos(this.yaw);
    let best: RemoteRigEntry | null = null;
    let bestDist = maxDist;
    for (const remote of this.remoteRigs.values()) {
      const dx = remote.group.position.x - this.playerPos.x;
      const dz = remote.group.position.z - this.playerPos.z;
      const dy = Math.abs(remote.group.position.y - this.playerPos.y);
      if (dy > 2.4) continue;
      const dist = Math.hypot(dx, dz);
      if (dist > bestDist) continue;
      if (dist > 0.85) {
        const dot = (dx / dist) * lookX + (dz / dist) * lookZ;
        if (dot < 0.45) continue;
      }
      bestDist = dist;
      best = remote;
    }
    return best;
  }

  private findClosestAnimalInMeleeCone(maxDist = 3.7): PassiveAnimal | null {
    if (this.animals.length === 0) return null;
    const lookX = -Math.sin(this.yaw);
    const lookZ = -Math.cos(this.yaw);
    let best: PassiveAnimal | null = null;
    let bestDist = maxDist;
    for (const animal of this.animals) {
      if (animal.hp <= 0) continue;
      const dx = animal.x - this.playerPos.x;
      const dz = animal.z - this.playerPos.z;
      const dy = Math.abs(animal.y - this.playerPos.y);
      if (dy > 2.4) continue;
      const dist = Math.hypot(dx, dz);
      if (dist > bestDist) continue;
      if (dist > 0.85) {
        const dot = (dx / dist) * lookX + (dz / dist) * lookZ;
        if (dot < 0.42) continue;
      }
      bestDist = dist;
      best = animal;
    }
    return best;
  }

  /**
   * Handles instant, non-destructive primary interactions (Trade Shop, Supply Shop, Machines,
   * Chests, Doors/Levers, Hostile Mobs, and Opt-In PvP Players outside Non-PvP Safe Zones).
   * Returns true if handled; returns false for breakable terrain/cables (which require Hold-to-Mine!).
   */
  private tryHandleSafePrimaryInteraction(target: HoverTarget): boolean {
    if (target.kind === 'trade_shop') {
      this.callbacks.onOpenTradeShop?.(target.shopName);
      return true;
    }
    if (target.kind === 'supply_shop') {
      this.callbacks.onOpenSupplyShop?.(target.shopName);
      return true;
    }
    if (target.kind === 'raid_vault') {
      this.callbacks.onOpenRaidVault?.(target.villageId || '', target.shopName);
      return true;
    }
    if (target.kind === 'mob' && target.mobId) {
      const inTown = findTownAt(this.towns, this.playerPos.x, this.playerPos.z);
      if (inTown && inTown.nonPvp) {
        this.emitSafeZoneNotice(`Safe Zone (${inTown.name}): Non-PvP sanctuary — combat is disabled here.`);
        return true;
      }
      this.triggerSwingAnimation(true);
      this.callbacks.onStrikeMob(target.mobId);
      return true;
    }
    if (target.kind === 'player' && target.playerClientId) {
      this.triggerSwingAnimation(true);
      this.callbacks.onStrikePlayer?.(
        target.playerClientId,
        target.playerName || 'Player',
        Boolean(target.playerPvpEnabled)
      );
      return true;
    }

    if (target.kind === 'animal' && target.animalId && target.animalKind) {
      this.triggerSwingAnimation(true);
      this.callbacks.onStrikeAnimal?.(target.animalId, target.animalKind);
      return true;
    }

    const nearbyMob = this.findClosestMobInMeleeCone(3.1);
    if (nearbyMob && target.kind === 'block') {
      const inTown = findTownAt(this.towns, this.playerPos.x, this.playerPos.z);
      if (!inTown || !inTown.nonPvp) {
        this.triggerSwingAnimation(true);
        this.callbacks.onStrikeMob(nearbyMob.id);
        return true;
      }
    }

    const nearbyAnimal = this.findClosestAnimalInMeleeCone(3.1);
    if (nearbyAnimal && target.kind === 'block') {
      this.triggerSwingAnimation(true);
      this.callbacks.onStrikeAnimal?.(nearbyAnimal.id, nearbyAnimal.kind);
      return true;
    }

    if (target.kind === 'machine' && target.machineId) {
      this.callbacks.onClickMachine(target.machineId);
      return true;
    }
    if (target.kind === 'block' && target.blockKind) {
      if (target.blockKind === 'bed' && this.isSneaking() && !this.safeBreakLock) {
        this.triggerSwingAnimation(false);
        this.pulseMiningLaser(target.x, target.y, target.z);
        this.callbacks.onMineBlock(target.x, target.y, target.z, 'bed');
        return true;
      }
      if (target.blockKind === 'chest' && !this.isSneaking()) {
        this.callbacks.onOpenChest?.(target.x, target.y, target.z);
        return true;
      }
      if (DOOR_KINDS.has(target.blockKind) && !this.isSneaking()) {
        this.callbacks.onToggleDoor(target.x, target.y, target.z);
        return true;
      }
      if (
        (target.blockKind === 'crafting_table' ||
          target.blockKind === 'anvil' ||
          target.blockKind === 'enchanting_table') &&
        !this.isSneaking()
      ) {
        if (
          this.callbacks.onSecondaryBlockInteract?.(
            target.x,
            target.y,
            target.z,
            target.blockKind,
            target.placeX,
            target.placeY,
            target.placeZ
          )
        ) {
          return true;
        }
      }
    }
    return false;
  }

  private onPointerUp = (e: PointerEvent) => {
    const wasTouchCanvasMining = this.touchCanvasMining && this.activePointerId === e.pointerId;
    const isTrackedCanvasPointer = this.isPointerLocked || this.activePointerId === e.pointerId;
    if (isTrackedCanvasPointer) {
      this.clearLongPressTimer();
      if (e.button === 0 || e.pointerType === 'touch') {
        this.primaryButtonHeld = false;
        this.startedHoldOnBreakable = false;
        this.touchCanvasMining = false;
        this.touchCanvasMineScreenPos = null;
        if (!this.touchMiningHeld) {
          this.resetHoldMining();
        }
      }
    }
    if (this.isPointerLocked) return;
    if (!this.isDraggingLook) return;
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
    if (this.activePointerId === e.pointerId) {
      try {
        this.renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
      this.activePointerId = null;
    }
    this.isDraggingLook = false;
    if (
      wasTouchCanvasMining ||
      this.dragMoved ||
      this.longPressTriggered ||
      this.holdMineDidComplete ||
      this.inputPaused
    ) {
      return;
    }

    const target = this.raycastFromClient(e.clientX, e.clientY) ?? (e.pointerType === 'touch' ? this.raycastCenter() : null);

    // Touch Quick Tap -> Smart Tap-to-Place or Use (opens shops/machines/chests/doors or places selected hotbar block)
    if (e.pointerType === 'touch') {
      if (target) {
        this.handleSecondaryAction(target, false);
      }
      return;
    }

    if (!target) {
      // Quick mouse click in air strikes nearby hostile mob or nearby PvP player outside Non-PvP safe zones
      const coneMob = this.findClosestMobInMeleeCone(3.6);
      if (coneMob) {
        const inTown = findTownAt(this.towns, this.playerPos.x, this.playerPos.z);
        if (inTown && inTown.nonPvp) {
          this.emitSafeZoneNotice(`Safe Zone (${inTown.name}): Non-PvP sanctuary — combat is disabled here.`);
        } else {
          this.triggerSwingAnimation(true);
          this.callbacks.onStrikeMob(coneMob.id);
        }
        return;
      }
      const coneAnimal = this.findClosestAnimalInMeleeCone(3.6);
      if (coneAnimal) {
        this.triggerSwingAnimation(true);
        this.callbacks.onStrikeAnimal?.(coneAnimal.id, coneAnimal.kind);
        return;
      }
      const conePlayer = this.findClosestRemotePlayerInMeleeCone(3.6);
      if (conePlayer) {
        this.triggerSwingAnimation(true);
        this.callbacks.onStrikePlayer?.(conePlayer.clientId, conePlayer.name, conePlayer.pvpEnabled);
      }
      return;
    }

    if (e.button === 2) {
      this.handleSecondaryAction(target);
    } else if (e.button === 0) {
      // Quick single-click ONLY triggers safe interactions (Shop, Machine, Chest, Door, Mob, PvP Player) — NEVER accidentally breaks blocks!
      this.tryHandleSafePrimaryInteraction(target);
    }
  };

  private handleSecondaryAction(target: HoverTarget, preferPlace = false) {
    if (this.mapType === 'lobby') {
      this.triggerPrimaryInteract();
      return;
    }
    if (target.kind === 'trade_shop') {
      this.callbacks.onOpenTradeShop?.(target.shopName);
      return;
    }
    if (target.kind === 'supply_shop') {
      this.callbacks.onOpenSupplyShop?.(target.shopName);
      return;
    }
    if (target.kind === 'raid_vault') {
      this.callbacks.onOpenRaidVault?.(target.villageId || '', target.shopName);
      return;
    }
    if (target.kind === 'animal' && target.animalId && target.animalKind) {
      this.swingAnim = 1;
      this.callbacks.onInteractAnimal?.(target.animalId, target.animalKind);
      return;
    }
    const isSneaking =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchCrouching;
    if (target.kind === 'machine' && target.machineId && !isSneaking && !preferPlace) {
      this.callbacks.onClickMachine(target.machineId);
      return;
    }
    if (target.kind === 'block' && target.blockKind === 'chest') {
      this.callbacks.onOpenChest?.(target.x, target.y, target.z);
      return;
    }
    if (target.kind === 'block' && target.blockKind && DOOR_KINDS.has(target.blockKind)) {
      this.callbacks.onToggleDoor(target.x, target.y, target.z);
      return;
    }
    if (
      target.kind === 'block' &&
      target.blockKind &&
      this.callbacks.onSecondaryBlockInteract?.(
        target.x,
        target.y,
        target.z,
        target.blockKind,
        target.placeX,
        target.placeY,
        target.placeZ
      )
    ) {
      this.swingAnim = 1;
      return;
    }
    if (target.placeX !== undefined && target.placeY !== undefined && target.placeZ !== undefined) {
      const px = Math.floor(this.playerPos.x);
      const py = Math.floor(this.playerPos.y);
      const pz = Math.floor(this.playerPos.z);
      if (target.placeX === px && target.placeZ === pz) {
        // Allow pillar-jumping out of 1-block holes if player jumped at least 0.55 blocks above target.placeY
        if (target.placeY === py) {
          if (this.playerPos.y < target.placeY + 0.55) {
            return;
          }
          this.playerPos.y = Math.max(this.playerPos.y, target.placeY + 1);
          this.playerVel.y = Math.max(0, this.playerVel.y);
        } else if (target.placeY === py + 1) {
          return;
        }
      }
      this.swingAnim = 1;
      this.callbacks.onPlaceAt(target.placeX, target.placeY, target.placeZ);
    }
  }

  public setInputPaused(paused: boolean) {
    this.inputPaused = paused;
    if (paused) {
      this.clearLongPressTimer();
      this.isDraggingLook = false;
      this.activePointerId = null;
      this.primaryButtonHeld = false;
      this.touchMiningHeld = false;
      this.touchCanvasMining = false;
      this.touchCanvasMineScreenPos = null;
      this.touchMove.x = 0;
      this.touchMove.y = 0;
      this.touchSprinting = false;
      this.touchLookVel.x = 0;
      this.touchLookVel.y = 0;
      this.touchFlyUp = false;
      this.touchFlyDown = false;
      this.resetHoldMining();
      this.keys.clear();
      if (this.isPointerLocked && document.pointerLockElement === this.renderer.domElement) {
        try {
          document.exitPointerLock?.();
        } catch {
          // Ignore exit errors
        }
      }
    }
  }

  public triggerMineCenter() {
    const target = this.raycastCenter();
    if (target?.kind === 'trade_shop') {
      this.callbacks.onOpenTradeShop?.(target.shopName);
      return;
    }
    if (target?.kind === 'supply_shop') {
      this.callbacks.onOpenSupplyShop?.(target.shopName);
      return;
    }
    if (target?.kind === 'raid_vault') {
      this.callbacks.onOpenRaidVault?.(target.villageId || '', target.shopName);
      return;
    }
    if (target?.kind === 'mob' && target.mobId) {
      const inTown = findTownAt(this.towns, this.playerPos.x, this.playerPos.z);
      if (inTown && inTown.nonPvp) {
        this.emitSafeZoneNotice(`Safe Zone (${inTown.name}): Non-PvP sanctuary — combat is disabled here.`);
        return;
      }
      this.triggerSwingAnimation(true);
      this.callbacks.onStrikeMob(target.mobId);
      return;
    }
    if (target?.kind === 'animal' && target.animalId && target.animalKind) {
      this.triggerSwingAnimation(true);
      this.callbacks.onStrikeAnimal?.(target.animalId, target.animalKind);
      return;
    }
    if (target?.kind === 'player' && target.playerClientId) {
      this.triggerSwingAnimation(true);
      this.callbacks.onStrikePlayer?.(
        target.playerClientId,
        target.playerName || 'Player',
        Boolean(target.playerPvpEnabled)
      );
      return;
    }
    const coneMob = this.findClosestMobInMeleeCone(3.7);
    if (coneMob) {
      const inTown = findTownAt(this.towns, this.playerPos.x, this.playerPos.z);
      if (!inTown || !inTown.nonPvp) {
        this.triggerSwingAnimation(true);
        this.callbacks.onStrikeMob(coneMob.id);
        return;
      }
    }
    const coneAnimal = this.findClosestAnimalInMeleeCone(3.7);
    if (coneAnimal) {
      this.triggerSwingAnimation(true);
      this.callbacks.onStrikeAnimal?.(coneAnimal.id, coneAnimal.kind);
      return;
    }

    if (!target) {
      this.triggerSwingAnimation(false);
      return;
    }
    if (target.kind === 'machine' && target.machineId) {
      this.callbacks.onClickMachine(target.machineId);
      return;
    }
    if (this.safeBreakLock) {
      this.emitSafeZoneNotice('Safe Mode ON: Block breaking is locked. Tap Safe Mode on HUD to mine.');
      return;
    }
    if (this.mapType === 'lobby') {
      return;
    }
    if (this.activeDimension === 'overworld' && !isVoidMapType(this.mapType)) {
      const townErr = getTownProtectionError(this.seed, target.x, target.z, 'mine or dismantle', this.mapType);
      if (townErr) {
        this.emitSafeZoneNotice(townErr);
        return;
      }
    }
    if (target.kind === 'cable') {
      this.triggerSwingAnimation(false);
      this.callbacks.onRemoveCable(target.x, target.y, target.z);
    } else if (target.kind === 'block' && target.blockKind) {
      this.triggerSwingAnimation(false);
      this.pulseMiningLaser(target.x, target.y, target.z);
      this.callbacks.onMineBlock(target.x, target.y, target.z, target.blockKind);
    }
  }

  public triggerAttackSwipe(): boolean {
    if (this.mapType === 'lobby') {
      return false;
    }
    const target = this.raycastCenter();
    if (target?.kind === 'animal' && target.animalId && target.animalKind) {
      this.triggerSwingAnimation(true);
      this.callbacks.onStrikeAnimal?.(target.animalId, target.animalKind);
      return true;
    }
    const inTown = findTownAt(this.towns, this.playerPos.x, this.playerPos.z);
    if (inTown && inTown.nonPvp) {
      const coneAnimalInTown = this.findClosestAnimalInMeleeCone(3.9);
      if (coneAnimalInTown) {
        this.triggerSwingAnimation(true);
        this.callbacks.onStrikeAnimal?.(coneAnimalInTown.id, coneAnimalInTown.kind);
        return true;
      }
      this.emitSafeZoneNotice(`Safe Zone (${inTown.name}): Non-PvP sanctuary — combat is disabled here.`);
      return false;
    }
    if (target?.kind === 'mob' && target.mobId) {
      this.triggerSwingAnimation(true);
      this.callbacks.onStrikeMob(target.mobId);
      return true;
    }
    if (target?.kind === 'player' && target.playerClientId) {
      this.triggerSwingAnimation(true);
      this.callbacks.onStrikePlayer?.(
        target.playerClientId,
        target.playerName || 'Player',
        Boolean(target.playerPvpEnabled)
      );
      return true;
    }
    const coneMob = this.findClosestMobInMeleeCone(3.9);
    if (coneMob) {
      this.triggerSwingAnimation(true);
      this.callbacks.onStrikeMob(coneMob.id);
      return true;
    }
    const coneAnimal = this.findClosestAnimalInMeleeCone(3.9);
    if (coneAnimal) {
      this.triggerSwingAnimation(true);
      this.callbacks.onStrikeAnimal?.(coneAnimal.id, coneAnimal.kind);
      return true;
    }
    const conePlayer = this.findClosestRemotePlayerInMeleeCone(3.9);
    if (conePlayer) {
      this.triggerSwingAnimation(true);
      this.callbacks.onStrikePlayer?.(conePlayer.clientId, conePlayer.name, conePlayer.pvpEnabled);
      return true;
    }
    this.triggerSwingAnimation(true);
    return false;
  }

  public applyPlayerKnockback(kx: number, kz: number) {
    if (!Number.isFinite(kx) || !Number.isFinite(kz)) return;
    const r = 0.21;
    const clampedX = Math.max(-1.2, Math.min(1.2, kx));
    const clampedZ = Math.max(-1.2, Math.min(1.2, kz));
    const nextX = this.playerPos.x + clampedX;
    if (
      !this.getLockedClaimAt(nextX, this.playerPos.z) &&
      !this.isFootprintBlockedAt(nextX, this.playerPos.y + 0.2, this.playerPos.z, r) &&
      !this.isFootprintBlockedAt(nextX, this.playerPos.y + 1.1, this.playerPos.z, r)
    ) {
      this.playerPos.x = nextX;
    }
    const nextZ = this.playerPos.z + clampedZ;
    if (
      !this.getLockedClaimAt(this.playerPos.x, nextZ) &&
      !this.isFootprintBlockedAt(this.playerPos.x, this.playerPos.y + 0.2, nextZ, r) &&
      !this.isFootprintBlockedAt(this.playerPos.x, this.playerPos.y + 1.1, nextZ, r)
    ) {
      this.playerPos.z = nextZ;
    }
    if (this.onGround) {
      this.playerVel.y = Math.max(this.playerVel.y, 3.6);
      this.onGround = false;
    }
  }

  public triggerPlaceCenter() {
    if (this.callbacks.onTryFrontierSecondary?.()) return;
    const target = this.raycastCenter();
    if (!target) return;
    this.handleSecondaryAction(target, false);
  }

  public triggerPrimaryInteract() {
    if (this.mapType === 'lobby') {
      if (isNearLobbyTerminal(this.playerPos.x, this.playerPos.z)) {
        this.callbacks.onOpenLobbyTerminal?.();
      }
      return;
    }
    const target = this.raycastCenter();
    if (!target) return;
    if (target.kind === 'trade_shop') {
      this.callbacks.onOpenTradeShop?.(target.shopName);
    } else if (target.kind === 'supply_shop') {
      this.callbacks.onOpenSupplyShop?.(target.shopName);
    } else if (target.kind === 'raid_vault') {
      this.callbacks.onOpenRaidVault?.(target.villageId || '', target.shopName);
    } else if (target.kind === 'animal' && target.animalId && target.animalKind) {
      this.swingAnim = 1;
      this.callbacks.onInteractAnimal?.(target.animalId, target.animalKind);
    } else if (target.kind === 'machine' && target.machineId) {
      this.callbacks.onClickMachine(target.machineId);
    } else if (target.kind === 'block' && target.blockKind === 'chest') {
      this.callbacks.onOpenChest?.(target.x, target.y, target.z);
    } else if (target.kind === 'block' && target.blockKind && DOOR_KINDS.has(target.blockKind)) {
      this.callbacks.onToggleDoor(target.x, target.y, target.z);
    } else if (
      target.kind === 'block' &&
      (target.blockKind === 'bed' ||
        target.blockKind === 'crafting_table' ||
        target.blockKind === 'anvil' ||
        target.blockKind === 'enchanting_table')
    ) {
      this.callbacks.onSecondaryBlockInteract?.(
        target.x,
        target.y,
        target.z,
        target.blockKind,
        target.placeX,
        target.placeY,
        target.placeZ
      );
    }
  }

  public triggerJump() {
    if (this.flyAllowed) {
      const now = performance.now();
      if (now - this.lastTouchJumpMs <= 360) {
        this.lastTouchJumpMs = 0;
        this.toggleFlying();
        return;
      }
      this.lastTouchJumpMs = now;
      if (this.isFlying) {
        this.playerVel.y = 5.4;
        return;
      }
    }
    if (this.playerInWater) {
      this.playerVel.y = 4.6;
      this.onGround = false;
    } else if (this.playerInLava) {
      this.playerVel.y = 3.8;
      this.onGround = false;
    } else if (this.onGround) {
      const mountSpec =
        this.isPlayerMounted && this.mountedKind ? MOUNT_SPECS[this.mountedKind] : null;
      this.playerVel.y = 7.4 * (mountSpec ? mountSpec.jumpMultiplier : 1.0);
      this.onGround = false;
    }
  }

  public setFlyAllowed(allowed: boolean) {
    const effAllowed = this.mapType === 'lobby' ? false : allowed;
    this.flyAllowed = effAllowed;
    if (!effAllowed && this.isFlying) {
      this.isFlying = false;
      this.touchFlyUp = false;
      this.touchFlyDown = false;
      this.callbacks.onFlyingChanged?.(false);
    }
  }

  public toggleFlying(): boolean {
    if (!this.flyAllowed || this.mapType === 'lobby') {
      if (this.isFlying) {
        this.isFlying = false;
        this.touchFlyUp = false;
        this.touchFlyDown = false;
        this.callbacks.onFlyingChanged?.(false);
      }
      return false;
    }
    this.isFlying = !this.isFlying;
    this.touchFlyUp = false;
    this.touchFlyDown = false;
    if (this.isFlying) {
      this.playerVel.y = Math.max(2.6, this.playerVel.y);
      this.onGround = false;
    }
    this.callbacks.onFlyingChanged?.(this.isFlying);
    return this.isFlying;
  }

  public setTouchFlyVertical(dir: -1 | 0 | 1) {
    if (!this.flyAllowed || this.mapType === 'lobby') {
      this.touchFlyUp = false;
      this.touchFlyDown = false;
      return;
    }
    this.touchFlyUp = dir === 1;
    this.touchFlyDown = dir === -1;
    if (dir !== 0 && !this.isFlying) {
      this.isFlying = true;
      this.onGround = false;
      this.callbacks.onFlyingChanged?.(true);
    }
  }

  public isCurrentlyFlying(): boolean {
    return this.isFlying;
  }

  public setFtbFlightConfig(params: {
    hoverEnabled?: boolean;
    boostTier?: 1 | 2 | 3;
    source?: FtbFlightSourceKind;
  }) {
    if (params.hoverEnabled !== undefined) {
      this.ftbHoverEnabled = params.hoverEnabled;
    }
    if (params.boostTier !== undefined) {
      this.ftbFlightBoostTier = params.boostTier;
    }
    if (params.source !== undefined) {
      this.ftbFlightSource = params.source;
    }
  }

  public setTouchMove(x: number, y: number, sprinting = false) {
    this.touchMove.x = x;
    this.touchMove.y = y;
    this.touchSprinting = sprinting;
  }

  public setTouchLookVelocity(vx: number, vy: number) {
    this.touchLookVel.x = Math.max(-1, Math.min(1, vx));
    this.touchLookVel.y = Math.max(-1, Math.min(1, vy));
  }

  public setAutoStepAssist(enabled: boolean) {
    this.autoStepAssistEnabled = enabled;
  }

  public setControlSensitivity(opts: {
    mouseLook?: number;
    touchLook?: number;
    joystick?: number;
  }) {
    if (typeof opts.mouseLook === 'number' && Number.isFinite(opts.mouseLook)) {
      this.mouseLookSensitivity = Math.max(0.25, Math.min(2.5, opts.mouseLook));
    }
    if (typeof opts.touchLook === 'number' && Number.isFinite(opts.touchLook)) {
      this.touchLookSensitivity = Math.max(0.25, Math.min(2.5, opts.touchLook));
    }
    if (typeof opts.joystick === 'number' && Number.isFinite(opts.joystick)) {
      this.joystickSensitivity = Math.max(0.4, Math.min(2.0, opts.joystick));
    }
  }

  public applyTouchLookDelta(dx: number, dy: number) {
    if (this.inputPaused) return;
    const sensX = 0.0075 * this.touchLookSensitivity;
    const sensY = 0.0068 * this.touchLookSensitivity;
    this.yaw -= dx * sensX;
    this.pitch = Math.max(-1.48, Math.min(1.45, this.pitch - dy * sensY));
  }

  public setTouchCrouch(crouching: boolean) {
    this.touchCrouching = crouching;
  }

  public isTouchCrouching(): boolean {
    return this.touchCrouching;
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    this.playerRig.visible = mode === 'third';
    this.fpHandGroup.visible = mode === 'first';
    if (this.fpOffhandGroup) {
      this.fpOffhandGroup.visible = mode === 'first';
    }
  }

  public triggerShieldBlockAnim() {
    this.shieldBlockAnim = 1;
  }

  public setPickaxeTier(tier: PickaxeTier) {
    if (this.pickaxeTier === tier) return;
    this.pickaxeTier = tier;
    this.setPlayerEquipmentVisuals({
      ...this.playerEquipmentVisuals,
      pickaxeTier: tier,
    });
  }

  public setPlayerEquipmentVisuals(config: PlayerEquipmentVisualConfig) {
    const merged: PlayerEquipmentVisualConfig = {
      ...this.playerEquipmentVisuals,
      ...config,
      pickaxeTier: config.pickaxeTier ?? this.pickaxeTier,
    };
    const sig = `${merged.pickaxeTier || 'wood'}|${merged.weaponTier || 'fists'}|${merged.armorTier || 'none'}|${merged.heldItemId || ''}|${merged.equippedWeaponId || ''}|${merged.helmetItemId || ''}|${merged.chestplateItemId || ''}|${merged.leggingsItemId || ''}|${merged.bootsItemId || ''}|${merged.offhandItemId || ''}|${merged.ring1ItemId || ''}|${merged.ring2ItemId || ''}|${merged.backEquipment || 'none'}|${merged.hasAngelRing ? 1 : 0}|${merged.hasDraconicChest ? 1 : 0}|${merged.hasCreativeFlightMatrix ? 1 : 0}`;
    if (sig === this.lastEquipmentSig) return;
    this.lastEquipmentSig = sig;
    this.playerEquipmentVisuals = merged;
    if (merged.pickaxeTier) {
      this.pickaxeTier = merged.pickaxeTier;
    }

    // Rebuild 1st-person FTB hand tool/weapon/held-item rig (with equipped armor sleeve & rings)
    this.camera.remove(this.fpHandGroup);
    disposeObject3D(this.fpHandGroup);
    this.fpHandGroup = buildFirstPersonToolRig(
      this.pickaxeTier,
      merged.heldItemId,
      merged.weaponTier,
      merged.equippedWeaponId,
      merged,
      this.playerAppearance
    );
    this.fpHandGroup.position.set(0.42, -0.34, -0.56);
    this.fpHandGroup.rotation.set(0.08, -0.24, 0.05);
    this.fpHandGroup.visible = this.cameraMode === 'first';
    this.camera.add(this.fpHandGroup);

    // Rebuild 1st-person offhand shield viewmodel when a shield is equipped in Offhand
    if (this.fpOffhandGroup) {
      this.camera.remove(this.fpOffhandGroup);
      disposeObject3D(this.fpOffhandGroup);
      this.fpOffhandGroup = null;
    }
    if (merged.offhandItemId === 'shield') {
      this.fpOffhandGroup = buildFirstPersonOffhandShieldRig(merged, this.playerAppearance);
      this.fpOffhandGroup.position.set(-0.46, -0.34, -0.58);
      this.fpOffhandGroup.rotation.set(0.06, 0.34, -0.06);
      this.fpOffhandGroup.visible = this.cameraMode === 'first';
      this.camera.add(this.fpOffhandGroup);
    }

    // Rebuild 3rd-person FTB armored character & tool/shield/ring/back-weapon rig
    this.scene.remove(this.playerRig);
    disposeObject3D(this.playerRig);
    this.playerRig = buildVoxelCharacterRig(this.playerAppearance, merged);
    this.playerLeftArm = this.playerRig.getObjectByName('leftArm') ?? null;
    this.playerRightArm = this.playerRig.getObjectByName('rightArm') ?? null;
    this.playerRig.visible = this.cameraMode === 'third';
    this.scene.add(this.playerRig);
  }

  public setShowClaimBorders(show: boolean) {
    this.showClaimBorders = show;
    this.claimsGroup.visible = show;
  }

  public setHoldingClaimBeacon(holding: boolean) {
    if (this.holdingClaimBeacon === holding) return;
    this.holdingClaimBeacon = holding;
    if (!holding) {
      clearGroupAndDispose(this.claimPreviewGroup);
      this.lastPreviewOriginKey = '';
    } else {
      this.updateClaimPreview(this.currentHover);
    }
  }

  public setClaimPreviewSize(sizeX: number, sizeZ: number) {
    if (this.claimPreviewSizeX === sizeX && this.claimPreviewSizeZ === sizeZ) return;
    this.claimPreviewSizeX = sizeX;
    this.claimPreviewSizeZ = sizeZ;
    this.lastPreviewOriginKey = '';
    if (this.holdingClaimBeacon) {
      this.updateClaimPreview(this.currentHover);
    }
  }

  public setBonusHarvestPower(bonus: number) {
    this.bonusHarvestPower = bonus;
  }

  public setHungerExhausted(exhausted: boolean) {
    this.hungerExhausted = exhausted;
  }

  public setSafeBreakLock(locked: boolean) {
    this.safeBreakLock = locked;
    if (locked) {
      this.resetHoldMining();
    }
  }

  public setMoveSpeedMultiplier(mult: number) {
    this.moveSpeedMultiplier = Math.max(0.5, Math.min(2.2, mult));
  }

  public getActiveDimension(): DimensionId {
    return this.activeDimension;
  }

  public setDimension(dim: DimensionId, spawnX = 0.5, spawnZ = 2.5) {
    if (this.activeDimension === dim) {
      const sy = getDimensionSurfaceHeight(this.seed, Math.floor(spawnX), Math.floor(spawnZ), dim) + 2;
      this.teleportTo(spawnX, sy, spawnZ);
      return;
    }
    this.activeDimension = dim;
    this.helperAndChaosVfx.setDimension(dim);
    this.clearMobs();
    this.clearRuntimeFluidsAndFire();
    this.clearAllLoadedChunks();
    this.chunkDataCache.clear();
    this.activeChunkKeys = [];
    this.activeChunkSet.clear();
    this.lastChunkEvalX = Number.NaN;
    this.lastChunkEvalZ = Number.NaN;
    this.lastShadowSnapX = Number.NaN;
    this.lastTownSetSig = '';
    this.lastMachinesVisualSig = '';
    this.rebuildDeltasByChunkIndex();

    const sy = getDimensionSurfaceHeight(this.seed, Math.floor(spawnX), Math.floor(spawnZ), dim) + 2;
    this.playerPos.set(spawnX, sy, spawnZ);
    this.playerVel.set(0, 0, 0);

    // Apply dimension atmosphere immediately
    const spec = DIMENSION_SPECS[dim];
    if (dim !== 'overworld') {
      this.targetBgColor.set(spec.skyHex);
      this.targetFogColor.set(spec.fogHex);
      this.targetSunColor.set(spec.sunHex);
      this.targetSunIntensity = dim === 'nether' ? 1.15 : 1.05;
      this.targetHemiIntensity = dim === 'nether' ? 0.65 : 0.72;
      this.targetRainIntensity = 0;
    }

    this.updateActiveChunks(true);
    this.rebuildMachinesAndCables(true);
    this.rebuildClaims();
    this.applyActiveChunkCulling();
    this.rebuildRayTargets();
    this.updateShadowTarget();
  }

  public triggerHurtCameraShake() {
    this.hurtCameraTimer = 0.28;
  }

  public getSpellTargetPoint(maxRange = 18): { x: number; y: number; z: number } {
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
    const origin = this.camera.position.clone();
    const hit = this.raycastCenter();
    if (hit) {
      return { x: hit.x + 0.5, y: hit.y + 0.6, z: hit.z + 0.5 };
    }
    const end = origin.addScaledVector(dir, maxRange);
    return { x: end.x, y: end.y, z: end.z };
  }

  public spawnSpellVfx(
    spellId: SpellId,
    tx: number,
    ty: number,
    tz: number,
    fromPos?: { x: number; y: number; z: number }
  ) {
    const colorMap: Record<SpellId, number> = {
      arcane_bolt: 0x38bdf8,
      chain_lightning: 0xa855f7,
      healing_nova: 0x22c55e,
      tectonic_pulse: 0xf59e0b,
      blink_step: 0x22d3ee,
      flux_overdrive: 0xf43f5e,
    };
    const hex = colorMap[spellId] ?? 0x38bdf8;
    const isNova =
      spellId === 'healing_nova' ||
      spellId === 'tectonic_pulse' ||
      spellId === 'blink_step' ||
      spellId === 'flux_overdrive';

    if (isNova) {
      const ringGeo = new THREE.RingGeometry(0.4, 1.0, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(tx, ty + 0.15, tz);
      this.scene.add(ring);
      this.spellVfxEffects.push({ mesh: ring, age: 0, maxAge: 0.55, kind: 'nova' });
    } else {
      const start = fromPos
        ? new THREE.Vector3(fromPos.x, fromPos.y + 1.35, fromPos.z)
        : new THREE.Vector3(this.playerPos.x, this.playerPos.y + 1.35, this.playerPos.z);
      const target = new THREE.Vector3(tx, ty, tz);
      const points = [start, target];
      const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
      const lineMat = new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.95 });
      const line = new THREE.Line(lineGeo, lineMat);
      line.frustumCulled = false;
      this.scene.add(line);
      this.spellVfxEffects.push({ mesh: line, age: 0, maxAge: 0.28, kind: 'bolt' });

      const burstGeo = new THREE.OctahedronGeometry(0.38, 0);
      const burstMat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.85 });
      const burst = new THREE.Mesh(burstGeo, burstMat);
      burst.position.copy(target);
      this.scene.add(burst);
      this.spellVfxEffects.push({ mesh: burst, age: 0, maxAge: 0.32, kind: 'nova' });
    }
  }

  public damageMobsInRadius(
    cx: number,
    cy: number,
    cz: number,
    radius: number,
    damage: number
  ): Array<{
    mobId: string;
    killed: boolean;
    mobName: string;
    bossId?: BossId;
    mobKind: HostileMob['kind'];
    x: number;
    y: number;
    z: number;
    surfaceY: number;
  }> {
    const results: Array<{
      mobId: string;
      killed: boolean;
      mobName: string;
      bossId?: BossId;
      mobKind: HostileMob['kind'];
      x: number;
      y: number;
      z: number;
      surfaceY: number;
    }> = [];
    for (const mob of this.mobs) {
      if ((mob.deathTimer ?? 0) > 0) continue;
      const dist = Math.hypot(mob.x - cx, mob.y + 0.8 - cy, mob.z - cz);
      if (dist <= radius) {
        const res = this.damageMob(mob.id, damage);
        if (res) {
          results.push({ mobId: mob.id, ...res });
        }
      }
    }
    return results;
  }

  public findRemotePlayersInRadius(
    cx: number,
    cy: number,
    cz: number,
    radius: number
  ): Array<{ clientId: string; name: string; pvpEnabled: boolean }> {
    const hits: Array<{ clientId: string; name: string; pvpEnabled: boolean }> = [];
    for (const entry of this.remoteRigs.values()) {
      const p = entry.group.position;
      if (Math.hypot(p.x - cx, p.y + 0.8 - cy, p.z - cz) <= radius) {
        hits.push({ clientId: entry.clientId, name: entry.name, pvpEnabled: entry.pvpEnabled });
      }
    }
    return hits;
  }

  public blinkForward(distance = 8): boolean {
    const dirX = -Math.sin(this.yaw);
    const dirZ = -Math.cos(this.yaw);
    let bestX = this.playerPos.x;
    let bestY = this.playerPos.y;
    let bestZ = this.playerPos.z;
    for (let step = 1; step <= distance; step++) {
      const tx = this.playerPos.x + dirX * step;
      const tz = this.playerPos.z + dirZ * step;
      if (this.getLockedClaimAt(tx, tz)) break;
      const surf = this.getSurfaceYCached(Math.floor(tx), Math.floor(tz)) + 1;
      const ty = Math.max(this.playerPos.y, surf);
      if (
        !this.isFootprintBlockedAt(tx, ty + 0.2, tz, 0.22) &&
        !this.isFootprintBlockedAt(tx, ty + 1.2, tz, 0.22)
      ) {
        bestX = tx;
        bestY = ty;
        bestZ = tz;
      } else {
        break;
      }
    }
    if (Math.hypot(bestX - this.playerPos.x, bestZ - this.playerPos.z) < 0.8) return false;
    this.playerPos.set(bestX, bestY, bestZ);
    this.playerVel.set(0, 0, 0);
    this.updateActiveChunks(false);
    return true;
  }

  public summonBoss(bossId: BossId): boolean {
    if (this.mapType === 'lobby') return false;
    const spec = WORLD_BOSSES[bossId];
    if (!spec) return false;
    if (this.activeDimension !== spec.dimensionId) return false;
    const already = this.mobs.find((m) => m.isBoss && m.bossId === bossId && (m.deathTimer ?? 0) <= 0);
    if (already) return true;
    const bx = spec.arenaX + 0.5;
    const bz = spec.arenaZ + 0.5;
    const by = getDimensionSurfaceHeight(this.seed, spec.arenaX, spec.arenaZ, spec.dimensionId) + 1;
    this.spawnWorldBoss(bossId, bx, by, bz);
    return true;
  }

  private updateClaimPreview(hit: HoverTarget | null) {
    if (!this.holdingClaimBeacon) {
      if (this.claimPreviewGroup.children.length > 0) {
        clearGroupAndDispose(this.claimPreviewGroup);
        this.lastPreviewOriginKey = '';
      }
      return;
    }
    const cx = hit?.placeX ?? Math.floor(this.playerPos.x);
    const cz = hit?.placeZ ?? Math.floor(this.playerPos.z);
    const { minX, minZ } = computeClaimOrigin12x12(
      cx,
      cz,
      this.claimPreviewSizeX,
      this.claimPreviewSizeZ
    );
    const valid =
      validateNewClaimOutsideSafeZones(
        this.claims,
        this.localUid,
        minX,
        minZ,
        this.seed,
        this.claimPreviewSizeX,
        this.claimPreviewSizeZ,
        this.mapType
      ) === null;
    const key = `${minX},${minZ},${this.claimPreviewSizeX},${this.claimPreviewSizeZ},${valid ? 1 : 0}`;
    if (key === this.lastPreviewOriginKey) return;
    this.lastPreviewOriginKey = key;
    clearGroupAndDispose(this.claimPreviewGroup);
    this.claimPreviewGroup.add(
      buildClaimPreview12x12(
        minX,
        minZ,
        valid,
        (x, z) =>
          this.mapType === 'skyblock' || this.mapType === 'oneblock'
            ? 0
            : this.getSurfaceYCached(x, z),
        this.claimPreviewSizeX,
        this.claimPreviewSizeZ
      )
    );
  }

  public setLocalIdentity(uid: string, displayName: string) {
    if (this.localUid === uid && this.localDisplayName === displayName) return;
    this.localUid = uid;
    this.localDisplayName = displayName;
    if (this.activeChunkKeys.length > 0) {
      this.rebuildClaims();
    }
  }

  public getPlayerPosition(): { x: number; y: number; z: number; yaw: number } {
    return {
      x: this.playerPos.x,
      y: this.playerPos.y,
      z: this.playerPos.z,
      yaw: this.yaw,
    };
  }

  public teleportTo(x: number, y: number, z: number) {
    this.playerPos.set(x, y, z);
    this.playerVel.set(0, 0, 0);
    this.playerOnFireTimer = 0;
    this.playerInLava = false;
    this.playerHeadInLava = false;
    this.playerInWater = false;
    this.playerHeadInWater = false;
    this.playerOxygen = 100;
    this.playerDrownCooldown = 0;
    this.playerLavaDamageCooldown = 0;
    this.playerFireDamageCooldown = 0;
    this.lastHazardSig = '';
    this.callbacks.onPlayerHazardChanged?.({
      inWater: false,
      headInWater: false,
      inLava: false,
      headInLava: false,
      onFire: false,
      oxygen: 100,
    });
    this.lastChunkEvalX = Number.NaN;
    this.lastShadowSnapX = Number.NaN;
    this.updateActiveChunks(true);
    this.updateShadowTarget();
  }

  public setPersonalSpawnMarker(spawn: PersonalSpawnPoint | null) {
    clearGroupAndDispose(this.personalSpawnGroup);
    if (!spawn) return;
    const marker = buildPersonalSpawnMarker(spawn.x, spawn.y, spawn.z);
    const ck = chunkKey(worldToChunk(spawn.x), worldToChunk(spawn.z));
    marker.userData.chunkKey = ck;
    marker.visible = this.activeChunkSet.size === 0 || this.activeChunkSet.has(ck);
    this.personalSpawnGroup.add(marker);
  }

  public updateAppearance(appearance: CharacterAppearance) {
    this.playerAppearance = appearance;
    this.scene.remove(this.playerRig);
    disposeObject3D(this.playerRig);
    this.playerRig = buildVoxelCharacterRig(appearance, this.playerEquipmentVisuals);
    this.playerLeftArm = this.playerRig.getObjectByName('leftArm') ?? null;
    this.playerRightArm = this.playerRig.getObjectByName('rightArm') ?? null;
    this.playerRig.visible = this.cameraMode === 'third';
    this.scene.add(this.playerRig);

    // Also update 1st-person hand sleeve/skin appearance immediately
    this.lastEquipmentSig = '';
    this.setPlayerEquipmentVisuals(this.playerEquipmentVisuals);
  }

  public updateThreatProfile(profile: WorldThreatProfile) {
    this.threatProfile = profile;
  }

  public updateDayNight(state: DayNightState) {
    this.isNight = state.isNight;
    this.isBloodMoon = Boolean(state.isBloodMoon) && !this.threatProfile.isGracePeriod;
    this.weatherKind = state.weather.kind;
    if (this.activeDimension !== 'overworld') {
      const spec = DIMENSION_SPECS[this.activeDimension];
      this.targetBgColor.set(spec.skyHex);
      this.targetFogColor.set(spec.fogHex);
      this.targetSunColor.set(spec.sunHex);
      this.targetSunIntensity = this.activeDimension === 'nether' ? 1.15 : 1.05;
      this.targetHemiIntensity = this.activeDimension === 'nether' ? 0.65 : 0.74;
      this.weatherFogNearFactor = 0.85;
      this.weatherFogFarFactor = 0.9;
      this.targetRainIntensity = 0;
      return;
    }
    this.targetBgColor.set(state.skyHex);
    this.targetFogColor.set(state.fogHex);
    this.targetSunColor.set(state.sunHex);
    this.targetSunIntensity = state.sunIntensity;
    this.targetHemiIntensity = state.ambientIntensity;
    this.weatherFogNearFactor = state.weather.fogNearFactor;
    this.weatherFogFarFactor = state.weather.fogFarFactor;
    this.targetRainIntensity = state.weather.rainIntensity;
    const angle = state.sunElevation * Math.PI * 0.48;
    this.sunOffset.set(Math.cos(angle) * 26, Math.max(12, Math.sin(angle) * 40), 18);
    this.lastShadowSnapX = Number.NaN;
    this.updateShadowTarget();
  }

  public loadWorld(params: {
    seed: number;
    mode: WorldMode;
    mapType?: WorldMapType;
    deltas: Record<string, WorldVoxelDelta>;
    machines: PlacedMachine[];
    cables: string[];
    claims: LandClaim12x12[];
    grid: PowerGridSnapshot;
    spawnX?: number;
    spawnY?: number;
    spawnZ?: number;
    resetPlayerPos?: boolean;
  }) {
    this.seed = params.seed;
    this.worldMode = params.mode;
    this.mapType = params.mapType ?? 'standard';
    if (this.mapType === 'lobby') {
      this.activeDimension = 'overworld';
    }
    this.deltas = params.deltas;
    this.prevDeltasSnapshot = params.deltas;
    this.machines = params.machines;
    this.cables = params.cables;
    this.claims = params.claims;
    this.grid = params.grid;
    this.lastMachinesVisualSig = '';

    // Mount or unmount 3D FTB Ultimate Portal Lobby Sanctuary props
    if (this.lobbySanctuary) {
      this.scene.remove(this.lobbySanctuary.group);
      this.lobbySanctuary.dispose();
      this.lobbySanctuary = null;
    }
    this.lastLobbyNearPortal = null;
    this.lastLobbyNearTerminal = false;
    if (this.mapType === 'lobby') {
      this.flyAllowed = false;
      this.isFlying = false;
      this.touchFlyUp = false;
      this.touchFlyDown = false;
      this.callbacks.onFlyingChanged?.(false);
      this.clearMobs();
      this.clearPassiveAnimals();
      this.lobbySanctuary = buildLobbySanctuaryProps();
      this.scene.add(this.lobbySanctuary.group);
      this.lobbySpawnGraceUntilMs = performance.now() + 1400;
      this.lobbyPortalCooldownUntilMs = performance.now() + 1400;
      this.callbacks.onLobbyPortalProximity?.(null, false);
    } else {
      this.callbacks.onLobbyPortalProximity?.(null, false);
    }

    this.clearAllLoadedChunks();
    this.clearRuntimeFluidsAndFire();
    this.chunkDataCache.clear();
    this.activeChunkKeys = [];
    this.activeChunkSet.clear();
    this.lastChunkEvalX = Number.NaN;
    this.lastChunkEvalZ = Number.NaN;
    this.lastShadowSnapX = Number.NaN;

    this.rebuildDeltasByChunkIndex();
    this.lastTownSetSig = '';

    if (params.resetPlayerPos) {
      const sx =
        params.spawnX ?? (this.mapType === 'lobby' ? LOBBY_SPAWN.x : 0.5);
      const sz =
        params.spawnZ ??
        (this.mapType === 'lobby'
          ? LOBBY_SPAWN.z
          : this.mapType === 'skyblock' || this.mapType === 'oneblock'
            ? 0.5
            : 2.5);
      const sy =
        params.spawnY ??
        (this.mapType === 'lobby'
          ? LOBBY_SPAWN.y
          : this.mapType === 'oneblock'
            ? 2.2
            : this.mapType === 'skyblock'
              ? 1.5
              : this.getSurfaceYCached(Math.floor(sx), Math.floor(sz)) + 2);
      this.playerPos.set(sx, sy, sz);
      this.playerVel.set(0, 0, 0);
      this.yaw = 0; // Face North toward the 3 Portal Arches (Lobby) or Spawn Town!
      this.pitch = this.mapType === 'lobby' ? -0.06 : -0.22;
      this.lastSentPos.x = Number.NaN;
      this.clearMobs();
      this.clearPassiveAnimals();
      // Force hired workers to re-anchor cleanly near the newly loaded world spawn
      for (const entry of this.workerEntries.values()) {
        entry.x = sx + 999;
        entry.retargetCooldown = 0;
      }
    }

    // Build ONLY the closest 12x12 chunks around spawn immediately (also builds nearby towns once!)
    this.updateActiveChunks(true);
    this.rebuildMachinesAndCables(true);
    this.rebuildClaims();
    this.applyActiveChunkCulling();
    this.rebuildRayTargets();
    this.updateShadowTarget();
  }

  public syncWorldState(params: {
    mode: WorldMode;
    mapType?: WorldMapType;
    deltas: Record<string, WorldVoxelDelta>;
    machines: PlacedMachine[];
    cables: string[];
    claims: LandClaim12x12[];
    grid: PowerGridSnapshot;
    terrainDirty: boolean;
    machinesDirty: boolean;
    claimsDirty: boolean;
  }) {
    this.worldMode = params.mode;
    if (params.mapType) {
      this.mapType = params.mapType;
    }
    this.deltas = params.deltas;
    this.machines = params.machines;
    this.cables = params.cables;
    this.claims = params.claims;
    this.grid = params.grid;

    if (this.worldMode === 'peaceful' && this.mobs.length > 0) {
      this.clearMobs();
    }
    let rayTargetsChanged = false;
    if (params.terrainDirty) {
      this.applyIncrementalDeltaChanges();
    }
    if (params.machinesDirty) {
      if (this.rebuildMachinesAndCables(false)) {
        this.applyActiveChunkCulling();
        rayTargetsChanged = true;
      }
    }
    if (params.claimsDirty) {
      this.rebuildClaims();
      this.applyActiveChunkCulling();
    }
    if (rayTargetsChanged) {
      this.rebuildRayTargets();
    }
  }

  public syncRemotePlayers(players: RemotePlayer[], localUid: string) {
    const activeIds = new Set<string>();
    for (const p of players) {
      if (!p || p.uid === localUid) continue;
      activeIds.add(p.clientId);
      const app: CharacterAppearance = {
        skinColor: p.appearance?.skinColor || '#f2c29b',
        shirtColor: p.appearance?.shirtColor || '#22d3ee',
        pantsColor: p.appearance?.pantsColor || '#334155',
        hairColor: p.appearance?.hairColor || '#3b2416',
        accentColor: p.appearance?.accentColor || '#f59e0b',
      };
      const pvpOn = Boolean(p.pvpEnabled);
      const appKey = `${p.name}|${app.skinColor}|${app.shirtColor}|${app.pantsColor}|${app.hairColor}|${app.accentColor}|${pvpOn ? 1 : 0}`;
      const existing = this.remoteRigs.get(p.clientId);
      if (existing && existing.appearanceKey === appKey) {
        existing.targetPos.set(p.x, p.y, p.z);
        existing.targetYaw = p.yaw;
        existing.pvpEnabled = pvpOn;
        existing.group.userData.remotePvpEnabled = pvpOn;
      } else {
        if (existing) {
          this.remotePlayersGroup.remove(existing.group);
          disposeObject3D(existing.group);
        }
        const rig = buildVoxelCharacterRig(app);
        const nameplate = buildPlayerNameplateSprite(p.name, app.shirtColor, pvpOn);
        rig.add(nameplate);
        rig.position.set(p.x, p.y, p.z);
        rig.rotation.y = p.yaw;
        rig.userData.remoteClientId = p.clientId;
        rig.userData.remotePlayerName = p.name;
        rig.userData.remotePvpEnabled = pvpOn;
        this.remotePlayersGroup.add(rig);
        this.remoteRigs.set(p.clientId, {
          clientId: p.clientId,
          name: p.name,
          pvpEnabled: pvpOn,
          group: rig,
          targetPos: new THREE.Vector3(p.x, p.y, p.z),
          targetYaw: p.yaw,
          appearanceKey: appKey,
        });
      }
    }
    for (const [id, entry] of this.remoteRigs.entries()) {
      if (!activeIds.has(id)) {
        this.remotePlayersGroup.remove(entry.group);
        disposeObject3D(entry.group);
        this.remoteRigs.delete(id);
        const beam = this.remoteLaserLines.get(id);
        if (beam) {
          beam.line.geometry.dispose();
          (beam.line.material as THREE.Material).dispose();
          this.scene.remove(beam.line);
          this.remoteLaserLines.delete(id);
        }
      }
    }
  }

  private refreshWorkerNameplate(entry: HiredWorkerEntity, statusText: string, isForaging: boolean) {
    const nextKey = `${entry.name}|${entry.task}|${entry.active ? 1 : 0}|${entry.starving ? 1 : 0}|${isForaging ? 1 : 0}|${statusText}`;
    if (entry.labelKey === nextKey && !entry.nameplateDirty) return;
    entry.labelKey = nextKey;
    entry.statusLabel = statusText;
    entry.nameplatePendingStatus = statusText;
    entry.nameplatePendingForaging = isForaging;
    if (!entry.rig.nameplate.visible) {
      entry.nameplateDirty = true;
      return;
    }
    entry.nameplateDirty = false;
    updateWorkerNameplateSprite(
      entry.rig.nameplate,
      entry.name,
      entry.task,
      entry.active,
      entry.starving,
      statusText,
      isForaging
    );
  }

  private emitWorkerStatus(entry: HiredWorkerEntity, status: WorkerExpeditionStatus) {
    if (entry.reportedStatus === status) return;
    entry.reportedStatus = status;
    this.callbacks.onWorkerStatusChanged?.(entry.id, status);
  }

  public syncHiredWorkers(_workers: HiredWorker[]) {
    if (this.workerEntries.size > 0) {
      for (const [id, entry] of this.workerEntries.entries()) {
        this.workersGroup.remove(entry.rig.root);
        disposeObject3D(entry.rig.root);
        this.workerEntries.delete(id);
      }
    }
    this.workersGroup.visible = false;
    return;
  }

  private _legacySyncHiredWorkersUnused(workers: HiredWorker[]) {
    const activeIds = new Set<string>();
    const now = Date.now();
    // Compute default primary-claim base anchor ONCE instead of repeating full machine scans per worker
    const sharedDefaultBase = workers.length > 0 ? this.getWorkerBaseDropOff(0, undefined) : null;

    for (let i = 0; i < workers.length; i++) {
      const w = workers[i];
      if (!w) continue;
      activeIds.add(w.id);
      const foragingUntilMs = w.foragingUntilMs && w.foragingUntilMs > now ? w.foragingUntilMs : 0;
      const isForaging = foragingUntilMs > now;
      const isStarving = !isForaging && (Boolean(w.starving) || (w.hunger ?? 100) <= 0);
      const baseAnchor = w.assignedMachineId
        ? this.getWorkerBaseDropOff(i, w.assignedMachineId)
        : sharedDefaultBase ?? this.getWorkerBaseDropOff(i, undefined);
      const existing = this.workerEntries.get(w.id);

      if (existing) {
        const assignmentChanged =
          existing.assignedMachineId !== w.assignedMachineId ||
          existing.assignedClaimId !== w.assignedClaimId;
        existing.slotIndex = i;
        existing.active = w.active;
        existing.starving = isStarving;
        existing.foragingUntilMs = foragingUntilMs;
        existing.name = w.name;
        existing.assignedMachineId = w.assignedMachineId;
        existing.assignedClaimId = w.assignedClaimId;
        existing.baseX = baseAnchor.x;
        existing.baseY = baseAnchor.y;
        existing.baseZ = baseAnchor.z;
        if (assignmentChanged) {
          existing.retargetCooldown = 0;
          const distToNewBase = Math.hypot(existing.x - baseAnchor.x, existing.z - baseAnchor.z);
          if (distToNewBase > 36) {
            const relocated = this.findOutsideClaimPerimeterSpot(
              baseAnchor.x,
              baseAnchor.y,
              baseAnchor.z,
              i
            );
            existing.x = relocated.x;
            existing.y = relocated.y;
            existing.z = relocated.z;
            existing.cachedGroundY = relocated.y;
            existing.lastCellX = Math.floor(relocated.x);
            existing.lastCellZ = Math.floor(relocated.z);
            existing.inClaimCached = this.isPointInsideAnyClaim(relocated.x, relocated.z);
            existing.rig.root.position.set(existing.x, existing.y, existing.z);
            existing.aiState = isForaging ? 'foraging' : 'idle';
            existing.stateTimer = 0.25;
          }
        }

        if (existing.task !== w.task) {
          // Task changed: rebuild worker rig in place so uniform & held 3D tool switch immediately
          existing.task = w.task;
          existing.carryingHaul = false;
          existing.carryingCropKind = undefined;
          existing.pendingFarmAction = null;
          this.workersGroup.remove(existing.rig.root);
          disposeObject3D(existing.rig.root);
          const nextRig = buildHiredWorkerRig(w);
          nextRig.root.position.set(existing.x, existing.y, existing.z);
          nextRig.root.rotation.y = existing.yaw;
          this.workersGroup.add(nextRig.root);
          existing.rig = nextRig;
          existing.labelKey = '';
          existing.nameplateDirty = true;
          existing.aiState = isForaging ? 'foraging' : 'idle';
          existing.retargetCooldown = 0;
          existing.stateTimer = 0.2;
        }
        if (isForaging && existing.aiState !== 'foraging') {
          existing.carryingHaul = false;
          existing.carryingCropKind = undefined;
          existing.pendingFarmAction = null;
          existing.rig.carryBundle.visible = false;
          existing.aiState = 'foraging';
          existing.stateTimer = 0.2;
          existing.retargetCooldown = 0;
        } else if (!isForaging && existing.aiState === 'foraging') {
          existing.aiState = 'idle';
          existing.stateTimer = 0.2;
          existing.retargetCooldown = 0;
        }
      } else {
        // Always spawn new workers OUTSIDE claimed zones
        const spawn = this.findOutsideClaimPerimeterSpot(
          baseAnchor.x,
          baseAnchor.y,
          baseAnchor.z,
          i
        );
        const rig = buildHiredWorkerRig(w);
        rig.root.position.set(spawn.x, spawn.y, spawn.z);
        const initialYaw = Math.atan2(spawn.x - baseAnchor.x, spawn.z - baseAnchor.z);
        rig.root.rotation.y = initialYaw;
        this.workersGroup.add(rig.root);
        this.workerEntries.set(w.id, {
          id: w.id,
          name: w.name,
          task: w.task,
          active: w.active,
          starving: isStarving,
          foragingUntilMs,
          labelKey: '',
          statusLabel: '',
          reportedStatus: isForaging ? 'foraging' : w.active ? 'outbound' : 'paused',
          rig,
          x: spawn.x,
          y: spawn.y,
          z: spawn.z,
          yaw: initialYaw,
          baseX: baseAnchor.x,
          baseY: baseAnchor.y,
          baseZ: baseAnchor.z,
          aiState: isForaging ? 'foraging' : 'idle',
          carryingHaul: false,
          carryingCropKind: undefined,
          pendingFarmAction: null,
          targetX: spawn.x,
          targetY: spawn.y,
          targetZ: spawn.z,
          workLookX: spawn.x + Math.sin(initialYaw),
          workLookZ: spawn.z + Math.cos(initialYaw),
          stateTimer: 0.2 + (i % 5) * 0.2,
          walkPhase: i * 1.1,
          workPhase: i * 0.9,
          particleTimer: 0.4,
          retargetCooldown: 0,
          stuckSeconds: 0,
          slotIndex: i,
          assignedMachineId: w.assignedMachineId,
          assignedClaimId: w.assignedClaimId,
          cachedSteerYaw: initialYaw,
          steerCheckTimer: 0,
          cachedGroundY: spawn.y,
          lastCellX: Math.floor(spawn.x),
          lastCellZ: Math.floor(spawn.z),
          inClaimCached: this.isPointInsideAnyClaim(spawn.x, spawn.z),
          claimCheckTimer: 0,
          animTimer: 0,
          exitingClaim: false,
          nameplateDirty: false,
          nameplatePendingStatus: '',
          nameplatePendingForaging: isForaging,
        });
      }
    }

    for (const [id, entry] of this.workerEntries.entries()) {
      if (!activeIds.has(id)) {
        this.workersGroup.remove(entry.rig.root);
        disposeObject3D(entry.rig.root);
        this.workerEntries.delete(id);
      }
    }
  }

  public syncHiredGuards(guards: HiredGuard[]) {
    const activeIds = new Set<string>();
    const sharedDefaultBase = guards.length > 0 ? this.getWorkerBaseDropOff(0, undefined) : null;

    for (let i = 0; i < guards.length; i++) {
      const g = guards[i];
      if (!g) continue;
      activeIds.add(g.id);
      const baseAnchor = g.assignedMachineId
        ? this.getWorkerBaseDropOff(i, g.assignedMachineId)
        : sharedDefaultBase ?? this.getWorkerBaseDropOff(i, undefined);
      const existing = this.guardEntries.get(g.id);
      if (existing) {
        existing.name = g.name;
        existing.active = g.active;
        existing.stance = g.stance;
        existing.hp = g.hp;
        existing.maxHp = g.maxHp;
        existing.attackDamage = g.attackDamage;
        existing.kills = g.kills ?? g.mobsSlain ?? g.totalKills ?? 0;
        existing.slotIndex = i;
        existing.assignedMachineId = g.assignedMachineId;
        existing.assignedClaimId = g.assignedClaimId;
        existing.baseX = baseAnchor.x;
        existing.baseY = baseAnchor.y;
        existing.baseZ = baseAnchor.z;
      } else {
        const angle = (i * Math.PI * 0.5) % (Math.PI * 2);
        const outsideSpawn = this.findOutsideClaimPerimeterSpot(
          baseAnchor.x,
          baseAnchor.y,
          baseAnchor.z,
          i,
          3
        );
        const sx = outsideSpawn.x;
        const sz = outsideSpawn.z;
        const sy = outsideSpawn.y;
        const rig = buildHiredGuardRig(g);
        rig.root.position.set(sx, sy, sz);
        this.guardsGroup.add(rig.root);
        this.guardEntries.set(g.id, {
          id: g.id,
          name: g.name,
          tier: g.tier,
          active: g.active,
          stance: g.stance,
          hp: g.hp,
          maxHp: g.maxHp,
          attackDamage: g.attackDamage,
          kills: g.kills ?? g.mobsSlain ?? g.totalKills ?? 0,
          rig,
          x: sx,
          y: sy,
          z: sz,
          yaw: angle,
          baseX: baseAnchor.x,
          baseY: baseAnchor.y,
          baseZ: baseAnchor.z,
          targetX: sx,
          targetZ: sz,
          patrolAngle: angle,
          attackCooldown: 0,
          attackAnim: 0,
          walkPhase: i * 1.2,
          labelSig: '',
          slotIndex: i,
          assignedMachineId: g.assignedMachineId,
          assignedClaimId: g.assignedClaimId,
          carryingLoot: false,
          pendingLoots: [],
          depositTimer: 0,
          forageLootTimer: 16 + (i % 4) * 3,
          lastAttackerMobId: null,
          underAttackTimer: 0,
          hurtTimer: 0,
        });
      }
    }

    for (const [id, entry] of this.guardEntries.entries()) {
      if (!activeIds.has(id)) {
        this.guardsGroup.remove(entry.rig.root);
        disposeObject3D(entry.rig.root);
        this.guardEntries.delete(id);
      }
    }
  }

  private updateHiredGuards(dt: number) {
    if (this.guardEntries.size === 0) return;
    const inOverworld = this.activeDimension === 'overworld' && this.mapType !== 'lobby';
    this.guardsGroup.visible = inOverworld;
    if (!inOverworld) return;

    const primaryClaim = this.getLocalPrimaryClaim();

    const getOutsideClaimPatrolPoint = (
      claim: LandClaim12x12 | null,
      fallbackX: number,
      fallbackZ: number,
      angle: number,
      margin = 3.5
    ): { x: number; z: number } => {
      if (this.mapType === 'skyblock' || this.mapType === 'oneblock' || !claim) {
        const r = this.mapType === 'skyblock' || this.mapType === 'oneblock' ? 4.5 : 11.5;
        return {
          x: fallbackX + Math.cos(angle) * r,
          z: fallbackZ + Math.sin(angle) * r,
        };
      }
      const box = computeBoundingBoxFromChunks(getClaimedChunksForClaim(claim));
      const minX = box.minX - margin;
      const maxX = box.minX + box.sizeX + margin;
      const minZ = box.minZ - margin;
      const maxZ = box.minZ + box.sizeZ + margin;
      const width = Math.max(4, maxX - minX);
      const depth = Math.max(4, maxZ - minZ);
      const perim = 2 * (width + depth);
      const u = ((angle / (Math.PI * 2)) % 1 + 1) % 1;
      const d = u * perim;
      if (d < width) return { x: minX + d, z: minZ };
      if (d < width + depth) return { x: maxX, z: minZ + (d - width) };
      if (d < 2 * width + depth) return { x: maxX - (d - width - depth), z: maxZ };
      return { x: minX, z: maxZ - (d - 2 * width - depth) };
    };

    const moveOutsideClaimToward = (
      entry: HiredGuardEntity,
      goalX: number,
      goalZ: number,
      speed: number,
      stepDt: number
    ): number => {
      const dx = goalX - entry.x;
      const dz = goalZ - entry.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 0.05) return 0;
      const step = Math.min(dist, speed * stepDt);
      const nx = entry.x + (dx / dist) * step;
      const nz = entry.z + (dz / dist) * step;
      entry.yaw = Math.atan2(dx, dz);

      if (
        this.mapType === 'skyblock' ||
        this.mapType === 'oneblock' ||
        !this.isPointInsideAnyClaim(nx, nz)
      ) {
        entry.x = nx;
        entry.z = nz;
        return speed;
      }
      // Slide along X or Z edge so the guard never cuts through a claim while guarding outside
      if (!this.isPointInsideAnyClaim(nx, entry.z) && Math.abs(nx - entry.x) > 0.01) {
        entry.x = nx;
        return speed * 0.85;
      }
      if (!this.isPointInsideAnyClaim(entry.x, nz) && Math.abs(nz - entry.z) > 0.01) {
        entry.z = nz;
        return speed * 0.85;
      }
      return 0;
    };

    for (const entry of this.guardEntries.values()) {
      entry.rig.root.visible = entry.active;
      if (!entry.active) {
        entry.rig.carryBundle.visible = false;
        continue;
      }

      const dropOff = this.getWorkerBaseDropOff(entry.slotIndex, entry.assignedMachineId);
      entry.baseX = dropOff.x;
      entry.baseY = dropOff.y;
      entry.baseZ = dropOff.z;

      const guardClaim =
        (entry.assignedClaimId
          ? this.claims.find((c) => c.id === entry.assignedClaimId) || null
          : null) ||
        findClaimAt(this.claims, entry.baseX, entry.baseZ) ||
        primaryClaim;
      const claimDims = guardClaim ? getClaimDimensions(guardClaim) : null;
      const maxTetherDist = claimDims
        ? Math.max(56, Math.max(claimDims.sizeX, claimDims.sizeZ) + 30)
        : 48;
      const standbyPost = this.findOutsideClaimPerimeterSpot(
        entry.baseX,
        entry.baseY,
        entry.baseZ,
        entry.slotIndex,
        3.2
      );

      // Tether guard back onto outside-claim perimeter if they fell into Skyblock void or strayed too far
      if (
        !Number.isFinite(entry.x) ||
        !Number.isFinite(entry.y) ||
        !Number.isFinite(entry.z) ||
        entry.y < WORLD_MIN_Y + 2 ||
        Math.hypot(entry.x - entry.baseX, entry.z - entry.baseZ) > maxTetherDist
      ) {
        entry.x = standbyPost.x;
        entry.y = standbyPost.y;
        entry.z = standbyPost.z;
      }

      if (entry.attackCooldown > 0) entry.attackCooldown = Math.max(0, entry.attackCooldown - dt);
      if (entry.attackAnim > 0) entry.attackAnim = Math.max(0, entry.attackAnim - dt * 2.8);
      if (entry.underAttackTimer > 0) {
        entry.underAttackTimer = Math.max(0, entry.underAttackTimer - dt);
        if (entry.underAttackTimer <= 0) entry.lastAttackerMobId = null;
      }
      if (entry.hurtTimer > 0) entry.hurtTimer = Math.max(0, entry.hurtTimer - dt);

      let moveSpeed = 0;
      let statusText = 'STANDBY · DAYTIME';
      const queuedLootCount = entry.pendingLoots.length;
      const shouldDropOffNow = !this.isNight && queuedLootCount > 0;

      // 0. SELF-DEFENSE OVERRIDE (DAY OR NIGHT): Always fight back if attacked or threatened at close range!
      let selfDefenseThreat: HostileMob | null = null;
      if (entry.lastAttackerMobId && entry.underAttackTimer > 0) {
        const attacker = this.mobs.find(
          (m) => m.id === entry.lastAttackerMobId && (m.deathTimer ?? 0) <= 0
        );
        if (attacker && Math.hypot(attacker.x - entry.x, attacker.z - entry.z) <= 18) {
          selfDefenseThreat = attacker;
        } else {
          entry.lastAttackerMobId = null;
          entry.underAttackTimer = 0;
        }
      }
      if (!selfDefenseThreat) {
        let closestThreatDist = 6.5;
        for (let i = 0; i < this.mobs.length; i++) {
          const m = this.mobs[i];
          if ((m.deathTimer ?? 0) > 0) continue;
          const d = Math.hypot(m.x - entry.x, m.z - entry.z);
          if (d <= closestThreatDist) {
            closestThreatDist = d;
            selfDefenseThreat = m;
          }
        }
      }

      if (selfDefenseThreat) {
        // Immediately drop visual carry pose (loot stays safely queued) and defend against the attacker!
        entry.carryingLoot = false;
        entry.rig.carryBundle.visible = false;
        statusText = `DEFENDING vs ${selfDefenseThreat.name.toUpperCase()}`;
        entry.targetX = selfDefenseThreat.x;
        entry.targetZ = selfDefenseThreat.z;
        const dx = selfDefenseThreat.x - entry.x;
        const dz = selfDefenseThreat.z - entry.z;
        const dist = Math.hypot(dx, dz);
        entry.yaw = Math.atan2(dx, dz);

        if (dist > 1.85) {
          const defendSpeed =
            entry.tier === 'draconic_warden' ? 4.9 : entry.tier === 'diamond_sentinel' ? 4.3 : 3.8;
          if (this.isPointInsideAnyClaim(entry.x, entry.z)) {
            moveSpeed = defendSpeed;
            entry.x += (dx / Math.max(0.01, dist)) * Math.min(dist, defendSpeed * dt);
            entry.z += (dz / Math.max(0.01, dist)) * Math.min(dist, defendSpeed * dt);
          } else {
            moveSpeed = moveOutsideClaimToward(
              entry,
              selfDefenseThreat.x,
              selfDefenseThreat.z,
              defendSpeed,
              dt
            );
          }
        } else if (entry.attackCooldown <= 0) {
          entry.attackCooldown = entry.tier === 'draconic_warden' ? 0.78 : 0.92;
          entry.attackAnim = 1.0;
          const res = this.damageMob(selfDefenseThreat.id, entry.attackDamage);
          if (res?.killed) {
            if (entry.lastAttackerMobId === selfDefenseThreat.id) {
              entry.lastAttackerMobId = null;
              entry.underAttackTimer = 0;
            }
            if (!selfDefenseThreat.isBoss) {
              entry.kills += 1;
              if (entry.pendingLoots.length < 60) {
                entry.pendingLoots.push({
                  mobKind: selfDefenseThreat.kind as RegularHostileMobKind,
                  mobName: res.mobName,
                  wasBloodMoon: this.isBloodMoon,
                });
              }
            }
          }
        }
      } else if (shouldDropOffNow) {
        // 1. DAYTIME LOOT DROP-OFF: Haul & deposit accumulated overnight loot to the claim drop-off
        entry.carryingLoot = true;
        entry.rig.carryBundle.visible = true;
        if (entry.depositTimer <= 0) {
          entry.depositTimer = 0.85;
        }
        const dx = entry.baseX - entry.x;
        const dz = entry.baseZ - entry.z;
        const dist = Math.hypot(dx, dz);
        entry.yaw = Math.atan2(dx, dz);

        if (dist > 1.35) {
          statusText =
            queuedLootCount > 1
              ? `HAULING ${queuedLootCount} LOOT → CLAIM`
              : 'HAULING MOB LOOT → CLAIM';
          moveSpeed =
            entry.tier === 'draconic_warden' ? 4.4 : entry.tier === 'diamond_sentinel' ? 3.9 : 3.4;
          entry.x += (dx / Math.max(0.01, dist)) * Math.min(dist, moveSpeed * dt);
          entry.z += (dz / Math.max(0.01, dist)) * Math.min(dist, moveSpeed * dt);
        } else {
          statusText =
            queuedLootCount > 1
              ? `DEPOSITING ${queuedLootCount} LOOT`
              : 'DEPOSITING LOOT TO CLAIM';
          entry.depositTimer -= dt;
          if (entry.depositTimer <= 0) {
            const batch = entry.pendingLoots.slice();
            const firstLoot = batch[0] || {
              mobKind: 'night_stalker' as RegularHostileMobKind,
              mobName: 'Hostile Mob',
              wasBloodMoon: false,
            };
            entry.pendingLoots = [];
            entry.carryingLoot = false;
            entry.rig.carryBundle.visible = false;
            entry.forageLootTimer =
              entry.tier === 'draconic_warden' ? 14 : entry.tier === 'diamond_sentinel' ? 17 : 20;
            this.callbacks.onGuardSlayMob?.(
              entry.id,
              firstLoot.mobName,
              firstLoot.mobKind,
              batch
            );
          }
        }
      } else if (!this.isNight) {
        // 2. DAYTIME STANDBY: No guarding/patrolling during day; return outside claim and stand by until nightfall
        entry.carryingLoot = false;
        entry.rig.carryBundle.visible = false;
        const insideClaimNow = this.isPointInsideAnyClaim(entry.x, entry.z);
        const targetStandby = insideClaimNow
          ? this.findNearestClaimExitSpot(entry.x, entry.y, entry.z, entry.slotIndex)
          : standbyPost;
        const dx = targetStandby.x - entry.x;
        const dz = targetStandby.z - entry.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.75) {
          statusText = insideClaimNow ? 'EXITING CLAIM → STANDBY' : 'RETURNING TO STANDBY';
          const walkSpd = 3.1;
          if (insideClaimNow) {
            moveSpeed = walkSpd;
            entry.yaw = Math.atan2(dx, dz);
            entry.x += (dx / dist) * Math.min(dist, walkSpd * dt);
            entry.z += (dz / dist) * Math.min(dist, walkSpd * dt);
          } else {
            moveSpeed = moveOutsideClaimToward(entry, targetStandby.x, targetStandby.z, walkSpd, dt);
          }
        } else {
          statusText = 'STANDBY · DAYTIME';
          // Face outward away from claim center while on daytime standby
          entry.yaw = Math.atan2(entry.x - entry.baseX, entry.z - entry.baseZ);
          // Gently restore guard armor HP while peacefully resting on daytime standby
          if (entry.hp < entry.maxHp) {
            const prevRounded = Math.round(entry.hp);
            entry.hp = Math.min(entry.maxHp, entry.hp + dt * 1.5);
            if (Math.round(entry.hp) !== prevRounded) {
              this.callbacks.onGuardDamaged?.(entry.id, Math.round(entry.hp));
            }
          }
        }
      } else {
        // 3. NIGHTTIME DUTY: Guard strictly OUTSIDE the claim perimeter & hold all loot until sunrise
        entry.carryingLoot = false;
        entry.rig.carryBundle.visible = false;

        // If guard is inside any claimed zone, immediately exit outside the claim border first
        if (this.isPointInsideAnyClaim(entry.x, entry.z)) {
          const exitSpot = this.findNearestClaimExitSpot(entry.x, entry.y, entry.z, entry.slotIndex);
          const dx = exitSpot.x - entry.x;
          const dz = exitSpot.z - entry.z;
          const dist = Math.hypot(dx, dz);
          statusText = 'EXITING CLAIM → PERIMETER';
          if (dist > 0.2) {
            moveSpeed =
              entry.tier === 'draconic_warden' ? 4.4 : entry.tier === 'diamond_sentinel' ? 3.9 : 3.5;
            entry.yaw = Math.atan2(dx, dz);
            entry.x += (dx / dist) * Math.min(dist, moveSpeed * dt);
            entry.z += (dz / dist) * Math.min(dist, moveSpeed * dt);
          }
        } else {
          // 3A. FIND NEAREST LIVING HOSTILE MOB OUTSIDE CLAIMS WITHIN 24 BLOCKS
          const perimeterReach = claimDims
            ? Math.max(claimDims.sizeX, claimDims.sizeZ) * 0.65 + 16
            : 22;
          let nearestMob: HostileMob | null = null;
          let nearestDist = 24;
          for (let i = 0; i < this.mobs.length; i++) {
            const m = this.mobs[i];
            if ((m.deathTimer ?? 0) > 0) continue;
            // Only engage mobs strictly outside claimed zones
            if (this.isPointInsideAnyClaim(m.x, m.z)) continue;
            const dGuard = Math.hypot(m.x - entry.x, m.z - entry.z);
            const dBase = Math.hypot(m.x - entry.baseX, m.z - entry.baseZ);
            if (dGuard < nearestDist && dBase < perimeterReach + 12) {
              nearestDist = dGuard;
              nearestMob = m;
            }
          }

          if (nearestMob) {
            statusText = `ENGAGING ${nearestMob.name.toUpperCase()}`;
            entry.targetX = nearestMob.x;
            entry.targetZ = nearestMob.z;
            const dx = nearestMob.x - entry.x;
            const dz = nearestMob.z - entry.z;
            const dist = Math.hypot(dx, dz);
            entry.yaw = Math.atan2(dx, dz);

            if (dist > 1.75) {
              const chaseSpeed =
                entry.tier === 'draconic_warden' ? 4.8 : entry.tier === 'diamond_sentinel' ? 4.2 : 3.7;
              moveSpeed = moveOutsideClaimToward(entry, nearestMob.x, nearestMob.z, chaseSpeed, dt);
              if (moveSpeed === 0) {
                // Skirt around the outer claim perimeter if direct path crosses the claim
                entry.patrolAngle = (entry.patrolAngle + dt * 0.55) % (Math.PI * 2);
                const skirtPt = getOutsideClaimPatrolPoint(
                  guardClaim,
                  entry.baseX,
                  entry.baseZ,
                  entry.patrolAngle,
                  3.5
                );
                moveSpeed = moveOutsideClaimToward(entry, skirtPt.x, skirtPt.z, chaseSpeed, dt);
              }
            } else if (entry.attackCooldown <= 0) {
              entry.attackCooldown = entry.tier === 'draconic_warden' ? 0.8 : 0.95;
              entry.attackAnim = 1.0;
              const res = this.damageMob(nearestMob.id, entry.attackDamage);
              if (res?.killed && !nearestMob.isBoss) {
                entry.kills += 1;
                if (entry.pendingLoots.length < 60) {
                  entry.pendingLoots.push({
                    mobKind: nearestMob.kind as RegularHostileMobKind,
                    mobName: res.mobName,
                    wasBloodMoon: this.isBloodMoon,
                  });
                }
                statusText = `HOLDING ${entry.pendingLoots.length} LOOT (DAY DROP)`;
              }
            }
          } else {
            // 3B. NIGHTTIME OUTSIDE-CLAIM PERIMETER PATROL & SWEEP
            entry.forageLootTimer -= dt;
            if (entry.forageLootTimer <= 0) {
              const patrolMobs: RegularHostileMobKind[] = [
                'night_stalker',
                'sand_creeper',
                'ice_wraith',
                'canyon_husk',
                'shadow_stalker',
                'slag_golem',
              ];
              const pickedKind =
                patrolMobs[(entry.kills + entry.slotIndex) % patrolMobs.length];
              entry.kills += 1;
              if (entry.pendingLoots.length < 60) {
                entry.pendingLoots.push({
                  mobKind: pickedKind,
                  mobName: 'Patrol Sweep Mob',
                  wasBloodMoon: this.isBloodMoon,
                });
              }
              entry.forageLootTimer =
                entry.tier === 'draconic_warden' ? 14 : entry.tier === 'diamond_sentinel' ? 17 : 20;
              statusText = `NIGHT WATCH (${entry.pendingLoots.length} LOOT)`;
            } else if (entry.stance === 'follow_owner') {
              const playerInClaim = this.isPointInsideAnyClaim(this.playerPos.x, this.playerPos.z);
              if (playerInClaim) {
                // Wait strictly outside the claim border while owner is inside a claim
                const waitSpot = this.findNearestClaimExitSpot(
                  this.playerPos.x,
                  this.playerPos.y,
                  this.playerPos.z,
                  entry.slotIndex
                );
                statusText =
                  entry.pendingLoots.length > 0
                    ? `OUTSIDE BORDER (${entry.pendingLoots.length} LOOT)`
                    : 'WAITING OUTSIDE CLAIM';
                if (Math.hypot(waitSpot.x - entry.x, waitSpot.z - entry.z) > 1.2) {
                  moveSpeed = moveOutsideClaimToward(entry, waitSpot.x, waitSpot.z, 3.6, dt);
                }
              } else {
                statusText =
                  entry.pendingLoots.length > 0
                    ? `ESCORTING (${entry.pendingLoots.length} LOOT · DAY DROP)`
                    : 'ESCORTING OUTSIDE';
                const angle = (entry.slotIndex * 1.6) % (Math.PI * 2);
                const goalX = this.playerPos.x + Math.cos(angle) * 2.6;
                const goalZ = this.playerPos.z + Math.sin(angle) * 2.6;
                if (
                  !this.isPointInsideAnyClaim(goalX, goalZ) &&
                  Math.hypot(goalX - entry.x, goalZ - entry.z) > 1.1
                ) {
                  moveSpeed = moveOutsideClaimToward(entry, goalX, goalZ, 3.8, dt);
                }
              }
            } else if (entry.stance === 'hold_post') {
              const distToPost = Math.hypot(standbyPost.x - entry.x, standbyPost.z - entry.z);
              if (distToPost > 1.0) {
                statusText = 'MOVING TO OUTSIDE POST';
                moveSpeed = moveOutsideClaimToward(entry, standbyPost.x, standbyPost.z, 3.2, dt);
              } else {
                statusText =
                  entry.pendingLoots.length > 0
                    ? `OUTSIDE POST (${entry.pendingLoots.length} LOOT · DAY DROP)`
                    : 'GUARDING OUTSIDE POST';
                entry.yaw = Math.atan2(entry.x - entry.baseX, entry.z - entry.baseZ);
              }
            } else {
              statusText =
                entry.pendingLoots.length > 0
                  ? `OUTSIDE PATROL (${entry.pendingLoots.length} LOOT · DAY DROP)`
                  : 'OUTSIDE NIGHT PATROL';
              // Advance smoothly along the rectangular outer perimeter strictly outside the claim
              const angularStep = claimDims
                ? Math.max(0.14, 0.36 * (12 / Math.max(12, Math.max(claimDims.sizeX, claimDims.sizeZ))))
                : 0.34;
              entry.patrolAngle = (entry.patrolAngle + dt * angularStep) % (Math.PI * 2);
              const patrolPt = getOutsideClaimPatrolPoint(
                guardClaim,
                entry.baseX,
                entry.baseZ,
                entry.patrolAngle,
                3.5
              );
              const dist = Math.hypot(patrolPt.x - entry.x, patrolPt.z - entry.z);
              if (dist > 0.65) {
                moveSpeed = moveOutsideClaimToward(entry, patrolPt.x, patrolPt.z, 2.9, dt);
              }
            }
          }
        }
      }

      const surfY = this.getSurfaceYCached(Math.floor(entry.x), Math.floor(entry.z)) + 1;
      const clampedSurfY = surfY < WORLD_MIN_Y + 2 ? entry.baseY : surfY;
      entry.y = THREE.MathUtils.lerp(entry.y, clampedSurfY, Math.min(1, dt * 10));
      entry.rig.root.position.set(entry.x, entry.y, entry.z);
      entry.rig.root.rotation.y = entry.yaw;

      if (moveSpeed > 0.1) {
        entry.walkPhase += dt * moveSpeed * 2.6;
      }
      const legSwing = moveSpeed > 0.1 ? Math.sin(entry.walkPhase) * 0.62 : 0;
      entry.rig.leftLeg.rotation.x = legSwing;
      entry.rig.rightLeg.rotation.x = -legSwing;
      const slashPitch = entry.attackAnim > 0 ? -Math.sin(entry.attackAnim * Math.PI) * 1.25 : 0;
      if (entry.carryingLoot) {
        entry.rig.rightArm.rotation.x = -0.95;
        entry.rig.leftArm.rotation.x = -0.95;
      } else {
        entry.rig.rightArm.rotation.x = -0.35 - legSwing * 0.4 + slashPitch;
        entry.rig.leftArm.rotation.x = -0.25 + legSwing * 0.3;
      }

      const nextSig = `${entry.name}:${entry.tier}:${Math.round(entry.hp)}:${entry.kills}:${statusText}`;
      if (nextSig !== entry.labelSig) {
        entry.labelSig = nextSig;
        entry.rig.root.remove(entry.rig.nameplate);
        disposeObject3D(entry.rig.nameplate);
        entry.rig.nameplate = buildGuardNameplateSprite(
          entry.name,
          entry.tier,
          entry.hp,
          entry.maxHp,
          entry.kills,
          statusText
        );
        entry.rig.root.add(entry.rig.nameplate);
      }
    }
  }

  public damageMob(
    mobId: string,
    damage: number
  ): {
    killed: boolean;
    mobName: string;
    bossId?: BossId;
    mobKind: HostileMob['kind'];
    x: number;
    y: number;
    z: number;
    surfaceY: number;
  } | null {
    const mob = this.mobs.find((m) => m.id === mobId);
    if (!mob || (mob.deathTimer ?? 0) > 0) return null;
    const defeatX = mob.x;
    const defeatY = mob.y;
    const defeatZ = mob.z;
    const defeatSurfaceY = this.getSurfaceYCached(Math.floor(defeatX), Math.floor(defeatZ));
    let effectiveDamage = damage;
    if (mob.bossId === 'chaos_guardian' && this.helperAndChaosVfx.getAliveChaosCrystalCount() > 0) {
      // Chaos Guardian's 4 Chaos Crystals grant 90% damage reduction until shattered!
      effectiveDamage = Math.max(1, Math.round(damage * 0.1));
    }
    mob.hp = Math.max(0, mob.hp - effectiveDamage);
    mob.hurtTimer = 0.34;

    const dx = mob.x - this.playerPos.x;
    const dz = mob.z - this.playerPos.z;
    const dist = Math.max(0.01, Math.hypot(dx, dz));
    const regularSpec = !mob.isBoss ? HOSTILE_MOB_SPECS[mob.kind as RegularHostileMobKind] : null;
    const kbStrength = mob.isBoss ? 1.8 : regularSpec?.knockbackStrength ?? 7.4;
    mob.knockbackX = (dx / dist) * kbStrength;
    mob.knockbackZ = (dz / dist) * kbStrength;
    mob.velY = mob.isBoss ? 1.8 : 4.2;
    mob.onGround = false;

    // Authentic Minecraft Enderman (shadow_stalker) short-range blink when struck and still alive!
    if (mob.kind === 'shadow_stalker' && mob.hp > 0 && Math.random() < 0.45) {
      const blinkAngle = Math.random() * Math.PI * 2;
      const blinkDist = 3.5 + Math.random() * 3.0;
      const bx = mob.x + Math.cos(blinkAngle) * blinkDist;
      const bz = mob.z + Math.sin(blinkAngle) * blinkDist;
      const by = this.getSurfaceYCached(Math.floor(bx), Math.floor(bz)) + 1;
      if (!this.isBlockedAt(bx, by + 0.5, bz)) {
        this.spawnSpellVfx('blink_step', mob.x, mob.y, mob.z);
        mob.x = bx;
        mob.y = by;
        mob.z = bz;
      }
    }

    if (mob.hp <= 0) {
      mob.deathTimer = 0.001;
      this.shrineGuardianIds.delete(mob.id);
      if (mob.isBoss && mob.bossId) {
        this.bossRespawnAt.set(mob.bossId, Date.now() + 90_000);
      }
      return {
        killed: true,
        mobName: mob.name,
        bossId: mob.bossId,
        mobKind: mob.kind,
        x: defeatX,
        y: defeatY,
        z: defeatZ,
        surfaceY: defeatSurfaceY,
      };
    }
    return {
      killed: false,
      mobName: mob.name,
      bossId: mob.bossId,
      mobKind: mob.kind,
      x: defeatX,
      y: defeatY,
      z: defeatZ,
      surfaceY: defeatSurfaceY,
    };
  }

  private clearMobs() {
    this.mobs = [];
    for (const m of this.mobMeshes.values()) {
      this.mobsGroup.remove(m);
      disposeObject3D(m);
    }
    this.mobMeshes.clear();
  }

  private clearPassiveAnimals() {
    this.animals = [];
    for (const m of this.animalMeshes.values()) {
      this.animalsGroup.remove(m);
      disposeObject3D(m);
    }
    this.animalMeshes.clear();
  }

  private computeMachinesVisualSignature(): string {
    let sig = `m:${this.machines.length}|c:${this.cables.length}|`;
    for (let i = 0; i < this.machines.length; i++) {
      const m = this.machines[i];
      const powered = this.grid?.machinePowered[m.id] ? 1 : 0;
      const burning = (m.kind === 'coal_generator' || m.kind === 'firewood_boiler' || m.kind === 'powah_reactor') && (m.coalFuelSeconds > 0 || m.coalBuffer > 0) ? 1 : 0;
      const chargeBucket =
        (m.kind === 'battery_bank' || m.kind === 'flux_battery') && m.maxEnergy > 0
          ? Math.round((m.storedEnergy / m.maxEnergy) * 8)
          : 0;
      const augSig = m.augments ? m.augments.join(',') : '';
      let claimFlag = 1;
      if (m.kind === 'claim_beacon') {
        const matching = this.claims.find((c) => c.beaconX === m.x && c.beaconZ === m.z);
        if (matching) {
          claimFlag = isTrustedFriendOnClaim(matching, {
            uid: this.localUid,
            displayName: this.localDisplayName,
          })
            ? 1
            : 0;
        }
      }
      const remakeSig = `${Math.round(m.kineticRpm || 0)}:${Math.floor((m.manaStored || 0) / 5000)}:${Math.floor((m.fluidMb || 0) / 4000)}:${m.fluidKind || ''}:${m.redstonePower || 0}:${m.reactorValid ? 1 : 0}:${m.turtleRunning ? 1 : 0}:${m.turtleFacing || ''}`;
      sig += `${m.id}:${m.kind}:${m.x},${m.y},${m.z}:${powered}:${burning}:${chargeBucket}:${claimFlag}:${augSig}:${remakeSig};`;
    }
    for (let i = 0; i < this.cables.length; i++) {
      const ck = this.cables[i];
      const cp = this.grid?.cablePowered[ck] ? 1 : 0;
      sig += `${ck}:${cp};`;
    }
    return sig;
  }

  /**
   * Rebuilds 3D machine & cable assemblies ONLY when their visual state actually changed.
   * Returns true if a rebuild occurred.
   */
  private rebuildMachinesAndCables(force: boolean): boolean {
    this.rebuildMachineCoordIndex();
    const sig = this.computeMachinesVisualSignature();
    if (!force && sig === this.lastMachinesVisualSig) {
      return false;
    }
    this.lastMachinesVisualSig = sig;

    clearGroupAndDispose(this.machinesGroup);
    clearGroupAndDispose(this.cablesGroup);
    this.animatedMachines.length = 0;

    const machineCoords = new Set<string>();
    const cableSet = new Set(this.cables);

    for (const m of this.machines) {
      if ((m.dimensionId || 'overworld') !== this.activeDimension) continue;
      machineCoords.add(voxelKey(m.x, m.y, m.z));
      const powered = Boolean(this.grid?.machinePowered[m.id]);
      let claimAccessible = true;
      if (m.kind === 'claim_beacon') {
        const matchingClaim = this.claims.find((c) => c.beaconX === m.x && c.beaconZ === m.z);
        if (matchingClaim) {
          claimAccessible = isTrustedFriendOnClaim(matchingClaim, {
            uid: this.localUid,
            displayName: this.localDisplayName,
          });
        }
      }
      const mesh = buildMachineMesh(m, powered, claimAccessible);
      const ck = chunkKey(worldToChunk(m.x), worldToChunk(m.z));
      mesh.userData.chunkKey = ck;
      mesh.visible = this.activeChunkSet.has(ck);
      this.machinesGroup.add(mesh);

      const spinner = mesh.getObjectByName('spinner') ?? null;
      const bobber = mesh.getObjectByName('bobber') ?? null;
      if (spinner || bobber) {
        const rpm = Math.max(0, m.kineticRpm || 0);
        const alwaysAnimate =
          m.kind === 'claim_beacon' ||
          rpm > 0 ||
          Boolean(m.turtleRunning) ||
          (m.enabled &&
            (m.kind === 'pure_daisy' ||
              m.kind === 'endoflame' ||
              m.kind === 'hydroangeas' ||
              m.kind === 'thermalily' ||
              m.kind === 'rosa_arcana' ||
              m.kind === 'mana_pool' ||
              m.kind === 'botania_runic_altar' ||
              m.kind === 'terrasteel_plate' ||
              m.kind === 'mana_fluxfield' ||
              m.kind === 'wireless_redstone_tx' ||
              m.kind === 'wireless_redstone_rx'));
        this.animatedMachines.push({
          machineId: m.id,
          machineKind: m.kind,
          root: mesh,
          spinner,
          bobber,
          baseBobY: bobber ? bobber.position.y : 0.78,
          kineticRpm: rpm,
          alwaysAnimate,
        });
      }
    }

    const connects = (x: number, y: number, z: number) => {
      const k = voxelKey(x, y, z);
      return cableSet.has(k) || machineCoords.has(k);
    };

    for (const ck of this.cables) {
      const p = parseVoxelKey(ck);
      if (!p) continue;
      const powered = Boolean(this.grid?.cablePowered[ck]);
      const mesh = buildPowerCableMesh(
        p.x,
        p.y,
        p.z,
        {
          px: connects(p.x + 1, p.y, p.z),
          nx: connects(p.x - 1, p.y, p.z),
          py: connects(p.x, p.y + 1, p.z),
          ny: connects(p.x, p.y - 1, p.z),
          pz: connects(p.x, p.y, p.z + 1),
          nz: connects(p.x, p.y, p.z - 1),
        },
        powered
      );
      const chunkK = chunkKey(worldToChunk(p.x), worldToChunk(p.z));
      mesh.userData.chunkKey = chunkK;
      mesh.visible = this.activeChunkSet.has(chunkK);
      this.cablesGroup.add(mesh);
    }

    return true;
  }

  private rebuildClaims() {
    clearGroupAndDispose(this.claimsGroup);
    this.claimsGroup.visible = this.showClaimBorders;
    for (const claim of this.claims) {
      const accessible = isTrustedFriendOnClaim(claim, {
        uid: this.localUid,
        displayName: this.localDisplayName,
      });
      const border = buildClaimPerimeter12x12(claim, accessible, (x, z) =>
        this.mapType === 'skyblock' || this.mapType === 'oneblock'
          ? 0
          : this.getSurfaceYCached(x, z)
      );
      const { sizeX, sizeZ } = getClaimDimensions(claim);
      const cMinX = worldToChunk(claim.minX);
      const cMaxX = worldToChunk(claim.minX + sizeX - 1);
      const cMinZ = worldToChunk(claim.minZ);
      const cMaxZ = worldToChunk(claim.minZ + sizeZ - 1);
      const touched = new Set<string>();
      for (let cz = cMinZ; cz <= cMaxZ; cz++) {
        for (let cx = cMinX; cx <= cMaxX; cx++) {
          touched.add(chunkKey(cx, cz));
        }
      }
      const keys = Array.from(touched);
      border.userData.claimChunkKeys = keys;
      border.visible = keys.some((k) => this.activeChunkSet.has(k));
      this.claimsGroup.add(border);
    }
    this.rebuildWorkerCropProtection();
  }

  private rebuildWorkerCropProtection() {
    clearGroupAndDispose(this.workerCropsProtectionGroup);
    const showProtection = this.activeDimension === 'overworld' && !isVoidMapType(this.mapType);
    this.workerCropsProtectionGroup.visible = showProtection;
    if (!showProtection) return;
    const perimeter = buildWorkerCropProtectionPerimeter(this.deltas, this.localUid);
    if (perimeter.children.length > 0) {
      this.workerCropsProtectionGroup.add(perimeter);
    }
  }

  private refreshNearbyTowns(force = false) {
    // 96-block streaming radius in Overworld only (Void maps, Nether & Twilight have no Overworld town safe zones)
    const nearby =
      this.activeDimension === 'overworld' && !isVoidMapType(this.mapType)
        ? getWorldTowns(this.seed, this.playerPos.x, this.playerPos.z, 96, this.mapType)
        : [];
    const sig = `${this.activeDimension}:${this.mapType}:${nearby.map((t) => t.id).join('|')}`;
    if (!force && sig === this.lastTownSetSig) return;
    this.lastTownSetSig = sig;
    this.towns = nearby;
    this.rebuildTowns();
    this.rebuildRayTargets();
  }

  private rebuildTowns() {
    clearGroupAndDispose(this.townsGroup);
    this.townSolidBoxes = [];
    this.townInteractiveTargets = [];
    if (this.activeDimension !== 'overworld' || isVoidMapType(this.mapType)) return;

    for (const town of this.towns) {
      const getY = (x: number, z: number) => getDimensionSurfaceHeight(this.seed, x, z, 'overworld');
      const visual = buildTownSafeZoneVisual(town, getY);
      const cMinX = worldToChunk(town.centerX - town.radius);
      const cMaxX = worldToChunk(town.centerX + town.radius);
      const cMinZ = worldToChunk(town.centerZ - town.radius);
      const cMaxZ = worldToChunk(town.centerZ + town.radius);
      const touched = new Set<string>();
      for (let cz = cMinZ; cz <= cMaxZ; cz++) {
        for (let cx = cMinX; cx <= cMaxX; cx++) {
          touched.add(chunkKey(cx, cz));
        }
      }
      const keys = Array.from(touched);
      visual.userData.townChunkKeys = keys;
      visual.visible = keys.some((k) => this.activeChunkSet.has(k));
      this.townsGroup.add(visual);

      const baseY = getY(Math.floor(town.centerX), Math.floor(town.centerZ)) + 1;
      const boxes = getTownSolidBoxes(town, baseY);
      for (let i = 0; i < boxes.length; i++) {
        this.townSolidBoxes.push(boxes[i]);
      }
      const interactables = visual.userData.interactiveTargets as THREE.Object3D[] | undefined;
      if (interactables) {
        for (let i = 0; i < interactables.length; i++) {
          this.townInteractiveTargets.push(interactables[i]);
        }
      }
    }
  }

  private raycastCenter(): HoverTarget | null {
    _ndc.set(0, 0);
    return this.performRaycast(_ndc);
  }

  private raycastFromClient(clientX: number, clientY: number): HoverTarget | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    _ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    return this.performRaycast(_ndc);
  }

  private updateHoverFromClient(clientX: number, clientY: number) {
    const now = performance.now();
    const interval = this.lowLagMode ? 120 : 70;
    if (now - this.lastRaycastTime < interval) return;
    this.lastRaycastTime = now;
    const hit = this.raycastFromClient(clientX, clientY);
    this.applyHoverVisual(hit);
  }

  private applyHoverVisual(hit: HoverTarget | null) {
    const changed =
      !this.currentHover !== !hit ||
      this.currentHover?.x !== hit?.x ||
      this.currentHover?.y !== hit?.y ||
      this.currentHover?.z !== hit?.z ||
      this.currentHover?.kind !== hit?.kind ||
      this.currentHover?.animalId !== hit?.animalId ||
      this.currentHover?.animalHp !== hit?.animalHp ||
      this.currentHover?.animalSheared !== hit?.animalSheared ||
      this.currentHover?.playerClientId !== hit?.playerClientId ||
      this.currentHover?.playerPvpEnabled !== hit?.playerPvpEnabled ||
      this.currentHover?.spawnerStatus !== hit?.spawnerStatus;

    this.currentHover = hit;
    if (
      hit &&
      hit.kind !== 'mob' &&
      hit.kind !== 'animal' &&
      hit.kind !== 'player' &&
      hit.kind !== 'trade_shop' &&
      hit.kind !== 'supply_shop' &&
      hit.kind !== 'raid_vault'
    ) {
      this.highlightBox.visible = true;
      this.highlightBox.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
    } else {
      this.highlightBox.visible = false;
    }

    if (changed) {
      this.callbacks.onHoverChanged(hit);
    }
    if (this.holdingClaimBeacon) {
      this.updateClaimPreview(hit);
    }
  }

  private performRaycast(ndc: THREE.Vector2): HoverTarget | null {
    this.raycaster.setFromCamera(ndc, this.camera);
    this.raycaster.far = this.cameraMode === 'first' ? 7.5 : 13.5;

    // 1. Check hostile mobs first in Survival
    if (this.mobsGroup.children.length > 0) {
      const mobHits = this.raycaster.intersectObjects(this.mobsGroup.children, true);
      if (mobHits.length > 0) {
        let obj: THREE.Object3D | null = mobHits[0].object;
        while (obj && !obj.userData.mobId) obj = obj.parent;
        if (obj?.userData.mobId) {
          return {
            kind: 'mob',
            mobId: obj.userData.mobId,
            x: Math.floor(obj.position.x),
            y: Math.floor(obj.position.y),
            z: Math.floor(obj.position.z),
          };
        }
      }
    }

    // 1a. Check friendly passive farm animals
    if (this.animalsGroup.children.length > 0) {
      const animalHits = this.raycaster.intersectObjects(this.animalsGroup.children, true);
      if (animalHits.length > 0) {
        let obj: THREE.Object3D | null = animalHits[0].object;
        while (obj && !obj.userData.animalId) obj = obj.parent;
        if (obj?.userData.animalId) {
          const found = this.animals.find((a) => a.id === obj!.userData.animalId);
          if (found) {
            return {
              kind: 'animal',
              animalId: found.id,
              animalKind: found.kind,
              animalName: found.name,
              animalHp: found.hp,
              animalMaxHp: found.maxHp,
              animalSheared: found.sheared,
              x: Math.floor(found.x),
              y: Math.floor(found.y),
              z: Math.floor(found.z),
            };
          }
        }
      }
    }

    // 1b. Check connected remote multiplayer players (for Opt-In PvP duels & inspection)
    if (this.remotePlayersGroup.children.length > 0) {
      const playerHits = this.raycaster.intersectObjects(this.remotePlayersGroup.children, true);
      if (playerHits.length > 0) {
        let obj: THREE.Object3D | null = playerHits[0].object;
        while (obj && !obj.userData.remoteClientId) obj = obj.parent;
        if (obj?.userData.remoteClientId) {
          return {
            kind: 'player',
            playerClientId: obj.userData.remoteClientId as string,
            playerName: (obj.userData.remotePlayerName as string) || 'Player',
            playerPvpEnabled: Boolean(obj.userData.remotePvpEnabled),
            x: Math.floor(obj.position.x),
            y: Math.floor(obj.position.y),
            z: Math.floor(obj.position.z),
          };
        }
      }
    }

    // 2. Check distance-culled rayTargets (only immediate chunks + visible machines/cables)
    const hits = this.raycaster.intersectObjects(this.rayTargets, true);
    if (hits.length === 0) return null;

    const first = hits[0];
    if (first.face?.normal) {
      _hitNormal.copy(first.face.normal).transformDirection(first.object.matrixWorld).round();
    } else {
      _hitNormal.set(0, 1, 0);
    }

    let cur: THREE.Object3D | null = first.object;
    while (cur) {
      if (
        cur.userData?.interactKind === 'trade_shop' ||
        cur.userData?.interactKind === 'supply_shop' ||
        cur.userData?.interactKind === 'raid_vault'
      ) {
        return {
          kind: cur.userData.interactKind as 'trade_shop' | 'supply_shop' | 'raid_vault',
          shopName: cur.userData.shopName as string | undefined,
          townName: cur.userData.townName as string | undefined,
          villageId: cur.userData.villageId as string | undefined,
          x: (cur.userData.blockX as number) ?? 0,
          y: (cur.userData.blockY as number) ?? 1,
          z: (cur.userData.blockZ as number) ?? 0,
        };
      }
      if (cur.userData?.interactKind === 'machine') {
        const bx = cur.userData.blockX as number;
        const by = cur.userData.blockY as number;
        const bz = cur.userData.blockZ as number;
        return {
          kind: 'machine',
          machineId: cur.userData.machineId as string,
          x: bx,
          y: by,
          z: bz,
          placeX: bx + _hitNormal.x,
          placeY: by + _hitNormal.y,
          placeZ: bz + _hitNormal.z,
        };
      }
      if (cur.userData?.interactKind === 'cable') {
        const bx = cur.userData.blockX as number;
        const by = cur.userData.blockY as number;
        const bz = cur.userData.blockZ as number;
        return {
          kind: 'cable',
          x: bx,
          y: by,
          z: bz,
          placeX: bx + _hitNormal.x,
          placeY: by + _hitNormal.y,
          placeZ: bz + _hitNormal.z,
        };
      }
      if (cur.userData?.interactKind === 'door') {
        const bx = cur.userData.blockX as number;
        const by = cur.userData.blockY as number;
        const bz = cur.userData.blockZ as number;
        return {
          kind: 'block',
          blockKind: cur.userData.blockKind as TerrainBlockKind,
          x: bx,
          y: by,
          z: bz,
          placeX: bx + _hitNormal.x,
          placeY: by + _hitNormal.y,
          placeZ: bz + _hitNormal.z,
        };
      }
      if (cur.userData?.interactKind === 'spawner') {
        const bx = cur.userData.blockX as number;
        const by = cur.userData.blockY as number;
        const bz = cur.userData.blockZ as number;
        const spEntry = this.spawnerLookup.get(voxelKey(bx, by, bz));
        return {
          kind: 'block',
          blockKind: 'mob_spawner',
          x: bx,
          y: by,
          z: bz,
          placeX: bx + _hitNormal.x,
          placeY: by + _hitNormal.y,
          placeZ: bz + _hitNormal.z,
          spawnerStatus: spEntry?.status ?? (this.isNight ? 'out_of_range' : 'daylight'),
          spawnerMobKind:
            spEntry?.mobKind ??
            (cur.userData.spawnerMobKind as RegularHostileMobKind | undefined) ??
            'night_stalker',
        };
      }
      cur = cur.parent;
    }

    // O(1) Instanced terrain hit lookup
    if (first.instanceId !== undefined) {
      const entry = this.instancedEntryLookup.get(first.object);
      if (entry) {
        const coord = entry.coords[first.instanceId];
        if (coord) {
          const [bx, by, bz] = coord;
          const actualKind = isWithinWorldBounds(bx, by, bz)
            ? BLOCK_KINDS[this.getVoxelIdAtWorld(bx, by, bz)]
            : entry.kind;
          const vk = voxelKey(bx, by, bz);
          const d = this.deltas[vk];
          return {
            kind: 'block',
            blockKind: actualKind,
            cropStage: d?.stage,
            redstonePowered: this.redstonePoweredCoords.has(vk),
            x: bx,
            y: by,
            z: bz,
            placeX: bx + _hitNormal.x,
            placeY: by + _hitNormal.y,
            placeZ: bz + _hitNormal.z,
          };
        }
      }
    }

    return null;
  }

  private isBlockedAt(x: number, y: number, z: number): boolean {
    const bx = Math.floor(x);
    const by = Math.floor(y);
    const bz = Math.floor(z);
    if (bx < WORLD_MIN_XZ || bx > WORLD_MAX_XZ || bz < WORLD_MIN_XZ || bz > WORLD_MAX_XZ) {
      return true;
    }
    if (by < WORLD_MIN_Y) return true;
    if (by > WORLD_MAX_Y) return false;
    if (this.machineCoordSet.has(voxelKey(bx, by, bz))) return true;
    for (let i = 0; i < this.townSolidBoxes.length; i++) {
      const b = this.townSolidBoxes[i];
      if (
        x >= b.minX &&
        x <= b.maxX &&
        y >= b.minY &&
        y <= b.maxY &&
        z >= b.minZ &&
        z <= b.maxZ
      ) {
        return true;
      }
    }

    const cx = worldToChunk(bx);
    const cz = worldToChunk(bz);
    const data = this.getOrCreateChunkData(cx, cz);
    const idx = packLocalVoxel(bx - data.minX, by - WORLD_MIN_Y, bz - data.minZ);
    const id = data.liveVoxels[idx];
    if (
      id === ID_AIR ||
      id === ID_TORCH ||
      id === ID_LEVER ||
      id === ID_REDSTONE_DUST ||
      id === ID_WHEAT_CROP ||
      id === ID_CARROT_CROP ||
      id === ID_POTATO_CROP ||
      id === ID_OAK_SAPLING ||
      id === ID_TALL_GRASS ||
      id === ID_WATER ||
      id === ID_LAVA ||
      id === ID_FIRE
    ) {
      return false;
    }
    if ((id === ID_WOOD_DOOR || id === ID_IRON_DOOR) && data.doorOpen.has(idx)) return false;
    return true;
  }

  private isFootprintBlockedAt(x: number, y: number, z: number, r: number): boolean {
    return (
      this.isBlockedAt(x, y, z) ||
      this.isBlockedAt(x + r, y, z + r) ||
      this.isBlockedAt(x + r, y, z - r) ||
      this.isBlockedAt(x - r, y, z + r) ||
      this.isBlockedAt(x - r, y, z - r)
    );
  }

  private getLockedClaimAt(x: number, z: number): LandClaim12x12 | null {
    if (!this.localUid && !this.localDisplayName) return null;
    const claim = findClaimAt(this.claims, x, z);
    if (!claim) return null;
    if (
      isTrustedFriendOnClaim(claim, {
        uid: this.localUid,
        displayName: this.localDisplayName,
      })
    ) {
      return null;
    }
    return claim;
  }

  private updatePhysics(dt: number) {
    const crouching = !this.inputPaused && this.isSneaking();
    // Detect Water, Lava & Burning Tree Fire contact around the player's body
    const pFeetX = Math.floor(this.playerPos.x);
    const pFeetZ = Math.floor(this.playerPos.z);
    const feetY = Math.floor(this.playerPos.y + 0.14);
    const torsoY = Math.floor(this.playerPos.y + 0.85);
    const headY = Math.floor(this.playerPos.y + 1.45);
    const eyeWorldY = this.playerPos.y + this.currentEyeHeight - 0.06;
    const eyeCellY = Math.floor(eyeWorldY);
    const feetId = this.getVoxelIdAtWorld(pFeetX, feetY, pFeetZ);
    const torsoId = this.getVoxelIdAtWorld(pFeetX, torsoY, pFeetZ);
    const headId = this.getVoxelIdAtWorld(pFeetX, headY, pFeetZ);
    const eyeId = this.getVoxelIdAtWorld(pFeetX, eyeCellY, pFeetZ);

    const inWater = feetId === ID_WATER || torsoId === ID_WATER || headId === ID_WATER;
    const eyeFrac = eyeWorldY - eyeCellY;
    const headInWater =
      eyeId === ID_WATER &&
      (this.getVoxelIdAtWorld(pFeetX, eyeCellY + 1, pFeetZ) === ID_WATER || eyeFrac < 0.86);
    const inLava = feetId === ID_LAVA || torsoId === ID_LAVA || headId === ID_LAVA;
    const headInLava =
      eyeId === ID_LAVA &&
      (this.getVoxelIdAtWorld(pFeetX, eyeCellY + 1, pFeetZ) === ID_LAVA || eyeFrac < 0.84);

    const wasInWater = this.playerInWater;
    const wasInLava = this.playerInLava;

    let touchingFire = feetId === ID_FIRE || torsoId === ID_FIRE || headId === ID_FIRE;
    if (!touchingFire && this.activeFireKeys.size > 0) {
      const pyBase = Math.floor(this.playerPos.y + 0.5);
      for (let dx = -1; dx <= 1 && !touchingFire; dx++) {
        for (let dz = -1; dz <= 1 && !touchingFire; dz++) {
          if (dx === 0 && dz === 0) continue;
          const fx = pFeetX + dx;
          const fz = pFeetZ + dz;
          if (
            this.getVoxelIdAtWorld(fx, pyBase, fz) === ID_FIRE ||
            this.getVoxelIdAtWorld(fx, pyBase + 1, fz) === ID_FIRE
          ) {
            if (Math.hypot(this.playerPos.x - (fx + 0.5), this.playerPos.z - (fz + 0.5)) < 0.85) {
              touchingFire = true;
            }
          }
        }
      }
    }

    this.playerInWater = inWater;
    this.playerHeadInWater = headInWater;
    this.playerInLava = inLava;
    this.playerHeadInLava = headInLava;

    // Realistic water entry splash audio & fall-velocity cushioning (no water particles)
    if (!wasInWater && inWater) {
      const splashIntensity = Math.min(1.6, Math.max(0.45, Math.abs(this.playerVel.y) / 8.5));
      gameAudio.playWaterSplash(splashIntensity);
      if (this.playerVel.y < -2.2) {
        this.playerVel.y *= 0.32;
      }
    }

    // Realistic molten lava entry sizzle & incandescent ember burst
    if (!wasInLava && inLava) {
      gameAudio.playLavaSizzle();
      this.spawnLavaSparkBurst(this.playerPos.x, this.playerPos.y + 0.5, this.playerPos.z, 10);
      if (this.playerVel.y < -1.5) {
        this.playerVel.y *= 0.28;
      }
    }

    if (inWater) {
      // Jumping into water immediately extinguishes flames with a burst of steam!
      if (this.playerOnFireTimer > 0.15) {
        this.spawnSteamPlume(this.playerPos.x, this.playerPos.y + 0.9, this.playerPos.z, 8);
        gameAudio.playLavaSizzle();
      }
      this.playerOnFireTimer = 0;
      this.playerFireDamageCooldown = 0;
    }

    // Underwater breath / oxygen meter & drowning
    if (headInWater && this.worldMode === 'survival') {
      this.playerOxygen = Math.max(0, this.playerOxygen - dt * 6.8);
      if (this.playerOxygen <= 0) {
        this.playerDrownCooldown -= dt;
        if (this.playerDrownCooldown <= 0) {
          this.playerDrownCooldown = 1.35;
          this.hurtCameraTimer = 0.24;
          gameAudio.playBubblePop();
          this.callbacks.onPlayerDamaged(10, 'Drowning');
        }
      }
    } else {
      this.playerOxygen = Math.min(100, this.playerOxygen + dt * 36);
      this.playerDrownCooldown = 0;
    }

    if (inLava) {
      // Jumping in lava catches player on fire & deals 3 hearts of damage immediately + every 1.0s until dead or escaped!
      this.playerOnFireTimer = 4.5;
      this.playerLavaDamageCooldown -= dt;
      if (this.playerLavaDamageCooldown <= 0) {
        this.playerLavaDamageCooldown = 1.0;
        this.hurtCameraTimer = 0.28;
        this.callbacks.onPlayerDamaged(30, 'Molten Lava');
      }
    } else {
      this.playerLavaDamageCooldown = 0;
    }

    if (touchingFire && !inWater) {
      // Touching a burning tree or fire catches player on fire & deals 3 hearts of damage!
      const wasBurning = this.playerOnFireTimer > 0.1;
      this.playerOnFireTimer = Math.max(this.playerOnFireTimer, 4.0);
      if (!wasBurning || this.playerFireDamageCooldown <= 0) {
        this.playerFireDamageCooldown = 1.2;
        this.hurtCameraTimer = 0.26;
        this.callbacks.onPlayerDamaged(30, 'Burning Tree Fire');
      }
    } else if (this.playerOnFireTimer > 0 && !inWater) {
      this.playerOnFireTimer = Math.max(0, this.playerOnFireTimer - dt);
      if (!inLava) {
        this.playerFireDamageCooldown -= dt;
        if (this.playerFireDamageCooldown <= 0 && this.playerOnFireTimer > 0.1) {
          this.playerFireDamageCooldown = 1.5;
          this.hurtCameraTimer = 0.22;
          this.callbacks.onPlayerDamaged(30, 'Fire');
        }
      }
    }

    const onFire = this.playerOnFireTimer > 0.05;
    const roundedOxygen = Math.round(this.playerOxygen);
    const hazardSig = `${inWater ? 1 : 0}${headInWater ? 1 : 0}${inLava ? 1 : 0}${headInLava ? 1 : 0}${onFire ? 1 : 0}:${roundedOxygen}`;
    if (hazardSig !== this.lastHazardSig) {
      this.lastHazardSig = hazardSig;
      this.callbacks.onPlayerHazardChanged?.({
        inWater,
        headInWater,
        inLava,
        headInLava,
        onFire,
        oxygen: roundedOxygen,
      });
    }

    // Hunger, FTB Modded Flight boost tiers (1x / 2x / 3.5x) & realistic fluid drag
    const flyingActive = this.mapType !== 'lobby' && this.flyAllowed && this.isFlying;
    const flightBoostMult =
      this.ftbFlightBoostTier === 3 ? 2.65 : this.ftbFlightBoostTier === 2 ? 1.75 : 1.0;
    const sprintingActive =
      !this.inputPaused &&
      !flyingActive &&
      !crouching &&
      !inWater &&
      !inLava &&
      !(this.hungerExhausted && this.worldMode === 'survival') &&
      (this.touchSprinting || (this.keys.has('ControlLeft') && this.keys.has('KeyW')));
    const sprintMult = sprintingActive ? 1.38 : 1.0;

    const activeMountSpec =
      this.isPlayerMounted && this.mountedKind && !flyingActive
        ? MOUNT_SPECS[this.mountedKind]
        : null;
    const mountSpeedMult = activeMountSpec ? activeMountSpec.speedMultiplier : 1.0;

    const baseMoveSpeed = flyingActive
      ? 8.8 * flightBoostMult
      : crouching
        ? 3.2
        : this.hungerExhausted && this.worldMode === 'survival'
          ? 4.1 * Math.min(1.2, mountSpeedMult)
          : 6.1 * sprintMult * mountSpeedMult;
    const fluidDrag = flyingActive
      ? 1.0
      : inLava
        ? 0.36
        : inWater
          ? activeMountSpec?.waterSkim
            ? 0.96
            : 0.72
          : 1.0;
    const moveSpeed = baseMoveSpeed * fluidDrag;

    let forwardInput = 0;
    let strafeInput = 0;
    if (!this.inputPaused) {
      if (this.keys.has('KeyW')) forwardInput += 1;
      if (this.keys.has('KeyS')) forwardInput -= 1;
      if (this.keys.has('KeyD')) strafeInput += 1;
      if (this.keys.has('KeyA')) strafeInput -= 1;
      forwardInput += Math.max(-1, Math.min(1, -this.touchMove.y * this.joystickSensitivity));
      strafeInput += Math.max(-1, Math.min(1, this.touchMove.x * this.joystickSensitivity));

      // Dedicated Right Look Thumbstick: smooth non-linear precision curve for fine aim + fast turns
      if (Math.abs(this.touchLookVel.x) > 0.001 || Math.abs(this.touchLookVel.y) > 0.001) {
        const curvedX =
          Math.sign(this.touchLookVel.x) * Math.pow(Math.abs(this.touchLookVel.x), 1.55);
        const curvedY =
          Math.sign(this.touchLookVel.y) * Math.pow(Math.abs(this.touchLookVel.y), 1.55);
        const stickYawRate = 3.2 * this.touchLookSensitivity;
        const stickPitchRate = 2.4 * this.touchLookSensitivity;
        this.yaw -= curvedX * stickYawRate * dt;
        this.pitch = Math.max(-1.48, Math.min(1.45, this.pitch - curvedY * stickPitchRate * dt));
      }

      // Crisp, fast Arrow-key camera look (left/right/up/down), scaled by look sensitivity
      const keyLookYawSpeed = 2.7 * this.mouseLookSensitivity;
      const keyLookPitchSpeed = 2.2 * this.mouseLookSensitivity;
      if (this.keys.has('ArrowLeft')) this.yaw += keyLookYawSpeed * dt;
      if (this.keys.has('ArrowRight')) this.yaw -= keyLookYawSpeed * dt;
      if (this.keys.has('ArrowUp')) {
        this.pitch = Math.min(1.45, this.pitch + keyLookPitchSpeed * dt);
      }
      if (this.keys.has('ArrowDown')) {
        this.pitch = Math.max(-1.48, this.pitch - keyLookPitchSpeed * dt);
      }
    }

    const inputLen = Math.hypot(forwardInput, strafeInput);
    if (inputLen > 1) {
      forwardInput /= inputLen;
      strafeInput /= inputLen;
    }

    // Subtle smooth FOV widening while auto-sprinting or riding a mount for crisp speed feel
    const targetFov =
      (sprintingActive || Boolean(activeMountSpec)) && inputLen > 0.3
        ? activeMountSpec
          ? 75.8
          : 74.5
        : 70;
    const nextFov = THREE.MathUtils.lerp(this.currentFov, targetFov, Math.min(1, dt * 10));
    if (Math.abs(nextFov - this.currentFov) > 0.04) {
      this.currentFov = nextFov;
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }

    // Subtle swimming cadence SFX (no water particles)
    if (inWater) {
      this.swimSoundCooldown -= dt;
      const activelySwimming = inputLen > 0.15 || (!this.inputPaused && this.keys.has('Space'));
      if (activelySwimming && this.swimSoundCooldown <= 0) {
        this.swimSoundCooldown = 0.44;
        gameAudio.playWaterSwim();
      }
    }

    // Flowing water current push along downhill water levels
    let currentX = 0;
    let currentZ = 0;
    if (inWater) {
      const sampleY = feetId === ID_WATER ? feetY : torsoY;
      const curRt = this.runtimeVoxels.get(voxelKey(pFeetX, sampleY, pFeetZ));
      const curLevel = curRt && curRt.id === ID_WATER ? curRt.level : 0;
      const checkDir = (dx: number, dz: number) => {
        const nid = this.getVoxelIdAtWorld(pFeetX + dx, sampleY, pFeetZ + dz);
        if (nid === ID_WATER) {
          const nrt = this.runtimeVoxels.get(voxelKey(pFeetX + dx, sampleY, pFeetZ + dz));
          const nlvl = nrt && nrt.id === ID_WATER ? nrt.level : 0;
          if (nlvl > curLevel) {
            currentX += dx;
            currentZ += dz;
          } else if (nlvl < curLevel) {
            currentX -= dx * 0.5;
            currentZ -= dz * 0.5;
          }
        }
      };
      checkDir(1, 0);
      checkDir(-1, 0);
      checkDir(0, 1);
      checkDir(0, -1);
      const cLen = Math.hypot(currentX, currentZ);
      if (cLen > 0.01) {
        currentX = (currentX / cLen) * 1.65;
        currentZ = (currentZ / cLen) * 1.65;
      }
    }

    _vForward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    _vRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    // Apply kinetic Flux Dash impulse with smooth exponential decay
    let dashStepX = 0;
    let dashStepZ = 0;
    if (this.dashTimeLeft > 0) {
      this.dashTimeLeft = Math.max(0, this.dashTimeLeft - dt);
      dashStepX = this.dashVelX * dt;
      dashStepZ = this.dashVelZ * dt;
      const dampFactor = Math.exp(-5.5 * dt);
      this.dashVelX *= dampFactor;
      this.dashVelZ *= dampFactor;
      if (this.dashTimeLeft <= 0) {
        this.dashVelX = 0;
        this.dashVelZ = 0;
      }
    }

    const moveX =
      ((_vForward.x * forwardInput + _vRight.x * strafeInput) * moveSpeed * this.moveSpeedMultiplier +
        currentX) *
        dt +
      dashStepX;
    const moveZ =
      ((_vForward.z * forwardInput + _vRight.z * strafeInput) * moveSpeed * this.moveSpeedMultiplier +
        currentZ) *
        dt +
      dashStepZ;
    this.lastPlayerHorizSpeed = Math.hypot(moveX, moveZ) / Math.max(0.001, dt);

    // Slim 0.42-block width (r = 0.21) so the character easily fits inside any 1x1 block hole
    // without catching on walls or triggering phantom auto-step jumps.
    const r = 0.21;
    const currentlyUnderOneBlockCeiling = this.isFootprintBlockedAt(
      this.playerPos.x,
      this.playerPos.y + 1.05,
      this.playerPos.z,
      r
    );

    const nextX = this.playerPos.x + moveX;
    const lockedClaimX = this.getLockedClaimAt(nextX, this.playerPos.z);
    if (lockedClaimX) {
      const nowMs = performance.now();
      if (nowMs - this.lastLockedBumpMs > 2200) {
        this.lastLockedBumpMs = nowMs;
        this.callbacks.onLockedClaimBump?.(lockedClaimX);
      }
    }
    const canTryAutoStep =
      this.autoStepAssistEnabled &&
      this.onGround &&
      !flyingActive &&
      !crouching &&
      !currentlyUnderOneBlockCeiling &&
      !inWater &&
      !inLava &&
      inputLen > 0.2;
    let steppedThisFrame = false;

    const blockedX =
      Boolean(lockedClaimX) ||
      this.isFootprintBlockedAt(nextX, this.playerPos.y + 0.12, this.playerPos.z, r) ||
      this.isFootprintBlockedAt(nextX, this.playerPos.y + 0.78, this.playerPos.z, r) ||
      (!crouching &&
        !currentlyUnderOneBlockCeiling &&
        this.isFootprintBlockedAt(nextX, this.playerPos.y + 1.45, this.playerPos.z, r));
    if (!blockedX) {
      this.playerPos.x = nextX;
    } else if (canTryAutoStep && !lockedClaimX) {
      const stepY = Math.floor(this.playerPos.y) + 1.01;
      const headroomClear =
        !this.isFootprintBlockedAt(this.playerPos.x, stepY + 1.45, this.playerPos.z, r);
      const stepTargetClear =
        !this.isFootprintBlockedAt(nextX, stepY + 0.12, this.playerPos.z, r) &&
        !this.isFootprintBlockedAt(nextX, stepY + 0.78, this.playerPos.z, r) &&
        !this.isFootprintBlockedAt(nextX, stepY + 1.45, this.playerPos.z, r);
      if (headroomClear && stepTargetClear) {
        const deltaY = stepY - this.playerPos.y;
        this.playerPos.y = stepY;
        this.playerPos.x = nextX;
        this.playerVel.y = Math.max(0, this.playerVel.y);
        this.stepSmoothOffsetY = Math.max(-1.0, this.stepSmoothOffsetY - deltaY);
        steppedThisFrame = true;
      }
    }

    const nextZ = this.playerPos.z + moveZ;
    const lockedClaimZ = this.getLockedClaimAt(this.playerPos.x, nextZ);
    if (lockedClaimZ) {
      const nowMs = performance.now();
      if (nowMs - this.lastLockedBumpMs > 2200) {
        this.lastLockedBumpMs = nowMs;
        this.callbacks.onLockedClaimBump?.(lockedClaimZ);
      }
    }
    const blockedZ =
      Boolean(lockedClaimZ) ||
      this.isFootprintBlockedAt(this.playerPos.x, this.playerPos.y + 0.12, nextZ, r) ||
      this.isFootprintBlockedAt(this.playerPos.x, this.playerPos.y + 0.78, nextZ, r) ||
      (!crouching &&
        !currentlyUnderOneBlockCeiling &&
        this.isFootprintBlockedAt(this.playerPos.x, this.playerPos.y + 1.45, nextZ, r));
    if (!blockedZ) {
      this.playerPos.z = nextZ;
    } else if (canTryAutoStep && !steppedThisFrame && !lockedClaimZ) {
      const stepY = Math.floor(this.playerPos.y) + 1.01;
      const headroomClear =
        !this.isFootprintBlockedAt(this.playerPos.x, stepY + 1.45, this.playerPos.z, r);
      const stepTargetClear =
        !this.isFootprintBlockedAt(this.playerPos.x, stepY + 0.12, nextZ, r) &&
        !this.isFootprintBlockedAt(this.playerPos.x, stepY + 0.78, nextZ, r) &&
        !this.isFootprintBlockedAt(this.playerPos.x, stepY + 1.45, nextZ, r);
      if (headroomClear && stepTargetClear) {
        const deltaY = stepY - this.playerPos.y;
        this.playerPos.y = stepY;
        this.playerPos.z = nextZ;
        this.playerVel.y = Math.max(0, this.playerVel.y);
        this.stepSmoothOffsetY = Math.max(-1.0, this.stepSmoothOffsetY - deltaY);
      }
    }

    // 1x1 Vertical Hole Drop-In Assist: ONLY when the cell directly below the player's feet is an enclosed hole
    // (open center surrounded by at least 2 adjacent solid rim blocks) and the player is not jumping upward,
    // gently guide their footprint away from the rim so they drop cleanly into the 1-block shaft.
    if (!flyingActive && this.playerVel.y <= 0.1) {
      const cellX = Math.floor(this.playerPos.x);
      const cellZ = Math.floor(this.playerPos.z);
      const belowY = Math.floor(this.playerPos.y - 0.08);
      const holeCenterOpen =
        !this.isBlockedAt(cellX + 0.5, belowY + 0.5, cellZ + 0.5) &&
        !this.isBlockedAt(cellX + 0.5, this.playerPos.y + 0.25, cellZ + 0.5);
      if (
        holeCenterOpen &&
        this.isFootprintBlockedAt(this.playerPos.x, belowY + 0.5, this.playerPos.z, r)
      ) {
        let rimCount = 0;
        if (this.isBlockedAt(cellX + 1.5, belowY + 0.5, cellZ + 0.5)) rimCount++;
        if (this.isBlockedAt(cellX - 0.5, belowY + 0.5, cellZ + 0.5)) rimCount++;
        if (this.isBlockedAt(cellX + 0.5, belowY + 0.5, cellZ + 1.5)) rimCount++;
        if (this.isBlockedAt(cellX + 0.5, belowY + 0.5, cellZ - 0.5)) rimCount++;
        if (rimCount >= 2) {
          const targetCenterX = cellX + 0.5;
          const targetCenterZ = cellZ + 0.5;
          const pull = Math.min(1, dt * 12);
          this.playerPos.x += (targetCenterX - this.playerPos.x) * pull;
          this.playerPos.z += (targetCenterZ - this.playerPos.z) * pull;
        }
      }
    }

    // If player is somehow already inside a locked claim (e.g. owner just placed claim or removed them from Trusted list), smoothly eject them outside the nearest border
    const insideLocked = this.getLockedClaimAt(this.playerPos.x, this.playerPos.z);
    if (insideLocked) {
      const { sizeX, sizeZ } = getClaimDimensions(insideLocked);
      const dLeft = Math.abs(this.playerPos.x - insideLocked.minX);
      const dRight = Math.abs(insideLocked.minX + sizeX - this.playerPos.x);
      const dNorth = Math.abs(this.playerPos.z - insideLocked.minZ);
      const dSouth = Math.abs(insideLocked.minZ + sizeZ - this.playerPos.z);
      const minD = Math.min(dLeft, dRight, dNorth, dSouth);
      if (minD === dLeft) this.playerPos.x = insideLocked.minX - 0.55;
      else if (minD === dRight) this.playerPos.x = insideLocked.minX + sizeX + 0.55;
      else if (minD === dNorth) this.playerPos.z = insideLocked.minZ - 0.55;
      else this.playerPos.z = insideLocked.minZ + sizeZ + 0.55;
      const nowMs = performance.now();
      if (nowMs - this.lastLockedBumpMs > 2200) {
        this.lastLockedBumpMs = nowMs;
        this.callbacks.onLockedClaimBump?.(insideLocked);
      }
    }

    // Detect if the player is inside a 1-block-tall opening (ceiling block right above the 1-block gap)
    const inOneBlockHole = this.isFootprintBlockedAt(
      this.playerPos.x,
      this.playerPos.y + 1.05,
      this.playerPos.z,
      r
    );

    if (flyingActive) {
      const ascend = !this.inputPaused && (this.keys.has('Space') || this.touchFlyUp);
      const descend =
        !this.inputPaused &&
        (this.keys.has('ShiftLeft') ||
          this.keys.has('ShiftRight') ||
          this.keys.has('KeyC') ||
          this.touchCrouching ||
          this.touchFlyDown);
      const verticalSpeed = this.ftbFlightBoostTier === 3 ? 11.5 : this.ftbFlightBoostTier === 2 ? 9.2 : 7.6;
      if (ascend && !descend) {
        this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, verticalSpeed, 14, dt);
      } else if (descend && !ascend) {
        this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, -verticalSpeed, 14, dt);
      } else if (this.ftbHoverEnabled || this.ftbFlightSource === 'angel_ring' || this.ftbFlightSource === 'draconic_chestplate' || this.ftbFlightSource === 'creative_ring') {
        // Angel Ring / Hover Lock holds exact altitude with zero vertical drift
        this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, 0, 18, dt);
        if (Math.abs(this.playerVel.y) < 0.04) this.playerVel.y = 0;
      } else {
        // Flux Jetpack with Hover Mode OFF drifts gently downward when thrusters are idle
        this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, -1.85, 6, dt);
      }
      if (this.ftbFlightSource === 'flux_jetpack' && (ascend || Math.abs(forwardInput) > 0.1 || Math.abs(strafeInput) > 0.1)) {
        this.jetpackDrainAccum += dt * (this.ftbFlightBoostTier * 14);
        if (this.jetpackDrainAccum >= 5) {
          const spent = Math.floor(this.jetpackDrainAccum);
          this.jetpackDrainAccum -= spent;
          this.jetpackEnergy = Math.max(0, this.jetpackEnergy - spent);
          this.callbacks.onConsumeJetpackFe?.(spent);
        }
      }
      this.onGround = false;
    } else if (inWater) {
      if (!this.inputPaused && this.keys.has('Space')) {
        this.playerVel.y = Math.min(4.4, this.playerVel.y + 16.5 * dt);
        this.onGround = false;
      } else if (activeMountSpec?.waterSkim && !crouching) {
        // Shadow Strider & Aether Glider skim cleanly across water surfaces
        this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, 1.4, 8, dt);
      } else if (!headInWater && feetId === ID_WATER && torsoId === ID_WATER && !crouching) {
        // Gentle surface buoyancy bob when floating chest-deep
        this.playerVel.y = THREE.MathUtils.damp(
          this.playerVel.y,
          Math.sin(this.elapsed * 3.1) * 0.28,
          4.5,
          dt
        );
      } else {
        this.playerVel.y = Math.max(-2.1, this.playerVel.y - 4.8 * dt);
      }
    } else if (inLava) {
      if (!this.inputPaused && this.keys.has('Space')) {
        this.playerVel.y = Math.min(3.1, this.playerVel.y + 11.5 * dt);
        this.onGround = false;
      } else {
        // Thick, syrupy molten magma sinking
        this.playerVel.y = Math.max(-1.45, this.playerVel.y - 5.2 * dt);
      }
    } else {
      if (!this.inputPaused && this.keys.has('Space') && this.onGround) {
        this.playerVel.y = 7.4 * (activeMountSpec ? activeMountSpec.jumpMultiplier : 1.0);
        this.onGround = false;
      } else if (
        this.mapType !== 'lobby' &&
        !this.inputPaused &&
        this.keys.has('Space') &&
        !this.onGround &&
        this.backEquipment === 'flux_jetpack' &&
        this.jetpackEnergy > 0
      ) {
        // Flux-Powered Jetpack vertical lift
        this.playerVel.y = Math.min(6.4, this.playerVel.y + 34 * dt);
        this.jetpackDrainAccum += dt * 45;
        if (this.jetpackDrainAccum >= 5) {
          const spent = Math.floor(this.jetpackDrainAccum);
          this.jetpackDrainAccum -= spent;
          this.jetpackEnergy = Math.max(0, this.jetpackEnergy - spent);
          this.callbacks.onConsumeJetpackFe?.(spent);
        }
      } else if (
        this.mapType !== 'lobby' &&
        !this.inputPaused &&
        this.keys.has('Space') &&
        !this.onGround &&
        this.backEquipment === 'hang_glider' &&
        this.playerVel.y < -1.55
      ) {
        // Skyblock Hang Glider smooth slow-descent
        this.playerVel.y = -1.55;
      } else if (
        activeMountSpec?.glideFall &&
        !this.onGround &&
        this.playerVel.y < -2.05
      ) {
        // Aether Drake Glider feather-glide descent
        this.playerVel.y = -2.05;
      } else {
        this.playerVel.y = Math.max(-22, this.playerVel.y - 20 * dt);
      }
    }
    const nextY = Math.min(WORLD_MAX_Y - 2, this.playerPos.y + this.playerVel.y * dt);

    if (this.playerVel.y <= 0) {
      if (this.isFootprintBlockedAt(this.playerPos.x, nextY, this.playerPos.z, r)) {
        this.playerPos.y = Math.floor(nextY) + 1;
        this.playerVel.y = 0;
        this.onGround = true;
        if (this.isFlying) {
          this.isFlying = false;
          this.touchFlyUp = false;
          this.touchFlyDown = false;
          this.callbacks.onFlyingChanged?.(false);
        }
      } else {
        this.playerPos.y = nextY;
        this.onGround = false;
      }
    } else {
      const headHeight = inOneBlockHole ? 0.85 : crouching && !flyingActive ? 1.38 : 1.72;
      if (this.isFootprintBlockedAt(this.playerPos.x, nextY + headHeight, this.playerPos.z, r)) {
        this.playerVel.y = 0;
      } else {
        this.playerPos.y = nextY;
      }
    }

    if (this.mapType === 'lobby' && this.playerPos.y < -8) {
      this.playerPos.set(LOBBY_SPAWN.x, LOBBY_SPAWN.y, LOBBY_SPAWN.z);
      this.playerVel.set(0, 0, 0);
      this.onGround = false;
    } else if (this.mapType === 'oneblock' && this.playerPos.y < -28) {
      this.playerPos.set(0.5, 2.3, 0.5);
      this.playerVel.set(0, 0, 0);
      this.onGround = false;
      this.callbacks.onSkyblockVoidRescue?.();
    } else if (this.mapType === 'skyblock' && this.playerPos.y < -36) {
      const ownClaim =
        this.claims.find((c) => c.ownerId === this.localUid) || this.claims[0] || null;
      const rx = ownClaim ? ownClaim.minX + (ownClaim.sizeX || 24) / 2 + 0.5 : 0.5;
      const rz = ownClaim ? ownClaim.minZ + (ownClaim.sizeZ || 24) / 2 + 0.5 : 0.5;
      this.playerPos.set(rx, 2.2, rz);
      this.playerVel.set(0, 0, 0);
      this.onGround = false;
      this.callbacks.onSkyblockVoidRescue?.();
    } else if (this.playerPos.y < WORLD_MIN_Y + 1) {
      const safeY = this.getSurfaceYCached(Math.floor(this.playerPos.x), Math.floor(this.playerPos.z)) + 2;
      this.playerPos.y = safeY;
      this.playerVel.y = 0;
    }

    // Stream 12x12 chunks lazily & keep shadow frustum centered on player
    this.updateActiveChunks(false);
    this.updateShadowTarget();

    this.playerRig.position.copy(this.playerPos);
    this.playerRig.rotation.y = this.yaw + Math.PI;
    const targetScaleY = inOneBlockHole ? 0.54 : crouching ? 0.84 : 1;
    this.playerRig.scale.set(
      1,
      THREE.MathUtils.lerp(this.playerRig.scale.y, targetScaleY, Math.min(1, dt * 16)),
      1
    );

    // Advance walking bob phase when moving
    if (inputLen > 0.05 && this.onGround) {
      this.walkCyclePhase += dt * (crouching || inOneBlockHole ? 6.5 : 10.5);
    } else {
      this.walkCyclePhase += dt * 1.6;
    }

    if (this.swingAnim > 0) {
      this.swingAnim = Math.max(0, this.swingAnim - dt * 4.8);
    }
    if (this.shieldBlockAnim > 0) {
      this.shieldBlockAnim = Math.max(0, this.shieldBlockAnim - dt * 3.4);
    }
    const hasOffhandShield = this.playerEquipmentVisuals.offhandItemId === 'shield';
    const targetShieldRaise =
      hasOffhandShield && (crouching || this.shieldBlockAnim > 0) ? 1 : 0;
    this.shieldRaiseLerp = THREE.MathUtils.damp(this.shieldRaiseLerp, targetShieldRaise, 14, dt);
    const blockKick = Math.sin(this.shieldBlockAnim * Math.PI);

    const swingWave = Math.sin(this.swingAnim * Math.PI);
    if (this.playerRightArm) {
      this.playerRightArm.rotation.x = -swingWave * 1.45;
      this.playerRightArm.rotation.z = -swingWave * 0.28;
    }
    if (this.playerLeftArm) {
      if (hasOffhandShield) {
        this.playerLeftArm.rotation.x = -0.22 - this.shieldRaiseLerp * 0.62 - blockKick * 0.22;
        this.playerLeftArm.rotation.y = 0.14 + this.shieldRaiseLerp * 0.42;
        this.playerLeftArm.rotation.z = -0.06 - this.shieldRaiseLerp * 0.18;
      } else {
        this.playerLeftArm.rotation.set(0, 0, 0);
      }
    }

    // First-person held tool viewmodel animation (idle breathing + walk bob + Minecraft chop/sweep arc)
    if (this.fpHandGroup.visible) {
      const bobX = Math.cos(this.walkCyclePhase) * (inputLen > 0.05 ? 0.024 : 0.004);
      const bobY = Math.abs(Math.sin(this.walkCyclePhase)) * (inputLen > 0.05 ? 0.028 : 0.006);
      const sneakDrop = crouching || inOneBlockHole ? -0.04 : 0;

      this.fpHandGroup.position.set(
        0.42 + bobX - swingWave * 0.16,
        -0.34 - bobY + sneakDrop - swingWave * 0.08,
        -0.56 - swingWave * 0.18
      );
      this.fpHandGroup.rotation.set(
        0.08 - swingWave * 1.25,
        -0.24 + swingWave * 0.55,
        0.05 + swingWave * 0.42
      );
    }

    // First-person offhand Oak & Iron Shield viewmodel (resting bottom-left -> raised inward when crouching/blocking)
    if (this.fpOffhandGroup && this.fpOffhandGroup.visible) {
      const sBobX = Math.cos(this.walkCyclePhase + 0.5) * (inputLen > 0.05 ? 0.016 : 0.003);
      const sBobY = Math.abs(Math.sin(this.walkCyclePhase + 0.5)) * (inputLen > 0.05 ? 0.02 : 0.004);
      const raise = this.shieldRaiseLerp;
      this.fpOffhandGroup.position.set(
        -0.46 - sBobX + raise * 0.18 + blockKick * 0.03,
        -0.34 - sBobY + raise * 0.13 + blockKick * 0.02,
        -0.58 + raise * 0.09 + blockKick * 0.05
      );
      this.fpOffhandGroup.rotation.set(
        0.06 - raise * 0.1 - blockKick * 0.14,
        0.34 + raise * 0.28 + blockKick * 0.12,
        -0.06 - raise * 0.14
      );
    }

    // 3D melee slash arc fade-out
    if (this.slashArcTimer > 0) {
      this.slashArcTimer = Math.max(0, this.slashArcTimer - dt);
      const slashRatio = this.slashArcTimer / 0.24;
      const mat = this.slashArcMesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(slashRatio * Math.PI) * 0.85;
      const sc = 0.75 + (1 - slashRatio) * 0.65;
      this.slashArcMesh.scale.set(sc, sc, 1);
      if (this.slashArcTimer === 0) {
        this.slashArcMesh.visible = false;
      }
    }

    if (this.hurtCameraTimer > 0) {
      this.hurtCameraTimer = Math.max(0, this.hurtCameraTimer - dt);
    }
    const hurtRoll = this.hurtCameraTimer > 0 ? Math.sin((this.hurtCameraTimer / 0.28) * Math.PI) * 0.065 : 0;

    const targetEyeHeight = inOneBlockHole ? 0.76 : crouching ? 1.32 : 1.62;
    this.currentEyeHeight = THREE.MathUtils.lerp(
      this.currentEyeHeight,
      targetEyeHeight,
      Math.min(1, dt * 16)
    );
    if (Math.abs(this.stepSmoothOffsetY) > 0.002) {
      this.stepSmoothOffsetY = THREE.MathUtils.lerp(this.stepSmoothOffsetY, 0, Math.min(1, dt * 15));
    } else {
      this.stepSmoothOffsetY = 0;
    }
    const eyeY = this.playerPos.y + this.currentEyeHeight + this.stepSmoothOffsetY;
    if (this.cameraMode === 'first') {
      this.camera.position.set(this.playerPos.x, eyeY, this.playerPos.z);
      // Direct YXZ Euler rotation: zero look latency & clean up/down range + subtle hurt roll when hit
      this.camera.rotation.set(this.pitch, this.yaw, hurtRoll);
    } else {
      const dist = 5.4;
      _vCamPos.set(
        this.playerPos.x + Math.sin(this.yaw) * Math.cos(this.pitch) * dist,
        eyeY + 1.2 - Math.sin(this.pitch) * 3.0,
        this.playerPos.z + Math.cos(this.yaw) * Math.cos(this.pitch) * dist
      );
      // Instant orbital camera follow (no sluggish trailing behind mouse turns)
      this.camera.position.copy(_vCamPos);
      _vCamTarget.set(this.playerPos.x, eyeY + 0.1, this.playerPos.z);
      this.camera.lookAt(_vCamTarget);
    }

    // Only emit movement callback when player actually moved/rotated (eliminates idle React re-renders)
    const now = performance.now();
    if (now - this.lastMoveBroadcast > 110) {
      const rx = Math.round(this.playerPos.x * 100) / 100;
      const ry = Math.round(this.playerPos.y * 100) / 100;
      const rz = Math.round(this.playerPos.z * 100) / 100;
      const ryaw = Math.round(this.yaw * 100) / 100;
      const moved =
        Number.isNaN(this.lastSentPos.x) ||
        Math.abs(rx - this.lastSentPos.x) > 0.03 ||
        Math.abs(ry - this.lastSentPos.y) > 0.03 ||
        Math.abs(rz - this.lastSentPos.z) > 0.03 ||
        Math.abs(ryaw - this.lastSentPos.yaw) > 0.03 ||
        crouching !== this.lastSentPos.crouching;

      if (moved) {
        this.lastMoveBroadcast = now;
        this.lastSentPos.x = rx;
        this.lastSentPos.y = ry;
        this.lastSentPos.z = rz;
        this.lastSentPos.yaw = ryaw;
        this.lastSentPos.crouching = crouching;
        this.callbacks.onPlayerMove(rx, ry, rz, ryaw, crouching);
      }
    }
  }

  private hasSolidRoofAbove(wx: number, wy: number, wz: number): boolean {
    const maxCheck = Math.min(WORLD_MAX_Y, wy + 12);
    for (let y = wy + 2; y <= maxCheck; y++) {
      const id = this.getVoxelIdAtWorld(wx, y, wz);
      if (!isTransparentId(id)) return true;
    }
    return false;
  }

  /**
   * Returns true if a non-boss hostile mob is exposed to Overworld daytime sunlight
   * (never true for World Bosses, never true at night, never true in rain/water or under a solid roof).
   */
  private isMobExposedToDaylight(mob: HostileMob): boolean {
    if (mob.isBoss) return false;
    if (this.isNight) return false;
    if (this.activeDimension !== 'overworld') return false;
    if (this.weatherKind === 'light_rain') return false;
    const mobSpec = HOSTILE_MOB_SPECS[mob.kind as RegularHostileMobKind];
    if (mobSpec && !mobSpec.burnsInSunlight) return false;
    const mx = Math.floor(mob.x);
    const my = Math.floor(mob.y);
    const mz = Math.floor(mob.z);
    const feetId = this.getVoxelIdAtWorld(mx, my, mz);
    if (feetId === ID_WATER) return false;
    return !this.hasSolidRoofAbove(mx, my, mz);
  }

  /**
   * Strictly checks whether world coordinate (wx, wy, wz) is a DARK, UNLIT area suitable for hostile mob spawning:
   * - Must be Night OR under a solid cave roof
   * - Must NOT be within 8 blocks of any placed Torch
   * - Must NOT be within 5.5 blocks of any active/placed machine (Solar Panel, Miner, Beacon, Boiler, etc.)
   * - Must NOT be within 5 blocks of any glowing Lava, Fire, or natural Torch voxel
   */
  private isDarkUnlitForMobSpawn(wx: number, wy: number, wz: number): boolean {
    const bx = Math.floor(wx);
    const by = Math.floor(wy);
    const bz = Math.floor(wz);

    const hasRoof = this.hasSolidRoofAbove(bx, by, bz);
    if (!this.isNight && !hasRoof) {
      return false;
    }

    if (isProtectedByTorch(this.torchPositions, wx, wz, wy)) {
      return false;
    }

    // Check proximity to placed machines (Solar Panels, Auto Miners, Beacons, Boilers, etc. emit work light)
    const machRadiusSq = 5.5 * 5.5;
    for (let i = 0; i < this.machines.length; i++) {
      const m = this.machines[i];
      if ((m.dimensionId || 'overworld') !== this.activeDimension) continue;
      const dx = m.x + 0.5 - wx;
      const dy = m.y + 0.5 - wy;
      const dz = m.z + 0.5 - wz;
      if (dx * dx + dy * dy + dz * dz <= machRadiusSq) {
        return false;
      }
    }

    // Check 3D voxel neighborhood for natural Torches, exposed Lava, or Fire
    for (let dy = -3; dy <= 3; dy++) {
      for (let dz = -5; dz <= 5; dz++) {
        for (let dx = -5; dx <= 5; dx++) {
          if (dx * dx + dy * dy + dz * dz > 25) continue;
          const vid = this.getVoxelIdAtWorld(bx + dx, by + dy, bz + dz);
          if (vid === ID_TORCH || vid === ID_LAVA || vid === ID_FIRE) {
            return false;
          }
        }
      }
    }

    return true;
  }

  private findDarkCaveFloor(wx: number, wz: number, nearY: number): number | null {
    const minY = Math.max(WORLD_MIN_Y + 1, Math.floor(nearY) - 5);
    const maxY = Math.min(WORLD_MAX_Y - 2, Math.floor(nearY) + 4);
    for (let y = minY; y <= maxY; y++) {
      const floorId = this.getVoxelIdAtWorld(wx, y - 1, wz);
      const feetId = this.getVoxelIdAtWorld(wx, y, wz);
      const headId = this.getVoxelIdAtWorld(wx, y + 1, wz);
      if (
        !isTransparentId(floorId) &&
        feetId === ID_AIR &&
        headId === ID_AIR &&
        this.hasSolidRoofAbove(wx, y, wz)
      ) {
        return y;
      }
    }
    return null;
  }

  private removeMobById(mobId: string) {
    this.mobs = this.mobs.filter((m) => m.id !== mobId);
    const mesh = this.mobMeshes.get(mobId);
    if (mesh) {
      this.mobsGroup.remove(mesh);
      disposeObject3D(mesh);
      this.mobMeshes.delete(mobId);
    }
  }

  private updateSurvivalMobs(dt: number) {
    if (this.worldMode !== 'survival' || this.mapType === 'lobby') {
      if (this.mobs.length > 0) this.clearMobs();
      return;
    }

    const now = performance.now();

    // Helper: authoritative Safe Zone test (Starter Town, Peaceful Villages, Claims, Torch light)
    const isCoordSafe = (x: number, y: number, z: number, townBuffer = 0): boolean => {
      if (this.mapType === 'lobby') return true;
      const isVoidMap = this.mapType === 'skyblock' || this.mapType === 'oneblock';
      if (!isVoidMap && this.activeDimension === 'overworld') {
        if (Math.hypot(x, z) <= SPAWN_TOWN_RADIUS + 1.5 + townBuffer) {
          return true;
        }
        const townDirect = findTownAtCoord(this.seed, x, z, this.mapType);
        if (townDirect && townDirect.nonPvp && !townDirect.isHardVillage) {
          return true;
        }
        for (let ti = 0; ti < this.towns.length; ti++) {
          const t = this.towns[ti];
          if (!t.nonPvp || t.isHardVillage) continue;
          const r = t.radius + townBuffer;
          const tdx = x - t.centerX;
          const tdz = z - t.centerZ;
          if (tdx * tdx + tdz * tdz <= r * r) {
            return true;
          }
        }
      }
      if (!isVoidMap && findClaimAt(this.claims, x, z)) {
        return true;
      }
      if (isProtectedByTorch(this.torchPositions, x, z, y)) {
        return true;
      }
      return false;
    };

    // 1. Evaluate safe zones & daytime sunlight burning for existing mobs
    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const mob = this.mobs[i];
      if ((mob.deathTimer ?? 0) > 0) continue;

      if ((this.mapType === 'skyblock' || this.mapType === 'oneblock') && mob.y < -30) {
        this.removeMobById(mob.id);
        continue;
      }

      const mx = Math.floor(mob.x);
      const my = Math.floor(mob.y);
      const mz = Math.floor(mob.z);
      const inSafeZone = isCoordSafe(mob.x, mob.y, mob.z, 1.0);

      // Hostile mobs cannot exist inside peaceful towns, claims, or torch-lit safe zones.
      if (!mob.isBoss) {
        if (inSafeZone) {
          this.removeMobById(mob.id);
          continue;
        }
        const sunlit = this.isMobExposedToDaylight(mob);
        mob.burningInSunlight = sunlit;
        if (sunlit) {
          if (mob.sunBurnCooldown === undefined) {
            mob.sunBurnCooldown = 0.35;
          } else {
            mob.sunBurnCooldown -= dt;
          }
          if (mob.sunBurnCooldown <= 0) {
            mob.sunBurnCooldown = 0.55;
            const burnDmg = Math.max(12, Math.ceil(mob.maxHp * 0.24));
            mob.hp = Math.max(0, mob.hp - burnDmg);
            mob.hurtTimer = 0.26;
            if (mob.hp <= 0) {
              mob.deathTimer = 0.001;
            }
          }
        } else {
          mob.sunBurnCooldown = undefined;
        }
      } else {
        mob.burningInSunlight = false;
        // Repel bosses if they ever stray into a safe zone
        if (inSafeZone) {
          mob.aoeWindup = 0;
          const bossRing = this.mobMeshes.get(mob.id)?.getObjectByName('bossAoeRing');
          if (bossRing) bossRing.visible = false;
          const outLen = Math.max(0.1, Math.hypot(mob.x, mob.z));
          mob.x += (mob.x / outLen) * Math.max(1.5, dt * 6);
          mob.z += (mob.z / outLen) * Math.max(1.5, dt * 6);
        }
      }

      // Mechanical Mob Grinder blades slice nearby hostile mobs within 5.5 blocks!
      if (!mob.isBoss && this.grid) {
        for (let mi = 0; mi < this.machines.length; mi++) {
          const mach = this.machines[mi];
          if (mach.kind !== 'mob_grinder' || !this.grid.machinePowered[mach.id]) continue;
          const distSq =
            (mob.x - (mach.x + 0.5)) ** 2 +
            (mob.y - mach.y) ** 2 +
            (mob.z - (mach.z + 0.5)) ** 2;
          if (distSq <= 5.5 * 5.5) {
            mob.sunBurnCooldown = (mob.sunBurnCooldown ?? 0) - dt;
            if ((mob.sunBurnCooldown ?? 0) <= 0) {
              mob.sunBurnCooldown = 0.45;
              mob.hp = Math.max(0, mob.hp - 36);
              mob.hurtTimer = 0.28;
              if (mob.hp <= 0) {
                mob.deathTimer = 0.001;
              }
            }
            break;
          }
        }
      }

      // Environmental Lava & Fire burn damage for mobs (excluding fire-native Basalt Kiln-Brutes & Pyroclast Sovereign)
      if (mob.kind !== 'slag_golem' && mob.kind !== 'boss_cinder_colossus') {
        const mobFeetId = this.getVoxelIdAtWorld(mx, my, mz);
        if (mobFeetId === ID_LAVA || mobFeetId === ID_FIRE) {
          mob.sunBurnCooldown = (mob.sunBurnCooldown ?? 0) - dt;
          if ((mob.sunBurnCooldown ?? 0) <= 0) {
            mob.sunBurnCooldown = 0.65;
            mob.hp = Math.max(0, mob.hp - (mobFeetId === ID_LAVA ? 24 : 16));
            mob.hurtTimer = 0.28;
            if (mob.hp <= 0) {
              mob.deathTimer = 0.001;
            }
          }
        }
      }
    }

    // 1b. Auto-spawn dimension World Boss when player approaches its Arena (disabled on void-island maps)
    if (!isVoidMapType(this.mapType)) {
      for (const spec of WORLD_BOSS_LIST) {
        if (spec.dimensionId !== this.activeDimension) continue;
        const respawnAt = this.bossRespawnAt.get(spec.id) || 0;
        if (Date.now() < respawnAt) continue;
        const exists = this.mobs.some((m) => m.isBoss && m.bossId === spec.id && (m.deathTimer ?? 0) <= 0);
        if (exists) continue;
        const distToArena = Math.hypot(this.playerPos.x - spec.arenaX, this.playerPos.z - spec.arenaZ);
        if (distToArena <= 28) {
          const by = getDimensionSurfaceHeight(this.seed, spec.arenaX, spec.arenaZ, spec.dimensionId, this.mapType) + 1;
          this.spawnWorldBoss(spec.id, spec.arenaX + 0.5, by, spec.arenaZ + 0.5);
        }
      }
    }

    // 1c. Auto-spawn Hard Raid Village Elite Defenders ONLY in dark unlit areas (at night or under a dark roof away from torches)
    if (
      !isVoidMapType(this.mapType) &&
      this.activeDimension === 'overworld' &&
      now - this.lastMobSpawnCheck > 3200 &&
      this.mobs.length < 8
    ) {
      for (const town of this.towns) {
        if (!town.isHardVillage) continue;
        const distToVillage = Math.hypot(this.playerPos.x - town.centerX, this.playerPos.z - town.centerZ);
        if (distToVillage > 38) continue;
        let defendersHere = 0;
        for (const m of this.mobs) {
          if ((m.deathTimer ?? 0) > 0) continue;
          if (Math.hypot(m.x - town.centerX, m.z - town.centerZ) <= town.radius + 8) {
            defendersHere++;
          }
        }
        if (defendersHere < 3) {
          const angle = Math.random() * Math.PI * 2;
          const r = 3.5 + Math.random() * 6.5;
          const sx = Math.round(town.centerX + Math.cos(angle) * r);
          const sz = Math.round(town.centerZ + Math.sin(angle) * r);
          const sy = this.getSurfaceYCached(sx, sz) + 1;
          if (!this.isDarkUnlitForMobSpawn(sx + 0.5, sy, sz + 0.5)) continue;
          this.lastMobSpawnCheck = now;
          const biomeId = getBiomeIdAt(this.seed, sx, sz);
          const defKind = pickHostileMobForLocation(this.seed, sx, sz, 'overworld');
          if (!canMobSpawnInBiome(defKind, biomeId, 'overworld')) continue;
          const defSpec = HOSTILE_MOB_SPECS[defKind];
          const defender = this.spawnHostileMob(defKind, sx + 0.5, sy, sz + 0.5);
          defender.name = `${defendersHere === 0 ? 'Fortress' : 'Raider'} ${defSpec.name}`;
          defender.maxHp = Math.round(defender.maxHp * 1.65);
          defender.hp = defender.maxHp;
          defender.attackDamage = Math.round(defender.attackDamage * 1.35);
          break;
        }
      }
    }

    // 2. Hostile Mobs spawn in dark, unlit areas (at NIGHT, OR in Skyblock Dark-Room / Cursed Earth Mob Farms anytime!)
    // Spawn interval, pack cap, and mob pool scale smoothly with WorldThreatProfile (Tier 0 Grace -> Tier V Endgame).
    const isVoidIsland = this.mapType === 'skyblock' || this.mapType === 'oneblock';
    const threat = this.threatProfile;
    const baseNormalInterval = isVoidIsland
      ? Math.max(1900, Math.round(threat.normalSpawnIntervalMs * 0.8))
      : threat.normalSpawnIntervalMs;
    const nightSpawnInterval = this.isBloodMoon
      ? threat.bloodMoonSpawnIntervalMs
      : baseNormalInterval;
    const nightMobCap = this.isBloodMoon
      ? Math.max(threat.normalMobCap, threat.bloodMoonMobCap)
      : isVoidIsland
        ? Math.max(4, threat.normalMobCap + 1)
        : threat.normalMobCap;
    const allowSkyblockDarkFarm = isVoidIsland;
    if (
      (this.isNight || allowSkyblockDarkFarm) &&
      now - this.lastMobSpawnCheck > nightSpawnInterval &&
      this.mobs.length < nightMobCap
    ) {
      this.lastMobSpawnCheck = now;

      for (let attempt = 0; attempt < 16; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = isVoidIsland
          ? (this.isNight ? 8 : 11) + Math.random() * 14
          : 9 + Math.random() * 11;
        const sx = Math.max(
          WORLD_MIN_XZ + 2,
          Math.min(WORLD_MAX_XZ - 2, Math.round(this.playerPos.x + Math.cos(angle) * dist))
        );
        const sz = Math.max(
          WORLD_MIN_XZ + 2,
          Math.min(WORLD_MAX_XZ - 2, Math.round(this.playerPos.z + Math.sin(angle) * dist))
        );

        // Never spawn outside currently loaded chunks
        if (!this.activeChunkSet.has(chunkKey(worldToChunk(sx), worldToChunk(sz)))) {
          continue;
        }

        const surf = this.getSurfaceYCached(sx, sz);
        // Never spawn over the empty Skyblock / OneBlock void! Require a solid block underneath at y = surf
        if (isVoidIsland && surf < -20) {
          continue;
        }
        const sy = surf + 1;
        if (
          !this.isBlockedAt(sx + 0.5, sy - 0.5, sz + 0.5) ||
          this.isBlockedAt(sx + 0.5, sy + 0.25, sz + 0.5) ||
          this.isBlockedAt(sx + 0.5, sy + 1.25, sz + 0.5)
        ) {
          continue;
        }

        const floorKind = this.getVoxelKindAt(sx, surf, sz);
        const isCursedTile = floorKind === 'cursed_earth';
        const hasRoof = this.hasSolidRoofAbove(sx, sy, sz);

        // During daytime on Skyblock/OneBlock, ONLY spawn inside player-built Dark Rooms (roofed + unlit >= 11m away) or on Cursed Earth!
        if (!this.isNight && isVoidIsland) {
          if (!isCursedTile && !hasRoof) continue;
        }

        const safety = evaluateSpawnSafety({
          x: sx + 0.5,
          y: sy,
          z: sz + 0.5,
          surfaceY: surf,
          hasSolidRoof: hasRoof,
          isNight: this.isNight || isCursedTile || hasRoof,
          towns: this.towns,
          claims: this.claims,
          torches: this.torchPositions,
          mapType: this.mapType,
        });
        if (!safety.canSpawn && !isCursedTile) continue;
        if (!isCursedTile && !this.isDarkUnlitForMobSpawn(sx + 0.5, sy, sz + 0.5)) continue;

        const biomeId = getBiomeIdAt(this.seed, sx, sz);
        let kind = pickHostileMobForLocation(this.seed, sx, sz, this.activeDimension);
        // Days 1-2 Safe Opening Grace Period: suppress Creepers and Endermen in Overworld natural spawns
        if (
          threat.suppressHarshEarlyMobs &&
          this.activeDimension === 'overworld' &&
          (kind === 'creeper' || kind === 'sand_creeper' || kind === 'enderman')
        ) {
          kind = Math.random() < 0.55 ? 'zombie' : Math.random() < 0.7 ? 'spider' : 'skeleton';
        }
        if (!canMobSpawnInBiome(kind, biomeId, this.activeDimension)) continue;
        this.spawnHostileMob(kind, sx + 0.5, sy, sz + 0.5);
        break;
      }
    }

    const playerSafe = isCoordSafe(
      this.playerPos.x,
      this.playerPos.y,
      this.playerPos.z,
      0.5
    );

    // 3. Update each mob's Minecraft AI, gravity, step-jumping, knockback, attack swing & death tumble
    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const mob = this.mobs[i];
      const mesh = this.mobMeshes.get(mob.id);

      // Handle Minecraft-style sideways death tumble animation
      if ((mob.deathTimer ?? 0) > 0) {
        mob.deathTimer = (mob.deathTimer ?? 0) + dt;
        const progress = Math.min(1, (mob.deathTimer ?? 0) / 0.42);
        if (mesh) {
          mesh.rotation.z = progress * (Math.PI * 0.48);
          const sc = 1 - progress * 0.25;
          mesh.scale.set(sc, sc, sc);
          updateHostileMobRigVisuals(mesh, {
            hp: 0,
            maxHp: mob.maxHp,
            hurtActive: true,
            sunBurning: Boolean(!mob.isBoss && mob.burningInSunlight),
            cameraPos: this.camera.position,
            elapsed: this.elapsed,
          });
        }
        if ((mob.deathTimer ?? 0) >= 0.42) {
          this.removeMobById(mob.id);
        }
        continue;
      }

      if ((mob.hurtTimer ?? 0) > 0) {
        mob.hurtTimer = Math.max(0, (mob.hurtTimer ?? 0) - dt);
      }
      if ((mob.attackAnim ?? 0) > 0) {
        mob.attackAnim = Math.max(0, (mob.attackAnim ?? 0) - dt * 2.4);
      }
      if ((mob.attackCooldown ?? 0) > 0) {
        mob.attackCooldown = Math.max(0, (mob.attackCooldown ?? 0) - dt);
      }

      const dx = this.playerPos.x - mob.x;
      const dz = this.playerPos.z - mob.z;
      const dist = Math.hypot(dx, dz);

      let moveDirX = 0;
      let moveDirZ = 0;
      let moveSpd = 0;
      const aggroRange = mob.isBoss ? 26 : 17.5;
      const meleeReach = mob.isBoss ? 2.8 : 1.38;

      if (!playerSafe && dist <= aggroRange) {
        const targetYaw = Math.atan2(dx, dz);
        mob.yaw = targetYaw;

        // World Boss Telegraphed AoE Slam Mechanic
        if (mob.isBoss) {
          mob.aoeCooldown = Math.max(0, (mob.aoeCooldown ?? 4.5) - dt);
          if ((mob.aoeWindup ?? 0) > 0) {
            mob.aoeWindup = Math.max(0, (mob.aoeWindup ?? 0) - dt);
            const ring = mesh?.getObjectByName('bossAoeRing');
            if (ring) ring.visible = true;
            if ((mob.aoeWindup ?? 0) <= 0) {
              if (ring) ring.visible = false;
              mob.aoeCooldown = Math.max(3.6, 6.5 * this.threatProfile.bossAoeCooldownMult);
              mob.attackAnim = 1.0;
              this.spawnSpellVfx(
                mob.bossId === 'cinder_colossus'
                  ? 'tectonic_pulse'
                  : mob.bossId === 'astral_lich'
                    ? 'blink_step'
                    : 'flux_overdrive',
                mob.x,
                mob.y,
                mob.z
              );
              if (dist <= 5.6 && !playerSafe) {
                this.hurtCameraTimer = 0.35;
                this.callbacks.onPlayerDamaged(Math.round(mob.attackDamage * 1.35), `${mob.name} (AoE Slam)`);
              }
            }
          } else if ((mob.aoeCooldown ?? 0) <= 0 && dist <= 7.5) {
            mob.aoeWindup = Math.max(1.05, 1.45 * this.threatProfile.bossAoeCooldownMult);
          }
        }

        const regSpec = !mob.isBoss ? HOSTILE_MOB_SPECS[mob.kind as RegularHostileMobKind] : null;
        if (mob.kind === 'sand_creeper') {
          // Authentic Minecraft Creeper Proximity Fuse & Explosion State Machine
          const vertDist = Math.abs(this.playerPos.y - mob.y);
          if (dist <= 2.8 && vertDist < 2.6) {
            if (!mob.creeperIgnited) {
              mob.creeperIgnited = true;
              this.callbacks.onCreeperHiss?.();
            }
          } else if (dist > 4.5 || vertDist > 3.8) {
            mob.creeperFuse = Math.max(0, (mob.creeperFuse ?? 0) - dt * 1.45);
            if ((mob.creeperFuse ?? 0) <= 0) {
              mob.creeperIgnited = false;
            }
          }

          if (mob.creeperIgnited && dist <= 4.5 && vertDist <= 3.8) {
            // Stand still, swell up, and hiss while fuse burns (1.5s)
            moveSpd = 0;
            mob.creeperFuse = (mob.creeperFuse ?? 0) + dt;
            if (mob.creeperFuse >= 1.5) {
              // DETONATE!
              this.spawnSpellVfx('tectonic_pulse', mob.x, mob.y + 0.5, mob.z);
              let playerDamage = 0;
              if (!playerSafe && dist <= 4.8 && vertDist <= 3.8) {
                const falloff = Math.max(0.2, 1 - dist / 5.0);
                playerDamage = Math.max(
                  6,
                  Math.round(44 * this.threatProfile.mobDamageMult * falloff)
                );
                this.hurtCameraTimer = 0.42;
                const pushDist = Math.max(0.2, dist);
                const pushX = (dx / pushDist) * (1.45 * falloff);
                const pushZ = (dz / pushDist) * (1.45 * falloff);
                if (!this.isBlockedAt(this.playerPos.x + pushX, this.playerPos.y + 0.4, this.playerPos.z + pushZ)) {
                  this.playerPos.x += pushX;
                  this.playerPos.z += pushZ;
                }
                this.playerVel.y = Math.max(this.playerVel.y, 5.4 * falloff);
              }

              // Knock back & damage nearby hostile mobs caught in the blast wave
              for (let j = 0; j < this.mobs.length; j++) {
                const other = this.mobs[j];
                if (other.id === mob.id || (other.deathTimer ?? 0) > 0) continue;
                const odx = other.x - mob.x;
                const odz = other.z - mob.z;
                const odist = Math.hypot(odx, odz);
                if (odist <= 4.2) {
                  const ofall = Math.max(0.25, 1 - odist / 4.4);
                  other.hp = Math.max(1, other.hp - Math.round(28 * ofall));
                  other.hurtTimer = 0.35;
                  other.knockbackX = (odx / Math.max(0.15, odist)) * 9 * ofall;
                  other.knockbackZ = (odz / Math.max(0.15, odist)) * 9 * ofall;
                  other.velY = 4.8 * ofall;
                }
              }

              // Wilderness-only terrain blast crater (strictly protects Safe Town, Claims, Machines, Liquids, Bedrock)
              const blastedBlocks: { x: number; y: number; z: number; kind: TerrainBlockKind }[] = [];
              const centerBx = Math.floor(mob.x);
              const centerBy = Math.floor(mob.y + 0.35);
              const centerBz = Math.floor(mob.z);
              const blastRadius = 2.35;
              const cableLookup = new Set(this.cables);

              for (let by = centerBy - 2; by <= centerBy + 2; by++) {
                if (by <= WORLD_MIN_Y + 1 || by >= WORLD_MAX_Y - 1) continue;
                for (let bx = centerBx - 2; bx <= centerBx + 2; bx++) {
                  for (let bz = centerBz - 2; bz <= centerBz + 2; bz++) {
                    const bDist = Math.hypot(bx + 0.5 - mob.x, (by - centerBy) * 1.15, bz + 0.5 - mob.z);
                    if (bDist > blastRadius) continue;
                    // Strictly protect Spawn Town (with buffer) and Claimed Build Zones
                    if (findTownAt(this.towns, bx, bz)) continue;
                    if (Math.hypot(bx, bz) <= 28) continue;
                    if (findClaimAt(this.claims, bx, bz)) continue;
                    const vk = voxelKey(bx, by, bz);
                    if (this.machineCoordSet.has(vk) || cableLookup.has(vk)) continue;
                    const blockId = this.getVoxelIdIfLoaded(bx, by, bz);
                    if (
                      blockId === null ||
                      blockId === ID_AIR ||
                      blockId === ID_WATER ||
                      blockId === ID_LAVA ||
                      blockId === ID_FIRE
                    ) {
                      continue;
                    }
                    const blockKind = BLOCK_KINDS[blockId] || 'air';
                    if (
                      blockKind === 'air' ||
                      blockKind === 'bedrock' ||
                      blockKind === 'water' ||
                      blockKind === 'lava' ||
                      blockKind === 'obsidian' ||
                      blockKind === 'mob_spawner' ||
                      blockKind === 'chest' ||
                      blockKind === 'crafting_table' ||
                      blockKind === 'anvil' ||
                      blockKind === 'enchanting_table'
                    ) {
                      continue;
                    }
                    blastedBlocks.push({ x: bx, y: by, z: bz, kind: blockKind });
                  }
                }
              }

              this.removeMobById(mob.id);
              this.callbacks.onCreeperExplode?.({
                x: mob.x,
                y: mob.y,
                z: mob.z,
                playerDamage,
                blastedBlocks,
              });
              continue;
            }
          } else if (dist > 2.1) {
            moveDirX = dx / Math.max(0.01, dist);
            moveDirZ = dz / Math.max(0.01, dist);
            moveSpd = (regSpec?.moveSpeed ?? 3.15) * (mob.speedMultiplier ?? this.threatProfile.mobSpeedMult);
          }
        } else if (dist > meleeReach && (mob.aoeWindup ?? 0) <= 0) {
          moveDirX = dx / Math.max(0.01, dist);
          moveDirZ = dz / Math.max(0.01, dist);
          moveSpd =
            (mob.isBoss ? 2.75 : regSpec?.moveSpeed ?? 3.25) *
            (mob.speedMultiplier ?? this.threatProfile.mobSpeedMult);
        } else if (
          (mob.aoeWindup ?? 0) <= 0 &&
          Math.abs(this.playerPos.y - mob.y) < (mob.isBoss ? 3.2 : 1.95) &&
          (mob.attackCooldown ?? 0) <= 0
        ) {
          mob.attackCooldown = mob.isBoss
            ? Math.max(1.05, 1.55 * this.threatProfile.bossAoeCooldownMult)
            : regSpec?.attackCooldown ?? 1.05;
          mob.attackAnim = 1.0;
          this.hurtCameraTimer = 0.28;
          this.callbacks.onPlayerDamaged(mob.attackDamage, mob.name);
        }
      } else {
        if (mob.isBoss && (mob.aoeWindup ?? 0) > 0) {
          mob.aoeWindup = 0;
          const ring = mesh?.getObjectByName('bossAoeRing');
          if (ring) ring.visible = false;
        }
        if (mob.kind === 'sand_creeper' && (mob.creeperIgnited || (mob.creeperFuse ?? 0) > 0)) {
          mob.creeperIgnited = false;
          mob.creeperFuse = Math.max(0, (mob.creeperFuse ?? 0) - dt * 3.0);
        }
        const regSpec = !mob.isBoss ? HOSTILE_MOB_SPECS[mob.kind as RegularHostileMobKind] : null;
        // Check if an active Base Guard is nearby outside claims so mobs can clash with guards & trigger self-defense
        let targetGuard: HiredGuardEntity | null = null;
        let targetGuardDist = 7.5;
        for (const g of this.guardEntries.values()) {
          if (!g.active) continue;
          if (this.isPointInsideAnyClaim(g.x, g.z)) continue;
          const gd = Math.hypot(g.x - mob.x, g.z - mob.z);
          if (gd < targetGuardDist) {
            targetGuardDist = gd;
            targetGuard = g;
          }
        }

        if (targetGuard) {
          const gdx = targetGuard.x - mob.x;
          const gdz = targetGuard.z - mob.z;
          mob.yaw = Math.atan2(gdx, gdz);
          if (targetGuardDist > 1.65) {
            moveDirX = gdx / Math.max(0.01, targetGuardDist);
            moveDirZ = gdz / Math.max(0.01, targetGuardDist);
            moveSpd = mob.isBoss ? 2.6 : regSpec?.moveSpeed ?? 3.0;
          } else if ((mob.attackCooldown ?? 0) <= 0) {
            mob.attackCooldown = mob.isBoss ? 1.6 : regSpec?.attackCooldown ?? 1.15;
            mob.attackAnim = 1.0;
            const armorFactor =
              targetGuard.tier === 'draconic_warden'
                ? 0.28
                : targetGuard.tier === 'diamond_sentinel'
                  ? 0.45
                  : 0.65;
            const dmg = Math.max(2, Math.round(mob.attackDamage * armorFactor));
            targetGuard.hp = Math.max(10, Math.round(targetGuard.hp - dmg));
            targetGuard.lastAttackerMobId = mob.id;
            targetGuard.underAttackTimer = 10.0;
            targetGuard.hurtTimer = 0.35;
            this.callbacks.onGuardDamaged?.(targetGuard.id, targetGuard.hp);
          }
        } else {
          // Idle wandering state outside aggro range
          mob.wanderTimer = (mob.wanderTimer ?? 0) - dt;
          if ((mob.wanderTimer ?? 0) <= 0) {
            mob.wanderTimer = 2.0 + Math.random() * 3.0;
            // 65% chance to stroll in a new direction, 35% chance to pause and look around
            mob.wanderAngle = Math.random() < 0.65 ? Math.random() * Math.PI * 2 : Number.NaN;
          }
          if (!Number.isNaN(mob.wanderAngle ?? Number.NaN)) {
            const wa = mob.wanderAngle ?? 0;
            mob.yaw = wa;
            moveDirX = Math.sin(wa);
            moveDirZ = Math.cos(wa);
            moveSpd = regSpec?.wanderSpeed ?? 1.35;
          }
        }
      }

      // Apply horizontal movement + decaying knockback velocity
      const kbX = mob.knockbackX ?? 0;
      const kbZ = mob.knockbackZ ?? 0;
      mob.knockbackX = kbX * Math.exp(-10 * dt);
      mob.knockbackZ = kbZ * Math.exp(-10 * dt);

      const stepX = (moveDirX * moveSpd + kbX) * dt;
      const stepZ = (moveDirZ * moveSpd + kbZ) * dt;
      const nx = mob.x + stepX;
      const nz = mob.z + stepZ;

      const entersSafe = isCoordSafe(nx, mob.y, nz, 1.5);

      if (!entersSafe) {
        const blockedLow = this.isBlockedAt(nx, mob.y + 0.35, nz);
        const blockedHigh = this.isBlockedAt(nx, mob.y + 1.35, nz);
        if (!blockedLow && !blockedHigh) {
          mob.x = nx;
          mob.z = nz;
        } else if (
          blockedLow &&
          !blockedHigh &&
          !this.isBlockedAt(nx, mob.y + 2.35, nz) &&
          (mob.onGround ?? true)
        ) {
          // Minecraft 1-block terrain step jump!
          mob.velY = 6.6;
          mob.onGround = false;
          mob.x = mob.x + stepX * 0.45;
          mob.z = mob.z + stepZ * 0.45;
        } else if (!Number.isNaN(mob.wanderAngle ?? Number.NaN)) {
          // Turn around if wandering into a wall
          mob.wanderAngle = (mob.wanderAngle ?? 0) + Math.PI * 0.75;
        }
      }

      // Vertical gravity & ground collision
      mob.velY = Math.max(-20, (mob.velY ?? 0) - 19 * dt);
      const nextY = mob.y + mob.velY * dt;
      if (mob.velY <= 0) {
        if (this.isBlockedAt(mob.x, nextY, mob.z)) {
          mob.y = Math.floor(nextY) + 1;
          mob.velY = 0;
          mob.onGround = true;
        } else {
          mob.y = nextY;
          mob.onGround = false;
        }
      } else {
        if (this.isBlockedAt(mob.x, nextY + 1.8, mob.z)) {
          mob.velY = 0;
        } else {
          mob.y = nextY;
        }
      }

      // Keep above world floor
      const surfHere = this.getSurfaceYCached(Math.floor(mob.x), Math.floor(mob.z));
      if (mob.y < WORLD_MIN_Y + 1) {
        mob.y = surfHere + 1;
        mob.velY = 0;
        mob.onGround = true;
      }

      // Animate articulated limbs (walk cycle + melee attack swing + hurt flash + HP bar)
      if (mesh) {
        const hoverBob = mob.kind === 'ice_wraith' ? Math.sin(this.elapsed * 3.8 + mob.x) * 0.14 : 0;
        mesh.position.set(mob.x, mob.y + hoverBob, mob.z);
        mesh.rotation.y = mob.yaw;

        const parts = mesh.userData.mobParts as HostileMobRigParts | undefined;
        if (parts) {
          const isMoving = moveSpd > 0.1;
          if (isMoving) {
            mob.walkPhase = (mob.walkPhase ?? 0) + dt * (moveSpd * 3.1);
          }
          const walkSin = isMoving ? Math.sin(mob.walkPhase ?? 0) : 0;
          const legAmp = mob.kind === 'slag_golem' || mob.kind === 'canyon_husk' ? 0.55 : 0.78;
          parts.leftLegGroup.rotation.x = walkSin * legAmp;
          parts.rightLegGroup.rotation.x = -walkSin * legAmp;

          // Raised arms + dramatic overhead slam when attacking
          const baseArmPitch = -Math.PI * 0.42;
          const atk = mob.attackAnim ?? 0;
          const attackSwingOffset =
            atk > 0.65
              ? -((1 - atk) / 0.35) * 0.95
              : atk > 0
              ? Math.sin((atk / 0.65) * Math.PI) * 1.15
              : 0;

          parts.leftArmGroup.rotation.x = baseArmPitch - walkSin * 0.18 + attackSwingOffset;
          parts.rightArmGroup.rotation.x = baseArmPitch + walkSin * 0.18 + attackSwingOffset;

          // Subtle head look pitch toward player when chasing
          if (!playerSafe && dist <= aggroRange) {
            const dy = this.playerPos.y - mob.y;
            parts.headGroup.rotation.x = Math.max(-0.45, Math.min(0.45, -Math.atan2(dy, Math.max(1, dist))));
          } else {
            parts.headGroup.rotation.x = 0;
          }
        }

        const creeperFuseRatio =
          mob.kind === 'sand_creeper' ? Math.min(1, Math.max(0, (mob.creeperFuse ?? 0) / 1.5)) : 0;
        if (mob.kind === 'sand_creeper') {
          const swellXZ = 1 + creeperFuseRatio * 0.38;
          const swellY = 1 + creeperFuseRatio * 0.24;
          mesh.scale.set(swellXZ, swellY, swellXZ);
        }
        const creeperWhiteFlash =
          creeperFuseRatio > 0 && Math.sin(creeperFuseRatio * creeperFuseRatio * 38) > -0.15;

        updateHostileMobRigVisuals(mesh, {
          hp: mob.hp,
          maxHp: mob.maxHp,
          hurtActive: (mob.hurtTimer ?? 0) > 0 || creeperWhiteFlash,
          sunBurning: Boolean(!mob.isBoss && mob.burningInSunlight),
          cameraPos: this.camera.position,
          elapsed: this.elapsed,
        });
      }
    }
  }

  public spawnDecayingLeavesAnimation(
    leaves: Array<{ x: number; y: number; z: number; kind: TerrainBlockKind; delay?: number }>
  ) {
    for (let i = 0; i < leaves.length; i++) {
      const item = leaves[i];
      const mat = this.materials.getMaterial(
        item.kind === 'spruce_leaves' ? 'spruce_leaves' : 'leaves'
      );
      const mesh = new THREE.Mesh(this.unitBoxGeo, mat);
      const baseY = item.y + 0.5;
      mesh.position.set(item.x + 0.5, baseY, item.z + 0.5);
      mesh.scale.set(1, 1, 1);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      this.scene.add(mesh);
      const staggerDelay = item.delay ?? Math.min(0.14, i * 0.008);
      this.decayingLeafMeshes.push({
        mesh,
        baseY,
        age: -staggerDelay,
        maxAge: 0.34,
        spinSpeed: (i % 2 === 0 ? 1 : -1) * (1.4 + (i % 3) * 0.45),
      });
    }
  }

  private animateWorld(dt: number, elapsed: number) {
    // Animate 3D FTB Ultimate Portal Lobby curtains, floating crystals & detect walk-in portal entries
    if (this.mapType === 'lobby' && this.lobbySanctuary) {
      this.lobbySanctuary.update(elapsed, dt);
      const nowMs = performance.now();
      const nearPortal = getNearestLobbyPortal(this.playerPos.x, this.playerPos.y, this.playerPos.z);
      const nearPortalId = nearPortal?.spec.id ?? null;
      const nearTerminal = isNearLobbyTerminal(this.playerPos.x, this.playerPos.z);
      if (
        nearPortalId !== this.lastLobbyNearPortal ||
        nearTerminal !== this.lastLobbyNearTerminal
      ) {
        this.lastLobbyNearPortal = nearPortalId;
        this.lastLobbyNearTerminal = nearTerminal;
        this.callbacks.onLobbyPortalProximity?.(nearPortalId, nearTerminal);
      }
      // Auto-enter portal when walking straight through its swirling threshold (after grace cooldown)
      if (
        !this.inputPaused &&
        nearPortal &&
        nearPortal.insideTrigger &&
        nowMs >= this.lobbySpawnGraceUntilMs &&
        nowMs >= this.lobbyPortalCooldownUntilMs
      ) {
        this.lobbyPortalCooldownUntilMs = nowMs + 2200;
        this.callbacks.onEnterLobbyPortal?.(nearPortal.spec.id);
      }
    }

    // Animate live 3D Draconic Evolution Ritual Infusion beams, rings & progress plates
    this.draconicRitualVfx.update(Date.now(), elapsed, dt);

    // Animate 3D Personal Survival Helper rig + Chaos Island 4 Shield Crystals
    const chaosBoss =
      this.activeDimension === 'chaos_island'
        ? this.mobs.find((m) => m.bossId === 'chaos_guardian' && (m.deathTimer ?? 0) <= 0)
        : null;
    let helperCombatTarget: THREE.Vector3 | null = null;
    if (this.mapType !== 'lobby') {
      const inPeacefulTown =
        (this.activeDimension === 'overworld' &&
          Math.hypot(this.playerPos.x, this.playerPos.z) <= SPAWN_TOWN_RADIUS + 1.5) ||
        Boolean(findTownAt(this.towns, this.playerPos.x, this.playerPos.z)?.nonPvp);
      if (!inPeacefulTown) {
        let bestMobDist = 14;
        for (let i = 0; i < this.mobs.length; i++) {
          const m = this.mobs[i];
          if ((m.deathTimer ?? 0) > 0 || m.hp <= 0) continue;
          const d = Math.hypot(m.x - this.playerPos.x, m.z - this.playerPos.z);
          if (d <= bestMobDist) {
            bestMobDist = d;
            if (!helperCombatTarget) {
              helperCombatTarget = new THREE.Vector3(m.x, m.y, m.z);
            } else {
              helperCombatTarget.set(m.x, m.y, m.z);
            }
          }
        }
      }
    }
    this.helperAndChaosVfx.update(
      elapsed,
      dt,
      this.playerPos,
      this.yaw,
      (x, z) => this.getSurfaceYCached(x, z),
      (wx, refY, wz) => this.findStandableYAt(wx, refY, wz),
      (wx, wy, wz) => this.isBlockedAt(wx, wy, wz),
      (taskId, hx, hz, excludeKey) => this.findHelperGatherSpot(taskId, hx, hz, excludeKey),
      helperCombatTarget,
      chaosBoss ? new THREE.Vector3(chaosBoss.x, chaosBoss.y, chaosBoss.z) : null
    );

    // Animate 3D Starfall Meteorites, FTB Supply Pods, Fishing Bobber & Flux Dash rings
    this.dynamicWorldVfx.update(elapsed, dt, this.playerPos, this.yaw);

    // Update Frontier Expansion: Base Defenses, 3D Projectiles, Pets, Mounts, Shrines, Trader & Pedestals
    if (this.mapType !== 'lobby') {
      const mobSnapshots = this.frontierMobSnapshotPool;
      mobSnapshots.length = 0;
      for (let i = 0; i < this.mobs.length; i++) {
        const m = this.mobs[i]!;
        mobSnapshots.push({
          id: m.id,
          name: m.name,
          x: m.x,
          y: m.y,
          z: m.z,
          hp: m.hp,
          maxHp: m.maxHp,
          isBoss: m.isBoss,
          isDead: (m.deathTimer ?? 0) > 0 || m.hp <= 0,
        });
      }

      this.frontierExpansion3d.update({
        dt,
        elapsed,
        activeDimension: this.activeDimension,
        worldMode: this.worldMode,
        isBloodMoon: this.isBloodMoon,
        isThirdPerson: this.cameraMode === 'third',
        playerPos: this.playerPos,
        playerYaw: this.yaw,
        playerSpeedHoriz: this.lastPlayerHorizSpeed,
        mobs: mobSnapshots,
        getSurfaceY: (x, z) => this.getSurfaceYCached(x, z),
        isBlockedAt: (x, y, z) => this.isBlockedAt(x, y, z),
        onDefenseHitMob: (mobId, damage, defenseKind, knockback, sourceX, sourceZ) => {
          const target = this.mobs.find((m) => m.id === mobId);
          const res = this.damageMob(mobId, damage);
          if (target && res && !res.killed && knockback > 0) {
            const dx = target.x - sourceX;
            const dz = target.z - sourceZ;
            const d = Math.max(0.05, Math.hypot(dx, dz));
            target.knockbackX = (dx / d) * knockback;
            target.knockbackZ = (dz / d) * knockback;
          }
          if (res) {
            if (res.killed) this.shrineGuardianIds.delete(mobId);
            this.callbacks.onDefenseHitMob?.({
              mobId,
              damage,
              defenseKind,
              ...res,
            });
          }
        },
        onPetHitMob: (mobId, damage, petKind) => {
          const res = this.damageMob(mobId, damage);
          if (res) {
            if (res.killed) this.shrineGuardianIds.delete(mobId);
            this.callbacks.onPetHitMob?.({
              mobId,
              damage,
              petKind,
              ...res,
            });
          }
        },
        onProjectileHitMob: (
          mobId,
          damage,
          isWeakPoint,
          ammoId,
          splashRadius,
          hitX,
          _hitY,
          hitZ
        ) => {
          const res = this.damageMob(mobId, damage);
          if (res) {
            if (res.killed) this.shrineGuardianIds.delete(mobId);
            this.callbacks.onRangedHitMob?.({
              mobId,
              damage,
              isWeakPoint,
              ammoId,
              ...res,
            });
          }
          // Optional splash burst for Runic Longbow / Flux Railgun / Draconic Bow
          if (splashRadius > 0) {
            const splashDmg = Math.max(4, Math.round(damage * 0.45));
            for (const other of this.mobs) {
              if (other.id === mobId || other.hp <= 0 || (other.deathTimer ?? 0) > 0) continue;
              if (Math.hypot(other.x - hitX, other.z - hitZ) <= splashRadius) {
                const sRes = this.damageMob(other.id, splashDmg);
                if (sRes) {
                  if (sRes.killed) this.shrineGuardianIds.delete(other.id);
                  this.callbacks.onRangedHitMob?.({
                    mobId: other.id,
                    damage: splashDmg,
                    isWeakPoint: false,
                    ammoId,
                    ...sRes,
                  });
                }
              }
            }
          }
        },
      });

      // Poll nearby Frontier interactables (Shrines, Wandering Trader, Trophy Pedestals)
      this.frontierInteractProbeAccum += dt;
      if (this.frontierInteractProbeAccum >= 0.28) {
        this.frontierInteractProbeAccum = 0;
        const target = this.frontierExpansion3d.getNearbyInteractable(
          this.playerPos,
          this.activeDimension
        );
        const key = target ? `${target.kind}:${target.id}:${target.sublabel}` : '';
        if (key !== this.lastFrontierInteractKey) {
          this.lastFrontierInteractKey = key;
          this.callbacks.onNearbyFrontierInteractChanged?.(target);
        }
      }
    }

    // Lightweight nearby-water probe for 3D Fishing prompt
    if (this.mapType !== 'lobby') {
      this.nearWaterProbeAccum += dt;
      if (this.nearWaterProbeAccum >= 0.35) {
        this.nearWaterProbeAccum = 0;
        const nearWater = this.findNearbyWaterSurface();
        const key = nearWater ? `${nearWater.x},${nearWater.y},${nearWater.z}` : '';
        if (key !== this.lastNearWaterKey) {
          this.lastNearWaterKey = key;
          this.callbacks.onNearWaterChanged?.(nearWater);
        }
      }
    }

    // Skip cosmetic machine animations in Low-Lag mode or when culled outside active 12 chunks
    if (!this.lowLagMode) {
      for (let i = 0; i < this.animatedMachines.length; i++) {
        const node = this.animatedMachines[i];
        if (!node.root.visible) continue;
        const powered = Boolean(this.grid?.machinePowered[node.machineId]) || node.alwaysAnimate;
        if (node.spinner && powered) {
          if (node.machineKind === 'waterwheel') {
            const speed = Math.max(0.8, (node.kineticRpm || 16) * 0.085);
            node.spinner.rotation.z -= dt * speed;
          } else if (node.kineticRpm > 0) {
            const speed = Math.max(1.0, node.kineticRpm * 0.11);
            node.spinner.rotation.y += dt * speed;
          } else {
            const isFastDrill =
              node.machineKind === 'auto_miner' || node.machineKind === 'digital_miner';
            node.spinner.rotation.y += dt * (isFastDrill ? 7.5 : 2.2);
          }
        }
        if (node.bobber && powered) {
          const isPress =
            node.machineKind === 'mechanical_press' || node.machineKind === 'deployer';
          const amp = isPress ? 0.11 : 0.045;
          const freq = isPress ? Math.max(3.5, (node.kineticRpm || 16) * 0.16) : 4.2;
          node.bobber.position.y = node.baseBobY + Math.sin(elapsed * freq) * amp;
        }
      }
    }

    // Smooth remote players interpolation
    const alpha = 1 - Math.exp(-10 * dt);
    for (const entry of this.remoteRigs.values()) {
      entry.group.position.lerp(entry.targetPos, alpha);
      entry.group.rotation.y = THREE.MathUtils.lerp(entry.group.rotation.y, entry.targetYaw + Math.PI, alpha);
    }

    if (this.laserBeamTimer > 0) {
      this.laserBeamTimer = Math.max(0, this.laserBeamTimer - dt);
      if (this.laserBeamTimer === 0) {
        this.laserBeamLine.visible = false;
      }
    }
    for (const beam of this.remoteLaserLines.values()) {
      if (beam.timer > 0) {
        beam.timer = Math.max(0, beam.timer - dt);
        if (beam.timer === 0) {
          beam.line.visible = false;
        }
      }
    }

    // Animate active 3D Spell VFX (novas, arcane bolts, boss slams)
    for (let i = this.spellVfxEffects.length - 1; i >= 0; i--) {
      const fx = this.spellVfxEffects[i];
      fx.age += dt;
      const t = Math.min(1, fx.age / fx.maxAge);
      if (fx.kind === 'nova') {
        const sc = 1 + t * 5.2;
        fx.mesh.scale.set(sc, sc, sc);
      }
      const mat = (fx.mesh as THREE.Mesh).material as THREE.Material & { opacity?: number };
      if (mat && typeof mat.opacity === 'number') {
        mat.opacity = Math.max(0, 1 - t);
      }
      if (fx.age >= fx.maxAge) {
        this.scene.remove(fx.mesh);
        disposeObject3D(fx.mesh);
        this.spellVfxEffects.splice(i, 1);
      }
    }

    // Animate decaying leaf blocks shrinking down to air
    for (let i = this.decayingLeafMeshes.length - 1; i >= 0; i--) {
      const leaf = this.decayingLeafMeshes[i];
      leaf.age += dt;
      if (leaf.age <= 0) {
        leaf.mesh.scale.set(1, 1, 1);
        continue;
      }
      const t = Math.min(1, leaf.age / leaf.maxAge);
      // Smooth ease-in cubic shrink from 1.0 down to 0
      const eased = 1 - t * t * (3 - 2 * t);
      const sc = Math.max(0.01, eased);
      leaf.mesh.scale.set(sc, sc, sc);
      leaf.mesh.position.y = leaf.baseY - t * 0.16;
      leaf.mesh.rotation.y += dt * leaf.spinSpeed;
      if (leaf.age >= leaf.maxAge) {
        this.scene.remove(leaf.mesh);
        this.decayingLeafMeshes.splice(i, 1);
      }
    }

    // Report active nearby World Boss state to HUD
    let nearestBoss: HostileMob | null = null;
    let nearestBossDist = 34;
    for (const m of this.mobs) {
      if (!m.isBoss || !m.bossId || (m.deathTimer ?? 0) > 0) continue;
      const d = Math.hypot(m.x - this.playerPos.x, m.z - this.playerPos.z);
      if (d < nearestBossDist) {
        nearestBossDist = d;
        nearestBoss = m;
      }
    }
    const nextBossHud: ActiveBossHudState | null = nearestBoss && nearestBoss.bossId
      ? {
          bossId: nearestBoss.bossId,
          name: nearestBoss.name,
          title: WORLD_BOSSES[nearestBoss.bossId].title,
          dimensionId: WORLD_BOSSES[nearestBoss.bossId].dimensionId,
          hp: Math.ceil(nearestBoss.hp),
          maxHp: nearestBoss.maxHp,
          phase: nearestBoss.hp <= nearestBoss.maxHp * 0.5 ? 2 : 1,
          distance: Math.round(nearestBossDist),
          aoeTelegraphing: (nearestBoss.aoeWindup ?? 0) > 0,
          telegraphLabel:
            (nearestBoss.aoeWindup ?? 0) > 0 ? 'AoE Slam Incoming — Dodge!' : null,
        }
      : null;
    const bossSig = nextBossHud
      ? `${nextBossHud.bossId}:${nextBossHud.hp}:${nextBossHud.phase}:${nextBossHud.aoeTelegraphing ? 1 : 0}`
      : 'none';
    if (bossSig !== this.lastBossHudSig) {
      this.lastBossHudSig = bossSig;
      this.callbacks.onBossStateChanged?.(nextBossHud);
    }

    // Animate procedural water waves/caustics & molten lava fissures/crust
    this.materials.updateFluids(elapsed, this.sunOffset);
    // Advance pooled fluid splash/bubble/ember/steam particles & dynamic lava point light
    this.updateFluidParticlesAndLavaGlow(dt, elapsed);

    // Smoothly damp sky, fog density, lighting & 3D light rain particles
    this.updateWeatherAtmosphere(dt);

    // Keep center hover indicator fresh in first-person when not paused by a modal
    if (this.cameraMode === 'first' && !this.isDraggingLook && !this.inputPaused) {
      const now = performance.now();
      const camMoved =
        Math.abs(this.playerPos.x - this.lastRayCamX) > 0.04 ||
        Math.abs(this.playerPos.y - this.lastRayCamY) > 0.04 ||
        Math.abs(this.playerPos.z - this.lastRayCamZ) > 0.04 ||
        Math.abs(this.yaw - this.lastRayYaw) > 0.008 ||
        Math.abs(this.pitch - this.lastRayPitch) > 0.008 ||
        this.mobs.length > 0 ||
        this.animals.length > 0;
      const rayInterval = this.lowLagMode ? 180 : camMoved ? 115 : 320;
      if (now - this.lastRaycastTime > rayInterval) {
        this.lastRaycastTime = now;
        this.lastRayCamX = this.playerPos.x;
        this.lastRayCamY = this.playerPos.y;
        this.lastRayCamZ = this.playerPos.z;
        this.lastRayYaw = this.yaw;
        this.lastRayPitch = this.pitch;
        this.applyHoverVisual(this.raycastCenter());
      }
    }
  }

  private spawnFluidParticle(
    kind: 'splash' | 'bubble' | 'ember' | 'steam',
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    maxAge: number,
    size: number
  ) {
    const cap = this.lowLagMode || this.isSoftwareGl ? 48 : this.maxFluidParticles;
    const idx = this.fluidParticleCursor % cap;
    this.fluidParticleCursor = (idx + 1) % cap;
    const p = this.fluidParticles[idx];
    p.active = true;
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.age = 0;
    p.maxAge = maxAge;
    p.size = size;

    const col =
      kind === 'splash'
        ? _fluidColors.splash
        : kind === 'bubble'
          ? _fluidColors.bubble
          : kind === 'steam'
            ? _fluidColors.steam
            : Math.random() < 0.35
              ? _fluidColors.emberHot
              : _fluidColors.ember;
    this.fluidParticleMesh.setColorAt(idx, col);
    if (this.fluidParticleMesh.instanceColor) {
      this.fluidParticleMesh.instanceColor.needsUpdate = true;
    }
  }

  private spawnWaterSplashBurst(x: number, y: number, z: number, count: number) {
    const n = this.lowLagMode ? Math.ceil(count * 0.5) : count;
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / Math.max(1, n) + Math.random() * 0.6;
      const spd = 1.1 + Math.random() * 2.2;
      this.spawnFluidParticle(
        'splash',
        x + (Math.random() - 0.5) * 0.45,
        y + Math.random() * 0.25,
        z + (Math.random() - 0.5) * 0.45,
        Math.cos(ang) * spd,
        2.4 + Math.random() * 2.8,
        Math.sin(ang) * spd,
        0.5 + Math.random() * 0.35,
        0.075 + Math.random() * 0.055
      );
    }
  }

  private spawnLavaSparkBurst(x: number, y: number, z: number, count: number) {
    const n = this.lowLagMode ? Math.ceil(count * 0.5) : count;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.7 + Math.random() * 1.9;
      this.spawnFluidParticle(
        'ember',
        x + (Math.random() - 0.5) * 0.5,
        y + Math.random() * 0.3,
        z + (Math.random() - 0.5) * 0.5,
        Math.cos(ang) * spd,
        2.2 + Math.random() * 2.6,
        Math.sin(ang) * spd,
        0.7 + Math.random() * 0.6,
        0.065 + Math.random() * 0.045
      );
    }
  }

  private spawnSteamPlume(x: number, y: number, z: number, count: number) {
    const n = this.lowLagMode ? Math.ceil(count * 0.5) : count;
    for (let i = 0; i < n; i++) {
      this.spawnFluidParticle(
        'steam',
        x + (Math.random() - 0.5) * 0.55,
        y + Math.random() * 0.25,
        z + (Math.random() - 0.5) * 0.55,
        (Math.random() - 0.5) * 0.55,
        1.15 + Math.random() * 1.0,
        (Math.random() - 0.5) * 0.55,
        0.95 + Math.random() * 0.55,
        0.16 + Math.random() * 0.1
      );
    }
  }

  private updateFluidParticlesAndLavaGlow(dt: number, elapsed: number) {
    // 1. Periodically scan loaded chunks' exposed lava instances for dynamic magma glow & ambient embers
    this.lavaGlowScanAccum += dt;
    if (this.lavaGlowScanAccum >= 0.85) {
      this.lavaGlowScanAccum = 0;
      const px = this.playerPos.x;
      const py = this.playerPos.y + 0.9;
      const pz = this.playerPos.z;
      let nearestDistSq = 15 * 15;
      let foundNearest = false;
      let bestX = 0;
      let bestY = 0;
      let bestZ = 0;
      this.nearbyLavaSurfaceCache.length = 0;

      for (const chunk of this.loadedChunks.values()) {
        for (let m = 0; m < chunk.instancedMeshes.length; m++) {
          const entry = chunk.instancedMeshes[m];
          if (entry.kind !== 'lava') continue;
          const coords = entry.coords;
          for (let i = 0; i < coords.length; i++) {
            const c = coords[i];
            const dx = c[0] + 0.5 - px;
            const dy = c[1] + 0.5 - py;
            const dz = c[2] + 0.5 - pz;
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 < nearestDistSq) {
              nearestDistSq = d2;
              bestX = c[0] + 0.5;
              bestY = c[1] + 1.05;
              bestZ = c[2] + 0.5;
              foundNearest = true;
            }
            if (
              d2 < 14 * 14 &&
              this.nearbyLavaSurfaceCache.length < 18 &&
              this.getVoxelIdAtWorld(c[0], c[1] + 1, c[2]) === ID_AIR
            ) {
              this.nearbyLavaSurfaceCache.push(c);
            }
          }
        }
      }

      if (foundNearest) {
        this.lavaGlowTargetPos.set(bestX, bestY, bestZ);
        const dist = Math.sqrt(nearestDistSq);
        this.lavaGlowTargetIntensity = Math.max(0.25, (1 - dist / 15) * 3.1);
      } else {
        this.lavaGlowTargetIntensity = 0;
      }
    }

    // Smoothly track & flicker molten magma PointLight
    if (this.lavaGlowTargetIntensity > 0.01 || this.lavaGlowLight.intensity > 0.01) {
      const lAlpha = 1 - Math.exp(-5.5 * dt);
      this.lavaGlowLight.position.lerp(this.lavaGlowTargetPos, lAlpha);
      const flicker = 0.88 + 0.12 * Math.sin(elapsed * 7.4) * Math.cos(elapsed * 4.3);
      const target = this.lavaGlowTargetIntensity * flicker;
      this.lavaGlowLight.intensity = THREE.MathUtils.damp(
        this.lavaGlowLight.intensity,
        target,
        5.5,
        dt
      );
    }

    // Emit popping glowing magma embers from nearby exposed lava surfaces
    if (this.nearbyLavaSurfaceCache.length > 0) {
      this.lavaEmberSpawnAccum += dt;
      const emberInterval = this.lowLagMode || this.isSoftwareGl ? 0.42 : 0.22;
      if (this.lavaEmberSpawnAccum >= emberInterval) {
        this.lavaEmberSpawnAccum = 0;
        const pick =
          this.nearbyLavaSurfaceCache[
            Math.floor(Math.random() * this.nearbyLavaSurfaceCache.length)
          ];
        this.spawnFluidParticle(
          'ember',
          pick[0] + 0.18 + Math.random() * 0.64,
          pick[1] + 0.9,
          pick[2] + 0.18 + Math.random() * 0.64,
          (Math.random() - 0.5) * 0.75,
          1.7 + Math.random() * 1.9,
          (Math.random() - 0.5) * 0.75,
          0.95 + Math.random() * 0.75,
          0.065 + Math.random() * 0.045
        );
        // Subtle ambient magma bubble pop SFX when standing close to lava
        if (Math.random() < 0.16) {
          const d = Math.hypot(pick[0] + 0.5 - this.playerPos.x, pick[2] + 0.5 - this.playerPos.z);
          if (d < 9.5) {
            gameAudio.playLavaPop();
          }
        }
      }
    }

    // 2. Integrate active fluid particles with zero allocations
    let dirty = false;
    for (let i = 0; i < this.maxFluidParticles; i++) {
      const p = this.fluidParticles[i];
      if (!p.active) continue;
      dirty = true;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        _dummy.position.set(0, -9999, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.fluidParticleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      if (p.kind === 'splash') {
        p.vy -= 13.5 * dt;
      } else if (p.kind === 'ember') {
        p.vy -= 3.6 * dt;
        p.vx += Math.sin(elapsed * 5.0 + i) * 0.35 * dt;
        p.vz += Math.cos(elapsed * 4.5 + i) * 0.35 * dt;
      } else if (p.kind === 'bubble') {
        p.vx += Math.sin(elapsed * 6.5 + i) * 0.4 * dt;
        // Pop bubble cleanly once it exits water
        if (
          this.getVoxelIdAtWorld(Math.floor(p.x), Math.floor(p.y + 0.08), Math.floor(p.z)) !==
          ID_WATER
        ) {
          p.age = p.maxAge;
        }
      } else if (p.kind === 'steam') {
        p.vy *= 1 - Math.min(0.4, 0.45 * dt);
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const t = p.age / p.maxAge;
      const sc =
        p.kind === 'steam'
          ? p.size * (0.7 + t * 1.45) * (1 - t * 0.55)
          : p.size * Math.max(0.05, 1 - t * 0.78);

      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(t * 2.2, t * 1.7, 0);
      _dummy.scale.set(sc, sc, sc);
      _dummy.updateMatrix();
      this.fluidParticleMesh.setMatrixAt(i, _dummy.matrix);
    }

    if (dirty) {
      this.fluidParticleMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private updateWeatherAtmosphere(dt: number) {
    const submergedWater = this.playerHeadInWater;
    const submergedLava = this.playerHeadInLava;
    const colorRate = submergedWater || submergedLava ? 7.8 : 2.2;
    const colorAlpha = 1 - Math.exp(-colorRate * dt);
    const goalBg = submergedLava
      ? _underlavaBgColor
      : submergedWater
        ? _underwaterBgColor
        : this.targetBgColor;
    const goalFog = submergedLava
      ? _underlavaFogColor
      : submergedWater
        ? _underwaterFogColor
        : this.targetFogColor;

    this.bgColor.lerp(goalBg, colorAlpha);
    this.fogObj.color.lerp(goalFog, colorAlpha);
    this.sunLight.color.lerp(this.targetSunColor, 1 - Math.exp(-2.2 * dt));
    this.sunLight.intensity = THREE.MathUtils.damp(
      this.sunLight.intensity,
      submergedWater ? this.targetSunIntensity * 0.65 : this.targetSunIntensity,
      2.8,
      dt
    );
    this.hemiLight.intensity = THREE.MathUtils.damp(
      this.hemiLight.intensity,
      this.targetHemiIntensity,
      2.4,
      dt
    );

    const low = this.lowLagMode || this.isSoftwareGl;
    const baseNear = low ? 13 : 17;
    const baseFar = low ? 26 : 33;
    const desiredNear = submergedLava
      ? 0.45
      : submergedWater
        ? 1.8
        : Math.max(3.5, baseNear * this.weatherFogNearFactor);
    const desiredFar = submergedLava
      ? 4.2
      : submergedWater
        ? 13.8
        : Math.max(desiredNear + 8, baseFar * this.weatherFogFarFactor);
    const fogRate = submergedWater || submergedLava ? 7.5 : 2.2;
    this.fogObj.near = THREE.MathUtils.damp(this.fogObj.near, desiredNear, fogRate, dt);
    this.fogObj.far = THREE.MathUtils.damp(this.fogObj.far, desiredFar, fogRate, dt);

    const targetOpacity = this.targetRainIntensity * 0.44;
    this.currentRainOpacity = THREE.MathUtils.damp(this.currentRainOpacity, targetOpacity, 2.8, dt);
    const rainMat = this.rainLines.material as THREE.LineBasicMaterial;
    rainMat.opacity = this.currentRainOpacity;
    const showRain = this.currentRainOpacity > 0.015;
    this.rainLines.visible = showRain;

    if (showRain) {
      const activeDrops = low ? 110 : this.rainMaxDrops;
      const px = this.playerPos.x;
      const py = this.playerPos.y;
      const pz = this.playerPos.z;
      const minY = py - 2.5;
      const maxY = py + 15.5;
      const halfSpan = 13;
      const span = halfSpan * 2;
      const pos = this.rainPositions;

      for (let i = 0; i < activeDrops; i++) {
        const idx = i * 6;
        let x = pos[idx];
        let y = pos[idx + 1] - this.rainSpeeds[i] * dt;
        let z = pos[idx + 2];

        // Wrap horizontally into a 26x26 box around the moving player
        let dx = x - px;
        let dz = z - pz;
        if (dx > halfSpan) x -= span * Math.ceil((dx - halfSpan) / span);
        else if (dx < -halfSpan) x += span * Math.ceil((-halfSpan - dx) / span);
        if (dz > halfSpan) z -= span * Math.ceil((dz - halfSpan) / span);
        else if (dz < -halfSpan) z += span * Math.ceil((-halfSpan - dz) / span);

        if (y < minY || y > maxY + 3) {
          y = maxY - Math.random() * 2.5;
          x = px + (Math.random() - 0.5) * span;
          z = pz + (Math.random() - 0.5) * span;
        }

        // Keep raindrops slightly clear of immediate camera face (< 1.1m) for clean visibility
        dx = x - px;
        dz = z - pz;
        if (dx * dx + dz * dz < 1.25) {
          x += dx >= 0 ? 1.4 : -1.4;
        }

        pos[idx] = x;
        pos[idx + 1] = y;
        pos[idx + 2] = z;
        pos[idx + 3] = x + 0.08;
        pos[idx + 4] = y - 0.62;
        pos[idx + 5] = z + 0.04;
      }

      const attr = this.rainLines.geometry.getAttribute('position') as THREE.BufferAttribute;
      attr.needsUpdate = true;
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      this.pendingSync = sync;
      gl.flush();
      const poll = () => {
        if (this.disposed || this.tabHidden) {
          if (this.pendingSync) {
            gl.deleteSync(this.pendingSync);
            this.pendingSync = null;
          }
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          if (this.pendingSync === sync) this.pendingSync = null;
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 85);
    }
  }

  private tick = () => {
    if (this.disposed || this.tabHidden) {
      this.frameId = 0;
      return;
    }
    try {
      const dt = Math.min(0.08, this.clock.getDelta());
      this.elapsed += dt;

      this.updatePhysics(dt);
      this.updateHoldMining(dt);
      this.processChunkBuildQueue();
      this.updateFluidsAndFire(dt);
      this.updateMobSpawners(dt);
      this.updateSurvivalMobs(dt);
      this.updatePassiveAnimals(dt);
      this.updateHiredWorkers(dt, this.elapsed);
      this.updateHiredGuards(dt);
      this.animateWorld(dt, this.elapsed);
      this.renderer.render(this.scene, this.camera);
      this.consecutiveTickErrors = 0;
    } catch (err) {
      this.consecutiveTickErrors += 1;
      console.error('[VoxelWorldEngine] Frame error recovered:', err);
      if (this.consecutiveTickErrors >= 10) {
        this.callbacks.onWebglContextLost?.();
        return;
      }
    }

    this.scheduleNextTick();
  };

  private spawnHostileMob(
    kind: RegularHostileMobKind,
    x: number,
    y: number,
    z: number
  ): HostileMob {
    const biomeId = getBiomeIdAt(this.seed, Math.floor(x), Math.floor(z));
    const safeKind = canMobSpawnInBiome(kind, biomeId, this.activeDimension)
      ? kind
      : pickHostileMobForLocation(this.seed, Math.floor(x), Math.floor(z), this.activeDimension);
    const spec = HOSTILE_MOB_SPECS[safeKind];
    const threat = this.threatProfile;
    const isBloodElite = this.isBloodMoon && Math.random() < threat.bloodMoonEliteChance;
    const scaledHp = Math.max(
      14,
      Math.round(spec.hp * threat.mobHpMult * (isBloodElite ? 1.35 : 1.0))
    );
    const scaledDamage = Math.max(
      4,
      Math.round(spec.attackDamage * threat.mobDamageMult * (isBloodElite ? 1.25 : 1.0))
    );
    const scaledSpeedMult = Number(
      (threat.mobSpeedMult * (isBloodElite ? 1.1 : 1.0)).toFixed(2)
    );
    const mob: HostileMob = {
      id: `mob_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
      kind: safeKind,
      name: isBloodElite ? `Blood ${spec.name}` : spec.name,
      x,
      y,
      z,
      yaw: Math.random() * Math.PI * 2,
      hp: scaledHp,
      maxHp: scaledHp,
      attackDamage: scaledDamage,
      speedMultiplier: scaledSpeedMult,
      isBloodMoonElite: isBloodElite,
      velY: 0,
      onGround: true,
      knockbackX: 0,
      knockbackZ: 0,
      hurtTimer: 0,
      attackAnim: 0,
      deathTimer: 0,
      walkPhase: Math.random() * Math.PI * 2,
      wanderAngle: Math.random() * Math.PI * 2,
      wanderTimer: 1.5 + Math.random() * 2.5,
      sunBurnCooldown: 0,
      attackCooldown: 0,
    };
    const rig = buildHostileMobRig(safeKind);
    rig.position.set(mob.x, mob.y, mob.z);
    if (isBloodElite) {
      rig.scale.setScalar(1.12);
    }
    rig.userData.mobId = mob.id;
    this.mobsGroup.add(rig);
    this.mobs.push(mob);
    this.mobMeshes.set(mob.id, rig);
    return mob;
  }

  private spawnWorldBoss(bossId: BossId, x: number, y: number, z: number): HostileMob {
    const spec = WORLD_BOSSES[bossId];
    const threat = this.threatProfile;
    const scaledHp = Math.max(240, Math.round(spec.maxHp * threat.bossHpMult));
    const scaledDamage = Math.max(10, Math.round(spec.attackDamage * threat.bossDamageMult));
    const kind =
      bossId === 'mech_warden'
        ? 'boss_mech_warden'
        : bossId === 'cinder_colossus'
          ? 'boss_cinder_colossus'
          : bossId === 'wither'
            ? 'boss_wither'
            : bossId === 'ender_dragon'
              ? 'boss_ender_dragon'
              : bossId === 'chaos_guardian'
                ? 'boss_chaos_guardian'
                : 'boss_astral_lich';
    const mob: HostileMob = {
      id: `boss_${bossId}_${Date.now()}`,
      kind,
      name: spec.name,
      x,
      y,
      z,
      yaw: 0,
      hp: scaledHp,
      maxHp: scaledHp,
      attackDamage: scaledDamage,
      speedMultiplier: Math.min(1.24, Math.max(0.92, threat.mobSpeedMult)),
      isBoss: true,
      bossId,
      bossPhase: 1,
      aoeCooldown: Math.max(3.2, 4.5 * threat.bossAoeCooldownMult),
      aoeWindup: 0,
      homeX: spec.arenaX,
      homeZ: spec.arenaZ,
      velY: 0,
      onGround: true,
      knockbackX: 0,
      knockbackZ: 0,
      hurtTimer: 0,
      attackAnim: 0,
      deathTimer: 0,
      walkPhase: 0,
      wanderAngle: 0,
      wanderTimer: 2,
      sunBurnCooldown: 0,
      attackCooldown: 1.0,
    };
    const rig = buildWorldBossRig(bossId);
    rig.position.set(mob.x, mob.y, mob.z);
    rig.userData.mobId = mob.id;
    this.mobsGroup.add(rig);
    this.mobs.push(mob);
    this.mobMeshes.set(mob.id, rig);
    return mob;
  }

  /**
   * Checks whether the local player or any connected multiplayer player is within
   * Minecraft's authentic 16-block 3D activation sphere of a Mob Spawner.
   */
  private isAnyPlayerWithinSpawnerRange(cx: number, cy: number, cz: number, radius = 16): boolean {
    const r2 = radius * radius;
    const ldx = this.playerPos.x - cx;
    const ldy = this.playerPos.y + 0.9 - cy;
    const ldz = this.playerPos.z - cz;
    if (ldx * ldx + ldy * ldy + ldz * ldz <= r2) {
      return true;
    }
    for (const remote of this.remoteRigs.values()) {
      const rdx = remote.targetPos.x - cx;
      const rdy = remote.targetPos.y + 0.9 - cy;
      const rdz = remote.targetPos.z - cz;
      if (rdx * rdx + rdy * rdy + rdz * rdz <= r2) {
        return true;
      }
    }
    return false;
  }

  /**
   * Classic Minecraft dungeon torching: any Torch placed within 5.5 blocks (3D)
   * or a claimed 12x12 base / Town Sanctuary suppresses the spawner.
   */
  private isSpawnerSuppressed(sx: number, sy: number, sz: number): boolean {
    const cx = sx + 0.5;
    const cy = sy + 0.5;
    const cz = sz + 0.5;
    const townHere = findTownAt(this.towns, cx, cz);
    if ((townHere && townHere.nonPvp) || findClaimAt(this.claims, cx, cz)) {
      return true;
    }
    const maxTorchDistSq = 5.5 * 5.5;
    for (let i = 0; i < this.torchPositions.length; i++) {
      const t = this.torchPositions[i];
      const dx = t.x + 0.5 - cx;
      const dy = t.y + 0.5 - cy;
      const dz = t.z + 0.5 - cz;
      if (dx * dx + dy * dy + dz * dz <= maxTorchDistSq) {
        return true;
      }
    }
    return false;
  }

  /**
   * Updates all loaded Mob Spawner blocks each frame:
   * - Animates the miniature spinning mob & ember sparks
   * - Enforces Night-Only Survival activation, 16-block player proximity,
   *   5.5-block Torch/Safe-Zone suppression, and Minecraft's 9x9x9 local mob cap (max 4 nearby / 10 global)
   * - Spawns 1–2 hostile mobs into open 2-high air spots on solid blocks within an 8x3x8 volume around the cage
   */
  private updateMobSpawners(dt: number) {
    if (this.mapType === 'lobby' || this.spawnerLookup.size === 0) return;

    const MAX_LOCAL_MOBS = 4;
    const MAX_GLOBAL_MOBS = 10;
    const LOCAL_CAP_RADIUS_SQ = 9 * 9;

    for (const entry of this.spawnerLookup.values()) {
      if (entry.flameBurstTimer > 0) {
        entry.flameBurstTimer = Math.max(0, entry.flameBurstTimer - dt);
      }

      const cx = entry.x + 0.5;
      const cy = entry.y + 0.5;
      const cz = entry.z + 0.5;

      let status: MobSpawnerStatus;
      let active = false;

      const surfAtSpawner = this.getSurfaceYCached(entry.x, entry.z);
      const isUndergroundCave =
        entry.y <= surfAtSpawner - 3 || this.hasSolidRoofAbove(entry.x, entry.y, entry.z);

      if (this.worldMode !== 'survival') {
        status = 'creative_peaceful';
      } else if (this.isSpawnerSuppressed(entry.x, entry.y, entry.z)) {
        status = 'torch_suppressed';
      } else if (!this.isNight && !isUndergroundCave) {
        status = 'daylight';
      } else if (!this.isAnyPlayerWithinSpawnerRange(cx, cy, cz, 16)) {
        status = 'out_of_range';
      } else {
        // Check Minecraft's 9-block local mob cap and global performance cap
        let nearbyMobs = 0;
        for (let i = 0; i < this.mobs.length; i++) {
          const m = this.mobs[i];
          if ((m.deathTimer ?? 0) > 0) continue;
          const dx = m.x - cx;
          const dy = m.y - cy;
          const dz = m.z - cz;
          if (dx * dx + dy * dy + dz * dz <= LOCAL_CAP_RADIUS_SQ) {
            nearbyMobs++;
          }
        }
        if (nearbyMobs >= MAX_LOCAL_MOBS || this.mobs.length >= MAX_GLOBAL_MOBS) {
          status = 'mob_cap';
        } else {
          status = 'active';
          active = true;
        }
      }

      entry.status = status;
      entry.isActive = active;

      if (active) {
        entry.cooldown -= dt;
        // Authentic Minecraft spin acceleration: mini-mob spins faster and faster as spawn timer hits 0!
        const progress = 1 - Math.max(0, Math.min(1, entry.cooldown / Math.max(1, entry.maxCooldown)));
        const spinSpeed = 1.6 + progress * progress * 14.5;
        entry.spinAngle += spinSpeed * dt;

        if (entry.cooldown <= 0) {
          const spawnCount = Math.random() < 0.45 ? 2 : 1;
          let spawned = 0;

          for (let n = 0; n < spawnCount; n++) {
            if (this.mobs.length >= MAX_GLOBAL_MOBS) break;

            for (let attempt = 0; attempt < 16; attempt++) {
              const dx = Math.floor(Math.random() * 9) - 4; // [-4..+4]
              const dz = Math.floor(Math.random() * 9) - 4; // [-4..+4]
              const dy = Math.floor(Math.random() * 3) - 1; // [-1..+1]
              if (dx === 0 && dz === 0 && dy === 0) continue;

              const sx = entry.x + dx;
              const sy = entry.y + dy;
              const sz = entry.z + dz;
              if (!isWithinWorldBounds(sx, sy, sz) || sy <= WORLD_MIN_Y || sy >= WORLD_MAX_Y - 1) {
                continue;
              }
              if (!this.activeChunkSet.has(chunkKey(worldToChunk(sx), worldToChunk(sz)))) {
                continue;
              }

              // Require solid floor underneath and 2-block-tall open space for the mob
              const floorBlocked = this.isBlockedAt(sx + 0.5, sy - 0.5, sz + 0.5);
              const feetClear = !this.isBlockedAt(sx + 0.5, sy + 0.25, sz + 0.5);
              const headClear = !this.isBlockedAt(sx + 0.5, sy + 1.25, sz + 0.5);
              if (!floorBlocked || !feetClear || !headClear) continue;

              // Never spawn inside a player claim (on standard maps), peaceful town sanctuary, or any lit area
              const townAtSpawn = findTownAt(this.towns, sx + 0.5, sz + 0.5);
              if (
                (townAtSpawn && townAtSpawn.nonPvp) ||
                (this.mapType !== 'skyblock' &&
                  this.mapType !== 'oneblock' &&
                  findClaimAt(this.claims, sx + 0.5, sz + 0.5)) ||
                !this.isDarkUnlitForMobSpawn(sx + 0.5, sy, sz + 0.5)
              ) {
                continue;
              }

              // Avoid spawning directly on top of the local player
              if (
                Math.hypot(this.playerPos.x - (sx + 0.5), this.playerPos.z - (sz + 0.5)) < 1.8
              ) {
                continue;
              }

              // Strictly enforce biome-locked hostile mob spawns
              const spawnBiome = getBiomeIdAt(this.seed, sx, sz);
              if (!canMobSpawnInBiome(entry.mobKind, spawnBiome, this.activeDimension)) {
                continue;
              }

              this.spawnHostileMob(entry.mobKind, sx + 0.5, sy, sz + 0.5);
              spawned++;
              break;
            }
          }

          if (spawned > 0) {
            entry.flameBurstTimer = 0.75;
            entry.maxCooldown = 8 + Math.random() * 6;
            entry.cooldown = entry.maxCooldown;
          } else {
            // Retry shortly if all candidate spots were temporarily obstructed
            entry.cooldown = 2.5;
          }
        }
      } else {
        // Gentle idle spin when dormant (daylight, out of range, or suppressed)
        entry.spinAngle += 0.55 * dt;
        // Reset initial activation delay when player leaves range or daytime resets it
        if (status === 'daylight' || status === 'out_of_range' || status === 'torch_suppressed') {
          entry.cooldown = Math.min(entry.cooldown, 3.5);
          if (entry.cooldown < 2.0) entry.cooldown = 3.5;
        }
      }

      updateMobSpawnerVisuals(entry.mesh, {
        active,
        spinAngle: entry.spinAngle,
        flameBurst: entry.flameBurstTimer / 0.75,
        elapsed: this.elapsed,
      });
    }
  }

  private scheduleNextTick() {
    if (this.disposed || this.tabHidden) {
      this.frameId = 0;
      return;
    }
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private startLoop() {
    this.tabHidden = document.hidden;
    if (!this.tabHidden) {
      this.tick();
    }
  }

  public setBackEquipment(kind: BackEquipmentKind, energy: number) {
    this.backEquipment = kind;
    this.jetpackEnergy = Math.max(0, energy);
  }

  public clearRuntimeFluidAt(x: number, y: number, z: number) {
    this.removeRuntimeVoxel(x, y, z);
    this.wakeFluidNeighborhood(x, y, z);
  }

  public damageOrRemoveAnimal(
    animalId: string,
    damage: number
  ): { killed: boolean; kind?: PassiveAnimalKind; name?: string; hp?: number; maxHp?: number } {
    const idx = this.animals.findIndex((a) => a.id === animalId);
    if (idx < 0) return { killed: false };
    const a = this.animals[idx];
    a.hp = Math.max(0, a.hp - damage);
    a.hurtTimer = 0.45;
    a.wanderTimer = 1.6;
    // Knock animal away from player so it visibly recoils and flees
    const fleeAngle = Math.atan2(a.x - this.playerPos.x, a.z - this.playerPos.z);
    if (Number.isFinite(fleeAngle)) {
      a.wanderAngle = fleeAngle;
      a.yaw = fleeAngle;
      const kx = a.x + Math.sin(fleeAngle) * 0.48;
      const kz = a.z + Math.cos(fleeAngle) * 0.48;
      const ky = this.findStandableYAt(kx, a.y, kz);
      if (ky !== null && Math.abs(ky - a.y) <= 1.25) {
        a.x = kx;
        a.y = ky;
        a.z = kz;
      }
    }

    // Impact particle burst on hit
    const burstCount = a.hp <= 0 ? 6 : 3;
    for (let k = 0; k < burstCount; k++) {
      this.spawnFluidParticle(
        'ember',
        a.x + (Math.random() - 0.5) * 0.5,
        a.y + 0.55 + Math.random() * 0.35,
        a.z + (Math.random() - 0.5) * 0.5,
        (Math.random() - 0.5) * 2.2,
        1.2 + Math.random() * 1.4,
        (Math.random() - 0.5) * 2.2,
        0.42,
        0.1
      );
    }

    if (a.hp <= 0) {
      this.animals.splice(idx, 1);
      const mesh = this.animalMeshes.get(animalId);
      if (mesh) {
        this.animalsGroup.remove(mesh);
        disposeObject3D(mesh);
        this.animalMeshes.delete(animalId);
      }
      if (this.currentHover?.animalId === animalId) {
        this.applyHoverVisual(null);
      }
      return { killed: true, kind: a.kind, name: a.name, hp: 0, maxHp: a.maxHp };
    }
    if (this.currentHover?.animalId === animalId) {
      this.applyHoverVisual({ ...this.currentHover, animalHp: a.hp });
    }
    return { killed: false, kind: a.kind, name: a.name, hp: a.hp, maxHp: a.maxHp };
  }

  public clearHostileMobs(): number {
    const count = this.mobs.length;
    if (count > 0) {
      this.clearMobs();
    }
    return count;
  }

  public setAnimalSheared(animalId: string, sheared: boolean): boolean {
    const a = this.animals.find((item) => item.id === animalId);
    if (!a || a.kind !== 'sheep') return false;
    if (a.sheared === sheared) return false;
    a.sheared = sheared;
    a.shearedAtMs = sheared ? Date.now() : undefined;
    const oldMesh = this.animalMeshes.get(animalId);
    if (oldMesh) {
      this.animalsGroup.remove(oldMesh);
      disposeObject3D(oldMesh);
    }
    const nextMesh = buildPassiveAnimalMesh(a.id, a.kind, sheared);
    nextMesh.userData.legs = {
      fl: nextMesh.getObjectByName('legFL') ?? null,
      fr: nextMesh.getObjectByName('legFR') ?? null,
      bl: nextMesh.getObjectByName('legBL') ?? null,
      br: nextMesh.getObjectByName('legBR') ?? null,
    };
    nextMesh.position.set(a.x, a.y, a.z);
    nextMesh.rotation.y = a.yaw;
    this.animalsGroup.add(nextMesh);
    this.animalMeshes.set(animalId, nextMesh);
    return true;
  }

  public spawnPassiveAnimalNear(kind: PassiveAnimalKind, x: number, y: number, z: number): boolean {
    if (this.mapType === 'lobby' || this.animals.length >= 16) return false;
    const spec = PASSIVE_ANIMAL_SPECS[kind];
    const id = `animal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const animal: PassiveAnimal = {
      id,
      kind,
      name: spec.name,
      x,
      y,
      z,
      yaw: Math.random() * Math.PI * 2,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      walkPhase: 0,
      wanderAngle: Math.random() * Math.PI * 2,
      wanderTimer: 2 + Math.random() * 3,
      hurtTimer: 0,
      sheared: false,
    };
    const mesh = buildPassiveAnimalMesh(id, kind, false);
    mesh.userData.legs = {
      fl: mesh.getObjectByName('legFL') ?? null,
      fr: mesh.getObjectByName('legFR') ?? null,
      bl: mesh.getObjectByName('legBL') ?? null,
      br: mesh.getObjectByName('legBR') ?? null,
    };
    mesh.position.set(x, y, z);
    mesh.rotation.y = animal.yaw;
    this.animals.push(animal);
    this.animalsGroup.add(mesh);
    this.animalMeshes.set(id, mesh);
    return true;
  }

  public summonPassiveMobs(kind: PassiveAnimalKind, count: number = 1): number {
    if (this.mapType === 'lobby') return 0;
    const clamped = Math.max(1, Math.min(6, Math.floor(count)));
    let spawned = 0;
    const forwardX = -Math.sin(this.yaw);
    const forwardZ = -Math.cos(this.yaw);
    for (let i = 0; i < clamped; i++) {
      const spread = (i - (clamped - 1) / 2) * 1.4;
      const dist = 3.2 + (i % 2) * 1.3;
      const tx = this.playerPos.x + forwardX * dist - forwardZ * spread;
      const tz = this.playerPos.z + forwardZ * dist + forwardX * spread;
      const standY =
        this.findStandableYAt(tx, this.playerPos.y + 1, tz) ??
        Math.max(WORLD_MIN_Y + 2, this.getSurfaceYCached(Math.floor(tx), Math.floor(tz)) + 1);
      if (this.spawnPassiveAnimalNear(kind, tx, standY, tz)) {
        spawned++;
      }
    }
    return spawned;
  }

  private trySpawnWildPassiveAnimal(preferredKind?: PassiveAnimalKind): boolean {
    const kinds: PassiveAnimalKind[] = ['sheep', 'cow', 'pig', 'chicken'];
    const kind = preferredKind ?? kinds[Math.floor(Math.random() * kinds.length)]!;
    const avoidStarterTown = this.mapType !== 'skyblock' && this.mapType !== 'oneblock';
    for (let tries = 0; tries < 14; tries++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 16 + Math.random() * 20;
      const sx = Math.floor(this.playerPos.x + Math.cos(angle) * dist);
      const sz = Math.floor(this.playerPos.z + Math.sin(angle) * dist);
      if (!isWithinWorldBounds(sx, 0, sz)) continue;
      if (avoidStarterTown && Math.hypot(sx, sz) < SPAWN_TOWN_RADIUS + 3) continue;
      const surfY = this.getSurfaceYCached(sx, sz);
      const sy = surfY + 1;
      if (sy <= WORLD_MIN_Y + 2 || sy >= WORLD_MAX_Y - 3) continue;
      const floorId = this.getVoxelIdAtWorld(sx, sy - 1, sz);
      const feetId = this.getVoxelIdAtWorld(sx, sy, sz);
      const headId = this.getVoxelIdAtWorld(sx, sy + 1, sz);
      const validGround =
        floorId !== ID_AIR &&
        floorId !== ID_WATER &&
        floorId !== ID_LAVA &&
        floorId !== ID_FIRE &&
        floorId !== ID_LEAVES &&
        floorId !== ID_WOOD_LOG &&
        floorId !== ID_BEDROCK;
      const feetClear =
        feetId === ID_AIR ||
        feetId === ID_TALL_GRASS ||
        !this.isBlockedAt(sx + 0.5, sy + 0.35, sz + 0.5);
      const headClear =
        headId === ID_AIR || !this.isBlockedAt(sx + 0.5, sy + 1.15, sz + 0.5);
      if (validGround && feetClear && headClear) {
        return this.spawnPassiveAnimalNear(kind, sx + 0.5, sy, sz + 0.5);
      }
    }
    return false;
  }

  private updatePassiveAnimals(dt: number) {
    if (this.mapType === 'lobby') {
      if (this.animals.length > 0) this.clearPassiveAnimals();
      return;
    }
    if (this.activeDimension !== 'overworld') return;
    const now = performance.now();
    const nowEpoch = Date.now();

    // Gentle, Minecraft-paced passive animal spawning (Sheep, Cows, Pigs, Chickens)
    const nearbyAnimals = this.animals.filter(
      (a) => Math.hypot(a.x - this.playerPos.x, a.z - this.playerPos.z) <= 38
    );
    if (now - this.lastAnimalSpawnCheck > 12_000) {
      this.lastAnimalSpawnCheck = now;
      if (
        this.animals.length < 8 &&
        nearbyAnimals.length < 6 &&
        (nearbyAnimals.length < 3 || Math.random() < 0.55)
      ) {
        const countByKind: Record<PassiveAnimalKind, number> = {
          sheep: 0,
          cow: 0,
          pig: 0,
          chicken: 0,
        };
        for (const a of nearbyAnimals) {
          countByKind[a.kind] = (countByKind[a.kind] || 0) + 1;
        }
        const orderedSpecies: PassiveAnimalKind[] = (
          ['sheep', 'cow', 'pig', 'chicken'] as PassiveAnimalKind[]
        ).sort((a, b) => countByKind[a] - countByKind[b]);
        this.trySpawnWildPassiveAnimal(orderedSpecies[0]);
      }
    }

    // Also accelerate dark-room spawns on Cursed Earth blocks using cached coordinates!
    if (
      this.worldMode === 'survival' &&
      this.cursedEarthCoords.length > 0 &&
      this.mobs.length < 10 &&
      now - this.lastMobSpawnCheck > 3200
    ) {
      this.lastMobSpawnCheck = now;
      for (let i = 0; i < this.cursedEarthCoords.length; i++) {
        const d = this.cursedEarthCoords[i];
        const dist = Math.hypot(d.x + 0.5 - this.playerPos.x, d.z + 0.5 - this.playerPos.z);
        if (dist < 4 || dist > 26) continue;
        if (isProtectedByTorch(this.torchPositions, d.x + 0.5, d.z + 0.5, d.y + 1)) continue;
        if (
          this.getVoxelIdAtWorld(d.x, d.y + 1, d.z) === ID_AIR &&
          this.getVoxelIdAtWorld(d.x, d.y + 2, d.z) === ID_AIR
        ) {
          this.spawnHostileMob('night_stalker', d.x + 0.5, d.y + 1, d.z + 0.5);
          break;
        }
      }
    }

    // Move & animate wandering passive animals + regrow Sheep wool over time
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      if (Math.hypot(a.x - this.playerPos.x, a.z - this.playerPos.z) > 56 || a.y < -30) {
        this.animals.splice(i, 1);
        const mesh = this.animalMeshes.get(a.id);
        if (mesh) {
          this.animalsGroup.remove(mesh);
          disposeObject3D(mesh);
          this.animalMeshes.delete(a.id);
        }
        continue;
      }

      if (a.kind === 'sheep' && a.sheared && a.shearedAtMs && nowEpoch - a.shearedAtMs >= 45_000) {
        this.setAnimalSheared(a.id, false);
      }

      a.wanderTimer = (a.wanderTimer ?? 2) - dt;
      if (a.wanderTimer <= 0) {
        a.wanderTimer = 2.4 + Math.random() * 3.8;
        a.wanderAngle = Math.random() * Math.PI * 2;
      }
      if ((a.hurtTimer ?? 0) > 0) {
        a.hurtTimer = Math.max(0, (a.hurtTimer ?? 0) - dt);
      }

      const speed = (a.hurtTimer ?? 0) > 0 ? 3.2 : 1.05;
      const moveX = Math.sin(a.wanderAngle ?? 0) * speed * dt;
      const moveZ = Math.cos(a.wanderAngle ?? 0) * speed * dt;
      const nx = a.x + moveX;
      const nz = a.z + moveZ;
      const nextY = this.findStandableYAt(nx, a.y, nz);
      if (nextY !== null && Math.abs(nextY - a.y) <= 1.25) {
        a.x = nx;
        a.y += (nextY - a.y) * Math.min(1, dt * 10);
        a.z = nz;
        a.yaw = a.wanderAngle ?? a.yaw;
        a.walkPhase = (a.walkPhase ?? 0) + dt * speed * 4.5;
      } else {
        a.wanderAngle = (a.wanderAngle ?? 0) + Math.PI * 0.65;
      }

      const mesh = this.animalMeshes.get(a.id);
      if (mesh) {
        const hurtHop = (a.hurtTimer ?? 0) > 0 ? Math.sin(((a.hurtTimer ?? 0) / 0.45) * Math.PI) * 0.28 : 0;
        mesh.position.set(a.x, a.y + hurtHop, a.z);
        mesh.rotation.y = a.yaw;
        mesh.rotation.z = (a.hurtTimer ?? 0) > 0 ? Math.sin((a.hurtTimer ?? 0) * 32) * 0.18 : 0;
        const swing = Math.sin(a.walkPhase ?? 0) * 0.45;
        const legs = mesh.userData.legs as
          | {
              fl: THREE.Object3D | null;
              fr: THREE.Object3D | null;
              bl: THREE.Object3D | null;
              br: THREE.Object3D | null;
            }
          | undefined;
        if (legs) {
          if (legs.fl) legs.fl.rotation.x = swing;
          if (legs.fr) legs.fr.rotation.x = -swing;
          if (legs.bl) legs.bl.rotation.x = -swing;
          if (legs.br) legs.br.rotation.x = swing;
        }
      }
    }
  }

  private findStandableYAt(wx: number, refY: number, wz: number): number | null {
    const bx = Math.floor(wx);
    const bz = Math.floor(wz);
    if (!isWithinWorldBounds(bx, 0, bz)) return null;
    const baseY = Math.round(refY);
    const checkMachines = this.machineCoordSet.size > 0;
    // Check dy=0 first (hits ~95% of flat walking immediately) before stepping up/down
    const dyOrder = [0, 1, -1, 2, -2, -3];
    for (let idx = 0; idx < 6; idx++) {
      const fy = baseY + dyOrder[idx];
      if (fy <= WORLD_MIN_Y + 1 || fy >= WORLD_MAX_Y - 2) continue;
      const floorId = this.getVoxelIdIfLoaded(bx, fy - 1, bz);
      if (
        floorId === null ||
        floorId === ID_AIR ||
        floorId === ID_WATER ||
        floorId === ID_LAVA ||
        floorId === ID_FIRE ||
        floorId === ID_TORCH
      ) {
        continue;
      }
      const feetId = this.getVoxelIdIfLoaded(bx, fy, bz);
      if (
        feetId === null ||
        !(
          feetId === ID_AIR ||
          feetId === ID_WHEAT_CROP ||
          feetId === ID_CARROT_CROP ||
          feetId === ID_POTATO_CROP ||
          feetId === ID_OAK_SAPLING ||
          feetId === ID_TALL_GRASS ||
          feetId === ID_TORCH ||
          feetId === ID_REDSTONE_DUST
        )
      ) {
        continue;
      }
      const headId = this.getVoxelIdIfLoaded(bx, fy + 1, bz);
      if (headId === null || (headId !== ID_AIR && headId !== ID_TORCH)) continue;
      if (!checkMachines || !this.machineCoordSet.has(voxelKey(bx, fy, bz))) {
        return fy;
      }
    }
    return null;
  }

  private findSafeWorkerSpawnNearPlayer(slotIndex: number): { x: number; y: number; z: number } {
    const baseAngle = (slotIndex * 2.39996) % (Math.PI * 2);
    for (let ring = 0; ring < 4; ring++) {
      const dist = 2.4 + ring * 1.4;
      for (let step = 0; step < 8; step++) {
        const a = baseAngle + step * (Math.PI / 4);
        const cx = Math.floor(this.playerPos.x + Math.cos(a) * dist) + 0.5;
        const cz = Math.floor(this.playerPos.z + Math.sin(a) * dist) + 0.5;
        const sy = this.findStandableYAt(cx, this.playerPos.y, cz);
        if (sy !== null) {
          return { x: cx, y: sy, z: cz };
        }
      }
    }
    // Fallback right beside player
    const fallbackY = this.findStandableYAt(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    return {
      x: this.playerPos.x,
      y: fallbackY ?? Math.floor(this.playerPos.y),
      z: this.playerPos.z,
    };
  }

  private findAdjacentStandableSpot(
    bx: number,
    by: number,
    bz: number
  ): { x: number; y: number; z: number } | null {
    const offsets: [number, number][] = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ];
    for (let i = 0; i < offsets.length; i++) {
      const sx = bx + offsets[i][0] + 0.5;
      const sz = bz + offsets[i][1] + 0.5;
      const sy = this.findStandableYAt(sx, by, sz);
      if (sy !== null) {
        return { x: sx, y: sy, z: sz };
      }
    }
    return null;
  }

  private getLocalPrimaryClaim(): LandClaim12x12 | null {
    if (!this.claims.length) return null;
    const owned = this.claims.filter((c) => c.ownerId === this.localUid);
    const pool = owned.length > 0 ? owned : this.claims.filter((c) =>
      isTrustedFriendOnClaim(c, { uid: this.localUid, displayName: this.localDisplayName })
    );
    if (pool.length === 0) return null;
    let best = pool[0];
    let bestD2 = Infinity;
    for (let i = 0; i < pool.length; i++) {
      const c = pool[i];
      const dims = getClaimDimensions(c);
      const cx = c.minX + dims.sizeX * 0.5;
      const cz = c.minZ + dims.sizeZ * 0.5;
      const d2 = (cx - this.playerPos.x) ** 2 + (cz - this.playerPos.z) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = c;
      }
    }
    return best;
  }

  private getWorkerBaseDropOff(
    slotIndex: number,
    assignedMachineId?: string
  ): { x: number; y: number; z: number } {
    if (assignedMachineId) {
      const assigned = this.machines.find(
        (m) => m.id === assignedMachineId && (m.dimensionId || 'overworld') === 'overworld'
      );
      if (assigned) {
        const machineClaim = findClaimAt(this.claims, assigned.x, assigned.z);
        const identity = { uid: this.localUid, displayName: this.localDisplayName };
        const canUseAssigned = machineClaim
          ? hasClaimPermission(machineClaim, identity, 'workerStorage')
          : assigned.ownerId === this.localUid || assigned.ownerId === 'system';
        if (canUseAssigned) {
          const stand = this.findAdjacentStandableSpot(assigned.x, assigned.y, assigned.z);
          if (stand) return stand;
          const sy = this.findStandableYAt(assigned.x + 0.5, assigned.y + 1, assigned.z + 0.5);
          return { x: assigned.x + 0.5, y: sy ?? assigned.y + 1, z: assigned.z + 0.5 };
        }
      }
    }
    const claim = this.getLocalPrimaryClaim();
    if (claim) {
      // Prefer Claim Beacon or ME Controller / Storage inside the player's claimed zone
      const dims = getClaimDimensions(claim);
      const maxX = claim.minX + dims.sizeX;
      const maxZ = claim.minZ + dims.sizeZ;
      for (let i = 0; i < this.machines.length; i++) {
        const m = this.machines[i];
        if (
          (m.dimensionId || 'overworld') === 'overworld' &&
          m.x >= claim.minX &&
          m.x < maxX &&
          m.z >= claim.minZ &&
          m.z < maxZ &&
          (m.kind === 'me_controller' || m.kind === 'claim_beacon')
        ) {
          const stand = this.findAdjacentStandableSpot(m.x, m.y, m.z);
          if (stand) return stand;
        }
      }
      const cx = claim.beaconX !== undefined ? claim.beaconX + 0.5 : claim.minX + dims.sizeX * 0.5;
      const cz = claim.beaconZ !== undefined ? claim.beaconZ + 0.5 : claim.minZ + dims.sizeZ * 0.5;
      const surfY = this.getSurfaceYCached(Math.floor(cx), Math.floor(cz));
      const sy = this.findStandableYAt(cx, surfY + 1, cz);
      return { x: cx, y: sy ?? surfY + 1, z: cz };
    }
    return this.findSafeWorkerSpawnNearPlayer(slotIndex);
  }

  private findSafeWorkerSpawnNearAnchor(
    ax: number,
    ay: number,
    az: number,
    slotIndex: number
  ): { x: number; y: number; z: number } {
    const baseAngle = (slotIndex * 2.39996) % (Math.PI * 2);
    for (let ring = 0; ring < 4; ring++) {
      const dist = 1.8 + ring * 1.3;
      for (let step = 0; step < 8; step++) {
        const a = baseAngle + step * (Math.PI / 4);
        const cx = Math.floor(ax + Math.cos(a) * dist) + 0.5;
        const cz = Math.floor(az + Math.sin(a) * dist) + 0.5;
        const sy = this.findStandableYAt(cx, ay, cz);
        if (sy !== null) {
          return { x: cx, y: sy, z: cz };
        }
      }
    }
    const sy = this.findStandableYAt(ax, ay, az);
    return { x: ax, y: sy ?? ay, z: az };
  }

  private isPointInsideAnyClaim(wx: number, wz: number): boolean {
    if (this.mapType === 'skyblock' || this.mapType === 'oneblock' || this.claims.length === 0) {
      return false;
    }
    return Boolean(findClaimAt(this.claims, wx, wz));
  }

  /**
   * Always finds a standable position strictly OUTSIDE all claimed zones (used for spawning,
   * staging, idle exit, and all fallbacks so workers never linger inside claimed zones).
   */
  private findOutsideClaimPerimeterSpot(
    anchorX: number,
    anchorY: number,
    anchorZ: number,
    slotIndex: number,
    extraMargin = 3
  ): { x: number; y: number; z: number } {
    if (this.mapType === 'skyblock' || this.mapType === 'oneblock') {
      const baseAngle = (slotIndex * 2.39996) % (Math.PI * 2);
      for (let step = 0; step < 8; step++) {
        const ang = baseAngle + step * (Math.PI / 4);
        const cx = Math.floor(anchorX + Math.cos(ang) * 4.5) + 0.5;
        const cz = Math.floor(anchorZ + Math.sin(ang) * 4.5) + 0.5;
        const sy = this.findStandableYAt(cx, anchorY, cz);
        if (sy !== null) return { x: cx, y: sy, z: cz };
      }
      return this.findSafeWorkerSpawnNearAnchor(anchorX, anchorY, anchorZ, slotIndex);
    }

    const claim = findClaimAt(this.claims, anchorX, anchorZ) || this.getLocalPrimaryClaim();
    if (claim) {
      const dims = getClaimDimensions(claim);
      const minX = claim.minX;
      const maxX = claim.minX + dims.sizeX;
      const minZ = claim.minZ;
      const maxZ = claim.minZ + dims.sizeZ;
      const spanX = Math.max(2, dims.sizeX - 2);
      const spanZ = Math.max(2, dims.sizeZ - 2);
      const margins = [extraMargin, extraMargin + 2, extraMargin + 5, extraMargin + 9];

      for (let mIdx = 0; mIdx < margins.length; mIdx++) {
        const margin = margins[mIdx];
        for (let s = 0; s < 12; s++) {
          const idx = (slotIndex + s) % 12;
          const side = idx % 4;
          const frac = ((Math.floor(idx / 4) + 0.5) / 3);
          let bx: number;
          let bz: number;
          if (side === 0) {
            bx = Math.floor(minX + 1 + frac * spanX);
            bz = Math.floor(minZ - margin);
          } else if (side === 1) {
            bx = Math.floor(maxX + margin);
            bz = Math.floor(minZ + 1 + frac * spanZ);
          } else if (side === 2) {
            bx = Math.floor(minX + 1 + frac * spanX);
            bz = Math.floor(maxZ + margin);
          } else {
            bx = Math.floor(minX - margin);
            bz = Math.floor(minZ + 1 + frac * spanZ);
          }
          const wx = bx + 0.5;
          const wz = bz + 0.5;
          if (!isWithinWorldBounds(bx, 0, bz)) continue;
          if (findClaimAt(this.claims, wx, wz) || findTownAt(this.towns, wx, wz)) continue;
          const surfY = this.getSurfaceYCached(bx, bz);
          const sy = this.findStandableYAt(wx, surfY + 1, wz);
          if (sy !== null) {
            return { x: wx, y: sy, z: wz };
          }
        }
      }

      // Guaranteed outside-claim surface coordinate even if perimeter chunks are still streaming
      const side = slotIndex % 4;
      const gx =
        side === 1
          ? Math.floor(maxX + extraMargin + 1)
          : side === 3
          ? Math.floor(minX - extraMargin - 1)
          : Math.floor(minX + dims.sizeX * 0.5);
      const gz =
        side === 0
          ? Math.floor(minZ - extraMargin - 1)
          : side === 2
          ? Math.floor(maxZ + extraMargin + 1)
          : Math.floor(minZ + dims.sizeZ * 0.5);
      const surfY = this.getSurfaceYCached(gx, gz);
      return { x: gx + 0.5, y: surfY + 1, z: gz + 0.5 };
    }

    // No claim exists yet: stage outside a 10-block perimeter around anchor
    const baseAngle = (slotIndex * 2.39996) % (Math.PI * 2);
    for (let step = 0; step < 12; step++) {
      const ang = baseAngle + step * (Math.PI / 6);
      const bx = Math.floor(anchorX + Math.cos(ang) * 10.5);
      const bz = Math.floor(anchorZ + Math.sin(ang) * 10.5);
      const wx = bx + 0.5;
      const wz = bz + 0.5;
      if (!isWithinWorldBounds(bx, 0, bz)) continue;
      if (findClaimAt(this.claims, wx, wz) || findTownAt(this.towns, wx, wz)) continue;
      const surfY = this.getSurfaceYCached(bx, bz);
      const sy = this.findStandableYAt(wx, surfY + 1, wz);
      if (sy !== null) return { x: wx, y: sy, z: wz };
    }
    const fallbackX = Math.floor(anchorX + Math.cos(baseAngle) * 11);
    const fallbackZ = Math.floor(anchorZ + Math.sin(baseAngle) * 11);
    return {
      x: fallbackX + 0.5,
      y: this.getSurfaceYCached(fallbackX, fallbackZ) + 1,
      z: fallbackZ + 0.5,
    };
  }

  /**
   * Computes the shortest direct exit point just outside the claim containing (wx, wz).
   */
  private findNearestClaimExitSpot(
    wx: number,
    wy: number,
    wz: number,
    slotIndex: number
  ): { x: number; y: number; z: number } {
    const claim = findClaimAt(this.claims, wx, wz);
    if (!claim) {
      return this.findOutsideClaimPerimeterSpot(wx, wy, wz, slotIndex, 3);
    }
    const dims = getClaimDimensions(claim);
    const minX = claim.minX;
    const maxX = claim.minX + dims.sizeX;
    const minZ = claim.minZ;
    const maxZ = claim.minZ + dims.sizeZ;
    const clampedX = Math.min(maxX - 1, Math.max(minX + 1, wx));
    const clampedZ = Math.min(maxZ - 1, Math.max(minZ + 1, wz));
    const margin = 2.6;

    const exits = [
      { x: Math.floor(clampedX) + 0.5, z: Math.floor(minZ - margin) + 0.5 },
      { x: Math.floor(maxX + margin) + 0.5, z: Math.floor(clampedZ) + 0.5 },
      { x: Math.floor(clampedX) + 0.5, z: Math.floor(maxZ + margin) + 0.5 },
      { x: Math.floor(minX - margin) + 0.5, z: Math.floor(clampedZ) + 0.5 },
    ].sort((a, b) => Math.hypot(a.x - wx, a.z - wz) - Math.hypot(b.x - wx, b.z - wz));

    for (let i = 0; i < exits.length; i++) {
      const ex = exits[i];
      const bx = Math.floor(ex.x);
      const bz = Math.floor(ex.z);
      if (!isWithinWorldBounds(bx, 0, bz)) continue;
      if (findClaimAt(this.claims, ex.x, ex.z) || findTownAt(this.towns, ex.x, ex.z)) continue;
      const surfY = this.getSurfaceYCached(bx, bz);
      const sy = this.findStandableYAt(ex.x, surfY + 1, ex.z);
      if (sy !== null) {
        return { x: ex.x, y: sy, z: ex.z };
      }
    }

    return this.findOutsideClaimPerimeterSpot(
      minX + dims.sizeX * 0.5,
      wy,
      minZ + dims.sizeZ * 0.5,
      slotIndex,
      3
    );
  }

  private isOutsideClaimAndSafe(bx: number, bz: number, anchorX: number, anchorZ: number): boolean {
    if (!isWithinWorldBounds(bx, 0, bz)) return false;
    const wx = bx + 0.5;
    const wz = bz + 0.5;
    // Never work inside Safe Towns or Villages
    if (findTownAt(this.towns, wx, wz)) return false;

    if (this.mapType === 'skyblock' || this.mapType === 'oneblock') {
      // On Skyblock islands, there are no towns and farmers build & farm directly inside the player's claim
      const claimHere = findClaimAt(this.claims, wx, wz);
      if (claimHere && claimHere.ownerId !== this.localUid) return false;
      const ownClaim = this.getLocalPrimaryClaim();
      if (ownClaim && (!claimHere || claimHere.id !== ownClaim.id)) return false;
      return Math.hypot(wx - anchorX, wz - anchorZ) >= 1.5;
    }

    // Strict Outside-Claim rule in standard Overworld: workers must leave ALL claimed zones!
    if (findClaimAt(this.claims, wx, wz)) return false;

    // If the player hasn't placed a Claim Beacon yet, still walk outside a 9-block camp perimeter
    const ownClaim = this.getLocalPrimaryClaim();
    if (!ownClaim && Math.hypot(wx - anchorX, wz - anchorZ) < 9.0) {
      return false;
    }
    return true;
  }

  public setStorageAndTownSellState(
    storageInventory: Partial<Record<ResourceItemId, number>>,
    ae2TownSellOrders?: Partial<Record<ResourceItemId, number>>,
    ae2AutoSellKeepThresholds?: Partial<Record<ResourceItemId, number>>
  ): void {
    this.storageInventory = storageInventory || {};
    this.ae2TownSellOrders = ae2TownSellOrders || {};
    this.ae2AutoSellKeepThresholds = ae2AutoSellKeepThresholds || {};
  }

  private hasPendingCourierTownSale(): boolean {
    for (const [itemId, orderQty] of Object.entries(this.ae2TownSellOrders)) {
      const rid = itemId as ResourceItemId;
      if ((orderQty || 0) > 0 && (this.storageInventory[rid] || 0) > 0) {
        return true;
      }
    }
    for (const [itemId, keepMin] of Object.entries(this.ae2AutoSellKeepThresholds)) {
      const rid = itemId as ResourceItemId;
      if (
        typeof keepMin === 'number' &&
        Number.isFinite(keepMin) &&
        keepMin >= 0 &&
        (this.storageInventory[rid] || 0) > keepMin
      ) {
        return true;
      }
    }
    return false;
  }

  private findWorkerJobSite(entry: HiredWorkerEntity): void {
    const base = this.getWorkerBaseDropOff(entry.slotIndex, entry.assignedMachineId);
    entry.baseX = base.x;
    entry.baseY = base.y;
    entry.baseZ = base.z;
    entry.pendingFarmAction = null;
    entry.targetAnimalId = undefined;
    entry.courierTownRun = false;
    entry.targetWorldBlock = undefined;
    entry.foragingBankruptInput = false;
    entry.stuckSeconds = 0;
    entry.exitingClaim = false;

    const anchorX = Math.floor(base.x);
    const anchorY = Math.floor(base.y);
    const anchorZ = Math.floor(base.z);
    const task = entry.task;
    const assignedClaim = entry.assignedClaimId
      ? this.claims.find((c) => c.id === entry.assignedClaimId) || null
      : null;
    const ownClaim = assignedClaim || findClaimAt(this.claims, base.x, base.z) || this.getLocalPrimaryClaim();
    const claimDims = ownClaim ? getClaimDimensions(ownClaim) : null;
    const claimHalfSpan = claimDims ? Math.max(claimDims.sizeX, claimDims.sizeZ) * 0.5 : 6;

    // --- 1. FARM HARVESTER & ALCHEMIST BOTANIST: Break Tall Grass for Seeds, Build & Tend Dirt Crop Farm OUTSIDE Claim ---
    if (task === 'food' || task === 'alchemist') {
      const now = Date.now();
      for (const [k, exp] of this.pendingWorkerPlantKeys.entries()) {
        if (exp <= now) this.pendingWorkerPlantKeys.delete(k);
      }

      let farmWorkerCount = 0;
      for (const w of this.workerEntries.values()) {
        if ((w.task === 'food' || w.task === 'alchemist') && w.active) farmWorkerCount++;
      }
      farmWorkerCount = Math.max(1, farmWorkerCount);
      const maxOuterPlots = Math.min(24, farmWorkerCount * 6);

      // Single pass over deltas for ripe/growing crops, existing farmland, AND owned outer plot count
      const ripeCrops: Array<{ x: number; y: number; z: number; cropKind: 'wheat_crop' | 'carrot_crop' | 'potato_crop' }> = [];
      const growingCrops: Array<{ x: number; y: number; z: number; cropKind: 'wheat_crop' | 'carrot_crop' | 'potato_crop' }> = [];
      const existingFarmCoords: Array<{ x: number; z: number }> = [];
      const ownedOuterPlotKeys = new Set<string>();
      const maxFarmSearchDist = claimHalfSpan + 24;

      for (const d of Object.values(this.deltas)) {
        if (d.ownerId !== this.localUid || (d.dimensionId || 'overworld') !== 'overworld') {
          continue;
        }
        if (this.mapType === 'skyblock' || this.mapType === 'oneblock') {
          const claimHere = findClaimAt(this.claims, d.x + 0.5, d.z + 0.5);
          if (ownClaim && (!claimHere || claimHere.id !== ownClaim.id)) {
            continue;
          }
        } else if (findClaimAt(this.claims, d.x + 0.5, d.z + 0.5)) {
          continue;
        }
        const isCrop =
          d.kind === 'wheat_crop' || d.kind === 'carrot_crop' || d.kind === 'potato_crop';
        if (isCrop) {
          ownedOuterPlotKeys.add(voxelKey(d.x, d.y, d.z));
        }
        const dist = Math.hypot(d.x + 0.5 - base.x, d.z + 0.5 - base.z);
        if (dist > maxFarmSearchDist) continue;

        if (d.kind === 'farmland') {
          existingFarmCoords.push({ x: d.x, z: d.z });
        } else if (
          d.kind === 'wheat_crop' ||
          d.kind === 'carrot_crop' ||
          d.kind === 'potato_crop'
        ) {
          existingFarmCoords.push({ x: d.x, z: d.z });
          if ((d.stage ?? 0) >= 3) {
            ripeCrops.push({ x: d.x, y: d.y, z: d.z, cropKind: d.kind });
          } else {
            growingCrops.push({ x: d.x, y: d.y, z: d.z, cropKind: d.kind });
          }
        }
      }
      for (const k of this.pendingWorkerPlantKeys.keys()) {
        ownedOuterPlotKeys.add(k);
      }

      // Priority A: Harvest any MATURE (stage >= 3) crop right away and haul it back to base!
      if (ripeCrops.length > 0) {
        ripeCrops.sort(
          (a, b) =>
            Math.hypot(a.x + 0.5 - entry.x, a.z + 0.5 - entry.z) -
            Math.hypot(b.x + 0.5 - entry.x, b.z + 0.5 - entry.z)
        );
        const picked = ripeCrops[entry.slotIndex % Math.min(ripeCrops.length, 3)];
        const standY =
          this.findStandableYAt(picked.x + 0.5, picked.y, picked.z + 0.5) ?? picked.y;
        entry.targetX = picked.x + 0.5;
        entry.targetY = standY;
        entry.targetZ = picked.z + 0.5;
        entry.workLookX = picked.x + 0.5;
        entry.workLookZ = picked.z + 0.9;
        entry.pendingFarmAction = {
          kind: 'harvest',
          x: picked.x,
          y: picked.y,
          z: picked.z,
          cropKind: picked.cropKind,
        };
        entry.aiState = 'outbound';
        entry.stateTimer = 24;
        return;
      }

      // Priority B0: If bankrupt/out of Wheat Seeds in Base Storage & worker pouch, break wild Tall Grass in the world for seeds first!
      const currentOwnedPlots = ownedOuterPlotKeys.size;
      const availableSeeds = (this.storageInventory.wheat_seeds || 0) + (entry.seedPouch || 0);
      const needsSeedsForPlanting =
        currentOwnedPlots < maxOuterPlots
          ? availableSeeds <= 0
          : availableSeeds < 4;

      if (needsSeedsForPlanting) {
        const tallGrassSpots: Array<{ x: number; y: number; z: number; standY: number; isTuft: boolean; dist: number }> = [];
        const isVoidMap = this.mapType === 'skyblock' || this.mapType === 'oneblock';
        const grassScanR = isVoidMap ? 8 : Math.min(24, Math.ceil(claimHalfSpan) + 12);
        const grassStep = isVoidMap ? 1 : 2;
        for (let dx = -grassScanR; dx <= grassScanR && tallGrassSpots.length < 12; dx += grassStep) {
          for (let dz = -grassScanR; dz <= grassScanR && tallGrassSpots.length < 12; dz += grassStep) {
            const bx = anchorX + dx;
            const bz = anchorZ + dz;
            if (!this.isOutsideClaimAndSafe(bx, bz, base.x, base.z)) continue;
            const surfY = this.getSurfaceYCached(bx, bz);
            if (Math.abs(surfY - anchorY) > 6) continue;
            const groundId = this.getVoxelIdIfLoaded(bx, surfY, bz);
            const aboveId = this.getVoxelIdIfLoaded(bx, surfY + 1, bz);
            if (aboveId === ID_TALL_GRASS || (groundId === ID_GRASS && aboveId === ID_AIR)) {
              const standY = this.findStandableYAt(bx + 0.5, surfY + 1, bz + 0.5);
              if (standY !== null) {
                const dist = Math.hypot(bx + 0.5 - entry.x, bz + 0.5 - entry.z);
                tallGrassSpots.push({
                  x: bx,
                  y: surfY + 1,
                  z: bz,
                  standY,
                  isTuft: aboveId === ID_TALL_GRASS,
                  dist,
                });
              }
            }
          }
        }
        if (tallGrassSpots.length > 0) {
          // Prefer actual tall_grass tufts first, then nearest grass block
          tallGrassSpots.sort((a, b) => {
            if (a.isTuft !== b.isTuft) return a.isTuft ? -1 : 1;
            return a.dist - b.dist;
          });
          const pickedGrass = tallGrassSpots[entry.slotIndex % Math.min(tallGrassSpots.length, 3)];
          entry.targetX = pickedGrass.x + 0.5;
          entry.targetY = pickedGrass.standY;
          entry.targetZ = pickedGrass.z + 0.5;
          entry.workLookX = pickedGrass.x + 0.5;
          entry.workLookZ = pickedGrass.z + 0.9;
          entry.pendingFarmAction = {
            kind: 'break_grass',
            x: pickedGrass.x,
            y: pickedGrass.y,
            z: pickedGrass.z,
            cropKind: 'wheat_crop',
          };
          entry.aiState = 'outbound';
          entry.stateTimer = 20;
          return;
        }
      }

      // Priority B: Till dirt into dark farmland & plant a contiguous active dirt farm outside claim
      if (currentOwnedPlots < maxOuterPlots) {
        const ID_FARMLAND = BLOCK_KIND_TO_ID.farmland;
        const ID_DIRT = BLOCK_KIND_TO_ID.dirt;
        const ID_SAND = BLOCK_KIND_TO_ID.sand;
        const ID_GRAVEL = BLOCK_KIND_TO_ID.gravel;

        let farmHubX = anchorX;
        let farmHubZ = anchorZ;
        const hasExistingFarm = existingFarmCoords.length > 0;
        if (hasExistingFarm) {
          let sumX = 0;
          let sumZ = 0;
          for (let i = 0; i < existingFarmCoords.length; i++) {
            sumX += existingFarmCoords[i].x;
            sumZ += existingFarmCoords[i].z;
          }
          farmHubX = Math.round(sumX / existingFarmCoords.length);
          farmHubZ = Math.round(sumZ / existingFarmCoords.length);
        }

        const isSkyblock = this.mapType === 'skyblock' || this.mapType === 'oneblock';
        const searchMinX = isSkyblock
          ? ownClaim
            ? ownClaim.minX
            : anchorX - 6
          : hasExistingFarm
            ? farmHubX - 5
            : ownClaim && claimDims
              ? ownClaim.minX - 8
              : anchorX - 15;
        const searchMaxX = isSkyblock
          ? ownClaim && claimDims
            ? ownClaim.minX + claimDims.sizeX - 1
            : anchorX + 6
          : hasExistingFarm
            ? farmHubX + 5
            : ownClaim && claimDims
              ? ownClaim.minX + claimDims.sizeX + 7
              : anchorX + 15;
        const searchMinZ = isSkyblock
          ? ownClaim
            ? ownClaim.minZ
            : anchorZ - 6
          : hasExistingFarm
            ? farmHubZ - 5
            : ownClaim && claimDims
              ? ownClaim.minZ - 8
              : anchorZ - 15;
        const searchMaxZ = isSkyblock
          ? ownClaim && claimDims
            ? ownClaim.minZ + claimDims.sizeZ - 1
            : anchorZ + 6
          : hasExistingFarm
            ? farmHubZ + 5
            : ownClaim && claimDims
              ? ownClaim.minZ + claimDims.sizeZ + 7
              : anchorZ + 15;

        const reservedByPeer = new Set<string>();
        for (const peer of this.workerEntries.values()) {
          if (peer.id !== entry.id && peer.pendingFarmAction?.kind === 'plant') {
            reservedByPeer.add(
              voxelKey(peer.pendingFarmAction.x, peer.pendingFarmAction.y, peer.pendingFarmAction.z)
            );
          }
        }

        const scoredCandidates: Array<{
          x: number;
          y: number;
          z: number;
          standY: number;
          score: number;
          hasTallGrass: boolean;
        }> = [];

        const scanBounds = (
          minX: number,
          maxX: number,
          minZ: number,
          maxZ: number,
          allowStoneFallback: boolean,
          step: number
        ) => {
          for (let bx = minX; bx <= maxX && scoredCandidates.length < 16; bx += step) {
            for (let bz = minZ; bz <= maxZ && scoredCandidates.length < 16; bz += step) {
              if (!this.isOutsideClaimAndSafe(bx, bz, base.x, base.z)) continue;
              const distFromBase = Math.hypot(bx + 0.5 - base.x, bz + 0.5 - base.z);
              if (distFromBase > claimHalfSpan + 22) continue;

              const surfY = this.getSurfaceYCached(bx, bz);
              if (Math.abs(surfY - anchorY) > 6) continue;

              // Only inspect already-loaded chunks (never trigger procedural terrain generation in AI loop)
              const groundId = this.getVoxelIdIfLoaded(bx, surfY, bz);
              if (groundId === null) continue;
              const validGround =
                groundId === ID_FARMLAND ||
                groundId === ID_GRASS ||
                groundId === ID_DIRT ||
                groundId === ID_SAND ||
                groundId === ID_GRAVEL ||
                (allowStoneFallback && groundId === ID_STONE);
              if (!validGround) continue;

              const aboveId = this.getVoxelIdIfLoaded(bx, surfY + 1, bz);
              if (aboveId !== ID_AIR && aboveId !== ID_TALL_GRASS) continue;

              const cropKey = voxelKey(bx, surfY + 1, bz);
              if (this.pendingWorkerPlantKeys.has(cropKey) || reservedByPeer.has(cropKey)) continue;
              const existingCrop = this.deltas[cropKey];
              if (existingCrop && existingCrop.kind !== 'air' && existingCrop.kind !== 'tall_grass') continue;

              const existingGround = this.deltas[voxelKey(bx, surfY, bz)];
              if (existingGround?.ownerId && existingGround.ownerId !== this.localUid) continue;

              // Fast zero-allocation machine proximity check (in Skyblock, allow farming right next to claim machines, only skipping the machine cell itself)
              const machMargin = isSkyblock ? 0 : 1;
              let nearMachine = false;
              for (let mIdx = 0; mIdx < this.machines.length; mIdx++) {
                const m = this.machines[mIdx];
                if (
                  Math.abs(m.x - bx) <= machMargin &&
                  Math.abs(m.z - bz) <= machMargin &&
                  m.y >= surfY &&
                  m.y <= surfY + 2
                ) {
                  nearMachine = true;
                  break;
                }
              }
              if (nearMachine) continue;

              const standY = this.findStandableYAt(bx + 0.5, surfY + 1, bz + 0.5);
              if (standY === null) continue;

              const distToHub = Math.hypot(bx - farmHubX, bz - farmHubZ);
              const distToWorker = Math.hypot(bx + 0.5 - entry.x, bz + 0.5 - entry.z);
              const groundBonus =
                groundId === ID_FARMLAND
                  ? -8
                  : groundId === ID_GRASS || groundId === ID_DIRT
                    ? -2
                    : 1;
              const flatBonus = Math.abs(surfY - anchorY) * 1.4;
              const score =
                (hasExistingFarm ? distToHub * 2.4 + distToWorker * 0.45 : distFromBase * 1.5) +
                groundBonus +
                flatBonus;
              scoredCandidates.push({
                x: bx,
                y: surfY + 1,
                z: bz,
                standY,
                score,
                hasTallGrass: aboveId === ID_TALL_GRASS,
              });
            }
          }
        };

        scanBounds(
          searchMinX,
          searchMaxX,
          searchMinZ,
          searchMaxZ,
          false,
          isSkyblock || hasExistingFarm ? 1 : 2
        );
        if (scoredCandidates.length === 0) {
          const wideMinX = isSkyblock
            ? searchMinX
            : ownClaim && claimDims
              ? ownClaim.minX - 11
              : anchorX - 18;
          const wideMaxX = isSkyblock
            ? searchMaxX
            : ownClaim && claimDims
              ? ownClaim.minX + claimDims.sizeX + 10
              : anchorX + 18;
          const wideMinZ = isSkyblock
            ? searchMinZ
            : ownClaim && claimDims
              ? ownClaim.minZ - 11
              : anchorZ - 18;
          const wideMaxZ = isSkyblock
            ? searchMaxZ
            : ownClaim && claimDims
              ? ownClaim.minZ + claimDims.sizeZ + 10
              : anchorZ + 18;
          scanBounds(wideMinX, wideMaxX, wideMinZ, wideMaxZ, true, isSkyblock ? 1 : 2);
        }

        if (scoredCandidates.length > 0) {
          scoredCandidates.sort((a, b) => a.score - b.score);
          const pickIdx = Math.min(scoredCandidates.length - 1, entry.slotIndex % 2);
          const picked = scoredCandidates[pickIdx];
          const cropCycle: ('wheat_crop' | 'carrot_crop' | 'potato_crop')[] = [
            'wheat_crop',
            'wheat_crop',
            'potato_crop',
            'carrot_crop',
          ];
          const chosenCrop = cropCycle[(currentOwnedPlots + entry.slotIndex) % cropCycle.length];
          entry.targetX = picked.x + 0.5;
          entry.targetY = picked.standY;
          entry.targetZ = picked.z + 0.5;
          entry.workLookX = picked.x + 0.5;
          entry.workLookZ = picked.z + 0.9;
          // If the chosen plot currently has tall grass on it (or we have 0 seeds), break tall grass for seeds first!
          entry.pendingFarmAction = {
            kind: picked.hasTallGrass || availableSeeds <= 0 ? 'break_grass' : 'plant',
            x: picked.x,
            y: picked.y,
            z: picked.z,
            cropKind: chosenCrop,
          };
          entry.aiState = 'outbound';
          entry.stateTimer = 24;
          return;
        }
      }

      // Priority C: All dirt farm plots are planted and actively growing -> STAY outside at the dirt farm tending them!
      if (growingCrops.length > 0) {
        const picked = growingCrops[Math.floor(Math.random() * growingCrops.length)];
        const standY =
          this.findStandableYAt(picked.x + 0.5, picked.y, picked.z + 0.5) ?? picked.y;
        entry.targetX = picked.x + 0.5;
        entry.targetY = standY;
        entry.targetZ = picked.z + 0.5;
        entry.workLookX = picked.x + 0.5;
        entry.workLookZ = picked.z + 0.9;
        entry.pendingFarmAction = null;
        entry.aiState = 'outbound';
        entry.stateTimer = 20;
        return;
      }

      // Guaranteed outside-claim fallback
      const spot = this.findOutsideClaimPerimeterSpot(base.x, base.y, base.z, entry.slotIndex, 4);
      entry.targetX = spot.x;
      entry.targetY = spot.y;
      entry.targetZ = spot.z;
      entry.workLookX = spot.x + 0.8;
      entry.workLookZ = spot.z + 0.8;
      entry.pendingFarmAction = null;
      entry.aiState = 'outbound';
      entry.stateTimer = 14;
      return;
    }

    // --- 1B. RANCHER & HUNTER: Stalk & Slay Live 3D Passive Mobs (Cows, Pigs, Sheep, Chickens) Outside Claim ---
    if (task === 'hunter') {
      const wildAnimals = this.animals
        .filter(
          (a) =>
            a.hp > 0 &&
            !this.isPointInsideAnyClaim(a.x, a.z) &&
            !findTownAt(this.towns, a.x, a.z) &&
            Math.hypot(a.x - base.x, a.z - base.z) <= 44
        )
        .sort(
          (a, b) =>
            Math.hypot(a.x - entry.x, a.z - entry.z) -
            Math.hypot(b.x - entry.x, b.z - entry.z)
        );

      let targetAnimal = wildAnimals[0];
      if (!targetAnimal) {
        const huntSpot = this.findOutsideClaimPerimeterSpot(
          base.x,
          base.y,
          base.z,
          entry.slotIndex + Math.floor(Math.random() * 4),
          5
        );
        const preyKinds: PassiveAnimalKind[] = ['cow', 'pig', 'sheep', 'chicken'];
        const chosenPrey =
          preyKinds[(entry.slotIndex + Math.floor(Math.random() * preyKinds.length)) % preyKinds.length];
        this.spawnPassiveAnimalNear(chosenPrey, huntSpot.x, huntSpot.y, huntSpot.z);
        targetAnimal = this.animals[this.animals.length - 1];
      }

      if (targetAnimal && !this.isPointInsideAnyClaim(targetAnimal.x, targetAnimal.z)) {
        entry.targetAnimalId = targetAnimal.id;
        entry.targetX = targetAnimal.x;
        entry.targetY = targetAnimal.y;
        entry.targetZ = targetAnimal.z;
        entry.workLookX = targetAnimal.x;
        entry.workLookZ = targetAnimal.z;
        entry.aiState = 'outbound';
        entry.stateTimer = 18;
        return;
      }
    }

    // --- 1C. LOGISTICS COURIER: Auto-Sell Queued AE2 Items to Town Market and Return with Coins ---
    if (task === 'courier' && this.hasPendingCourierTownSale()) {
      entry.courierTownRun = true;
      const townTargetX = 0.5;
      const townTargetZ = 2.5;
      const distToTown = Math.hypot(townTargetX - base.x, townTargetZ - base.z);
      if (
        this.mapType !== 'skyblock' &&
        this.mapType !== 'oneblock' &&
        distToTown <= 30 &&
        !this.isPointInsideAnyClaim(townTargetX, townTargetZ)
      ) {
        const tx = townTargetX + ((entry.slotIndex % 3) - 1) * 1.2;
        const tz = townTargetZ;
        const surfY = this.getSurfaceYCached(Math.floor(tx), Math.floor(tz));
        const sy = this.findStandableYAt(tx, surfY + 1, tz) ?? surfY + 1;
        entry.targetX = tx;
        entry.targetY = sy;
        entry.targetZ = tz;
        entry.workLookX = townTargetX;
        entry.workLookZ = townTargetZ - 1.5;
        entry.aiState = 'outbound';
        entry.stateTimer = 20;
        return;
      }
      // Walk along the trade road vector toward Spawn Town outside the claim perimeter
      const dirX = distToTown > 1 ? (townTargetX - base.x) / distToTown : 0;
      const dirZ = distToTown > 1 ? (townTargetZ - base.z) / distToTown : -1;
      const travelDist =
        this.mapType === 'skyblock' || this.mapType === 'oneblock'
          ? 5.5
          : Math.max(12, Math.ceil(claimHalfSpan) + 8);
      const roadX = Math.floor(base.x + dirX * travelDist) + 0.5;
      const roadZ = Math.floor(base.z + dirZ * travelDist) + 0.5;
      if (!this.isPointInsideAnyClaim(roadX, roadZ)) {
        const surfY = this.getSurfaceYCached(Math.floor(roadX), Math.floor(roadZ));
        const sy = this.findStandableYAt(roadX, surfY + 1, roadZ);
        if (sy !== null) {
          entry.targetX = roadX;
          entry.targetY = sy;
          entry.targetZ = roadZ;
          entry.workLookX = roadX + dirX;
          entry.workLookZ = roadZ + dirZ;
          entry.aiState = 'outbound';
          entry.stateTimer = 18;
          return;
        }
      }
      const fallbackTownSpot = this.findOutsideClaimPerimeterSpot(base.x, base.y, base.z, entry.slotIndex, 5);
      entry.targetX = fallbackTownSpot.x;
      entry.targetY = fallbackTownSpot.y;
      entry.targetZ = fallbackTownSpot.z;
      entry.workLookX = townTargetX;
      entry.workLookZ = townTargetZ;
      entry.aiState = 'outbound';
      entry.stateTimer = 16;
      return;
    }

    // --- 2. ALL OTHER ROLES (MINING / WOOD / STONE / ENGINEER / COURIER / RARE / ARCANIST): Strictly Leave Claimed Zone ---
    // Detect when processing workers are bankrupt of required raw inputs in Base Storage and must harvest from the world
    if (task === 'carpenter' && (this.storageInventory.wood_log || 0) <= 0) {
      entry.foragingBankruptInput = true;
    } else if (
      task === 'smelter' &&
      (this.storageInventory.iron_ore || 0) <= 0 &&
      (this.storageInventory.copper_ore || 0) <= 0
    ) {
      entry.foragingBankruptInput = true;
    } else if (
      task === 'arcanist' &&
      (this.storageInventory.crystal_ore || 0) <= 0 &&
      (this.storageInventory.aether_crystal || 0) <= 0
    ) {
      entry.foragingBankruptInput = true;
    }
    const ID_GRAVEL = BLOCK_KIND_TO_ID.gravel;
    const ID_COAL_ORE = BLOCK_KIND_TO_ID.coal_ore;
    const ID_COPPER_ORE = BLOCK_KIND_TO_ID.copper_ore;
    const ID_IRON_ORE = BLOCK_KIND_TO_ID.iron_ore;
    const ID_GOLD_ORE = BLOCK_KIND_TO_ID.gold_ore;
    const ID_CRYSTAL_ORE = BLOCK_KIND_TO_ID.crystal_ore;
    const ID_DIAMOND_ORE = BLOCK_KIND_TO_ID.diamond_ore;

    const candidates: Array<{
      tx: number;
      ty: number;
      tz: number;
      lx: number;
      lz: number;
      targetBlock?: { x: number; y: number; z: number; kind: TerrainBlockKind };
    }> = [];
    const isVoidMode = this.mapType === 'skyblock' || this.mapType === 'oneblock';
    const minR = isVoidMode ? 4 : Math.max(8, Math.ceil(claimHalfSpan) + 3);
    const maxR = isVoidMode ? 9 : Math.min(26, Math.ceil(claimHalfSpan) + 12);
    const step = isVoidMode ? 1 : maxR > 16 ? 3 : 2;

    for (let dx = -maxR; dx <= maxR && candidates.length < 8; dx += step) {
      for (let dz = -maxR; dz <= maxR && candidates.length < 8; dz += step) {
        const r2 = dx * dx + dz * dz;
        if (r2 < minR * minR || r2 > maxR * maxR) continue;
        const bx = anchorX + dx;
        const bz = anchorZ + dz;
        if (!this.isOutsideClaimAndSafe(bx, bz, base.x, base.z)) continue;
        const surfY = this.getSurfaceYCached(bx, bz);
        if (Math.abs(surfY - anchorY) > 6) continue;

        const aboveDelta = this.deltas[voxelKey(bx, surfY + 1, bz)];
        if (aboveDelta?.workerPlanted) continue;

        if (task === 'wood' || task === 'carpenter') {
          const id1 = this.getVoxelIdIfLoaded(bx, surfY + 1, bz);
          const id0 = this.getVoxelIdIfLoaded(bx, surfY, bz);
          if (id1 === ID_WOOD_LOG || id1 === ID_OAK_SAPLING || id0 === ID_WOOD_LOG) {
            const stand = this.findAdjacentStandableSpot(bx, surfY + 1, bz);
            if (stand && !this.isPointInsideAnyClaim(stand.x, stand.z)) {
              candidates.push({
                tx: stand.x,
                ty: stand.y,
                tz: stand.z,
                lx: bx + 0.5,
                lz: bz + 0.5,
                targetBlock:
                  id1 === ID_WOOD_LOG
                    ? { x: bx, y: surfY + 1, z: bz, kind: 'wood_log' }
                    : undefined,
              });
            }
          }
        } else if (task === 'iron' || task === 'smelter') {
          const topId = this.getVoxelIdIfLoaded(bx, surfY, bz);
          const wallId = this.getVoxelIdIfLoaded(bx, surfY + 1, bz);
          if (
            topId === ID_IRON_ORE ||
            topId === ID_COAL_ORE ||
            topId === ID_COPPER_ORE ||
            topId === ID_GOLD_ORE ||
            wallId === ID_IRON_ORE ||
            wallId === ID_COAL_ORE ||
            wallId === ID_STONE ||
            topId === ID_STONE
          ) {
            const stand = this.findAdjacentStandableSpot(bx, surfY + 1, bz);
            if (stand && !this.isPointInsideAnyClaim(stand.x, stand.z)) {
              const bKind: TerrainBlockKind =
                wallId === ID_IRON_ORE || topId === ID_IRON_ORE
                  ? 'iron_ore'
                  : wallId === ID_COPPER_ORE || topId === ID_COPPER_ORE
                  ? 'copper_ore'
                  : wallId === ID_COAL_ORE || topId === ID_COAL_ORE
                  ? 'coal_ore'
                  : 'stone';
              candidates.push({
                tx: stand.x,
                ty: stand.y,
                tz: stand.z,
                lx: bx + 0.5,
                lz: bz + 0.5,
                targetBlock: {
                  x: bx,
                  y: wallId !== null && wallId !== ID_AIR ? surfY + 1 : surfY,
                  z: bz,
                  kind: bKind,
                },
              });
            }
          }
        } else if (task === 'stone') {
          const topId = this.getVoxelIdIfLoaded(bx, surfY, bz);
          const wallId = this.getVoxelIdIfLoaded(bx, surfY + 1, bz);
          if (
            topId === ID_COBBLESTONE ||
            topId === ID_STONE ||
            topId === ID_GRAVEL ||
            wallId === ID_COBBLESTONE ||
            wallId === ID_STONE
          ) {
            const stand = this.findAdjacentStandableSpot(bx, surfY + 1, bz);
            if (stand && !this.isPointInsideAnyClaim(stand.x, stand.z)) {
              candidates.push({
                tx: stand.x,
                ty: stand.y,
                tz: stand.z,
                lx: bx + 0.5,
                lz: bz + 0.5,
                targetBlock: {
                  x: bx,
                  y: wallId !== null && wallId !== ID_AIR ? surfY + 1 : surfY,
                  z: bz,
                  kind: topId === ID_COBBLESTONE || wallId === ID_COBBLESTONE ? 'cobblestone' : 'stone',
                },
              });
            }
          }
        } else if (task === 'rare' || task === 'arcanist') {
          const topId = this.getVoxelIdIfLoaded(bx, surfY, bz);
          const wallId = this.getVoxelIdIfLoaded(bx, surfY + 1, bz);
          if (
            topId === ID_CRYSTAL_ORE ||
            topId === ID_DIAMOND_ORE ||
            topId === ID_OBSIDIAN ||
            topId === ID_GOLD_ORE ||
            wallId === ID_CRYSTAL_ORE ||
            wallId === ID_DIAMOND_ORE ||
            wallId === ID_OBSIDIAN ||
            topId === ID_STONE
          ) {
            const stand = this.findAdjacentStandableSpot(bx, surfY + 1, bz);
            if (stand && !this.isPointInsideAnyClaim(stand.x, stand.z)) {
              candidates.push({
                tx: stand.x,
                ty: stand.y,
                tz: stand.z,
                lx: bx + 0.5,
                lz: bz + 0.5,
                targetBlock: {
                  x: bx,
                  y: wallId !== null && wallId !== ID_AIR ? surfY + 1 : surfY,
                  z: bz,
                  kind:
                    wallId === ID_CRYSTAL_ORE || topId === ID_CRYSTAL_ORE
                      ? 'crystal_ore'
                      : 'stone',
                },
              });
            }
          }
        } else {
          // Engineer, Hunter, or Courier outer wilderness site
          const standY = this.findStandableYAt(bx + 0.5, surfY + 1, bz + 0.5);
          if (standY !== null) {
            candidates.push({ tx: bx + 0.5, ty: standY, tz: bz + 0.5, lx: bx + 0.9, lz: bz + 0.9 });
          }
        }
      }
    }

    if (candidates.length > 0) {
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      entry.targetX = picked.tx;
      entry.targetY = picked.ty;
      entry.targetZ = picked.tz;
      entry.workLookX = picked.lx;
      entry.workLookZ = picked.lz;
      entry.targetWorldBlock = picked.targetBlock;
      entry.aiState = 'outbound';
      entry.stateTimer = 16;
      return;
    }

    // 3. Guaranteed Outside-Claim Perimeter Fallback (NEVER sends workers back inside a claim!)
    const spot = this.findOutsideClaimPerimeterSpot(
      base.x,
      base.y,
      base.z,
      entry.slotIndex + Math.floor(Math.random() * 4),
      4
    );
    entry.targetX = spot.x;
    entry.targetY = spot.y;
    entry.targetZ = spot.z;
    entry.workLookX = spot.x + (spot.x - base.x) * 0.25;
    entry.workLookZ = spot.z + (spot.z - base.z) * 0.25;
    entry.aiState = 'outbound';
    entry.stateTimer = 14;
  }

  private pickWorkerForageSpot(entry: HiredWorkerEntity): void {
    const base = this.getWorkerBaseDropOff(entry.slotIndex, entry.assignedMachineId);
    const ownClaim = findClaimAt(this.claims, base.x, base.z) || this.getLocalPrimaryClaim();
    const claimHalfSpan = ownClaim
      ? Math.max(getClaimDimensions(ownClaim).sizeX, getClaimDimensions(ownClaim).sizeZ) * 0.5
      : 6;
    const dist =
      this.mapType === 'skyblock' || this.mapType === 'oneblock'
        ? 4.4
        : Math.max(10, Math.ceil(claimHalfSpan) + 6);
    const ang = Math.random() * Math.PI * 2;
    const tx = Math.floor(base.x + Math.cos(ang) * dist);
    const tz = Math.floor(base.z + Math.sin(ang) * dist);
    const surfY = this.getSurfaceYCached(tx, tz);
    const sy = this.findStandableYAt(tx + 0.5, surfY + 1, tz + 0.5);
    if (sy !== null && this.isOutsideClaimAndSafe(tx, tz, base.x, base.z)) {
      entry.targetX = tx + 0.5;
      entry.targetY = sy;
      entry.targetZ = tz + 0.5;
    } else {
      const spot = this.findOutsideClaimPerimeterSpot(
        base.x,
        base.y,
        base.z,
        entry.slotIndex + Math.floor(Math.random() * 6),
        4
      );
      entry.targetX = spot.x;
      entry.targetY = spot.y;
      entry.targetZ = spot.z;
    }
    entry.exitingClaim = false;
    entry.stateTimer = 6.5;
  }

  private moveWorkerToward(
    entry: HiredWorkerEntity,
    tx: number,
    tz: number,
    speed: number,
    dt: number,
    rotDamp: number,
    limbDamp: number,
    holdingBundle: boolean,
    animateLimbs = true,
    forceHopOverObstacles = false
  ): 'moving' | 'arrived' | 'blocked' {
    const dx = tx - entry.x;
    const dz = tz - entry.z;
    const distSq = dx * dx + dz * dz;
    if (distSq < 0.9) {
      entry.stuckSeconds = 0;
      return 'arrived';
    }

    const dist = Math.sqrt(distSq);
    const baseAngle = Math.atan2(dx, dz);
    const stepDist = Math.min(dist, speed * dt);

    // Re-probe terrain/obstacles only when steer timer expires, entering a new block cell, or stuck
    entry.steerCheckTimer -= dt;
    const predictedX = entry.x + Math.sin(entry.cachedSteerYaw) * stepDist;
    const predictedZ = entry.z + Math.cos(entry.cachedSteerYaw) * stepDist;
    const predCellX = Math.floor(predictedX);
    const predCellZ = Math.floor(predictedZ);
    const crossedCell = predCellX !== entry.lastCellX || predCellZ !== entry.lastCellZ;
    const angleDrift = Math.abs(
      Math.atan2(Math.sin(baseAngle - entry.cachedSteerYaw), Math.cos(baseAngle - entry.cachedSteerYaw))
    );

    let chosenX: number | null = null;
    let chosenY: number | null = null;
    let chosenZ: number | null = null;
    let chosenYaw = entry.cachedSteerYaw;

    if (
      entry.steerCheckTimer > 0 &&
      !crossedCell &&
      entry.stuckSeconds === 0 &&
      angleDrift < 0.45
    ) {
      chosenX = predictedX;
      chosenZ = predictedZ;
      chosenY = entry.cachedGroundY;
    } else {
      const probeDist = Math.max(stepDist, 0.44);
      const steerOffsets = [0, 0.65, -0.65, 1.35, -1.35];
      for (let i = 0; i < 5; i++) {
        const ang = baseAngle + steerOffsets[i];
        const probeX = entry.x + Math.sin(ang) * probeDist;
        const probeZ = entry.z + Math.cos(ang) * probeDist;
        const py = this.findStandableYAt(probeX, entry.y, probeZ);
        if (py !== null) {
          chosenX = entry.x + Math.sin(ang) * stepDist;
          chosenZ = entry.z + Math.cos(ang) * stepDist;
          chosenY = py;
          chosenYaw = ang;
          entry.cachedSteerYaw = ang;
          entry.cachedGroundY = py;
          entry.steerCheckTimer = 0.16;
          break;
        }
      }
    }

    // If boxed in by walls/fences, step cleanly past the barrier toward target (faster when exiting a claimed zone)
    const hopThreshold = forceHopOverObstacles ? 0.65 : 1.1;
    if (chosenX === null || chosenY === null || chosenZ === null) {
      entry.stuckSeconds += dt;
      entry.steerCheckTimer = 0.08;
      if (entry.stuckSeconds >= hopThreshold) {
        const hopDist = Math.min(dist, forceHopOverObstacles ? 2.4 : 1.8);
        const hopX = entry.x + Math.sin(baseAngle) * hopDist;
        const hopZ = entry.z + Math.cos(baseAngle) * hopDist;
        const surfY = this.getSurfaceYCached(Math.floor(hopX), Math.floor(hopZ));
        const hopY =
          this.findStandableYAt(hopX, entry.y, hopZ) ??
          this.findStandableYAt(hopX, surfY + 1, hopZ) ??
          (forceHopOverObstacles ? surfY + 1 : null);
        if (hopY !== null) {
          chosenX = hopX;
          chosenY = hopY;
          chosenZ = hopZ;
          chosenYaw = baseAngle;
          entry.cachedSteerYaw = baseAngle;
          entry.cachedGroundY = hopY;
          entry.stuckSeconds = 0;
        }
      }
    } else {
      entry.stuckSeconds = 0;
    }

    if (chosenX !== null && chosenY !== null && chosenZ !== null) {
      entry.x = chosenX;
      entry.y = THREE.MathUtils.lerp(entry.y, chosenY, Math.min(1, dt * 12));
      entry.z = chosenZ;
      entry.lastCellX = Math.floor(chosenX);
      entry.lastCellZ = Math.floor(chosenZ);
      const deltaAngle = Math.atan2(
        Math.sin(chosenYaw - entry.yaw),
        Math.cos(chosenYaw - entry.yaw)
      );
      entry.yaw += deltaAngle * rotDamp;
      entry.walkPhase += dt * 8.2;

      if (animateLimbs) {
        const rig = entry.rig;
        const legSwing = Math.sin(entry.walkPhase) * 0.62;
        rig.leftLeg.rotation.x = legSwing;
        rig.rightLeg.rotation.x = -legSwing;
        if (holdingBundle) {
          rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -1.05, limbDamp);
          rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -1.05, limbDamp);
          rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0, limbDamp);
          rig.torsoGroup.rotation.x = THREE.MathUtils.lerp(rig.torsoGroup.rotation.x, 0.08, limbDamp);
        } else {
          rig.leftArm.rotation.x = -legSwing * 0.7;
          rig.rightArm.rotation.x = THREE.MathUtils.lerp(
            rig.rightArm.rotation.x,
            -0.35 + legSwing * 0.45,
            limbDamp
          );
          rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0, limbDamp);
          rig.torsoGroup.rotation.x = THREE.MathUtils.lerp(rig.torsoGroup.rotation.x, 0.06, limbDamp);
        }
        rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, 0, limbDamp);
      }
      return 'moving';
    }
    return entry.stuckSeconds >= 2.0 ? 'blocked' : 'moving';
  }

  private updateHiredWorkers(dt: number, elapsed: number) {
    if (this.workerEntries.size === 0) return;
    const inOverworld = this.activeDimension === 'overworld';
    this.workersGroup.visible = inOverworld;
    if (!inOverworld) return;

    const now = Date.now();
    const rotDamp = 1 - Math.exp(-9 * dt);
    const limbDamp = 1 - Math.exp(-12 * dt);
    const px = this.playerPos.x;
    const pz = this.playerPos.z;
    // Budget expensive job-site scans to at most 1 worker per frame to eliminate frame spikes
    let jobScansThisFrame = 0;
    const MAX_JOB_SCANS_PER_FRAME = 1;

    for (const entry of this.workerEntries.values()) {
      const rig = entry.rig;

      // Tether workers cleanly outside claim if coordinates invalid, fell into void, or far outside active world area
      const coordsInvalid =
        !Number.isFinite(entry.x) || !Number.isFinite(entry.y) || !Number.isFinite(entry.z);
      const dBaseX = entry.x - entry.baseX;
      const dBaseZ = entry.z - entry.baseZ;
      const distToBaseSq = coordsInvalid ? Infinity : dBaseX * dBaseX + dBaseZ * dBaseZ;
      const dPlayerX = entry.x - px;
      const dPlayerZ = entry.z - pz;
      const distToPlayerSq = coordsInvalid ? Infinity : dPlayerX * dPlayerX + dPlayerZ * dPlayerZ;

      if (
        coordsInvalid ||
        (distToBaseSq > 48 * 48 && distToPlayerSq > 56 * 56) ||
        entry.y < WORLD_MIN_Y + 2
      ) {
        const respawn = this.findOutsideClaimPerimeterSpot(
          entry.baseX,
          entry.baseY,
          entry.baseZ,
          entry.slotIndex
        );
        entry.x = respawn.x;
        entry.y = respawn.y;
        entry.z = respawn.z;
        entry.cachedGroundY = respawn.y;
        entry.lastCellX = Math.floor(respawn.x);
        entry.lastCellZ = Math.floor(respawn.z);
        entry.carryingHaul = false;
        entry.carryingCropKind = undefined;
        entry.rig.carryBundle.visible = false;
        entry.aiState = entry.foragingUntilMs > now ? 'foraging' : 'idle';
        entry.stateTimer = 0.25;
        entry.retargetCooldown = 0;
        entry.exitingClaim = false;
      }

      // Distance-based LOD: hide distant nameplates & throttle distant limb animations
      const showNameplate = distToPlayerSq < 26 * 26;
      rig.nameplate.visible = showNameplate;
      if (showNameplate && entry.nameplateDirty) {
        entry.nameplateDirty = false;
        updateWorkerNameplateSprite(
          rig.nameplate,
          entry.name,
          entry.task,
          entry.active,
          entry.starving,
          entry.nameplatePendingStatus,
          entry.nameplatePendingForaging
        );
      }

      entry.animTimer -= dt;
      const animateLimbs = distToPlayerSq < 32 * 32 || entry.animTimer <= 0;
      if (entry.animTimer <= 0) {
        entry.animTimer = 0.1;
      }

      // Refresh cached in-claim flag periodically or on cell boundary
      entry.claimCheckTimer -= dt;
      if (entry.claimCheckTimer <= 0) {
        entry.inClaimCached = this.isPointInsideAnyClaim(entry.x, entry.z);
        entry.claimCheckTimer = 0.18;
      }
      const insideClaim = entry.inClaimCached;

      const isForaging = entry.foragingUntilMs > now;

      // 1. PAUSED BY OWNER — still walk out of any claimed zone first before standing still!
      if (!entry.active) {
        entry.carryingHaul = false;
        rig.carryBundle.visible = false;
        if (insideClaim) {
          if (!entry.exitingClaim || this.isPointInsideAnyClaim(entry.targetX, entry.targetZ)) {
            const exit = this.findNearestClaimExitSpot(entry.x, entry.y, entry.z, entry.slotIndex);
            entry.targetX = exit.x;
            entry.targetY = exit.y;
            entry.targetZ = exit.z;
            entry.exitingClaim = true;
          }
          this.refreshWorkerNameplate(entry, 'LEAVING CLAIM', false);
          this.emitWorkerStatus(entry, 'outbound');
          this.moveWorkerToward(
            entry,
            entry.targetX,
            entry.targetZ,
            2.95,
            dt,
            rotDamp,
            limbDamp,
            false,
            animateLimbs,
            true
          );
          rig.root.position.set(entry.x, entry.y, entry.z);
          rig.root.rotation.y = entry.yaw;
          continue;
        }
        entry.exitingClaim = false;
        entry.aiState = 'idle';
        this.refreshWorkerNameplate(entry, 'PAUSED', false);
        this.emitWorkerStatus(entry, 'paused');
        rig.root.position.set(entry.x, entry.y, entry.z);
        rig.root.rotation.y = entry.yaw;
        if (animateLimbs) {
          rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, 0, limbDamp);
          rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0, limbDamp);
          rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, 0, limbDamp);
          rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -0.15, limbDamp);
          rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, 0, limbDamp);
          rig.torsoGroup.rotation.x = THREE.MathUtils.lerp(rig.torsoGroup.rotation.x, 0, limbDamp);
          rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, 0, limbDamp);
        }
        continue;
      }

      // 2. 2-MINUTE SELF-FORAGING BREAK (Always OUTSIDE claimed zones)
      if (isForaging) {
        rig.carryBundle.visible = false;
        entry.carryingHaul = false;
        if (insideClaim && (!entry.exitingClaim || this.isPointInsideAnyClaim(entry.targetX, entry.targetZ))) {
          const exit = this.findNearestClaimExitSpot(entry.x, entry.y, entry.z, entry.slotIndex);
          entry.targetX = exit.x;
          entry.targetY = exit.y;
          entry.targetZ = exit.z;
          entry.exitingClaim = true;
          entry.stateTimer = 8;
        } else if (!insideClaim) {
          entry.exitingClaim = false;
        }

        const remainSec = Math.max(1, Math.ceil((entry.foragingUntilMs - now) / 1000));
        const bucketSec = Math.ceil(remainSec / 10) * 10;
        const mins = Math.floor(bucketSec / 60);
        const secs = String(bucketSec % 60).padStart(2, '0');
        this.refreshWorkerNameplate(
          entry,
          insideClaim ? 'LEAVING CLAIM' : `FORAGING ${mins}:${secs}`,
          true
        );
        this.emitWorkerStatus(entry, 'foraging');

        entry.stateTimer -= dt;
        const moveRes = this.moveWorkerToward(
          entry,
          entry.targetX,
          entry.targetZ,
          insideClaim ? 2.8 : 1.95,
          dt,
          rotDamp,
          limbDamp,
          false,
          animateLimbs,
          insideClaim
        );
        if (moveRes !== 'moving' || entry.stateTimer <= 0) {
          if (entry.stateTimer <= 0 || insideClaim) {
            this.pickWorkerForageSpot(entry);
          } else if (animateLimbs) {
            rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, 0, limbDamp);
            rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0, limbDamp);
            rig.torsoGroup.rotation.x = THREE.MathUtils.lerp(rig.torsoGroup.rotation.x, 0.24, limbDamp);
            rig.headGroup.rotation.y = Math.sin(elapsed * 2.2 + entry.slotIndex) * 0.45;
          }
        }
        rig.root.position.set(entry.x, entry.y, entry.z);
        rig.root.rotation.y = entry.yaw;
        continue;
      }

      if (entry.retargetCooldown > 0) {
        entry.retargetCooldown = Math.max(0, entry.retargetCooldown - dt);
      }

      // 3. PHYSICAL EXPEDITION LOOP (Strictly Outside Claim -> Work -> Haul Bundle into Claim -> Drop Off -> Leave Immediately)
      if (entry.aiState === 'idle') {
        rig.carryBundle.visible = false;
        entry.carryingHaul = false;
        if (insideClaim) {
          // NEVER sit idle inside a claimed zone: immediately head out!
          if (jobScansThisFrame < MAX_JOB_SCANS_PER_FRAME) {
            this.findWorkerJobSite(entry);
            jobScansThisFrame++;
            entry.retargetCooldown = 0.8;
          } else {
            const exit = this.findNearestClaimExitSpot(entry.x, entry.y, entry.z, entry.slotIndex);
            entry.targetX = exit.x;
            entry.targetY = exit.y;
            entry.targetZ = exit.z;
            entry.workLookX = exit.x;
            entry.workLookZ = exit.z;
            entry.aiState = 'outbound';
            entry.stateTimer = 12;
          }
        } else {
          this.refreshWorkerNameplate(entry, 'HEADING OUT', false);
          this.emitWorkerStatus(entry, 'outbound');
          entry.stateTimer -= dt;
          if (
            entry.stateTimer <= 0 &&
            entry.retargetCooldown <= 0 &&
            jobScansThisFrame < MAX_JOB_SCANS_PER_FRAME
          ) {
            this.findWorkerJobSite(entry);
            jobScansThisFrame++;
            entry.retargetCooldown = 0.9;
          }
        }
      } else if (entry.aiState === 'outbound') {
        rig.carryBundle.visible = Boolean(entry.courierTownRun);
        // Guarantee outbound destination is NEVER inside a claimed zone
        if (this.isPointInsideAnyClaim(entry.targetX, entry.targetZ)) {
          const exit = this.findNearestClaimExitSpot(entry.x, entry.y, entry.z, entry.slotIndex);
          entry.targetX = exit.x;
          entry.targetY = exit.y;
          entry.targetZ = exit.z;
          entry.pendingFarmAction = null;
        }

        // Dynamic live passive animal tracking for Rancher & Hunter
        let huntedPrey: PassiveAnimal | undefined;
        if (entry.task === 'hunter' && entry.targetAnimalId) {
          huntedPrey = this.animals.find((a) => a.id === entry.targetAnimalId && a.hp > 0);
          if (huntedPrey && !this.isPointInsideAnyClaim(huntedPrey.x, huntedPrey.z)) {
            entry.targetX = huntedPrey.x;
            entry.targetY = huntedPrey.y;
            entry.targetZ = huntedPrey.z;
            entry.workLookX = huntedPrey.x;
            entry.workLookZ = huntedPrey.z;
          } else {
            entry.targetAnimalId = undefined;
          }
        }

        const outsideNow = !insideClaim;
        const isCropRole = entry.task === 'food' || entry.task === 'alchemist';
        const outboundLabel = !outsideNow
          ? entry.courierTownRun
            ? 'TO TOWN MARKET'
            : 'LEAVING CLAIM'
          : entry.courierTownRun
          ? 'TO TOWN MARKET (SELLING)'
          : entry.task === 'hunter' && huntedPrey
          ? `STALKING ${huntedPrey.kind.toUpperCase()}`
          : entry.foragingBankruptInput
          ? 'FORAGING WORLD INPUTS'
          : isCropRole
          ? entry.pendingFarmAction?.kind === 'break_grass'
            ? 'TO TALL GRASS (SEEDS)'
            : entry.pendingFarmAction?.kind === 'plant'
            ? 'TO FARM PLOT'
            : entry.pendingFarmAction?.kind === 'harvest'
            ? 'TO RIPE CROP'
            : 'TENDING CROPS'
          : 'HEADING OUT';
        this.refreshWorkerNameplate(entry, outboundLabel, false);
        this.emitWorkerStatus(
          entry,
          isCropRole && outsideNow && !entry.pendingFarmAction ? 'waiting_crops' : 'outbound'
        );
        entry.stateTimer -= dt;
        const moveRes = this.moveWorkerToward(
          entry,
          entry.targetX,
          entry.targetZ,
          insideClaim ? 3.15 : entry.courierTownRun || entry.task === 'hunter' ? 3.05 : 2.85,
          dt,
          rotDamp,
          limbDamp,
          Boolean(entry.courierTownRun),
          animateLimbs,
          insideClaim
        );

        const withinBowRangeOfPrey =
          outsideNow &&
          entry.task === 'hunter' &&
          huntedPrey &&
          Math.hypot(huntedPrey.x - entry.x, huntedPrey.z - entry.z) <= 3.6;

        if (moveRes === 'arrived' || moveRes === 'blocked' || entry.stateTimer <= 0 || withinBowRangeOfPrey) {
          // Strict guard: NEVER begin working while still inside a claimed zone!
          if (this.isPointInsideAnyClaim(entry.x, entry.z)) {
            const exit = this.findNearestClaimExitSpot(entry.x, entry.y, entry.z, entry.slotIndex);
            entry.targetX = exit.x;
            entry.targetY = exit.y;
            entry.targetZ = exit.z;
            entry.stateTimer = 10;
            entry.stuckSeconds = 0;
          } else if (isCropRole) {
            const distToTarget = Math.hypot(entry.targetX - entry.x, entry.targetZ - entry.z);
            if (moveRes !== 'arrived' && distToTarget > 2.2) {
              if (jobScansThisFrame < MAX_JOB_SCANS_PER_FRAME) {
                this.findWorkerJobSite(entry);
                jobScansThisFrame++;
              } else {
                entry.stateTimer = 0.2;
              }
            } else {
              entry.aiState = 'working';
              entry.stateTimer = entry.pendingFarmAction
                ? entry.pendingFarmAction.kind === 'break_grass'
                  ? 1.7
                  : entry.pendingFarmAction.kind === 'plant'
                  ? 2.2
                  : 2.6
                : 4.0;
              entry.workPhase = 0;
              entry.particleTimer = 0.35;
            }
          } else {
            entry.aiState = 'working';
            entry.stateTimer =
              entry.task === 'courier'
                ? 2.8
                : entry.task === 'hunter'
                ? 2.6
                : 4.4 + Math.random() * 1.8;
            entry.hunterAttackTimer = 0.35;
            entry.workPhase = 0;
            entry.particleTimer = 0.35;
          }
        }
      } else if (entry.aiState === 'working') {
        // If the area was just claimed underneath the worker, leave immediately!
        if (insideClaim) {
          entry.pendingFarmAction = null;
          const exit = this.findNearestClaimExitSpot(entry.x, entry.y, entry.z, entry.slotIndex);
          entry.targetX = exit.x;
          entry.targetY = exit.y;
          entry.targetZ = exit.z;
          entry.aiState = 'outbound';
          entry.stateTimer = 12;
          rig.root.position.set(entry.x, entry.y, entry.z);
          rig.root.rotation.y = entry.yaw;
          continue;
        }

        rig.carryBundle.visible = false;
        const isCropRole = entry.task === 'food' || entry.task === 'alchemist';
        const activePrey =
          entry.task === 'hunter' && entry.targetAnimalId
            ? this.animals.find((a) => a.id === entry.targetAnimalId && a.hp > 0)
            : undefined;
        if (activePrey) {
          entry.workLookX = activePrey.x;
          entry.workLookZ = activePrey.z;
        }

        if (isCropRole) {
          if (entry.pendingFarmAction?.kind === 'break_grass') {
            this.refreshWorkerNameplate(entry, 'BREAKING TALL GRASS', false);
            this.emitWorkerStatus(entry, 'working');
          } else if (entry.pendingFarmAction?.kind === 'plant') {
            this.refreshWorkerNameplate(
              entry,
              entry.task === 'alchemist' ? 'PLANTING HERBS' : 'PLANTING FARM',
              false
            );
            this.emitWorkerStatus(entry, 'planting');
          } else if (entry.pendingFarmAction?.kind === 'harvest') {
            this.refreshWorkerNameplate(
              entry,
              entry.task === 'alchemist' ? 'HARVESTING HERBS' : 'HARVESTING',
              false
            );
            this.emitWorkerStatus(entry, 'working');
          } else {
            this.refreshWorkerNameplate(
              entry,
              entry.task === 'alchemist' ? 'WARDING CROPS' : 'GROWING CROPS',
              false
            );
            this.emitWorkerStatus(entry, 'waiting_crops');
          }
        } else {
          const actLabel =
            entry.task === 'wood'
              ? 'CHOPPING TREES'
              : entry.task === 'carpenter'
              ? entry.foragingBankruptInput
                ? 'CHOPPING LOGS FOR MILL'
                : 'SAWING PLANKS'
              : entry.task === 'stone'
              ? 'QUARRYING STONE'
              : entry.task === 'iron'
              ? 'MINING ORE VEIN'
              : entry.task === 'smelter'
              ? entry.foragingBankruptInput
                ? 'MINING ORE FOR FORGE'
                : 'FORGING INGOTS'
              : entry.task === 'hunter'
              ? activePrey
                ? `SLAYING ${activePrey.kind.toUpperCase()}`
                : 'HUNTING PASSIVE MOB'
              : entry.task === 'courier'
              ? entry.courierTownRun
                ? 'SELLING AT TOWN MARKET'
                : 'GATHERING SUPPLIES'
              : entry.task === 'arcanist'
              ? entry.foragingBankruptInput
                ? 'MINING WILD CRYSTALS'
                : 'CHANNELING FLUX'
              : entry.task === 'rare'
              ? 'PROSPECTING'
              : 'SALVAGING OUT';
          this.refreshWorkerNameplate(entry, actLabel, false);
          this.emitWorkerStatus(entry, 'working');
        }

        entry.stateTimer -= dt;

        // Hunter physically damages and kills the targeted passive mob in the 3D world
        if (entry.task === 'hunter' && activePrey) {
          entry.hunterAttackTimer = (entry.hunterAttackTimer ?? 0.45) - dt;
          if (entry.hunterAttackTimer <= 0) {
            entry.hunterAttackTimer = 0.72;
            const hitRes = this.damageOrRemoveAnimal(activePrey.id, 6);
            if (hitRes.killed) {
              entry.huntedAnimalKind = hitRes.kind || activePrey.kind;
              entry.targetAnimalId = undefined;
              entry.stateTimer = 0;
            }
          }
        }

        const ldx = entry.workLookX - entry.x;
        const ldz = entry.workLookZ - entry.z;
        if (ldx * ldx + ldz * ldz > 0.0025) {
          const desiredYaw = Math.atan2(ldx, ldz);
          const deltaAngle = Math.atan2(
            Math.sin(desiredYaw - entry.yaw),
            Math.cos(desiredYaw - entry.yaw)
          );
          entry.yaw += deltaAngle * rotDamp;
        }

        entry.workPhase +=
          dt *
          (entry.task === 'carpenter'
            ? 10.5
            : entry.task === 'engineer' || entry.task === 'courier'
            ? 8.5
            : entry.task === 'rare' || entry.task === 'arcanist'
            ? 7.4
            : isCropRole || entry.task === 'hunter'
            ? 5.4
            : 6.6);
        const wave = Math.sin(entry.workPhase);
        const strike = Math.pow(Math.max(0, wave), 2);

        if (animateLimbs) {
          rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, -0.1, limbDamp);
          rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0.1, limbDamp);
          if (entry.task === 'carpenter') {
            rig.rightArm.rotation.x = -0.95 + wave * 0.42;
            rig.rightArm.rotation.z = -0.12;
            rig.leftArm.rotation.x = -0.78 - wave * 0.18;
            rig.torsoGroup.rotation.x = 0.22 + Math.abs(wave) * 0.08;
          } else if (entry.task === 'hunter') {
            rig.rightArm.rotation.x = -1.42;
            rig.rightArm.rotation.z = -0.08;
            rig.leftArm.rotation.x = -1.35 + strike * 0.48;
            rig.torsoGroup.rotation.x = 0.08;
          } else if (entry.task === 'arcanist' || entry.task === 'alchemist') {
            rig.rightArm.rotation.x = -1.25 + wave * 0.35;
            rig.rightArm.rotation.z = Math.cos(entry.workPhase) * 0.22;
            rig.leftArm.rotation.x = -1.05 - wave * 0.28;
            rig.torsoGroup.rotation.x = 0.1 + Math.sin(entry.workPhase * 0.5) * 0.06;
          } else if (entry.task === 'engineer' || entry.task === 'courier') {
            rig.rightArm.rotation.x = -1.18 + Math.sin(entry.workPhase * 1.4) * 0.28;
            rig.rightArm.rotation.z = Math.cos(entry.workPhase * 1.4) * 0.24;
            rig.leftArm.rotation.x = -0.68 + wave * 0.12;
            rig.torsoGroup.rotation.x = 0.14 + Math.sin(entry.workPhase * 0.5) * 0.04;
          } else if (entry.task === 'food') {
            rig.rightArm.rotation.x = -0.82 + strike * 0.72;
            rig.rightArm.rotation.z = 0;
            rig.leftArm.rotation.x = -0.5 + strike * 0.35;
            rig.torsoGroup.rotation.x = 0.18 + strike * 0.16;
          } else {
            rig.rightArm.rotation.x = -1.72 + strike * 1.55;
            rig.rightArm.rotation.z = entry.task === 'wood' ? -0.22 + strike * 0.32 : 0;
            rig.leftArm.rotation.x = -0.35 + strike * 0.3;
            rig.torsoGroup.rotation.x = 0.06 + strike * 0.18;
          }
          rig.headGroup.rotation.y = Math.sin(elapsed * 1.8 + entry.slotIndex) * 0.12;
        }

        if (!this.lowLagMode && distToPlayerSq < 20 * 20) {
          entry.particleTimer -= dt;
          if (entry.particleTimer <= 0 && strike > 0.65) {
            entry.particleTimer = 0.9 + Math.random() * 0.45;
            rig.toolTip.getWorldPosition(this.workerParticlePos);
            const pKind =
              entry.task === 'engineer' ||
              entry.task === 'smelter' ||
              entry.task === 'arcanist' ||
              entry.task === 'iron' ||
              entry.task === 'stone' ||
              entry.task === 'rare' ||
              (entry.task === 'courier' && entry.courierTownRun)
                ? 'ember'
                : isCropRole || entry.task === 'courier'
                ? 'splash'
                : 'steam';
            this.spawnFluidParticle(
              pKind,
              this.workerParticlePos.x + (Math.random() - 0.5) * 0.16,
              this.workerParticlePos.y + (Math.random() - 0.5) * 0.12,
              this.workerParticlePos.z + (Math.random() - 0.5) * 0.16,
              (Math.random() - 0.5) * 1.3,
              0.8 + Math.random() * 1.1,
              (Math.random() - 0.5) * 1.3,
              0.42 + Math.random() * 0.25,
              0.08
            );
          }
        }

        if (entry.stateTimer <= 0) {
          if (isCropRole) {
            if (entry.pendingFarmAction) {
              const act = entry.pendingFarmAction;
              entry.pendingFarmAction = null;
              if (act.kind === 'break_grass') {
                entry.seedPouch = (entry.seedPouch || 0) + 2;
              } else if (act.kind === 'plant') {
                entry.seedPouch = Math.max(0, (entry.seedPouch || 0) - 1);
                this.pendingWorkerPlantKeys.set(voxelKey(act.x, act.y, act.z), Date.now() + 5000);
              }
              this.callbacks.onWorkerCropAction?.(entry.id, act.kind, {
                x: act.x,
                y: act.y,
                z: act.z,
                cropKind: act.cropKind,
              });
              if (act.kind === 'harvest') {
                entry.carryingHaul = true;
                entry.carryingCropKind = act.cropKind;
                rig.carryBundle.visible = true;
                entry.aiState = 'returning';
                entry.stateTimer = 24;
              } else {
                // Stay right out in the field after breaking tall grass for seeds or planting a plot
                entry.carryingHaul = false;
                entry.carryingCropKind = undefined;
                rig.carryBundle.visible = false;
                if (jobScansThisFrame < MAX_JOB_SCANS_PER_FRAME) {
                  this.findWorkerJobSite(entry);
                  jobScansThisFrame++;
                } else {
                  entry.aiState = 'idle';
                  entry.stateTimer = 0.05;
                }
              }
            } else {
              if (entry.task === 'alchemist') {
                entry.carryingHaul = true;
                entry.carryingCropKind = undefined;
                rig.carryBundle.visible = true;
                entry.aiState = 'returning';
                entry.stateTimer = 22;
              } else {
                entry.carryingHaul = false;
                entry.carryingCropKind = undefined;
                rig.carryBundle.visible = false;
                if (jobScansThisFrame < MAX_JOB_SCANS_PER_FRAME) {
                  this.findWorkerJobSite(entry);
                  jobScansThisFrame++;
                } else {
                  entry.aiState = 'idle';
                  entry.stateTimer = 0.05;
                }
              }
            }
          } else {
            // If hunter finished timer while animal was still alive, finish slaying the target passive mob
            if (entry.task === 'hunter' && entry.targetAnimalId) {
              const remPrey = this.animals.find((a) => a.id === entry.targetAnimalId);
              if (remPrey) {
                const finRes = this.damageOrRemoveAnimal(remPrey.id, 99);
                entry.huntedAnimalKind = finRes.kind || remPrey.kind;
              }
              entry.targetAnimalId = undefined;
            }
            // Physically harvest world block (e.g., felling tree trunk & replanting oak_sapling, or mining above-ground outcrop)
            if (entry.targetWorldBlock) {
              const tb = entry.targetWorldBlock;
              entry.targetWorldBlock = undefined;
              entry.harvestedWorldBlockKind = tb.kind;
              const existingDelta = this.deltas[voxelKey(tb.x, tb.y, tb.z)];
              const isUnownedWild = !existingDelta?.ownerId;
              const surfAtBlock = this.getSurfaceYCached(tb.x, tb.z);
              if (
                isUnownedWild &&
                !this.isPointInsideAnyClaim(tb.x + 0.5, tb.z + 0.5) &&
                !findTownAt(this.towns, tb.x + 0.5, tb.z + 0.5)
              ) {
                if (tb.kind === 'wood_log') {
                  this.callbacks.onWorkerHarvestWorldBlock?.(
                    entry.id,
                    tb.x,
                    tb.y,
                    tb.z,
                    tb.kind,
                    'oak_sapling'
                  );
                } else if (tb.y > surfAtBlock) {
                  this.callbacks.onWorkerHarvestWorldBlock?.(
                    entry.id,
                    tb.x,
                    tb.y,
                    tb.z,
                    tb.kind,
                    'air'
                  );
                }
              }
            }
            // Finished outside shift -> haul bundle back into claimed zone for drop-off!
            entry.carryingHaul = true;
            entry.carryingCropKind = undefined;
            rig.carryBundle.visible = true;
            entry.aiState = 'returning';
            entry.stateTimer = 22;
          }
        }
      } else if (entry.aiState === 'returning') {
        // Only enter claimed zone when actively carrying a haul to drop off!
        if (!entry.carryingHaul) {
          rig.carryBundle.visible = false;
          const exit = this.findNearestClaimExitSpot(entry.x, entry.y, entry.z, entry.slotIndex);
          entry.targetX = exit.x;
          entry.targetY = exit.y;
          entry.targetZ = exit.z;
          entry.aiState = 'outbound';
          entry.stateTimer = 12;
          rig.root.position.set(entry.x, entry.y, entry.z);
          rig.root.rotation.y = entry.yaw;
          continue;
        }

        rig.carryBundle.visible = true;
        const dropOffTargetLabel = entry.assignedMachineId ? 'MACHINE' : 'BASE';
        const returnLabel = entry.courierTownRun
          ? 'RETURNING WITH COINS → BASE'
          : entry.task === 'hunter' && entry.huntedAnimalKind
          ? `HAULING ${entry.huntedAnimalKind.toUpperCase()} MEAT → ${dropOffTargetLabel}`
          : `HAULING → ${dropOffTargetLabel}`;
        this.refreshWorkerNameplate(entry, returnLabel, false);
        this.emitWorkerStatus(entry, 'returning');
        entry.stateTimer -= dt;
        const moveRes = this.moveWorkerToward(
          entry,
          entry.baseX,
          entry.baseZ,
          entry.courierTownRun ? 3.05 : 2.75,
          dt,
          rotDamp,
          limbDamp,
          true,
          animateLimbs,
          false
        );
        if (moveRes === 'arrived' || entry.stateTimer <= 0 || (moveRes === 'blocked' && entry.stateTimer < 11)) {
          const deliveredCropKind = entry.carryingCropKind;
          const extraPayload = {
            huntedAnimalKind: entry.huntedAnimalKind,
            courierTownRun: entry.courierTownRun,
            harvestedWorldBlockKind: entry.harvestedWorldBlockKind,
            foragedBankruptInput: entry.foragingBankruptInput,
          };
          entry.carryingHaul = false;
          entry.carryingCropKind = undefined;
          entry.huntedAnimalKind = undefined;
          entry.courierTownRun = false;
          entry.harvestedWorldBlockKind = undefined;
          entry.foragingBankruptInput = false;
          rig.carryBundle.visible = false;
          this.callbacks.onWorkerDeliveredHaul?.(
            entry.id,
            entry.task,
            deliveredCropKind,
            extraPayload
          );
          if (!this.lowLagMode && distToPlayerSq < 20 * 20) {
            for (let k = 0; k < 2; k++) {
              this.spawnFluidParticle(
                'splash',
                entry.x + (Math.random() - 0.5) * 0.4,
                entry.y + 1.1 + Math.random() * 0.3,
                entry.z + (Math.random() - 0.5) * 0.4,
                (Math.random() - 0.5) * 1.1,
                1.1 + Math.random() * 0.8,
                (Math.random() - 0.5) * 1.1,
                0.5,
                0.1
              );
            }
          }
          entry.aiState = 'depositing';
          entry.stateTimer = 0.55;
        }
      } else if (entry.aiState === 'depositing') {
        rig.carryBundle.visible = false;
        this.refreshWorkerNameplate(
          entry,
          entry.assignedMachineId ? 'STORING IN MACHINE' : 'DROPPING OFF',
          false
        );
        this.emitWorkerStatus(entry, 'depositing');
        entry.stateTimer -= dt;
        if (animateLimbs) {
          rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, 0, limbDamp);
          rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0, limbDamp);
          rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -0.3, limbDamp);
          rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -0.3, limbDamp);
          rig.torsoGroup.rotation.x = THREE.MathUtils.lerp(rig.torsoGroup.rotation.x, 0.12, limbDamp);
        }
        if (entry.stateTimer <= 0) {
          // Immediately leave the claimed zone right after dropping off!
          if (jobScansThisFrame < MAX_JOB_SCANS_PER_FRAME) {
            this.findWorkerJobSite(entry);
            jobScansThisFrame++;
            entry.retargetCooldown = 0.8;
          } else {
            const exit = this.findNearestClaimExitSpot(entry.x, entry.y, entry.z, entry.slotIndex);
            entry.targetX = exit.x;
            entry.targetY = exit.y;
            entry.targetZ = exit.z;
            entry.aiState = 'outbound';
            entry.stateTimer = 12;
          }
        }
      }

      rig.root.position.set(entry.x, entry.y, entry.z);
      rig.root.rotation.y = entry.yaw;
    }
  }

  public canMineKind(kind: TerrainBlockKind): { ok: boolean; reason?: string } {
    if (kind === 'bedrock') return { ok: false, reason: 'Bedrock is indestructible.' };
    if (kind === 'water' || kind === 'lava') {
      return { ok: false, reason: 'Fluids cannot be mined — use an Empty Bucket or place a solid block.' };
    }
    if (this.worldMode === 'peaceful') {
      return { ok: true };
    }
    const info = BLOCK_HARDNESS[kind];
    const pick = getPickaxeMeta(this.pickaxeTier);
    if (pick.harvestPower + this.bonusHarvestPower < info.minPower) {
      return {
        ok: false,
        reason: `Requires Tier ${info.minPower} Pickaxe (upgrade in Equipment Shop or choose Miner class).`,
      };
    }
    return { ok: true };
  }

  public setActiveDraconicRituals(rituals: ActiveDraconicRitual[]): void {
    this.draconicRitualVfx.syncRituals(rituals);
  }

  public triggerDraconicCompletionBurst(x: number, y: number, z: number): void {
    this.draconicRitualVfx.triggerCompletionBurst(x, y, z);
  }

  public setPersonalHelper(helper: PersonalSurvivalHelper | null): void {
    this.helperAndChaosVfx.setPersonalHelper(helper);
  }

  private findHelperGatherSpot(
    taskId: string,
    helperX: number,
    helperZ: number,
    excludeBlockKey: string
  ): HelperGatherSpot | null {
    if (this.mapType === 'lobby') return null;

    const wantTrees =
      taskId === 'oak_logs' || taskId === 'rubber_resin' || taskId === 'forestry_honey';
    const wantOres =
      taskId === 'cobble_coal' ||
      taskId === 'copper_tin' ||
      taskId === 'iron_ore' ||
      taskId === 'redstone_nikolite' ||
      taskId === 'clay_sand';
    // Food & farming tasks ('apples_wheat', 'bread_rations', 'beef_pork', 'baked_potatoes') seek tall grass, crops, or trees

    const ID_COAL_ORE = BLOCK_KIND_TO_ID.coal_ore;
    const ID_COPPER_ORE = BLOCK_KIND_TO_ID.copper_ore;
    const ID_IRON_ORE = BLOCK_KIND_TO_ID.iron_ore;
    const ID_GOLD_ORE = BLOCK_KIND_TO_ID.gold_ore;
    const ID_CRYSTAL_ORE = BLOCK_KIND_TO_ID.crystal_ore;
    const ID_DIAMOND_ORE = BLOCK_KIND_TO_ID.diamond_ore;
    const ID_SAND = BLOCK_KIND_TO_ID.sand;
    const ID_GRAVEL = BLOCK_KIND_TO_ID.gravel;

    const px = Math.floor(this.playerPos.x);
    const py = Math.floor(this.playerPos.y);
    const pz = Math.floor(this.playerPos.z);

    let bestSpot: HelperGatherSpot | null = null;
    let bestScore = Infinity;

    const maxR = 12;
    for (let dx = -maxR; dx <= maxR; dx += 1) {
      for (let dz = -maxR; dz <= maxR; dz += 1) {
        const r2 = dx * dx + dz * dz;
        if (r2 < 4 || r2 > maxR * maxR) continue;
        const bx = px + dx;
        const bz = pz + dz;
        if (!isWithinWorldBounds(bx, 0, bz)) continue;
        const surfY = this.getSurfaceYCached(bx, bz);
        if (Math.abs(surfY - py) > 5) continue;

        const groundId = this.getVoxelIdIfLoaded(bx, surfY, bz);
        if (groundId === null) continue;
        const aboveId = this.getVoxelIdIfLoaded(bx, surfY + 1, bz);
        if (aboveId === null) continue;

        let matched = false;
        let priorityBonus = 0;
        let needAdjacentStand = false;
        let targetY = surfY;

        if (wantTrees) {
          if (aboveId === ID_WOOD_LOG || groundId === ID_WOOD_LOG) {
            matched = true;
            priorityBonus = -12;
            needAdjacentStand = true;
            targetY = aboveId === ID_WOOD_LOG ? surfY + 1 : surfY;
          } else if (aboveId === ID_OAK_SAPLING || aboveId === ID_TALL_GRASS) {
            matched = true;
            priorityBonus = -3;
            needAdjacentStand = false;
            targetY = surfY + 1;
          }
        } else if (wantOres) {
          const isOreBlock = (id: number) =>
            id === ID_COAL_ORE ||
            id === ID_COPPER_ORE ||
            id === ID_IRON_ORE ||
            id === ID_GOLD_ORE ||
            id === ID_CRYSTAL_ORE ||
            id === ID_DIAMOND_ORE;
          const isStoneOrSand = (id: number) =>
            taskId === 'clay_sand'
              ? id === ID_SAND || id === ID_GRAVEL
              : id === ID_STONE || id === ID_COBBLESTONE || id === ID_GRAVEL;

          if (isOreBlock(aboveId) || isOreBlock(groundId)) {
            matched = true;
            priorityBonus = -14;
            needAdjacentStand = aboveId !== ID_AIR && aboveId !== ID_TALL_GRASS;
            targetY = isOreBlock(aboveId) ? surfY + 1 : surfY;
          } else if (isStoneOrSand(aboveId) || isStoneOrSand(groundId)) {
            matched = true;
            priorityBonus = -5;
            needAdjacentStand = aboveId !== ID_AIR && aboveId !== ID_TALL_GRASS;
            targetY = isStoneOrSand(aboveId) ? surfY + 1 : surfY;
          } else if (aboveId === ID_TALL_GRASS) {
            matched = true;
            priorityBonus = 0;
            needAdjacentStand = false;
            targetY = surfY + 1;
          }
        } else {
          // Food / foraging tasks: prioritize Tall Grass tufts, Crops, and Oak Trees (for apples)
          if (
            aboveId === ID_TALL_GRASS ||
            aboveId === ID_WHEAT_CROP ||
            aboveId === ID_CARROT_CROP ||
            aboveId === ID_POTATO_CROP
          ) {
            matched = true;
            priorityBonus = -12;
            needAdjacentStand = false;
            targetY = surfY + 1;
          } else if (aboveId === ID_WOOD_LOG && taskId === 'apples_wheat') {
            matched = true;
            priorityBonus = -10;
            needAdjacentStand = true;
            targetY = surfY + 1;
          } else if (groundId === ID_GRASS && aboveId === ID_AIR) {
            matched = true;
            priorityBonus = -2;
            needAdjacentStand = false;
            targetY = surfY;
          }
        }

        if (!matched) continue;
        const bKey = `${bx},${targetY},${bz}`;
        if (bKey === excludeBlockKey) continue;

        let standX = bx + 0.5;
        let standY: number | null = null;
        let standZ = bz + 0.5;

        // Pick the standable adjacent tile on the side of the block facing the helper so they don't have to walk around the back of a tree or cliff
        const adjOffsets: ReadonlyArray<[number, number]> = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [-1, 1],
          [1, -1],
          [-1, -1],
        ];
        let bestAdjDist = Infinity;
        for (let aIdx = 0; aIdx < adjOffsets.length; aIdx++) {
          const candX = bx + adjOffsets[aIdx][0] + 0.5;
          const candZ = bz + adjOffsets[aIdx][1] + 0.5;
          const candY = this.findStandableYAt(candX, surfY + 1, candZ);
          if (candY === null) continue;
          if (
            this.isBlockedAt(candX, candY + 0.45, candZ) ||
            this.isBlockedAt(candX, candY + 1.35, candZ)
          ) {
            continue;
          }
          const d = Math.hypot(candX - helperX, candZ - helperZ);
          if (d < bestAdjDist) {
            bestAdjDist = d;
            standX = candX;
            standY = candY;
            standZ = candZ;
          }
        }

        if (standY === null && !needAdjacentStand) {
          const directY = this.findStandableYAt(bx + 0.5, surfY + 1, bz + 0.5);
          if (
            directY !== null &&
            !this.isBlockedAt(bx + 0.5, directY + 0.45, bz + 0.5) &&
            !this.isBlockedAt(bx + 0.5, directY + 1.35, bz + 0.5)
          ) {
            standX = bx + 0.5;
            standY = directY;
            standZ = bz + 0.5;
          }
        }

        if (standY === null) continue;

        const distFromHelper = Math.hypot(standX - helperX, standZ - helperZ);
        if (distFromHelper < 0.9) continue;
        const distFromPlayer = Math.hypot(standX - this.playerPos.x, standZ - this.playerPos.z);
        const score = distFromHelper * 1.1 + distFromPlayer * 0.45 + priorityBonus;

        if (score < bestScore) {
          bestScore = score;
          bestSpot = {
            standX,
            standY,
            standZ,
            lookX: bx + 0.5,
            lookZ: bz + 0.5,
            blockKey: bKey,
          };
        }
      }
    }

    return bestSpot;
  }

  public syncJourneyWaypoints(waypoints: JourneyWaypoint[]): void {
    this.helperAndChaosVfx.syncWaypoints(waypoints, this.activeDimension);
  }

  public getAliveChaosCrystalCount(): number {
    return this.helperAndChaosVfx.getAliveChaosCrystalCount();
  }

  public tryShatterNearestChaosCrystal(): {
    shattered: boolean;
    remaining: number;
  } {
    const res = this.helperAndChaosVfx.tryShatterChaosCrystalNear(
      this.playerPos.x,
      this.playerPos.y,
      this.playerPos.z,
      18
    );
    if (res.shattered) {
      this.draconicRitualVfx.triggerCompletionBurst(res.x - 0.5, res.y - 1.5, res.z - 0.5);
    }
    return { shattered: res.shattered, remaining: res.remaining };
  }

  public stepPersonalHelperCombat(
    attackDamage: number,
    maxRange = 14
  ): {
    engaged: boolean;
    mobKilled: boolean;
    mobName: string | null;
    counterDamage: number;
  } {
    const inTown = findTownAt(this.towns, this.playerPos.x, this.playerPos.z);
    if (inTown && inTown.nonPvp) {
      return { engaged: false, mobKilled: false, mobName: null, counterDamage: 0 };
    }
    let nearest: HostileMob | null = null;
    let bestD = maxRange;
    for (const m of this.mobs) {
      if ((m.deathTimer ?? 0) > 0 || m.hp <= 0) continue;
      const d = Math.hypot(m.x - this.playerPos.x, m.z - this.playerPos.z);
      if (d <= bestD) {
        bestD = d;
        nearest = m;
      }
    }
    if (!nearest) {
      return { engaged: false, mobKilled: false, mobName: null, counterDamage: 0 };
    }
    const res = this.damageMob(nearest.id, attackDamage);
    const counterDamage =
      res && !res.killed ? Math.max(4, Math.round(nearest.attackDamage * 0.72)) : 0;
    return {
      engaged: true,
      mobKilled: Boolean(res?.killed),
      mobName: nearest.name,
      counterDamage,
    };
  }

  public triggerFluxDash(): { ok: boolean; cooldownRemainingMs: number; readyAtMs: number } {
    const now = Date.now();
    if (this.mapType === 'lobby') {
      return { ok: false, cooldownRemainingMs: 0, readyAtMs: now };
    }
    if (now < this.dashCooldownUntilMs) {
      return {
        ok: false,
        cooldownRemainingMs: this.dashCooldownUntilMs - now,
        readyAtMs: this.dashCooldownUntilMs,
      };
    }
    const dirX = -Math.sin(this.yaw);
    const dirZ = -Math.cos(this.yaw);
    this.dashVelX = dirX * 16.5;
    this.dashVelZ = dirZ * 16.5;
    this.dashTimeLeft = 0.28;
    if (this.onGround && !this.isFlying) {
      this.playerVel.y = Math.max(this.playerVel.y, 2.4);
      this.onGround = false;
    }
    this.dashIframeUntilMs = now + 480;
    this.dashCooldownUntilMs = now + 4000;
    this.dynamicWorldVfx.spawnDashBurst(this.playerPos, this.yaw);
    gameAudio.playFluxDash();
    return { ok: true, cooldownRemainingMs: 4000, readyAtMs: this.dashCooldownUntilMs };
  }

  public isDashInvulnerable(): boolean {
    return Date.now() < this.dashIframeUntilMs;
  }

  public findNearbyWaterSurface(): { x: number; y: number; z: number } | null {
    const px = Math.floor(this.playerPos.x);
    const py = Math.floor(this.playerPos.y);
    const pz = Math.floor(this.playerPos.z);
    const lookX = -Math.sin(this.yaw);
    const lookZ = -Math.cos(this.yaw);
    let best: { x: number; y: number; z: number } | null = null;
    let bestScore = Infinity;

    for (let dx = -7; dx <= 7; dx++) {
      for (let dz = -7; dz <= 7; dz++) {
        const distSq = dx * dx + dz * dz;
        if (distSq < 2 || distSq > 52) continue;
        const wx = px + dx;
        const wz = pz + dz;
        for (let dy = 1; dy >= -3; dy--) {
          const wy = py + dy;
          if (this.getVoxelIdAtWorld(wx, wy, wz) === ID_WATER) {
            // Must be an open water surface (air above)
            if (this.getVoxelIdAtWorld(wx, wy + 1, wz) !== ID_AIR) break;
            const d = Math.sqrt(distSq);
            const dot = (dx * lookX + dz * lookZ) / Math.max(0.1, d);
            // Prefer water in front of the player at comfortable casting distance (3..6 blocks)
            const score = Math.abs(d - 4.2) + (1 - dot) * 2.8;
            if (score < bestScore) {
              bestScore = score;
              best = { x: wx, y: wy, z: wz };
            }
            break;
          }
        }
      }
    }
    return best;
  }

  public setFishingBobber(target: { x: number; y: number; z: number } | null, biting: boolean): void {
    this.dynamicWorldVfx.setFishingState(target, biting);
  }

  public syncDynamicWorldEvent(ev: DynamicWorldEventState | null): void {
    this.dynamicWorldVfx.syncWorldEvent(ev, this.activeDimension);
  }

  public triggerEventClaimBurst(x: number, y: number, z: number): void {
    this.draconicRitualVfx.triggerCompletionBurst(x, y + 0.6, z);
  }

  public spawnEventGuardians(x: number, z: number, count: number): void {
    if (this.worldMode !== 'survival' || this.activeDimension !== 'overworld' || count <= 0) {
      return;
    }
    const maxToSpawn = Math.min(3, Math.max(0, Math.floor(count)));
    for (let i = 0; i < maxToSpawn; i++) {
      if (this.mobs.length >= 16) break;
      const ang = (Math.PI * 2 * i) / maxToSpawn + Math.random() * 0.6;
      const dist = 3.2 + Math.random() * 2.5;
      const gx = Math.round(x + Math.cos(ang) * dist);
      const gz = Math.round(z + Math.sin(ang) * dist);
      if (findTownAt(this.towns, gx, gz) || findClaimAt(this.claims, gx, gz)) continue;
      const sy = this.getSurfaceYCached(gx, gz) + 1;
      const kind = pickHostileMobForLocation(this.seed, gx, gz, 'overworld');
      const guardian = this.spawnHostileMob(kind, gx + 0.5, sy, gz + 0.5);
      guardian.name = `Event Guardian ${guardian.name}`;
    }
  }

  public findWildernessEventSpot(): { x: number; y: number; z: number } | null {
    if (this.activeDimension !== 'overworld' || this.mapType === 'lobby') return null;
    const basePx = Math.floor(this.playerPos.x);
    const basePz = Math.floor(this.playerPos.z);

    for (let attempt = 0; attempt < 28; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 26 + Math.random() * 26;
      const wx = Math.round(basePx + Math.cos(ang) * dist);
      const wz = Math.round(basePz + Math.sin(ang) * dist);
      if (wx < WORLD_MIN_XZ + 12 || wx > WORLD_MAX_XZ - 12) continue;
      if (wz < WORLD_MIN_XZ + 12 || wz > WORLD_MAX_XZ - 12) continue;
      // Strictly outside Spawn Town & peaceful villages & player claims
      if (Math.hypot(wx, wz) <= SPAWN_TOWN_RADIUS + 8) continue;
      if (findTownAt(this.towns, wx, wz)) continue;
      if (findClaimAt(this.claims, wx, wz)) continue;

      const sy = this.getSurfaceYCached(wx, wz);
      if (sy < 1 || sy > WORLD_MAX_Y - 12) continue;
      const topId = this.getVoxelIdAtWorld(wx, sy, wz);
      if (topId === ID_WATER || topId === ID_LAVA || topId === ID_AIR) continue;
      return { x: wx, y: sy, z: wz };
    }
    return null;
  }

  // --- Frontier Expansion Public Engine API ---
  public syncFrontierDefenses(defenses: PlacedBaseDefense[]): void {
    this.frontierExpansion3d.syncPlacedDefenses(defenses, this.activeDimension);
  }

  public syncFrontierTrophies(trophies: PlacedTrophyPedestal[]): void {
    this.frontierExpansion3d.syncPlacedTrophies(trophies, this.activeDimension);
  }

  public syncFrontierShrines(
    landmarks: WildernessShrineLandmark[],
    conqueredIds: string[],
    activeTrial: ActiveShrineTrialState | null
  ): void {
    this.frontierExpansion3d.syncShrines(
      landmarks,
      conqueredIds,
      activeTrial,
      this.activeDimension,
      (x, z) => this.getSurfaceYCached(x, z)
    );
  }

  public syncWanderingTrader(visit: WanderingTraderVisitState | null): void {
    this.frontierExpansion3d.syncWanderingTrader(visit, this.activeDimension);
  }

  public syncCompanionAndMount(
    petKind: PetKind | null,
    petXp: number,
    mountKind: MountKind | null,
    isMounted: boolean
  ): void {
    this.mountedKind = mountKind;
    this.isPlayerMounted = isMounted && Boolean(mountKind);
    this.frontierExpansion3d.syncCompanionAndMount(petKind, petXp, mountKind, this.isPlayerMounted);
  }

  public firePlayerRangedWeapon(
    weaponId: RangedWeaponId,
    ammoId: AmmoItemId,
    damageMultiplier: number
  ): void {
    const origin = new THREE.Vector3();
    const dir = new THREE.Vector3();
    this.camera.getWorldPosition(origin);
    this.camera.getWorldDirection(dir);
    // Offset slightly down-right so projectiles launch naturally from weapon line of sight
    origin.y -= 0.14;

    const snapshots: FrontierMobSnapshot[] = [];
    for (let i = 0; i < this.mobs.length; i++) {
      const m = this.mobs[i]!;
      snapshots.push({
        id: m.id,
        name: m.name,
        x: m.x,
        y: m.y,
        z: m.z,
        hp: m.hp,
        maxHp: m.maxHp,
        isBoss: m.isBoss,
        isDead: (m.deathTimer ?? 0) > 0 || m.hp <= 0,
      });
    }

    this.frontierExpansion3d.firePlayerProjectile({
      origin,
      direction: dir,
      weaponId,
      ammoId,
      damageMultiplier,
      mobs: snapshots,
    });
    this.swingAnim = 1.0;
  }

  public getNearbyFrontierInteractable(): FrontierInteractTarget | null {
    return this.frontierExpansion3d.getNearbyInteractable(this.playerPos, this.activeDimension);
  }

  public getAimedGroundPlacementSpot(): { x: number; y: number; z: number } | null {
    if (
      this.currentHover?.kind === 'block' &&
      this.currentHover.placeX !== undefined &&
      this.currentHover.placeY !== undefined &&
      this.currentHover.placeZ !== undefined
    ) {
      return {
        x: this.currentHover.placeX,
        y: this.currentHover.placeY,
        z: this.currentHover.placeZ,
      };
    }
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    const gx = Math.floor(this.playerPos.x + fx * 2.4);
    const gz = Math.floor(this.playerPos.z + fz * 2.4);
    const sy = this.getSurfaceYCached(gx, gz) + 1;
    if (!isWithinWorldBounds(gx, sy, gz)) return null;
    return { x: gx, y: sy, z: gz };
  }

  public findTraderCampSpot(): { x: number; y: number; z: number } | null {
    if (this.activeDimension !== 'overworld' || this.mapType === 'lobby') return null;
    // Place near Spawn Town perimeter or near the player so they can walk over easily
    const anchorX = Math.hypot(this.playerPos.x, this.playerPos.z) <= 55 ? 0 : Math.floor(this.playerPos.x);
    const anchorZ = Math.hypot(this.playerPos.x, this.playerPos.z) <= 55 ? 0 : Math.floor(this.playerPos.z);
    for (let attempt = 0; attempt < 24; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = anchorX === 0 && anchorZ === 0 ? 11 + Math.random() * 8 : 12 + Math.random() * 12;
      const tx = Math.round(anchorX + Math.cos(ang) * dist);
      const tz = Math.round(anchorZ + Math.sin(ang) * dist);
      if (!isWithinWorldBounds(tx, 5, tz)) continue;
      const sy = this.getSurfaceYCached(tx, tz);
      if (sy < 1 || sy > WORLD_MAX_Y - 12) continue;
      const topId = this.getVoxelIdAtWorld(tx, sy, tz);
      if (topId === ID_WATER || topId === ID_LAVA || topId === ID_AIR) continue;
      return { x: tx, y: sy + 1, z: tz };
    }
    return null;
  }

  public spawnShrineGuardians(
    shrineX: number,
    shrineZ: number,
    tier: 1 | 2 | 3 | 4,
    waveNumber: number
  ): number {
    if (this.activeDimension !== 'overworld') return 0;
    const baseCount = tier === 1 ? 3 : tier === 2 ? 4 : tier === 3 ? 4 : 5;
    const count = Math.min(6, baseCount + Math.floor((waveNumber - 1) * 1.2));
    const poolByTier: Record<1 | 2 | 3 | 4, RegularHostileMobKind[]> = {
      1: ['zombie', 'skeleton', 'spider'],
      2: ['zombie', 'skeleton', 'slag_golem'],
      3: ['enderman', 'skeleton', 'wither_skeleton'],
      4: ['enderman', 'wither_skeleton', 'creeper'],
    };
    const pool = poolByTier[tier];
    let spawned = 0;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.45;
      const dist = 4.2 + Math.random() * 3.2;
      const gx = Math.round(shrineX + Math.cos(ang) * dist);
      const gz = Math.round(shrineZ + Math.sin(ang) * dist);
      const sy = this.getSurfaceYCached(gx, gz) + 1;
      const kind = pool[i % pool.length]!;
      const mob = this.spawnHostileMob(kind, gx + 0.5, sy, gz + 0.5);
      const tierMult = 1 + (tier - 1) * 0.25 + (waveNumber - 1) * 0.14;
      mob.maxHp = Math.round(mob.maxHp * tierMult);
      mob.hp = mob.maxHp;
      mob.name = `Shrine ${mob.name}`;
      this.shrineGuardianIds.add(mob.id);
      spawned++;
    }
    return spawned;
  }

  public getAliveShrineGuardianCount(): number {
    let alive = 0;
    for (const m of this.mobs) {
      if (this.shrineGuardianIds.has(m.id) && m.hp > 0 && (m.deathTimer ?? 0) <= 0) {
        alive++;
      }
    }
    return alive;
  }

  public clearShrineGuardians(): void {
    for (const id of Array.from(this.shrineGuardianIds)) {
      const m = this.mobs.find((item) => item.id === id);
      if (m) {
        m.hp = 0;
        m.deathTimer = 0.001;
      }
    }
    this.shrineGuardianIds.clear();
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.frameId = 0;

    if (this.pendingSync) {
      try {
        const gl = this.renderer.getContext() as WebGL2RenderingContext;
        gl.deleteSync(this.pendingSync);
      } catch {
        // Ignore sync cleanup errors
      }
      this.pendingSync = null;
    }

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerCancel);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    dom.removeEventListener('webglcontextlost', this.onContextLost);

    this.clearAllLoadedChunks();
    this.clearRuntimeFluidsAndFire();
    this.chunkDataCache.clear();
    this.deltasByChunk.clear();
    this.rayTargets.length = 0;
    this.animatedMachines.length = 0;
    for (const leaf of this.decayingLeafMeshes) {
      this.scene.remove(leaf.mesh);
    }
    this.decayingLeafMeshes.length = 0;

    clearGroupAndDispose(this.machinesGroup);
    clearGroupAndDispose(this.cablesGroup);
    clearGroupAndDispose(this.claimsGroup);
    clearGroupAndDispose(this.workerCropsProtectionGroup);
    clearGroupAndDispose(this.townsGroup);
    clearGroupAndDispose(this.personalSpawnGroup);
    clearGroupAndDispose(this.claimPreviewGroup);
    clearGroupAndDispose(this.remotePlayersGroup);
    clearGroupAndDispose(this.workersGroup);
    clearGroupAndDispose(this.guardsGroup);
    clearGroupAndDispose(this.mobsGroup);
    clearGroupAndDispose(this.animalsGroup);
    this.remoteRigs.clear();
    this.workerEntries.clear();
    this.guardEntries.clear();
    this.mobMeshes.clear();
    this.animalMeshes.clear();

    if (this.lobbySanctuary) {
      this.scene.remove(this.lobbySanctuary.group);
      this.lobbySanctuary.dispose();
      this.lobbySanctuary = null;
    }

    this.scene.remove(this.draconicRitualVfx.group);
    this.draconicRitualVfx.dispose();
    this.helperAndChaosVfx.dispose();
    this.scene.remove(this.dynamicWorldVfx.group);
    this.dynamicWorldVfx.dispose();
    this.scene.remove(this.frontierExpansion3d.group);
    this.frontierExpansion3d.dispose();

    disposeObject3D(this.playerRig);
    this.scene.remove(this.playerRig);

    this.clearLongPressTimer();
    disposeObject3D(this.fpHandGroup);
    this.camera.remove(this.fpHandGroup);
    if (this.fpOffhandGroup) {
      disposeObject3D(this.fpOffhandGroup);
      this.camera.remove(this.fpOffhandGroup);
      this.fpOffhandGroup = null;
    }
    this.slashArcMesh.geometry.dispose();
    (this.slashArcMesh.material as THREE.Material).dispose();
    this.camera.remove(this.slashArcMesh);
    this.scene.remove(this.camera);

    this.highlightBox.geometry.dispose();
    (this.highlightBox.material as THREE.Material).dispose();
    this.scene.remove(this.highlightBox);

    this.rainLines.geometry.dispose();
    (this.rainLines.material as THREE.Material).dispose();
    this.scene.remove(this.rainLines);

    this.fluidParticleMesh.geometry.dispose();
    (this.fluidParticleMesh.material as THREE.Material).dispose();
    this.scene.remove(this.fluidParticleMesh);
    this.scene.remove(this.lavaGlowLight);

    this.laserBeamLine.geometry.dispose();
    (this.laserBeamLine.material as THREE.Material).dispose();
    this.scene.remove(this.laserBeamLine);
    for (const beam of this.remoteLaserLines.values()) {
      beam.line.geometry.dispose();
      (beam.line.material as THREE.Material).dispose();
      this.scene.remove(beam.line);
    }
    this.remoteLaserLines.clear();

    this.unitBoxGeo.dispose();
    this.doorBoxGeo.dispose();
    this.torchBoxGeo.dispose();
    this.materials.dispose();
    this.pmremTex?.dispose();
    this.pmremTex = null;

    this.renderer.renderLists.dispose();
    this.renderer.dispose();
    this.container.innerHTML = '';
  }
}
