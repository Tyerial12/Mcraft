import { AE2_DEEP_MACHINE_KINDS } from '../../data/ftbRemakeData';
import type {
  Ae2DeepNetworkSummary,
  MachineKind,
  PlacedMachine,
  ResourceItemId,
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

const AE2_NODE_SET = new Set<MachineKind>([
  'me_controller',
  'molecular_assembler',
  'storage_terminal',
  ...AE2_DEEP_MACHINE_KINDS,
]);

const CHANNEL_DEVICE_SET = new Set<MachineKind>([
  'me_import_bus',
  'me_export_bus',
  'me_storage_bus',
  'me_interface',
  'me_crafting_cpu',
  'me_coprocessor',
  'molecular_assembler',
  'storage_terminal',
]);

export interface Ae2DeepEvalResult {
  summary: Ae2DeepNetworkSummary;
  machineChannels: Record<string, { used: number; max: number; online: boolean }>;
}

export function evaluateAe2DeepNetwork(
  machines: PlacedMachine[],
  redstonePoweredMachineIds: Record<string, boolean>
): Ae2DeepEvalResult {
  const ae2Machines = machines.filter((m) => AE2_NODE_SET.has(m.kind));
  const byCoord = new Map<string, PlacedMachine>();
  for (const m of ae2Machines) {
    byCoord.set(voxelKey(m.x, m.y, m.z), m);
  }

  const visited = new Set<string>();
  const machineChannels: Ae2DeepEvalResult['machineChannels'] = {};
  const overloadedMachineIds: string[] = [];

  let totalControllers = 0;
  let totalUsed = 0;
  let totalCapacity = 0;
  let totalCpuBytes = 0;
  let totalCoprocessors = 0;
  let activeBuses = 0;

  for (const start of ae2Machines) {
    if (visited.has(start.id)) continue;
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

    const controllers = members.filter((m) => m.kind === 'me_controller' && m.enabled);
    const hasDense = members.some((m) => m.kind === 'me_dense_cable');
    const hasGlass = members.some((m) => m.kind === 'me_glass_cable');
    const devices = members.filter((m) => CHANNEL_DEVICE_SET.has(m.kind));

    // Ad-hoc network without controller supports 8 channels; each ME Controller provides 32 channels (64 with dense backbone)
    const cap =
      controllers.length > 0
        ? controllers.length * (hasDense ? 32 : hasGlass ? 16 : 32)
        : 8;

    const used = devices.filter((d) => d.enabled).length;
    totalControllers += controllers.length;
    totalUsed += used;
    totalCapacity += cap;

    let assigned = 0;
    for (const m of members) {
      if (m.kind === 'me_glass_cable') {
        const cableCap = 8;
        const cableUsed = Math.min(used, cableCap);
        const online = used <= cap && (controllers.length > 0 || used <= 8);
        machineChannels[m.id] = { used: cableUsed, max: cableCap, online };
      } else if (m.kind === 'me_dense_cable') {
        const cableCap = 32;
        const cableUsed = Math.min(used, cableCap);
        const online = used <= cap;
        machineChannels[m.id] = { used: cableUsed, max: cableCap, online };
      } else if (m.kind === 'me_controller') {
        machineChannels[m.id] = { used, max: cap, online: m.enabled };
      } else if (CHANNEL_DEVICE_SET.has(m.kind)) {
        const rsMode = m.redstoneMode || 'ignore';
        const rsHigh = Boolean(redstonePoweredMachineIds[m.id]);
        const rsOk =
          rsMode === 'ignore' || (rsMode === 'high' && rsHigh) || (rsMode === 'low' && !rsHigh);
        const withinBudget = m.enabled && assigned < cap;
        if (m.enabled) assigned++;
        const online = withinBudget && rsOk;
        machineChannels[m.id] = { used: m.enabled ? 1 : 0, max: 1, online };
        if (m.enabled && !withinBudget) {
          overloadedMachineIds.push(m.id);
        }
        if (online) {
          if (m.kind === 'me_crafting_cpu') {
            totalCpuBytes += m.ae2CpuBytes || 4096;
          } else if (m.kind === 'me_coprocessor') {
            totalCoprocessors++;
          } else if (
            m.kind === 'me_import_bus' ||
            m.kind === 'me_export_bus' ||
            m.kind === 'me_storage_bus' ||
            m.kind === 'me_interface'
          ) {
            activeBuses++;
          }
        }
      }
    }
  }

  return {
    summary: {
      controllerCount: totalControllers,
      channelsUsed: totalUsed,
      channelsCapacity: totalCapacity,
      overloadedMachineIds,
      craftingCpuBytes: totalCpuBytes,
      coprocessorCount: totalCoprocessors,
      activeBuses,
    },
    machineChannels,
  };
}

export function tickAe2DeepOneSecond(
  machines: PlacedMachine[],
  storage: Partial<Record<ResourceItemId, number>>,
  chestInventories: Record<string, Partial<Record<ResourceItemId, number>>>,
  redstonePoweredMachineIds: Record<string, boolean>
): Ae2DeepEvalResult {
  const evalRes = evaluateAe2DeepNetwork(machines, redstonePoweredMachineIds);

  const byCoord = new Map<string, PlacedMachine>();
  for (const m of machines) {
    byCoord.set(voxelKey(m.x, m.y, m.z), m);
  }

  for (const m of machines) {
    const ch = evalRes.machineChannels[m.id];
    if (ch) {
      m.ae2ChannelUsed = ch.used;
      m.ae2ChannelMax = ch.max;
    }
    if (!ch || !ch.online) continue;

    if (m.kind === 'me_import_bus') {
      // Pull from adjacent machines' outputBuffer or adjacent physical chests into ME digital storage
      for (const [dx, dy, dz] of DIRS_6) {
        const key = voxelKey(m.x + dx, m.y + dy, m.z + dz);
        const nb = byCoord.get(key);
        if (nb && nb.id !== m.id) {
          for (const [ik, iq] of Object.entries(nb.outputBuffer)) {
            const itemId = ik as ResourceItemId;
            if (m.filterItemId && m.filterItemId !== itemId) continue;
            const qty = Number(iq) || 0;
            if (qty <= 0) continue;
            const move = Math.min(qty, 8);
            storage[itemId] = (storage[itemId] || 0) + move;
            const rem = qty - move;
            if (rem <= 0) delete nb.outputBuffer[itemId];
            else nb.outputBuffer[itemId] = rem;
          }
        }
        const chest = chestInventories[key];
        if (chest) {
          for (const [ik, iq] of Object.entries(chest)) {
            const itemId = ik as ResourceItemId;
            if (m.filterItemId && m.filterItemId !== itemId) continue;
            const qty = Number(iq) || 0;
            if (qty <= 0) continue;
            const move = Math.min(qty, 8);
            storage[itemId] = (storage[itemId] || 0) + move;
            const rem = qty - move;
            if (rem <= 0) delete chest[itemId];
            else chest[itemId] = rem;
          }
        }
      }
    } else if (m.kind === 'me_export_bus') {
      const targetItem = m.filterItemId;
      if (!targetItem || (storage[targetItem] || 0) <= 0) continue;
      // Push whitelisted item into an adjacent chest or machine container/fuel buffer
      for (const [dx, dy, dz] of DIRS_6) {
        const key = voxelKey(m.x + dx, m.y + dy, m.z + dz);
        const chest = chestInventories[key];
        if (chest) {
          const avail = storage[targetItem] || 0;
          if (avail <= 0) break;
          const move = Math.min(avail, 4);
          chest[targetItem] = (chest[targetItem] || 0) + move;
          const rem = avail - move;
          if (rem <= 0) delete storage[targetItem];
          else storage[targetItem] = rem;
          break;
        }
        const nb = byCoord.get(key);
        if (nb && nb.id !== m.id && !AE2_NODE_SET.has(nb.kind)) {
          const avail = storage[targetItem] || 0;
          if (avail <= 0) break;
          const move = Math.min(avail, 4);
          if (
            (targetItem === 'coal' ||
              targetItem === 'charcoal' ||
              targetItem === 'firewood_bundle' ||
              targetItem === 'yellorium_ingot') &&
            (nb.kind === 'firewood_boiler' ||
              nb.kind === 'coal_generator' ||
              nb.kind === 'endoflame' ||
              nb.kind === 'reactor_controller')
          ) {
            nb.coalBuffer = Math.min(500, (nb.coalBuffer || 0) + move);
          } else {
            nb.containerInventory = nb.containerInventory || {};
            nb.containerInventory[targetItem] = (nb.containerInventory[targetItem] || 0) + move;
          }
          const rem = avail - move;
          if (rem <= 0) delete storage[targetItem];
          else storage[targetItem] = rem;
          break;
        }
      }
    } else if (m.kind === 'me_storage_bus') {
      // Gently mirrors overflow items from adjacent chests when filter is set or balances inventory
      for (const [dx, dy, dz] of DIRS_6) {
        const key = voxelKey(m.x + dx, m.y + dy, m.z + dz);
        const chest = chestInventories[key];
        if (!chest) continue;
        for (const [ik, iq] of Object.entries(chest)) {
          const itemId = ik as ResourceItemId;
          if (m.filterItemId && m.filterItemId !== itemId) continue;
          const qty = Number(iq) || 0;
          if (qty <= 64) continue;
          const move = Math.min(qty - 64, 16);
          storage[itemId] = (storage[itemId] || 0) + move;
          chest[itemId] = qty - move;
        }
      }
    }
  }

  return evalRes;
}
