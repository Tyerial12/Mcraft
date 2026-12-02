import type {
  BossId,
  CharacterProfile,
  DimensionId,
  ElixirId,
  GearRarity,
  LootBagRarity,
  MachineKind,
  PlacedTrophyPedestal,
  ResourceItemId,
  RunicEnchantId,
  SkillBranch,
  SkillNodeId,
  SpellId,
  TinkersModifierId,
  WorldData,
} from '../types/game';
import { computeEquippedSlotsBonus } from './equipmentSlots';
import { computePlacedTrophyBonuses } from './frontierExpansionData';
import { FTB_REMAKE_QUEST_CHAPTERS, FTB_REMAKE_QUESTS } from './ftbRemakeData';

export const STARTING_COINS = 450;

export interface SkillNodeSpec {
  id: SkillNodeId;
  branch: SkillBranch;
  name: string;
  maxRank: number;
  description: string;
  bonusPerRankLabel: string;
  requires?: SkillNodeId;
}

export const RPG_SKILL_TREE: SkillNodeSpec[] = [
  // Combat Branch
  {
    id: 'combat_might',
    branch: 'combat',
    name: 'Titan Might',
    maxRank: 5,
    description: 'Increases melee weapon and tool strike damage against mobs & bosses.',
    bonusPerRankLabel: '+10% Melee Damage',
  },
  {
    id: 'combat_vitality',
    branch: 'combat',
    name: 'Iron Vitality',
    maxRank: 5,
    description: 'Permanently boosts maximum Health Points for tougher boss encounters.',
    bonusPerRankLabel: '+15 Max HP',
  },
  {
    id: 'combat_crit',
    branch: 'combat',
    name: 'Precision Edge',
    maxRank: 3,
    description: 'Grants critical strike chance dealing 1.65× burst damage.',
    bonusPerRankLabel: '+9% Crit Chance',
    requires: 'combat_might',
  },
  {
    id: 'combat_bulwark',
    branch: 'combat',
    name: 'Aegis Bulwark',
    maxRank: 3,
    description: 'Reduces all incoming monster & boss damage on top of armor defense.',
    bonusPerRankLabel: '+6% Damage Reduction',
    requires: 'combat_vitality',
  },

  // Arcane Branch
  {
    id: 'arcane_reservoir',
    branch: 'arcane',
    name: 'Aether Reservoir',
    maxRank: 5,
    description: 'Expands your maximum Mana pool for sustained spellcasting.',
    bonusPerRankLabel: '+25 Max Mana',
  },
  {
    id: 'arcane_regen',
    branch: 'arcane',
    name: 'Leyline Conduit',
    maxRank: 5,
    description: 'Accelerates passive Mana regeneration per second.',
    bonusPerRankLabel: '+2.5 Mana/s',
  },
  {
    id: 'arcane_spellpower',
    branch: 'arcane',
    name: 'Runic Amplification',
    maxRank: 4,
    description: 'Boosts damage and healing power of all equipped Arcane Spells.',
    bonusPerRankLabel: '+12% Spell Power',
    requires: 'arcane_reservoir',
  },
  {
    id: 'arcane_haste',
    branch: 'arcane',
    name: 'Quickcast Matrix',
    maxRank: 3,
    description: 'Reduces spell cooldown durations across your 4-slot action bar.',
    bonusPerRankLabel: '-10% Spell Cooldowns',
    requires: 'arcane_regen',
  },

  // Industry Branch
  {
    id: 'industry_fortune',
    branch: 'industry',
    name: 'Vein Fortune',
    maxRank: 4,
    description: 'Chance to gain bonus raw ores, herbs, and crystal drops when mining.',
    bonusPerRankLabel: '+12% Bonus Drops',
  },
  {
    id: 'industry_flux',
    branch: 'industry',
    name: 'Overclocked Grid',
    maxRank: 4,
    description: 'Increases XP earned from mining, crafting, and slaying mobs.',
    bonusPerRankLabel: '+12% XP Gain',
  },
  {
    id: 'industry_alchemy',
    branch: 'industry',
    name: 'Master Alchemist',
    maxRank: 3,
    description: 'Extends Combat Elixir duration and boosts Potion healing/mana potency.',
    bonusPerRankLabel: '+20% Elixir Power',
    requires: 'industry_fortune',
  },
  {
    id: 'industry_merchant',
    branch: 'industry',
    name: 'Guild Factor',
    maxRank: 3,
    description: 'Increases Coin payouts from mob bounties, boss kills, and item sales.',
    bonusPerRankLabel: '+10% Coin Gain',
    requires: 'industry_flux',
  },
];

export interface SpellSpec {
  id: SpellId;
  name: string;
  shortName: string;
  manaCost: number;
  cooldownSec: number;
  basePower: number; // Damage or heal value
  range: number;
  aoeRadius: number;
  colorHex: string;
  starterUnlocked?: boolean;
  unlockCostRunes: number;
  unlockCostManaCrystals: number;
  unlockCostCoins: number;
  description: string;
}

export const RPG_SPELLS: Record<SpellId, SpellSpec> = {
  arcane_bolt: {
    id: 'arcane_bolt',
    name: 'Arcane Bolt',
    shortName: 'Bolt',
    manaCost: 14,
    cooldownSec: 1.6,
    basePower: 34,
    range: 18,
    aoeRadius: 2.2,
    colorHex: '#38bdf8',
    starterUnlocked: true,
    unlockCostRunes: 0,
    unlockCostManaCrystals: 0,
    unlockCostCoins: 0,
    description: 'Fires a piercing aether bolt toward your crosshair target.',
  },
  healing_nova: {
    id: 'healing_nova',
    name: 'Healing Nova',
    shortName: 'Heal',
    manaCost: 26,
    cooldownSec: 7.5,
    basePower: 42,
    range: 0,
    aoeRadius: 5,
    colorHex: '#22c55e',
    unlockCostRunes: 2,
    unlockCostManaCrystals: 3,
    unlockCostCoins: 180,
    description: 'Restores Health immediately and cleanses combat fatigue.',
  },
  chain_lightning: {
    id: 'chain_lightning',
    name: 'Chain Lightning',
    shortName: 'Shock',
    manaCost: 30,
    cooldownSec: 4.5,
    basePower: 46,
    range: 16,
    aoeRadius: 6.5,
    colorHex: '#a855f7',
    unlockCostRunes: 3,
    unlockCostManaCrystals: 4,
    unlockCostCoins: 280,
    description: 'Arcs high-voltage lightning across up to 4 hostile mobs or bosses.',
  },
  tectonic_pulse: {
    id: 'tectonic_pulse',
    name: 'Tectonic Pulse',
    shortName: 'Pulse',
    manaCost: 34,
    cooldownSec: 6.0,
    basePower: 52,
    range: 8,
    aoeRadius: 6.0,
    colorHex: '#f59e0b',
    unlockCostRunes: 4,
    unlockCostManaCrystals: 5,
    unlockCostCoins: 360,
    description: 'Shatters the ground around you, blasting and knocking back all nearby enemies.',
  },
  blink_step: {
    id: 'blink_step',
    name: 'Blink Step',
    shortName: 'Blink',
    manaCost: 20,
    cooldownSec: 5.0,
    basePower: 7, // Dash distance in blocks
    range: 8,
    aoeRadius: 0,
    colorHex: '#22d3ee',
    unlockCostRunes: 3,
    unlockCostManaCrystals: 4,
    unlockCostCoins: 240,
    description: 'Teleports 7 blocks forward safely to dodge Boss AoE telegraphs.',
  },
  flux_overdrive: {
    id: 'flux_overdrive',
    name: 'Flux Overdrive',
    shortName: 'Flux',
    manaCost: 42,
    cooldownSec: 16.0,
    basePower: 12, // Buff duration in seconds
    range: 0,
    aoeRadius: 0,
    colorHex: '#f43f5e',
    unlockCostRunes: 6,
    unlockCostManaCrystals: 8,
    unlockCostCoins: 520,
    description: 'Surges weapon & spell power by +45% and movement speed for 12s.',
  },
};

export const SPELL_LIST: SpellSpec[] = Object.values(RPG_SPELLS);

export interface GearRaritySpec {
  rarity: GearRarity;
  label: string;
  color: string;
  damageMultiplier: number;
  defenseBonus: number;
  upgradeCoinCost: number;
  upgradeInputs: { itemId: ResourceItemId; qty: number }[];
}

export const GEAR_RARITIES: GearRaritySpec[] = [
  {
    rarity: 'common',
    label: 'Common',
    color: '#cbd5e1',
    damageMultiplier: 1.0,
    defenseBonus: 0,
    upgradeCoinCost: 0,
    upgradeInputs: [],
  },
  {
    rarity: 'uncommon',
    label: 'Uncommon',
    color: '#22c55e',
    damageMultiplier: 1.22,
    defenseBonus: 0.06,
    upgradeCoinCost: 220,
    upgradeInputs: [
      { itemId: 'steel_plate', qty: 3 },
      { itemId: 'mana_crystal', qty: 2 },
    ],
  },
  {
    rarity: 'rare',
    label: 'Rare',
    color: '#38bdf8',
    damageMultiplier: 1.48,
    defenseBonus: 0.12,
    upgradeCoinCost: 650,
    upgradeInputs: [
      { itemId: 'energetic_alloy', qty: 5 },
      { itemId: 'arcane_rune', qty: 4 },
    ],
  },
  {
    rarity: 'epic',
    label: 'Epic',
    color: '#a855f7',
    damageMultiplier: 1.82,
    defenseBonus: 0.18,
    upgradeCoinCost: 1450,
    upgradeInputs: [
      { itemId: 'vibrant_alloy', qty: 6 },
      { itemId: 'brimstone_ingot', qty: 5 },
      { itemId: 'soul_core', qty: 3 },
    ],
  },
  {
    rarity: 'mythic',
    label: 'Mythic',
    color: '#f59e0b',
    damageMultiplier: 2.25,
    defenseBonus: 0.24,
    upgradeCoinCost: 2850,
    upgradeInputs: [
      { itemId: 'twilight_alloy', qty: 6 },
      { itemId: 'soul_core', qty: 6 },
      { itemId: 'blazegold_ingot', qty: 6 },
    ],
  },
];

export function getGearRaritySpec(rarity?: GearRarity): GearRaritySpec {
  return GEAR_RARITIES.find((r) => r.rarity === (rarity || 'common')) || GEAR_RARITIES[0];
}

export interface TinkersModifierSpec {
  id: TinkersModifierId;
  name: string;
  slot: 'weapon' | 'armor' | 'tool';
  effectLabel: string;
  coinCost: number;
  inputs: { itemId: ResourceItemId; qty: number }[];
}

export const TINKERS_MODIFIERS: TinkersModifierSpec[] = [
  {
    id: 'mod_quartz_sharp',
    name: 'Virex Edge Plating',
    slot: 'weapon',
    effectLabel: '+18% Melee Weapon Damage',
    coinCost: 180,
    inputs: [
      { itemId: 'aether_crystal', qty: 3 },
      { itemId: 'steel_plate', qty: 2 },
    ],
  },
  {
    id: 'mod_blazegold_scorch',
    name: 'Pyrobrass Scorch Core',
    slot: 'weapon',
    effectLabel: '+14 Flat Fire Damage on Hit',
    coinCost: 540,
    inputs: [
      { itemId: 'blazegold_ingot', qty: 3 },
      { itemId: 'brimstone_ingot', qty: 3 },
    ],
  },
  {
    id: 'mod_soul_vampiric',
    name: 'Soul Siphon Edge',
    slot: 'weapon',
    effectLabel: 'Heal 6 HP per Melee Hit',
    coinCost: 680,
    inputs: [
      { itemId: 'soul_core', qty: 3 },
      { itemId: 'monster_essence', qty: 6 },
    ],
  },
  {
    id: 'mod_obsidian_plating',
    name: 'Basalt Reinforce Plate',
    slot: 'armor',
    effectLabel: '+10% Armor Mitigation & +25 Max HP',
    coinCost: 260,
    inputs: [
      { itemId: 'steel_plate', qty: 4 },
      { itemId: 'iron_block', qty: 2 },
    ],
  },
  {
    id: 'mod_lapis_fortune',
    name: 'Prismatic Fortune Lens',
    slot: 'tool',
    effectLabel: '+25% Chance for Bonus Ore Drops',
    coinCost: 240,
    inputs: [
      { itemId: 'mana_crystal', qty: 4 },
      { itemId: 'gold_ingot', qty: 3 },
    ],
  },
  {
    id: 'mod_redstone_haste',
    name: 'Voltaic Haste Actuator',
    slot: 'tool',
    effectLabel: '+1 Bonus Harvest Power & Faster Mining',
    coinCost: 260,
    inputs: [
      { itemId: 'energetic_alloy', qty: 3 },
      { itemId: 'copper_ingot', qty: 4 },
    ],
  },
];

export interface RunicEnchantSpec {
  id: RunicEnchantId;
  name: string;
  effectLabel: string;
  coinCost: number;
  inputs: { itemId: ResourceItemId; qty: number }[];
}

export const RUNIC_ENCHANTS: RunicEnchantSpec[] = [
  {
    id: 'rune_sharpness',
    name: 'Rune of Sharpness IV',
    effectLabel: '+20% All Combat Damage',
    coinCost: 250,
    inputs: [
      { itemId: 'arcane_rune', qty: 3 },
      { itemId: 'mana_crystal', qty: 3 },
    ],
  },
  {
    id: 'rune_protection',
    name: 'Rune of Aegis IV',
    effectLabel: '+12% Damage Mitigation',
    coinCost: 250,
    inputs: [
      { itemId: 'arcane_rune', qty: 3 },
      { itemId: 'steel_plate', qty: 3 },
    ],
  },
  {
    id: 'rune_arcana',
    name: 'Rune of Spell Weaving',
    effectLabel: '+25% Spell Power & +40 Max Mana',
    coinCost: 560,
    inputs: [
      { itemId: 'arcane_rune', qty: 5 },
      { itemId: 'twilight_crystal', qty: 3 },
    ],
  },
  {
    id: 'rune_vampirism',
    name: 'Rune of Blood & Mana',
    effectLabel: 'Restore +8 Mana on every Kill',
    coinCost: 490,
    inputs: [
      { itemId: 'arcane_rune', qty: 4 },
      { itemId: 'soul_core', qty: 3 },
    ],
  },
  {
    id: 'rune_efficiency',
    name: 'Rune of Excavation',
    effectLabel: '+15% Mining XP & +1 Harvest Power',
    coinCost: 260,
    inputs: [
      { itemId: 'arcane_rune', qty: 2 },
      { itemId: 'diamond', qty: 2 },
    ],
  },
  {
    id: 'rune_fortitude',
    name: 'Rune of Titan Heart',
    effectLabel: '+35 Max Health',
    coinCost: 480,
    inputs: [
      { itemId: 'arcane_rune', qty: 5 },
      { itemId: 'mystic_herb', qty: 6 },
    ],
  },
];

export interface ElixirSpec {
  id: ElixirId;
  name: string;
  shortLabel: string;
  color: string;
  effectLabel: string;
  brewInputs: { itemId: ResourceItemId; qty: number }[];
}

export const ELIXIR_SPECS: Record<ElixirId, ElixirSpec> = {
  elixir_health: {
    id: 'elixir_health',
    name: 'Crimson Vitality Elixir',
    shortLabel: 'Heal Pot',
    color: '#ef4444',
    effectLabel: 'Instantly restores +65 HP',
    brewInputs: [
      { itemId: 'mystic_herb', qty: 2 },
      { itemId: 'glass', qty: 1 },
    ],
  },
  elixir_mana: {
    id: 'elixir_mana',
    name: 'Azure Mana Draught',
    shortLabel: 'Mana Pot',
    color: '#38bdf8',
    effectLabel: 'Instantly restores +75 Mana',
    brewInputs: [
      { itemId: 'mana_crystal', qty: 1 },
      { itemId: 'mystic_herb', qty: 1 },
      { itemId: 'glass', qty: 1 },
    ],
  },
  elixir_strength: {
    id: 'elixir_strength',
    name: 'Titan Fury Tonic',
    shortLabel: 'Strength',
    color: '#f97316',
    effectLabel: '+35% Melee & Spell Damage for 60s',
    brewInputs: [
      { itemId: 'monster_essence', qty: 2 },
      { itemId: 'mystic_herb', qty: 2 },
    ],
  },
  elixir_haste: {
    id: 'elixir_haste',
    name: 'Quicksilver Haste Flask',
    shortLabel: 'Haste',
    color: '#eab308',
    effectLabel: '+25% Move Speed & Faster Mining for 60s',
    brewInputs: [
      { itemId: 'gold_ingot', qty: 1 },
      { itemId: 'mystic_herb', qty: 2 },
    ],
  },
  elixir_ironskin: {
    id: 'elixir_ironskin',
    name: 'Iron-Skin Aegis Brew',
    shortLabel: 'Iron-Skin',
    color: '#94a3b8',
    effectLabel: '+20% Damage Reduction for 60s',
    brewInputs: [
      { itemId: 'iron_ingot', qty: 2 },
      { itemId: 'mystic_herb', qty: 2 },
    ],
  },
};

export interface DimensionSpec {
  id: DimensionId;
  name: string;
  shortName: string;
  subtitle: string;
  recommendedLevel: number;
  skyHex: string;
  fogHex: string;
  sunHex: string;
  ambientIntensity: number;
  sunIntensity: number;
  accentColor: string;
  spawnX: number;
  spawnZ: number;
  exclusiveDrops: ResourceItemId[];
  bossId: BossId;
  portalRequirementMachine?: MachineKind;
}

export const DIMENSION_SPECS: Record<DimensionId, DimensionSpec> = {
  overworld: {
    id: 'overworld',
    name: 'Overworld',
    shortName: 'Overworld',
    subtitle: 'Multi-Biome Overworld with Deep Caves, Ravines, Villages, Dungeons & Y-Level Ores',
    recommendedLevel: 1,
    skyHex: '#7eb8e8',
    fogHex: '#9ac9ee',
    sunHex: '#fff4d6',
    ambientIntensity: 0.82,
    sunIntensity: 1.38,
    accentColor: '#22c55e',
    spawnX: 0.5,
    spawnZ: 6.5,
    exclusiveDrops: ['iron_ore', 'copper_ore', 'tin_ore', 'diamond'],
    bossId: 'mech_warden',
  },
  nether: {
    id: 'nether',
    name: 'The Nether',
    shortName: 'Nether',
    subtitle: 'Netherrack Caverns, Lava Lakes, Glowstone, Cobalt & Ardite Ores, Nether Fortress & The Wither',
    recommendedLevel: 5,
    skyHex: '#3b1010',
    fogHex: '#5c1814',
    sunHex: '#fb923c',
    ambientIntensity: 0.65,
    sunIntensity: 1.15,
    accentColor: '#f97316',
    spawnX: 2.5,
    spawnZ: 2.5,
    exclusiveDrops: ['blaze_rod', 'glowstone_dust', 'cobalt_ore', 'ardite_ore', 'nether_star'],
    bossId: 'wither',
    portalRequirementMachine: 'nether_portal',
  },
  the_end: {
    id: 'the_end',
    name: 'The End',
    shortName: 'The End',
    subtitle: 'Floating End Stone Island, Obsidian Crystal Pillars, Endermen & The Ender Dragon',
    recommendedLevel: 12,
    skyHex: '#0d091a',
    fogHex: '#18102b',
    sunHex: '#c084fc',
    ambientIntensity: 0.68,
    sunIntensity: 1.0,
    accentColor: '#c084fc',
    spawnX: 0.5,
    spawnZ: 18.5,
    exclusiveDrops: ['ender_pearl', 'end_stone', 'dark_matter', 'ftb_infinity_star'],
    bossId: 'ender_dragon',
    portalRequirementMachine: 'end_portal',
  },
  twilight: {
    id: 'twilight',
    name: 'Twilight Forest',
    shortName: 'Twilight',
    subtitle: 'Perpetual Dusk Canopy rich in Twilight Crystals & Ancient Lich',
    recommendedLevel: 9,
    skyHex: '#151238',
    fogHex: '#241a52',
    sunHex: '#a78bfa',
    ambientIntensity: 0.72,
    sunIntensity: 1.05,
    accentColor: '#a855f7',
    spawnX: 2.5,
    spawnZ: 2.5,
    exclusiveDrops: ['twilight_crystal', 'mana_crystal', 'soul_core'],
    bossId: 'astral_lich',
    portalRequirementMachine: 'twilight_portal',
  },
  chaos_island: {
    id: 'chaos_island',
    name: 'Outer End · Chaos Island',
    shortName: 'Chaos Island',
    subtitle: 'Obsidian Chaos Crater guarded by 4 Shield Crystals & the Chaos Guardian',
    recommendedLevel: 18,
    skyHex: '#09030e',
    fogHex: '#180520',
    sunHex: '#f43f5e',
    ambientIntensity: 0.58,
    sunIntensity: 1.05,
    accentColor: '#f43f5e',
    spawnX: 0.5,
    spawnZ: 22.5,
    exclusiveDrops: ['chaos_shard', 'dragon_heart', 'draconium_ore', 'awakened_draconium'],
    bossId: 'chaos_guardian',
    portalRequirementMachine: 'draconic_fusion_core',
  },
};

export type BossDifficultyTier = 1 | 2 | 3 | 4 | 5;

export interface BossSpec {
  id: BossId;
  mobKind:
    | 'boss_mech_warden'
    | 'boss_cinder_colossus'
    | 'boss_astral_lich'
    | 'boss_wither'
    | 'boss_ender_dragon'
    | 'boss_chaos_guardian';
  name: string;
  title: string;
  dimensionId: DimensionId;
  difficultyTier: BossDifficultyTier;
  difficultyLabel: string;
  arenaX: number;
  arenaZ: number;
  maxHp: number;
  attackDamage: number;
  aoeDamage: number;
  rewardCoins: number;
  rewardXp: number;
  trophyId: ResourceItemId;
  guaranteedDrops: { itemId: ResourceItemId; qty: number }[];
  signatureGearIds: ResourceItemId[];
  gearPool: ResourceItemId[];
  primaryColor: string;
  accentColor: string;
}

export const WORLD_BOSSES: Record<BossId, BossSpec> = {
  mech_warden: {
    id: 'mech_warden',
    mobKind: 'boss_mech_warden',
    name: 'Deep Dark Warden',
    title: 'Guardian of the Deep Caverns',
    dimensionId: 'overworld',
    difficultyTier: 1,
    difficultyLabel: 'Tier I · Deep Cavern Vanguard',
    arenaX: 54,
    arenaZ: -52,
    maxHp: 420,
    attackDamage: 18,
    aoeDamage: 28,
    rewardCoins: 450,
    rewardXp: 580,
    trophyId: 'boss_trophy_warden',
    guaranteedDrops: [
      { itemId: 'soul_core', qty: 2 },
      { itemId: 'diamond', qty: 4 },
      { itemId: 'inferium_essence', qty: 8 },
      { itemId: 'loot_bag_rare', qty: 1 },
    ],
    signatureGearIds: ['warden_sonic_cleaver'],
    gearPool: [
      'diamond_helmet',
      'diamond_chestplate',
      'diamond_leggings',
      'diamond_boots',
      'flux_helmet',
      'flux_chestplate',
      'flux_leggings',
      'flux_boots',
      'flux_sword',
      'diamond_sword',
      'ring_of_iron_skin',
      'shield',
    ],
    primaryColor: '#134e4a',
    accentColor: '#22d3ee',
  },
  cinder_colossus: {
    id: 'cinder_colossus',
    mobKind: 'boss_cinder_colossus',
    name: 'Blaze King',
    title: 'Fortress Lord of The Nether',
    dimensionId: 'nether',
    difficultyTier: 2,
    difficultyLabel: 'Tier II · Nether Fortress Warlord',
    arenaX: -30,
    arenaZ: 30,
    maxHp: 520,
    attackDamage: 20,
    aoeDamage: 32,
    rewardCoins: 650,
    rewardXp: 850,
    trophyId: 'boss_trophy_colossus',
    guaranteedDrops: [
      { itemId: 'blaze_rod', qty: 8 },
      { itemId: 'brimstone_ingot', qty: 6 },
      { itemId: 'glowstone_dust', qty: 12 },
      { itemId: 'loot_bag_rare', qty: 2 },
    ],
    signatureGearIds: ['cinder_inferno_blade'],
    gearPool: [
      'netherite_helmet',
      'netherite_chestplate',
      'netherite_leggings',
      'netherite_boots',
      'flux_helmet',
      'flux_chestplate',
      'flux_leggings',
      'flux_boots',
      'netherite_sword',
      'tinkers_cleaver',
      'ring_of_valor',
      'ring_of_haste',
    ],
    primaryColor: '#7f1d1d',
    accentColor: '#fb923c',
  },
  wither: {
    id: 'wither',
    mobKind: 'boss_wither',
    name: 'The Wither',
    title: 'Three-Headed Scourge of The Nether',
    dimensionId: 'nether',
    difficultyTier: 3,
    difficultyLabel: 'Tier III · Nether Cataclysm',
    arenaX: 28,
    arenaZ: -28,
    maxHp: 600,
    attackDamage: 22,
    aoeDamage: 36,
    rewardCoins: 900,
    rewardXp: 1200,
    trophyId: 'nether_star',
    guaranteedDrops: [
      { itemId: 'nether_star', qty: 1 },
      { itemId: 'blaze_rod', qty: 6 },
      { itemId: 'cobalt_ore', qty: 6 },
      { itemId: 'ardite_ore', qty: 6 },
      { itemId: 'loot_bag_epic', qty: 1 },
    ],
    signatureGearIds: ['wither_soul_reaper'],
    gearPool: [
      'supremium_helmet',
      'supremium_chestplate',
      'supremium_leggings',
      'supremium_boots',
      'netherite_helmet',
      'netherite_chestplate',
      'netherite_leggings',
      'netherite_boots',
      'supremium_sword',
      'tinkers_cleaver',
      'ring_of_valor',
      'klein_star',
    ],
    primaryColor: '#18181b',
    accentColor: '#a855f7',
  },
  astral_lich: {
    id: 'astral_lich',
    mobKind: 'boss_astral_lich',
    name: 'Twilight Lich',
    title: 'Lord of the Twilight Tower',
    dimensionId: 'twilight',
    difficultyTier: 4,
    difficultyLabel: 'Tier IV · Twilight Archmage',
    arenaX: 36,
    arenaZ: -36,
    maxHp: 680,
    attackDamage: 24,
    aoeDamage: 38,
    rewardCoins: 1150,
    rewardXp: 1400,
    trophyId: 'boss_trophy_lich',
    guaranteedDrops: [
      { itemId: 'twilight_alloy', qty: 5 },
      { itemId: 'ender_pearl', qty: 8 },
      { itemId: 'soul_core', qty: 3 },
      { itemId: 'loot_bag_epic', qty: 1 },
    ],
    signatureGearIds: ['lich_astral_scepter'],
    gearPool: [
      'mekasuit_helmet',
      'mekasuit_chestplate',
      'mekasuit_leggings',
      'mekasuit_boots',
      'supremium_helmet',
      'supremium_chestplate',
      'supremium_leggings',
      'supremium_boots',
      'atomic_disassembler',
      'supremium_sword',
      'klein_star',
      'philosophers_stone',
      'angel_ring',
    ],
    primaryColor: '#3b0764',
    accentColor: '#22d3ee',
  },
  ender_dragon: {
    id: 'ender_dragon',
    mobKind: 'boss_ender_dragon',
    name: 'Ender Dragon',
    title: 'Sovereign of The End',
    dimensionId: 'the_end',
    difficultyTier: 5,
    difficultyLabel: 'Tier V · End Sovereign Apex',
    arenaX: 0,
    arenaZ: 0,
    maxHp: 900,
    attackDamage: 26,
    aoeDamage: 42,
    rewardCoins: 1800,
    rewardXp: 2400,
    trophyId: 'ftb_infinity_star',
    guaranteedDrops: [
      { itemId: 'ender_pearl', qty: 16 },
      { itemId: 'dark_matter', qty: 2 },
      { itemId: 'end_stone', qty: 32 },
      { itemId: 'loot_bag_epic', qty: 2 },
    ],
    signatureGearIds: ['dragon_void_fang'],
    gearPool: [
      'draconic_helmet',
      'draconic_chestplate',
      'draconic_leggings',
      'draconic_boots',
      'mekasuit_helmet',
      'mekasuit_chestplate',
      'mekasuit_leggings',
      'mekasuit_boots',
      'wyvern_sword',
      'draconic_staff',
      'atomic_disassembler',
      'angel_ring',
      'creative_flight_matrix',
    ],
    primaryColor: '#09090b',
    accentColor: '#d946ef',
  },
  chaos_guardian: {
    id: 'chaos_guardian',
    mobKind: 'boss_chaos_guardian',
    name: 'Chaos Guardian',
    title: 'Draconic Evolution · Sovereign of Chaos Island',
    dimensionId: 'chaos_island',
    difficultyTier: 5,
    difficultyLabel: 'Tier VI · Draconic Chaos Apex',
    arenaX: 0,
    arenaZ: 0,
    maxHp: 2000,
    attackDamage: 48,
    aoeDamage: 74,
    rewardCoins: 3500,
    rewardXp: 5000,
    trophyId: 'chaos_shard',
    guaranteedDrops: [
      { itemId: 'chaos_shard', qty: 6 },
      { itemId: 'dragon_heart', qty: 2 },
      { itemId: 'awakened_draconium', qty: 8 },
      { itemId: 'draconium_ingot', qty: 16 },
    ],
    signatureGearIds: ['chaotic_core'],
    gearPool: [
      'awakened_draconic_sword',
      'awakened_draconic_pickaxe',
      'draconic_staff',
      'draconic_helmet',
      'draconic_chestplate',
      'draconic_leggings',
      'draconic_boots',
      'chaotic_core',
    ],
    primaryColor: '#09040c',
    accentColor: '#f43f5e',
  },
};

export const WORLD_BOSS_LIST: BossSpec[] = Object.values(WORLD_BOSSES);

/**
 * Dynamically builds the inventory for a World Boss Loot Chest spawned at the boss's defeat location.
 * Scales custom gear quantity and quality with the boss's difficultyTier (Tier I -> Tier V).
 */
export function rollWorldBossLootChestInventory(bossId: BossId): {
  chestInventory: Partial<Record<ResourceItemId, number>>;
  gearDrops: ResourceItemId[];
  difficultyTier: BossDifficultyTier;
  difficultyLabel: string;
} {
  const spec = WORLD_BOSSES[bossId];
  const chestInventory: Partial<Record<ResourceItemId, number>> = {};
  const gearDrops: ResourceItemId[] = [];

  const addChestItem = (itemId: ResourceItemId, qty: number) => {
    if (qty <= 0) return;
    chestInventory[itemId] = (chestInventory[itemId] || 0) + qty;
  };

  // 1. Boss Trophy & Tier-Scaled Guaranteed Material Spoils
  addChestItem(spec.trophyId, 1);
  for (const drop of spec.guaranteedDrops) {
    addChestItem(drop.itemId, drop.qty);
  }

  // 2. Signature Boss Difficulty-Tier Custom Relic Weapon (100% guaranteed in chest)
  for (const sigId of spec.signatureGearIds) {
    addChestItem(sigId, 1);
    gearDrops.push(sigId);
  }

  // 3. Roll additional custom armor/weapons/relics scaled by difficultyTier:
  // Tier 1: +1 bonus gear piece, Tier 2-3: +2 bonus gear pieces, Tier 4-5: +3 bonus gear pieces
  const bonusGearCount = spec.difficultyTier >= 4 ? 3 : spec.difficultyTier >= 2 ? 2 : 1;
  const candidatePool = [...spec.gearPool];
  for (let i = 0; i < bonusGearCount && candidatePool.length > 0; i++) {
    const pickIdx = Math.floor(Math.random() * candidatePool.length);
    const [picked] = candidatePool.splice(pickIdx, 1);
    if (picked) {
      addChestItem(picked, 1);
      gearDrops.push(picked);
    }
  }

  // 4. Bonus Tier Elixirs & XP Tomes for higher difficulty tiers
  if (spec.difficultyTier >= 2) {
    addChestItem('xp_tome', spec.difficultyTier - 1);
  }
  if (spec.difficultyTier >= 3) {
    addChestItem('elixir_strength', 2);
    addChestItem('elixir_ironskin', 2);
  }

  return {
    chestInventory,
    gearDrops,
    difficultyTier: spec.difficultyTier,
    difficultyLabel: spec.difficultyLabel,
  };
}

/**
 * Dual-Cost Balanced Machine Market:
 * Every Direwolf20 & RPG machine requires BOTH Coins AND gathered/processed resources!
 */
export interface MachineMarketEntry {
  kind: MachineKind;
  tier: 1 | 2 | 3 | 4;
  category: 'power' | 'direwolf' | 'rpg' | 'storage' | 'travel';
  coinCost: number;
  resourceCosts: { itemId: ResourceItemId; qty: number }[];
  rpgBenefit: string;
}

export const MACHINE_MARKET: MachineMarketEntry[] = [
  // Tier 1: Starter Power, Ex Nihilo Skyblock & Woodcraft (Balanced around 1,000 starting coins so players can craft or buy starter stations)
  {
    kind: 'sieve',
    tier: 1,
    category: 'direwolf',
    coinCost: 240,
    resourceCosts: [
      { itemId: 'wood_planks', qty: 4 },
      { itemId: 'wood_log', qty: 2 },
    ],
    rpgBenefit:
      'Essential Skyblock sifter: right-click with Gravel, Sand, Dust, or Dirt to sift raw Ores, Diamonds, Redstone, Lapis & Seeds.',
  },
  {
    kind: 'crucible',
    tier: 1,
    category: 'direwolf',
    coinCost: 320,
    resourceCosts: [{ itemId: 'cobblestone', qty: 7 }],
    rpgBenefit:
      'Place above a Torch, Lava, or Boiler and feed Cobblestone to melt liquid Lava for Skyblock Cobblestone Generators.',
  },
  {
    kind: 'hopper',
    tier: 1,
    category: 'storage',
    coinCost: 260,
    resourceCosts: [
      { itemId: 'iron_ingot', qty: 4 },
      { itemId: 'wood_planks', qty: 4 },
    ],
    rpgBenefit:
      'Auto-Sorting Hopper that pulls items from adjacent chests/machines and routes them into storage with item filters.',
  },
  {
    kind: 'firewood_splitter',
    tier: 1,
    category: 'direwolf',
    coinCost: 350,
    resourceCosts: [
      { itemId: 'wood_log', qty: 8 },
      { itemId: 'cobblestone', qty: 8 },
    ],
    rpgBenefit: 'Splits logs into high-yield Firewood Bundles to fuel your foundry.',
  },
  {
    kind: 'firewood_boiler',
    tier: 1,
    category: 'power',
    coinCost: 420,
    resourceCosts: [
      { itemId: 'cobblestone', qty: 10 },
      { itemId: 'iron_ore', qty: 4 },
    ],
    rpgBenefit: 'Generates 130 GF/t reliable Grid Flux for Foundry & RPG stations.',
  },
  {
    kind: 'botany_pot',
    tier: 1,
    category: 'rpg',
    coinCost: 380,
    resourceCosts: [
      { itemId: 'dirt', qty: 8 },
      { itemId: 'wood_planks', qty: 6 },
      { itemId: 'leaves', qty: 4 },
    ],
    rpgBenefit: 'Passively grows Mystic Herbs, raw Wheat & Potatoes & Crystal Flora.',
  },
  {
    kind: 'auto_cooker',
    tier: 1,
    category: 'rpg',
    coinCost: 340,
    resourceCosts: [
      { itemId: 'cobblestone', qty: 8 },
      { itemId: 'iron_ingot', qty: 3 },
      { itemId: 'wood_planks', qty: 4 },
    ],
    rpgBenefit:
      'Max 4 per player. Automatically cooks raw food in Base Storage into ready-to-eat cooked meals.',
  },
  {
    kind: 'alchemical_brewer',
    tier: 1,
    category: 'rpg',
    coinCost: 480,
    resourceCosts: [
      { itemId: 'glass', qty: 4 },
      { itemId: 'iron_ingot', qty: 4 },
      { itemId: 'cobblestone', qty: 6 },
    ],
    rpgBenefit: 'Brews Health, Mana, Strength, Haste & Iron-Skin Combat Elixirs.',
  },
  {
    kind: 'mana_condenser',
    tier: 1,
    category: 'rpg',
    coinCost: 520,
    resourceCosts: [
      { itemId: 'stone', qty: 8 },
      { itemId: 'crystal_ore', qty: 3 },
      { itemId: 'copper_ore', qty: 4 },
    ],
    rpgBenefit: 'Condenses Grid Flux into Mana Crystals & replenishes your Arcane Mana.',
  },
  // Tier 2: Industrial Processing, Artificer Forging & Magic Progression
  {
    kind: 'sag_mill',
    tier: 2,
    category: 'direwolf',
    coinCost: 780,
    resourceCosts: [
      { itemId: 'iron_ingot', qty: 6 },
      { itemId: 'copper_ingot', qty: 4 },
    ],
    rpgBenefit: 'Doubles raw ore output into Crushed Clumps for faster armor & weapon crafting.',
  },
  {
    kind: 'alloy_smelter',
    tier: 2,
    category: 'direwolf',
    coinCost: 850,
    resourceCosts: [
      { itemId: 'iron_ingot', qty: 6 },
      { itemId: 'coal', qty: 8 },
    ],
    rpgBenefit: 'Smelts & charges Virex Crystal Ore into Charged Virex Crystal, plus Steel Plates, Voltaic Brass, Virex Logic Cores, Cinderite & Starveil Alloys.',
  },
  {
    kind: 'tinkers_forge',
    tier: 2,
    category: 'rpg',
    coinCost: 920,
    resourceCosts: [
      { itemId: 'iron_ingot', qty: 8 },
      { itemId: 'brick', qty: 6 },
      { itemId: 'copper_ingot', qty: 4 },
    ],
    rpgBenefit: 'Upgrades Weapon/Armor Rarity (Common→Mythic) & sockets Artificer Modifiers.',
  },
  {
    kind: 'runic_infuser',
    tier: 2,
    category: 'rpg',
    coinCost: 960,
    resourceCosts: [
      { itemId: 'aether_crystal', qty: 4 },
      { itemId: 'gold_ingot', qty: 4 },
      { itemId: 'stone', qty: 8 },
    ],
    rpgBenefit: 'Crafts Arcane Runes, unlocks new 3D Mana Spells & applies Runic Enchants.',
  },
  {
    kind: 'flux_battery',
    tier: 2,
    category: 'power',
    coinCost: 720,
    resourceCosts: [
      { itemId: 'copper_ingot', qty: 6 },
      { itemId: 'iron_ingot', qty: 4 },
    ],
    rpgBenefit: 'Buffers 80,000 GF so your Foundry & RPG machines never brown out.',
  },
  {
    kind: 'solar_array',
    tier: 2,
    category: 'power',
    coinCost: 880,
    resourceCosts: [
      { itemId: 'glass', qty: 6 },
      { itemId: 'copper_ingot', qty: 4 },
      { itemId: 'aether_crystal', qty: 2 },
    ],
    rpgBenefit: 'Clean daytime 160 GF/t solar energy (affected by Rain & Fog weather).',
  },
  {
    kind: 'forestry_multifarm',
    tier: 2,
    category: 'direwolf',
    coinCost: 900,
    resourceCosts: [
      { itemId: 'wood_log', qty: 12 },
      { itemId: 'copper_ingot', qty: 6 },
      { itemId: 'iron_ingot', qty: 4 },
    ],
    rpgBenefit: 'Automates Timber Logs & Canopy Leaves for infinite boiler fuel & rations.',
  },
  {
    kind: 'tree_harvester',
    tier: 2,
    category: 'direwolf',
    coinCost: 880,
    resourceCosts: [
      { itemId: 'wood_log', qty: 6 },
      { itemId: 'iron_ingot', qty: 4 },
      { itemId: 'copper_ingot', qty: 2 },
    ],
    rpgBenefit: 'Harvests oak logs, canopy leaves & saplings automatically for Skyblock & bases.',
  },
  {
    kind: 'mob_grinder',
    tier: 2,
    category: 'direwolf',
    coinCost: 1350,
    resourceCosts: [
      { itemId: 'iron_ingot', qty: 6 },
      { itemId: 'cobblestone', qty: 6 },
      { itemId: 'diamond', qty: 1 },
    ],
    rpgBenefit: 'Automated Mob Crusher harvesting Monster Essence, Bones, Leather & Coins.',
  },
  {
    kind: 'waystone',
    tier: 2,
    category: 'travel',
    coinCost: 750,
    resourceCosts: [
      { itemId: 'stone', qty: 12 },
      { itemId: 'mana_crystal', qty: 3 },
    ],
    rpgBenefit: 'Creates a permanent Fast-Travel Warp Obelisk you can warp to anytime.',
  },
  // Tier 3: Omni-Vault Digital Storage, Soul Extraction & 3x Ore Enrichment (Stepped-up Late-Mid Economy)
  {
    kind: 'enrichment_chamber',
    tier: 3,
    category: 'rpg',
    coinCost: 1950,
    resourceCosts: [
      { itemId: 'steel_plate', qty: 6 },
      { itemId: 'energetic_alloy', qty: 5 },
    ],
    rpgBenefit: 'Industrial 3× Ore Enrichment & Crystal Purification for rapid scaling.',
  },
  {
    kind: 'soul_extractor',
    tier: 3,
    category: 'rpg',
    coinCost: 2050,
    resourceCosts: [
      { itemId: 'steel_plate', qty: 6 },
      { itemId: 'monster_essence', qty: 6 },
      { itemId: 'mana_crystal', qty: 5 },
    ],
    rpgBenefit: 'Refines Monster Essence into Soul Cores, XP Tomes & Sanctum Keys.',
  },
  {
    kind: 'me_controller',
    tier: 3,
    category: 'storage',
    coinCost: 2250,
    resourceCosts: [
      { itemId: 'steel_plate', qty: 6 },
      { itemId: 'aether_crystal', qty: 5 },
      { itemId: 'gold_ingot', qty: 6 },
    ],
    rpgBenefit: 'Omni-Vault Digital Storage Network with wireless auto-craft access.',
  },
  {
    kind: 'molecular_assembler',
    tier: 3,
    category: 'storage',
    coinCost: 2550,
    resourceCosts: [
      { itemId: 'certus_processor', qty: 4 },
      { itemId: 'steel_plate', qty: 6 },
    ],
    rpgBenefit: 'Automatically crafts Alloys, Conduits, Logic Cores & Runes from Omni-Vault Storage.',
  },
  {
    kind: 'laser_quarry',
    tier: 3,
    category: 'direwolf',
    coinCost: 2750,
    resourceCosts: [
      { itemId: 'iron_ingot', qty: 8 },
      { itemId: 'gold_ingot', qty: 4 },
      { itemId: 'diamond', qty: 3 },
    ],
    rpgBenefit: 'Automated Deep-Vein Laser Quarry extracting raw Iron, Copper, Gold & Diamonds.',
  },
  {
    kind: 'digital_miner',
    tier: 3,
    category: 'direwolf',
    coinCost: 3100,
    resourceCosts: [
      { itemId: 'steel_plate', qty: 8 },
      { itemId: 'energetic_alloy', qty: 6 },
      { itemId: 'diamond', qty: 3 },
    ],
    rpgBenefit: 'Deep laser quarry extracting iron, gold, Virex crystals & Cobaltite veins.',
  },
  {
    kind: 'dire_automator',
    tier: 3,
    category: 'direwolf',
    coinCost: 1850,
    resourceCosts: [
      { itemId: 'energetic_alloy', qty: 5 },
      { itemId: 'steel_plate', qty: 6 },
    ],
    rpgBenefit: 'Rotary Block Automator generating Quarried Cobble, Timber Logs & Silica Sand.',
  },
  // Tier 4: Endgame Power & Dimension Portals (True Late-Game Sinks)
  {
    kind: 'powah_reactor',
    tier: 4,
    category: 'power',
    coinCost: 4800,
    resourceCosts: [
      { itemId: 'vibrant_alloy', qty: 6 },
      { itemId: 'blazegold_ingot', qty: 6 },
      { itemId: 'steel_plate', qty: 8 },
    ],
    rpgBenefit: 'High-output 540 GF/t Helios Fusion Reactor powering an entire endgame citadel.',
  },
  {
    kind: 'nether_portal',
    tier: 4,
    category: 'travel',
    coinCost: 3200,
    resourceCosts: [
      { itemId: 'steel_plate', qty: 8 },
      { itemId: 'blazegold_ingot', qty: 4 },
      { itemId: 'arcane_rune', qty: 4 },
    ],
    rpgBenefit: 'Opens travel to the Ashen Caldera & the Pyroclast Sovereign Citadel.',
  },
  {
    kind: 'twilight_portal',
    tier: 4,
    category: 'travel',
    coinCost: 5400,
    resourceCosts: [
      { itemId: 'brimstone_ingot', qty: 6 },
      { itemId: 'arcane_rune', qty: 7 },
      { itemId: 'soul_core', qty: 5 },
    ],
    rpgBenefit: 'Opens travel to the Starveil Canopy & the Starbound Archon Spire.',
  },
  // Six-Age FTB Expansion Machines (Balanced Coin + Resource Dual Economy)
  {
    kind: 'water_pump',
    tier: 2,
    category: 'direwolf',
    coinCost: 950,
    resourceCosts: [
      { itemId: 'machine_frame', qty: 1 },
      { itemId: 'copper_coil', qty: 2 },
      { itemId: 'iron_ingot', qty: 4 },
    ],
    rpgBenefit: 'Age II Fluid Pump: Supplies pressurized Water & Brine into Thermal Fluid Pipes for 4×–5× Ore Chains & Fission Cooling.',
  },
  {
    kind: 'purification_chamber',
    tier: 2,
    category: 'direwolf',
    coinCost: 1450,
    resourceCosts: [
      { itemId: 'machine_frame', qty: 1 },
      { itemId: 'steel_plate', qty: 4 },
      { itemId: 'energetic_alloy', qty: 2 },
    ],
    rpgBenefit: 'Age II Stage-3 Ore Processing: Purifies 1 Raw Ore into 3× Purified Ore Clumps.',
  },
  {
    kind: 'chemical_washer',
    tier: 3,
    category: 'direwolf',
    coinCost: 3100,
    resourceCosts: [
      { itemId: 'machine_frame', qty: 2 },
      { itemId: 'steel_plate', qty: 6 },
      { itemId: 'certus_processor', qty: 3 },
    ],
    rpgBenefit: 'Age II Stage-4 Ore Processing: Injects piped Brine to multiply 1 Raw Ore into 4× Washed Ore Shards.',
  },
  {
    kind: 'crystal_dissolver',
    tier: 3,
    category: 'direwolf',
    coinCost: 4900,
    resourceCosts: [
      { itemId: 'machine_frame', qty: 2 },
      { itemId: 'vibrant_alloy', qty: 6 },
      { itemId: 'certus_processor', qty: 4 },
    ],
    rpgBenefit: 'Age II Peak 5× Ore Processing: Dissolves 1 Raw Ore with piped Brine into 5× Pure Ore Crystals.',
  },
  {
    kind: 'productive_apiary',
    tier: 3,
    category: 'rpg',
    coinCost: 2800,
    resourceCosts: [
      { itemId: 'wood_planks', qty: 16 },
      { itemId: 'gold_ingot', qty: 6 },
      { itemId: 'mystic_herb', qty: 6 },
    ],
    rpgBenefit: 'Age III Productive Bees Hive: Socket up to 3 Resource Bee Queens to passively harvest Ores, Diamonds, Uranium & Honeycombs.',
  },
  {
    kind: 'growth_accelerator',
    tier: 3,
    category: 'rpg',
    coinCost: 2400,
    resourceCosts: [
      { itemId: 'stone', qty: 12 },
      { itemId: 'prudentium_essence', qty: 3 },
      { itemId: 'aether_crystal', qty: 3 },
    ],
    rpgBenefit: 'Age IV Mystical Agriculture Pedestal: Boosts nearby crops & Planters up to 4× speed while distilling Inferium Essence.',
  },
  {
    kind: 'fission_reactor',
    tier: 4,
    category: 'power',
    coinCost: 9200,
    resourceCosts: [
      { itemId: 'machine_frame', qty: 3 },
      { itemId: 'steel_plate', qty: 14 },
      { itemId: 'uranium_fuel_rod', qty: 3 },
    ],
    rpgBenefit: 'Age V Nuclear Fission Core: Adjustable Control Rods (0–100%), Water coolant loop, SCRAM safety, high-pressure Steam & Plutonium Waste.',
  },
  {
    kind: 'steam_turbine',
    tier: 4,
    category: 'power',
    coinCost: 7400,
    resourceCosts: [
      { itemId: 'machine_frame', qty: 3 },
      { itemId: 'copper_coil', qty: 8 },
      { itemId: 'steel_plate', qty: 12 },
    ],
    rpgBenefit: 'Age V Industrial Steam Turbine: Spins up to 2,400 RPM on piped Fission Steam to deliver 2,400+ GF/t.',
  },
  {
    kind: 'void_ore_miner',
    tier: 4,
    category: 'direwolf',
    coinCost: 8500,
    resourceCosts: [
      { itemId: 'machine_frame', qty: 3 },
      { itemId: 'vibrant_alloy', qty: 8 },
      { itemId: 'diamond', qty: 8 },
    ],
    rpgBenefit: 'Age V Deep Void Ore Miner (T1–T4): Focus Laser Lenses to extract Uranium, Diamonds, Cinderite, Starveil & Inferium from bedrock.',
  },
  {
    kind: 'singularity_compressor',
    tier: 4,
    category: 'direwolf',
    coinCost: 15500,
    resourceCosts: [
      { itemId: 'machine_frame', qty: 5 },
      { itemId: 'twilight_alloy', qty: 8 },
      { itemId: 'wyvern_core', qty: 3 },
    ],
    rpgBenefit: 'Age VI Endgame Forge: Compresses 1,000 bulk resources into Elemental Singularities for the FTB Infinity Star.',
  },
  {
    kind: 'antimatter_synthesizer',
    tier: 4,
    category: 'direwolf',
    coinCost: 19000,
    resourceCosts: [
      { itemId: 'machine_frame', qty: 4 },
      { itemId: 'uranium_fuel_rod', qty: 4 },
      { itemId: 'supremium_essence', qty: 2 },
    ],
    rpgBenefit: 'Age VI Supercritical Phase Shifter: Converts Nuclear Plutonium Waste + high Turbine GF/t into Antimatter Pellets.',
  },
  // --- FTB Skyblock Ex Nihilo, Cobble Gen & Hopping Bonsai Market ---
  {
    kind: 'oak_barrel',
    tier: 1,
    category: 'direwolf',
    coinCost: 45,
    resourceCosts: [
      { itemId: 'wood_planks', qty: 6 },
      { itemId: 'wood_log', qty: 1 },
    ],
    rpgBenefit: 'Ex Nihilo Oak Barrel: Composts Leaves/Saplings into Dirt, mixes Water + Dust → Clay, or brews Witch Water.',
  },
  {
    kind: 'stone_barrel',
    tier: 1,
    category: 'direwolf',
    coinCost: 110,
    resourceCosts: [
      { itemId: 'stone', qty: 6 },
      { itemId: 'cobblestone', qty: 4 },
    ],
    rpgBenefit: 'Heat-Proof Stone Barrel: Combines Lava + Water → Obsidian and Witch Water + Sand → Soul Sand.',
  },
  {
    kind: 'cobble_generator',
    tier: 1,
    category: 'direwolf',
    coinCost: 180,
    resourceCosts: [
      { itemId: 'cobblestone', qty: 12 },
      { itemId: 'glass', qty: 4 },
    ],
    rpgBenefit: 'Zero-Power Cobblestone Generator (T1–T4): Extrudes 1–16 Cobble/sec automatically into Pipes or ME Storage.',
  },
  {
    kind: 'bonsai_pot',
    tier: 1,
    category: 'rpg',
    coinCost: 240,
    resourceCosts: [
      { itemId: 'porcelain_clay', qty: 4 },
      { itemId: 'hopper', qty: 1 },
      { itemId: 'dirt', qty: 2 },
    ],
    rpgBenefit: 'Hopping Bonsai Pot: Single-block auto-tree farm for Oak Wood, Leaves, Saplings & Mystical Essence trees.',
  },
  {
    kind: 'auto_hammer',
    tier: 2,
    category: 'direwolf',
    coinCost: 420,
    resourceCosts: [
      { itemId: 'iron_hammer', qty: 1 },
      { itemId: 'iron_ingot', qty: 8 },
      { itemId: 'redstone', qty: 6 },
    ],
    rpgBenefit: 'GF-Powered Auto-Hammer: Continuously crushes Cobble → Gravel → Sand → Dust for Auto-Sieves.',
  },
  {
    kind: 'auto_sieve',
    tier: 2,
    category: 'direwolf',
    coinCost: 680,
    resourceCosts: [
      { itemId: 'sieve', qty: 1 },
      { itemId: 'iron_ingot', qty: 10 },
      { itemId: 'redstone', qty: 8 },
    ],
    rpgBenefit: 'GF-Powered Heavy Auto-Sieve: Sockets String → Diamond Meshes for automated Skyblock ore & essence extraction.',
  },
  // --- FTB Remake Kitchen-Sink Flagship Machines ---
  {
    kind: 'waterwheel',
    tier: 1,
    category: 'power',
    coinCost: 280,
    resourceCosts: [
      { itemId: 'wood_planks', qty: 8 },
      { itemId: 'andesite_alloy', qty: 2 },
    ],
    rpgBenefit: 'Create Kinetic Engineering: Generates 256–512 SU rotational power to drive Mechanical Presses, Mixers, Belts & Alternators.',
  },
  {
    kind: 'windmill_bearing',
    tier: 2,
    category: 'power',
    coinCost: 640,
    resourceCosts: [
      { itemId: 'andesite_alloy', qty: 4 },
      { itemId: 'wood_planks', qty: 6 },
    ],
    rpgBenefit: 'Create Windmill Turbine: Generates 1,024 SU at 32 RPM to power large kinetic foundry chains.',
  },
  {
    kind: 'mechanical_press',
    tier: 1,
    category: 'direwolf',
    coinCost: 480,
    resourceCosts: [
      { itemId: 'andesite_alloy', qty: 4 },
      { itemId: 'iron_block', qty: 1 },
    ],
    rpgBenefit: 'Create Kinetic Press: Stamps Iron, Copper, and Brass Sheets using rotational RPM.',
  },
  {
    kind: 'kinetic_alternator',
    tier: 2,
    category: 'power',
    coinCost: 920,
    resourceCosts: [
      { itemId: 'copper_ingot', qty: 6 },
      { itemId: 'iron_ingot', qty: 4 },
      { itemId: 'redstone', qty: 4 },
    ],
    rpgBenefit: 'Cross-Mod Kinetic Bridge: Converts Create rotational Stress Units (SU) directly into Forge Energy (FE/t).',
  },
  {
    kind: 'me_crafting_cpu',
    tier: 3,
    category: 'storage',
    coinCost: 1250,
    resourceCosts: [
      { itemId: 'fluix_crystal', qty: 4 },
      { itemId: 'logic_circuit', qty: 2 },
    ],
    rpgBenefit: 'Deep AE2 Autocrafting CPU: Provides dedicated crafting memory and multi-step recursive autocrafting.',
  },
  {
    kind: 'pure_daisy',
    tier: 1,
    category: 'rpg',
    coinCost: 260,
    resourceCosts: [
      { itemId: 'wood_log', qty: 4 },
      { itemId: 'stone', qty: 4 },
    ],
    rpgBenefit:
      'Botania Tier 1 Starter Flora: Purifies adjacent Stone & Wood into Livingrock and Livingwood to start Botania magic-tech.',
  },
  {
    kind: 'mana_pool',
    tier: 2,
    category: 'rpg',
    coinCost: 520,
    resourceCosts: [{ itemId: 'livingrock', qty: 5 }],
    rpgBenefit: 'Botania Magic-Tech: Stores 100,000 Mana from Generating Flora to infuse Manasteel, Mana Diamonds & Terrasteel.',
  },
  {
    kind: 'mana_fluxfield',
    tier: 3,
    category: 'power',
    coinCost: 1280,
    resourceCosts: [
      { itemId: 'livingrock', qty: 4 },
      { itemId: 'manasteel_ingot', qty: 4 },
    ],
    rpgBenefit: 'Cross-Mod Arcane Bridge: Converts Botanical Mana bursts directly into clean Forge Energy (FE/t).',
  },
  {
    kind: 'reactor_controller',
    tier: 4,
    category: 'power',
    coinCost: 3600,
    resourceCosts: [
      { itemId: 'reactor_casing', qty: 4 },
      { itemId: 'yellorium_ingot', qty: 2 },
    ],
    rpgBenefit: '3D Multiblock Reactor Controller: Assemble modular Fuel Rods, Control Rods & Coolant Ports for Passive FE or Active Steam.',
  },
  {
    kind: 'mining_turtle',
    tier: 3,
    category: 'direwolf',
    coinCost: 1350,
    resourceCosts: [
      { itemId: 'turtle_chassis', qty: 1 },
      { itemId: 'diamond', qty: 2 },
    ],
    rpgBenefit: 'ComputerCraft Programmable Turtle: Run Visual Routines or custom Lua scripts to automate mining, farming, building & crafting.',
  },
];

export function getMachineMarketEntry(kind: MachineKind): MachineMarketEntry | undefined {
  return MACHINE_MARKET.find((m) => m.kind === kind);
}

/**
 * Single Expandable Protected Build Zone tiers (Strictly 1 Build Zone per player).
 */
export interface BuildZoneTierSpec {
  tier: 1 | 2 | 3 | 4;
  size: 12 | 24 | 36 | 48;
  label: string;
  coinCost: number;
  resourceCosts: { itemId: ResourceItemId; qty: number }[];
}

export const BUILD_ZONE_TIERS: BuildZoneTierSpec[] = [
  {
    tier: 1,
    size: 12,
    label: '12×12 Starter Sanctuary (1 Chunk)',
    coinCost: 0,
    resourceCosts: [],
  },
  {
    tier: 2,
    size: 24,
    label: '24×24 Industrial Compound (4 Chunks)',
    coinCost: 650,
    resourceCosts: [
      { itemId: 'wood_planks', qty: 16 },
      { itemId: 'iron_ingot', qty: 8 },
    ],
  },
  {
    tier: 3,
    size: 36,
    label: '36×36 Citadel Stronghold (9 Chunks)',
    coinCost: 1600,
    resourceCosts: [
      { itemId: 'steel_plate', qty: 8 },
      { itemId: 'energetic_alloy', qty: 6 },
      { itemId: 'mana_crystal', qty: 6 },
    ],
  },
  {
    tier: 4,
    size: 48,
    label: '48×48 Sovereign Megabase (16 Chunks)',
    coinCost: 3200,
    resourceCosts: [
      { itemId: 'vibrant_alloy', qty: 8 },
      { itemId: 'arcane_rune', qty: 6 },
      { itemId: 'soul_core', qty: 4 },
    ],
  },
];

export function getNextBuildZoneTier(currentSizeX: number, currentSizeZ: number): BuildZoneTierSpec | null {
  const maxDim = Math.max(currentSizeX, currentSizeZ);
  return BUILD_ZONE_TIERS.find((t) => t.size > maxDim) || null;
}

/**
 * Compute derived RPG stats from Level, Skills, Gear Rarity, Tinkers Modifiers, Runic Enchants, and Active Buffs.
 */
export interface DerivedRpgStats {
  maxHealth: number;
  maxMana: number;
  manaRegenPerSec: number;
  meleeDamageMultiplier: number;
  flatBonusMeleeDamage: number;
  spellPowerMultiplier: number;
  cooldownMultiplier: number;
  critChance: number;
  extraDamageReduction: number;
  bonusOreDropChance: number;
  xpMultiplier: number;
  coinMultiplier: number;
  elixirPowerMultiplier: number;
  vampiricHealPerHit: number;
  manaOnKill: number;
  bonusHarvestPower: number;
  moveSpeedMultiplier: number;
}

export function computeDerivedRpgStats(
  character: CharacterProfile,
  activeBuffs: { damageMultiplier?: number; defenseBonus?: number; speedMultiplier?: number; spellPowerMultiplier?: number }[] = [],
  placedTrophies?: PlacedTrophyPedestal[]
): DerivedRpgStats {
  const sk = character.allocatedSkills || {};
  const mods = new Set(character.tinkersModifiers || []);
  const ench = new Set(character.runicEnchants || []);
  const wRarity = getGearRaritySpec(character.weaponRarity);
  const aRarity = getGearRaritySpec(character.armorRarity);
  const slotBonus = computeEquippedSlotsBonus(character);
  const trophyBonus = computePlacedTrophyBonuses(placedTrophies);
  const activePet = character.activePetId ?? null;

  let maxHealth =
    100 +
    Math.max(0, (character.level || 1) - 1) * 5 +
    (sk.combat_vitality || 0) * 15 +
    (mods.has('mod_obsidian_plating') ? 25 : 0) +
    (ench.has('rune_fortitude') ? 35 : 0) +
    slotBonus.maxHealthBonus +
    trophyBonus.maxHealthBonus +
    (activePet === 'draconic_wyrmling' ? 25 : 0);

  let maxMana =
    100 +
    Math.max(0, (character.level || 1) - 1) * 4 +
    (sk.arcane_reservoir || 0) * 25 +
    (ench.has('rune_arcana') ? 40 : 0) +
    slotBonus.maxManaBonus;

  const manaRegenPerSec =
    4 +
    (sk.arcane_regen || 0) * 2.5 +
    slotBonus.manaRegenBonus +
    trophyBonus.manaRegenBonus +
    (activePet === 'arcane_fox' ? 4 : 0);

  let meleeDamageMultiplier =
    wRarity.damageMultiplier *
    (1 + (sk.combat_might || 0) * 0.1 + trophyBonus.damageMultBonus) *
    (mods.has('mod_quartz_sharp') ? 1.18 : 1) *
    (ench.has('rune_sharpness') ? 1.2 : 1) *
    (activePet === 'draconic_wyrmling' ? 1.12 : 1);

  let spellPowerMultiplier =
    (1 + (sk.arcane_spellpower || 0) * 0.12 + slotBonus.spellPowerBonus + trophyBonus.spellPowerBonus) *
    (ench.has('rune_arcana') ? 1.25 : 1) *
    (ench.has('rune_sharpness') ? 1.12 : 1) *
    (activePet === 'arcane_fox' ? 1.14 : 1);

  let extraDamageReduction =
    aRarity.defenseBonus +
    (sk.combat_bulwark || 0) * 0.06 +
    (mods.has('mod_obsidian_plating') ? 0.1 : 0) +
    (ench.has('rune_protection') ? 0.12 : 0) +
    slotBonus.defenseBonus +
    trophyBonus.defenseBonus;

  let moveSpeedMultiplier = 1.0 * slotBonus.moveSpeedMultiplier;

  for (const buff of activeBuffs) {
    if (buff.damageMultiplier) meleeDamageMultiplier *= buff.damageMultiplier;
    if (buff.spellPowerMultiplier) spellPowerMultiplier *= buff.spellPowerMultiplier;
    if (buff.defenseBonus) extraDamageReduction += buff.defenseBonus;
    if (buff.speedMultiplier) moveSpeedMultiplier *= buff.speedMultiplier;
  }

  return {
    maxHealth,
    maxMana,
    manaRegenPerSec,
    meleeDamageMultiplier,
    flatBonusMeleeDamage:
      (mods.has('mod_blazegold_scorch') ? 14 : 0) + slotBonus.flatMeleeDamage,
    spellPowerMultiplier,
    cooldownMultiplier: Math.max(0.55, 1 - (sk.arcane_haste || 0) * 0.1),
    critChance: Math.min(
      0.75,
      0.05 +
        (sk.combat_crit || 0) * 0.09 +
        slotBonus.critChanceBonus +
        trophyBonus.critChanceBonus +
        (activePet === 'timber_wolf' ? 0.08 : 0)
    ),
    extraDamageReduction: Math.min(0.72, extraDamageReduction),
    bonusOreDropChance:
      (sk.industry_fortune || 0) * 0.12 +
      (mods.has('mod_lapis_fortune') ? 0.25 : 0) +
      slotBonus.bonusOreDropChance +
      (activePet === 'copper_hound' ? 0.12 : 0),
    xpMultiplier:
      1 +
      (sk.industry_flux || 0) * 0.12 +
      (ench.has('rune_efficiency') ? 0.15 : 0) +
      slotBonus.xpMultiplierBonus +
      trophyBonus.xpCoinBonus,
    coinMultiplier:
      1 +
      (sk.industry_merchant || 0) * 0.1 +
      trophyBonus.xpCoinBonus +
      (activePet === 'copper_hound' ? 0.12 : 0),
    elixirPowerMultiplier: 1 + (sk.industry_alchemy || 0) * 0.2,
    vampiricHealPerHit: mods.has('mod_soul_vampiric') ? 6 : 0,
    manaOnKill: ench.has('rune_vampirism') ? 8 : 0,
    bonusHarvestPower:
      (character.playerClass === 'miner' ? 1 : 0) +
      (mods.has('mod_redstone_haste') ? 1 : 0) +
      (ench.has('rune_efficiency') ? 1 : 0) +
      slotBonus.bonusHarvestPower,
    moveSpeedMultiplier,
  };
}

/**
 * Open a Tiered FTB Loot Bag into balanced resources, coins, elixirs, or runes.
 */
export function rollLootBagRewards(rarity: LootBagRarity): {
  coins: number;
  items: { itemId: ResourceItemId; qty: number }[];
} {
  if (rarity === 'epic') {
    const pools: ResourceItemId[] = [
      'arcane_rune',
      'soul_core',
      'vibrant_alloy',
      'blazegold_ingot',
      'twilight_crystal',
      'brimstone_ingot',
      'xp_tome',
    ];
    const pick1 = pools[Math.floor(Math.random() * pools.length)];
    const pick2 = pools[(Math.floor(Math.random() * pools.length) + 2) % pools.length];
    return {
      coins: 280 + Math.floor(Math.random() * 180),
      items: [
        { itemId: pick1, qty: 2 },
        { itemId: pick2, qty: 1 },
        { itemId: 'elixir_strength', qty: 1 },
      ],
    };
  }
  if (rarity === 'rare') {
    const pools: ResourceItemId[] = [
      'steel_plate',
      'energetic_alloy',
      'mana_crystal',
      'arcane_rune',
      'aether_crystal',
      'diamond',
    ];
    const pick1 = pools[Math.floor(Math.random() * pools.length)];
    return {
      coins: 120 + Math.floor(Math.random() * 90),
      items: [
        { itemId: pick1, qty: 2 },
        { itemId: 'elixir_health', qty: 1 },
      ],
    };
  }
  const commonPools: ResourceItemId[] = [
    'iron_ingot',
    'copper_ingot',
    'gold_ingot',
    'firewood_bundle',
    'mystic_herb',
    'cooked_ration',
  ];
  const pick1 = commonPools[Math.floor(Math.random() * commonPools.length)];
  return {
    coins: 50 + Math.floor(Math.random() * 45),
    items: [
      { itemId: pick1, qty: 3 },
      { itemId: 'torch', qty: 4 },
    ],
  };
}

/**
 * Six-Age Long-Term FTB Quest Book Progression Tree
 * Age I: Survival & Steam -> Age II: 5x Ore Works -> Age III: AE2 Logistics & Bees
 * -> Age IV: Mystical Agriculture & Arcana -> Age V: Nuclear & Void -> Age VI: Infinity Star & Creative
 */
export type QuestChapterId =
  | 'chapter_1'
  | 'chapter_2'
  | 'chapter_3'
  | 'chapter_4'
  | 'chapter_5'
  | 'chapter_6'
  | 'chapter_create'
  | 'chapter_ae2_deep'
  | 'chapter_botania'
  | 'chapter_reactors'
  | 'chapter_turtles'
  | 'ch_ic2_thermal_enderio'
  | 'ch_direwolf_automation'
  | 'ch_revelations_industry'
  | 'ch_unleashed_magic_bees'
  | 'ch_ftb_ultimate_core'
  | 'ch_draconic_endgame';

export interface QuestChapterMeta {
  id: QuestChapterId;
  order: number;
  title: string;
  subtitle: string;
  accentColor: string;
}

export const FTB_QUEST_CHAPTERS: QuestChapterMeta[] = [
  {
    id: 'chapter_1',
    order: 1,
    title: 'Age I: Survival & Steam',
    subtitle: 'Gather timber & stone, establish your Protected Claim, and ignite starter Steamfire GF power.',
    accentColor: '#22c55e',
  },
  {
    id: 'chapter_2',
    order: 2,
    title: 'Age II: 5× Ore Works',
    subtitle: 'Scale from 2× Pulverizers to 3× Purification, Brine Pumps, 4× Chemical Washers, and 5× Crystal Dissolvers.',
    accentColor: '#38bdf8',
  },
  {
    id: 'chapter_3',
    order: 3,
    title: 'Age III: AE2 & Apiary',
    subtitle: 'Build an Omni-Vault ME Network with 1k–64k Storage Drives, Encoded Patterns, and Productive Resource Bees.',
    accentColor: '#06b6d4',
  },
  {
    id: 'chapter_4',
    order: 4,
    title: 'Age IV: Mystical & Realms',
    subtitle: 'Climb the Inferium→Supremium Essence ladder, stack Growth Accelerators, forge Gear & conquer Boss Realms.',
    accentColor: '#a855f7',
  },
  {
    id: 'chapter_5',
    order: 5,
    title: 'Age V: Nuclear & Void',
    subtitle: 'Manage Fission Reactor heat & coolant, spin Industrial Steam Turbines, and run T1–T4 Void Ore Miners.',
    accentColor: '#ef4444',
  },
  {
    id: 'chapter_6',
    order: 6,
    title: 'Age VI: Infinity Star',
    subtitle: 'Compress 4 Singularities, synthesize Antimatter, forge the FTB Infinity Star, and build Creative Machines.',
    accentColor: '#f59e0b',
  },
  ...FTB_REMAKE_QUEST_CHAPTERS,
];

export interface ExtendedFtbQuest {
  id: string;
  chapterId: QuestChapterId;
  title: string;
  subtitle: string;
  objectiveSummary: string;
  prereqIds: string[];
  rewardCredits: number;
  rewardXp: number;
  rewardItems: { itemId: ResourceItemId; qty: number }[];
  isCompleted: (character: CharacterProfile, world: WorldData) => boolean;
}

function totalItemCount(ch: CharacterProfile, wd: WorldData, id: ResourceItemId): number {
  return (ch.inventory[id] || 0) + (wd.storageInventory[id] || 0);
}

function hasPlacedMachine(wd: WorldData, kind: MachineKind): boolean {
  return wd.machines.some((m) => m.kind === kind);
}

export const ALL_IN_ONE_QUESTS: ExtendedFtbQuest[] = [
  // ================= AGE I: SURVIVAL & STEAM =================
  {
    id: 'aio_c1_gather',
    chapterId: 'chapter_1',
    title: 'Timber & Stone Pioneer',
    subtitle: 'Mine your first natural resources in the build frontier or Skyblock island.',
    objectiveSummary: 'Mine 12 blocks & hold 4 Timber Logs or Quarried Cobble',
    prereqIds: [],
    rewardCredits: 180,
    rewardXp: 85,
    rewardItems: [
      { itemId: 'torch', qty: 8 },
      { itemId: 'loot_bag_common', qty: 1 },
    ],
    isCompleted: (ch, wd) =>
      ch.totalBlocksMined >= 12 ||
      totalItemCount(ch, wd, 'wood_log') >= 4 ||
      totalItemCount(ch, wd, 'cobblestone') >= 6,
  },
  {
    id: 'aio_c1_claim',
    chapterId: 'chapter_1',
    title: 'Protected Sanctuary',
    subtitle: 'Establish your Protected Claim with active Mob Ward.',
    objectiveSummary: 'Claim your Protected Build Zone',
    prereqIds: ['aio_c1_gather'],
    rewardCredits: 240,
    rewardXp: 120,
    rewardItems: [
      { itemId: 'power_cable', qty: 10 },
      { itemId: 'firewood_bundle', qty: 6 },
    ],
    isCompleted: (ch, wd) => wd.claims.some((c) => c.ownerId === ch.uid),
  },
  {
    id: 'aio_c1_power',
    chapterId: 'chapter_1',
    title: 'First Grid Flux',
    subtitle: 'Build and place a Steamfire Boiler or Solar Panel Array to power your early factory.',
    objectiveSummary: 'Place a Steamfire Boiler or Solar Panel Array',
    prereqIds: ['aio_c1_claim'],
    rewardCredits: 280,
    rewardXp: 150,
    rewardItems: [
      { itemId: 'iron_ingot', qty: 6 },
      { itemId: 'copper_ingot', qty: 6 },
      { itemId: 'loot_bag_common', qty: 1 },
    ],
    isCompleted: (_ch, wd) =>
      hasPlacedMachine(wd, 'firewood_boiler') ||
      hasPlacedMachine(wd, 'coal_generator') ||
      hasPlacedMachine(wd, 'solar_array'),
  },
  {
    id: 'aio_c1_skills',
    chapterId: 'chapter_1',
    title: 'Awaken Frontier Talent',
    subtitle: 'Invest your first Skill Point in the Combat, Arcane, or Industry branch.',
    objectiveSummary: 'Allocate at least 1 Skill Point',
    prereqIds: [],
    rewardCredits: 160,
    rewardXp: 90,
    rewardItems: [{ itemId: 'elixir_health', qty: 2 }],
    isCompleted: (ch) =>
      Object.values(ch.allocatedSkills || {}).reduce((sum, v) => sum + (v || 0), 0) >= 1,
  },

  // ================= AGE II: 5x INDUSTRIAL ORE WORKS =================
  {
    id: 'aio_c2_ore_double',
    chapterId: 'chapter_2',
    title: '2× Kinetic Ore Doubling & Alloy Kiln',
    subtitle: 'Deploy a Rotary Ore Pulverizer or Induction Alloy Smelter to double ore yields and forge steel.',
    objectiveSummary: 'Place a Rotary Ore Pulverizer or Induction Alloy Smelter',
    prereqIds: ['aio_c1_power'],
    rewardCredits: 340,
    rewardXp: 190,
    rewardItems: [
      { itemId: 'steel_plate', qty: 4 },
      { itemId: 'fluid_pipe', qty: 6 },
      { itemId: 'loot_bag_rare', qty: 1 },
    ],
    isCompleted: (_ch, wd) =>
      hasPlacedMachine(wd, 'sag_mill') ||
      hasPlacedMachine(wd, 'alloy_smelter') ||
      hasPlacedMachine(wd, 'electric_smelter'),
  },
  {
    id: 'aio_c2_purify_3x',
    chapterId: 'chapter_2',
    title: '3× Ore Purification Chamber',
    subtitle: 'Step up to Mekanism Stage-3 refining by purifying 1 Raw Ore into 3× Ore Clumps.',
    objectiveSummary: 'Place a 3× Ore Purification Chamber (or Enrichment Chamber)',
    prereqIds: ['aio_c2_ore_double'],
    rewardCredits: 480,
    rewardXp: 260,
    rewardItems: [
      { itemId: 'clump_iron', qty: 9 },
      { itemId: 'fluid_pipe', qty: 6 },
    ],
    isCompleted: (_ch, wd) =>
      hasPlacedMachine(wd, 'purification_chamber') || hasPlacedMachine(wd, 'enrichment_chamber'),
  },
  {
    id: 'aio_c2_fluid_pump_4x',
    chapterId: 'chapter_2',
    title: 'Pressurized Brine & 4× Chemical Washer',
    subtitle: 'Place an Electric Water & Brine Pump connected via Thermal Fluid Pipes to a 4× Chemical Injection Washer.',
    objectiveSummary: 'Place a Water & Brine Pump and a 4× Chemical Injection Washer',
    prereqIds: ['aio_c2_purify_3x'],
    rewardCredits: 680,
    rewardXp: 360,
    rewardItems: [
      { itemId: 'certus_processor', qty: 3 },
      { itemId: 'aug_yield_sieve', qty: 1 },
      { itemId: 'loot_bag_rare', qty: 1 },
    ],
    isCompleted: (_ch, wd) =>
      hasPlacedMachine(wd, 'water_pump') && hasPlacedMachine(wd, 'chemical_washer'),
  },
  {
    id: 'aio_c2_dissolve_5x',
    chapterId: 'chapter_2',
    title: '5× Crystal Dissolution Mastery',
    subtitle: 'Achieve maximum 5× Mekanism Ore Multiplication with a Crystal Dissolution Press.',
    objectiveSummary: 'Place a 5× Crystal Dissolution Press',
    prereqIds: ['aio_c2_fluid_pump_4x'],
    rewardCredits: 980,
    rewardXp: 480,
    rewardItems: [
      { itemId: 'vibrant_alloy', qty: 4 },
      { itemId: 'aug_speed_flux', qty: 1 },
    ],
    isCompleted: (_ch, wd) => hasPlacedMachine(wd, 'crystal_dissolver'),
  },
  {
    id: 'aio_c2_expand_zone',
    chapterId: 'chapter_2',
    title: 'Industrial Compound Expansion',
    subtitle: 'Expand your Protected Build Zone to 24×24 or larger to fit multi-stage ore lines.',
    objectiveSummary: 'Expand your Build Zone to 24×24+',
    prereqIds: ['aio_c1_claim'],
    rewardCredits: 420,
    rewardXp: 220,
    rewardItems: [
      { itemId: 'power_cable', qty: 16 },
      { itemId: 'loot_bag_rare', qty: 1 },
    ],
    isCompleted: (ch, wd) =>
      wd.claims.some(
        (c) => c.ownerId === ch.uid && Math.max(c.sizeX || 12, c.sizeZ || 12) >= 24
      ),
  },

  // ================= AGE III: AE2 DIGITAL LOGISTICS & BEES =================
  {
    id: 'aio_c2_me_network',
    chapterId: 'chapter_3',
    title: 'Omni-Vault ME Controller & Storage Drive',
    subtitle: 'Deploy an Omni-Vault ME Controller and install at least one 1k–64k ME Storage Drive.',
    objectiveSummary: 'Place an ME Controller & install an AE2 Storage Drive (or craft 1k Drive)',
    prereqIds: ['aio_c2_ore_double'],
    rewardCredits: 520,
    rewardXp: 290,
    rewardItems: [
      { itemId: 'ae2_cell_1k', qty: 1 },
      { itemId: 'aug_me_bus', qty: 1 },
    ],
    isCompleted: (ch, wd) =>
      (hasPlacedMachine(wd, 'me_controller') || hasPlacedMachine(wd, 'storage_terminal')) &&
      ((wd.ae2Drives?.length || 0) >= 1 || totalItemCount(ch, wd, 'ae2_cell_1k') >= 1),
  },
  {
    id: 'aio_c3_ae2_autocraft',
    chapterId: 'chapter_3',
    title: 'AE2 Pattern Encoding & Autocrafting',
    subtitle: 'Place a Molecular Assembler on your ME network and encode at least 1 crafting pattern in your ME Controller.',
    objectiveSummary: 'Place a Molecular Assembler & encode 1+ AE2 Pattern',
    prereqIds: ['aio_c2_me_network'],
    rewardCredits: 680,
    rewardXp: 360,
    rewardItems: [
      { itemId: 'ae2_cell_4k', qty: 1 },
      { itemId: 'certus_processor', qty: 4 },
    ],
    isCompleted: (_ch, wd) =>
      hasPlacedMachine(wd, 'molecular_assembler') && (wd.ae2Patterns?.length || 0) >= 1,
  },
  {
    id: 'aio_c3_apiary',
    chapterId: 'chapter_3',
    title: 'Productive Resource Apiary',
    subtitle: 'Construct a Productive Resource Apiary and socket a bred Resource Bee Queen to harvest ores & honeycombs.',
    objectiveSummary: 'Place a Productive Apiary with at least 1 Bee Queen socketed',
    prereqIds: ['aio_c2_me_network'],
    rewardCredits: 620,
    rewardXp: 340,
    rewardItems: [
      { itemId: 'royal_jelly', qty: 2 },
      { itemId: 'gold_bee', qty: 1 },
    ],
    isCompleted: (_ch, wd) =>
      wd.machines.some(
        (m) => m.kind === 'productive_apiary' && (m.beeSlots || []).some((b) => Boolean(b))
      ),
  },
  {
    id: 'aio_c2_digital_miner',
    chapterId: 'chapter_3',
    title: 'Deep-Core Bore Excavation',
    subtitle: 'Deploy a Bore Excavator or Laser Quarry to feed your 3×–5× ore refinery continuously.',
    objectiveSummary: 'Place a Bore Excavator or Automated Laser Quarry',
    prereqIds: ['aio_c2_me_network'],
    rewardCredits: 620,
    rewardXp: 350,
    rewardItems: [
      { itemId: 'aug_speed_flux', qty: 1 },
      { itemId: 'loot_bag_rare', qty: 1 },
    ],
    isCompleted: (_ch, wd) =>
      hasPlacedMachine(wd, 'digital_miner') ||
      hasPlacedMachine(wd, 'auto_miner') ||
      hasPlacedMachine(wd, 'laser_quarry'),
  },

  // ================= AGE IV: MYSTICAL AGRICULTURE, ARCANA & REALMS =================
  {
    id: 'aio_c3_mana',
    chapterId: 'chapter_4',
    title: 'Arcane Mana & Botanical Foundations',
    subtitle: 'Place a Mana Condenser or Hydroponic Planter to generate Mana Crystals & Mystic Herbs.',
    objectiveSummary: 'Place a Mana Condenser or Hydroponic Planter',
    prereqIds: ['aio_c1_power'],
    rewardCredits: 340,
    rewardXp: 210,
    rewardItems: [
      { itemId: 'inferium_essence', qty: 8 },
      { itemId: 'elixir_mana', qty: 2 },
    ],
    isCompleted: (_ch, wd) =>
      hasPlacedMachine(wd, 'mana_condenser') || hasPlacedMachine(wd, 'botany_pot'),
  },
  {
    id: 'aio_c4_mystical_ladder',
    chapterId: 'chapter_4',
    title: 'Mystical Agriculture Essence Ladder',
    subtitle: 'Infuse Inferium → Prudentium → Tertium Essence and deploy a Mystical Growth Accelerator Pedestal.',
    objectiveSummary: 'Place a Growth Accelerator & hold Prudentium or Tertium Essence',
    prereqIds: ['aio_c3_mana'],
    rewardCredits: 780,
    rewardXp: 440,
    rewardItems: [
      { itemId: 'infusion_crystal', qty: 1 },
      { itemId: 'iron_seeds', qty: 2 },
      { itemId: 'loot_bag_rare', qty: 1 },
    ],
    isCompleted: (ch, wd) =>
      hasPlacedMachine(wd, 'growth_accelerator') &&
      (totalItemCount(ch, wd, 'prudentium_essence') >= 1 ||
        totalItemCount(ch, wd, 'tertium_essence') >= 1 ||
        totalItemCount(ch, wd, 'imperium_essence') >= 1 ||
        totalItemCount(ch, wd, 'supremium_essence') >= 1),
  },
  {
    id: 'aio_c3_tinkers',
    chapterId: 'chapter_4',
    title: 'Artificer Forge & Runic Spellcraft',
    subtitle: 'Build an Artificer Alloy Forge or Runic Infuser and upgrade your combat gear past Common.',
    objectiveSummary: 'Place Artificer Forge/Runic Infuser & upgrade Gear to Uncommon+',
    prereqIds: ['aio_c2_ore_double'],
    rewardCredits: 520,
    rewardXp: 290,
    rewardItems: [
      { itemId: 'arcane_rune', qty: 4 },
      { itemId: 'loot_bag_rare', qty: 1 },
    ],
    isCompleted: (ch, wd) =>
      Boolean(
        (hasPlacedMachine(wd, 'tinkers_forge') || hasPlacedMachine(wd, 'runic_infuser')) &&
          ((ch.weaponRarity && ch.weaponRarity !== 'common') ||
            (ch.armorRarity && ch.armorRarity !== 'common') ||
            (ch.runicEnchants?.length || 0) >= 1)
      ),
  },
  {
    id: 'aio_c4_warden',
    chapterId: 'chapter_4',
    title: 'Fall of the Clockwork Juggernaut',
    subtitle: 'Hunt down the Clockwork Juggernaut in the Brass Foundry (54, -52).',
    objectiveSummary: 'Defeat the Clockwork Juggernaut',
    prereqIds: ['aio_c3_tinkers'],
    rewardCredits: 820,
    rewardXp: 520,
    rewardItems: [
      { itemId: 'soul_core', qty: 3 },
      { itemId: 'loot_bag_epic', qty: 1 },
    ],
    isCompleted: (ch) => (ch.defeatedBossIds || []).includes('mech_warden'),
  },
  {
    id: 'aio_c4_nether',
    chapterId: 'chapter_4',
    title: 'Ashen Caldera & Pyroclast Sovereign',
    subtitle: 'Construct an Ashen Caldera Rift Gate and defeat the Pyroclast Sovereign.',
    objectiveSummary: 'Defeat the Pyroclast Sovereign in the Ashen Caldera',
    prereqIds: ['aio_c4_warden'],
    rewardCredits: 1350,
    rewardXp: 860,
    rewardItems: [
      { itemId: 'brimstone_ingot', qty: 5 },
      { itemId: 'uranium_ore', qty: 6 },
      { itemId: 'loot_bag_epic', qty: 1 },
    ],
    isCompleted: (ch) => (ch.defeatedBossIds || []).includes('cinder_colossus'),
  },
  {
    id: 'aio_c4_twilight',
    chapterId: 'chapter_4',
    title: 'Starveil Spire & Starbound Archon',
    subtitle: 'Open the Starveil Canopy Rift Gate and vanquish the Starbound Archon.',
    objectiveSummary: 'Defeat the Starbound Archon in the Starveil Canopy',
    prereqIds: ['aio_c4_nether'],
    rewardCredits: 2100,
    rewardXp: 1300,
    rewardItems: [
      { itemId: 'twilight_alloy', qty: 6 },
      { itemId: 'imperium_essence', qty: 2 },
      { itemId: 'loot_bag_epic', qty: 2 },
    ],
    isCompleted: (ch) => (ch.defeatedBossIds || []).includes('astral_lich'),
  },

  // ================= AGE V: NUCLEAR POWER & VOID EXTRACTION =================
  {
    id: 'aio_c5_fission',
    chapterId: 'chapter_5',
    title: 'Liquid-Cooled Fission Reactor',
    subtitle: 'Build a Fission Reactor Core, pipe Water coolant in via Fluid Pipes, and load Uranium Fuel Rods safely.',
    objectiveSummary: 'Place a Fission Reactor Core & craft Uranium Fuel Rods',
    prereqIds: ['aio_c2_fluid_pump_4x'],
    rewardCredits: 1600,
    rewardXp: 900,
    rewardItems: [
      { itemId: 'uranium_fuel_rod', qty: 4 },
      { itemId: 'fluid_pipe', qty: 8 },
      { itemId: 'loot_bag_epic', qty: 1 },
    ],
    isCompleted: (ch, wd) =>
      hasPlacedMachine(wd, 'fission_reactor') &&
      (totalItemCount(ch, wd, 'uranium_fuel_rod') >= 1 ||
        wd.machines.some((m) => m.kind === 'fission_reactor' && (m.coalBuffer > 0 || m.coalFuelSeconds > 0))),
  },
  {
    id: 'aio_c5_turbine',
    chapterId: 'chapter_5',
    title: 'Industrial Steam Turbine (2,400 GF/t)',
    subtitle: 'Pipe high-pressure Fission Steam into an Industrial Steam Turbine for megabase-class power.',
    objectiveSummary: 'Place an Industrial Steam Turbine',
    prereqIds: ['aio_c5_fission'],
    rewardCredits: 1850,
    rewardXp: 1050,
    rewardItems: [
      { itemId: 'ae2_cell_16k', qty: 1 },
      { itemId: 'aug_fe_coil', qty: 2 },
    ],
    isCompleted: (_ch, wd) => hasPlacedMachine(wd, 'steam_turbine'),
  },
  {
    id: 'aio_c5_void_miner',
    chapterId: 'chapter_5',
    title: 'Deep Void Ore Miner & Laser Lenses',
    subtitle: 'Deploy a Deep Void Ore Miner and socket a Focusing Lens to pull endless rare ores from the void.',
    objectiveSummary: 'Place a Void Ore Miner with a Focusing Lens active',
    prereqIds: ['aio_c5_turbine'],
    rewardCredits: 2200,
    rewardXp: 1200,
    rewardItems: [
      { itemId: 'lens_uranium', qty: 1 },
      { itemId: 'supremium_essence', qty: 1 },
      { itemId: 'loot_bag_epic', qty: 2 },
    ],
    isCompleted: (_ch, wd) =>
      wd.machines.some((m) => m.kind === 'void_ore_miner' && Boolean(m.voidLens)),
  },
  {
    id: 'aio_c5_supremium',
    chapterId: 'chapter_5',
    title: 'Supremium & Draconic Hive Mastery',
    subtitle: 'Reach Tier-5 Supremium Essence (or breed a Draconic Bee Queen) to prepare for Age VI.',
    objectiveSummary: 'Acquire Supremium Essence or a Draconic Bee Queen',
    prereqIds: ['aio_c4_mystical_ladder'],
    rewardCredits: 2400,
    rewardXp: 1350,
    rewardItems: [
      { itemId: 'wyvern_core', qty: 2 },
      { itemId: 'xp_tome', qty: 3 },
    ],
    isCompleted: (ch, wd) =>
      totalItemCount(ch, wd, 'supremium_essence') >= 1 ||
      totalItemCount(ch, wd, 'draconic_bee') >= 1 ||
      wd.machines.some((m) => m.kind === 'productive_apiary' && (m.beeSlots || []).includes('draconic_bee')),
  },

  // ================= AGE VI: INFINITY STAR & CREATIVE MASTERY =================
  {
    id: 'aio_c6_singularity',
    chapterId: 'chapter_6',
    title: 'Quantum Singularity Compression',
    subtitle: 'Deploy a Quantum Singularity Compressor and compress 1,000 bulk materials into your first Elemental Singularity.',
    objectiveSummary: 'Place a Singularity Compressor & forge any Elemental Singularity',
    prereqIds: ['aio_c5_void_miner'],
    rewardCredits: 3600,
    rewardXp: 1800,
    rewardItems: [
      { itemId: 'ae2_cell_64k', qty: 1 },
      { itemId: 'loot_bag_epic', qty: 2 },
    ],
    isCompleted: (ch, wd) =>
      hasPlacedMachine(wd, 'singularity_compressor') &&
      (totalItemCount(ch, wd, 'metallic_singularity') >= 1 ||
        totalItemCount(ch, wd, 'arcane_singularity') >= 1 ||
        totalItemCount(ch, wd, 'botanical_singularity') >= 1 ||
        totalItemCount(ch, wd, 'quantum_singularity') >= 1),
  },
  {
    id: 'aio_c6_antimatter',
    chapterId: 'chapter_6',
    title: 'Supercritical Antimatter Synthesis',
    subtitle: 'Convert Plutonium Waste from your Fission Reactor into a Stabilized Antimatter Pellet.',
    objectiveSummary: 'Place an Antimatter Synthesizer & produce an Antimatter Pellet',
    prereqIds: ['aio_c5_turbine'],
    rewardCredits: 4200,
    rewardXp: 2100,
    rewardItems: [
      { itemId: 'supremium_essence', qty: 2 },
      { itemId: 'xp_tome', qty: 4 },
    ],
    isCompleted: (ch, wd) =>
      hasPlacedMachine(wd, 'antimatter_synthesizer') &&
      totalItemCount(ch, wd, 'antimatter_pellet') >= 1,
  },
  {
    id: 'aio_c6_infinity_star',
    chapterId: 'chapter_6',
    title: 'The FTB Infinity Star',
    subtitle: 'Combine all 4 Elemental Singularities, 2 Antimatter Pellets, 4 Supremium Essence & all 3 Boss Trophies!',
    objectiveSummary: 'Craft the FTB Infinity Star',
    prereqIds: ['aio_c6_singularity', 'aio_c6_antimatter', 'aio_c4_twilight'],
    rewardCredits: 10000,
    rewardXp: 5000,
    rewardItems: [
      { itemId: 'creative_flight_matrix', qty: 1 },
      { itemId: 'ae2_cell_quantum', qty: 1 },
    ],
    isCompleted: (ch, wd) => totalItemCount(ch, wd, 'ftb_infinity_star') >= 1,
  },
  {
    id: 'aio_c6_creative_mastery',
    chapterId: 'chapter_6',
    title: 'Creative-Tier Megabase Ascension',
    subtitle: 'Use your FTB Infinity Star to forge and deploy a Creative Flux Cell, Creative Fluid Tank, or Creative Omni-Compressor.',
    objectiveSummary: 'Place any Creative-Tier Machine in your world',
    prereqIds: ['aio_c6_infinity_star'],
    rewardCredits: 25000,
    rewardXp: 10000,
    rewardItems: [
      { itemId: 'ftb_infinity_star', qty: 1 },
      { itemId: 'loot_bag_epic', qty: 5 },
    ],
    isCompleted: (_ch, wd) =>
      hasPlacedMachine(wd, 'creative_flux_cell') ||
      hasPlacedMachine(wd, 'creative_fluid_tank') ||
      hasPlacedMachine(wd, 'creative_compressor'),
  },
  ...FTB_REMAKE_QUESTS,
];

// =============================================================================
// DEDICATED 6-CHAPTER FTB SKYBLOCK QUEST BOOK (ACTIVATED ON SKYBLOCK MAPS)
// =============================================================================

export const SKYBLOCK_FTB_CHAPTERS: QuestChapterMeta[] = [
  {
    id: 'chapter_1',
    order: 1,
    title: 'Ch 1: One Tree, One Dirt',
    subtitle: 'Harvest your starter Oak Tree with a Crook, breed Silkworms, compost Dirt in Oak Barrels, and compact Pebbles into Cobblestone.',
    accentColor: '#22c55e',
  },
  {
    id: 'chapter_2',
    order: 2,
    title: 'Ch 2: Ex Nihilo Sieving',
    subtitle: 'Crush Cobble → Gravel → Sand → Dust with Hammers, upgrade String → Flint → Iron → Diamond Meshes, and mold Porcelain Clay.',
    accentColor: '#f59e0b',
  },
  {
    id: 'chapter_3',
    order: 3,
    title: 'Ch 3: Crucibles & Cobble Gen',
    subtitle: 'Melt Cobblestone into Lava inside a Fired Crucible, cast Obsidian in Stone Barrels, and deploy a Tiered Cobblestone Generator.',
    accentColor: '#f97316',
  },
  {
    id: 'chapter_4',
    order: 4,
    title: 'Ch 4: Sky Automation & Mobs',
    subtitle: 'Chain Cobble Gen → Auto-Hammer → Auto-Sieve, plant Hopping Bonsai Pots, and build a Dark-Room Cursed Earth Mob Farm.',
    accentColor: '#38bdf8',
  },
  {
    id: 'chapter_5',
    order: 5,
    title: 'Ch 5: Void Isles & Mystical Agri',
    subtitle: 'Bridge to the 4 Floating Satellite Islands, grow Mystical Essences with Growth Accelerators, and build AE2 + Nuclear Power.',
    accentColor: '#a855f7',
  },
  {
    id: 'chapter_6',
    order: 6,
    title: 'Ch 6: Sky Factory Infinity',
    subtitle: 'Deploy Void Ore Miners, compress 4 Singularities, synthesize Antimatter, and craft the FTB Infinity Star.',
    accentColor: '#ec4899',
  },
  ...FTB_REMAKE_QUEST_CHAPTERS,
];

export const SKYBLOCK_ALL_IN_ONE_QUESTS: ExtendedFtbQuest[] = [
  // ================= CHAPTER 1: ONE TREE, ONE DIRT =================
  {
    id: 'sb_c1_timber_crook',
    chapterId: 'chapter_1',
    title: 'The First Oak & Crook',
    subtitle: 'Chop your starter Oak Tree and break Leaves with your Wooden Crook for extra Saplings and Silkworms.',
    objectiveSummary: 'Hold 3 Wood Logs and 1 Silkworm (or 3 String)',
    prereqIds: [],
    rewardCredits: 90,
    rewardXp: 65,
    rewardItems: [
      { itemId: 'oak_sapling', qty: 2 },
      { itemId: 'bonemeal', qty: 4 },
    ],
    isCompleted: (ch, wd) =>
      totalItemCount(ch, wd, 'wood_log') >= 3 &&
      (totalItemCount(ch, wd, 'silkworm') >= 1 || totalItemCount(ch, wd, 'string') >= 3),
  },
  {
    id: 'sb_c1_oak_barrel',
    chapterId: 'chapter_1',
    title: 'Renewable Earth: Oak Barrel',
    subtitle: 'Craft and place an Ex Nihilo Oak Barrel to compost Leaves, Saplings, and Apples into fresh Dirt.',
    objectiveSummary: 'Place an Oak Barrel on your Skyblock island',
    prereqIds: ['sb_c1_timber_crook'],
    rewardCredits: 120,
    rewardXp: 85,
    rewardItems: [
      { itemId: 'dirt', qty: 6 },
      { itemId: 'leaves', qty: 8 },
    ],
    isCompleted: (ch, wd) =>
      hasPlacedMachine(wd, 'oak_barrel') || totalItemCount(ch, wd, 'oak_barrel') >= 1,
  },
  {
    id: 'sb_c1_pebbles_cobble',
    chapterId: 'chapter_1',
    title: 'Stones from Nothing',
    subtitle: 'Right-click Grass/Dirt with an empty hand to gather Stone Pebbles, then craft 4 Pebbles into Cobblestone.',
    objectiveSummary: 'Craft or hold at least 4 Cobblestone',
    prereqIds: ['sb_c1_timber_crook'],
    rewardCredits: 140,
    rewardXp: 95,
    rewardItems: [
      { itemId: 'wood_hammer', qty: 1 },
      { itemId: 'cobblestone', qty: 8 },
    ],
    isCompleted: (ch, wd) => totalItemCount(ch, wd, 'cobblestone') >= 4,
  },

  // ================= CHAPTER 2: EX NIHILO SIEVING =================
  {
    id: 'sb_c2_hammer_gravel',
    chapterId: 'chapter_2',
    title: 'Hammer Time: Gravel, Sand & Dust',
    subtitle: 'Hold a Hammer while mining placed Cobblestone → Gravel → Sand → Dust.',
    objectiveSummary: 'Hold at least 4 Gravel, Sand, or Dust',
    prereqIds: ['sb_c1_pebbles_cobble'],
    rewardCredits: 180,
    rewardXp: 120,
    rewardItems: [
      { itemId: 'mesh_string', qty: 1 },
      { itemId: 'string', qty: 6 },
    ],
    isCompleted: (ch, wd) =>
      totalItemCount(ch, wd, 'gravel') >= 4 ||
      totalItemCount(ch, wd, 'sand') >= 4 ||
      totalItemCount(ch, wd, 'dust') >= 4,
  },
  {
    id: 'sb_c2_first_sieve',
    chapterId: 'chapter_2',
    title: 'Oak Heavy Sieve & String Mesh',
    subtitle: 'Place an Oak Heavy Sieve, install your String Mesh, and sift Gravel/Sand/Dust for your first Ores!',
    objectiveSummary: 'Place a Sieve and gather 4 Iron Ore or Copper Ore',
    prereqIds: ['sb_c2_hammer_gravel'],
    rewardCredits: 260,
    rewardXp: 160,
    rewardItems: [
      { itemId: 'stone_hammer', qty: 1 },
      { itemId: 'gravel', qty: 12 },
    ],
    isCompleted: (ch, wd) =>
      (hasPlacedMachine(wd, 'sieve') || hasPlacedMachine(wd, 'auto_sieve')) &&
      (totalItemCount(ch, wd, 'iron_ore') >= 4 ||
        totalItemCount(ch, wd, 'iron_ingot') >= 4 ||
        totalItemCount(ch, wd, 'copper_ore') >= 4),
  },
  {
    id: 'sb_c2_clay_porcelain',
    chapterId: 'chapter_2',
    title: 'Barrel Alchemy: Wet Clay & Porcelain',
    subtitle: 'Fill your Oak Barrel with Water and add Dust to produce Wet Clay, then combine with Bonemeal for Porcelain Clay.',
    objectiveSummary: 'Craft 4 Porcelain Clay (or 4 Wet Clay)',
    prereqIds: ['sb_c1_oak_barrel', 'sb_c2_hammer_gravel'],
    rewardCredits: 300,
    rewardXp: 185,
    rewardItems: [
      { itemId: 'bonemeal', qty: 8 },
      { itemId: 'mesh_flint', qty: 1 },
    ],
    isCompleted: (ch, wd) =>
      totalItemCount(ch, wd, 'porcelain_clay') >= 4 ||
      totalItemCount(ch, wd, 'clay_ball') >= 4 ||
      hasPlacedMachine(wd, 'crucible'),
  },

  // ================= CHAPTER 3: CRUCIBLES & COBBLE GEN =================
  {
    id: 'sb_c3_crucible_lava',
    chapterId: 'chapter_3',
    title: 'Molten Heart: Fired Crucible',
    subtitle: 'Place a Fired Crucible directly over a Torch or Fire and load Cobblestone to melt Liquid Lava.',
    objectiveSummary: 'Place a Fired Crucible and melt Lava (or hold a Lava Bucket)',
    prereqIds: ['sb_c2_clay_porcelain'],
    rewardCredits: 380,
    rewardXp: 240,
    rewardItems: [
      { itemId: 'lava_bucket', qty: 1 },
      { itemId: 'water_bucket', qty: 1 },
    ],
    isCompleted: (ch, wd) =>
      hasPlacedMachine(wd, 'crucible') || totalItemCount(ch, wd, 'lava_bucket') >= 1,
  },
  {
    id: 'sb_c3_cobble_gen',
    chapterId: 'chapter_3',
    title: 'Infinite Stone: Cobblestone Generator',
    subtitle: 'Combine Water, Lava, Glass & Stone into a zero-power Tiered Cobblestone Generator (upgradeable T1 → T4).',
    objectiveSummary: 'Place a Tiered Cobblestone Generator',
    prereqIds: ['sb_c3_crucible_lava'],
    rewardCredits: 460,
    rewardXp: 300,
    rewardItems: [
      { itemId: 'item_pipe', qty: 8 },
      { itemId: 'iron_hammer', qty: 1 },
    ],
    isCompleted: (_ch, wd) => hasPlacedMachine(wd, 'cobble_generator'),
  },
  {
    id: 'sb_c3_stone_barrel_obsidian',
    chapterId: 'chapter_3',
    title: 'Stone Barrel & Obsidian Casting',
    subtitle: 'Place a heat-proof Stone Barrel to mix Lava + Water into Obsidian or Witch Water + Sand into Soul Sand.',
    objectiveSummary: 'Place a Stone Barrel & hold 2 Obsidian or 2 Soul Sand',
    prereqIds: ['sb_c3_crucible_lava'],
    rewardCredits: 520,
    rewardXp: 340,
    rewardItems: [
      { itemId: 'mesh_iron', qty: 1 },
      { itemId: 'ancient_spores', qty: 2 },
    ],
    isCompleted: (ch, wd) =>
      hasPlacedMachine(wd, 'stone_barrel') &&
      (totalItemCount(ch, wd, 'obsidian') >= 2 || totalItemCount(ch, wd, 'soul_sand') >= 2),
  },

  // ================= CHAPTER 4: SKY AUTOMATION, BONSAI & MOBS =================
  {
    id: 'sb_c4_hopping_bonsai',
    chapterId: 'chapter_4',
    title: 'Hopping Bonsai Orchard',
    subtitle: 'Craft a Hopping Bonsai Pot to grow Oak or Mystical trees automatically inside a single block!',
    objectiveSummary: 'Place a Hopping Bonsai Pot on your island',
    prereqIds: ['sb_c2_clay_porcelain'],
    rewardCredits: 480,
    rewardXp: 310,
    rewardItems: [
      { itemId: 'inferium_essence', qty: 4 },
      { itemId: 'bonemeal', qty: 12 },
    ],
    isCompleted: (_ch, wd) => hasPlacedMachine(wd, 'bonsai_pot'),
  },
  {
    id: 'sb_c4_auto_sieve_line',
    chapterId: 'chapter_4',
    title: 'Full Ex Nihilo Auto-Line',
    subtitle: 'Power an Auto-Hammer and Heavy Auto-Sieve via Energy Cables to run hands-free infinite ore generation!',
    objectiveSummary: 'Place both a Powered Auto-Hammer and Heavy Auto-Sieve',
    prereqIds: ['sb_c3_cobble_gen', 'sb_c2_first_sieve'],
    rewardCredits: 850,
    rewardXp: 520,
    rewardItems: [
      { itemId: 'mesh_diamond', qty: 1 },
      { itemId: 'power_cable', qty: 12 },
    ],
    isCompleted: (_ch, wd) =>
      hasPlacedMachine(wd, 'auto_hammer') && hasPlacedMachine(wd, 'auto_sieve'),
  },
  {
    id: 'sb_c4_cursed_mob_farm',
    chapterId: 'chapter_4',
    title: 'Dark-Room & Cursed Earth Mob Farm',
    subtitle: 'Build a dark spawning platform ≥ 12 blocks away (or craft Cursed Earth from a Drop of Evil) and pair it with a Mob Grinder.',
    objectiveSummary: 'Place a Mob Grinder & gather 8 Bones, String, or Monster Essence',
    prereqIds: ['sb_c3_cobble_gen'],
    rewardCredits: 920,
    rewardXp: 560,
    rewardItems: [
      { itemId: 'drop_of_evil', qty: 1 },
      { itemId: 'bone_crook', qty: 1 },
    ],
    isCompleted: (ch, wd) =>
      hasPlacedMachine(wd, 'mob_grinder') &&
      (totalItemCount(ch, wd, 'bone') >= 8 ||
        totalItemCount(ch, wd, 'monster_essence') >= 8 ||
        totalItemCount(ch, wd, 'cursed_earth') >= 1),
  },

  // ================= CHAPTER 5: SATELLITE ISLES & MYSTICAL AGRI =================
  {
    id: 'sb_c5_satellite_expedition',
    chapterId: 'chapter_5',
    title: 'Bridge Across the Void',
    subtitle: 'Bridge 34 blocks North, East, South, or West to loot one of your 4 Floating Satellite Islands (Nether Spire, Ore Asteroid, Mystical Grove, or Cursed Sanctum)!',
    objectiveSummary: 'Loot Nether Quartz, Ancient Spores, Diamond, or Uranium from Satellite Isles',
    prereqIds: ['sb_c3_cobble_gen'],
    rewardCredits: 1200,
    rewardXp: 720,
    rewardItems: [
      { itemId: 'hang_glider', qty: 1 },
      { itemId: 'loot_bag_rare', qty: 2 },
    ],
    isCompleted: (ch, wd) =>
      totalItemCount(ch, wd, 'brimstone_ore') >= 6 ||
      totalItemCount(ch, wd, 'diamond') >= 4 ||
      totalItemCount(ch, wd, 'uranium_ore') >= 2,
  },
  {
    id: 'sb_c5_mystical_growth',
    chapterId: 'chapter_5',
    title: 'Skyblock Mystical Agriculture',
    subtitle: 'Place a Mystical Growth Accelerator next to your Bonsai Pots or Crops and infuse Prudentium / Tertium Essence.',
    objectiveSummary: 'Place a Growth Accelerator & hold 2 Prudentium or Tertium Essence',
    prereqIds: ['sb_c4_hopping_bonsai', 'sb_c4_auto_sieve_line'],
    rewardCredits: 1650,
    rewardXp: 950,
    rewardItems: [
      { itemId: 'iron_seeds', qty: 1 },
      { itemId: 'infusion_crystal', qty: 1 },
    ],
    isCompleted: (ch, wd) =>
      hasPlacedMachine(wd, 'growth_accelerator') &&
      (totalItemCount(ch, wd, 'prudentium_essence') >= 2 ||
        totalItemCount(ch, wd, 'tertium_essence') >= 1),
  },
  {
    id: 'sb_c5_ae2_nuclear',
    chapterId: 'chapter_5',
    title: 'AE2 Omni-Vault & Fission Core',
    subtitle: 'Deploy an ME Controller with Storage Drives + Autocrafting, and build a Water-Cooled Fission Reactor + Steam Turbine.',
    objectiveSummary: 'Place an ME Controller & either a Fission Reactor or 5× Ore Refiner',
    prereqIds: ['sb_c4_auto_sieve_line', 'sb_c5_satellite_expedition'],
    rewardCredits: 2800,
    rewardXp: 1500,
    rewardItems: [
      { itemId: 'ae2_cell_16k', qty: 1 },
      { itemId: 'uranium_fuel_rod', qty: 2 },
    ],
    isCompleted: (_ch, wd) =>
      hasPlacedMachine(wd, 'me_controller') &&
      (hasPlacedMachine(wd, 'fission_reactor') ||
        hasPlacedMachine(wd, 'crystal_dissolver') ||
        hasPlacedMachine(wd, 'productive_apiary')),
  },

  // ================= CHAPTER 6: SKY FACTORY INFINITY ENDGAME =================
  {
    id: 'sb_c6_void_miner',
    chapterId: 'chapter_6',
    title: 'Void Ore Miner & Apiary Mastery',
    subtitle: 'Harvest the Skyblock void itself with a Deep Void Ore Miner and Productive Resource Apiary.',
    objectiveSummary: 'Place a Deep Void Ore Miner (T1–T4)',
    prereqIds: ['sb_c5_ae2_nuclear'],
    rewardCredits: 4200,
    rewardXp: 2200,
    rewardItems: [
      { itemId: 'lens_quantum', qty: 1 },
      { itemId: 'draconic_bee', qty: 1 },
    ],
    isCompleted: (_ch, wd) => hasPlacedMachine(wd, 'void_ore_miner'),
  },
  {
    id: 'sb_c6_singularity_antimatter',
    chapterId: 'chapter_6',
    title: 'Singularities & Antimatter',
    subtitle: 'Compress 1,000 bulk resources in a Singularity Compressor and synthesize Antimatter Pellets from Plutonium Waste.',
    objectiveSummary: 'Hold at least 1 Elemental Singularity & 1 Antimatter Pellet',
    prereqIds: ['sb_c6_void_miner'],
    rewardCredits: 7500,
    rewardXp: 3800,
    rewardItems: [
      { itemId: 'supremium_essence', qty: 2 },
      { itemId: 'loot_bag_epic', qty: 2 },
    ],
    isCompleted: (ch, wd) =>
      (totalItemCount(ch, wd, 'metallic_singularity') >= 1 ||
        totalItemCount(ch, wd, 'arcane_singularity') >= 1 ||
        totalItemCount(ch, wd, 'botanical_singularity') >= 1 ||
        totalItemCount(ch, wd, 'quantum_singularity') >= 1) &&
      totalItemCount(ch, wd, 'antimatter_pellet') >= 1,
  },
  {
    id: 'sb_c6_infinity_sky_master',
    chapterId: 'chapter_6',
    title: 'FTB Skyblock Infinity Star',
    subtitle: 'From a single 5×5 dirt island and one oak tree to Creative Mastery—forge the FTB Infinity Star and deploy a Creative Machine!',
    objectiveSummary: 'Craft the FTB Infinity Star or place a Creative-Tier Machine',
    prereqIds: ['sb_c6_singularity_antimatter'],
    rewardCredits: 25000,
    rewardXp: 10000,
    rewardItems: [
      { itemId: 'creative_flight_matrix', qty: 1 },
      { itemId: 'ae2_cell_quantum', qty: 1 },
    ],
    isCompleted: (ch, wd) =>
      totalItemCount(ch, wd, 'ftb_infinity_star') >= 1 ||
      hasPlacedMachine(wd, 'creative_flux_cell') ||
      hasPlacedMachine(wd, 'creative_fluid_tank') ||
      hasPlacedMachine(wd, 'creative_compressor'),
  },
  ...FTB_REMAKE_QUESTS,
];

