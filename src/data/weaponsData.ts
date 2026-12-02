import type { ResourceItemId } from '../types/game.ts';

export type WeaponShapeKind = 'sword' | 'axe' | 'disassembler';

export interface WeaponVisualPalette {
  shape: WeaponShapeKind;
  blade: string;
  highlight: string;
  edge: string;
  guard: string;
  handle: string;
  glow?: string;
}

interface WeaponDefinition {
  id: ResourceItemId;
  name: string;
  shortName: string;
  origin: 'Minecraft' | 'FTB';
  modSuite: string;
  shape: WeaponShapeKind;
  bladeColor: string;
  highlightColor: string;
  edgeColor: string;
  guardColor: string;
  handleColor: string;
  glowColor?: string;
  buyPrice: number;
  flatMeleeDamage: number;
  maxDurability?: number;
  poweredByFe?: boolean;
  repairMaterial?: ResourceItemId;
  critChanceBonus?: number;
  moveSpeedMultiplier?: number;
  bonusHarvestPower?: number;
  maxHealthBonus?: number;
  spellPowerBonus?: number;
  xpMultiplierBonus?: number;
  enables3x3Bore?: boolean;
  pattern: (ResourceItemId | null)[];
  fitsIn2x2?: boolean;
}

export const WEAPON_DEFINITIONS: WeaponDefinition[] = [
  // ================= REGULAR MINECRAFT WEAPONS =================
  {
    id: 'wooden_sword',
    name: 'Wooden Sword',
    shortName: 'Wood Sword',
    origin: 'Minecraft',
    modSuite: 'Minecraft Weapons',
    shape: 'sword',
    bladeColor: '#a16236',
    highlightColor: '#c8824e',
    edgeColor: '#6b3e1f',
    guardColor: '#78350f',
    handleColor: '#5c3a21',
    buyPrice: 28,
    flatMeleeDamage: 8,
    maxDurability: 60,
    repairMaterial: 'wood_planks',
    pattern: [
      null, 'wood_planks', null,
      null, 'wood_planks', null,
      null, 'stick', null,
    ],
  },
  {
    id: 'stone_sword',
    name: 'Stone Sword',
    shortName: 'Stone Sword',
    origin: 'Minecraft',
    modSuite: 'Minecraft Weapons',
    shape: 'sword',
    bladeColor: '#94a3b8',
    highlightColor: '#cbd5e1',
    edgeColor: '#475569',
    guardColor: '#64748b',
    handleColor: '#78350f',
    buyPrice: 52,
    flatMeleeDamage: 13,
    maxDurability: 132,
    repairMaterial: 'cobblestone',
    pattern: [
      null, 'cobblestone', null,
      null, 'cobblestone', null,
      null, 'stick', null,
    ],
  },
  {
    id: 'iron_sword',
    name: 'Iron Sword',
    shortName: 'Iron Sword',
    origin: 'Minecraft',
    modSuite: 'Minecraft Weapons',
    shape: 'sword',
    bladeColor: '#e2e8f0',
    highlightColor: '#ffffff',
    edgeColor: '#94a3b8',
    guardColor: '#64748b',
    handleColor: '#78350f',
    buyPrice: 110,
    flatMeleeDamage: 20,
    maxDurability: 250,
    repairMaterial: 'iron_ingot',
    critChanceBonus: 0.05,
    pattern: [
      null, 'iron_ingot', null,
      null, 'iron_ingot', null,
      null, 'stick', null,
    ],
  },
  {
    id: 'gold_sword',
    name: 'Golden Sword',
    shortName: 'Gold Sword',
    origin: 'Minecraft',
    modSuite: 'Minecraft Weapons',
    shape: 'sword',
    bladeColor: '#facc15',
    highlightColor: '#fef08a',
    edgeColor: '#ca8a04',
    guardColor: '#a16207',
    handleColor: '#78350f',
    glowColor: '#facc15',
    buyPrice: 145,
    flatMeleeDamage: 16,
    maxDurability: 48,
    repairMaterial: 'gold_ingot',
    critChanceBonus: 0.14,
    spellPowerBonus: 0.12,
    pattern: [
      null, 'gold_ingot', null,
      null, 'gold_ingot', null,
      null, 'stick', null,
    ],
  },
  {
    id: 'diamond_sword',
    name: 'Diamond Sword',
    shortName: 'Diamond Sword',
    origin: 'Minecraft',
    modSuite: 'Minecraft Weapons',
    shape: 'sword',
    bladeColor: '#22d3ee',
    highlightColor: '#a5f3fc',
    edgeColor: '#0891b2',
    guardColor: '#0e7490',
    handleColor: '#78350f',
    glowColor: '#38bdf8',
    buyPrice: 340,
    flatMeleeDamage: 32,
    maxDurability: 1561,
    repairMaterial: 'diamond',
    critChanceBonus: 0.1,
    pattern: [
      null, 'diamond', null,
      null, 'diamond', null,
      null, 'stick', null,
    ],
  },
  {
    id: 'netherite_sword',
    name: 'Netherite Sword',
    shortName: 'Netherite Sword',
    origin: 'Minecraft',
    modSuite: 'Minecraft Nether',
    shape: 'sword',
    bladeColor: '#44403c',
    highlightColor: '#78716c',
    edgeColor: '#f97316',
    guardColor: '#292524',
    handleColor: '#1c1917',
    glowColor: '#ea580c',
    buyPrice: 640,
    flatMeleeDamage: 46,
    maxDurability: 2031,
    repairMaterial: 'brimstone_ingot',
    critChanceBonus: 0.14,
    maxHealthBonus: 15,
    pattern: [
      null, 'brimstone_ingot', null,
      'obsidian', 'diamond_sword', 'obsidian',
      null, 'brimstone_ingot', null,
    ],
  },
  {
    id: 'iron_axe',
    name: 'Iron Battleaxe',
    shortName: 'Iron Axe',
    origin: 'Minecraft',
    modSuite: 'Minecraft Weapons',
    shape: 'axe',
    bladeColor: '#cbd5e1',
    highlightColor: '#f8fafc',
    edgeColor: '#64748b',
    guardColor: '#475569',
    handleColor: '#78350f',
    buyPrice: 130,
    flatMeleeDamage: 24,
    maxDurability: 250,
    repairMaterial: 'iron_ingot',
    bonusHarvestPower: 1,
    pattern: [
      'iron_ingot', 'iron_ingot', null,
      'iron_ingot', 'stick', null,
      null, 'stick', null,
    ],
  },
  {
    id: 'diamond_axe',
    name: 'Diamond Battleaxe',
    shortName: 'Diamond Axe',
    origin: 'Minecraft',
    modSuite: 'Minecraft Weapons',
    shape: 'axe',
    bladeColor: '#22d3ee',
    highlightColor: '#a5f3fc',
    edgeColor: '#0e7490',
    guardColor: '#0891b2',
    handleColor: '#78350f',
    glowColor: '#38bdf8',
    buyPrice: 410,
    flatMeleeDamage: 38,
    maxDurability: 1561,
    repairMaterial: 'diamond',
    bonusHarvestPower: 2,
    pattern: [
      'diamond', 'diamond', null,
      'diamond', 'stick', null,
      null, 'stick', null,
    ],
  },

  // ================= FLAGSHIP FTB MODDED WEAPONS =================
  {
    id: 'bronze_sword',
    name: "Tinkers' Bronze Broadsword",
    shortName: 'Bronze Blade',
    origin: 'FTB',
    modSuite: "Tinkers' Construct",
    shape: 'sword',
    bladeColor: '#d97706',
    highlightColor: '#fbbf24',
    edgeColor: '#92400e',
    guardColor: '#78350f',
    handleColor: '#451a03',
    buyPrice: 175,
    flatMeleeDamage: 26,
    maxDurability: 340,
    repairMaterial: 'bronze_ingot',
    critChanceBonus: 0.08,
    pattern: [
      null, 'bronze_ingot', null,
      null, 'bronze_ingot', null,
      null, 'tool_rod', null,
    ],
  },
  {
    id: 'flux_sword',
    name: 'Thermal Flux-Infused Sword',
    shortName: 'Flux Sword',
    origin: 'FTB',
    modSuite: 'Redstone Arsenal',
    shape: 'sword',
    bladeColor: '#dc2626',
    highlightColor: '#fca5a5',
    edgeColor: '#facc15',
    guardColor: '#eab308',
    handleColor: '#1e293b',
    glowColor: '#ef4444',
    buyPrice: 460,
    flatMeleeDamage: 38,
    poweredByFe: true,
    critChanceBonus: 0.12,
    moveSpeedMultiplier: 1.1,
    pattern: [
      null, 'energetic_alloy', null,
      'flux_core', 'energetic_alloy', 'flux_core',
      null, 'tool_rod', null,
    ],
  },
  {
    id: 'supremium_sword',
    name: 'Mystical Supremium Sword',
    shortName: 'Supremium Blade',
    origin: 'FTB',
    modSuite: 'Mystical Agriculture',
    shape: 'sword',
    bladeColor: '#b91c1c',
    highlightColor: '#f87171',
    edgeColor: '#fbbf24',
    guardColor: '#f59e0b',
    handleColor: '#3b0764',
    glowColor: '#f43f5e',
    buyPrice: 790,
    flatMeleeDamage: 54,
    maxDurability: 2400,
    repairMaterial: 'supremium_essence',
    critChanceBonus: 0.16,
    xpMultiplierBonus: 0.15,
    pattern: [
      null, 'supremium_essence', null,
      'diamond', 'supremium_essence', 'diamond',
      null, 'tool_rod', null,
    ],
  },
  {
    id: 'atomic_disassembler',
    name: 'Mekanism Atomic Disassembler',
    shortName: 'Disassembler',
    origin: 'FTB',
    modSuite: 'Mekanism',
    shape: 'disassembler',
    bladeColor: '#22d3ee',
    highlightColor: '#ffffff',
    edgeColor: '#06b6d4',
    guardColor: '#e2e8f0',
    handleColor: '#1e293b',
    glowColor: '#22d3ee',
    buyPrice: 1120,
    flatMeleeDamage: 62,
    poweredByFe: true,
    bonusHarvestPower: 3,
    moveSpeedMultiplier: 1.12,
    enables3x3Bore: true,
    pattern: [
      'steel_plate', 'vibrant_alloy', 'uranium_ingot',
      null, 'flux_core', 'steel_plate',
      'tool_rod', null, null,
    ],
  },
  {
    id: 'wyvern_sword',
    name: 'Draconic Wyvern Sword',
    shortName: 'Wyvern Sword',
    origin: 'FTB',
    modSuite: 'Draconic Evolution',
    shape: 'sword',
    bladeColor: '#a855f7',
    highlightColor: '#f0abfc',
    edgeColor: '#38bdf8',
    guardColor: '#f97316',
    handleColor: '#1e1b4b',
    glowColor: '#a855f7',
    buyPrice: 1380,
    flatMeleeDamage: 66,
    poweredByFe: true,
    critChanceBonus: 0.18,
    maxHealthBonus: 20,
    pattern: [
      null, 'manyullyn_ingot', null,
      'wyvern_core', 'manyullyn_ingot', 'wyvern_core',
      null, 'tool_rod', null,
    ],
  },

  // ================= CUSTOM WORLD BOSS TIER RELIC WEAPONS =================
  {
    id: 'warden_sonic_cleaver',
    name: "Warden's Sonic Cleaver",
    shortName: 'Sonic Cleaver',
    origin: 'FTB',
    modSuite: 'World Boss Relics (Tier I)',
    shape: 'axe',
    bladeColor: '#0d9488',
    highlightColor: '#5eead4',
    edgeColor: '#22d3ee',
    guardColor: '#134e4a',
    handleColor: '#0f172a',
    glowColor: '#22d3ee',
    buyPrice: 920,
    flatMeleeDamage: 40,
    maxDurability: 1800,
    repairMaterial: 'diamond',
    critChanceBonus: 0.14,
    maxHealthBonus: 20,
    bonusHarvestPower: 2,
    pattern: [
      'diamond', 'boss_trophy_warden', 'diamond',
      'soul_core', 'diamond_axe', 'soul_core',
      null, 'tool_rod', null,
    ],
  },
  {
    id: 'cinder_inferno_blade',
    name: "Blaze King's Inferno Greatsword",
    shortName: 'Inferno Blade',
    origin: 'FTB',
    modSuite: 'World Boss Relics (Tier II)',
    shape: 'sword',
    bladeColor: '#ea580c',
    highlightColor: '#fdba74',
    edgeColor: '#facc15',
    guardColor: '#7f1d1d',
    handleColor: '#292524',
    glowColor: '#fb923c',
    buyPrice: 1180,
    flatMeleeDamage: 50,
    maxDurability: 2200,
    repairMaterial: 'brimstone_ingot',
    critChanceBonus: 0.15,
    spellPowerBonus: 0.15,
    maxHealthBonus: 25,
    pattern: [
      null, 'boss_trophy_colossus', null,
      'brimstone_ingot', 'netherite_sword', 'brimstone_ingot',
      null, 'blaze_rod', null,
    ],
  },
  {
    id: 'wither_soul_reaper',
    name: "Wither's Cataclysm Soulblade",
    shortName: 'Soul Reaper',
    origin: 'FTB',
    modSuite: 'World Boss Relics (Tier III)',
    shape: 'sword',
    bladeColor: '#312e81',
    highlightColor: '#c084fc',
    edgeColor: '#a855f7',
    guardColor: '#18181b',
    handleColor: '#09090b',
    glowColor: '#a855f7',
    buyPrice: 1480,
    flatMeleeDamage: 58,
    maxDurability: 2600,
    repairMaterial: 'nether_star',
    critChanceBonus: 0.17,
    maxHealthBonus: 30,
    xpMultiplierBonus: 0.15,
    pattern: [
      null, 'nether_star', null,
      'soul_core', 'netherite_sword', 'soul_core',
      null, 'tool_rod', null,
    ],
  },
  {
    id: 'lich_astral_scepter',
    name: "Twilight Lich's Astral Warblade",
    shortName: 'Astral Warblade',
    origin: 'FTB',
    modSuite: 'World Boss Relics (Tier IV)',
    shape: 'disassembler',
    bladeColor: '#7c3aed',
    highlightColor: '#67e8f9',
    edgeColor: '#22d3ee',
    guardColor: '#3b0764',
    handleColor: '#1e1b4b',
    glowColor: '#38bdf8',
    buyPrice: 1750,
    flatMeleeDamage: 65,
    poweredByFe: true,
    critChanceBonus: 0.18,
    spellPowerBonus: 0.24,
    moveSpeedMultiplier: 1.12,
    pattern: [
      'twilight_alloy', 'boss_trophy_lich', 'twilight_alloy',
      'soul_core', 'supremium_sword', 'soul_core',
      null, 'tool_rod', null,
    ],
  },
  {
    id: 'dragon_void_fang',
    name: "Ender Sovereign's Voidblade",
    shortName: 'Sovereign Blade',
    origin: 'FTB',
    modSuite: 'World Boss Relics (Tier V)',
    shape: 'sword',
    bladeColor: '#d946ef',
    highlightColor: '#f5d0fe',
    edgeColor: '#38bdf8',
    guardColor: '#18181b',
    handleColor: '#09090b',
    glowColor: '#e879f9',
    buyPrice: 2400,
    flatMeleeDamage: 80,
    poweredByFe: true,
    critChanceBonus: 0.22,
    maxHealthBonus: 40,
    bonusHarvestPower: 3,
    moveSpeedMultiplier: 1.15,
    enables3x3Bore: true,
    pattern: [
      null, 'ftb_infinity_star', null,
      'dark_matter', 'wyvern_sword', 'dark_matter',
      null, 'tool_rod', null,
    ],
  },
];

export interface GeneratedWeaponEquipSpec {
  itemId: ResourceItemId;
  category: 'weapon';
  shortBonus: string;
  flatMeleeDamage: number;
  maxDurability?: number;
  poweredByFe?: boolean;
  repairMaterial?: ResourceItemId;
  critChanceBonus?: number;
  moveSpeedMultiplier?: number;
  bonusHarvestPower?: number;
  maxHealthBonus?: number;
  spellPowerBonus?: number;
  xpMultiplierBonus?: number;
  enables3x3Bore?: boolean;
}

export interface GeneratedWeaponCatalogEntry {
  id: ResourceItemId;
  name: string;
  shortName: string;
  category: 'resource';
  modSuite: string;
  color: string;
  accentColor: string;
  sellPrice: number;
  buyPrice: number;
  description: string;
}

export interface GeneratedWeaponRecipe {
  id: string;
  name: string;
  category: 'weapons';
  outputId: ResourceItemId;
  outputQty: number;
  shaped: boolean;
  pattern: (ResourceItemId | null)[];
  fitsIn2x2?: boolean;
  summary: string;
}

export const WEAPON_VISUAL_PALETTES: Partial<Record<ResourceItemId, WeaponVisualPalette>> = {};
export const WEAPON_EQUIPMENT_SPECS: Partial<Record<ResourceItemId, GeneratedWeaponEquipSpec>> = {};
export const WEAPON_CATALOG_ITEMS: Partial<Record<ResourceItemId, GeneratedWeaponCatalogEntry>> = {};
export const WEAPON_CRAFTING_RECIPES: GeneratedWeaponRecipe[] = [];

for (const w of WEAPON_DEFINITIONS) {
  const parts: string[] = [`+${w.flatMeleeDamage} DMG`];
  if (w.critChanceBonus) parts.push(`+${Math.round(w.critChanceBonus * 100)}% Crit`);
  if (w.bonusHarvestPower) parts.push(`+${w.bonusHarvestPower} Mine`);
  if (w.enables3x3Bore) parts.push('3×3 Bore');
  if (w.moveSpeedMultiplier && w.moveSpeedMultiplier > 1) {
    parts.push(`+${Math.round((w.moveSpeedMultiplier - 1) * 100)}% Spd`);
  }
  if (w.maxHealthBonus) parts.push(`+${w.maxHealthBonus} HP`);
  if (w.spellPowerBonus) parts.push(`+${Math.round(w.spellPowerBonus * 100)}% Spell`);
  if (w.xpMultiplierBonus) parts.push(`+${Math.round(w.xpMultiplierBonus * 100)}% XP`);

  WEAPON_VISUAL_PALETTES[w.id] = {
    shape: w.shape,
    blade: w.bladeColor,
    highlight: w.highlightColor,
    edge: w.edgeColor,
    guard: w.guardColor,
    handle: w.handleColor,
    glow: w.glowColor,
  };

  WEAPON_EQUIPMENT_SPECS[w.id] = {
    itemId: w.id,
    category: 'weapon',
    shortBonus: parts.slice(0, 3).join(' · '),
    flatMeleeDamage: w.flatMeleeDamage,
    maxDurability: w.poweredByFe ? undefined : w.maxDurability,
    poweredByFe: Boolean(w.poweredByFe),
    repairMaterial: w.poweredByFe ? undefined : w.repairMaterial,
    critChanceBonus: w.critChanceBonus,
    moveSpeedMultiplier: w.moveSpeedMultiplier,
    bonusHarvestPower: w.bonusHarvestPower,
    maxHealthBonus: w.maxHealthBonus,
    spellPowerBonus: w.spellPowerBonus,
    xpMultiplierBonus: w.xpMultiplierBonus,
    enables3x3Bore: w.enables3x3Bore,
  };

  WEAPON_CATALOG_ITEMS[w.id] = {
    id: w.id,
    name: w.name,
    shortName: w.shortName,
    category: 'resource',
    modSuite: w.modSuite,
    color: w.bladeColor,
    accentColor: w.guardColor,
    sellPrice: Math.round(w.buyPrice * 0.42),
    buyPrice: w.buyPrice,
    description: `${w.origin === 'FTB' ? 'FTB Modded' : 'Minecraft'} weapon (${parts.join(', ')}). Equip in your Weapon Slot (I) to free backpack space.`,
  };

  WEAPON_CRAFTING_RECIPES.push({
    id: `weapon_${w.id}`,
    name: w.name,
    category: 'weapons',
    outputId: w.id,
    outputQty: 1,
    shaped: true,
    pattern: w.pattern,
    fitsIn2x2: w.fitsIn2x2,
    summary: `${w.modSuite} · ${parts.join(', ')}. Equip in your Weapon Slot (I).`,
  });
}

export function getWeaponVisualPalette(
  itemId: ResourceItemId | null | undefined
): WeaponVisualPalette | null {
  if (!itemId) return null;
  return WEAPON_VISUAL_PALETTES[itemId] || null;
}

export function isCustomWeaponItemId(itemId: ResourceItemId | null | undefined): boolean {
  return Boolean(getWeaponVisualPalette(itemId));
}
