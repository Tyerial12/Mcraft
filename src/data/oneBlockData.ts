import type { OneBlockState, ResourceItemId, TerrainBlockKind } from '../types/game.ts';

export const ONEBLOCK_ORIGIN = { x: 0, y: 1, z: 0 } as const;

export interface OneBlockPhaseSpec {
  phase: number; // 1..10
  title: string;
  shortTitle: string;
  minBlocks: number;
  nextPhaseBlocks: number | null;
  accentColor: string;
  description: string;
  blockWeights: Array<{ kind: TerrainBlockKind; weight: number }>;
  bonusDrops: Array<{ itemId: ResourceItemId; qty: number; chance: number }>;
  chestLootPool: Array<{ itemId: ResourceItemId; qty: number }>;
}

export const ONEBLOCK_PHASES: OneBlockPhaseSpec[] = [
  {
    phase: 1,
    title: 'Phase 1 · Plains & Timber',
    shortTitle: 'Plains & Timber',
    minBlocks: 0,
    nextPhaseBlocks: 30,
    accentColor: '#22c55e',
    description: 'Grass, dirt, oak & birch timber, clay gravel, and starter survival seeds.',
    blockWeights: [
      { kind: 'grass', weight: 28 },
      { kind: 'dirt', weight: 22 },
      { kind: 'wood_log', weight: 24 },
      { kind: 'birch_log', weight: 10 },
      { kind: 'leaves', weight: 8 },
      { kind: 'sand', weight: 8 },
    ],
    bonusDrops: [
      { itemId: 'oak_sapling', qty: 1, chance: 0.16 },
      { itemId: 'wheat_seeds', qty: 2, chance: 0.18 },
      { itemId: 'apple', qty: 1, chance: 0.12 },
      { itemId: 'rubber_resin', qty: 1, chance: 0.14 },
    ],
    chestLootPool: [
      { itemId: 'wood_planks', qty: 16 },
      { itemId: 'oak_sapling', qty: 4 },
      { itemId: 'bread', qty: 6 },
      { itemId: 'torch', qty: 12 },
      { itemId: 'water_bucket', qty: 1 },
    ],
  },
  {
    phase: 2,
    title: 'Phase 2 · Stone & Coal Cavern',
    shortTitle: 'Stone & Coal',
    minBlocks: 30,
    nextPhaseBlocks: 70,
    accentColor: '#94a3b8',
    description: 'Cobblestone, deep stone, coal seams, gravel, and your first iron ore veins.',
    blockWeights: [
      { kind: 'stone', weight: 30 },
      { kind: 'cobblestone', weight: 20 },
      { kind: 'coal_ore', weight: 22 },
      { kind: 'gravel', weight: 12 },
      { kind: 'iron_ore', weight: 10 },
      { kind: 'wood_log', weight: 6 },
    ],
    bonusDrops: [
      { itemId: 'coal', qty: 2, chance: 0.25 },
      { itemId: 'flint', qty: 1, chance: 0.15 },
      { itemId: 'clay_ball', qty: 2, chance: 0.16 },
      { itemId: 'tin_ore', qty: 1, chance: 0.15 },
    ],
    chestLootPool: [
      { itemId: 'cobblestone', qty: 24 },
      { itemId: 'coal', qty: 14 },
      { itemId: 'iron_ore', qty: 6 },
      { itemId: 'furnace', qty: 1 },
      { itemId: 'lava_bucket', qty: 1 },
    ],
  },
  {
    phase: 3,
    title: 'Phase 3 · IC2 Copper, Tin & Iron',
    shortTitle: 'IC2 Metals',
    minBlocks: 70,
    nextPhaseBlocks: 120,
    accentColor: '#f59e0b',
    description: 'IndustrialCraft 2 metals, rubber tree resin, copper, tin, and iron veins.',
    blockWeights: [
      { kind: 'copper_ore', weight: 28 },
      { kind: 'iron_ore', weight: 26 },
      { kind: 'stone', weight: 18 },
      { kind: 'coal_ore', weight: 14 },
      { kind: 'wood_log', weight: 10 },
      { kind: 'gravel', weight: 4 },
    ],
    bonusDrops: [
      { itemId: 'rubber_resin', qty: 2, chance: 0.34 },
      { itemId: 'tin_ore', qty: 2, chance: 0.28 },
      { itemId: 'copper_ore', qty: 1, chance: 0.22 },
      { itemId: 'redstone', qty: 2, chance: 0.16 },
    ],
    chestLootPool: [
      { itemId: 'copper_ingot', qty: 10 },
      { itemId: 'tin_ingot', qty: 8 },
      { itemId: 'rubber_bar', qty: 12 },
      { itemId: 'electronic_circuit', qty: 2 },
      { itemId: 'power_cable', qty: 8 },
    ],
  },
  {
    phase: 4,
    title: 'Phase 4 · Thermal & Redstone',
    shortTitle: 'Thermal & Redstone',
    minBlocks: 120,
    nextPhaseBlocks: 180,
    accentColor: '#ef4444',
    description: 'Gold seams, Redstone flux, Lapis, and Thermal Expansion / Applied Energistics quartz.',
    blockWeights: [
      { kind: 'iron_ore', weight: 22 },
      { kind: 'copper_ore', weight: 18 },
      { kind: 'gold_ore', weight: 20 },
      { kind: 'crystal_ore', weight: 18 },
      { kind: 'deepslate', weight: 12 },
      { kind: 'stone', weight: 10 },
    ],
    bonusDrops: [
      { itemId: 'redstone', qty: 3, chance: 0.35 },
      { itemId: 'lapis_lazuli', qty: 2, chance: 0.25 },
      { itemId: 'certus_quartz', qty: 2, chance: 0.24 },
      { itemId: 'flux_dust', qty: 2, chance: 0.16 },
    ],
    chestLootPool: [
      { itemId: 'gold_ingot', qty: 8 },
      { itemId: 'redstone', qty: 18 },
      { itemId: 'certus_quartz', qty: 10 },
      { itemId: 'machine_frame', qty: 2 },
      { itemId: 'copper_coil', qty: 4 },
    ],
  },
  {
    phase: 5,
    title: 'Phase 5 · Desert, Oil & Foundry',
    shortTitle: 'Desert & Foundry',
    minBlocks: 180,
    nextPhaseBlocks: 250,
    accentColor: '#eab308',
    description: 'Sandstone, cactus, seared brick foundry materials, gold, and obsidian pockets.',
    blockWeights: [
      { kind: 'sandstone', weight: 24 },
      { kind: 'sand', weight: 16 },
      { kind: 'brick', weight: 16 },
      { kind: 'gold_ore', weight: 18 },
      { kind: 'obsidian', weight: 14 },
      { kind: 'coal_ore', weight: 12 },
    ],
    bonusDrops: [
      { itemId: 'seared_brick', qty: 3, chance: 0.26 },
      { itemId: 'steel_plate', qty: 1, chance: 0.18 },
      { itemId: 'bronze_ingot', qty: 2, chance: 0.22 },
      { itemId: 'zinc_ingot', qty: 2, chance: 0.2 },
    ],
    chestLootPool: [
      { itemId: 'steel_plate', qty: 6 },
      { itemId: 'bronze_ingot', qty: 10 },
      { itemId: 'obsidian', qty: 8 },
      { itemId: 'seared_brick', qty: 16 },
      { itemId: 'advanced_circuit', qty: 2 },
    ],
  },
  {
    phase: 6,
    title: 'Phase 6 · Nether Quartz & Blaze',
    shortTitle: 'Nether & Blaze',
    minBlocks: 250,
    nextPhaseBlocks: 330,
    accentColor: '#f97316',
    description: 'Netherrack, Glowstone, Brimstone, Cobalt, Ardite, and Blaze Rods.',
    blockWeights: [
      { kind: 'netherrack', weight: 26 },
      { kind: 'glowstone', weight: 20 },
      { kind: 'gold_ore', weight: 18 },
      { kind: 'obsidian', weight: 16 },
      { kind: 'crystal_ore', weight: 20 },
    ],
    bonusDrops: [
      { itemId: 'blaze_rod', qty: 1, chance: 0.28 },
      { itemId: 'glowstone_dust', qty: 3, chance: 0.34 },
      { itemId: 'brimstone_ore', qty: 2, chance: 0.22 },
      { itemId: 'cobalt_ore', qty: 1, chance: 0.16 },
      { itemId: 'ardite_ore', qty: 1, chance: 0.16 },
    ],
    chestLootPool: [
      { itemId: 'blaze_rod', qty: 6 },
      { itemId: 'glowstone', qty: 8 },
      { itemId: 'brimstone_ingot', qty: 6 },
      { itemId: 'blazegold_ingot', qty: 4 },
      { itemId: 'ender_pearl', qty: 4 },
    ],
  },
  {
    phase: 7,
    title: 'Phase 7 · Thaumcraft & Forestry Bees',
    shortTitle: 'Thaumcraft & Bees',
    minBlocks: 330,
    nextPhaseBlocks: 420,
    accentColor: '#a855f7',
    description: 'Arcane Vis Crystal Shards, Thaumium, Bookshelves, Livingrock, and Forestry Resource Bees.',
    blockWeights: [
      { kind: 'crystal_ore', weight: 28 },
      { kind: 'bookshelf', weight: 16 },
      { kind: 'mossy_cobble', weight: 18 },
      { kind: 'spruce_log', weight: 16 },
      { kind: 'gold_ore', weight: 12 },
      { kind: 'diamond_ore', weight: 10 },
    ],
    bonusDrops: [
      { itemId: 'vis_shard', qty: 2, chance: 0.42 },
      { itemId: 'honeycomb', qty: 2, chance: 0.32 },
      { itemId: 'royal_jelly', qty: 1, chance: 0.2 },
      { itemId: 'mana_crystal', qty: 2, chance: 0.25 },
      { itemId: 'nitor', qty: 1, chance: 0.16 },
    ],
    chestLootPool: [
      { itemId: 'vis_shard', qty: 12 },
      { itemId: 'thaumium_ingot', qty: 6 },
      { itemId: 'iron_bee', qty: 1 },
      { itemId: 'gold_bee', qty: 1 },
      { itemId: 'royal_jelly', qty: 6 },
    ],
  },
  {
    phase: 8,
    title: 'Phase 8 · Deep Dark Uranium & AE',
    shortTitle: 'Uranium & AE',
    minBlocks: 420,
    nextPhaseBlocks: 520,
    accentColor: '#22d3ee',
    description: 'Deepslate caverns rich with Diamonds, Uranium, Fluix Crystals, and Applied Energistics parts.',
    blockWeights: [
      { kind: 'deepslate', weight: 22 },
      { kind: 'diamond_ore', weight: 24 },
      { kind: 'crystal_ore', weight: 24 },
      { kind: 'obsidian', weight: 14 },
      { kind: 'gold_ore', weight: 16 },
    ],
    bonusDrops: [
      { itemId: 'uranium_ore', qty: 2, chance: 0.34 },
      { itemId: 'fluix_crystal', qty: 2, chance: 0.32 },
      { itemId: 'diamond', qty: 1, chance: 0.25 },
      { itemId: 'yellorium_ingot', qty: 1, chance: 0.2 },
      { itemId: 'energetic_alloy', qty: 1, chance: 0.18 },
    ],
    chestLootPool: [
      { itemId: 'uranium_ingot', qty: 8 },
      { itemId: 'diamond', qty: 8 },
      { itemId: 'fluix_crystal', qty: 12 },
      { itemId: 'certus_processor', qty: 4 },
      { itemId: 'uranium_bee', qty: 1 },
    ],
  },
  {
    phase: 9,
    title: 'Phase 9 · The End & GregTech Iridium',
    shortTitle: 'End & GregTech',
    minBlocks: 520,
    nextPhaseBlocks: 640,
    accentColor: '#38bdf8',
    description: 'End Stone, Titanium, Iridium Plates, Ender Pearls, and your first Draconium Ore fragments.',
    blockWeights: [
      { kind: 'end_stone', weight: 28 },
      { kind: 'obsidian', weight: 20 },
      { kind: 'diamond_ore', weight: 22 },
      { kind: 'crystal_ore', weight: 18 },
      { kind: 'glowstone', weight: 12 },
    ],
    bonusDrops: [
      { itemId: 'titanium_ingot', qty: 1, chance: 0.32 },
      { itemId: 'iridium_plate', qty: 1, chance: 0.22 },
      { itemId: 'draconium_ore', qty: 1, chance: 0.26 },
      { itemId: 'ender_pearl', qty: 2, chance: 0.3 },
      { itemId: 'uu_matter', qty: 1, chance: 0.2 },
    ],
    chestLootPool: [
      { itemId: 'titanium_ingot', qty: 8 },
      { itemId: 'iridium_plate', qty: 4 },
      { itemId: 'draconium_ore', qty: 8 },
      { itemId: 'uu_matter', qty: 6 },
      { itemId: 'ender_bee', qty: 1 },
    ],
  },
  {
    phase: 10,
    title: 'Phase 10 · Quantum & Draconic Evolution',
    shortTitle: 'Quantum & Draconic',
    minBlocks: 640,
    nextPhaseBlocks: null,
    accentColor: '#c084fc',
    description: 'Pinnacle FTB Ultimate & Draconic Evolution endgame: UU-Matter, Iridium, Draconium, Awakened Draconium & Chaos Shards!',
    blockWeights: [
      { kind: 'end_stone', weight: 20 },
      { kind: 'diamond_ore', weight: 26 },
      { kind: 'crystal_ore', weight: 26 },
      { kind: 'obsidian', weight: 16 },
      { kind: 'glowstone', weight: 12 },
    ],
    bonusDrops: [
      { itemId: 'draconium_ore', qty: 2, chance: 0.42 },
      { itemId: 'uu_matter', qty: 2, chance: 0.34 },
      { itemId: 'iridium_plate', qty: 1, chance: 0.26 },
      { itemId: 'awakened_draconium', qty: 1, chance: 0.16 },
      { itemId: 'chaos_shard', qty: 1, chance: 0.1 },
    ],
    chestLootPool: [
      { itemId: 'draconium_ingot', qty: 10 },
      { itemId: 'awakened_draconium', qty: 4 },
      { itemId: 'dragon_heart', qty: 1 },
      { itemId: 'chaos_shard', qty: 2 },
      { itemId: 'wyvern_core', qty: 2 },
      { itemId: 'draconic_bee', qty: 1 },
    ],
  },
];

export function getOneBlockPhaseForCount(blocksMined: number): OneBlockPhaseSpec {
  const count = Math.max(0, Math.floor(blocksMined || 0));
  let active = ONEBLOCK_PHASES[0];
  for (const spec of ONEBLOCK_PHASES) {
    if (count >= spec.minBlocks) {
      active = spec;
    }
  }
  return active;
}

export function createInitialOneBlockState(): OneBlockState {
  return {
    blocksMined: 0,
    currentPhase: 1,
    currentBlockKind: 'grass',
    nextChestAt: 15,
    chestsOpened: 0,
    phaseHistory: [1],
  };
}

export function pickNextOneBlockKind(
  phaseSpec: OneBlockPhaseSpec,
  blocksMined: number,
  seed: number
): TerrainBlockKind {
  // Deterministic-feeling fast hash mixed with step count so every break feels crisp & varied
  const h = Math.abs(
    Math.sin((blocksMined + 1) * 12.9898 + seed * 0.0173 + phaseSpec.phase * 78.233) * 43758.5453
  );
  const roll = h - Math.floor(h);
  const totalWeight = phaseSpec.blockWeights.reduce((acc, e) => acc + e.weight, 0);
  let cursor = roll * totalWeight;
  for (const entry of phaseSpec.blockWeights) {
    cursor -= entry.weight;
    if (cursor <= 0) return entry.kind;
  }
  return phaseSpec.blockWeights[0]?.kind || 'stone';
}

export function rollOneBlockBonusDrops(
  phaseSpec: OneBlockPhaseSpec
): Array<{ itemId: ResourceItemId; qty: number }> {
  const out: Array<{ itemId: ResourceItemId; qty: number }> = [];
  for (const drop of phaseSpec.bonusDrops) {
    if (Math.random() < drop.chance) {
      out.push({ itemId: drop.itemId, qty: drop.qty });
    }
  }
  return out;
}

export function rollOneBlockChestLoot(
  phaseSpec: OneBlockPhaseSpec
): Array<{ itemId: ResourceItemId; qty: number }> {
  // Pick 3 distinct rewards from the phase chest pool
  const pool = [...phaseSpec.chestLootPool];
  const rewards: Array<{ itemId: ResourceItemId; qty: number }> = [];
  const count = Math.min(3, pool.length);
  for (let i = 0; i < count; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    rewards.push(pool.splice(idx, 1)[0]);
  }
  return rewards;
}
