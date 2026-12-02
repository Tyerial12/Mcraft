import { CLAIM_SIZE, findClaimAt, validateNewClaim12x12 } from './claims.ts';
import {
  getSettlementNear,
  getSettlementsInRange,
  isVoidMapType,
  type WorldSettlement,
} from './terrain.ts';
import type { LandClaim12x12, WorldMapType, WorldVoxelDelta } from '../types/game.ts';

export const TORCH_SAFE_RADIUS = 8;

export type TownSafeZone = WorldSettlement;

export interface TorchCoord {
  x: number;
  y: number;
  z: number;
}

export type ZoneSafetyStatus =
  | 'town'
  | 'claimed'
  | 'torch_lit'
  | 'daylight'
  | 'dark_danger';

export interface SpawnSafetyEvaluation {
  canSpawn: boolean;
  status: ZoneSafetyStatus;
  town: TownSafeZone | null;
  claim: LandClaim12x12 | null;
}

/**
 * Returns the Main Spawn Town Sanctuary plus all procedural far-apart Minecraft-style Villages
 * within `range` blocks of `(centerX, centerZ)` in the endless world.
 * Skyblock worlds have no surface towns or villages.
 */
export function getWorldTowns(
  seed: number,
  centerX = 0,
  centerZ = 0,
  range = 360,
  mapType: WorldMapType = 'standard'
): TownSafeZone[] {
  if (isVoidMapType(mapType)) return [];
  return getSettlementsInRange(seed, centerX, centerZ, range);
}

/**
 * O(1) lookup for whether world coordinate (x, z) lies inside Spawn Town or any far-apart Village.
 */
export function findTownAtCoord(
  seed: number,
  x: number,
  z: number,
  mapType: WorldMapType = 'standard'
): TownSafeZone | null {
  if (isVoidMapType(mapType)) return null;
  return getSettlementNear(seed, x, z, 0);
}

export function findTownAt(
  towns: TownSafeZone[],
  x: number,
  z: number
): TownSafeZone | null {
  for (let i = 0; i < towns.length; i++) {
    const t = towns[i];
    const dx = x - t.centerX;
    const dz = z - t.centerZ;
    if (dx * dx + dz * dz <= t.radius * t.radius) {
      return t;
    }
  }
  return null;
}

/**
 * Exact rectangle-vs-circle overlap test between a land claim [minX, minX+sizeX] x [minZ, minZ+sizeZ]
 * and any Town or Village Safe Zone.
 */
export function doesClaimOverlapTown(
  towns: TownSafeZone[],
  minX: number,
  minZ: number,
  sizeX: number = CLAIM_SIZE,
  sizeZ: number = sizeX
): TownSafeZone | null {
  const maxX = minX + sizeX;
  const maxZ = minZ + sizeZ;
  for (let i = 0; i < towns.length; i++) {
    const t = towns[i];
    const closestX = Math.max(minX, Math.min(t.centerX, maxX));
    const closestZ = Math.max(minZ, Math.min(t.centerZ, maxZ));
    const dx = t.centerX - closestX;
    const dz = t.centerZ - closestZ;
    const r = t.radius + 1;
    if (dx * dx + dz * dz <= r * r) {
      return t;
    }
  }
  return null;
}

/**
 * Open Spawn Town Plaza coordinate facing North toward the Frontier Trade Shop & Supply Shop.
 */
export const STARTER_TOWN_SPAWN = { x: 0.5, z: 2.5 } as const;

/**
 * Enforces structure protection inside the Main Spawn Town, Peaceful Villages, and Hard Raid Stronghold Villages.
 */
export function getTownProtectionError(
  seed: number,
  x: number,
  z: number,
  actionLabel: string,
  mapType: WorldMapType = 'standard'
): string | null {
  if (isVoidMapType(mapType)) return null;
  const town = getSettlementNear(seed, x + 0.5, z + 0.5, 0);
  if (!town) return null;
  if (town.isHardVillage) {
    return `Hard Raid Village (${town.name}): Fortified stronghold — you cannot ${actionLabel} here. Defeat the defenders & loot the Raid Vault!`;
  }
  return `Safe Zone (${town.name}): Protected Non-PvP sanctuary — you cannot ${actionLabel} inside town borders.`;
}

export function validateNewClaimOutsideSafeZones(
  existingClaims: LandClaim12x12[],
  ownerId: string,
  minX: number,
  minZ: number,
  seed: number,
  sizeX: number = 24,
  sizeZ: number = 12,
  mapType: WorldMapType = 'standard'
): string | null {
  const baseErr = validateNewClaim12x12(existingClaims, ownerId, minX, minZ, sizeX, sizeZ);
  if (baseErr) return baseErr;
  if (isVoidMapType(mapType)) return null;

  const nearbyTowns = getWorldTowns(seed, minX + sizeX * 0.5, minZ + sizeZ * 0.5, 280, mapType);
  const overlap = doesClaimOverlapTown(nearbyTowns, minX, minZ, sizeX, sizeZ);
  if (overlap) {
    return `Cannot place a Land Claim overlapping ${overlap.name}. Move outside its perimeter.`;
  }
  // Prevent another player from placing a Land Claim over someone else's protected worker dirt crops
  return null;
}

export function extractTorchPositions(
  deltas: Record<string, WorldVoxelDelta>
): TorchCoord[] {
  const list: TorchCoord[] = [];
  for (const key in deltas) {
    const d = deltas[key];
    if (!d) continue;
    if (
      d.kind === 'torch' ||
      (d.workerPlanted &&
        (d.kind === 'farmland' ||
          d.kind === 'wheat_crop' ||
          d.kind === 'carrot_crop' ||
          d.kind === 'potato_crop'))
    ) {
      list.push({ x: d.x, y: d.y, z: d.z });
    }
  }
  return list;
}

export function isProtectedByTorch(
  torches: TorchCoord[],
  x: number,
  z: number,
  y?: number
): boolean {
  const rSq = TORCH_SAFE_RADIUS * TORCH_SAFE_RADIUS;
  for (let i = 0; i < torches.length; i++) {
    const t = torches[i];
    const dx = x - (t.x + 0.5);
    const dz = z - (t.z + 0.5);
    const dy = typeof y === 'number' ? y - (t.y + 0.5) : 0;
    if (dx * dx + dy * dy + dz * dz <= rSq) {
      return true;
    }
  }
  return false;
}

export function evaluateSpawnSafety(params: {
  x: number;
  y: number;
  z: number;
  surfaceY: number;
  hasSolidRoof: boolean;
  isNight: boolean;
  towns: TownSafeZone[];
  claims: LandClaim12x12[];
  torches: TorchCoord[];
  mapType?: WorldMapType;
}): SpawnSafetyEvaluation {
  if (params.mapType === 'lobby') {
    return { canSpawn: false, status: 'town', town: null, claim: null };
  }
  const isVoidIsland = params.mapType === 'skyblock' || params.mapType === 'oneblock';
  const town = isVoidIsland ? null : findTownAt(params.towns, params.x, params.z);
  if (town && !town.isHardVillage) {
    return { canSpawn: false, status: 'town', town, claim: null };
  }

  // Any area lit by a Torch is strictly safe from mob spawns
  if (isProtectedByTorch(params.torches, params.x, params.z, params.y)) {
    return { canSpawn: false, status: 'torch_lit', town: null, claim: null };
  }

  const claim = findClaimAt(params.claims, params.x, params.z);
  // On standard maps, claims block surface spawns; on Skyblock/OneBlock, mobs can spawn in dark unlit areas at night unless lit with torches!
  if (claim && !isVoidIsland) {
    return { canSpawn: false, status: 'claimed', town: null, claim };
  }

  // Hostile mobs ONLY spawn in dark unlit areas (at night or under a solid cave roof away from light)
  if (params.isNight || params.hasSolidRoof) {
    return { canSpawn: true, status: 'dark_danger', town, claim };
  }
  return { canSpawn: false, status: 'daylight', town: null, claim };
}
