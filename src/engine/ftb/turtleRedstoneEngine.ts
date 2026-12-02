import { getDefaultTurtleScript, getTurtleRoleForKind, TURTLE_MACHINE_KINDS } from '../../data/ftbRemakeData';
import type {
  FacingCardinal,
  MachineKind,
  PlacedMachine,
  ResourceItemId,
  WorldVoxelDelta,
} from '../../types/game';
import { computeRedstonePoweredCoords } from '../powerGrid';
import { voxelKey } from '../terrain';

const DIRS_6: readonly [number, number, number][] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

const FACING_ORDER: readonly FacingCardinal[] = ['N', 'E', 'S', 'W'];
const FACING_DELTA: Record<FacingCardinal, [number, number]> = {
  N: [0, -1],
  E: [1, 0],
  S: [0, 1],
  W: [-1, 0],
};

const TURTLE_SET = new Set<MachineKind>(TURTLE_MACHINE_KINDS);

export interface RedstoneLogicEvalResult {
  wirelessChannels: Record<string, boolean>;
  poweredMachineIds: Record<string, boolean>;
}

export function evaluateRedstoneLogic(
  machines: PlacedMachine[],
  voxelDeltas: Record<string, WorldVoxelDelta>,
  existingChannels: Record<string, boolean> = {},
  tickSec = Math.floor(Date.now() / 1000)
): RedstoneLogicEvalResult {
  const basePoweredCoords = computeRedstonePoweredCoords(voxelDeltas);
  const poweredCoords = new Set<string>(basePoweredCoords);
  const wirelessChannels: Record<string, boolean> = { ...existingChannels };

  const byCoord = new Map<string, PlacedMachine>();
  for (const m of machines) {
    byCoord.set(voxelKey(m.x, m.y, m.z), m);
  }

  // 1. Evaluate Clocks & Comparators
  for (const m of machines) {
    if (m.kind === 'redstone_clock' && m.enabled) {
      const period = Math.max(1, Math.min(10, Math.round(m.redstoneClockSec || 2)));
      const high = tickSec % (period * 2) < period;
      m.redstonePower = high ? 15 : 0;
      if (high) {
        poweredCoords.add(voxelKey(m.x, m.y, m.z));
        for (const [dx, dy, dz] of DIRS_6) {
          poweredCoords.add(voxelKey(m.x + dx, m.y + dy, m.z + dz));
        }
      }
    } else if (m.kind === 'redstone_comparator' && m.enabled) {
      let maxFill = 0;
      for (const [dx, dy, dz] of DIRS_6) {
        const nb = byCoord.get(voxelKey(m.x + dx, m.y + dy, m.z + dz));
        if (!nb) continue;
        if (nb.maxEnergy > 0) {
          maxFill = Math.max(maxFill, (nb.storedEnergy || 0) / nb.maxEnergy);
        }
        if ((nb.maxFluidMb || 0) > 0) {
          maxFill = Math.max(maxFill, (nb.fluidMb || 0) / (nb.maxFluidMb || 1));
        }
        if (nb.kind === 'mana_pool') {
          maxFill = Math.max(maxFill, (nb.manaStored || 0) / 100000);
        }
        const outCount = Object.values(nb.outputBuffer || {}).reduce((s, v) => s + (v || 0), 0);
        if (outCount > 0) maxFill = Math.max(maxFill, Math.min(1, outCount / 32));
      }
      const pwr = Math.round(Math.min(15, maxFill * 15));
      m.redstonePower = pwr;
      if (pwr > 0) {
        poweredCoords.add(voxelKey(m.x, m.y, m.z));
        for (const [dx, dy, dz] of DIRS_6) {
          poweredCoords.add(voxelKey(m.x + dx, m.y + dy, m.z + dz));
        }
      }
    }
  }

  // 2. Evaluate Repeaters (one propagation pass)
  for (const m of machines) {
    if (m.kind !== 'redstone_repeater' || !m.enabled) continue;
    const hasInput = DIRS_6.some(([dx, dy, dz]) =>
      poweredCoords.has(voxelKey(m.x + dx, m.y + dy, m.z + dz))
    );
    m.redstonePower = hasInput ? 15 : 0;
    if (hasInput) {
      poweredCoords.add(voxelKey(m.x, m.y, m.z));
      for (const [dx, dy, dz] of DIRS_6) {
        poweredCoords.add(voxelKey(m.x + dx, m.y + dy, m.z + dz));
      }
    }
  }

  // 3. Evaluate Wireless Redstone Transmitters -> Channels -> Receivers
  const txChannels = new Map<string, boolean>();
  for (const m of machines) {
    if (m.kind !== 'wireless_redstone_tx') continue;
    const ch = (m.redstoneChannel || 'alpha').trim().toLowerCase() || 'alpha';
    const hasWireSignal = DIRS_6.some(([dx, dy, dz]) =>
      poweredCoords.has(voxelKey(m.x + dx, m.y + dy, m.z + dz))
    );
    const active = m.enabled || hasWireSignal;
    m.redstonePower = active ? 15 : 0;
    txChannels.set(ch, Boolean(txChannels.get(ch)) || active);
  }
  for (const [ch, val] of txChannels.entries()) {
    wirelessChannels[ch] = val;
  }

  for (const m of machines) {
    if (m.kind !== 'wireless_redstone_rx') continue;
    const ch = (m.redstoneChannel || 'alpha').trim().toLowerCase() || 'alpha';
    const active = Boolean(wirelessChannels[ch]);
    m.redstonePower = active ? 15 : 0;
    if (active) {
      poweredCoords.add(voxelKey(m.x, m.y, m.z));
      for (const [dx, dy, dz] of DIRS_6) {
        poweredCoords.add(voxelKey(m.x + dx, m.y + dy, m.z + dz));
      }
    }
  }

  // 4. Compute which machines receive a redstone signal
  const poweredMachineIds: Record<string, boolean> = {};
  for (const m of machines) {
    const selfKey = voxelKey(m.x, m.y, m.z);
    let high = poweredCoords.has(selfKey);
    if (!high) {
      for (const [dx, dy, dz] of DIRS_6) {
        if (poweredCoords.has(voxelKey(m.x + dx, m.y + dy, m.z + dz))) {
          high = true;
          break;
        }
      }
    }
    poweredMachineIds[m.id] = high;
  }

  return { wirelessChannels, poweredMachineIds };
}

// =============================================================================
// SAFE SANDBOXED COMPUTERCRAFT LUA-STYLE TURTLE INTERPRETER (ZERO eval)
// =============================================================================

type TurtleOp =
  | 'forward'
  | 'back'
  | 'up'
  | 'down'
  | 'turnLeft'
  | 'turnRight'
  | 'dig'
  | 'digDown'
  | 'harvest'
  | 'place'
  | 'placeDown'
  | 'suck'
  | 'drop'
  | 'craft'
  | 'if_redstone';

const MAX_COMPILED_OPS = 128;

/**
 * Compiles a safe subset of Lua-style ComputerCraft commands into a flat bounded op list.
 * Supports: `-- comments`, `repeat N ... end`, `if redstone.getInput() then ... end`,
 * and `turtle.<cmd>()` calls. Strictly no `eval`, no `new Function`, bounded length.
 */
export function compileTurtleScript(script: string, redstoneHigh: boolean): TurtleOp[] {
  const rawLines = (script || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/--.*$/, '').trim())
    .filter(Boolean);

  const ops: TurtleOp[] = [];

  const parseBlock = (startIdx: number): { ops: TurtleOp[]; nextIdx: number } => {
    const out: TurtleOp[] = [];
    let i = startIdx;
    while (i < rawLines.length && out.length < MAX_COMPILED_OPS) {
      const line = rawLines[i];
      if (line === 'end') {
        return { ops: out, nextIdx: i + 1 };
      }
      const repMatch = /^repeat\s+(\d+)$/i.exec(line);
      if (repMatch) {
        const count = Math.max(1, Math.min(16, parseInt(repMatch[1], 10) || 1));
        const inner = parseBlock(i + 1);
        for (let r = 0; r < count && out.length < MAX_COMPILED_OPS; r++) {
          for (const op of inner.ops) {
            if (out.length >= MAX_COMPILED_OPS) break;
            out.push(op);
          }
        }
        i = inner.nextIdx;
        continue;
      }
      if (/^if\s+redstone\.getInput\s*\(\s*\)\s+then$/i.test(line)) {
        const inner = parseBlock(i + 1);
        if (redstoneHigh) {
          for (const op of inner.ops) {
            if (out.length >= MAX_COMPILED_OPS) break;
            out.push(op);
          }
        }
        i = inner.nextIdx;
        continue;
      }
      const cmdMatch = /^turtle\.([a-zA-Z]+)\s*\(\s*\)$/.exec(line);
      if (cmdMatch) {
        const fn = cmdMatch[1];
        const valid: Record<string, TurtleOp> = {
          forward: 'forward',
          back: 'back',
          up: 'up',
          down: 'down',
          turnLeft: 'turnLeft',
          turnRight: 'turnRight',
          dig: 'dig',
          digDown: 'digDown',
          harvest: 'harvest',
          place: 'place',
          placeDown: 'placeDown',
          suck: 'suck',
          drop: 'drop',
          craft: 'craft',
        };
        if (valid[fn]) {
          out.push(valid[fn]);
        }
      }
      i++;
    }
    return { ops: out, nextIdx: i };
  };

  const parsed = parseBlock(0);
  for (const op of parsed.ops) {
    if (ops.length >= MAX_COMPILED_OPS) break;
    ops.push(op);
  }
  return ops;
}

function appendTurtleLog(m: PlacedMachine, line: string): void {
  const logs = Array.isArray(m.turtleLogs) ? [...m.turtleLogs] : [];
  logs.push(line);
  if (logs.length > 14) logs.splice(0, logs.length - 14);
  m.turtleLogs = logs;
}

const MINING_LOOT_TABLE: readonly ResourceItemId[] = [
  'cobblestone',
  'iron_ore',
  'copper_ore',
  'coal',
  'zinc_ore',
  'redstone',
  'gold_ore',
  'certus_quartz',
];

const FARMING_LOOT_TABLE: readonly ResourceItemId[] = [
  'wheat',
  'carrot',
  'potato',
  'mystic_herb',
  'oak_sapling',
];

export function tickTurtlesOneSecond(
  machines: PlacedMachine[],
  storage: Partial<Record<ResourceItemId, number>>,
  redstonePoweredMachineIds: Record<string, boolean>
): { activeTurtles: number; totalTurtles: number } {
  const occupied = new Set<string>();
  for (const m of machines) {
    occupied.add(voxelKey(m.x, m.y, m.z));
  }

  let activeTurtles = 0;
  let totalTurtles = 0;

  for (const m of machines) {
    if (!TURTLE_SET.has(m.kind)) continue;
    totalTurtles++;
    const role = m.turtleRole || getTurtleRoleForKind(m.kind);
    m.turtleRole = role;
    if (!m.turtleFacing) m.turtleFacing = 'N';
    if (!m.turtleScript) m.turtleScript = getDefaultTurtleScript(role);
    if (typeof m.turtleFuel !== 'number') m.turtleFuel = 120;

    // Auto-refuel from coalBuffer if fuel drops low
    if (m.turtleFuel <= 2 && (m.coalBuffer || 0) > 0) {
      m.coalBuffer -= 1;
      m.turtleFuel += 80;
      appendTurtleLog(m, 'Refueled +80 from internal coal buffer.');
    }

    const rsMode = m.redstoneMode || 'ignore';
    const rsHigh = Boolean(redstonePoweredMachineIds[m.id]);
    const rsOk =
      rsMode === 'ignore' || (rsMode === 'high' && rsHigh) || (rsMode === 'low' && !rsHigh);

    if (!m.turtleRunning || !m.enabled || !rsOk) continue;
    activeTurtles++;

    const ops = compileTurtleScript(m.turtleScript, rsHigh);
    if (ops.length === 0) {
      appendTurtleLog(m, 'Program idle: no executable ops.');
      continue;
    }

    const cursor = (m.turtleStepCursor || 0) % ops.length;
    const op = ops[cursor];
    m.turtleStepCursor = (cursor + 1) % ops.length;

    const facing = m.turtleFacing || 'N';
    const [dx, dz] = FACING_DELTA[facing];

    if (op === 'turnLeft') {
      const idx = FACING_ORDER.indexOf(facing);
      m.turtleFacing = FACING_ORDER[(idx + 3) % 4];
      appendTurtleLog(m, `turnLeft() -> facing ${m.turtleFacing}`);
    } else if (op === 'turnRight') {
      const idx = FACING_ORDER.indexOf(facing);
      m.turtleFacing = FACING_ORDER[(idx + 1) % 4];
      appendTurtleLog(m, `turnRight() -> facing ${m.turtleFacing}`);
    } else if (op === 'forward' || op === 'back' || op === 'up' || op === 'down') {
      if ((m.turtleFuel || 0) <= 0) {
        m.turtleRunning = false;
        appendTurtleLog(m, 'Halted: Out of fuel! Load Coal or Wood.');
        continue;
      }
      const nx = op === 'forward' ? m.x + dx : op === 'back' ? m.x - dx : m.x;
      const ny = op === 'up' ? Math.min(80, m.y + 1) : op === 'down' ? Math.max(-24, m.y - 1) : m.y;
      const nz = op === 'forward' ? m.z + dz : op === 'back' ? m.z - dz : m.z;
      const nextKey = voxelKey(nx, ny, nz);
      if (!occupied.has(nextKey)) {
        occupied.delete(voxelKey(m.x, m.y, m.z));
        m.x = nx;
        m.y = ny;
        m.z = nz;
        occupied.add(nextKey);
        m.turtleFuel = Math.max(0, (m.turtleFuel || 0) - 1);
        appendTurtleLog(m, `${op}() -> (${m.x}, ${m.y}, ${m.z})`);
      } else {
        appendTurtleLog(m, `${op}() blocked by adjacent machine.`);
      }
    } else if (op === 'dig' || op === 'digDown') {
      if ((m.turtleFuel || 0) <= 0) {
        m.turtleRunning = false;
        appendTurtleLog(m, 'Halted: Out of fuel.');
        continue;
      }
      m.turtleFuel = Math.max(0, (m.turtleFuel || 0) - 1);
      m.mineCursor = (m.mineCursor || 0) + 1;
      const dropId =
        MINING_LOOT_TABLE[Math.abs(m.x * 7 + m.z * 13 + m.mineCursor) % MINING_LOOT_TABLE.length];
      m.outputBuffer[dropId] = (m.outputBuffer[dropId] || 0) + (role === 'mining' ? 2 : 1);
      appendTurtleLog(m, `${op}() -> mined ${dropId.replace(/_/g, ' ')}`);
    } else if (op === 'harvest') {
      m.mineCursor = (m.mineCursor || 0) + 1;
      const cropId =
        FARMING_LOOT_TABLE[Math.abs(m.x * 5 + m.z * 11 + m.mineCursor) % FARMING_LOOT_TABLE.length];
      m.outputBuffer[cropId] = (m.outputBuffer[cropId] || 0) + (role === 'farming' ? 2 : 1);
      appendTurtleLog(m, `harvest() -> gathered ${cropId.replace(/_/g, ' ')}`);
    } else if (op === 'place' || op === 'placeDown') {
      m.outputBuffer.brick = (m.outputBuffer.brick || 0) + 1;
      appendTurtleLog(m, `${op}() -> laid structure block`);
    } else if (op === 'suck') {
      if ((storage.iron_ingot || 0) >= 1) {
        storage.iron_ingot = (storage.iron_ingot || 1) - 1;
        if (storage.iron_ingot <= 0) delete storage.iron_ingot;
        m.containerInventory = m.containerInventory || {};
        m.containerInventory.iron_ingot = (m.containerInventory.iron_ingot || 0) + 1;
        appendTurtleLog(m, 'suck() -> pulled 1× iron ingot');
      } else {
        appendTurtleLog(m, 'suck() -> storage empty');
      }
    } else if (op === 'craft') {
      const inv = m.containerInventory || {};
      const ironQty = inv.iron_ingot || 0;
      if (ironQty >= 2) {
        const nextIron = ironQty - 2;
        if (nextIron <= 0) delete inv.iron_ingot;
        else inv.iron_ingot = nextIron;
        m.outputBuffer.steel_plate = (m.outputBuffer.steel_plate || 0) + 1;
        appendTurtleLog(m, 'craft() -> forged 1× steel plate');
      } else if ((storage.cobblestone || 0) >= 2 && (storage.iron_ingot || 0) >= 1) {
        storage.cobblestone = (storage.cobblestone || 2) - 2;
        if (storage.cobblestone <= 0) delete storage.cobblestone;
        storage.iron_ingot = (storage.iron_ingot || 1) - 1;
        if (storage.iron_ingot <= 0) delete storage.iron_ingot;
        m.outputBuffer.andesite_alloy = (m.outputBuffer.andesite_alloy || 0) + 2;
        appendTurtleLog(m, 'craft() -> forged 2× andesite alloy');
      } else {
        appendTurtleLog(m, 'craft() -> awaiting ingredients');
      }
    } else if (op === 'drop') {
      let moved = 0;
      for (const [ik, iq] of Object.entries(m.outputBuffer || {})) {
        const itemId = ik as ResourceItemId;
        const qty = Number(iq) || 0;
        if (qty <= 0) continue;
        storage[itemId] = (storage[itemId] || 0) + qty;
        delete m.outputBuffer[itemId];
        moved += qty;
      }
      appendTurtleLog(m, moved > 0 ? `drop() -> banked ${moved} items into ME Storage` : 'drop() -> cargo empty');
    }
  }

  return { activeTurtles, totalTurtles };
}
