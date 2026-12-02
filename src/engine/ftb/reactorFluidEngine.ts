import type {
  FluidType,
  MachineKind,
  MultiblockReactorSummary,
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

const REACTOR_PART_SET = new Set<MachineKind>([
  'reactor_controller',
  'reactor_casing',
  'reactor_fuel_rod',
  'reactor_control_rod',
  'reactor_coolant_port',
]);

const FLUID_NODE_SET = new Set<MachineKind>([
  'pressurized_fluid_pipe',
  'fluid_pipe',
  'fluid_tank',
  'water_pump',
  'reactor_coolant_port',
  'reactor_controller',
  'fission_reactor',
  'steam_turbine',
  'creative_fluid_tank',
  'ender_tesseract',
]);

export interface ReactorFluidEvalResult {
  reactors: MultiblockReactorSummary[];
  pressurizedFluidMb: number;
  totalReactorFePerTick: number;
}

function collectConnectedReactor(
  controller: PlacedMachine,
  byCoord: Map<string, PlacedMachine>
): PlacedMachine[] {
  const visited = new Set<string>([controller.id]);
  const queue: PlacedMachine[] = [controller];
  const parts: PlacedMachine[] = [];

  while (queue.length > 0 && parts.length < 160) {
    const cur = queue.shift()!;
    parts.push(cur);
    for (const [dx, dy, dz] of DIRS_6) {
      const nb = byCoord.get(voxelKey(cur.x + dx, cur.y + dy, cur.z + dz));
      if (
        nb &&
        !visited.has(nb.id) &&
        REACTOR_PART_SET.has(nb.kind) &&
        (nb.dimensionId || 'overworld') === (cur.dimensionId || 'overworld')
      ) {
        visited.add(nb.id);
        queue.push(nb);
      }
    }
  }
  return parts;
}

export function evaluateReactorAndFluidState(machines: PlacedMachine[]): ReactorFluidEvalResult {
  const byCoord = new Map<string, PlacedMachine>();
  for (const m of machines) {
    byCoord.set(voxelKey(m.x, m.y, m.z), m);
  }

  const reactors: MultiblockReactorSummary[] = [];
  let totalReactorFePerTick = 0;

  for (const ctrl of machines) {
    if (ctrl.kind !== 'reactor_controller') continue;
    const parts = collectConnectedReactor(ctrl, byCoord);
    const fuelRods = parts.filter((p) => p.kind === 'reactor_fuel_rod').length;
    const controlRods = parts.filter((p) => p.kind === 'reactor_control_rod').length;
    const casings = parts.filter((p) => p.kind === 'reactor_casing').length;
    const coolantPorts = parts.filter((p) => p.kind === 'reactor_coolant_port').length;

    const missingParts: string[] = [];
    if (fuelRods < 1) missingParts.push('Add at least 1 Yellorium Fuel Rod');
    if (controlRods < 1) missingParts.push('Add at least 1 Reactor Control Rod Cap');
    if (casings < 4) missingParts.push(`Add ${4 - casings} more Reactor Structural Casings`);
    const mode = ctrl.reactorMode || 'passive_fe';
    if (mode === 'active_steam' && coolantPorts < 1) {
      missingParts.push('Active Steam mode needs a Reactor Coolant & Steam Port');
    }

    const valid = missingParts.length === 0;
    const now = Date.now();
    const scramActive = Boolean(ctrl.scramLockedUntilMs && ctrl.scramLockedUntilMs > now);
    const controlRodPct = Math.max(0, Math.min(100, ctrl.controlRodPct ?? 35));
    const coreTempC = Math.round(ctrl.coreTempC ?? 25);
    const casingTempC = Math.round(ctrl.reactorCasingTempC ?? 25);

    const reactivity = valid && ctrl.enabled && !scramActive ? (100 - controlRodPct) / 100 : 0;
    const hasFuel = (ctrl.coalFuelSeconds || 0) > 0 || (ctrl.coalBuffer || 0) > 0;
    const fePerTick =
      mode === 'passive_fe' && reactivity > 0 && hasFuel
        ? Math.round(fuelRods * 680 * reactivity * (1 + Math.min(12, casings) * 0.04))
        : 0;
    const steamPerSec =
      mode === 'active_steam' && reactivity > 0 && hasFuel
        ? Math.round(fuelRods * 850 * reactivity)
        : 0;

    totalReactorFePerTick += fePerTick;
    reactors.push({
      controllerId: ctrl.id,
      valid,
      mode,
      fuelRods,
      controlRods,
      casings,
      coolantPorts,
      coreTempC,
      casingTempC,
      controlRodPct,
      fePerTick,
      steamPerSec,
      scramActive,
      missingParts,
    });
  }

  let pressurizedFluidMb = 0;
  for (const m of machines) {
    if (m.kind === 'fluid_tank' || m.kind === 'pressurized_fluid_pipe' || m.kind === 'reactor_coolant_port') {
      pressurizedFluidMb += Math.max(0, Math.round(m.fluidMb || 0));
    }
  }

  return {
    reactors,
    pressurizedFluidMb,
    totalReactorFePerTick,
  };
}

export function tickReactorAndFluidsOneSecond(
  machines: PlacedMachine[],
  storage: Partial<Record<ResourceItemId, number>>,
  redstonePoweredMachineIds: Record<string, boolean>
): ReactorFluidEvalResult {
  const byCoord = new Map<string, PlacedMachine>();
  const byDimCoord = new Map<string, PlacedMachine>();
  const tesseractsByChannel = new Map<string, PlacedMachine[]>();
  for (const m of machines) {
    const dim = m.dimensionId || 'overworld';
    byCoord.set(voxelKey(m.x, m.y, m.z), m);
    byDimCoord.set(`${dim}|${voxelKey(m.x, m.y, m.z)}`, m);
    if (m.kind === 'ender_tesseract' && m.enabled) {
      const ch = m.fluxChannelId || 'flux_main';
      const list = tesseractsByChannel.get(ch) || [];
      list.push(m);
      tesseractsByChannel.set(ch, list);
    }
  }

  // 1. Pressurized Fluid Pipe & 64B Fluid Tank Equalization (bridged across Ender Tesseracts)
  const fluidNodes = machines.filter((m) => FLUID_NODE_SET.has(m.kind));
  const fluidVisited = new Set<string>();

  for (const start of fluidNodes) {
    if (fluidVisited.has(start.id)) continue;
    if (start.kind === 'ender_tesseract' && !start.enabled) continue;
    const queue: PlacedMachine[] = [start];
    const cluster: PlacedMachine[] = [];
    fluidVisited.add(start.id);
    while (queue.length > 0) {
      const cur = queue.shift()!;
      cluster.push(cur);
      const curDim = cur.dimensionId || 'overworld';
      for (const [dx, dy, dz] of DIRS_6) {
        const nb = byDimCoord.get(`${curDim}|${voxelKey(cur.x + dx, cur.y + dy, cur.z + dz)}`);
        if (
          nb &&
          !fluidVisited.has(nb.id) &&
          FLUID_NODE_SET.has(nb.kind) &&
          (nb.kind !== 'ender_tesseract' || nb.enabled)
        ) {
          fluidVisited.add(nb.id);
          queue.push(nb);
        }
      }
      if (cur.kind === 'ender_tesseract' && cur.enabled) {
        const peers = tesseractsByChannel.get(cur.fluxChannelId || 'flux_main') || [];
        for (const peer of peers) {
          if (peer.id !== cur.id && !fluidVisited.has(peer.id)) {
            fluidVisited.add(peer.id);
            queue.push(peer);
          }
        }
      }
    }

    // Sources push into pipes/tanks; sinks pull matching fluids
    const pumps = cluster.filter((m) => m.kind === 'water_pump' && m.enabled);
    const creativeTanks = cluster.filter((m) => m.kind === 'creative_fluid_tank' && m.enabled);
    const tanksAndPipes = cluster.filter(
      (m) => m.kind === 'fluid_tank' || m.kind === 'pressurized_fluid_pipe'
    );
    const coolantPorts = cluster.filter((m) => m.kind === 'reactor_coolant_port');
    const turbines = cluster.filter((m) => m.kind === 'steam_turbine');

    // Fill pipes/tanks from water pumps & creative tanks
    for (const pump of pumps) {
      for (const dest of tanksAndPipes) {
        if (dest.fluidKind && dest.fluidKind !== 'water' && (dest.fluidMb || 0) > 0) continue;
        const maxCap = dest.kind === 'fluid_tank' ? 64000 : 4000;
        dest.fluidKind = 'water';
        dest.maxFluidMb = maxCap;
        dest.fluidMb = Math.min(maxCap, (dest.fluidMb || 0) + 1200);
      }
    }
    for (const ct of creativeTanks) {
      const fKind: FluidType = ct.creativeFluidKind || 'coolant';
      for (const dest of tanksAndPipes) {
        const maxCap = dest.kind === 'fluid_tank' ? 64000 : 4000;
        dest.fluidKind = fKind;
        dest.maxFluidMb = maxCap;
        dest.fluidMb = maxCap;
      }
    }

    // Equalize same-type fluids across connected tanks & pressurized pipes
    const byFluidType = new Map<FluidType, PlacedMachine[]>();
    for (const node of tanksAndPipes) {
      if (!node.fluidKind || (node.fluidMb || 0) <= 0) continue;
      const list = byFluidType.get(node.fluidKind) || [];
      list.push(node);
      byFluidType.set(node.fluidKind, list);
    }
    for (const [fType, nodes] of byFluidType.entries()) {
      // Adopt empty pressurized pipes into this fluid line
      for (const emptyNode of tanksAndPipes) {
        if ((!emptyNode.fluidKind || (emptyNode.fluidMb || 0) === 0) && emptyNode.kind === 'pressurized_fluid_pipe') {
          emptyNode.fluidKind = fType;
          emptyNode.fluidMb = 0;
          emptyNode.maxFluidMb = 4000;
          nodes.push(emptyNode);
        }
      }
      if (nodes.length <= 1) continue;
      const total = nodes.reduce((sum, n) => sum + (n.fluidMb || 0), 0);
      const totalCap = nodes.reduce(
        (sum, n) => sum + (n.maxFluidMb || (n.kind === 'fluid_tank' ? 64000 : 4000)),
        0
      );
      const ratio = totalCap > 0 ? Math.min(1, total / totalCap) : 0;
      for (const n of nodes) {
        const cap = n.maxFluidMb || (n.kind === 'fluid_tank' ? 64000 : 4000);
        n.fluidKind = fType;
        n.maxFluidMb = cap;
        n.fluidMb = Math.round(cap * ratio);
      }
    }

    // Feed Coolant/Water from pressurized line into Reactor Coolant Ports
    for (const port of coolantPorts) {
      port.maxFluidMb = 16000;
      const donor = tanksAndPipes.find(
        (n) => (n.fluidKind === 'coolant' || n.fluidKind === 'water') && (n.fluidMb || 0) >= 200
      );
      if (donor) {
        const room = Math.max(0, 16000 - (port.fluidMb || 0));
        const move = Math.min(room, donor.fluidMb || 0, 1200);
        if (move > 0) {
          port.fluidKind = donor.fluidKind;
          port.fluidMb = (port.fluidMb || 0) + move;
          donor.fluidMb = (donor.fluidMb || 0) - move;
        }
      }
      // Route produced Steam from Coolant Port to connected Steam Turbines
      if ((port.fluidOutMb || 0) > 0 && port.fluidOutKind === 'steam') {
        for (const turb of turbines) {
          const room = Math.max(0, (turb.maxFluidMb || 16000) - (turb.fluidMb || 0));
          const move = Math.min(room, port.fluidOutMb || 0, 2000);
          if (move > 0) {
            turb.fluidKind = 'steam';
            turb.fluidMb = (turb.fluidMb || 0) + move;
            port.fluidOutMb = (port.fluidOutMb || 0) - move;
          }
        }
      }
    }
  }

  // 2. Simulate each 3D Multiblock Reactor Controller
  const now = Date.now();
  for (const ctrl of machines) {
    if (ctrl.kind !== 'reactor_controller') continue;
    const parts = collectConnectedReactor(ctrl, byCoord);
    const fuelRods = parts.filter((p) => p.kind === 'reactor_fuel_rod').length;
    const controlRods = parts.filter((p) => p.kind === 'reactor_control_rod').length;
    const casings = parts.filter((p) => p.kind === 'reactor_casing').length;
    const coolantPorts = parts.filter((p) => p.kind === 'reactor_coolant_port');

    const mode = ctrl.reactorMode || 'passive_fe';
    const valid =
      fuelRods >= 1 &&
      controlRods >= 1 &&
      casings >= 4 &&
      (mode === 'passive_fe' || coolantPorts.length >= 1);

    ctrl.reactorValid = valid;
    ctrl.reactorRodCount = fuelRods;
    ctrl.reactorCasingCount = casings;
    ctrl.reactorCoolantPortCount = coolantPorts.length;

    const rsMode = ctrl.redstoneMode || 'ignore';
    const rsHigh = Boolean(redstonePoweredMachineIds[ctrl.id]);
    const rsOk =
      rsMode === 'ignore' || (rsMode === 'high' && rsHigh) || (rsMode === 'low' && !rsHigh);

    const scramActive = Boolean(ctrl.scramLockedUntilMs && ctrl.scramLockedUntilMs > now);
    const controlRodPct = Math.max(0, Math.min(100, ctrl.controlRodPct ?? 35));

    let coreTemp = ctrl.coreTempC ?? 25;
    let casingTemp = ctrl.reactorCasingTempC ?? 25;

    // Auto-pull yellorium or uranium_fuel_rod from storage if fuel buffer empty
    if (valid && ctrl.enabled && rsOk && !scramActive && (ctrl.coalFuelSeconds || 0) <= 0) {
      if ((ctrl.coalBuffer || 0) > 0) {
        ctrl.coalBuffer -= 1;
        ctrl.coalFuelSeconds = 90;
      } else if ((storage.yellorium_ingot || 0) > 0) {
        storage.yellorium_ingot = (storage.yellorium_ingot || 1) - 1;
        if (storage.yellorium_ingot <= 0) delete storage.yellorium_ingot;
        ctrl.coalFuelSeconds = 90;
      } else if ((storage.uranium_fuel_rod || 0) > 0) {
        storage.uranium_fuel_rod = (storage.uranium_fuel_rod || 1) - 1;
        if (storage.uranium_fuel_rod <= 0) delete storage.uranium_fuel_rod;
        ctrl.coalFuelSeconds = 120;
      }
    }

    const active = valid && ctrl.enabled && rsOk && !scramActive && (ctrl.coalFuelSeconds || 0) > 0;
    if (active) {
      const reactivity = (100 - controlRodPct) / 100;
      ctrl.coalFuelSeconds = Math.max(0, (ctrl.coalFuelSeconds || 0) - (0.35 + reactivity * 0.65));

      // Check coolant availability
      let coolingPower = 14 + casings * 1.4;
      let hasCryotheum = false;
      for (const port of coolantPorts) {
        if ((port.fluidMb || 0) >= 200) {
          const isCryo = port.fluidKind === 'coolant';
          if (isCryo) hasCryotheum = true;
          port.fluidMb = Math.max(0, (port.fluidMb || 0) - 200);
          coolingPower += isCryo ? 65 : 32;
        }
      }

      const heatGen = fuelRods * 28 * reactivity * (ctrl.overdriveEnabled ? 1.25 : 1.0);
      coreTemp = Math.max(25, Math.min(1200, coreTemp + heatGen - coolingPower * 0.65));
      casingTemp = Math.max(25, casingTemp + (coreTemp - casingTemp) * 0.22 - (hasCryotheum ? 12 : 4));

      // Auto-SCRAM safety at 920 C
      if (coreTemp >= 920) {
        ctrl.scramLockedUntilMs = now + 20_000;
        ctrl.controlRodPct = 100;
        ctrl.enabled = false;
      } else {
        if (mode === 'passive_fe') {
          const fePerTick = Math.round(
            fuelRods * 680 * reactivity * (1 + Math.min(12, casings) * 0.04) * (hasCryotheum ? 1.18 : 1)
          );
          ctrl.reactorFePerTick = fePerTick;
          ctrl.reactorSteamPerSec = 0;
        } else {
          const steam = Math.round(fuelRods * 850 * reactivity * (hasCryotheum ? 1.2 : 1));
          ctrl.reactorFePerTick = 0;
          ctrl.reactorSteamPerSec = steam;
          for (const port of coolantPorts) {
            port.fluidOutKind = 'steam';
            port.fluidOutMb = Math.min(16000, (port.fluidOutMb || 0) + Math.round(steam / coolantPorts.length));
          }
        }
        // Produce Cyanite byproduct periodically
        ctrl.progress = ((ctrl.progress || 0) + Math.round(12 + reactivity * 14)) % 100;
        if (ctrl.progress < 20 && reactivity > 0.15) {
          ctrl.outputBuffer.cyanite_ingot = (ctrl.outputBuffer.cyanite_ingot || 0) + 1;
        }
      }
    } else {
      coreTemp = Math.max(25, coreTemp - 28);
      casingTemp = Math.max(25, casingTemp - 18);
      ctrl.reactorFePerTick = 0;
      ctrl.reactorSteamPerSec = 0;
    }

    ctrl.coreTempC = Math.round(coreTemp);
    ctrl.reactorCasingTempC = Math.round(casingTemp);
  }

  return evaluateReactorAndFluidState(machines);
}
