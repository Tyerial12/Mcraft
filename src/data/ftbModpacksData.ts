import type {
  CharacterProfile,
  FtbModpackId,
  MachineKind,
  ResourceItemId,
  WorldData,
  WorldMapType,
} from '../types/game.ts';
import type { ExtendedFtbQuest, QuestChapterMeta } from './rpgFtbData.ts';
import {
  FTB_ULTIMATE_DRACONIC_CHAPTERS,
  FTB_ULTIMATE_DRACONIC_QUESTS,
} from './ftbUltimateDraconicData.ts';

export interface FtbModpackProfile {
  id: FtbModpackId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  accentColor: string;
  defaultMapType: WorldMapType;
  featuredMods: string[];
  starterMachines: MachineKind[];
  recommendedChapters: string[];
}

export const FTB_MODPACK_PROFILES: FtbModpackProfile[] = [
  {
    id: 'all_in_one',
    name: 'FTB All-In-One Omni-Pack',
    shortName: 'All-In-One Omni',
    tagline:
      'Every Mod Combined: IC2 · GregTech · Mekanism · AE2 · Create · Botania · Thaumcraft · Bees · Ex Nihilo · ProjectE · Draconic',
    description:
      'The ultimate combined FTB experience featuring every single mod in the game simultaneously: IndustrialCraft 2, GregTech Fusion, Thermal Expansion, EnderIO, Mekanism 5x Ores, Applied Energistics 2, Create Kinetics, Botania Mana, Thaumcraft Arcane, Forestry Bees, Tinkers Construct, Ex Nihilo Sieves & Bonsais, ProjectE EMC, and Draconic Evolution Tier-8 Chaos Endgame.',
    accentColor: '#f43f5e',
    defaultMapType: 'standard',
    featuredMods: [
      'IC2',
      'GregTech',
      'Thermal',
      'EnderIO',
      'Mekanism 5x',
      'AE2',
      'Create',
      'Botania',
      'Thaumcraft',
      'Forestry Bees',
      'Tinkers Construct',
      'Ex Nihilo',
      'ProjectE EMC',
      'Draconic Evolution',
    ],
    starterMachines: [
      'firewood_boiler',
      'sag_mill',
      'auto_cooker',
      'cobble_generator',
      'tree_harvester',
      'forestry_multifarm',
      'sieve',
      'crucible',
      'oak_barrel',
      'bonsai_pot',
      'waterwheel',
      'pure_daisy',
      'botany_pot',
    ],
    recommendedChapters: [
      'chapter_1',
      'ch_ftb_ultimate_core',
      'ch_ic2_thermal_enderio',
      'chapter_2',
      'ch_revelations_industry',
      'chapter_create',
      'chapter_3',
      'ch_direwolf_automation',
      'chapter_ae2_deep',
      'chapter_turtles',
      'chapter_4',
      'ch_unleashed_magic_bees',
      'chapter_botania',
      'chapter_5',
      'chapter_reactors',
      'ch_draconic_endgame',
      'chapter_6',
    ],
  },
  {
    id: 'ftb_ultimate',
    name: 'FTB Ultimate',
    shortName: 'FTB Ultimate',
    tagline: 'IC2, GregTech, Thermal, AE, Thaumcraft, Bees & Draconic Endgame',
    description:
      'The iconic FTB Ultimate modpack experience: IndustrialCraft 2 Macerators & Mass Fabricators, GregTech Blast Furnaces & Fusion Reactors, Thermal Expansion, Applied Energistics, Thaumcraft Arcane Crucibles, Forestry Bees, and Draconic Evolution Endgame.',
    accentColor: '#f59e0b',
    defaultMapType: 'standard',
    featuredMods: [
      'IC2',
      'GregTech',
      'Thermal',
      'AE',
      'Thaumcraft',
      'Forestry Bees',
      'BuildCraft',
      'Draconic Evolution',
    ],
    starterMachines: [
      'firewood_boiler',
      'sag_mill',
      'auto_cooker',
      'cobble_generator',
      'tree_harvester',
    ],
    recommendedChapters: [
      'chapter_1',
      'ch_ftb_ultimate_core',
      'ch_ic2_thermal_enderio',
      'chapter_ae2_deep',
      'ch_unleashed_magic_bees',
      'ch_draconic_endgame',
    ],
  },
  {
    id: 'draconic_evolution',
    name: 'Draconic Evolution Endgame',
    shortName: 'Draconic Evolution',
    tagline: 'Draconium Fusion, Draconic Reactor, Awakened Armor & Chaos Shards',
    description:
      'Ultra-high-voltage endgame modpack centered on Draconium mining, Fusion Crafting Cores, Tier 8 Orbital Draconic Energy Cores, Draconic Reactors, Awakened Draconic Armor, Staff of Power, and GregTech Fusion.',
    accentColor: '#a855f7',
    defaultMapType: 'standard',
    featuredMods: [
      'Draconic Evolution',
      'Fusion Crafting',
      'Draconic Reactor',
      'GregTech Fusion',
      'IC2 Quantum',
      'AE2',
    ],
    starterMachines: [
      'firewood_boiler',
      'sag_mill',
      'auto_cooker',
      'cobble_generator',
      'tree_harvester',
    ],
    recommendedChapters: [
      'chapter_1',
      'ch_ftb_ultimate_core',
      'chapter_reactors',
      'ch_draconic_endgame',
      'chapter_6',
    ],
  },
  {
    id: 'infinity_evolved',
    name: 'FTB Infinity Evolved',
    shortName: 'Infinity Evolved',
    tagline: 'Flagship Kitchen-Sink Tech, Magic, AE2 & Endgame Infinity',
    description:
      'The complete classic FTB kitchen-sink pack combining Thermal, EnderIO, IC2, Mekanism, Applied Energistics 2, Create, Botania, Draconic Evolution, and Multiblock Reactors.',
    accentColor: '#10b981',
    defaultMapType: 'standard',
    featuredMods: ['Thermal', 'EnderIO', 'IC2', 'Mekanism', 'AE2', 'Create', 'Botania', 'Draconic'],
    starterMachines: [
      'firewood_boiler',
      'sag_mill',
      'auto_cooker',
      'cobble_generator',
      'tree_harvester',
    ],
    recommendedChapters: [
      'chapter_1',
      'ch_ic2_thermal_enderio',
      'chapter_2',
      'chapter_create',
      'chapter_ae2_deep',
      'chapter_reactors',
      'chapter_6',
    ],
  },
  {
    id: 'direwolf20',
    name: 'FTB Direwolf20',
    shortName: 'Direwolf20',
    tagline: 'Balanced Automation, AE2 Autocrafting, Flux Networks & Gadgets',
    description:
      'Classic 9x9 modded base-building focused on clean automation pipelines: Thermal & EnderIO processing, Molecular Assembler autocrafting, Mining/Building Gadgets, and wireless Tesseracts.',
    accentColor: '#22d3ee',
    defaultMapType: 'standard',
    featuredMods: ['Thermal', 'EnderIO', 'AE2', 'Flux Networks', 'Mining Gadgets', 'Mystical Ag'],
    starterMachines: [
      'firewood_boiler',
      'sag_mill',
      'auto_cooker',
      'oak_barrel',
      'tree_harvester',
    ],
    recommendedChapters: [
      'chapter_1',
      'ch_direwolf_automation',
      'chapter_3',
      'chapter_ae2_deep',
      'chapter_turtles',
      'ch_ic2_thermal_enderio',
    ],
  },
  {
    id: 'skyfactory',
    name: 'FTB SkyFactory',
    shortName: 'SkyFactory',
    tagline: 'Ex Nihilo Skyblock Island, Sieves, Crucibles & Hopping Bonsais',
    description:
      'Start on a classic 5x5 oak tree floating island and build a megabase from nothing using Ex Nihilo Barrels, Oak Sieves, Crucibles, Cobblestone Generators, and automated ore sieving.',
    accentColor: '#34d399',
    defaultMapType: 'skyblock',
    featuredMods: ['Ex Nihilo', 'Cobble Gen', 'Hopping Bonsais', 'Flux Networks', 'AE2', 'ProjectE'],
    starterMachines: [
      'sieve',
      'crucible',
      'oak_barrel',
      'cobble_generator',
      'bonsai_pot',
      'tree_harvester',
    ],
    recommendedChapters: [
      'chapter_1',
      'chapter_2',
      'chapter_3',
      'chapter_4',
      'chapter_5',
      'chapter_6',
      'ch_ic2_thermal_enderio',
    ],
  },
  {
    id: 'revelations',
    name: 'FTB Revelations',
    shortName: 'Revelations',
    tagline: 'Heavy Industrial Scaling: IC2, Mekanism 5x Ores, Create & Reactors',
    description:
      'Massive factory engineering centered on IndustrialCraft 2, Create kinetic chains, Mekanism 3x-5x chemical ore multiplication, Bigger Reactors steam turbines, and Deep Void Ore Miners.',
    accentColor: '#f59e0b',
    defaultMapType: 'standard',
    featuredMods: ['IC2', 'Mekanism', 'Create', 'Bigger Reactors', 'Void Miner', 'ComputerCraft'],
    starterMachines: [
      'firewood_boiler',
      'waterwheel',
      'sag_mill',
      'cobble_generator',
      'tree_harvester',
    ],
    recommendedChapters: [
      'chapter_1',
      'ch_revelations_industry',
      'chapter_2',
      'chapter_create',
      'chapter_reactors',
      'chapter_5',
      'ch_ic2_thermal_enderio',
    ],
  },
  {
    id: 'unleashed',
    name: 'FTB Unleashed',
    shortName: 'Unleashed Magic',
    tagline: 'Botania Mana, Arcane Infusion, Tinkers Forge, Bees & ProjectE',
    description:
      'Classic magic-meets-tech modpack spotlighting Botania Generating Flora, Runic Altars, Tinkers Construct tool modifiers, Forestry Apiculture bees, and ProjectE EMC transmutation.',
    accentColor: '#a855f7',
    defaultMapType: 'standard',
    featuredMods: ['Botania', 'Tinkers Construct', 'Forestry Bees', 'ProjectE', 'Arcane', 'AE2'],
    starterMachines: [
      'pure_daisy',
      'botany_pot',
      'oak_barrel',
      'auto_cooker',
      'tree_harvester',
    ],
    recommendedChapters: [
      'chapter_1',
      'ch_unleashed_magic_bees',
      'chapter_botania',
      'chapter_4',
      'chapter_3',
    ],
  },
];

export function getFtbModpackProfile(
  modpackId?: FtbModpackId | null,
  mapType?: WorldMapType
): FtbModpackProfile {
  if (modpackId) {
    const exact = FTB_MODPACK_PROFILES.find((p) => p.id === modpackId);
    if (exact) return exact;
  }
  if (mapType === 'skyblock') {
    return FTB_MODPACK_PROFILES.find((p) => p.id === 'skyfactory') || FTB_MODPACK_PROFILES[0];
  }
  return FTB_MODPACK_PROFILES.find((p) => p.id === 'ftb_ultimate') || FTB_MODPACK_PROFILES[0];
}

/**
 * STRICT COIN ECONOMY ALLOWLIST:
 * Coins may ONLY hire Base Guards and purchase these Tier 1 Starter Machines.
 * Every Tier 2-4 machine, conduit/cable, augment, pickaxe, weapon, armor set,
 * gadget, AE2 drive/controller, waystone, tesseract, and multiblock MUST BE CRAFTED.
 */
export const STARTER_COIN_MACHINE_KINDS: ReadonlySet<MachineKind> = new Set<MachineKind>([
  // Core Tier 1 Survival & Tech Starters (Furnace, Generator, Basic Crusher, Cobble Gen, Tree Farm, Storage)
  'auto_cooker',
  'firewood_boiler',
  'firewood_splitter',
  'sag_mill',
  'cobble_generator',
  'tree_harvester',
  'forestry_multifarm',
  'oak_barrel',
  'stone_barrel',
  // Modpack Tier 1 Entry Starters (Ex Nihilo, Create, Botania, Farming)
  'sieve',
  'crucible',
  'waterwheel',
  'pure_daisy',
  'bonsai_pot',
  'botany_pot',
]);

export const STARTER_COIN_ITEM_IDS: ReadonlySet<ResourceItemId> = new Set<ResourceItemId>([
  'chest',
  'crafting_table',
  'furnace',
  ...(Array.from(STARTER_COIN_MACHINE_KINDS) as ResourceItemId[]),
]);

export function isStarterCoinMachine(kind: MachineKind): boolean {
  return STARTER_COIN_MACHINE_KINDS.has(kind);
}

export function isStarterCoinItem(itemId: ResourceItemId): boolean {
  return STARTER_COIN_ITEM_IDS.has(itemId);
}

export const STARTER_MACHINE_COIN_METADATA: Partial<
  Record<MachineKind, { modSuite: string; starterRole: string }>
> = {
  auto_cooker: { modSuite: 'Thermal / Vanilla', starterRole: 'Tier 1 Starter Furnace & Cooker' },
  firewood_boiler: { modSuite: 'Thermal / IC2', starterRole: 'Tier 1 Starter FE Generator' },
  firewood_splitter: { modSuite: 'Thermal / Create', starterRole: 'Tier 1 Starter Fuel Prep' },
  sag_mill: { modSuite: 'EnderIO / IC2', starterRole: 'Tier 1 Starter Ore Crusher (2x Ore)' },
  cobble_generator: { modSuite: 'SkyFactory / Tech', starterRole: 'Tier 1 Starter Cobble Extruder' },
  tree_harvester: { modSuite: 'Forestry / Industrial Foregoing', starterRole: 'Tier 1 Starter Tree Farm Harvester' },
  forestry_multifarm: { modSuite: 'Forestry', starterRole: 'Tier 1 Starter Arboretum Tree Farm' },
  oak_barrel: { modSuite: 'Ex Nihilo / Storage', starterRole: 'Tier 1 Starter Storage & Compost Barrel' },
  stone_barrel: { modSuite: 'Ex Nihilo', starterRole: 'Tier 1 Starter Fluid/Obsidian Barrel' },
  sieve: { modSuite: 'SkyFactory / Ex Nihilo', starterRole: 'Tier 1 Starter Resource Sieve' },
  crucible: { modSuite: 'SkyFactory / Ex Nihilo', starterRole: 'Tier 1 Starter Lava Crucible' },
  waterwheel: { modSuite: 'Create', starterRole: 'Tier 1 Starter Kinetic Wheel (SU)' },
  pure_daisy: { modSuite: 'Botania / Unleashed', starterRole: 'Tier 1 Starter Mana Flora' },
  bonsai_pot: { modSuite: 'SkyFactory / Forestry', starterRole: 'Tier 1 Starter Hopping Tree Pot' },
  botany_pot: { modSuite: 'Unleashed / Farming', starterRole: 'Tier 1 Starter Crop Planter' },
};

// --- Helpers for new Modpack Quest Chapters ---
const countOwned = (ch: CharacterProfile, wd: WorldData, id: ResourceItemId): number =>
  (ch.inventory[id] || 0) + (wd.storageInventory[id] || 0);

const hasPlacedMachine = (wd: WorldData, kind: MachineKind): boolean =>
  wd.machines.some((m) => m.kind === kind);

export const FTB_MODPACK_EXTRA_CHAPTERS: QuestChapterMeta[] = [
  {
    id: 'ch_ic2_thermal_enderio',
    order: 12,
    title: 'IC2 · Thermal · EnderIO',
    subtitle: 'Classic FTB ore doubling, alloy smelting, power storage, and wireless Tesseracts.',
    accentColor: '#f59e0b',
  },
  {
    id: 'ch_direwolf_automation',
    order: 13,
    title: 'Direwolf20 Automation',
    subtitle: 'AE2 Molecular Assemblers, 3x3 Mining Gadgets, Building Templates & Flux Networks.',
    accentColor: '#22d3ee',
  },
  {
    id: 'ch_revelations_industry',
    order: 14,
    title: 'Revelations Industry',
    subtitle: 'Mekanism 3x-5x Ore Lines, Multiblock Reactors, Deep Void Miners & Antimatter.',
    accentColor: '#fb7185',
  },
  {
    id: 'ch_unleashed_magic_bees',
    order: 15,
    title: 'Unleashed Magic & Bees',
    subtitle: 'Botania Mana-Tech, Tinkers Forge Modifiers, Forestry Apiaries & ProjectE EMC.',
    accentColor: '#c084fc',
  },
  ...FTB_ULTIMATE_DRACONIC_CHAPTERS,
];

export const FTB_MODPACK_EXTRA_QUESTS: ExtendedFtbQuest[] = [
  // --- Chapter: IC2 · Thermal · EnderIO ---
  {
    id: 'mp_ic2_ore_doubling',
    chapterId: 'ch_ic2_thermal_enderio',
    title: 'Maceration & Ore Doubling',
    subtitle:
      'Place a Starter Ore Crusher (SAG Mill / Pulverizer) and crush raw ore into doubled clumps.',
    objectiveSummary: 'Place a SAG Mill / Crusher and hold 4+ Iron or Copper Clumps',
    prereqIds: [],
    rewardCredits: 300,
    rewardXp: 110,
    rewardItems: [
      { itemId: 'coal', qty: 16 },
      { itemId: 'iron_ingot', qty: 6 },
    ],
    isCompleted: (ch, wd) =>
      hasPlacedMachine(wd, 'sag_mill') &&
      (countOwned(ch, wd, 'clump_iron') >= 4 ||
        countOwned(ch, wd, 'clump_copper') >= 4 ||
        countOwned(ch, wd, 'iron_ingot') >= 12),
  },
  {
    id: 'mp_enderio_alloy',
    chapterId: 'ch_ic2_thermal_enderio',
    title: 'EnderIO Alloy Smelter',
    subtitle:
      'Craft and place an Alloy Smelter (Craft-Only Tier 2) to smelt Steel Plates and Energetic Alloy.',
    objectiveSummary: 'Craft & place an Alloy Smelter',
    prereqIds: ['mp_ic2_ore_doubling'],
    rewardCredits: 450,
    rewardXp: 150,
    rewardItems: [
      { itemId: 'redstone', qty: 12 },
      { itemId: 'steel_plate', qty: 4 },
    ],
    isCompleted: (ch, wd) =>
      hasPlacedMachine(wd, 'alloy_smelter') || countOwned(ch, wd, 'alloy_smelter') >= 1,
  },
  {
    id: 'mp_thermal_flux_cell',
    chapterId: 'ch_ic2_thermal_enderio',
    title: 'Thermal Energy Cell & Conduits',
    subtitle:
      'Craft Tri-Channel Conduits and a Flux Battery to stabilize your Forge Energy (FE/t) grid.',
    objectiveSummary: 'Craft & place a Flux Battery + 4+ Conduits',
    prereqIds: ['mp_enderio_alloy'],
    rewardCredits: 550,
    rewardXp: 180,
    rewardItems: [
      { itemId: 'power_cable', qty: 8 },
      { itemId: 'energetic_alloy', qty: 4 },
    ],
    isCompleted: (_ch, wd) => hasPlacedMachine(wd, 'flux_battery') && wd.cables.length >= 4,
  },
  {
    id: 'mp_tesseract_network',
    chapterId: 'ch_ic2_thermal_enderio',
    title: 'Dimensional Tesseract Grid',
    subtitle:
      'Craft a Tesseract to beam Forge Energy wirelessly across your base and outposts on shared channels.',
    objectiveSummary: 'Craft & place a Tesseract or Quantum Flux Transceiver',
    prereqIds: ['mp_thermal_flux_cell'],
    rewardCredits: 850,
    rewardXp: 260,
    rewardItems: [
      { itemId: 'vibrant_alloy', qty: 4 },
      { itemId: 'diamond', qty: 4 },
    ],
    isCompleted: (_ch, wd) => hasPlacedMachine(wd, 'ender_tesseract'),
  },

  // --- Chapter: Direwolf20 Automation ---
  {
    id: 'mp_dw20_ae2_vault',
    chapterId: 'ch_direwolf_automation',
    title: 'AE2 ME Controller & Digital Storage',
    subtitle:
      'Craft an AE2 ME Controller to unify chests into a searchable wireless Omni-Vault storage grid.',
    objectiveSummary: 'Craft & place an ME Controller',
    prereqIds: [],
    rewardCredits: 500,
    rewardXp: 160,
    rewardItems: [
      { itemId: 'fluix_crystal', qty: 8 },
      { itemId: 'certus_quartz', qty: 8 },
    ],
    isCompleted: (_ch, wd) => hasPlacedMachine(wd, 'me_controller'),
  },
  {
    id: 'mp_dw20_molecular_assembler',
    chapterId: 'ch_direwolf_automation',
    title: 'Molecular Assembler Autocrafting',
    subtitle:
      'Craft and place a Molecular Assembler to encode patterns and autocraft multi-step FTB recipes.',
    objectiveSummary: 'Craft & place a Molecular Assembler',
    prereqIds: ['mp_dw20_ae2_vault'],
    rewardCredits: 700,
    rewardXp: 220,
    rewardItems: [
      { itemId: 'logic_circuit', qty: 4 },
      { itemId: 'fluix_crystal', qty: 6 },
    ],
    isCompleted: (_ch, wd) =>
      hasPlacedMachine(wd, 'molecular_assembler') || hasPlacedMachine(wd, 'me_crafting_cpu'),
  },
  {
    id: 'mp_dw20_mining_gadget',
    chapterId: 'ch_direwolf_automation',
    title: 'Crafted 3x3 Mining Bore Upgrade',
    subtitle:
      'Craft your way up to a Diamond Pickaxe or Titanium Bore Laser (no buying tools with coins!).',
    objectiveSummary: 'Craft Iron, Diamond, or Titanium Bore Pickaxe tier',
    prereqIds: [],
    rewardCredits: 450,
    rewardXp: 150,
    rewardItems: [
      { itemId: 'diamond', qty: 2 },
      { itemId: 'redstone', qty: 12 },
    ],
    isCompleted: (ch) =>
      ch.pickaxeTier === 'iron' ||
      ch.pickaxeTier === 'diamond' ||
      ch.pickaxeTier === 'titanium_drill',
  },
  {
    id: 'mp_dw20_guard_perimeter',
    chapterId: 'ch_direwolf_automation',
    title: 'Fortified Base Guard Perimeter',
    subtitle:
      'Spend earned FTB Quest Coins to hire an armored Base Guard to patrol outside your claim at night.',
    objectiveSummary: 'Hire at least 1 Base Guard with Coins',
    prereqIds: [],
    rewardCredits: 400,
    rewardXp: 140,
    rewardItems: [
      { itemId: 'torch', qty: 16 },
      { itemId: 'iron_ingot', qty: 8 },
    ],
    isCompleted: (ch) => (ch.hiredGuards?.length || 0) >= 1,
  },

  // --- Chapter: Revelations Industry ---
  {
    id: 'mp_rev_mekanism_3x',
    chapterId: 'ch_revelations_industry',
    title: 'Mekanism 3x Ore Enrichment',
    subtitle:
      'Craft an Enrichment Chamber to triple ore yields and purify crystals for industrial scaling.',
    objectiveSummary: 'Craft & place an Enrichment Chamber',
    prereqIds: [],
    rewardCredits: 650,
    rewardXp: 200,
    rewardItems: [
      { itemId: 'steel_plate', qty: 6 },
      { itemId: 'crushed_osmium', qty: 6 },
    ],
    isCompleted: (_ch, wd) => hasPlacedMachine(wd, 'enrichment_chamber'),
  },
  {
    id: 'mp_rev_mekanism_5x',
    chapterId: 'ch_revelations_industry',
    title: 'Mekanism 5x Chemical Ore Line',
    subtitle:
      'Craft a Chemical Washer or Purification Chamber to push ore multiplication into Age IV/V.',
    objectiveSummary: 'Craft & place a Purification Chamber or Chemical Washer',
    prereqIds: ['mp_rev_mekanism_3x'],
    rewardCredits: 900,
    rewardXp: 280,
    rewardItems: [
      { itemId: 'uranium_ingot', qty: 4 },
      { itemId: 'vibrant_alloy', qty: 4 },
    ],
    isCompleted: (_ch, wd) =>
      hasPlacedMachine(wd, 'purification_chamber') || hasPlacedMachine(wd, 'chemical_washer'),
  },
  {
    id: 'mp_rev_fission_reactor',
    chapterId: 'ch_revelations_industry',
    title: 'Bigger Reactors Multiblock Core',
    subtitle:
      'Craft a Reactor Controller and Fuel Rods to generate massive passive FE/t or active steam.',
    objectiveSummary: 'Craft & place a Reactor Controller or Fission Reactor',
    prereqIds: ['mp_rev_mekanism_3x'],
    rewardCredits: 1200,
    rewardXp: 350,
    rewardItems: [
      { itemId: 'yellorium_ingot', qty: 6 },
      { itemId: 'diamond', qty: 6 },
    ],
    isCompleted: (_ch, wd) =>
      hasPlacedMachine(wd, 'reactor_controller') || hasPlacedMachine(wd, 'fission_reactor'),
  },
  {
    id: 'mp_rev_void_miner',
    chapterId: 'ch_revelations_industry',
    title: 'Deep Void Ore Miner',
    subtitle:
      'Craft a Void Ore Miner to beam infinite Uranium, Diamonds, Cinderite, and Starveil from bedrock.',
    objectiveSummary: 'Craft & place a Void Ore Miner',
    prereqIds: ['mp_rev_fission_reactor'],
    rewardCredits: 1500,
    rewardXp: 420,
    rewardItems: [
      { itemId: 'wyvern_core', qty: 1 },
      { itemId: 'diamond', qty: 8 },
    ],
    isCompleted: (_ch, wd) => hasPlacedMachine(wd, 'void_ore_miner'),
  },

  // --- Chapter: Unleashed Magic & Bees ---
  {
    id: 'mp_unleashed_botania_mana',
    chapterId: 'ch_unleashed_magic_bees',
    title: 'Botania Pure Daisy & Mana Pool',
    subtitle:
      'Place a Pure Daisy starter to purify Livingrock and craft a Mana Pool for Manasteel infusion.',
    objectiveSummary: 'Place a Pure Daisy or Mana Pool',
    prereqIds: [],
    rewardCredits: 350,
    rewardXp: 130,
    rewardItems: [
      { itemId: 'livingrock', qty: 8 },
      { itemId: 'livingwood', qty: 8 },
    ],
    isCompleted: (_ch, wd) => hasPlacedMachine(wd, 'pure_daisy') || hasPlacedMachine(wd, 'mana_pool'),
  },
  {
    id: 'mp_unleashed_tinkers_forge',
    chapterId: 'ch_unleashed_magic_bees',
    title: "Tinkers' Forge & Tool Modifiers",
    subtitle:
      "Craft and place a Tinkers' Forge to socket Quartz Sharpness, Lapis Fortune, and Obsidian Plating.",
    objectiveSummary: "Craft & place a Tinkers' Forge",
    prereqIds: [],
    rewardCredits: 500,
    rewardXp: 170,
    rewardItems: [
      { itemId: 'lapis_lazuli', qty: 8 },
      { itemId: 'iron_ingot', qty: 8 },
    ],
    isCompleted: (_ch, wd) => hasPlacedMachine(wd, 'tinkers_forge'),
  },
  {
    id: 'mp_unleashed_forestry_apiary',
    chapterId: 'ch_unleashed_magic_bees',
    title: 'Forestry Apiculture & Resource Bees',
    subtitle:
      'Craft an Industrial Apiary to breed resource-producing bees for passive ingots and royal combs.',
    objectiveSummary: 'Craft & place an Industrial Apiary or Forestry Multifarm',
    prereqIds: ['mp_unleashed_botania_mana'],
    rewardCredits: 650,
    rewardXp: 210,
    rewardItems: [
      { itemId: 'gold_ingot', qty: 6 },
      { itemId: 'wood_log', qty: 16 },
    ],
    isCompleted: (_ch, wd) =>
      hasPlacedMachine(wd, 'productive_apiary') || hasPlacedMachine(wd, 'forestry_multifarm'),
  },
  {
    id: 'mp_unleashed_terrasteel_flux',
    chapterId: 'ch_unleashed_magic_bees',
    title: 'Mana Fluxfield & Arcane Tech Bridge',
    subtitle:
      'Craft a Mana Fluxfield or Runic Infuser to bridge Botania Mana directly into Forge Energy & Runic Gear.',
    objectiveSummary: 'Craft & place a Mana Fluxfield or Runic Infuser',
    prereqIds: ['mp_unleashed_botania_mana'],
    rewardCredits: 850,
    rewardXp: 260,
    rewardItems: [
      { itemId: 'manasteel_ingot', qty: 6 },
      { itemId: 'mana_crystal', qty: 6 },
    ],
    isCompleted: (_ch, wd) =>
      hasPlacedMachine(wd, 'mana_fluxfield') || hasPlacedMachine(wd, 'runic_infuser'),
  },
  ...FTB_ULTIMATE_DRACONIC_QUESTS,
];
