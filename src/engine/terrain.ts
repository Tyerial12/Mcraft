import type {
  DimensionId,
  LandClaim12x12,
  PlacedMachine,
  RegularHostileMobKind,
  ResourceItemId,
  TerrainBlockKind,
  WorldData,
  WorldMapType,
} from '../types/game.ts';

// Endless horizontal world bounds (±10,000,000 blocks in X and Z) and full ±255 vertical dig/build range
export const WORLD_MIN_XZ = -10000000;
export const WORLD_MAX_XZ = 10000000;
export const WORLD_MIN_Y = -255;
export const WORLD_MAX_Y = 255;

// 12x12 chunk grid streamed dynamically around the player as they explore endlessly
export const CHUNK_SIZE = 12;
export const MAX_ACTIVE_CHUNKS = 12;
export const MINIMAP_VIEW_SPAN_XZ = CHUNK_SIZE * 8; // 96x96 scrolling radar window around player

// Skyblock Floating Island Grid (each player gets a Classic 5x5 FTB Tree Island inside a 24x24 pre-claimed build zone + 4 floating satellite islands)
export const SKYBLOCK_CLAIM_SIZE = 24;
export const SKYBLOCK_ISLAND_SPACING = 96;
export const SKYBLOCK_ISLAND_GRID_OFFSETS: readonly [number, number][] = [
  [0, 0],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [-1, -1],
  [1, -1],
  [-1, 1],
  [2, 0],
  [-2, 0],
  [0, 2],
  [0, -2],
  [2, 1],
  [-2, 1],
  [2, -1],
  [-2, -1],
  [1, 2],
  [-1, 2],
  [1, -2],
  [-1, -2],
  [2, 2],
  [-2, -2],
  [2, -2],
  [-2, 2],
  [3, 0],
  [-3, 0],
  [0, 3],
  [0, -3],
  [3, 1],
  [-3, 1],
  [1, 3],
];

export interface SkyblockIslandSlotSpec {
  slotIndex: number;
  gx: number;
  gz: number;
  minX: number;
  minZ: number;
  sizeX: number;
  sizeZ: number;
  spawnX: number;
  spawnY: number;
  spawnZ: number;
  solarX: number;
  solarY: number;
  solarZ: number;
  minerX: number;
  minerY: number;
  minerZ: number;
  beaconX: number;
  beaconY: number;
  beaconZ: number;
}

export function getSkyblockIslandForSlot(slotIndex: number): SkyblockIslandSlotSpec {
  const safeIdx = Math.max(0, Math.floor(slotIndex)) % SKYBLOCK_ISLAND_GRID_OFFSETS.length;
  const [gx, gz] = SKYBLOCK_ISLAND_GRID_OFFSETS[safeIdx];
  const centerX = gx * SKYBLOCK_ISLAND_SPACING;
  const centerZ = gz * SKYBLOCK_ISLAND_SPACING;
  const half = SKYBLOCK_CLAIM_SIZE / 2; // 12
  const minX = centerX - half;
  const minZ = centerZ - half;
  return {
    slotIndex: safeIdx,
    gx,
    gz,
    minX,
    minZ,
    sizeX: SKYBLOCK_CLAIM_SIZE,
    sizeZ: SKYBLOCK_CLAIM_SIZE,
    spawnX: minX + half + 0.5,
    spawnY: 1,
    spawnZ: minZ + half + 0.5,
    solarX: minX + 14,
    solarY: 1,
    solarZ: minZ + 14,
    minerX: minX + 14,
    minerY: 1,
    minerZ: minZ + 13,
    beaconX: minX + 10,
    beaconY: 1,
    beaconZ: minZ + 14,
  };
}

export interface SkyblockSatelliteWorldPoint {
  kind: 'nether_spire' | 'ore_asteroid' | 'mystical_grove' | 'cursed_sanctum';
  name: string;
  x: number;
  y: number;
  z: number;
  colorHex: string;
  directionLabel: string;
}

export function getSkyblockSatelliteWorldCoords(
  claimCenterX: number,
  claimCenterZ: number
): SkyblockSatelliteWorldPoint[] {
  const gx = Math.round(claimCenterX / SKYBLOCK_ISLAND_SPACING);
  const gz = Math.round(claimCenterZ / SKYBLOCK_ISLAND_SPACING);
  const cx = gx * SKYBLOCK_ISLAND_SPACING;
  const cz = gz * SKYBLOCK_ISLAND_SPACING;
  return [
    {
      kind: 'nether_spire',
      name: 'Nether Spire Isle',
      x: cx,
      y: 4,
      z: cz - 34,
      colorHex: '#f97316',
      directionLabel: 'N',
    },
    {
      kind: 'ore_asteroid',
      name: 'Sky Ore Asteroid',
      x: cx + 34,
      y: 3,
      z: cz,
      colorHex: '#38bdf8',
      directionLabel: 'E',
    },
    {
      kind: 'mystical_grove',
      name: 'Mystical Grove Isle',
      x: cx,
      y: 3,
      z: cz + 34,
      colorHex: '#10b981',
      directionLabel: 'S',
    },
    {
      kind: 'cursed_sanctum',
      name: 'Ancient Cursed Sanctum',
      x: cx - 34,
      y: 2,
      z: cz,
      colorHex: '#a855f7',
      directionLabel: 'W',
    },
  ];
}

/**
 * Ensures a player in a Skyblock world has their own spacious pre-claimed 24x24 floating island
 * protected from other players, plus 1 Solar Panel (solar_array) and 1 Auto Miner (auto_miner)
 * placed side-by-side so they can immediately generate cobblestone, coal, and ores to expand their Skyblock.
 */
export function ensureSkyblockPlayerIsland(
  world: WorldData,
  ownerId: string,
  ownerName: string
): {
  world: WorldData;
  claim: LandClaim12x12;
  spawnX: number;
  spawnY: number;
  spawnZ: number;
  created: boolean;
} {
  const cleanUid = ownerId.trim() || 'local_builder';
  const cleanName = ownerName.trim() || 'Builder';
  const existingClaims = Array.isArray(world.claims) ? world.claims : [];
  const existingMachines = Array.isArray(world.machines) ? world.machines : [];

  const existingClaim = existingClaims.find((c) => c.ownerId === cleanUid);
  if (existingClaim) {
    const curW = existingClaim.sizeX || 12;
    const curD = existingClaim.sizeZ || 12;
    const rawCenterX = existingClaim.minX + curW / 2;
    const rawCenterZ = existingClaim.minZ + curD / 2;
    const alignedCenterX = Math.round(rawCenterX / SKYBLOCK_ISLAND_SPACING) * SKYBLOCK_ISLAND_SPACING;
    const alignedCenterZ = Math.round(rawCenterZ / SKYBLOCK_ISLAND_SPACING) * SKYBLOCK_ISLAND_SPACING;
    const nextMinX = alignedCenterX - SKYBLOCK_CLAIM_SIZE / 2;
    const nextMinZ = alignedCenterZ - SKYBLOCK_CLAIM_SIZE / 2;
    const needsUpgradeOrSnap =
      curW < SKYBLOCK_CLAIM_SIZE ||
      curD < SKYBLOCK_CLAIM_SIZE ||
      existingClaim.minX !== nextMinX ||
      existingClaim.minZ !== nextMinZ;

    if (needsUpgradeOrSnap) {
      const overlapsOther = existingClaims.some(
        (c) =>
          c.id !== existingClaim.id &&
          nextMinX < c.minX + (c.sizeX || 12) &&
          nextMinX + SKYBLOCK_CLAIM_SIZE > c.minX &&
          nextMinZ < c.minZ + (c.sizeZ || 12) &&
          nextMinZ + SKYBLOCK_CLAIM_SIZE > c.minZ
      );
      if (!overlapsOther) {
        const upgradedClaim: LandClaim12x12 = {
          ...existingClaim,
          minX: nextMinX,
          minZ: nextMinZ,
          sizeX: SKYBLOCK_CLAIM_SIZE,
          sizeZ: SKYBLOCK_CLAIM_SIZE,
          beaconX: nextMinX + 10,
          beaconY: 1,
          beaconZ: nextMinZ + 14,
        };
        const upgradedWorld: WorldData = {
          ...world,
          claims: existingClaims.map((c) => (c.id === existingClaim.id ? upgradedClaim : c)),
        };
        return {
          world: upgradedWorld,
          claim: upgradedClaim,
          spawnX: alignedCenterX + 0.5,
          spawnY: 1,
          spawnZ: alignedCenterZ + 0.5,
          created: false,
        };
      }
    }
    const spawnX = existingClaim.minX + curW / 2 + 0.5;
    const spawnY = 1;
    const spawnZ = existingClaim.minZ + curD / 2 + 0.5;
    return {
      world,
      claim: existingClaim,
      spawnX,
      spawnY,
      spawnZ,
      created: false,
    };
  }

  // Pick first available Skyblock island slot not overlapping any existing claim
  let chosenSlot = getSkyblockIslandForSlot(0);
  for (let i = 0; i < SKYBLOCK_ISLAND_GRID_OFFSETS.length; i++) {
    const candidate = getSkyblockIslandForSlot(i);
    const overlaps = existingClaims.some(
      (c) =>
        candidate.minX < c.minX + (c.sizeX || SKYBLOCK_CLAIM_SIZE) &&
        candidate.minX + SKYBLOCK_CLAIM_SIZE > c.minX &&
        candidate.minZ < c.minZ + (c.sizeZ || SKYBLOCK_CLAIM_SIZE) &&
        candidate.minZ + SKYBLOCK_CLAIM_SIZE > c.minZ
    );
    if (!overlaps) {
      chosenSlot = candidate;
      break;
    }
  }

  const now = Date.now();
  const claimId = `claim_sky_${cleanUid.slice(0, 10)}_${chosenSlot.slotIndex}`;
  const newClaim: LandClaim12x12 = {
    id: claimId,
    ownerId: cleanUid,
    ownerName: cleanName,
    label: `${cleanName}'s Skyblock Island`,
    minX: chosenSlot.minX,
    minZ: chosenSlot.minZ,
    sizeX: SKYBLOCK_CLAIM_SIZE,
    sizeZ: SKYBLOCK_CLAIM_SIZE,
    beaconX: chosenSlot.beaconX,
    beaconY: chosenSlot.beaconY,
    beaconZ: chosenSlot.beaconZ,
    trustedFriends: [],
    createdAtMs: now,
  };

  const nextMachines: PlacedMachine[] = [...existingMachines];
  const hasMachineAt = (mx: number, my: number, mz: number): boolean =>
    nextMachines.some((m) => m.x === mx && m.y === my && m.z === mz && (m.dimensionId || 'overworld') === 'overworld');

  // True Zero-to-Hero FTB Skyblock: no free starter Solar Panel or Auto Miner!
  // Only place the Island Claim Beacon on the corner of the 5x5 starter island deck.
  if (!hasMachineAt(chosenSlot.beaconX, chosenSlot.beaconY, chosenSlot.beaconZ)) {
    nextMachines.push({
      id: `mach_sky_beacon_${cleanUid.slice(0, 8)}_${chosenSlot.slotIndex}`,
      kind: 'claim_beacon',
      x: chosenSlot.beaconX,
      y: chosenSlot.beaconY,
      z: chosenSlot.beaconZ,
      dimensionId: 'overworld',
      ownerId: cleanUid,
      ownerName: cleanName,
      enabled: true,
      coalFuelSeconds: 0,
      coalBuffer: 0,
      storedEnergy: 0,
      maxEnergy: 600,
      selectedRecipeId: null,
      progress: 0,
      augments: [],
      outputBuffer: {},
      mineCursor: 0,
    });
  }

  const nextPlayerStates = { ...(world.playerStates || {}) };
  if (nextPlayerStates[cleanUid]) {
    nextPlayerStates[cleanUid] = {
      ...nextPlayerStates[cleanUid],
      personalSpawn: {
        x: chosenSlot.spawnX,
        y: chosenSlot.spawnY,
        z: chosenSlot.spawnZ,
        claimId: newClaim.id,
        claimLabel: newClaim.label,
      },
    };
  }

  const nextWorld: WorldData = {
    ...world,
    mapType: 'skyblock',
    claims: [...existingClaims, newClaim],
    machines: nextMachines,
    playerStates: nextPlayerStates,
  };

  return {
    world: nextWorld,
    claim: newClaim,
    spawnX: chosenSlot.spawnX,
    spawnY: chosenSlot.spawnY,
    spawnZ: chosenSlot.spawnZ,
    created: true,
  };
}

/**
 * Evaluates whether world coordinate (x, y, z) lies inside a Classic 5x5 FTB Tree Island
 * OR one of its 4 Floating Satellite Islands (Nether Spire, Ore Asteroid, Mystical Grove, Ancient Cursed Sanctum).
 * Everything outside these floating islands is pure sky void ('air').
 */
export function getSkyblockVoxelAt(
  seed: number,
  x: number,
  y: number,
  z: number
): TerrainBlockKind {
  if (y < -6 || y > 10) return 'air';

  // Nearest 96-block Skyblock sector center
  const gx = Math.round(x / SKYBLOCK_ISLAND_SPACING);
  const gz = Math.round(z / SKYBLOCK_ISLAND_SPACING);
  if (Math.abs(gx) > 3 || Math.abs(gz) > 3) return 'air';

  const cx = gx * SKYBLOCK_ISLAND_SPACING;
  const cz = gz * SKYBLOCK_ISLAND_SPACING;
  const half = SKYBLOCK_CLAIM_SIZE / 2; // 12
  const minX = cx - half;
  const minZ = cz - half;
  const lx = x - minX;
  const lz = z - minZ;

  // =========================================================================
  // 1. CLASSIC 5x5 FTB TREE ISLAND (lx, lz in [10..14] centered at 12, 12)
  // =========================================================================
  if (lx >= 8 && lx <= 16 && lz >= 8 && lz <= 16) {
    // Above deck (y >= 1): Classic Oak Tree at (lx=10, lz=10) + Starter Supply Crate at (lx=14, lz=10)
    if (y >= 1) {
      if (y === 1 && lx === 14 && lz === 10) {
        return 'chest';
      }
      const tdx = lx - 10;
      const tdz = lz - 10;
      const trunkTop = 4;
      if (tdx === 0 && tdz === 0 && y >= 1 && y <= trunkTop) {
        return 'wood_log';
      }
      if (y >= trunkTop - 1 && y <= trunkTop + 1) {
        const dist = Math.abs(tdx) + Math.abs(tdz);
        if (y === trunkTop + 1 && dist <= 1) return 'leaves';
        if (y <= trunkTop && dist <= 2 && !(Math.abs(tdx) === 2 && Math.abs(tdz) === 2)) {
          return 'leaves';
        }
      }
      return 'air';
    }

    // Main 5x5 surface deck (y === 0)
    if (y === 0) {
      if (lx < 10 || lx > 14 || lz < 10 || lz > 14) return 'air';
      // Recessed starter water source at (lx=14, lz=12)
      if (lx === 14 && lz === 12) return 'water';
      return 'grass';
    }

    // Tapered dirt sub-layer (y === -1): 3x3 core + solid basin under water block
    if (y === -1) {
      if (lx === 14 && lz === 12) return 'dirt';
      if (lx >= 11 && lx <= 13 && lz >= 11 && lz <= 13) return 'dirt';
      return 'air';
    }

    // Bottom anchor (y === -2): Indestructible central bedrock block so island spawn can never be lost
    if (y === -2) {
      if (lx === 12 && lz === 12) return 'bedrock';
      if (Math.abs(lx - 12) + Math.abs(lz - 12) === 1) return 'dirt';
      return 'air';
    }

    return 'air';
  }

  // =========================================================================
  // 2. FOUR FLOATING SATELLITE ISLANDS AROUND EACH SKYBLOCK SECTOR
  // =========================================================================
  const relX = x - cx;
  const relZ = z - cz;

  // (A) Nether Spire Isle — North (relX=0, relZ=-34, deckY=3)
  {
    const sx = relX;
    const sz = relZ + 34;
    const distSq = sx * sx + sz * sz;
    if (distSq <= 26) {
      if (y === 4) {
        if (sx === 0 && sz === 2) return 'chest';
        if ((Math.abs(sx) === 3 && sz === 0) || (sx === 0 && sz === -3)) return 'obsidian';
        if (sx === 0 && sz === -2) return 'fire';
        return 'air';
      }
      if (y === 5 && ((Math.abs(sx) === 3 && sz === 0) || (sx === 0 && sz === -3))) {
        return 'torch';
      }
      if (y === 3 && distSq <= 20) {
        if (sx === 0 && sz === 0) return 'lava';
        if (Math.abs(sx) <= 1 && Math.abs(sz) <= 1) return 'obsidian';
        return (sx + sz) % 3 === 0 ? 'brick' : 'stone';
      }
      if (y === 2 && distSq <= 13) {
        const r = hashCoords(seed + 811, x, y, z);
        if (r < 0.22) return 'gold_ore';
        if (r < 0.36) return 'crystal_ore';
        return 'obsidian';
      }
      if (y === 1 && distSq <= 6) return 'stone';
      if (y === 0 && distSq <= 2) return 'obsidian';
    }
  }

  // (B) Sky Ore Asteroid — East (relX=+34, relZ=0, deckY=2)
  {
    const sx = relX - 34;
    const sz = relZ;
    const distSq = sx * sx + sz * sz;
    if (distSq <= 26) {
      if (y === 3 && sx === 0 && sz === 0) return 'chest';
      if (y === 2 && distSq <= 18) {
        const r = hashCoords(seed + 823, x, y, z);
        if (r < 0.14) return 'diamond_ore';
        if (r < 0.30) return 'gold_ore';
        if (r < 0.52) return 'iron_ore';
        if (r < 0.72) return 'copper_ore';
        return 'stone';
      }
      if (y === 1 && distSq <= 14) {
        const r = hashCoords(seed + 829, x, y, z);
        if (r < 0.22) return 'crystal_ore';
        if (r < 0.42) return 'diamond_ore';
        if (r < 0.65) return 'coal_ore';
        return 'cobblestone';
      }
      if (y === 0 && distSq <= 8) return 'stone';
      if (y === -1 && distSq <= 2) return 'obsidian';
    }
  }

  // (C) Mystical Grove Isle — South (relX=0, relZ=+34, deckY=2)
  {
    const sx = relX;
    const sz = relZ - 34;
    const distSq = sx * sx + sz * sz;
    if (distSq <= 26) {
      if (y >= 3 && y <= 8) {
        if (y === 3 && sx === 2 && sz === 0) return 'chest';
        if (sx === -1 && sz === 0 && y >= 3 && y <= 6) return 'wood_log';
        if (y >= 5 && y <= 7) {
          const td = Math.abs(sx + 1) + Math.abs(sz);
          if (y === 7 && td <= 1) return 'leaves';
          if (y <= 6 && td <= 2) return 'leaves';
        }
        return 'air';
      }
      if (y === 2 && distSq <= 20) {
        if (sx === 0 && sz === 1) return 'water';
        if (sx === 1 && sz === 1) return 'farmland';
        return 'grass';
      }
      if (y === 1 && distSq <= 13) return 'dirt';
      if (y === 0 && distSq <= 5) return 'stone';
    }
  }

  // (D) Ancient Cursed Sanctum — West (relX=-34, relZ=0, deckY=1)
  {
    const sx = relX + 34;
    const sz = relZ;
    const cheb = Math.max(Math.abs(sx), Math.abs(sz));
    if (cheb <= 4) {
      if (y === 2) {
        if (sx === 0 && sz === 2) return 'chest';
        if (sx === 0 && sz === -2) return 'mob_spawner';
        if (Math.abs(sx) === 3 && Math.abs(sz) === 3) return 'obsidian';
        return 'air';
      }
      if (y === 3 && Math.abs(sx) === 3 && Math.abs(sz) === 3) return 'obsidian';
      if (y === 4 && Math.abs(sx) === 3 && Math.abs(sz) === 3) return 'torch';
      if (y === 1) {
        if (Math.abs(sx) <= 1 && Math.abs(sz) <= 1) return 'cursed_earth';
        if (cheb === 4) return 'obsidian';
        return 'cobblestone';
      }
      if (y === 0 && cheb <= 3) return 'stone';
      if (y === -1 && cheb <= 1) return 'obsidian';
    }
  }

  return 'air';
}

export function isVoidMapType(mapType?: WorldMapType): boolean {
  return mapType === 'skyblock' || mapType === 'oneblock' || mapType === 'lobby';
}

/**
 * 10-Phase OneBlock terrain: a single regenerating Origin Block at (0, 1, 0) floating in the sky void.
 */
export function getOneBlockVoxelAt(x: number, y: number, z: number): TerrainBlockKind {
  if (x === 0 && y === 1 && z === 0) {
    return 'grass';
  }
  return 'air';
}

/**
 * Walkable 3D FTB Ultimate Portal Lobby Sanctuary plaza (radius ~15):
 * Sculpted stone/deepslate octagonal deck with illuminated walkways leading from spawn (0, 9)
 * directly to the three glowing portal arches (Skyblock at -8,-5; OneBlock at 0,-8; FTB Ultimate at +8,-5)
 * plus a low perimeter parapet so players stay safely inside the sanctuary.
 */
export function getLobbyVoxelAt(x: number, y: number, z: number): TerrainBlockKind {
  if (y < -2 || y > 3) return 'air';

  const r = Math.hypot(x, z);
  const cheb = Math.max(Math.abs(x), Math.abs(z));
  const octDist = Math.max(cheb, (Math.abs(x) + Math.abs(z)) * 0.72);

  if (octDist > 22.5) return 'air';

  // Solid underside foundation so platform feels monumental from above or edges
  if (y === -2) {
    return octDist <= 18.5 ? 'obsidian' : 'air';
  }
  if (y === -1) {
    return octDist <= 21.5 ? 'deepslate' : 'air';
  }

  // Main Sanctuary Floor Deck (y === 0)
  if (y === 0) {
    // Low perimeter curb base
    if (octDist >= 21.2) return 'deepslate';

    // Themed plinth pads directly beneath each of the 9 walk-in modpack portals
    const portalPads: Array<{ px: number; pz: number; trim: TerrainBlockKind }> = [
      { px: 0.5, pz: -15.5, trim: 'gold_ore' },       // All-In-One Omni
      { px: -8.5, pz: -12.5, trim: 'gold_ore' },      // FTB Ultimate
      { px: 9.5, pz: -12.5, trim: 'crystal_ore' },    // Draconic Evolution
      { px: -14.5, pz: -5.0, trim: 'mossy_cobble' },  // SkyFactory Skyblock
      { px: 15.5, pz: -5.0, trim: 'crystal_ore' },    // 10-Phase OneBlock
      { px: -15.0, pz: 4.5, trim: 'mossy_cobble' },   // Infinity Evolved
      { px: 16.0, pz: 4.5, trim: 'iron_block' },      // Direwolf20
      { px: -10.0, pz: 12.5, trim: 'gold_ore' },      // Revelations
      { px: 11.0, pz: 12.5, trim: 'crystal_ore' },    // Unleashed
    ];
    for (const pad of portalPads) {
      const d = Math.hypot(x - pad.px, z - pad.pz);
      if (d <= 3.1) return d <= 1.6 ? 'glowstone' : pad.trim;
    }

    // Spawn arrival compass medallion around (0, 6)
    const dSpawn = Math.hypot(x, z - 6);
    if (dSpawn <= 2.3) return dSpawn <= 1.1 ? 'glowstone' : 'iron_block';

    // Worlds & Co-op Terminal pedestal tile at (4, 2)
    if (Math.hypot(x - 4, z - 2) <= 1.7) return 'iron_block';

    // Concentric sanctuary ring walkways connecting all 9 portals
    if (Math.abs(r - 6.0) < 0.75 || Math.abs(r - 14.8) < 0.85) {
      return (Math.abs(x) + Math.abs(z)) % 4 === 0 ? 'glowstone' : 'iron_block';
    }

    // Radial guide walkways from center plaza toward the portal ring
    const onNorthAxis = Math.abs(x) <= 1 && z <= 6 && z >= -15;
    const onEastWestAxis = Math.abs(z + 4) <= 1 && Math.abs(x) <= 15;
    if (onNorthAxis || onEastWestAxis) {
      if ((Math.abs(x) + Math.abs(z)) % 4 === 0) return 'glowstone';
      return 'cobblestone';
    }

    return (x + z) % 2 === 0 ? 'stone' : 'deepslate';
  }

  // Perimeter safety parapet (y === 1) + corner torch pillars (y === 2)
  if (y === 1) {
    if (octDist >= 21.35) {
      return (Math.abs(x) + Math.abs(z)) % 3 === 0 ? 'iron_block' : 'cobblestone';
    }
    return 'air';
  }

  if (y === 2) {
    if (octDist >= 21.35 && (Math.abs(x) + Math.abs(z)) % 6 === 0) {
      return 'torch';
    }
    return 'air';
  }

  return 'air';
}

export interface ChunkCoord {
  cx: number;
  cz: number;
  key: string;
  centerX: number;
  centerZ: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export function voxelKey(x: number, y: number, z: number): string {
  return `${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`;
}

export function parseVoxelKey(key: string): { x: number; y: number; z: number } | null {
  const parts = key.split(',');
  if (parts.length !== 3) return null;
  const x = Number(parts[0]);
  const y = Number(parts[1]);
  const z = Number(parts[2]);
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null;
  return { x, y, z };
}

export function chunkKey(cx: number, cz: number): string {
  return `${cx},${cz}`;
}

export function parseChunkKey(key: string): { cx: number; cz: number } | null {
  const idx = key.indexOf(',');
  if (idx === -1) return null;
  const cx = Number(key.slice(0, idx));
  const cz = Number(key.slice(idx + 1));
  if (!Number.isFinite(cx) || !Number.isFinite(cz)) return null;
  return { cx, cz };
}

export function worldToChunk(coord: number): number {
  return Math.floor(Math.floor(coord) / CHUNK_SIZE);
}

export function getChunkBlockBounds(
  cx: number,
  cz: number
): { minX: number; maxX: number; minZ: number; maxZ: number } {
  const minX = cx * CHUNK_SIZE;
  const minZ = cz * CHUNK_SIZE;
  return {
    minX,
    maxX: minX + CHUNK_SIZE - 1,
    minZ,
    maxZ: minZ + CHUNK_SIZE - 1,
  };
}

export function getChunkCoord(cx: number, cz: number): ChunkCoord {
  const bounds = getChunkBlockBounds(cx, cz);
  return {
    cx,
    cz,
    key: chunkKey(cx, cz),
    centerX: bounds.minX + CHUNK_SIZE * 0.5,
    centerZ: bounds.minZ + CHUNK_SIZE * 0.5,
    ...bounds,
  };
}

export function getChunkCoordByKey(key: string): ChunkCoord | null {
  const parsed = parseChunkKey(key);
  if (!parsed) return null;
  return getChunkCoord(parsed.cx, parsed.cz);
}

/**
 * Dynamically computes the `maxChunks` closest 12x12 chunks around ANY (playerX, playerZ)
 * coordinate in the endless world, sorted closest-first so immediate surroundings stream first.
 */
export function getClosestChunkKeys(
  playerX: number,
  playerZ: number,
  maxChunks = MAX_ACTIVE_CHUNKS
): string[] {
  const pcx = worldToChunk(playerX);
  const pcz = worldToChunk(playerZ);
  const searchRadius = Math.max(2, Math.ceil(Math.sqrt(maxChunks)));
  const scored: { key: string; distSq: number }[] = [];

  for (let dz = -searchRadius; dz <= searchRadius; dz++) {
    const cz = pcz + dz;
    const centerZ = cz * CHUNK_SIZE + CHUNK_SIZE * 0.5;
    const diffZ = playerZ - centerZ;
    for (let dx = -searchRadius; dx <= searchRadius; dx++) {
      const cx = pcx + dx;
      const centerX = cx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
      const diffX = playerX - centerX;
      scored.push({
        key: chunkKey(cx, cz),
        distSq: diffX * diffX + diffZ * diffZ,
      });
    }
  }

  scored.sort((a, b) => a.distSq - b.distSq);
  const count = Math.min(maxChunks, scored.length);
  const out = new Array<string>(count);
  for (let i = 0; i < count; i++) {
    out[i] = scored[i].key;
  }
  return out;
}

export function hashCoords(seed: number, x: number, y: number, z: number): number {
  let h = (seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export const SPAWN_TOWN_RADIUS = 14;
export const VILLAGE_RADIUS = 12;
export const VILLAGE_REGION_SIZE = 240; // 20x20 chunks per region with 62-block margin -> villages are strictly 140-300+ blocks apart!

export type VillageArchetype =
  | 'frontier_hamlet'
  | 'blacksmith_village'
  | 'windmill_farmstead'
  | 'hard_raid_village';

export interface WorldSettlement {
  id: string;
  name: string;
  kind: 'spawn_town' | 'village';
  archetype: VillageArchetype;
  isMainSpawn: boolean;
  isHardVillage: boolean;
  nonPvp: boolean;
  centerX: number;
  centerZ: number;
  radius: number;
  baseY: number;
  roofAccent: string;
}

const VILLAGE_PREFIXES = [
  'Oakridge',
  'Copperbrook',
  'Pinehollow',
  'Ironvale',
  'Sunmeadow',
  'Mossy',
  'Birchwood',
  'Cinderfall',
  'Amberfield',
  'Stonebridge',
  'Willows',
  'Silvercreek',
] as const;

const VILLAGE_SUFFIXES = [
  'Village',
  'Hamlet',
  'Crossing',
  'Forge',
  'Haven',
  'Stead',
  'Mill',
  'Hollow',
] as const;

const HARD_VILLAGE_PREFIXES = [
  'Dreadspire',
  'Ironfang',
  'Grimwatch',
  'Bloodstone',
  'Skullcrag',
  'Ashgard',
  'Darkthorn',
  'Viperhold',
] as const;

const HARD_VILLAGE_SUFFIXES = [
  'Stronghold',
  'Bastion',
  'Citadel',
  'Raid Outpost',
  'Fortress',
  'Garrison',
] as const;

const VILLAGE_ROOF_ACCENTS = ['#b45309', '#1d4ed8', '#15803d', '#6d28d9', '#0f766e'] as const;

export const MAIN_SPAWN_SETTLEMENT: WorldSettlement = {
  id: 'town_spawn_haven',
  name: 'Orenvale Haven (Spawn Town)',
  kind: 'spawn_town',
  archetype: 'frontier_hamlet',
  isMainSpawn: true,
  isHardVillage: false,
  nonPvp: true,
  centerX: 0.5,
  centerZ: 0.5,
  radius: SPAWN_TOWN_RADIUS,
  baseY: 0,
  roofAccent: '#b45309',
};

// --- Procedural Minecraft-Style World Biomes ---
export type BiomeId =
  | 'emerald_plains'
  | 'desert_dunes'
  | 'snowy_tundra'
  | 'mesa_badlands'
  | 'dark_forest'
  | 'craggy_highlands';

export interface BiomeSpec {
  id: BiomeId;
  name: string;
  shortName: string;
  accentColor: string;
  minimapBaseRgb: [number, number, number];
  description: string;
  specialtyOres: string;
  hostileMobs: RegularHostileMobKind[];
  hostileMobLabel: string;
}

export interface HostileMobBiomeSpec {
  kind: RegularHostileMobKind;
  name: string;
  hp: number;
  attackDamage: number;
  moveSpeed: number;
  wanderSpeed: number;
  attackCooldown: number;
  knockbackStrength: number;
  burnsInSunlight: boolean;
  allowedBiomes: BiomeId[];
  allowedDimensions: DimensionId[];
  drops: ResourceItemId[];
  coinReward: number;
  xpReward: number;
  rareBagChance: number;
}

export const HOSTILE_MOB_SPECS: Record<RegularHostileMobKind, HostileMobBiomeSpec> = {
  zombie: {
    kind: 'zombie',
    name: 'Zombie',
    hp: 40,
    attackDamage: 10,
    moveSpeed: 2.95,
    wanderSpeed: 1.25,
    attackCooldown: 1.05,
    knockbackStrength: 7.5,
    burnsInSunlight: true,
    allowedBiomes: ['emerald_plains', 'desert_dunes', 'snowy_tundra', 'mesa_badlands', 'dark_forest', 'craggy_highlands'],
    allowedDimensions: ['overworld'],
    drops: ['rotten_flesh', 'iron_ingot', 'carrot', 'potato'],
    coinReward: 0,
    xpReward: 45,
    rareBagChance: 0.14,
  },
  skeleton: {
    kind: 'skeleton',
    name: 'Skeleton',
    hp: 38,
    attackDamage: 12,
    moveSpeed: 3.3,
    wanderSpeed: 1.4,
    attackCooldown: 1.45,
    knockbackStrength: 7.8,
    burnsInSunlight: true,
    allowedBiomes: ['emerald_plains', 'desert_dunes', 'snowy_tundra', 'mesa_badlands', 'dark_forest', 'craggy_highlands'],
    allowedDimensions: ['overworld'],
    drops: ['bone', 'arrow', 'flint'],
    coinReward: 0,
    xpReward: 55,
    rareBagChance: 0.18,
  },
  creeper: {
    kind: 'creeper',
    name: 'Creeper',
    hp: 40,
    attackDamage: 26,
    moveSpeed: 3.15,
    wanderSpeed: 1.35,
    attackCooldown: 1.4,
    knockbackStrength: 9.5,
    burnsInSunlight: false,
    allowedBiomes: ['emerald_plains', 'desert_dunes', 'snowy_tundra', 'mesa_badlands', 'dark_forest', 'craggy_highlands'],
    allowedDimensions: ['overworld'],
    drops: ['gunpowder', 'coal'],
    coinReward: 0,
    xpReward: 65,
    rareBagChance: 0.2,
  },
  spider: {
    kind: 'spider',
    name: 'Spider',
    hp: 34,
    attackDamage: 9,
    moveSpeed: 3.9,
    wanderSpeed: 1.65,
    attackCooldown: 0.9,
    knockbackStrength: 6.5,
    burnsInSunlight: false,
    allowedBiomes: ['emerald_plains', 'desert_dunes', 'snowy_tundra', 'mesa_badlands', 'dark_forest', 'craggy_highlands'],
    allowedDimensions: ['overworld'],
    drops: ['string', 'spider_eye'],
    coinReward: 0,
    xpReward: 50,
    rareBagChance: 0.16,
  },
  enderman: {
    kind: 'enderman',
    name: 'Enderman',
    hp: 80,
    attackDamage: 18,
    moveSpeed: 4.15,
    wanderSpeed: 1.5,
    attackCooldown: 0.95,
    knockbackStrength: 8.2,
    burnsInSunlight: false,
    allowedBiomes: ['emerald_plains', 'desert_dunes', 'dark_forest', 'craggy_highlands'],
    allowedDimensions: ['overworld', 'nether', 'the_end', 'twilight'],
    drops: ['ender_pearl', 'obsidian'],
    coinReward: 0,
    xpReward: 95,
    rareBagChance: 0.26,
  },
  blaze: {
    kind: 'blaze',
    name: 'Blaze',
    hp: 60,
    attackDamage: 16,
    moveSpeed: 3.2,
    wanderSpeed: 1.4,
    attackCooldown: 1.3,
    knockbackStrength: 7.0,
    burnsInSunlight: false,
    allowedBiomes: ['craggy_highlands'],
    allowedDimensions: ['nether'],
    drops: ['blaze_rod', 'glowstone_dust'],
    coinReward: 0,
    xpReward: 110,
    rareBagChance: 0.28,
  },
  wither_skeleton: {
    kind: 'wither_skeleton',
    name: 'Wither Skeleton',
    hp: 70,
    attackDamage: 18,
    moveSpeed: 3.45,
    wanderSpeed: 1.45,
    attackCooldown: 1.1,
    knockbackStrength: 7.6,
    burnsInSunlight: false,
    allowedBiomes: ['mesa_badlands'],
    allowedDimensions: ['nether'],
    drops: ['bone', 'coal', 'soul_core'],
    coinReward: 0,
    xpReward: 120,
    rareBagChance: 0.3,
  },
  // Legacy mob aliases mapped to authentic Minecraft drops
  night_stalker: {
    kind: 'night_stalker',
    name: 'Zombie',
    hp: 40,
    attackDamage: 10,
    moveSpeed: 2.95,
    wanderSpeed: 1.25,
    attackCooldown: 1.05,
    knockbackStrength: 7.5,
    burnsInSunlight: true,
    allowedBiomes: ['emerald_plains'],
    allowedDimensions: ['overworld'],
    drops: ['rotten_flesh', 'iron_ingot', 'coal'],
    coinReward: 0,
    xpReward: 45,
    rareBagChance: 0.14,
  },
  ice_wraith: {
    kind: 'ice_wraith',
    name: 'Stray Skeleton',
    hp: 42,
    attackDamage: 12,
    moveSpeed: 3.3,
    wanderSpeed: 1.4,
    attackCooldown: 1.35,
    knockbackStrength: 7.8,
    burnsInSunlight: true,
    allowedBiomes: ['snowy_tundra'],
    allowedDimensions: ['overworld'],
    drops: ['bone', 'arrow'],
    coinReward: 0,
    xpReward: 55,
    rareBagChance: 0.18,
  },
  sand_creeper: {
    kind: 'sand_creeper',
    name: 'Creeper',
    hp: 40,
    attackDamage: 26,
    moveSpeed: 3.15,
    wanderSpeed: 1.35,
    attackCooldown: 1.4,
    knockbackStrength: 9.5,
    burnsInSunlight: false,
    allowedBiomes: ['desert_dunes', 'emerald_plains'],
    allowedDimensions: ['overworld'],
    drops: ['gunpowder', 'coal'],
    coinReward: 0,
    xpReward: 65,
    rareBagChance: 0.2,
  },
  canyon_husk: {
    kind: 'canyon_husk',
    name: 'Desert Husk',
    hp: 48,
    attackDamage: 12,
    moveSpeed: 2.9,
    wanderSpeed: 1.25,
    attackCooldown: 1.1,
    knockbackStrength: 7.0,
    burnsInSunlight: false,
    allowedBiomes: ['mesa_badlands'],
    allowedDimensions: ['overworld', 'nether'],
    drops: ['rotten_flesh', 'sand', 'gold_ore'],
    coinReward: 0,
    xpReward: 60,
    rareBagChance: 0.18,
  },
  shadow_stalker: {
    kind: 'shadow_stalker',
    name: 'Enderman',
    hp: 80,
    attackDamage: 18,
    moveSpeed: 4.15,
    wanderSpeed: 1.5,
    attackCooldown: 0.95,
    knockbackStrength: 8.2,
    burnsInSunlight: false,
    allowedBiomes: ['dark_forest'],
    allowedDimensions: ['overworld', 'the_end', 'twilight'],
    drops: ['ender_pearl', 'obsidian'],
    coinReward: 0,
    xpReward: 95,
    rareBagChance: 0.26,
  },
  slag_golem: {
    kind: 'slag_golem',
    name: 'Blaze',
    hp: 60,
    attackDamage: 16,
    moveSpeed: 3.2,
    wanderSpeed: 1.4,
    attackCooldown: 1.3,
    knockbackStrength: 7.0,
    burnsInSunlight: false,
    allowedBiomes: ['craggy_highlands'],
    allowedDimensions: ['nether'],
    drops: ['blaze_rod', 'glowstone_dust'],
    coinReward: 0,
    xpReward: 110,
    rareBagChance: 0.28,
  },
};

export const BIOME_SPECS: Record<BiomeId, BiomeSpec> = {
  emerald_plains: {
    id: 'emerald_plains',
    name: 'Plains & Oak Forest',
    shortName: 'Plains',
    accentColor: '#34d399',
    minimapBaseRgb: [82, 148, 66],
    description: 'Rolling green plains, oak & birch trees, villages, rivers, and classic underground caves.',
    specialtyOres: 'Coal, Copper, Tin & Iron Caves',
    hostileMobs: ['zombie', 'skeleton', 'creeper', 'spider', 'enderman'],
    hostileMobLabel: 'Zombies, Skeletons, Creepers, Spiders & Endermen',
  },
  desert_dunes: {
    id: 'desert_dunes',
    name: 'Desert',
    shortName: 'Desert',
    accentColor: '#fbbf24',
    minimapBaseRgb: [218, 198, 130],
    description: 'Sandstone dunes, tall cacti, desert pyramids, and rich gold veins below.',
    specialtyOres: 'Sandstone, Cacti & Gold Seams',
    hostileMobs: ['zombie', 'skeleton', 'creeper', 'spider'],
    hostileMobLabel: 'Husks, Skeletons, Creepers & Spiders',
  },
  snowy_tundra: {
    id: 'snowy_tundra',
    name: 'Spruce Taiga',
    shortName: 'Taiga',
    accentColor: '#7dd3fc',
    minimapBaseRgb: [128, 162, 152],
    description: 'Tall spruce pine forests, cold hills, and deep diamond & redstone caverns.',
    specialtyOres: 'Spruce Timber & Deep Diamonds',
    hostileMobs: ['skeleton', 'zombie', 'creeper', 'spider'],
    hostileMobLabel: 'Skeletons, Zombies, Creepers & Spiders',
  },
  mesa_badlands: {
    id: 'mesa_badlands',
    name: 'Swamp & Badlands',
    shortName: 'Badlands',
    accentColor: '#fb7185',
    minimapBaseRgb: [164, 96, 68],
    description: 'Terracotta ridges, clay pockets, and abundant surface copper & gold.',
    specialtyOres: 'Surface Copper, Tin & Gold',
    hostileMobs: ['zombie', 'skeleton', 'creeper', 'spider'],
    hostileMobLabel: 'Zombies, Skeletons & Creepers',
  },
  dark_forest: {
    id: 'dark_forest',
    name: 'Dark Oak & Swamp Woods',
    shortName: 'Dark Forest',
    accentColor: '#a78bfa',
    minimapBaseRgb: [46, 98, 52],
    description: 'Shaded dark canopies where Endermen, Spiders, and Creepers prowl in low light.',
    specialtyOres: 'Dense Timber & Endermen',
    hostileMobs: ['enderman', 'spider', 'creeper', 'skeleton', 'zombie'],
    hostileMobLabel: 'Endermen, Spiders, Creepers & Zombies',
  },
  craggy_highlands: {
    id: 'craggy_highlands',
    name: 'Extreme Mountains',
    shortName: 'Mountains',
    accentColor: '#cbd5e1',
    minimapBaseRgb: [124, 132, 146],
    description: 'High stone peaks, dramatic ravines, exposed coal & iron veins, and deep caves.',
    specialtyOres: 'Exposed Iron, Coal & Emerald Peaks',
    hostileMobs: ['skeleton', 'creeper', 'zombie', 'spider', 'enderman'],
    hostileMobLabel: 'Skeletons, Creepers, Zombies & Endermen',
  },
};

/**
 * Strictly validates that a specific hostile mob type is permitted to spawn
 * inside the given biome and dimension definition.
 */
export function canMobSpawnInBiome(
  kind: RegularHostileMobKind,
  biomeId: BiomeId,
  dimensionId: DimensionId = 'overworld'
): boolean {
  const spec = HOSTILE_MOB_SPECS[kind];
  if (!spec) return false;
  if (!spec.allowedDimensions.includes(dimensionId)) return false;
  if (dimensionId !== 'overworld') return true;
  return spec.allowedBiomes.includes(biomeId) && BIOME_SPECS[biomeId].hostileMobs.includes(kind);
}

/**
 * Selects a hostile mob type strictly from the pool allowed at world coordinate (x, z)
 * in the active dimension, guaranteeing biome-exclusive mobs only spawn in their native biome.
 */
export function pickHostileMobForLocation(
  seed: number,
  x: number,
  z: number,
  dimensionId: DimensionId = 'overworld',
  roll = Math.random()
): RegularHostileMobKind {
  if (dimensionId === 'nether') {
    if (roll < 0.48) return 'blaze';
    if (roll < 0.85) return 'wither_skeleton';
    return 'enderman';
  }
  if (dimensionId === 'the_end' || dimensionId === 'chaos_island') {
    return 'enderman';
  }
  if (dimensionId === 'twilight') {
    return roll < 0.5 ? 'enderman' : 'skeleton';
  }
  const biomeId = getBiomeIdAt(seed, x, z);
  const pool = BIOME_SPECS[biomeId].hostileMobs.filter((k) =>
    canMobSpawnInBiome(k, biomeId, 'overworld')
  );
  if (pool.length === 0) return 'zombie';
  const clampedRoll = Math.max(0, Math.min(0.999999, roll));
  return pool[Math.floor(clampedRoll * pool.length)];
}

export function getBiomeIdAt(seed: number, x: number, z: number): BiomeId {
  // Keep Main Spawn Town and immediate starter sanctuary in lush Emerald Plains
  const distFromSpawn = Math.hypot(x - 0.5, z - 0.5);
  if (distFromSpawn < 28) {
    return 'emerald_plains';
  }

  const s1 = (seed % 887) * 0.11;
  const s2 = (seed % 613) * 0.17;
  // Smooth low-frequency temperature & humidity fields (~75-110 block biome domains)
  const temp =
    Math.sin((x + s1 * 19) * 0.017) * Math.cos((z - s2 * 13) * 0.017) +
    0.38 * Math.sin((x * 0.031 + z * 0.027) + s1);
  const humid =
    Math.cos((x - s2 * 23) * 0.016) * Math.sin((z + s1 * 17) * 0.016) +
    0.38 * Math.cos((x * 0.024 - z * 0.033) - s2);
  const rugged =
    Math.sin((x + z) * 0.021 + s2) * Math.cos((x - z) * 0.019 - s1);

  if (temp > 0.34) {
    return humid < -0.05 ? 'desert_dunes' : 'mesa_badlands';
  }
  if (temp < -0.34) {
    return humid > 0.05 ? 'snowy_tundra' : 'craggy_highlands';
  }
  if (rugged > 0.44) {
    return 'craggy_highlands';
  }
  if (humid > 0.28) {
    return 'dark_forest';
  }
  return 'emerald_plains';
}

export function getBiomeAt(seed: number, x: number, z: number): BiomeSpec {
  return BIOME_SPECS[getBiomeIdAt(seed, x, z)];
}

export interface BiomeScoutSample {
  biome: BiomeSpec;
  x: number;
  z: number;
  dist: number;
}

/**
 * Finds the nearest coordinates for each of the 6 Minecraft Biomes around (playerX, playerZ)
 * so players can scout or fast-travel to different biomes from the World Atlas.
 */
export function findNearestBiomes(
  seed: number,
  playerX: number,
  playerZ: number
): BiomeScoutSample[] {
  const found = new Map<BiomeId, BiomeScoutSample>();
  const step = 20;
  for (let r = 0; r <= 340; r += step) {
    const samples = Math.max(8, Math.floor((2 * Math.PI * Math.max(step, r)) / step));
    for (let i = 0; i < samples; i++) {
      const ang = (i / samples) * Math.PI * 2;
      const sx = Math.round(playerX + Math.cos(ang) * r);
      const sz = Math.round(playerZ + Math.sin(ang) * r);
      const bid = getBiomeIdAt(seed, sx, sz);
      if (!found.has(bid)) {
        found.set(bid, {
          biome: BIOME_SPECS[bid],
          x: sx,
          z: sz,
          dist: Math.round(Math.hypot(sx - playerX, sz - playerZ)),
        });
      }
      if (found.size === 6) {
        return Array.from(found.values()).sort((a, b) => a.dist - b.dist);
      }
    }
  }
  return Array.from(found.values()).sort((a, b) => a.dist - b.dist);
}

function computeRawNaturalHeight(seed: number, x: number, z: number): number {
  const distFromSpawn = Math.hypot(x, z);
  const spawnFlat = distFromSpawn < 15.5 ? 0 : Math.min(1, (distFromSpawn - 15.5) / 10);

  const s = (seed % 997) * 0.07;
  const n1 = Math.sin((x + s) * 0.095) * Math.cos((z - s) * 0.095) * 3.1;
  const n2 = Math.sin((x * 0.21 - z * 0.17 + s) * 0.68) * 1.45;
  const farFactor = distFromSpawn < 32 ? 0 : Math.min(1, (distFromSpawn - 32) / 30);
  const macro =
    (Math.sin((x - s * 1.7) * 0.025) * Math.cos((z + s * 1.3) * 0.025) * 3.4 +
      Math.sin((x + z) * 0.014 + s) * 1.8) *
    farFactor;

  // Winding Minecraft river channel field (dips low into river valleys at Y = -2..-3)
  const riverSignal = Math.abs(
    Math.sin(x * 0.017 + Math.cos(z * 0.019 + s) * 1.65) +
      0.45 * Math.cos(z * 0.021 - s * 0.8)
  );
  const riverCarve =
    farFactor > 0.35 && riverSignal < 0.16
      ? -((0.16 - riverSignal) / 0.16) * 4.5 * farFactor
      : 0;

  // Ridged mountain peaks for Craggy Highlands & Snowy Taiga
  const ridgeWave =
    1 - Math.abs(Math.sin(x * 0.032 + s * 1.1) * Math.cos(z * 0.032 - s * 0.9));
  const ridgePeak = Math.pow(Math.max(0, ridgeWave), 2.15) * 11.5 * farFactor;

  const biomeId = getBiomeIdAt(seed, x, z);
  let biomeOffset = 0;
  if (biomeId === 'craggy_highlands' || biomeId === 'snowy_tundra') {
    biomeOffset = 2.2 * farFactor + ridgePeak;
  } else if (biomeId === 'mesa_badlands') {
    // Stepped mesa canyon plateau profile
    const terrace = n1 > 0.65 ? 6.5 : n1 > 0.15 ? 3.2 : -0.6;
    biomeOffset = terrace * farFactor;
  } else if (biomeId === 'desert_dunes') {
    biomeOffset = -0.4 * farFactor;
  }

  const raw = Math.round((n1 + n2 + macro + biomeOffset + riverCarve) * spawnFlat);
  return Math.max(-3, Math.min(22, raw));
}

const villageRegionCache = new Map<string, WorldSettlement | null>();

/**
 * Deterministically checks whether a 240x240 world region (rx, rz) contains a far-apart Village.
 * With a 62-block inner margin inside each 240x240 region, any two villages are strictly 124 to 300+
 * blocks apart and at least 140+ blocks from Spawn Town (0, 0).
 * Generates both Peaceful Villages (Blacksmith, Windmill Farmstead, Library Hamlet) and Hard Raid Villages!
 */
export function getVillageInRegion(seed: number, rx: number, rz: number): WorldSettlement | null {
  const cacheKey = `${seed}:${rx},${rz}`;
  if (villageRegionCache.has(cacheKey)) {
    return villageRegionCache.get(cacheKey) ?? null;
  }

  let result: WorldSettlement | null = null;
  // Never place a random village inside the central spawn region (0, 0)
  if (!(rx === 0 && rz === 0)) {
    const isFirstRing = Math.abs(rx) <= 1 && Math.abs(rz) <= 1;
    const roll = hashCoords(seed + 4127, rx, 7, rz);
    if (isFirstRing || roll < 0.72) {
      const margin = 62;
      const span = VILLAGE_REGION_SIZE - margin * 2; // 116-block inner placement zone
      const hx = hashCoords(seed + 4391, rx, 11, rz);
      const hz = hashCoords(seed + 4723, rx, 13, rz);
      const cx = rx * VILLAGE_REGION_SIZE + margin + Math.floor(hx * span) + 0.5;
      const cz = rz * VILLAGE_REGION_SIZE + margin + Math.floor(hz * span) + 0.5;

      // Guarantee generous distance (>= 135 blocks) from Main Spawn Town so villages are true expeditions
      if (Math.hypot(cx - 0.5, cz - 0.5) >= 135) {
        const rawY = computeRawNaturalHeight(seed, Math.floor(cx), Math.floor(cz));
        const baseY = Math.max(1, Math.min(6, rawY));

        // Deterministic parity + hash ensures a balanced mix of Hard Raid Villages and Peaceful Villages
        const hardRoll = hashCoords(seed + 5813, rx, 29, rz);
        const isHard =
          isFirstRing
            ? ((rx + rz) & 1) !== 0
            : hardRoll < 0.44;

        if (isHard) {
          const pIdx = Math.floor(
            hashCoords(seed + 5101, rx, 17, rz) * HARD_VILLAGE_PREFIXES.length
          );
          const sIdx = Math.floor(
            hashCoords(seed + 5309, rx, 19, rz) * HARD_VILLAGE_SUFFIXES.length
          );
          result = {
            id: `village_${rx}_${rz}`,
            name: `${HARD_VILLAGE_PREFIXES[pIdx]} ${HARD_VILLAGE_SUFFIXES[sIdx]} (Hard Village)`,
            kind: 'village',
            archetype: 'hard_raid_village',
            isMainSpawn: false,
            isHardVillage: true,
            nonPvp: false,
            centerX: cx,
            centerZ: cz,
            radius: VILLAGE_RADIUS + 1,
            baseY,
            roofAccent: '#991b1b',
          };
        } else {
          const peacefulArchetypes: VillageArchetype[] = [
            'blacksmith_village',
            'windmill_farmstead',
            'frontier_hamlet',
          ];
          const archIdx =
            Math.abs(rx * 3 + rz * 5 + Math.floor(hardRoll * 7)) % peacefulArchetypes.length;
          const archetype = peacefulArchetypes[archIdx];
          const prefixIdx = Math.floor(
            hashCoords(seed + 5101, rx, 17, rz) * VILLAGE_PREFIXES.length
          );
          const suffixIdx = Math.floor(
            hashCoords(seed + 5309, rx, 19, rz) * VILLAGE_SUFFIXES.length
          );
          const roofIdx = Math.floor(
            hashCoords(seed + 5521, rx, 23, rz) * VILLAGE_ROOF_ACCENTS.length
          );
          result = {
            id: `village_${rx}_${rz}`,
            name: `${VILLAGE_PREFIXES[prefixIdx]} ${VILLAGE_SUFFIXES[suffixIdx]}`,
            kind: 'village',
            archetype,
            isMainSpawn: false,
            isHardVillage: false,
            nonPvp: true,
            centerX: cx,
            centerZ: cz,
            radius: VILLAGE_RADIUS,
            baseY,
            roofAccent: VILLAGE_ROOF_ACCENTS[roofIdx],
          };
        }
      }
    }
  }

  if (villageRegionCache.size > 1024) {
    villageRegionCache.clear();
  }
  villageRegionCache.set(cacheKey, result);
  return result;
}

/**
 * Returns the nearest settlement (Spawn Town or random Village) if (x, z) is within
 * `settlement.radius + extraMargin`. Runs in O(1) time anywhere in the endless world.
 */
export function getSettlementNear(
  seed: number,
  x: number,
  z: number,
  extraMargin = 0
): WorldSettlement | null {
  const spawnLim = MAIN_SPAWN_SETTLEMENT.radius + extraMargin;
  const sdx = x - MAIN_SPAWN_SETTLEMENT.centerX;
  const sdz = z - MAIN_SPAWN_SETTLEMENT.centerZ;
  if (sdx * sdx + sdz * sdz <= spawnLim * spawnLim) {
    return MAIN_SPAWN_SETTLEMENT;
  }

  const rx = Math.floor(x / VILLAGE_REGION_SIZE);
  const rz = Math.floor(z / VILLAGE_REGION_SIZE);
  // Because villages have a 62-block margin inside each 240-block region, checking the current
  // region (and immediate neighbor if extraMargin > 36) is exact and O(1).
  const checkSpan = extraMargin > 36 ? 1 : 0;
  for (let drz = -checkSpan; drz <= checkSpan; drz++) {
    for (let drx = -checkSpan; drx <= checkSpan; drx++) {
      const v = getVillageInRegion(seed, rx + drx, rz + drz);
      if (!v) continue;
      const lim = v.radius + extraMargin;
      const dx = x - v.centerX;
      const dz = z - v.centerZ;
      if (dx * dx + dz * dz <= lim * lim) {
        return v;
      }
    }
  }
  return null;
}

/**
 * Returns the Main Spawn Town plus all random far-apart Villages within `range` blocks
 * of (centerX, centerZ) in the endless world.
 */
export function getSettlementsInRange(
  seed: number,
  centerX = 0,
  centerZ = 0,
  range = 360
): WorldSettlement[] {
  const list: WorldSettlement[] = [];
  if (
    Math.hypot(centerX - MAIN_SPAWN_SETTLEMENT.centerX, centerZ - MAIN_SPAWN_SETTLEMENT.centerZ) <=
    range + MAIN_SPAWN_SETTLEMENT.radius
  ) {
    list.push(MAIN_SPAWN_SETTLEMENT);
  }

  const minRx = Math.floor((centerX - range) / VILLAGE_REGION_SIZE);
  const maxRx = Math.floor((centerX + range) / VILLAGE_REGION_SIZE);
  const minRz = Math.floor((centerZ - range) / VILLAGE_REGION_SIZE);
  const maxRz = Math.floor((centerZ + range) / VILLAGE_REGION_SIZE);

  for (let rz = minRz; rz <= maxRz; rz++) {
    for (let rx = minRx; rx <= maxRx; rx++) {
      const v = getVillageInRegion(seed, rx, rz);
      if (!v) continue;
      if (Math.hypot(centerX - v.centerX, centerZ - v.centerZ) <= range + v.radius) {
        list.push(v);
      }
    }
  }
  return list;
}

// --- Procedural Minecraft-Style Wilderness Builds Across the World ---
export type LandmarkBuildKind =
  | 'pyramid_temple'
  | 'watchtower_outpost'
  | 'ruined_portal'
  | 'miners_cabin';

export interface WorldLandmarkBuild {
  id: string;
  name: string;
  kind: LandmarkBuildKind;
  x: number;
  z: number;
  halfExtent: number;
  centerX: number;
  centerZ: number;
  baseY: number;
  radius: number;
  hasSpawner: boolean;
  spawnerMobKind?: RegularHostileMobKind;
}

export const LANDMARK_REGION_SIZE = 108; // 9x9 chunks per wilderness structure region
const landmarkRegionCache = new Map<string, WorldLandmarkBuild | null>();

const LANDMARK_KINDS: LandmarkBuildKind[] = [
  'pyramid_temple',
  'watchtower_outpost',
  'ruined_portal',
  'miners_cabin',
];

const LANDMARK_NAMES: Record<LandmarkBuildKind, string> = {
  pyramid_temple: 'Ancient Pyramid Temple',
  watchtower_outpost: 'Pillager Watchtower Outpost',
  ruined_portal: 'Ruined Arcane Portal Shrine',
  miners_cabin: "Abandoned Miner's Cabin",
};

export function getLandmarkBuildInRegion(
  seed: number,
  lx: number,
  lz: number
): WorldLandmarkBuild | null {
  const cacheKey = `${seed}:${lx},${lz}`;
  if (landmarkRegionCache.has(cacheKey)) {
    return landmarkRegionCache.get(cacheKey) ?? null;
  }

  let result: WorldLandmarkBuild | null = null;
  const roll = hashCoords(seed + 6113, lx, 5, lz);
  if (roll < 0.78) {
    const margin = 24;
    const span = LANDMARK_REGION_SIZE - margin * 2;
    const hx = hashCoords(seed + 6311, lx, 9, lz);
    const hz = hashCoords(seed + 6529, lx, 13, lz);
    const cx = lx * LANDMARK_REGION_SIZE + margin + Math.floor(hx * span);
    const cz = lz * LANDMARK_REGION_SIZE + margin + Math.floor(hz * span);

    // Keep wilderness builds well outside Spawn Town (>= 46 blocks), outside Overworld Boss Arena (56, -44), and outside all Villages
    const distFromSpawn = Math.hypot(cx - 0.5, cz - 0.5);
    const distFromBoss = Math.hypot(cx - 56, cz + 44);
    if (
      distFromSpawn >= 46 &&
      distFromBoss >= 22 &&
      !getSettlementNear(seed, cx + 0.5, cz + 0.5, 22)
    ) {
      const biomeId = getBiomeIdAt(seed, cx, cz);
      const kindRoll = hashCoords(seed + 6737, lx, 17, lz);
      let kind: LandmarkBuildKind;
      if ((biomeId === 'desert_dunes' || biomeId === 'mesa_badlands') && kindRoll < 0.65) {
        kind = 'pyramid_temple';
      } else if (biomeId === 'dark_forest' && kindRoll < 0.65) {
        kind = 'ruined_portal';
      } else if (biomeId === 'craggy_highlands' && kindRoll < 0.65) {
        kind = 'miners_cabin';
      } else if (biomeId === 'snowy_tundra' && kindRoll < 0.65) {
        kind = 'watchtower_outpost';
      } else {
        const kindIdx =
          Math.abs(lx * 3 + lz * 7 + Math.floor(kindRoll * 4)) % LANDMARK_KINDS.length;
        kind = LANDMARK_KINDS[kindIdx];
      }
      const rawY = computeRawNaturalHeight(seed, cx, cz);
      const baseY = Math.max(1, Math.min(6, rawY));
      const radius = kind === 'pyramid_temple' ? 5 : 4;
      const hasSpawner = kind === 'pyramid_temple' || kind === 'watchtower_outpost';
      result = {
        id: `landmark_${lx}_${lz}`,
        name: LANDMARK_NAMES[kind],
        kind,
        x: cx,
        z: cz,
        halfExtent: radius,
        centerX: cx,
        centerZ: cz,
        baseY,
        radius,
        hasSpawner,
        spawnerMobKind: pickHostileMobForLocation(seed, cx, cz, 'overworld', kindRoll),
      };
    }
  }

  if (landmarkRegionCache.size > 1024) {
    landmarkRegionCache.clear();
  }
  landmarkRegionCache.set(cacheKey, result);
  return result;
}

export function getLandmarkBuildNear(
  seed: number,
  x: number,
  z: number,
  extraMargin = 0
): WorldLandmarkBuild | null {
  const lx = Math.floor(x / LANDMARK_REGION_SIZE);
  const lz = Math.floor(z / LANDMARK_REGION_SIZE);
  const b = getLandmarkBuildInRegion(seed, lx, lz);
  if (!b) return null;
  const lim = b.radius + extraMargin;
  if (Math.abs(x - b.centerX) <= lim && Math.abs(z - b.centerZ) <= lim) {
    return b;
  }
  return null;
}

export function getLandmarkBuildsInRange(
  seed: number,
  centerX = 0,
  centerZ = 0,
  range = 280
): WorldLandmarkBuild[] {
  const list: WorldLandmarkBuild[] = [];
  const minLx = Math.floor((centerX - range) / LANDMARK_REGION_SIZE);
  const maxLx = Math.floor((centerX + range) / LANDMARK_REGION_SIZE);
  const minLz = Math.floor((centerZ - range) / LANDMARK_REGION_SIZE);
  const maxLz = Math.floor((centerZ + range) / LANDMARK_REGION_SIZE);

  for (let lz = minLz; lz <= maxLz; lz++) {
    for (let lx = minLx; lx <= maxLx; lx++) {
      const b = getLandmarkBuildInRegion(seed, lx, lz);
      if (!b) continue;
      if (Math.hypot(centerX - b.centerX, centerZ - b.centerZ) <= range + b.radius) {
        list.push(b);
      }
    }
  }
  return list;
}

export function getSurfaceHeight(
  seed: number,
  x: number,
  z: number,
  mapType: WorldMapType = 'standard'
): number {
  if (mapType === 'lobby') {
    const octDist = Math.max(
      Math.max(Math.abs(x), Math.abs(z)),
      (Math.abs(x) + Math.abs(z)) * 0.72
    );
    return octDist <= 22.5 ? 0 : -60;
  }
  if (mapType === 'oneblock') {
    return x === 0 && z === 0 ? 1 : -60;
  }
  if (mapType === 'skyblock') {
    const gx = Math.round(x / SKYBLOCK_ISLAND_SPACING);
    const gz = Math.round(z / SKYBLOCK_ISLAND_SPACING);
    if (Math.abs(gx) <= 3 && Math.abs(gz) <= 3) {
      const cx = gx * SKYBLOCK_ISLAND_SPACING;
      const cz = gz * SKYBLOCK_ISLAND_SPACING;
      const half = SKYBLOCK_CLAIM_SIZE / 2;
      const lx = x - (cx - half);
      const lz = z - (cz - half);
      if (lx >= 10 && lx <= 14 && lz >= 10 && lz <= 14) {
        return 0;
      }
      const rx = x - cx;
      const rz = z - cz;
      // Nether Spire (North)
      if (rx * rx + (rz + 34) * (rz + 34) <= 20) return 3;
      // Sky Ore Asteroid (East)
      if ((rx - 34) * (rx - 34) + rz * rz <= 18) return 2;
      // Mystical Grove (South)
      if (rx * rx + (rz - 34) * (rz - 34) <= 20) return 2;
      // Ancient Cursed Sanctum (West)
      if (Math.max(Math.abs(rx + 34), Math.abs(rz)) <= 4) return 1;
    }
    return -60;
  }

  const raw = computeRawNaturalHeight(seed, x, z);

  // Smoothly level ground around any random far-apart Village so cottages, forges & windmills sit flush
  const village = getSettlementNear(seed, x + 0.5, z + 0.5, 9);
  if (village && !village.isMainSpawn) {
    const dist = Math.hypot(x + 0.5 - village.centerX, z + 0.5 - village.centerZ);
    if (dist <= village.radius + 1.5) {
      return village.baseY;
    }
    const blend = Math.min(1, (dist - (village.radius + 1.5)) / 7.5);
    return Math.round(village.baseY + (raw - village.baseY) * blend);
  }

  // Smoothly level ground under Minecraft Wilderness Builds (Pyramids, Watchtowers, Portals, Cabins)
  const landmark = getLandmarkBuildNear(seed, x, z, 4);
  if (landmark) {
    const cheb = Math.max(Math.abs(x - landmark.centerX), Math.abs(z - landmark.centerZ));
    if (cheb <= landmark.radius + 1) {
      return landmark.baseY;
    }
    const blend = Math.min(1, (cheb - (landmark.radius + 1)) / 4);
    return Math.round(landmark.baseY + (raw - landmark.baseY) * blend);
  }

  return raw;
}

export interface NaturalSpawnerSite {
  x: number;
  y: number;
  z: number;
  mobKind: RegularHostileMobKind;
  isSurfaceLandmark?: boolean;
}

const starterSpawnerCache = new Map<number, NaturalSpawnerSite[]>();

/**
 * Generates 4 deterministic underground cave/dungeon Mob Spawner rooms
 * around the outer starter ring (22-34 blocks from Spawn Town, deep underground at y = -11..-6).
 */
export function getNaturalMobSpawnerSites(seed: number): NaturalSpawnerSite[] {
  const cached = starterSpawnerCache.get(seed);
  if (cached) return cached;

  const quadrants: [number, number][] = [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ];
  const sites: NaturalSpawnerSite[] = quadrants.map(([qx, qz], idx) => {
    const hx = hashCoords(seed + 503, idx, 1, qx);
    const hz = hashCoords(seed + 709, idx, 2, qz);
    const hy = hashCoords(seed + 887, idx, 3, qx * 3 + qz);
    const x = qx * (22 + Math.floor(hx * 10));
    const z = qz * (22 + Math.floor(hz * 10));
    const surf = getSurfaceHeight(seed, x, z);
    const maxY = Math.min(-5, surf - 6);
    const minY = WORLD_MIN_Y + 6; // -14
    const y = Math.max(minY, Math.min(maxY, -11 + Math.floor(hy * 6)));
    return {
      x,
      y,
      z,
      mobKind: pickHostileMobForLocation(seed, x, z, 'overworld', hy),
    };
  });
  if (starterSpawnerCache.size > 32) {
    starterSpawnerCache.clear();
  }
  starterSpawnerCache.set(seed, sites);
  return sites;
}

const SPAWNER_REGION_SIZE = 36; // 3x3 chunks per underground dungeon region

/**
 * Returns the deterministic UNDERGROUND Cave/Dungeon or Surface Wilderness Landmark Mob Spawner
 * relevant to (x, z) anywhere in the endless world in O(1) time.
 */
export function getNaturalSpawnerNear(
  seed: number,
  x: number,
  z: number
): NaturalSpawnerSite | null {
  // Check if (x, z) is inside a surface Wilderness Landmark with a spawner (Pyramid Temple or Watchtower Outpost)
  const landmark = getLandmarkBuildNear(seed, x, z, 0);
  if (landmark && landmark.hasSpawner && landmark.spawnerMobKind) {
    if (Math.abs(x - landmark.centerX) <= 1 && Math.abs(z - landmark.centerZ) <= 1) {
      return {
        x: landmark.centerX,
        y: landmark.baseY + 1,
        z: landmark.centerZ,
        mobKind: landmark.spawnerMobKind,
        isSurfaceLandmark: true,
      };
    }
  }

  // Starter outer ring [-36..35] uses the 4 underground quadrant dungeon rooms
  if (x >= -36 && x <= 35 && z >= -36 && z <= 35) {
    const sites = getNaturalMobSpawnerSites(seed);
    for (let i = 0; i < sites.length; i++) {
      if (Math.abs(x - sites[i].x) <= 3 && Math.abs(z - sites[i].z) <= 3) {
        return sites[i];
      }
    }
    return null;
  }

  // Endless outer regions: each 36x36 region has a 65% chance to contain an underground dungeon spawner
  const rx = Math.floor(x / SPAWNER_REGION_SIZE);
  const rz = Math.floor(z / SPAWNER_REGION_SIZE);
  const chance = hashCoords(seed + 1301, rx, 0, rz);
  if (chance > 0.65) return null;

  const hx = hashCoords(seed + 1709, rx, 1, rz);
  const hz = hashCoords(seed + 2113, rx, 2, rz);
  const hy = hashCoords(seed + 2347, rx, 4, rz);
  const sx = rx * SPAWNER_REGION_SIZE + 6 + Math.floor(hx * (SPAWNER_REGION_SIZE - 12));
  const sz = rz * SPAWNER_REGION_SIZE + 6 + Math.floor(hz * (SPAWNER_REGION_SIZE - 12));
  if (Math.abs(x - sx) > 3 || Math.abs(z - sz) > 3) return null;

  // Never place an underground dungeon spawner underneath any Spawn Town or Peaceful Village
  const nearTown = getSettlementNear(seed, sx + 0.5, sz + 0.5, 4);
  if (nearTown && nearTown.nonPvp) {
    return null;
  }

  const surf = getSurfaceHeight(seed, sx, sz);
  const maxY = Math.min(-6, surf - 6);
  const minY = Math.max(WORLD_MIN_Y + 8, -72);
  const sy = Math.max(minY, Math.min(maxY, -10 - Math.floor(hy * 54)));
  const kindRoll = hashCoords(seed + 2503, rx, 3, rz);
  return {
    x: sx,
    y: sy,
    z: sz,
    mobKind: pickHostileMobForLocation(seed, sx, sz, 'overworld', kindRoll),
  };
}

/**
 * Deterministic 3D cave network across the full 255-block underground depth (y <= surfaceY - 5).
 */
function isNaturalCaveAir(seed: number, x: number, y: number, z: number, surfaceY: number): boolean {
  if (y <= WORLD_MIN_Y + 2 || y > surfaceY - 5) return false;
  // Keep ground directly under Spawn Town solid near surface so town plaza never collapses
  if (y > -22 && x * x + z * z < 18 * 18) return false;

  const s = (seed % 733) * 0.13;
  const c1 = Math.sin(x * 0.13 + s) * Math.cos(z * 0.13 - s) + Math.sin(y * 0.24 + s * 0.7) * 0.74;
  const c2 = Math.cos((x - z) * 0.088 + y * 0.17 + s * 1.1);
  // Slightly wider cavern chambers deeper underground
  const depthThreshold = y < -110 ? 1.34 : 1.42;
  return c1 > depthThreshold && c2 > 0.44;
}

/**
 * Deterministic 3D underground lava pools & water aquifer pockets scattered at random underground Y levels
 * from shallow caves (surfaceY - 5) all the way down to deep abyssal strata (-254).
 * Includes a natural raised spring block and adjacent cavern floor runoff channel so underground lava actively flows.
 */
function getUndergroundPoolVoxel(
  seed: number,
  x: number,
  y: number,
  z: number,
  surfaceY: number
): TerrainBlockKind | null {
  if (y <= WORLD_MIN_Y + 1 || y > surfaceY - 5) return null;

  const CELL_XZ = 14;
  const CELL_Y = 12;
  const cx = Math.floor(x / CELL_XZ);
  const cy = Math.floor(y / CELL_Y);
  const cz = Math.floor(z / CELL_XZ);

  const roll = hashCoords(seed + 4127, cx, cy, cz);
  // Lava is abundant across all underground levels and even denser in deeper strata
  const lavaChance = y < -120 ? 0.62 : y < -45 ? 0.52 : 0.42;
  const waterChance = y < -120 ? 0.06 : y < -45 ? 0.12 : 0.18;
  let fluid: 'lava' | 'water' | null = null;
  if (roll < lavaChance) {
    fluid = 'lava';
  } else if (roll < lavaChance + waterChance) {
    fluid = 'water';
  } else {
    return null;
  }

  const hx = hashCoords(seed + 4211, cx, cy, cz);
  const hy = hashCoords(seed + 4273, cx, cy, cz);
  const hz = hashCoords(seed + 4339, cx, cy, cz);
  const hr = hashCoords(seed + 4397, cx, cy, cz);

  const px = cx * CELL_XZ + 4 + Math.floor(hx * (CELL_XZ - 8));
  const pz = cz * CELL_XZ + 4 + Math.floor(hz * (CELL_XZ - 8));
  const poolSurfaceY = Math.max(
    WORLD_MIN_Y + 3,
    Math.min(surfaceY - 6, cy * CELL_Y + 3 + Math.floor(hy * (CELL_Y - 6)))
  );

  const dy = y - poolSurfaceY;
  if (dy < -2 || dy > 3) return null;

  const rx = 2.3 + hr * 1.9;
  const rz = 2.3 + hashCoords(seed + 4447, cx, cy, cz) * 1.9;
  const nx = (x - px) / rx;
  const nz = (z - pz) / rz;
  const radialSq = nx * nx + nz * nz;

  // Contained pool bowl: fluid sits calmly inside its stone basin at dy in [-2..0] without uncontained wall-spring tick lag
  if (dy <= 0) {
    const bowlRadius = dy === 0 ? 0.92 : dy === -1 ? 0.74 : 0.45;
    if (radialSq <= bowlRadius) {
      return fluid;
    }
    return null;
  }

  // Open dome headroom above the underground pool
  const domeRadius = dy === 1 ? 0.98 : dy === 2 ? 0.76 : 0.46;
  if (radialSq <= domeRadius) {
    return 'air';
  }
  return null;
}

/**
 * Deterministic Underground Abandoned Mineshafts (Y = -14..-48) with timber support arches,
 * torches, and supply chests + FTB Virex Crystal Geodes (Y = -26..-84) with obsidian/cobble shells
 * and glowing crystal/diamond inner linings.
 */
function getUndergroundMineshaftOrGeodeVoxel(
  seed: number,
  x: number,
  y: number,
  z: number,
  surfaceY: number
): TerrainBlockKind | null {
  if (y <= WORLD_MIN_Y + 4 || y > surfaceY - 8) return null;

  // 1) Hollow FTB Virex Crystal Geodes (Y = -26..-88)
  if (y <= -24 && y >= -92) {
    const GEODE_CELL = 44;
    const gx = Math.floor(x / GEODE_CELL);
    const gy = Math.floor(y / 22);
    const gz = Math.floor(z / GEODE_CELL);
    const gRoll = hashCoords(seed + 7919, gx, gy, gz);
    if (gRoll < 0.34) {
      const cx = gx * GEODE_CELL + 10 + Math.floor(hashCoords(seed + 7927, gx, gy, gz) * 24);
      const cy = gy * 22 + 7 + Math.floor(hashCoords(seed + 7933, gx, gy, gz) * 8);
      const cz = gz * GEODE_CELL + 10 + Math.floor(hashCoords(seed + 7937, gx, gy, gz) * 24);
      const dx = x - cx;
      const dy = y - cy;
      const dz = z - cz;
      const distSq = dx * dx + dy * dy + dz * dz;
      if (distSq <= 25) {
        if (distSq >= 16) {
          return (Math.abs(x + y + z) % 3 === 0) ? 'obsidian' : 'cobblestone';
        }
        if (distSq >= 9) {
          // Cracked entrance opening on +X side so explorers can walk inside
          if (dx >= 2 && Math.abs(dy) <= 1 && Math.abs(dz) <= 1) return 'air';
          return ((x * 3 + y * 5 + z * 7) & 3) === 0 ? 'diamond_ore' : 'crystal_ore';
        }
        if (dx === 0 && dy === -2 && dz === 0) return 'torch';
        return 'air';
      }
    }
  }

  // 2) Abandoned Timber-Arch Mineshafts (corridors at Y = -18 and Y = -36)
  const shaftFloorY = y >= -23 && y <= -14 ? -18 : y >= -41 && y <= -32 ? -36 : null;
  if (shaftFloorY !== null) {
    const relY = y - shaftFloorY;
    if (relY >= -1 && relY <= 3) {
      // Keep mineshafts outside Spawn Town's immediate core
      if (x * x + z * z > 24 * 24) {
        const GRID = 32;
        const mx = ((x % GRID) + GRID) % GRID;
        const mz = ((z % GRID) + GRID) % GRID;
        const cellX = Math.floor(x / GRID);
        const cellZ = Math.floor(z / GRID);
        const hasShaft = hashCoords(seed + 8101, cellX, shaftFloorY, cellZ) < 0.58;
        if (hasShaft) {
          const inXCorridor = mz >= 14 && mz <= 16;
          const inZCorridor = mx >= 14 && mx <= 16;
          if (inXCorridor || inZCorridor) {
            if (relY === -1) {
              return ((x + z) & 1) === 0 ? 'wood_planks' : 'cobblestone';
            }
            const isArchFrameX = inXCorridor && mx % 6 === 0;
            const isArchFrameZ = inZCorridor && mz % 6 === 0;
            if (isArchFrameX) {
              if ((mz === 14 || mz === 16) && relY >= 0 && relY <= 2) return 'wood_log';
              if (relY === 2) return 'wood_planks';
            }
            if (isArchFrameZ) {
              if ((mx === 14 || mx === 16) && relY >= 0 && relY <= 2) return 'wood_log';
              if (relY === 2) return 'wood_planks';
            }
            if (relY === 0 && mx === 15 && mz === 15) {
              return 'chest';
            }
            if (relY === 1 && inXCorridor && mx % 6 === 3 && mz === 15) {
              return 'torch';
            }
            if (relY <= 2) {
              return 'air';
            }
          }
        }
      }
    }
  }

  return null;
}

/**
 * Evaluates walk-in 3D Voxel FTB Village Structures for every procedural Village across the endless world:
 * - Center (dx in -2..2, dz in -2..2): Village Well with cobblestone basin, water source & timber canopy roof
 * - North-West (dx in -11..-5, dz in -10..-4): FTB Blacksmith Forge (contained lava crucible, iron anvil block, crafting table & loot chest)
 * - North-East (dx in 5..10, dz in -10..-5): Arcane Wizard & Guard Tower (multi-story cobblestone/timber spire with enchanting table & Virex crystal crown)
 * - South-West (dx in -10..-4, dz in 4..10): Thermal Workshop Cottage (log pillars, plank walls, glass windows, chest & torch)
 * - South-East (dx in 4..10, dz in 4..10): Irrigated Mystical Farm Plot (log border, central water channel, dirt beds & crop leaves)
 */
function getVillageStructureVoxelAt(
  settlement: WorldSettlement,
  x: number,
  y: number,
  z: number
): TerrainBlockKind | null {
  if (settlement.isMainSpawn) return null;
  const relY = y - settlement.baseY;
  if (relY < 1 || relY > 8) return null;

  const dx = Math.round(x + 0.5 - settlement.centerX);
  const dz = Math.round(z + 0.5 - settlement.centerZ);
  const wallMat: TerrainBlockKind = settlement.isHardVillage ? 'brick' : 'wood_planks';

  // 1) Central Village Well (dx in [-2..2], dz in [-2..2])
  if (Math.abs(dx) <= 2 && Math.abs(dz) <= 2) {
    const ax = Math.abs(dx);
    const az = Math.abs(dz);
    if (relY === 1) {
      if (ax <= 1 && az <= 1) return 'water';
      return 'cobblestone';
    }
    if (relY >= 2 && relY <= 3) {
      if (ax === 2 && az === 2) return 'wood_log';
      return 'air';
    }
    if (relY === 4) {
      if (ax === 0 && az === 0) return 'torch';
      return 'wood_planks';
    }
    return null;
  }

  // 2) North-West FTB Blacksmith Forge (dx in [-11..-5], dz in [-10..-4])
  if (dx >= -11 && dx <= -5 && dz >= -10 && dz <= -4) {
    const lx = dx + 8; // [-3..3]
    const lz = dz + 7; // [-3..3]
    const ax = Math.abs(lx);
    const az = Math.abs(lz);
    // South-East patio & crucibleforge area (lx >= 1, lz >= 0)
    if (relY >= 1 && relY <= 3) {
      // Front doorway at (lx === 0, lz === 3, relY 1..2)
      if (lx === 0 && lz === 3 && relY <= 2) return 'air';
      // Contained Lava Crucible on back-right corner (lx in 1..2, lz in -2..-1)
      if (relY === 1 && lx === 2 && lz === -2) return 'lava';
      if (relY === 1 && ((lx === 1 && lz <= -1) || (lz === -1 && lx >= 1))) return 'brick';
      // Outer walls
      if (ax === 3 || az === 3) {
        if (ax === 3 && az === 3) return 'wood_log';
        if (relY === 2 && (lx === 0 || lz === 0)) return 'glass';
        return 'cobblestone';
      }
      // Interior Blacksmith workstations
      if (relY === 1) {
        if (lx === -2 && lz === -2) return 'chest';
        if (lx === -1 && lz === -2) return 'crafting_table';
        if (lx === 0 && lz === 0) return 'iron_block'; // Blacksmith Anvil
        if (lx === -2 && lz === 2) return 'torch';
      }
      return 'air';
    }
    if (relY === 4) {
      return 'stone';
    }
    if (relY === 5 && ax <= 2 && az <= 2) {
      return 'cobblestone';
    }
    return null;
  }

  // 3) North-East Arcane Wizard & Guard Watchtower (dx in [5..9], dz in [-9..-5])
  if (dx >= 5 && dx <= 9 && dz >= -9 && dz <= -5) {
    const lx = dx - 7; // [-2..2]
    const lz = dz + 7; // [-2..2]
    const ax = Math.abs(lx);
    const az = Math.abs(lz);
    const cheb = Math.max(ax, az);
    if (relY >= 1 && relY <= 6) {
      // Entrance on South face (lx === 0, lz === 2, relY 1..2)
      if (lx === 0 && lz === 2 && relY <= 2) return 'air';
      if (cheb === 2) {
        if (ax === 2 && az === 2) return 'wood_log';
        if ((relY === 3 || relY === 5) && (lx === 0 || lz === 0)) return 'glass';
        return relY >= 5 ? wallMat : 'cobblestone';
      }
      if (relY === 1) {
        if (lx === 0 && lz === 0) {
          return settlement.isHardVillage ? 'mob_spawner' : 'enchanting_table';
        }
        if (lx === 1 && lz === -1) return 'chest';
        if (lx === -1 && lz === 1) return 'torch';
      }
      if (relY === 4) {
        if (lx === 1 && lz === 1) return 'air';
        return 'wood_planks';
      }
      return 'air';
    }
    if (relY === 7) {
      if (ax === 0 && az === 0) return 'crystal_ore';
      if (ax === 2 && az === 2) return 'torch';
      if (cheb === 2 && ((ax + az) % 2 === 0)) return 'cobblestone';
      return 'air';
    }
    return null;
  }

  // 4) South-West Thermal Workshop Cottage (dx in [-9..-5], dz in [5..9])
  if (dx >= -9 && dx <= -5 && dz >= 5 && dz <= 9) {
    const lx = dx + 7; // [-2..2]
    const lz = dz - 7; // [-2..2]
    const ax = Math.abs(lx);
    const az = Math.abs(lz);
    const cheb = Math.max(ax, az);
    if (relY >= 1 && relY <= 3) {
      // Doorway on North face facing central plaza (lx === 0, lz === -2, relY 1..2)
      if (lx === 0 && lz === -2 && relY <= 2) return 'air';
      if (cheb === 2) {
        if (ax === 2 && az === 2) return 'wood_log';
        if (relY === 2 && (lx === 0 || lz === 0)) return 'glass';
        return wallMat;
      }
      if (relY === 1) {
        if (lx === -1 && lz === 1) return 'chest';
        if (lx === 1 && lz === 1) return 'crafting_table';
        if (lx === 1 && lz === -1) return 'torch';
      }
      return 'air';
    }
    if (relY === 4 && cheb <= 2) return 'wood_planks';
    if (relY === 5 && cheb <= 1) return 'wood_log';
    return null;
  }

  // 5) South-East Irrigated Mystical Farm Plot (dx in [4..10], dz in [4..10])
  if (dx >= 4 && dx <= 10 && dz >= 4 && dz <= 10) {
    const lx = dx - 7; // [-3..3]
    const lz = dz - 7; // [-3..3]
    const ax = Math.abs(lx);
    const az = Math.abs(lz);
    if (relY === 1) {
      if (ax === 3 || az === 3) {
        if (ax === 3 && az === 3) return 'torch';
        return 'wood_log';
      }
      if (lx === 0) return 'water';
      return 'dirt';
    }
    if (relY === 2 && ax <= 2 && az <= 2 && lx !== 0) {
      return ((lx + lz) & 1) === 0 ? 'leaves' : 'air';
    }
    return null;
  }

  return null;
}

/**
 * Deterministic surface water ponds across the Overworld wilderness.
 * Lava never spawns on the Overworld surface — Overworld lava is strictly underground!
 */
function getSurfacePoolVoxel(
  seed: number,
  x: number,
  y: number,
  z: number,
  surfaceY: number,
  biomeId: BiomeId
): TerrainBlockKind | null {
  if (y < surfaceY - 2 || y > surfaceY + 2) return null;

  const POOL_REGION = 26;
  const rx = Math.floor(x / POOL_REGION);
  const rz = Math.floor(z / POOL_REGION);
  const roll = hashCoords(seed + 5107, rx, 0, rz);

  const isDryBiome =
    biomeId === 'craggy_highlands' || biomeId === 'mesa_badlands' || biomeId === 'desert_dunes';
  const waterProb = isDryBiome ? 0.18 : 0.34;
  if (roll >= waterProb) {
    return null;
  }

  const hx = hashCoords(seed + 5209, rx, 1, rz);
  const hz = hashCoords(seed + 5303, rx, 2, rz);
  const hr = hashCoords(seed + 5413, rx, 3, rz);
  const px = rx * POOL_REGION + 5 + Math.floor(hx * (POOL_REGION - 10));
  const pz = rz * POOL_REGION + 5 + Math.floor(hz * (POOL_REGION - 10));

  const dx = x - px;
  const dz = z - pz;
  const radius = 2.3 + hr * 1.5;
  if (Math.abs(dx) > radius + 1.5 || Math.abs(dz) > radius + 1.5) return null;

  // Keep Spawn Town, Villages & Landmarks dry and safe
  if (
    getSettlementNear(seed, px + 0.5, pz + 0.5, radius + 3) ||
    getLandmarkBuildNear(seed, px, pz, Math.ceil(radius) + 3)
  ) {
    return null;
  }

  const centerSurf = getSurfaceHeight(seed, px, pz);
  const distSq = (dx * dx + dz * dz) / (radius * radius);
  if (distSq <= 1.0) {
    if (y > centerSurf) return 'air';
    if (y === centerSurf || (y === centerSurf - 1 && distSq <= 0.68)) {
      return 'water';
    }
    if (y === centerSurf - 2) {
      return 'sand';
    }
  } else if (distSq <= 1.38 && y === centerSurf) {
    return 'sand';
  }
  return null;
}

/**
 * Y-level stratified underground resource distribution across the 255-block underground depth.
 * Different ores peak at distinct depth layers (Coal/Copper shallow -> Iron mid -> Gold/Virex deep -> Cobaltite Diamond abyssal).
 */
function getStratifiedUndergroundOre(
  seed: number,
  x: number,
  y: number,
  z: number,
  biomeId: BiomeId
): TerrainBlockKind {
  const r = hashCoords(seed + 313, x, y, z);
  const distFromSpawn = Math.hypot(x, z);
  const frontierMult =
    distFromSpawn > 90 ? 1.35 : distFromSpawn > 40 ? 1.15 : 1.0;

  const diamondMult = biomeId === 'snowy_tundra' ? 1.45 : 1.0;
  const crystalMult =
    biomeId === 'snowy_tundra' ? 1.45 : biomeId === 'dark_forest' ? 1.4 : 1.0;
  const goldMult =
    biomeId === 'desert_dunes' ? 1.55 : biomeId === 'mesa_badlands' ? 1.45 : 1.0;
  const ironMult = biomeId === 'craggy_highlands' ? 1.5 : 1.0;
  const copperMult = biomeId === 'mesa_badlands' ? 1.55 : 1.0;

  // Authentic Minecraft Y-level stratified ore distribution (Diamonds & Deepslate begin at Y <= -14!)
  let diamondW = 0;
  if (y <= -14) {
    diamondW = y <= -40 ? 0.055 : y <= -24 ? 0.038 : 0.022;
    diamondW *= frontierMult * diamondMult;
  }

  let crystalW = 0;
  if (y <= -12 && y >= -246) {
    crystalW = y <= -20 && y >= -160 ? 0.052 : 0.028;
    crystalW *= frontierMult * crystalMult;
  }

  let goldW = 0;
  if (y <= -8 && y >= -220) {
    goldW = y <= -16 && y >= -120 ? 0.058 : 0.026;
    goldW *= frontierMult * goldMult;
  }

  let ironW = 0;
  if (y <= 6 && y >= -165) {
    ironW = y <= -6 && y >= -90 ? 0.095 : 0.05;
    ironW *= ironMult;
  }

  let copperW = 0;
  if (y <= 8 && y >= -95) {
    copperW = y >= -45 ? 0.092 : 0.04;
    copperW *= copperMult;
  }

  let coalW = 0;
  if (y >= -55) {
    coalW = y >= -24 ? 0.11 : 0.055;
  }

  let acc = diamondW;
  if (r < acc) return 'diamond_ore';
  acc += crystalW;
  if (r < acc) return 'crystal_ore';
  acc += goldW;
  if (r < acc) return 'gold_ore';
  acc += ironW;
  if (r < acc) return 'iron_ore';
  acc += copperW;
  if (r < acc) return 'copper_ore';
  acc += coalW;
  if (r < acc) return 'coal_ore';

  // Authentic Minecraft Deepslate layer transition below Y = -14
  if (y <= -16) return 'deepslate';
  if (y <= -14 && hashCoords(seed + 911, x, y, z) < 0.5) return 'deepslate';
  return 'stone';
}

type TreeFloraStyle = 'oak' | 'spruce' | 'cactus' | 'dark_oak';

function getTreeRoot(
  seed: number,
  rx: number,
  rz: number
): { hasTree: boolean; height: number; style: TreeFloraStyle } {
  // Fast grid-spacing filter first (eliminates 96% of coordinates in 2 integer ops)
  if (((rx * 3) % 5 !== 0) || ((rz * 3) % 5 !== 0)) {
    return { hasTree: false, height: 0, style: 'oak' };
  }

  // Keep Main Spawn Town, all far-apart Villages & Wilderness Landmark Builds completely clear of trees
  if (
    getSettlementNear(seed, rx + 0.5, rz + 0.5, 3.0) ||
    getLandmarkBuildNear(seed, rx, rz, 3)
  ) {
    return { hasTree: false, height: 0, style: 'oak' };
  }

  const biomeId = getBiomeIdAt(seed, rx, rz);
  const h = hashCoords(seed + 71, rx, 0, rz);
  const surf = getSurfaceHeight(seed, rx, rz);

  if (biomeId === 'desert_dunes') {
    if (h >= 0.36 || surf < -1) return { hasTree: false, height: 0, style: 'cactus' };
    return { hasTree: true, height: 2 + Math.floor(h * 4), style: 'cactus' };
  }
  if (biomeId === 'mesa_badlands' || biomeId === 'craggy_highlands') {
    if (h >= 0.22 || surf <= 0) return { hasTree: false, height: 0, style: 'oak' };
    return { hasTree: true, height: 4, style: 'oak' };
  }
  if (biomeId === 'snowy_tundra') {
    if (h >= 0.52 || surf <= 0) return { hasTree: false, height: 0, style: 'spruce' };
    return { hasTree: true, height: 5 + Math.floor(h * 3), style: 'spruce' };
  }
  if (biomeId === 'dark_forest') {
    if (h >= 0.74 || surf <= 0) return { hasTree: false, height: 0, style: 'dark_oak' };
    return { hasTree: true, height: 4 + Math.floor(h * 3), style: 'dark_oak' };
  }

  if (h >= 0.56 || surf <= 0) return { hasTree: false, height: 0, style: 'oak' };
  return { hasTree: true, height: 4 + Math.floor(h * 3), style: 'oak' };
}

/**
 * Evaluates 3D voxel geometry for procedural Minecraft-style Wilderness Builds:
 * - Ancient Pyramid Temple (stepped sand & brick pyramid with twin entrance pillars, inner chamber, chest & spawner)
 * - Pillager Watchtower Outpost (multi-story cobblestone & timber tower with arrow windows, battlements, spawner & rooftop chest)
 * - Ruined Arcane Portal Shrine (stone & brick sanctuary platform, iron/crystal/gold portal arch, torches & chest)
 * - Abandoned Miner's Cabin (timber log & plank cabin with glass windows, torch, supply chest & corner ore pile)
 */
function getLandmarkVoxelAt(
  landmark: WorldLandmarkBuild,
  x: number,
  y: number,
  z: number
): TerrainBlockKind | null {
  const dx = x - landmark.centerX;
  const dz = z - landmark.centerZ;
  const relY = y - landmark.baseY;
  const ax = Math.abs(dx);
  const az = Math.abs(dz);
  const cheb = Math.max(ax, az);

  if (relY < 0 || relY > 9 || cheb > landmark.radius) return null;

  if (landmark.kind === 'pyramid_temple') {
    // 9x6x9 Stepped Desert/Brick Pyramid (radius 4: dx, dz in [-4..4])
    if (cheb > 4) return null;
    if (relY === 0) {
      return (ax + az) % 2 === 0 ? 'sand' : 'brick';
    }
    // Front entrance doorway on South face (dz === 4 or 3, dx === 0, relY 1..2)
    if (dx === 0 && dz >= 2 && (relY === 1 || relY === 2)) {
      return 'air';
    }
    // Front flanking sandstone pillars at (dx = ±2, dz = 4, relY 1..3)
    if (ax === 2 && dz === 4 && relY >= 1 && relY <= 3) {
      return relY === 3 ? 'gold_ore' : 'brick';
    }
    const layerLimit = 5 - relY; // relY=1 -> 4, relY=2 -> 3, relY=3 -> 2, relY=4 -> 1, relY=5 -> 0
    if (layerLimit < 0 || cheb > layerLimit) return 'air';
    // Outer stepped pyramid shell
    if (cheb === layerLimit) {
      return relY % 2 === 0 ? 'brick' : 'sand';
    }
    // Hollow interior burial chamber (relY 1..3, cheb < layerLimit)
    if (dx === 0 && dz === 0 && relY === 1) return 'mob_spawner';
    if (dx === 0 && dz === -2 && relY === 1) return 'chest';
    if (ax === 2 && az === 2 && relY === 1) return 'torch';
    return 'air';
  }

  if (landmark.kind === 'watchtower_outpost') {
    // 5x8x5 Pillager / Raider Watchtower Outpost (dx, dz in [-2..2])
    if (cheb > 2) return null;
    if (relY === 0) return 'cobblestone';
    // Ground-floor doorway on +Z face (dx === 0, dz === 2, relY 1..2)
    if (dx === 0 && dz === 2 && (relY === 1 || relY === 2)) return 'air';
    // Tower walls & corner dark-oak pillars (relY 1..5)
    if (relY >= 1 && relY <= 5) {
      if (ax === 2 && az === 2) return 'wood_log';
      if (cheb === 2) {
        // Open arrow-slit windows at relY === 3 (glass must be crafted by players)
        if (relY === 3 && (dx === 0 || dz === 0)) return 'air';
        return relY === 5 ? 'wood_planks' : 'cobblestone';
      }
      // Interior items
      if (relY === 1 && dx === 0 && dz === 0) return 'mob_spawner';
      if (relY === 1 && dx === -1 && dz === -1) return 'chest';
      if (relY === 4) {
        // Upper observation deck floor with ladder gap at (1, 1)
        if (dx === 1 && dz === 1) return 'air';
        return 'wood_planks';
      }
      if (relY === 5 && dx === 0 && dz === -1) return 'chest';
      return 'air';
    }
    // Rooftop crenellated battlements at relY === 6
    if (relY === 6) {
      if (ax === 2 && az === 2) return 'torch';
      if (cheb === 2 && ((ax + az) % 2 === 0)) return 'cobblestone';
      return 'air';
    }
    return 'air';
  }

  if (landmark.kind === 'ruined_portal') {
    // 7x6x7 Authentic Minecraft Ruined Nether Portal (Obsidian arch + Netherrack + Gold Block + Chest)
    if (cheb > 3) return null;
    if (relY === 0) {
      return cheb <= 2 ? 'netherrack' : 'mossy_cobble';
    }
    if (dz === 0 && ax <= 2 && relY >= 1 && relY <= 5) {
      if (relY === 1 || relY === 5 || ax === 2) {
        if (relY === 5 && dx === 2) return 'air';
        if (relY === 5 && dx === 0) return 'gold_ore';
        return 'obsidian';
      }
      return 'air';
    }
    // Shrine offering chest & corner torches in front of portal
    if (relY === 1) {
      if (dx === 1 && dz === 2) return 'chest';
      if (ax === 2 && az === 2) return 'torch';
    }
    return 'air';
  }

  // landmark.kind === 'miners_cabin' (5x5x5 Log & Plank Miner's Cabin + Ore Cache)
  if (cheb > 2) return null;
  if (relY === 0) return 'cobblestone';
  if (dx === 0 && dz === 2 && (relY === 1 || relY === 2)) return 'air';
  if (relY >= 1 && relY <= 3) {
    if (ax === 2 && az === 2) return 'wood_log';
    if (cheb === 2) {
      if (relY === 2 && (dx === 0 || dz === 0) && dz !== 2) return 'air';
      return 'wood_planks';
    }
    if (relY === 1) {
      if (dx === -1 && dz === -1) return 'chest';
      if (dx === 1 && dz === -1) return 'iron_ore';
      if (dx === 1 && dz === 0) return 'coal_ore';
      if (dx === -1 && dz === 1) return 'torch';
    }
    return 'air';
  }
  if (relY === 4) {
    return cheb <= 2 ? 'wood_planks' : 'air';
  }
  if (relY === 5) {
    return cheb <= 1 ? 'wood_log' : 'air';
  }
  return 'air';
}

export function getBaseVoxel(
  seed: number,
  x: number,
  y: number,
  z: number,
  mapType: WorldMapType = 'standard',
  precomputedSurfaceY?: number
): TerrainBlockKind {
  if (y < WORLD_MIN_Y || y > WORLD_MAX_Y) return 'air';
  if (mapType === 'lobby') {
    return getLobbyVoxelAt(x, y, z);
  }
  if (mapType === 'oneblock') {
    return getOneBlockVoxelAt(x, y, z);
  }
  if (mapType === 'skyblock') {
    return getSkyblockVoxelAt(seed, x, y, z);
  }
  if (y === WORLD_MIN_Y) return 'bedrock';

  const surfaceY = precomputedSurfaceY ?? getSurfaceHeight(seed, x, z, mapType);
  const biomeId = getBiomeIdAt(seed, x, z);

  // Fast deep-underground path (skips all surface landmark, town & tree checks for 511-block height performance!)
  if (y < surfaceY - 12) {
    // Underground Mob Spawner Dungeon Chambers (found between -72 and -6)
    if (y >= -75) {
      const sp = getNaturalSpawnerNear(seed, x, z);
      if (sp && !sp.isSurfaceLandmark) {
        const dx = x - sp.x;
        const dy = y - sp.y;
        const dz = z - sp.z;
        if (Math.abs(dx) <= 2 && Math.abs(dz) <= 2 && dy >= -1 && dy <= 3) {
          if (dx === 0 && dy === 0 && dz === 0) return 'mob_spawner';
          if (dx === 1 && dy === 0 && dz === 1) return 'chest';
          if (dy === -1) return 'cobblestone';
          if (dy === 3) return 'stone';
          const isWall = Math.abs(dx) === 2 || Math.abs(dz) === 2;
          if (isWall) {
            if (dx === 2 && dz === 0 && (dy === 0 || dy === 1)) return 'air';
            return 'cobblestone';
          }
          return 'air';
        }
        if (dx === 3 && Math.abs(dz) <= 1 && (dy === 0 || dy === 1)) {
          return 'air';
        }
      }
    }

    // Abandoned timber-arch mineshafts & FTB Virex Crystal Geodes
    const mineshaftOrGeode = getUndergroundMineshaftOrGeodeVoxel(seed, x, y, z, surfaceY);
    if (mineshaftOrGeode !== null) return mineshaftOrGeode;

    // Random underground lava pools & water aquifer pockets across varying underground Y levels
    const poolVoxel = getUndergroundPoolVoxel(seed, x, y, z, surfaceY);
    if (poolVoxel !== null) return poolVoxel;

    // Multi-layer 3D underground caves (with deep abyssal lava lakes near bedrock!)
    if (isNaturalCaveAir(seed, x, y, z, surfaceY)) {
      if (y <= WORLD_MIN_Y + 14) return 'lava';
      return 'air';
    }

    return getStratifiedUndergroundOre(seed, x, y, z, biomeId);
  }

  // Check if coordinate lies inside a procedural 3D FTB Village Building (Blacksmith, Wizard Tower, Workshop, Well, Farm)
  const nearVillage = getSettlementNear(seed, x + 0.5, z + 0.5, 0);
  if (nearVillage && !nearVillage.isMainSpawn && y > nearVillage.baseY && y <= nearVillage.baseY + 8) {
    const vv = getVillageStructureVoxelAt(nearVillage, x, y, z);
    if (vv !== null) {
      return vv;
    }
  }

  // Check if coordinate lies inside a procedural Wilderness Build (Pyramid, Watchtower, Ruined Portal, Miner's Cabin)
  const landmark = getLandmarkBuildNear(seed, x, z, 0);
  if (landmark && y >= landmark.baseY && y <= landmark.baseY + 8) {
    const lv = getLandmarkVoxelAt(landmark, x, y, z);
    if (lv !== null) {
      return lv;
    }
  }

  // Natural recessed surface water ponds & volcanic surface lava pools
  const surfacePool = getSurfacePoolVoxel(seed, x, y, z, surfaceY, biomeId);
  if (surfacePool !== null) {
    return surfacePool;
  }

  // Natural low-lying valley water fill (y = 0..-1) in verdant/taiga/darkwood basins outside settlements
  if (
    y > surfaceY &&
    y <= 0 &&
    (biomeId === 'emerald_plains' || biomeId === 'dark_forest' || biomeId === 'snowy_tundra') &&
    !getSettlementNear(seed, x + 0.5, z + 0.5, 2)
  ) {
    return 'water';
  }

  // Above surface: procedural Biome Trees, Spruce Pines, Dark Roofed Canopies & Desert Cacti
  if (y > surfaceY) {
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        const rx = x + dx;
        const rz = z + dz;
        const tree = getTreeRoot(seed, rx, rz);
        if (!tree.hasTree) continue;
        const rootSurface = getSurfaceHeight(seed, rx, rz);
        const relY = y - rootSurface;

        if (tree.style === 'cactus') {
          if (dx === 0 && dz === 0 && relY >= 1 && relY <= tree.height) {
            return 'cactus';
          }
          continue;
        }

        if (dx === 0 && dz === 0 && relY >= 1 && relY <= tree.height) {
          if (tree.style === 'spruce') return 'spruce_log';
          if (tree.style === 'oak' && (rx + rz) % 3 === 0) return 'birch_log';
          return 'wood_log';
        }

        if (tree.style === 'spruce') {
          // Conical Spruce Pine needle tiers
          if (relY >= 2 && relY <= tree.height + 1) {
            const dist = Math.abs(dx) + Math.abs(dz);
            if (relY === tree.height + 1 && dist === 0) return 'spruce_leaves';
            if (relY === tree.height && dist <= 1) return 'spruce_leaves';
            if (relY < tree.height && dist <= (relY % 2 === 0 ? 2 : 1) && !(Math.abs(dx) === 2 && Math.abs(dz) === 2)) {
              return 'spruce_leaves';
            }
          }
          continue;
        }

        const canopyBottom = tree.height - 1;
        const canopyTop = tree.height + 1;
        if (relY >= canopyBottom && relY <= canopyTop) {
          const dist = Math.abs(dx) + Math.abs(dz);
          if (tree.style === 'dark_oak' && relY === canopyTop && dx === 0 && dz === 0) {
            return 'crystal_ore'; // Glowing Mystic Shroomlight crown in Dark Roofed Forest
          }
          if (relY === canopyTop && dist <= (tree.style === 'dark_oak' ? 2 : 1)) return 'leaves';
          if (relY < canopyTop && dist <= 2 && !(tree.style !== 'dark_oak' && Math.abs(dx) === 2 && Math.abs(dz) === 2)) {
            return 'leaves';
          }
        }
      }
    }
    // Natural wild tall grass tufts on grass blocks (broken by players or Farmers for Wheat Seeds)
    if (
      y === surfaceY + 1 &&
      surfaceY > 0 &&
      (biomeId === 'emerald_plains' || biomeId === 'dark_forest') &&
      !getSettlementNear(seed, x + 0.5, z + 0.5, 2)
    ) {
      const grassRoll = hashCoords(seed + 733, x, y, z);
      if (grassRoll < 0.085) {
        return 'tall_grass';
      }
    }
    return 'air';
  }

  // Surface layer: Main Spawn Town Plaza, Peaceful Villages, Hard Raid Strongholds & 6 Minecraft Biomes
  if (y === surfaceY) {
    const settlement = getSettlementNear(seed, x + 0.5, z + 0.5, 0);
    if (settlement) {
      const dx = Math.round(x + 0.5 - settlement.centerX);
      const dz = Math.round(z + 0.5 - settlement.centerZ);
      const dist = Math.hypot(x + 0.5 - settlement.centerX, z + 0.5 - settlement.centerZ);
      if (settlement.isMainSpawn) {
        if (Math.abs(dx) <= 3 && Math.abs(dz) <= 3) {
          if (Math.abs(dx) === 3 || Math.abs(dz) === 3) return 'cobblestone';
          return 'stone';
        }
        if (Math.abs(dx) <= 1 || Math.abs(dz) <= 1) {
          return 'cobblestone';
        }
        if (dist >= settlement.radius - 1.35) {
          return 'cobblestone';
        }
        return 'grass';
      } else if (settlement.isHardVillage) {
        // Hard Raid Village fortified brick & cobblestone courtyard
        if (Math.abs(dx) <= 3 && Math.abs(dz) <= 3) {
          return (Math.abs(dx) + Math.abs(dz)) % 2 === 0 ? 'brick' : 'cobblestone';
        }
        if (Math.abs(dx) <= 1 || Math.abs(dz) <= 1 || dist >= settlement.radius - 1.4) {
          return 'brick';
        }
        return 'cobblestone';
      } else {
        // Peaceful Village cobblestone square & crossroads
        if (Math.abs(dx) <= 2 && Math.abs(dz) <= 2) {
          return 'cobblestone';
        }
        if (Math.abs(dx) <= 1 || Math.abs(dz) <= 1) {
          return 'cobblestone';
        }
        return 'grass';
      }
    }

    const surfRoll = hashCoords(seed + 409, x, y, z);
    if (biomeId === 'desert_dunes') {
      return surfRoll < 0.06 && surfaceY >= 3 ? 'brick' : 'sand';
    }
    if (biomeId === 'mesa_badlands') {
      if (surfRoll < 0.055) return 'copper_ore';
      if (surfRoll < 0.085 && surfaceY >= 3) return 'gold_ore';
      return (surfaceY + Math.abs(x + z)) % 3 === 0 ? 'sand' : 'brick';
    }
    if (biomeId === 'snowy_tundra') {
      if (surfaceY >= 4) {
        return surfRoll < 0.45 ? 'iron_block' : 'stone';
      }
      if (surfaceY >= 2) {
        return surfRoll < 0.3 ? 'iron_block' : 'stone';
      }
      return surfaceY <= 0 ? 'cobblestone' : 'grass';
    }
    if (biomeId === 'craggy_highlands') {
      if (surfRoll < 0.06) return 'iron_ore';
      if (surfRoll < 0.12) return 'coal_ore';
      if (surfRoll < 0.16) return 'copper_ore';
      return surfaceY >= 2 || surfRoll < 0.65 ? 'stone' : 'cobblestone';
    }
    if (biomeId === 'dark_forest') {
      if (surfRoll < 0.07) return 'cobblestone';
      return surfaceY <= 0 ? 'sand' : 'grass';
    }

    if (surfaceY <= 0) return 'sand';
    return 'grass';
  }

  // Sub-surface soil (biome-stratified)
  if (y >= surfaceY - 2) {
    const settlement = getSettlementNear(seed, x + 0.5, z + 0.5, 0);
    if (settlement) return 'stone';
    if (biomeId === 'desert_dunes') return y === surfaceY - 2 ? 'sandstone' : 'sand';
    if (biomeId === 'mesa_badlands') return y % 2 === 0 ? 'brick' : 'sandstone';
    if (biomeId === 'craggy_highlands' || biomeId === 'snowy_tundra') return 'stone';
    return surfaceY <= 0 ? 'sand' : 'dirt';
  }

  // Underground Mob Spawner Dungeon Chambers (authentic Minecraft Mossy Cobble + Spawner + Chest!)
  const sp = getNaturalSpawnerNear(seed, x, z);
  if (sp && !sp.isSurfaceLandmark) {
    const dx = x - sp.x;
    const dy = y - sp.y;
    const dz = z - sp.z;
    if (Math.abs(dx) <= 2 && Math.abs(dz) <= 2 && dy >= -1 && dy <= 3) {
      if (dx === 0 && dy === 0 && dz === 0) {
        return 'mob_spawner';
      }
      if (dx === 1 && dy === 0 && dz === 1) {
        return 'chest';
      }
      if (dy === -1) {
        return (dx + dz) % 2 === 0 ? 'mossy_cobble' : 'cobblestone';
      }
      if (dy === 3) {
        return 'stone';
      }
      const isWall = Math.abs(dx) === 2 || Math.abs(dz) === 2;
      if (isWall) {
        if (dx === 2 && dz === 0 && (dy === 0 || dy === 1)) {
          return 'air';
        }
        return (dx + dy + dz) % 3 === 0 ? 'mossy_cobble' : 'cobblestone';
      }
      return 'air';
    }
    // Small natural cave vestibule connecting right outside the dungeon doorway
    if (dx === 3 && Math.abs(dz) <= 1 && (dy === 0 || dy === 1)) {
      return 'air';
    }
  }

  // Random shallow underground lava/water pools (-12..surfaceY-7)
  const shallowPool = getUndergroundPoolVoxel(seed, x, y, z, surfaceY);
  if (shallowPool !== null) {
    return shallowPool;
  }

  // Natural underground caves
  if (isNaturalCaveAir(seed, x, y, z, surfaceY)) {
    return 'air';
  }

  return getStratifiedUndergroundOre(seed, x, y, z, biomeId);
}

export function isWithinWorldBounds(x: number, y: number, z: number): boolean {
  return (
    x >= WORLD_MIN_XZ &&
    x <= WORLD_MAX_XZ &&
    z >= WORLD_MIN_XZ &&
    z <= WORLD_MAX_XZ &&
    y >= WORLD_MIN_Y &&
    y <= WORLD_MAX_Y
  );
}

/**
 * Deterministic subsurface ore sample for Mekanism Digital Miner at (mx, mz) based on mineCursor.
 * Deploying Digital Miners further out in the frontier yields higher proportions of rare ores.
 */
export function sampleAutoMinerDrop(
  seed: number,
  mx: number,
  mz: number,
  cursor: number,
  dimensionId: 'overworld' | 'nether' | 'twilight' = 'overworld'
): ResourceItemId {
  const r = hashCoords(seed + 911, mx, cursor % 240, mz);
  const dist = Math.hypot(mx, mz);
  const rareBonus = dist > 90 ? 0.06 : dist > 40 ? 0.03 : 0;

  if (dimensionId === 'nether') {
    if (r < 0.24) return 'brimstone_ore';
    if (r < 0.44) return 'gold_ore';
    if (r < 0.60) return 'crystal_ore';
    if (r < 0.78) return 'iron_ore';
    return 'coal';
  }
  if (dimensionId === 'twilight') {
    if (r < 0.24) return 'twilight_crystal';
    if (r < 0.42) return 'diamond';
    if (r < 0.62) return 'crystal_ore';
    if (r < 0.80) return 'gold_ore';
    return 'iron_ore';
  }

  if (r < 0.08 + rareBonus) return 'uranium_ore'; // Nuclear Fission Uranium
  if (r < 0.19 + rareBonus) return 'diamond'; // Osmium / Diamond
  if (r < 0.33 + rareBonus * 1.5) return 'crystal_ore'; // Certus Quartz Ore
  if (r < 0.48 + rareBonus * 1.8) return 'gold_ore';
  if (r < 0.67) return 'iron_ore';
  if (r < 0.85) return 'copper_ore';
  return 'coal';
}

/**
 * Dimension-aware surface height:
 * - Overworld delegates straight to getSurfaceHeight (plus flat boss arena at 56, -44)
 * - Brimstone Nether: volcanic basalt plateaus & obsidian boss arena at (44, 44)
 * - Arcane Twilight: luminous emerald hills & crystal boss arena at (-44, 44)
 */
export function getDimensionSurfaceHeight(
  seed: number,
  x: number,
  z: number,
  dimensionId: DimensionId = 'overworld',
  mapType: WorldMapType = 'standard'
): number {
  if (isVoidMapType(mapType) && dimensionId === 'overworld') {
    return getSurfaceHeight(seed, x, z, mapType);
  }
  if (dimensionId === 'overworld') {
    const bossDist = Math.hypot(x - 56, z + 44);
    if (bossDist <= 10) return 1;
    return getSurfaceHeight(seed, x, z, mapType);
  }

  const s = (seed % 773) * 0.09;
  if (dimensionId === 'nether') {
    if (Math.hypot(x, z) <= 10 || Math.hypot(x - 28, z + 28) <= 11) return 1;
    const n1 = Math.sin((x + s) * 0.12) * Math.cos((z - s) * 0.12) * 2.5;
    const n2 = Math.sin((x * 0.25 + z * 0.21) * 0.65) * 1.2;
    return Math.max(-2, Math.min(6, Math.round(1 + n1 + n2)));
  }

  if (dimensionId === 'the_end' || dimensionId === 'chaos_island') {
    // Floating End Stone / Obsidian Chaos main island (radius 34) over the Void
    const r = Math.hypot(x, z);
    if (r > 34) return -256;
    const h = Math.round(2 - (r / 34) * 1.8 + Math.sin(x * 0.15) * Math.cos(z * 0.15) * 0.9);
    return Math.max(0, Math.min(4, h));
  }

  // Twilight Forest
  if (Math.hypot(x, z) <= 10 || Math.hypot(x + 44, z - 44) <= 11) return 2;
  const t1 = Math.sin((x - s) * 0.09) * Math.cos((z + s) * 0.09) * 3.1;
  const t2 = Math.cos((x * 0.19 - z * 0.17) * 0.7) * 1.3;
  return Math.max(-1, Math.min(7, Math.round(2 + t1 + t2)));
}

export function getDimensionBaseVoxel(
  seed: number,
  x: number,
  y: number,
  z: number,
  dimensionId: DimensionId = 'overworld',
  mapType: WorldMapType = 'standard',
  precomputedSurfaceY?: number
): TerrainBlockKind {
  if (mapType === 'lobby') {
    return getLobbyVoxelAt(x, y, z);
  }
  if (mapType === 'oneblock' && dimensionId === 'overworld') {
    return getOneBlockVoxelAt(x, y, z);
  }
  if (mapType === 'skyblock' && dimensionId === 'overworld') {
    return getSkyblockVoxelAt(seed, x, y, z);
  }
  if (dimensionId === 'overworld') {
    const bossDist = Math.hypot(x - 56, z + 44);
    if (bossDist <= 9.5) {
      if (y === WORLD_MIN_Y) return 'bedrock';
      if (y > 1) return 'air';
      if (y === 1) return bossDist >= 8.2 ? 'deepslate' : 'stone';
      if (y > WORLD_MIN_Y) return 'deepslate';
    }
    return getBaseVoxel(seed, x, y, z, mapType, precomputedSurfaceY);
  }

  if (y < WORLD_MIN_Y || y > WORLD_MAX_Y) return 'air';

  // THE END: Floating End Stone Main Island + 8 Obsidian Pillars with Glowstone Crystals + Exit Bedrock Fountain
  if (dimensionId === 'the_end') {
    const r = Math.hypot(x, z);
    if (r > 35 || y < -8 || y > 22) return 'air';
    const surf = precomputedSurfaceY ?? getDimensionSurfaceHeight(seed, x, z, 'the_end');
    // Central Exit Bedrock Fountain at (0, 0)
    if (r <= 3.2 && y >= surf && y <= surf + 3) {
      if (r <= 0.8 && y <= surf + 3) return 'bedrock';
      if (y === surf && r <= 2.8) return 'bedrock';
      if (y === surf + 1 && r >= 2.1 && r <= 2.9) return 'bedrock';
      if (y === surf + 2 && r <= 1.1) return 'torch';
      return 'air';
    }
    // 8 Ring Obsidian Pillars at radius 18 topped with End Crystal Glowstone
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const px = Math.round(Math.cos(ang) * 18);
      const pz = Math.round(Math.sin(ang) * 18);
      const pd = Math.max(Math.abs(x - px), Math.abs(z - pz));
      if (pd <= 1) {
        const pillarH = 9 + (i % 4) * 3;
        if (y >= surf && y <= surf + pillarH) return 'obsidian';
        if (y === surf + pillarH + 1 && x === px && z === pz) return 'glowstone';
      }
    }
    if (y > surf) return 'air';
    const bottomY = Math.round(-6 + (r / 35) * 6);
    if (y < bottomY) return 'air';
    return 'end_stone';
  }

  // OUTER END CHAOS ISLAND: Obsidian & End Stone crater with 4 tall Obsidian Shield Crystal Pillars
  if (dimensionId === 'chaos_island') {
    const r = Math.hypot(x, z);
    if (r > 35 || y < -8 || y > 24) return 'air';
    const surf = precomputedSurfaceY ?? getDimensionSurfaceHeight(seed, x, z, 'chaos_island');
    // 4 Cardinal Chaos Crystal Obsidian Pillars at radius 17
    const chaosPillars: Array<[number, number]> = [
      [17, 0],
      [-17, 0],
      [0, 17],
      [0, -17],
    ];
    for (const [px, pz] of chaosPillars) {
      const pd = Math.max(Math.abs(x - px), Math.abs(z - pz));
      if (pd <= 1 && y >= surf && y <= surf + 11) {
        return 'obsidian';
      }
    }
    if (y > surf) return 'air';
    const bottomY = Math.round(-6 + (r / 35) * 6);
    if (y < bottomY) return 'air';
    // Obsidian outer crater ring + Draconium crystal veins beneath center
    if (r > 24 || (r < 6 && y === surf)) return 'obsidian';
    if (y === surf - 1 && (Math.abs(x * 7 + z * 13) % 19 === 0)) return 'crystal_ore';
    return 'end_stone';
  }

  if (y === WORLD_MIN_Y) return 'bedrock';

  const surfaceY = precomputedSurfaceY ?? getDimensionSurfaceHeight(seed, x, z, dimensionId);

  if (dimensionId === 'nether') {
    if (y > surfaceY) {
      if (y <= 0 && Math.hypot(x, z) > 11 && Math.hypot(x - 28, z + 28) > 11) {
        return 'lava';
      }
      // Nether Glowstone clusters & Nether Brick Fortress columns
      if (Math.hypot(x, z) > 12 && Math.hypot(x - 28, z + 28) > 12) {
        if ((x * 7) % 11 === 0 && (z * 7) % 11 === 0) {
          const h = hashCoords(seed + 1103, x, 0, z);
          const topY = surfaceY + 4 + Math.floor(h * 5);
          if (h < 0.48 && y <= topY) {
            return y === topY ? 'glowstone' : 'brick';
          }
        }
      }
      return 'air';
    }
    if (y === surfaceY) {
      if (Math.hypot(x, z) <= 5 || Math.hypot(x - 28, z + 28) <= 8) return 'brick';
      const surfRoll = hashCoords(seed + 1217, x, y, z);
      if (surfRoll < 0.06) return 'gold_ore';
      if (surfRoll < 0.1) return 'glowstone';
      return 'netherrack';
    }
    if (y >= surfaceY - 2) return 'netherrack';
    const netherPool = getUndergroundPoolVoxel(seed + 881, x, y, z, surfaceY);
    if (netherPool !== null) return netherPool === 'water' ? 'lava' : netherPool;
    const r = hashCoords(seed + 1319, x, y, z);
    if (y <= -18 && r < 0.08) return 'diamond_ore';
    if (y <= -10 && r < 0.16) return 'crystal_ore';
    if (r < 0.25) return 'gold_ore';
    if (r < 0.34) return 'coal_ore';
    return 'netherrack';
  }

  // Twilight Forest
  if (y > surfaceY) {
    if (Math.hypot(x, z) > 11 && Math.hypot(x + 44, z - 44) > 12) {
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          const rx = x + dx;
          const rz = z + dz;
          if ((rx * 3) % 7 !== 0 || (rz * 3) % 7 !== 0) continue;
          const h = hashCoords(seed + 2207, rx, 0, rz);
          if (h >= 0.45) continue;
          const rootY = getDimensionSurfaceHeight(seed, rx, rz, 'twilight');
          const height = 5 + Math.floor(h * 4);
          const relY = y - rootY;
          if (dx === 0 && dz === 0 && relY >= 1 && relY <= height) return 'wood_log';
          if (relY >= height - 1 && relY <= height + 1) {
            const dist = Math.abs(dx) + Math.abs(dz);
            if (relY === height + 1 && dist <= 1) return 'crystal_ore';
            if (relY < height + 1 && dist <= 2 && !(Math.abs(dx) === 2 && Math.abs(dz) === 2)) {
              return 'leaves';
            }
          }
        }
      }
    }
    return 'air';
  }
  if (y === surfaceY) {
    if (Math.hypot(x, z) <= 5 || Math.hypot(x + 44, z - 44) <= 8) return 'stone';
    const surfRoll = hashCoords(seed + 2411, x, y, z);
    if (surfRoll < 0.06) return 'crystal_ore';
    return 'grass';
  }
  if (y >= surfaceY - 2) return 'dirt';
  const r = hashCoords(seed + 2557, x, y, z);
  if (r < 0.09) return 'crystal_ore';
  if (r < 0.16) return 'diamond_ore';
  if (r < 0.24) return 'gold_ore';
  if (r < 0.34) return 'iron_ore';
  return 'stone';
}

/**
 * Authentic Minecraft Light-Level Estimator (0..15):
 * Combines sky illumination (time of day + underground depth) with nearby placed light emitters
 * (Torches = 14, Glowstone / Lava / Fire / Redstone Lamp = 15) to drive mob spawning & HUD readout.
 */
export function computeLightLevelAt(
  seed: number,
  x: number,
  y: number,
  z: number,
  voxelDeltas: Record<string, { x: number; y: number; z: number; kind: TerrainBlockKind; powered?: boolean }>,
  isNight: boolean,
  dimensionId: DimensionId = 'overworld',
  mapType: WorldMapType = 'standard'
): number {
  const bx = Math.floor(x);
  const by = Math.floor(y);
  const bz = Math.floor(z);

  let skyLight = 0;
  if (dimensionId === 'overworld') {
    const surf = getDimensionSurfaceHeight(seed, bx, bz, 'overworld', mapType);
    if (by >= surf) {
      skyLight = isNight ? 4 : 15;
    } else {
      // Underground cave darkness: sky light drops sharply with depth below surface
      const depth = surf - by;
      skyLight = Math.max(0, (isNight ? 3 : 12) - depth * 3);
    }
  } else if (dimensionId === 'nether') {
    skyLight = 6;
  } else if (dimensionId === 'the_end') {
    skyLight = 7;
  } else {
    skyLight = 7;
  }

  let blockLight = 0;
  for (const d of Object.values(voxelDeltas)) {
    let emit = 0;
    if (d.kind === 'torch') emit = 14;
    else if (d.kind === 'glowstone' || d.kind === 'lava' || d.kind === 'fire') emit = 15;
    else if (d.kind === 'redstone_lamp' && d.powered) emit = 15;
    if (emit === 0) continue;
    const manhattan = Math.abs(d.x - bx) + Math.abs(d.y - by) + Math.abs(d.z - bz);
    if (manhattan < emit) {
      const level = emit - manhattan;
      if (level > blockLight) blockLight = level;
      if (blockLight >= 15) break;
    }
  }

  return Math.max(skyLight, blockLight);
}

