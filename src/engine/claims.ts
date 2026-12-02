import type {
  ClaimPermissionKey,
  FtbClaimedChunk,
  LandClaim12x12,
  PersonalSpawnPoint,
  TrustedFriend,
  TrustedFriendPermissions,
  WorldVoxelDelta,
} from '../types/game.ts';

export const CLAIM_SIZE = 12; // 1 FTB world chunk is 12×12 blocks (matching CHUNK_SIZE)
export const CLAIM_TWO_CHUNK_SPAN = 24;
export const MAX_CLAIMS_PER_WORLD = 32;
export const MAX_CLAIMS_PER_PLAYER = 1; // 1 FTB Team per player (holding up to 25 claimed chunks)
export const MAX_TRUSTED_FRIENDS = 20;
export const DEFAULT_MAX_FTB_CLAIM_CHUNKS = 25;
export const DEFAULT_MAX_FTB_FORCE_LOADED_CHUNKS = 8;

export const FTB_TEAM_COLORS = [
  '#38bdf8', // FTB Sky Cyan
  '#10b981', // Emerald Green
  '#f59e0b', // Thermal Amber
  '#a855f7', // Draconic Purple
  '#f43f5e', // Redstone Crimson
  '#3b82f6', // Lapis Blue
  '#ec4899', // Ender Magenta
  '#84cc16', // Slime Lime
] as const;

export const ALLOWED_CLAIM_SPANS = [12, 24, 36, 48] as const;

export const DEFAULT_TRUSTED_PERMISSIONS: TrustedFriendPermissions = {
  build: true,
  breakBlocks: true,
  toggleMachines: true,
  openChests: true,
  useLevers: true,
  workerStorage: true,
};

export const CLAIM_PERMISSION_LABELS: Record<ClaimPermissionKey, string> = {
  build: 'Place Blocks (FTB Block Edit)',
  breakBlocks: 'Mine & Break Blocks',
  toggleMachines: 'Interact Machines & Miners',
  openChests: 'Open Chests & Storage',
  useLevers: 'Use Doors, Switches & Redstone',
  workerStorage: 'Guards Deposit in Machines',
};

export interface PlayerIdentity {
  uid: string;
  displayName?: string;
}

export function worldToFtbChunk(x: number, z: number): { cx: number; cz: number } {
  return {
    cx: Math.floor(Math.floor(x) / CLAIM_SIZE),
    cz: Math.floor(Math.floor(z) / CLAIM_SIZE),
  };
}

export function ftbChunkToWorldOrigin(cx: number, cz: number): { minX: number; minZ: number } {
  return {
    minX: cx * CLAIM_SIZE,
    minZ: cz * CLAIM_SIZE,
  };
}

/**
 * Returns the explicit list of FTB Claimed Chunks for a team claim,
 * or derives chunk cells from the claim's bounding rectangle if legacy/Skyblock.
 */
export function getClaimedChunksForClaim(claim: LandClaim12x12): FtbClaimedChunk[] {
  if (Array.isArray(claim.claimedChunks) && claim.claimedChunks.length > 0) {
    return claim.claimedChunks;
  }
  const rawX = Number(claim.sizeX) || CLAIM_SIZE;
  const rawZ = Number(claim.sizeZ) || CLAIM_SIZE;
  const startCx = Math.floor(claim.minX / CLAIM_SIZE);
  const startCz = Math.floor(claim.minZ / CLAIM_SIZE);
  const countX = Math.max(1, Math.round(rawX / CLAIM_SIZE));
  const countZ = Math.max(1, Math.round(rawZ / CLAIM_SIZE));
  const chunks: FtbClaimedChunk[] = [];
  for (let dz = 0; dz < countZ; dz++) {
    for (let dx = 0; dx < countX; dx++) {
      chunks.push({
        cx: startCx + dx,
        cz: startCz + dz,
        forceLoaded: dx === 0 && dz === 0,
      });
    }
  }
  return chunks;
}

export function computeBoundingBoxFromChunks(chunks: FtbClaimedChunk[]): {
  minX: number;
  minZ: number;
  sizeX: number;
  sizeZ: number;
} {
  if (chunks.length === 0) {
    return { minX: 0, minZ: 0, sizeX: CLAIM_SIZE, sizeZ: CLAIM_SIZE };
  }
  let minCx = chunks[0].cx;
  let maxCx = chunks[0].cx;
  let minCz = chunks[0].cz;
  let maxCz = chunks[0].cz;
  for (const c of chunks) {
    if (c.cx < minCx) minCx = c.cx;
    if (c.cx > maxCx) maxCx = c.cx;
    if (c.cz < minCz) minCz = c.cz;
    if (c.cz > maxCz) maxCz = c.cz;
  }
  return {
    minX: minCx * CLAIM_SIZE,
    minZ: minCz * CLAIM_SIZE,
    sizeX: (maxCx - minCx + 1) * CLAIM_SIZE,
    sizeZ: (maxCz - minCz + 1) * CLAIM_SIZE,
  };
}

/**
 * Normalizes an FTB Team Claim's dimensions and chunk count.
 */
export function getClaimDimensions(claim: {
  sizeX?: number;
  sizeZ?: number;
  claimedChunks?: FtbClaimedChunk[];
}): {
  sizeX: number;
  sizeZ: number;
  chunkCount: number;
  forceLoadedCount: number;
} {
  if (Array.isArray(claim.claimedChunks) && claim.claimedChunks.length > 0) {
    const box = computeBoundingBoxFromChunks(claim.claimedChunks);
    const forceLoadedCount = claim.claimedChunks.filter((c) => Boolean(c.forceLoaded)).length;
    return {
      sizeX: box.sizeX,
      sizeZ: box.sizeZ,
      chunkCount: claim.claimedChunks.length,
      forceLoadedCount,
    };
  }
  const rawX = Number(claim.sizeX);
  const rawZ = Number(claim.sizeZ);
  const validSpan = (n: number): number =>
    Number.isFinite(n) && n >= CLAIM_SIZE ? Math.round(n / CLAIM_SIZE) * CLAIM_SIZE : CLAIM_SIZE;

  let sizeX = validSpan(rawX);
  let sizeZ = validSpan(rawZ);

  if (!Number.isFinite(rawX) && !Number.isFinite(rawZ)) {
    sizeX = CLAIM_SIZE;
    sizeZ = CLAIM_SIZE;
  } else if (Number.isFinite(rawX) && !Number.isFinite(rawZ)) {
    sizeZ = sizeX;
  }

  const chunkCount = Math.max(1, Math.round((sizeX * sizeZ) / (CLAIM_SIZE * CLAIM_SIZE)));
  return { sizeX, sizeZ, chunkCount, forceLoadedCount: 1 };
}

/**
 * Compute canonical chunk-aligned origin (minX, minZ) for FTB Chunks.
 */
export function computeClaimOrigin12x12(
  centerX: number,
  centerZ: number,
  sizeX: number = CLAIM_SIZE,
  sizeZ: number = CLAIM_SIZE
): { minX: number; minZ: number; sizeX: number; sizeZ: number } {
  const { sizeX: normX, sizeZ: normZ } = getClaimDimensions({ sizeX, sizeZ });
  const { cx, cz } = worldToFtbChunk(centerX, centerZ);
  const chunksX = Math.max(1, Math.round(normX / CLAIM_SIZE));
  const chunksZ = Math.max(1, Math.round(normZ / CLAIM_SIZE));
  const startCx = cx - Math.floor((chunksX - 1) / 2);
  const startCz = cz - Math.floor((chunksZ - 1) / 2);
  return {
    minX: startCx * CLAIM_SIZE,
    minZ: startCz * CLAIM_SIZE,
    sizeX: chunksX * CLAIM_SIZE,
    sizeZ: chunksZ * CLAIM_SIZE,
  };
}

export function isInsideClaim12x12(claim: LandClaim12x12, x: number, z: number): boolean {
  const bx = Math.floor(x);
  const bz = Math.floor(z);
  if (Array.isArray(claim.claimedChunks) && claim.claimedChunks.length > 0) {
    const { cx, cz } = worldToFtbChunk(bx, bz);
    for (let i = 0; i < claim.claimedChunks.length; i++) {
      const cell = claim.claimedChunks[i];
      if (cell.cx === cx && cell.cz === cz) return true;
    }
    return false;
  }
  const { sizeX, sizeZ } = getClaimDimensions(claim);
  return (
    bx >= claim.minX &&
    bx < claim.minX + sizeX &&
    bz >= claim.minZ &&
    bz < claim.minZ + sizeZ
  );
}

export function findClaimAtChunk(
  claims: LandClaim12x12[],
  cx: number,
  cz: number
): { claim: LandClaim12x12; chunk: FtbClaimedChunk } | null {
  for (const claim of claims) {
    const chunks = getClaimedChunksForClaim(claim);
    const match = chunks.find((c) => c.cx === cx && c.cz === cz);
    if (match) {
      return { claim, chunk: match };
    }
  }
  return null;
}

export function isChunkForceLoadedAt(
  claims: LandClaim12x12[],
  x: number,
  z: number
): boolean {
  const { cx, cz } = worldToFtbChunk(x, z);
  const found = findClaimAtChunk(claims, cx, cz);
  return Boolean(found?.chunk.forceLoaded);
}

export const FTB_MAX_CLAIMED_CHUNKS = DEFAULT_MAX_FTB_CLAIM_CHUNKS;
export const FTB_MAX_FORCE_LOADED_CHUNKS = DEFAULT_MAX_FTB_FORCE_LOADED_CHUNKS;

export function getPlayerFtbChunkStats(
  claims: LandClaim12x12[],
  ownerId: string
): {
  claimedCount: number;
  forceLoadedCount: number;
  maxClaimed: number;
  maxForceLoaded: number;
} {
  const mine = claims.find((c) => c.ownerId === ownerId);
  if (!mine) {
    return {
      claimedCount: 0,
      forceLoadedCount: 0,
      maxClaimed: FTB_MAX_CLAIMED_CHUNKS,
      maxForceLoaded: FTB_MAX_FORCE_LOADED_CHUNKS,
    };
  }
  const chunks = getClaimedChunksForClaim(mine);
  return {
    claimedCount: chunks.length,
    forceLoadedCount: chunks.filter((c) => Boolean(c.forceLoaded)).length,
    maxClaimed: mine.maxClaimChunks || FTB_MAX_CLAIMED_CHUNKS,
    maxForceLoaded: mine.maxForceLoadedChunks || FTB_MAX_FORCE_LOADED_CHUNKS,
  };
}

export function toggleFtbChunkClaim(
  claims: LandClaim12x12[],
  cx: number,
  cz: number,
  ownerId: string,
  ownerName: string,
  teamColor: string = '#10b981'
):
  | { ok: true; claims: LandClaim12x12[]; action: 'claimed' | 'unclaimed'; updatedClaim: LandClaim12x12 | null }
  | { ok: false; error: string } {
  const existingAtChunk = findClaimAtChunk(claims, cx, cz);
  if (existingAtChunk && existingAtChunk.claim.ownerId !== ownerId) {
    return {
      ok: false,
      error: `Chunk (${cx}, ${cz}) is already claimed by ${existingAtChunk.claim.ownerName}.`,
    };
  }

  const myClaim = claims.find((c) => c.ownerId === ownerId);
  if (!myClaim) {
    if (claims.length >= MAX_CLAIMS_PER_WORLD) {
      return { ok: false, error: `World team claim limit reached (${MAX_CLAIMS_PER_WORLD} max).` };
    }
    const initialChunks: FtbClaimedChunk[] = [
      { cx, cz, forceLoaded: false, claimedAtMs: Date.now() },
    ];
    const box = computeBoundingBoxFromChunks(initialChunks);
    const newClaim: LandClaim12x12 = {
      id: `ftb_team_${ownerId.slice(0, 10)}_${Date.now().toString(36)}`,
      ownerId,
      ownerName,
      label: `${ownerName}'s FTB Team`,
      minX: box.minX,
      minZ: box.minZ,
      sizeX: box.sizeX,
      sizeZ: box.sizeZ,
      beaconX: box.minX + Math.floor(CLAIM_SIZE / 2),
      beaconY: 4,
      beaconZ: box.minZ + Math.floor(CLAIM_SIZE / 2),
      teamColor,
      claimedChunks: initialChunks,
      maxClaimChunks: FTB_MAX_CLAIMED_CHUNKS,
      maxForceLoadedChunks: FTB_MAX_FORCE_LOADED_CHUNKS,
      explosionProtection: true,
      fakePlayersAllowed: true,
      trustedFriends: [],
      createdAtMs: Date.now(),
    };
    return { ok: true, claims: [...claims, newClaim], action: 'claimed', updatedClaim: newClaim };
  }

  const currentChunks = getClaimedChunksForClaim(myClaim);
  const idx = currentChunks.findIndex((c) => c.cx === cx && c.cz === cz);

  if (idx >= 0) {
    // Unclaim chunk
    const nextChunks = currentChunks.filter((_, i) => i !== idx);
    if (nextChunks.length === 0) {
      return {
        ok: true,
        claims: claims.filter((c) => c.id !== myClaim.id),
        action: 'unclaimed',
        updatedClaim: null,
      };
    }
    const box = computeBoundingBoxFromChunks(nextChunks);
    const updated: LandClaim12x12 = {
      ...myClaim,
      minX: box.minX,
      minZ: box.minZ,
      sizeX: box.sizeX,
      sizeZ: box.sizeZ,
      claimedChunks: nextChunks,
    };
    return {
      ok: true,
      claims: claims.map((c) => (c.id === myClaim.id ? updated : c)),
      action: 'unclaimed',
      updatedClaim: updated,
    };
  }

  const maxAllowed = myClaim.maxClaimChunks || FTB_MAX_CLAIMED_CHUNKS;
  if (currentChunks.length >= maxAllowed) {
    return {
      ok: false,
      error: `FTB Chunks limit reached (${maxAllowed}/${maxAllowed}). Unclaim a chunk first.`,
    };
  }

  const nextChunks: FtbClaimedChunk[] = [
    ...currentChunks,
    { cx, cz, forceLoaded: false, claimedAtMs: Date.now() },
  ];
  const box = computeBoundingBoxFromChunks(nextChunks);
  const updated: LandClaim12x12 = {
    ...myClaim,
    minX: box.minX,
    minZ: box.minZ,
    sizeX: box.sizeX,
    sizeZ: box.sizeZ,
    teamColor: teamColor || myClaim.teamColor,
    claimedChunks: nextChunks,
  };
  return {
    ok: true,
    claims: claims.map((c) => (c.id === myClaim.id ? updated : c)),
    action: 'claimed',
    updatedClaim: updated,
  };
}

export function toggleFtbChunkForceLoad(
  claims: LandClaim12x12[],
  cx: number,
  cz: number,
  ownerId: string
):
  | { ok: true; claims: LandClaim12x12[]; action: 'force_loaded' | 'unloaded'; updatedClaim: LandClaim12x12 }
  | { ok: false; error: string } {
  const myClaim = claims.find((c) => c.ownerId === ownerId);
  if (!myClaim) {
    return { ok: false, error: 'Claim this chunk first before Force-Loading it.' };
  }
  const currentChunks = getClaimedChunksForClaim(myClaim);
  const idx = currentChunks.findIndex((c) => c.cx === cx && c.cz === cz);
  if (idx < 0) {
    return { ok: false, error: 'You must claim this chunk first before Force-Loading it.' };
  }
  const target = currentChunks[idx];
  const currentlyLoaded = Boolean(target.forceLoaded);
  if (!currentlyLoaded) {
    const loadedCount = currentChunks.filter((c) => Boolean(c.forceLoaded)).length;
    const maxLoaded = myClaim.maxForceLoadedChunks || FTB_MAX_FORCE_LOADED_CHUNKS;
    if (loadedCount >= maxLoaded) {
      return {
        ok: false,
        error: `Force-Loaded chunk limit reached (${maxLoaded}/${maxLoaded}). Unload another chunk first.`,
      };
    }
  }
  const nextChunks = currentChunks.map((c, i) =>
    i === idx ? { ...c, forceLoaded: !currentlyLoaded } : c
  );
  const updated: LandClaim12x12 = {
    ...myClaim,
    claimedChunks: nextChunks,
  };
  return {
    ok: true,
    claims: claims.map((c) => (c.id === myClaim.id ? updated : c)),
    action: currentlyLoaded ? 'unloaded' : 'force_loaded',
    updatedClaim: updated,
  };
}

export function isExplosionProtectedAt(
  claims: LandClaim12x12[],
  x: number,
  z: number
): boolean {
  const claim = findClaimAt(claims, x, z);
  if (!claim) return false;
  return claim.explosionProtection !== false;
}

export function isInsideAnyClaim(claims: LandClaim12x12[], x: number, z: number): boolean {
  return findClaimAt(claims, x, z) !== null;
}

export function claimsOverlap12x12(
  a: { minX: number; minZ: number; sizeX?: number; sizeZ?: number; claimedChunks?: FtbClaimedChunk[] },
  b: { minX: number; minZ: number; sizeX?: number; sizeZ?: number; claimedChunks?: FtbClaimedChunk[] }
): boolean {
  if (Array.isArray(a.claimedChunks) && a.claimedChunks.length > 0 && Array.isArray(b.claimedChunks) && b.claimedChunks.length > 0) {
    return a.claimedChunks.some((ca) => b.claimedChunks!.some((cb) => ca.cx === cb.cx && ca.cz === cb.cz));
  }
  const dimA = getClaimDimensions(a);
  const dimB = getClaimDimensions(b);
  const aMaxX = a.minX + dimA.sizeX - 1;
  const aMaxZ = a.minZ + dimA.sizeZ - 1;
  const bMaxX = b.minX + dimB.sizeX - 1;
  const bMaxZ = b.minZ + dimB.sizeZ - 1;
  return a.minX <= bMaxX && aMaxX >= b.minX && a.minZ <= bMaxZ && aMaxZ >= b.minZ;
}

export function findClaimAt(
  claims: LandClaim12x12[],
  x: number,
  z: number
): LandClaim12x12 | null {
  for (const claim of claims) {
    if (isInsideClaim12x12(claim, x, z)) {
      return claim;
    }
  }
  return null;
}

export function isClaimOwner(claim: LandClaim12x12, identity: PlayerIdentity): boolean {
  if (!identity.uid) return false;
  return claim.ownerId === identity.uid;
}

export function sanitizeTrustedFriendPermissions(raw: unknown): TrustedFriendPermissions {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_TRUSTED_PERMISSIONS };
  }
  const p = raw as Partial<TrustedFriendPermissions>;
  const buildPerm = typeof p.build === 'boolean' ? p.build : true;
  const toggleMachinesPerm = typeof p.toggleMachines === 'boolean' ? p.toggleMachines : true;
  const openChestsPerm = typeof p.openChests === 'boolean' ? p.openChests : true;
  return {
    build: buildPerm,
    breakBlocks: typeof p.breakBlocks === 'boolean' ? p.breakBlocks : buildPerm,
    toggleMachines: toggleMachinesPerm,
    openChests: openChestsPerm,
    useLevers: typeof p.useLevers === 'boolean' ? p.useLevers : true,
    workerStorage:
      typeof p.workerStorage === 'boolean'
        ? p.workerStorage
        : toggleMachinesPerm && openChestsPerm,
  };
}

export function getTrustedFriendPermissions(
  friend?: TrustedFriend | null
): TrustedFriendPermissions {
  if (!friend || !friend.permissions) {
    return { ...DEFAULT_TRUSTED_PERMISSIONS };
  }
  return sanitizeTrustedFriendPermissions(friend.permissions);
}

export function getTrustedFriendEntry(
  claim: LandClaim12x12,
  identity: PlayerIdentity
): TrustedFriend | null {
  const cleanName = identity.displayName?.trim().toLowerCase() || '';
  for (const friend of claim.trustedFriends) {
    if (identity.uid && friend.uid && friend.uid === identity.uid) return friend;
    if (cleanName && friend.displayName.trim().toLowerCase() === cleanName) return friend;
  }
  return null;
}

export function isTrustedFriendOnClaim(
  claim: LandClaim12x12,
  identity: PlayerIdentity
): boolean {
  if (isClaimOwner(claim, identity)) return true;
  return getTrustedFriendEntry(claim, identity) !== null;
}

export function hasClaimPermission(
  claim: LandClaim12x12,
  identity: PlayerIdentity,
  permission?: ClaimPermissionKey
): boolean {
  if (isClaimOwner(claim, identity)) return true;
  const friend = getTrustedFriendEntry(claim, identity);
  if (!friend) return false;
  if (!permission) return true;
  const perms = getTrustedFriendPermissions(friend);
  return Boolean(perms[permission]);
}

export function canAccessPosition(
  claims: LandClaim12x12[],
  x: number,
  z: number,
  identity: PlayerIdentity,
  permission?: ClaimPermissionKey
): boolean {
  const claim = findClaimAt(claims, x, z);
  if (!claim) return true;
  return hasClaimPermission(claim, identity, permission);
}

export function getClaimAccessError(
  claims: LandClaim12x12[],
  x: number,
  z: number,
  identity: PlayerIdentity,
  actionLabel = 'access this area',
  permission?: ClaimPermissionKey
): string | null {
  const claim = findClaimAt(claims, x, z);
  if (!claim) return null;
  if (isClaimOwner(claim, identity)) return null;

  const { sizeX, sizeZ } = getClaimDimensions(claim);
  const friend = getTrustedFriendEntry(claim, identity);
  if (!friend) {
    return `Protected Build Zone ("${claim.label}", ${sizeX}×${sizeZ}) owned by ${claim.ownerName}. Only the owner or Trusted Friends can ${actionLabel}.`;
  }

  if (permission) {
    const perms = getTrustedFriendPermissions(friend);
    if (!perms[permission]) {
      return `Permission locked in "${claim.label}": ${claim.ownerName} has not enabled "${CLAIM_PERMISSION_LABELS[permission]}" for you.`;
    }
  }
  return null;
}

export function isCropOrFarmlandKind(kind: string | undefined): boolean {
  return (
    kind === 'farmland' ||
    kind === 'wheat_crop' ||
    kind === 'carrot_crop' ||
    kind === 'potato_crop'
  );
}

/**
 * Enforces strict placer ownership on any player-placed block or worker-planted crop.
 * - Natural terrain blocks (no ownerId) follow normal Build Zone / Town rules.
 * - Worker-planted crops & farmland outside claimed zones are strictly owned by the player who bought the worker.
 * - Player-placed blocks can ONLY be broken by the player who placed them, OR by a Trusted Zone friend
 *   who has 'breakBlocks' permission inside the Build Zone containing that block.
 */
export function getBlockOwnershipError(
  delta: WorldVoxelDelta | undefined,
  claims: LandClaim12x12[],
  identity: PlayerIdentity
): string | null {
  if (!delta || !delta.ownerId || delta.kind === 'air') return null;
  if (delta.ownerId === identity.uid) return null;

  const claim = findClaimAt(claims, delta.x, delta.z);
  if (claim && hasClaimPermission(claim, identity, 'breakBlocks')) {
    return null;
  }

  if (delta.workerPlanted) {
    return `Protected Crop Zone: Planted by ${delta.ownerName || 'another player'}'s worker. Only the crop owner can harvest or clear it.`;
  }

  return `Protected Block: Placed by ${delta.ownerName || 'another builder'}. Only the original placer (or a Trusted Friend with Mine & Break permission) can break it.`;
}

/**
 * Checks whether modifying/overwriting/flooding coordinate (x, y, z) would disturb
 * another player's outer worker-planted crop or its underlying farmland.
 * Crops planted inside claims (including Skyblock claims) do not have separate worker protection
 * and are governed strictly by the claim's permissions.
 */
export function getWorkerCropProtectionError(
  x: number,
  y: number,
  z: number,
  voxelDeltas: Record<string, WorldVoxelDelta>,
  identity: PlayerIdentity,
  claims?: LandClaim12x12[]
): string | null {
  const checkCoords: [number, number, number][] = [
    [x, y, z],
    [x, y + 1, z],
    [x, y - 1, z],
  ];
  for (const [cx, cy, cz] of checkCoords) {
    const d = voxelDeltas[`${cx},${cy},${cz}`];
    if (!d || d.kind === 'air' || !d.ownerId) continue;
    if (d.ownerId === identity.uid) continue;
    if (claims && findClaimAt(claims, cx, cz)) continue;
    if (d.workerPlanted) {
      return `Protected Crop Zone: Planted by ${d.ownerName || 'another player'}'s worker. Other players cannot destroy or overwrite these crops.`;
    }
  }
  return null;
}

/**
 * Enforces the agricultural zone rule: machines and power conduits CANNOT be placed
 * on or immediately adjacent to outer worker-planted crop zones.
 */
export function getCropZoneMachinePlacementError(
  x: number,
  y: number,
  z: number,
  voxelDeltas: Record<string, WorldVoxelDelta>
): string | null {
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      for (let dy = -1; dy <= 1; dy++) {
        const d = voxelDeltas[`${x + dx},${y + dy},${z + dz}`];
        if (!d || d.kind === 'air') continue;
        if (d.workerPlanted) {
          return 'Crop Zone Only: Machines and power conduits cannot be placed in outer crop zones — build machinery inside your claimed base.';
        }
      }
    }
  }
  return null;
}

export function resolveValidPersonalSpawn(
  spawn: PersonalSpawnPoint | null | undefined,
  claims: LandClaim12x12[],
  identity: PlayerIdentity
): PersonalSpawnPoint | null {
  if (!spawn) return null;
  if (!Number.isFinite(spawn.x) || !Number.isFinite(spawn.y) || !Number.isFinite(spawn.z)) {
    return null;
  }
  const claim =
    claims.find((c) => c.id === spawn.claimId && isInsideClaim12x12(c, spawn.x, spawn.z)) ||
    findClaimAt(claims, spawn.x, spawn.z);
  if (!claim) return null;
  if (!isTrustedFriendOnClaim(claim, identity)) return null;
  return {
    x: spawn.x,
    y: spawn.y,
    z: spawn.z,
    claimId: claim.id,
    claimLabel: claim.label,
  };
}

export function validateNewClaim12x12(
  existingClaims: LandClaim12x12[],
  ownerId: string,
  minX: number,
  minZ: number,
  sizeX: number = CLAIM_SIZE,
  sizeZ: number = CLAIM_SIZE
): string | null {
  if (existingClaims.length >= MAX_CLAIMS_PER_WORLD) {
    return `World Build Zone limit reached (${MAX_CLAIMS_PER_WORLD} zones max).`;
  }
  const ownedCount = existingClaims.filter((c) => c.ownerId === ownerId).length;
  if (ownedCount >= MAX_CLAIMS_PER_PLAYER) {
    return 'Each player can claim only 1 Protected Build Zone. Expand your existing zone or release it to relocate.';
  }
  const candidate = { minX, minZ, sizeX, sizeZ };
  for (const existing of existingClaims) {
    if (claimsOverlap12x12(candidate, existing)) {
      const dim = getClaimDimensions(existing);
      return `This ${sizeX}×${sizeZ} Build Zone overlaps "${existing.label}" (${dim.sizeX}×${dim.sizeZ}, owned by ${existing.ownerName}). Move further away.`;
    }
  }
  return null;
}

export function validateClaimExpansion(
  existingClaims: LandClaim12x12[],
  claimId: string,
  newMinX: number,
  newMinZ: number,
  newSizeX: number,
  newSizeZ: number
): string | null {
  const candidate = { minX: newMinX, minZ: newMinZ, sizeX: newSizeX, sizeZ: newSizeZ };
  for (const existing of existingClaims) {
    if (existing.id === claimId) continue;
    if (claimsOverlap12x12(candidate, existing)) {
      const dim = getClaimDimensions(existing);
      return `Expanding to ${newSizeX}×${newSizeZ} would overlap "${existing.label}" (${dim.sizeX}×${dim.sizeZ}, owned by ${existing.ownerName}).`;
    }
  }
  return null;
}

export function sanitizeTrustedFriends(raw: unknown): TrustedFriend[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: TrustedFriend[] = [];
  for (const entry of raw) {
    if (result.length >= MAX_TRUSTED_FRIENDS) break;
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Partial<TrustedFriend>;
    const displayName =
      typeof obj.displayName === 'string' ? obj.displayName.trim().slice(0, 32) : '';
    const uid = typeof obj.uid === 'string' ? obj.uid.trim().slice(0, 128) : '';
    if (!displayName && !uid) continue;
    const dedupeKey = uid || displayName.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    result.push({
      uid,
      displayName: displayName || uid.slice(0, 12),
      permissions: sanitizeTrustedFriendPermissions(obj.permissions),
    });
  }
  return result;
}

export function sanitizeClaims(raw: unknown): LandClaim12x12[] {
  if (!Array.isArray(raw)) return [];
  const valid: LandClaim12x12[] = [];
  const seenIds = new Set<string>();
  const ownerCounts = new Map<string, number>();
  for (const item of raw) {
    if (valid.length >= MAX_CLAIMS_PER_WORLD) break;
    if (!item || typeof item !== 'object') continue;
    const c = item as Partial<LandClaim12x12>;
    const id = typeof c.id === 'string' && c.id.trim().length > 0 ? c.id.trim().slice(0, 64) : '';
    const ownerId =
      typeof c.ownerId === 'string' && c.ownerId.trim().length > 0
        ? c.ownerId.trim().slice(0, 128)
        : '';
    if (!id || !ownerId || seenIds.has(id)) continue;
    const currentOwned = ownerCounts.get(ownerId) || 0;
    if (currentOwned >= MAX_CLAIMS_PER_PLAYER) continue;
    const minX = Math.floor(Number(c.minX));
    const minZ = Math.floor(Number(c.minZ));
    if (!Number.isFinite(minX) || !Number.isFinite(minZ)) continue;
    const rawChunks = Array.isArray(c.claimedChunks)
      ? c.claimedChunks
          .filter(
            (ch): ch is FtbClaimedChunk =>
              Boolean(ch) &&
              typeof ch === 'object' &&
              Number.isFinite(Number(ch.cx)) &&
              Number.isFinite(Number(ch.cz))
          )
          .slice(0, 64)
          .map((ch) => ({
            cx: Math.floor(Number(ch.cx)),
            cz: Math.floor(Number(ch.cz)),
            forceLoaded: Boolean(ch.forceLoaded),
            claimedAtMs: Number.isFinite(Number(ch.claimedAtMs)) ? Number(ch.claimedAtMs) : Date.now(),
          }))
      : undefined;
    const { sizeX, sizeZ } = getClaimDimensions({ ...c, claimedChunks: rawChunks });
    const box =
      rawChunks && rawChunks.length > 0
        ? computeBoundingBoxFromChunks(rawChunks)
        : { minX, minZ, sizeX, sizeZ };
    if (
      valid.some((existing) =>
        claimsOverlap12x12(
          { minX: box.minX, minZ: box.minZ, sizeX: box.sizeX, sizeZ: box.sizeZ, claimedChunks: rawChunks },
          existing
        )
      )
    ) {
      continue;
    }
    seenIds.add(id);
    ownerCounts.set(ownerId, currentOwned + 1);
    valid.push({
      id,
      ownerId,
      ownerName:
        typeof c.ownerName === 'string' && c.ownerName.trim()
          ? c.ownerName.trim().slice(0, 32)
          : 'Builder',
      label:
        typeof c.label === 'string' && c.label.trim()
          ? c.label.trim().slice(0, 36)
          : `FTB Team (${rawChunks ? rawChunks.length : Math.round((box.sizeX * box.sizeZ) / 144)} Chunks)`,
      minX: box.minX,
      minZ: box.minZ,
      sizeX: box.sizeX,
      sizeZ: box.sizeZ,
      beaconX: Number.isFinite(Number(c.beaconX))
        ? Math.floor(Number(c.beaconX))
        : box.minX + Math.floor(box.sizeX / 2),
      beaconY: Number.isFinite(Number(c.beaconY)) ? Math.floor(Number(c.beaconY)) : 3,
      beaconZ: Number.isFinite(Number(c.beaconZ))
        ? Math.floor(Number(c.beaconZ))
        : box.minZ + Math.floor(box.sizeZ / 2),
      teamColor:
        typeof c.teamColor === 'string' && c.teamColor.startsWith('#')
          ? c.teamColor.slice(0, 9)
          : FTB_TEAM_COLORS[valid.length % FTB_TEAM_COLORS.length],
      claimedChunks: rawChunks,
      maxClaimChunks: Number.isFinite(Number(c.maxClaimChunks))
        ? Math.max(1, Math.min(64, Math.floor(Number(c.maxClaimChunks))))
        : DEFAULT_MAX_FTB_CLAIM_CHUNKS,
      maxForceLoadedChunks: Number.isFinite(Number(c.maxForceLoadedChunks))
        ? Math.max(1, Math.min(25, Math.floor(Number(c.maxForceLoadedChunks))))
        : DEFAULT_MAX_FTB_FORCE_LOADED_CHUNKS,
      explosionProtection: typeof c.explosionProtection === 'boolean' ? c.explosionProtection : true,
      fakePlayersAllowed: typeof c.fakePlayersAllowed === 'boolean' ? c.fakePlayersAllowed : true,
      trustedFriends: sanitizeTrustedFriends(c.trustedFriends),
      createdAtMs: Number.isFinite(Number(c.createdAtMs)) ? Number(c.createdAtMs) : Date.now(),
    });
  }
  return valid;
}
