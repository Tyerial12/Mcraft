import type {
  CharacterProfile,
  DimensionId,
  DynamicWorldEventKind,
  ResourceItemId,
} from '../types/game.ts';
import { computeEquippedSlotsBonus } from '../data/equipmentSlots.ts';

export type WorldThreatTierIndex = 0 | 1 | 2 | 3 | 4 | 5;

export interface WorldThreatProfile {
  tier: WorldThreatTierIndex;
  label: string;
  shortLabel: string;
  accentColor: string;
  isGracePeriod: boolean;
  graceDaysRemaining: number;
  combinedScore: number;
  gearScore: number;
  minecraftDay: number;
  nextBloodMoonDay: number;
  // Combat scaling
  mobHpMult: number;
  mobDamageMult: number;
  mobSpeedMult: number;
  normalMobCap: number;
  bloodMoonMobCap: number;
  normalSpawnIntervalMs: number;
  bloodMoonSpawnIntervalMs: number;
  suppressHarshEarlyMobs: boolean;
  bloodMoonEliteChance: number;
  // Boss scaling
  bossHpMult: number;
  bossDamageMult: number;
  bossAoeCooldownMult: number;
  // Survival pressure
  hungerDrainMult: number;
  naturalRegenHungerThreshold: number;
  hazardDamageMult: number;
  starvationDamage: number;
  // Economy & reward scaling
  mobRewardMult: number;
  bossRewardMult: number;
  autoSellMarginMult: number;
  eventGuardianCount: number;
}

export const GRACE_PERIOD_DAYS = 2;
export const BLOOD_MOON_MIN_CYCLE = 6; // Night 7+ (cycleNumber 6 === Day/Night 7)
export const BLOOD_MOON_INTERVAL_NIGHTS = 7;

export const WORLD_EVENT_INITIAL_MIN_MS = 8 * 60 * 1000; // 8 minutes
export const WORLD_EVENT_INITIAL_MAX_MS = 10 * 60 * 1000; // 10 minutes
export const WORLD_EVENT_COOLDOWN_MIN_MS = 8 * 60 * 1000; // 8 minutes
export const WORLD_EVENT_COOLDOWN_MAX_MS = 12 * 60 * 1000; // 12 minutes

/**
 * Deterministic Blood Moon gate:
 * - Never triggers during the opening 6 nights (Days 1–6 protected).
 * - First Blood Moon arrives on Night 7 or Night 8 (seeded by worldSeed),
 *   then repeats every 7 nights thereafter.
 */
export function isBloodMoonNight(cycleNumber: number, worldSeed: number = 1001): boolean {
  if (!Number.isFinite(cycleNumber) || cycleNumber < BLOOD_MOON_MIN_CYCLE) {
    return false;
  }
  const seedOffset = Math.abs(Math.trunc(worldSeed)) % 2;
  return (cycleNumber - BLOOD_MOON_MIN_CYCLE + seedOffset) % BLOOD_MOON_INTERVAL_NIGHTS === 0;
}

/**
 * Returns the upcoming (or current) Minecraft Day number that has a Blood Moon night.
 */
export function getNextBloodMoonDay(minecraftDay: number, worldSeed: number = 1001): number {
  const startCycle = Math.max(BLOOD_MOON_MIN_CYCLE, Math.max(1, Math.floor(minecraftDay)) - 1);
  for (let c = startCycle; c < startCycle + BLOOD_MOON_INTERVAL_NIGHTS + 2; c++) {
    if (isBloodMoonNight(c, worldSeed)) {
      return c + 1;
    }
  }
  return startCycle + BLOOD_MOON_INTERVAL_NIGHTS + 1;
}

/**
 * Rolls an occasional 8–12 minute delay between automatic Overworld events.
 */
export function rollNextWorldEventDelayMs(isInitial: boolean = false): number {
  const minMs = isInitial ? WORLD_EVENT_INITIAL_MIN_MS : WORLD_EVENT_COOLDOWN_MIN_MS;
  const maxMs = isInitial ? WORLD_EVENT_INITIAL_MAX_MS : WORLD_EVENT_COOLDOWN_MAX_MS;
  return Math.round(minMs + Math.random() * (maxMs - minMs));
}

const RARITY_POINTS: Record<string, number> = {
  common: 0,
  uncommon: 8,
  rare: 18,
  epic: 30,
  mythic: 44,
};

const ARMOR_TIER_POINTS: Record<string, number> = {
  none: 0,
  leather: 10,
  iron: 22,
  titanium: 38,
};

const WEAPON_TIER_POINTS: Record<string, number> = {
  fists: 0,
  stone_club: 8,
  iron_blade: 18,
  aether_cleaver: 32,
};

const DIMENSION_MIN_TIER: Record<DimensionId, WorldThreatTierIndex> = {
  overworld: 0,
  nether: 2,
  twilight: 3,
  the_end: 4,
  chaos_island: 5,
};

interface TierPreset {
  tier: WorldThreatTierIndex;
  label: string;
  shortLabel: string;
  accentColor: string;
  mobHpMult: number;
  mobDamageMult: number;
  mobSpeedMult: number;
  normalMobCap: number;
  bloodMoonMobCap: number;
  normalSpawnIntervalMs: number;
  bloodMoonSpawnIntervalMs: number;
  bloodMoonEliteChance: number;
  bossHpMult: number;
  bossDamageMult: number;
  bossAoeCooldownMult: number;
  hungerDrainMult: number;
  naturalRegenHungerThreshold: number;
  hazardDamageMult: number;
  starvationDamage: number;
  mobRewardMult: number;
  bossRewardMult: number;
  autoSellMarginMult: number;
  eventGuardianCount: number;
}

const TIER_PRESETS: Record<WorldThreatTierIndex, TierPreset> = {
  0: {
    tier: 0,
    label: 'Safe Opening',
    shortLabel: 'Tier 0',
    accentColor: '#34d399',
    mobHpMult: 0.7,
    mobDamageMult: 0.65,
    mobSpeedMult: 0.88,
    normalMobCap: 3,
    bloodMoonMobCap: 0,
    normalSpawnIntervalMs: 5200,
    bloodMoonSpawnIntervalMs: 2600,
    bloodMoonEliteChance: 0,
    bossHpMult: 0.85,
    bossDamageMult: 0.8,
    bossAoeCooldownMult: 1.15,
    hungerDrainMult: 0.65,
    naturalRegenHungerThreshold: 75,
    hazardDamageMult: 0.6,
    starvationDamage: 2,
    mobRewardMult: 0.9,
    bossRewardMult: 1.0,
    autoSellMarginMult: 1.1,
    eventGuardianCount: 0,
  },
  1: {
    tier: 1,
    label: 'Frontier',
    shortLabel: 'Tier I',
    accentColor: '#38bdf8',
    mobHpMult: 1.0,
    mobDamageMult: 1.0,
    mobSpeedMult: 1.0,
    normalMobCap: 5,
    bloodMoonMobCap: 8,
    normalSpawnIntervalMs: 3900,
    bloodMoonSpawnIntervalMs: 2250,
    bloodMoonEliteChance: 0.15,
    bossHpMult: 1.0,
    bossDamageMult: 1.0,
    bossAoeCooldownMult: 1.0,
    hungerDrainMult: 1.0,
    naturalRegenHungerThreshold: 85,
    hazardDamageMult: 1.0,
    starvationDamage: 4,
    mobRewardMult: 1.0,
    bossRewardMult: 1.0,
    autoSellMarginMult: 1.08,
    eventGuardianCount: 0,
  },
  2: {
    tier: 2,
    label: 'Industrial',
    shortLabel: 'Tier II',
    accentColor: '#fbbf24',
    mobHpMult: 1.3,
    mobDamageMult: 1.2,
    mobSpeedMult: 1.08,
    normalMobCap: 6,
    bloodMoonMobCap: 9,
    normalSpawnIntervalMs: 3300,
    bloodMoonSpawnIntervalMs: 1950,
    bloodMoonEliteChance: 0.28,
    bossHpMult: 1.18,
    bossDamageMult: 1.12,
    bossAoeCooldownMult: 0.94,
    hungerDrainMult: 1.15,
    naturalRegenHungerThreshold: 85,
    hazardDamageMult: 1.1,
    starvationDamage: 5,
    mobRewardMult: 1.18,
    bossRewardMult: 1.15,
    autoSellMarginMult: 1.04,
    eventGuardianCount: 0,
  },
  3: {
    tier: 3,
    label: 'Arcane',
    shortLabel: 'Tier III',
    accentColor: '#c084fc',
    mobHpMult: 1.65,
    mobDamageMult: 1.45,
    mobSpeedMult: 1.15,
    normalMobCap: 7,
    bloodMoonMobCap: 10,
    normalSpawnIntervalMs: 2850,
    bloodMoonSpawnIntervalMs: 1750,
    bloodMoonEliteChance: 0.42,
    bossHpMult: 1.4,
    bossDamageMult: 1.28,
    bossAoeCooldownMult: 0.86,
    hungerDrainMult: 1.3,
    naturalRegenHungerThreshold: 85,
    hazardDamageMult: 1.25,
    starvationDamage: 6,
    mobRewardMult: 1.38,
    bossRewardMult: 1.35,
    autoSellMarginMult: 0.98,
    eventGuardianCount: 1,
  },
  4: {
    tier: 4,
    label: 'Cataclysm',
    shortLabel: 'Tier IV',
    accentColor: '#f97316',
    mobHpMult: 2.15,
    mobDamageMult: 1.75,
    mobSpeedMult: 1.22,
    normalMobCap: 8,
    bloodMoonMobCap: 12,
    normalSpawnIntervalMs: 2450,
    bloodMoonSpawnIntervalMs: 1550,
    bloodMoonEliteChance: 0.56,
    bossHpMult: 1.7,
    bossDamageMult: 1.45,
    bossAoeCooldownMult: 0.78,
    hungerDrainMult: 1.45,
    naturalRegenHungerThreshold: 85,
    hazardDamageMult: 1.4,
    starvationDamage: 8,
    mobRewardMult: 1.65,
    bossRewardMult: 1.6,
    autoSellMarginMult: 0.92,
    eventGuardianCount: 2,
  },
  5: {
    tier: 5,
    label: 'Draconic Apex',
    shortLabel: 'Tier V',
    accentColor: '#f43f5e',
    mobHpMult: 2.75,
    mobDamageMult: 2.1,
    mobSpeedMult: 1.28,
    normalMobCap: 9,
    bloodMoonMobCap: 14,
    normalSpawnIntervalMs: 2150,
    bloodMoonSpawnIntervalMs: 1350,
    bloodMoonEliteChance: 0.72,
    bossHpMult: 2.05,
    bossDamageMult: 1.65,
    bossAoeCooldownMult: 0.72,
    hungerDrainMult: 1.6,
    naturalRegenHungerThreshold: 85,
    hazardDamageMult: 1.55,
    starvationDamage: 10,
    mobRewardMult: 2.0,
    bossRewardMult: 1.95,
    autoSellMarginMult: 0.86,
    eventGuardianCount: 2,
  },
};

export function computePlayerGearScore(character: CharacterProfile | null | undefined): number {
  if (!character) return 0;
  const armorPts = ARMOR_TIER_POINTS[character.armorTier || 'none'] ?? 0;
  const weaponPts = WEAPON_TIER_POINTS[character.weaponTier || 'fists'] ?? 0;
  const rarityPts =
    ((RARITY_POINTS[character.weaponRarity || 'common'] ?? 0) +
      (RARITY_POINTS[character.armorRarity || 'common'] ?? 0)) *
    0.45;
  const modPts = (character.tinkersModifiers?.length ?? 0) * 3.5;
  const enchPts = (character.runicEnchants?.length ?? 0) * 4;
  const slotBonus = computeEquippedSlotsBonus(character);
  const slotPts =
    slotBonus.defenseBonus * 85 +
    slotBonus.flatMeleeDamage * 0.9 +
    slotBonus.maxHealthBonus * 0.25;

  return Math.max(0, Math.min(100, Math.round(armorPts * 0.55 + weaponPts * 0.45 + rarityPts + modPts + enchPts + slotPts)));
}

/**
 * Pure, deterministic World Threat Engine:
 * Combines Gear Score (40%), Player Level (35%), and Days Survived (25%),
 * strictly capping Overworld Days 1–2 at Tier 0 (Safe Opening).
 */
export function computeWorldThreatProfile(params: {
  character: CharacterProfile | null | undefined;
  minecraftDay: number;
  activeDimension: DimensionId;
  worldSeed: number;
}): WorldThreatProfile {
  const safeDay = Math.max(1, Math.floor(params.minecraftDay || 1));
  const level = Math.max(1, Math.floor(params.character?.level || 1));
  const gearScore = computePlayerGearScore(params.character);
  const levelScore = Math.min(100, Math.max(0, ((level - 1) / 24) * 100));
  const dayScore = Math.min(100, Math.max(0, ((safeDay - 1) / 22) * 100));
  const bossBonus = Math.min(15, (params.character?.defeatedBossIds?.length ?? 0) * 3.5);

  const combinedScore = Math.max(
    0,
    Math.min(100, Math.round(gearScore * 0.4 + levelScore * 0.35 + dayScore * 0.25 + bossBonus))
  );

  const isGracePeriod = safeDay <= GRACE_PERIOD_DAYS && params.activeDimension === 'overworld';
  const graceDaysRemaining = Math.max(0, GRACE_PERIOD_DAYS + 1 - safeDay);

  let tier: WorldThreatTierIndex = 1;
  if (isGracePeriod) {
    tier = 0;
  } else {
    if (combinedScore >= 80) tier = 5;
    else if (combinedScore >= 60) tier = 4;
    else if (combinedScore >= 40) tier = 3;
    else if (combinedScore >= 22) tier = 2;
    else tier = 1;

    const dimFloor = DIMENSION_MIN_TIER[params.activeDimension] ?? 0;
    if (dimFloor > tier) {
      tier = dimFloor;
    }
  }

  const preset = TIER_PRESETS[tier];
  return {
    ...preset,
    isGracePeriod,
    graceDaysRemaining,
    combinedScore,
    gearScore,
    minecraftDay: safeDay,
    nextBloodMoonDay: getNextBloodMoonDay(safeDay, params.worldSeed),
    suppressHarshEarlyMobs: isGracePeriod,
  };
}

export function getDefaultWorldThreatProfile(worldSeed: number = 1001): WorldThreatProfile {
  return computeWorldThreatProfile({
    character: null,
    minecraftDay: 1,
    activeDimension: 'overworld',
    worldSeed,
  });
}

export interface WorldEventRewardBundle {
  drops: Array<{ id: ResourceItemId; qty: number }>;
  coins: number;
  xp: number;
  summaryText: string;
}

/**
 * Scales Starfall Meteorite & FTB Supply Pod payouts cleanly to the active World Threat Tier
 * so Day 1–2 events don't sequence-break Tier 3 tech while late-game events feel genuinely exciting.
 */
export function rollTieredWorldEventRewards(
  kind: DynamicWorldEventKind,
  tier: WorldThreatTierIndex
): WorldEventRewardBundle {
  if (kind === 'meteorite') {
    if (tier <= 1) {
      return {
        drops: [
          { id: 'iron_ore', qty: 6 },
          { id: 'copper_ore', qty: 6 },
          { id: 'coal', qty: 8 },
          { id: 'mana_crystal', qty: 1 },
          { id: 'loot_bag_common', qty: 1 },
        ],
        coins: tier === 0 ? 140 : 200,
        xp: tier === 0 ? 70 : 100,
        summaryText: `+6 Iron Ore, +6 Copper Ore, +8 Coal, +1 Mana Crystal, Loot Bag & +${tier === 0 ? 140 : 200}c`,
      };
    }
    if (tier === 2) {
      return {
        drops: [
          { id: 'diamond', qty: 1 },
          { id: 'gold_ingot', qty: 4 },
          { id: 'aether_crystal', qty: 2 },
          { id: 'mana_crystal', qty: 2 },
          { id: 'loot_bag_rare', qty: 1 },
        ],
        coins: 340,
        xp: 150,
        summaryText: '+1 Diamond, +4 Gold, +2 Aether & Mana Crystals, Rare Loot Bag & +340c',
      };
    }
    if (tier === 3) {
      return {
        drops: [
          { id: 'diamond', qty: 2 },
          { id: 'aether_crystal', qty: 3 },
          { id: 'mana_crystal', qty: 3 },
          { id: 'gold_ingot', qty: 5 },
          { id: Math.random() < 0.4 ? 'loot_bag_epic' : 'loot_bag_rare', qty: 1 },
        ],
        coins: 520,
        xp: 220,
        summaryText: '+2 Diamonds, +3 Aether & Mana Crystals, +5 Gold, Rare/Epic Loot Bag & +520c',
      };
    }
    // Tier IV–V Endgame Meteorite
    const bonusDiamonds = tier === 5 ? 4 : 3;
    const coins = tier === 5 ? 920 : 720;
    const xp = tier === 5 ? 380 : 300;
    return {
      drops: [
        { id: 'diamond', qty: bonusDiamonds },
        { id: 'aether_crystal', qty: 5 },
        { id: 'soul_core', qty: tier === 5 ? 2 : 1 },
        { id: 'arcane_rune', qty: 2 },
        { id: 'loot_bag_epic', qty: 1 },
      ],
      coins,
      xp,
      summaryText: `+${bonusDiamonds} Diamonds, +5 Aether Crystals, Soul Core, +2 Arcane Runes, Epic Loot Bag & +${coins}c`,
    };
  }

  // FTB Orbital Supply Pod
  if (tier <= 1) {
    return {
      drops: [
        { id: 'iron_ingot', qty: 5 },
        { id: 'copper_ingot', qty: 5 },
        { id: 'cooked_ration', qty: 4 },
        { id: 'power_cable', qty: 6 },
      ],
      coins: tier === 0 ? 120 : 185,
      xp: tier === 0 ? 60 : 90,
      summaryText: `+5 Iron & Copper Ingots, +4 Rations, +6 Flux Conduits & +${tier === 0 ? 120 : 185}c`,
    };
  }
  if (tier === 2) {
    return {
      drops: [
        { id: 'steel_plate', qty: 4 },
        { id: 'energetic_alloy', qty: 2 },
        { id: 'cooked_ration', qty: 4 },
        { id: 'loot_bag_rare', qty: 1 },
      ],
      coins: 310,
      xp: 135,
      summaryText: '+4 Steel Plates, +2 Energetic Alloy, +4 Rations, Rare Loot Bag & +310c',
    };
  }
  if (tier === 3) {
    return {
      drops: [
        { id: 'energetic_alloy', qty: 4 },
        { id: 'steel_plate', qty: 4 },
        { id: 'certus_processor', qty: 2 },
        { id: 'cooked_ration', qty: 4 },
        { id: Math.random() < 0.5 ? 'aug_speed_flux' : 'aug_yield_sieve', qty: 1 },
      ],
      coins: 480,
      xp: 200,
      summaryText: '+4 Energetic Alloy, +4 Steel Plates, +2 Processors, Machine Augment & +480c',
    };
  }
  // Tier IV–V Endgame Supply Pod
  const coins = tier === 5 ? 860 : 660;
  const xp = tier === 5 ? 350 : 275;
  return {
    drops: [
      { id: 'vibrant_alloy', qty: tier === 5 ? 4 : 3 },
      { id: 'energetic_alloy', qty: 5 },
      { id: 'certus_processor', qty: 3 },
      { id: Math.random() < 0.5 ? 'aug_speed_flux' : 'aug_yield_sieve', qty: 1 },
      { id: 'loot_bag_epic', qty: 1 },
    ],
    coins,
    xp,
    summaryText: `+${tier === 5 ? 4 : 3} Vibrant Alloy, +5 Energetic Alloy, +3 Processors, Augment, Epic Bag & +${coins}c`,
  };
}
