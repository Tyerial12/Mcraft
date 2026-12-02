import type {
  BonsaiSaplingId,
  BonsaiSoilTier,
  MachineKind,
  ResourceItemId,
  SieveInputKind,
  SieveMeshTier,
} from '../types/game.ts';
import type { CraftRecipe, ItemMetadata, MachineSpec, SmeltRecipe } from './catalog.ts';

// =============================================================================
// 1. EX NIHILO SIEVE MESH TIERS & DROP TABLES
// =============================================================================

export interface SieveMeshSpec {
  tier: SieveMeshTier;
  itemId: ResourceItemId;
  name: string;
  color: string;
  speedMult: number;
  bonusRolls: number;
  summary: string;
}

export const SIEVE_MESH_SPECS: Record<SieveMeshTier, SieveMeshSpec> = {
  string: {
    tier: 'string',
    itemId: 'mesh_string',
    name: 'String Mesh',
    color: '#e2e8f0',
    speedMult: 1.0,
    bonusRolls: 0,
    summary: 'Starter Ex Nihilo mesh — extracts Pebbles, Coal, Copper, Iron & Seeds.',
  },
  flint: {
    tier: 'flint',
    itemId: 'mesh_flint',
    name: 'Flint Stiffened Mesh',
    color: '#94a3b8',
    speedMult: 1.3,
    bonusRolls: 1,
    summary: 'Reinforced mesh — unlocks Gold, Lapis, Redstone & higher ore yields.',
  },
  iron: {
    tier: 'iron',
    itemId: 'mesh_iron',
    name: 'Iron Heavy Mesh',
    color: '#cbd5e1',
    speedMult: 1.7,
    bonusRolls: 2,
    summary: 'Industrial mesh — unlocks Diamond, Crystal Shards, Blaze & Ancient Spores.',
  },
  diamond: {
    tier: 'diamond',
    itemId: 'mesh_diamond',
    name: 'Diamond Precision Mesh',
    color: '#38bdf8',
    speedMult: 2.3,
    bonusRolls: 3,
    summary: 'Master FTB mesh — unlocks Uranium Ore, Inferium Essence & rich Diamond yields.',
  },
};

export const SIEVE_MESH_ORDER: readonly SieveMeshTier[] = ['string', 'flint', 'iron', 'diamond'];

export interface SieveDropEntry {
  itemId: ResourceItemId;
  chance: number; // 0..1 probability per sift roll
  qtyMin: number;
  qtyMax: number;
  minMesh: SieveMeshTier;
}

export const SIEVE_DROP_TABLES: Record<SieveInputKind, SieveDropEntry[]> = {
  dirt: [
    { itemId: 'stone_pebble', chance: 0.9, qtyMin: 2, qtyMax: 4, minMesh: 'string' },
    { itemId: 'wheat_seeds', chance: 0.45, qtyMin: 1, qtyMax: 2, minMesh: 'string' },
    { itemId: 'oak_sapling', chance: 0.22, qtyMin: 1, qtyMax: 1, minMesh: 'string' },
    { itemId: 'carrot', chance: 0.16, qtyMin: 1, qtyMax: 1, minMesh: 'flint' },
    { itemId: 'potato', chance: 0.16, qtyMin: 1, qtyMax: 1, minMesh: 'flint' },
    { itemId: 'ancient_spores', chance: 0.12, qtyMin: 1, qtyMax: 1, minMesh: 'iron' },
    { itemId: 'inferium_essence', chance: 0.18, qtyMin: 1, qtyMax: 2, minMesh: 'diamond' },
  ],
  gravel: [
    { itemId: 'coal', chance: 0.55, qtyMin: 1, qtyMax: 2, minMesh: 'string' },
    { itemId: 'iron_ore', chance: 0.48, qtyMin: 1, qtyMax: 2, minMesh: 'string' },
    { itemId: 'copper_ore', chance: 0.42, qtyMin: 1, qtyMax: 2, minMesh: 'string' },
    { itemId: 'gold_ore', chance: 0.26, qtyMin: 1, qtyMax: 1, minMesh: 'flint' },
    { itemId: 'lapis_lazuli', chance: 0.24, qtyMin: 1, qtyMax: 2, minMesh: 'flint' },
    { itemId: 'diamond', chance: 0.14, qtyMin: 1, qtyMax: 1, minMesh: 'iron' },
    { itemId: 'aether_crystal', chance: 0.16, qtyMin: 1, qtyMax: 2, minMesh: 'iron' },
    { itemId: 'uranium_ore', chance: 0.14, qtyMin: 1, qtyMax: 1, minMesh: 'diamond' },
  ],
  sand: [
    { itemId: 'iron_ore', chance: 0.35, qtyMin: 1, qtyMax: 2, minMesh: 'string' },
    { itemId: 'copper_ore', chance: 0.38, qtyMin: 1, qtyMax: 2, minMesh: 'string' },
    { itemId: 'gold_ore', chance: 0.28, qtyMin: 1, qtyMax: 1, minMesh: 'flint' },
    { itemId: 'aether_crystal', chance: 0.22, qtyMin: 1, qtyMax: 2, minMesh: 'flint' },
    { itemId: 'ancient_spores', chance: 0.2, qtyMin: 1, qtyMax: 1, minMesh: 'iron' },
    { itemId: 'uranium_ore', chance: 0.12, qtyMin: 1, qtyMax: 1, minMesh: 'diamond' },
    { itemId: 'inferium_essence', chance: 0.22, qtyMin: 1, qtyMax: 2, minMesh: 'diamond' },
  ],
  dust: [
    { itemId: 'bonemeal', chance: 0.55, qtyMin: 1, qtyMax: 3, minMesh: 'string' },
    { itemId: 'redstone', chance: 0.48, qtyMin: 1, qtyMax: 3, minMesh: 'string' },
    { itemId: 'gunpowder', chance: 0.3, qtyMin: 1, qtyMax: 2, minMesh: 'flint' },
    { itemId: 'mana_crystal', chance: 0.24, qtyMin: 1, qtyMax: 2, minMesh: 'flint' },
    { itemId: 'blaze_rod', chance: 0.22, qtyMin: 1, qtyMax: 2, minMesh: 'iron' },
    { itemId: 'inferium_essence', chance: 0.28, qtyMin: 1, qtyMax: 2, minMesh: 'diamond' },
  ],
  soul_sand: [
    { itemId: 'brimstone_ore', chance: 0.72, qtyMin: 1, qtyMax: 3, minMesh: 'string' },
    { itemId: 'bone', chance: 0.4, qtyMin: 1, qtyMax: 2, minMesh: 'string' },
    { itemId: 'blaze_rod', chance: 0.26, qtyMin: 1, qtyMax: 2, minMesh: 'flint' },
    { itemId: 'monster_essence', chance: 0.22, qtyMin: 1, qtyMax: 2, minMesh: 'iron' },
    { itemId: 'drop_of_evil', chance: 0.1, qtyMin: 1, qtyMax: 1, minMesh: 'diamond' },
  ],
  crushed_netherrack: [
    { itemId: 'brimstone_ore', chance: 0.65, qtyMin: 1, qtyMax: 2, minMesh: 'string' },
    { itemId: 'gold_ore', chance: 0.38, qtyMin: 1, qtyMax: 2, minMesh: 'flint' },
    { itemId: 'blaze_rod', chance: 0.34, qtyMin: 1, qtyMax: 2, minMesh: 'flint' },
    { itemId: 'blazegold_ingot', chance: 0.14, qtyMin: 1, qtyMax: 1, minMesh: 'iron' },
    { itemId: 'uranium_ore', chance: 0.18, qtyMin: 1, qtyMax: 1, minMesh: 'diamond' },
  ],
};

export function meshTierRank(tier: SieveMeshTier): number {
  return tier === 'diamond' ? 3 : tier === 'iron' ? 2 : tier === 'flint' ? 1 : 0;
}

export function getUnlockedSieveDrops(
  inputKind: SieveInputKind,
  meshTier: SieveMeshTier
): SieveDropEntry[] {
  const rank = meshTierRank(meshTier);
  return (SIEVE_DROP_TABLES[inputKind] || []).filter((e) => meshTierRank(e.minMesh) <= rank);
}

export function rollSieveDrops(
  inputKind: SieveInputKind,
  meshTier: SieveMeshTier,
  seedNum: number,
  extraBonusRolls = 0
): Partial<Record<ResourceItemId, number>> {
  const table = getUnlockedSieveDrops(inputKind, meshTier);
  const spec = SIEVE_MESH_SPECS[meshTier];
  const out: Partial<Record<ResourceItemId, number>> = {};
  const totalPasses = 1 + Math.max(0, Math.floor(spec.bonusRolls * 0.5) + extraBonusRolls);
  let state = Math.abs(Math.floor(seedNum * 1103515245 + 12345)) || 97;
  const nextRand = (): number => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return (state % 10000) / 10000;
  };

  for (let pass = 0; pass < totalPasses; pass++) {
    for (const entry of table) {
      const bonusChance = Math.min(0.95, entry.chance * (1 + meshTierRank(meshTier) * 0.12));
      if (nextRand() < bonusChance) {
        const span = Math.max(1, entry.qtyMax - entry.qtyMin + 1);
        const qty = entry.qtyMin + Math.floor(nextRand() * span);
        out[entry.itemId] = (out[entry.itemId] || 0) + qty;
      }
    }
  }
  // Always guarantee at least 1 drop so sifting feels crisp and rewarding
  if (Object.keys(out).length === 0 && table.length > 0) {
    const fallback = table[0]!;
    out[fallback.itemId] = fallback.qtyMin;
  }
  return out;
}

// =============================================================================
// 2. OAK & STONE BARREL COMPOSTING + COBBLE GEN + BONSAI SPECS
// =============================================================================

export const BARREL_COMPOST_VALUES: Partial<Record<ResourceItemId, number>> = {
  leaves: 15,
  oak_sapling: 20,
  apple: 25,
  wheat: 20,
  wheat_seeds: 12,
  carrot: 20,
  potato: 20,
  mystic_herb: 25,
  silkworm: 30,
};

export interface CobbleGenTierSpec {
  tier: 1 | 2 | 3 | 4;
  name: string;
  cobblePerSec: number;
  upgradeCoins: number;
  upgradeItems: { itemId: ResourceItemId; qty: number }[];
  color: string;
}

export const COBBLE_GEN_TIERS: readonly CobbleGenTierSpec[] = [
  {
    tier: 1,
    name: 'Tier I — Stone Basin',
    cobblePerSec: 1,
    upgradeCoins: 0,
    upgradeItems: [],
    color: '#94a3b8',
  },
  {
    tier: 2,
    name: 'Tier II — Iron Thermal Core',
    cobblePerSec: 3,
    upgradeCoins: 220,
    upgradeItems: [
      { itemId: 'iron_ingot', qty: 12 },
      { itemId: 'glass', qty: 6 },
    ],
    color: '#e2e8f0',
  },
  {
    tier: 3,
    name: 'Tier III — Gold Pressure Manifold',
    cobblePerSec: 8,
    upgradeCoins: 650,
    upgradeItems: [
      { itemId: 'gold_ingot', qty: 12 },
      { itemId: 'obsidian', qty: 6 },
    ],
    color: '#f59e0b',
  },
  {
    tier: 4,
    name: 'Tier IV — Diamond Hyper-Extruder',
    cobblePerSec: 16,
    upgradeCoins: 1800,
    upgradeItems: [
      { itemId: 'diamond', qty: 8 },
      { itemId: 'obsidian', qty: 12 },
    ],
    color: '#38bdf8',
  },
];

export interface BonsaiSoilSpec {
  tier: BonsaiSoilTier;
  name: string;
  speedMult: number;
  yieldBonus: number;
  upgradeItem: ResourceItemId | null;
  upgradeQty: number;
  color: string;
}

export const BONSAI_SOIL_SPECS: Record<BonsaiSoilTier, BonsaiSoilSpec> = {
  dirt: {
    tier: 'dirt',
    name: 'Packed Dirt Soil',
    speedMult: 1.0,
    yieldBonus: 0,
    upgradeItem: null,
    upgradeQty: 0,
    color: '#92400e',
  },
  grass: {
    tier: 'grass',
    name: 'Enriched Mossy Soil',
    speedMult: 1.45,
    yieldBonus: 1,
    upgradeItem: 'bonemeal',
    upgradeQty: 8,
    color: '#22c55e',
  },
  inferium: {
    tier: 'inferium',
    name: 'Inferium Farmland',
    speedMult: 2.1,
    yieldBonus: 2,
    upgradeItem: 'inferium_essence',
    upgradeQty: 12,
    color: '#84cc16',
  },
  supremium: {
    tier: 'supremium',
    name: 'Supremium Growth Soil',
    speedMult: 3.2,
    yieldBonus: 3,
    upgradeItem: 'supremium_essence',
    upgradeQty: 2,
    color: '#ef4444',
  },
};

export const BONSAI_SOIL_ORDER: readonly BonsaiSoilTier[] = [
  'dirt',
  'grass',
  'inferium',
  'supremium',
];

export interface BonsaiSaplingSpec {
  id: BonsaiSaplingId;
  name: string;
  primaryDrop: ResourceItemId;
  primaryQty: number;
  secondaryDrop: ResourceItemId;
  secondaryQty: number;
  bonusDrop: ResourceItemId;
  canopyColor: string;
}

export const BONSAI_SAPLING_SPECS: Record<BonsaiSaplingId, BonsaiSaplingSpec> = {
  oak_sapling: {
    id: 'oak_sapling',
    name: 'Classic Oak Bonsai',
    primaryDrop: 'wood_log',
    primaryQty: 3,
    secondaryDrop: 'leaves',
    secondaryQty: 2,
    bonusDrop: 'oak_sapling',
    canopyColor: '#22c55e',
  },
  inferium_essence: {
    id: 'inferium_essence',
    name: 'Inferium Essence Bonsai',
    primaryDrop: 'inferium_essence',
    primaryQty: 3,
    secondaryDrop: 'wood_log',
    secondaryQty: 2,
    bonusDrop: 'mystic_herb',
    canopyColor: '#84cc16',
  },
  prudentium_essence: {
    id: 'prudentium_essence',
    name: 'Prudentium Arcane Bonsai',
    primaryDrop: 'prudentium_essence',
    primaryQty: 2,
    secondaryDrop: 'mana_crystal',
    secondaryQty: 1,
    bonusDrop: 'inferium_essence',
    canopyColor: '#10b981',
  },
  supremium_essence: {
    id: 'supremium_essence',
    name: 'Supremium Apex Bonsai',
    primaryDrop: 'supremium_essence',
    primaryQty: 1,
    secondaryDrop: 'imperium_essence',
    secondaryQty: 1,
    bonusDrop: 'diamond',
    canopyColor: '#ef4444',
  },
};

// =============================================================================
// 3. FLOATING SATELLITE ISLANDS (4 PER SKYBLOCK SECTOR)
// =============================================================================

export type SatelliteIslandKind =
  | 'nether_spire'
  | 'ore_asteroid'
  | 'mystical_grove'
  | 'cursed_sanctum';

export interface SatelliteIslandSpec {
  kind: SatelliteIslandKind;
  name: string;
  dx: number; // Offset from island sector center X
  dz: number; // Offset from island sector center Z
  deckY: number;
  radius: number;
  colorHex: string;
  directionLabel: string;
  summary: string;
}

export const SKYBLOCK_SATELLITE_ISLANDS: readonly SatelliteIslandSpec[] = [
  {
    kind: 'nether_spire',
    name: 'Nether Spire Isle',
    dx: 0,
    dz: -34,
    deckY: 3,
    radius: 5,
    colorHex: '#f97316',
    directionLabel: 'North (34m)',
    summary: 'Floating volcanic crag with Obsidian, Lava Pool, Quartz & Blaze Loot Chest.',
  },
  {
    kind: 'ore_asteroid',
    name: 'Sky Ore Asteroid',
    dx: 34,
    dz: 0,
    deckY: 2,
    radius: 5,
    colorHex: '#38bdf8',
    directionLabel: 'East (34m)',
    summary: 'Dense mineral asteroid studded with Iron, Gold, Diamond & Crystal veins.',
  },
  {
    kind: 'mystical_grove',
    name: 'Mystical Grove Isle',
    dx: 0,
    dz: 34,
    deckY: 2,
    radius: 5,
    colorHex: '#10b981',
    directionLabel: 'South (34m)',
    summary: 'Lush floating sanctuary with Giant Oak, Water Spring & Ancient Essence Chest.',
  },
  {
    kind: 'cursed_sanctum',
    name: 'Ancient Cursed Sanctum',
    dx: -34,
    dz: 0,
    deckY: 1,
    radius: 5,
    colorHex: '#a855f7',
    directionLabel: 'West (34m)',
    summary: 'Dark obsidian crypt with Cursed Earth altar, Spawner & Boss Relic Chest.',
  },
];

// =============================================================================
// 4. SKYBLOCK MACHINE SPECS, ITEMS, CRAFT RECIPES & MARKET ENTRIES
// =============================================================================

export const SKYBLOCK_MACHINE_SPECS: Partial<Record<MachineKind, MachineSpec>> = {
  oak_barrel: {
    kind: 'oak_barrel',
    name: 'Ex Nihilo Oak Barrel',
    modSuite: 'Ex Nihilo Skyblock',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 12,
    buyPrice: 45,
    placeCostCoins: 0,
    description:
      'Composts Leaves, Saplings & Food into Dirt. Also mixes Water + Dust → Clay and Water + Ancient Spores → Witch Water.',
  },
  stone_barrel: {
    kind: 'stone_barrel',
    name: 'Ex Nihilo Stone Barrel',
    modSuite: 'Ex Nihilo Skyblock',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 8,
    buyPrice: 110,
    placeCostCoins: 0,
    description:
      'Heat-proof stone basin: mix Lava + Water → Obsidian, or Witch Water + Sand → Soul Sand without melting.',
  },
  cobble_generator: {
    kind: 'cobble_generator',
    name: 'Tiered Cobblestone Generator',
    modSuite: 'Ex Nihilo Skyblock',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 180,
    placeCostCoins: 0,
    description:
      'Zero-power compact lava/water extruder. Generates 1–16 Cobblestone/sec (upgradeable T1 → T4) and exports via Item Pipes or ME.',
  },
  auto_hammer: {
    kind: 'auto_hammer',
    name: 'Powered Auto-Hammer',
    modSuite: 'Ex Nihilo Skyblock',
    generationKw: 0,
    consumeKw: 22,
    batteryCapacity: 4800,
    cycleSeconds: 2.2,
    buyPrice: 420,
    placeCostCoins: 0,
    description:
      'Automatically pulverizes Cobblestone → Gravel → Sand → Dust (or Netherrack → Crushed Netherrack) from Pipes or ME Storage.',
  },
  auto_sieve: {
    kind: 'auto_sieve',
    name: 'Powered Heavy Auto-Sieve',
    modSuite: 'Ex Nihilo Skyblock',
    generationKw: 0,
    consumeKw: 32,
    batteryCapacity: 6400,
    cycleSeconds: 2.5,
    buyPrice: 680,
    placeCostCoins: 0,
    description:
      'GF-powered Ex Nihilo sifter. Socket String, Flint, Iron, or Diamond Meshes to continuously sift Gravel, Sand, Dust & Soul Sand.',
  },
  bonsai_pot: {
    kind: 'bonsai_pot',
    name: 'Hopping Bonsai Pot',
    modSuite: 'Bonsai Skyblock',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 7,
    buyPrice: 240,
    placeCostCoins: 0,
    description:
      'Zero-power miniature sky tree planter! Socket Oak or Mystical Saplings + Soil upgrades to auto-harvest Wood, Leaves, Saplings & Essence.',
  },
};

export const SKYBLOCK_ITEMS: Partial<Record<ResourceItemId, ItemMetadata>> = {
  wooden_crook: {
    id: 'wooden_crook',
    name: 'Wooden Crook',
    shortName: 'Crook',
    category: 'utility',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#a16207',
    accentColor: '#fbbf24',
    sellPrice: 4,
    description:
      'Classic Ex Nihilo Skyblock tool. Hold when breaking Leaves for 2× Sapling drops and Silkworms!',
  },
  bone_crook: {
    id: 'bone_crook',
    name: 'Reinforced Bone Crook',
    shortName: 'Bone Crook',
    category: 'utility',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#f1f5f9',
    accentColor: '#cbd5e1',
    sellPrice: 18,
    description:
      'Upgraded Ex Nihilo Crook with triple Sapling & Silkworm drop rates from Leaves.',
  },
  silkworm: {
    id: 'silkworm',
    name: 'Silkworm',
    shortName: 'Silkworm',
    category: 'resource',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#fef08a',
    accentColor: '#facc15',
    sellPrice: 6,
    description:
      'Dropped from Leaves with a Crook. Use on Leaves to infest them and harvest String for String Meshes, or compost in an Oak Barrel.',
  },
  stone_pebble: {
    id: 'stone_pebble',
    name: 'Stone Pebble',
    shortName: 'Pebble',
    category: 'resource',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#94a3b8',
    accentColor: '#cbd5e1',
    sellPrice: 1,
    description:
      'Right-click Grass or Dirt with an empty hand (or sift Dirt) to gather Pebbles. Craft 4 Stone Pebbles → 1 Cobblestone.',
  },
  diamond_hammer: {
    id: 'diamond_hammer',
    name: 'Diamond Hammer',
    shortName: 'Dia Hammer',
    category: 'utility',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#38bdf8',
    accentColor: '#0ea5e9',
    sellPrice: 140,
    description:
      'Apex Ex Nihilo hand hammer with +100% yield when crushing Cobble → Gravel → Sand → Dust.',
  },
  clay_ball: {
    id: 'clay_ball',
    name: 'Wet Clay Ball',
    shortName: 'Clay',
    category: 'resource',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#94a3b8',
    accentColor: '#64748b',
    sellPrice: 5,
    description:
      'Made in an Oak Barrel by mixing Water + Dust. Combine with Bonemeal to make Porcelain Clay.',
  },
  porcelain_clay: {
    id: 'porcelain_clay',
    name: 'Porcelain Clay',
    shortName: 'Porcelain',
    category: 'resource',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#e2e8f0',
    accentColor: '#f8fafc',
    sellPrice: 12,
    description:
      'High-temperature ceramic blend (Clay + Bonemeal) used to mold Ex Nihilo Lava Crucibles and Bonsai Pots.',
  },
  mesh_string: {
    id: 'mesh_string',
    name: 'String Sieve Mesh',
    shortName: 'String Mesh',
    category: 'resource',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#e2e8f0',
    accentColor: '#fbbf24',
    sellPrice: 16,
    description: 'Tier 1 Sieve Mesh — install in a Sieve or Auto-Sieve to sift Gravel, Sand & Dust.',
  },
  mesh_flint: {
    id: 'mesh_flint',
    name: 'Flint Sieve Mesh',
    shortName: 'Flint Mesh',
    category: 'resource',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#94a3b8',
    accentColor: '#cbd5e1',
    sellPrice: 48,
    description:
      'Tier 2 Sieve Mesh — unlocks Gold, Lapis, Redstone & faster sifting in Sieves.',
  },
  mesh_iron: {
    id: 'mesh_iron',
    name: 'Iron Sieve Mesh',
    shortName: 'Iron Mesh',
    category: 'resource',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#cbd5e1',
    accentColor: '#f8fafc',
    sellPrice: 135,
    description:
      'Tier 3 Sieve Mesh — unlocks Diamonds, Crystal Shards, Blaze Powder & Ancient Spores.',
  },
  mesh_diamond: {
    id: 'mesh_diamond',
    name: 'Diamond Sieve Mesh',
    shortName: 'Dia Mesh',
    category: 'resource',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#38bdf8',
    accentColor: '#22d3ee',
    sellPrice: 420,
    description:
      'Tier 4 Master Sieve Mesh — unlocks Uranium Ore, Inferium Essence, Drops of Evil & 2.3× speed.',
  },
  crushed_netherrack: {
    id: 'crushed_netherrack',
    name: 'Crushed Netherrack',
    shortName: 'Crush Nether',
    category: 'block',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#991b1b',
    accentColor: '#f97316',
    sellPrice: 8,
    description:
      'Pulverized volcanic stone sifted for Nether Quartz, Gold, Blaze Powder, Blazegold & Uranium.',
  },
  soul_sand: {
    id: 'soul_sand',
    name: 'Soul Sand',
    shortName: 'Soul Sand',
    category: 'block',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#573b26',
    accentColor: '#a855f7',
    sellPrice: 14,
    description:
      'Crafted in a Stone/Oak Barrel by soaking Sand in Witch Water. Sift for Quartz, Blaze & Drops of Evil.',
  },
  ancient_spores: {
    id: 'ancient_spores',
    name: 'Ancient Spores',
    shortName: 'Spores',
    category: 'resource',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#a855f7',
    accentColor: '#c084fc',
    sellPrice: 24,
    description:
      'Rare Ex Nihilo spores sifted from Dirt or Sand. Add to Water in a Barrel to brew Witch Water.',
  },
  drop_of_evil: {
    id: 'drop_of_evil',
    name: 'Drop of Evil',
    shortName: 'Drop of Evil',
    category: 'resource',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#7e22ce',
    accentColor: '#ef4444',
    sellPrice: 120,
    description:
      'Dark relic dropped by Skyblock mobs or sifted from Soul Sand. Crafts Cursed Earth for high-speed Mob Farms.',
  },
  witch_water_bucket: {
    id: 'witch_water_bucket',
    name: 'Witch Water Bucket',
    shortName: 'Witch Water',
    category: 'utility',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#7c3aed',
    accentColor: '#a855f7',
    sellPrice: 45,
    description:
      'Enchanted violet fluid brewed in a Barrel. Reacts with Sand → Soul Sand and empowers Cursed rituals.',
  },
  oak_barrel: {
    id: 'oak_barrel',
    name: 'Ex Nihilo Oak Barrel',
    shortName: 'Oak Barrel',
    category: 'machine',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#b45309',
    accentColor: '#fbbf24',
    sellPrice: 22,
    placeableKind: 'oak_barrel',
    description: SKYBLOCK_MACHINE_SPECS.oak_barrel!.description,
  },
  stone_barrel: {
    id: 'stone_barrel',
    name: 'Ex Nihilo Stone Barrel',
    shortName: 'Stone Barrel',
    category: 'machine',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#64748b',
    accentColor: '#f97316',
    sellPrice: 55,
    placeableKind: 'stone_barrel',
    description: SKYBLOCK_MACHINE_SPECS.stone_barrel!.description,
  },
  cobble_generator: {
    id: 'cobble_generator',
    name: 'Tiered Cobblestone Generator',
    shortName: 'Cobble Gen',
    category: 'machine',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#475569',
    accentColor: '#38bdf8',
    sellPrice: 90,
    placeableKind: 'cobble_generator',
    description: SKYBLOCK_MACHINE_SPECS.cobble_generator!.description,
  },
  auto_hammer: {
    id: 'auto_hammer',
    name: 'Powered Auto-Hammer',
    shortName: 'Auto-Hammer',
    category: 'machine',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#334155',
    accentColor: '#f59e0b',
    sellPrice: 210,
    placeableKind: 'auto_hammer',
    description: SKYBLOCK_MACHINE_SPECS.auto_hammer!.description,
  },
  auto_sieve: {
    id: 'auto_sieve',
    name: 'Powered Heavy Auto-Sieve',
    shortName: 'Auto-Sieve',
    category: 'machine',
    modSuite: 'Ex Nihilo Skyblock',
    color: '#1e293b',
    accentColor: '#38bdf8',
    sellPrice: 340,
    placeableKind: 'auto_sieve',
    description: SKYBLOCK_MACHINE_SPECS.auto_sieve!.description,
  },
  bonsai_pot: {
    id: 'bonsai_pot',
    name: 'Hopping Bonsai Pot',
    shortName: 'Bonsai Pot',
    category: 'machine',
    modSuite: 'Bonsai Skyblock',
    color: '#92400e',
    accentColor: '#22c55e',
    sellPrice: 120,
    placeableKind: 'bonsai_pot',
    description: SKYBLOCK_MACHINE_SPECS.bonsai_pot!.description,
  },
};

export const SKYBLOCK_CRAFT_RECIPES: CraftRecipe[] = [
  {
    id: 'sb_cobble_from_pebbles',
    name: 'Cobblestone (from Stone Pebbles)',
    modSuite: 'Ex Nihilo Skyblock',
    category: 'primitive',
    outputId: 'cobblestone',
    outputQty: 1,
    inputs: [{ itemId: 'stone_pebble', qty: 4 }],
  },
  {
    id: 'sb_wooden_crook',
    name: 'Wooden Crook',
    modSuite: 'Ex Nihilo Skyblock',
    category: 'primitive',
    outputId: 'wooden_crook',
    outputQty: 1,
    inputs: [{ itemId: 'wood_planks', qty: 4 }],
  },
  {
    id: 'sb_bone_crook',
    name: 'Reinforced Bone Crook',
    modSuite: 'Ex Nihilo Skyblock',
    category: 'primitive',
    outputId: 'bone_crook',
    outputQty: 1,
    inputs: [
      { itemId: 'bone', qty: 4 },
      { itemId: 'string', qty: 2 },
    ],
  },
  {
    id: 'sb_string_from_silkworms',
    name: 'Harvest Silk String (from Silkworm)',
    modSuite: 'Ex Nihilo Skyblock',
    category: 'primitive',
    outputId: 'string',
    outputQty: 3,
    inputs: [
      { itemId: 'silkworm', qty: 1 },
      { itemId: 'leaves', qty: 3 },
    ],
  },
  {
    id: 'sb_diamond_hammer',
    name: 'Diamond Hammer',
    modSuite: 'Ex Nihilo Skyblock',
    category: 'mekanism',
    outputId: 'diamond_hammer',
    outputQty: 1,
    inputs: [
      { itemId: 'diamond', qty: 3 },
      { itemId: 'wood_log', qty: 2 },
    ],
  },
  {
    id: 'sb_porcelain_clay',
    name: 'Porcelain Clay',
    modSuite: 'Ex Nihilo Skyblock',
    category: 'primitive',
    outputId: 'porcelain_clay',
    outputQty: 2,
    inputs: [
      { itemId: 'clay_ball', qty: 2 },
      { itemId: 'bonemeal', qty: 2 },
    ],
  },
  {
    id: 'sb_crucible_porcelain',
    name: 'Fired Crucible (Porcelain)',
    modSuite: 'Ex Nihilo Skyblock',
    category: 'primitive',
    outputId: 'crucible',
    outputQty: 1,
    inputs: [{ itemId: 'porcelain_clay', qty: 6 }],
  },
  {
    id: 'sb_mesh_string',
    name: 'String Sieve Mesh',
    modSuite: 'Ex Nihilo Skyblock',
    category: 'primitive',
    outputId: 'mesh_string',
    outputQty: 1,
    inputs: [
      { itemId: 'string', qty: 6 },
      { itemId: 'wood_planks', qty: 2 },
    ],
  },
  {
    id: 'sb_mesh_flint',
    name: 'Flint Sieve Mesh',
    modSuite: 'Ex Nihilo Skyblock',
    category: 'primitive',
    outputId: 'mesh_flint',
    outputQty: 1,
    inputs: [
      { itemId: 'mesh_string', qty: 1 },
      { itemId: 'gravel', qty: 6 },
      { itemId: 'coal', qty: 4 },
    ],
  },
  {
    id: 'sb_mesh_iron',
    name: 'Iron Sieve Mesh',
    modSuite: 'Ex Nihilo Skyblock',
    category: 'mekanism',
    outputId: 'mesh_iron',
    outputQty: 1,
    inputs: [
      { itemId: 'mesh_flint', qty: 1 },
      { itemId: 'iron_ingot', qty: 8 },
    ],
  },
  {
    id: 'sb_mesh_diamond',
    name: 'Diamond Sieve Mesh',
    modSuite: 'Ex Nihilo Skyblock',
    category: 'mekanism',
    outputId: 'mesh_diamond',
    outputQty: 1,
    inputs: [
      { itemId: 'mesh_iron', qty: 1 },
      { itemId: 'diamond', qty: 6 },
    ],
  },
  {
    id: 'sb_oak_barrel',
    name: 'Ex Nihilo Oak Barrel',
    modSuite: 'Ex Nihilo Skyblock',
    category: 'primitive',
    outputId: 'oak_barrel',
    outputQty: 1,
    inputs: [
      { itemId: 'wood_planks', qty: 6 },
      { itemId: 'wood_log', qty: 1 },
    ],
  },
  {
    id: 'sb_stone_barrel',
    name: 'Ex Nihilo Stone Barrel',
    modSuite: 'Ex Nihilo Skyblock',
    category: 'primitive',
    outputId: 'stone_barrel',
    outputQty: 1,
    inputs: [
      { itemId: 'stone', qty: 6 },
      { itemId: 'cobblestone', qty: 4 },
    ],
  },
  {
    id: 'sb_cobble_generator',
    name: 'Tiered Cobblestone Generator',
    modSuite: 'Ex Nihilo Skyblock',
    category: 'primitive',
    outputId: 'cobble_generator',
    outputQty: 1,
    inputs: [
      { itemId: 'cobblestone', qty: 12 },
      { itemId: 'glass', qty: 4 },
      { itemId: 'water_bucket', qty: 1 },
      { itemId: 'lava_bucket', qty: 1 },
    ],
  },
  {
    id: 'sb_auto_hammer',
    name: 'Powered Auto-Hammer',
    modSuite: 'Ex Nihilo Skyblock',
    category: 'mekanism',
    outputId: 'auto_hammer',
    outputQty: 1,
    inputs: [
      { itemId: 'iron_hammer', qty: 1 },
      { itemId: 'iron_ingot', qty: 8 },
      { itemId: 'redstone', qty: 6 },
      { itemId: 'copper_ingot', qty: 6 },
    ],
  },
  {
    id: 'sb_auto_sieve',
    name: 'Powered Heavy Auto-Sieve',
    modSuite: 'Ex Nihilo Skyblock',
    category: 'mekanism',
    outputId: 'auto_sieve',
    outputQty: 1,
    inputs: [
      { itemId: 'sieve', qty: 1 },
      { itemId: 'iron_ingot', qty: 10 },
      { itemId: 'redstone', qty: 8 },
      { itemId: 'glass', qty: 4 },
    ],
  },
  {
    id: 'sb_bonsai_pot',
    name: 'Hopping Bonsai Pot',
    modSuite: 'Bonsai Skyblock',
    category: 'forestry',
    outputId: 'bonsai_pot',
    outputQty: 1,
    inputs: [
      { itemId: 'porcelain_clay', qty: 4 },
      { itemId: 'hopper', qty: 1 },
      { itemId: 'dirt', qty: 2 },
    ],
  },
  {
    id: 'sb_crushed_netherrack',
    name: 'Crushed Netherrack (Blaze Infused)',
    modSuite: 'Ex Nihilo Skyblock',
    category: 'primitive',
    outputId: 'crushed_netherrack',
    outputQty: 2,
    inputs: [
      { itemId: 'cobblestone', qty: 2 },
      { itemId: 'blaze_rod', qty: 1 },
    ],
  },
  {
    id: 'sb_cursed_earth_ritual',
    name: 'Cursed Earth (Drop of Evil)',
    modSuite: 'Ex Nihilo Skyblock',
    category: 'mekanism',
    outputId: 'cursed_earth',
    outputQty: 4,
    inputs: [
      { itemId: 'dirt', qty: 4 },
      { itemId: 'drop_of_evil', qty: 1 },
    ],
  },
];

export const SKYBLOCK_SMELT_RECIPES: SmeltRecipe[] = [
  {
    id: 'smelt_clay_brick',
    name: 'Clay Ball → Masonry Brick',
    modSuite: 'Ex Nihilo Skyblock',
    inputId: 'clay_ball',
    inputQty: 2,
    outputId: 'brick',
    outputQty: 1,
  },
];

// =============================================================================
// 5. DEDICATED 6-CHAPTER FTB SKYBLOCK QUEST BOOK
// =============================================================================

export interface SkyblockQuestChapterMeta {
  id: 'chapter_1' | 'chapter_2' | 'chapter_3' | 'chapter_4' | 'chapter_5' | 'chapter_6';
  title: string;
  subtitle: string;
  color: string;
}

export const SKYBLOCK_QUEST_CHAPTERS: SkyblockQuestChapterMeta[] = [
  {
    id: 'chapter_1',
    title: 'Ch 1 · One Tree, One Dirt',
    subtitle: 'Crook leaves, breed Silkworms, compost Dirt & craft your first Cobblestone',
    color: '#22c55e',
  },
  {
    id: 'chapter_2',
    title: 'Ch 2 · Ex Nihilo Sieving & Barrels',
    subtitle: 'Hammers, String → Diamond Meshes, Wet Clay & Fired Crucibles',
    color: '#f59e0b',
  },
  {
    id: 'chapter_3',
    title: 'Ch 3 · Lava, Obsidian & Cobble Gen',
    subtitle: 'Melt Lava in Crucibles, Stone Barrels & Tiered Cobblestone Generators',
    color: '#f97316',
  },
  {
    id: 'chapter_4',
    title: 'Ch 4 · Sky Automation, Bonsai & Mobs',
    subtitle: 'Auto-Hammers, Auto-Sieves, Hopping Bonsai Pots & Cursed Earth Farms',
    color: '#38bdf8',
  },
  {
    id: 'chapter_5',
    title: 'Ch 5 · Satellite Isles & Mystical Agri',
    subtitle: 'Bridge to floating Void Isles, Growth Accelerators, AE2 & Nuclear Power',
    color: '#a855f7',
  },
  {
    id: 'chapter_6',
    title: 'Ch 6 · Sky Factory Infinity Endgame',
    subtitle: 'Void Miners, Singularities, Antimatter & the FTB Infinity Star',
    color: '#ec4899',
  },
];
