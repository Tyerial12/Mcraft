import type {
  DraconicReactorLiveState,
  EquippedGearSlots,
  MachineKind,
  PersonalHelperTaskId,
  PersonalSurvivalHelper,
  PlacedMachine,
  ResourceItemId,
} from '../types/game';
import type {
  ExpansionCraftRecipe,
  ExpansionItemMeta,
  ExpansionMachineSpec,
} from './ftbExpansionData';

/**
 * Clean-slate schema version for the Pure FTB Ultimate + Draconic Evolution redesign.
 * Any world without this exact schemaVersion is treated as legacy and purged automatically.
 */
export const CURRENT_WORLD_SCHEMA_VERSION = 'ftb_ultimate_draconic_v2' as const;

export const MAX_PERSONAL_HELPERS = 1;
export const HELPER_RESPAWN_SECONDS = 20;
export const HELPER_RESPAWN_MS = HELPER_RESPAWN_SECONDS * 1000;

/* ============================================================================
 * 1. STARTER TOWN SHOP (STRICTLY BASIC RESOURCES & STARTER TOOLS ONLY)
 *    All FTB Ultimate modded machines & Draconic Evolution gear are 100% crafted!
 * ============================================================================ */

export interface StarterShopEntry {
  itemId: ResourceItemId;
  qty: number;
  priceCoins: number;
  category: 'resource' | 'tool';
  note: string;
}

export const STARTER_TOWN_BASIC_RESOURCES: StarterShopEntry[] = [
  { itemId: 'wood_log', qty: 8, priceCoins: 24, category: 'resource', note: 'Oak timber logs for planks, sticks, and tools' },
  { itemId: 'cobblestone', qty: 16, priceCoins: 20, category: 'resource', note: 'Basic quarry stone for furnaces & early builds' },
  { itemId: 'coal', qty: 8, priceCoins: 36, category: 'resource', note: 'Fuel for furnaces, torches, and Railcraft Coke Ovens' },
  { itemId: 'copper_ore', qty: 4, priceCoins: 48, category: 'resource', note: 'IC2 & Thermal copper ore for cables and coils' },
  { itemId: 'tin_ore', qty: 4, priceCoins: 48, category: 'resource', note: 'Tin ore for bronze alloys, cells, and machine frames' },
  { itemId: 'iron_ore', qty: 4, priceCoins: 64, category: 'resource', note: 'Raw iron ore for smelting into early tools & gears' },
  { itemId: 'sand', qty: 16, priceCoins: 18, category: 'resource', note: 'Smelt into glass panes, tubes, and cable sheathing' },
  { itemId: 'clay_ball', qty: 8, priceCoins: 26, category: 'resource', note: 'Clay for bricks, Railcraft ovens, and Smeltery grout' },
  { itemId: 'rubber_resin', qty: 6, priceCoins: 42, category: 'resource', note: 'Sticky IC2 rubber resin for insulated copper cables' },
  { itemId: 'torch', qty: 16, priceCoins: 22, category: 'resource', note: 'Light up caves and stop hostile mob spawns' },
  { itemId: 'apple', qty: 6, priceCoins: 30, category: 'resource', note: 'Quick early-game food restoring hunger & stamina' },
  { itemId: 'bread', qty: 4, priceCoins: 34, category: 'resource', note: 'Baked wheat loaves for exploring mines' },
  { itemId: 'cooked_beef', qty: 4, priceCoins: 56, category: 'resource', note: 'Hearty steak restoring high saturation in combat' },
];

export const STARTER_TOWN_STARTER_TOOLS: StarterShopEntry[] = [
  { itemId: 'wooden_pickaxe', qty: 1, priceCoins: 20, category: 'tool', note: 'Starter Wood Pickaxe (equippable on Player or Helper)' },
  { itemId: 'stone_pickaxe', qty: 1, priceCoins: 45, category: 'tool', note: 'Durable Stone Pickaxe for mining Coal, Copper & Iron' },
  { itemId: 'iron_pickaxe', qty: 1, priceCoins: 140, category: 'tool', note: 'Iron Pickaxe for Gold, Redstone, Nikolite & Diamonds' },
  { itemId: 'wooden_axe', qty: 1, priceCoins: 20, category: 'tool', note: 'Basic timber hatchet for chopping forest logs' },
  { itemId: 'stone_axe', qty: 1, priceCoins: 45, category: 'tool', note: 'Faster Stone Axe for rapid woodcutting' },
  { itemId: 'iron_axe', qty: 1, priceCoins: 135, category: 'tool', note: 'Heavy Iron Axe for TreeCapitator & Helper combat' },
  { itemId: 'stone_shovel', qty: 1, priceCoins: 35, category: 'tool', note: 'Digs dirt, sand, gravel, and clay rapidly' },
  { itemId: 'iron_shovel', qty: 1, priceCoins: 110, category: 'tool', note: 'Reliable excavation shovel for clay & gravel veins' },
  { itemId: 'wooden_sword', qty: 1, priceCoins: 25, category: 'tool', note: 'Entry-level blade for defending Starter Town' },
  { itemId: 'stone_sword', qty: 1, priceCoins: 55, category: 'tool', note: 'Starter combat sword for you or your Personal Helper' },
  { itemId: 'iron_sword', qty: 1, priceCoins: 150, category: 'tool', note: 'Forged Iron Sword — great first upgrade for your Helper' },
  { itemId: 'crafting_table', qty: 1, priceCoins: 28, category: 'tool', note: 'Classic 3×3 Minecraft Workbench' },
  { itemId: 'furnace', qty: 1, priceCoins: 40, category: 'tool', note: 'Cobblestone Smelting Furnace for ingots & food' },
  { itemId: 'chest', qty: 1, priceCoins: 36, category: 'tool', note: 'Placeable wooden storage chest for base sorting' },
];

export const STARTER_TOWN_SELL_RATES: Array<{
  itemId: ResourceItemId;
  unitPrice: number;
  label: string;
}> = [
  { itemId: 'cobblestone', unitPrice: 1, label: 'Cobblestone' },
  { itemId: 'wood_log', unitPrice: 2, label: 'Oak Log' },
  { itemId: 'coal', unitPrice: 4, label: 'Coal' },
  { itemId: 'copper_ore', unitPrice: 8, label: 'Copper Ore' },
  { itemId: 'tin_ore', unitPrice: 8, label: 'Tin Ore' },
  { itemId: 'iron_ore', unitPrice: 11, label: 'Iron Ore' },
  { itemId: 'gold_ore', unitPrice: 18, label: 'Gold Ore' },
  { itemId: 'redstone_dust', unitPrice: 9, label: 'Redstone Dust' },
  { itemId: 'nikolite_dust', unitPrice: 14, label: 'Nikolite Dust' },
  { itemId: 'diamond', unitPrice: 48, label: 'Diamond' },
  { itemId: 'rubber_resin', unitPrice: 6, label: 'Sticky Rubber Resin' },
  { itemId: 'wheat', unitPrice: 3, label: 'Wheat' },
  { itemId: 'rotten_flesh', unitPrice: 3, label: 'Rotten Flesh' },
  { itemId: 'bone', unitPrice: 5, label: 'Bone' },
  { itemId: 'gunpowder', unitPrice: 8, label: 'Gunpowder' },
  { itemId: 'ender_pearl', unitPrice: 28, label: 'Ender Pearl' },
];

/* ============================================================================
 * 2. PERSONAL SURVIVAL HELPER (STRICTLY 1 PER PLAYER, COMBAT + 20s RESPAWN + UPGRADES)
 * ============================================================================ */

export interface HelperTaskSpec {
  id: PersonalHelperTaskId;
  category: 'resource' | 'food';
  label: string;
  shortLabel: string;
  baseCycleSec: number;
  drops: Array<{ itemId: ResourceItemId; qty: number }>;
  description: string;
}

export const HELPER_RESOURCE_TASKS: HelperTaskSpec[] = [
  {
    id: 'oak_logs',
    category: 'resource',
    label: 'Oak Logs & Saplings',
    shortLabel: 'Oak Logs',
    baseCycleSec: 9,
    drops: [
      { itemId: 'wood_log', qty: 4 },
      { itemId: 'oak_sapling', qty: 1 },
    ],
    description: 'Chops nearby forest trees for Oak Logs and replantable Saplings.',
  },
  {
    id: 'cobble_coal',
    category: 'resource',
    label: 'Cobblestone & Coal',
    shortLabel: 'Cobble & Coal',
    baseCycleSec: 10,
    drops: [
      { itemId: 'cobblestone', qty: 6 },
      { itemId: 'coal', qty: 2 },
    ],
    description: 'Quarries surface seams for Cobblestone and Coal fuel.',
  },
  {
    id: 'copper_tin',
    category: 'resource',
    label: 'Copper & Tin Ore',
    shortLabel: 'Copper & Tin',
    baseCycleSec: 12,
    drops: [
      { itemId: 'copper_ore', qty: 2 },
      { itemId: 'tin_ore', qty: 2 },
    ],
    description: 'Prospects shallow ore veins for IC2/Thermal Copper and Tin Ore.',
  },
  {
    id: 'iron_ore',
    category: 'resource',
    label: 'Iron Ore',
    shortLabel: 'Iron Ore',
    baseCycleSec: 13,
    drops: [{ itemId: 'iron_ore', qty: 3 }],
    description: 'Mines iron seams for smelting into industrial plates and tools.',
  },
  {
    id: 'clay_sand',
    category: 'resource',
    label: 'Clay & Sand',
    shortLabel: 'Clay & Sand',
    baseCycleSec: 10,
    drops: [
      { itemId: 'clay_ball', qty: 4 },
      { itemId: 'sand', qty: 4 },
    ],
    description: 'Scoops riverbanks for Clay Balls and Glass-grade Sand.',
  },
  {
    id: 'rubber_resin',
    category: 'resource',
    label: 'Sticky Rubber Resin',
    shortLabel: 'Rubber Resin',
    baseCycleSec: 11,
    drops: [
      { itemId: 'rubber_resin', qty: 3 },
      { itemId: 'wood_log', qty: 1 },
    ],
    description: 'Taps IC2 rubberwood trees for Sticky Resin needed for insulated wires.',
  },
  {
    id: 'redstone_nikolite',
    category: 'resource',
    label: 'Redstone & Nikolite',
    shortLabel: 'Redstone/Niko',
    baseCycleSec: 14,
    drops: [
      { itemId: 'redstone_dust', qty: 3 },
      { itemId: 'nikolite_dust', qty: 2 },
    ],
    description: 'Extracts deep Redstone and RedPower 2 Nikolite for circuits & Blutricity.',
  },
];

export const HELPER_FOOD_TASKS: HelperTaskSpec[] = [
  {
    id: 'apples_wheat',
    category: 'food',
    label: 'Apples & Wheat',
    shortLabel: 'Apples & Wheat',
    baseCycleSec: 9,
    drops: [
      { itemId: 'apple', qty: 2 },
      { itemId: 'wheat', qty: 3 },
    ],
    description: 'Forages orchard canopies and meadows for crisp Apples and Wheat.',
  },
  {
    id: 'bread_rations',
    category: 'food',
    label: 'Fresh Bread',
    shortLabel: 'Bread',
    baseCycleSec: 11,
    drops: [{ itemId: 'bread', qty: 2 }],
    description: 'Harvests and bakes trail Bread loaves to keep hunger topped up.',
  },
  {
    id: 'beef_pork',
    category: 'food',
    label: 'Cooked Beef & Pork',
    shortLabel: 'Beef & Pork',
    baseCycleSec: 13,
    drops: [
      { itemId: 'cooked_beef', qty: 2 },
      { itemId: 'cooked_pork', qty: 1 },
    ],
    description: 'Hunts plains livestock and sears high-saturation steaks & porkchops.',
  },
  {
    id: 'baked_potatoes',
    category: 'food',
    label: 'Baked Potatoes & Carrots',
    shortLabel: 'Potatoes',
    baseCycleSec: 10,
    drops: [
      { itemId: 'baked_potato', qty: 2 },
      { itemId: 'carrot', qty: 2 },
    ],
    description: 'Tends root plots for warm Baked Potatoes and Carrots.',
  },
  {
    id: 'forestry_honey',
    category: 'food',
    label: 'Forestry Honeycomb',
    shortLabel: 'Honeycomb',
    baseCycleSec: 12,
    drops: [
      { itemId: 'honeycomb', qty: 2 },
      { itemId: 'apple', qty: 1 },
    ],
    description: 'Collects wild Forestry Honeycombs and forest fruit.',
  },
];

export const ALL_HELPER_TASKS: HelperTaskSpec[] = [
  ...HELPER_RESOURCE_TASKS,
  ...HELPER_FOOD_TASKS,
];

export const HELPER_TASK_MAP: Record<PersonalHelperTaskId, HelperTaskSpec> = Object.fromEntries(
  ALL_HELPER_TASKS.map((t) => [t.id, t])
) as Record<PersonalHelperTaskId, HelperTaskSpec>;

export interface HelperArmorStats {
  bonusHp: number;
  damageReductionPct: number;
  tierLabel: string;
  colorHex: string;
}

export interface HelperWeaponStats {
  attackDamage: number;
  tierLabel: string;
  colorHex: string;
}

export interface HelperToolStats {
  speedMultiplier: number; // higher = faster gather cycle
  bonusDropChance: number; // 0..1 chance for +1 bonus item
  tierLabel: string;
  colorHex: string;
}

export const HELPER_ARMOR_CATALOG: Partial<Record<ResourceItemId, HelperArmorStats>> = {
  leather_chestplate: { bonusHp: 20, damageReductionPct: 14, tierLabel: 'Leather', colorHex: '#92400e' },
  iron_chestplate: { bonusHp: 45, damageReductionPct: 28, tierLabel: 'Iron', colorHex: '#cbd5e1' },
  gold_chestplate: { bonusHp: 35, damageReductionPct: 24, tierLabel: 'Gold', colorHex: '#facc15' },
  bronze_chestplate: { bonusHp: 55, damageReductionPct: 32, tierLabel: 'Bronze', colorHex: '#d97706' },
  diamond_chestplate: { bonusHp: 85, damageReductionPct: 45, tierLabel: 'Diamond', colorHex: '#38bdf8' },
  netherite_chestplate: { bonusHp: 115, damageReductionPct: 52, tierLabel: 'Netherite', colorHex: '#475569' },
  flux_chestplate: { bonusHp: 135, damageReductionPct: 58, tierLabel: 'Flux-Infused', colorHex: '#3b82f6' },
  supremium_chestplate: { bonusHp: 170, damageReductionPct: 64, tierLabel: 'Supremium', colorHex: '#ef4444' },
  quantum_chestplate: { bonusHp: 220, damageReductionPct: 72, tierLabel: 'IC2 QuantumSuit', colorHex: '#e2e8f0' },
  gravi_chestplate: { bonusHp: 260, damageReductionPct: 78, tierLabel: 'GraviChestPlate', colorHex: '#22d3ee' },
  mekasuit_chestplate: { bonusHp: 250, damageReductionPct: 76, tierLabel: 'MekaSuit', colorHex: '#34d399' },
  draconic_chestplate: { bonusHp: 380, damageReductionPct: 86, tierLabel: 'Draconic', colorHex: '#f97316' },
};

export const HELPER_WEAPON_CATALOG: Partial<Record<ResourceItemId, HelperWeaponStats>> = {
  wooden_sword: { attackDamage: 9, tierLabel: 'Wood Sword', colorHex: '#a16207' },
  stone_sword: { attackDamage: 13, tierLabel: 'Stone Sword', colorHex: '#94a3b8' },
  iron_sword: { attackDamage: 18, tierLabel: 'Iron Sword', colorHex: '#e2e8f0' },
  gold_sword: { attackDamage: 16, tierLabel: 'Gold Sword', colorHex: '#facc15' },
  iron_axe: { attackDamage: 19, tierLabel: 'Iron Axe', colorHex: '#cbd5e1' },
  bronze_sword: { attackDamage: 21, tierLabel: 'Bronze Sword', colorHex: '#d97706' },
  diamond_sword: { attackDamage: 26, tierLabel: 'Diamond Sword', colorHex: '#38bdf8' },
  diamond_axe: { attackDamage: 28, tierLabel: 'Diamond Axe', colorHex: '#38bdf8' },
  netherite_sword: { attackDamage: 32, tierLabel: 'Netherite Sword', colorHex: '#64748b' },
  flux_sword: { attackDamage: 38, tierLabel: 'Flux Sword', colorHex: '#60a5fa' },
  tinkers_cleaver: { attackDamage: 40, tierLabel: "Tinkers' Cleaver", colorHex: '#a855f7' },
  supremium_sword: { attackDamage: 48, tierLabel: 'Supremium Sword', colorHex: '#ef4444' },
  wyvern_sword: { attackDamage: 62, tierLabel: 'Wyvern Sword', colorHex: '#c084fc' },
  awakened_draconic_sword: { attackDamage: 92, tierLabel: 'Draconic Sword', colorHex: '#f97316' },
  draconic_staff: { attackDamage: 115, tierLabel: 'Draconic Staff', colorHex: '#fb923c' },
};

export const HELPER_TOOL_CATALOG: Partial<Record<ResourceItemId, HelperToolStats>> = {
  wooden_pickaxe: { speedMultiplier: 1.15, bonusDropChance: 0.05, tierLabel: 'Wood Pickaxe', colorHex: '#a16207' },
  wooden_axe: { speedMultiplier: 1.15, bonusDropChance: 0.05, tierLabel: 'Wood Axe', colorHex: '#a16207' },
  wooden_shovel: { speedMultiplier: 1.15, bonusDropChance: 0.05, tierLabel: 'Wood Shovel', colorHex: '#a16207' },
  stone_pickaxe: { speedMultiplier: 1.35, bonusDropChance: 0.12, tierLabel: 'Stone Pickaxe', colorHex: '#94a3b8' },
  stone_axe: { speedMultiplier: 1.35, bonusDropChance: 0.12, tierLabel: 'Stone Axe', colorHex: '#94a3b8' },
  stone_shovel: { speedMultiplier: 1.35, bonusDropChance: 0.12, tierLabel: 'Stone Shovel', colorHex: '#94a3b8' },
  iron_pickaxe: { speedMultiplier: 1.65, bonusDropChance: 0.24, tierLabel: 'Iron Pickaxe', colorHex: '#e2e8f0' },
  iron_shovel: { speedMultiplier: 1.55, bonusDropChance: 0.2, tierLabel: 'Iron Shovel', colorHex: '#e2e8f0' },
  diamond_pickaxe: { speedMultiplier: 2.05, bonusDropChance: 0.4, tierLabel: 'Diamond Pickaxe', colorHex: '#38bdf8' },
  tinkers_hammer: { speedMultiplier: 2.25, bonusDropChance: 0.45, tierLabel: "Tinkers' Hammer", colorHex: '#a855f7' },
  adv_diamond_drill: { speedMultiplier: 2.6, bonusDropChance: 0.6, tierLabel: 'Adv. Diamond Drill', colorHex: '#22d3ee' },
  atomic_disassembler: { speedMultiplier: 2.85, bonusDropChance: 0.7, tierLabel: 'Atomic Disassembler', colorHex: '#34d399' },
  awakened_draconic_pickaxe: { speedMultiplier: 3.4, bonusDropChance: 0.9, tierLabel: 'Draconic Pickaxe', colorHex: '#f97316' },
  awakened_draconic_axe: { speedMultiplier: 3.2, bonusDropChance: 0.85, tierLabel: 'Draconic Axe', colorHex: '#f97316' },
};

export function createDefaultPersonalHelper(
  ownerUid: string,
  ownerName: string,
  x = 0.5,
  y = 4,
  z = 2.5
): PersonalSurvivalHelper {
  const shortOwner = (ownerName || 'Player').trim().slice(0, 14);
  return {
    id: `helper_${ownerUid}`,
    ownerUid,
    ownerName: ownerName || 'Player',
    name: `${shortOwner}'s Helper`,
    category: 'resource',
    taskId: 'oak_logs',
    stance: 'gather',
    delivery: 'backpack',
    hp: 60,
    maxHp: 60,
    alive: true,
    respawnAtMs: null,
    equippedArmor: null,
    equippedWeapon: null,
    equippedTool: null,
    x: x + 2.2,
    y,
    z: z + 1.4,
    totalGathered: 0,
    mobsSlain: 0,
    gatherProgressSec: 0,
    lastActionLabel: 'Ready near Starter Town',
  };
}

export function computeHelperStats(helper: PersonalSurvivalHelper): {
  maxHp: number;
  damageReductionPct: number;
  attackDamage: number;
  gatherCycleSec: number;
  bonusDropChance: number;
  armorColorHex: string;
  weaponColorHex: string;
  toolColorHex: string;
} {
  const armor = helper.equippedArmor ? HELPER_ARMOR_CATALOG[helper.equippedArmor] : undefined;
  const weapon = helper.equippedWeapon ? HELPER_WEAPON_CATALOG[helper.equippedWeapon] : undefined;
  const tool = helper.equippedTool ? HELPER_TOOL_CATALOG[helper.equippedTool] : undefined;
  const task = HELPER_TASK_MAP[helper.taskId] || HELPER_RESOURCE_TASKS[0];

  const maxHp = 60 + (armor?.bonusHp ?? 0);
  const damageReductionPct = armor?.damageReductionPct ?? 0;
  const attackDamage = weapon?.attackDamage ?? 6;
  const speedMult = tool?.speedMultiplier ?? 1;
  const gatherCycleSec = Math.max(2.5, Number((task.baseCycleSec / speedMult).toFixed(1)));
  const bonusDropChance = tool?.bonusDropChance ?? 0;

  return {
    maxHp,
    damageReductionPct,
    attackDamage,
    gatherCycleSec,
    bonusDropChance,
    armorColorHex: armor?.colorHex ?? '#3b82f6',
    weaponColorHex: weapon?.colorHex ?? '#cbd5e1',
    toolColorHex: tool?.colorHex ?? '#a16207',
  };
}

/* ============================================================================
 * 3. FULL-FIDELITY DRACONIC EVOLUTION PHYSICS (SHIELD, INJECTORS, CORE, REACTOR)
 * ============================================================================ */

export interface DraconicShieldProfile {
  maxShield: number;
  maxArmorRf: number;
  shieldRechargePerSec: number;
  entropyDecayPerSec: number;
  rfPerShieldPoint: number;
  tierLabel: string;
  equippedDraconicPieces: number;
}

export function computeDraconicArmorShieldProfile(
  equipped?: EquippedGearSlots | null
): DraconicShieldProfile {
  if (!equipped) {
    return {
      maxShield: 0,
      maxArmorRf: 0,
      shieldRechargePerSec: 0,
      entropyDecayPerSec: 6,
      rfPerShieldPoint: 1000,
      tierLabel: 'None',
      equippedDraconicPieces: 0,
    };
  }
  const slots = [equipped.helmet, equipped.chestplate, equipped.leggings, equipped.boots];
  let maxShield = 0;
  let maxArmorRf = 0;
  let equippedDraconicPieces = 0;
  let hasQuantumOrGravi = false;

  for (const item of slots) {
    if (!item) continue;
    if (
      item === 'draconic_helmet' ||
      item === 'draconic_chestplate' ||
      item === 'draconic_leggings' ||
      item === 'draconic_boots'
    ) {
      equippedDraconicPieces += 1;
      maxShield += item === 'draconic_chestplate' ? 220 : 120;
      maxArmorRf += item === 'draconic_chestplate' ? 16_000_000 : 8_000_000;
    } else if (
      item === 'gravi_chestplate' ||
      item === 'quantum_helmet' ||
      item === 'quantum_chestplate' ||
      item === 'quantum_leggings' ||
      item === 'quantum_boots'
    ) {
      hasQuantumOrGravi = true;
      maxShield += item === 'gravi_chestplate' ? 140 : 65;
      maxArmorRf += item === 'gravi_chestplate' ? 10_000_000 : 2_500_000;
    }
  }

  return {
    maxShield,
    maxArmorRf,
    shieldRechargePerSec: maxShield > 0 ? Math.max(12, Math.round(maxShield * 0.08)) : 0,
    entropyDecayPerSec: equippedDraconicPieces >= 4 ? 14 : 9,
    rfPerShieldPoint: 1200,
    tierLabel:
      equippedDraconicPieces >= 4
        ? 'Awakened Draconic Set'
        : equippedDraconicPieces > 0
          ? `Draconic (${equippedDraconicPieces}/4)`
          : hasQuantumOrGravi
            ? 'IC2 Quantum / GraviSuit Shield'
            : 'None',
    equippedDraconicPieces,
  };
}

export interface DraconicEnergyCoreTierSpec {
  tier: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  label: string;
  capacityRf: number;
  capacityDisplay: string;
  orbScale: number;
  upgradeCost: Array<{ itemId: ResourceItemId; qty: number }>;
}

export const DRACONIC_ENERGY_CORE_TIERS: DraconicEnergyCoreTierSpec[] = [
  { tier: 1, label: 'Tier 1 Core', capacityRf: 45_500_000, capacityDisplay: '45.5M RF', orbScale: 0.72, upgradeCost: [] },
  {
    tier: 2,
    label: 'Tier 2 Core',
    capacityRf: 273_000_000,
    capacityDisplay: '273M RF',
    orbScale: 0.84,
    upgradeCost: [{ itemId: 'draconium_ingot', qty: 6 }, { itemId: 'draconic_core', qty: 2 }],
  },
  {
    tier: 3,
    label: 'Tier 3 Core',
    capacityRf: 1_640_000_000,
    capacityDisplay: '1.64G RF',
    orbScale: 0.96,
    upgradeCost: [{ itemId: 'draconium_ingot', qty: 12 }, { itemId: 'wyvern_core', qty: 2 }],
  },
  {
    tier: 4,
    label: 'Tier 4 Core',
    capacityRf: 9_880_000_000,
    capacityDisplay: '9.88G RF',
    orbScale: 1.08,
    upgradeCost: [{ itemId: 'draconium_ingot', qty: 20 }, { itemId: 'wyvern_core', qty: 4 }],
  },
  {
    tier: 5,
    label: 'Tier 5 Core',
    capacityRf: 59_300_000_000,
    capacityDisplay: '59.3G RF',
    orbScale: 1.22,
    upgradeCost: [{ itemId: 'awakened_draconium', qty: 8 }, { itemId: 'awakened_core', qty: 2 }],
  },
  {
    tier: 6,
    label: 'Tier 6 Core',
    capacityRf: 356_000_000_000,
    capacityDisplay: '356G RF',
    orbScale: 1.36,
    upgradeCost: [{ itemId: 'awakened_draconium', qty: 16 }, { itemId: 'awakened_core', qty: 4 }],
  },
  {
    tier: 7,
    label: 'Tier 7 Core',
    capacityRf: 2_140_000_000_000,
    capacityDisplay: '2.14T RF',
    orbScale: 1.52,
    upgradeCost: [{ itemId: 'awakened_draconium', qty: 28 }, { itemId: 'chaotic_core', qty: 1 }],
  },
  {
    tier: 8,
    label: 'Tier 8 Infinite Orb',
    capacityRf: 9_220_000_000_000,
    capacityDisplay: '9.22T RF',
    orbScale: 1.72,
    upgradeCost: [{ itemId: 'awakened_draconium', qty: 48 }, { itemId: 'chaotic_core', qty: 3 }],
  },
];

export function createInitialDraconicReactorState(): DraconicReactorLiveState {
  return {
    phase: 'cold',
    coreTempC: 25,
    containmentFieldPct: 0,
    energySaturationPct: 0,
    fuelConversionPct: 0,
    fuelBlocksLoaded: 0,
    inputGateRfTick: 180_000,
    outputGateRfTick: 350_000,
    generationRfTick: 0,
    criticalCountdownSec: 10,
  };
}

export function tickDraconicReactorSecond(
  prev: DraconicReactorLiveState,
  gridHasInputPower: boolean
): { next: DraconicReactorLiveState; meltedDown: boolean; rfProduced: number } {
  const next: DraconicReactorLiveState = { ...prev };
  let meltedDown = false;
  let rfProduced = 0;

  if (next.phase === 'exploded') {
    next.generationRfTick = 0;
    return { next, meltedDown: false, rfProduced: 0 };
  }

  if (next.phase === 'cold') {
    next.coreTempC = Math.max(25, next.coreTempC - 140);
    next.containmentFieldPct = Math.max(0, next.containmentFieldPct - 4);
    next.generationRfTick = 0;
    next.criticalCountdownSec = 10;
    return { next, meltedDown: false, rfProduced: 0 };
  }

  if (next.phase === 'warming_up') {
    if (gridHasInputPower && next.inputGateRfTick >= 50_000) {
      next.coreTempC = Math.min(2000, next.coreTempC + 280);
      next.containmentFieldPct = Math.min(55, next.containmentFieldPct + 9);
      next.energySaturationPct = Math.min(50, next.energySaturationPct + 8);
    } else {
      next.coreTempC = Math.max(25, next.coreTempC - 60);
      next.containmentFieldPct = Math.max(0, next.containmentFieldPct - 5);
    }
    next.generationRfTick = 0;
    return { next, meltedDown: false, rfProduced: 0 };
  }

  if (next.phase === 'stopping') {
    next.generationRfTick = 0;
    next.coreTempC = Math.max(25, next.coreTempC - 420);
    next.energySaturationPct = Math.max(0, next.energySaturationPct - 8);
    next.containmentFieldPct = Math.max(0, next.containmentFieldPct - 3);
    if (next.coreTempC <= 180) {
      next.phase = 'cold';
      next.coreTempC = 25;
      next.containmentFieldPct = 0;
    }
    return { next, meltedDown: false, rfProduced: 0 };
  }

  // Active running or critical physics
  const convFactor = 1 + (next.fuelConversionPct / 100) * 1.3;
  const targetTemp = Math.min(
    10_000,
    2400 + (next.outputGateRfTick / 2_000_000) * 6200 * convFactor - (next.energySaturationPct / 100) * 1400
  );
  next.coreTempC = Math.max(1200, Math.min(10_000, next.coreTempC + (targetTemp - next.coreTempC) * 0.22));

  // Containment field balance: higher temp & conversion demands more Input Gate RF/t
  const requiredShieldRf = (45_000 + Math.pow(next.coreTempC / 1000, 2.05) * 4200) * convFactor;
  const effectiveInput = gridHasInputPower ? next.inputGateRfTick : next.inputGateRfTick * 0.15;
  const shieldDelta = ((effectiveInput - requiredShieldRf) / Math.max(1, requiredShieldRf)) * 11;
  next.containmentFieldPct = Math.max(0, Math.min(100, next.containmentFieldPct + shieldDelta));

  // Energy saturation balance
  const baseGenRf = Math.round(
    (next.coreTempC / 8000) * 1_450_000 * Math.max(0.25, next.fuelBlocksLoaded / 4) * convFactor
  );
  const satDelta = ((baseGenRf - next.outputGateRfTick) / 800_000) * 8;
  next.energySaturationPct = Math.max(0, Math.min(100, next.energySaturationPct + satDelta));

  // Fuel conversion tick
  if (next.fuelBlocksLoaded > 0) {
    next.fuelConversionPct = Math.min(100, next.fuelConversionPct + 0.08 + (next.coreTempC / 10_000) * 0.14);
  }

  next.generationRfTick = Math.max(0, Math.min(baseGenRf, next.outputGateRfTick));
  rfProduced = next.generationRfTick;

  if (next.containmentFieldPct <= 5 || next.coreTempC >= 9200) {
    next.phase = 'critical';
    next.criticalCountdownSec = Math.max(0, next.criticalCountdownSec - 1);
    if (next.criticalCountdownSec <= 0) {
      next.phase = 'exploded';
      next.generationRfTick = 0;
      meltedDown = true;
    }
  } else {
    next.phase = 'running';
    next.criticalCountdownSec = 10;
  }

  return { next, meltedDown, rfProduced };
}

export type FusionInjectorTier = 'none' | 'basic' | 'wyvern' | 'draconic' | 'chaotic';

const INJECTOR_TIER_RANK: Record<FusionInjectorTier, number> = {
  none: 0,
  basic: 1,
  wyvern: 2,
  draconic: 3,
  chaotic: 4,
};

export function getInjectorKindTier(kind: MachineKind): FusionInjectorTier {
  if (kind === 'fusion_injector_chaotic') return 'chaotic';
  if (kind === 'fusion_injector_draconic') return 'draconic';
  if (kind === 'fusion_injector_wyvern') return 'wyvern';
  if (kind === 'fusion_injector_basic') return 'basic';
  return 'none';
}

export function scanPhysicalFusionInjectors(
  coreMachine: PlacedMachine | null | undefined,
  allMachines: PlacedMachine[]
): {
  injectors: PlacedMachine[];
  count: number;
  highestTier: FusionInjectorTier;
  coords: Array<{ x: number; y: number; z: number }>;
} {
  if (!coreMachine) {
    return { injectors: [], count: 0, highestTier: 'none', coords: [] };
  }
  const coreDim = coreMachine.dimensionId || 'overworld';
  const found: PlacedMachine[] = [];
  let highestTier: FusionInjectorTier = 'none';

  for (const m of allMachines) {
    if (m.id === coreMachine.id) continue;
    if ((m.dimensionId || 'overworld') !== coreDim) continue;
    const tier = getInjectorKindTier(m.kind);
    if (tier === 'none') continue;
    const dist = Math.hypot(m.x - coreMachine.x, m.y - coreMachine.y, m.z - coreMachine.z);
    if (dist <= 6.5) {
      found.push(m);
      if (INJECTOR_TIER_RANK[tier] > INJECTOR_TIER_RANK[highestTier]) {
        highestTier = tier;
      }
    }
  }

  return {
    injectors: found,
    count: found.length,
    highestTier,
    coords: found.map((m) => ({ x: m.x, y: m.y, z: m.z })),
  };
}

export function getIc2VoltageTierLabel(kind: MachineKind): string | null {
  switch (kind) {
    case 'ic2_macerator':
    case 'ic2_compressor':
    case 'rp2_alloy_furnace':
      return 'LV · 32 EU/t';
    case 'gt_blast_furnace':
    case 'compact_hv_solar':
      return 'MV/HV · 128–512 EU/t';
    case 'ic2_mass_fabricator':
    case 'compact_ultimate_solar':
      return 'HV · 512 EU/t';
    case 'gt_fusion_reactor':
      return 'EV · 2,048 EU/t';
    default:
      return null;
  }
}

/* ============================================================================
 * 4. EXPANDED 18-MOD FTB ULTIMATE + PHYSICAL INJECTORS MACHINES, ITEMS & RECIPES
 * ============================================================================ */

export const FTB_ULTIMATE_EXTRA_MACHINE_SPECS: Partial<Record<MachineKind, ExpansionMachineSpec>> = {
  fusion_injector_basic: {
    kind: 'fusion_injector_basic',
    name: 'Basic Fusion Crafting Injector',
    modSuite: 'Draconic Evolution',
    generationKw: 0,
    consumeKw: 40,
    batteryCapacity: 25000,
    cycleSeconds: 4,
    buyPrice: 99999,
    placeCostCoins: 0,
    description: 'Place within 6 blocks of a Draconic Fusion Crafting Core to channel Basic-tier infusion beams.',
  },
  fusion_injector_wyvern: {
    kind: 'fusion_injector_wyvern',
    name: 'Wyvern Fusion Crafting Injector',
    modSuite: 'Draconic Evolution',
    generationKw: 0,
    consumeKw: 120,
    batteryCapacity: 80000,
    cycleSeconds: 4,
    buyPrice: 99999,
    placeCostCoins: 0,
    description: 'Place around a Fusion Crafting Core to unlock Wyvern-tier rituals and high-speed beam channeling.',
  },
  fusion_injector_draconic: {
    kind: 'fusion_injector_draconic',
    name: 'Draconic Fusion Crafting Injector',
    modSuite: 'Draconic Evolution',
    generationKw: 0,
    consumeKw: 260,
    batteryCapacity: 250000,
    cycleSeconds: 4,
    buyPrice: 99999,
    placeCostCoins: 0,
    description: 'Awakened Draconic pedestal required around the Fusion Core for Draconic Armor & Staff rituals.',
  },
  fusion_injector_chaotic: {
    kind: 'fusion_injector_chaotic',
    name: 'Chaotic Fusion Crafting Injector',
    modSuite: 'Draconic Evolution',
    generationKw: 0,
    consumeKw: 520,
    batteryCapacity: 750000,
    cycleSeconds: 4,
    buyPrice: 99999,
    placeCostCoins: 0,
    description: 'Pinnacle Chaos-infused Fusion Injector enabling Chaotic Core and Chaos Guardian endgame rituals.',
  },
  rp2_alloy_furnace: {
    kind: 'rp2_alloy_furnace',
    name: 'RedPower 2 Alloy Furnace',
    modSuite: 'RedPower 2',
    generationKw: 0,
    consumeKw: 16,
    batteryCapacity: 3000,
    cycleSeconds: 4,
    buyPrice: 99999,
    placeCostCoins: 0,
    description: 'Classic RedPower 2 brick smelter combining Iron, Redstone, and Nikolite into Red Alloy & Blue Alloy.',
  },
  rp2_blulectric_solar: {
    kind: 'rp2_blulectric_solar',
    name: 'RedPower 2 Blulectric Solar Panel',
    modSuite: 'RedPower 2',
    generationKw: 48,
    consumeKw: 0,
    batteryCapacity: 6000,
    cycleSeconds: 2,
    buyPrice: 99999,
    placeCostCoins: 0,
    description: 'Nikolite-doped photovoltaic panel delivering clean Blutricity power during daylight.',
  },
  rc_coke_oven: {
    kind: 'rc_coke_oven',
    name: 'Railcraft Coke Oven',
    modSuite: 'Railcraft',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 1000,
    cycleSeconds: 6,
    buyPrice: 99999,
    placeCostCoins: 0,
    description: 'Bakes Coal into dense Coal Coke (double burn value) for Railcraft Blast Furnaces & Boilers.',
  },
  rc_blast_furnace: {
    kind: 'rc_blast_furnace',
    name: 'Railcraft Steel Blast Furnace',
    modSuite: 'Railcraft',
    generationKw: 0,
    consumeKw: 24,
    batteryCapacity: 4000,
    cycleSeconds: 6,
    buyPrice: 99999,
    placeCostCoins: 0,
    description: 'Refines Iron Ingots with Coal Coke into Industrial Steel Plates for FTB Ultimate machines.',
  },
  rc_steam_boiler: {
    kind: 'rc_steam_boiler',
    name: 'Railcraft 36HP Steam Boiler',
    modSuite: 'Railcraft',
    generationKw: 185,
    consumeKw: 0,
    batteryCapacity: 24000,
    cycleSeconds: 4,
    buyPrice: 99999,
    placeCostCoins: 0,
    description: 'High-pressure Coal Coke & Wood-fired steam boiler outputting massive continuous industrial power.',
  },
  fz_crystallizer: {
    kind: 'fz_crystallizer',
    name: 'Factorization Ore Crystallizer',
    modSuite: 'Factorization',
    generationKw: 0,
    consumeKw: 44,
    batteryCapacity: 8000,
    cycleSeconds: 6,
    buyPrice: 99999,
    placeCostCoins: 0,
    description: 'Factorization 3× ore processing vat that crystallizes crushed ores and refines Dark Iron Ingots.',
  },
  fz_barrel: {
    kind: 'fz_barrel',
    name: 'Factorization Deep Storage Barrel',
    modSuite: 'Factorization',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 5,
    buyPrice: 99999,
    placeCostCoins: 0,
    description: 'Iconic FTB Ultimate bulk oak barrel designed for storing massive stacks of cobble, ores, and ingots.',
  },
  mfr_harvester: {
    kind: 'mfr_harvester',
    name: 'MFR Automated Harvester',
    modSuite: 'MineFactory Reloaded',
    generationKw: 0,
    consumeKw: 36,
    batteryCapacity: 8000,
    cycleSeconds: 5,
    buyPrice: 99999,
    placeCostCoins: 0,
    description: 'MineFactory Reloaded farm harvester generating steady Oak Logs, Wheat, Rubber Resin, and food.',
  },
  mfr_mob_grinder: {
    kind: 'mfr_mob_grinder',
    name: 'MFR Mob Grinder',
    modSuite: 'MineFactory Reloaded',
    generationKw: 0,
    consumeKw: 52,
    batteryCapacity: 10000,
    cycleSeconds: 6,
    buyPrice: 99999,
    placeCostCoins: 0,
    description: 'Automated MFR mob farm harvesting Bones, Gunpowder, Ender Pearls, and Monster Essence.',
  },
  mfr_laser_drill: {
    kind: 'mfr_laser_drill',
    name: 'MFR Bedrock Laser Drill',
    modSuite: 'MineFactory Reloaded',
    generationKw: 0,
    consumeKw: 320,
    batteryCapacity: 60000,
    cycleSeconds: 8,
    buyPrice: 99999,
    placeCostCoins: 0,
    description: 'Fires a vertical bedrock beam pulling Iron, Gold, Nikolite, Diamonds, Uranium & Draconium from the void.',
  },
  soul_cage: {
    kind: 'soul_cage',
    name: 'Soul Shards Tier 5 Soul Cage',
    modSuite: 'Soul Shards',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 2000,
    cycleSeconds: 6,
    buyPrice: 99999,
    placeCostCoins: 0,
    description: 'Classic FTB Ultimate Soul Cage spawning endless mob drops (Blaze Rods, Ender Pearls, Bones, Essence).',
  },
  compact_hv_solar: {
    kind: 'compact_hv_solar',
    name: 'Compact Solars HV Solar Array',
    modSuite: 'Compact Solars',
    generationKw: 512,
    consumeKw: 0,
    batteryCapacity: 80000,
    cycleSeconds: 2,
    buyPrice: 99999,
    placeCostCoins: 0,
    description: 'Compresses 512 IC2 Solar Panels into a single block outputting 512 EU/t (HV) of clean power.',
  },
  compact_ultimate_solar: {
    kind: 'compact_ultimate_solar',
    name: 'Ultimate Hybrid Solar Panel',
    modSuite: 'Compact Solars',
    generationKw: 1024,
    consumeKw: 0,
    batteryCapacity: 200000,
    cycleSeconds: 2,
    buyPrice: 99999,
    placeCostCoins: 0,
    description: 'Legendary FTB Ultimate Iridium-infused solar generating 1,024 EU/t day and night.',
  },
  ender_storage_chest: {
    kind: 'ender_storage_chest',
    name: 'EnderStorage Linked Ender Chest',
    modSuite: 'EnderStorage',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 5,
    buyPrice: 99999,
    placeCostCoins: 0,
    description: 'Color-coded dimensional chest linking straight into your cross-world AE/Ender logistics buffer.',
  },
};

export const FTB_ULTIMATE_EXTRA_ITEMS: Record<string, ExpansionItemMeta> = {
  nikolite_dust: {
    id: 'nikolite_dust',
    name: 'Nikolite Dust',
    shortName: 'Nikolite',
    category: 'resource',
    modSuite: 'RedPower 2',
    color: '#06b6d4',
    accentColor: '#67e8f9',
    sellPrice: 14,
    buyPrice: 0,
    description: 'Electric-blue mineral from RedPower 2 used for Blulectric Solars and alloy circuits.',
  },
  red_alloy_ingot: {
    id: 'red_alloy_ingot',
    name: 'Red Alloy Ingot',
    shortName: 'Red Alloy',
    category: 'resource',
    modSuite: 'RedPower 2',
    color: '#dc2626',
    accentColor: '#f87171',
    sellPrice: 24,
    buyPrice: 0,
    description: 'Conductive RedPower 2 ingot forged in the Alloy Furnace from Iron & Redstone.',
  },
  coal_coke: {
    id: 'coal_coke',
    name: 'Railcraft Coal Coke',
    shortName: 'Coal Coke',
    category: 'resource',
    modSuite: 'Railcraft',
    color: '#334155',
    accentColor: '#94a3b8',
    sellPrice: 16,
    buyPrice: 0,
    description: 'High-calorific Railcraft fuel baked in a Coke Oven for Steel Blast Furnaces & Boilers.',
  },
  dark_iron_ingot: {
    id: 'dark_iron_ingot',
    name: 'Factorization Dark Iron Ingot',
    shortName: 'Dark Iron',
    category: 'resource',
    modSuite: 'Factorization',
    color: '#312e81',
    accentColor: '#818cf8',
    sellPrice: 36,
    buyPrice: 0,
    description: 'Deep-violet crystalline iron forged for Factorization Crystallizers and Wrath machines.',
  },
  soul_shard_gem: {
    id: 'soul_shard_gem',
    name: 'Tier 5 Soul Shard',
    shortName: 'Soul Shard',
    category: 'resource',
    modSuite: 'Soul Shards',
    color: '#7c3aed',
    accentColor: '#e879f9',
    sellPrice: 85,
    buyPrice: 0,
    description: 'Charged with 1,024 mob souls to power a Soul Cage endlessly.',
  },
  gravi_chestplate: {
    id: 'gravi_chestplate',
    name: 'GraviSuite GraviChestPlate',
    shortName: 'GraviPlate',
    category: 'tool',
    modSuite: 'GraviSuite',
    color: '#0891b2',
    accentColor: '#67e8f9',
    sellPrice: 1250,
    buyPrice: 0,
    description: 'Iconic FTB Ultimate QuantumSuit upgrade with creative flight, 10M EU shield & Helper compatibility.',
  },
  adv_diamond_drill: {
    id: 'adv_diamond_drill',
    name: 'GraviSuite Advanced Diamond Drill',
    shortName: 'Adv. Drill',
    category: 'tool',
    modSuite: 'GraviSuite',
    color: '#0284c7',
    accentColor: '#38bdf8',
    sellPrice: 680,
    buyPrice: 0,
    description: 'High-speed IC2/GraviSuite electric drill (equippable on your Personal Helper for 2.6× gather speed).',
  },
  mystcraft_linking_book: {
    id: 'mystcraft_linking_book',
    name: 'Mystcraft Linking Book',
    shortName: 'Link Book',
    category: 'tool',
    modSuite: 'Mystcraft',
    color: '#7e22ce',
    accentColor: '#f59e0b',
    sellPrice: 160,
    buyPrice: 0,
    description: 'Bound dimensional tome enabling instant cross-dimension travel between Overworld, Nether, End & Chaos Island.',
  },
  // Starter Tools (Buyable in Starter Town Shop & Craftable)
  wooden_pickaxe: {
    id: 'wooden_pickaxe',
    name: 'Wooden Pickaxe',
    shortName: 'Wood Pick',
    category: 'tool',
    modSuite: 'Minecraft',
    color: '#a16207',
    accentColor: '#d97706',
    sellPrice: 6,
    buyPrice: 20,
    description: 'Basic timber pickaxe. Can also be equipped in your Personal Helper Tool slot.',
  },
  stone_pickaxe: {
    id: 'stone_pickaxe',
    name: 'Stone Pickaxe',
    shortName: 'Stone Pick',
    category: 'tool',
    modSuite: 'Minecraft',
    color: '#78716c',
    accentColor: '#a8a29e',
    sellPrice: 14,
    buyPrice: 45,
    description: 'Reliable cobblestone pickaxe for mining iron, copper, and tin. Helper-equippable (+35% speed).',
  },
  iron_pickaxe: {
    id: 'iron_pickaxe',
    name: 'Iron Pickaxe',
    shortName: 'Iron Pick',
    category: 'tool',
    modSuite: 'Minecraft',
    color: '#cbd5e1',
    accentColor: '#f8fafc',
    sellPrice: 45,
    buyPrice: 140,
    description: 'Forged iron pickaxe capable of mining Diamonds, Gold & Nikolite. Helper-equippable (+65% speed).',
  },
  diamond_pickaxe: {
    id: 'diamond_pickaxe',
    name: 'Diamond Pickaxe',
    shortName: 'Dia. Pick',
    category: 'tool',
    modSuite: 'Minecraft',
    color: '#06b6d4',
    accentColor: '#67e8f9',
    sellPrice: 165,
    buyPrice: 0,
    description: 'Crystalline diamond pickaxe for Obsidian & Draconium. Helper-equippable (2.05× speed).',
  },
  wooden_axe: {
    id: 'wooden_axe',
    name: 'Wooden Axe',
    shortName: 'Wood Axe',
    category: 'tool',
    modSuite: 'Minecraft',
    color: '#a16207',
    accentColor: '#ca8a04',
    sellPrice: 6,
    buyPrice: 20,
    description: 'Starter timber axe for felling oak trees.',
  },
  stone_axe: {
    id: 'stone_axe',
    name: 'Stone Axe',
    shortName: 'Stone Axe',
    category: 'tool',
    modSuite: 'Minecraft',
    color: '#78716c',
    accentColor: '#a8a29e',
    sellPrice: 14,
    buyPrice: 45,
    description: 'Sturdy stone hatchet for clearing timber rapidly.',
  },
  wooden_shovel: {
    id: 'wooden_shovel',
    name: 'Wooden Shovel',
    shortName: 'Wood Shovel',
    category: 'tool',
    modSuite: 'Minecraft',
    color: '#a16207',
    accentColor: '#ca8a04',
    sellPrice: 5,
    buyPrice: 18,
    description: 'Basic wooden spade for digging sand, dirt, and clay.',
  },
  stone_shovel: {
    id: 'stone_shovel',
    name: 'Stone Shovel',
    shortName: 'Stone Shovel',
    category: 'tool',
    modSuite: 'Minecraft',
    color: '#78716c',
    accentColor: '#a8a29e',
    sellPrice: 12,
    buyPrice: 35,
    description: 'Stone excavation spade for clay, gravel, and sand.',
  },
  iron_shovel: {
    id: 'iron_shovel',
    name: 'Iron Shovel',
    shortName: 'Iron Shovel',
    category: 'tool',
    modSuite: 'Minecraft',
    color: '#cbd5e1',
    accentColor: '#f8fafc',
    sellPrice: 38,
    buyPrice: 110,
    description: 'Iron excavation spade. Great Helper Tool upgrade for clay & sand tasks.',
  },
  // Placeable Machine Items
  fusion_injector_basic: {
    id: 'fusion_injector_basic',
    name: 'Basic Fusion Crafting Injector',
    shortName: 'Basic Injector',
    category: 'machine',
    placeableKind: 'fusion_injector_basic',
    modSuite: 'Draconic Evolution',
    color: '#475569',
    accentColor: '#38bdf8',
    sellPrice: 110,
    buyPrice: 0,
    description: 'Place around a Draconic Fusion Core to fire real 3D energy beams during Basic rituals.',
  },
  fusion_injector_wyvern: {
    id: 'fusion_injector_wyvern',
    name: 'Wyvern Fusion Crafting Injector',
    shortName: 'Wyvern Injector',
    category: 'machine',
    placeableKind: 'fusion_injector_wyvern',
    modSuite: 'Draconic Evolution',
    color: '#7c3aed',
    accentColor: '#c084fc',
    sellPrice: 280,
    buyPrice: 0,
    description: 'Place around a Draconic Fusion Core to unlock Wyvern-tier rituals.',
  },
  fusion_injector_draconic: {
    id: 'fusion_injector_draconic',
    name: 'Draconic Fusion Crafting Injector',
    shortName: 'Draconic Inj.',
    category: 'machine',
    placeableKind: 'fusion_injector_draconic',
    modSuite: 'Draconic Evolution',
    color: '#ea580c',
    accentColor: '#fb923c',
    sellPrice: 540,
    buyPrice: 0,
    description: 'Place around a Draconic Fusion Core to unlock Awakened Draconic rituals.',
  },
  fusion_injector_chaotic: {
    id: 'fusion_injector_chaotic',
    name: 'Chaotic Fusion Crafting Injector',
    shortName: 'Chaotic Inj.',
    category: 'machine',
    placeableKind: 'fusion_injector_chaotic',
    modSuite: 'Draconic Evolution',
    color: '#991b1b',
    accentColor: '#f43f5e',
    sellPrice: 980,
    buyPrice: 0,
    description: 'Place around a Draconic Fusion Core to channel Chaotic-tier fusion rituals.',
  },
  rp2_alloy_furnace: {
    id: 'rp2_alloy_furnace',
    name: 'RedPower 2 Alloy Furnace',
    shortName: 'RP2 Furnace',
    category: 'machine',
    placeableKind: 'rp2_alloy_furnace',
    modSuite: 'RedPower 2',
    color: '#b91c1c',
    accentColor: '#f97316',
    sellPrice: 75,
    buyPrice: 0,
    description: 'Smelts Red Alloy Ingots and brass alloys.',
  },
  rp2_blulectric_solar: {
    id: 'rp2_blulectric_solar',
    name: 'Blulectric Solar Panel',
    shortName: 'Blutric Solar',
    category: 'machine',
    placeableKind: 'rp2_blulectric_solar',
    modSuite: 'RedPower 2',
    color: '#0369a1',
    accentColor: '#38bdf8',
    sellPrice: 120,
    buyPrice: 0,
    description: 'Generates clean Blutricity power from Nikolite cells.',
  },
  rc_coke_oven: {
    id: 'rc_coke_oven',
    name: 'Railcraft Coke Oven',
    shortName: 'Coke Oven',
    category: 'machine',
    placeableKind: 'rc_coke_oven',
    modSuite: 'Railcraft',
    color: '#c2410c',
    accentColor: '#fdba74',
    sellPrice: 80,
    buyPrice: 0,
    description: 'Produces Coal Coke from Coal for steelmaking.',
  },
  rc_blast_furnace: {
    id: 'rc_blast_furnace',
    name: 'Railcraft Blast Furnace',
    shortName: 'RC Blast',
    category: 'machine',
    placeableKind: 'rc_blast_furnace',
    modSuite: 'Railcraft',
    color: '#9a3412',
    accentColor: '#fb923c',
    sellPrice: 145,
    buyPrice: 0,
    description: 'Smelts Iron + Coal Coke into Industrial Steel Plates.',
  },
  rc_steam_boiler: {
    id: 'rc_steam_boiler',
    name: 'Railcraft 36HP Steam Boiler',
    shortName: '36HP Boiler',
    category: 'machine',
    placeableKind: 'rc_steam_boiler',
    modSuite: 'Railcraft',
    color: '#475569',
    accentColor: '#f59e0b',
    sellPrice: 240,
    buyPrice: 0,
    description: 'Generates 185 RF/t from Coal Coke & timber fuel.',
  },
  fz_crystallizer: {
    id: 'fz_crystallizer',
    name: 'Factorization Crystallizer',
    shortName: 'Crystallizer',
    category: 'machine',
    placeableKind: 'fz_crystallizer',
    modSuite: 'Factorization',
    color: '#4338ca',
    accentColor: '#a5b4fc',
    sellPrice: 180,
    buyPrice: 0,
    description: 'Crystallizes crushed ores & forges Dark Iron Ingots.',
  },
  fz_barrel: {
    id: 'fz_barrel',
    name: 'Factorization Barrel',
    shortName: 'FZ Barrel',
    category: 'machine',
    placeableKind: 'fz_barrel',
    modSuite: 'Factorization',
    color: '#92400e',
    accentColor: '#d97706',
    sellPrice: 40,
    buyPrice: 0,
    description: 'Deep single-item bulk storage barrel.',
  },
  mfr_harvester: {
    id: 'mfr_harvester',
    name: 'MFR Automated Harvester',
    shortName: 'MFR Harvest',
    category: 'machine',
    placeableKind: 'mfr_harvester',
    modSuite: 'MineFactory Reloaded',
    color: '#15803d',
    accentColor: '#4ade80',
    sellPrice: 155,
    buyPrice: 0,
    description: 'Automatically harvests trees, crops, and rubber resin.',
  },
  mfr_mob_grinder: {
    id: 'mfr_mob_grinder',
    name: 'MFR Mob Grinder',
    shortName: 'MFR Grinder',
    category: 'machine',
    placeableKind: 'mfr_mob_grinder',
    modSuite: 'MineFactory Reloaded',
    color: '#991b1b',
    accentColor: '#f87171',
    sellPrice: 190,
    buyPrice: 0,
    description: 'Automates monster drops & essence collection.',
  },
  mfr_laser_drill: {
    id: 'mfr_laser_drill',
    name: 'MFR Bedrock Laser Drill',
    shortName: 'Laser Drill',
    category: 'machine',
    placeableKind: 'mfr_laser_drill',
    modSuite: 'MineFactory Reloaded',
    color: '#0e7490',
    accentColor: '#22d3ee',
    sellPrice: 520,
    buyPrice: 0,
    description: 'Extracts rare ores & Draconium directly from bedrock using high power.',
  },
  soul_cage: {
    id: 'soul_cage',
    name: 'Tier 5 Soul Cage',
    shortName: 'Soul Cage',
    category: 'machine',
    placeableKind: 'soul_cage',
    modSuite: 'Soul Shards',
    color: '#581c87',
    accentColor: '#d946ef',
    sellPrice: 310,
    buyPrice: 0,
    description: 'Classic FTB Ultimate high-speed mob spawner cage.',
  },
  compact_hv_solar: {
    id: 'compact_hv_solar',
    name: 'HV Solar Array (512 EU/t)',
    shortName: 'HV Solar',
    category: 'machine',
    placeableKind: 'compact_hv_solar',
    modSuite: 'Compact Solars',
    color: '#1d4ed8',
    accentColor: '#93c5fd',
    sellPrice: 460,
    buyPrice: 0,
    description: 'Compact Solars high-voltage 512 EU/t array.',
  },
  compact_ultimate_solar: {
    id: 'compact_ultimate_solar',
    name: 'Ultimate Hybrid Solar (1024 EU/t)',
    shortName: 'Ult. Solar',
    category: 'machine',
    placeableKind: 'compact_ultimate_solar',
    modSuite: 'Compact Solars',
    color: '#6d28d9',
    accentColor: '#e9d5ff',
    sellPrice: 1200,
    buyPrice: 0,
    description: 'Endgame FTB Ultimate solar generating 1,024 EU/t nonstop.',
  },
  ender_storage_chest: {
    id: 'ender_storage_chest',
    name: 'EnderStorage Linked Chest',
    shortName: 'Ender Chest',
    category: 'machine',
    placeableKind: 'ender_storage_chest',
    modSuite: 'EnderStorage',
    color: '#0f766e',
    accentColor: '#2dd4bf',
    sellPrice: 210,
    buyPrice: 0,
    description: 'Cross-dimensional logistics chest linked to your storage network.',
  },
};

export const FTB_ULTIMATE_EXTRA_CRAFT_RECIPES: ExpansionCraftRecipe[] = [
  // Starter Tools
  {
    id: 'craft_wood_pickaxe',
    name: 'Wooden Pickaxe',
    modSuite: 'Minecraft',
    outputId: 'wooden_pickaxe',
    outputQty: 1,
    inputs: [{ itemId: 'wood_planks', qty: 3 }, { itemId: 'stick', qty: 2 }],
    description: 'Classic wooden pickaxe for stone & coal.',
  },
  {
    id: 'craft_stone_pickaxe',
    name: 'Stone Pickaxe',
    modSuite: 'Minecraft',
    outputId: 'stone_pickaxe',
    outputQty: 1,
    inputs: [{ itemId: 'cobblestone', qty: 3 }, { itemId: 'stick', qty: 2 }],
    description: 'Cobblestone pickaxe for iron, copper, and tin.',
  },
  {
    id: 'craft_iron_pickaxe',
    name: 'Iron Pickaxe',
    modSuite: 'Minecraft',
    outputId: 'iron_pickaxe',
    outputQty: 1,
    inputs: [{ itemId: 'iron_ingot', qty: 3 }, { itemId: 'stick', qty: 2 }],
    description: 'Iron pickaxe for gold, redstone, nikolite, and diamonds.',
  },
  {
    id: 'craft_diamond_pickaxe',
    name: 'Diamond Pickaxe',
    modSuite: 'Minecraft',
    outputId: 'diamond_pickaxe',
    outputQty: 1,
    inputs: [{ itemId: 'diamond', qty: 3 }, { itemId: 'stick', qty: 2 }],
    description: 'Diamond pickaxe for obsidian and Draconium veins.',
  },
  {
    id: 'craft_stone_axe',
    name: 'Stone Axe',
    modSuite: 'Minecraft',
    outputId: 'stone_axe',
    outputQty: 1,
    inputs: [{ itemId: 'cobblestone', qty: 3 }, { itemId: 'stick', qty: 2 }],
    description: 'Stone hatchet for rapid forest clearing.',
  },
  {
    id: 'craft_iron_shovel',
    name: 'Iron Shovel',
    modSuite: 'Minecraft',
    outputId: 'iron_shovel',
    outputQty: 1,
    inputs: [{ itemId: 'iron_ingot', qty: 1 }, { itemId: 'stick', qty: 2 }],
    description: 'Iron spade for clay, gravel, and sand.',
  },
  // Draconic Evolution Physical Fusion Crafting Injectors
  {
    id: 'craft_fusion_injector_basic',
    name: 'Basic Fusion Crafting Injector',
    modSuite: 'Draconic Evolution',
    outputId: 'fusion_injector_basic',
    outputQty: 2,
    inputs: [
      { itemId: 'diamond', qty: 2 },
      { itemId: 'iron_ingot', qty: 6 },
      { itemId: 'draconic_core', qty: 2 },
      { itemId: 'stone', qty: 4 },
    ],
    description: 'Craft 2 Basic Fusion Injectors to place around a Draconic Fusion Crafting Core.',
  },
  {
    id: 'craft_fusion_injector_wyvern',
    name: 'Wyvern Fusion Crafting Injector',
    modSuite: 'Draconic Evolution',
    outputId: 'fusion_injector_wyvern',
    outputQty: 2,
    inputs: [
      { itemId: 'fusion_injector_basic', qty: 2 },
      { itemId: 'wyvern_core', qty: 2 },
      { itemId: 'draconium_ingot', qty: 6 },
    ],
    description: 'Upgrade Basic Injectors to Wyvern tier for high-energy rituals.',
  },
  {
    id: 'craft_fusion_injector_draconic',
    name: 'Draconic Fusion Crafting Injector',
    modSuite: 'Draconic Evolution',
    outputId: 'fusion_injector_draconic',
    outputQty: 2,
    inputs: [
      { itemId: 'fusion_injector_wyvern', qty: 2 },
      { itemId: 'awakened_core', qty: 2 },
      { itemId: 'awakened_draconium', qty: 4 },
    ],
    description: 'Upgrade Wyvern Injectors to Awakened Draconic tier.',
  },
  {
    id: 'craft_fusion_injector_chaotic',
    name: 'Chaotic Fusion Crafting Injector',
    modSuite: 'Draconic Evolution',
    outputId: 'fusion_injector_chaotic',
    outputQty: 2,
    inputs: [
      { itemId: 'fusion_injector_draconic', qty: 2 },
      { itemId: 'chaotic_core', qty: 1 },
      { itemId: 'chaos_shard', qty: 4 },
    ],
    description: 'Upgrade Draconic Injectors to Chaotic tier for Chaos Guardian endgame rituals.',
  },
  // RedPower 2, Railcraft, Factorization, MFR, Soul Shards, Compact Solars, GraviSuite, EnderStorage, Mystcraft
  {
    id: 'craft_red_alloy_ingot',
    name: 'Red Alloy Ingot',
    modSuite: 'RedPower 2',
    outputId: 'red_alloy_ingot',
    outputQty: 2,
    inputs: [{ itemId: 'iron_ingot', qty: 1 }, { itemId: 'redstone_dust', qty: 4 }],
    description: 'Conductive RedPower 2 alloy ingot.',
  },
  {
    id: 'craft_rp2_alloy_furnace',
    name: 'RedPower 2 Alloy Furnace',
    modSuite: 'RedPower 2',
    outputId: 'rp2_alloy_furnace',
    outputQty: 1,
    inputs: [{ itemId: 'brick', qty: 8 }, { itemId: 'furnace', qty: 1 }],
    description: 'Brick alloy smelter from RedPower 2.',
  },
  {
    id: 'craft_rp2_blulectric_solar',
    name: 'Blulectric Solar Panel',
    modSuite: 'RedPower 2',
    outputId: 'rp2_blulectric_solar',
    outputQty: 1,
    inputs: [
      { itemId: 'nikolite_dust', qty: 6 },
      { itemId: 'glass', qty: 3 },
      { itemId: 'red_alloy_ingot', qty: 2 },
    ],
    description: 'Clean Nikolite solar generator.',
  },
  {
    id: 'craft_rc_coke_oven',
    name: 'Railcraft Coke Oven',
    modSuite: 'Railcraft',
    outputId: 'rc_coke_oven',
    outputQty: 1,
    inputs: [{ itemId: 'brick', qty: 8 }, { itemId: 'sand', qty: 8 }, { itemId: 'clay_ball', qty: 4 }],
    description: 'Converts Coal into dense Coal Coke.',
  },
  {
    id: 'craft_coal_coke',
    name: 'Coal Coke',
    modSuite: 'Railcraft',
    outputId: 'coal_coke',
    outputQty: 2,
    inputs: [{ itemId: 'coal', qty: 4 }],
    description: 'Refined high-temperature Railcraft fuel.',
  },
  {
    id: 'craft_rc_blast_furnace',
    name: 'Railcraft Steel Blast Furnace',
    modSuite: 'Railcraft',
    outputId: 'rc_blast_furnace',
    outputQty: 1,
    inputs: [{ itemId: 'brick', qty: 8 }, { itemId: 'netherrack', qty: 4 }, { itemId: 'coal_coke', qty: 4 }],
    description: 'Smelts Iron + Coal Coke into Industrial Steel Plates.',
  },
  {
    id: 'craft_rc_steam_boiler',
    name: 'Railcraft 36HP Steam Boiler',
    modSuite: 'Railcraft',
    outputId: 'rc_steam_boiler',
    outputQty: 1,
    inputs: [{ itemId: 'steel_plate', qty: 8 }, { itemId: 'coal_coke', qty: 6 }, { itemId: 'water_bucket', qty: 1 }],
    description: 'High-pressure 185 RF/t steam boiler.',
  },
  {
    id: 'craft_dark_iron_ingot',
    name: 'Factorization Dark Iron',
    modSuite: 'Factorization',
    outputId: 'dark_iron_ingot',
    outputQty: 2,
    inputs: [{ itemId: 'iron_ingot', qty: 4 }, { itemId: 'obsidian', qty: 2 }],
    description: 'Crystalline dark iron forged for Factorization tech.',
  },
  {
    id: 'craft_fz_crystallizer',
    name: 'Factorization Crystallizer',
    modSuite: 'Factorization',
    outputId: 'fz_crystallizer',
    outputQty: 1,
    inputs: [{ itemId: 'dark_iron_ingot', qty: 4 }, { itemId: 'glass', qty: 4 }, { itemId: 'machine_frame', qty: 1 }],
    description: '3× ore crystallization refinery.',
  },
  {
    id: 'craft_fz_barrel',
    name: 'Factorization Storage Barrel',
    modSuite: 'Factorization',
    outputId: 'fz_barrel',
    outputQty: 2,
    inputs: [{ itemId: 'wood_log', qty: 6 }, { itemId: 'wood_planks', qty: 4 }],
    description: 'Iconic bulk oak storage barrel.',
  },
  {
    id: 'craft_mfr_harvester',
    name: 'MFR Automated Harvester',
    modSuite: 'MineFactory Reloaded',
    outputId: 'mfr_harvester',
    outputQty: 1,
    inputs: [
      { itemId: 'machine_frame', qty: 1 },
      { itemId: 'rubber_bar', qty: 4 },
      { itemId: 'iron_axe', qty: 1 },
      { itemId: 'electronic_circuit', qty: 1 },
    ],
    description: 'Automated MFR crop & forestry harvester.',
  },
  {
    id: 'craft_mfr_mob_grinder',
    name: 'MFR Mob Grinder',
    modSuite: 'MineFactory Reloaded',
    outputId: 'mfr_mob_grinder',
    outputQty: 1,
    inputs: [
      { itemId: 'machine_frame', qty: 1 },
      { itemId: 'rubber_bar', qty: 4 },
      { itemId: 'iron_sword', qty: 2 },
      { itemId: 'red_alloy_ingot', qty: 2 },
    ],
    description: 'Automated mob drop harvester.',
  },
  {
    id: 'craft_mfr_laser_drill',
    name: 'MFR Bedrock Laser Drill',
    modSuite: 'MineFactory Reloaded',
    outputId: 'mfr_laser_drill',
    outputQty: 1,
    inputs: [
      { itemId: 'machine_frame', qty: 2 },
      { itemId: 'advanced_circuit', qty: 2 },
      { itemId: 'glowstone_dust', qty: 6 },
      { itemId: 'diamond', qty: 4 },
    ],
    description: 'Void-beam bedrock ore drill.',
  },
  {
    id: 'craft_soul_shard_gem',
    name: 'Tier 5 Soul Shard',
    modSuite: 'Soul Shards',
    outputId: 'soul_shard_gem',
    outputQty: 1,
    inputs: [{ itemId: 'diamond', qty: 2 }, { itemId: 'soul_core', qty: 2 }, { itemId: 'obsidian', qty: 4 }],
    description: 'Soul-infused crystal for Soul Cages.',
  },
  {
    id: 'craft_soul_cage',
    name: 'Tier 5 Soul Cage',
    modSuite: 'Soul Shards',
    outputId: 'soul_cage',
    outputQty: 1,
    inputs: [{ itemId: 'soul_shard_gem', qty: 1 }, { itemId: 'iron_ingot', qty: 8 }, { itemId: 'dark_iron_ingot', qty: 2 }],
    description: 'Endless mob-drop Soul Cage.',
  },
  {
    id: 'craft_compact_hv_solar',
    name: 'HV Solar Array (512 EU/t)',
    modSuite: 'Compact Solars',
    outputId: 'compact_hv_solar',
    outputQty: 1,
    inputs: [
      { itemId: 'rp2_blulectric_solar', qty: 2 },
      { itemId: 'advanced_circuit', qty: 2 },
      { itemId: 'steel_plate', qty: 8 },
      { itemId: 'energetic_alloy', qty: 4 },
    ],
    description: 'High-voltage 512 EU/t solar array.',
  },
  {
    id: 'craft_compact_ultimate_solar',
    name: 'Ultimate Hybrid Solar Panel',
    modSuite: 'Compact Solars',
    outputId: 'compact_ultimate_solar',
    outputQty: 1,
    inputs: [
      { itemId: 'compact_hv_solar', qty: 2 },
      { itemId: 'iridium_plate', qty: 4 },
      { itemId: 'uu_matter', qty: 6 },
      { itemId: 'advanced_circuit', qty: 4 },
    ],
    description: 'Pinnacle 1,024 EU/t FTB Ultimate solar array.',
  },
  {
    id: 'craft_gravi_chestplate',
    name: 'GraviSuite GraviChestPlate',
    modSuite: 'GraviSuite',
    outputId: 'gravi_chestplate',
    outputQty: 1,
    inputs: [
      { itemId: 'quantum_chestplate', qty: 1 },
      { itemId: 'iridium_plate', qty: 4 },
      { itemId: 'advanced_circuit', qty: 4 },
      { itemId: 'flux_jetpack', qty: 1 },
    ],
    description: 'Creative-flight GraviChestPlate with 10M EU shield.',
  },
  {
    id: 'craft_adv_diamond_drill',
    name: 'GraviSuite Advanced Diamond Drill',
    modSuite: 'GraviSuite',
    outputId: 'adv_diamond_drill',
    outputQty: 1,
    inputs: [
      { itemId: 'diamond_pickaxe', qty: 1 },
      { itemId: 'advanced_circuit', qty: 2 },
      { itemId: 'steel_plate', qty: 4 },
      { itemId: 'red_alloy_ingot', qty: 4 },
    ],
    description: 'High-speed IC2/GraviSuite electric mining drill.',
  },
  {
    id: 'craft_ender_storage_chest',
    name: 'EnderStorage Linked Chest',
    modSuite: 'EnderStorage',
    outputId: 'ender_storage_chest',
    outputQty: 1,
    inputs: [
      { itemId: 'obsidian', qty: 4 },
      { itemId: 'ender_pearl', qty: 2 },
      { itemId: 'blaze_rod', qty: 2 },
      { itemId: 'chest', qty: 1 },
    ],
    description: 'Cross-dimensional linked storage chest.',
  },
  {
    id: 'craft_mystcraft_linking_book',
    name: 'Mystcraft Linking Book',
    modSuite: 'Mystcraft',
    outputId: 'mystcraft_linking_book',
    outputQty: 1,
    inputs: [{ itemId: 'leather', qty: 2 }, { itemId: 'ender_pearl', qty: 2 }, { itemId: 'gold_ingot', qty: 2 }],
    description: 'Instant cross-dimension teleportation book.',
  },
];

export const FTB_ULTIMATE_18_MODS: string[] = [
  'All Mods',
  'Minecraft',
  'IndustrialCraft 2',
  'GregTech',
  'Draconic Evolution',
  'Thermal Expansion',
  'Applied Energistics 2',
  'BuildCraft',
  'RedPower 2',
  'Railcraft',
  'Factorization',
  'MineFactory Reloaded',
  'Forestry',
  'Thaumcraft',
  'ComputerCraft',
  'Soul Shards',
  'Compact Solars',
  'GraviSuite',
  'EnderStorage',
  'Mystcraft',
];
