import {
  ALCHEMICAL_RECIPES,
  APIARY_BEE_SPECS,
  AUTO_COOKER_RECIPES,
  BONSAI_SAPLING_SPECS,
  BONSAI_SOIL_SPECS,
  CHEMICAL_WASHER_RECIPES,
  COBBLE_GEN_TIERS,
  CRAFT_RECIPES,
  CRYSTAL_DISSOLVER_RECIPES,
  ENRICHMENT_RECIPES,
  FIREWOOD_SPLITTER_RECIPES,
  MACHINE_SPECS,
  PURIFICATION_RECIPES,
  rollSieveDrops,
  RUNIC_RECIPES,
  SAG_MILL_RECIPES,
  SIEVE_MESH_SPECS,
  SINGULARITY_SPECS,
  SMELT_RECIPES,
  SOUL_RECIPES,
  VOID_LENS_SPECS,
  VOID_MINER_TIERS,
} from '../data/catalog.ts';
import {
  findAutocraftRecipe,
  findAutocraftRecipeByOutput,
} from '../data/autocraftRecipes.ts';
import { getSkyblockVoxelAt, parseVoxelKey, sampleAutoMinerDrop, voxelKey } from './terrain.ts';
import { isChunkForceLoadedAt } from './claims.ts';
import {
  EMC_COLLECTOR_TIERS,
  SMELTERY_ALLOY_RECIPES,
  VANILLA_FURNACE_FUELS,
  VANILLA_FURNACE_SMELTS,
} from '../data/ftbMinecraftData.ts';
import type {
  Ae2CraftJob,
  Ae2PatternEntry,
  AugmentId,
  FluidType,
  FluxNetworkChannel,
  LandClaim12x12,
  MachineKind,
  MoltenMetalId,
  PlacedMachine,
  PowerGridSnapshot,
  PowerNetworkSummary,
  ResourceItemId,
  SieveInputKind,
  SingularityTargetId,
  WirelessChannelSummary,
  WorldVoxelDelta,
} from '../types/game.ts';

/**
 * Computes all voxel coordinates receiving a Redstone signal from active Levers (`open === true`)
 * propagating through adjacent `redstone_dust` up to 15 blocks, energizing touching lamps, doors, hoppers, and blocks.
 */
export function computeRedstonePoweredCoords(
  deltas: Record<string, WorldVoxelDelta>
): Set<string> {
  const powered = new Set<string>();
  const wireVisited = new Map<string, number>();
  const queue: { x: number; y: number; z: number; power: number }[] = [];

  for (const d of Object.values(deltas)) {
    if (d.kind === 'lever' && d.open) {
      const k = voxelKey(d.x, d.y, d.z);
      powered.add(k);
      for (const [dx, dy, dz] of NEIGHBOR_DIRS) {
        const nx = d.x + dx;
        const ny = d.y + dy;
        const nz = d.z + dz;
        const nk = voxelKey(nx, ny, nz);
        powered.add(nk);
        const nd = deltas[nk];
        if (nd && nd.kind === 'redstone_dust') {
          wireVisited.set(nk, 15);
          queue.push({ x: nx, y: ny, z: nz, power: 15 });
        }
      }
    }
  }

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.power <= 1) continue;
    const nextPower = cur.power - 1;
    for (const [dx, dy, dz] of NEIGHBOR_DIRS) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const nz = cur.z + dz;
      const nk = voxelKey(nx, ny, nz);
      powered.add(nk);
      const nd = deltas[nk];
      if (nd && nd.kind === 'redstone_dust') {
        const prev = wireVisited.get(nk) || 0;
        if (nextPower > prev) {
          wireVisited.set(nk, nextPower);
          queue.push({ x: nx, y: ny, z: nz, power: nextPower });
        }
      }
    }
  }

  return powered;
}

export const COAL_BURN_SECONDS_PER_UNIT = 40; // 40s per Split Firewood Bundle / Fuel unit

const NEIGHBOR_DIRS: readonly [number, number, number][] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

export function normalizeMachineKind(kind: MachineKind): MachineKind {
  switch (kind) {
    case 'coal_generator':
      return 'firewood_boiler';
    case 'battery_bank':
      return 'flux_battery';
    case 'auto_miner':
      return 'digital_miner';
    case 'electric_smelter':
      return 'alloy_smelter';
    case 'auto_crafter':
      return 'molecular_assembler';
    case 'storage_terminal':
      return 'me_controller';
    default:
      return kind;
  }
}

export function getMachineAugmentMultipliers(augments?: AugmentId[]): {
  speedMult: number;
  yieldBonus: number;
  feConsumerMult: number;
  feGenMult: number;
  batteryCapMult: number;
  hasMeBus: boolean;
} {
  const list = augments || [];
  let speedCount = 0;
  let yieldCount = 0;
  let coilCount = 0;
  let hasMeBus = false;

  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a === 'aug_speed_flux') speedCount++;
    else if (a === 'aug_yield_sieve') yieldCount++;
    else if (a === 'aug_fe_coil') coilCount++;
    else if (a === 'aug_me_bus') hasMeBus = true;
  }

  return {
    speedMult: 1 + speedCount * 0.55,
    yieldBonus: yieldCount,
    feConsumerMult: Math.max(0.25, 1 - coilCount * 0.25),
    feGenMult: 1 + coilCount * 0.5,
    batteryCapMult: 1 + coilCount * 0.5,
    hasMeBus,
  };
}

export function isGeneratorMachineKind(normKind: MachineKind): boolean {
  return (
    normKind === 'firewood_boiler' ||
    normKind === 'solar_array' ||
    normKind === 'powah_reactor' ||
    normKind === 'fission_reactor' ||
    normKind === 'steam_turbine' ||
    normKind === 'creative_flux_cell' ||
    normKind === 'kinetic_alternator' ||
    normKind === 'mana_fluxfield' ||
    normKind === 'reactor_controller' ||
    normKind === 'gt_fusion_reactor' ||
    normKind === 'draconic_energy_core' ||
    normKind === 'draconic_reactor'
  );
}

export function isPowerStorageDeviceKind(normKind: MachineKind): boolean {
  return (
    normKind === 'flux_battery' ||
    normKind === 'draconic_energy_core' ||
    isGeneratorMachineKind(normKind)
  );
}

export function getMachineEffectiveFeStats(
  machine: PlacedMachine,
  solarEfficiency: number
): { genFe: number; demandFe: number; maxEnergy: number } {
  const normKind = normalizeMachineKind(machine.kind);
  const spec = MACHINE_SPECS[normKind];
  if (!spec) {
    return { genFe: 0, demandFe: 0, maxEnergy: 0 };
  }
  const aug = getMachineAugmentMultipliers(machine.augments);

  if (!machine.enabled) {
    return { genFe: 0, demandFe: 0, maxEnergy: 0 };
  }

  let genFe = 0;
  if (normKind === 'firewood_boiler') {
    const isBurning = machine.coalFuelSeconds > 0 || machine.coalBuffer > 0;
    if (isBurning) {
      genFe = Math.round(spec.generationKw * aug.feGenMult);
    }
  } else if (normKind === 'solar_array') {
    genFe = Math.round(spec.generationKw * Math.max(0, solarEfficiency) * aug.feGenMult);
  } else if (normKind === 'powah_reactor') {
    const isFueled = machine.coalFuelSeconds > 0 || machine.coalBuffer > 0;
    const rawGen = isFueled ? spec.generationKw : 150;
    genFe = Math.round(rawGen * aug.feGenMult);
  } else if (normKind === 'fission_reactor') {
    const scrammed = (machine.scramLockedUntilMs || 0) > Date.now();
    const isFueled = machine.coalFuelSeconds > 0 || machine.coalBuffer > 0;
    if (!scrammed && isFueled) {
      const rodPct = Math.max(0, Math.min(100, machine.controlRodPct ?? 50));
      const burnRatio = (100 - rodPct) / 100;
      const overdriveMult = machine.overdriveEnabled ? 1.25 : 1;
      genFe = Math.round(spec.generationKw * burnRatio * overdriveMult * aug.feGenMult);
    }
  } else if (normKind === 'steam_turbine') {
    const rpm = Math.max(0, Math.min(2400, machine.turbineRpm || 0));
    const hasSteam = machine.fluidKind === 'steam' && (machine.fluidMb || 0) > 0;
    if (rpm > 20 && hasSteam) {
      genFe = Math.round(spec.generationKw * (rpm / 2400) * aug.feGenMult);
    }
  } else if (normKind === 'creative_flux_cell') {
    genFe = spec.generationKw;
  } else if (normKind === 'kinetic_alternator') {
    const rpm = Math.max(0, machine.kineticRpm || 0);
    if (rpm > 0 && !machine.overstressed) {
      genFe = Math.round(spec.generationKw * Math.min(2.5, rpm / 64) * aug.feGenMult);
    }
  } else if (normKind === 'mana_fluxfield') {
    if ((machine.manaStored || 0) >= 80) {
      genFe = Math.round(spec.generationKw * aug.feGenMult);
    }
  } else if (normKind === 'reactor_controller') {
    const scrammed = (machine.scramLockedUntilMs || 0) > Date.now();
    const isFueled = (machine.coalFuelSeconds || 0) > 0 || (machine.coalBuffer || 0) > 0;
    if (machine.reactorValid && !scrammed && isFueled && (machine.reactorFePerTick || 0) > 0) {
      genFe = Math.round((machine.reactorFePerTick || 0) * aug.feGenMult);
    }
  } else if (
    normKind === 'gt_fusion_reactor' ||
    normKind === 'draconic_energy_core' ||
    normKind === 'draconic_reactor'
  ) {
    genFe = Math.round(spec.generationKw * aug.feGenMult);
  }

  let baseConsume = spec.consumeKw;
  if (normKind === 'void_ore_miner') {
    const vTier = VOID_MINER_TIERS[Math.max(0, Math.min(3, (machine.voidTier || 1) - 1))];
    if (vTier) baseConsume = vTier.powerDrawKw;
  }

  const demandFe =
    baseConsume > 0 ? Math.max(5, Math.round(baseConsume * aug.feConsumerMult)) : 0;
  const maxEnergy = Math.round(spec.batteryCapacity * aug.batteryCapMult);

  return { genFe, demandFe, maxEnergy };
}

/**
 * Evaluates connected Ender IO Universal Conduit + FTB Machine networks via 6-axis BFS.
 */
export function evaluatePowerGrid(
  machines: PlacedMachine[],
  cables: string[],
  solarEfficiency: number
): PowerGridSnapshot {
  const cableSet = new Set<string>(cables);
  const machineByDimCoord = new Map<string, PlacedMachine>();
  const wirelessNodesByChannel = new Map<string, PlacedMachine[]>();
  const channelHasExporter = new Set<string>();

  for (const m of machines) {
    const dim = m.dimensionId || 'overworld';
    machineByDimCoord.set(`${dim}|${voxelKey(m.x, m.y, m.z)}`, m);
    if (!m.enabled) continue;
    const nk = normalizeMachineKind(m.kind);
    if (
      nk === 'ender_tesseract' ||
      nk === 'flux_plug' ||
      nk === 'flux_point' ||
      nk === 'flux_controller'
    ) {
      const ch = m.fluxChannelId || 'flux_main';
      const list = wirelessNodesByChannel.get(ch) || [];
      list.push(m);
      wirelessNodesByChannel.set(ch, list);
      if (nk === 'ender_tesseract' || nk === 'flux_plug') {
        channelHasExporter.add(ch);
      }
    }
  }

  const visitedDimNode = new Set<string>();
  const claimedCables = new Set<string>();
  const networks: PowerNetworkSummary[] = [];
  const machinePowered: Record<string, boolean> = {};
  const machineNetworkId: Record<string, string> = {};
  const cablePowered: Record<string, boolean> = {};

  let totalGenKw = 0;
  let totalDemandKw = 0;
  let totalStoredEnergy = 0;
  let totalMaxEnergy = 0;
  let hasOnlineMeNetwork = false;

  const startSeeds: Array<{ dim: string; key: string; isCable: boolean }> = [];
  for (const m of machines) {
    startSeeds.push({
      dim: m.dimensionId || 'overworld',
      key: voxelKey(m.x, m.y, m.z),
      isCable: false,
    });
  }
  for (const ck of cables) {
    startSeeds.push({ dim: 'overworld', key: ck, isCable: true });
  }

  let netCounter = 1;

  for (const seed of startSeeds) {
    const startDimKey = `${seed.dim}|${seed.key}`;
    if (seed.isCable && claimedCables.has(seed.key)) continue;
    if (visitedDimNode.has(startDimKey)) continue;
    const startCoord = parseVoxelKey(seed.key);
    if (!startCoord) continue;

    const netId = `net_${netCounter++}`;
    const queue: Array<{ dim: string; key: string }> = [{ dim: seed.dim, key: seed.key }];
    visitedDimNode.add(startDimKey);
    if (cableSet.has(seed.key)) claimedCables.add(seed.key);

    const netMachines: PlacedMachine[] = [];
    const netCableSet = new Set<string>();

    while (queue.length > 0) {
      const { dim: currDim, key: currKey } = queue.shift()!;
      if (cableSet.has(currKey)) {
        netCableSet.add(currKey);
      }
      const m = machineByDimCoord.get(`${currDim}|${currKey}`);
      if (m) {
        netMachines.push(m);
        // Wireless Cross-Distance & Cross-Dimension Bridge (Thermal Ender Tesseract & Flux Networks):
        // Enabled same-channel Tesseracts/Flux nodes (when channel has an exporter) unify into one shared grid!
        if (m.enabled) {
          const nk = normalizeMachineKind(m.kind);
          if (
            nk === 'ender_tesseract' ||
            nk === 'flux_plug' ||
            nk === 'flux_point' ||
            nk === 'flux_controller'
          ) {
            const ch = m.fluxChannelId || 'flux_main';
            if (channelHasExporter.has(ch)) {
              const peers = wirelessNodesByChannel.get(ch) || [];
              for (const peer of peers) {
                const pDim = peer.dimensionId || 'overworld';
                const pKey = voxelKey(peer.x, peer.y, peer.z);
                const pDimKey = `${pDim}|${pKey}`;
                if (!visitedDimNode.has(pDimKey)) {
                  visitedDimNode.add(pDimKey);
                  if (cableSet.has(pKey)) claimedCables.add(pKey);
                  queue.push({ dim: pDim, key: pKey });
                }
              }
            }
          }
        }
      }

      const c = parseVoxelKey(currKey);
      if (!c) continue;
      for (const [dx, dy, dz] of NEIGHBOR_DIRS) {
        const nk = voxelKey(c.x + dx, c.y + dy, c.z + dz);
        const dimNk = `${currDim}|${nk}`;
        if (visitedDimNode.has(dimNk)) continue;
        const hasDimMachine = machineByDimCoord.has(dimNk);
        const hasCable = cableSet.has(nk);
        if (hasDimMachine || hasCable) {
          visitedDimNode.add(dimNk);
          if (hasCable) claimedCables.add(nk);
          queue.push({ dim: currDim, key: nk });
        }
      }
    }

    const netCables = Array.from(netCableSet);

    let gen = 0;
    let demand = 0;
    let stored = 0;
    let maxE = 0;
    let hasMeController = false;

    for (const m of netMachines) {
      const normKind = normalizeMachineKind(m.kind);
      const stats = getMachineEffectiveFeStats(m, solarEfficiency);
      gen += stats.genFe;
      demand += stats.demandFe;
      const canProvideStoredEnergy =
        m.enabled &&
        (normKind === 'flux_battery' || (isGeneratorMachineKind(normKind) && stats.genFe > 0));
      if (canProvideStoredEnergy && stats.maxEnergy > 0) {
        stored += Math.max(0, m.storedEnergy);
        maxE += stats.maxEnergy;
      }
      if (normKind === 'me_controller' && m.enabled) {
        hasMeController = true;
      }
    }

    const powered =
      (gen >= demand && (gen > 0 || demand === 0)) ||
      (demand > gen && stored >= demand - gen);

    if (hasMeController && (powered || gen > 0)) {
      hasOnlineMeNetwork = true;
    }

    for (const m of netMachines) {
      const normKind = normalizeMachineKind(m.kind);
      machineNetworkId[m.id] = netId;
      if (
        normKind === 'claim_beacon' ||
        normKind === 'waystone' ||
        normKind === 'nether_portal' ||
        normKind === 'twilight_portal' ||
        normKind === 'end_portal' ||
        normKind === 'furnace' ||
        normKind === 'transmutation_table' ||
        normKind === 'emc_collector' ||
        normKind === 'smeltery_controller' ||
        normKind === 'auto_cooker' ||
        normKind === 'sieve' ||
        normKind === 'crucible' ||
        normKind === 'oak_barrel' ||
        normKind === 'stone_barrel' ||
        normKind === 'cobble_generator' ||
        normKind === 'bonsai_pot' ||
        normKind === 'creative_fluid_tank' ||
        normKind === 'creative_compressor' ||
        normKind === 'hopper' ||
        normKind === 'item_pipe' ||
        normKind === 'fluid_pipe' ||
        normKind === 'waterwheel' ||
        normKind === 'windmill_bearing' ||
        normKind === 'kinetic_shaft' ||
        normKind === 'cogwheel' ||
        normKind === 'gearbox' ||
        normKind === 'mechanical_press' ||
        normKind === 'mechanical_mixer' ||
        normKind === 'mechanical_belt' ||
        normKind === 'deployer' ||
        normKind === 'mana_pool' ||
        normKind === 'mana_spreader' ||
        normKind === 'pure_daisy' ||
        normKind === 'endoflame' ||
        normKind === 'hydroangeas' ||
        normKind === 'thermalily' ||
        normKind === 'rosa_arcana' ||
        normKind === 'botania_runic_altar' ||
        normKind === 'terrasteel_plate' ||
        normKind === 'reactor_casing' ||
        normKind === 'reactor_fuel_rod' ||
        normKind === 'reactor_control_rod' ||
        normKind === 'reactor_coolant_port' ||
        normKind === 'pressurized_fluid_pipe' ||
        normKind === 'fluid_tank' ||
        normKind === 'mining_turtle' ||
        normKind === 'farming_turtle' ||
        normKind === 'builder_turtle' ||
        normKind === 'crafter_turtle' ||
        normKind === 'redstone_repeater' ||
        normKind === 'redstone_comparator' ||
        normKind === 'redstone_clock' ||
        normKind === 'wireless_redstone_tx' ||
        normKind === 'wireless_redstone_rx'
      ) {
        machinePowered[m.id] = Boolean(m.enabled);
      } else if (isGeneratorMachineKind(normKind)) {
        const stats = getMachineEffectiveFeStats(m, solarEfficiency);
        machinePowered[m.id] = Boolean(m.enabled && stats.genFe > 0);
      } else {
        machinePowered[m.id] = Boolean(m.enabled && (powered || gen > 0) && (gen > 0 || stored > 0));
      }
    }

    const cableActive = gen > 0 || (powered && stored > 0);
    for (const ck of netCables) {
      cablePowered[ck] = cableActive;
    }

    totalGenKw += gen;
    totalDemandKw += demand;
    totalStoredEnergy += stored;
    totalMaxEnergy += maxE;

    networks.push({
      id: netId,
      machineIds: netMachines.map((m) => m.id),
      cableKeys: netCables,
      generationKw: gen,
      demandKw: demand,
      storedEnergy: Math.round(stored),
      maxEnergy: Math.round(maxE),
      powered,
      hasMeController,
    });
  }

  // Build live wireless channel telemetry summaries from the unified networks
  const wirelessChannels: Record<string, WirelessChannelSummary> = {};
  const netById = new Map(networks.map((n) => [n.id, n]));

  for (const [ch, nodes] of wirelessNodesByChannel.entries()) {
    const seenNetIds = new Set<string>();
    const donorNetIds: string[] = [];
    const receiverNetIds: string[] = [];
    let chGenKw = 0;
    let chDemandKw = 0;
    let chStoredFe = 0;

    for (const node of nodes) {
      const nid = machineNetworkId[node.id];
      if (!nid || seenNetIds.has(nid)) continue;
      seenNetIds.add(nid);
      const net = netById.get(nid);
      if (!net) continue;
      chGenKw += net.generationKw;
      chDemandKw += net.demandKw;
      chStoredFe += net.storedEnergy;
      if (net.generationKw > 0 || net.storedEnergy > 0) {
        donorNetIds.push(nid);
      }
      if (net.demandKw > 0) {
        receiverNetIds.push(nid);
      }
    }

    const totalSurplusGenKw = Math.max(0, chGenKw - chDemandKw);
    const activeBridgedGenKw = nodes.length >= 2 ? Math.min(chGenKw, chDemandKw) : 0;

    wirelessChannels[ch] = {
      channelId: ch,
      nodeCount: nodes.length,
      donorNetIds,
      receiverNetIds,
      totalGenKw: chGenKw,
      totalDemandKw: chDemandKw,
      totalSurplusGenKw,
      totalStoredFe: Math.round(chStoredFe),
      transferredGenKw: activeBridgedGenKw,
      transferredBatteryFePerSec:
        nodes.length >= 2 && chDemandKw > chGenKw && chStoredFe > 0
          ? Math.min(Math.round(chStoredFe), (chDemandKw - chGenKw) * 20)
          : 0,
    };
  }

  return {
    networks,
    machinePowered,
    machineNetworkId,
    cablePowered,
    totalGenKw,
    totalDemandKw,
    totalStoredEnergy: Math.round(totalStoredEnergy),
    totalMaxEnergy: Math.round(totalMaxEnergy),
    hasOnlineMeNetwork,
    wirelessBatteryTransfers: [],
    wirelessChannels,
  };
}

/**
 * Advances all placed FTB machines by 1 second (1 Hz factory simulation tick):
 * - Firewood Boilers burn Split Firewood Bundles (or auto-pull from ME Storage / connected Splitters)
 * - Powah! Reactors generate passive thermo FE/t + high-output Nitro FE/t when fueled with Blazegold/Certus
 * - Forestry Multifarms automatically harvest Wood Logs, Split Firewood, and Leaves
 * - Firewood Splitters split 1 Wood Log -> 4+ Split Firewood Bundles + Sawdust
 * - Mekanism Digital Miners excavate raw ores with Auxiliary Sieve multiplication
 * - Ender IO SAG Mills crush 1 Raw Ore -> 2 to 5 Crushed Ore Clumps
 * - Ender IO Alloy Smelters smelt Crushed Clumps -> Ingots and fuse FTB Alloys & AE2 Processors
 * - AE2 Molecular Assemblers auto-craft any recipe from ME Storage
 * - Just Dire Block Automators synthesize Cobblestone, Sand, and Wood Logs
 */
export function tickMachinesOneSecond(
  seed: number,
  machines: PlacedMachine[],
  cables: string[],
  storageInventory: Partial<Record<ResourceItemId, number>>,
  solarEfficiency: number,
  boilerFuelBurnMultiplier: number = 1,
  deltas?: Record<string, WorldVoxelDelta>,
  chestInventories?: Record<string, Partial<Record<ResourceItemId, number>>>,
  ownerInventory?: Partial<Record<ResourceItemId, number>>,
  ownerUid?: string,
  worldOwnerId?: string,
  ae2Patterns?: Ae2PatternEntry[],
  ae2CraftQueue?: Ae2CraftJob[],
  claims?: LandClaim12x12[],
  _fluxNetworks?: FluxNetworkChannel[]
): {
  machines: PlacedMachine[];
  storageInventory: Partial<Record<ResourceItemId, number>>;
  chestInventories: Record<string, Partial<Record<ResourceItemId, number>>>;
  playerInventory: Partial<Record<ResourceItemId, number>>;
  playerInventoryChanged: boolean;
  ae2CraftQueue: Ae2CraftJob[];
  ae2QueueChanged: boolean;
  generatedEmcDelta: number;
  wirelessChargeFeDelta: number;
  forceLoadedMachines: number;
  grid: PowerGridSnapshot;
} {
  let generatedEmcDelta = 0;
  let wirelessChargeFeDelta = 0;
  let forceLoadedMachines = 0;
  const nextStorage: Partial<Record<ResourceItemId, number>> = { ...storageInventory };
  const nextPlayerInv: Partial<Record<ResourceItemId, number>> = ownerInventory
    ? { ...ownerInventory }
    : {};
  let playerInventoryChanged = false;
  let nextAe2Queue: Ae2CraftJob[] = Array.isArray(ae2CraftQueue)
    ? ae2CraftQueue.map((j) => ({ ...j }))
    : [];
  let ae2QueueChanged = false;
  const nextChests: Record<string, Partial<Record<ResourceItemId, number>>> = {};
  if (chestInventories) {
    for (const [k, inv] of Object.entries(chestInventories)) {
      nextChests[k] = { ...inv };
    }
  }
  const cloned: PlacedMachine[] = machines.map((m) => ({
    ...m,
    augments: m.augments ? [...m.augments] : [],
    outputBuffer: { ...m.outputBuffer },
    containerInventory: m.containerInventory ? { ...m.containerInventory } : undefined,
    beeSlots: m.beeSlots ? [...m.beeSlots] : undefined,
    singularityProgress: m.singularityProgress ? { ...m.singularityProgress } : undefined,
    smelteryFluids: m.smelteryFluids ? { ...m.smelteryFluids } : undefined,
  }));
  if (claims && claims.length > 0) {
    for (const m of cloned) {
      if (isChunkForceLoadedAt(claims, m.x, m.z)) {
        forceLoadedMachines += 1;
      }
    }
  }
  const redstonePowered = deltas ? computeRedstonePoweredCoords(deltas) : new Set<string>();
  const machineAtCoord = new Map<string, PlacedMachine>();
  const machineAtDimCoord = new Map<string, PlacedMachine>();
  const tesseractsByChannel = new Map<string, PlacedMachine[]>();
  for (const m of cloned) {
    const dim = m.dimensionId || 'overworld';
    const ck = voxelKey(m.x, m.y, m.z);
    machineAtCoord.set(ck, m);
    machineAtDimCoord.set(`${dim}|${ck}`, m);
    if (m.enabled && normalizeMachineKind(m.kind) === 'ender_tesseract') {
      const ch = m.fluxChannelId || 'flux_main';
      const list = tesseractsByChannel.get(ch) || [];
      list.push(m);
      tesseractsByChannel.set(ch, list);
    }
  }

  // Detect whether solar panels exist on the world grid & are degraded by weather/night,
  // increasing backup load on coal/firewood-fired boilers.
  const hasSolarPanels = cloned.some((m) => normalizeMachineKind(m.kind) === 'solar_array' && m.enabled);
  const weatherBackupPenalty = Math.max(1, boilerFuelBurnMultiplier);
  const solarBackupLoadBonus = hasSolarPanels && solarEfficiency < 0.7 ? 0.2 : 0;
  const effectiveBoilerBurnRate = Number((weatherBackupPenalty + solarBackupLoadBonus).toFixed(2));
  const boilerTargetBuffer = weatherBackupPenalty > 1 ? 6 : 4;

  // 1. Pre-advance Coal/Firewood Boiler, Powah! Reactor, Fission Reactor & Steam Turbine + clear phantom buffers
  for (const m of cloned) {
    const normKind = normalizeMachineKind(m.kind);
    if (!isPowerStorageDeviceKind(normKind)) {
      m.storedEnergy = 0;
    }
    if (!m.enabled) {
      if (isGeneratorMachineKind(normKind)) {
        m.storedEnergy = 0;
      }
      if (normKind === 'steam_turbine') {
        m.turbineRpm = 0;
        m.progress = 0;
      }
      continue;
    }
    if (normKind === 'firewood_boiler') {
      // Auto-refuel from ME storage if coalBuffer is low (pulls deeper reserves during rain/fog)
      if (m.coalBuffer < boilerTargetBuffer) {
        if ((nextStorage.coal || 0) > 0 && weatherBackupPenalty > 1) {
          nextStorage.coal = (nextStorage.coal || 1) - 1;
          if (nextStorage.coal <= 0) delete nextStorage.coal;
          m.coalBuffer += 1;
        } else if ((nextStorage.firewood_bundle || 0) > 0) {
          nextStorage.firewood_bundle = (nextStorage.firewood_bundle || 1) - 1;
          if (nextStorage.firewood_bundle <= 0) delete nextStorage.firewood_bundle;
          m.coalBuffer += 1;
        } else if ((nextStorage.coal || 0) > 0) {
          nextStorage.coal = (nextStorage.coal || 1) - 1;
          if (nextStorage.coal <= 0) delete nextStorage.coal;
          m.coalBuffer += 1;
        }
      }
      if (m.coalFuelSeconds > 0) {
        m.coalFuelSeconds = Math.max(0, Number((m.coalFuelSeconds - effectiveBoilerBurnRate).toFixed(2)));
      }
      if (m.coalFuelSeconds <= 0 && m.coalBuffer > 0) {
        m.coalBuffer -= 1;
        m.coalFuelSeconds = COAL_BURN_SECONDS_PER_UNIT;
      }
    } else if (normKind === 'powah_reactor') {
      if (m.coalBuffer < 2) {
        if ((nextStorage.blazegold_ingot || 0) > 0) {
          nextStorage.blazegold_ingot = (nextStorage.blazegold_ingot || 1) - 1;
          if (nextStorage.blazegold_ingot <= 0) delete nextStorage.blazegold_ingot;
          m.coalBuffer += 1;
        } else if ((nextStorage.certus_quartz || 0) > 0) {
          nextStorage.certus_quartz = (nextStorage.certus_quartz || 1) - 1;
          if (nextStorage.certus_quartz <= 0) delete nextStorage.certus_quartz;
          m.coalBuffer += 1;
        }
      }
      if (m.coalFuelSeconds > 0) {
        m.coalFuelSeconds = Math.max(0, m.coalFuelSeconds - 1);
      }
      if (m.coalFuelSeconds <= 0 && m.coalBuffer > 0) {
        m.coalBuffer -= 1;
        m.coalFuelSeconds = 90;
      }
    } else if (normKind === 'fission_reactor') {
      const nowMs = Date.now();
      const scrammed = (m.scramLockedUntilMs || 0) > nowMs;
      if (!scrammed && m.coalBuffer < 2 && (nextStorage.uranium_fuel_rod || 0) > 0) {
        nextStorage.uranium_fuel_rod = (nextStorage.uranium_fuel_rod || 1) - 1;
        if (nextStorage.uranium_fuel_rod <= 0) delete nextStorage.uranium_fuel_rod;
        m.coalBuffer += 1;
      }
      if (!scrammed) {
        const rodPct = Math.max(0, Math.min(100, m.controlRodPct ?? 50));
        const burnRate = ((100 - rodPct) / 100) * (m.overdriveEnabled ? 1.35 : 1);
        if (m.coalFuelSeconds > 0 && burnRate > 0) {
          m.coalFuelSeconds = Math.max(0, Number((m.coalFuelSeconds - burnRate).toFixed(2)));
        }
        if (m.coalFuelSeconds <= 0 && m.coalBuffer > 0 && burnRate > 0) {
          m.coalBuffer -= 1;
          m.coalFuelSeconds = 120;
        }
      }
    } else if (normKind === 'steam_turbine') {
      const steamIn = m.fluidKind === 'steam' ? m.fluidMb || 0 : 0;
      const curRpm = m.turbineRpm || 0;
      if (steamIn >= 120) {
        const consume = Math.min(steamIn, 600);
        m.fluidMb = Math.max(0, steamIn - consume);
        const targetRpm = Math.min(2400, Math.round((consume / 600) * 2400));
        m.turbineRpm = Math.round(curRpm + (targetRpm - curRpm) * 0.28);
      } else {
        m.fluidMb = 0;
        m.turbineRpm = Math.max(0, Math.round(curRpm * 0.35 - 300));
      }
      m.progress = Math.round(((m.turbineRpm || 0) / 2400) * 100);
    }

    if (isGeneratorMachineKind(normKind)) {
      const stats = getMachineEffectiveFeStats(m, solarEfficiency);
      if (stats.genFe <= 0) {
        m.storedEnergy = 0;
      }
    }
  }

  const grid = evaluatePowerGrid(cloned, cables, solarEfficiency);
  const byId = new Map<string, PlacedMachine>(cloned.map((m) => [m.id, m]));

  const addOutput = (m: PlacedMachine, netHasMe: boolean, itemId: ResourceItemId, qty: number) => {
    if (qty <= 0) return;
    const aug = getMachineAugmentMultipliers(m.augments);
    if (netHasMe || aug.hasMeBus) {
      nextStorage[itemId] = (nextStorage[itemId] || 0) + qty;
    } else {
      m.outputBuffer[itemId] = (m.outputBuffer[itemId] || 0) + qty;
    }
  };

  for (const net of grid.networks) {
    const netMachines: PlacedMachine[] = [];
    for (const id of net.machineIds) {
      const found = byId.get(id);
      if (found) netMachines.push(found);
    }

    // 2. Update Flux Capacitor Banks & active generator buffers
    const batteries = netMachines.filter((m) => {
      if (!m.enabled) return false;
      const k = normalizeMachineKind(m.kind);
      if (k === 'flux_battery') return true;
      if (isGeneratorMachineKind(k)) {
        return getMachineEffectiveFeStats(m, solarEfficiency).genFe > 0;
      }
      return false;
    });
    for (const b of batteries) {
      b.maxEnergy = getMachineEffectiveFeStats(b, solarEfficiency).maxEnergy;
    }

    // Convert per-tick GF/t difference into 1-second (20-tick) energy delta
    const netDeltaPerSec = (net.generationKw - net.demandKw) * 20;
    if (batteries.length > 0 && netDeltaPerSec > 0) {
      let remainingCharge = netDeltaPerSec;
      for (let pass = 0; pass < 4 && remainingCharge > 0.5; pass++) {
        const receptive = batteries.filter((b) => b.storedEnergy < b.maxEnergy);
        if (receptive.length === 0) break;
        const share = remainingCharge / receptive.length;
        for (const b of receptive) {
          const room = Math.max(0, b.maxEnergy - b.storedEnergy);
          const add = Math.min(room, share);
          b.storedEnergy = Math.min(b.maxEnergy, Math.round(b.storedEnergy + add));
          remainingCharge -= add;
        }
      }
    } else if (batteries.length > 0 && netDeltaPerSec < 0) {
      let remainingDeficit = Math.abs(netDeltaPerSec);
      for (let pass = 0; pass < 4 && remainingDeficit > 0.5; pass++) {
        const available = batteries.filter((b) => b.storedEnergy > 0);
        if (available.length === 0) break;
        const share = remainingDeficit / available.length;
        for (const b of available) {
          const take = Math.min(b.storedEnergy, share);
          b.storedEnergy = Math.max(0, Math.round(b.storedEnergy - take));
          remainingDeficit -= take;
        }
      }
    }

    const netHasMe = Boolean(net.hasMeController);

    const canPullFromOwnerBag = (m: PlacedMachine): boolean => {
      if (!ownerInventory) return false;
      if (!ownerUid) return true;
      if (m.ownerId) return m.ownerId === ownerUid;
      return !worldOwnerId || worldOwnerId === ownerUid;
    };

    // Helper to count an item available in machine input buffer, adjacent chests,
    // Base Storage / Omni-Vault, connected machine outputBuffers, or owner's Backpack.
    const countAvailableInput = (m: PlacedMachine, itemId: ResourceItemId): number => {
      let total = (m.containerInventory?.[itemId] || 0) + (nextStorage[itemId] || 0);
      for (const [dx, dy, dz] of NEIGHBOR_DIRS) {
        const nk = voxelKey(m.x + dx, m.y + dy, m.z + dz);
        if (deltas?.[nk]?.kind === 'chest' && nextChests[nk]) {
          total += nextChests[nk][itemId] || 0;
        }
      }
      for (const peer of netMachines) {
        total += peer.outputBuffer[itemId] || 0;
      }
      if (canPullFromOwnerBag(m)) {
        total += nextPlayerInv[itemId] || 0;
      }
      return total;
    };

    // Helper to pull an item from machine input buffer, adjacent chests, Base Storage / Omni-Vault,
    // connected machine outputBuffers, or owner's Backpack as final fallback.
    const pullInput = (m: PlacedMachine, itemId: ResourceItemId, qty: number): boolean => {
      if (qty <= 0) return true;
      if (countAvailableInput(m, itemId) < qty) return false;

      let rem = qty;
      if (m.containerInventory && (m.containerInventory[itemId] || 0) > 0) {
        const avail = m.containerInventory[itemId] || 0;
        const take = Math.min(rem, avail);
        m.containerInventory[itemId] = avail - take;
        if ((m.containerInventory[itemId] || 0) <= 0) delete m.containerInventory[itemId];
        rem -= take;
      }
      if (rem > 0) {
        for (const [dx, dy, dz] of NEIGHBOR_DIRS) {
          if (rem <= 0) break;
          const nk = voxelKey(m.x + dx, m.y + dy, m.z + dz);
          if (deltas?.[nk]?.kind === 'chest' && nextChests[nk]) {
            const avail = nextChests[nk][itemId] || 0;
            if (avail <= 0) continue;
            const take = Math.min(rem, avail);
            nextChests[nk][itemId] = avail - take;
            if ((nextChests[nk][itemId] || 0) <= 0) delete nextChests[nk][itemId];
            rem -= take;
          }
        }
      }
      if (rem > 0 && (nextStorage[itemId] || 0) > 0) {
        const take = Math.min(rem, nextStorage[itemId] || 0);
        nextStorage[itemId] = (nextStorage[itemId] || 0) - take;
        if ((nextStorage[itemId] || 0) <= 0) delete nextStorage[itemId];
        rem -= take;
      }
      if (rem > 0) {
        for (const peer of netMachines) {
          const avail = peer.outputBuffer[itemId] || 0;
          if (avail <= 0) continue;
          const take = Math.min(rem, avail);
          peer.outputBuffer[itemId] = avail - take;
          if ((peer.outputBuffer[itemId] || 0) <= 0) delete peer.outputBuffer[itemId];
          rem -= take;
          if (rem <= 0) break;
        }
      }
      if (rem > 0 && canPullFromOwnerBag(m) && (nextPlayerInv[itemId] || 0) > 0) {
        const take = Math.min(rem, nextPlayerInv[itemId] || 0);
        nextPlayerInv[itemId] = (nextPlayerInv[itemId] || 0) - take;
        if ((nextPlayerInv[itemId] || 0) <= 0) delete nextPlayerInv[itemId];
        playerInventoryChanged = true;
        rem -= take;
      }
      return rem <= 0;
    };

    // Atomic multi-input check + pull (aggregates duplicate itemIds safely)
    const tryPullRecipeInputs = (
      m: PlacedMachine,
      reqs: { itemId: ResourceItemId; qty: number }[]
    ): boolean => {
      const needed = new Map<ResourceItemId, number>();
      for (const req of reqs) {
        if (req.qty <= 0) continue;
        needed.set(req.itemId, (needed.get(req.itemId) || 0) + req.qty);
      }
      for (const [itemId, qty] of needed.entries()) {
        if (countAvailableInput(m, itemId) < qty) return false;
      }
      for (const [itemId, qty] of needed.entries()) {
        pullInput(m, itemId, qty);
      }
      return true;
    };

    const tryPullSmeltRecipe = (
      m: PlacedMachine,
      rec: {
        inputId: ResourceItemId;
        inputQty: number;
        secondaryInputId?: ResourceItemId;
        secondaryInputQty?: number;
      }
    ): boolean => {
      const reqs: { itemId: ResourceItemId; qty: number }[] = [
        { itemId: rec.inputId, qty: rec.inputQty },
      ];
      if (rec.secondaryInputId) {
        reqs.push({ itemId: rec.secondaryInputId, qty: rec.secondaryInputQty || 1 });
      }
      return tryPullRecipeInputs(m, reqs);
    };

    const brownoutScale =
      !net.powered && net.generationKw > 0 && net.demandKw > net.generationKw
        ? Math.max(0.25, net.generationKw / net.demandKw)
        : 1;

    // 3. Advance Powered FTB Machines
    for (const m of netMachines) {
      if (!grid.machinePowered[m.id]) continue;
      const normKind = normalizeMachineKind(m.kind);
      const spec = MACHINE_SPECS[normKind];
      if (!spec) continue;
      const aug = getMachineAugmentMultipliers(m.augments);
      const rawStep = (100 / Math.max(1, spec.cycleSeconds)) * aug.speedMult;
      const effectiveScale = spec.consumeKw > 0 ? brownoutScale : 1;
      const stepPct = Math.min(100, Math.max(5, Math.round(rawStep * effectiveScale)));

      if (normKind === 'forestry_multifarm') {
        m.progress += stepPct;
        if (m.progress >= 100) {
          m.progress = 0;
          m.mineCursor += 1;
          addOutput(m, netHasMe, 'wood_log', 2 + aug.yieldBonus);
          addOutput(m, netHasMe, 'firewood_bundle', 1 + aug.yieldBonus);
          if (m.mineCursor % 2 === 0) {
            addOutput(m, netHasMe, 'leaves', 1);
          }
        }
      } else if (normKind === 'firewood_splitter') {
        const recipe =
          FIREWOOD_SPLITTER_RECIPES.find((r) => r.id === m.selectedRecipeId) ??
          FIREWOOD_SPLITTER_RECIPES[0]!;
        m.progress += stepPct;
        if (m.progress >= 100) {
          if (tryPullSmeltRecipe(m, recipe)) {
            m.progress = 0;
            m.mineCursor += 1;
            addOutput(m, netHasMe, recipe.outputId, recipe.outputQty + aug.yieldBonus);
            if (recipe.bonusOutputId && recipe.bonusOutputQty) {
              addOutput(m, netHasMe, recipe.bonusOutputId, recipe.bonusOutputQty);
            }
          } else {
            m.progress = 95;
          }
        }
      } else if (normKind === 'digital_miner') {
        m.progress += stepPct;
        if (m.progress >= 100) {
          m.progress = 0;
          m.mineCursor += 1;
          const drop = sampleAutoMinerDrop(seed, m.x, m.z, m.mineCursor);
          addOutput(m, netHasMe, drop, 1 + aug.yieldBonus);
        }
      } else if (normKind === 'sag_mill') {
        const explicit = m.selectedRecipeId
          ? SAG_MILL_RECIPES.find((r) => r.id === m.selectedRecipeId) ?? null
          : null;
        m.progress += stepPct;
        if (m.progress >= 100) {
          let activeRecipe = explicit;
          let pulled = activeRecipe ? tryPullSmeltRecipe(m, activeRecipe) : false;
          // Only auto-scan other recipes when in Auto-Scan mode (selectedRecipeId === null)
          if (!explicit && !pulled) {
            for (const candidate of SAG_MILL_RECIPES) {
              if (tryPullSmeltRecipe(m, candidate)) {
                activeRecipe = candidate;
                pulled = true;
                break;
              }
            }
          }
          if (pulled && activeRecipe) {
            m.progress = 0;
            m.mineCursor += 1;
            addOutput(m, netHasMe, activeRecipe.outputId, activeRecipe.outputQty + aug.yieldBonus);
          } else {
            m.progress = 95;
          }
        }
      } else if (normKind === 'ic2_macerator') {
        m.progress += stepPct;
        if (m.progress >= 100) {
          let produced = false;
          if (tryPullRecipeInputs(m, [{ itemId: 'draconium_ore', qty: 1 }])) {
            addOutput(m, netHasMe, 'draconium_dust', 2 + aug.yieldBonus);
            produced = true;
          } else if (tryPullRecipeInputs(m, [{ itemId: 'iron_ore', qty: 1 }])) {
            addOutput(m, netHasMe, 'clump_iron', 2 + aug.yieldBonus);
            produced = true;
          } else if (tryPullRecipeInputs(m, [{ itemId: 'copper_ore', qty: 1 }])) {
            addOutput(m, netHasMe, 'clump_copper', 2 + aug.yieldBonus);
            produced = true;
          } else if (tryPullRecipeInputs(m, [{ itemId: 'gold_ore', qty: 1 }])) {
            addOutput(m, netHasMe, 'clump_gold', 2 + aug.yieldBonus);
            produced = true;
          } else {
            for (const candidate of SAG_MILL_RECIPES) {
              if (tryPullSmeltRecipe(m, candidate)) {
                addOutput(m, netHasMe, candidate.outputId, candidate.outputQty + aug.yieldBonus);
                produced = true;
                break;
              }
            }
          }
          if (produced) {
            m.progress = 0;
            m.mineCursor += 1;
          } else {
            m.progress = 95;
          }
        }
      } else if (normKind === 'ic2_compressor') {
        m.progress += stepPct;
        if (m.progress >= 100) {
          let produced = false;
          if (tryPullRecipeInputs(m, [{ itemId: 'uu_matter', qty: 4 }])) {
            addOutput(m, netHasMe, 'iridium_plate', 1 + aug.yieldBonus);
            produced = true;
          } else if (tryPullRecipeInputs(m, [{ itemId: 'rubber_resin', qty: 2 }])) {
            addOutput(m, netHasMe, 'rubber_bar', 2 + aug.yieldBonus);
            produced = true;
          } else if (tryPullRecipeInputs(m, [{ itemId: 'iron_ingot', qty: 2 }, { itemId: 'coal', qty: 2 }])) {
            addOutput(m, netHasMe, 'steel_plate', 1 + aug.yieldBonus);
            produced = true;
          }
          if (produced) {
            m.progress = 0;
            m.mineCursor += 1;
          } else {
            m.progress = 95;
          }
        }
      } else if (normKind === 'ic2_mass_fabricator') {
        m.progress += stepPct;
        if (m.progress >= 100) {
          m.progress = 0;
          m.mineCursor += 1;
          addOutput(m, netHasMe, 'uu_matter', 1 + aug.yieldBonus);
        }
      } else if (normKind === 'gt_blast_furnace') {
        m.progress += stepPct;
        if (m.progress >= 100) {
          let produced = false;
          if (
            tryPullRecipeInputs(m, [
              { itemId: 'steel_plate', qty: 2 },
              { itemId: 'uranium_ore', qty: 1 },
            ])
          ) {
            addOutput(m, netHasMe, 'titanium_ingot', 1 + aug.yieldBonus);
            produced = true;
          } else if (
            tryPullRecipeInputs(m, [
              { itemId: 'iron_ingot', qty: 2 },
              { itemId: 'coal', qty: 2 },
            ])
          ) {
            addOutput(m, netHasMe, 'steel_plate', 2 + aug.yieldBonus);
            produced = true;
          } else if (tryPullRecipeInputs(m, [{ itemId: 'draconium_dust', qty: 1 }])) {
            addOutput(m, netHasMe, 'draconium_ingot', 1 + aug.yieldBonus);
            produced = true;
          }
          if (produced) {
            m.progress = 0;
            m.mineCursor += 1;
          } else {
            m.progress = 95;
          }
        }
      } else if (normKind === 'thaumic_crucible') {
        m.progress += stepPct;
        if (m.progress >= 100) {
          let produced = false;
          if (
            tryPullRecipeInputs(m, [
              { itemId: 'vis_shard', qty: 2 },
              { itemId: 'iron_ingot', qty: 1 },
            ])
          ) {
            addOutput(m, netHasMe, 'thaumium_ingot', 1 + aug.yieldBonus);
            produced = true;
          } else if (
            tryPullRecipeInputs(m, [
              { itemId: 'vis_shard', qty: 1 },
              { itemId: 'coal', qty: 2 },
            ])
          ) {
            addOutput(m, netHasMe, 'nitor', 1 + aug.yieldBonus);
            produced = true;
          }
          if (produced) {
            m.progress = 0;
            m.mineCursor += 1;
          } else {
            m.progress = 95;
          }
        }
      } else if (normKind === 'draconic_fusion_core') {
        m.progress += stepPct;
        if (m.progress >= 100) {
          let produced = false;
          if (
            tryPullRecipeInputs(m, [
              { itemId: 'draconium_ingot', qty: 4 },
              { itemId: 'dragon_heart', qty: 1 },
            ])
          ) {
            addOutput(m, netHasMe, 'awakened_draconium', 4 + aug.yieldBonus);
            produced = true;
          } else if (
            tryPullRecipeInputs(m, [
              { itemId: 'draconium_ingot', qty: 4 },
              { itemId: 'diamond', qty: 1 },
            ])
          ) {
            addOutput(m, netHasMe, 'draconic_core', 1 + aug.yieldBonus);
            produced = true;
          }
          if (produced) {
            m.progress = 0;
            m.mineCursor += 1;
          } else {
            m.progress = 95;
          }
        }
      } else if (normKind === 'alloy_smelter') {
        const explicit = m.selectedRecipeId
          ? SMELT_RECIPES.find((r) => r.id === m.selectedRecipeId) ?? null
          : null;
        m.progress += stepPct;
        if (m.progress >= 100) {
          let activeRecipe = explicit;
          let ok = activeRecipe ? tryPullSmeltRecipe(m, activeRecipe) : false;
          if (!explicit && !ok) {
            for (const candidate of SMELT_RECIPES) {
              // Do not auto-consume timber logs in Auto-Scan mode
              if (candidate.id === 'kiln_treated_planks') continue;
              if (tryPullSmeltRecipe(m, candidate)) {
                activeRecipe = candidate;
                ok = true;
                break;
              }
            }
          }
          if (ok && activeRecipe) {
            m.progress = 0;
            m.mineCursor += 1;
            addOutput(m, netHasMe, activeRecipe.outputId, activeRecipe.outputQty + aug.yieldBonus);
          } else {
            m.progress = 95;
          }
        }
      } else if (normKind === 'molecular_assembler') {
        const recipe = m.selectedRecipeId ? findAutocraftRecipe(m.selectedRecipeId) : undefined;
        if (recipe) {
          m.progress += stepPct;
          if (m.progress >= 100) {
            if (tryPullRecipeInputs(m, recipe.inputs)) {
              m.progress = 0;
              m.mineCursor += 1;
              addOutput(
                m,
                Boolean(netHasMe || grid.hasOnlineMeNetwork),
                recipe.outputId,
                recipe.outputQty
              );
            } else {
              m.progress = 95;
            }
          }
        }
      } else if (normKind === 'dire_automator') {
        m.progress += stepPct;
        if (m.progress >= 100) {
          m.progress = 0;
          m.mineCursor += 1;
          addOutput(m, netHasMe, 'cobblestone', 2 + aug.yieldBonus);
          addOutput(m, netHasMe, 'sand', 1);
          if (m.mineCursor % 2 === 0) {
            addOutput(m, netHasMe, 'wood_log', 1);
          }
        }
      } else if (normKind === 'mana_condenser') {
        m.progress += stepPct;
        m.manaStored = Math.min(1000, (m.manaStored || 0) + 12);
        if (m.progress >= 100) {
          m.progress = 0;
          m.mineCursor += 1;
          addOutput(m, netHasMe, 'mana_crystal', 1 + aug.yieldBonus);
        }
      } else if (normKind === 'botany_pot') {
        m.progress += stepPct;
        if (m.progress >= 100) {
          m.progress = 0;
          m.mineCursor += 1;
          addOutput(m, netHasMe, 'mystic_herb', 2 + aug.yieldBonus);
          if (m.mineCursor % 2 === 0) {
            addOutput(m, netHasMe, m.mineCursor % 4 === 0 ? 'potato' : 'wheat', 1);
          }
          if (m.mineCursor % 4 === 0) {
            addOutput(m, netHasMe, 'mana_crystal', 1);
          }
        }
      } else if (normKind === 'auto_cooker') {
        const explicit = m.selectedRecipeId
          ? AUTO_COOKER_RECIPES.find((r) => r.id === m.selectedRecipeId) ?? null
          : null;
        m.progress += stepPct;
        if (m.progress >= 100) {
          let activeRecipe = explicit;
          let cooked = activeRecipe ? tryPullSmeltRecipe(m, activeRecipe) : false;
          if (!explicit && !cooked) {
            for (const cand of AUTO_COOKER_RECIPES) {
              if (tryPullSmeltRecipe(m, cand)) {
                activeRecipe = cand;
                cooked = true;
                break;
              }
            }
          }
          if (cooked && activeRecipe) {
            m.progress = 0;
            m.mineCursor += 1;
            const outQty = activeRecipe.outputQty + aug.yieldBonus;
            // Deposit freshly cooked meals straight into Base Storage so workers auto-eat them!
            nextStorage[activeRecipe.outputId] = (nextStorage[activeRecipe.outputId] || 0) + outQty;
          } else {
            m.progress = 95;
          }
        }
      } else if (normKind === 'enrichment_chamber') {
        const explicit = m.selectedRecipeId
          ? ENRICHMENT_RECIPES.find((r) => r.id === m.selectedRecipeId) ?? null
          : null;
        m.progress += stepPct;
        if (m.progress >= 100) {
          let activeRecipe = explicit;
          let pulled = activeRecipe ? tryPullSmeltRecipe(m, activeRecipe) : false;
          if (!explicit && !pulled) {
            for (const cand of ENRICHMENT_RECIPES) {
              if (tryPullSmeltRecipe(m, cand)) {
                activeRecipe = cand;
                pulled = true;
                break;
              }
            }
          }
          if (pulled && activeRecipe) {
            m.progress = 0;
            m.mineCursor += 1;
            addOutput(m, netHasMe, activeRecipe.outputId, activeRecipe.outputQty + aug.yieldBonus);
          } else {
            m.progress = 95;
          }
        }
      } else if (
        normKind === 'alchemical_brewer' ||
        normKind === 'runic_infuser' ||
        normKind === 'soul_extractor'
      ) {
        const table =
          normKind === 'alchemical_brewer'
            ? ALCHEMICAL_RECIPES
            : normKind === 'runic_infuser'
              ? RUNIC_RECIPES
              : SOUL_RECIPES;
        const explicit = m.selectedRecipeId
          ? table.find((r) => r.id === m.selectedRecipeId) ?? null
          : null;
        m.progress += stepPct;
        if (m.progress >= 100) {
          let activeRec = explicit;
          let ok = activeRec ? tryPullSmeltRecipe(m, activeRec) : false;
          if (!explicit && !ok) {
            for (const cand of table) {
              if (tryPullSmeltRecipe(m, cand)) {
                activeRec = cand;
                ok = true;
                break;
              }
            }
          }
          if (ok && activeRec) {
            m.progress = 0;
            m.mineCursor += 1;
            addOutput(m, netHasMe, activeRec.outputId, activeRec.outputQty + aug.yieldBonus);
          } else {
            m.progress = 95;
          }
        }
      } else if (normKind === 'laser_quarry') {
        m.progress += stepPct;
        if (m.progress >= 100) {
          m.progress = 0;
          m.mineCursor += 1;
          const roll = Math.abs((seed * 31 + m.x * 17 + m.z * 23 + m.mineCursor * 13) % 100);
          let drop: ResourceItemId = 'cobblestone';
          if (roll < 26) drop = 'cobblestone';
          else if (roll < 40) drop = 'stone';
          else if (roll < 52) drop = 'coal';
          else if (roll < 64) drop = 'iron_ore';
          else if (roll < 74) drop = 'copper_ore';
          else if (roll < 82) drop = 'redstone';
          else if (roll < 88) drop = 'lapis_lazuli';
          else if (roll < 93) drop = 'gold_ore';
          else if (roll < 97) drop = 'diamond';
          else drop = 'obsidian';
          addOutput(m, netHasMe, drop, 1 + aug.yieldBonus);
        }
      } else if (normKind === 'tree_harvester') {
        m.progress += stepPct;
        if (m.progress >= 100) {
          m.progress = 0;
          m.mineCursor += 1;
          addOutput(m, netHasMe, 'wood_log', 3 + aug.yieldBonus);
          if (m.mineCursor % 2 === 0) addOutput(m, netHasMe, 'oak_sapling', 1);
          if (m.mineCursor % 3 === 0) addOutput(m, netHasMe, 'apple', 1);
          addOutput(m, netHasMe, 'leaves', 2);
        }
      } else if (normKind === 'mob_grinder') {
        // Count nearby cursed_earth blocks within 4 blocks to boost mob farm output
        let hasCursedEarth = false;
        if (deltas) {
          for (let dx = -4; dx <= 4 && !hasCursedEarth; dx++) {
            for (let dz = -4; dz <= 4 && !hasCursedEarth; dz++) {
              for (let dy = -2; dy <= 1; dy++) {
                const dk = voxelKey(m.x + dx, m.y + dy, m.z + dz);
                if (deltas[dk]?.kind === 'cursed_earth') {
                  hasCursedEarth = true;
                  break;
                }
              }
            }
          }
        }
        const cursedMult = hasCursedEarth ? 2 : 1;
        m.progress += Math.min(100, stepPct * cursedMult);
        if (m.progress >= 100) {
          m.progress = 0;
          m.mineCursor += 1;
          const lootPool: ResourceItemId[] = ['bone', 'string', 'gunpowder', 'monster_essence'];
          const pick = lootPool[m.mineCursor % lootPool.length]!;
          addOutput(m, netHasMe, pick, (1 + aug.yieldBonus) * cursedMult);
          if (hasCursedEarth && m.mineCursor % 3 === 0) {
            addOutput(m, netHasMe, 'monster_essence', 1);
          }
        }
      } else if (normKind === 'crucible') {
        // Check heat source directly underneath (torch, lava, fire, or burning firewood_boiler)
        const belowKey = voxelKey(m.x, m.y - 1, m.z);
        const belowDelta = deltas?.[belowKey];
        const belowKind = belowDelta
          ? belowDelta.kind
          : getSkyblockVoxelAt(seed, m.x, m.y - 1, m.z);
        const belowMachine = machineAtCoord.get(belowKey);
        const heatMult =
          belowKind === 'lava'
            ? 3
            : belowKind === 'fire' ||
                (belowMachine && normalizeMachineKind(belowMachine.kind) === 'firewood_boiler')
              ? 2
              : belowKind === 'torch'
                ? 1
                : 0;
        // Auto-pull cobblestone from adjacent Cobble Generator / Hopper or ME network if buffer is empty
        if (m.coalBuffer <= 0) {
          for (const [dx, dy, dz] of NEIGHBOR_DIRS) {
            const neighbor = machineAtCoord.get(voxelKey(m.x + dx, m.y + dy, m.z + dz));
            if (neighbor && neighbor.id !== m.id && (neighbor.outputBuffer.cobblestone || 0) > 0) {
              neighbor.outputBuffer.cobblestone = (neighbor.outputBuffer.cobblestone || 1) - 1;
              if ((neighbor.outputBuffer.cobblestone || 0) <= 0) {
                delete neighbor.outputBuffer.cobblestone;
              }
              m.coalBuffer += 1;
              break;
            }
          }
          if (m.coalBuffer <= 0 && netHasMe && (nextStorage.cobblestone || 0) > 0) {
            nextStorage.cobblestone = (nextStorage.cobblestone || 1) - 1;
            if ((nextStorage.cobblestone || 0) <= 0) delete nextStorage.cobblestone;
            m.coalBuffer += 1;
          }
        }
        const maxFluid = m.maxFluidMb || 4000;
        const currentMb = m.fluidMb || 0;
        if (heatMult > 0 && m.coalBuffer > 0 && currentMb + 250 <= maxFluid) {
          m.progress += Math.min(100, 35 * heatMult);
          if (m.progress >= 100) {
            m.progress = 0;
            m.coalBuffer -= 1;
            m.fluidKind = 'lava';
            m.fluidMb = Math.min(maxFluid, currentMb + 250);
            m.maxFluidMb = maxFluid;
          }
        } else if (m.coalBuffer <= 0) {
          m.progress = 0;
        }
      } else if (normKind === 'oak_barrel') {
        // Ex Nihilo Oak Barrel: finishes 100% compost into Dirt, or passively collects rainwater if empty
        if ((m.compostPct || 0) >= 100) {
          m.compostPct = 0;
          addOutput(m, false, 'dirt', 1);
        } else if ((m.compostPct || 0) === 0 && (!m.fluidKind || m.fluidKind === 'water')) {
          const maxF = m.maxFluidMb || 1000;
          if ((m.fluidMb || 0) < maxF) {
            m.fluidKind = 'water';
            m.maxFluidMb = maxF;
            m.fluidMb = Math.min(maxF, (m.fluidMb || 0) + (solarEfficiency < 0.7 ? 120 : 40));
          }
        }
      } else if (normKind === 'stone_barrel') {
        if (!m.maxFluidMb) m.maxFluidMb = 1000;
      } else if (normKind === 'cobble_generator') {
        const tierIdx = Math.max(0, Math.min(3, (m.cobbleGenTier || 1) - 1));
        const rate = COBBLE_GEN_TIERS[tierIdx]?.cobblePerSec ?? 1;
        m.progress = 100;
        m.mineCursor += 1;
        // Cap local buffer at 256 if not connected to ME so it stays clean
        const curCobble = m.outputBuffer.cobblestone || 0;
        if (netHasMe || curCobble < 256) {
          addOutput(m, netHasMe, 'cobblestone', rate);
        }
      } else if (normKind === 'auto_hammer') {
        const target = m.hammerTarget || 'gravel';
        const stages: ResourceItemId[] =
          target === 'dust'
            ? ['sand', 'gravel', 'cobblestone']
            : target === 'sand'
              ? ['gravel', 'cobblestone']
              : ['cobblestone'];
        const crushOut = (src: ResourceItemId): ResourceItemId =>
          src === 'cobblestone' ? 'gravel' : src === 'gravel' ? 'sand' : 'dust';

        m.progress += stepPct;
        if (m.progress >= 100) {
          let consumed: ResourceItemId | null = null;
          // 1) Pull from adjacent cobble_generator or auto_hammer outputBuffer
          for (const [dx, dy, dz] of NEIGHBOR_DIRS) {
            if (consumed) break;
            const neighbor = machineAtCoord.get(voxelKey(m.x + dx, m.y + dy, m.z + dz));
            if (!neighbor || neighbor.id === m.id) continue;
            for (const s of stages) {
              if ((neighbor.outputBuffer[s] || 0) > 0) {
                neighbor.outputBuffer[s] = (neighbor.outputBuffer[s] || 1) - 1;
                if ((neighbor.outputBuffer[s] || 0) <= 0) delete neighbor.outputBuffer[s];
                consumed = s;
                break;
              }
            }
          }
          // 2) Pull from ME Storage if available
          if (!consumed) {
            for (const s of stages) {
              if ((nextStorage[s] || 0) > 0) {
                nextStorage[s] = (nextStorage[s] || 1) - 1;
                if ((nextStorage[s] || 0) <= 0) delete nextStorage[s];
                consumed = s;
                break;
              }
            }
          }
          if (consumed) {
            m.progress = 0;
            m.mineCursor += 1;
            const outId = crushOut(consumed);
            addOutput(m, netHasMe, outId, 1 + aug.yieldBonus);
          } else {
            m.progress = 95;
          }
        }
      } else if (normKind === 'auto_sieve') {
        const mesh = m.meshTier || 'string';
        const meshSpec = SIEVE_MESH_SPECS[mesh] || SIEVE_MESH_SPECS.string;
        const desiredInput: SieveInputKind = m.sieveInputKind || 'gravel';
        const candidates: SieveInputKind[] = [
          desiredInput,
          'gravel',
          'sand',
          'dust',
          'soul_sand',
          'crushed_netherrack',
          'dirt',
        ];
        m.progress += Math.min(100, stepPct * meshSpec.speedMult);
        if (m.progress >= 100) {
          let pulled: SieveInputKind | null = null;
          // Pull from adjacent auto_hammer / cobble_generator / hopper first
          for (const [dx, dy, dz] of NEIGHBOR_DIRS) {
            if (pulled) break;
            const neighbor = machineAtCoord.get(voxelKey(m.x + dx, m.y + dy, m.z + dz));
            if (!neighbor || neighbor.id === m.id) continue;
            for (const cand of candidates) {
              if ((neighbor.outputBuffer[cand] || 0) > 0) {
                neighbor.outputBuffer[cand] = (neighbor.outputBuffer[cand] || 1) - 1;
                if ((neighbor.outputBuffer[cand] || 0) <= 0) delete neighbor.outputBuffer[cand];
                pulled = cand;
                break;
              }
            }
          }
          if (!pulled) {
            for (const cand of candidates) {
              if ((nextStorage[cand] || 0) > 0) {
                nextStorage[cand] = (nextStorage[cand] || 1) - 1;
                if ((nextStorage[cand] || 0) <= 0) delete nextStorage[cand];
                pulled = cand;
                break;
              }
            }
          }
          if (pulled) {
            m.progress = 0;
            m.mineCursor += 1;
            const drops = rollSieveDrops(pulled, mesh, seed + m.mineCursor * 37 + m.x * 13, aug.yieldBonus);
            for (const [dropId, qty] of Object.entries(drops)) {
              if (qty && qty > 0) {
                addOutput(m, netHasMe, dropId as ResourceItemId, qty);
              }
            }
          } else {
            m.progress = 95;
          }
        }
      } else if (normKind === 'bonsai_pot') {
        const saplingId =
          m.bonsaiSaplingId && BONSAI_SAPLING_SPECS[m.bonsaiSaplingId]
            ? m.bonsaiSaplingId
            : 'oak_sapling';
        const soilTier =
          m.bonsaiSoilTier && BONSAI_SOIL_SPECS[m.bonsaiSoilTier] ? m.bonsaiSoilTier : 'dirt';
        const sapSpec = BONSAI_SAPLING_SPECS[saplingId] || BONSAI_SAPLING_SPECS.oak_sapling;
        const soilSpec = BONSAI_SOIL_SPECS[soilTier] || BONSAI_SOIL_SPECS.dirt;
        // Count nearby powered growth_accelerators within 4 blocks (up to 4x!)
        let accelMult = 1;
        for (const other of cloned) {
          if (
            other.enabled &&
            normalizeMachineKind(other.kind) === 'growth_accelerator' &&
            grid.machinePowered[other.id] &&
            Math.hypot(other.x - m.x, other.z - m.z) <= 4.5 &&
            Math.abs(other.y - m.y) <= 2
          ) {
            accelMult = Math.min(4, accelMult + 0.75);
          }
        }
        m.progress += Math.min(100, stepPct * soilSpec.speedMult * accelMult);
        if (m.progress >= 100) {
          m.progress = 0;
          m.mineCursor += 1;
          addOutput(m, netHasMe, sapSpec.primaryDrop, sapSpec.primaryQty + soilSpec.yieldBonus + aug.yieldBonus);
          addOutput(m, netHasMe, sapSpec.secondaryDrop, sapSpec.secondaryQty);
          if (m.mineCursor % 2 === 0) {
            addOutput(m, netHasMe, sapSpec.bonusDrop, 1);
          }
          if (saplingId === 'oak_sapling' && m.mineCursor % 3 === 0) {
            addOutput(m, netHasMe, 'apple', 1);
          }
        }
      } else if (normKind === 'water_pump') {
        m.fluidKind = 'water';
        m.maxFluidMb = 8000;
        m.fluidMb = Math.min(8000, (m.fluidMb || 0) + Math.round(600 * aug.speedMult));
        m.fluidOutKind = 'brine';
        m.fluidOutMb = Math.min(8000, (m.fluidOutMb || 0) + Math.round(300 * aug.speedMult));
        m.progress = Math.round(((m.fluidMb || 0) / 8000) * 100);
      } else if (
        normKind === 'purification_chamber' ||
        normKind === 'chemical_washer' ||
        normKind === 'crystal_dissolver'
      ) {
        const fluidNeeded = normKind === 'purification_chamber' ? 0 : normKind === 'chemical_washer' ? 250 : 400;
        const hasFluid = fluidNeeded === 0 || (m.fluidMb || 0) >= fluidNeeded;
        const table =
          normKind === 'purification_chamber'
            ? PURIFICATION_RECIPES
            : normKind === 'chemical_washer'
              ? CHEMICAL_WASHER_RECIPES
              : CRYSTAL_DISSOLVER_RECIPES;
        if (hasFluid) {
          m.progress += stepPct;
          if (m.progress >= 100) {
            const explicit = m.selectedRecipeId
              ? table.find((r) => r.id === m.selectedRecipeId) ?? null
              : null;
            let activeRec = explicit;
            let ok = activeRec ? tryPullSmeltRecipe(m, activeRec) : false;
            if (!explicit && !ok) {
              for (const cand of table) {
                if (tryPullSmeltRecipe(m, cand)) {
                  activeRec = cand;
                  ok = true;
                  break;
                }
              }
            }
            if (ok && activeRec) {
              if (fluidNeeded > 0) {
                m.fluidMb = Math.max(0, (m.fluidMb || 0) - fluidNeeded);
              }
              m.progress = 0;
              m.mineCursor += 1;
              addOutput(m, netHasMe, activeRec.outputId, activeRec.outputQty + aug.yieldBonus);
            } else {
              m.progress = 95;
            }
          }
        }
      } else if (normKind === 'fission_reactor') {
        const nowMs = Date.now();
        const scrammed = (m.scramLockedUntilMs || 0) > nowMs;
        const curTemp = m.coreTempC ?? 25;
        const rodPct = Math.max(0, Math.min(100, m.controlRodPct ?? 50));
        const burnFrac = scrammed ? 0 : ((100 - rodPct) / 100) * (m.overdriveEnabled ? 1.25 : 1);
        const isFueled = m.coalFuelSeconds > 0 || m.coalBuffer > 0;
        const coolantAvail = m.fluidKind === 'water' ? m.fluidMb || 0 : 0;

        if (!scrammed && isFueled && burnFrac > 0.02) {
          const coolantUse = Math.min(coolantAvail, Math.round(350 * burnFrac));
          m.fluidMb = Math.max(0, coolantAvail - coolantUse);
          const coolingRatio = coolantUse / Math.max(1, Math.round(350 * burnFrac));
          const heatGain = 65 * burnFrac * (1.25 - coolingRatio * 0.95);
          const nextTemp = Math.max(25, Math.min(1000, Math.round(curTemp + heatGain)));
          m.coreTempC = nextTemp;

          // Generate pressurized Steam into fluidOutMb
          const steamMade = Math.round(coolantUse * 1.45 + 120 * burnFrac);
          m.fluidOutKind = 'steam';
          m.fluidOutMb = Math.min(12000, (m.fluidOutMb || 0) + steamMade);

          // Accumulate Plutonium Waste
          m.wasteBuffer = (m.wasteBuffer || 0) + burnFrac * 0.25;
          if ((m.wasteBuffer || 0) >= 1) {
            const emit = Math.floor(m.wasteBuffer || 0);
            m.wasteBuffer = Number(((m.wasteBuffer || 0) - emit).toFixed(2));
            addOutput(m, netHasMe, 'plutonium_waste', emit);
          }

          // Reversible Auto-SCRAM safety interlock at 1,000 °C
          if (nextTemp >= 1000) {
            m.controlRodPct = 100;
            m.scramLockedUntilMs = nowMs + 30000;
            m.overdriveEnabled = false;
          }
          m.progress = Math.round(burnFrac * 100);
        } else {
          m.coreTempC = Math.max(25, Math.round(curTemp - 35));
          m.progress = 0;
        }
      } else if (normKind === 'growth_accelerator') {
        m.progress += stepPct;
        if (m.progress >= 100) {
          m.progress = 0;
          m.mineCursor += 1;
          addOutput(m, netHasMe, 'inferium_essence', 1 + aug.yieldBonus);
        }
      } else if (normKind === 'productive_apiary') {
        const slots = (m.beeSlots || []).filter(Boolean);
        if (slots.length > 0) {
          m.progress += stepPct;
          if (m.progress >= 100) {
            m.progress = 0;
            m.mineCursor += 1;
            for (const beeId of slots) {
              if (!beeId) continue;
              const bSpec = APIARY_BEE_SPECS[beeId];
              if (!bSpec) continue;
              addOutput(m, netHasMe, bSpec.primaryDrop, bSpec.primaryQty + aug.yieldBonus);
              if (bSpec.secondaryDrop && m.mineCursor % 2 === 0) {
                addOutput(m, netHasMe, bSpec.secondaryDrop, 1);
              }
            }
          }
        }
      } else if (normKind === 'void_ore_miner') {
        const tierSpec = VOID_MINER_TIERS[Math.max(0, Math.min(3, (m.voidTier || 1) - 1))];
        const tierSpeed = 1 + ((tierSpec?.tier || 1) - 1) * 0.25;
        m.progress += Math.min(100, stepPct * tierSpeed);
        if (m.progress >= 100) {
          m.progress = 0;
          m.mineCursor += 1;
          const lensSpec = m.voidLens ? VOID_LENS_SPECS[m.voidLens] : null;
          let pick: ResourceItemId = 'iron_ore';
          if (lensSpec && lensSpec.drops.length > 0) {
            const totalW = lensSpec.drops.reduce((acc, d) => acc + d.weight, 0);
            let roll = Math.abs(seed + m.mineCursor * 19 + m.x * 7) % Math.max(1, totalW);
            pick = lensSpec.drops[0]!.itemId;
            for (const entry of lensSpec.drops) {
              roll -= entry.weight;
              if (roll < 0) {
                pick = entry.itemId;
                break;
              }
            }
          } else {
            const fallbackPool: ResourceItemId[] = [
              'iron_ore',
              'gold_ore',
              'diamond',
              'uranium_ore',
              'crystal_ore',
              'inferium_essence',
            ];
            pick = fallbackPool[Math.abs(seed + m.mineCursor * 19 + m.x * 7) % fallbackPool.length]!;
          }
          addOutput(m, netHasMe, pick, (tierSpec?.yieldMult || 1) + aug.yieldBonus);
        }
      } else if (normKind === 'singularity_compressor') {
        const target: SingularityTargetId = m.singularityTarget || 'metallic_singularity';
        const sSpec = SINGULARITY_SPECS[target];
        if (!m.singularityProgress) m.singularityProgress = {};
        if (m.singularityAutoFeed && sSpec) {
          let budget = 25;
          for (const accepted of sSpec.acceptedInputs) {
            if (budget <= 0) break;
            const avail = nextStorage[accepted] || 0;
            if (avail > 0) {
              const take = Math.min(budget, avail);
              nextStorage[accepted] = avail - take;
              if ((nextStorage[accepted] || 0) <= 0) delete nextStorage[accepted];
              m.singularityProgress[target] = (m.singularityProgress[target] || 0) + take;
              budget -= take;
            }
          }
        }
        const curUnits = m.singularityProgress[target] || 0;
        if (sSpec && curUnits >= sSpec.requiredUnits) {
          m.singularityProgress[target] = curUnits - sSpec.requiredUnits;
          addOutput(m, netHasMe, target, 1);
        }
        m.progress = sSpec ? Math.min(100, Math.round(((m.singularityProgress[target] || 0) / sSpec.requiredUnits) * 100)) : 0;
      } else if (normKind === 'antimatter_synthesizer') {
        m.progress += stepPct;
        if (m.progress >= 100) {
          if ((nextStorage.plutonium_waste || 0) >= 4) {
            nextStorage.plutonium_waste = (nextStorage.plutonium_waste || 4) - 4;
            if ((nextStorage.plutonium_waste || 0) <= 0) delete nextStorage.plutonium_waste;
            m.progress = 0;
            m.mineCursor += 1;
            addOutput(m, netHasMe, 'antimatter_pellet', 1 + aug.yieldBonus);
          } else {
            m.progress = 95;
          }
        }
      } else if (normKind === 'creative_fluid_tank') {
        m.fluidKind = m.creativeFluidKind || 'water';
        m.maxFluidMb = 16000;
        m.fluidMb = 16000;
        m.progress = 100;
      } else if (normKind === 'creative_compressor') {
        const dupId = m.creativeDuplicateItemId;
        if (
          dupId &&
          dupId !== 'ftb_infinity_star' &&
          dupId !== 'creative_flux_cell' &&
          dupId !== 'creative_fluid_tank' &&
          dupId !== 'creative_compressor'
        ) {
          m.progress += 50;
          if (m.progress >= 100) {
            m.progress = 0;
            addOutput(m, netHasMe, dupId, 8);
          }
        }
      } else if (normKind === 'furnace') {
        // Authentic Vanilla Minecraft Furnace smelting tick
        const inputId = m.furnaceInputId;
        const inputQty = m.furnaceInputQty || 0;
        const smeltSpec = inputId
          ? VANILLA_FURNACE_SMELTS.find((s) => s.inputId === inputId)
          : undefined;
        if (m.coalFuelSeconds > 0) {
          m.coalFuelSeconds = Math.max(0, Number((m.coalFuelSeconds - 1).toFixed(2)));
        }
        if (smeltSpec && inputQty > 0) {
          if (m.coalFuelSeconds <= 0 && m.coalBuffer > 0) {
            m.coalBuffer -= 1;
            m.coalFuelSeconds = VANILLA_FURNACE_FUELS.coal || 80;
          }
          if (m.coalFuelSeconds > 0) {
            m.progress += Math.min(100, Math.round(100 / Math.max(1, smeltSpec.seconds || 4)));
            if (m.progress >= 100) {
              m.progress = 0;
              m.furnaceInputQty = Math.max(0, inputQty - 1);
              if (m.furnaceInputQty <= 0) m.furnaceInputId = undefined;
              addOutput(m, false, smeltSpec.outputId, smeltSpec.outputQty);
            }
          }
        } else {
          m.progress = 0;
        }
      } else if (normKind === 'emc_collector') {
        // ProjectE Energy Collector MK1-MK3 generates passive EMC from sunlight/glowstone!
        const tier = (m.collectorTier || 1) as 1 | 2 | 3;
        const tierSpec = EMC_COLLECTOR_TIERS[tier] || EMC_COLLECTOR_TIERS[1];
        const emcGain = Math.round(tierSpec.emcPerSec * Math.max(0.35, solarEfficiency));
        m.emcStored = (m.emcStored || 0) + emcGain;
        generatedEmcDelta += emcGain;
        m.progress = Math.min(100, Math.round(Math.max(0.35, solarEfficiency) * 100));
      } else if (normKind === 'smeltery_controller') {
        // Tinkers' Construct Smeltery automatic molten metal alloying when lava fuel is present
        if (m.smelteryFluids && (m.smelteryFuelMb || 0) > 0) {
          for (const alloy of SMELTERY_ALLOY_RECIPES) {
            const hasAll = alloy.inputs.every(
              (inp) => (m.smelteryFluids?.[inp.metalId] || 0) >= inp.mb
            );
            if (hasAll) {
              for (const inp of alloy.inputs) {
                m.smelteryFluids[inp.metalId] = Math.max(
                  0,
                  (m.smelteryFluids[inp.metalId] || 0) - inp.mb
                );
              }
              m.smelteryFluids[alloy.outputMetalId] =
                (m.smelteryFluids[alloy.outputMetalId] || 0) + alloy.outputMb;
              m.smelteryFuelMb = Math.max(0, (m.smelteryFuelMb || 0) - 25);
              break;
            }
          }
          const totalFluid = (Object.values(m.smelteryFluids) as (number | undefined)[]).reduce<number>(
            (sum, v) => sum + (v || 0),
            0
          );
          m.progress = Math.min(100, Math.round((totalFluid / 4608) * 100));
        }
      } else if (normKind === 'flux_controller') {
        // Wireless player Jetpack & Draconic gear charging across dimensions!
        if (grid.machinePowered[m.id]) {
          wirelessChargeFeDelta += 600;
          m.progress = 100;
        } else {
          m.progress = 0;
        }
      } else if (normKind === 'me_controller') {
        // Auto-import any items sitting in connected machine output hoppers into the ME Network / Omni-Vault!
        for (const peer of netMachines) {
          if (peer.id === m.id) continue;
          const peerKind = normalizeMachineKind(peer.kind);
          if (peerKind === 'hopper') continue;
          for (const [itemId, qty] of Object.entries(peer.outputBuffer)) {
            if (qty && qty > 0) {
              const id = itemId as ResourceItemId;
              nextStorage[id] = (nextStorage[id] || 0) + qty;
              delete peer.outputBuffer[id];
            }
          }
        }
      }
    }

    // 3b. Thermal Ender Tesseract Pass (runs whenever enabled, even on passive machine networks!)
    for (const m of netMachines) {
      const normKind = normalizeMachineKind(m.kind);
      if (normKind !== 'ender_tesseract') continue;
      if (!m.enabled) {
        m.progress = 0;
        continue;
      }
      const ch = m.fluxChannelId || 'flux_main';
      const chSummary = grid.wirelessChannels?.[ch];
      const hasLinkedPeer = (chSummary?.nodeCount || 0) >= 2;
      m.progress = grid.machinePowered[m.id] || hasLinkedPeer ? 100 : 35;

      // Check if any Tesseract on the same channel has an adjacent destination chest (when no ME controller is on the network)
      let remoteChestKey: string | null = null;
      if (!netHasMe) {
        const sameChTesseracts = tesseractsByChannel.get(ch) || [];
        const orderedPeers = [
          ...sameChTesseracts.filter((p) => p.id !== m.id),
          ...sameChTesseracts.filter((p) => p.id === m.id),
        ];
        for (const peerTess of orderedPeers) {
          for (const [dx, dy, dz] of NEIGHBOR_DIRS) {
            const ck = voxelKey(peerTess.x + dx, peerTess.y + dy, peerTess.z + dz);
            const d = deltas?.[ck];
            if (
              d &&
              d.kind === 'chest' &&
              (d.dimensionId || 'overworld') === (peerTess.dimensionId || 'overworld')
            ) {
              remoteChestKey = ck;
              break;
            }
          }
          if (remoteChestKey) break;
        }
      }

      // Beam outputs from connected machines into paired Tesseract chest or Omni-Vault
      for (const peer of netMachines) {
        if (peer.id === m.id) continue;
        const peerKind = normalizeMachineKind(peer.kind);
        if (peerKind === 'hopper') continue;
        for (const [itemId, qty] of Object.entries(peer.outputBuffer)) {
          if (qty && qty > 0) {
            const id = itemId as ResourceItemId;
            if (remoteChestKey) {
              if (!nextChests[remoteChestKey]) nextChests[remoteChestKey] = {};
              nextChests[remoteChestKey][id] = (nextChests[remoteChestKey][id] || 0) + qty;
            } else {
              nextStorage[id] = (nextStorage[id] || 0) + qty;
            }
            delete peer.outputBuffer[id];
          }
        }
      }
    }
  }

  // 4. Logistics Pass: Auto-Sorting Hoppers, Pressurized Item Pipes & Thermal Fluid Pipes
  for (const m of cloned) {
    if (!m.enabled) continue;
    const normKind = normalizeMachineKind(m.kind);
    const mKey = voxelKey(m.x, m.y, m.z);

    // Hoppers lock when receiving a Redstone signal (authentic Minecraft behavior!)
    if (normKind === 'hopper') {
      if (redstonePowered.has(mKey)) continue;
      if (!m.containerInventory) m.containerInventory = {};
      const filter = m.filterItemId || null;

      // 4a. Pull 1-4 items from adjacent machines' outputBuffer or chest above/around
      let pulledItem: ResourceItemId | null = null;
      let pulledQty = 0;

      const checkSourceDirs: readonly [number, number, number][] = [
        [0, 1, 0],
        [1, 0, 0],
        [-1, 0, 0],
        [0, 0, 1],
        [0, 0, -1],
      ];
      for (const [dx, dy, dz] of checkSourceDirs) {
        if (pulledItem) break;
        const sk = voxelKey(m.x + dx, m.y + dy, m.z + dz);
        const srcMachine = machineAtCoord.get(sk);
        if (
          srcMachine &&
          srcMachine.id !== m.id &&
          normalizeMachineKind(srcMachine.kind) !== 'hopper' &&
          normalizeMachineKind(srcMachine.kind) !== 'item_pipe' &&
          normalizeMachineKind(srcMachine.kind) !== 'fluid_pipe'
        ) {
          for (const [k, q] of Object.entries(srcMachine.outputBuffer)) {
            if (!q || q <= 0) continue;
            const id = k as ResourceItemId;
            if (filter && id !== filter) continue;
            const take = Math.min(4, q);
            srcMachine.outputBuffer[id] = q - take;
            if ((srcMachine.outputBuffer[id] || 0) <= 0) delete srcMachine.outputBuffer[id];
            pulledItem = id;
            pulledQty = take;
            break;
          }
        }
        // Pull from chest directly above the hopper
        if (!pulledItem && dy === 1 && deltas?.[sk]?.kind === 'chest' && nextChests[sk]) {
          for (const [k, q] of Object.entries(nextChests[sk])) {
            if (!q || q <= 0) continue;
            const id = k as ResourceItemId;
            if (filter && id !== filter) continue;
            const take = Math.min(4, q);
            nextChests[sk][id] = q - take;
            if ((nextChests[sk][id] || 0) <= 0) delete nextChests[sk][id];
            pulledItem = id;
            pulledQty = take;
            break;
          }
        }
      }

      if (pulledItem && pulledQty > 0) {
        m.containerInventory[pulledItem] = (m.containerInventory[pulledItem] || 0) + pulledQty;
      }

      // 4b. Push from hopper containerInventory through connected Item Pipes / Ender Tesseracts or into chest below/adjacent
      const entries = Object.entries(m.containerInventory).filter(([, q]) => (q || 0) > 0);
      if (entries.length > 0) {
        const [itemKey, avail] = entries[0]!;
        const itemId = itemKey as ResourceItemId;
        const moveQty = Math.min(4, avail || 0);
        if (moveQty > 0) {
          // BFS along item_pipe & Ender Tesseract links to find a destination chest, crucible (cobblestone), or ME controller
          const startDim = m.dimensionId || 'overworld';
          const visitedPipe = new Set<string>([`${startDim}|${mKey}`]);
          const qPipe: { x: number; y: number; z: number; dim: string }[] = [
            { x: m.x, y: m.y, z: m.z, dim: startDim },
          ];
          let delivered = false;
          let touchedTesseract = false;

          while (qPipe.length > 0 && !delivered) {
            const curr = qPipe.shift()!;
            for (const [dx, dy, dz] of NEIGHBOR_DIRS) {
              const nx = curr.x + dx;
              const ny = curr.y + dy;
              const nz = curr.z + dz;
              const nk = voxelKey(nx, ny, nz);
              const dimNk = `${curr.dim}|${nk}`;
              if (visitedPipe.has(dimNk)) continue;
              visitedPipe.add(dimNk);

              // Skip chest directly above the source hopper so we don't loop back into it
              if (
                curr.dim === startDim &&
                curr.x === m.x &&
                curr.y === m.y &&
                curr.z === m.z &&
                dy === 1 &&
                deltas?.[nk]?.kind === 'chest'
              ) {
                continue;
              }

              const nm = machineAtDimCoord.get(dimNk);
              if (nm && normalizeMachineKind(nm.kind) === 'item_pipe') {
                qPipe.push({ x: nx, y: ny, z: nz, dim: curr.dim });
                continue;
              }
              if (nm && nm.enabled && normalizeMachineKind(nm.kind) === 'ender_tesseract') {
                touchedTesseract = true;
                const ch = nm.fluxChannelId || 'flux_main';
                const peers = tesseractsByChannel.get(ch) || [];
                for (const peer of peers) {
                  if (peer.id === nm.id) continue;
                  const pDim = peer.dimensionId || 'overworld';
                  const pKey = `${pDim}|${voxelKey(peer.x, peer.y, peer.z)}`;
                  if (!visitedPipe.has(pKey)) {
                    visitedPipe.add(pKey);
                    qPipe.push({ x: peer.x, y: peer.y, z: peer.z, dim: pDim });
                  }
                }
                continue;
              }
              if (nm && normalizeMachineKind(nm.kind) === 'me_controller') {
                nextStorage[itemId] = (nextStorage[itemId] || 0) + moveQty;
                delivered = true;
                break;
              }
              if (nm && normalizeMachineKind(nm.kind) === 'crucible' && itemId === 'cobblestone' && nm.coalBuffer < 16) {
                nm.coalBuffer += moveQty;
                delivered = true;
                break;
              }
              const chestDelta = deltas?.[nk];
              if (chestDelta?.kind === 'chest' && (chestDelta.dimensionId || 'overworld') === curr.dim) {
                if (!nextChests[nk]) nextChests[nk] = {};
                nextChests[nk][itemId] = (nextChests[nk][itemId] || 0) + moveQty;
                delivered = true;
                break;
              }
            }
          }

          // If pushed into an Ender Tesseract with no remote chest/machine sink, beam directly into Omni-Vault
          if (!delivered && touchedTesseract) {
            nextStorage[itemId] = (nextStorage[itemId] || 0) + moveQty;
            delivered = true;
          }

          if (delivered) {
            m.containerInventory[itemId] = (m.containerInventory[itemId] || 0) - moveQty;
            if ((m.containerInventory[itemId] || 0) <= 0) delete m.containerInventory[itemId];
          }
        }
      }
    } else if (
      normKind === 'crucible' ||
      normKind === 'water_pump' ||
      normKind === 'fission_reactor' ||
      normKind === 'creative_fluid_tank'
    ) {
      // Multi-Fluid Pipe & Ender Tesseract Logistics Pass (Water, Brine, Steam, Witch Water & Lava)
      const transferFluid = (
        fluid: FluidType,
        availMb: number,
        consumeFn: (amt: number) => void
      ) => {
        if (availMb < 100) return;
        const startDim = m.dimensionId || 'overworld';
        const visitedFluid = new Set<string>([`${startDim}|${mKey}`]);
        const qFluid: { x: number; y: number; z: number; dim: string }[] = [
          { x: m.x, y: m.y, z: m.z, dim: startDim },
        ];
        let remaining = availMb;

        while (qFluid.length > 0 && remaining >= 100) {
          const curr = qFluid.shift()!;
          for (const [dx, dy, dz] of NEIGHBOR_DIRS) {
            const nx = curr.x + dx;
            const ny = curr.y + dy;
            const nz = curr.z + dz;
            const nk = voxelKey(nx, ny, nz);
            const dimNk = `${curr.dim}|${nk}`;
            if (visitedFluid.has(dimNk)) continue;
            visitedFluid.add(dimNk);
            const nm = machineAtDimCoord.get(dimNk);
            if (!nm || !nm.enabled) continue;
            const nKind = normalizeMachineKind(nm.kind);
            if (nKind === 'fluid_pipe' || nKind === 'pressurized_fluid_pipe') {
              nm.fluidKind = fluid;
              qFluid.push({ x: nx, y: ny, z: nz, dim: curr.dim });
            } else if (nKind === 'ender_tesseract') {
              nm.fluidKind = fluid;
              const ch = nm.fluxChannelId || 'flux_main';
              const peers = tesseractsByChannel.get(ch) || [];
              for (const peer of peers) {
                if (peer.id === nm.id) continue;
                const pDim = peer.dimensionId || 'overworld';
                const pKey = `${pDim}|${voxelKey(peer.x, peer.y, peer.z)}`;
                if (!visitedFluid.has(pKey)) {
                  visitedFluid.add(pKey);
                  peer.fluidKind = fluid;
                  qFluid.push({ x: peer.x, y: peer.y, z: peer.z, dim: pDim });
                }
              }
            } else if (nKind === 'fluid_tank') {
              const cap = nm.maxFluidMb || 64000;
              const need = cap - (nm.fluidMb || 0);
              if (need >= 100 && (!nm.fluidKind || (nm.fluidMb || 0) === 0 || nm.fluidKind === fluid)) {
                const send = Math.min(remaining, need, 1200);
                consumeFn(send);
                remaining -= send;
                nm.fluidKind = fluid;
                nm.maxFluidMb = cap;
                nm.fluidMb = Math.min(cap, (nm.fluidMb || 0) + send);
              }
            } else if (fluid === 'lava' && nKind === 'firewood_boiler' && nm.coalBuffer < 12 && remaining >= 250) {
              consumeFn(250);
              remaining -= 250;
              nm.coalBuffer += 2;
            } else if (fluid === 'water' && nKind === 'fission_reactor') {
              const cap = nm.maxFluidMb || 8000;
              const need = cap - (nm.fluidMb || 0);
              if (need >= 100) {
                const send = Math.min(remaining, need, 800);
                consumeFn(send);
                remaining -= send;
                nm.fluidKind = 'water';
                nm.maxFluidMb = cap;
                nm.fluidMb = Math.min(cap, (nm.fluidMb || 0) + send);
              }
            } else if (
              (fluid === 'brine' || fluid === 'water') &&
              (nKind === 'chemical_washer' || nKind === 'crystal_dissolver')
            ) {
              const cap = nm.maxFluidMb || 6000;
              const need = cap - (nm.fluidMb || 0);
              if (need >= 100) {
                const send = Math.min(remaining, need, 600);
                consumeFn(send);
                remaining -= send;
                nm.fluidKind = fluid;
                nm.maxFluidMb = cap;
                nm.fluidMb = Math.min(cap, (nm.fluidMb || 0) + send);
              }
            } else if (fluid === 'steam' && nKind === 'steam_turbine') {
              const cap = nm.maxFluidMb || 10000;
              const need = cap - (nm.fluidMb || 0);
              if (need >= 100) {
                const send = Math.min(remaining, need, 1200);
                consumeFn(send);
                remaining -= send;
                nm.fluidKind = 'steam';
                nm.maxFluidMb = cap;
                nm.fluidMb = Math.min(cap, (nm.fluidMb || 0) + send);
              }
            } else if (
              (fluid === 'water' || fluid === 'lava' || fluid === 'witch_water') &&
              (nKind === 'oak_barrel' || nKind === 'stone_barrel') &&
              !(nKind === 'oak_barrel' && fluid === 'lava')
            ) {
              const cap = nm.maxFluidMb || 1000;
              const need = cap - (nm.fluidMb || 0);
              if (need >= 100 && (!nm.fluidKind || nm.fluidKind === fluid)) {
                const send = Math.min(remaining, need, 500);
                consumeFn(send);
                remaining -= send;
                nm.fluidKind = fluid;
                nm.maxFluidMb = cap;
                nm.fluidMb = Math.min(cap, (nm.fluidMb || 0) + send);
              }
            }
          }
        }
      };

      if (normKind === 'crucible' && m.fluidKind === 'lava') {
        transferFluid('lava', m.fluidMb || 0, (amt) => {
          m.fluidMb = Math.max(0, (m.fluidMb || 0) - amt);
        });
      } else if (normKind === 'water_pump') {
        transferFluid('water', m.fluidMb || 0, (amt) => {
          m.fluidMb = Math.max(0, (m.fluidMb || 0) - amt);
        });
        transferFluid('brine', m.fluidOutMb || 0, (amt) => {
          m.fluidOutMb = Math.max(0, (m.fluidOutMb || 0) - amt);
        });
      } else if (normKind === 'fission_reactor' && m.fluidOutKind === 'steam') {
        transferFluid('steam', m.fluidOutMb || 0, (amt) => {
          m.fluidOutMb = Math.max(0, (m.fluidOutMb || 0) - amt);
        });
      } else if (normKind === 'creative_fluid_tank') {
        transferFluid(m.creativeFluidKind || 'water', 2000, () => {
          // Infinite source
        });
      }
    }
  }

  // 5. AE2 Pattern Autocrafting & Auto-Stock Execution Pass
  const poweredAssemblersList = cloned.filter(
    (m) =>
      m.enabled &&
      normalizeMachineKind(m.kind) === 'molecular_assembler' &&
      grid.machinePowered[m.id]
  );
  const poweredCpus = cloned.filter(
    (m) =>
      m.enabled &&
      normalizeMachineKind(m.kind) === 'me_crafting_cpu' &&
      grid.machinePowered[m.id]
  ).length;
  const poweredCoprocessors = cloned.filter(
    (m) =>
      m.enabled &&
      normalizeMachineKind(m.kind) === 'me_coprocessor' &&
      grid.machinePowered[m.id]
  ).length;
  const canRunAe2Autocraft = poweredAssemblersList.length > 0 || poweredCpus > 0;

  if (canRunAe2Autocraft) {
    const encodedPatternSet = new Set<string>((ae2Patterns || []).map((p) => p.recipeId));

    // Collect chests adjacent to any AE2 / ME node so autocrafting can also pull from linked chests
    const ae2ChestKeys = new Set<string>();
    const meNetworkIds = new Set(
      grid.networks.filter((n) => n.hasMeController).map((n) => n.id)
    );
    for (const m of cloned) {
      const nk = normalizeMachineKind(m.kind);
      if (
        nk === 'me_controller' ||
        nk === 'molecular_assembler' ||
        nk === 'me_storage_bus' ||
        nk === 'me_import_bus' ||
        nk === 'me_interface' ||
        nk === 'me_crafting_cpu'
      ) {
        for (const [dx, dy, dz] of NEIGHBOR_DIRS) {
          const ck = voxelKey(m.x + dx, m.y + dy, m.z + dz);
          if (nextChests[ck]) ae2ChestKeys.add(ck);
        }
      }
    }
    const ae2BufferMachines = cloned.filter((m) => {
      const nid = grid.machineNetworkId[m.id];
      return nid && meNetworkIds.has(nid);
    });

    const getAe2PoolCount = (itemId: ResourceItemId): number => {
      let total = nextStorage[itemId] || 0;
      for (const ck of ae2ChestKeys) {
        total += nextChests[ck]?.[itemId] || 0;
      }
      for (const m of ae2BufferMachines) {
        total += m.outputBuffer[itemId] || 0;
      }
      if (ownerInventory) {
        total += nextPlayerInv[itemId] || 0;
      }
      return total;
    };

    const deductFromAe2Pools = (itemId: ResourceItemId, qty: number): void => {
      let rem = qty;
      if (rem > 0 && (nextStorage[itemId] || 0) > 0) {
        const take = Math.min(rem, nextStorage[itemId] || 0);
        nextStorage[itemId] = (nextStorage[itemId] || 0) - take;
        if ((nextStorage[itemId] || 0) <= 0) delete nextStorage[itemId];
        rem -= take;
      }
      if (rem > 0) {
        for (const ck of ae2ChestKeys) {
          if (rem <= 0) break;
          const chest = nextChests[ck];
          if (!chest) continue;
          const avail = chest[itemId] || 0;
          if (avail <= 0) continue;
          const take = Math.min(rem, avail);
          chest[itemId] = avail - take;
          if ((chest[itemId] || 0) <= 0) delete chest[itemId];
          rem -= take;
        }
      }
      if (rem > 0) {
        for (const m of ae2BufferMachines) {
          if (rem <= 0) break;
          const avail = m.outputBuffer[itemId] || 0;
          if (avail <= 0) continue;
          const take = Math.min(rem, avail);
          m.outputBuffer[itemId] = avail - take;
          if ((m.outputBuffer[itemId] || 0) <= 0) delete m.outputBuffer[itemId];
          rem -= take;
        }
      }
      if (rem > 0 && ownerInventory && (nextPlayerInv[itemId] || 0) > 0) {
        const take = Math.min(rem, nextPlayerInv[itemId] || 0);
        nextPlayerInv[itemId] = (nextPlayerInv[itemId] || 0) - take;
        if ((nextPlayerInv[itemId] || 0) <= 0) delete nextPlayerInv[itemId];
        playerInventoryChanged = true;
        rem -= take;
      }
    };

    // Atomic recursive autocraft planner (up to depth 4) so missing sub-components are crafted on the fly
    const tryExecuteAe2Craft = (rec: NonNullable<ReturnType<typeof findAutocraftRecipe>>): boolean => {
      const virtualAvail = new Map<ResourceItemId, number>();
      const baseConsumed = new Map<ResourceItemId, number>();
      const surplusProduced = new Map<ResourceItemId, number>();

      const getVirtual = (id: ResourceItemId): number => {
        if (!virtualAvail.has(id)) {
          virtualAvail.set(id, getAe2PoolCount(id));
        }
        return virtualAvail.get(id) || 0;
      };

      const consumeVirtual = (
        id: ResourceItemId,
        qty: number,
        depth: number,
        visiting: Set<ResourceItemId>
      ): boolean => {
        if (qty <= 0) return true;
        const haveSurplus = surplusProduced.get(id) || 0;
        let need = qty;
        if (haveSurplus > 0) {
          const useS = Math.min(haveSurplus, need);
          surplusProduced.set(id, haveSurplus - useS);
          need -= useS;
        }
        if (need <= 0) return true;

        const havePool = getVirtual(id);
        if (havePool > 0) {
          const useP = Math.min(havePool, need);
          virtualAvail.set(id, havePool - useP);
          baseConsumed.set(id, (baseConsumed.get(id) || 0) + useP);
          need -= useP;
        }
        if (need <= 0) return true;

        // Attempt recursive sub-crafting for missing intermediate ingredients
        if (depth >= 4 || visiting.has(id)) return false;
        const subRec = findAutocraftRecipeByOutput(id, encodedPatternSet);
        if (!subRec || subRec.inputs.length === 0) return false;

        const nextVisiting = new Set(visiting);
        nextVisiting.add(id);
        const batches = Math.ceil(need / Math.max(1, subRec.outputQty));

        const aggSub = new Map<ResourceItemId, number>();
        for (const inp of subRec.inputs) {
          if (inp.qty <= 0) continue;
          aggSub.set(inp.itemId, (aggSub.get(inp.itemId) || 0) + inp.qty * batches);
        }
        for (const [subItemId, subQty] of aggSub.entries()) {
          if (!consumeVirtual(subItemId, subQty, depth + 1, nextVisiting)) {
            return false;
          }
        }
        const totalCrafted = batches * Math.max(1, subRec.outputQty);
        const excess = totalCrafted - need;
        if (excess > 0) {
          surplusProduced.set(id, (surplusProduced.get(id) || 0) + excess);
        }
        return true;
      };

      const rootVisiting = new Set<ResourceItemId>([rec.outputId]);
      const aggRoot = new Map<ResourceItemId, number>();
      for (const inp of rec.inputs) {
        if (inp.qty <= 0) continue;
        aggRoot.set(inp.itemId, (aggRoot.get(inp.itemId) || 0) + inp.qty);
      }
      for (const [itemId, qty] of aggRoot.entries()) {
        if (!consumeVirtual(itemId, qty, 0, rootVisiting)) {
          return false;
        }
      }

      // Commit all base deductions atomically
      for (const [itemId, qty] of baseConsumed.entries()) {
        if (qty > 0) deductFromAe2Pools(itemId, qty);
      }
      // Deposit target output + any leftover intermediate surplus into Omni-Vault Storage
      nextStorage[rec.outputId] = (nextStorage[rec.outputId] || 0) + rec.outputQty;
      for (const [itemId, qty] of surplusProduced.entries()) {
        if (qty > 0) {
          nextStorage[itemId] = (nextStorage[itemId] || 0) + qty;
        }
      }
      return true;
    };

    // 5a. Auto-Stock check on encoded AE2 patterns
    if (Array.isArray(ae2Patterns) && ae2Patterns.length > 0 && nextAe2Queue.length < 12) {
      for (const pat of ae2Patterns) {
        if (!pat.autoStockTarget || pat.autoStockTarget <= 0) continue;
        const rec = findAutocraftRecipe(pat.recipeId);
        if (!rec) continue;
        const currentStock = nextStorage[rec.outputId] || 0;
        if (
          currentStock < pat.autoStockTarget &&
          !nextAe2Queue.some((j) => j.recipeId === rec.id)
        ) {
          const shortfall = Math.min(
            16,
            Math.ceil((pat.autoStockTarget - currentStock) / Math.max(1, rec.outputQty))
          );
          if (shortfall > 0) {
            nextAe2Queue.push({
              id: `ae2_${rec.id}_${Date.now()}_${nextAe2Queue.length}`,
              recipeId: rec.id,
              remainingQty: shortfall,
              progressSec: 0,
            });
            ae2QueueChanged = true;
          }
        }
      }
    }

    // 5b. Execute active AE2 Craft Queue jobs (throughput scales with Assemblers, CPUs & Co-Processors)
    if (nextAe2Queue.length > 0) {
      let craftsBudget = Math.min(
        16,
        Math.max(1, poweredAssemblersList.length * 2 + poweredCpus * 2 + poweredCoprocessors * 2)
      );
      let executedAny = false;
      const updatedQueue: Ae2CraftJob[] = [];
      for (const job of nextAe2Queue) {
        if (craftsBudget <= 0) {
          updatedQueue.push(job);
          continue;
        }
        const rec = findAutocraftRecipe(job.recipeId);
        if (!rec) {
          ae2QueueChanged = true;
          continue;
        }
        while (craftsBudget > 0 && job.remainingQty > 0) {
          if (!tryExecuteAe2Craft(rec)) break;
          job.remainingQty -= 1;
          job.progressSec += 1;
          craftsBudget -= 1;
          executedAny = true;
          ae2QueueChanged = true;
        }
        if (job.remainingQty > 0) {
          updatedQueue.push(job);
        } else {
          ae2QueueChanged = true;
        }
      }
      nextAe2Queue = updatedQueue;

      // Animate Molecular Assemblers that are operating in AE2 Queue Mode
      if (executedAny) {
        for (const asm of poweredAssemblersList) {
          if (!asm.selectedRecipeId) {
            asm.progress = asm.progress >= 75 ? 25 : Math.min(100, asm.progress + 35);
            asm.mineCursor += 1;
          }
        }
      }
    }
  }

  const updatedGrid = evaluatePowerGrid(cloned, cables, solarEfficiency);
  return {
    machines: cloned,
    storageInventory: nextStorage,
    chestInventories: nextChests,
    playerInventory: nextPlayerInv,
    playerInventoryChanged,
    ae2CraftQueue: nextAe2Queue,
    ae2QueueChanged,
    generatedEmcDelta,
    wirelessChargeFeDelta,
    forceLoadedMachines,
    grid: updatedGrid,
  };
}
