import {
  CREATE_MACHINE_KINDS,
  CREATE_MIXER_RECIPES,
  CREATE_PRESS_RECIPES,
} from '../../data/ftbRemakeData';
import type {
  KineticNetworkSummary,
  MachineKind,
  PlacedMachine,
  ResourceItemId,
  WorldVoxelDelta,
} from '../../types/game';
import { voxelKey } from '../terrain';

const DIRS_6: readonly [number, number, number][] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

const KINETIC_SET = new Set<MachineKind>(CREATE_MACHINE_KINDS);

export interface KineticSpec {
  baseSuCapacity: number;
  baseRpm: number;
  suCost: number;
  rpmBonus?: number;
}

export const KINETIC_SPECS: Partial<Record<MachineKind, KineticSpec>> = {
  waterwheel: { baseSuCapacity: 256, baseRpm: 16, suCost: 0 },
  windmill_bearing: { baseSuCapacity: 1024, baseRpm: 32, suCost: 0 },
  kinetic_shaft: { baseSuCapacity: 0, baseRpm: 0, suCost: 0 },
  cogwheel: { baseSuCapacity: 0, baseRpm: 0, suCost: 16, rpmBonus: 16 },
  gearbox: { baseSuCapacity: 0, baseRpm: 0, suCost: 8 },
  mechanical_press: { baseSuCapacity: 0, baseRpm: 0, suCost: 128 },
  mechanical_mixer: { baseSuCapacity: 0, baseRpm: 0, suCost: 192 },
  mechanical_belt: { baseSuCapacity: 0, baseRpm: 0, suCost: 32 },
  deployer: { baseSuCapacity: 0, baseRpm: 0, suCost: 256 },
  kinetic_alternator: { baseSuCapacity: 0, baseRpm: 0, suCost: 192 },
};

export interface KineticEvalResult {
  networks: KineticNetworkSummary[];
  machineKinetic: Record<
    string,
    { rpm: number; capacity: number; load: number; overstressed: boolean; networkId: string }
  >;
  totalCapacity: number;
  totalLoad: number;
  totalAlternatorFe: number;
}

function hasAdjacentWater(
  m: PlacedMachine,
  voxelDeltas: Record<string, WorldVoxelDelta>
): boolean {
  for (const [dx, dy, dz] of DIRS_6) {
    const d = voxelDeltas[voxelKey(m.x + dx, m.y + dy, m.z + dz)];
    if (d && d.kind === 'water') return true;
  }
  return false;
}

export function evaluateKineticNetworks(
  machines: PlacedMachine[],
  voxelDeltas: Record<string, WorldVoxelDelta>,
  redstonePoweredMachineIds: Record<string, boolean>,
  rainBoost = false
): KineticEvalResult {
  const kineticMachines = machines.filter((m) => KINETIC_SET.has(m.kind));
  const byCoord = new Map<string, PlacedMachine>();
  for (const m of kineticMachines) {
    byCoord.set(voxelKey(m.x, m.y, m.z), m);
  }

  const visited = new Set<string>();
  const networks: KineticNetworkSummary[] = [];
  const machineKinetic: KineticEvalResult['machineKinetic'] = {};
  let totalCapacity = 0;
  let totalLoad = 0;
  let totalAlternatorFe = 0;
  let netCounter = 0;

  for (const start of kineticMachines) {
    if (visited.has(start.id)) continue;
    netCounter++;
    const netId = `knet-${netCounter}`;
    const queue: PlacedMachine[] = [start];
    const members: PlacedMachine[] = [];
    visited.add(start.id);

    while (queue.length > 0) {
      const cur = queue.shift()!;
      members.push(cur);
      for (const [dx, dy, dz] of DIRS_6) {
        const nb = byCoord.get(voxelKey(cur.x + dx, cur.y + dy, cur.z + dz));
        if (nb && !visited.has(nb.id) && (nb.dimensionId || 'overworld') === (cur.dimensionId || 'overworld')) {
          visited.add(nb.id);
          queue.push(nb);
        }
      }
    }

    let capacity = 0;
    let load = 0;
    let maxBaseRpm = 0;
    let cogBonus = 0;
    let alternatorCount = 0;

    for (const m of members) {
      const rsMode = m.redstoneMode || 'ignore';
      const rsHigh = Boolean(redstonePoweredMachineIds[m.id]);
      const redstoneAllows =
        rsMode === 'ignore' || (rsMode === 'high' && rsHigh) || (rsMode === 'low' && !rsHigh);
      if (!m.enabled || !redstoneAllows) continue;

      const spec = KINETIC_SPECS[m.kind];
      if (!spec) continue;

      if (m.kind === 'waterwheel') {
        const nearWater = hasAdjacentWater(m, voxelDeltas);
        capacity += nearWater ? 512 : spec.baseSuCapacity;
        maxBaseRpm = Math.max(maxBaseRpm, nearWater ? 24 : spec.baseRpm);
      } else if (m.kind === 'windmill_bearing') {
        const mult = rainBoost ? 1.25 : 1.0;
        capacity += Math.round(spec.baseSuCapacity * mult);
        maxBaseRpm = Math.max(maxBaseRpm, spec.baseRpm);
      } else {
        load += spec.suCost;
        if (spec.rpmBonus) cogBonus += spec.rpmBonus;
        if (m.kind === 'kinetic_alternator') alternatorCount++;
      }
    }

    const rpm = capacity > 0 ? Math.min(256, maxBaseRpm + Math.min(96, cogBonus)) : 0;
    // Higher RPM increases load proportionally above 32 RPM (classic Create gear-ratio physics)
    const rpmLoadMult = rpm > 32 ? 1 + (rpm - 32) / 128 : 1;
    const adjustedLoad = Math.round(load * rpmLoadMult);
    const overstressed = capacity > 0 && adjustedLoad > capacity;
    const effectiveRpm = overstressed ? 0 : rpm;

    const spareSu = Math.max(0, capacity - adjustedLoad);
    const alternatorFePerTick =
      !overstressed && effectiveRpm > 0 && alternatorCount > 0
        ? Math.min(
            alternatorCount * 220,
            Math.round((alternatorCount * 90 + spareSu * 0.18) * (effectiveRpm / 32))
          )
        : 0;

    totalCapacity += capacity;
    totalLoad += adjustedLoad;
    totalAlternatorFe += alternatorFePerTick;

    networks.push({
      id: netId,
      machineIds: members.map((m) => m.id),
      rpm: effectiveRpm,
      stressCapacity: capacity,
      stressLoad: adjustedLoad,
      overstressed,
      alternatorFePerTick,
    });

    for (const m of members) {
      machineKinetic[m.id] = {
        rpm: effectiveRpm,
        capacity,
        load: adjustedLoad,
        overstressed,
        networkId: netId,
      };
    }
  }

  return {
    networks,
    machineKinetic,
    totalCapacity,
    totalLoad,
    totalAlternatorFe,
  };
}

function takeItem(
  storage: Partial<Record<ResourceItemId, number>>,
  itemId: ResourceItemId,
  qty: number
): boolean {
  const cur = storage[itemId] || 0;
  if (cur < qty) return false;
  const next = cur - qty;
  if (next <= 0) delete storage[itemId];
  else storage[itemId] = next;
  return true;
}

function addItem(
  buf: Partial<Record<ResourceItemId, number>>,
  itemId: ResourceItemId,
  qty: number
): void {
  buf[itemId] = (buf[itemId] || 0) + qty;
}

export function tickKineticMachinesOneSecond(
  machines: PlacedMachine[],
  storage: Partial<Record<ResourceItemId, number>>,
  voxelDeltas: Record<string, WorldVoxelDelta>,
  redstonePoweredMachineIds: Record<string, boolean>,
  rainBoost = false
): KineticEvalResult {
  const evalRes = evaluateKineticNetworks(
    machines,
    voxelDeltas,
    redstonePoweredMachineIds,
    rainBoost
  );

  const byCoord = new Map<string, PlacedMachine>();
  for (const m of machines) {
    byCoord.set(voxelKey(m.x, m.y, m.z), m);
  }

  for (const m of machines) {
    if (!KINETIC_SET.has(m.kind)) continue;
    const km = evalRes.machineKinetic[m.id];
    m.kineticRpm = km?.rpm || 0;
    m.stressCapacity = km?.capacity || 0;
    m.stressLoad = km?.load || 0;
    m.overstressed = Boolean(km?.overstressed);

    if (!m.enabled || m.overstressed || (m.kineticRpm || 0) <= 0) {
      continue;
    }

    const speedStep = Math.min(100, Math.max(18, Math.round((m.kineticRpm || 16) * 1.45)));

    if (m.kind === 'mechanical_press') {
      const recipe =
        CREATE_PRESS_RECIPES.find((r) => r.id === m.selectedRecipeId) || CREATE_PRESS_RECIPES[0];
      if ((storage[recipe.inputId] || 0) >= recipe.inputQty) {
        m.progress = Math.min(100, (m.progress || 0) + speedStep);
        if (m.progress >= 100) {
          if (takeItem(storage, recipe.inputId, recipe.inputQty)) {
            addItem(m.outputBuffer, recipe.outputId, recipe.outputQty);
            m.progress = 0;
          }
        }
      }
    } else if (m.kind === 'mechanical_mixer') {
      const recipe =
        CREATE_MIXER_RECIPES.find((r) => r.id === m.selectedRecipeId) || CREATE_MIXER_RECIPES[0];
      const hasPrimary = (storage[recipe.inputId] || 0) >= recipe.inputQty;
      const hasSecondary =
        !recipe.secondaryInputId ||
        (storage[recipe.secondaryInputId] || 0) >= (recipe.secondaryInputQty || 1);
      if (hasPrimary && hasSecondary) {
        m.progress = Math.min(100, (m.progress || 0) + Math.round(speedStep * 0.8));
        if (m.progress >= 100) {
          takeItem(storage, recipe.inputId, recipe.inputQty);
          if (recipe.secondaryInputId) {
            takeItem(storage, recipe.secondaryInputId, recipe.secondaryInputQty || 1);
          }
          addItem(m.outputBuffer, recipe.outputId, recipe.outputQty);
          m.progress = 0;
        }
      }
    } else if (m.kind === 'deployer') {
      const hasBrassSheet = (storage.brass_sheet || 0) >= 1;
      const hasCog = (storage.cogwheel || 0) >= 1;
      if (hasBrassSheet && hasCog) {
        m.progress = Math.min(100, (m.progress || 0) + Math.round(speedStep * 0.7));
        if (m.progress >= 100) {
          takeItem(storage, 'brass_sheet', 1);
          takeItem(storage, 'cogwheel', 1);
          addItem(m.outputBuffer, 'precision_mechanism', 1);
          m.progress = 0;
        }
      }
    } else if (m.kind === 'mechanical_belt') {
      // Moves items from adjacent machine outputBuffers cleanly into storage
      for (const [dx, dy, dz] of DIRS_6) {
        const nb = byCoord.get(voxelKey(m.x + dx, m.y + dy, m.z + dz));
        if (!nb || nb.id === m.id) continue;
        const keys = Object.keys(nb.outputBuffer) as ResourceItemId[];
        for (const k of keys) {
          const qty = nb.outputBuffer[k] || 0;
          if (qty <= 0) continue;
          const moveQty = Math.min(qty, 4);
          addItem(storage, k, moveQty);
          const rem = qty - moveQty;
          if (rem <= 0) delete nb.outputBuffer[k];
          else nb.outputBuffer[k] = rem;
        }
      }
    }
  }

  return evalRes;
}
