import type {
  CharacterProfile,
  MachineKind,
  MinecraftEnchantId,
  MoltenMetalId,
  ResourceItemId,
  WorldData,
} from '../types/game.ts';
import type { CraftRecipe, ItemMetadata, MachineSpec } from './catalog.ts';
import type { ExtendedFtbQuest } from './rpgFtbData.ts';

// ============================================================================
// 1. PROJECTE — TRANSMUTATION TABLE & EMC VALUE REGISTRY
// ============================================================================

export const ITEM_EMC_VALUES: Partial<Record<ResourceItemId, number>> = {
  // Basic Earth & Stone
  cobblestone: 1,
  stone: 1,
  dirt: 1,
  grass: 1,
  sand: 1,
  gravel: 4,
  dust: 1,
  deepslate: 2,
  netherrack: 1,
  end_stone: 2,
  sandstone: 4,
  mossy_cobble: 16,
  glass: 1,
  brick: 16,
  clay_ball: 16,
  porcelain_clay: 32,
  seared_brick: 32,
  obsidian: 64,
  stone_pebble: 1,

  // Timber & Plants
  wood_log: 32,
  wood_planks: 8,
  stick: 4,
  leaves: 1,
  oak_sapling: 32,
  firewood_bundle: 16,
  sawdust: 4,
  wheat_seeds: 16,
  wheat: 24,
  carrot: 64,
  potato: 64,
  baked_potato: 64,
  bread: 72,
  apple: 128,
  mystic_herb: 64,
  bookshelf: 528,

  // Fuels & ProjectE Alchemical Fuels
  charcoal: 32,
  coal: 128,
  alchemical_coal: 512,
  mobius_fuel: 2048,
  aeternalis_fuel: 8192,
  dark_matter: 139264,
  red_matter: 466944,

  // Ores & Metals
  flint: 4,
  redstone: 64,
  redstone_dust: 64,
  flux_dust: 128,
  glowstone_dust: 384,
  glowstone: 1536,
  lapis_lazuli: 864,
  copper_ore: 128,
  copper_ingot: 128,
  tin_ore: 128,
  tin_ingot: 128,
  iron_ore: 256,
  iron_ingot: 256,
  iron_block: 2304,
  bronze_ingot: 128,
  steel_plate: 384,
  gold_ore: 2048,
  gold_ingot: 2048,
  electrum_ingot: 1088,
  cobalt_ore: 2048,
  cobalt_ingot: 2048,
  ardite_ore: 2048,
  ardite_ingot: 2048,
  manyullyn_ingot: 4096,
  crystal_ore: 512,
  aether_crystal: 512,
  uranium_ore: 4096,
  uranium_ingot: 4096,
  diamond: 8192,
  emerald: 16384,
  energetic_alloy: 2368,
  vibrant_alloy: 3392,
  blazegold_ingot: 3584,
  certus_processor: 1024,
  brimstone_ore: 1024,
  brimstone_ingot: 1024,
  twilight_crystal: 4096,
  twilight_alloy: 8192,
  mana_crystal: 1024,

  // Mob & Animal Drops
  rotten_flesh: 32,
  bone: 144,
  bonemeal: 48,
  string: 12,
  spider_eye: 128,
  gunpowder: 192,
  feather: 48,
  leather: 64,
  wool: 48,
  raw_beef: 64,
  cooked_beef: 64,
  raw_pork: 64,
  cooked_pork: 64,
  raw_mutton: 64,
  cooked_mutton: 64,
  raw_chicken: 64,
  cooked_chicken: 64,
  egg: 32,
  ender_pearl: 1024,
  blaze_rod: 1536,
  ender_eye: 1792,
  monster_essence: 256,
  soul_core: 4096,
  nether_star: 139264,

  // Mystical Agriculture Essence
  inferium_essence: 64,
  prudentium_essence: 256,
  tertium_essence: 1024,
  imperium_essence: 4096,
  supremium_essence: 16384,
  honeycomb: 128,
  royal_jelly: 512,

  // Utility & Building
  torch: 9,
  chest: 64,
  crafting_table: 32,
  furnace: 8,
  lever: 5,
  wood_door: 16,
  iron_door: 512,
  empty_bucket: 768,
  water_bucket: 768,
  lava_bucket: 832,
  machine_frame: 1024,
  copper_coil: 512,
  gear_assembly: 768,
  tool_rod: 16,
  flux_core: 1280,
};

export function getItemEmcValue(itemId: ResourceItemId): number {
  return ITEM_EMC_VALUES[itemId] || 0;
}

export const EMC_COLLECTOR_TIERS: Record<
  1 | 2 | 3,
  { name: string; emcPerSec: number; colorHex: string }
> = {
  1: { name: 'Energy Collector MK1', emcPerSec: 12, colorHex: '#fbbf24' },
  2: { name: 'Energy Collector MK2', emcPerSec: 48, colorHex: '#f43f5e' },
  3: { name: 'Energy Collector MK3', emcPerSec: 180, colorHex: '#a855f7' },
};

// ============================================================================
// 2. TINKERS' CONSTRUCT — DEEP SMELTERY, MOLTEN ALLOYS & CASTING
// ============================================================================

export interface MoltenMetalSpec {
  id: MoltenMetalId;
  name: string;
  colorHex: string;
  ingotId: ResourceItemId;
}

export const MOLTEN_METAL_SPECS: Record<MoltenMetalId, MoltenMetalSpec> = {
  molten_iron: { id: 'molten_iron', name: 'Molten Iron', colorHex: '#e2e8f0', ingotId: 'iron_ingot' },
  molten_copper: { id: 'molten_copper', name: 'Molten Copper', colorHex: '#ea580c', ingotId: 'copper_ingot' },
  molten_tin: { id: 'molten_tin', name: 'Molten Tin', colorHex: '#94a3b8', ingotId: 'tin_ingot' },
  molten_gold: { id: 'molten_gold', name: 'Molten Gold', colorHex: '#facc15', ingotId: 'gold_ingot' },
  molten_cobalt: { id: 'molten_cobalt', name: 'Molten Cobalt', colorHex: '#2563eb', ingotId: 'cobalt_ingot' },
  molten_ardite: { id: 'molten_ardite', name: 'Molten Ardite', colorHex: '#f97316', ingotId: 'ardite_ingot' },
  molten_bronze: { id: 'molten_bronze', name: 'Molten Bronze', colorHex: '#d97706', ingotId: 'bronze_ingot' },
  molten_electrum: { id: 'molten_electrum', name: 'Molten Electrum', colorHex: '#fde047', ingotId: 'electrum_ingot' },
  molten_manyullyn: { id: 'molten_manyullyn', name: 'Molten Manyullyn', colorHex: '#9333ea', ingotId: 'manyullyn_ingot' },
  molten_obsidian: { id: 'molten_obsidian', name: 'Molten Obsidian', colorHex: '#4c1d95', ingotId: 'obsidian' },
};

export interface SmelteryMeltRecipe {
  inputId: ResourceItemId;
  metalId: MoltenMetalId;
  yieldMb: number; // 144 mB = 1 ingot, 288 mB = 2 ingots (ore doubling!)
  label: string;
}

export const SMELTERY_MELT_RECIPES: SmelteryMeltRecipe[] = [
  { inputId: 'iron_ore', metalId: 'molten_iron', yieldMb: 288, label: 'Iron Ore -> 288 mB (2x Ingots)' },
  { inputId: 'iron_ingot', metalId: 'molten_iron', yieldMb: 144, label: 'Iron Ingot -> 144 mB' },
  { inputId: 'copper_ore', metalId: 'molten_copper', yieldMb: 288, label: 'Copper Ore -> 288 mB (2x)' },
  { inputId: 'copper_ingot', metalId: 'molten_copper', yieldMb: 144, label: 'Copper Ingot -> 144 mB' },
  { inputId: 'tin_ore', metalId: 'molten_tin', yieldMb: 288, label: 'Tin Ore -> 288 mB (2x)' },
  { inputId: 'tin_ingot', metalId: 'molten_tin', yieldMb: 144, label: 'Tin Ingot -> 144 mB' },
  { inputId: 'gold_ore', metalId: 'molten_gold', yieldMb: 288, label: 'Gold Ore -> 288 mB (2x)' },
  { inputId: 'gold_ingot', metalId: 'molten_gold', yieldMb: 144, label: 'Gold Ingot -> 144 mB' },
  { inputId: 'cobalt_ore', metalId: 'molten_cobalt', yieldMb: 288, label: 'Cobalt Ore -> 288 mB (2x)' },
  { inputId: 'cobalt_ingot', metalId: 'molten_cobalt', yieldMb: 144, label: 'Cobalt Ingot -> 144 mB' },
  { inputId: 'ardite_ore', metalId: 'molten_ardite', yieldMb: 288, label: 'Ardite Ore -> 288 mB (2x)' },
  { inputId: 'ardite_ingot', metalId: 'molten_ardite', yieldMb: 144, label: 'Ardite Ingot -> 144 mB' },
  { inputId: 'obsidian', metalId: 'molten_obsidian', yieldMb: 288, label: 'Obsidian -> 288 mB' },
];

export interface SmelteryAlloyRecipe {
  id: string;
  name: string;
  inputs: { metalId: MoltenMetalId; mb: number }[];
  outputMetalId: MoltenMetalId;
  outputMb: number;
}

export const SMELTERY_ALLOY_RECIPES: SmelteryAlloyRecipe[] = [
  {
    id: 'alloy_bronze',
    name: 'Molten Bronze (3 Copper + 1 Tin)',
    inputs: [
      { metalId: 'molten_copper', mb: 432 },
      { metalId: 'molten_tin', mb: 144 },
    ],
    outputMetalId: 'molten_bronze',
    outputMb: 576,
  },
  {
    id: 'alloy_electrum',
    name: 'Molten Electrum (1 Gold + 1 Copper)',
    inputs: [
      { metalId: 'molten_gold', mb: 144 },
      { metalId: 'molten_copper', mb: 144 },
    ],
    outputMetalId: 'molten_electrum',
    outputMb: 288,
  },
  {
    id: 'alloy_manyullyn',
    name: 'Molten Manyullyn (1 Cobalt + 1 Ardite)',
    inputs: [
      { metalId: 'molten_cobalt', mb: 144 },
      { metalId: 'molten_ardite', mb: 144 },
    ],
    outputMetalId: 'molten_manyullyn',
    outputMb: 288,
  },
];

export interface SmelteryCastRecipe {
  id: string;
  name: string;
  metalId: MoltenMetalId;
  costMb: number;
  outputId: ResourceItemId;
  outputQty: number;
  extraItem?: { itemId: ResourceItemId; qty: number };
}

export const SMELTERY_CAST_RECIPES: SmelteryCastRecipe[] = [
  { id: 'cast_iron_ingot', name: 'Cast Iron Ingot', metalId: 'molten_iron', costMb: 144, outputId: 'iron_ingot', outputQty: 1 },
  { id: 'cast_copper_ingot', name: 'Cast Copper Ingot', metalId: 'molten_copper', costMb: 144, outputId: 'copper_ingot', outputQty: 1 },
  { id: 'cast_tin_ingot', name: 'Cast Tin Ingot', metalId: 'molten_tin', costMb: 144, outputId: 'tin_ingot', outputQty: 1 },
  { id: 'cast_gold_ingot', name: 'Cast Gold Ingot', metalId: 'molten_gold', costMb: 144, outputId: 'gold_ingot', outputQty: 1 },
  { id: 'cast_bronze_ingot', name: 'Cast Bronze Ingot', metalId: 'molten_bronze', costMb: 144, outputId: 'bronze_ingot', outputQty: 1 },
  { id: 'cast_electrum_ingot', name: 'Cast Electrum Ingot', metalId: 'molten_electrum', costMb: 144, outputId: 'electrum_ingot', outputQty: 1 },
  { id: 'cast_cobalt_ingot', name: 'Cast Cobalt Ingot', metalId: 'molten_cobalt', costMb: 144, outputId: 'cobalt_ingot', outputQty: 1 },
  { id: 'cast_ardite_ingot', name: 'Cast Ardite Ingot', metalId: 'molten_ardite', costMb: 144, outputId: 'ardite_ingot', outputQty: 1 },
  { id: 'cast_manyullyn_ingot', name: 'Cast Manyullyn Ingot', metalId: 'molten_manyullyn', costMb: 144, outputId: 'manyullyn_ingot', outputQty: 1 },
  {
    id: 'cast_tinkers_hammer',
    name: 'Cast Manyullyn 3x3 Hammer',
    metalId: 'molten_manyullyn',
    costMb: 576,
    outputId: 'tinkers_hammer',
    outputQty: 1,
    extraItem: { itemId: 'tool_rod', qty: 2 },
  },
  {
    id: 'cast_tinkers_cleaver',
    name: 'Cast Manyullyn Cleaver',
    metalId: 'molten_manyullyn',
    costMb: 576,
    outputId: 'tinkers_cleaver',
    outputQty: 1,
    extraItem: { itemId: 'tool_rod', qty: 2 },
  },
  {
    id: 'cast_tinkers_rapier',
    name: 'Cast Cobalt Rapier',
    metalId: 'molten_cobalt',
    costMb: 432,
    outputId: 'tinkers_rapier',
    outputQty: 1,
    extraItem: { itemId: 'tool_rod', qty: 2 },
  },
];

// ============================================================================
// 3. VANILLA MINECRAFT FURNACE SMELTING & FUELS
// ============================================================================

export const VANILLA_FURNACE_SMELTS: {
  inputId: ResourceItemId;
  outputId: ResourceItemId;
  outputQty: number;
  seconds: number;
  xp: number;
  label: string;
}[] = [
  { inputId: 'iron_ore', outputId: 'iron_ingot', outputQty: 1, seconds: 4, xp: 14, label: 'Iron Ore -> Iron Ingot' },
  { inputId: 'copper_ore', outputId: 'copper_ingot', outputQty: 1, seconds: 4, xp: 12, label: 'Copper Ore -> Copper Ingot' },
  { inputId: 'tin_ore', outputId: 'tin_ingot', outputQty: 1, seconds: 4, xp: 12, label: 'Tin Ore -> Tin Ingot' },
  { inputId: 'gold_ore', outputId: 'gold_ingot', outputQty: 1, seconds: 4, xp: 20, label: 'Gold Ore -> Gold Ingot' },
  { inputId: 'cobalt_ore', outputId: 'cobalt_ingot', outputQty: 1, seconds: 5, xp: 26, label: 'Cobalt Ore -> Cobalt Ingot' },
  { inputId: 'ardite_ore', outputId: 'ardite_ingot', outputQty: 1, seconds: 5, xp: 26, label: 'Ardite Ore -> Ardite Ingot' },
  { inputId: 'uranium_ore', outputId: 'uranium_ingot', outputQty: 1, seconds: 6, xp: 32, label: 'Uranium Ore -> Uranium Ingot' },
  { inputId: 'cobblestone', outputId: 'stone', outputQty: 1, seconds: 3, xp: 4, label: 'Cobblestone -> Smooth Stone' },
  { inputId: 'sand', outputId: 'glass', outputQty: 1, seconds: 3, xp: 5, label: 'Sand -> Glass' },
  { inputId: 'wood_log', outputId: 'charcoal', outputQty: 1, seconds: 3, xp: 6, label: 'Oak Log -> Charcoal' },
  { inputId: 'clay_ball', outputId: 'brick', outputQty: 1, seconds: 3, xp: 6, label: 'Clay Ball -> Brick' },
  { inputId: 'raw_beef', outputId: 'cooked_beef', outputQty: 1, seconds: 3, xp: 8, label: 'Raw Beef -> Steak' },
  { inputId: 'raw_pork', outputId: 'cooked_pork', outputQty: 1, seconds: 3, xp: 8, label: 'Raw Porkchop -> Cooked Porkchop' },
  { inputId: 'raw_mutton', outputId: 'cooked_mutton', outputQty: 1, seconds: 3, xp: 8, label: 'Raw Mutton -> Cooked Mutton' },
  { inputId: 'raw_chicken', outputId: 'cooked_chicken', outputQty: 1, seconds: 3, xp: 8, label: 'Raw Chicken -> Cooked Chicken' },
  { inputId: 'potato', outputId: 'baked_potato', outputQty: 1, seconds: 3, xp: 7, label: 'Potato -> Baked Potato' },
];

export const VANILLA_FURNACE_FUELS: Partial<Record<ResourceItemId, number>> = {
  wood_planks: 15,
  stick: 5,
  wood_log: 15,
  firewood_bundle: 30,
  charcoal: 80,
  coal: 80,
  blaze_rod: 120,
  alchemical_coal: 320,
  lava_bucket: 600,
};

// ============================================================================
// 4. VANILLA MINECRAFT ENCHANTING TABLE SPECS
// ============================================================================

export interface VanillaEnchantSpec {
  id: MinecraftEnchantId;
  name: string;
  target: 'pickaxe' | 'sword' | 'armor';
  maxLevel: number;
  description: string;
  baseXpCost: number;
  lapisCost: number;
}

export const VANILLA_ENCHANT_SPECS: Record<MinecraftEnchantId, VanillaEnchantSpec> = {
  efficiency: {
    id: 'efficiency',
    name: 'Efficiency',
    target: 'pickaxe',
    maxLevel: 5,
    description: '+22% mining speed per level',
    baseXpCost: 2,
    lapisCost: 1,
  },
  fortune: {
    id: 'fortune',
    name: 'Fortune',
    target: 'pickaxe',
    maxLevel: 3,
    description: 'Bonus ore & gem drops when mining',
    baseXpCost: 4,
    lapisCost: 2,
  },
  silk_touch: {
    id: 'silk_touch',
    name: 'Silk Touch',
    target: 'pickaxe',
    maxLevel: 1,
    description: 'Harvest raw ore blocks, grass & glass intact',
    baseXpCost: 6,
    lapisCost: 3,
  },
  sharpness: {
    id: 'sharpness',
    name: 'Sharpness',
    target: 'sword',
    maxLevel: 5,
    description: '+3 melee damage per level',
    baseXpCost: 2,
    lapisCost: 1,
  },
  looting: {
    id: 'looting',
    name: 'Looting',
    target: 'sword',
    maxLevel: 3,
    description: 'Extra Ender Pearls, Blaze Rods & mob drops',
    baseXpCost: 4,
    lapisCost: 2,
  },
  protection: {
    id: 'protection',
    name: 'Protection',
    target: 'armor',
    maxLevel: 4,
    description: 'Reduces incoming mob & explosion damage',
    baseXpCost: 3,
    lapisCost: 2,
  },
  unbreaking: {
    id: 'unbreaking',
    name: 'Unbreaking',
    target: 'pickaxe',
    maxLevel: 3,
    description: 'Greatly reduces tool & armor wear',
    baseXpCost: 2,
    lapisCost: 1,
  },
  feather_falling: {
    id: 'feather_falling',
    name: 'Feather Falling',
    target: 'armor',
    maxLevel: 4,
    description: 'Cushions fall damage in deep caves & ravines',
    baseXpCost: 2,
    lapisCost: 1,
  },
  mending: {
    id: 'mending',
    name: 'Mending',
    target: 'armor',
    maxLevel: 1,
    description: 'Collected XP orbs restore tool durability',
    baseXpCost: 8,
    lapisCost: 3,
  },
};

// ============================================================================
// 5. PURE FTB MINECRAFT 6-AGE QUEST BOOK (ZERO COINS / ZERO RPG JOBS)
// ============================================================================

const hasItem = (ch: CharacterProfile, world: WorldData, id: ResourceItemId, qty = 1): boolean =>
  (ch.inventory[id] || 0) + (world.storageInventory[id] || 0) >= qty;

const hasMachine = (world: WorldData, kind: string): boolean =>
  world.machines.some((m) => m.kind === kind);

export const FTB_MINECRAFT_QUESTS: ExtendedFtbQuest[] = [
  // AGE 1: MINECRAFT SURVIVAL & DEEP CAVES
  {
    id: 'ftb_a1_punch_wood',
    chapterId: 'chapter_1',
    title: 'Getting Wood & 3x3 Crafting Table',
    subtitle: 'Punch trees in the Overworld, craft Oak Planks, and build a 3x3 Crafting Table.',
    objectiveSummary: 'Hold 1x Crafting Table or 8x Wood Planks',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 60,
    rewardItems: [{ itemId: 'torch', qty: 8 }],
    isCompleted: (ch, w) => hasItem(ch, w, 'crafting_table', 1) || hasItem(ch, w, 'wood_planks', 8),
  },
  {
    id: 'ftb_a1_furnace_iron',
    chapterId: 'chapter_1',
    title: 'Stone Age, Furnace & Iron',
    subtitle: 'Mine Cobblestone, craft a Furnace, explore underground caves, and smelt Iron Ingots.',
    objectiveSummary: 'Place a Furnace or smelt 6x Iron Ingots',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 90,
    rewardItems: [{ itemId: 'coal', qty: 12 }],
    isCompleted: (ch, w) => hasMachine(w, 'furnace') || hasItem(ch, w, 'iron_ingot', 6),
  },
  {
    id: 'ftb_a1_ftb_chunks',
    chapterId: 'chapter_1',
    title: 'FTB Chunks: Claim & Force-Load',
    subtitle: 'Press M to open the FTB Chunks 15x15 Map, claim a chunk for your base, and Force-Load it so factories keep running while you explore.',
    objectiveSummary: 'Claim at least 1 chunk in FTB Chunks (M)',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 110,
    rewardItems: [{ itemId: 'shield', qty: 1 }],
    isCompleted: (_ch, w) => w.claims.length > 0,
  },
  {
    id: 'ftb_a1_deep_diamonds',
    chapterId: 'chapter_1',
    title: 'Deepslate Caves & Diamonds',
    subtitle: 'Dig down below Y = -14 into Deepslate caverns with Torches and mine raw Diamonds.',
    objectiveSummary: 'Acquire 3x Diamonds or craft an Enchanting Table',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 160,
    rewardItems: [{ itemId: 'lapis_lazuli', qty: 16 }],
    isCompleted: (ch, w) => hasItem(ch, w, 'diamond', 3) || hasItem(ch, w, 'enchanting_table', 1),
  },

  // AGE 2: TINKERS' SMELTERY & EARLY FE TECH
  {
    id: 'ftb_a2_smeltery',
    chapterId: 'chapter_2',
    title: "Tinkers' Construct Smeltery",
    subtitle: 'Craft Seared Bricks and place a Smeltery Controller to double raw ores into molten metal and alloy Bronze or Manyullyn.',
    objectiveSummary: 'Place a Smeltery Controller or hold 4x Bronze Ingots',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 200,
    rewardItems: [{ itemId: 'lava_bucket', qty: 2 }],
    isCompleted: (ch, w) => hasMachine(w, 'smeltery_controller') || hasItem(ch, w, 'bronze_ingot', 4),
  },
  {
    id: 'ftb_a2_fe_grid',
    chapterId: 'chapter_2',
    title: 'First Forge Energy (FE) Grid',
    subtitle: 'Generate FE power with a Firewood Boiler or Solar Array and wire it with Energy Cables.',
    objectiveSummary: 'Place a Generator and at least 2 Energy Cables',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 220,
    rewardItems: [{ itemId: 'power_cable', qty: 12 }],
    isCompleted: (_ch, w) =>
      (hasMachine(w, 'firewood_boiler') || hasMachine(w, 'solar_array') || hasMachine(w, 'powah_reactor')) &&
      w.cables.length >= 2,
  },
  {
    id: 'ftb_a2_ore_doubling',
    chapterId: 'chapter_2',
    title: 'Mechanical Ore Doubling',
    subtitle: 'Build a SAG Mill and Alloy Smelter to crush ores into 2x clumps and smelt Energetic Alloys.',
    objectiveSummary: 'Place a SAG Mill or Alloy Smelter',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 260,
    rewardItems: [{ itemId: 'loot_bag_rare', qty: 1 }],
    isCompleted: (_ch, w) => hasMachine(w, 'sag_mill') || hasMachine(w, 'alloy_smelter'),
  },

  // AGE 3: APPLIED ENERGISTICS 2 & FLUX NETWORKS
  {
    id: 'ftb_a3_me_network',
    chapterId: 'chapter_3',
    title: 'Applied Energistics 2 Storage',
    subtitle: 'Place an ME Controller and insert an ME Storage Drive (1k-64k) to digitize your entire base inventory.',
    objectiveSummary: 'Place an ME Controller',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 320,
    rewardItems: [{ itemId: 'ae2_cell_4k', qty: 1 }],
    isCompleted: (_ch, w) => hasMachine(w, 'me_controller'),
  },
  {
    id: 'ftb_a3_autocrafting',
    chapterId: 'chapter_3',
    title: 'ME Pattern Autocrafting',
    subtitle: 'Encode crafting patterns inside your ME Controller and pair it with a Molecular Assembler.',
    objectiveSummary: 'Place a Molecular Assembler or encode 1 AE2 Pattern',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 360,
    rewardItems: [{ itemId: 'certus_processor', qty: 6 }],
    isCompleted: (_ch, w) => hasMachine(w, 'molecular_assembler') || (w.ae2Patterns?.length || 0) >= 1,
  },
  {
    id: 'ftb_a3_flux_networks',
    chapterId: 'chapter_3',
    title: 'Flux Networks Wireless Power',
    subtitle: 'Craft Flux Dust and link a Flux Plug to a Flux Point to beam FE power wirelessly across your world and dimensions.',
    objectiveSummary: 'Place a Flux Plug or Flux Point',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 400,
    rewardItems: [{ itemId: 'flux_core', qty: 4 }],
    isCompleted: (_ch, w) => hasMachine(w, 'flux_plug') || hasMachine(w, 'flux_point') || hasMachine(w, 'flux_controller'),
  },

  // AGE 4: MEKANISM 5x ORE PROCESSING & NUCLEAR
  {
    id: 'ftb_a4_five_x_chain',
    chapterId: 'chapter_4',
    title: 'Mekanism 5x Ore Multiplication',
    subtitle: 'Deploy a Water Pump, Purification Chamber, Chemical Washer, and Crystal Dissolver for 5x ore output.',
    objectiveSummary: 'Place a Purification Chamber or Chemical Washer',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 480,
    rewardItems: [{ itemId: 'uranium_ore', qty: 8 }],
    isCompleted: (_ch, w) =>
      hasMachine(w, 'purification_chamber') ||
      hasMachine(w, 'chemical_washer') ||
      hasMachine(w, 'crystal_dissolver'),
  },
  {
    id: 'ftb_a4_nuclear_turbine',
    chapterId: 'chapter_4',
    title: 'Fission Reactor & Steam Turbine',
    subtitle: 'Build a water-cooled Fission Reactor and pipe live Steam into an Industrial Steam Turbine.',
    objectiveSummary: 'Place a Fission Reactor or Steam Turbine',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 580,
    rewardItems: [{ itemId: 'uranium_fuel_rod', qty: 4 }],
    isCompleted: (_ch, w) => hasMachine(w, 'fission_reactor') || hasMachine(w, 'steam_turbine'),
  },

  // AGE 5: PROJECTE, MYSTICAL AGRICULTURE & THE NETHER
  {
    id: 'ftb_a5_nether_fortress',
    chapterId: 'chapter_5',
    title: 'Into The Nether',
    subtitle: 'Build a Nether Portal, hunt Blazes & Wither Skeletons, and mine Cobalt & Ardite in Netherrack caverns.',
    objectiveSummary: 'Acquire 4x Blaze Rods or enter The Nether',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 620,
    rewardItems: [{ itemId: 'ender_pearl', qty: 8 }],
    isCompleted: (ch, w) => hasItem(ch, w, 'blaze_rod', 4) || hasMachine(w, 'nether_portal'),
  },
  {
    id: 'ftb_a5_projecte_emc',
    chapterId: 'chapter_5',
    title: 'ProjectE Transmutation Table',
    subtitle: "Forge a Philosopher's Stone and Transmutation Table to convert items into pure EMC energy and transmute learned materials on demand.",
    objectiveSummary: 'Place a Transmutation Table or reach 4,096 EMC',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 700,
    rewardItems: [{ itemId: 'alchemical_coal', qty: 8 }],
    isCompleted: (ch, w) => hasMachine(w, 'transmutation_table') || (ch.emcBalance || 0) >= 4096,
  },
  {
    id: 'ftb_a5_mystical_agri',
    chapterId: 'chapter_5',
    title: 'Mystical Agriculture & Accelerators',
    subtitle: 'Grow resource essence tiers from Inferium to Supremium boosted by Growth Accelerators.',
    objectiveSummary: 'Place a Growth Accelerator or hold 16x Inferium Essence',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 680,
    rewardItems: [{ itemId: 'infusion_crystal', qty: 1 }],
    isCompleted: (ch, w) => hasMachine(w, 'growth_accelerator') || hasItem(ch, w, 'inferium_essence', 16),
  },
  {
    id: 'ftb_a5_wither',
    chapterId: 'chapter_5',
    title: 'Slayer of the Wither',
    subtitle: 'Defeat the Wither in The Nether and claim its Nether Star to unlock endgame crafting.',
    objectiveSummary: 'Obtain a Nether Star or defeat the Wither',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 900,
    rewardItems: [{ itemId: 'ender_eye', qty: 6 }],
    isCompleted: (ch, w) =>
      Boolean(w.witherDefeated) ||
      (ch.defeatedBossIds || []).includes('wither') ||
      hasItem(ch, w, 'nether_star', 1),
  },

  // AGE 6: THE END, VOID MINERS & INFINITY ENDGAME
  {
    id: 'ftb_a6_ender_dragon',
    chapterId: 'chapter_6',
    title: 'Free The End — Ender Dragon',
    subtitle: 'Craft an End Portal using Eyes of Ender, travel to The End, destroy the Obsidian Pillar crystals, and slay the Ender Dragon.',
    objectiveSummary: 'Defeat the Ender Dragon in The End',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 1400,
    rewardItems: [{ itemId: 'dark_matter', qty: 2 }],
    isCompleted: (ch, w) =>
      Boolean(w.enderDragonDefeated) || (ch.defeatedBossIds || []).includes('ender_dragon'),
  },
  {
    id: 'ftb_a6_void_bees',
    chapterId: 'chapter_6',
    title: 'Void Ore Miner & Productive Bees',
    subtitle: 'Deploy a Tiered Void Ore Miner with focusing Lenses and a Productive Apiary for infinite passive resources.',
    objectiveSummary: 'Place a Void Ore Miner or Productive Apiary',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 1200,
    rewardItems: [{ itemId: 'lens_quantum', qty: 1 }],
    isCompleted: (_ch, w) => hasMachine(w, 'void_ore_miner') || hasMachine(w, 'productive_apiary'),
  },
  {
    id: 'ftb_a6_infinity_star',
    chapterId: 'chapter_6',
    title: 'The FTB Infinity Star',
    subtitle: 'Compress Singularities, synthesize Antimatter, and forge the ultimate FTB Infinity Star & Creative Flux Cell.',
    objectiveSummary: 'Craft the FTB Infinity Star or place a Creative Flux Cell',
    prereqIds: [],
    rewardCredits: 0,
    rewardXp: 2500,
    rewardItems: [{ itemId: 'creative_flight_matrix', qty: 1 }],
    isCompleted: (ch, w) => hasItem(ch, w, 'ftb_infinity_star', 1) || hasMachine(w, 'creative_flux_cell'),
  },
];


// ============================================================================
// 6. NEW MINECRAFT + FTB MACHINE SPECS, ITEMS & CRAFTING RECIPES
// ============================================================================

export const FTB_MC_MACHINE_SPECS: Partial<Record<MachineKind, MachineSpec>> = {
  furnace: {
    kind: 'furnace',
    name: 'Cobblestone Furnace',
    modSuite: 'Minecraft',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 4,
    buyPrice: 0,
    placeCostCoins: 0,
    description:
      'Classic Minecraft Furnace. Burn Coal, Charcoal, Wood, or Lava Buckets to smelt Ores into Ingots, Sand into Glass, and Raw Meat into Cooked Food.',
  },
  transmutation_table: {
    kind: 'transmutation_table',
    name: 'ProjectE Transmutation Table',
    modSuite: 'ProjectE',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 0,
    placeCostCoins: 0,
    description:
      'Burn EMC-valued items to permanently learn them and store Equivalent Exchange energy. Transmute any learned item on demand.',
  },
  emc_collector: {
    kind: 'emc_collector',
    name: 'ProjectE Energy Collector',
    modSuite: 'ProjectE',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 0,
    placeCostCoins: 0,
    description:
      'Passively condenses sunlight and glowstone radiance into pure EMC energy every second. Upgradeable from MK1 to MK3.',
  },
  flux_plug: {
    kind: 'flux_plug',
    name: 'Flux Plug (Wireless Input)',
    modSuite: 'Flux Networks',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 50000,
    cycleSeconds: 1,
    buyPrice: 0,
    placeCostCoins: 0,
    description:
      'Extracts FE from connected generators or cables and uploads it to your named wireless Flux Network channel.',
  },
  flux_point: {
    kind: 'flux_point',
    name: 'Flux Point (Wireless Output)',
    modSuite: 'Flux Networks',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 50000,
    cycleSeconds: 1,
    buyPrice: 0,
    placeCostCoins: 0,
    description:
      'Beams FE wirelessly from your named Flux Network channel to connected machines anywhere across Overworld, Nether, and The End.',
  },
  flux_controller: {
    kind: 'flux_controller',
    name: 'Flux Controller (Wireless Charging)',
    modSuite: 'Flux Networks',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 25000,
    cycleSeconds: 1,
    buyPrice: 0,
    placeCostCoins: 0,
    description:
      'Manages wireless player inventory charging (Flux Jetpack, drills, and powered tools) from your active Flux Network.',
  },
  smeltery_controller: {
    kind: 'smeltery_controller',
    name: "Tinkers' Smeltery Controller",
    modSuite: "Tinkers' Construct",
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 3,
    buyPrice: 0,
    placeCostCoins: 0,
    description:
      'Melts raw ores at 2x yield into molten metals, alloys Bronze, Electrum, and Manyullyn, and casts custom ingots and modular tools.',
  },
  end_portal: {
    kind: 'end_portal',
    name: 'The End Portal Frame',
    modSuite: 'Minecraft',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 0,
    placeCostCoins: 0,
    description:
      'Ancient End Portal powered by Eyes of Ender. Click to teleport to The End and challenge the Ender Dragon.',
  },
};

const mkItem = (
  id: ResourceItemId,
  name: string,
  shortName: string,
  category: ItemMetadata['category'],
  modSuite: string,
  color: string,
  accentColor: string,
  description: string,
  extra?: Partial<ItemMetadata>
): ItemMetadata => ({
  id,
  name,
  shortName,
  category,
  modSuite,
  color,
  accentColor,
  buyPrice: 0,
  sellPrice: 0,
  description,
  ...extra,
});

export const FTB_MC_ITEMS: Partial<Record<ResourceItemId, ItemMetadata>> = {
  stick: mkItem('stick', 'Wooden Stick', 'Stick', 'resource', 'Minecraft', '#8b5a2b', '#c68e4f', 'Basic wooden handle for tools, torches, and weapons.'),
  charcoal: mkItem('charcoal', 'Charcoal', 'Charcoal', 'fuel', 'Minecraft', '#27272a', '#52525b', 'Smelted wood log fuel — burns just like Coal in Furnaces and torches.'),
  flint: mkItem('flint', 'Flint', 'Flint', 'resource', 'Minecraft', '#334155', '#64748b', 'Sharp stone shard chipped from Gravel for Arrows and Flint Mesh.'),
  rotten_flesh: mkItem('rotten_flesh', 'Rotten Flesh', 'Rotten Flesh', 'consumable', 'Minecraft', '#7f1d1d', '#b45309', 'Dropped by Zombies. Emergency food or EMC fuel.'),
  spider_eye: mkItem('spider_eye', 'Spider Eye', 'Spider Eye', 'resource', 'Minecraft', '#7f1d1d', '#dc2626', 'Dropped by Spiders in dark caves and at night.'),
  ender_eye: mkItem('ender_eye', 'Eye of Ender', 'Eye of Ender', 'utility', 'Minecraft', '#059669', '#34d399', 'Crafted from Ender Pearl + Blaze Rod. Activates The End Portal.'),
  nether_star: mkItem('nether_star', 'Nether Star', 'Nether Star', 'resource', 'Minecraft', '#f8fafc', '#fef08a', 'Radiant core dropped by the Wither. Required for Beacons and Endgame FTB machines.'),
  shield: mkItem('shield', 'Oak & Iron Shield', 'Shield', 'utility', 'Minecraft', '#92400e', '#cbd5e1', 'Equip in Offhand to block 70% of melee strikes, Creeper blasts, and Skeleton arrows.'),
  bow: mkItem('bow', 'Hunter Bow', 'Bow', 'utility', 'Minecraft', '#78350f', '#e2e8f0', 'Classic Minecraft ranged bow firing Arrows.'),
  arrow: mkItem('arrow', 'Flint Arrow', 'Arrow', 'resource', 'Minecraft', '#a16207', '#e2e8f0', 'Ammunition for Bows. Dropped by Skeletons or crafted from Flint, Stick, and Feather.'),
  shears: mkItem('shears', 'Iron Shears', 'Shears', 'utility', 'Minecraft', '#cbd5e1', '#64748b', 'Right-click Sheep to shear Wool without hurting them, or harvest Leaves.'),
  bookshelf: mkItem('bookshelf', 'Oak Bookshelf', 'Bookshelf', 'block', 'Minecraft', '#92400e', '#dc2626', 'Place around an Enchanting Table (up to 15) to unlock maximum Level 30 enchantments.', { placeableKind: 'bookshelf' }),
  glowstone_dust: mkItem('glowstone_dust', 'Glowstone Dust', 'Glowstone Dust', 'resource', 'Minecraft', '#facc15', '#fef08a', 'Luminous Nether dust used in ProjectE Collectors, Lamps, and Alloys.'),
  glowstone: mkItem('glowstone', 'Glowstone Block', 'Glowstone', 'block', 'Minecraft', '#eab308', '#fef9c3', 'Bright Level 15 light block mined from Nether ceilings.', { placeableKind: 'glowstone' }),
  raw_mutton: mkItem('raw_mutton', 'Raw Mutton', 'Raw Mutton', 'consumable', 'Minecraft', '#ef4444', '#fca5a5', 'Dropped by Sheep. Smelt in a Furnace for hearty Cooked Mutton.'),
  cooked_mutton: mkItem('cooked_mutton', 'Cooked Mutton', 'Cooked Mutton', 'consumable', 'Minecraft', '#9a3412', '#f97316', 'Restores 6 Hunger Shanks and rich Saturation.'),
  raw_chicken: mkItem('raw_chicken', 'Raw Chicken', 'Raw Chicken', 'consumable', 'Minecraft', '#fca5a5', '#fee2e2', 'Dropped by Chickens. Cook in a Furnace before eating.'),
  cooked_chicken: mkItem('cooked_chicken', 'Cooked Chicken', 'Cooked Chicken', 'consumable', 'Minecraft', '#b45309', '#fbbf24', 'Restores 6 Hunger Shanks.'),
  egg: mkItem('egg', 'Chicken Egg', 'Egg', 'resource', 'Minecraft', '#f5f5f4', '#e7e5e4', 'Laid passively by Chickens.'),
  deepslate: mkItem('deepslate', 'Cobbled Deepslate', 'Deepslate', 'block', 'Minecraft', '#334155', '#475569', 'Dense dark stone excavated below Y = -12 where Diamond veins hide.', { placeableKind: 'deepslate' }),
  netherrack: mkItem('netherrack', 'Netherrack', 'Netherrack', 'block', 'Minecraft', '#7f1d1d', '#991b1b', 'Crimson volcanic rock from The Nether.', { placeableKind: 'netherrack' }),
  end_stone: mkItem('end_stone', 'End Stone', 'End Stone', 'block', 'Minecraft', '#fef08a', '#d9f99d', 'Pale alien stone from The End floating island.', { placeableKind: 'end_stone' }),
  sandstone: mkItem('sandstone', 'Smooth Sandstone', 'Sandstone', 'block', 'Minecraft', '#fde68a', '#f59e0b', 'Compressed desert sandstone.', { placeableKind: 'sandstone' }),
  mossy_cobble: mkItem('mossy_cobble', 'Mossy Cobblestone', 'Mossy Cobble', 'block', 'Minecraft', '#4d7c0f', '#64748b', 'Found lining underground Mob Dungeons.', { placeableKind: 'mossy_cobble' }),
  furnace: mkItem('furnace', 'Cobblestone Furnace', 'Furnace', 'machine', 'Minecraft', '#64748b', '#f97316', 'Classic Minecraft Furnace for smelting ores and cooking food.', { placeableKind: 'furnace' }),
  end_portal: mkItem('end_portal', 'The End Portal Frame', 'End Portal', 'machine', 'Minecraft', '#065f46', '#34d399', 'Place and click to enter The End and battle the Ender Dragon.', { placeableKind: 'end_portal' }),

  // ProjectE
  philosophers_stone: mkItem('philosophers_stone', "Philosopher's Stone", "Phil's Stone", 'utility', 'ProjectE', '#dc2626', '#fb7185', 'Heart of ProjectE alchemy — used to craft the Transmutation Table and upgrade Coal into Aeternalis Fuel.'),
  alchemical_coal: mkItem('alchemical_coal', 'Alchemical Coal', 'Alch. Coal', 'fuel', 'ProjectE', '#b91c1c', '#f87171', '4x concentrated Coal (512 EMC). Long-lasting Furnace fuel.'),
  mobius_fuel: mkItem('mobius_fuel', 'Mobius Fuel', 'Mobius Fuel', 'fuel', 'ProjectE', '#dc2626', '#fca5a5', '4x concentrated Alchemical Coal (2,048 EMC).'),
  aeternalis_fuel: mkItem('aeternalis_fuel', 'Aeternalis Fuel', 'Aeternalis', 'fuel', 'ProjectE', '#e2e8f0', '#f8fafc', '4x concentrated Mobius Fuel (8,192 EMC). Required for Dark Matter.'),
  dark_matter: mkItem('dark_matter', 'Dark Matter', 'Dark Matter', 'resource', 'ProjectE', '#1e1b4b', '#6366f1', 'Ultra-dense ProjectE matter (139,264 EMC) forged from Aeternalis Fuel and Diamond.'),
  red_matter: mkItem('red_matter', 'Red Matter', 'Red Matter', 'resource', 'ProjectE', '#7f1d1d', '#ef4444', 'Apex ProjectE alchemical crystal (466,944 EMC).'),
  klein_star: mkItem('klein_star', 'Klein Star Ein', 'Klein Star', 'utility', 'ProjectE', '#22d3ee', '#a5f3fc', 'Portable EMC battery storing massive Equivalent Exchange energy.'),
  transmutation_table: mkItem('transmutation_table', 'Transmutation Table', 'Transmute Table', 'machine', 'ProjectE', '#312e81', '#a855f7', 'Burn items for EMC, learn their blueprint forever, and transmute learned items on demand.', { placeableKind: 'transmutation_table' }),
  emc_collector: mkItem('emc_collector', 'Energy Collector MK1', 'EMC Collector', 'machine', 'ProjectE', '#ca8a04', '#fef08a', 'Passively harvests light into EMC energy every second.', { placeableKind: 'emc_collector' }),

  // Flux Networks
  flux_dust: mkItem('flux_dust', 'Flux Dust', 'Flux Dust', 'resource', 'Flux Networks', '#18181b', '#ef4444', 'Obsidian-infused Redstone dust that conducts wireless FE power across dimensions.'),
  flux_core: mkItem('flux_core', 'Flux Core', 'Flux Core', 'resource', 'Flux Networks', '#27272a', '#f43f5e', 'Ender-stabilized Flux wireless transmitter core.'),
  flux_plug: mkItem('flux_plug', 'Flux Plug (Input)', 'Flux Plug', 'machine', 'Flux Networks', '#0f172a', '#22c55e', 'Uploads FE from generators into your wireless Flux Network channel.', { placeableKind: 'flux_plug' }),
  flux_point: mkItem('flux_point', 'Flux Point (Output)', 'Flux Point', 'machine', 'Flux Networks', '#0f172a', '#ef4444', 'Delivers wireless FE from your Flux Network channel to machines anywhere.', { placeableKind: 'flux_point' }),
  flux_controller: mkItem('flux_controller', 'Flux Controller', 'Flux Controller', 'machine', 'Flux Networks', '#0f172a', '#38bdf8', 'Enables wireless charging for your Jetpack and powered tools across all dimensions.', { placeableKind: 'flux_controller' }),

  // Tinkers' Construct Smeltery & Alloys
  tin_ore: mkItem('tin_ore', 'Tin Ore', 'Tin Ore', 'ore', "Tinkers' Construct", '#94a3b8', '#e2e8f0', 'Silvery metal ore used with Copper in the Smeltery to alloy Bronze.'),
  tin_ingot: mkItem('tin_ingot', 'Tin Ingot', 'Tin Ingot', 'ingot', "Tinkers' Construct", '#cbd5e1', '#f8fafc', 'Smelted Tin Ingot.'),
  bronze_ingot: mkItem('bronze_ingot', 'Bronze Ingot', 'Bronze', 'ingot', "Tinkers' Construct", '#b45309', '#f59e0b', 'Tough alloy of 3 Copper + 1 Tin cast in the Tinkers Smeltery.'),
  electrum_ingot: mkItem('electrum_ingot', 'Electrum Ingot', 'Electrum', 'ingot', "Tinkers' Construct", '#eab308', '#fef08a', 'High-conductivity Gold-Copper alloy cast in the Smeltery.'),
  cobalt_ore: mkItem('cobalt_ore', 'Nether Cobalt Ore', 'Cobalt Ore', 'ore', "Tinkers' Construct", '#1d4ed8', '#60a5fa', 'Rare blue Nether ore. Alloy with Ardite in a Smeltery for Manyullyn.'),
  cobalt_ingot: mkItem('cobalt_ingot', 'Cobalt Ingot', 'Cobalt', 'ingot', "Tinkers' Construct", '#2563eb', '#93c5fd', 'Ultra-fast mining metal from The Nether.'),
  ardite_ore: mkItem('ardite_ore', 'Nether Ardite Ore', 'Ardite Ore', 'ore', "Tinkers' Construct", '#c2410c', '#fb923c', 'Fiery orange Nether ore. Alloy with Cobalt for Manyullyn.'),
  ardite_ingot: mkItem('ardite_ingot', 'Ardite Ingot', 'Ardite', 'ingot', "Tinkers' Construct", '#ea580c', '#fdba74', 'High-durability Nether metal.'),
  manyullyn_ingot: mkItem('manyullyn_ingot', 'Manyullyn Ingot', 'Manyullyn', 'ingot', "Tinkers' Construct", '#7e22ce', '#c084fc', 'Legendary Tinkers alloy of Cobalt + Ardite for apex Hammers and Cleavers.'),
  seared_brick: mkItem('seared_brick', 'Seared Brick', 'Seared Brick', 'resource', "Tinkers' Construct", '#3f3f46', '#71717a', 'Heatproof grout brick used to construct a Tinkers Smeltery.'),
  smeltery_controller: mkItem('smeltery_controller', "Tinkers' Smeltery", 'Smeltery', 'machine', "Tinkers' Construct", '#3f3f46', '#f97316', 'Double raw ores into molten metal, blend Bronze/Electrum/Manyullyn alloys, and cast modular tools.', { placeableKind: 'smeltery_controller' }),
};

export const FTB_MC_CRAFT_RECIPES: CraftRecipe[] = [
  // Core Vanilla Minecraft Recipes
  {
    id: 'mc_sticks',
    name: 'Wooden Sticks (x4)',
    modSuite: 'Minecraft',
    category: 'primitive',
    inputs: [{ itemId: 'wood_planks', qty: 2 }],
    outputId: 'stick',
    outputQty: 4,
  },
  {
    id: 'mc_furnace',
    name: 'Cobblestone Furnace',
    modSuite: 'Minecraft',
    category: 'primitive',
    inputs: [{ itemId: 'cobblestone', qty: 8 }],
    outputId: 'furnace',
    outputQty: 1,
  },
  {
    id: 'mc_shield',
    name: 'Oak & Iron Shield',
    modSuite: 'Minecraft',
    category: 'primitive',
    inputs: [
      { itemId: 'wood_planks', qty: 6 },
      { itemId: 'iron_ingot', qty: 1 },
    ],
    outputId: 'shield',
    outputQty: 1,
  },
  {
    id: 'mc_shears',
    name: 'Iron Shears',
    modSuite: 'Minecraft',
    category: 'primitive',
    inputs: [{ itemId: 'iron_ingot', qty: 2 }],
    outputId: 'shears',
    outputQty: 1,
  },
  {
    id: 'mc_bow',
    name: 'Hunter Bow',
    modSuite: 'Minecraft',
    category: 'primitive',
    inputs: [
      { itemId: 'stick', qty: 3 },
      { itemId: 'string', qty: 3 },
    ],
    outputId: 'bow',
    outputQty: 1,
  },
  {
    id: 'mc_arrows',
    name: 'Flint Arrows (x4)',
    modSuite: 'Minecraft',
    category: 'primitive',
    inputs: [
      { itemId: 'flint', qty: 1 },
      { itemId: 'stick', qty: 1 },
      { itemId: 'feather', qty: 1 },
    ],
    outputId: 'arrow',
    outputQty: 4,
  },
  {
    id: 'mc_bookshelf',
    name: 'Oak Bookshelf',
    modSuite: 'Minecraft',
    category: 'building',
    inputs: [
      { itemId: 'wood_planks', qty: 6 },
      { itemId: 'leather', qty: 2 },
    ],
    outputId: 'bookshelf',
    outputQty: 1,
  },
  {
    id: 'mc_glowstone',
    name: 'Glowstone Block',
    modSuite: 'Minecraft',
    category: 'building',
    inputs: [{ itemId: 'glowstone_dust', qty: 4 }],
    outputId: 'glowstone',
    outputQty: 1,
  },
  {
    id: 'mc_ender_eye',
    name: 'Eye of Ender',
    modSuite: 'Minecraft',
    category: 'mekanism',
    inputs: [
      { itemId: 'ender_pearl', qty: 1 },
      { itemId: 'blaze_rod', qty: 1 },
    ],
    outputId: 'ender_eye',
    outputQty: 2,
  },
  {
    id: 'mc_end_portal',
    name: 'The End Portal Frame',
    modSuite: 'Minecraft',
    category: 'powah',
    inputs: [
      { itemId: 'obsidian', qty: 6 },
      { itemId: 'ender_eye', qty: 6 },
      { itemId: 'diamond', qty: 2 },
    ],
    outputId: 'end_portal',
    outputQty: 1,
  },

  // Tinkers' Construct Smeltery
  {
    id: 'tc_seared_bricks',
    name: 'Seared Bricks (x4)',
    modSuite: "Tinkers' Construct",
    category: 'primitive',
    inputs: [
      { itemId: 'cobblestone', qty: 4 },
      { itemId: 'gravel', qty: 2 },
      { itemId: 'sand', qty: 2 },
    ],
    outputId: 'seared_brick',
    outputQty: 4,
  },
  {
    id: 'tc_smeltery_controller',
    name: "Tinkers' Smeltery Controller",
    modSuite: "Tinkers' Construct",
    category: 'mekanism',
    inputs: [
      { itemId: 'seared_brick', qty: 8 },
      { itemId: 'copper_ingot', qty: 4 },
      { itemId: 'furnace', qty: 1 },
    ],
    outputId: 'smeltery_controller',
    outputQty: 1,
  },

  // Flux Networks Wireless Power
  {
    id: 'fn_flux_dust',
    name: 'Flux Dust (x4)',
    modSuite: 'Flux Networks',
    category: 'powah',
    inputs: [
      { itemId: 'redstone', qty: 4 },
      { itemId: 'obsidian', qty: 1 },
    ],
    outputId: 'flux_dust',
    outputQty: 4,
  },
  {
    id: 'fn_flux_core',
    name: 'Flux Core (x2)',
    modSuite: 'Flux Networks',
    category: 'powah',
    inputs: [
      { itemId: 'flux_dust', qty: 4 },
      { itemId: 'obsidian', qty: 2 },
      { itemId: 'ender_eye', qty: 1 },
    ],
    outputId: 'flux_core',
    outputQty: 2,
  },
  {
    id: 'fn_flux_plug',
    name: 'Flux Plug (Wireless Input)',
    modSuite: 'Flux Networks',
    category: 'powah',
    inputs: [
      { itemId: 'flux_core', qty: 4 },
      { itemId: 'redstone', qty: 4 },
    ],
    outputId: 'flux_plug',
    outputQty: 1,
  },
  {
    id: 'fn_flux_point',
    name: 'Flux Point (Wireless Output)',
    modSuite: 'Flux Networks',
    category: 'powah',
    inputs: [
      { itemId: 'flux_core', qty: 4 },
      { itemId: 'iron_block', qty: 1 },
    ],
    outputId: 'flux_point',
    outputQty: 1,
  },
  {
    id: 'fn_flux_controller',
    name: 'Flux Controller (Wireless Charging)',
    modSuite: 'Flux Networks',
    category: 'powah',
    inputs: [
      { itemId: 'flux_core', qty: 4 },
      { itemId: 'diamond', qty: 2 },
      { itemId: 'obsidian', qty: 4 },
    ],
    outputId: 'flux_controller',
    outputQty: 1,
  },

  // ProjectE Transmutation & EMC
  {
    id: 'pe_philosophers_stone',
    name: "Philosopher's Stone",
    modSuite: 'ProjectE',
    category: 'powah',
    inputs: [
      { itemId: 'redstone', qty: 4 },
      { itemId: 'glowstone_dust', qty: 4 },
      { itemId: 'diamond', qty: 1 },
    ],
    outputId: 'philosophers_stone',
    outputQty: 1,
  },
  {
    id: 'pe_transmutation_table',
    name: 'ProjectE Transmutation Table',
    modSuite: 'ProjectE',
    category: 'powah',
    inputs: [
      { itemId: 'obsidian', qty: 4 },
      { itemId: 'stone', qty: 4 },
      { itemId: 'philosophers_stone', qty: 1 },
    ],
    outputId: 'transmutation_table',
    outputQty: 1,
  },
  {
    id: 'pe_alchemical_coal',
    name: 'Alchemical Coal',
    modSuite: 'ProjectE',
    category: 'powah',
    inputs: [{ itemId: 'coal', qty: 4 }],
    outputId: 'alchemical_coal',
    outputQty: 1,
  },
  {
    id: 'pe_mobius_fuel',
    name: 'Mobius Fuel',
    modSuite: 'ProjectE',
    category: 'powah',
    inputs: [{ itemId: 'alchemical_coal', qty: 4 }],
    outputId: 'mobius_fuel',
    outputQty: 1,
  },
  {
    id: 'pe_aeternalis_fuel',
    name: 'Aeternalis Fuel',
    modSuite: 'ProjectE',
    category: 'powah',
    inputs: [{ itemId: 'mobius_fuel', qty: 4 }],
    outputId: 'aeternalis_fuel',
    outputQty: 1,
  },
  {
    id: 'pe_dark_matter',
    name: 'Dark Matter',
    modSuite: 'ProjectE',
    category: 'powah',
    inputs: [
      { itemId: 'aeternalis_fuel', qty: 8 },
      { itemId: 'diamond', qty: 4 },
    ],
    outputId: 'dark_matter',
    outputQty: 1,
  },
  {
    id: 'pe_red_matter',
    name: 'Red Matter',
    modSuite: 'ProjectE',
    category: 'powah',
    inputs: [
      { itemId: 'dark_matter', qty: 3 },
      { itemId: 'aeternalis_fuel', qty: 6 },
    ],
    outputId: 'red_matter',
    outputQty: 1,
  },
  {
    id: 'pe_emc_collector',
    name: 'ProjectE Energy Collector MK1',
    modSuite: 'ProjectE',
    category: 'powah',
    inputs: [
      { itemId: 'glowstone', qty: 4 },
      { itemId: 'diamond', qty: 2 },
      { itemId: 'furnace', qty: 1 },
    ],
    outputId: 'emc_collector',
    outputQty: 1,
  },
];
