import type {
  AmmoItemId,
  BaseDefenseKind,
  BossId,
  DimensionId,
  MountKind,
  PetKind,
  PlacedTrophyPedestal,
  RangedWeaponId,
  ResourceItemId,
  WanderingTraderOffer,
  WildernessShrineLandmark,
  WorldMapType,
} from '../types/game.ts';
import type { WorldThreatTierIndex } from '../engine/progressionBalance.ts';

export interface FrontierItemDef {
  id: ResourceItemId;
  name: string;
  shortName: string;
  category: 'resource' | 'utility' | 'machine';
  modSuite: string;
  color: string;
  accentColor: string;
  sellPrice: number;
  buyPrice: number;
  description: string;
}

export const FRONTIER_EXPANSION_ITEMS: Record<string, FrontierItemDef> = {
  iron_spike_trap: {
    id: 'iron_spike_trap',
    name: 'Iron Spike Trap',
    shortName: 'Spike Trap',
    category: 'utility',
    modSuite: 'Frontier Defense',
    color: '#64748b',
    accentColor: '#f87171',
    sellPrice: 75,
    buyPrice: 180,
    description: 'Tier I Perimeter Defense: Place on the ground to impale, slow, and bleed hostile mobs that step across it.',
  },
  ballista_turret: {
    id: 'ballista_turret',
    name: 'Kinetic Ballista Turret',
    shortName: 'Ballista',
    category: 'utility',
    modSuite: 'Frontier Defense',
    color: '#92400e',
    accentColor: '#fbbf24',
    sellPrice: 240,
    buyPrice: 580,
    description: 'Tier II Automated Turret: Tracks hostile mobs within 14 blocks and fires kinetic iron bolts automatically.',
  },
  arcane_prism_turret: {
    id: 'arcane_prism_turret',
    name: 'Arcane Prism Turret',
    shortName: 'Prism Turret',
    category: 'utility',
    modSuite: 'Frontier Defense',
    color: '#7c3aed',
    accentColor: '#38bdf8',
    sellPrice: 560,
    buyPrice: 1350,
    description: 'Tier III Automated Turret: Fires chaining arcane bolts (18m range) with +35% bonus damage against Blood Moon foes.',
  },
  draconic_laser_turret: {
    id: 'draconic_laser_turret',
    name: 'Draconic Laser Turret',
    shortName: 'Laser Turret',
    category: 'utility',
    modSuite: 'Frontier Defense',
    color: '#ea580c',
    accentColor: '#f43f5e',
    sellPrice: 1450,
    buyPrice: 3400,
    description: 'Tier IV Apex Turret: Locks onto hostile mobs and bosses up to 22m away with searing high-energy plasma beams.',
  },
  shield_pylon: {
    id: 'shield_pylon',
    name: 'Force-Field Repulsor Pylon',
    shortName: 'Shield Pylon',
    category: 'utility',
    modSuite: 'Frontier Defense',
    color: '#0284c7',
    accentColor: '#22d3ee',
    sellPrice: 820,
    buyPrice: 1950,
    description: 'Tier IV Base Ward: Emits periodic kinetic shockwaves that knock back and stun approaching mobs within 10 blocks.',
  },
  repeating_crossbow: {
    id: 'repeating_crossbow',
    name: 'Repeating Steel Crossbow',
    shortName: 'Crossbow',
    category: 'utility',
    modSuite: 'Frontier Arsenal',
    color: '#475569',
    accentColor: '#38bdf8',
    sellPrice: 280,
    buyPrice: 680,
    description: 'Tier II 3D Ranged Weapon: Fires high-velocity arrows or Piercing Steel Bolts with rapid reload and +14% crit.',
  },
  runic_longbow: {
    id: 'runic_longbow',
    name: 'Runic Frost-Arc Longbow',
    shortName: 'Runic Bow',
    category: 'utility',
    modSuite: 'Frontier Arsenal',
    color: '#6d28d9',
    accentColor: '#22d3ee',
    sellPrice: 640,
    buyPrice: 1550,
    description: 'Tier III 3D Ranged Weapon: Channels arcane arcs into every shot, dealing splash chill damage and 1.85× weak-point crits.',
  },
  flux_railgun: {
    id: 'flux_railgun',
    name: 'Voltaic Flux Railgun',
    shortName: 'Flux Railgun',
    category: 'utility',
    modSuite: 'Frontier Arsenal',
    color: '#0f172a',
    accentColor: '#f97316',
    sellPrice: 1550,
    buyPrice: 3650,
    description: 'Tier IV Endgame Ranged Weapon: Fires hyper-velocity plasma slugs that pierce armor and deal massive weak-point bursts.',
  },
  steel_bolt: {
    id: 'steel_bolt',
    name: 'Piercing Steel Bolt',
    shortName: 'Steel Bolt',
    category: 'resource',
    modSuite: 'Frontier Arsenal',
    color: '#94a3b8',
    accentColor: '#38bdf8',
    sellPrice: 8,
    buyPrice: 20,
    description: 'Tier II Quiver Ammo (+30% ranged damage & faster velocity for Bows and Crossbows).',
  },
  frost_arrow: {
    id: 'frost_arrow',
    name: 'Frost-Shock Arrow',
    shortName: 'Frost Arrow',
    category: 'resource',
    modSuite: 'Frontier Arsenal',
    color: '#38bdf8',
    accentColor: '#a855f7',
    sellPrice: 14,
    buyPrice: 36,
    description: 'Tier III Quiver Ammo (+55% ranged damage & chills enemies on impact).',
  },
  flux_cell: {
    id: 'flux_cell',
    name: 'Overcharged Flux Cell',
    shortName: 'Flux Cell',
    category: 'resource',
    modSuite: 'Frontier Arsenal',
    color: '#f97316',
    accentColor: '#facc15',
    sellPrice: 24,
    buyPrice: 60,
    description: 'Tier IV Quiver Ammo (+90% ranged damage & plasma burst for Railguns & Draconic Bows).',
  },
  pet_treat: {
    id: 'pet_treat',
    name: 'Savory Companion Treat',
    shortName: 'Pet Treat',
    category: 'resource',
    modSuite: 'Frontier Companions',
    color: '#d97706',
    accentColor: '#fde047',
    sellPrice: 35,
    buyPrice: 90,
    description: 'Used to tame wild pets and feed active companions for +120 Companion XP and full vigor.',
  },
  mount_saddle: {
    id: 'mount_saddle',
    name: 'Reinforced Frontier Saddle',
    shortName: 'Saddle',
    category: 'utility',
    modSuite: 'Frontier Companions',
    color: '#78350f',
    accentColor: '#fbbf24',
    sellPrice: 190,
    buyPrice: 460,
    description: 'Essential leather-and-iron harness required to unlock rideable overland mounts in the Companions & Mounts drawer.',
  },
  trophy_pedestal: {
    id: 'trophy_pedestal',
    name: 'Boss Trophy Pedestal',
    shortName: 'Pedestal',
    category: 'utility',
    modSuite: 'Frontier Homestead',
    color: '#334155',
    accentColor: '#fbbf24',
    sellPrice: 180,
    buyPrice: 420,
    description: 'Place in your base and mount any defeated World Boss Trophy to activate a permanent passive character aura.',
  },
};

export interface FrontierCraftRecipeDef {
  id: string;
  name: string;
  modSuite: string;
  category: 'primitive' | 'forestry' | 'mekanism' | 'ae2' | 'powah' | 'augments' | 'building';
  inputs: { itemId: ResourceItemId; qty: number }[];
  outputId: ResourceItemId;
  outputQty: number;
}

export const FRONTIER_EXPANSION_CRAFT_RECIPES: FrontierCraftRecipeDef[] = [
  // Base Defenses (Tier I -> IV)
  {
    id: 'craft_iron_spike_trap',
    name: 'Iron Spike Trap (Tier I Defense)',
    modSuite: 'Frontier Defense',
    category: 'building',
    inputs: [
      { itemId: 'iron_ingot', qty: 4 },
      { itemId: 'cobblestone', qty: 4 },
    ],
    outputId: 'iron_spike_trap',
    outputQty: 2,
  },
  {
    id: 'craft_ballista_turret',
    name: 'Kinetic Ballista Turret (Tier II Defense)',
    modSuite: 'Frontier Defense',
    category: 'mekanism',
    inputs: [
      { itemId: 'wood_planks', qty: 8 },
      { itemId: 'iron_ingot', qty: 6 },
      { itemId: 'string', qty: 4 },
    ],
    outputId: 'ballista_turret',
    outputQty: 1,
  },
  {
    id: 'craft_arcane_prism_turret',
    name: 'Arcane Prism Turret (Tier III Defense)',
    modSuite: 'Frontier Defense',
    category: 'augments',
    inputs: [
      { itemId: 'steel_plate', qty: 4 },
      { itemId: 'mana_crystal', qty: 4 },
      { itemId: 'arcane_rune', qty: 2 },
    ],
    outputId: 'arcane_prism_turret',
    outputQty: 1,
  },
  {
    id: 'craft_shield_pylon',
    name: 'Force-Field Repulsor Pylon (Tier IV Ward)',
    modSuite: 'Frontier Defense',
    category: 'powah',
    inputs: [
      { itemId: 'energetic_alloy', qty: 4 },
      { itemId: 'aether_crystal', qty: 4 },
      { itemId: 'diamond', qty: 2 },
    ],
    outputId: 'shield_pylon',
    outputQty: 1,
  },
  {
    id: 'craft_draconic_laser_turret',
    name: 'Draconic Laser Turret (Tier IV Apex Defense)',
    modSuite: 'Frontier Defense',
    category: 'powah',
    inputs: [
      { itemId: 'vibrant_alloy', qty: 4 },
      { itemId: 'blazegold_ingot', qty: 3 },
      { itemId: 'soul_core', qty: 2 },
    ],
    outputId: 'draconic_laser_turret',
    outputQty: 1,
  },
  // 3D Ranged Weapons & Quiver Ammo
  {
    id: 'craft_hunter_bow_frontier',
    name: 'Hunter Bow (Tier I Ranged)',
    modSuite: 'Frontier Arsenal',
    category: 'primitive',
    inputs: [
      { itemId: 'wood_planks', qty: 3 },
      { itemId: 'string', qty: 3 },
    ],
    outputId: 'bow',
    outputQty: 1,
  },
  {
    id: 'craft_flint_arrows_frontier',
    name: 'Flint Arrows (×12)',
    modSuite: 'Frontier Arsenal',
    category: 'primitive',
    inputs: [
      { itemId: 'wood_planks', qty: 2 },
      { itemId: 'flint', qty: 2 },
    ],
    outputId: 'arrow',
    outputQty: 12,
  },
  {
    id: 'craft_repeating_crossbow',
    name: 'Repeating Steel Crossbow (Tier II Ranged)',
    modSuite: 'Frontier Arsenal',
    category: 'mekanism',
    inputs: [
      { itemId: 'steel_plate', qty: 3 },
      { itemId: 'iron_ingot', qty: 4 },
      { itemId: 'string', qty: 4 },
    ],
    outputId: 'repeating_crossbow',
    outputQty: 1,
  },
  {
    id: 'craft_steel_bolts',
    name: 'Piercing Steel Bolts (×12)',
    modSuite: 'Frontier Arsenal',
    category: 'mekanism',
    inputs: [
      { itemId: 'iron_ingot', qty: 2 },
      { itemId: 'coal', qty: 2 },
    ],
    outputId: 'steel_bolt',
    outputQty: 12,
  },
  {
    id: 'craft_runic_longbow',
    name: 'Runic Frost-Arc Longbow (Tier III Ranged)',
    modSuite: 'Frontier Arsenal',
    category: 'augments',
    inputs: [
      { itemId: 'energetic_alloy', qty: 3 },
      { itemId: 'arcane_rune', qty: 3 },
      { itemId: 'aether_crystal', qty: 3 },
    ],
    outputId: 'runic_longbow',
    outputQty: 1,
  },
  {
    id: 'craft_frost_arrows',
    name: 'Frost-Shock Arrows (×12)',
    modSuite: 'Frontier Arsenal',
    category: 'augments',
    inputs: [
      { itemId: 'arrow', qty: 8 },
      { itemId: 'mana_crystal', qty: 1 },
    ],
    outputId: 'frost_arrow',
    outputQty: 12,
  },
  {
    id: 'craft_flux_railgun',
    name: 'Voltaic Flux Railgun (Tier IV Ranged)',
    modSuite: 'Frontier Arsenal',
    category: 'powah',
    inputs: [
      { itemId: 'vibrant_alloy', qty: 4 },
      { itemId: 'certus_processor', qty: 2 },
      { itemId: 'diamond', qty: 3 },
    ],
    outputId: 'flux_railgun',
    outputQty: 1,
  },
  {
    id: 'craft_flux_cells',
    name: 'Overcharged Flux Cells (×10)',
    modSuite: 'Frontier Arsenal',
    category: 'powah',
    inputs: [
      { itemId: 'energetic_alloy', qty: 2 },
      { itemId: 'copper_ingot', qty: 4 },
    ],
    outputId: 'flux_cell',
    outputQty: 10,
  },
  // Companions, Mounts & Homestead
  {
    id: 'craft_pet_treat',
    name: 'Savory Companion Treat (×3)',
    modSuite: 'Frontier Companions',
    category: 'primitive',
    inputs: [
      { itemId: 'bone', qty: 2 },
      { itemId: 'cooked_ration', qty: 2 },
    ],
    outputId: 'pet_treat',
    outputQty: 3,
  },
  {
    id: 'craft_mount_saddle',
    name: 'Reinforced Frontier Saddle',
    modSuite: 'Frontier Companions',
    category: 'primitive',
    inputs: [
      { itemId: 'leather', qty: 5 },
      { itemId: 'iron_ingot', qty: 3 },
    ],
    outputId: 'mount_saddle',
    outputQty: 1,
  },
  {
    id: 'craft_trophy_pedestal',
    name: 'Boss Trophy Pedestal',
    modSuite: 'Frontier Homestead',
    category: 'building',
    inputs: [
      { itemId: 'stone', qty: 8 },
      { itemId: 'gold_ingot', qty: 3 },
    ],
    outputId: 'trophy_pedestal',
    outputQty: 1,
  },
];

// --- 1. Base Defense Turret & Trap Specs ---
export interface BaseDefenseSpec {
  kind: BaseDefenseKind;
  name: string;
  tier: 1 | 2 | 3 | 4;
  range: number;
  damage: number;
  fireIntervalSec: number;
  projectileColor: string;
  bloodMoonMultiplier: number;
  knockback: number;
  isTrap?: boolean;
  isRepulsor?: boolean;
  chainTargets?: number;
  description: string;
}

export const BASE_DEFENSE_SPECS: Record<BaseDefenseKind, BaseDefenseSpec> = {
  iron_spike_trap: {
    kind: 'iron_spike_trap',
    name: 'Iron Spike Trap',
    tier: 1,
    range: 1.9,
    damage: 14,
    fireIntervalSec: 0.9,
    projectileColor: '#f87171',
    bloodMoonMultiplier: 1.15,
    knockback: 2.2,
    isTrap: true,
    description: 'Impales & slows ground mobs passing over it.',
  },
  ballista_turret: {
    kind: 'ballista_turret',
    name: 'Kinetic Ballista Turret',
    tier: 2,
    range: 14.5,
    damage: 24,
    fireIntervalSec: 1.25,
    projectileColor: '#fbbf24',
    bloodMoonMultiplier: 1.2,
    knockback: 4.5,
    description: 'Fires heavy kinetic bolts at approaching hostiles.',
  },
  arcane_prism_turret: {
    kind: 'arcane_prism_turret',
    name: 'Arcane Prism Turret',
    tier: 3,
    range: 18.0,
    damage: 38,
    fireIntervalSec: 1.05,
    projectileColor: '#a855f7',
    bloodMoonMultiplier: 1.35,
    knockback: 5.5,
    chainTargets: 2,
    description: 'Chains arcane lightning to 2 targets with Blood Moon bonus.',
  },
  shield_pylon: {
    kind: 'shield_pylon',
    name: 'Force-Field Repulsor Pylon',
    tier: 4,
    range: 10.0,
    damage: 28,
    fireIntervalSec: 2.2,
    projectileColor: '#22d3ee',
    bloodMoonMultiplier: 1.3,
    knockback: 11.5,
    isRepulsor: true,
    description: 'Pulses kinetic shockwaves that hurl packs back from walls.',
  },
  draconic_laser_turret: {
    kind: 'draconic_laser_turret',
    name: 'Draconic Laser Turret',
    tier: 4,
    range: 22.5,
    damage: 66,
    fireIntervalSec: 0.85,
    projectileColor: '#f97316',
    bloodMoonMultiplier: 1.45,
    knockback: 6.2,
    description: 'Long-range apex plasma turret shredding elites & bosses.',
  },
};

export function isBaseDefenseItem(itemId: ResourceItemId | null | undefined): itemId is BaseDefenseKind {
  return Boolean(itemId && itemId in BASE_DEFENSE_SPECS);
}

// --- 2. Tameable Pets & Rideable Mounts ---
export interface PetSpec {
  id: PetKind;
  name: string;
  tier: 1 | 2 | 3 | 4;
  roleLabel: string;
  primaryColor: string;
  accentColor: string;
  baseAttackDamage: number;
  attackIntervalSec: number;
  moveSpeed: number;
  passiveBonusText: string;
  unlockCoinCost: number;
  unlockInputs: { itemId: ResourceItemId; qty: number }[];
}

export const PET_SPECS: Record<PetKind, PetSpec> = {
  timber_wolf: {
    id: 'timber_wolf',
    name: 'Timber Wolf',
    tier: 1,
    roleLabel: 'Tier I · Loyal Striker',
    primaryColor: '#cbd5e1',
    accentColor: '#f59e0b',
    baseAttackDamage: 14,
    attackIntervalSec: 1.15,
    moveSpeed: 6.8,
    passiveBonusText: '+8% Melee Crit & guards your flank at night',
    unlockCoinCost: 150,
    unlockInputs: [
      { itemId: 'bone', qty: 4 },
      { itemId: 'pet_treat', qty: 1 },
    ],
  },
  copper_hound: {
    id: 'copper_hound',
    name: 'Copper Automaton Hound',
    tier: 2,
    roleLabel: 'Tier II · Scavenger',
    primaryColor: '#d97706',
    accentColor: '#22d3ee',
    baseAttackDamage: 22,
    attackIntervalSec: 1.05,
    moveSpeed: 7.4,
    passiveBonusText: '+12% Coin & Ore Drops while active',
    unlockCoinCost: 480,
    unlockInputs: [
      { itemId: 'copper_ingot', qty: 6 },
      { itemId: 'iron_ingot', qty: 4 },
      { itemId: 'pet_treat', qty: 2 },
    ],
  },
  arcane_fox: {
    id: 'arcane_fox',
    name: 'Arcane Fox Spirit',
    tier: 3,
    roleLabel: 'Tier III · Leyline Familiar',
    primaryColor: '#a855f7',
    accentColor: '#38bdf8',
    baseAttackDamage: 32,
    attackIntervalSec: 0.95,
    moveSpeed: 8.1,
    passiveBonusText: '+4 Mana/s Regen & +14% Spell Power',
    unlockCoinCost: 1150,
    unlockInputs: [
      { itemId: 'mana_crystal', qty: 5 },
      { itemId: 'arcane_rune', qty: 3 },
      { itemId: 'pet_treat', qty: 3 },
    ],
  },
  draconic_wyrmling: {
    id: 'draconic_wyrmling',
    name: 'Draconic Wyrmling',
    tier: 4,
    roleLabel: 'Tier IV · Apex Companion',
    primaryColor: '#dc2626',
    accentColor: '#fbbf24',
    baseAttackDamage: 52,
    attackIntervalSec: 0.85,
    moveSpeed: 8.8,
    passiveBonusText: '+12% All Combat Damage & +25 Max HP',
    unlockCoinCost: 2600,
    unlockInputs: [
      { itemId: 'blazegold_ingot', qty: 4 },
      { itemId: 'soul_core', qty: 3 },
      { itemId: 'pet_treat', qty: 4 },
    ],
  },
};

export const PET_LIST: PetSpec[] = Object.values(PET_SPECS);

export function getPetLevelFromXp(xp: number = 0): number {
  return Math.max(1, Math.min(20, 1 + Math.floor(Math.max(0, xp) / 150)));
}

export interface MountSpec {
  id: MountKind;
  name: string;
  tier: 1 | 2 | 3 | 4;
  roleLabel: string;
  primaryColor: string;
  accentColor: string;
  speedMultiplier: number;
  jumpMultiplier: number;
  waterSkim?: boolean;
  glideFall?: boolean;
  bonusText: string;
  unlockCoinCost: number;
  unlockInputs: { itemId: ResourceItemId; qty: number }[];
}

export const MOUNT_SPECS: Record<MountKind, MountSpec> = {
  meadow_steed: {
    id: 'meadow_steed',
    name: 'Meadow Steed',
    tier: 1,
    roleLabel: 'Tier I · Overland Runner',
    primaryColor: '#92400e',
    accentColor: '#fef3c7',
    speedMultiplier: 1.45,
    jumpMultiplier: 1.18,
    bonusText: '+45% Travel Speed & smooth 1-block climb',
    unlockCoinCost: 220,
    unlockInputs: [
      { itemId: 'mount_saddle', qty: 1 },
      { itemId: 'wheat', qty: 6 },
    ],
  },
  armored_charger: {
    id: 'armored_charger',
    name: 'Ironclad Charger',
    tier: 2,
    roleLabel: 'Tier II · Warhorse',
    primaryColor: '#64748b',
    accentColor: '#38bdf8',
    speedMultiplier: 1.6,
    jumpMultiplier: 1.26,
    bonusText: '+60% Speed, higher leap & +10% mounted defense',
    unlockCoinCost: 650,
    unlockInputs: [
      { itemId: 'mount_saddle', qty: 1 },
      { itemId: 'steel_plate', qty: 4 },
    ],
  },
  shadow_strider: {
    id: 'shadow_strider',
    name: 'Shadow Strider',
    tier: 3,
    roleLabel: 'Tier III · Arcane Courser',
    primaryColor: '#312e81',
    accentColor: '#c084fc',
    speedMultiplier: 1.75,
    jumpMultiplier: 1.32,
    waterSkim: true,
    bonusText: '+75% Speed & skims smoothly over water',
    unlockCoinCost: 1450,
    unlockInputs: [
      { itemId: 'mount_saddle', qty: 1 },
      { itemId: 'ender_pearl', qty: 4 },
      { itemId: 'arcane_rune', qty: 3 },
    ],
  },
  aether_glider: {
    id: 'aether_glider',
    name: 'Aether Drake Glider',
    tier: 4,
    roleLabel: 'Tier IV · Apex Mount',
    primaryColor: '#0f172a',
    accentColor: '#f97316',
    speedMultiplier: 1.9,
    jumpMultiplier: 1.42,
    waterSkim: true,
    glideFall: true,
    bonusText: '+90% Speed, giant leap & feather-glide descent',
    unlockCoinCost: 3100,
    unlockInputs: [
      { itemId: 'mount_saddle', qty: 1 },
      { itemId: 'vibrant_alloy', qty: 4 },
      { itemId: 'soul_core', qty: 3 },
    ],
  },
};

export const MOUNT_LIST: MountSpec[] = Object.values(MOUNT_SPECS);

// --- 3. 3D Ranged Weapons & Ammo ---
export interface RangedWeaponSpec {
  id: RangedWeaponId;
  name: string;
  tier: 1 | 2 | 3 | 4;
  baseDamage: number;
  projectileSpeed: number;
  gravity: number;
  cooldownMs: number;
  weakPointCritMult: number;
  trailColor: string;
  splashRadius: number;
  preferredAmmo: AmmoItemId;
}

export const RANGED_WEAPON_SPECS: Record<RangedWeaponId, RangedWeaponSpec> = {
  bow: {
    id: 'bow',
    name: 'Hunter Bow',
    tier: 1,
    baseDamage: 24,
    projectileSpeed: 32,
    gravity: 11.5,
    cooldownMs: 520,
    weakPointCritMult: 1.7,
    trailColor: '#fde68a',
    splashRadius: 0,
    preferredAmmo: 'arrow',
  },
  repeating_crossbow: {
    id: 'repeating_crossbow',
    name: 'Repeating Crossbow',
    tier: 2,
    baseDamage: 38,
    projectileSpeed: 42,
    gravity: 7.5,
    cooldownMs: 390,
    weakPointCritMult: 1.75,
    trailColor: '#38bdf8',
    splashRadius: 0,
    preferredAmmo: 'steel_bolt',
  },
  runic_longbow: {
    id: 'runic_longbow',
    name: 'Runic Longbow',
    tier: 3,
    baseDamage: 56,
    projectileSpeed: 46,
    gravity: 6.0,
    cooldownMs: 440,
    weakPointCritMult: 1.85,
    trailColor: '#a855f7',
    splashRadius: 3.2,
    preferredAmmo: 'frost_arrow',
  },
  flux_railgun: {
    id: 'flux_railgun',
    name: 'Flux Railgun',
    tier: 4,
    baseDamage: 92,
    projectileSpeed: 74,
    gravity: 1.5,
    cooldownMs: 540,
    weakPointCritMult: 2.0,
    trailColor: '#f97316',
    splashRadius: 2.4,
    preferredAmmo: 'flux_cell',
  },
  draconic_bow: {
    id: 'draconic_bow',
    name: 'Draconic Bow',
    tier: 4,
    baseDamage: 108,
    projectileSpeed: 68,
    gravity: 2.0,
    cooldownMs: 420,
    weakPointCritMult: 2.1,
    trailColor: '#f43f5e',
    splashRadius: 3.8,
    preferredAmmo: 'flux_cell',
  },
};

export interface AmmoSpec {
  id: AmmoItemId;
  name: string;
  shortName: string;
  damageMultiplier: number;
  speedBonus: number;
  color: string;
  chillsTarget?: boolean;
}

export const AMMO_SPECS: Record<AmmoItemId, AmmoSpec> = {
  arrow: {
    id: 'arrow',
    name: 'Flint Arrow',
    shortName: 'Arrows',
    damageMultiplier: 1.0,
    speedBonus: 0,
    color: '#e2e8f0',
  },
  steel_bolt: {
    id: 'steel_bolt',
    name: 'Piercing Steel Bolt',
    shortName: 'Bolts',
    damageMultiplier: 1.3,
    speedBonus: 8,
    color: '#38bdf8',
  },
  frost_arrow: {
    id: 'frost_arrow',
    name: 'Frost-Shock Arrow',
    shortName: 'Frost',
    damageMultiplier: 1.55,
    speedBonus: 6,
    color: '#22d3ee',
    chillsTarget: true,
  },
  flux_cell: {
    id: 'flux_cell',
    name: 'Overcharged Flux Cell',
    shortName: 'Cells',
    damageMultiplier: 1.9,
    speedBonus: 14,
    color: '#f97316',
  },
};

export const AMMO_ORDER: AmmoItemId[] = ['arrow', 'steel_bolt', 'frost_arrow', 'flux_cell'];

export function isRangedWeaponItem(itemId: ResourceItemId | null | undefined): itemId is RangedWeaponId {
  return Boolean(itemId && itemId in RANGED_WEAPON_SPECS);
}

// --- 4. Deterministic Seeded Wilderness Dungeons & Challenge Shrines ---
function shrineHash(seed: number, idx: number): number {
  let h = (Math.imul(seed | 0, 374761393) ^ Math.imul(idx + 31, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const SHRINE_TEMPLATES: Array<{
  tier: 1 | 2 | 3 | 4;
  tierLabel: string;
  name: string;
  minRadius: number;
  maxRadius: number;
  waveCount: number;
  accentHex: string;
  rewardCoins: number;
  rewardXp: number;
}> = [
  {
    tier: 1,
    tierLabel: 'Tier I · Frontier Trial',
    name: 'Mossy Trial Obelisk',
    minRadius: 56,
    maxRadius: 82,
    waveCount: 1,
    accentHex: '#34d399',
    rewardCoins: 280,
    rewardXp: 210,
  },
  {
    tier: 1,
    tierLabel: 'Tier I · Frontier Trial',
    name: 'Sunstone Ruin Altar',
    minRadius: 68,
    maxRadius: 96,
    waveCount: 1,
    accentHex: '#34d399',
    rewardCoins: 310,
    rewardXp: 240,
  },
  {
    tier: 2,
    tierLabel: 'Tier II · Industrial Vault',
    name: 'Forgotten Ruin Vault',
    minRadius: 92,
    maxRadius: 128,
    waveCount: 2,
    accentHex: '#fbbf24',
    rewardCoins: 560,
    rewardXp: 420,
  },
  {
    tier: 2,
    tierLabel: 'Tier II · Industrial Vault',
    name: 'Ironbound Crypt Obelisk',
    minRadius: 105,
    maxRadius: 142,
    waveCount: 2,
    accentHex: '#fbbf24',
    rewardCoins: 620,
    rewardXp: 460,
  },
  {
    tier: 3,
    tierLabel: 'Tier III · Arcane Monolith',
    name: 'Runic Seal Monolith',
    minRadius: 132,
    maxRadius: 172,
    waveCount: 3,
    accentHex: '#a855f7',
    rewardCoins: 1050,
    rewardXp: 780,
  },
  {
    tier: 3,
    tierLabel: 'Tier III · Arcane Monolith',
    name: 'Starveil Sanctum Vault',
    minRadius: 146,
    maxRadius: 184,
    waveCount: 3,
    accentHex: '#a855f7',
    rewardCoins: 1180,
    rewardXp: 850,
  },
  {
    tier: 4,
    tierLabel: 'Tier IV · Cataclysm Spire',
    name: 'Cataclysmic Spire Vault',
    minRadius: 175,
    maxRadius: 210,
    waveCount: 3,
    accentHex: '#f43f5e',
    rewardCoins: 1950,
    rewardXp: 1450,
  },
];

export function getWorldShrineLandmarks(
  worldSeed: number,
  mapType?: WorldMapType
): WildernessShrineLandmark[] {
  if (mapType === 'lobby' || mapType === 'skyblock' || mapType === 'oneblock') {
    return [];
  }
  return SHRINE_TEMPLATES.map((tpl, idx) => {
    const baseAngle = (Math.PI * 2 * idx) / SHRINE_TEMPLATES.length;
    const jitterAngle = (shrineHash(worldSeed, idx * 7 + 1) - 0.5) * 0.55;
    const angle = baseAngle + jitterAngle;
    const radius =
      tpl.minRadius + shrineHash(worldSeed, idx * 13 + 3) * (tpl.maxRadius - tpl.minRadius);
    return {
      id: `shrine_${worldSeed}_${idx}`,
      name: tpl.name,
      tier: tpl.tier,
      tierLabel: tpl.tierLabel,
      x: Math.round(Math.cos(angle) * radius),
      z: Math.round(Math.sin(angle) * radius),
      dimensionId: 'overworld',
      waveCount: tpl.waveCount,
      accentHex: tpl.accentHex,
      rewardCoins: tpl.rewardCoins,
      rewardXp: tpl.rewardXp,
    };
  });
}

export function rollShrineVaultLoot(tier: 1 | 2 | 3 | 4): Array<{ itemId: ResourceItemId; qty: number }> {
  if (tier === 1) {
    return [
      { itemId: 'iron_ingot', qty: 8 },
      { itemId: 'arrow', qty: 18 },
      { itemId: 'pet_treat', qty: 2 },
      { itemId: 'iron_spike_trap', qty: 2 },
      { itemId: 'loot_bag_common', qty: 1 },
    ];
  }
  if (tier === 2) {
    return [
      { itemId: 'steel_plate', qty: 6 },
      { itemId: 'steel_bolt', qty: 20 },
      { itemId: 'diamond', qty: 2 },
      { itemId: 'mount_saddle', qty: 1 },
      { itemId: 'loot_bag_rare', qty: 1 },
    ];
  }
  if (tier === 3) {
    return [
      { itemId: 'energetic_alloy', qty: 6 },
      { itemId: 'arcane_rune', qty: 4 },
      { itemId: 'frost_arrow', qty: 24 },
      { itemId: 'soul_core', qty: 2 },
      { itemId: 'loot_bag_epic', qty: 1 },
    ];
  }
  return [
    { itemId: 'vibrant_alloy', qty: 6 },
    { itemId: 'twilight_alloy', qty: 4 },
    { itemId: 'flux_cell', qty: 20 },
    { itemId: 'soul_core', qty: 4 },
    { itemId: 'loot_bag_epic', qty: 2 },
  ];
}

// --- 5. Wandering Trader Rotating Stock & Placeable Boss Trophy Pedestals ---
export const WANDERING_TRADER_INTERVAL_MIN_MS = 10 * 60 * 1000;
export const WANDERING_TRADER_INTERVAL_MAX_MS = 15 * 60 * 1000;
export const WANDERING_TRADER_STAY_MS = 5 * 60 * 1000;

export function generateWanderingTraderOffers(
  visitIndex: number,
  threatTier: WorldThreatTierIndex,
  worldSeed: number
): WanderingTraderOffer[] {
  const pool: Array<Omit<WanderingTraderOffer, 'id'> & { minTier: number }> = [
    { itemId: 'arrow', qty: 24, coinCost: 120, stock: 4, tag: 'Ammo Pack', minTier: 0 },
    { itemId: 'pet_treat', qty: 3, coinCost: 180, stock: 3, tag: 'Companion', minTier: 0 },
    { itemId: 'iron_spike_trap', qty: 2, coinCost: 240, stock: 3, tag: 'Defense', minTier: 0 },
    { itemId: 'trophy_pedestal', qty: 1, coinCost: 340, stock: 2, tag: 'Homestead', minTier: 0 },
    { itemId: 'mount_saddle', qty: 1, coinCost: 390, stock: 1, tag: 'Mount Gear', minTier: 0 },
    { itemId: 'steel_bolt', qty: 24, coinCost: 260, stock: 4, tag: 'Tier II Ammo', minTier: 1 },
    { itemId: 'ballista_turret', qty: 1, coinCost: 540, stock: 2, tag: 'Tier II Turret', minTier: 1 },
    { itemId: 'repeating_crossbow', qty: 1, coinCost: 640, stock: 1, tag: 'Ranged', minTier: 1 },
    { itemId: 'frost_arrow', qty: 24, coinCost: 480, stock: 3, tag: 'Tier III Ammo', minTier: 2 },
    { itemId: 'arcane_prism_turret', qty: 1, coinCost: 1280, stock: 1, tag: 'Tier III Turret', minTier: 2 },
    { itemId: 'aug_speed_flux', qty: 1, coinCost: 920, stock: 1, tag: 'Augment', minTier: 2 },
    { itemId: 'loot_bag_rare', qty: 1, coinCost: 550, stock: 2, tag: 'Relic Bag', minTier: 1 },
    { itemId: 'flux_cell', qty: 16, coinCost: 720, stock: 3, tag: 'Tier IV Ammo', minTier: 3 },
    { itemId: 'shield_pylon', qty: 1, coinCost: 1850, stock: 1, tag: 'Base Ward', minTier: 3 },
    { itemId: 'loot_bag_epic', qty: 1, coinCost: 1450, stock: 1, tag: 'Epic Relic', minTier: 3 },
    { itemId: 'draconic_laser_turret', qty: 1, coinCost: 3250, stock: 1, tag: 'Apex Turret', minTier: 4 },
  ];

  const eligible = pool.filter((p) => p.minTier <= Math.max(1, threatTier));
  const shuffled = [...eligible].sort((a, b) => {
    const ha = shrineHash(worldSeed + visitIndex * 97, a.itemId.length * 17 + a.coinCost);
    const hb = shrineHash(worldSeed + visitIndex * 97, b.itemId.length * 17 + b.coinCost);
    return ha - hb;
  });

  return shuffled.slice(0, 6).map((entry, idx) => ({
    id: `wt_${visitIndex}_${idx}_${entry.itemId}`,
    itemId: entry.itemId,
    qty: entry.qty,
    coinCost: entry.coinCost,
    stock: entry.stock,
    tag: entry.tag,
  }));
}

export interface BossTrophyAuraSpec {
  bossId: BossId;
  trophyItemId: ResourceItemId;
  bossName: string;
  accentHex: string;
  bonusSummary: string;
  defenseBonus: number;
  damageMultBonus: number;
  maxHealthBonus: number;
  manaRegenBonus: number;
  spellPowerBonus: number;
  critChanceBonus: number;
  xpCoinBonus: number;
}

export const BOSS_TROPHY_AURAS: Record<BossId, BossTrophyAuraSpec> = {
  mech_warden: {
    bossId: 'mech_warden',
    trophyItemId: 'boss_trophy_warden',
    bossName: 'Deep Dark Warden',
    accentHex: '#22d3ee',
    bonusSummary: '+8% Armor Mitigation',
    defenseBonus: 0.08,
    damageMultBonus: 0,
    maxHealthBonus: 0,
    manaRegenBonus: 0,
    spellPowerBonus: 0,
    critChanceBonus: 0,
    xpCoinBonus: 0,
  },
  cinder_colossus: {
    bossId: 'cinder_colossus',
    trophyItemId: 'boss_trophy_colossus',
    bossName: 'Blaze King',
    accentHex: '#fb923c',
    bonusSummary: '+10% Melee & Ranged Damage',
    defenseBonus: 0,
    damageMultBonus: 0.1,
    maxHealthBonus: 0,
    manaRegenBonus: 0,
    spellPowerBonus: 0,
    critChanceBonus: 0,
    xpCoinBonus: 0,
  },
  wither: {
    bossId: 'wither',
    trophyItemId: 'nether_star',
    bossName: 'The Wither',
    accentHex: '#a855f7',
    bonusSummary: '+30 Max Health',
    defenseBonus: 0,
    damageMultBonus: 0,
    maxHealthBonus: 30,
    manaRegenBonus: 0,
    spellPowerBonus: 0,
    critChanceBonus: 0,
    xpCoinBonus: 0,
  },
  astral_lich: {
    bossId: 'astral_lich',
    trophyItemId: 'boss_trophy_lich',
    bossName: 'Twilight Lich',
    accentHex: '#38bdf8',
    bonusSummary: '+4 Mana/s & +12% Spell Power',
    defenseBonus: 0,
    damageMultBonus: 0,
    maxHealthBonus: 0,
    manaRegenBonus: 4,
    spellPowerBonus: 0.12,
    critChanceBonus: 0,
    xpCoinBonus: 0,
  },
  ender_dragon: {
    bossId: 'ender_dragon',
    trophyItemId: 'ftb_infinity_star',
    bossName: 'Ender Dragon',
    accentHex: '#d946ef',
    bonusSummary: '+10% Damage, +5% Armor & +20 HP',
    defenseBonus: 0.05,
    damageMultBonus: 0.1,
    maxHealthBonus: 20,
    manaRegenBonus: 0,
    spellPowerBonus: 0.08,
    critChanceBonus: 0.05,
    xpCoinBonus: 0,
  },
  chaos_guardian: {
    bossId: 'chaos_guardian',
    trophyItemId: 'chaos_shard',
    bossName: 'Chaos Guardian',
    accentHex: '#f43f5e',
    bonusSummary: '+15% XP/Coins & +10% Crit',
    defenseBonus: 0,
    damageMultBonus: 0.06,
    maxHealthBonus: 0,
    manaRegenBonus: 0,
    spellPowerBonus: 0,
    critChanceBonus: 0.1,
    xpCoinBonus: 0.15,
  },
};

export const BOSS_TROPHY_AURA_LIST: BossTrophyAuraSpec[] = Object.values(BOSS_TROPHY_AURAS);

export interface CombinedTrophyAuraBonus {
  activeBossIds: BossId[];
  defenseBonus: number;
  damageMultBonus: number;
  maxHealthBonus: number;
  manaRegenBonus: number;
  spellPowerBonus: number;
  critChanceBonus: number;
  xpCoinBonus: number;
}

/**
 * Computes global non-stacking-per-boss character bonuses from all socketed Trophy Pedestals in the world.
 */
export function computePlacedTrophyBonuses(
  placedTrophies: PlacedTrophyPedestal[] | undefined
): CombinedTrophyAuraBonus {
  const uniqueBosses = new Set<BossId>();
  for (const p of placedTrophies || []) {
    if (p.bossId && BOSS_TROPHY_AURAS[p.bossId]) {
      uniqueBosses.add(p.bossId);
    }
  }
  const res: CombinedTrophyAuraBonus = {
    activeBossIds: Array.from(uniqueBosses),
    defenseBonus: 0,
    damageMultBonus: 0,
    maxHealthBonus: 0,
    manaRegenBonus: 0,
    spellPowerBonus: 0,
    critChanceBonus: 0,
    xpCoinBonus: 0,
  };
  for (const bid of uniqueBosses) {
    const spec = BOSS_TROPHY_AURAS[bid];
    res.defenseBonus += spec.defenseBonus;
    res.damageMultBonus += spec.damageMultBonus;
    res.maxHealthBonus += spec.maxHealthBonus;
    res.manaRegenBonus += spec.manaRegenBonus;
    res.spellPowerBonus += spec.spellPowerBonus;
    res.critChanceBonus += spec.critChanceBonus;
    res.xpCoinBonus += spec.xpCoinBonus;
  }
  return res;
}
