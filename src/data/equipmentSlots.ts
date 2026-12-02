import type {
  CharacterProfile,
  EquipmentSlotKey,
  EquippedGearSlots,
  FtbFlightSourceKind,
  ResourceItemId,
} from '../types/game.ts';
import {
  ARMOR_EQUIPMENT_SPECS,
  getActiveArmorSetBonus,
  type ArmorSetBonusSpec,
} from './armorSetsData.ts';
import { WEAPON_EQUIPMENT_SPECS } from './weaponsData.ts';

export type EquipmentSlotCategory =
  | 'helmet'
  | 'chestplate'
  | 'leggings'
  | 'boots'
  | 'weapon'
  | 'offhand'
  | 'ring'
  | 'back';

export interface EquipmentItemSpec {
  itemId: ResourceItemId;
  category: EquipmentSlotCategory;
  shortBonus: string;
  flatMeleeDamage?: number;
  defenseBonus?: number;
  maxHealthBonus?: number;
  maxManaBonus?: number;
  manaRegenBonus?: number;
  critChanceBonus?: number;
  moveSpeedMultiplier?: number;
  bonusHarvestPower?: number;
  xpMultiplierBonus?: number;
  bonusOreDropChance?: number;
  spellPowerBonus?: number;
  hudArmorPoints?: number;
  maxDurability?: number;
  poweredByFe?: boolean;
  repairMaterial?: ResourceItemId;
  grantsFlightSource?: FtbFlightSourceKind;
  enables3x3Bore?: boolean;
}

export const EQUIPMENT_ITEM_SPECS: Partial<Record<ResourceItemId, EquipmentItemSpec>> = {
  // --- 40 Minecraft & FTB Armor Pieces (Helmet, Chestplate, Leggings, Boots) ---
  ...ARMOR_EQUIPMENT_SPECS,

  // --- Regular Minecraft & Flagship FTB Weapons ---
  ...WEAPON_EQUIPMENT_SPECS,

  // --- Special FTB Relic Weapons ---
  draconic_staff: {
    itemId: 'draconic_staff',
    category: 'weapon',
    shortBonus: '+75 DMG · 3×3 Bore',
    flatMeleeDamage: 75,
    bonusHarvestPower: 2,
    critChanceBonus: 0.12,
    poweredByFe: true,
    enables3x3Bore: true,
  },
  tinkers_cleaver: {
    itemId: 'tinkers_cleaver',
    category: 'weapon',
    shortBonus: '+42 DMG · +12% Crit',
    flatMeleeDamage: 42,
    critChanceBonus: 0.12,
    maxDurability: 520,
    repairMaterial: 'manyullyn_ingot',
  },
  tinkers_rapier: {
    itemId: 'tinkers_rapier',
    category: 'weapon',
    shortBonus: '+30 DMG · +12% Speed',
    flatMeleeDamage: 30,
    critChanceBonus: 0.1,
    moveSpeedMultiplier: 1.12,
    maxDurability: 380,
    repairMaterial: 'iron_ingot',
  },
  tinkers_hammer: {
    itemId: 'tinkers_hammer',
    category: 'weapon',
    shortBonus: '+18 DMG · +2 Mine · 3×3',
    flatMeleeDamage: 18,
    bonusHarvestPower: 2,
    enables3x3Bore: true,
    maxDurability: 450,
    repairMaterial: 'iron_ingot',
  },
  bow: {
    itemId: 'bow',
    category: 'weapon',
    shortBonus: '+16 DMG · +10% Crit',
    flatMeleeDamage: 16,
    critChanceBonus: 0.1,
    maxDurability: 384,
    repairMaterial: 'string',
  },
  repeating_crossbow: {
    itemId: 'repeating_crossbow',
    category: 'weapon',
    shortBonus: '+28 Ranged · +14% Crit',
    flatMeleeDamage: 28,
    critChanceBonus: 0.14,
    maxDurability: 520,
    repairMaterial: 'steel_plate',
  },
  runic_longbow: {
    itemId: 'runic_longbow',
    category: 'weapon',
    shortBonus: '+44 Ranged · +18% Crit',
    flatMeleeDamage: 44,
    critChanceBonus: 0.18,
    spellPowerBonus: 0.12,
    maxDurability: 680,
    repairMaterial: 'energetic_alloy',
  },
  flux_railgun: {
    itemId: 'flux_railgun',
    category: 'weapon',
    shortBonus: '+76 Ranged · +22% Crit',
    flatMeleeDamage: 76,
    critChanceBonus: 0.22,
    poweredByFe: true,
  },
  thaumic_wand: {
    itemId: 'thaumic_wand',
    category: 'weapon',
    shortBonus: '+48 DMG · +25% Spell',
    flatMeleeDamage: 48,
    spellPowerBonus: 0.25,
    maxManaBonus: 80,
    manaRegenBonus: 6,
    critChanceBonus: 0.12,
    maxDurability: 640,
    repairMaterial: 'thaumium_ingot',
  },
  draconic_bow: {
    itemId: 'draconic_bow',
    category: 'weapon',
    shortBonus: '+92 DMG · +20% Crit',
    flatMeleeDamage: 92,
    critChanceBonus: 0.2,
    poweredByFe: true,
  },
  awakened_draconic_pickaxe: {
    itemId: 'awakened_draconic_pickaxe',
    category: 'weapon',
    shortBonus: '+64 DMG · +4 Mine · 3×3 Bore',
    flatMeleeDamage: 64,
    bonusHarvestPower: 4,
    critChanceBonus: 0.14,
    moveSpeedMultiplier: 1.08,
    poweredByFe: true,
    enables3x3Bore: true,
  },
  awakened_draconic_sword: {
    itemId: 'awakened_draconic_sword',
    category: 'weapon',
    shortBonus: '+115 DMG · +26% Crit · +35 HP',
    flatMeleeDamage: 115,
    critChanceBonus: 0.26,
    maxHealthBonus: 35,
    moveSpeedMultiplier: 1.08,
    poweredByFe: true,
  },
  awakened_draconic_axe: {
    itemId: 'awakened_draconic_axe',
    category: 'weapon',
    shortBonus: '+104 DMG · +4 Mine · 3×3 Bore',
    flatMeleeDamage: 104,
    bonusHarvestPower: 4,
    critChanceBonus: 0.22,
    poweredByFe: true,
    enables3x3Bore: true,
  },
  quantum_helmet: {
    itemId: 'quantum_helmet',
    category: 'helmet',
    shortBonus: '+18% DEF · +35 HP · Night Vision',
    defenseBonus: 0.18,
    maxHealthBonus: 35,
    hudArmorPoints: 5,
    poweredByFe: true,
  },
  quantum_chestplate: {
    itemId: 'quantum_chestplate',
    category: 'chestplate',
    shortBonus: '+26% DEF · +60 HP · Quantum Flight',
    defenseBonus: 0.26,
    maxHealthBonus: 60,
    hudArmorPoints: 8,
    poweredByFe: true,
    grantsFlightSource: 'draconic_chestplate',
  },
  quantum_leggings: {
    itemId: 'quantum_leggings',
    category: 'leggings',
    shortBonus: '+20% DEF · +28% Sprint',
    defenseBonus: 0.2,
    maxHealthBonus: 40,
    moveSpeedMultiplier: 1.28,
    hudArmorPoints: 6,
    poweredByFe: true,
  },
  quantum_boots: {
    itemId: 'quantum_boots',
    category: 'boots',
    shortBonus: '+16% DEF · +15% Spd · Safe Fall',
    defenseBonus: 0.16,
    maxHealthBonus: 30,
    moveSpeedMultiplier: 1.15,
    hudArmorPoints: 4,
    poweredByFe: true,
  },

  // --- Offhand Shield Slot ---
  shield: {
    itemId: 'shield',
    category: 'offhand',
    shortBonus: 'Blocks 70% DMG · +14% DEF',
    defenseBonus: 0.14,
    maxHealthBonus: 15,
    hudArmorPoints: 3,
    maxDurability: 336,
    repairMaterial: 'wood_planks',
  },

  // --- Ring / Curios / Offhand Charm Slots (Ring 1 & Ring 2) ---
  angel_ring: {
    itemId: 'angel_ring',
    category: 'ring',
    shortBonus: 'Creative FTB Flight',
    grantsFlightSource: 'angel_ring',
  },
  creative_flight_matrix: {
    itemId: 'creative_flight_matrix',
    category: 'ring',
    shortBonus: 'Supersonic Flight · +15% Spd',
    moveSpeedMultiplier: 1.15,
    grantsFlightSource: 'creative_ring',
  },
  ring_of_iron_skin: {
    itemId: 'ring_of_iron_skin',
    category: 'ring',
    shortBonus: '+12% DEF · +20 HP',
    defenseBonus: 0.12,
    maxHealthBonus: 20,
    hudArmorPoints: 3,
  },
  ring_of_haste: {
    itemId: 'ring_of_haste',
    category: 'ring',
    shortBonus: '+18% Speed · +1 Mine',
    moveSpeedMultiplier: 1.18,
    bonusHarvestPower: 1,
  },
  ring_of_valor: {
    itemId: 'ring_of_valor',
    category: 'ring',
    shortBonus: '+18 DMG · +10% Crit',
    flatMeleeDamage: 18,
    critChanceBonus: 0.1,
  },
  klein_star: {
    itemId: 'klein_star',
    category: 'ring',
    shortBonus: '+60 Mana · +15% Spell',
    maxManaBonus: 60,
    manaRegenBonus: 4,
    spellPowerBonus: 0.15,
  },
  philosophers_stone: {
    itemId: 'philosophers_stone',
    category: 'ring',
    shortBonus: '+20% XP & Ore Luck',
    xpMultiplierBonus: 0.2,
    bonusOreDropChance: 0.18,
    bonusHarvestPower: 1,
  },

  // --- Back Slot ---
  flux_jetpack: {
    itemId: 'flux_jetpack',
    category: 'back',
    shortBonus: 'FE Vertical Flight',
    grantsFlightSource: 'flux_jetpack',
  },
  hang_glider: {
    itemId: 'hang_glider',
    category: 'back',
    shortBonus: 'Safe Void Glide',
  },
};

export function getEquipmentItemSpec(
  itemId: ResourceItemId | null | undefined
): EquipmentItemSpec | null {
  if (!itemId) return null;
  return EQUIPMENT_ITEM_SPECS[itemId] || null;
}

export function getItemEquipCategory(
  itemId: ResourceItemId | null | undefined
): EquipmentSlotCategory | null {
  return getEquipmentItemSpec(itemId)?.category ?? null;
}

export function getSlotCategory(
  slot: EquipmentSlotKey
): 'helmet' | 'chestplate' | 'leggings' | 'boots' | 'weapon' | 'offhand' | 'ring' {
  if (slot === 'ring1' || slot === 'ring2') return 'ring';
  return slot;
}

export function itemFitsSlot(
  itemId: ResourceItemId | null | undefined,
  slot: EquipmentSlotKey
): boolean {
  const cat = getItemEquipCategory(itemId);
  if (!cat || cat === 'back') return false;
  return cat === getSlotCategory(slot);
}

/**
 * Normalizes EquippedGearSlots, gracefully migrating any legacy `armor` or `ring1`/`ring2`
 * shield into the dedicated `offhand` slot (and legacy armor into `chestplate`).
 */
export function getEquippedSlots(
  character: Pick<CharacterProfile, 'equippedSlots'> | null | undefined
): EquippedGearSlots {
  const raw = character?.equippedSlots || {};
  const legacyArmor = raw.armor || null;
  let chestplate = raw.chestplate ?? null;
  let offhand = raw.offhand ?? null;
  let ring1 = raw.ring1 ?? null;
  let ring2 = raw.ring2 ?? null;
  if (legacyArmor) {
    if (legacyArmor === 'shield' && !offhand) {
      offhand = 'shield';
    } else if (!chestplate) {
      chestplate = legacyArmor;
    }
  }
  if (ring1 === 'shield' && !offhand) {
    offhand = 'shield';
    ring1 = null;
  }
  if (ring2 === 'shield' && !offhand) {
    offhand = 'shield';
    ring2 = null;
  }
  return {
    helmet: raw.helmet ?? null,
    chestplate,
    leggings: raw.leggings ?? null,
    boots: raw.boots ?? null,
    weapon: raw.weapon ?? null,
    offhand,
    ring1,
    ring2,
  };
}

export function getEquippedSlotItemIds(
  character: Pick<CharacterProfile, 'equippedSlots'> | null | undefined
): ResourceItemId[] {
  const slots = getEquippedSlots(character);
  const out: ResourceItemId[] = [];
  if (slots.helmet) out.push(slots.helmet);
  if (slots.chestplate) out.push(slots.chestplate);
  if (slots.leggings) out.push(slots.leggings);
  if (slots.boots) out.push(slots.boots);
  if (slots.weapon) out.push(slots.weapon);
  if (slots.offhand) out.push(slots.offhand);
  if (slots.ring1) out.push(slots.ring1);
  if (slots.ring2) out.push(slots.ring2);
  return out;
}

export function isItemEquippedInSlots(
  character: Pick<CharacterProfile, 'equippedSlots'> | null | undefined,
  itemId: ResourceItemId
): boolean {
  const slots = getEquippedSlots(character);
  return (
    slots.helmet === itemId ||
    slots.chestplate === itemId ||
    slots.leggings === itemId ||
    slots.boots === itemId ||
    slots.weapon === itemId ||
    slots.offhand === itemId ||
    slots.ring1 === itemId ||
    slots.ring2 === itemId
  );
}

export function hasEquippedOrCarriedItem(
  character: Pick<CharacterProfile, 'equippedSlots' | 'inventory'> | null | undefined,
  itemId: ResourceItemId
): boolean {
  if (!character) return false;
  return isItemEquippedInSlots(character, itemId) || (character.inventory[itemId] || 0) > 0;
}

export interface EquippedSlotsAggregateBonus {
  flatMeleeDamage: number;
  defenseBonus: number;
  maxHealthBonus: number;
  maxManaBonus: number;
  manaRegenBonus: number;
  critChanceBonus: number;
  moveSpeedMultiplier: number;
  bonusHarvestPower: number;
  xpMultiplierBonus: number;
  bonusOreDropChance: number;
  spellPowerBonus: number;
  hudArmorPoints: number;
  enables3x3Bore: boolean;
  activeSetBonus: ArmorSetBonusSpec | null;
  grantedFlightSource: FtbFlightSourceKind;
}

export function computeEquippedSlotsBonus(
  character: Pick<CharacterProfile, 'equippedSlots'> | null | undefined
): EquippedSlotsAggregateBonus {
  const slots = getEquippedSlots(character);
  const bonus: EquippedSlotsAggregateBonus = {
    flatMeleeDamage: 0,
    defenseBonus: 0,
    maxHealthBonus: 0,
    maxManaBonus: 0,
    manaRegenBonus: 0,
    critChanceBonus: 0,
    moveSpeedMultiplier: 1,
    bonusHarvestPower: 0,
    xpMultiplierBonus: 0,
    bonusOreDropChance: 0,
    spellPowerBonus: 0,
    hudArmorPoints: 0,
    enables3x3Bore: false,
    activeSetBonus: null,
    grantedFlightSource: 'none',
  };

  const setFlightPriority = (src?: FtbFlightSourceKind) => {
    if (!src || src === 'none') return;
    const rank: Record<FtbFlightSourceKind, number> = {
      none: 0,
      flux_jetpack: 1,
      angel_ring: 2,
      draconic_chestplate: 3,
      creative_ring: 4,
    };
    if (rank[src] > rank[bonus.grantedFlightSource]) {
      bonus.grantedFlightSource = src;
    }
  };

  for (const itemId of getEquippedSlotItemIds(character)) {
    const spec = getEquipmentItemSpec(itemId);
    if (!spec) continue;
    if (spec.flatMeleeDamage) bonus.flatMeleeDamage += spec.flatMeleeDamage;
    if (spec.defenseBonus) bonus.defenseBonus += spec.defenseBonus;
    if (spec.maxHealthBonus) bonus.maxHealthBonus += spec.maxHealthBonus;
    if (spec.maxManaBonus) bonus.maxManaBonus += spec.maxManaBonus;
    if (spec.manaRegenBonus) bonus.manaRegenBonus += spec.manaRegenBonus;
    if (spec.critChanceBonus) bonus.critChanceBonus += spec.critChanceBonus;
    if (spec.moveSpeedMultiplier) bonus.moveSpeedMultiplier *= spec.moveSpeedMultiplier;
    if (spec.bonusHarvestPower) bonus.bonusHarvestPower += spec.bonusHarvestPower;
    if (spec.xpMultiplierBonus) bonus.xpMultiplierBonus += spec.xpMultiplierBonus;
    if (spec.bonusOreDropChance) bonus.bonusOreDropChance += spec.bonusOreDropChance;
    if (spec.spellPowerBonus) bonus.spellPowerBonus += spec.spellPowerBonus;
    if (spec.hudArmorPoints) bonus.hudArmorPoints += spec.hudArmorPoints;
    if (spec.enables3x3Bore) bonus.enables3x3Bore = true;
    setFlightPriority(spec.grantsFlightSource);
  }

  const activeSet = getActiveArmorSetBonus(slots);
  if (activeSet) {
    bonus.activeSetBonus = activeSet;
    if (activeSet.flatMeleeDamage) bonus.flatMeleeDamage += activeSet.flatMeleeDamage;
    if (activeSet.defenseBonus) bonus.defenseBonus += activeSet.defenseBonus;
    if (activeSet.maxHealthBonus) bonus.maxHealthBonus += activeSet.maxHealthBonus;
    if (activeSet.maxManaBonus) bonus.maxManaBonus += activeSet.maxManaBonus;
    if (activeSet.critChanceBonus) bonus.critChanceBonus += activeSet.critChanceBonus;
    if (activeSet.moveSpeedMultiplier) bonus.moveSpeedMultiplier *= activeSet.moveSpeedMultiplier;
    if (activeSet.bonusHarvestPower) bonus.bonusHarvestPower += activeSet.bonusHarvestPower;
    if (activeSet.xpMultiplierBonus) bonus.xpMultiplierBonus += activeSet.xpMultiplierBonus;
    if (activeSet.bonusOreDropChance) bonus.bonusOreDropChance += activeSet.bonusOreDropChance;
    if (activeSet.spellPowerBonus) bonus.spellPowerBonus += activeSet.spellPowerBonus;
    setFlightPriority(activeSet.grantsFlightSource);
  }

  return bonus;
}

export function countEquippedGearItems(
  character: Pick<CharacterProfile, 'equippedSlots' | 'backEquipment'> | null | undefined
): number {
  if (!character) return 0;
  let count = getEquippedSlotItemIds(character).length;
  if (character.backEquipment && character.backEquipment !== 'none') count += 1;
  return count;
}

export interface GearDurabilityStatus {
  hasDurability: boolean;
  poweredByFe: boolean;
  current: number;
  max: number;
  percent: number;
  barColorHex: string;
  repairMaterial?: ResourceItemId;
}

export function getGearDurabilityStatus(
  character: Pick<CharacterProfile, 'gearDurability'> | null | undefined,
  itemId: ResourceItemId | null | undefined
): GearDurabilityStatus {
  const spec = getEquipmentItemSpec(itemId);
  if (!itemId || !spec) {
    return {
      hasDurability: false,
      poweredByFe: false,
      current: 0,
      max: 0,
      percent: 100,
      barColorHex: '#22c55e',
    };
  }
  if (spec.poweredByFe) {
    return {
      hasDurability: false,
      poweredByFe: true,
      current: 0,
      max: 0,
      percent: 100,
      barColorHex: '#38bdf8',
    };
  }
  const max = spec.maxDurability || 0;
  if (max <= 0) {
    return {
      hasDurability: false,
      poweredByFe: false,
      current: 0,
      max: 0,
      percent: 100,
      barColorHex: '#22c55e',
    };
  }
  const stored = character?.gearDurability?.[itemId];
  const current =
    typeof stored === 'number' && Number.isFinite(stored)
      ? Math.max(0, Math.min(max, Math.round(stored)))
      : max;
  const percent = Math.max(0, Math.min(100, Math.round((current / max) * 100)));
  const barColorHex =
    percent > 55 ? '#22c55e' : percent > 25 ? '#eab308' : '#ef4444';
  return {
    hasDurability: true,
    poweredByFe: false,
    current,
    max,
    percent,
    barColorHex,
    repairMaterial: spec.repairMaterial,
  };
}

