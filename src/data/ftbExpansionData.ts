import type {
  Ae2StorageDriveId,
  CharacterProfile,
  FluidType,
  MachineKind,
  ResourceBeeId,
  ResourceItemId,
  SingularityTargetId,
  VoidMinerLensId,
  WorldData,
} from '../types/game.ts';

export interface ExpansionItemMeta {
  id: ResourceItemId;
  name: string;
  shortName: string;
  category: 'block' | 'ore' | 'resource' | 'tool' | 'machine' | 'cable' | 'augment';
  modSuite: string;
  color: string;
  accentColor: string;
  sellPrice: number;
  buyPrice: number;
  placeableKind?: string;
  description: string;
}

export interface ExpansionMachineSpec {
  kind: MachineKind;
  name: string;
  modSuite: string;
  generationKw: number;
  consumeKw: number;
  batteryCapacity: number;
  cycleSeconds: number;
  buyPrice: number;
  placeCostCoins: number;
  description: string;
}

export interface ExpansionSmeltRecipe {
  id: string;
  name: string;
  modSuite: string;
  inputId: ResourceItemId;
  inputQty: number;
  secondaryInputId?: ResourceItemId;
  secondaryInputQty?: number;
  outputId: ResourceItemId;
  outputQty: number;
  bonusOutputId?: ResourceItemId;
  bonusOutputQty?: number;
  requiredFluidKind?: FluidType;
  requiredFluidMb?: number;
}

export interface ExpansionCraftRecipe {
  id: string;
  name: string;
  modSuite: string;
  inputs: { itemId: ResourceItemId; qty: number }[];
  outputId: ResourceItemId;
  outputQty: number;
  description?: string;
}

/**
 * Rebalanced steady multi-hour XP curve (Level 1 -> 50+).
 * Early levels feel crisp while mid/late levels reward sustained automation, farming, and boss runs.
 */
export function xpForNextLevel(level: number): number {
  const lv = Math.max(1, Math.floor(level || 1));
  return Math.round(220 * lv + 28 * lv * lv);
}

/**
 * Computes the player's current FTB Progression Age (1..6) for HUD telemetry and balanced world scaling.
 */
export function getPlayerProgressionAge(
  character: CharacterProfile | null | undefined,
  world: WorldData | null | undefined
): { age: 1 | 2 | 3 | 4 | 5 | 6; title: string; accentColor: string } {
  if (!character || !world) {
    return { age: 1, title: 'Age I · Survival & Steam', accentColor: '#22c55e' };
  }
  const hasItem = (id: ResourceItemId) =>
    (character.inventory[id] || 0) + (world.storageInventory[id] || 0) > 0;
  const hasMachine = (kind: MachineKind) => world.machines.some((m) => m.kind === kind);

  if (
    hasItem('ftb_infinity_star') ||
    hasItem('antimatter_pellet') ||
    hasMachine('singularity_compressor') ||
    hasMachine('antimatter_synthesizer') ||
    hasMachine('creative_flux_cell') ||
    hasMachine('creative_compressor')
  ) {
    return { age: 6, title: 'Age VI · Infinity Star & Creative', accentColor: '#f59e0b' };
  }
  if (
    hasMachine('fission_reactor') ||
    hasMachine('steam_turbine') ||
    hasMachine('void_ore_miner') ||
    hasMachine('powah_reactor') ||
    hasItem('uranium_fuel_rod')
  ) {
    return { age: 5, title: 'Age V · Nuclear & Void Tech', accentColor: '#ef4444' };
  }
  if (
    hasMachine('growth_accelerator') ||
    hasItem('supremium_essence') ||
    hasItem('imperium_essence') ||
    hasItem('tertium_essence') ||
    hasMachine('nether_portal') ||
    hasMachine('twilight_portal')
  ) {
    return { age: 4, title: 'Age IV · Mystical Agri & Arcana', accentColor: '#a855f7' };
  }
  if (
    hasMachine('me_controller') ||
    hasMachine('productive_apiary') ||
    hasMachine('molecular_assembler') ||
    (world.ae2Drives && world.ae2Drives.length > 0)
  ) {
    return { age: 3, title: 'Age III · AE2 Logistics & Bees', accentColor: '#06b6d4' };
  }
  if (
    hasMachine('sag_mill') ||
    hasMachine('purification_chamber') ||
    hasMachine('chemical_washer') ||
    hasMachine('crystal_dissolver') ||
    hasMachine('water_pump') ||
    hasMachine('alloy_smelter')
  ) {
    return { age: 2, title: 'Age II · 5× Industrial Ore Works', accentColor: '#38bdf8' };
  }
  return { age: 1, title: 'Age I · Survival & Steam', accentColor: '#22c55e' };
}

// --- AE2 Tiered Storage Drives ---
export interface Ae2DriveSpec {
  id: Ae2StorageDriveId;
  name: string;
  shortLabel: string;
  itemCapacity: number; // Total stored items contributed to Omni-Vault capacity
  typeCapacity: number; // Distinct item types supported
  color: string;
}

export const AE2_DRIVE_SPECS: Record<Ae2StorageDriveId, Ae2DriveSpec> = {
  ae2_cell_1k: {
    id: 'ae2_cell_1k',
    name: '1k ME Storage Drive',
    shortLabel: '1k Cell',
    itemCapacity: 4096,
    typeCapacity: 63,
    color: '#38bdf8',
  },
  ae2_cell_4k: {
    id: 'ae2_cell_4k',
    name: '4k ME Storage Drive',
    shortLabel: '4k Cell',
    itemCapacity: 16384,
    typeCapacity: 63,
    color: '#22d3ee',
  },
  ae2_cell_16k: {
    id: 'ae2_cell_16k',
    name: '16k ME Storage Drive',
    shortLabel: '16k Cell',
    itemCapacity: 65536,
    typeCapacity: 126,
    color: '#a855f7',
  },
  ae2_cell_64k: {
    id: 'ae2_cell_64k',
    name: '64k ME Storage Drive',
    shortLabel: '64k Cell',
    itemCapacity: 262144,
    typeCapacity: 256,
    color: '#f59e0b',
  },
  ae2_cell_quantum: {
    id: 'ae2_cell_quantum',
    name: 'Quantum Singularity Storage Cell',
    shortLabel: 'Quantum Cell',
    itemCapacity: 2000000,
    typeCapacity: 512,
    color: '#ec4899',
  },
};

export const AE2_DRIVE_IDS: Ae2StorageDriveId[] = [
  'ae2_cell_1k',
  'ae2_cell_4k',
  'ae2_cell_16k',
  'ae2_cell_64k',
  'ae2_cell_quantum',
];

export const BASE_ME_VAULT_ITEM_CAPACITY = 6400; // Generous starter baseline for legacy saves

export function computeAe2VaultCapacity(
  drives: Ae2StorageDriveId[] | undefined,
  storageInventory: Partial<Record<ResourceItemId, number>>
): { usedItems: number; maxItems: number; usedTypes: number; maxTypes: number; driveCount: number } {
  const list = drives || [];
  let maxItems = BASE_ME_VAULT_ITEM_CAPACITY;
  let maxTypes = 96;
  for (const d of list) {
    const spec = AE2_DRIVE_SPECS[d];
    if (spec) {
      maxItems += spec.itemCapacity;
      maxTypes += spec.typeCapacity;
    }
  }
  let usedItems = 0;
  let usedTypes = 0;
  for (const qty of Object.values(storageInventory || {})) {
    if (qty && qty > 0) {
      usedItems += qty;
      usedTypes += 1;
    }
  }
  return { usedItems, maxItems, usedTypes, maxTypes, driveCount: list.length };
}

// --- Productive Bees Specifications ---
export interface ApiaryBeeSpec {
  id: ResourceBeeId;
  name: string;
  shortLabel: string;
  tier: 1 | 2 | 3 | 4;
  color: string;
  primaryDrop: ResourceItemId;
  primaryQty: number;
  secondaryDrop: ResourceItemId;
  secondaryChance: number;
  description: string;
}

export const APIARY_BEE_SPECS: Record<ResourceBeeId, ApiaryBeeSpec> = {
  iron_bee: {
    id: 'iron_bee',
    name: 'Ferrous Iron Bee Queen',
    shortLabel: 'Iron Bee',
    tier: 1,
    color: '#cbd5e1',
    primaryDrop: 'iron_ore',
    primaryQty: 2,
    secondaryDrop: 'honeycomb',
    secondaryChance: 0.75,
    description: 'Pollinates metallic veins to produce Raw Iron Ore and Golden Honeycombs.',
  },
  gold_bee: {
    id: 'gold_bee',
    name: 'Auric Gold Bee Queen',
    shortLabel: 'Gold Bee',
    tier: 2,
    color: '#fbbf24',
    primaryDrop: 'gold_ore',
    primaryQty: 2,
    secondaryDrop: 'honeycomb',
    secondaryChance: 0.8,
    description: 'Produces Raw Gold Ore and Golden Honeycombs inside a Productive Apiary.',
  },
  redstone_bee: {
    id: 'redstone_bee',
    name: 'Voltaic Redstone Bee Queen',
    shortLabel: 'Redstone Bee',
    tier: 2,
    color: '#ef4444',
    primaryDrop: 'redstone',
    primaryQty: 3,
    secondaryDrop: 'copper_ore',
    secondaryChance: 0.55,
    description: 'Generates high-purity Redstone Dust and Copper Ore continuously.',
  },
  diamond_bee: {
    id: 'diamond_bee',
    name: 'Crystalline Diamond Bee Queen',
    shortLabel: 'Diamond Bee',
    tier: 3,
    color: '#38bdf8',
    primaryDrop: 'diamond',
    primaryQty: 1,
    secondaryDrop: 'royal_jelly',
    secondaryChance: 0.4,
    description: 'Synthesizes Cobaltite Diamonds and precious Royal Jelly.',
  },
  uranium_bee: {
    id: 'uranium_bee',
    name: 'Isotope Uranium Bee Queen',
    shortLabel: 'Uranium Bee',
    tier: 3,
    color: '#84cc16',
    primaryDrop: 'uranium_ore',
    primaryQty: 2,
    secondaryDrop: 'royal_jelly',
    secondaryChance: 0.45,
    description: 'Harvests Raw Uranium Ore for Fission Reactor Fuel Rods.',
  },
  ender_bee: {
    id: 'ender_bee',
    name: 'Astral Ender Bee Queen',
    shortLabel: 'Ender Bee',
    tier: 3,
    color: '#10b981',
    primaryDrop: 'ender_pearl',
    primaryQty: 2,
    secondaryDrop: 'aether_crystal',
    secondaryChance: 0.5,
    description: 'Produces Ender Pearls and Charged Virex Crystals for AE2 logistics.',
  },
  draconic_bee: {
    id: 'draconic_bee',
    name: 'Draconic Infinity Bee Queen',
    shortLabel: 'Draconic Bee',
    tier: 4,
    color: '#a855f7',
    primaryDrop: 'inferium_essence',
    primaryQty: 4,
    secondaryDrop: 'twilight_crystal',
    secondaryChance: 0.45,
    description: 'Apex hive queen generating Inferium Essence, Starveil Crystals, and Royal Jelly.',
  },
};

export const APIARY_BEE_IDS: ResourceBeeId[] = Object.keys(APIARY_BEE_SPECS) as ResourceBeeId[];

// --- Void Ore Miner Laser Lenses & Tier Upgrades ---
export interface VoidLensSpec {
  id: VoidMinerLensId;
  name: string;
  shortLabel: string;
  color: string;
  focusSummary: string;
  drops: { itemId: ResourceItemId; weight: number }[];
}

export const VOID_LENS_SPECS: Record<VoidMinerLensId, VoidLensSpec> = {
  lens_crystal: {
    id: 'lens_crystal',
    name: 'Cyan Crystal Focusing Lens',
    shortLabel: 'Crystal Lens',
    color: '#22d3ee',
    focusSummary: 'Focuses Virex Crystal, Diamond, Gold & Lapis deep bedrock deposits',
    drops: [
      { itemId: 'crystal_ore', weight: 32 },
      { itemId: 'diamond', weight: 22 },
      { itemId: 'gold_ore', weight: 24 },
      { itemId: 'lapis_lazuli', weight: 22 },
    ],
  },
  lens_uranium: {
    id: 'lens_uranium',
    name: 'Emerald Isotope Lens',
    shortLabel: 'Uranium Lens',
    color: '#84cc16',
    focusSummary: 'Focuses Raw Uranium Ore, Iron, Copper & Thermal Coal seams',
    drops: [
      { itemId: 'uranium_ore', weight: 46 },
      { itemId: 'iron_ore', weight: 22 },
      { itemId: 'copper_ore', weight: 18 },
      { itemId: 'coal', weight: 14 },
    ],
  },
  lens_nether: {
    id: 'lens_nether',
    name: 'Pyroclast Caldera Lens',
    shortLabel: 'Caldera Lens',
    color: '#f97316',
    focusSummary: 'Draws Cinderite Ore, Blaze Rods, Gold & Obsidian from volcanic strata',
    drops: [
      { itemId: 'brimstone_ore', weight: 38 },
      { itemId: 'blaze_rod', weight: 22 },
      { itemId: 'gold_ore', weight: 22 },
      { itemId: 'obsidian', weight: 18 },
    ],
  },
  lens_twilight: {
    id: 'lens_twilight',
    name: 'Starveil Astral Lens',
    shortLabel: 'Starveil Lens',
    color: '#a855f7',
    focusSummary: 'Extracts Starveil Prism Crystals, Mana Crystals, Inferium & Ender Pearls',
    drops: [
      { itemId: 'twilight_crystal', weight: 36 },
      { itemId: 'mana_crystal', weight: 26 },
      { itemId: 'inferium_essence', weight: 22 },
      { itemId: 'ender_pearl', weight: 16 },
    ],
  },
  lens_quantum: {
    id: 'lens_quantum',
    name: 'Quantum Overdrive Lens',
    shortLabel: 'Quantum Lens',
    color: '#ec4899',
    focusSummary: 'Draws rich Endgame Ores: Uranium, Starveil, Cinderite, Diamonds & Inferium',
    drops: [
      { itemId: 'uranium_ore', weight: 25 },
      { itemId: 'twilight_crystal', weight: 22 },
      { itemId: 'brimstone_ore', weight: 20 },
      { itemId: 'diamond', weight: 18 },
      { itemId: 'inferium_essence', weight: 15 },
    ],
  },
};

export const VOID_LENS_IDS: VoidMinerLensId[] = Object.keys(VOID_LENS_SPECS) as VoidMinerLensId[];

export interface VoidMinerTierSpec {
  tier: 1 | 2 | 3 | 4;
  label: string;
  yieldMult: number;
  powerDrawKw: number;
  upgradeCoinCost: number;
  upgradeInputs: { itemId: ResourceItemId; qty: number }[];
}

export const VOID_MINER_TIERS: VoidMinerTierSpec[] = [
  {
    tier: 1,
    label: 'Tier 1 · Bedrock Bore',
    yieldMult: 1,
    powerDrawKw: 220,
    upgradeCoinCost: 0,
    upgradeInputs: [],
  },
  {
    tier: 2,
    label: 'Tier 2 · Deep-Strata Array',
    yieldMult: 2,
    powerDrawKw: 420,
    upgradeCoinCost: 2400,
    upgradeInputs: [
      { itemId: 'steel_plate', qty: 8 },
      { itemId: 'uranium_ingot', qty: 6 },
      { itemId: 'certus_processor', qty: 4 },
    ],
  },
  {
    tier: 3,
    label: 'Tier 3 · Mantle Resonance Rig',
    yieldMult: 4,
    powerDrawKw: 780,
    upgradeCoinCost: 5200,
    upgradeInputs: [
      { itemId: 'vibrant_alloy', qty: 8 },
      { itemId: 'brimstone_ingot', qty: 6 },
      { itemId: 'imperium_essence', qty: 4 },
    ],
  },
  {
    tier: 4,
    label: 'Tier 4 · Quantum Void Piercer',
    yieldMult: 7,
    powerDrawKw: 1350,
    upgradeCoinCost: 9600,
    upgradeInputs: [
      { itemId: 'twilight_alloy', qty: 8 },
      { itemId: 'supremium_essence', qty: 6 },
      { itemId: 'wyvern_core', qty: 2 },
    ],
  },
];

// --- Age VI Endgame Singularity Specs ---
export interface SingularitySpec {
  id: SingularityTargetId;
  name: string;
  shortLabel: string;
  requiredUnits: number;
  color: string;
  description: string;
  acceptedInputs: ResourceItemId[];
}

export const SINGULARITY_SPECS: Record<SingularityTargetId, SingularitySpec> = {
  metallic_singularity: {
    id: 'metallic_singularity',
    name: 'Metallic Singularity',
    shortLabel: 'Metallic',
    requiredUnits: 1000,
    color: '#94a3b8',
    description: 'Compress 1,000 ingots, ores, steel plates, or crushed metals into dense degenerate alloy.',
    acceptedInputs: [
      'iron_ingot',
      'copper_ingot',
      'gold_ingot',
      'steel_plate',
      'iron_ore',
      'copper_ore',
      'gold_ore',
      'uranium_ingot',
      'energetic_alloy',
    ],
  },
  arcane_singularity: {
    id: 'arcane_singularity',
    name: 'Arcane Crystal Singularity',
    shortLabel: 'Arcane',
    requiredUnits: 1000,
    color: '#38bdf8',
    description: 'Compress 1,000 crystals, redstone, lapis, runes, or diamonds into an arcane lens.',
    acceptedInputs: [
      'redstone',
      'lapis_lazuli',
      'aether_crystal',
      'mana_crystal',
      'crystal_ore',
      'diamond',
      'arcane_rune',
      'twilight_crystal',
    ],
  },
  botanical_singularity: {
    id: 'botanical_singularity',
    name: 'Botanical Essence Singularity',
    shortLabel: 'Botanical',
    requiredUnits: 1000,
    color: '#10b981',
    description: 'Compress 1,000 crops, logs, herbs, honeycombs, or mystical essences into living matter.',
    acceptedInputs: [
      'wood_log',
      'wheat',
      'potato',
      'mystic_herb',
      'honeycomb',
      'inferium_essence',
      'prudentium_essence',
      'mystical_essence',
    ],
  },
  quantum_singularity: {
    id: 'quantum_singularity',
    name: 'Quantum Flux Singularity',
    shortLabel: 'Quantum',
    requiredUnits: 1000,
    color: '#a855f7',
    description: 'Compress 1,000 coal, obsidian, monster essence, soul cores, or advanced alloys.',
    acceptedInputs: [
      'coal',
      'obsidian',
      'monster_essence',
      'ender_pearl',
      'blaze_rod',
      'brimstone_ingot',
      'vibrant_alloy',
      'blazegold_ingot',
      'soul_core',
      'twilight_alloy',
    ],
  },
};

export const SINGULARITY_IDS: SingularityTargetId[] = Object.keys(
  SINGULARITY_SPECS
) as SingularityTargetId[];

// --- New Machine Specs ---
export const FTB_EXPANSION_MACHINE_SPECS: Record<string, ExpansionMachineSpec> = {
  water_pump: {
    kind: 'water_pump',
    name: 'Electric Water & Brine Pump',
    modSuite: 'Fluid Logistics',
    generationKw: 0,
    consumeKw: 35,
    batteryCapacity: 2400,
    cycleSeconds: 1,
    buyPrice: 950,
    placeCostCoins: 0,
    description:
      'Draws infinite pressurized Water (600 mB/s) and solar-evaporated Brine (300 mB/s) into Thermal Fluid Pipes for 4×–5× Ore Refining and Fission Reactor cooling.',
  },
  purification_chamber: {
    kind: 'purification_chamber',
    name: '3× Ore Purification Chamber',
    modSuite: 'Mekanism Ore Works',
    generationKw: 0,
    consumeKw: 75,
    batteryCapacity: 4000,
    cycleSeconds: 4,
    buyPrice: 1450,
    placeCostCoins: 0,
    description:
      'Age II Stage-3 Refiner: Purifies 1 Raw Ore into 3× Purified Ore Clumps (smelts into 3× Ingots, or feeds into the SAG Mill).',
  },
  chemical_washer: {
    kind: 'chemical_washer',
    name: '4× Chemical Injection Washer',
    modSuite: 'Mekanism Ore Works',
    generationKw: 0,
    consumeKw: 120,
    batteryCapacity: 6000,
    cycleSeconds: 4,
    buyPrice: 2400,
    placeCostCoins: 0,
    description:
      'Age II Stage-4 Refiner: Injects piped Brine (250 mB) into 1 Raw Ore to yield 4× Ore Shards for massive metallurgical multiplication.',
  },
  crystal_dissolver: {
    kind: 'crystal_dissolver',
    name: '5× Crystal Dissolution Press',
    modSuite: 'Mekanism Ore Works',
    generationKw: 0,
    consumeKw: 185,
    batteryCapacity: 10000,
    cycleSeconds: 5,
    buyPrice: 3800,
    placeCostCoins: 0,
    description:
      'Age II Peak Refiner: Dissolves 1 Raw Ore with piped Brine/Water (400 mB) into 5× Pure Ore Crystals — full 5× Mekanism Ore Processing!',
  },
  fission_reactor: {
    kind: 'fission_reactor',
    name: 'Fission Reactor Core',
    modSuite: 'Mekanism Nuclear',
    generationKw: 480,
    consumeKw: 0,
    batteryCapacity: 40000,
    cycleSeconds: 2,
    buyPrice: 6800,
    placeCostCoins: 0,
    description:
      'Age V Liquid-Cooled Nuclear Reactor: Burn Uranium Fuel Rods with adjustable Control Rods (0–100%). Pipe Water coolant in to prevent 1,000 °C SCRAM overheat, export high-pressure Steam to Turbines, and collect Plutonium Waste.',
  },
  steam_turbine: {
    kind: 'steam_turbine',
    name: 'Industrial Steam Turbine',
    modSuite: 'Mekanism Nuclear',
    generationKw: 2400,
    consumeKw: 0,
    batteryCapacity: 120000,
    cycleSeconds: 1,
    buyPrice: 5400,
    placeCostCoins: 0,
    description:
      'Age V High-RPM Generator: Converts piped Steam from a Fission Reactor into up to 2,400+ GF/t at 2,400 RPM to power Void Miners and Antimatter Synthesizers.',
  },
  growth_accelerator: {
    kind: 'growth_accelerator',
    name: 'Mystical Growth Accelerator',
    modSuite: 'Mystical Agriculture',
    generationKw: 0,
    consumeKw: 45,
    batteryCapacity: 3000,
    cycleSeconds: 2,
    buyPrice: 1850,
    placeCostCoins: 0,
    description:
      'Age IV Botanical Pedestal: Emits emerald growth pulses accelerating nearby Farmland Crops and Hydroponic Planters within 4 blocks (stacks up to 4× speed) and passively distills Inferium Essence.',
  },
  productive_apiary: {
    kind: 'productive_apiary',
    name: 'Productive Resource Apiary',
    modSuite: 'Productive Bees',
    generationKw: 0,
    consumeKw: 55,
    batteryCapacity: 4000,
    cycleSeconds: 5,
    buyPrice: 2250,
    placeCostCoins: 0,
    description:
      'Age III–V Bee Hive: Socket up to 3 Resource Bee Queens (Iron, Gold, Redstone, Diamond, Uranium, Ender, Draconic) to passively harvest Ores, Gems, Honeycombs & Royal Jelly.',
  },
  void_ore_miner: {
    kind: 'void_ore_miner',
    name: 'Deep Void Ore Miner',
    modSuite: 'Environmental Tech',
    generationKw: 0,
    consumeKw: 220,
    batteryCapacity: 25000,
    cycleSeconds: 4,
    buyPrice: 6200,
    placeCostCoins: 0,
    description:
      'Age V Bedrock Laser Rig: Projects a high-energy beam into the void to materialize endless ores. Socket Focusing Lenses and upgrade from Tier 1 to Tier 4.',
  },
  singularity_compressor: {
    kind: 'singularity_compressor',
    name: 'Quantum Singularity Compressor',
    modSuite: 'Avaritia Endgame',
    generationKw: 0,
    consumeKw: 650,
    batteryCapacity: 80000,
    cycleSeconds: 3,
    buyPrice: 11500,
    placeCostCoins: 0,
    description:
      'Age VI Endgame Forge: Compresses 1,000 bulk Metallic, Arcane, Botanical, or Quantum resources into Elemental Singularities required for the FTB Infinity Star.',
  },
  antimatter_synthesizer: {
    kind: 'antimatter_synthesizer',
    name: 'Antimatter Pellet Synthesizer',
    modSuite: 'Mekanism Endgame',
    generationKw: 0,
    consumeKw: 1200,
    batteryCapacity: 150000,
    cycleSeconds: 6,
    buyPrice: 14000,
    placeCostCoins: 0,
    description:
      'Age VI Supercritical Phase Shifter: Channels massive Turbine Grid Flux and Plutonium Nuclear Waste into stabilized Antimatter Pellets.',
  },
  creative_flux_cell: {
    kind: 'creative_flux_cell',
    name: 'Creative Infinite Flux Cell',
    modSuite: 'FTB Infinity Endgame',
    generationKw: 50000,
    consumeKw: 0,
    batteryCapacity: 10000000,
    cycleSeconds: 1,
    buyPrice: 99999,
    placeCostCoins: 0,
    description:
      'Age VI Creative Trophy: Generates 50,000 GF/t endlessly with zero fuel required, powering an entire megabase permanently.',
  },
  creative_fluid_tank: {
    kind: 'creative_fluid_tank',
    name: 'Creative Infinite Fluid Tank',
    modSuite: 'FTB Infinity Endgame',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 99999,
    placeCostCoins: 0,
    description:
      'Age VI Creative Trophy: Supplies infinite pressurized Water, Brine, Steam, Liquid Mana, or Lava to any connected Thermal Fluid Pipe network.',
  },
  creative_compressor: {
    kind: 'creative_compressor',
    name: 'Creative Omni-Compressor',
    modSuite: 'FTB Infinity Endgame',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 2,
    buyPrice: 99999,
    placeCostCoins: 0,
    description:
      'Age VI Ultimate Creative Machine: Register any non-creative resource from your inventory or Omni-Vault to replicate +8 copies every 2 seconds.',
  },
};

// --- New Items ---
export const FTB_EXPANSION_ITEMS: Record<string, ExpansionItemMeta> = {
  // 3x-5x Ore Chain Intermediates
  clump_iron: {
    id: 'clump_iron',
    name: 'Purified Iron Clump (3×)',
    shortName: 'Iron Clump',
    category: 'ore',
    modSuite: 'Mekanism Ore Works',
    color: '#cbd5e1',
    accentColor: '#94a3b8',
    sellPrice: 14,
    buyPrice: 36,
    description: 'Stage-3 Purified Iron Clump. Smelt in an Induction Alloy Smelter for 1:1 Iron Ingots.',
  },
  clump_copper: {
    id: 'clump_copper',
    name: 'Purified Copper Clump (3×)',
    shortName: 'Copper Clump',
    category: 'ore',
    modSuite: 'Mekanism Ore Works',
    color: '#ea580c',
    accentColor: '#fdba74',
    sellPrice: 12,
    buyPrice: 30,
    description: 'Stage-3 Purified Copper Clump. Smelt in an Induction Alloy Smelter for 1:1 Copper Ingots.',
  },
  clump_gold: {
    id: 'clump_gold',
    name: 'Purified Gold Clump (3×)',
    shortName: 'Gold Clump',
    category: 'ore',
    modSuite: 'Mekanism Ore Works',
    color: '#eab308',
    accentColor: '#fef08a',
    sellPrice: 22,
    buyPrice: 54,
    description: 'Stage-3 Purified Gold Clump. Smelt in an Induction Alloy Smelter for 1:1 Gold Ingots.',
  },
  shard_iron: {
    id: 'shard_iron',
    name: 'Washed Iron Shard (4×)',
    shortName: 'Iron Shard',
    category: 'ore',
    modSuite: 'Mekanism Ore Works',
    color: '#e2e8f0',
    accentColor: '#38bdf8',
    sellPrice: 15,
    buyPrice: 38,
    description: 'Stage-4 Brine-Injected Iron Shard. Smelts directly into Iron Ingots.',
  },
  shard_copper: {
    id: 'shard_copper',
    name: 'Washed Copper Shard (4×)',
    shortName: 'Copper Shard',
    category: 'ore',
    modSuite: 'Mekanism Ore Works',
    color: '#fb923c',
    accentColor: '#38bdf8',
    sellPrice: 13,
    buyPrice: 32,
    description: 'Stage-4 Brine-Injected Copper Shard. Smelts directly into Copper Ingots.',
  },
  shard_gold: {
    id: 'shard_gold',
    name: 'Washed Gold Shard (4×)',
    shortName: 'Gold Shard',
    category: 'ore',
    modSuite: 'Mekanism Ore Works',
    color: '#facc15',
    accentColor: '#38bdf8',
    sellPrice: 24,
    buyPrice: 58,
    description: 'Stage-4 Brine-Injected Gold Shard. Smelts directly into Gold Ingots.',
  },
  crystal_iron: {
    id: 'crystal_iron',
    name: 'Pure Iron Crystal (5×)',
    shortName: 'Iron Crystal',
    category: 'ore',
    modSuite: 'Mekanism Ore Works',
    color: '#f8fafc',
    accentColor: '#22d3ee',
    sellPrice: 16,
    buyPrice: 42,
    description: 'Stage-5 Dissolved Iron Crystal (5× Yield). Smelts directly into Refined Iron Ingots.',
  },
  crystal_copper: {
    id: 'crystal_copper',
    name: 'Pure Copper Crystal (5×)',
    shortName: 'Copper Crystal',
    category: 'ore',
    modSuite: 'Mekanism Ore Works',
    color: '#f97316',
    accentColor: '#22d3ee',
    sellPrice: 14,
    buyPrice: 34,
    description: 'Stage-5 Dissolved Copper Crystal (5× Yield). Smelts directly into Refined Copper Ingots.',
  },
  crystal_gold: {
    id: 'crystal_gold',
    name: 'Pure Gold Crystal (5×)',
    shortName: 'Gold Crystal',
    category: 'ore',
    modSuite: 'Mekanism Ore Works',
    color: '#fde047',
    accentColor: '#22d3ee',
    sellPrice: 26,
    buyPrice: 64,
    description: 'Stage-5 Dissolved Gold Crystal (5× Yield). Smelts directly into Refined Gold Ingots.',
  },
  // Nuclear Materials
  uranium_ore: {
    id: 'uranium_ore',
    name: 'Raw Uranium Ore',
    shortName: 'Uranium Ore',
    category: 'ore',
    modSuite: 'Mekanism Nuclear',
    color: '#65a30d',
    accentColor: '#bef264',
    sellPrice: 48,
    buyPrice: 140,
    description: 'Radioactive heavy ore excavated by Deep-Core Bore Excavators, Void Ore Miners, Uranium Bees, or Uranium Seeds.',
  },
  uranium_ingot: {
    id: 'uranium_ingot',
    name: 'Enriched Uranium Ingot',
    shortName: 'Uranium',
    category: 'resource',
    modSuite: 'Mekanism Nuclear',
    color: '#84cc16',
    accentColor: '#d9f99d',
    sellPrice: 72,
    buyPrice: 195,
    description: 'Smelted Uranium fuel metal used to fabricate Fission Reactor Fuel Rods and Nuclear Alloys.',
  },
  uranium_fuel_rod: {
    id: 'uranium_fuel_rod',
    name: 'Fission Uranium Fuel Rod',
    shortName: 'Fuel Rod',
    category: 'resource',
    modSuite: 'Mekanism Nuclear',
    color: '#a3e635',
    accentColor: '#4d7c0f',
    sellPrice: 220,
    buyPrice: 540,
    description: 'Clad fissile fuel assembly. Load into a Fission Reactor Core to produce massive Steam and Plutonium Waste.',
  },
  plutonium_waste: {
    id: 'plutonium_waste',
    name: 'Reprocessed Plutonium Waste',
    shortName: 'Plutonium',
    category: 'resource',
    modSuite: 'Mekanism Nuclear',
    color: '#14b8a6',
    accentColor: '#2dd4bf',
    sellPrice: 185,
    buyPrice: 0,
    description: 'Spent nuclear fissile byproduct collected from Fission Reactors. Feed into an Antimatter Synthesizer to forge Antimatter Pellets.',
  },
  // AE2 Storage Drives
  ae2_cell_1k: {
    id: 'ae2_cell_1k',
    name: '1k ME Storage Drive',
    shortName: '1k ME Drive',
    category: 'resource',
    modSuite: 'Applied Energistics 2',
    color: '#38bdf8',
    accentColor: '#0284c7',
    sellPrice: 160,
    buyPrice: 420,
    description: 'Install in your Omni-Vault ME Controller to expand digital storage capacity by +4,096 items.',
  },
  ae2_cell_4k: {
    id: 'ae2_cell_4k',
    name: '4k ME Storage Drive',
    shortName: '4k ME Drive',
    category: 'resource',
    modSuite: 'Applied Energistics 2',
    color: '#22d3ee',
    accentColor: '#0891b2',
    sellPrice: 420,
    buyPrice: 1100,
    description: 'Mid-tier AE2 storage cell adding +16,384 item capacity to your Omni-Vault ME Controller.',
  },
  ae2_cell_16k: {
    id: 'ae2_cell_16k',
    name: '16k ME Storage Drive',
    shortName: '16k ME Drive',
    category: 'resource',
    modSuite: 'Applied Energistics 2',
    color: '#a855f7',
    accentColor: '#7e22ce',
    sellPrice: 1100,
    buyPrice: 2800,
    description: 'High-density AE2 storage cell adding +65,536 item capacity for industrial automation.',
  },
  ae2_cell_64k: {
    id: 'ae2_cell_64k',
    name: '64k ME Storage Drive',
    shortName: '64k ME Drive',
    category: 'resource',
    modSuite: 'Applied Energistics 2',
    color: '#f59e0b',
    accentColor: '#b45309',
    sellPrice: 2800,
    buyPrice: 6800,
    description: 'Megabase AE2 storage cell adding +262,144 item capacity to your Omni-Vault network.',
  },
  ae2_cell_quantum: {
    id: 'ae2_cell_quantum',
    name: 'Quantum Singularity Storage Cell',
    shortName: 'Quantum Cell',
    category: 'resource',
    modSuite: 'Applied Energistics 2',
    color: '#ec4899',
    accentColor: '#be185d',
    sellPrice: 6500,
    buyPrice: 0,
    description: 'Endgame spatial-compression drive adding +2,000,000 item capacity to your ME network.',
  },
  // Mystical Agriculture Essence Ladder
  inferium_essence: {
    id: 'inferium_essence',
    name: 'Inferium Essence (Tier 1)',
    shortName: 'Inferium',
    category: 'resource',
    modSuite: 'Mystical Agriculture',
    color: '#84cc16',
    accentColor: '#4d7c0f',
    sellPrice: 16,
    buyPrice: 45,
    description: 'Tier 1 Mystical Essence dropped by hostile mobs, Growth Accelerators, and Hydroponic Planters. Infuse 4× into Prudentium.',
  },
  prudentium_essence: {
    id: 'prudentium_essence',
    name: 'Prudentium Essence (Tier 2)',
    shortName: 'Prudentium',
    category: 'resource',
    modSuite: 'Mystical Agriculture',
    color: '#22c55e',
    accentColor: '#15803d',
    sellPrice: 68,
    buyPrice: 190,
    description: 'Tier 2 Mystical Essence infused from 4× Inferium Essence. Unlocks Iron, Gold & Redstone Resource Seeds.',
  },
  tertium_essence: {
    id: 'tertium_essence',
    name: 'Tertium Essence (Tier 3)',
    shortName: 'Tertium',
    category: 'resource',
    modSuite: 'Mystical Agriculture',
    color: '#f97316',
    accentColor: '#c2410c',
    sellPrice: 260,
    buyPrice: 680,
    description: 'Tier 3 Mystical Essence infused from 4× Prudentium Essence. Unlocks Virex, Caldera & Uranium Seeds.',
  },
  imperium_essence: {
    id: 'imperium_essence',
    name: 'Imperium Essence (Tier 4)',
    shortName: 'Imperium',
    category: 'resource',
    modSuite: 'Mystical Agriculture',
    color: '#06b6d4',
    accentColor: '#0e7490',
    sellPrice: 920,
    buyPrice: 2200,
    description: 'Tier 4 Mystical Essence infused from 4× Tertium Essence. Unlocks Diamond & Starveil Seeds.',
  },
  supremium_essence: {
    id: 'supremium_essence',
    name: 'Supremium Essence (Tier 5)',
    shortName: 'Supremium',
    category: 'resource',
    modSuite: 'Mystical Agriculture',
    color: '#ef4444',
    accentColor: '#b91c1c',
    sellPrice: 3200,
    buyPrice: 0,
    description: 'Tier 5 Apex Mystical Essence required for Nether Star Seeds, Void Miner T4, and the FTB Infinity Star.',
  },
  infusion_crystal: {
    id: 'infusion_crystal',
    name: 'Mystical Infusion Crystal',
    shortName: 'Infusion Cry.',
    category: 'resource',
    modSuite: 'Mystical Agriculture',
    color: '#38bdf8',
    accentColor: '#e0f2fe',
    sellPrice: 240,
    buyPrice: 620,
    description: 'Catalyst crystal required to infuse Mystical Essences up the Inferium → Supremium ladder.',
  },
  master_infusion_crystal: {
    id: 'master_infusion_crystal',
    name: 'Master Infusion Crystal',
    shortName: 'Master Cry.',
    category: 'resource',
    modSuite: 'Mystical Agriculture',
    color: '#f43f5e',
    accentColor: '#fecdd3',
    sellPrice: 1850,
    buyPrice: 0,
    description: 'Permanent endgame infusion catalyst that unlocks high-tier Supremium & Infinity crafting.',
  },
  // Mystical Resource Seeds
  coal_seeds: {
    id: 'coal_seeds',
    name: 'Coal Resource Seeds (T1)',
    shortName: 'Coal Seeds',
    category: 'resource',
    modSuite: 'Mystical Agriculture',
    color: '#475569',
    accentColor: '#84cc16',
    sellPrice: 45,
    buyPrice: 140,
    description: 'Mystical Agriculture Tier 1 Seeds. Process into Coal via Crafting or Hydroponic Planters.',
  },
  iron_seeds: {
    id: 'iron_seeds',
    name: 'Iron Resource Seeds (T2)',
    shortName: 'Iron Seeds',
    category: 'resource',
    modSuite: 'Mystical Agriculture',
    color: '#cbd5e1',
    accentColor: '#22c55e',
    sellPrice: 110,
    buyPrice: 310,
    description: 'Mystical Agriculture Tier 2 Seeds for renewable Iron Ore & Iron Ingot cultivation.',
  },
  gold_seeds: {
    id: 'gold_seeds',
    name: 'Gold Resource Seeds (T2)',
    shortName: 'Gold Seeds',
    category: 'resource',
    modSuite: 'Mystical Agriculture',
    color: '#fbbf24',
    accentColor: '#22c55e',
    sellPrice: 140,
    buyPrice: 380,
    description: 'Mystical Agriculture Tier 2 Seeds for renewable Gold Ore cultivation.',
  },
  redstone_seeds: {
    id: 'redstone_seeds',
    name: 'Redstone Resource Seeds (T2)',
    shortName: 'Redstone Seeds',
    category: 'resource',
    modSuite: 'Mystical Agriculture',
    color: '#ef4444',
    accentColor: '#22c55e',
    sellPrice: 125,
    buyPrice: 340,
    description: 'Mystical Agriculture Tier 2 Seeds yielding pure Redstone Dust batches.',
  },
  virex_seeds: {
    id: 'virex_seeds',
    name: 'Virex Crystal Seeds (T3)',
    shortName: 'Virex Seeds',
    category: 'resource',
    modSuite: 'Mystical Agriculture',
    color: '#38bdf8',
    accentColor: '#f97316',
    sellPrice: 280,
    buyPrice: 760,
    description: 'Mystical Agriculture Tier 3 Seeds yielding renewable Charged Virex Crystals.',
  },
  uranium_seeds: {
    id: 'uranium_seeds',
    name: 'Uranium Isotope Seeds (T3)',
    shortName: 'Uranium Seeds',
    category: 'resource',
    modSuite: 'Mystical Agriculture',
    color: '#84cc16',
    accentColor: '#f97316',
    sellPrice: 360,
    buyPrice: 980,
    description: 'Mystical Agriculture Tier 3 Seeds for renewable Fission Reactor Uranium.',
  },
  nether_seeds: {
    id: 'nether_seeds',
    name: 'Ashen Caldera Seeds (T3)',
    shortName: 'Caldera Seeds',
    category: 'resource',
    modSuite: 'Mystical Agriculture',
    color: '#f97316',
    accentColor: '#fbbf24',
    sellPrice: 340,
    buyPrice: 920,
    description: 'Mystical Agriculture Tier 3 Seeds yielding Cinderite Ore & Blaze Rods.',
  },
  diamond_seeds: {
    id: 'diamond_seeds',
    name: 'Cobaltite Diamond Seeds (T4)',
    shortName: 'Diamond Seeds',
    category: 'resource',
    modSuite: 'Mystical Agriculture',
    color: '#22d3ee',
    accentColor: '#06b6d4',
    sellPrice: 680,
    buyPrice: 1850,
    description: 'Mystical Agriculture Tier 4 Seeds yielding renewable Cobaltite Diamonds.',
  },
  twilight_seeds: {
    id: 'twilight_seeds',
    name: 'Starveil Astral Seeds (T4)',
    shortName: 'Starveil Seeds',
    category: 'resource',
    modSuite: 'Mystical Agriculture',
    color: '#a855f7',
    accentColor: '#06b6d4',
    sellPrice: 740,
    buyPrice: 1950,
    description: 'Mystical Agriculture Tier 4 Seeds yielding Starveil Prism Crystals.',
  },
  nether_star_seeds: {
    id: 'nether_star_seeds',
    name: 'Astral Star Crux Seeds (T5)',
    shortName: 'Star Seeds',
    category: 'resource',
    modSuite: 'Mystical Agriculture',
    color: '#f43f5e',
    accentColor: '#fde047',
    sellPrice: 2400,
    buyPrice: 0,
    description: 'Apex Tier 5 Supremium Seeds yielding Soul Cores, Wyvern Cores & Supremium Catalysts.',
  },
  // Productive Bees & Honey
  iron_bee: {
    id: 'iron_bee',
    name: 'Ferrous Iron Bee Queen',
    shortName: 'Iron Bee',
    category: 'resource',
    modSuite: 'Productive Bees',
    color: '#cbd5e1',
    accentColor: '#f59e0b',
    sellPrice: 180,
    buyPrice: 480,
    description: 'Socket into a Productive Apiary to continuously harvest Raw Iron Ore & Honeycombs.',
  },
  gold_bee: {
    id: 'gold_bee',
    name: 'Auric Gold Bee Queen',
    shortName: 'Gold Bee',
    category: 'resource',
    modSuite: 'Productive Bees',
    color: '#fbbf24',
    accentColor: '#d97706',
    sellPrice: 280,
    buyPrice: 760,
    description: 'Socket into a Productive Apiary to harvest Raw Gold Ore & Honeycombs.',
  },
  redstone_bee: {
    id: 'redstone_bee',
    name: 'Voltaic Redstone Bee Queen',
    shortName: 'Redstone Bee',
    category: 'resource',
    modSuite: 'Productive Bees',
    color: '#ef4444',
    accentColor: '#f59e0b',
    sellPrice: 250,
    buyPrice: 680,
    description: 'Socket into a Productive Apiary to produce Redstone Dust & Copper Ore.',
  },
  diamond_bee: {
    id: 'diamond_bee',
    name: 'Crystalline Diamond Bee Queen',
    shortName: 'Diamond Bee',
    category: 'resource',
    modSuite: 'Productive Bees',
    color: '#38bdf8',
    accentColor: '#f59e0b',
    sellPrice: 680,
    buyPrice: 1850,
    description: 'Socket into a Productive Apiary to harvest Cobaltite Diamonds & Royal Jelly.',
  },
  uranium_bee: {
    id: 'uranium_bee',
    name: 'Isotope Uranium Bee Queen',
    shortName: 'Uranium Bee',
    category: 'resource',
    modSuite: 'Productive Bees',
    color: '#84cc16',
    accentColor: '#f59e0b',
    sellPrice: 740,
    buyPrice: 1950,
    description: 'Socket into a Productive Apiary to generate Raw Uranium Ore for Fission Reactors.',
  },
  ender_bee: {
    id: 'ender_bee',
    name: 'Astral Ender Bee Queen',
    shortName: 'Ender Bee',
    category: 'resource',
    modSuite: 'Productive Bees',
    color: '#10b981',
    accentColor: '#f59e0b',
    sellPrice: 620,
    buyPrice: 1650,
    description: 'Socket into a Productive Apiary to produce Ender Pearls & Charged Virex Crystals.',
  },
  draconic_bee: {
    id: 'draconic_bee',
    name: 'Draconic Infinity Bee Queen',
    shortName: 'Draconic Bee',
    category: 'resource',
    modSuite: 'Productive Bees',
    color: '#a855f7',
    accentColor: '#fde047',
    sellPrice: 1850,
    buyPrice: 0,
    description: 'Apex Apiary Queen producing Inferium Essence & Starveil Prism Crystals.',
  },
  honeycomb: {
    id: 'honeycomb',
    name: 'Golden Resource Honeycomb',
    shortName: 'Honeycomb',
    category: 'resource',
    modSuite: 'Productive Bees',
    color: '#f59e0b',
    accentColor: '#fef08a',
    sellPrice: 24,
    buyPrice: 65,
    description: 'Rich wax comb harvested from Productive Apiaries. Smelt or craft into Royal Jelly, Gold, and Rations.',
  },
  royal_jelly: {
    id: 'royal_jelly',
    name: 'Pure Royal Jelly',
    shortName: 'Royal Jelly',
    category: 'resource',
    modSuite: 'Productive Bees',
    color: '#fde047',
    accentColor: '#f97316',
    sellPrice: 135,
    buyPrice: 360,
    description: 'Rare nutrient nectar used to breed high-tier Diamond, Uranium, and Draconic Bee Queens.',
  },
  // Void Miner Lenses
  lens_crystal: {
    id: 'lens_crystal',
    name: 'Cyan Crystal Focusing Lens',
    shortName: 'Crystal Lens',
    category: 'resource',
    modSuite: 'Environmental Tech',
    color: '#22d3ee',
    accentColor: '#0284c7',
    sellPrice: 280,
    buyPrice: 740,
    description: 'Install in a Deep Void Ore Miner to bias excavation toward Virex, Diamond, Gold & Lapis.',
  },
  lens_uranium: {
    id: 'lens_uranium',
    name: 'Emerald Isotope Lens',
    shortName: 'Uranium Lens',
    category: 'resource',
    modSuite: 'Environmental Tech',
    color: '#84cc16',
    accentColor: '#4d7c0f',
    sellPrice: 360,
    buyPrice: 920,
    description: 'Install in a Deep Void Ore Miner to extract dense Raw Uranium Ore seams.',
  },
  lens_nether: {
    id: 'lens_nether',
    name: 'Pyroclast Caldera Lens',
    shortName: 'Caldera Lens',
    category: 'resource',
    modSuite: 'Environmental Tech',
    color: '#f97316',
    accentColor: '#c2410c',
    sellPrice: 440,
    buyPrice: 1150,
    description: 'Install in a Deep Void Ore Miner to focus Cinderite Ore, Blaze Rods & Obsidian.',
  },
  lens_twilight: {
    id: 'lens_twilight',
    name: 'Starveil Astral Lens',
    shortName: 'Starveil Lens',
    category: 'resource',
    modSuite: 'Environmental Tech',
    color: '#a855f7',
    accentColor: '#7e22ce',
    sellPrice: 540,
    buyPrice: 1400,
    description: 'Install in a Deep Void Ore Miner to focus Starveil Crystals, Mana & Inferium.',
  },
  lens_quantum: {
    id: 'lens_quantum',
    name: 'Quantum Overdrive Lens',
    shortName: 'Quantum Lens',
    category: 'resource',
    modSuite: 'Environmental Tech',
    color: '#ec4899',
    accentColor: '#be185d',
    sellPrice: 1100,
    buyPrice: 0,
    description: 'Endgame multi-spectrum Void Lens yielding Uranium, Starveil, Cinderite, Diamonds & Inferium.',
  },
  // Age VI Endgame Singularities, Antimatter & Infinity Star
  metallic_singularity: {
    id: 'metallic_singularity',
    name: 'Metallic Singularity',
    shortName: 'Metal Sing.',
    category: 'resource',
    modSuite: 'Avaritia Endgame',
    color: '#cbd5e1',
    accentColor: '#38bdf8',
    sellPrice: 3800,
    buyPrice: 0,
    description: 'Compressed degenerate core of 1,000 metals forged in the Quantum Singularity Compressor.',
  },
  arcane_singularity: {
    id: 'arcane_singularity',
    name: 'Arcane Crystal Singularity',
    shortName: 'Arcane Sing.',
    category: 'resource',
    modSuite: 'Avaritia Endgame',
    color: '#22d3ee',
    accentColor: '#a855f7',
    sellPrice: 4200,
    buyPrice: 0,
    description: 'Compressed crystalline matrix of 1,000 arcane gems and runes.',
  },
  botanical_singularity: {
    id: 'botanical_singularity',
    name: 'Botanical Essence Singularity',
    shortName: 'Botan. Sing.',
    category: 'resource',
    modSuite: 'Avaritia Endgame',
    color: '#10b981',
    accentColor: '#84cc16',
    sellPrice: 3600,
    buyPrice: 0,
    description: 'Compressed living essence of 1,000 crops, herbs, honeycombs, and Mystical Essences.',
  },
  quantum_singularity: {
    id: 'quantum_singularity',
    name: 'Quantum Flux Singularity',
    shortName: 'Quant. Sing.',
    category: 'resource',
    modSuite: 'Avaritia Endgame',
    color: '#a855f7',
    accentColor: '#ec4899',
    sellPrice: 4600,
    buyPrice: 0,
    description: 'Compressed dark-matter core of 1,000 endgame alloys, obsidian, and soul matter.',
  },
  antimatter_pellet: {
    id: 'antimatter_pellet',
    name: 'Stabilized Antimatter Pellet',
    shortName: 'Antimatter',
    category: 'resource',
    modSuite: 'Mekanism Endgame',
    color: '#e879f9',
    accentColor: '#22d3ee',
    sellPrice: 4500,
    buyPrice: 0,
    description: 'Synthesized from Plutonium Waste and high-voltage Turbine power. Key reagent for the FTB Infinity Star.',
  },
  ftb_infinity_star: {
    id: 'ftb_infinity_star',
    name: 'FTB Infinity Star',
    shortName: 'Infinity Star',
    category: 'resource',
    modSuite: 'FTB Infinity Endgame',
    color: '#fbbf24',
    accentColor: '#ec4899',
    sellPrice: 25000,
    buyPrice: 0,
    description: 'The Ultimate Six-Age FTB Endgame Trophy! Forged from all 4 Singularities, Antimatter, Supremium & World Boss Trophies. Unlocks Creative-Tier Machines.',
  },
  creative_flight_matrix: {
    id: 'creative_flight_matrix',
    name: 'Creative Flight Matrix',
    shortName: 'Flight Matrix',
    category: 'tool',
    modSuite: 'FTB Infinity Endgame',
    color: '#fef08a',
    accentColor: '#ec4899',
    sellPrice: 12000,
    buyPrice: 0,
    description: 'Keep in your Backpack for infinite zero-drain Creative Flight & Hover across every dimension.',
  },
  // Placeable New Machines
  water_pump: {
    id: 'water_pump',
    name: 'Electric Water & Brine Pump',
    shortName: 'Water Pump',
    category: 'machine',
    modSuite: 'Fluid Logistics',
    color: '#0284c7',
    accentColor: '#38bdf8',
    sellPrice: 420,
    buyPrice: 950,
    placeableKind: 'water_pump',
    description: 'Pumps pressurized Water & Brine into Thermal Fluid Pipes for Ore Washing & Fission Cooling.',
  },
  purification_chamber: {
    id: 'purification_chamber',
    name: '3× Ore Purification Chamber',
    shortName: '3× Purifier',
    category: 'machine',
    modSuite: 'Mekanism Ore Works',
    color: '#0ea5e9',
    accentColor: '#7dd3fc',
    sellPrice: 680,
    buyPrice: 1450,
    placeableKind: 'purification_chamber',
    description: 'Turns 1 Raw Ore into 3× Purified Ore Clumps.',
  },
  chemical_washer: {
    id: 'chemical_washer',
    name: '4× Chemical Injection Washer',
    shortName: '4× Washer',
    category: 'machine',
    modSuite: 'Mekanism Ore Works',
    color: '#06b6d4',
    accentColor: '#f59e0b',
    sellPrice: 1120,
    buyPrice: 2400,
    placeableKind: 'chemical_washer',
    description: 'Uses piped Brine to turn 1 Raw Ore into 4× Ore Shards.',
  },
  crystal_dissolver: {
    id: 'crystal_dissolver',
    name: '5× Crystal Dissolution Press',
    shortName: '5× Dissolver',
    category: 'machine',
    modSuite: 'Mekanism Ore Works',
    color: '#8b5cf6',
    accentColor: '#22d3ee',
    sellPrice: 1800,
    buyPrice: 3800,
    placeableKind: 'crystal_dissolver',
    description: 'Uses piped Brine/Water to turn 1 Raw Ore into 5× Pure Ore Crystals.',
  },
  fission_reactor: {
    id: 'fission_reactor',
    name: 'Fission Reactor Core',
    shortName: 'Fission Core',
    category: 'machine',
    modSuite: 'Mekanism Nuclear',
    color: '#84cc16',
    accentColor: '#ef4444',
    sellPrice: 3100,
    buyPrice: 6800,
    placeableKind: 'fission_reactor',
    description: 'Liquid-cooled Uranium Fission Core with Control Rods, SCRAM safety, Steam export & Plutonium Waste.',
  },
  steam_turbine: {
    id: 'steam_turbine',
    name: 'Industrial Steam Turbine',
    shortName: 'Steam Turbine',
    category: 'machine',
    modSuite: 'Mekanism Nuclear',
    color: '#38bdf8',
    accentColor: '#f59e0b',
    sellPrice: 2450,
    buyPrice: 5400,
    placeableKind: 'steam_turbine',
    description: 'High-RPM Steam Turbine delivering up to 2,400+ GF/t from piped Fission Steam.',
  },
  growth_accelerator: {
    id: 'growth_accelerator',
    name: 'Mystical Growth Accelerator',
    shortName: 'Growth Accel.',
    category: 'machine',
    modSuite: 'Mystical Agriculture',
    color: '#10b981',
    accentColor: '#84cc16',
    sellPrice: 820,
    buyPrice: 1850,
    placeableKind: 'growth_accelerator',
    description: 'Boosts nearby crops & Hydroponic Planters up to 4× speed while distilling Inferium Essence.',
  },
  productive_apiary: {
    id: 'productive_apiary',
    name: 'Productive Resource Apiary',
    shortName: 'Bee Apiary',
    category: 'machine',
    modSuite: 'Productive Bees',
    color: '#f59e0b',
    accentColor: '#fef08a',
    sellPrice: 1020,
    buyPrice: 2250,
    placeableKind: 'productive_apiary',
    description: 'Houses up to 3 Resource Bee Queens producing Ores, Diamonds, Uranium, Honeycombs & Royal Jelly.',
  },
  void_ore_miner: {
    id: 'void_ore_miner',
    name: 'Deep Void Ore Miner',
    shortName: 'Void Miner',
    category: 'machine',
    modSuite: 'Environmental Tech',
    color: '#a855f7',
    accentColor: '#22d3ee',
    sellPrice: 2800,
    buyPrice: 6200,
    placeableKind: 'void_ore_miner',
    description: 'Upgradeable T1–T4 bedrock laser miner with Focusing Lens drop selection.',
  },
  singularity_compressor: {
    id: 'singularity_compressor',
    name: 'Quantum Singularity Compressor',
    shortName: 'Singularity Comp.',
    category: 'machine',
    modSuite: 'Avaritia Endgame',
    color: '#ec4899',
    accentColor: '#fbbf24',
    sellPrice: 5200,
    buyPrice: 11500,
    placeableKind: 'singularity_compressor',
    description: 'Compresses 1,000 bulk resources into Elemental Singularities for the FTB Infinity Star.',
  },
  antimatter_synthesizer: {
    id: 'antimatter_synthesizer',
    name: 'Antimatter Pellet Synthesizer',
    shortName: 'Antimatter Synth',
    category: 'machine',
    modSuite: 'Mekanism Endgame',
    color: '#c084fc',
    accentColor: '#38bdf8',
    sellPrice: 6400,
    buyPrice: 14000,
    placeableKind: 'antimatter_synthesizer',
    description: 'Converts Plutonium Waste + high Turbine GF/t into Stabilized Antimatter Pellets.',
  },
  creative_flux_cell: {
    id: 'creative_flux_cell',
    name: 'Creative Infinite Flux Cell',
    shortName: 'Creative Flux',
    category: 'machine',
    modSuite: 'FTB Infinity Endgame',
    color: '#fbbf24',
    accentColor: '#ec4899',
    sellPrice: 18000,
    buyPrice: 0,
    placeableKind: 'creative_flux_cell',
    description: 'Endgame Creative Trophy generating 50,000 GF/t endlessly.',
  },
  creative_fluid_tank: {
    id: 'creative_fluid_tank',
    name: 'Creative Infinite Fluid Tank',
    shortName: 'Creative Tank',
    category: 'machine',
    modSuite: 'FTB Infinity Endgame',
    color: '#22d3ee',
    accentColor: '#ec4899',
    sellPrice: 18000,
    buyPrice: 0,
    placeableKind: 'creative_fluid_tank',
    description: 'Endgame Creative Trophy supplying infinite Water, Brine, Steam, Liquid Mana, or Lava to Fluid Pipes.',
  },
  creative_compressor: {
    id: 'creative_compressor',
    name: 'Creative Omni-Compressor',
    shortName: 'Creative Dup.',
    category: 'machine',
    modSuite: 'FTB Infinity Endgame',
    color: '#ec4899',
    accentColor: '#fde047',
    sellPrice: 22000,
    buyPrice: 0,
    placeableKind: 'creative_compressor',
    description: 'Endgame Creative Trophy that infinitely duplicates any selected non-creative item.',
  },
};

// --- 3x / 4x / 5x Ore Processing Recipes ---
export const PURIFICATION_RECIPES: ExpansionSmeltRecipe[] = [
  {
    id: 'purify_iron_3x',
    name: '3× Purify Raw Iron Ore → 3× Iron Clumps',
    modSuite: 'Mekanism Ore Works',
    inputId: 'iron_ore',
    inputQty: 1,
    outputId: 'clump_iron',
    outputQty: 3,
  },
  {
    id: 'purify_copper_3x',
    name: '3× Purify Raw Copper Ore → 3× Copper Clumps',
    modSuite: 'Mekanism Ore Works',
    inputId: 'copper_ore',
    inputQty: 1,
    outputId: 'clump_copper',
    outputQty: 3,
  },
  {
    id: 'purify_gold_3x',
    name: '3× Purify Raw Gold Ore → 3× Gold Clumps',
    modSuite: 'Mekanism Ore Works',
    inputId: 'gold_ore',
    inputQty: 1,
    outputId: 'clump_gold',
    outputQty: 3,
  },
  {
    id: 'purify_uranium_3x',
    name: '3× Purify Uranium Ore → 3× Enriched Uranium',
    modSuite: 'Mekanism Ore Works',
    inputId: 'uranium_ore',
    inputQty: 1,
    outputId: 'uranium_ingot',
    outputQty: 3,
  },
];

export const CHEMICAL_WASHER_RECIPES: ExpansionSmeltRecipe[] = [
  {
    id: 'wash_iron_4x',
    name: '4× Brine Wash Raw Iron Ore → 4× Iron Shards',
    modSuite: 'Mekanism Ore Works',
    inputId: 'iron_ore',
    inputQty: 1,
    outputId: 'shard_iron',
    outputQty: 4,
    requiredFluidKind: 'brine',
    requiredFluidMb: 250,
  },
  {
    id: 'wash_copper_4x',
    name: '4× Brine Wash Raw Copper Ore → 4× Copper Shards',
    modSuite: 'Mekanism Ore Works',
    inputId: 'copper_ore',
    inputQty: 1,
    outputId: 'shard_copper',
    outputQty: 4,
    requiredFluidKind: 'brine',
    requiredFluidMb: 250,
  },
  {
    id: 'wash_gold_4x',
    name: '4× Brine Wash Raw Gold Ore → 4× Gold Shards',
    modSuite: 'Mekanism Ore Works',
    inputId: 'gold_ore',
    inputQty: 1,
    outputId: 'shard_gold',
    outputQty: 4,
    requiredFluidKind: 'brine',
    requiredFluidMb: 250,
  },
  {
    id: 'wash_uranium_4x',
    name: '4× Brine Wash Uranium Ore → 4× Enriched Uranium',
    modSuite: 'Mekanism Ore Works',
    inputId: 'uranium_ore',
    inputQty: 1,
    outputId: 'uranium_ingot',
    outputQty: 4,
    requiredFluidKind: 'brine',
    requiredFluidMb: 250,
  },
];

export const CRYSTAL_DISSOLVER_RECIPES: ExpansionSmeltRecipe[] = [
  {
    id: 'dissolve_iron_5x',
    name: '5× Dissolve Raw Iron Ore → 5× Iron Crystals',
    modSuite: 'Mekanism Ore Works',
    inputId: 'iron_ore',
    inputQty: 1,
    outputId: 'crystal_iron',
    outputQty: 5,
    requiredFluidKind: 'brine',
    requiredFluidMb: 400,
  },
  {
    id: 'dissolve_copper_5x',
    name: '5× Dissolve Raw Copper Ore → 5× Copper Crystals',
    modSuite: 'Mekanism Ore Works',
    inputId: 'copper_ore',
    inputQty: 1,
    outputId: 'crystal_copper',
    outputQty: 5,
    requiredFluidKind: 'brine',
    requiredFluidMb: 400,
  },
  {
    id: 'dissolve_gold_5x',
    name: '5× Dissolve Raw Gold Ore → 5× Gold Crystals',
    modSuite: 'Mekanism Ore Works',
    inputId: 'gold_ore',
    inputQty: 1,
    outputId: 'crystal_gold',
    outputQty: 5,
    requiredFluidKind: 'brine',
    requiredFluidMb: 400,
  },
  {
    id: 'dissolve_uranium_5x',
    name: '5× Dissolve Uranium Ore → 5× Enriched Uranium',
    modSuite: 'Mekanism Ore Works',
    inputId: 'uranium_ore',
    inputQty: 1,
    outputId: 'uranium_ingot',
    outputQty: 5,
    requiredFluidKind: 'brine',
    requiredFluidMb: 400,
  },
];

// Additional Alloy Smelter recipes for 3x-5x intermediates, Uranium, and Honeycombs
export const SMELT_EXPANSION_RECIPES: ExpansionSmeltRecipe[] = [
  {
    id: 'smelt_clump_iron',
    name: 'Smelt Purified Iron Clump → Iron Ingot',
    modSuite: 'Mekanism Ore Works',
    inputId: 'clump_iron',
    inputQty: 1,
    outputId: 'iron_ingot',
    outputQty: 1,
  },
  {
    id: 'smelt_clump_copper',
    name: 'Smelt Purified Copper Clump → Copper Ingot',
    modSuite: 'Mekanism Ore Works',
    inputId: 'clump_copper',
    inputQty: 1,
    outputId: 'copper_ingot',
    outputQty: 1,
  },
  {
    id: 'smelt_clump_gold',
    name: 'Smelt Purified Gold Clump → Gold Ingot',
    modSuite: 'Mekanism Ore Works',
    inputId: 'clump_gold',
    inputQty: 1,
    outputId: 'gold_ingot',
    outputQty: 1,
  },
  {
    id: 'smelt_shard_iron',
    name: 'Smelt Washed Iron Shard → Iron Ingot',
    modSuite: 'Mekanism Ore Works',
    inputId: 'shard_iron',
    inputQty: 1,
    outputId: 'iron_ingot',
    outputQty: 1,
  },
  {
    id: 'smelt_shard_copper',
    name: 'Smelt Washed Copper Shard → Copper Ingot',
    modSuite: 'Mekanism Ore Works',
    inputId: 'shard_copper',
    inputQty: 1,
    outputId: 'copper_ingot',
    outputQty: 1,
  },
  {
    id: 'smelt_shard_gold',
    name: 'Smelt Washed Gold Shard → Gold Ingot',
    modSuite: 'Mekanism Ore Works',
    inputId: 'shard_gold',
    inputQty: 1,
    outputId: 'gold_ingot',
    outputQty: 1,
  },
  {
    id: 'smelt_crystal_iron',
    name: 'Smelt Pure Iron Crystal → Iron Ingot',
    modSuite: 'Mekanism Ore Works',
    inputId: 'crystal_iron',
    inputQty: 1,
    outputId: 'iron_ingot',
    outputQty: 1,
  },
  {
    id: 'smelt_crystal_copper',
    name: 'Smelt Pure Copper Crystal → Copper Ingot',
    modSuite: 'Mekanism Ore Works',
    inputId: 'crystal_copper',
    inputQty: 1,
    outputId: 'copper_ingot',
    outputQty: 1,
  },
  {
    id: 'smelt_crystal_gold',
    name: 'Smelt Pure Gold Crystal → Gold Ingot',
    modSuite: 'Mekanism Ore Works',
    inputId: 'crystal_gold',
    inputQty: 1,
    outputId: 'gold_ingot',
    outputQty: 1,
  },
  {
    id: 'smelt_uranium_ore',
    name: 'Smelt Raw Uranium Ore → Enriched Uranium Ingot',
    modSuite: 'Mekanism Nuclear',
    inputId: 'uranium_ore',
    inputQty: 1,
    outputId: 'uranium_ingot',
    outputQty: 1,
  },
  {
    id: 'centrifuge_honeycomb_royal',
    name: 'Centrifuge Honeycombs → Pure Royal Jelly',
    modSuite: 'Productive Bees',
    inputId: 'honeycomb',
    inputQty: 4,
    outputId: 'royal_jelly',
    outputQty: 1,
  },
];

// --- New Crafting Recipes (Hand / Omni-Vault / AE2 Molecular Assembler) ---
export const CRAFT_EXPANSION_RECIPES: ExpansionCraftRecipe[] = [
  // Quick hand-smelt conversions for clumps/shards/crystals
  {
    id: 'craft_clump_iron_ingot',
    name: 'Refine 2× Iron Clumps → 2× Iron Ingots',
    modSuite: 'Mekanism Ore Works',
    inputs: [
      { itemId: 'clump_iron', qty: 2 },
      { itemId: 'coal', qty: 1 },
    ],
    outputId: 'iron_ingot',
    outputQty: 2,
  },
  {
    id: 'craft_shard_iron_ingot',
    name: 'Refine 2× Iron Shards → 2× Iron Ingots',
    modSuite: 'Mekanism Ore Works',
    inputs: [
      { itemId: 'shard_iron', qty: 2 },
      { itemId: 'coal', qty: 1 },
    ],
    outputId: 'iron_ingot',
    outputQty: 2,
  },
  {
    id: 'craft_crystal_iron_ingot',
    name: 'Refine 2× Iron Crystals → 2× Iron Ingots',
    modSuite: 'Mekanism Ore Works',
    inputs: [
      { itemId: 'crystal_iron', qty: 2 },
      { itemId: 'coal', qty: 1 },
    ],
    outputId: 'iron_ingot',
    outputQty: 2,
  },
  {
    id: 'craft_uranium_ingot_hand',
    name: 'Refine Raw Uranium Ore → Enriched Uranium',
    modSuite: 'Mekanism Nuclear',
    inputs: [
      { itemId: 'uranium_ore', qty: 1 },
      { itemId: 'coal', qty: 2 },
    ],
    outputId: 'uranium_ingot',
    outputQty: 1,
  },
  {
    id: 'craft_uranium_fuel_rod',
    name: 'Assemble Fission Uranium Fuel Rod',
    modSuite: 'Mekanism Nuclear',
    inputs: [
      { itemId: 'uranium_ingot', qty: 3 },
      { itemId: 'steel_plate', qty: 2 },
    ],
    outputId: 'uranium_fuel_rod',
    outputQty: 2,
  },
  // Age II Fluid & 3x-5x Ore Machines
  {
    id: 'craft_water_pump',
    name: 'Electric Water & Brine Pump',
    modSuite: 'Fluid Logistics',
    inputs: [
      { itemId: 'machine_frame', qty: 1 },
      { itemId: 'copper_coil', qty: 2 },
      { itemId: 'fluid_pipe', qty: 4 },
      { itemId: 'iron_ingot', qty: 4 },
    ],
    outputId: 'water_pump',
    outputQty: 1,
  },
  {
    id: 'craft_purification_chamber',
    name: '3× Ore Purification Chamber',
    modSuite: 'Mekanism Ore Works',
    inputs: [
      { itemId: 'machine_frame', qty: 1 },
      { itemId: 'steel_plate', qty: 4 },
      { itemId: 'energetic_alloy', qty: 2 },
      { itemId: 'gear_assembly', qty: 2 },
    ],
    outputId: 'purification_chamber',
    outputQty: 1,
  },
  {
    id: 'craft_chemical_washer',
    name: '4× Chemical Injection Washer',
    modSuite: 'Mekanism Ore Works',
    inputs: [
      { itemId: 'machine_frame', qty: 1 },
      { itemId: 'steel_plate', qty: 5 },
      { itemId: 'fluid_pipe', qty: 4 },
      { itemId: 'certus_processor', qty: 2 },
    ],
    outputId: 'chemical_washer',
    outputQty: 1,
  },
  {
    id: 'craft_crystal_dissolver',
    name: '5× Crystal Dissolution Press',
    modSuite: 'Mekanism Ore Works',
    inputs: [
      { itemId: 'machine_frame', qty: 2 },
      { itemId: 'vibrant_alloy', qty: 4 },
      { itemId: 'certus_processor', qty: 3 },
      { itemId: 'fluid_pipe', qty: 4 },
    ],
    outputId: 'crystal_dissolver',
    outputQty: 1,
  },
  // Age III AE2 Storage Drives
  {
    id: 'craft_ae2_cell_1k',
    name: '1k ME Storage Drive',
    modSuite: 'Applied Energistics 2',
    inputs: [
      { itemId: 'certus_processor', qty: 1 },
      { itemId: 'aether_crystal', qty: 2 },
      { itemId: 'redstone', qty: 4 },
      { itemId: 'iron_ingot', qty: 3 },
    ],
    outputId: 'ae2_cell_1k',
    outputQty: 1,
  },
  {
    id: 'craft_ae2_cell_4k',
    name: '4k ME Storage Drive',
    modSuite: 'Applied Energistics 2',
    inputs: [
      { itemId: 'ae2_cell_1k', qty: 2 },
      { itemId: 'certus_processor', qty: 2 },
      { itemId: 'energetic_alloy', qty: 2 },
    ],
    outputId: 'ae2_cell_4k',
    outputQty: 1,
  },
  {
    id: 'craft_ae2_cell_16k',
    name: '16k ME Storage Drive',
    modSuite: 'Applied Energistics 2',
    inputs: [
      { itemId: 'ae2_cell_4k', qty: 2 },
      { itemId: 'vibrant_alloy', qty: 3 },
      { itemId: 'diamond', qty: 2 },
    ],
    outputId: 'ae2_cell_16k',
    outputQty: 1,
  },
  {
    id: 'craft_ae2_cell_64k',
    name: '64k ME Storage Drive',
    modSuite: 'Applied Energistics 2',
    inputs: [
      { itemId: 'ae2_cell_16k', qty: 2 },
      { itemId: 'blazegold_ingot', qty: 4 },
      { itemId: 'twilight_crystal', qty: 2 },
    ],
    outputId: 'ae2_cell_64k',
    outputQty: 1,
  },
  {
    id: 'craft_ae2_cell_quantum',
    name: 'Quantum Singularity Storage Cell',
    modSuite: 'Applied Energistics 2',
    inputs: [
      { itemId: 'ae2_cell_64k', qty: 2 },
      { itemId: 'quantum_singularity', qty: 1 },
      { itemId: 'antimatter_pellet', qty: 1 },
    ],
    outputId: 'ae2_cell_quantum',
    outputQty: 1,
  },
  // Age III Productive Bees & Apiary
  {
    id: 'craft_productive_apiary',
    name: 'Productive Resource Apiary',
    modSuite: 'Productive Bees',
    inputs: [
      { itemId: 'wood_planks', qty: 12 },
      { itemId: 'machine_frame', qty: 1 },
      { itemId: 'gold_ingot', qty: 4 },
      { itemId: 'mystic_herb', qty: 4 },
    ],
    outputId: 'productive_apiary',
    outputQty: 1,
  },
  {
    id: 'craft_royal_jelly',
    name: 'Extract Pure Royal Jelly',
    modSuite: 'Productive Bees',
    inputs: [
      { itemId: 'honeycomb', qty: 4 },
      { itemId: 'mana_crystal', qty: 1 },
    ],
    outputId: 'royal_jelly',
    outputQty: 1,
  },
  {
    id: 'craft_iron_bee',
    name: 'Breed Ferrous Iron Bee Queen',
    modSuite: 'Productive Bees',
    inputs: [
      { itemId: 'iron_ingot', qty: 8 },
      { itemId: 'mystic_herb', qty: 4 },
      { itemId: 'wood_planks', qty: 4 },
    ],
    outputId: 'iron_bee',
    outputQty: 1,
  },
  {
    id: 'craft_gold_bee',
    name: 'Breed Auric Gold Bee Queen',
    modSuite: 'Productive Bees',
    inputs: [
      { itemId: 'iron_bee', qty: 1 },
      { itemId: 'gold_ingot', qty: 8 },
      { itemId: 'honeycomb', qty: 4 },
    ],
    outputId: 'gold_bee',
    outputQty: 1,
  },
  {
    id: 'craft_redstone_bee',
    name: 'Breed Voltaic Redstone Bee Queen',
    modSuite: 'Productive Bees',
    inputs: [
      { itemId: 'iron_bee', qty: 1 },
      { itemId: 'redstone', qty: 12 },
      { itemId: 'honeycomb', qty: 4 },
    ],
    outputId: 'redstone_bee',
    outputQty: 1,
  },
  {
    id: 'craft_ender_bee',
    name: 'Breed Astral Ender Bee Queen',
    modSuite: 'Productive Bees',
    inputs: [
      { itemId: 'gold_bee', qty: 1 },
      { itemId: 'ender_pearl', qty: 6 },
      { itemId: 'royal_jelly', qty: 2 },
    ],
    outputId: 'ender_bee',
    outputQty: 1,
  },
  {
    id: 'craft_diamond_bee',
    name: 'Breed Crystalline Diamond Bee Queen',
    modSuite: 'Productive Bees',
    inputs: [
      { itemId: 'gold_bee', qty: 1 },
      { itemId: 'diamond', qty: 4 },
      { itemId: 'royal_jelly', qty: 3 },
    ],
    outputId: 'diamond_bee',
    outputQty: 1,
  },
  {
    id: 'craft_uranium_bee',
    name: 'Breed Isotope Uranium Bee Queen',
    modSuite: 'Productive Bees',
    inputs: [
      { itemId: 'redstone_bee', qty: 1 },
      { itemId: 'uranium_ingot', qty: 4 },
      { itemId: 'royal_jelly', qty: 3 },
    ],
    outputId: 'uranium_bee',
    outputQty: 1,
  },
  {
    id: 'craft_draconic_bee',
    name: 'Breed Draconic Infinity Bee Queen',
    modSuite: 'Productive Bees',
    inputs: [
      { itemId: 'diamond_bee', qty: 1 },
      { itemId: 'ender_bee', qty: 1 },
      { itemId: 'royal_jelly', qty: 6 },
      { itemId: 'twilight_alloy', qty: 2 },
    ],
    outputId: 'draconic_bee',
    outputQty: 1,
  },
  // Age IV Mystical Agriculture Essence Ladder & Growth Accelerator
  {
    id: 'craft_infusion_crystal',
    name: 'Mystical Infusion Crystal',
    modSuite: 'Mystical Agriculture',
    inputs: [
      { itemId: 'diamond', qty: 2 },
      { itemId: 'mana_crystal', qty: 4 },
      { itemId: 'inferium_essence', qty: 4 },
    ],
    outputId: 'infusion_crystal',
    outputQty: 1,
  },
  {
    id: 'craft_inferium_from_herbs',
    name: 'Distill Inferium Essence (Starter Batch)',
    modSuite: 'Mystical Agriculture',
    inputs: [
      { itemId: 'mystic_herb', qty: 4 },
      { itemId: 'monster_essence', qty: 1 },
    ],
    outputId: 'inferium_essence',
    outputQty: 2,
  },
  {
    id: 'infuse_prudentium',
    name: 'Infuse Prudentium Essence (T2)',
    modSuite: 'Mystical Agriculture',
    inputs: [{ itemId: 'inferium_essence', qty: 4 }],
    outputId: 'prudentium_essence',
    outputQty: 1,
  },
  {
    id: 'infuse_tertium',
    name: 'Infuse Tertium Essence (T3)',
    modSuite: 'Mystical Agriculture',
    inputs: [{ itemId: 'prudentium_essence', qty: 4 }],
    outputId: 'tertium_essence',
    outputQty: 1,
  },
  {
    id: 'infuse_imperium',
    name: 'Infuse Imperium Essence (T4)',
    modSuite: 'Mystical Agriculture',
    inputs: [{ itemId: 'tertium_essence', qty: 4 }],
    outputId: 'imperium_essence',
    outputQty: 1,
  },
  {
    id: 'infuse_supremium',
    name: 'Infuse Supremium Essence (T5)',
    modSuite: 'Mystical Agriculture',
    inputs: [{ itemId: 'imperium_essence', qty: 4 }],
    outputId: 'supremium_essence',
    outputQty: 1,
  },
  {
    id: 'craft_master_infusion_crystal',
    name: 'Master Infusion Crystal',
    modSuite: 'Mystical Agriculture',
    inputs: [
      { itemId: 'infusion_crystal', qty: 1 },
      { itemId: 'supremium_essence', qty: 4 },
      { itemId: 'diamond', qty: 4 },
    ],
    outputId: 'master_infusion_crystal',
    outputQty: 1,
  },
  {
    id: 'craft_growth_accelerator',
    name: 'Mystical Growth Accelerator',
    modSuite: 'Mystical Agriculture',
    inputs: [
      { itemId: 'stone', qty: 8 },
      { itemId: 'prudentium_essence', qty: 2 },
      { itemId: 'aether_crystal', qty: 2 },
      { itemId: 'copper_coil', qty: 2 },
    ],
    outputId: 'growth_accelerator',
    outputQty: 1,
  },
  // Tiered Mystical Resource Seeds & Essence Harvest Conversions
  {
    id: 'craft_coal_seeds',
    name: 'Coal Resource Seeds (T1)',
    modSuite: 'Mystical Agriculture',
    inputs: [
      { itemId: 'wheat_seeds', qty: 2 },
      { itemId: 'inferium_essence', qty: 4 },
      { itemId: 'coal', qty: 4 },
    ],
    outputId: 'coal_seeds',
    outputQty: 1,
  },
  {
    id: 'craft_iron_seeds',
    name: 'Iron Resource Seeds (T2)',
    modSuite: 'Mystical Agriculture',
    inputs: [
      { itemId: 'wheat_seeds', qty: 2 },
      { itemId: 'prudentium_essence', qty: 2 },
      { itemId: 'iron_ingot', qty: 4 },
    ],
    outputId: 'iron_seeds',
    outputQty: 1,
  },
  {
    id: 'craft_gold_seeds',
    name: 'Gold Resource Seeds (T2)',
    modSuite: 'Mystical Agriculture',
    inputs: [
      { itemId: 'wheat_seeds', qty: 2 },
      { itemId: 'prudentium_essence', qty: 2 },
      { itemId: 'gold_ingot', qty: 4 },
    ],
    outputId: 'gold_seeds',
    outputQty: 1,
  },
  {
    id: 'craft_redstone_seeds',
    name: 'Redstone Resource Seeds (T2)',
    modSuite: 'Mystical Agriculture',
    inputs: [
      { itemId: 'wheat_seeds', qty: 2 },
      { itemId: 'prudentium_essence', qty: 2 },
      { itemId: 'redstone', qty: 6 },
    ],
    outputId: 'redstone_seeds',
    outputQty: 1,
  },
  {
    id: 'craft_virex_seeds',
    name: 'Virex Crystal Seeds (T3)',
    modSuite: 'Mystical Agriculture',
    inputs: [
      { itemId: 'iron_seeds', qty: 1 },
      { itemId: 'tertium_essence', qty: 2 },
      { itemId: 'aether_crystal', qty: 4 },
    ],
    outputId: 'virex_seeds',
    outputQty: 1,
  },
  {
    id: 'craft_uranium_seeds',
    name: 'Uranium Isotope Seeds (T3)',
    modSuite: 'Mystical Agriculture',
    inputs: [
      { itemId: 'iron_seeds', qty: 1 },
      { itemId: 'tertium_essence', qty: 2 },
      { itemId: 'uranium_ingot', qty: 4 },
    ],
    outputId: 'uranium_seeds',
    outputQty: 1,
  },
  {
    id: 'craft_nether_seeds',
    name: 'Ashen Caldera Seeds (T3)',
    modSuite: 'Mystical Agriculture',
    inputs: [
      { itemId: 'gold_seeds', qty: 1 },
      { itemId: 'tertium_essence', qty: 2 },
      { itemId: 'brimstone_ingot', qty: 2 },
    ],
    outputId: 'nether_seeds',
    outputQty: 1,
  },
  {
    id: 'craft_diamond_seeds',
    name: 'Cobaltite Diamond Seeds (T4)',
    modSuite: 'Mystical Agriculture',
    inputs: [
      { itemId: 'virex_seeds', qty: 1 },
      { itemId: 'imperium_essence', qty: 2 },
      { itemId: 'diamond', qty: 4 },
    ],
    outputId: 'diamond_seeds',
    outputQty: 1,
  },
  {
    id: 'craft_twilight_seeds',
    name: 'Starveil Astral Seeds (T4)',
    modSuite: 'Mystical Agriculture',
    inputs: [
      { itemId: 'virex_seeds', qty: 1 },
      { itemId: 'imperium_essence', qty: 2 },
      { itemId: 'twilight_crystal', qty: 4 },
    ],
    outputId: 'twilight_seeds',
    outputQty: 1,
  },
  {
    id: 'craft_nether_star_seeds',
    name: 'Astral Star Crux Seeds (T5)',
    modSuite: 'Mystical Agriculture',
    inputs: [
      { itemId: 'diamond_seeds', qty: 1 },
      { itemId: 'twilight_seeds', qty: 1 },
      { itemId: 'supremium_essence', qty: 4 },
      { itemId: 'soul_core', qty: 2 },
    ],
    outputId: 'nether_star_seeds',
    outputQty: 1,
  },
  // Transmute Essences into Ores directly
  {
    id: 'essence_to_iron',
    name: 'Transmute Prudentium → 6× Iron Ore',
    modSuite: 'Mystical Agriculture',
    inputs: [{ itemId: 'prudentium_essence', qty: 1 }],
    outputId: 'iron_ore',
    outputQty: 6,
  },
  {
    id: 'essence_to_uranium',
    name: 'Transmute Tertium → 4× Uranium Ore',
    modSuite: 'Mystical Agriculture',
    inputs: [{ itemId: 'tertium_essence', qty: 1 }],
    outputId: 'uranium_ore',
    outputQty: 4,
  },
  {
    id: 'essence_to_diamond',
    name: 'Transmute Imperium → 3× Cobaltite Diamonds',
    modSuite: 'Mystical Agriculture',
    inputs: [{ itemId: 'imperium_essence', qty: 1 }],
    outputId: 'diamond',
    outputQty: 3,
  },
  // Age V Nuclear Reactors, Turbines & Void Ore Miner
  {
    id: 'craft_fission_reactor',
    name: 'Fission Reactor Core',
    modSuite: 'Mekanism Nuclear',
    inputs: [
      { itemId: 'machine_frame', qty: 2 },
      { itemId: 'steel_plate', qty: 10 },
      { itemId: 'uranium_fuel_rod', qty: 2 },
      { itemId: 'certus_processor', qty: 4 },
    ],
    outputId: 'fission_reactor',
    outputQty: 1,
  },
  {
    id: 'craft_steam_turbine',
    name: 'Industrial Steam Turbine',
    modSuite: 'Mekanism Nuclear',
    inputs: [
      { itemId: 'machine_frame', qty: 2 },
      { itemId: 'copper_coil', qty: 6 },
      { itemId: 'steel_plate', qty: 8 },
      { itemId: 'energetic_alloy', qty: 4 },
    ],
    outputId: 'steam_turbine',
    outputQty: 1,
  },
  {
    id: 'craft_void_ore_miner',
    name: 'Deep Void Ore Miner (T1)',
    modSuite: 'Environmental Tech',
    inputs: [
      { itemId: 'machine_frame', qty: 2 },
      { itemId: 'vibrant_alloy', qty: 6 },
      { itemId: 'diamond', qty: 6 },
      { itemId: 'certus_processor', qty: 4 },
    ],
    outputId: 'void_ore_miner',
    outputQty: 1,
  },
  {
    id: 'craft_lens_crystal',
    name: 'Cyan Crystal Focusing Lens',
    modSuite: 'Environmental Tech',
    inputs: [
      { itemId: 'glass', qty: 6 },
      { itemId: 'aether_crystal', qty: 4 },
      { itemId: 'diamond', qty: 2 },
    ],
    outputId: 'lens_crystal',
    outputQty: 1,
  },
  {
    id: 'craft_lens_uranium',
    name: 'Emerald Isotope Lens',
    modSuite: 'Environmental Tech',
    inputs: [
      { itemId: 'glass', qty: 6 },
      { itemId: 'uranium_ingot', qty: 4 },
      { itemId: 'inferium_essence', qty: 4 },
    ],
    outputId: 'lens_uranium',
    outputQty: 1,
  },
  {
    id: 'craft_lens_nether',
    name: 'Pyroclast Caldera Lens',
    modSuite: 'Environmental Tech',
    inputs: [
      { itemId: 'glass', qty: 6 },
      { itemId: 'brimstone_ingot', qty: 3 },
      { itemId: 'blazegold_ingot', qty: 2 },
    ],
    outputId: 'lens_nether',
    outputQty: 1,
  },
  {
    id: 'craft_lens_twilight',
    name: 'Starveil Astral Lens',
    modSuite: 'Environmental Tech',
    inputs: [
      { itemId: 'glass', qty: 6 },
      { itemId: 'twilight_crystal', qty: 4 },
      { itemId: 'arcane_rune', qty: 2 },
    ],
    outputId: 'lens_twilight',
    outputQty: 1,
  },
  {
    id: 'craft_lens_quantum',
    name: 'Quantum Overdrive Lens',
    modSuite: 'Environmental Tech',
    inputs: [
      { itemId: 'lens_crystal', qty: 1 },
      { itemId: 'lens_uranium', qty: 1 },
      { itemId: 'lens_twilight', qty: 1 },
      { itemId: 'supremium_essence', qty: 2 },
    ],
    outputId: 'lens_quantum',
    outputQty: 1,
  },
  // Age VI Endgame Machines, FTB Infinity Star & Creative-Tier Craftables
  {
    id: 'craft_singularity_compressor',
    name: 'Quantum Singularity Compressor',
    modSuite: 'Avaritia Endgame',
    inputs: [
      { itemId: 'machine_frame', qty: 4 },
      { itemId: 'twilight_alloy', qty: 6 },
      { itemId: 'brimstone_ingot', qty: 6 },
      { itemId: 'wyvern_core', qty: 2 },
    ],
    outputId: 'singularity_compressor',
    outputQty: 1,
  },
  {
    id: 'craft_antimatter_synthesizer',
    name: 'Antimatter Pellet Synthesizer',
    modSuite: 'Mekanism Endgame',
    inputs: [
      { itemId: 'machine_frame', qty: 4 },
      { itemId: 'uranium_fuel_rod', qty: 4 },
      { itemId: 'twilight_alloy', qty: 6 },
      { itemId: 'supremium_essence', qty: 2 },
    ],
    outputId: 'antimatter_synthesizer',
    outputQty: 1,
  },
  {
    id: 'craft_ftb_infinity_star',
    name: 'Forge FTB Infinity Star (Ultimate Endgame)',
    modSuite: 'FTB Infinity Endgame',
    inputs: [
      { itemId: 'metallic_singularity', qty: 1 },
      { itemId: 'arcane_singularity', qty: 1 },
      { itemId: 'botanical_singularity', qty: 1 },
      { itemId: 'quantum_singularity', qty: 1 },
      { itemId: 'antimatter_pellet', qty: 2 },
      { itemId: 'supremium_essence', qty: 4 },
      { itemId: 'boss_trophy_warden', qty: 1 },
      { itemId: 'boss_trophy_colossus', qty: 1 },
      { itemId: 'boss_trophy_lich', qty: 1 },
    ],
    outputId: 'ftb_infinity_star',
    outputQty: 1,
  },
  {
    id: 'craft_creative_flux_cell',
    name: 'Creative Infinite Flux Cell (50,000 GF/t)',
    modSuite: 'FTB Infinity Endgame',
    inputs: [
      { itemId: 'ftb_infinity_star', qty: 1 },
      { itemId: 'flux_battery', qty: 2 },
      { itemId: 'antimatter_pellet', qty: 2 },
    ],
    outputId: 'creative_flux_cell',
    outputQty: 1,
  },
  {
    id: 'craft_creative_fluid_tank',
    name: 'Creative Infinite Fluid Tank',
    modSuite: 'FTB Infinity Endgame',
    inputs: [
      { itemId: 'ftb_infinity_star', qty: 1 },
      { itemId: 'water_pump', qty: 2 },
      { itemId: 'antimatter_pellet', qty: 1 },
    ],
    outputId: 'creative_fluid_tank',
    outputQty: 1,
  },
  {
    id: 'craft_creative_compressor',
    name: 'Creative Omni-Compressor (Item Replicator)',
    modSuite: 'FTB Infinity Endgame',
    inputs: [
      { itemId: 'ftb_infinity_star', qty: 1 },
      { itemId: 'singularity_compressor', qty: 1 },
      { itemId: 'antimatter_pellet', qty: 2 },
    ],
    outputId: 'creative_compressor',
    outputQty: 1,
  },
  {
    id: 'craft_creative_flight_matrix',
    name: 'Creative Flight Matrix',
    modSuite: 'FTB Infinity Endgame',
    inputs: [
      { itemId: 'ftb_infinity_star', qty: 1 },
      { itemId: 'supremium_essence', qty: 4 },
      { itemId: 'wyvern_core', qty: 2 },
    ],
    outputId: 'creative_flight_matrix',
    outputQty: 1,
  },
];
