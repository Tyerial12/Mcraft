import type {
  CharacterProfile,
  FluidType,
  MachineKind,
  ResourceItemId,
  TurtleRole,
  WorldData,
} from '../types/game.ts';
import type { CraftRecipe, ItemMetadata, MachineSpec, SmeltRecipe } from './catalog.ts';

export type FtbRemakeSystemGroup =
  | 'create'
  | 'ae2_deep'
  | 'botania'
  | 'reactor_fluid'
  | 'turtle_redstone';

export const CREATE_MACHINE_KINDS: readonly MachineKind[] = [
  'waterwheel',
  'windmill_bearing',
  'kinetic_shaft',
  'cogwheel',
  'gearbox',
  'mechanical_press',
  'mechanical_mixer',
  'mechanical_belt',
  'deployer',
  'kinetic_alternator',
];

export const AE2_DEEP_MACHINE_KINDS: readonly MachineKind[] = [
  'me_glass_cable',
  'me_dense_cable',
  'me_import_bus',
  'me_export_bus',
  'me_storage_bus',
  'me_interface',
  'me_crafting_cpu',
  'me_coprocessor',
];

export const BOTANIA_MACHINE_KINDS: readonly MachineKind[] = [
  'mana_pool',
  'mana_spreader',
  'pure_daisy',
  'endoflame',
  'hydroangeas',
  'thermalily',
  'rosa_arcana',
  'botania_runic_altar',
  'terrasteel_plate',
  'mana_fluxfield',
];

export const REACTOR_FLUID_MACHINE_KINDS: readonly MachineKind[] = [
  'reactor_controller',
  'reactor_casing',
  'reactor_fuel_rod',
  'reactor_control_rod',
  'reactor_coolant_port',
  'pressurized_fluid_pipe',
  'fluid_tank',
];

export const TURTLE_MACHINE_KINDS: readonly MachineKind[] = [
  'mining_turtle',
  'farming_turtle',
  'builder_turtle',
  'crafter_turtle',
];

export const REDSTONE_LOGIC_MACHINE_KINDS: readonly MachineKind[] = [
  'redstone_repeater',
  'redstone_comparator',
  'redstone_clock',
  'wireless_redstone_tx',
  'wireless_redstone_rx',
];

export const ALL_FTB_REMAKE_MACHINE_KINDS = new Set<MachineKind>([
  ...CREATE_MACHINE_KINDS,
  ...AE2_DEEP_MACHINE_KINDS,
  ...BOTANIA_MACHINE_KINDS,
  ...REACTOR_FLUID_MACHINE_KINDS,
  ...TURTLE_MACHINE_KINDS,
  ...REDSTONE_LOGIC_MACHINE_KINDS,
]);

export function isFtbRemakeMachine(kind: MachineKind): boolean {
  return ALL_FTB_REMAKE_MACHINE_KINDS.has(kind);
}

export function getFtbRemakeSystemGroup(kind: MachineKind): FtbRemakeSystemGroup | null {
  if (CREATE_MACHINE_KINDS.includes(kind)) return 'create';
  if (AE2_DEEP_MACHINE_KINDS.includes(kind)) return 'ae2_deep';
  if (BOTANIA_MACHINE_KINDS.includes(kind)) return 'botania';
  if (REACTOR_FLUID_MACHINE_KINDS.includes(kind)) return 'reactor_fluid';
  if (TURTLE_MACHINE_KINDS.includes(kind) || REDSTONE_LOGIC_MACHINE_KINDS.includes(kind)) {
    return 'turtle_redstone';
  }
  return null;
}

export function getTurtleRoleForKind(kind: MachineKind): TurtleRole {
  if (kind === 'farming_turtle') return 'farming';
  if (kind === 'builder_turtle') return 'builder';
  if (kind === 'crafter_turtle') return 'crafter';
  return 'mining';
}

export const FLUID_DISPLAY_META: Record<
  FluidType,
  { label: string; color: string; accent: string }
> = {
  water: { label: 'Water', color: '#0284c7', accent: '#38bdf8' },
  lava: { label: 'Molten Lava', color: '#ea580c', accent: '#fb923c' },
  steam: { label: 'Pressurized Steam', color: '#cbd5e1', accent: '#f8fafc' },
  brine: { label: 'Concentrated Brine', color: '#ca8a04', accent: '#fde047' },
  witch_water: { label: 'Witch Water', color: '#7e22ce', accent: '#c084fc' },
  liquid_mana: { label: 'Liquid Mana', color: '#06b6d4', accent: '#67e8f9' },
  coolant: { label: 'Gelid Cryotheum', color: '#0ea5e9', accent: '#bae6fd' },
  nuclear_waste: { label: 'Nuclear Waste', color: '#65a30d', accent: '#bef264' },
};

// =============================================================================
// 1. MACHINE SPECS (Create, Deep AE2, Botania, Multiblock Reactors, Turtles & Redstone)
// =============================================================================

export const FTB_REMAKE_MACHINE_SPECS: Partial<Record<MachineKind, MachineSpec>> = {
  // --- CREATE KINETIC ENGINEERING ---
  waterwheel: {
    kind: 'waterwheel',
    name: 'Create Waterwheel',
    modSuite: 'Create Kinetic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 280,
    placeCostCoins: 0,
    description:
      'Generates 256 SU at 16 RPM continuously (512 SU near water). Connect shafts and cogwheels to drive Create machinery.',
  },
  windmill_bearing: {
    kind: 'windmill_bearing',
    name: 'Windmill Bearing',
    modSuite: 'Create Kinetic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 640,
    placeCostCoins: 0,
    description:
      'High-torque wind sail turbine generating 1,024 SU at 32 RPM (boosted in open sky & rain).',
  },
  kinetic_shaft: {
    kind: 'kinetic_shaft',
    name: 'Andesite Rotational Shaft',
    modSuite: 'Create Kinetic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 45,
    placeCostCoins: 0,
    description:
      'Transmits rotational RPM and Stress Units (SU) across connected Create machines without power loss.',
  },
  cogwheel: {
    kind: 'cogwheel',
    name: 'Brass Cogwheel',
    modSuite: 'Create Kinetic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 80,
    placeCostCoins: 0,
    description:
      'Meshes kinetic lines and steps up rotational speed (+16 RPM gear ratio) at proportional SU demand.',
  },
  gearbox: {
    kind: 'gearbox',
    name: 'Rotational Gearbox',
    modSuite: 'Create Kinetic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 160,
    placeCostCoins: 0,
    description:
      '6-way rotational relay hub that distributes kinetic RPM along X, Y, and Z factory branches.',
  },
  mechanical_press: {
    kind: 'mechanical_press',
    name: 'Mechanical Press',
    modSuite: 'Create Kinetic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 3,
    buyPrice: 480,
    placeCostCoins: 0,
    description:
      'Stamps ingots into Iron, Copper, and Brass Sheets using rotational stress (128 SU). Faster at higher RPM.',
  },
  mechanical_mixer: {
    kind: 'mechanical_mixer',
    name: 'Mechanical Mixer',
    modSuite: 'Create Kinetic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 4,
    buyPrice: 620,
    placeCostCoins: 0,
    description:
      'Blends Copper + Zinc into Brass Ingots, Andesite Alloy, and Cryotheum Dust using kinetic torque (192 SU).',
  },
  mechanical_belt: {
    kind: 'mechanical_belt',
    name: 'Mechanical Belt Conveyor',
    modSuite: 'Create Kinetic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 2,
    buyPrice: 140,
    placeCostCoins: 0,
    description:
      'Kinetic conveyor (32 SU) that moves crafted outputs from adjacent Create machines into nearby storage or chests.',
  },
  deployer: {
    kind: 'deployer',
    name: 'Brass Mechanical Deployer',
    modSuite: 'Create Kinetic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 4,
    buyPrice: 840,
    placeCostCoins: 0,
    description:
      'Sequenced-assembly mechanical hand (256 SU) that fabricates Precision Mechanisms and automated parts.',
  },
  kinetic_alternator: {
    kind: 'kinetic_alternator',
    name: 'Kinetic Alternator (SU → FE)',
    modSuite: 'Create Kinetic',
    generationKw: 180,
    consumeKw: 0,
    batteryCapacity: 12000,
    cycleSeconds: 1,
    buyPrice: 920,
    placeCostCoins: 0,
    description:
      'Cross-mod dynamo converting spare Create rotational Stress Units (SU) directly into Forge Energy (FE/t).',
  },

  // --- DEEP AE2 CHANNELS, BUSES & CRAFTING CPUS ---
  me_glass_cable: {
    kind: 'me_glass_cable',
    name: 'ME Fluix Glass Cable (8 ch)',
    modSuite: 'AE2 Deep',
    generationKw: 0,
    consumeKw: 2,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 95,
    placeCostCoins: 0,
    description:
      'Standard AE2 network conduit carrying up to 8 ME channels between controllers, buses, and Crafting CPUs.',
  },
  me_dense_cable: {
    kind: 'me_dense_cable',
    name: 'ME Dense Smart Cable (32 ch)',
    modSuite: 'AE2 Deep',
    generationKw: 0,
    consumeKw: 4,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 280,
    placeCostCoins: 0,
    description:
      'High-bandwidth AE2 backbone carrying up to 32 ME channels with live channel utilization diagnostics.',
  },
  me_import_bus: {
    kind: 'me_import_bus',
    name: 'ME Import Bus',
    modSuite: 'AE2 Deep',
    generationKw: 0,
    consumeKw: 8,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 440,
    placeCostCoins: 0,
    description:
      'Pulls items from adjacent chests, machines, and belts directly into digital ME Storage (1 channel).',
  },
  me_export_bus: {
    kind: 'me_export_bus',
    name: 'ME Export Bus',
    modSuite: 'AE2 Deep',
    generationKw: 0,
    consumeKw: 8,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 460,
    placeCostCoins: 0,
    description:
      'Pushes whitelisted items from ME Storage into adjacent machines or chests; supports Redstone Control (1 channel).',
  },
  me_storage_bus: {
    kind: 'me_storage_bus',
    name: 'ME Storage Bus',
    modSuite: 'AE2 Deep',
    generationKw: 0,
    consumeKw: 6,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 420,
    placeCostCoins: 0,
    description:
      'Mounts adjacent physical chests as live external partitions on your ME Network (1 channel).',
  },
  me_interface: {
    kind: 'me_interface',
    name: 'ME Pattern Interface',
    modSuite: 'AE2 Deep',
    generationKw: 0,
    consumeKw: 12,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 740,
    placeCostCoins: 0,
    description:
      'Bi-directional AE2 autocrafting hub bridging Molecular Assemblers and processing machines (1 channel).',
  },
  me_crafting_cpu: {
    kind: 'me_crafting_cpu',
    name: 'ME Crafting Storage CPU',
    modSuite: 'AE2 Deep',
    generationKw: 0,
    consumeKw: 16,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 1250,
    placeCostCoins: 0,
    description:
      'Dedicated AE2 autocrafting memory bank (1k–64k bytes) enabling multi-step recursive autocrafting (1 channel).',
  },
  me_coprocessor: {
    kind: 'me_coprocessor',
    name: 'ME Crafting Co-Processor',
    modSuite: 'AE2 Deep',
    generationKw: 0,
    consumeKw: 14,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 980,
    placeCostCoins: 0,
    description:
      'Accelerates parallel autocrafting throughput across connected ME Crafting CPUs (+1 concurrent batch per unit).',
  },

  // --- BOTANIA & ARCANE MAGIC-TECH ---
  mana_pool: {
    kind: 'mana_pool',
    name: 'Botania Mana Pool',
    modSuite: 'Botania Magic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 2,
    buyPrice: 520,
    placeCostCoins: 0,
    description:
      'Livingrock basin storing up to 100,000 Botanical Mana for infusing Manasteel, Mana Pearls, and Mana Diamonds.',
  },
  mana_spreader: {
    kind: 'mana_spreader',
    name: 'Livingwood Mana Spreader',
    modSuite: 'Botania Magic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 440,
    placeCostCoins: 0,
    description:
      'Collects Mana from nearby Generating Flora and fires luminous Mana Bursts into a bound Mana Pool.',
  },
  pure_daisy: {
    kind: 'pure_daisy',
    name: 'Pure Daisy',
    modSuite: 'Botania Magic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 6,
    buyPrice: 260,
    placeCostCoins: 0,
    description:
      'Purifies adjacent Wood Logs into Livingwood and Stone into Livingrock automatically.',
  },
  endoflame: {
    kind: 'endoflame',
    name: 'Endoflame Flora',
    modSuite: 'Botania Magic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 2,
    buyPrice: 320,
    placeCostCoins: 0,
    description:
      'Generating flower that burns Coal, Charcoal, or Firewood Bundles to emit 180 Mana/s into nearby Mana Spreaders.',
  },
  hydroangeas: {
    kind: 'hydroangeas',
    name: 'Hydroangeas Flora',
    modSuite: 'Botania Magic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 2,
    buyPrice: 360,
    placeCostCoins: 0,
    description:
      'Passive hydro-botanical flower that absorbs adjacent Water or Rain to generate 110 Mana/s cleanly.',
  },
  thermalily: {
    kind: 'thermalily',
    name: 'Thermalily Flora',
    modSuite: 'Botania Magic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 2,
    buyPrice: 740,
    placeCostCoins: 0,
    description:
      'High-output volcanic flower consuming Lava/Blaze fuel for huge 420 Mana/s bursts.',
  },
  rosa_arcana: {
    kind: 'rosa_arcana',
    name: 'Rosa Arcana',
    modSuite: 'Botania Magic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 2,
    buyPrice: 820,
    placeCostCoins: 0,
    description:
      'Arcane rose that draws ambient XP & Soul Energy to produce 280 Mana/s passively.',
  },
  botania_runic_altar: {
    kind: 'botania_runic_altar',
    name: 'Botania Runic Altar',
    modSuite: 'Botania Magic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 3,
    buyPrice: 920,
    placeCostCoins: 0,
    description:
      'Channels Mana from linked Mana Pools to forge Elemental Runes of Water, Fire, Earth, Air, and Mana.',
  },
  terrasteel_plate: {
    kind: 'terrasteel_plate',
    name: 'Terrestrial Agglomeration Plate',
    modSuite: 'Botania Magic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 4,
    buyPrice: 1850,
    placeCostCoins: 0,
    description:
      'Fuses Manasteel, Mana Pearl, and Mana Diamond with 25,000 Botanical Mana into radiant Terrasteel Ingots.',
  },
  mana_fluxfield: {
    kind: 'mana_fluxfield',
    name: 'Mana Fluxfield (Mana → FE)',
    modSuite: 'Botania Magic',
    generationKw: 320,
    consumeKw: 0,
    batteryCapacity: 24000,
    cycleSeconds: 1,
    buyPrice: 1280,
    placeCostCoins: 0,
    description:
      'Cross-mod magic-tech converter transforming Botanical Mana bursts directly into Forge Energy (FE/t).',
  },

  // --- 3D MULTIBLOCK REACTORS & PRESSURIZED FLUID PIPES ---
  reactor_controller: {
    kind: 'reactor_controller',
    name: 'Multiblock Reactor Controller',
    modSuite: 'Extreme Reactors',
    generationKw: 1200,
    consumeKw: 0,
    batteryCapacity: 180000,
    cycleSeconds: 1,
    buyPrice: 3600,
    placeCostCoins: 0,
    description:
      'Brain of a 3D modular reactor. Connect Casings, Fuel Rods, Control Rods & Coolant Ports for Passive FE or Active Steam.',
  },
  reactor_casing: {
    kind: 'reactor_casing',
    name: 'Reactor Structural Casing',
    modSuite: 'Extreme Reactors',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 220,
    placeCostCoins: 0,
    description:
      'Radiation-shielded graphite-steel hull block required to enclose and validate a 3D Multiblock Reactor.',
  },
  reactor_fuel_rod: {
    kind: 'reactor_fuel_rod',
    name: 'Yellorium Fuel Rod Column',
    modSuite: 'Extreme Reactors',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 680,
    placeCostCoins: 0,
    description:
      'Active nuclear core rod inside a Multiblock Reactor. Each rod multiplies FE/Steam output and thermal load.',
  },
  reactor_control_rod: {
    kind: 'reactor_control_rod',
    name: 'Reactor Control Rod Cap',
    modSuite: 'Extreme Reactors',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 540,
    placeCostCoins: 0,
    description:
      'Regulates neutron flux (0–100% insertion) and triggers instant thermal SCRAM shutdowns.',
  },
  reactor_coolant_port: {
    kind: 'reactor_coolant_port',
    name: 'Reactor Coolant & Steam Port',
    modSuite: 'Extreme Reactors',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 620,
    placeCostCoins: 0,
    description:
      'Injects Water or Gelid Cryotheum via Pressurized Fluid Pipes and exports Active Steam to Steam Turbines.',
  },
  pressurized_fluid_pipe: {
    kind: 'pressurized_fluid_pipe',
    name: 'Pressurized Fluid Pipe',
    modSuite: 'Extreme Reactors',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 120,
    placeCostCoins: 0,
    description:
      'High-pressure sealed conduit balancing Water, Lava, Steam, Coolant, Liquid Mana, and Nuclear Waste.',
  },
  fluid_tank: {
    kind: 'fluid_tank',
    name: 'Pressurized Fluid Tank (64B)',
    modSuite: 'Extreme Reactors',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 460,
    placeCostCoins: 0,
    description:
      'Stores up to 64,000 mB of any industrial or magical fluid with live gauge readout and pipe equalization.',
  },

  // --- COMPUTERCRAFT PROGRAMMABLE TURTLES & REDSTONE LOGIC ---
  mining_turtle: {
    kind: 'mining_turtle',
    name: 'ComputerCraft Mining Turtle',
    modSuite: 'ComputerCraft',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 1350,
    placeCostCoins: 0,
    description:
      'Programmable voxel robot with Visual Routines & Lua-style scripting (turtle.dig, forward, turnRight, drop).',
  },
  farming_turtle: {
    kind: 'farming_turtle',
    name: 'ComputerCraft Farming Turtle',
    modSuite: 'ComputerCraft',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 1180,
    placeCostCoins: 0,
    description:
      'Programmable agricultural turtle that patrols plots, harvests mature crops/herbs, and deposits into storage.',
  },
  builder_turtle: {
    kind: 'builder_turtle',
    name: 'ComputerCraft Builder Turtle',
    modSuite: 'ComputerCraft',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 1280,
    placeCostCoins: 0,
    description:
      'Programmable construction turtle executing platform, bridge, and wall blueprints from its internal inventory.',
  },
  crafter_turtle: {
    kind: 'crafter_turtle',
    name: 'ComputerCraft Crafter Turtle',
    modSuite: 'ComputerCraft',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 1420,
    placeCostCoins: 0,
    description:
      'Programmable logistics & crafting turtle running turtle.suck(), turtle.craft(), and redstone triggers.',
  },
  redstone_repeater: {
    kind: 'redstone_repeater',
    name: 'Redstone Repeater',
    modSuite: 'Redstone Logic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 90,
    placeCostCoins: 0,
    description:
      'Boosts and extends redstone logic signal strength across factory control circuits.',
  },
  redstone_comparator: {
    kind: 'redstone_comparator',
    name: 'Redstone Comparator',
    modSuite: 'Redstone Logic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 140,
    placeCostCoins: 0,
    description:
      'Emits redstone signal proportional to adjacent container, tank, battery, or mana pool fill level.',
  },
  redstone_clock: {
    kind: 'redstone_clock',
    name: 'Programmable Redstone Clock',
    modSuite: 'Redstone Logic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 190,
    placeCostCoins: 0,
    description:
      'Emits timed redstone pulses (1–10s interval) to automate Deployers, Buses, Turtles, and Wireless Links.',
  },
  wireless_redstone_tx: {
    kind: 'wireless_redstone_tx',
    name: 'Wireless Redstone Transmitter',
    modSuite: 'Redstone Logic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 360,
    placeCostCoins: 0,
    description:
      'Broadcasts a named Wireless Redstone Channel across your base whenever powered or toggled ON.',
  },
  wireless_redstone_rx: {
    kind: 'wireless_redstone_rx',
    name: 'Wireless Redstone Receiver',
    modSuite: 'Redstone Logic',
    generationKw: 0,
    consumeKw: 0,
    batteryCapacity: 0,
    cycleSeconds: 1,
    buyPrice: 360,
    placeCostCoins: 0,
    description:
      'Receives a named Wireless Redstone Channel and powers adjacent machines, lamps, buses, and turtles.',
  },
};

// =============================================================================
// 2. ITEMS METADATA (Materials + Placeable Machine Items)
// =============================================================================

export const FTB_REMAKE_ITEMS: Partial<Record<ResourceItemId, ItemMetadata>> = {
  // Create materials
  andesite_alloy: {
    id: 'andesite_alloy',
    name: 'Andesite Alloy',
    shortName: 'Andesite',
    category: 'ingot',
    modSuite: 'Create Kinetic',
    color: '#94a3b8',
    accentColor: '#475569',
    sellPrice: 18,
    buyPrice: 36,
    description: 'Reinforced stone-iron alloy forming the backbone of Create shafts, waterwheels, and presses.',
  },
  zinc_ore: {
    id: 'zinc_ore',
    name: 'Raw Zinc Ore',
    shortName: 'Zinc Ore',
    category: 'ore',
    modSuite: 'Create Kinetic',
    color: '#86efac',
    accentColor: '#3f6212',
    sellPrice: 16,
    buyPrice: 34,
    description: 'Pale blue-green metal ore smelted into Zinc Ingots for Brass alloying.',
  },
  zinc_ingot: {
    id: 'zinc_ingot',
    name: 'Zinc Ingot',
    shortName: 'Zinc',
    category: 'ingot',
    modSuite: 'Create Kinetic',
    color: '#a7f3d0',
    accentColor: '#047857',
    sellPrice: 24,
    buyPrice: 48,
    description: 'Refined Zinc bar blended with Copper in a Mechanical Mixer to forge Create Brass.',
  },
  brass_ingot: {
    id: 'brass_ingot',
    name: 'Create Brass Ingot',
    shortName: 'Brass',
    category: 'ingot',
    modSuite: 'Create Kinetic',
    color: '#f59e0b',
    accentColor: '#b45309',
    sellPrice: 38,
    buyPrice: 76,
    description: 'Precision copper-zinc alloy for Deployers, Cogwheels, and Kinetic Alternators.',
  },
  iron_sheet: {
    id: 'iron_sheet',
    name: 'Pressed Iron Sheet',
    shortName: 'Fe Sheet',
    category: 'ingot',
    modSuite: 'Create Kinetic',
    color: '#e2e8f0',
    accentColor: '#64748b',
    sellPrice: 26,
    buyPrice: 52,
    description: 'Cold-rolled iron sheet stamped by a Create Mechanical Press.',
  },
  copper_sheet: {
    id: 'copper_sheet',
    name: 'Pressed Copper Sheet',
    shortName: 'Cu Sheet',
    category: 'ingot',
    modSuite: 'Create Kinetic',
    color: '#fb923c',
    accentColor: '#c2410c',
    sellPrice: 24,
    buyPrice: 48,
    description: 'Conductive copper plate stamped by a Mechanical Press for fluid pipes and coils.',
  },
  brass_sheet: {
    id: 'brass_sheet',
    name: 'Pressed Brass Sheet',
    shortName: 'Brass Sheet',
    category: 'ingot',
    modSuite: 'Create Kinetic',
    color: '#fbbf24',
    accentColor: '#b45309',
    sellPrice: 44,
    buyPrice: 88,
    description: 'Precision stamped brass plate for Precision Mechanisms and advanced kinetic gear.',
  },
  precision_mechanism: {
    id: 'precision_mechanism',
    name: 'Precision Mechanism',
    shortName: 'Prec Mech',
    category: 'resource',
    modSuite: 'Create Kinetic',
    color: '#eab308',
    accentColor: '#92400e',
    sellPrice: 120,
    buyPrice: 240,
    description: 'Clockwork assembly built from Brass Sheets and Cogwheels; powers top-tier Create & Turtle robotics.',
  },

  // Deep AE2 materials
  certus_quartz: {
    id: 'certus_quartz',
    name: 'Certus Quartz Crystal',
    shortName: 'Certus Qtz',
    category: 'ore',
    modSuite: 'AE2 Deep',
    color: '#bae6fd',
    accentColor: '#0284c7',
    sellPrice: 32,
    buyPrice: 64,
    description: 'Crystalline quartz essential for Fluix Crystals, ME Cables, and Crafting Storage CPUs.',
  },
  fluix_crystal: {
    id: 'fluix_crystal',
    name: 'Fluix Crystal',
    shortName: 'Fluix',
    category: 'ingot',
    modSuite: 'AE2 Deep',
    color: '#c084fc',
    accentColor: '#6d28d9',
    sellPrice: 48,
    buyPrice: 96,
    description: 'Resonant purple-blue AE2 crystal conducting 8-channel and 32-channel ME networks.',
  },
  logic_circuit: {
    id: 'logic_circuit',
    name: 'ME Logic Processor',
    shortName: 'ME Logic',
    category: 'resource',
    modSuite: 'AE2 Deep',
    color: '#38bdf8',
    accentColor: '#1d4ed8',
    sellPrice: 72,
    buyPrice: 145,
    description: 'High-speed AE2 processor silicon for Import/Export Buses, Interfaces, and Crafting CPUs.',
  },

  // Botania materials
  livingwood: {
    id: 'livingwood',
    name: 'Livingwood',
    shortName: 'Livingwood',
    category: 'resource',
    modSuite: 'Botania Magic',
    color: '#78350f',
    accentColor: '#22c55e',
    sellPrice: 22,
    buyPrice: 44,
    description: 'Timber purified by a Pure Daisy; channels Mana seamlessly in Mana Spreaders.',
  },
  livingrock: {
    id: 'livingrock',
    name: 'Livingrock',
    shortName: 'Livingrock',
    category: 'resource',
    modSuite: 'Botania Magic',
    color: '#e7e5e4',
    accentColor: '#a8a29e',
    sellPrice: 22,
    buyPrice: 44,
    description: 'Alabaster stone purified by a Pure Daisy for Mana Pools and Runic Altars.',
  },
  manasteel_ingot: {
    id: 'manasteel_ingot',
    name: 'Manasteel Ingot',
    shortName: 'Manasteel',
    category: 'ingot',
    modSuite: 'Botania Magic',
    color: '#38bdf8',
    accentColor: '#0369a1',
    sellPrice: 54,
    buyPrice: 108,
    description: 'Iron infused in a Botania Mana Pool; foundational arcane metal for Runic and Terrasteel craft.',
  },
  mana_pearl: {
    id: 'mana_pearl',
    name: 'Mana Pearl',
    shortName: 'Mana Pearl',
    category: 'resource',
    modSuite: 'Botania Magic',
    color: '#22d3ee',
    accentColor: '#0f766e',
    sellPrice: 88,
    buyPrice: 176,
    description: 'Luminous pearl infused in a Mana Pool; required for Terrasteel and Mana Fluxfields.',
  },
  mana_diamond: {
    id: 'mana_diamond',
    name: 'Mana Diamond',
    shortName: 'Mana Dia',
    category: 'resource',
    modSuite: 'Botania Magic',
    color: '#67e8f9',
    accentColor: '#0284c7',
    sellPrice: 140,
    buyPrice: 280,
    description: 'Diamond supercharged inside a Botania Mana Pool.',
  },
  terrasteel_ingot: {
    id: 'terrasteel_ingot',
    name: 'Terrasteel Ingot',
    shortName: 'Terrasteel',
    category: 'ingot',
    modSuite: 'Botania Magic',
    color: '#22c55e',
    accentColor: '#15803d',
    sellPrice: 360,
    buyPrice: 720,
    description: 'Pinnacle Botania alloy forged on a Terrestrial Agglomeration Plate with 25,000 Mana.',
  },
  rune_water: {
    id: 'rune_water',
    name: 'Rune of Water',
    shortName: 'Water Rune',
    category: 'resource',
    modSuite: 'Botania Magic',
    color: '#0ea5e9',
    accentColor: '#0369a1',
    sellPrice: 75,
    buyPrice: 150,
    description: 'Botanical elemental rune crafted on a Runic Altar.',
  },
  rune_fire: {
    id: 'rune_fire',
    name: 'Rune of Fire',
    shortName: 'Fire Rune',
    category: 'resource',
    modSuite: 'Botania Magic',
    color: '#f97316',
    accentColor: '#c2410c',
    sellPrice: 75,
    buyPrice: 150,
    description: 'Botanical elemental rune crafted on a Runic Altar.',
  },
  rune_earth: {
    id: 'rune_earth',
    name: 'Rune of Earth',
    shortName: 'Earth Rune',
    category: 'resource',
    modSuite: 'Botania Magic',
    color: '#84cc16',
    accentColor: '#4d7c0f',
    sellPrice: 75,
    buyPrice: 150,
    description: 'Botanical elemental rune crafted on a Runic Altar.',
  },
  rune_air: {
    id: 'rune_air',
    name: 'Rune of Air',
    shortName: 'Air Rune',
    category: 'resource',
    modSuite: 'Botania Magic',
    color: '#e0f2fe',
    accentColor: '#38bdf8',
    sellPrice: 75,
    buyPrice: 150,
    description: 'Botanical elemental rune crafted on a Runic Altar.',
  },
  rune_mana: {
    id: 'rune_mana',
    name: 'Rune of Mana',
    shortName: 'Mana Rune',
    category: 'resource',
    modSuite: 'Botania Magic',
    color: '#06b6d4',
    accentColor: '#7c3aed',
    sellPrice: 115,
    buyPrice: 230,
    description: 'High-density Mana Rune empowering Terrasteel Plates and Fluxfields.',
  },

  // Reactor & Fluid materials
  graphite_ingot: {
    id: 'graphite_ingot',
    name: 'Graphite Bar',
    shortName: 'Graphite',
    category: 'ingot',
    modSuite: 'Extreme Reactors',
    color: '#334155',
    accentColor: '#0f172a',
    sellPrice: 28,
    buyPrice: 56,
    description: 'Neutron-moderating carbon bar for Multiblock Reactor Casings and Control Rods.',
  },
  yellorium_ingot: {
    id: 'yellorium_ingot',
    name: 'Yellorium Ingot',
    shortName: 'Yellorium',
    category: 'fuel',
    modSuite: 'Extreme Reactors',
    color: '#facc15',
    accentColor: '#a16207',
    sellPrice: 95,
    buyPrice: 190,
    description: 'Radiant fissile fuel ingot powering 3D Multiblock Reactor Fuel Rods.',
  },
  cyanite_ingot: {
    id: 'cyanite_ingot',
    name: 'Cyanite Ingot',
    shortName: 'Cyanite',
    category: 'ingot',
    modSuite: 'Extreme Reactors',
    color: '#22d3ee',
    accentColor: '#0e7490',
    sellPrice: 82,
    buyPrice: 164,
    description: 'Reprocessed nuclear byproduct used in Active Steam Turbines and Coolant Ports.',
  },
  cryotheum_dust: {
    id: 'cryotheum_dust',
    name: 'Gelid Cryotheum Dust',
    shortName: 'Cryotheum',
    category: 'resource',
    modSuite: 'Extreme Reactors',
    color: '#7dd3fc',
    accentColor: '#0284c7',
    sellPrice: 68,
    buyPrice: 136,
    description: 'Super-chilled thermal coolant loaded into Fluid Tanks & Reactor Coolant Ports to cut core heat.',
  },

  // ComputerCraft & Redstone Logic materials
  computer_core: {
    id: 'computer_core',
    name: 'ComputerCraft Logic Core',
    shortName: 'CPU Core',
    category: 'resource',
    modSuite: 'ComputerCraft',
    color: '#475569',
    accentColor: '#22c55e',
    sellPrice: 110,
    buyPrice: 220,
    description: 'Programmable Lua-compatible microprocessor powering Mining, Farming, Builder, and Crafter Turtles.',
  },
  turtle_chassis: {
    id: 'turtle_chassis',
    name: 'Reinforced Turtle Chassis',
    shortName: 'Chassis',
    category: 'resource',
    modSuite: 'ComputerCraft',
    color: '#eab308',
    accentColor: '#475569',
    sellPrice: 145,
    buyPrice: 290,
    description: 'Articulated gilded shell with 16-slot cargo bay and fuel furnace for Programmable Turtles.',
  },
  redstone_crystal: {
    id: 'redstone_crystal',
    name: 'Wireless Redstone Pearl',
    shortName: 'Red Pearl',
    category: 'resource',
    modSuite: 'Redstone Logic',
    color: '#ef4444',
    accentColor: '#f43f5e',
    sellPrice: 76,
    buyPrice: 152,
    description: 'Entangled signal crystal powering cross-base Wireless Redstone Transmitters and Receivers.',
  },
};

// Auto-register placeable machine items from FTB_REMAKE_MACHINE_SPECS so every machine is craftable, storable & placeable
const MACHINE_ITEM_COLORS: Record<FtbRemakeSystemGroup, { color: string; accent: string }> = {
  create: { color: '#d97706', accent: '#78350f' },
  ae2_deep: { color: '#7c3aed', accent: '#38bdf8' },
  botania: { color: '#06b6d4', accent: '#22c55e' },
  reactor_fluid: { color: '#eab308', accent: '#1e293b' },
  turtle_redstone: { color: '#f59e0b', accent: '#ef4444' },
};

for (const [kindKey, spec] of Object.entries(FTB_REMAKE_MACHINE_SPECS)) {
  if (!spec) continue;
  const kind = kindKey as MachineKind;
  const group = getFtbRemakeSystemGroup(kind) || 'create';
  const palette = MACHINE_ITEM_COLORS[group];
  const shortLabel = spec.name
    .replace('ComputerCraft ', '')
    .replace('Botania ', '')
    .replace('Create ', '')
    .replace('Multiblock ', '')
    .slice(0, 14);
  FTB_REMAKE_ITEMS[kind as ResourceItemId] = {
    id: kind as ResourceItemId,
    name: spec.name,
    shortName: shortLabel,
    category: 'machine',
    modSuite: spec.modSuite,
    color: palette.color,
    accentColor: palette.accent,
    sellPrice: Math.max(20, Math.round(spec.buyPrice * 0.45)),
    buyPrice: spec.buyPrice,
    placeableKind: kind,
    description: spec.description,
  };
}

// =============================================================================
// 3. MACHINE PROCESSING RECIPES (Create Press/Mixer, Botania Pool & Runic Altar)
// =============================================================================

export const CREATE_PRESS_RECIPES: SmeltRecipe[] = [
  {
    id: 'press_iron_sheet',
    name: 'Press Iron Ingot → Iron Sheet',
    modSuite: 'Create Kinetic',
    inputId: 'iron_ingot',
    inputQty: 1,
    outputId: 'iron_sheet',
    outputQty: 1,
  },
  {
    id: 'press_copper_sheet',
    name: 'Press Copper Ingot → Copper Sheet',
    modSuite: 'Create Kinetic',
    inputId: 'copper_ingot',
    inputQty: 1,
    outputId: 'copper_sheet',
    outputQty: 1,
  },
  {
    id: 'press_brass_sheet',
    name: 'Press Brass Ingot → Brass Sheet',
    modSuite: 'Create Kinetic',
    inputId: 'brass_ingot',
    inputQty: 1,
    outputId: 'brass_sheet',
    outputQty: 1,
  },
  {
    id: 'press_steel_plate',
    name: 'Stamp Iron Sheet → Tempered Steel Plate',
    modSuite: 'Create Kinetic',
    inputId: 'iron_sheet',
    inputQty: 2,
    outputId: 'steel_plate',
    outputQty: 1,
  },
];

export const CREATE_MIXER_RECIPES: SmeltRecipe[] = [
  {
    id: 'mix_brass_ingot',
    name: 'Mix Copper + Zinc → 2× Brass Ingot',
    modSuite: 'Create Kinetic',
    inputId: 'copper_ingot',
    inputQty: 1,
    secondaryInputId: 'zinc_ingot',
    secondaryInputQty: 1,
    outputId: 'brass_ingot',
    outputQty: 2,
  },
  {
    id: 'mix_andesite_alloy',
    name: 'Mix Cobblestone + Iron → 2× Andesite Alloy',
    modSuite: 'Create Kinetic',
    inputId: 'cobblestone',
    inputQty: 2,
    secondaryInputId: 'iron_ingot',
    secondaryInputQty: 1,
    outputId: 'andesite_alloy',
    outputQty: 2,
  },
  {
    id: 'mix_cryotheum',
    name: 'Mix Redstone + Snow/Crystal → 2× Cryotheum Dust',
    modSuite: 'Create Kinetic',
    inputId: 'redstone',
    inputQty: 2,
    secondaryInputId: 'aether_crystal',
    secondaryInputQty: 1,
    outputId: 'cryotheum_dust',
    outputQty: 2,
  },
  {
    id: 'mix_fluix_crystal',
    name: 'Mix Certus Quartz + Redstone → 2× Fluix Crystal',
    modSuite: 'AE2 Deep',
    inputId: 'certus_quartz',
    inputQty: 1,
    secondaryInputId: 'redstone',
    secondaryInputQty: 1,
    outputId: 'fluix_crystal',
    outputQty: 2,
  },
];

export interface BotaniaInfusionRecipe {
  id: string;
  name: string;
  inputs: { itemId: ResourceItemId; qty: number }[];
  manaCost: number;
  outputId: ResourceItemId;
  outputQty: number;
  station: 'mana_pool' | 'botania_runic_altar' | 'terrasteel_plate';
}

export const BOTANIA_INFUSION_RECIPES: BotaniaInfusionRecipe[] = [
  {
    id: 'botania_manasteel',
    name: 'Infuse Iron → Manasteel Ingot',
    inputs: [{ itemId: 'iron_ingot', qty: 1 }],
    manaCost: 1500,
    outputId: 'manasteel_ingot',
    outputQty: 1,
    station: 'mana_pool',
  },
  {
    id: 'botania_mana_pearl',
    name: 'Infuse Ender Pearl → Mana Pearl',
    inputs: [{ itemId: 'ender_pearl', qty: 1 }],
    manaCost: 3000,
    outputId: 'mana_pearl',
    outputQty: 1,
    station: 'mana_pool',
  },
  {
    id: 'botania_mana_diamond',
    name: 'Infuse Diamond → Mana Diamond',
    inputs: [{ itemId: 'diamond', qty: 1 }],
    manaCost: 5000,
    outputId: 'mana_diamond',
    outputQty: 1,
    station: 'mana_pool',
  },
  {
    id: 'botania_rune_water',
    name: 'Forge Rune of Water (×2)',
    inputs: [
      { itemId: 'manasteel_ingot', qty: 1 },
      { itemId: 'livingrock', qty: 2 },
      { itemId: 'sand', qty: 2 },
    ],
    manaCost: 4000,
    outputId: 'rune_water',
    outputQty: 2,
    station: 'botania_runic_altar',
  },
  {
    id: 'botania_rune_fire',
    name: 'Forge Rune of Fire (×2)',
    inputs: [
      { itemId: 'manasteel_ingot', qty: 1 },
      { itemId: 'livingrock', qty: 2 },
      { itemId: 'coal', qty: 4 },
    ],
    manaCost: 4000,
    outputId: 'rune_fire',
    outputQty: 2,
    station: 'botania_runic_altar',
  },
  {
    id: 'botania_rune_earth',
    name: 'Forge Rune of Earth (×2)',
    inputs: [
      { itemId: 'manasteel_ingot', qty: 1 },
      { itemId: 'livingrock', qty: 2 },
      { itemId: 'stone', qty: 4 },
    ],
    manaCost: 4000,
    outputId: 'rune_earth',
    outputQty: 2,
    station: 'botania_runic_altar',
  },
  {
    id: 'botania_rune_air',
    name: 'Forge Rune of Air (×2)',
    inputs: [
      { itemId: 'manasteel_ingot', qty: 1 },
      { itemId: 'livingrock', qty: 2 },
      { itemId: 'string', qty: 3 },
    ],
    manaCost: 4000,
    outputId: 'rune_air',
    outputQty: 2,
    station: 'botania_runic_altar',
  },
  {
    id: 'botania_rune_mana',
    name: 'Forge Rune of Mana',
    inputs: [
      { itemId: 'manasteel_ingot', qty: 2 },
      { itemId: 'mana_pearl', qty: 1 },
      { itemId: 'livingrock', qty: 2 },
    ],
    manaCost: 8000,
    outputId: 'rune_mana',
    outputQty: 1,
    station: 'botania_runic_altar',
  },
  {
    id: 'botania_terrasteel',
    name: 'Agglomerate Terrasteel Ingot',
    inputs: [
      { itemId: 'manasteel_ingot', qty: 1 },
      { itemId: 'mana_pearl', qty: 1 },
      { itemId: 'mana_diamond', qty: 1 },
    ],
    manaCost: 25000,
    outputId: 'terrasteel_ingot',
    outputQty: 1,
    station: 'terrasteel_plate',
  },
];

// =============================================================================
// 4. WORKBENCH & JEI CRAFTING RECIPES FOR ALL 5 NEW MOD ECOSYSTEMS
// =============================================================================

export const FTB_REMAKE_CRAFT_RECIPES: CraftRecipe[] = [
  // --- CREATE KINETIC ENGINEERING ---
  {
    id: 'craft_andesite_alloy',
    name: 'Andesite Alloy (×4)',
    modSuite: 'Create Kinetic',
    category: 'mekanism',
    inputs: [
      { itemId: 'cobblestone', qty: 2 },
      { itemId: 'iron_ingot', qty: 1 },
    ],
    outputId: 'andesite_alloy',
    outputQty: 4,
  },
  {
    id: 'craft_zinc_ingot',
    name: 'Smelt Zinc Ingot (×2)',
    modSuite: 'Create Kinetic',
    category: 'mekanism',
    inputs: [
      { itemId: 'copper_ore', qty: 1 },
      { itemId: 'iron_ore', qty: 1 },
      { itemId: 'coal', qty: 1 },
    ],
    outputId: 'zinc_ingot',
    outputQty: 2,
  },
  {
    id: 'craft_brass_ingot',
    name: 'Create Brass Ingot (×2)',
    modSuite: 'Create Kinetic',
    category: 'mekanism',
    inputs: [
      { itemId: 'copper_ingot', qty: 1 },
      { itemId: 'zinc_ingot', qty: 1 },
    ],
    outputId: 'brass_ingot',
    outputQty: 2,
  },
  {
    id: 'craft_kinetic_shaft',
    name: 'Rotational Shaft (×6)',
    modSuite: 'Create Kinetic',
    category: 'mekanism',
    inputs: [{ itemId: 'andesite_alloy', qty: 2 }],
    outputId: 'kinetic_shaft',
    outputQty: 6,
  },
  {
    id: 'craft_cogwheel',
    name: 'Brass Cogwheel (×4)',
    modSuite: 'Create Kinetic',
    category: 'mekanism',
    inputs: [
      { itemId: 'andesite_alloy', qty: 1 },
      { itemId: 'wood_planks', qty: 4 },
    ],
    outputId: 'cogwheel',
    outputQty: 4,
  },
  {
    id: 'craft_gearbox',
    name: 'Rotational Gearbox',
    modSuite: 'Create Kinetic',
    category: 'mekanism',
    inputs: [
      { itemId: 'cogwheel', qty: 4 },
      { itemId: 'wood_log', qty: 2 },
    ],
    outputId: 'gearbox',
    outputQty: 1,
  },
  {
    id: 'craft_waterwheel',
    name: 'Create Waterwheel',
    modSuite: 'Create Kinetic',
    category: 'mekanism',
    inputs: [
      { itemId: 'wood_planks', qty: 8 },
      { itemId: 'kinetic_shaft', qty: 1 },
      { itemId: 'andesite_alloy', qty: 2 },
    ],
    outputId: 'waterwheel',
    outputQty: 1,
  },
  {
    id: 'craft_windmill_bearing',
    name: 'Windmill Bearing',
    modSuite: 'Create Kinetic',
    category: 'mekanism',
    inputs: [
      { itemId: 'andesite_alloy', qty: 4 },
      { itemId: 'wood_planks', qty: 6 },
      { itemId: 'iron_ingot', qty: 2 },
    ],
    outputId: 'windmill_bearing',
    outputQty: 1,
  },
  {
    id: 'craft_mechanical_press',
    name: 'Mechanical Press',
    modSuite: 'Create Kinetic',
    category: 'mekanism',
    inputs: [
      { itemId: 'andesite_alloy', qty: 4 },
      { itemId: 'iron_block', qty: 1 },
      { itemId: 'kinetic_shaft', qty: 1 },
    ],
    outputId: 'mechanical_press',
    outputQty: 1,
  },
  {
    id: 'craft_mechanical_mixer',
    name: 'Mechanical Mixer',
    modSuite: 'Create Kinetic',
    category: 'mekanism',
    inputs: [
      { itemId: 'andesite_alloy', qty: 4 },
      { itemId: 'iron_ingot', qty: 4 },
      { itemId: 'cogwheel', qty: 2 },
    ],
    outputId: 'mechanical_mixer',
    outputQty: 1,
  },
  {
    id: 'craft_mechanical_belt',
    name: 'Mechanical Belt (×4)',
    modSuite: 'Create Kinetic',
    category: 'mekanism',
    inputs: [
      { itemId: 'leather', qty: 2 },
      { itemId: 'andesite_alloy', qty: 2 },
    ],
    outputId: 'mechanical_belt',
    outputQty: 4,
  },
  {
    id: 'craft_precision_mechanism',
    name: 'Precision Mechanism',
    modSuite: 'Create Kinetic',
    category: 'mekanism',
    inputs: [
      { itemId: 'brass_sheet', qty: 2 },
      { itemId: 'cogwheel', qty: 2 },
      { itemId: 'redstone', qty: 2 },
    ],
    outputId: 'precision_mechanism',
    outputQty: 1,
  },
  {
    id: 'craft_deployer',
    name: 'Brass Mechanical Deployer',
    modSuite: 'Create Kinetic',
    category: 'mekanism',
    inputs: [
      { itemId: 'brass_ingot', qty: 4 },
      { itemId: 'andesite_alloy', qty: 2 },
      { itemId: 'kinetic_shaft', qty: 1 },
    ],
    outputId: 'deployer',
    outputQty: 1,
  },
  {
    id: 'craft_kinetic_alternator',
    name: 'Kinetic Alternator (SU → FE)',
    modSuite: 'Create Kinetic',
    category: 'powah',
    inputs: [
      { itemId: 'copper_sheet', qty: 4 },
      { itemId: 'iron_sheet', qty: 4 },
      { itemId: 'redstone', qty: 4 },
      { itemId: 'kinetic_shaft', qty: 1 },
    ],
    outputId: 'kinetic_alternator',
    outputQty: 1,
  },

  // --- DEEP AE2 CHANNELS, BUSES & CRAFTING CPUS ---
  {
    id: 'craft_certus_quartz',
    name: 'Synthesize Certus Quartz (×4)',
    modSuite: 'AE2 Deep',
    category: 'ae2',
    inputs: [
      { itemId: 'aether_crystal', qty: 2 },
      { itemId: 'sand', qty: 2 },
    ],
    outputId: 'certus_quartz',
    outputQty: 4,
  },
  {
    id: 'craft_fluix_crystal',
    name: 'Fluix Crystal (×4)',
    modSuite: 'AE2 Deep',
    category: 'ae2',
    inputs: [
      { itemId: 'certus_quartz', qty: 2 },
      { itemId: 'redstone', qty: 2 },
    ],
    outputId: 'fluix_crystal',
    outputQty: 4,
  },
  {
    id: 'craft_logic_circuit',
    name: 'ME Logic Processor (×2)',
    modSuite: 'AE2 Deep',
    category: 'ae2',
    inputs: [
      { itemId: 'gold_ingot', qty: 2 },
      { itemId: 'redstone', qty: 2 },
      { itemId: 'fluix_crystal', qty: 1 },
    ],
    outputId: 'logic_circuit',
    outputQty: 2,
  },
  {
    id: 'craft_me_glass_cable',
    name: 'ME Fluix Glass Cable (×6)',
    modSuite: 'AE2 Deep',
    category: 'ae2',
    inputs: [
      { itemId: 'fluix_crystal', qty: 2 },
      { itemId: 'glass', qty: 2 },
    ],
    outputId: 'me_glass_cable',
    outputQty: 6,
  },
  {
    id: 'craft_me_dense_cable',
    name: 'ME Dense Smart Cable (×4)',
    modSuite: 'AE2 Deep',
    category: 'ae2',
    inputs: [
      { itemId: 'me_glass_cable', qty: 4 },
      { itemId: 'redstone', qty: 2 },
      { itemId: 'glowstone_dust', qty: 1 },
    ],
    outputId: 'me_dense_cable',
    outputQty: 4,
  },
  {
    id: 'craft_me_import_bus',
    name: 'ME Import Bus',
    modSuite: 'AE2 Deep',
    category: 'ae2',
    inputs: [
      { itemId: 'iron_ingot', qty: 3 },
      { itemId: 'logic_circuit', qty: 1 },
      { itemId: 'me_glass_cable', qty: 1 },
    ],
    outputId: 'me_import_bus',
    outputQty: 1,
  },
  {
    id: 'craft_me_export_bus',
    name: 'ME Export Bus',
    modSuite: 'AE2 Deep',
    category: 'ae2',
    inputs: [
      { itemId: 'iron_ingot', qty: 3 },
      { itemId: 'logic_circuit', qty: 1 },
      { itemId: 'fluix_crystal', qty: 1 },
    ],
    outputId: 'me_export_bus',
    outputQty: 1,
  },
  {
    id: 'craft_me_storage_bus',
    name: 'ME Storage Bus',
    modSuite: 'AE2 Deep',
    category: 'ae2',
    inputs: [
      { itemId: 'chest', qty: 1 },
      { itemId: 'logic_circuit', qty: 1 },
      { itemId: 'me_glass_cable', qty: 1 },
    ],
    outputId: 'me_storage_bus',
    outputQty: 1,
  },
  {
    id: 'craft_me_interface',
    name: 'ME Pattern Interface',
    modSuite: 'AE2 Deep',
    category: 'ae2',
    inputs: [
      { itemId: 'iron_ingot', qty: 4 },
      { itemId: 'glass', qty: 2 },
      { itemId: 'logic_circuit', qty: 2 },
    ],
    outputId: 'me_interface',
    outputQty: 1,
  },
  {
    id: 'craft_me_crafting_cpu',
    name: 'ME Crafting Storage CPU',
    modSuite: 'AE2 Deep',
    category: 'ae2',
    inputs: [
      { itemId: 'iron_ingot', qty: 4 },
      { itemId: 'fluix_crystal', qty: 4 },
      { itemId: 'logic_circuit', qty: 2 },
    ],
    outputId: 'me_crafting_cpu',
    outputQty: 1,
  },
  {
    id: 'craft_me_coprocessor',
    name: 'ME Crafting Co-Processor',
    modSuite: 'AE2 Deep',
    category: 'ae2',
    inputs: [
      { itemId: 'me_crafting_cpu', qty: 1 },
      { itemId: 'certus_processor', qty: 2 },
    ],
    outputId: 'me_coprocessor',
    outputQty: 1,
  },

  // --- BOTANIA & ARCANE MAGIC-TECH ---
  {
    id: 'craft_pure_daisy',
    name: 'Pure Daisy',
    modSuite: 'Botania Magic',
    category: 'forestry',
    inputs: [
      { itemId: 'mystic_herb', qty: 4 },
      { itemId: 'bonemeal', qty: 2 },
    ],
    outputId: 'pure_daisy',
    outputQty: 1,
  },
  {
    id: 'craft_livingwood_manual',
    name: 'Purify Livingwood (×4)',
    modSuite: 'Botania Magic',
    category: 'forestry',
    inputs: [
      { itemId: 'wood_log', qty: 4 },
      { itemId: 'mystic_herb', qty: 2 },
    ],
    outputId: 'livingwood',
    outputQty: 4,
  },
  {
    id: 'craft_livingrock_manual',
    name: 'Purify Livingrock (×4)',
    modSuite: 'Botania Magic',
    category: 'forestry',
    inputs: [
      { itemId: 'stone', qty: 4 },
      { itemId: 'mystic_herb', qty: 2 },
    ],
    outputId: 'livingrock',
    outputQty: 4,
  },
  {
    id: 'craft_mana_pool',
    name: 'Botania Mana Pool',
    modSuite: 'Botania Magic',
    category: 'forestry',
    inputs: [{ itemId: 'livingrock', qty: 5 }],
    outputId: 'mana_pool',
    outputQty: 1,
  },
  {
    id: 'craft_mana_spreader',
    name: 'Livingwood Mana Spreader',
    modSuite: 'Botania Magic',
    category: 'forestry',
    inputs: [
      { itemId: 'livingwood', qty: 6 },
      { itemId: 'gold_ingot', qty: 1 },
      { itemId: 'mystic_herb', qty: 1 },
    ],
    outputId: 'mana_spreader',
    outputQty: 1,
  },
  {
    id: 'craft_endoflame',
    name: 'Endoflame Generating Flora',
    modSuite: 'Botania Magic',
    category: 'forestry',
    inputs: [
      { itemId: 'mystic_herb', qty: 3 },
      { itemId: 'coal', qty: 4 },
    ],
    outputId: 'endoflame',
    outputQty: 1,
  },
  {
    id: 'craft_hydroangeas',
    name: 'Hydroangeas Generating Flora',
    modSuite: 'Botania Magic',
    category: 'forestry',
    inputs: [
      { itemId: 'mystic_herb', qty: 3 },
      { itemId: 'water_bucket', qty: 1 },
    ],
    outputId: 'hydroangeas',
    outputQty: 1,
  },
  {
    id: 'craft_thermalily',
    name: 'Thermalily Generating Flora',
    modSuite: 'Botania Magic',
    category: 'forestry',
    inputs: [
      { itemId: 'mystic_herb', qty: 3 },
      { itemId: 'rune_fire', qty: 1 },
      { itemId: 'rune_earth', qty: 1 },
    ],
    outputId: 'thermalily',
    outputQty: 1,
  },
  {
    id: 'craft_rosa_arcana',
    name: 'Rosa Arcana',
    modSuite: 'Botania Magic',
    category: 'forestry',
    inputs: [
      { itemId: 'mystic_herb', qty: 4 },
      { itemId: 'rune_mana', qty: 1 },
      { itemId: 'mana_crystal', qty: 2 },
    ],
    outputId: 'rosa_arcana',
    outputQty: 1,
  },
  {
    id: 'craft_botania_runic_altar',
    name: 'Botania Runic Altar',
    modSuite: 'Botania Magic',
    category: 'forestry',
    inputs: [
      { itemId: 'livingrock', qty: 5 },
      { itemId: 'mana_pearl', qty: 1 },
    ],
    outputId: 'botania_runic_altar',
    outputQty: 1,
  },
  {
    id: 'craft_terrasteel_plate',
    name: 'Terrestrial Agglomeration Plate',
    modSuite: 'Botania Magic',
    category: 'forestry',
    inputs: [
      { itemId: 'manasteel_ingot', qty: 3 },
      { itemId: 'rune_water', qty: 1 },
      { itemId: 'rune_fire', qty: 1 },
      { itemId: 'rune_earth', qty: 1 },
      { itemId: 'rune_air', qty: 1 },
    ],
    outputId: 'terrasteel_plate',
    outputQty: 1,
  },
  {
    id: 'craft_mana_fluxfield',
    name: 'Mana Fluxfield (Mana → FE)',
    modSuite: 'Botania Magic',
    category: 'powah',
    inputs: [
      { itemId: 'livingrock', qty: 4 },
      { itemId: 'manasteel_ingot', qty: 4 },
      { itemId: 'redstone', qty: 4 },
    ],
    outputId: 'mana_fluxfield',
    outputQty: 1,
  },

  // --- 3D MULTIBLOCK REACTORS & PRESSURIZED FLUID PIPES ---
  {
    id: 'craft_graphite_ingot',
    name: 'Graphite Bar (×4)',
    modSuite: 'Extreme Reactors',
    category: 'powah',
    inputs: [{ itemId: 'coal', qty: 4 }],
    outputId: 'graphite_ingot',
    outputQty: 4,
  },
  {
    id: 'craft_yellorium_ingot',
    name: 'Refine Yellorium Ingot (×2)',
    modSuite: 'Extreme Reactors',
    category: 'powah',
    inputs: [
      { itemId: 'uranium_ore', qty: 2 },
      { itemId: 'gold_ingot', qty: 1 },
    ],
    outputId: 'yellorium_ingot',
    outputQty: 2,
  },
  {
    id: 'craft_reprocess_cyanite_yellorium',
    name: 'Reprocess Cyanite → Yellorium Ingot',
    modSuite: 'Extreme Reactors',
    category: 'powah',
    inputs: [{ itemId: 'cyanite_ingot', qty: 1 }],
    outputId: 'yellorium_ingot',
    outputQty: 1,
  },
  {
    id: 'craft_reactor_casing',
    name: 'Reactor Structural Casing (×4)',
    modSuite: 'Extreme Reactors',
    category: 'powah',
    inputs: [
      { itemId: 'iron_ingot', qty: 4 },
      { itemId: 'graphite_ingot', qty: 4 },
    ],
    outputId: 'reactor_casing',
    outputQty: 4,
  },
  {
    id: 'craft_reactor_fuel_rod',
    name: 'Yellorium Fuel Rod Column',
    modSuite: 'Extreme Reactors',
    category: 'powah',
    inputs: [
      { itemId: 'iron_ingot', qty: 4 },
      { itemId: 'graphite_ingot', qty: 2 },
      { itemId: 'yellorium_ingot', qty: 2 },
    ],
    outputId: 'reactor_fuel_rod',
    outputQty: 1,
  },
  {
    id: 'craft_reactor_control_rod',
    name: 'Reactor Control Rod Cap',
    modSuite: 'Extreme Reactors',
    category: 'powah',
    inputs: [
      { itemId: 'reactor_casing', qty: 2 },
      { itemId: 'graphite_ingot', qty: 3 },
      { itemId: 'redstone', qty: 2 },
    ],
    outputId: 'reactor_control_rod',
    outputQty: 1,
  },
  {
    id: 'craft_reactor_coolant_port',
    name: 'Reactor Coolant & Steam Port',
    modSuite: 'Extreme Reactors',
    category: 'powah',
    inputs: [
      { itemId: 'reactor_casing', qty: 2 },
      { itemId: 'pressurized_fluid_pipe', qty: 2 },
      { itemId: 'iron_ingot', qty: 2 },
    ],
    outputId: 'reactor_coolant_port',
    outputQty: 1,
  },
  {
    id: 'craft_reactor_controller',
    name: 'Multiblock Reactor Controller',
    modSuite: 'Extreme Reactors',
    category: 'powah',
    inputs: [
      { itemId: 'reactor_casing', qty: 4 },
      { itemId: 'yellorium_ingot', qty: 2 },
      { itemId: 'diamond', qty: 1 },
      { itemId: 'redstone', qty: 4 },
    ],
    outputId: 'reactor_controller',
    outputQty: 1,
  },
  {
    id: 'craft_pressurized_fluid_pipe',
    name: 'Pressurized Fluid Pipe (×6)',
    modSuite: 'Extreme Reactors',
    category: 'mekanism',
    inputs: [
      { itemId: 'copper_ingot', qty: 4 },
      { itemId: 'glass', qty: 2 },
    ],
    outputId: 'pressurized_fluid_pipe',
    outputQty: 6,
  },
  {
    id: 'craft_fluid_tank',
    name: 'Pressurized Fluid Tank (64B)',
    modSuite: 'Extreme Reactors',
    category: 'mekanism',
    inputs: [
      { itemId: 'iron_ingot', qty: 4 },
      { itemId: 'glass', qty: 4 },
    ],
    outputId: 'fluid_tank',
    outputQty: 1,
  },

  // --- COMPUTERCRAFT TURTLES & REDSTONE LOGIC ---
  {
    id: 'craft_computer_core',
    name: 'ComputerCraft Logic Core',
    modSuite: 'ComputerCraft',
    category: 'ae2',
    inputs: [
      { itemId: 'stone', qty: 4 },
      { itemId: 'redstone', qty: 4 },
      { itemId: 'glass', qty: 1 },
      { itemId: 'gold_ingot', qty: 2 },
    ],
    outputId: 'computer_core',
    outputQty: 1,
  },
  {
    id: 'craft_turtle_chassis',
    name: 'Reinforced Turtle Chassis',
    modSuite: 'ComputerCraft',
    category: 'ae2',
    inputs: [
      { itemId: 'iron_ingot', qty: 6 },
      { itemId: 'chest', qty: 1 },
      { itemId: 'computer_core', qty: 1 },
    ],
    outputId: 'turtle_chassis',
    outputQty: 1,
  },
  {
    id: 'craft_mining_turtle',
    name: 'ComputerCraft Mining Turtle',
    modSuite: 'ComputerCraft',
    category: 'ae2',
    inputs: [
      { itemId: 'turtle_chassis', qty: 1 },
      { itemId: 'diamond', qty: 2 },
    ],
    outputId: 'mining_turtle',
    outputQty: 1,
  },
  {
    id: 'craft_farming_turtle',
    name: 'ComputerCraft Farming Turtle',
    modSuite: 'ComputerCraft',
    category: 'ae2',
    inputs: [
      { itemId: 'turtle_chassis', qty: 1 },
      { itemId: 'iron_ingot', qty: 2 },
      { itemId: 'wheat_seeds', qty: 4 },
    ],
    outputId: 'farming_turtle',
    outputQty: 1,
  },
  {
    id: 'craft_builder_turtle',
    name: 'ComputerCraft Builder Turtle',
    modSuite: 'ComputerCraft',
    category: 'ae2',
    inputs: [
      { itemId: 'turtle_chassis', qty: 1 },
      { itemId: 'brick', qty: 4 },
    ],
    outputId: 'builder_turtle',
    outputQty: 1,
  },
  {
    id: 'craft_crafter_turtle',
    name: 'ComputerCraft Crafter Turtle',
    modSuite: 'ComputerCraft',
    category: 'ae2',
    inputs: [
      { itemId: 'turtle_chassis', qty: 1 },
      { itemId: 'crafting_table', qty: 1 },
      { itemId: 'precision_mechanism', qty: 1 },
    ],
    outputId: 'crafter_turtle',
    outputQty: 1,
  },
  {
    id: 'craft_redstone_repeater',
    name: 'Redstone Repeater (×2)',
    modSuite: 'Redstone Logic',
    category: 'mekanism',
    inputs: [
      { itemId: 'stone', qty: 3 },
      { itemId: 'redstone', qty: 2 },
      { itemId: 'torch', qty: 2 },
    ],
    outputId: 'redstone_repeater',
    outputQty: 2,
  },
  {
    id: 'craft_redstone_comparator',
    name: 'Redstone Comparator',
    modSuite: 'Redstone Logic',
    category: 'mekanism',
    inputs: [
      { itemId: 'stone', qty: 3 },
      { itemId: 'redstone', qty: 2 },
      { itemId: 'aether_crystal', qty: 1 },
    ],
    outputId: 'redstone_comparator',
    outputQty: 1,
  },
  {
    id: 'craft_redstone_clock',
    name: 'Programmable Redstone Clock',
    modSuite: 'Redstone Logic',
    category: 'mekanism',
    inputs: [
      { itemId: 'redstone_repeater', qty: 1 },
      { itemId: 'redstone', qty: 4 },
      { itemId: 'iron_ingot', qty: 2 },
    ],
    outputId: 'redstone_clock',
    outputQty: 1,
  },
  {
    id: 'craft_redstone_crystal',
    name: 'Wireless Redstone Pearl (×2)',
    modSuite: 'Redstone Logic',
    category: 'mekanism',
    inputs: [
      { itemId: 'ender_pearl', qty: 1 },
      { itemId: 'redstone', qty: 4 },
    ],
    outputId: 'redstone_crystal',
    outputQty: 2,
  },
  {
    id: 'craft_wireless_redstone_tx',
    name: 'Wireless Redstone Transmitter',
    modSuite: 'Redstone Logic',
    category: 'mekanism',
    inputs: [
      { itemId: 'iron_ingot', qty: 3 },
      { itemId: 'redstone_crystal', qty: 1 },
      { itemId: 'redstone', qty: 2 },
    ],
    outputId: 'wireless_redstone_tx',
    outputQty: 1,
  },
  {
    id: 'craft_wireless_redstone_rx',
    name: 'Wireless Redstone Receiver',
    modSuite: 'Redstone Logic',
    category: 'mekanism',
    inputs: [
      { itemId: 'iron_ingot', qty: 3 },
      { itemId: 'redstone_crystal', qty: 1 },
      { itemId: 'glowstone_dust', qty: 1 },
    ],
    outputId: 'wireless_redstone_rx',
    outputQty: 1,
  },
];

// =============================================================================
// 5. COMPUTERCRAFT TURTLE VISUAL ROUTINES & LUA-STYLE STARTER SCRIPTS
// =============================================================================

export interface TurtleRoutinePreset {
  id: string;
  name: string;
  role: TurtleRole;
  summary: string;
  script: string;
}

export const TURTLE_ROUTINE_PRESETS: TurtleRoutinePreset[] = [
  {
    id: 'strip_mine_8',
    name: 'Strip-Mine Tunnel (8 Blocks)',
    role: 'mining',
    summary: 'Digs forward, extracts underground ore veins, and deposits loot into storage.',
    script: `-- ComputerCraft Strip-Mine Routine
repeat 8
  turtle.dig()
  turtle.forward()
  turtle.digDown()
end
turtle.turnRight()
turtle.turnRight()
repeat 8
  turtle.forward()
end
turtle.drop()`,
  },
  {
    id: 'quarry_3x3',
    name: '3x3 Quarry Sweep',
    role: 'mining',
    summary: 'Excavates a 3x3 mining pattern around the turtle and banks ores.',
    script: `-- 3x3 Perimeter Quarry
repeat 4
  turtle.dig()
  turtle.forward()
  turtle.digDown()
  turtle.turnRight()
end
turtle.drop()`,
  },
  {
    id: 'crop_patrol',
    name: 'Automated Crop & Herb Patrol',
    role: 'farming',
    summary: 'Patrols a 4x4 agricultural loop, harvesting Wheat, Carrots, Potatoes & Mystic Herbs.',
    script: `-- Farming Turtle Harvest Patrol
repeat 4
  turtle.harvest()
  turtle.forward()
  turtle.harvest()
  turtle.turnRight()
end
turtle.drop()`,
  },
  {
    id: 'bridge_builder',
    name: 'Skybridge & Wall Builder',
    role: 'builder',
    summary: 'Places Cobblestone or Planks from turtle cargo along a straight bridge.',
    script: `-- Builder Turtle Bridge Layer
repeat 6
  turtle.placeDown()
  turtle.forward()
end`,
  },
  {
    id: 'redstone_crafter',
    name: 'Redstone-Triggered Crafter',
    role: 'crafter',
    summary: 'Pulls ingots via turtle.suck(), crafts Steel/Alloys on redstone pulse, and exports.',
    script: `-- Crafter Turtle Redstone Loop
if redstone.getInput() then
  turtle.suck()
  turtle.craft()
  turtle.drop()
end`,
  },
];

export function getDefaultTurtleScript(role: TurtleRole): string {
  const match = TURTLE_ROUTINE_PRESETS.find((p) => p.role === role);
  return match ? match.script : TURTLE_ROUTINE_PRESETS[0].script;
}

// =============================================================================
// 6. FULL KITCHEN-SINK QUESTBOOK CHAPTERS (5 NEW MOD ECOSYSTEM CHAPTERS)
// =============================================================================

export type FtbRemakeChapterId =
  | 'chapter_create'
  | 'chapter_ae2_deep'
  | 'chapter_botania'
  | 'chapter_reactors'
  | 'chapter_turtles';

export interface FtbRemakeChapterMeta {
  id: FtbRemakeChapterId;
  order: number;
  title: string;
  subtitle: string;
  accentColor: string;
}

export interface FtbRemakeQuestSpec {
  id: string;
  chapterId: FtbRemakeChapterId;
  title: string;
  subtitle: string;
  objectiveSummary: string;
  prereqIds: string[];
  rewardCredits: number;
  rewardXp: number;
  rewardItems: { itemId: ResourceItemId; qty: number }[];
  isCompleted: (character: CharacterProfile, world: WorldData) => boolean;
}

function countAll(ch: CharacterProfile, wd: WorldData, id: ResourceItemId): number {
  return (ch.inventory[id] || 0) + (wd.storageInventory[id] || 0);
}

function hasMachine(wd: WorldData, kind: MachineKind): boolean {
  return wd.machines.some((m) => m.kind === kind);
}

export const FTB_REMAKE_QUEST_CHAPTERS: FtbRemakeChapterMeta[] = [
  {
    id: 'chapter_create',
    order: 7,
    title: 'Create: Kinetic Foundry',
    subtitle: 'Spin Waterwheels & Windmills, balance Stress Units (SU), stamp Brass Sheets, and convert RPM into Forge Energy.',
    accentColor: '#f59e0b',
  },
  {
    id: 'chapter_ae2_deep',
    order: 8,
    title: 'AE2: Channels & CPUs',
    subtitle: 'Wire 8ch Glass & 32ch Dense Smart Cables, automate Import/Export Buses, and scale Crafting Storage CPUs.',
    accentColor: '#8b5cf6',
  },
  {
    id: 'chapter_botania',
    order: 9,
    title: 'Botania: Mana & Flora',
    subtitle: 'Purify Livingrock, bloom Endoflames & Hydroangeas, link Mana Spreaders, forge Runes & Terrasteel, and power Fluxfields.',
    accentColor: '#06b6d4',
  },
  {
    id: 'chapter_reactors',
    order: 10,
    title: 'Reactors & Fluid Pipes',
    subtitle: 'Assemble 3D Multiblock Reactors with Fuel & Control Rods, regulate Active Steam & Cryotheum Coolant via Pressurized Pipes.',
    accentColor: '#eab308',
  },
  {
    id: 'chapter_turtles',
    order: 11,
    title: 'Turtles & Redstone Logic',
    subtitle: 'Program autonomous Mining, Farming, Builder, and Crafter Turtles alongside Clocks and Wireless Redstone Channels.',
    accentColor: '#ef4444',
  },
];

export const FTB_REMAKE_QUESTS: FtbRemakeQuestSpec[] = [
  // --- CHAPTER: CREATE KINETIC ---
  {
    id: 'ks_create_alloy',
    chapterId: 'chapter_create',
    title: 'Andesite Alloy & First Rotation',
    subtitle: 'Forge Andesite Alloy and place a Waterwheel or Windmill Bearing to generate Stress Units (SU).',
    objectiveSummary: 'Place a Create Waterwheel or Windmill Bearing',
    prereqIds: [],
    rewardCredits: 280,
    rewardXp: 150,
    rewardItems: [
      { itemId: 'kinetic_shaft', qty: 6 },
      { itemId: 'cogwheel', qty: 4 },
    ],
    isCompleted: (_ch, wd) => hasMachine(wd, 'waterwheel') || hasMachine(wd, 'windmill_bearing'),
  },
  {
    id: 'ks_create_press_mixer',
    chapterId: 'chapter_create',
    title: 'Mechanical Press & Brass Mixing',
    subtitle: 'Connect a Mechanical Press or Mechanical Mixer to your kinetic shaft line to stamp Metal Sheets and mix Brass.',
    objectiveSummary: 'Place a Mechanical Press or Mixer & hold Brass or Iron Sheets',
    prereqIds: ['ks_create_alloy'],
    rewardCredits: 460,
    rewardXp: 240,
    rewardItems: [
      { itemId: 'brass_ingot', qty: 4 },
      { itemId: 'mechanical_belt', qty: 4 },
    ],
    isCompleted: (ch, wd) =>
      (hasMachine(wd, 'mechanical_press') || hasMachine(wd, 'mechanical_mixer')) &&
      (countAll(ch, wd, 'iron_sheet') >= 1 ||
        countAll(ch, wd, 'copper_sheet') >= 1 ||
        countAll(ch, wd, 'brass_ingot') >= 1),
  },
  {
    id: 'ks_create_alternator',
    chapterId: 'chapter_create',
    title: 'Kinetic-to-Flux Bridge',
    subtitle: 'Deploy a Brass Deployer or Kinetic Alternator to convert rotational SU directly into Forge Energy (FE/t).',
    objectiveSummary: 'Place a Kinetic Alternator or Brass Deployer',
    prereqIds: ['ks_create_press_mixer'],
    rewardCredits: 720,
    rewardXp: 380,
    rewardItems: [
      { itemId: 'precision_mechanism', qty: 2 },
      { itemId: 'gearbox', qty: 2 },
    ],
    isCompleted: (_ch, wd) => hasMachine(wd, 'kinetic_alternator') || hasMachine(wd, 'deployer'),
  },

  // --- CHAPTER: DEEP AE2 ---
  {
    id: 'ks_ae2_cables',
    chapterId: 'chapter_ae2_deep',
    title: 'Fluix Optics & Channel Backbone',
    subtitle: 'Synthesize Fluix Crystals and lay 8-channel ME Glass Cables or 32-channel Dense Smart Cables.',
    objectiveSummary: 'Place ME Glass Cable or ME Dense Cable',
    prereqIds: [],
    rewardCredits: 420,
    rewardXp: 230,
    rewardItems: [
      { itemId: 'fluix_crystal', qty: 6 },
      { itemId: 'logic_circuit', qty: 2 },
    ],
    isCompleted: (_ch, wd) => hasMachine(wd, 'me_glass_cable') || hasMachine(wd, 'me_dense_cable'),
  },
  {
    id: 'ks_ae2_buses',
    chapterId: 'chapter_ae2_deep',
    title: 'Automated Import, Export & Storage Buses',
    subtitle: 'Attach an ME Import Bus, Export Bus, or Storage Bus to link physical factory lines into your digital network.',
    objectiveSummary: 'Place an ME Import Bus, Export Bus, or Storage Bus',
    prereqIds: ['ks_ae2_cables'],
    rewardCredits: 640,
    rewardXp: 340,
    rewardItems: [
      { itemId: 'me_interface', qty: 1 },
      { itemId: 'me_dense_cable', qty: 4 },
    ],
    isCompleted: (_ch, wd) =>
      hasMachine(wd, 'me_import_bus') ||
      hasMachine(wd, 'me_export_bus') ||
      hasMachine(wd, 'me_storage_bus'),
  },
  {
    id: 'ks_ae2_crafting_cpu',
    chapterId: 'chapter_ae2_deep',
    title: 'Recursive Crafting Storage CPUs',
    subtitle: 'Deploy an ME Crafting Storage CPU and Co-Processor to execute multi-step autocrafting jobs.',
    objectiveSummary: 'Place an ME Crafting Storage CPU (or Co-Processor)',
    prereqIds: ['ks_ae2_buses'],
    rewardCredits: 980,
    rewardXp: 520,
    rewardItems: [
      { itemId: 'me_coprocessor', qty: 1 },
      { itemId: 'ae2_cell_16k', qty: 1 },
    ],
    isCompleted: (_ch, wd) => hasMachine(wd, 'me_crafting_cpu') || hasMachine(wd, 'me_coprocessor'),
  },

  // --- CHAPTER: BOTANIA ---
  {
    id: 'ks_botania_daisy_pool',
    chapterId: 'chapter_botania',
    title: 'Pure Daisy, Livingrock & Mana Pool',
    subtitle: 'Plant a Pure Daisy to purify Livingwood & Livingrock, then place your first Botania Mana Pool and Spreader.',
    objectiveSummary: 'Place a Botania Mana Pool and Mana Spreader (or Pure Daisy)',
    prereqIds: [],
    rewardCredits: 380,
    rewardXp: 210,
    rewardItems: [
      { itemId: 'livingwood', qty: 8 },
      { itemId: 'livingrock', qty: 8 },
      { itemId: 'endoflame', qty: 1 },
    ],
    isCompleted: (_ch, wd) =>
      hasMachine(wd, 'mana_pool') &&
      (hasMachine(wd, 'mana_spreader') || hasMachine(wd, 'pure_daisy')),
  },
  {
    id: 'ks_botania_flora_runes',
    chapterId: 'chapter_botania',
    title: 'Generating Flora & Runic Altar',
    subtitle: 'Cultivate Endoflames, Hydroangeas, Thermalilies, or Rosa Arcana and forge Elemental Runes on a Runic Altar.',
    objectiveSummary: 'Place any Generating Flora & a Botania Runic Altar',
    prereqIds: ['ks_botania_daisy_pool'],
    rewardCredits: 740,
    rewardXp: 400,
    rewardItems: [
      { itemId: 'manasteel_ingot', qty: 4 },
      { itemId: 'mana_pearl', qty: 2 },
    ],
    isCompleted: (_ch, wd) =>
      (hasMachine(wd, 'endoflame') ||
        hasMachine(wd, 'hydroangeas') ||
        hasMachine(wd, 'thermalily') ||
        hasMachine(wd, 'rosa_arcana')) &&
      hasMachine(wd, 'botania_runic_altar'),
  },
  {
    id: 'ks_botania_terrasteel_flux',
    chapterId: 'chapter_botania',
    title: 'Terrasteel & Mana Fluxfield',
    subtitle: 'Forge Terrasteel on an Agglomeration Plate or bridge Botanical Mana directly into Forge Energy via a Mana Fluxfield.',
    objectiveSummary: 'Place a Terrasteel Plate or Mana Fluxfield',
    prereqIds: ['ks_botania_flora_runes'],
    rewardCredits: 1280,
    rewardXp: 680,
    rewardItems: [
      { itemId: 'terrasteel_ingot', qty: 1 },
      { itemId: 'rune_mana', qty: 2 },
    ],
    isCompleted: (ch, wd) =>
      hasMachine(wd, 'terrasteel_plate') ||
      hasMachine(wd, 'mana_fluxfield') ||
      countAll(ch, wd, 'terrasteel_ingot') >= 1,
  },

  // --- CHAPTER: 3D MULTIBLOCK REACTORS & FLUIDS ---
  {
    id: 'ks_fluid_network',
    chapterId: 'chapter_reactors',
    title: 'Pressurized Fluid Logistics',
    subtitle: 'Deploy Pressurized Fluid Pipes and a 64B Fluid Tank to store and route Coolant, Water, Lava, or Steam.',
    objectiveSummary: 'Place a Pressurized Fluid Tank and Pressurized Fluid Pipe',
    prereqIds: [],
    rewardCredits: 480,
    rewardXp: 260,
    rewardItems: [
      { itemId: 'pressurized_fluid_pipe', qty: 8 },
      { itemId: 'cryotheum_dust', qty: 4 },
    ],
    isCompleted: (_ch, wd) =>
      hasMachine(wd, 'fluid_tank') && hasMachine(wd, 'pressurized_fluid_pipe'),
  },
  {
    id: 'ks_multiblock_reactor',
    chapterId: 'chapter_reactors',
    title: '3D Multiblock Reactor Core',
    subtitle: 'Assemble a Multiblock Reactor Controller connected to Casings, Yellorium Fuel Rods, and a Control Rod Cap.',
    objectiveSummary: 'Place a Reactor Controller with Fuel Rod, Control Rod & Casings',
    prereqIds: ['ks_fluid_network'],
    rewardCredits: 1450,
    rewardXp: 820,
    rewardItems: [
      { itemId: 'yellorium_ingot', qty: 6 },
      { itemId: 'reactor_coolant_port', qty: 1 },
    ],
    isCompleted: (_ch, wd) =>
      hasMachine(wd, 'reactor_controller') &&
      hasMachine(wd, 'reactor_fuel_rod') &&
      hasMachine(wd, 'reactor_control_rod'),
  },
  {
    id: 'ks_active_steam_reactor',
    chapterId: 'chapter_reactors',
    title: 'Active Cryotheum Steam Loop',
    subtitle: 'Attach a Reactor Coolant & Steam Port to pipe pressurized Steam into a Steam Turbine at megabase output.',
    objectiveSummary: 'Place a Reactor Coolant Port alongside a Reactor Controller',
    prereqIds: ['ks_multiblock_reactor'],
    rewardCredits: 2100,
    rewardXp: 1150,
    rewardItems: [
      { itemId: 'cyanite_ingot', qty: 6 },
      { itemId: 'cryotheum_dust', qty: 8 },
    ],
    isCompleted: (_ch, wd) =>
      hasMachine(wd, 'reactor_controller') && hasMachine(wd, 'reactor_coolant_port'),
  },

  // --- CHAPTER: COMPUTERCRAFT TURTLES & REDSTONE LOGIC ---
  {
    id: 'ks_redstone_wireless',
    chapterId: 'chapter_turtles',
    title: 'Clocks & Wireless Redstone',
    subtitle: 'Automate your base signals with a Programmable Redstone Clock or Wireless Redstone Transmitter/Receiver pair.',
    objectiveSummary: 'Place a Redstone Clock, Comparator, or Wireless Redstone Link',
    prereqIds: [],
    rewardCredits: 390,
    rewardXp: 210,
    rewardItems: [
      { itemId: 'wireless_redstone_tx', qty: 1 },
      { itemId: 'wireless_redstone_rx', qty: 1 },
    ],
    isCompleted: (_ch, wd) =>
      hasMachine(wd, 'redstone_clock') ||
      hasMachine(wd, 'redstone_comparator') ||
      hasMachine(wd, 'wireless_redstone_tx') ||
      hasMachine(wd, 'wireless_redstone_rx'),
  },
  {
    id: 'ks_first_turtle',
    chapterId: 'chapter_turtles',
    title: 'Programmable ComputerCraft Turtle',
    subtitle: 'Craft and place a Mining, Farming, Builder, or Crafter Turtle, refuel it, and execute a Visual Routine or Lua script.',
    objectiveSummary: 'Place any ComputerCraft Programmable Turtle',
    prereqIds: ['ks_redstone_wireless'],
    rewardCredits: 920,
    rewardXp: 480,
    rewardItems: [
      { itemId: 'computer_core', qty: 2 },
      { itemId: 'coal', qty: 16 },
    ],
    isCompleted: (_ch, wd) =>
      hasMachine(wd, 'mining_turtle') ||
      hasMachine(wd, 'farming_turtle') ||
      hasMachine(wd, 'builder_turtle') ||
      hasMachine(wd, 'crafter_turtle'),
  },
  {
    id: 'ks_turtle_fleet',
    chapterId: 'chapter_turtles',
    title: 'Autonomous Factory Fleet',
    subtitle: 'Run at least 2 Programmable Turtles simultaneously across mining, farming, building, or crafting roles.',
    objectiveSummary: 'Have 2+ ComputerCraft Turtles deployed in your world',
    prereqIds: ['ks_first_turtle'],
    rewardCredits: 1650,
    rewardXp: 900,
    rewardItems: [
      { itemId: 'precision_mechanism', qty: 3 },
      { itemId: 'loot_bag_epic', qty: 1 },
    ],
    isCompleted: (_ch, wd) =>
      wd.machines.filter((m) => TURTLE_MACHINE_KINDS.includes(m.kind)).length >= 2,
  },
];
