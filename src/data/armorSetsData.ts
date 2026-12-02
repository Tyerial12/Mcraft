import type {
  EquippedGearSlots,
  FtbFlightSourceKind,
  ResourceItemId,
} from '../types/game.ts';

export type ArmorPieceSlot = 'helmet' | 'chestplate' | 'leggings' | 'boots';

export type ArmorSetId =
  | 'leather'
  | 'iron'
  | 'gold'
  | 'diamond'
  | 'netherite'
  | 'bronze'
  | 'flux'
  | 'supremium'
  | 'mekasuit'
  | 'draconic';

export interface ArmorVisualPalette {
  piece: ArmorPieceSlot;
  setId: ArmorSetId;
  primary: string;
  highlight: string;
  shade: string;
  trim: string;
  glow?: string;
  techVisor?: boolean;
}

export interface ArmorSetBonusSpec {
  setId: ArmorSetId;
  setName: string;
  bonusTitle: string;
  bonusSummary: string;
  defenseBonus?: number;
  maxHealthBonus?: number;
  maxManaBonus?: number;
  flatMeleeDamage?: number;
  critChanceBonus?: number;
  moveSpeedMultiplier?: number;
  bonusHarvestPower?: number;
  xpMultiplierBonus?: number;
  bonusOreDropChance?: number;
  spellPowerBonus?: number;
  grantsFlightSource?: FtbFlightSourceKind;
}

interface ArmorSetDefinition {
  id: ArmorSetId;
  name: string;
  shortPrefix: string;
  origin: 'Minecraft' | 'FTB';
  modSuite: string;
  primaryColor: string;
  highlightColor: string;
  shadeColor: string;
  trimColor: string;
  glowColor?: string;
  techVisor?: boolean;
  /** Primary crafting material used in classic Minecraft 5/8/7/4 patterns */
  craftMaterial: ResourceItemId;
  /** Optional core accent item for FTB tech sets (placed in chest/center or upgrades) */
  coreMaterial?: ResourceItemId;
  /** Optional upgrade base set (e.g. Netherite upgrades Diamond pieces!) */
  upgradeFromSet?: ArmorSetId;
  basePrice: number;
  /** Per-piece stats [helmet, chestplate, leggings, boots] */
  armorPts: [number, number, number, number];
  defPct: [number, number, number, number];
  hp: [number, number, number, number];
  /** Per-piece max durability [helmet, chestplate, leggings, boots] for non-powered armors */
  durability?: [number, number, number, number];
  /** True for FTB armors that run on FE Power (Flux-Infused, MekaSuit, Awakened Draconic) — unbreakable & no durability bar */
  poweredByFe?: boolean;
  extraPerPiece?: {
    flatMeleeDamage?: number;
    maxManaBonus?: number;
    moveSpeedMultiplier?: number;
    bonusHarvestPower?: number;
    xpMultiplierBonus?: number;
    bonusOreDropChance?: number;
    chestFlightSource?: FtbFlightSourceKind;
  };
  fullSetBonus: Omit<ArmorSetBonusSpec, 'setId' | 'setName'>;
}

export const ARMOR_SET_DEFINITIONS: ArmorSetDefinition[] = [
  // ================= REGULAR MINECRAFT ARMORS =================
  {
    id: 'leather',
    name: 'Leather Armor',
    shortPrefix: 'Leather',
    origin: 'Minecraft',
    modSuite: 'Minecraft Armor',
    primaryColor: '#a16236',
    highlightColor: '#c8824e',
    shadeColor: '#6b3e1f',
    trimColor: '#78350f',
    craftMaterial: 'leather',
    basePrice: 45,
    armorPts: [1, 3, 2, 1],
    defPct: [0.03, 0.06, 0.04, 0.03],
    hp: [2, 5, 3, 2],
    durability: [55, 80, 75, 65],
    fullSetBonus: {
      bonusTitle: "Ranger's Stride",
      bonusSummary: '+8% Move Speed',
      moveSpeedMultiplier: 1.08,
    },
  },
  {
    id: 'iron',
    name: 'Iron Armor',
    shortPrefix: 'Iron',
    origin: 'Minecraft',
    modSuite: 'Minecraft Armor',
    primaryColor: '#cbd5e1',
    highlightColor: '#f8fafc',
    shadeColor: '#64748b',
    trimColor: '#475569',
    craftMaterial: 'iron_ingot',
    basePrice: 120,
    armorPts: [2, 6, 5, 2],
    defPct: [0.06, 0.12, 0.09, 0.05],
    hp: [5, 10, 8, 5],
    durability: [165, 240, 225, 195],
    fullSetBonus: {
      bonusTitle: 'Ironclad Bastion',
      bonusSummary: '+12 Max HP · +4% DEF',
      maxHealthBonus: 12,
      defenseBonus: 0.04,
    },
  },
  {
    id: 'gold',
    name: 'Golden Armor',
    shortPrefix: 'Gold',
    origin: 'Minecraft',
    modSuite: 'Minecraft Armor',
    primaryColor: '#facc15',
    highlightColor: '#fef08a',
    shadeColor: '#b45309',
    trimColor: '#ca8a04',
    glowColor: '#facc15',
    craftMaterial: 'gold_ingot',
    basePrice: 165,
    armorPts: [2, 5, 3, 1],
    defPct: [0.05, 0.09, 0.06, 0.04],
    hp: [3, 6, 5, 3],
    durability: [77, 112, 105, 91],
    extraPerPiece: {
      maxManaBonus: 8,
      xpMultiplierBonus: 0.04,
    },
    fullSetBonus: {
      bonusTitle: 'Gilded Aura',
      bonusSummary: '+15% Spell · +15% XP',
      spellPowerBonus: 0.15,
      xpMultiplierBonus: 0.15,
    },
  },
  {
    id: 'diamond',
    name: 'Diamond Armor',
    shortPrefix: 'Diamond',
    origin: 'Minecraft',
    modSuite: 'Minecraft Armor',
    primaryColor: '#22d3ee',
    highlightColor: '#a5f3fc',
    shadeColor: '#0e7490',
    trimColor: '#0891b2',
    glowColor: '#38bdf8',
    craftMaterial: 'diamond',
    basePrice: 380,
    armorPts: [3, 8, 6, 3],
    defPct: [0.09, 0.17, 0.13, 0.09],
    hp: [10, 20, 15, 10],
    durability: [363, 528, 495, 429],
    fullSetBonus: {
      bonusTitle: 'Diamond Fortress',
      bonusSummary: '+8% DEF · +20 Max HP',
      defenseBonus: 0.08,
      maxHealthBonus: 20,
    },
  },
  {
    id: 'netherite',
    name: 'Netherite Armor',
    shortPrefix: 'Netherite',
    origin: 'Minecraft',
    modSuite: 'Minecraft Nether',
    primaryColor: '#44403c',
    highlightColor: '#78716c',
    shadeColor: '#1c1917',
    trimColor: '#f97316',
    glowColor: '#ea580c',
    craftMaterial: 'brimstone_ingot',
    coreMaterial: 'obsidian',
    upgradeFromSet: 'diamond',
    basePrice: 680,
    armorPts: [3, 8, 6, 3],
    defPct: [0.11, 0.2, 0.15, 0.1],
    hp: [15, 30, 20, 15],
    durability: [407, 592, 555, 481],
    extraPerPiece: {
      flatMeleeDamage: 3,
    },
    fullSetBonus: {
      bonusTitle: 'Netherforged',
      bonusSummary: '+14 DMG · +25 Max HP',
      flatMeleeDamage: 14,
      maxHealthBonus: 25,
    },
  },

  // ================= FLAGSHIP FTB MODDED ARMORS =================
  {
    id: 'bronze',
    name: "Tinkers' Bronze Armor",
    shortPrefix: 'Bronze',
    origin: 'FTB',
    modSuite: "Tinkers' Construct",
    primaryColor: '#d97706',
    highlightColor: '#fbbf24',
    shadeColor: '#78350f',
    trimColor: '#92400e',
    craftMaterial: 'bronze_ingot',
    basePrice: 160,
    armorPts: [2, 6, 5, 3],
    defPct: [0.07, 0.13, 0.1, 0.06],
    hp: [7, 13, 10, 6],
    durability: [220, 310, 290, 250],
    extraPerPiece: {
      bonusOreDropChance: 0.03,
    },
    fullSetBonus: {
      bonusTitle: 'Smeltery Temper',
      bonusSummary: '+1 Mine · +10% Ore Luck',
      bonusHarvestPower: 1,
      bonusOreDropChance: 0.1,
    },
  },
  {
    id: 'flux',
    name: 'Thermal Flux-Infused Armor',
    shortPrefix: 'Flux',
    origin: 'FTB',
    modSuite: 'Redstone Arsenal',
    primaryColor: '#dc2626',
    highlightColor: '#f87171',
    shadeColor: '#7f1d1d',
    trimColor: '#facc15',
    glowColor: '#ef4444',
    techVisor: true,
    craftMaterial: 'energetic_alloy',
    coreMaterial: 'flux_core',
    basePrice: 440,
    armorPts: [3, 7, 5, 3],
    defPct: [0.09, 0.16, 0.11, 0.08],
    hp: [10, 18, 13, 9],
    poweredByFe: true,
    extraPerPiece: {
      maxManaBonus: 12,
      moveSpeedMultiplier: 1.04,
    },
    fullSetBonus: {
      bonusTitle: 'Flux Overdrive',
      bonusSummary: '+12% Speed · +20% Spell',
      moveSpeedMultiplier: 1.12,
      spellPowerBonus: 0.2,
    },
  },
  {
    id: 'supremium',
    name: 'Mystical Supremium Armor',
    shortPrefix: 'Supremium',
    origin: 'FTB',
    modSuite: 'Mystical Agriculture',
    primaryColor: '#b91c1c',
    highlightColor: '#ef4444',
    shadeColor: '#450a0a',
    trimColor: '#fbbf24',
    glowColor: '#f43f5e',
    techVisor: true,
    craftMaterial: 'supremium_essence',
    coreMaterial: 'diamond',
    basePrice: 780,
    armorPts: [3, 8, 6, 3],
    defPct: [0.11, 0.21, 0.15, 0.11],
    hp: [18, 34, 25, 18],
    durability: [600, 850, 800, 700],
    extraPerPiece: {
      bonusOreDropChance: 0.06,
      xpMultiplierBonus: 0.05,
    },
    fullSetBonus: {
      bonusTitle: 'Supremium Flight',
      bonusSummary: 'Creative Flight · +20% XP',
      xpMultiplierBonus: 0.2,
      bonusOreDropChance: 0.15,
      grantsFlightSource: 'angel_ring',
    },
  },
  {
    id: 'mekasuit',
    name: 'Mekanism MekaSuit',
    shortPrefix: 'MekaSuit',
    origin: 'FTB',
    modSuite: 'Mekanism',
    primaryColor: '#e2e8f0',
    highlightColor: '#ffffff',
    shadeColor: '#334155',
    trimColor: '#06b6d4',
    glowColor: '#22d3ee',
    techVisor: true,
    craftMaterial: 'steel_plate',
    coreMaterial: 'vibrant_alloy',
    basePrice: 1050,
    armorPts: [3, 8, 6, 3],
    defPct: [0.12, 0.24, 0.16, 0.12],
    hp: [24, 44, 30, 22],
    poweredByFe: true,
    extraPerPiece: {
      moveSpeedMultiplier: 1.06,
      bonusHarvestPower: 1,
    },
    fullSetBonus: {
      bonusTitle: 'MekaSuit Reactor',
      bonusSummary: 'Flight · +18% Spd · +2 Mine',
      moveSpeedMultiplier: 1.18,
      bonusHarvestPower: 2,
      grantsFlightSource: 'draconic_chestplate',
    },
  },
  {
    id: 'draconic',
    name: 'Awakened Draconic Armor',
    shortPrefix: 'Draconic',
    origin: 'FTB',
    modSuite: 'Draconic Evolution',
    primaryColor: '#f97316',
    highlightColor: '#fdba74',
    shadeColor: '#7c2d12',
    trimColor: '#a855f7',
    glowColor: '#f97316',
    techVisor: true,
    craftMaterial: 'manyullyn_ingot',
    coreMaterial: 'wyvern_core',
    basePrice: 1650,
    armorPts: [3, 8, 6, 3],
    defPct: [0.13, 0.28, 0.17, 0.12],
    hp: [30, 60, 40, 30],
    poweredByFe: true,
    extraPerPiece: {
      flatMeleeDamage: 10,
      moveSpeedMultiplier: 1.06,
      chestFlightSource: 'draconic_chestplate',
    },
    fullSetBonus: {
      bonusTitle: 'Chaos Shield',
      bonusSummary: 'Flight · +35 DMG · +20% Crit',
      flatMeleeDamage: 35,
      critChanceBonus: 0.2,
      maxHealthBonus: 50,
      grantsFlightSource: 'draconic_chestplate',
    },
  },
];

const PIECE_SLOTS: ArmorPieceSlot[] = ['helmet', 'chestplate', 'leggings', 'boots'];
const PIECE_NAMES: Record<ArmorPieceSlot, string> = {
  helmet: 'Helmet',
  chestplate: 'Chestplate',
  leggings: 'Leggings',
  boots: 'Boots',
};
const PIECE_SHORT: Record<ArmorPieceSlot, string> = {
  helmet: 'Helm',
  chestplate: 'Chest',
  leggings: 'Legs',
  boots: 'Boots',
};
const PIECE_PRICE_MULT: Record<ArmorPieceSlot, number> = {
  helmet: 0.8,
  chestplate: 1.35,
  leggings: 1.15,
  boots: 0.7,
};

function makeArmorItemId(setId: ArmorSetId, piece: ArmorPieceSlot): ResourceItemId {
  return `${setId}_${piece}` as ResourceItemId;
}

function buildMinecraftArmorPattern(
  set: ArmorSetDefinition,
  piece: ArmorPieceSlot
): (ResourceItemId | null)[] {
  const m = set.craftMaterial;
  const c = set.coreMaterial || m;

  // Upgrade recipe (e.g., Netherite upgrades Diamond piece with Brimstone + Obsidian)
  if (set.upgradeFromSet) {
    const basePiece = makeArmorItemId(set.upgradeFromSet, piece);
    return [
      null, m, null,
      c, basePiece, c,
      null, m, null,
    ];
  }

  if (piece === 'helmet') {
    return [
      m, c, m,
      m, null, m,
      null, null, null,
    ];
  }
  if (piece === 'chestplate') {
    return [
      m, null, m,
      m, c, m,
      m, m, m,
    ];
  }
  if (piece === 'leggings') {
    return [
      m, c, m,
      m, null, m,
      m, null, m,
    ];
  }
  // boots
  return [
    null, null, null,
    m, null, m,
    c, null, c,
  ];
}

export interface GeneratedArmorEquipSpec {
  itemId: ResourceItemId;
  setId: ArmorSetId;
  category: ArmorPieceSlot;
  shortBonus: string;
  defenseBonus: number;
  maxHealthBonus: number;
  hudArmorPoints: number;
  maxDurability?: number;
  poweredByFe?: boolean;
  repairMaterial?: ResourceItemId;
  flatMeleeDamage?: number;
  maxManaBonus?: number;
  moveSpeedMultiplier?: number;
  bonusHarvestPower?: number;
  xpMultiplierBonus?: number;
  bonusOreDropChance?: number;
  grantsFlightSource?: FtbFlightSourceKind;
}

export interface GeneratedArmorCatalogEntry {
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

export interface GeneratedArmorRecipe {
  id: string;
  name: string;
  category: 'armor';
  outputId: ResourceItemId;
  outputQty: number;
  shaped: boolean;
  pattern: (ResourceItemId | null)[];
  summary: string;
}

export const ARMOR_VISUAL_PALETTES: Partial<Record<ResourceItemId, ArmorVisualPalette>> = {};
export const ARMOR_EQUIPMENT_SPECS: Partial<Record<ResourceItemId, GeneratedArmorEquipSpec>> = {};
export const ARMOR_CATALOG_ITEMS: Partial<Record<ResourceItemId, GeneratedArmorCatalogEntry>> = {};
export const ARMOR_CRAFTING_RECIPES: GeneratedArmorRecipe[] = [];

const ARMOR_SET_BY_ID: Record<ArmorSetId, ArmorSetDefinition> = {} as Record<
  ArmorSetId,
  ArmorSetDefinition
>;

for (const set of ARMOR_SET_DEFINITIONS) {
  ARMOR_SET_BY_ID[set.id] = set;

  PIECE_SLOTS.forEach((piece, idx) => {
    const itemId = makeArmorItemId(set.id, piece);
    const pts = set.armorPts[idx];
    const def = set.defPct[idx];
    const hp = set.hp[idx];
    const maxDur = set.poweredByFe ? undefined : set.durability?.[idx];
    const extra = set.extraPerPiece || {};
    const flightSource =
      piece === 'chestplate' && extra.chestFlightSource ? extra.chestFlightSource : undefined;

    const bonusParts: string[] = [`+${Math.round(def * 100)}% DEF`, `+${hp} HP`];
    if (extra.flatMeleeDamage) bonusParts.push(`+${extra.flatMeleeDamage} DMG`);
    if (extra.moveSpeedMultiplier && extra.moveSpeedMultiplier > 1) {
      bonusParts.push(`+${Math.round((extra.moveSpeedMultiplier - 1) * 100)}% Spd`);
    }
    if (extra.maxManaBonus) bonusParts.push(`+${extra.maxManaBonus} MP`);
    if (flightSource) bonusParts.push('Flight');

    ARMOR_VISUAL_PALETTES[itemId] = {
      piece,
      setId: set.id,
      primary: set.primaryColor,
      highlight: set.highlightColor,
      shade: set.shadeColor,
      trim: set.trimColor,
      glow: set.glowColor,
      techVisor: set.techVisor,
    };

    ARMOR_EQUIPMENT_SPECS[itemId] = {
      itemId,
      setId: set.id,
      category: piece,
      shortBonus: bonusParts.slice(0, 3).join(' · '),
      defenseBonus: def,
      maxHealthBonus: hp,
      hudArmorPoints: pts,
      maxDurability: maxDur,
      poweredByFe: Boolean(set.poweredByFe),
      repairMaterial: set.poweredByFe ? undefined : set.craftMaterial,
      flatMeleeDamage: extra.flatMeleeDamage,
      maxManaBonus: extra.maxManaBonus,
      moveSpeedMultiplier: extra.moveSpeedMultiplier,
      bonusHarvestPower: piece === 'helmet' || piece === 'chestplate' ? extra.bonusHarvestPower : undefined,
      xpMultiplierBonus: extra.xpMultiplierBonus,
      bonusOreDropChance: extra.bonusOreDropChance,
      grantsFlightSource: flightSource,
    };

    // Keep existing draconic_chestplate entry in catalog.ts untouched if desired, or provide metadata for all 39 new pieces
    if (itemId !== 'draconic_chestplate') {
      const buyPrice = Math.round(set.basePrice * PIECE_PRICE_MULT[piece]);
      const sellPrice = Math.round(buyPrice * 0.42);
      ARMOR_CATALOG_ITEMS[itemId] = {
        id: itemId,
        name: `${set.shortPrefix} ${PIECE_NAMES[piece]}`,
        shortName: `${set.shortPrefix} ${PIECE_SHORT[piece]}`,
        category: 'resource',
        modSuite: set.modSuite,
        color: set.primaryColor,
        accentColor: set.trimColor,
        sellPrice,
        buyPrice,
        description: `${set.origin === 'FTB' ? 'FTB Modded' : 'Minecraft'} ${PIECE_NAMES[piece]} (${pts} Armor · ${bonusParts.join(', ')}). Full ${set.name} Bonus: ${set.fullSetBonus.bonusTitle} (${set.fullSetBonus.bonusSummary}).`,
      };
    }

    // Add classic 3x3 crafting recipe for all 40 pieces (including draconic_chestplate so the full set is craftable in the 3x3 grid!)
    ARMOR_CRAFTING_RECIPES.push({
      id: `armor_${itemId}`,
      name: `${set.shortPrefix} ${PIECE_NAMES[piece]}`,
      category: 'armor',
      outputId: itemId,
      outputQty: 1,
      shaped: true,
      pattern: buildMinecraftArmorPattern(set, piece),
      summary: `${set.modSuite} · ${pts} Armor (${bonusParts.join(', ')}). Full Set: ${set.fullSetBonus.bonusTitle} (${set.fullSetBonus.bonusSummary}).`,
    });
  });
}

export function getArmorVisualPalette(
  itemId: ResourceItemId | null | undefined
): ArmorVisualPalette | null {
  if (!itemId) return null;
  return ARMOR_VISUAL_PALETTES[itemId] || null;
}

export function isArmorItemId(itemId: ResourceItemId | null | undefined): boolean {
  return Boolean(getArmorVisualPalette(itemId));
}

export function getActiveArmorSetBonus(
  slots: EquippedGearSlots | null | undefined
): ArmorSetBonusSpec | null {
  if (!slots) return null;
  const helm = getArmorVisualPalette(slots.helmet);
  const chest = getArmorVisualPalette(slots.chestplate || slots.armor);
  const legs = getArmorVisualPalette(slots.leggings);
  const boots = getArmorVisualPalette(slots.boots);
  if (!helm || !chest || !legs || !boots) return null;
  if (helm.setId !== chest.setId || helm.setId !== legs.setId || helm.setId !== boots.setId) {
    return null;
  }
  const def = ARMOR_SET_BY_ID[helm.setId];
  if (!def) return null;
  return {
    setId: def.id,
    setName: def.name,
    ...def.fullSetBonus,
  };
}
