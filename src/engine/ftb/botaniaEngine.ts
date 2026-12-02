import { BOTANIA_INFUSION_RECIPES, BOTANIA_MACHINE_KINDS } from '../../data/ftbRemakeData';
import type {
  BotaniaNetworkSummary,
  MachineKind,
  PlacedMachine,
  ResourceItemId,
  WorldVoxelDelta,
} from '../../types/game';
import { voxelKey } from '../terrain';

const BOTANIA_SET = new Set<MachineKind>(BOTANIA_MACHINE_KINDS);
const MAX_MANA_POOL = 100_000;
const MAX_SPREADER_MANA = 4_000;

function distSq(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}

export function evaluateBotaniaSummary(machines: PlacedMachine[]): BotaniaNetworkSummary {
  const pools = machines.filter((m) => m.kind === 'mana_pool' && m.enabled);
  const spreaders = machines.filter((m) => m.kind === 'mana_spreader' && m.enabled);
  const flora = machines.filter(
    (m) =>
      (m.kind === 'endoflame' ||
        m.kind === 'hydroangeas' ||
        m.kind === 'thermalily' ||
        m.kind === 'rosa_arcana') &&
      m.enabled
  );
  const fluxfields = machines.filter((m) => m.kind === 'mana_fluxfield' && m.enabled);

  let totalManaStored = 0;
  for (const p of pools) {
    totalManaStored += Math.max(0, Math.round(p.manaStored || 0));
  }

  let manaGenerationPerSec = 0;
  for (const f of flora) {
    if (f.kind === 'endoflame' && ((f.floraBurnSec || 0) > 0 || (f.coalBuffer || 0) > 0)) {
      manaGenerationPerSec += 180;
    } else if (f.kind === 'hydroangeas') {
      manaGenerationPerSec += 110;
    } else if (f.kind === 'thermalily' && ((f.floraBurnSec || 0) > 0 || (f.coalBuffer || 0) > 0)) {
      manaGenerationPerSec += 420;
    } else if (f.kind === 'rosa_arcana') {
      manaGenerationPerSec += 280;
    }
  }

  const activeBurstLinks: Array<{ fromId: string; toId: string }> = [];
  for (const s of spreaders) {
    const target =
      (s.manaTargetMachineId
        ? pools.find((p) => p.id === s.manaTargetMachineId) ||
          fluxfields.find((p) => p.id === s.manaTargetMachineId)
        : null) ||
      pools.find((p) => distSq(s, p) <= 144) ||
      fluxfields.find((p) => distSq(s, p) <= 144);
    if (target) {
      activeBurstLinks.push({ fromId: s.id, toId: target.id });
    }
  }

  let fluxfieldFePerTick = 0;
  for (const ff of fluxfields) {
    if ((ff.manaStored || 0) >= 80 || pools.some((p) => distSq(p, ff) <= 100 && (p.manaStored || 0) >= 160)) {
      fluxfieldFePerTick += 320;
    }
  }

  return {
    totalManaStored,
    maxManaCapacity: pools.length * MAX_MANA_POOL,
    manaGenerationPerSec,
    activeFloraCount: flora.length,
    fluxfieldFePerTick,
    activeBurstLinks,
  };
}

export function tickBotaniaOneSecond(
  machines: PlacedMachine[],
  storage: Partial<Record<ResourceItemId, number>>,
  voxelDeltas: Record<string, WorldVoxelDelta>,
  isRaining = false
): BotaniaNetworkSummary {
  const botaniaMachines = machines.filter((m) => BOTANIA_SET.has(m.kind));
  if (botaniaMachines.length === 0) {
    return {
      totalManaStored: 0,
      maxManaCapacity: 0,
      manaGenerationPerSec: 0,
      activeFloraCount: 0,
      fluxfieldFePerTick: 0,
      activeBurstLinks: [],
    };
  }

  const pools = botaniaMachines.filter((m) => m.kind === 'mana_pool' && m.enabled);
  const spreaders = botaniaMachines.filter((m) => m.kind === 'mana_spreader' && m.enabled);
  const fluxfields = botaniaMachines.filter((m) => m.kind === 'mana_fluxfield' && m.enabled);

  // 1. Pure Daisy adjacent transmutation (wood_log -> livingwood, stone -> livingrock)
  for (const m of botaniaMachines) {
    if (m.kind !== 'pure_daisy' || !m.enabled) continue;
    m.progress = Math.min(100, (m.progress || 0) + 18);
    if (m.progress >= 100) {
      if ((storage.wood_log || 0) >= 1) {
        storage.wood_log = (storage.wood_log || 1) - 1;
        if (storage.wood_log <= 0) delete storage.wood_log;
        m.outputBuffer.livingwood = (m.outputBuffer.livingwood || 0) + 1;
        m.progress = 0;
      } else if ((storage.stone || 0) >= 1) {
        storage.stone = (storage.stone || 1) - 1;
        if (storage.stone <= 0) delete storage.stone;
        m.outputBuffer.livingrock = (m.outputBuffer.livingrock || 0) + 1;
        m.progress = 0;
      }
    }
  }

  // 2. Generating Flora produce Mana into nearest Mana Spreader (or directly into nearby Mana Pool)
  for (const m of botaniaMachines) {
    if (!m.enabled) continue;
    let produced = 0;

    if (m.kind === 'endoflame') {
      if ((m.floraBurnSec || 0) <= 0) {
        if ((m.coalBuffer || 0) > 0) {
          m.coalBuffer -= 1;
          m.floraBurnSec = 25;
        } else if ((storage.coal || 0) > 0) {
          storage.coal = (storage.coal || 1) - 1;
          if (storage.coal <= 0) delete storage.coal;
          m.floraBurnSec = 25;
        } else if ((storage.firewood_bundle || 0) > 0) {
          storage.firewood_bundle = (storage.firewood_bundle || 1) - 1;
          if (storage.firewood_bundle <= 0) delete storage.firewood_bundle;
          m.floraBurnSec = 18;
        }
      }
      if ((m.floraBurnSec || 0) > 0) {
        m.floraBurnSec = Math.max(0, (m.floraBurnSec || 0) - 1);
        produced = 180;
      }
    } else if (m.kind === 'hydroangeas') {
      let waterBonus = isRaining ? 1.35 : 1.0;
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const d = voxelDeltas[voxelKey(m.x + dx, m.y, m.z + dz)];
        if (d && d.kind === 'water') {
          waterBonus = 1.5;
          break;
        }
      }
      produced = Math.round(110 * waterBonus);
    } else if (m.kind === 'thermalily') {
      if ((m.floraBurnSec || 0) <= 0) {
        if ((m.coalBuffer || 0) > 0) {
          m.coalBuffer -= 1;
          m.floraBurnSec = 30;
        } else if ((storage.blaze_rod || 0) > 0) {
          storage.blaze_rod = (storage.blaze_rod || 1) - 1;
          if (storage.blaze_rod <= 0) delete storage.blaze_rod;
          m.floraBurnSec = 35;
        }
      }
      if ((m.floraBurnSec || 0) > 0) {
        m.floraBurnSec = Math.max(0, (m.floraBurnSec || 0) - 1);
        produced = 420;
      }
    } else if (m.kind === 'rosa_arcana') {
      produced = 280;
    }

    if (produced > 0) {
      const nearSpreader = spreaders.find((s) => distSq(m, s) <= 64);
      if (nearSpreader) {
        nearSpreader.manaStored = Math.min(
          MAX_SPREADER_MANA,
          (nearSpreader.manaStored || 0) + produced
        );
      } else {
        const nearPool = pools.find((p) => distSq(m, p) <= 64);
        if (nearPool) {
          nearPool.manaStored = Math.min(MAX_MANA_POOL, (nearPool.manaStored || 0) + produced);
        }
      }
    }
  }

  // 3. Mana Spreaders fire Mana Bursts into bound (or nearest) Mana Pool or Mana Fluxfield
  for (const s of spreaders) {
    const buf = s.manaStored || 0;
    if (buf <= 0) continue;
    const target =
      (s.manaTargetMachineId
        ? pools.find((p) => p.id === s.manaTargetMachineId) ||
          fluxfields.find((p) => p.id === s.manaTargetMachineId)
        : null) ||
      pools.find((p) => distSq(s, p) <= 144) ||
      fluxfields.find((p) => distSq(s, p) <= 144);
    if (!target) continue;
    const targetMax = target.kind === 'mana_pool' ? MAX_MANA_POOL : 20_000;
    const room = Math.max(0, targetMax - (target.manaStored || 0));
    const burst = Math.min(buf, 800, room);
    if (burst > 0) {
      s.manaStored = buf - burst;
      target.manaStored = (target.manaStored || 0) + burst;
    }
  }

  // 4. Mana Fluxfield cross-mod bridge: pulls Mana from nearby Mana Pool and converts to FE
  for (const ff of fluxfields) {
    if ((ff.manaStored || 0) < 400) {
      const donor = pools.find((p) => distSq(p, ff) <= 100 && (p.manaStored || 0) >= 200);
      if (donor) {
        const pull = Math.min(donor.manaStored || 0, 600);
        donor.manaStored = (donor.manaStored || 0) - pull;
        ff.manaStored = (ff.manaStored || 0) + pull;
      }
    }
    if ((ff.manaStored || 0) >= 80) {
      const burn = Math.min(ff.manaStored || 0, 320);
      ff.manaStored = (ff.manaStored || 0) - burn;
    }
  }

  return evaluateBotaniaSummary(machines);
}

/**
 * Helper used by the interactive Botania console to infuse Manasteel, Mana Pearls,
 * Runes, or Terrasteel by drawing Mana from this machine or nearby Mana Pools.
 */
export function executeBotaniaInfusion(
  station: PlacedMachine,
  allMachines: PlacedMachine[],
  recipeId: string,
  playerInv: Partial<Record<ResourceItemId, number>>,
  storageInv: Partial<Record<ResourceItemId, number>>
): { ok: boolean; error?: string; outputId?: ResourceItemId; outputQty?: number } {
  const recipe = BOTANIA_INFUSION_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return { ok: false, error: 'Unknown Botania infusion recipe.' };

  // Find available mana across station + nearby Mana Pools (radius 12)
  const nearbyPools = allMachines.filter(
    (m) =>
      m.kind === 'mana_pool' &&
      (m.id === station.id || distSq(m, station) <= 144)
  );
  const totalMana = nearbyPools.reduce((sum, p) => sum + (p.manaStored || 0), 0);
  if (totalMana < recipe.manaCost) {
    return {
      ok: false,
      error: `Needs ${recipe.manaCost.toLocaleString()} Mana (${Math.floor(totalMana).toLocaleString()} available nearby).`,
    };
  }

  // Verify ingredients across backpack + ME storage
  for (const req of recipe.inputs) {
    const have = (playerInv[req.itemId] || 0) + (storageInv[req.itemId] || 0);
    if (have < req.qty) {
      return { ok: false, error: `Missing ${req.qty}× ${req.itemId.replace(/_/g, ' ')}.` };
    }
  }

  // Consume ingredients (backpack first, then storage)
  for (const req of recipe.inputs) {
    let rem = req.qty;
    const fromBag = Math.min(rem, playerInv[req.itemId] || 0);
    if (fromBag > 0) {
      const next = (playerInv[req.itemId] || 0) - fromBag;
      if (next <= 0) delete playerInv[req.itemId];
      else playerInv[req.itemId] = next;
      rem -= fromBag;
    }
    if (rem > 0) {
      const next = (storageInv[req.itemId] || 0) - rem;
      if (next <= 0) delete storageInv[req.itemId];
      else storageInv[req.itemId] = next;
    }
  }

  // Drain Mana from nearby pools
  let manaRem = recipe.manaCost;
  for (const p of nearbyPools) {
    if (manaRem <= 0) break;
    const avail = p.manaStored || 0;
    const take = Math.min(avail, manaRem);
    p.manaStored = avail - take;
    manaRem -= take;
  }

  // Deposit output into player backpack
  playerInv[recipe.outputId] = (playerInv[recipe.outputId] || 0) + recipe.outputQty;
  return { ok: true, outputId: recipe.outputId, outputQty: recipe.outputQty };
}
