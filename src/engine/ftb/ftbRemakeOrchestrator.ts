import { TURTLE_MACHINE_KINDS } from '../../data/ftbRemakeData';
import type {
  FtbRemakeSnapshot,
  PlacedMachine,
  ResourceItemId,
  WorldVoxelDelta,
} from '../../types/game';
import { evaluateAe2DeepNetwork, tickAe2DeepOneSecond } from './ae2DeepEngine';
import { evaluateBotaniaSummary, tickBotaniaOneSecond } from './botaniaEngine';
import { evaluateKineticNetworks, tickKineticMachinesOneSecond } from './kineticEngine';
import {
  evaluateReactorAndFluidState,
  tickReactorAndFluidsOneSecond,
} from './reactorFluidEngine';
import { evaluateRedstoneLogic, tickTurtlesOneSecond } from './turtleRedstoneEngine';

/**
 * Pure read-only evaluator used by React HUD & Overview modals so telemetry stays live
 * immediately when placing/configuring machines without waiting for the next 1 Hz tick.
 */
export function evaluateFtbRemakeSnapshot(
  machines: PlacedMachine[],
  voxelDeltas: Record<string, WorldVoxelDelta>,
  wirelessChannels: Record<string, boolean> = {},
  isRaining = false
): FtbRemakeSnapshot {
  const redstone = evaluateRedstoneLogic(machines, voxelDeltas, wirelessChannels);
  const kinetic = evaluateKineticNetworks(
    machines,
    voxelDeltas,
    redstone.poweredMachineIds,
    isRaining
  );
  const ae2 = evaluateAe2DeepNetwork(machines, redstone.poweredMachineIds);
  const botania = evaluateBotaniaSummary(machines);
  const reactorFluid = evaluateReactorAndFluidState(machines);

  const turtles = machines.filter((m) => TURTLE_MACHINE_KINDS.includes(m.kind));
  const activeTurtles = turtles.filter((t) => Boolean(t.turtleRunning && t.enabled)).length;

  return {
    kineticNetworks: kinetic.networks,
    machineKinetic: kinetic.machineKinetic,
    totalStressCapacity: kinetic.totalCapacity,
    totalStressLoad: kinetic.totalLoad,
    ae2: ae2.summary,
    machineAe2Channels: ae2.machineChannels,
    botania,
    reactors: reactorFluid.reactors,
    pressurizedFluidMb: reactorFluid.pressurizedFluidMb,
    activeTurtles,
    totalTurtles: turtles.length,
    wirelessRedstoneChannels: redstone.wirelessChannels,
    redstonePoweredMachineIds: redstone.poweredMachineIds,
    bonusFePerTick:
      kinetic.totalAlternatorFe + botania.fluxfieldFePerTick + reactorFluid.totalReactorFePerTick,
  };
}

/**
 * Runs all 5 FTB Remake simulation engines on a cloned mutable machine/storage batch
 * during the world's 1 Hz factory simulation tick.
 */
export function tickFtbRemakeSystemsOneSecond(
  machines: PlacedMachine[],
  storage: Partial<Record<ResourceItemId, number>>,
  chestInventories: Record<string, Partial<Record<ResourceItemId, number>>>,
  voxelDeltas: Record<string, WorldVoxelDelta>,
  wirelessChannels: Record<string, boolean> = {},
  isRaining = false
): FtbRemakeSnapshot {
  const redstone = evaluateRedstoneLogic(machines, voxelDeltas, wirelessChannels);
  const kinetic = tickKineticMachinesOneSecond(
    machines,
    storage,
    voxelDeltas,
    redstone.poweredMachineIds,
    isRaining
  );
  const ae2 = tickAe2DeepOneSecond(
    machines,
    storage,
    chestInventories,
    redstone.poweredMachineIds
  );
  const botania = tickBotaniaOneSecond(machines, storage, voxelDeltas, isRaining);
  const reactorFluid = tickReactorAndFluidsOneSecond(
    machines,
    storage,
    redstone.poweredMachineIds
  );
  const turtleCounts = tickTurtlesOneSecond(machines, storage, redstone.poweredMachineIds);

  return {
    kineticNetworks: kinetic.networks,
    machineKinetic: kinetic.machineKinetic,
    totalStressCapacity: kinetic.totalCapacity,
    totalStressLoad: kinetic.totalLoad,
    ae2: ae2.summary,
    machineAe2Channels: ae2.machineChannels,
    botania,
    reactors: reactorFluid.reactors,
    pressurizedFluidMb: reactorFluid.pressurizedFluidMb,
    activeTurtles: turtleCounts.activeTurtles,
    totalTurtles: turtleCounts.totalTurtles,
    wirelessRedstoneChannels: redstone.wirelessChannels,
    redstonePoweredMachineIds: redstone.poweredMachineIds,
    bonusFePerTick:
      kinetic.totalAlternatorFe + botania.fluxfieldFePerTick + reactorFluid.totalReactorFePerTick,
  };
}
