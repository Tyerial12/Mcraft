import type { CharacterProfile, WorldData, WorldPlayerState } from '../types/game';
import { CURRENT_WORLD_SCHEMA_VERSION } from '../data/ftbUltimateRedesignData';

const IDB_NAME = 'aethercraft_local_device_saves_v1';
const IDB_VERSION = 2;
const STORE_CHARACTERS = 'characters';
const STORE_WORLDS = 'worlds';
const STORE_WORLD_PLAYERS = 'world_players';
const STORE_META = 'meta';

export const LOCAL_CHAR_PREFIX = 'aethercraft_v2_char_';
export const LOCAL_WORLD_PREFIX = 'aethercraft_v2_world_';
export const LOCAL_WORLD_PLAYER_PREFIX = 'aethercraft_v2_wp_';

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openLocalSaveDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_CHARACTERS)) {
          db.createObjectStore(STORE_CHARACTERS, { keyPath: 'uid' });
        }
        if (!db.objectStoreNames.contains(STORE_WORLDS)) {
          const worldStore = db.createObjectStore(STORE_WORLDS, { keyPath: 'id' });
          worldStore.createIndex('ownerId', 'ownerId', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_WORLD_PLAYERS)) {
          db.createObjectStore(STORE_WORLD_PLAYERS, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

async function idbPut<T>(storeName: string, value: T): Promise<void> {
  const db = await openLocalSaveDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbGet<T>(storeName: string, key: string): Promise<T | null> {
  const db = await openLocalSaveDb();
  if (!db) return null;
  return new Promise<T | null>((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  const db = await openLocalSaveDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbGetAllWorldsByOwner(ownerId: string): Promise<WorldData[]> {
  const db = await openLocalSaveDb();
  if (!db) return [];
  return new Promise<WorldData[]>((resolve) => {
    try {
      const tx = db.transaction(STORE_WORLDS, 'readonly');
      const store = tx.objectStore(STORE_WORLDS);
      const index = store.index('ownerId');
      const req = index.getAll(ownerId);
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? (req.result as WorldData[]) : [];
        resolve(rows.filter((w) => w && typeof w.id === 'string' && w.ownerId === ownerId));
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function saveLocalMetaNumber(key: string, value: number): Promise<void> {
  await idbPut(STORE_META, { key, value });
}

export async function loadLocalMetaNumber(key: string): Promise<number> {
  const row = await idbGet<{ key: string; value: number }>(STORE_META, key);
  return row && typeof row.value === 'number' && Number.isFinite(row.value) ? row.value : 0;
}

export async function deleteLocalMeta(key: string): Promise<void> {
  await idbDelete(STORE_META, key);
}

export function readCharacterFromLocalStorage(uid: string): CharacterProfile | null {
  try {
    const raw = localStorage.getItem(`${LOCAL_CHAR_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CharacterProfile;
    if (parsed && parsed.uid === uid && parsed.appearance && parsed.inventory) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCharacterToLocalDeviceSync(char: CharacterProfile): void {
  const stamped: CharacterProfile = {
    ...char,
    updatedAtMs: char.updatedAtMs || Date.now(),
  };
  try {
    localStorage.setItem(`${LOCAL_CHAR_PREFIX}${stamped.uid}`, JSON.stringify(stamped));
  } catch {
    // Ignore localStorage quota overflow — IndexedDB stores full payload below
  }
  void idbPut(STORE_CHARACTERS, stamped);
}

export async function saveCharacterToLocalDevice(char: CharacterProfile): Promise<void> {
  const stamped: CharacterProfile = {
    ...char,
    updatedAtMs: char.updatedAtMs || Date.now(),
  };
  try {
    localStorage.setItem(`${LOCAL_CHAR_PREFIX}${stamped.uid}`, JSON.stringify(stamped));
  } catch {
    // Ignore localStorage quota overflow — IndexedDB handles large payloads
  }
  await idbPut(STORE_CHARACTERS, stamped);
}

export async function loadCharacterFromLocalDevice(uid: string): Promise<CharacterProfile | null> {
  const lsChar = readCharacterFromLocalStorage(uid);
  const idbChar = await idbGet<CharacterProfile>(STORE_CHARACTERS, uid);
  const validIdb =
    idbChar && idbChar.uid === uid && idbChar.appearance && idbChar.inventory ? idbChar : null;

  if (lsChar && validIdb) {
    return (validIdb.updatedAtMs || 0) >= (lsChar.updatedAtMs || 0) ? validIdb : lsChar;
  }
  return validIdb || lsChar;
}

export function readWorldFromLocalStorage(worldId: string): WorldData | null {
  try {
    const raw = localStorage.getItem(`${LOCAL_WORLD_PREFIX}${worldId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WorldData;
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof parsed.id === 'string' &&
      typeof parsed.ownerId === 'string'
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function listOwnedWorldsFromLocalStorage(ownerId: string): WorldData[] {
  const worlds: WorldData[] = [];
  const legacyKeysToPurge: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(LOCAL_WORLD_PREFIX)) continue;
      const worldId = key.slice(LOCAL_WORLD_PREFIX.length);
      const parsed = readWorldFromLocalStorage(worldId);
      if (!parsed) continue;
      if (parsed.schemaVersion !== CURRENT_WORLD_SCHEMA_VERSION) {
        legacyKeysToPurge.push(key);
        continue;
      }
      if (parsed.ownerId === ownerId) {
        worlds.push(parsed);
      }
    }
    for (const key of legacyKeysToPurge) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors
  }
  return worlds.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
}

export function saveWorldToLocalDeviceSync(world: WorldData): void {
  const stamped: WorldData = {
    ...world,
    updatedAtMs: world.updatedAtMs || Date.now(),
  };
  try {
    localStorage.setItem(`${LOCAL_WORLD_PREFIX}${stamped.id}`, JSON.stringify(stamped));
  } catch {
    // Ignore localStorage quota overflow — IndexedDB stores full world below
  }
  void idbPut(STORE_WORLDS, stamped);
}

export async function saveWorldToLocalDevice(world: WorldData): Promise<void> {
  const stamped: WorldData = {
    ...world,
    updatedAtMs: world.updatedAtMs || Date.now(),
  };
  try {
    localStorage.setItem(`${LOCAL_WORLD_PREFIX}${stamped.id}`, JSON.stringify(stamped));
  } catch {
    // Ignore localStorage quota overflow — IndexedDB handles large worlds
  }
  await idbPut(STORE_WORLDS, stamped);
}

export async function loadWorldFromLocalDevice(worldId: string): Promise<WorldData | null> {
  const lsWorld = readWorldFromLocalStorage(worldId);
  const idbWorld = await idbGet<WorldData>(STORE_WORLDS, worldId);
  if (lsWorld && idbWorld) {
    return (idbWorld.updatedAtMs || 0) >= (lsWorld.updatedAtMs || 0) ? idbWorld : lsWorld;
  }
  return idbWorld || lsWorld;
}

export async function listOwnedWorldsFromLocalDevice(ownerId: string): Promise<WorldData[]> {
  const merged = new Map<string, WorldData>();
  for (const w of listOwnedWorldsFromLocalStorage(ownerId)) {
    merged.set(w.id, w);
  }
  const idbWorlds = await idbGetAllWorldsByOwner(ownerId);
  for (const w of idbWorlds) {
    if (w.schemaVersion !== CURRENT_WORLD_SCHEMA_VERSION) {
      void deleteWorldFromLocalDevice(w.id);
      continue;
    }
    const prev = merged.get(w.id);
    if (!prev || (w.updatedAtMs || 0) >= (prev.updatedAtMs || 0)) {
      merged.set(w.id, w);
    }
  }
  return Array.from(merged.values()).sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
}

export async function deleteWorldFromLocalDevice(worldId: string): Promise<void> {
  try {
    localStorage.removeItem(`${LOCAL_WORLD_PREFIX}${worldId}`);
  } catch {
    // Ignore
  }
  await idbDelete(STORE_WORLDS, worldId);
}

export function saveWorldPlayerStateToLocalDevice(
  uid: string,
  worldId: string,
  state: WorldPlayerState
): void {
  const key = `${uid}_${worldId}`;
  try {
    localStorage.setItem(`${LOCAL_WORLD_PLAYER_PREFIX}${key}`, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
  void idbPut(STORE_WORLD_PLAYERS, { key, uid, worldId, state, updatedAtMs: Date.now() });
}

export function loadWorldPlayerStateFromLocalDevice(
  uid: string,
  worldId: string
): WorldPlayerState | null {
  try {
    const raw = localStorage.getItem(`${LOCAL_WORLD_PLAYER_PREFIX}${uid}_${worldId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WorldPlayerState;
    if (parsed && typeof parsed === 'object' && parsed.inventory && Array.isArray(parsed.hotbar)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export interface LocalDeviceBackupBundle {
  format: 'blockcraft-local-backup-v1';
  exportedAtMs: number;
  character: CharacterProfile | null;
  worlds: WorldData[];
}

export function downloadLocalDeviceBackupFile(
  character: CharacterProfile | null,
  worlds: WorldData[]
): void {
  const bundle: LocalDeviceBackupBundle = {
    format: 'blockcraft-local-backup-v1',
    exportedAtMs: Date.now(),
    character,
    worlds,
  };
  const json = JSON.stringify(bundle, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `blockcraft-backup-${dateStamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function parseLocalDeviceBackupFile(
  rawText: string,
  currentUid: string
): { character: CharacterProfile | null; worlds: WorldData[] } {
  const parsed = JSON.parse(rawText) as Partial<LocalDeviceBackupBundle>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup file format.');
  }

  let character: CharacterProfile | null = null;
  if (
    parsed.character &&
    typeof parsed.character === 'object' &&
    parsed.character.appearance &&
    parsed.character.inventory
  ) {
    character = {
      ...parsed.character,
      uid: currentUid,
      updatedAtMs: Date.now(),
    };
  }

  const rawWorlds = Array.isArray(parsed.worlds) ? parsed.worlds : [];
  const worlds: WorldData[] = rawWorlds
    .filter(
      (w): w is WorldData =>
        Boolean(w) &&
        typeof w === 'object' &&
        typeof w.id === 'string' &&
        typeof w.name === 'string' &&
        typeof w.seed === 'number'
    )
    .map((w) => ({
      ...w,
      ownerId: currentUid,
      updatedAtMs: Date.now(),
    }));

  if (!character && worlds.length === 0) {
    throw new Error('Backup file contains no valid character or world saves.');
  }

  return { character, worlds };
}
