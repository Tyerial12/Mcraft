import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  createFreshWorldPlayerState,
  createStarterCharacter,
  normalizeToFtbJobId,
} from '../data/catalog';
import { sanitizeClaims } from '../engine/claims';
import { ensureSkyblockPlayerIsland, getSurfaceHeight } from '../engine/terrain';
import { createInitialOneBlockState, ONEBLOCK_ORIGIN } from '../data/oneBlockData';
import {
  CURRENT_WORLD_SCHEMA_VERSION,
  createDefaultPersonalHelper,
} from '../data/ftbUltimateRedesignData';
import {
  auth,
  db,
  handleFirestoreError,
  isCloudWritePaused,
  isFirestoreQuotaError,
  isOfflineOrUnavailableError,
  OperationType,
  pauseCloudWritesForQuota,
  runCloudWriteWithQuotaGuard,
} from './firebase';
import {
  deleteWorldFromLocalDevice,
  listOwnedWorldsFromLocalDevice,
  loadCharacterFromLocalDevice,
  loadWorldPlayerStateFromLocalDevice,
  saveCharacterToLocalDevice,
  saveCharacterToLocalDeviceSync,
  saveWorldPlayerStateToLocalDevice,
  saveWorldToLocalDevice,
  saveWorldToLocalDeviceSync,
} from './localDeviceSaves';
import type {
  CharacterProfile,
  PickaxeTier,
  FtbModpackId,
  PlayerClassId,
  WorldAccessMode,
  WorldData,
  WorldMapType,
  WorldMode,
  WorldPlayerState,
} from '../types/game';

interface SerializedWorldPayload {
  schemaVersion?: 'ftb_ultimate_draconic_v2';
  mapType?: WorldMapType;
  modpackId?: FtbModpackId;
  oneBlockState?: WorldData['oneBlockState'];
  voxelDeltas: WorldData['voxelDeltas'];
  machines: WorldData['machines'];
  cables: WorldData['cables'];
  storageInventory: WorldData['storageInventory'];
  chestInventories?: WorldData['chestInventories'];
  ae2Drives?: WorldData['ae2Drives'];
  ae2Patterns?: WorldData['ae2Patterns'];
  ae2CraftQueue?: WorldData['ae2CraftQueue'];
  timeOffsetMs?: number;
  weatherOverride?: WorldData['weatherOverride'];
  wirelessRedstoneChannels?: Record<string, boolean>;
  adminUids?: string[];
  flyAllAllowed?: boolean | null;
  flyPlayerOverrides?: Record<string, boolean>;
  playerGameModes?: Record<string, WorldMode>;
  claims: WorldData['claims'];
  playerStates?: Record<string, WorldPlayerState>;
  exploredChunks?: string[];
  tradeOffers?: WorldData['tradeOffers'];
  waystones?: WorldData['waystones'];
  spawnX: number;
  spawnY: number;
  spawnZ: number;
  createdAtMs?: number;
}

const ALLOWED_PICKAXE_TIERS = new Set([
  'wood',
  'stone',
  'iron',
  'diamond',
  'titanium_drill',
]);

const lastCloudCharSig = new Map<string, string>();
const lastCloudWorldSig = new Map<string, string>();
const knownCloudCharUids = new Set<string>();
const knownCloudWorldIds = new Set<string>();
const VALID_DOC_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const textEncoder = new TextEncoder();

function utf8ByteLength(value: string): number {
  return textEncoder.encode(value).length;
}

function serializeWorldPayloadForCloud(world: WorldData, maxBytes = 340000): string {
  let deltaEntries = Object.entries(world.voxelDeltas || {});
  if (deltaEntries.length > 2600) {
    deltaEntries = deltaEntries.slice(-2600);
  }
  let cappedDeltas = Object.fromEntries(deltaEntries);

  const safeMapType: WorldMapType = 'standard';
  const payload: SerializedWorldPayload = {
    schemaVersion: CURRENT_WORLD_SCHEMA_VERSION,
    mapType: safeMapType,
    modpackId: 'ftb_ultimate',
    oneBlockState: undefined,
    voxelDeltas: cappedDeltas,
    machines: (world.machines || []).slice(0, 400),
    cables: (world.cables || []).slice(0, 500),
    storageInventory: world.storageInventory || {},
    chestInventories: world.chestInventories || {},
    ae2Drives: Array.isArray(world.ae2Drives) ? world.ae2Drives.slice(0, 16) : [],
    ae2Patterns: Array.isArray(world.ae2Patterns) ? world.ae2Patterns.slice(0, 32) : [],
    ae2CraftQueue: Array.isArray(world.ae2CraftQueue) ? world.ae2CraftQueue.slice(0, 12) : [],
    timeOffsetMs: typeof world.timeOffsetMs === 'number' ? world.timeOffsetMs : 0,
    weatherOverride: world.weatherOverride ?? null,
    wirelessRedstoneChannels: world.wirelessRedstoneChannels || {},
    adminUids: Array.isArray(world.adminUids)
      ? world.adminUids.filter((u): u is string => typeof u === 'string').slice(0, 24)
      : [],
    flyAllAllowed: typeof world.flyAllAllowed === 'boolean' ? world.flyAllAllowed : null,
    flyPlayerOverrides: world.flyPlayerOverrides || {},
    playerGameModes: world.playerGameModes
      ? Object.fromEntries(
          Object.entries(world.playerGameModes)
            .filter(([k, v]) => typeof k === 'string' && (v === 'survival' || v === 'peaceful'))
            .slice(0, 32)
        )
      : {},
    claims: sanitizeClaims(world.claims),
    playerStates: world.playerStates || {},
    exploredChunks: Array.isArray(world.exploredChunks) ? world.exploredChunks.slice(-256) : [],
    tradeOffers: Array.isArray(world.tradeOffers) ? world.tradeOffers.slice(0, 40) : [],
    waystones: Array.isArray(world.waystones) ? world.waystones.slice(0, 32) : [],
    spawnX: Number.isFinite(world.spawnX) ? world.spawnX : 0.5,
    spawnY: Number.isFinite(world.spawnY) ? world.spawnY : 4,
    spawnZ: Number.isFinite(world.spawnZ) ? world.spawnZ : 0.5,
    createdAtMs: world.createdAtMs,
  };

  let serialized = JSON.stringify(payload);
  while (utf8ByteLength(serialized) > maxBytes && deltaEntries.length > 40) {
    deltaEntries = deltaEntries.slice(Math.max(1, Math.floor(deltaEntries.length * 0.3)));
    cappedDeltas = Object.fromEntries(deltaEntries);
    payload.voxelDeltas = cappedDeltas;
    serialized = JSON.stringify(payload);
  }
  if (utf8ByteLength(serialized) > maxBytes && payload.exploredChunks && payload.exploredChunks.length > 0) {
    payload.exploredChunks = [];
    serialized = JSON.stringify(payload);
  }
  if (utf8ByteLength(serialized) > maxBytes && payload.tradeOffers && payload.tradeOffers.length > 0) {
    payload.tradeOffers = [];
    serialized = JSON.stringify(payload);
  }
  if (utf8ByteLength(serialized) > maxBytes && deltaEntries.length > 0) {
    payload.voxelDeltas = {};
    serialized = JSON.stringify(payload);
  }
  if (utf8ByteLength(serialized) > maxBytes && payload.playerStates) {
    const ownerOnly =
      world.ownerId && payload.playerStates[world.ownerId]
        ? { [world.ownerId]: payload.playerStates[world.ownerId] }
        : {};
    payload.playerStates = ownerOnly;
    serialized = JSON.stringify(payload);
  }
  if (utf8ByteLength(serialized) > maxBytes) {
    payload.chestInventories = {};
    payload.cables = payload.cables.slice(0, 120);
    payload.machines = payload.machines.slice(0, 200);
    serialized = JSON.stringify(payload);
  }
  return serialized;
}

export function saveLocalWorldPlayerState(
  uid: string,
  worldId: string,
  state: WorldPlayerState
): void {
  saveWorldPlayerStateToLocalDevice(uid, worldId, state);
}

export function loadLocalWorldPlayerState(
  uid: string,
  worldId: string
): WorldPlayerState | null {
  return loadWorldPlayerStateFromLocalDevice(uid, worldId);
}

export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function generateWorldId(): string {
  return `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function cacheCharacterLocal(char: CharacterProfile): void {
  saveCharacterToLocalDeviceSync(char);
}

export function cacheWorldLocal(world: WorldData): void {
  if (world.mapType === 'lobby') return;
  saveWorldToLocalDeviceSync(world);
}

export async function loadOrCreateCharacter(
  uid: string,
  displayName: string
): Promise<CharacterProfile> {
  const localChar = await loadCharacterFromLocalDevice(uid);
  if (isCloudWritePaused() && localChar) {
    return localChar;
  }
  const userRef = doc(db, 'users', uid);
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      knownCloudCharUids.add(uid);
      const data = snap.data();
      if (typeof data.characterJson === 'string') {
        try {
          const parsed = JSON.parse(data.characterJson) as CharacterProfile;
          if (parsed && parsed.uid === uid && parsed.appearance && parsed.inventory) {
            if (
              localChar &&
              localChar.uid === uid &&
              localChar.appearance &&
              localChar.inventory &&
              (localChar.updatedAtMs || 0) > (parsed.updatedAtMs || 0)
            ) {
              return localChar;
            }
            await saveCharacterToLocalDevice(parsed);
            return parsed;
          }
        } catch {
          // Fall through to initialize fresh character
        }
      }
      // Existing legacy /users/{uid} doc without characterJson -> upgrade smoothly
      const starter = localChar || createStarterCharacter(uid, displayName);
      starter.uid = uid;
      starter.displayName = displayName.trim().slice(0, 64) || 'Builder';
      await saveCharacterToCloud(starter, true);
      return starter;
    }

    const starter = localChar || createStarterCharacter(uid, displayName);
    starter.uid = uid;
    starter.displayName = displayName.trim().slice(0, 64) || 'Builder';
    await saveCharacterToCloud(starter, false);
    return starter;
  } catch (error) {
    if (isFirestoreQuotaError(error) || isCloudWritePaused() || isOfflineOrUnavailableError(error)) {
      if (isFirestoreQuotaError(error)) {
        pauseCloudWritesForQuota(true);
      }
      const fallback = localChar || createStarterCharacter(uid, displayName);
      fallback.uid = uid;
      fallback.displayName = displayName.trim().slice(0, 64) || 'Builder';
      await saveCharacterToLocalDevice(fallback);
      return fallback;
    }
    try {
      handleFirestoreError(error, OperationType.GET, path);
    } catch {
      // Structured FirestoreErrorInfo logged; fall back to local device profile so gameplay never crashes
    }
    const fallback = localChar || createStarterCharacter(uid, displayName);
    fallback.uid = uid;
    fallback.displayName = displayName.trim().slice(0, 64) || 'Builder';
    await saveCharacterToLocalDevice(fallback);
    return fallback;
  }
}

export async function saveCharacterToCloud(
  character: CharacterProfile,
  knownExists?: boolean
): Promise<void> {
  const actualPickaxeTier: PickaxeTier = character.pickaxeTier || 'wood';
  const firestorePickaxeTier: PickaxeTier = ALLOWED_PICKAXE_TIERS.has(
    actualPickaxeTier
  )
    ? actualPickaxeTier
    : 'titanium_drill';
  const cleanChar: CharacterProfile = {
    ...character,
    displayName: (character.displayName || 'Builder').trim().slice(0, 64) || 'Builder',
    characterName: (character.characterName || 'Builder').trim().slice(0, 32) || 'Builder',
    level: Math.max(1, Math.min(999, Math.floor(character.level || 1))),
    credits: Math.max(0, Math.min(99999999, Math.floor(character.credits || 0))),
    pickaxeTier: actualPickaxeTier,
    hiredWorkers: Array.isArray(character.hiredWorkers)
      ? character.hiredWorkers.slice(0, 40)
      : [],
    updatedAtMs: Date.now(),
  };

  // Always persist durably to the local device first (IndexedDB + localStorage)
  await saveCharacterToLocalDevice(cleanChar);

  if (isCloudWritePaused()) {
    return;
  }

  const currentUid = auth.currentUser?.uid;
  if (!currentUid || currentUid !== cleanChar.uid || !VALID_DOC_ID_REGEX.test(cleanChar.uid)) {
    return;
  }

  const { updatedAtMs: _ignoredUpdatedAtMs, ...dedupCharObj } = cleanChar;
  const dedupSig = JSON.stringify(dedupCharObj);
  if (lastCloudCharSig.get(cleanChar.uid) === dedupSig) {
    return;
  }

  const userRef = doc(db, 'users', cleanChar.uid);
  const path = `users/${cleanChar.uid}`;
  let characterJson = JSON.stringify(cleanChar);
  if (utf8ByteLength(characterJson) > 45000) {
    const trimmedChar: CharacterProfile = {
      ...cleanChar,
      hiredWorkers: (cleanChar.hiredWorkers || []).slice(0, 20),
    };
    characterJson = JSON.stringify(trimmedChar);
    if (utf8ByteLength(characterJson) > 45000) {
      trimmedChar.hiredWorkers = (trimmedChar.hiredWorkers || []).slice(0, 8);
      characterJson = JSON.stringify(trimmedChar);
    }
    if (utf8ByteLength(characterJson) > 45000) {
      trimmedChar.hiredWorkers = [];
      trimmedChar.claimedQuestIds = (trimmedChar.claimedQuestIds || []).slice(-60);
      characterJson = JSON.stringify(trimmedChar);
    }
    if (utf8ByteLength(characterJson) > 45000) {
      const compactChar: CharacterProfile = {
        ...trimmedChar,
        dankInventory: {},
        claimedQuestIds: [],
        activeJobContracts: undefined,
        townCommissions: undefined,
        hiredGuards: (trimmedChar.hiredGuards || []).slice(0, 6),
        savedHomes: (trimmedChar.savedHomes || []).slice(0, 3),
        unlockedSpellIds: (trimmedChar.unlockedSpellIds || []).slice(0, 12),
      };
      characterJson = JSON.stringify(compactChar);
    }
  }

  let exists = false;
  if (knownExists === false) {
    exists = false;
  } else if (knownCloudCharUids.has(cleanChar.uid)) {
    exists = true;
  } else {
    try {
      const snap = await getDoc(userRef);
      exists = snap.exists();
      if (exists) knownCloudCharUids.add(cleanChar.uid);
    } catch (error) {
      if (isFirestoreQuotaError(error) || isCloudWritePaused() || isOfflineOrUnavailableError(error)) {
        if (isFirestoreQuotaError(error)) pauseCloudWritesForQuota(true);
        return;
      }
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        return;
      }
    }
  }

  const writeFreshDoc = () =>
    runCloudWriteWithQuotaGuard(
      setDoc(userRef, {
        uid: cleanChar.uid,
        displayName: cleanChar.displayName,
        characterName: cleanChar.characterName,
        level: cleanChar.level,
        credits: cleanChar.credits,
        pickaxeTier: firestorePickaxeTier,
        characterJson,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

  if (exists) {
    try {
      const res = await runCloudWriteWithQuotaGuard(
        updateDoc(userRef, {
          displayName: cleanChar.displayName,
          characterName: cleanChar.characterName,
          level: cleanChar.level,
          credits: cleanChar.credits,
          pickaxeTier: firestorePickaxeTier,
          characterJson,
          updatedAt: serverTimestamp(),
        })
      );
      if (res.ok) {
        knownCloudCharUids.add(cleanChar.uid);
        lastCloudCharSig.set(cleanChar.uid, dedupSig);
      }
    } catch (error) {
      if (isFirestoreQuotaError(error) || isCloudWritePaused() || isOfflineOrUnavailableError(error)) {
        if (isFirestoreQuotaError(error)) pauseCloudWritesForQuota(true);
        return;
      }
      const errCode = (error as { code?: string } | null)?.code;
      if (errCode === 'not-found' || errCode === 'permission-denied') {
        try {
          const verifySnap = await getDoc(userRef);
          if (!verifySnap.exists()) {
            knownCloudCharUids.delete(cleanChar.uid);
            const createRes = await writeFreshDoc();
            if (createRes.ok) {
              knownCloudCharUids.add(cleanChar.uid);
              lastCloudCharSig.set(cleanChar.uid, dedupSig);
            }
            return;
          }
        } catch (createErr) {
          if (isFirestoreQuotaError(createErr) || isCloudWritePaused() || isOfflineOrUnavailableError(createErr)) {
            if (isFirestoreQuotaError(createErr)) pauseCloudWritesForQuota(true);
            return;
          }
          try {
            handleFirestoreError(createErr, OperationType.CREATE, path);
          } catch {
            return;
          }
        }
      }
      try {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } catch {
        return;
      }
    }
  } else {
    try {
      const res = await writeFreshDoc();
      if (res.ok) {
        knownCloudCharUids.add(cleanChar.uid);
        lastCloudCharSig.set(cleanChar.uid, dedupSig);
      }
    } catch (error) {
      if (isFirestoreQuotaError(error) || isCloudWritePaused() || isOfflineOrUnavailableError(error)) {
        if (isFirestoreQuotaError(error)) pauseCloudWritesForQuota(true);
        return;
      }
      try {
        handleFirestoreError(error, OperationType.CREATE, path);
      } catch {
        return;
      }
    }
  }
}

function parseWorldDoc(raw: Record<string, unknown>): WorldData | null {
  if (typeof raw.id !== 'string' || typeof raw.ownerId !== 'string' || typeof raw.worldJson !== 'string') {
    return null;
  }
  try {
    const payload = JSON.parse(raw.worldJson) as Partial<SerializedWorldPayload>;
    const seed = Math.max(1, Math.floor(Number(raw.seed) || 1001));
    const mapType: WorldMapType =
      payload.mapType === 'skyblock' || raw.mapType === 'skyblock'
        ? 'skyblock'
        : payload.mapType === 'oneblock' || raw.mapType === 'oneblock'
          ? 'oneblock'
          : 'standard';
    const spawnX = Number.isFinite(Number(payload.spawnX)) ? Number(payload.spawnX) : 0.5;
    const spawnZ = Number.isFinite(Number(payload.spawnZ))
      ? Number(payload.spawnZ)
      : mapType === 'skyblock'
        ? -0.5
        : 0.5;
    const spawnY = Number.isFinite(Number(payload.spawnY))
      ? Number(payload.spawnY)
      : mapType === 'oneblock'
        ? 2.3
        : mapType === 'skyblock'
          ? 1.5
          : getSurfaceHeight(seed, Math.floor(spawnX), Math.floor(spawnZ), mapType) + 2;

    const updatedMs =
      raw.updatedAt && typeof (raw.updatedAt as { toMillis?: () => number }).toMillis === 'function'
        ? (raw.updatedAt as { toMillis: () => number }).toMillis()
        : Date.now();
    const createdMs =
      typeof payload.createdAtMs === 'number' && Number.isFinite(payload.createdAtMs)
        ? payload.createdAtMs
        : raw.createdAt && typeof (raw.createdAt as { toMillis?: () => number }).toMillis === 'function'
          ? (raw.createdAt as { toMillis: () => number }).toMillis()
          : updatedMs;

    return {
      id: raw.id,
      ownerId: raw.ownerId,
      ownerName: typeof raw.ownerName === 'string' ? raw.ownerName : 'Builder',
      name: typeof raw.name === 'string' ? raw.name : 'Voxel World',
      seed,
      mode: raw.mode === 'peaceful' ? 'peaceful' : 'survival',
      schemaVersion: payload.schemaVersion,
      mapType,
      modpackId: 'ftb_ultimate',
      oneBlockState:
        mapType === 'oneblock'
          ? payload.oneBlockState && typeof payload.oneBlockState === 'object'
            ? payload.oneBlockState
            : createInitialOneBlockState()
          : undefined,
      accessMode:
        raw.accessMode === 'public' || raw.accessMode === 'friends' ? raw.accessMode : 'private',
      inviteCode: typeof raw.inviteCode === 'string' ? raw.inviteCode : generateInviteCode(),
      invitedUids: Array.isArray(raw.invitedUids)
        ? raw.invitedUids.filter((u): u is string => typeof u === 'string').slice(0, 40)
        : [],
      adminUids: Array.isArray(payload.adminUids)
        ? payload.adminUids.filter((u): u is string => typeof u === 'string').slice(0, 24)
        : [],
      flyAllAllowed:
        typeof payload.flyAllAllowed === 'boolean' ? payload.flyAllAllowed : null,
      flyPlayerOverrides:
        payload.flyPlayerOverrides && typeof payload.flyPlayerOverrides === 'object'
          ? Object.fromEntries(
              Object.entries(payload.flyPlayerOverrides)
                .filter(([k, v]) => typeof k === 'string' && typeof v === 'boolean')
                .slice(0, 32)
            )
          : {},
      playerGameModes:
        payload.playerGameModes && typeof payload.playerGameModes === 'object'
          ? Object.fromEntries(
              Object.entries(payload.playerGameModes)
                .filter(
                  ([k, v]) =>
                    typeof k === 'string' && (v === 'survival' || v === 'peaceful')
                )
                .slice(0, 32)
            )
          : {},
      voxelDeltas: payload.voxelDeltas && typeof payload.voxelDeltas === 'object' ? payload.voxelDeltas : {},
      machines: Array.isArray(payload.machines) ? payload.machines : [],
      cables: Array.isArray(payload.cables) ? payload.cables : [],
      storageInventory:
        payload.storageInventory && typeof payload.storageInventory === 'object'
          ? payload.storageInventory
          : {},
      chestInventories:
        payload.chestInventories && typeof payload.chestInventories === 'object'
          ? payload.chestInventories
          : {},
      ae2Drives: Array.isArray(payload.ae2Drives) ? payload.ae2Drives.slice(0, 16) : [],
      ae2Patterns: Array.isArray(payload.ae2Patterns) ? payload.ae2Patterns.slice(0, 32) : [],
      ae2CraftQueue: Array.isArray(payload.ae2CraftQueue) ? payload.ae2CraftQueue.slice(0, 12) : [],
      timeOffsetMs:
        typeof payload.timeOffsetMs === 'number' && Number.isFinite(payload.timeOffsetMs)
          ? payload.timeOffsetMs
          : 0,
      weatherOverride:
        payload.weatherOverride === 'clear' ||
        payload.weatherOverride === 'light_rain' ||
        payload.weatherOverride === 'fog'
          ? payload.weatherOverride
          : null,
      wirelessRedstoneChannels:
        payload.wirelessRedstoneChannels && typeof payload.wirelessRedstoneChannels === 'object'
          ? payload.wirelessRedstoneChannels
          : {},
      claims: sanitizeClaims(payload.claims),
      playerStates:
        payload.playerStates && typeof payload.playerStates === 'object'
          ? payload.playerStates
          : {},
      exploredChunks: Array.isArray(payload.exploredChunks)
        ? payload.exploredChunks.filter((k): k is string => typeof k === 'string').slice(-256)
        : [],
      tradeOffers: Array.isArray(payload.tradeOffers) ? payload.tradeOffers.slice(0, 40) : [],
      waystones: Array.isArray(payload.waystones) ? payload.waystones.slice(0, 32) : [],
      spawnX,
      spawnY,
      spawnZ,
      createdAtMs: createdMs,
      updatedAtMs: updatedMs,
    };
  } catch {
    return null;
  }
}

export async function listOwnedWorlds(ownerId: string): Promise<WorldData[]> {
  const path = 'worlds';
  const localWorlds = await listOwnedWorldsFromLocalDevice(ownerId);
  if (isCloudWritePaused() && localWorlds.length > 0) {
    return localWorlds;
  }
  try {
    const q = query(collection(db, 'worlds'), where('ownerId', '==', ownerId));
    const snap = await getDocs(q);
    const mergedById = new Map<string, WorldData>();
    snap.forEach((docSnap) => {
      const parsed = parseWorldDoc(docSnap.data());
      if (parsed) {
        if (parsed.schemaVersion !== CURRENT_WORLD_SCHEMA_VERSION) {
          // Purge pre-redesign legacy worlds from Firestore and local device automatically
          void deleteWorldFromCloud(parsed.id);
          return;
        }
        knownCloudWorldIds.add(parsed.id);
        mergedById.set(parsed.id, parsed);
      }
    });
    for (const local of localWorlds) {
      if (local.schemaVersion !== CURRENT_WORLD_SCHEMA_VERSION) continue;
      const existing = mergedById.get(local.id);
      if (!existing || (local.updatedAtMs || 0) > (existing.updatedAtMs || 0)) {
        mergedById.set(local.id, local);
      }
    }
    return Array.from(mergedById.values()).sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
  } catch (error) {
    if (isFirestoreQuotaError(error) || isCloudWritePaused() || isOfflineOrUnavailableError(error)) {
      if (isFirestoreQuotaError(error)) {
        pauseCloudWritesForQuota(true);
      }
      return localWorlds;
    }
    try {
      handleFirestoreError(error, OperationType.LIST, path);
    } catch {
      // Structured FirestoreErrorInfo logged; return local device worlds
    }
    return localWorlds;
  }
}

export async function listPublicCloudWorlds(): Promise<WorldData[]> {
  const path = 'worlds';
  try {
    const q = query(collection(db, 'worlds'), where('accessMode', '==', 'public'));
    const snap = await getDocs(q);
    const worlds: WorldData[] = [];
    snap.forEach((docSnap) => {
      const parsed = parseWorldDoc(docSnap.data());
      if (parsed && parsed.schemaVersion === CURRENT_WORLD_SCHEMA_VERSION) {
        worlds.push(parsed);
      }
    });
    return worlds.sort((a, b) => b.updatedAtMs - a.updatedAtMs).slice(0, 24);
  } catch (error) {
    if (isFirestoreQuotaError(error) || isCloudWritePaused() || isOfflineOrUnavailableError(error)) {
      if (isFirestoreQuotaError(error)) {
        pauseCloudWritesForQuota(true);
      }
      return [];
    }
    try {
      handleFirestoreError(error, OperationType.LIST, path);
    } catch {
      // Structured FirestoreErrorInfo logged; return empty public list
    }
    return [];
  }
}

export async function createNewWorldInCloud(params: {
  ownerId: string;
  ownerName: string;
  name: string;
  seed: number;
  mode: WorldMode;
  mapType?: WorldMapType;
  modpackId?: FtbModpackId;
  accessMode: WorldAccessMode;
  playerClass?: PlayerClassId;
  secondaryClass?: PlayerClassId | null;
}): Promise<WorldData> {
  const id = generateWorldId();
  const mapType: WorldMapType = 'standard';
  const modpackId: FtbModpackId = 'ftb_ultimate';
  const cleanSeed = Math.max(
    1,
    Math.min(2147483647, Math.floor(params.seed) || Math.floor(Math.random() * 900000) + 1000)
  );
  const spawnY = getSurfaceHeight(cleanSeed, 0, 0, mapType) + 2;

  const mainCls: PlayerClassId = normalizeToFtbJobId(params.playerClass || 'crafter');
  const secCls: PlayerClassId | null =
    params.secondaryClass && normalizeToFtbJobId(params.secondaryClass) !== mainCls
      ? normalizeToFtbJobId(params.secondaryClass)
      : null;

  const freshState = createFreshWorldPlayerState(mapType);
  const ownerPlayerState: WorldPlayerState = {
    ...freshState,
    credits: 350,
    playerClass: mainCls,
    secondaryClass: secCls,
    activeJobs: secCls ? [mainCls, secCls] : [mainCls],
    classLocked: false,
    hiredWorkers: [],
    hiredGuards: [],
    inventory: { ...freshState.inventory },
    hotbar: [...freshState.hotbar],
    personalVaultInventory: {},
    personalHelper: createDefaultPersonalHelper(
      params.ownerId,
      params.ownerName,
      0.5,
      spawnY,
      2.5
    ),
    draconicShieldPoints: 0,
    draconicShieldEntropy: 0,
    draconicArmorRf: 0,
    treeCapitatorEnabled: true,
    journeyWaypoints: [
      {
        id: 'wp_starter_town',
        name: 'Starter Town (Shop & Private Vault)',
        x: 0,
        y: Math.round(spawnY),
        z: 0,
        dimensionId: 'overworld',
        colorHex: '#f59e0b',
        enabled: true,
      },
    ],
    dankUnlocked: false,
    dankAutoPickup: false,
    dankInventory: {},
    backEquipment: 'none',
    jetpackEnergy: 0,
    toolEnchants: {},
    savedHomes: [],
    kitCooldowns: {},
    claimedKitTimestamps: {},
  };

  let world: WorldData = {
    id,
    ownerId: params.ownerId,
    ownerName: params.ownerName.trim().slice(0, 64) || 'Builder',
    name: params.name.trim().slice(0, 48) || 'FTB Ultimate World',
    seed: cleanSeed,
    mode: params.mode,
    schemaVersion: CURRENT_WORLD_SCHEMA_VERSION,
    mapType,
    modpackId,
    accessMode: params.accessMode,
    inviteCode: generateInviteCode(),
    invitedUids: [],
    voxelDeltas: {},
    machines: [],
    cables: [],
    storageInventory: {},
    claims: [],
    playerStates: {
      [params.ownerId]: ownerPlayerState,
    },
    exploredChunks: [],
    waystones: [],
    spawnX: 0.5,
    spawnY,
    spawnZ: 2.5,
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };

  if (world.playerStates && world.playerStates[params.ownerId]) {
    saveLocalWorldPlayerState(params.ownerId, world.id, world.playerStates[params.ownerId]);
  }

  // Always save to local device first
  await saveWorldToLocalDevice(world);

  if (isCloudWritePaused()) {
    return world;
  }

  const serializedPayload = serializeWorldPayloadForCloud(world);
  const worldRef = doc(db, 'worlds', world.id);
  const path = `worlds/${world.id}`;
  try {
    const res = await runCloudWriteWithQuotaGuard(
      setDoc(worldRef, {
        id: world.id,
        ownerId: world.ownerId,
        ownerName: world.ownerName,
        name: world.name,
        seed: world.seed,
        mode: world.mode,
        accessMode: world.accessMode,
        inviteCode: world.inviteCode,
        invitedUids: world.invitedUids,
        worldJson: serializedPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    if (res.ok) {
      knownCloudWorldIds.add(world.id);
      lastCloudWorldSig.set(
        world.id,
        `${world.ownerName}|${world.name}|${world.mode}|${world.accessMode}|${world.inviteCode}|${world.invitedUids.join(',')}|${serializedPayload}`
      );
    }
    return world;
  } catch (error) {
    if (isFirestoreQuotaError(error) || isCloudWritePaused() || isOfflineOrUnavailableError(error)) {
      if (isFirestoreQuotaError(error)) pauseCloudWritesForQuota(true);
      return world;
    }
    try {
      handleFirestoreError(error, OperationType.CREATE, path);
    } catch {
      // Structured FirestoreErrorInfo logged; return locally saved world so portal entry succeeds
    }
    return world;
  }
}

export async function saveWorldToCloud(world: WorldData): Promise<void> {
  if (world.mapType === 'lobby' || world.id === '__ftb_lobby__') {
    return;
  }
  const cleanName = world.name.trim().slice(0, 48) || 'Industrial Frontier';
  const cleanOwnerName = world.ownerName.trim().slice(0, 64) || 'Builder';
  const safeMode: WorldMode = world.mode === 'peaceful' ? 'peaceful' : 'survival';
  const safeAccessMode: WorldAccessMode =
    world.accessMode === 'public' || world.accessMode === 'friends' ? world.accessMode : 'private';
  const rawInvite = (world.inviteCode || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12);
  const safeInviteCode = rawInvite.length >= 4 ? rawInvite : generateInviteCode();
  const safeInvitedUids = (world.invitedUids || [])
    .filter((u): u is string => typeof u === 'string' && u.length > 0)
    .slice(0, 40);
  const safeSeed = Math.min(2147483647, Math.max(1, Math.floor(Number(world.seed) || 1001)));

  // Save full untruncated world durably to local device (IndexedDB + localStorage) first
  await saveWorldToLocalDevice({
    ...world,
    ownerName: cleanOwnerName,
    name: cleanName,
    mode: safeMode,
    accessMode: safeAccessMode,
    inviteCode: safeInviteCode,
    invitedUids: safeInvitedUids,
    updatedAtMs: Date.now(),
  });

  if (isCloudWritePaused()) {
    return;
  }

  const currentUid = auth.currentUser?.uid;
  if (!currentUid || world.ownerId !== currentUid || !VALID_DOC_ID_REGEX.test(world.id)) {
    return;
  }

  const serialized = serializeWorldPayloadForCloud(world);

  const dedupSig = `${cleanOwnerName}|${cleanName}|${safeMode}|${safeAccessMode}|${safeInviteCode}|${safeInvitedUids.join(',')}|${serialized}`;
  if (lastCloudWorldSig.get(world.id) === dedupSig) {
    return;
  }

  const worldRef = doc(db, 'worlds', world.id);
  const path = `worlds/${world.id}`;

  const createWorldInFirestore = async (): Promise<void> => {
    const createRes = await runCloudWriteWithQuotaGuard(
      setDoc(worldRef, {
        id: world.id,
        ownerId: currentUid,
        ownerName: cleanOwnerName,
        name: cleanName,
        seed: safeSeed,
        mode: safeMode,
        accessMode: safeAccessMode,
        inviteCode: safeInviteCode,
        invitedUids: safeInvitedUids,
        worldJson: serialized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    if (createRes.ok) {
      knownCloudWorldIds.add(world.id);
      lastCloudWorldSig.set(world.id, dedupSig);
    }
  };

  if (!knownCloudWorldIds.has(world.id)) {
    try {
      const existingSnap = await getDoc(worldRef);
      if (!existingSnap.exists()) {
        await createWorldInFirestore();
        return;
      }
      const existingData = existingSnap.data();
      if (existingData?.ownerId && existingData.ownerId !== currentUid) {
        return;
      }
      knownCloudWorldIds.add(world.id);
    } catch (checkErr) {
      if (isFirestoreQuotaError(checkErr) || isCloudWritePaused() || isOfflineOrUnavailableError(checkErr)) {
        if (isFirestoreQuotaError(checkErr)) pauseCloudWritesForQuota(true);
        return;
      }
      const checkCode = (checkErr as { code?: string } | null)?.code;
      if (checkCode === 'permission-denied') {
        return;
      }
      try {
        handleFirestoreError(checkErr, OperationType.GET, path);
      } catch {
        return;
      }
    }
  }

  try {
    const res = await runCloudWriteWithQuotaGuard(
      updateDoc(worldRef, {
        ownerName: cleanOwnerName,
        name: cleanName,
        mode: safeMode,
        accessMode: safeAccessMode,
        inviteCode: safeInviteCode,
        invitedUids: safeInvitedUids,
        worldJson: serialized,
        updatedAt: serverTimestamp(),
      })
    );
    if (res.ok) {
      knownCloudWorldIds.add(world.id);
      lastCloudWorldSig.set(world.id, dedupSig);
    }
  } catch (error) {
    if (isFirestoreQuotaError(error) || isCloudWritePaused() || isOfflineOrUnavailableError(error)) {
      if (isFirestoreQuotaError(error)) pauseCloudWritesForQuota(true);
      return;
    }
    const errCode = (error as { code?: string } | null)?.code;
    if (errCode === 'not-found' || errCode === 'permission-denied') {
      try {
        const verifySnap = await getDoc(worldRef);
        if (!verifySnap.exists()) {
          knownCloudWorldIds.delete(world.id);
          await createWorldInFirestore();
          return;
        }
        if (verifySnap.data()?.ownerId && verifySnap.data()?.ownerId !== currentUid) {
          knownCloudWorldIds.delete(world.id);
          return;
        }
      } catch (createErr) {
        if (isFirestoreQuotaError(createErr) || isCloudWritePaused() || isOfflineOrUnavailableError(createErr)) {
          if (isFirestoreQuotaError(createErr)) pauseCloudWritesForQuota(true);
          return;
        }
        const verifyCode = (createErr as { code?: string } | null)?.code;
        if (verifyCode === 'permission-denied') {
          knownCloudWorldIds.delete(world.id);
          return;
        }
        try {
          handleFirestoreError(createErr, OperationType.CREATE, path);
        } catch {
          return;
        }
      }
    }
    try {
      handleFirestoreError(error, OperationType.UPDATE, path);
    } catch {
      return;
    }
  }
}

export async function deleteWorldFromCloud(worldId: string): Promise<void> {
  const wasKnownInCloud = knownCloudWorldIds.has(worldId);
  await deleteWorldFromLocalDevice(worldId);
  lastCloudWorldSig.delete(worldId);
  knownCloudWorldIds.delete(worldId);

  if (isCloudWritePaused()) {
    return;
  }

  const currentUid = auth.currentUser?.uid;
  if (!currentUid || !VALID_DOC_ID_REGEX.test(worldId)) {
    return;
  }

  const worldRef = doc(db, 'worlds', worldId);
  const path = `worlds/${worldId}`;

  if (!wasKnownInCloud) {
    try {
      const existingSnap = await getDoc(worldRef);
      if (!existingSnap.exists()) {
        return;
      }
      const existingData = existingSnap.data();
      if (existingData?.ownerId && existingData.ownerId !== currentUid) {
        return;
      }
    } catch (checkErr) {
      if (
        isFirestoreQuotaError(checkErr) ||
        isCloudWritePaused() ||
        isOfflineOrUnavailableError(checkErr)
      ) {
        if (isFirestoreQuotaError(checkErr)) pauseCloudWritesForQuota(true);
        return;
      }
      const checkCode = (checkErr as { code?: string } | null)?.code;
      if (checkCode === 'permission-denied' || checkCode === 'not-found') {
        return;
      }
      try {
        handleFirestoreError(checkErr, OperationType.GET, path);
      } catch {
        return;
      }
    }
  }

  try {
    await runCloudWriteWithQuotaGuard(deleteDoc(worldRef));
  } catch (error) {
    if (isFirestoreQuotaError(error) || isCloudWritePaused() || isOfflineOrUnavailableError(error)) {
      if (isFirestoreQuotaError(error)) pauseCloudWritesForQuota(true);
      return;
    }
    const errCode = (error as { code?: string } | null)?.code;
    if (errCode === 'not-found' || errCode === 'permission-denied') {
      try {
        const verifySnap = await getDoc(worldRef);
        if (!verifySnap.exists()) {
          return;
        }
        if (verifySnap.data()?.ownerId && verifySnap.data()?.ownerId !== currentUid) {
          return;
        }
      } catch (verifyErr) {
        const verifyCode = (verifyErr as { code?: string } | null)?.code;
        if (
          verifyCode === 'permission-denied' ||
          verifyCode === 'not-found' ||
          isFirestoreQuotaError(verifyErr) ||
          isCloudWritePaused() ||
          isOfflineOrUnavailableError(verifyErr)
        ) {
          if (isFirestoreQuotaError(verifyErr)) pauseCloudWritesForQuota(true);
          return;
        }
      }
    }
    try {
      handleFirestoreError(error, OperationType.DELETE, path);
    } catch {
      return;
    }
  }
}
