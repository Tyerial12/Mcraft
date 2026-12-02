export type WorldMode = 'survival' | 'peaceful';
export type WorldMapType = 'standard' | 'skyblock' | 'oneblock' | 'lobby';
export type LobbyPortalId =
  | 'all_in_one'
  | 'ftb_ultimate'
  | 'draconic_evolution'
  | 'infinity_evolved'
  | 'direwolf20'
  | 'revelations'
  | 'unleashed'
  | 'skyblock'
  | 'oneblock';
export type FtbModpackId =
  | 'all_in_one'
  | 'ftb_ultimate'
  | 'draconic_evolution'
  | 'infinity_evolved'
  | 'direwolf20'
  | 'skyfactory'
  | 'revelations'
  | 'unleashed';
export type WorldAccessMode = 'private' | 'friends' | 'public';
export type CameraMode = 'first' | 'third';
export type DimensionId = 'overworld' | 'nether' | 'twilight' | 'the_end' | 'chaos_island';

export type GearRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'mythic';

export type SpellId =
  | 'arcane_bolt'
  | 'chain_lightning'
  | 'healing_nova'
  | 'tectonic_pulse'
  | 'blink_step'
  | 'flux_overdrive';

export type SkillBranch = 'combat' | 'arcane' | 'industry';

export type SkillNodeId =
  | 'combat_might'
  | 'combat_crit'
  | 'combat_vitality'
  | 'combat_bulwark'
  | 'arcane_reservoir'
  | 'arcane_regen'
  | 'arcane_spellpower'
  | 'arcane_haste'
  | 'industry_fortune'
  | 'industry_flux'
  | 'industry_alchemy'
  | 'industry_merchant';

export type TinkersModifierId =
  | 'mod_quartz_sharp'
  | 'mod_lapis_fortune'
  | 'mod_redstone_haste'
  | 'mod_obsidian_plating'
  | 'mod_blazegold_scorch'
  | 'mod_soul_vampiric';

export type RunicEnchantId =
  | 'rune_sharpness'
  | 'rune_protection'
  | 'rune_arcana'
  | 'rune_vampirism'
  | 'rune_efficiency'
  | 'rune_fortitude';

export type ElixirId =
  | 'elixir_health'
  | 'elixir_mana'
  | 'elixir_strength'
  | 'elixir_haste'
  | 'elixir_ironskin';

export type LootBagRarity = 'common' | 'rare' | 'epic';

export type BossId =
  | 'mech_warden'
  | 'cinder_colossus'
  | 'astral_lich'
  | 'wither'
  | 'ender_dragon'
  | 'chaos_guardian';

export type TownShrineId =
  | 'shrine_forgefire'
  | 'shrine_quarry'
  | 'shrine_aegis'
  | 'shrine_arcane';

export interface ActiveCombatBuff {
  id:
    | 'strength'
    | 'haste'
    | 'ironskin'
    | 'flux_overdrive'
    | 'mcmmo_mining'
    | 'mcmmo_woodcutting'
    | 'mcmmo_swords'
    | 'mcmmo_herbalism'
    | 'mcmmo_excavation'
    | TownShrineId;
  label: string;
  colorHex?: string;
  expiresAtMs: number;
  damageMultiplier?: number;
  attackMultiplier?: number;
  defenseBonus?: number;
  speedMultiplier?: number;
  moveSpeedMultiplier?: number;
  bonusHarvestPower?: number;
  spellPowerMultiplier?: number;
  craftSaveChanceBonus?: number;
}

export interface WaystoneNode {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  dimensionId: DimensionId;
  ownerId: string;
  ownerName: string;
  isPublic: boolean;
}

export interface ActiveBossHudState {
  bossId: BossId;
  name: string;
  title: string;
  dimensionId?: DimensionId;
  hp: number;
  maxHp: number;
  phase: number;
  distance?: number;
  aoeTelegraphing?: boolean;
  telegraphLabel?: string | null;
}

// Keep Firestore schema compatible ('wood' | 'stone' | 'iron' | 'diamond' | 'titanium_drill')
// while representing FTB Direwolf20 Mining Gadgets & Drills in the UI.
export type PickaxeTier = 'wood' | 'stone' | 'iron' | 'diamond' | 'titanium_drill';
export type ArmorTier = 'none' | 'leather' | 'iron' | 'titanium';
export type WeaponTier = 'fists' | 'stone_club' | 'iron_blade' | 'aether_cleaver';

export type MiningGadgetMode = 'single_1x1' | 'bore_3x3';
export type BuildingGadgetMode =
  | 'single'
  | 'floor_3x3'
  | 'wall_3x3'
  | 'line_5'
  | 'stairs_4'
  | 'arch_bridge'
  | 'watchtower_shell'
  | 'cottage_hut';

export type JobRoleId = 'miner' | 'woodcutter' | 'hunter' | 'builder' | 'farmer' | 'crafter';
export type PlayerClassId = JobRoleId | 'lumberjack' | 'engineer';

export interface JobRoleProgress {
  level: number;
  xp: number;
  totalActions: number;
}

export interface JobBoardContract {
  id: string;
  jobId: JobRoleId;
  title: string;
  description: string;
  targetCount: number;
  currentCount: number;
  rewardCoins: number;
  rewardJobXp: number;
  rewardGuildXp: number;
  completed: boolean;
  claimed?: boolean;
}

export interface TownCommissionOrder {
  id: string;
  npcName: string;
  npcRole: string;
  title: string;
  itemId: ResourceItemId;
  qty: number;
  rewardCoins: number;
  rewardGuildXp: number;
  rewardJobId: JobRoleId;
  rewardJobXp: number;
  fulfilled: boolean;
  bonusItemId?: ResourceItemId;
  bonusItemQty?: number;
}

export type WorkerTask =
  | 'wood'
  | 'iron'
  | 'stone'
  | 'food'
  | 'engineer'
  | 'rare'
  | 'carpenter'
  | 'smelter'
  | 'hunter'
  | 'alchemist'
  | 'courier'
  | 'arcanist';

export type WorkerJobCategory = 'gathering' | 'processing' | 'magic' | 'logistics';

export type WorkerExpeditionStatus =
  | 'at_base'
  | 'outbound'
  | 'working'
  | 'planting'
  | 'waiting_crops'
  | 'returning'
  | 'depositing'
  | 'foraging'
  | 'paused';

export type WorkerMealPriority = 'best_first' | 'basic_first';

export interface HiredWorker {
  id: string;
  name: string;
  task: WorkerTask;
  ownerId: string;
  ownerName: string;
  active: boolean;
  totalGathered: number;
  hiredAtMs: number;
  hunger?: number;
  starving?: boolean;
  rareUnlocked?: boolean;
  unlockedTierCost?: number;
  mealBoostCycles?: number;
  mealBoostChance?: number;
  lastMealId?: ResourceItemId;
  staminaDrainPerTrip?: number;
  foragingUntilMs?: number;
  expeditionStatus?: WorkerExpeditionStatus;
  assignedMachineId?: string;
  assignedMachineLabel?: string;
  assignedClaimId?: string;
  assignedClaimLabel?: string;
}

export type GuardTierId = 'iron_vanguard' | 'diamond_sentinel' | 'draconic_warden';
export type GuardPatrolStance = 'patrol_chunks' | 'patrol_claim' | 'hold_post' | 'follow_owner';

export interface HiredGuard {
  id: string;
  name: string;
  tier: GuardTierId;
  ownerId: string;
  ownerName: string;
  active: boolean;
  stance: GuardPatrolStance;
  hp: number;
  maxHp: number;
  attackDamage: number;
  patrolRadius: number;
  hireCost?: number;
  upkeepCost?: number;
  totalKills?: number;
  kills?: number;
  mobsSlain?: number;
  hiredAtMs: number;
  assignedClaimId?: string;
  assignedClaimLabel?: string;
  assignedMachineId?: string;
  assignedMachineLabel?: string;
  totalLootHauls?: number;
  postX?: number;
  postY?: number;
  postZ?: number;
  statusLabel?: string;
}

export type PersonalHelperCategory = 'resource' | 'food';
export type PersonalHelperStance = 'gather' | 'defend' | 'wait';
export type PersonalHelperDelivery = 'backpack' | 'chest';

export type PersonalHelperTaskId =
  | 'oak_logs'
  | 'cobble_coal'
  | 'copper_tin'
  | 'iron_ore'
  | 'clay_sand'
  | 'rubber_resin'
  | 'redstone_nikolite'
  | 'apples_wheat'
  | 'bread_rations'
  | 'beef_pork'
  | 'baked_potatoes'
  | 'forestry_honey';

export interface PersonalSurvivalHelper {
  id: string;
  ownerUid: string;
  ownerName: string;
  name: string;
  category: PersonalHelperCategory;
  taskId: PersonalHelperTaskId;
  stance: PersonalHelperStance;
  delivery: PersonalHelperDelivery;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnAtMs: number | null;
  equippedArmor: ResourceItemId | null;
  equippedWeapon: ResourceItemId | null;
  equippedTool: ResourceItemId | null;
  x: number;
  y: number;
  z: number;
  totalGathered: number;
  mobsSlain: number;
  gatherProgressSec: number;
  lastActionLabel?: string;
  attackAnimUntilMs?: number;
}

export type DraconicReactorPhase =
  | 'cold'
  | 'warming_up'
  | 'running'
  | 'stopping'
  | 'critical'
  | 'exploded';

export interface DraconicReactorLiveState {
  phase: DraconicReactorPhase;
  coreTempC: number; // 20..10000 °C
  containmentFieldPct: number; // 0..100 %
  energySaturationPct: number; // 0..100 %
  fuelConversionPct: number; // 0..100 %
  fuelBlocksLoaded: number; // Awakened Draconium blocks/ingots loaded (0..8)
  inputGateRfTick: number; // RF/t fed into containment shield (0..500000)
  outputGateRfTick: number; // RF/t extracted from reactor (0..2000000)
  generationRfTick: number; // Current live RF/t generated
  criticalCountdownSec: number; // 10..0 seconds before meltdown explosion
}

export interface DeathGravestoneRecord {
  id: string;
  x: number;
  y: number;
  z: number;
  dimensionId: DimensionId;
  diedAtMs: number;
  items: Partial<Record<ResourceItemId, number>>;
}

export interface JourneyWaypoint {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  dimensionId: DimensionId;
  colorHex: string;
  enabled: boolean;
}

export type FtbFlightSourceKind =
  | 'none'
  | 'flux_jetpack'
  | 'angel_ring'
  | 'draconic_chestplate'
  | 'creative_ring';

export interface FtbFlightHudState {
  available: boolean;
  active: boolean;
  hoverEnabled: boolean;
  boostTier: 1 | 2 | 3;
  sourceKind: FtbFlightSourceKind;
  sourceLabel: string;
  energyPercent: number;
}

export type McmmoSkillId = 'mining' | 'woodcutting' | 'swords' | 'herbalism' | 'excavation';

export interface McmmoSkillProgress {
  level: number;
  xp: number;
}

export interface SavedHomeLocation {
  name: string;
  x: number;
  y: number;
  z: number;
  dimensionId: DimensionId;
  updatedAtMs?: number;
}

export interface AuctionListing {
  id: string;
  sellerUid: string;
  sellerName: string;
  itemId: ResourceItemId;
  qty: number;
  priceCoins: number;
  listedAtMs?: number;
  createdAtMs?: number;
}

export interface PlayerChestShop {
  id: string;
  ownerUid: string;
  ownerName: string;
  x: number;
  y: number;
  z: number;
  itemId: ResourceItemId;
  qtyPerSale: number;
  priceCoins: number;
  stockCount: number;
}

export interface FtbClaimedChunk {
  cx: number;
  cz: number;
  forceLoaded?: boolean;
  claimedAtMs?: number;
}

export interface TradeOffer {
  id: string;
  senderUid: string;
  senderName: string;
  offerItemId: ResourceItemId | 'credits';
  offerQty: number;
  requestItemId: ResourceItemId | 'credits';
  requestQty: number;
  createdAtMs: number;
}

export type AugmentId =
  | 'aug_speed_flux'
  | 'aug_yield_sieve'
  | 'aug_fe_coil'
  | 'aug_me_bus';

export type BackEquipmentKind = 'none' | 'hang_glider' | 'flux_jetpack';

export type EquipmentSlotKey =
  | 'helmet'
  | 'chestplate'
  | 'leggings'
  | 'boots'
  | 'weapon'
  | 'offhand'
  | 'ring1'
  | 'ring2';

export interface EquippedGearSlots {
  helmet?: ResourceItemId | null;
  chestplate?: ResourceItemId | null;
  leggings?: ResourceItemId | null;
  boots?: ResourceItemId | null;
  /** Legacy single armor slot migrated automatically into chestplate */
  armor?: ResourceItemId | null;
  weapon?: ResourceItemId | null;
  offhand?: ResourceItemId | null;
  ring1?: ResourceItemId | null;
  ring2?: ResourceItemId | null;
}

export type MinecraftEnchantId =
  | 'efficiency'
  | 'fortune'
  | 'silk_touch'
  | 'sharpness'
  | 'protection'
  | 'unbreaking'
  | 'looting'
  | 'feather_falling'
  | 'mending';

export type PassiveAnimalKind = 'cow' | 'sheep' | 'pig' | 'chicken';

export interface PassiveAnimal {
  id: string;
  kind: PassiveAnimalKind;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  walkPhase?: number;
  wanderAngle?: number;
  wanderTimer?: number;
  hurtTimer?: number;
  breedCooldownMs?: number;
  sheared?: boolean;
  shearedAtMs?: number;
  loveTimer?: number;
  isBaby?: boolean;
  babyGrowAtMs?: number;
}

export type TerrainBlockKind =
  | 'air'
  | 'grass'
  | 'dirt'
  | 'farmland'
  | 'wheat_crop'
  | 'carrot_crop'
  | 'potato_crop'
  | 'oak_sapling'
  | 'tall_grass'
  | 'stone'
  | 'cobblestone'
  | 'gravel'
  | 'dust'
  | 'obsidian'
  | 'wood_log'
  | 'wood_planks'
  | 'leaves'
  | 'sand'
  | 'brick'
  | 'glass'
  | 'iron_block'
  | 'torch'
  | 'wood_door'
  | 'iron_door'
  | 'chest'
  | 'lever'
  | 'redstone_dust'
  | 'redstone_lamp'
  | 'crafting_table'
  | 'anvil'
  | 'enchanting_table'
  | 'bed'
  | 'cursed_earth'
  | 'coal_ore'
  | 'copper_ore'
  | 'iron_ore'
  | 'gold_ore'
  | 'crystal_ore'
  | 'diamond_ore'
  | 'mob_spawner'
  | 'water'
  | 'lava'
  | 'fire'
  | 'bedrock'
  | 'deepslate'
  | 'netherrack'
  | 'glowstone'
  | 'end_stone'
  | 'bookshelf'
  | 'sandstone'
  | 'mossy_cobble'
  | 'spruce_log'
  | 'spruce_leaves'
  | 'birch_log'
  | 'cactus'
  | 'furnace_block'
  | 'end_portal_frame';

export type FluidType =
  | 'water'
  | 'steam'
  | 'brine'
  | 'witch_water'
  | 'liquid_mana'
  | 'lava'
  | 'coolant'
  | 'nuclear_waste';

export type RedstoneControlMode = 'ignore' | 'high' | 'low';
export type FacingCardinal = 'N' | 'E' | 'S' | 'W';
export type ReactorOperationMode = 'passive_fe' | 'active_steam';
export type TurtleRole = 'mining' | 'farming' | 'builder' | 'crafter';
export type Ae2BusMode = 'import' | 'export' | 'storage' | 'interface';

export type MoltenMetalId =
  | 'molten_iron'
  | 'molten_copper'
  | 'molten_tin'
  | 'molten_gold'
  | 'molten_cobalt'
  | 'molten_ardite'
  | 'molten_bronze'
  | 'molten_electrum'
  | 'molten_manyullyn'
  | 'molten_obsidian';

export interface FluxNetworkChannel {
  id: string;
  name: string;
  ownerId: string;
  colorHex: string;
  wirelessCharging: boolean;
  bufferFe: number;
  maxBufferFe: number;
  lastInputFe?: number;
  lastOutputFe?: number;
}

export type SieveMeshTier = 'string' | 'flint' | 'iron' | 'diamond';
export type SieveInputKind =
  | 'dirt'
  | 'gravel'
  | 'sand'
  | 'dust'
  | 'soul_sand'
  | 'crushed_netherrack';
export type BonsaiSoilTier = 'dirt' | 'grass' | 'inferium' | 'supremium';
export type BonsaiSaplingId =
  | 'oak_sapling'
  | 'inferium_essence'
  | 'prudentium_essence'
  | 'supremium_essence';

export type ResourceBeeId =
  | 'iron_bee'
  | 'gold_bee'
  | 'redstone_bee'
  | 'diamond_bee'
  | 'uranium_bee'
  | 'ender_bee'
  | 'draconic_bee';

export type VoidMinerLensId =
  | 'lens_crystal'
  | 'lens_uranium'
  | 'lens_nether'
  | 'lens_twilight'
  | 'lens_quantum';

export type SingularityTargetId =
  | 'metallic_singularity'
  | 'arcane_singularity'
  | 'botanical_singularity'
  | 'quantum_singularity';

export type Ae2StorageDriveId =
  | 'ae2_cell_1k'
  | 'ae2_cell_4k'
  | 'ae2_cell_16k'
  | 'ae2_cell_64k'
  | 'ae2_cell_quantum';

export interface Ae2PatternEntry {
  recipeId: string;
  autoStockTarget?: number;
}

export interface Ae2CraftJob {
  id: string;
  recipeId: string;
  remainingQty: number;
  progressSec: number;
}

export type MachineKind =
  // Core FTB Direwolf20 Tech Machines
  | 'firewood_splitter'
  | 'firewood_boiler'
  | 'forestry_multifarm'
  | 'powah_reactor'
  | 'flux_battery'
  | 'digital_miner'
  | 'sag_mill'
  | 'alloy_smelter'
  | 'me_controller'
  | 'molecular_assembler'
  | 'dire_automator'
  // New RPG-Essential & FTB All-in-One Machines
  | 'mana_condenser'
  | 'runic_infuser'
  | 'tinkers_forge'
  | 'alchemical_brewer'
  | 'soul_extractor'
  | 'botany_pot'
  | 'auto_cooker'
  | 'enrichment_chamber'
  | 'waystone'
  | 'nether_portal'
  | 'twilight_portal'
  // Vanilla & Modded Logistics, Ex Nihilo & Automation Machines
  | 'sieve'
  | 'crucible'
  | 'oak_barrel'
  | 'stone_barrel'
  | 'cobble_generator'
  | 'auto_hammer'
  | 'auto_sieve'
  | 'bonsai_pot'
  | 'hopper'
  | 'item_pipe'
  | 'fluid_pipe'
  | 'laser_quarry'
  | 'tree_harvester'
  | 'mob_grinder'
  // Six-Age FTB Expansion: 5x Ore Processing, Fluids, Nuclear, Agri, Bees, Void & Creative Endgame
  | 'water_pump'
  | 'purification_chamber'
  | 'chemical_washer'
  | 'crystal_dissolver'
  | 'fission_reactor'
  | 'steam_turbine'
  | 'growth_accelerator'
  | 'productive_apiary'
  | 'void_ore_miner'
  | 'singularity_compressor'
  | 'antimatter_synthesizer'
  | 'creative_flux_cell'
  | 'creative_fluid_tank'
  | 'creative_compressor'
  // Authentic Minecraft + Flagship FTB Expansion: Furnace, ProjectE, Flux Networks, Tinkers' Smeltery, End Portal
  | 'furnace'
  | 'transmutation_table'
  | 'emc_collector'
  | 'flux_plug'
  | 'flux_point'
  | 'flux_controller'
  | 'ender_tesseract'
  | 'smeltery_controller'
  | 'end_portal'
  // FTB Remake — Create Kinetic Engineering
  | 'waterwheel'
  | 'windmill_bearing'
  | 'kinetic_shaft'
  | 'cogwheel'
  | 'gearbox'
  | 'mechanical_press'
  | 'mechanical_mixer'
  | 'mechanical_belt'
  | 'deployer'
  | 'kinetic_alternator'
  // FTB Remake — Deep AE2 Channels, Buses & Crafting CPUs
  | 'me_glass_cable'
  | 'me_dense_cable'
  | 'me_import_bus'
  | 'me_export_bus'
  | 'me_storage_bus'
  | 'me_interface'
  | 'me_crafting_cpu'
  | 'me_coprocessor'
  // FTB Remake — Botania & Arcane Magic-Tech
  | 'mana_pool'
  | 'mana_spreader'
  | 'pure_daisy'
  | 'endoflame'
  | 'hydroangeas'
  | 'thermalily'
  | 'rosa_arcana'
  | 'botania_runic_altar'
  | 'terrasteel_plate'
  | 'mana_fluxfield'
  // FTB Remake — 3D Multiblock Reactors & Pressurized Fluid Pipes
  | 'reactor_controller'
  | 'reactor_casing'
  | 'reactor_fuel_rod'
  | 'reactor_control_rod'
  | 'reactor_coolant_port'
  | 'pressurized_fluid_pipe'
  | 'fluid_tank'
  // FTB Remake — ComputerCraft Programmable Turtles & Redstone Logic
  | 'mining_turtle'
  | 'farming_turtle'
  | 'builder_turtle'
  | 'crafter_turtle'
  | 'redstone_repeater'
  | 'redstone_comparator'
  | 'redstone_clock'
  | 'wireless_redstone_tx'
  | 'wireless_redstone_rx'
  // FTB Ultimate (IC2, GregTech, Thaumcraft) & Draconic Evolution Endgame Machines
  | 'ic2_macerator'
  | 'ic2_compressor'
  | 'ic2_mass_fabricator'
  | 'gt_blast_furnace'
  | 'gt_fusion_reactor'
  | 'thaumic_crucible'
  | 'draconic_fusion_core'
  | 'draconic_energy_core'
  | 'draconic_reactor'
  // Draconic Evolution Physical Fusion Crafting Injectors
  | 'fusion_injector_basic'
  | 'fusion_injector_wyvern'
  | 'fusion_injector_draconic'
  | 'fusion_injector_chaotic'
  // Expanded FTB Ultimate 18-Mod Classic Machines (RedPower 2, Railcraft, Factorization, MFR, Soul Shards, Compact Solars, EnderStorage)
  | 'rp2_alloy_furnace'
  | 'rp2_blulectric_solar'
  | 'rc_coke_oven'
  | 'rc_blast_furnace'
  | 'rc_steam_boiler'
  | 'fz_crystallizer'
  | 'fz_barrel'
  | 'mfr_harvester'
  | 'mfr_mob_grinder'
  | 'mfr_laser_drill'
  | 'soul_cage'
  | 'compact_hv_solar'
  | 'compact_ultimate_solar'
  | 'ender_storage_chest'
  // Legacy machine aliases mapped gracefully if loaded from older saves
  | 'coal_generator'
  | 'solar_array'
  | 'battery_bank'
  | 'auto_miner'
  | 'electric_smelter'
  | 'auto_crafter'
  | 'storage_terminal'
  | 'claim_beacon';

export type ResourceItemId =
  // Terrain & Building Blocks
  | 'grass'
  | 'dirt'
  | 'stone'
  | 'cobblestone'
  | 'wood_log'
  | 'wood_planks'
  | 'leaves'
  | 'sand'
  | 'brick'
  | 'glass'
  | 'iron_block'
  | 'torch'
  | 'wood_door'
  | 'iron_door'
  | 'chest'
  | 'lever'
  | 'mob_spawner'
  // Raw Ores & Forestry / Firewood Fuels
  | 'coal'
  | 'copper_ore'
  | 'iron_ore'
  | 'gold_ore'
  | 'crystal_ore'
  | 'diamond'
  | 'firewood_bundle'
  | 'sawdust'
  // Mekanism & Ender IO Crushed Ore Clumps
  | 'crushed_copper'
  | 'crushed_iron'
  | 'crushed_gold'
  | 'crushed_osmium'
  // Smelted Ingots, Alloys & AE2 Processors
  | 'copper_ingot'
  | 'iron_ingot'
  | 'gold_ingot'
  | 'aether_crystal'
  | 'steel_plate'
  | 'energetic_alloy'
  | 'vibrant_alloy'
  | 'blazegold_ingot'
  | 'certus_processor'
  // RPG Magic, Alchemy, Dimensional & Boss Materials
  | 'mana_crystal'
  | 'arcane_rune'
  | 'mystic_herb'
  | 'monster_essence'
  | 'soul_core'
  | 'xp_tome'
  | 'boss_key'
  | 'brimstone_ore'
  | 'brimstone_ingot'
  | 'twilight_crystal'
  | 'twilight_alloy'
  | 'boss_trophy_warden'
  | 'boss_trophy_colossus'
  | 'boss_trophy_lich'
  | 'warden_sonic_cleaver'
  | 'cinder_inferno_blade'
  | 'wither_soul_reaper'
  | 'lich_astral_scepter'
  | 'dragon_void_fang'
  // Alchemical Combat Elixirs
  | 'elixir_health'
  | 'elixir_mana'
  | 'elixir_strength'
  | 'elixir_haste'
  | 'elixir_ironskin'
  // Tiered FTB Loot Bags
  | 'loot_bag_common'
  | 'loot_bag_rare'
  | 'loot_bag_epic'
  // Ender IO Universal Conduit
  | 'power_cable'
  // Machine Augment Addons
  | 'aug_speed_flux'
  | 'aug_yield_sieve'
  | 'aug_fe_coil'
  | 'aug_me_bus'
  // Placeable FTB Direwolf20 Machines
  | 'firewood_splitter'
  | 'firewood_boiler'
  | 'forestry_multifarm'
  | 'powah_reactor'
  | 'flux_battery'
  | 'digital_miner'
  | 'sag_mill'
  | 'alloy_smelter'
  | 'me_controller'
  | 'molecular_assembler'
  | 'dire_automator'
  // Placeable RPG & All-in-One Machines
  | 'mana_condenser'
  | 'runic_infuser'
  | 'tinkers_forge'
  | 'alchemical_brewer'
  | 'soul_extractor'
  | 'botany_pot'
  | 'auto_cooker'
  | 'enrichment_chamber'
  | 'waystone'
  | 'nether_portal'
  | 'twilight_portal'
  // Legacy / Consumable items
  | 'coal_generator'
  | 'solar_array'
  | 'battery_bank'
  | 'auto_miner'
  | 'electric_smelter'
  | 'auto_crafter'
  | 'storage_terminal'
  | 'claim_beacon'
  | 'cooked_ration'
  // Vanilla Minecraft Blocks, Stations, Farming, Food, Buckets & Mob/Animal Drops
  | 'farmland'
  | 'oak_sapling'
  | 'gravel'
  | 'dust'
  | 'obsidian'
  | 'crafting_table'
  | 'anvil'
  | 'enchanting_table'
  | 'bed'
  | 'redstone_dust'
  | 'redstone_lamp'
  | 'cursed_earth'
  | 'wheat_seeds'
  | 'wheat'
  | 'carrot'
  | 'potato'
  | 'baked_potato'
  | 'bread'
  | 'raw_beef'
  | 'cooked_beef'
  | 'raw_pork'
  | 'cooked_pork'
  | 'apple'
  | 'wool'
  | 'leather'
  | 'feather'
  | 'bone'
  | 'bonemeal'
  | 'string'
  | 'gunpowder'
  | 'lapis_lazuli'
  | 'redstone'
  | 'wooden_hoe'
  | 'empty_bucket'
  | 'water_bucket'
  | 'lava_bucket'
  // Modded Minecraft Ex Nihilo, Logistics, Flight & Automation Gear
  | 'wood_hammer'
  | 'stone_hammer'
  | 'iron_hammer'
  | 'sieve'
  | 'crucible'
  | 'hopper'
  | 'item_pipe'
  | 'fluid_pipe'
  | 'laser_quarry'
  | 'tree_harvester'
  | 'mob_grinder'
  | 'flux_jetpack'
  | 'hang_glider'
  | 'dank_backpack'
  // FTB Modpack Artifacts, Tinkers' Construct, Mystical Agriculture & Draconic Gear
  | 'angel_ring'
  | 'ender_tesseract'
  | 'mystical_iron_seeds'
  | 'mystical_diamond_seeds'
  | 'mystical_virex_seeds'
  | 'mystical_essence'
  | 'wyvern_core'
  | 'draconic_chestplate'
  | 'draconic_staff'
  | 'tinkers_hammer'
  | 'tinkers_cleaver'
  | 'tinkers_rapier'
  | 'ender_pearl'
  | 'blaze_rod'
  | 'emerald'
  // Multi-Step 3x3 Workbench & Tool Assembly Structural Components
  | 'machine_frame'
  | 'copper_coil'
  | 'gear_assembly'
  | 'tool_rod'
  // Six-Age FTB Expansion: 3x-5x Ore Chain & Nuclear Fuels
  | 'clump_iron'
  | 'clump_copper'
  | 'clump_gold'
  | 'shard_iron'
  | 'shard_copper'
  | 'shard_gold'
  | 'crystal_iron'
  | 'crystal_copper'
  | 'crystal_gold'
  | 'uranium_ore'
  | 'uranium_ingot'
  | 'uranium_fuel_rod'
  | 'plutonium_waste'
  // AE2 Tiered Storage Drives
  | 'ae2_cell_1k'
  | 'ae2_cell_4k'
  | 'ae2_cell_16k'
  | 'ae2_cell_64k'
  | 'ae2_cell_quantum'
  // Mystical Agriculture Essence Ladder & Tiered Resource Seeds
  | 'inferium_essence'
  | 'prudentium_essence'
  | 'tertium_essence'
  | 'imperium_essence'
  | 'supremium_essence'
  | 'infusion_crystal'
  | 'master_infusion_crystal'
  | 'coal_seeds'
  | 'iron_seeds'
  | 'gold_seeds'
  | 'redstone_seeds'
  | 'diamond_seeds'
  | 'virex_seeds'
  | 'uranium_seeds'
  | 'nether_seeds'
  | 'twilight_seeds'
  | 'nether_star_seeds'
  // Productive Bees & Apiary Products
  | 'iron_bee'
  | 'gold_bee'
  | 'redstone_bee'
  | 'diamond_bee'
  | 'uranium_bee'
  | 'ender_bee'
  | 'draconic_bee'
  | 'honeycomb'
  | 'royal_jelly'
  // Void Ore Miner Lenses
  | 'lens_crystal'
  | 'lens_uranium'
  | 'lens_nether'
  | 'lens_twilight'
  | 'lens_quantum'
  // Endgame Singularities, Antimatter, Infinity Star & Creative Artifacts
  | 'metallic_singularity'
  | 'arcane_singularity'
  | 'botanical_singularity'
  | 'quantum_singularity'
  | 'antimatter_pellet'
  | 'ftb_infinity_star'
  | 'creative_flight_matrix'
  // Placeable Six-Age FTB Expansion Machines
  | 'water_pump'
  | 'purification_chamber'
  | 'chemical_washer'
  | 'crystal_dissolver'
  | 'fission_reactor'
  | 'steam_turbine'
  | 'growth_accelerator'
  | 'productive_apiary'
  | 'void_ore_miner'
  | 'singularity_compressor'
  | 'antimatter_synthesizer'
  | 'creative_flux_cell'
  | 'creative_fluid_tank'
  | 'creative_compressor'
  // FTB Skyblock Ex Nihilo Tools, Meshes, Materials & Automation Machines
  | 'wooden_crook'
  | 'bone_crook'
  | 'silkworm'
  | 'stone_pebble'
  | 'diamond_hammer'
  | 'clay_ball'
  | 'porcelain_clay'
  | 'mesh_string'
  | 'mesh_flint'
  | 'mesh_iron'
  | 'mesh_diamond'
  | 'crushed_netherrack'
  | 'soul_sand'
  | 'ancient_spores'
  | 'drop_of_evil'
  | 'witch_water_bucket'
  | 'oak_barrel'
  | 'stone_barrel'
  | 'cobble_generator'
  | 'auto_hammer'
  | 'auto_sieve'
  | 'bonsai_pot'
  // Authentic Minecraft Vanilla Items, Mob Drops, Food & Workstations
  | 'stick'
  | 'charcoal'
  | 'flint'
  | 'rotten_flesh'
  | 'spider_eye'
  | 'ender_eye'
  | 'nether_star'
  | 'shield'
  | 'bow'
  | 'arrow'
  | 'shears'
  | 'bookshelf'
  | 'glowstone_dust'
  | 'raw_mutton'
  | 'cooked_mutton'
  | 'raw_chicken'
  | 'cooked_chicken'
  | 'egg'
  | 'deepslate'
  | 'netherrack'
  | 'glowstone'
  | 'end_stone'
  | 'sandstone'
  | 'mossy_cobble'
  | 'furnace'
  | 'end_portal'
  // ProjectE Transmutation & EMC Fuels
  | 'philosophers_stone'
  | 'alchemical_coal'
  | 'mobius_fuel'
  | 'aeternalis_fuel'
  | 'dark_matter'
  | 'red_matter'
  | 'klein_star'
  | 'transmutation_table'
  | 'emc_collector'
  // Flux Networks Wireless Energy
  | 'flux_dust'
  | 'flux_core'
  | 'flux_plug'
  | 'flux_point'
  | 'flux_controller'
  // Tinkers' Construct Smeltery & Molten Alloys
  | 'tin_ore'
  | 'tin_ingot'
  | 'bronze_ingot'
  | 'electrum_ingot'
  | 'cobalt_ore'
  | 'cobalt_ingot'
  | 'ardite_ore'
  | 'ardite_ingot'
  | 'manyullyn_ingot'
  | 'seared_brick'
  | 'smeltery_controller'
  // Curios / Baubles Equippable FTB Rings
  | 'ring_of_iron_skin'
  | 'ring_of_haste'
  | 'ring_of_valor'
  // Regular Minecraft Armor Sets (Leather, Iron, Gold, Diamond, Netherite)
  | 'leather_helmet'
  | 'leather_chestplate'
  | 'leather_leggings'
  | 'leather_boots'
  | 'iron_helmet'
  | 'iron_chestplate'
  | 'iron_leggings'
  | 'iron_boots'
  | 'gold_helmet'
  | 'gold_chestplate'
  | 'gold_leggings'
  | 'gold_boots'
  | 'diamond_helmet'
  | 'diamond_chestplate'
  | 'diamond_leggings'
  | 'diamond_boots'
  | 'netherite_helmet'
  | 'netherite_chestplate'
  | 'netherite_leggings'
  | 'netherite_boots'
  // Flagship FTB Modded Armor Sets (Tinkers' Bronze, Thermal Flux, Mystical Supremium, MekaSuit, Awakened Draconic)
  | 'bronze_helmet'
  | 'bronze_chestplate'
  | 'bronze_leggings'
  | 'bronze_boots'
  | 'flux_helmet'
  | 'flux_chestplate'
  | 'flux_leggings'
  | 'flux_boots'
  | 'supremium_helmet'
  | 'supremium_chestplate'
  | 'supremium_leggings'
  | 'supremium_boots'
  | 'mekasuit_helmet'
  | 'mekasuit_chestplate'
  | 'mekasuit_leggings'
  | 'mekasuit_boots'
  | 'draconic_helmet'
  | 'draconic_leggings'
  | 'draconic_boots'
  // Regular Minecraft & Flagship FTB Weapons
  | 'wooden_sword'
  | 'stone_sword'
  | 'iron_sword'
  | 'gold_sword'
  | 'diamond_sword'
  | 'netherite_sword'
  | 'iron_axe'
  | 'diamond_axe'
  | 'bronze_sword'
  | 'flux_sword'
  | 'supremium_sword'
  | 'atomic_disassembler'
  | 'wyvern_sword'
  // FTB Remake — Create Kinetic Engineering Materials & Machines
  | 'andesite_alloy'
  | 'zinc_ore'
  | 'zinc_ingot'
  | 'brass_ingot'
  | 'iron_sheet'
  | 'copper_sheet'
  | 'brass_sheet'
  | 'precision_mechanism'
  | 'waterwheel'
  | 'windmill_bearing'
  | 'kinetic_shaft'
  | 'cogwheel'
  | 'gearbox'
  | 'mechanical_press'
  | 'mechanical_mixer'
  | 'mechanical_belt'
  | 'deployer'
  | 'kinetic_alternator'
  // FTB Remake — Deep AE2 Materials & Network Blocks
  | 'certus_quartz'
  | 'fluix_crystal'
  | 'logic_circuit'
  | 'me_glass_cable'
  | 'me_dense_cable'
  | 'me_import_bus'
  | 'me_export_bus'
  | 'me_storage_bus'
  | 'me_interface'
  | 'me_crafting_cpu'
  | 'me_coprocessor'
  // FTB Remake — Botania & Arcane Magic-Tech Materials & Blocks
  | 'livingwood'
  | 'livingrock'
  | 'manasteel_ingot'
  | 'mana_pearl'
  | 'mana_diamond'
  | 'terrasteel_ingot'
  | 'rune_water'
  | 'rune_fire'
  | 'rune_earth'
  | 'rune_air'
  | 'rune_mana'
  | 'mana_pool'
  | 'mana_spreader'
  | 'pure_daisy'
  | 'endoflame'
  | 'hydroangeas'
  | 'thermalily'
  | 'rosa_arcana'
  | 'botania_runic_altar'
  | 'terrasteel_plate'
  | 'mana_fluxfield'
  // FTB Remake — 3D Multiblock Reactor & Pressurized Fluid Materials & Blocks
  | 'graphite_ingot'
  | 'yellorium_ingot'
  | 'cyanite_ingot'
  | 'cryotheum_dust'
  | 'reactor_controller'
  | 'reactor_casing'
  | 'reactor_fuel_rod'
  | 'reactor_control_rod'
  | 'reactor_coolant_port'
  | 'pressurized_fluid_pipe'
  | 'fluid_tank'
  // FTB Remake — ComputerCraft Turtles & Redstone Logic
  | 'computer_core'
  | 'turtle_chassis'
  | 'redstone_crystal'
  | 'mining_turtle'
  | 'farming_turtle'
  | 'builder_turtle'
  | 'crafter_turtle'
  | 'redstone_repeater'
  | 'redstone_comparator'
  | 'redstone_clock'
  | 'wireless_redstone_tx'
  | 'wireless_redstone_rx'
  // FTB Ultimate (IC2, GregTech, Thaumcraft) Materials, Gear & Machines
  | 'rubber_resin'
  | 'rubber_bar'
  | 'electronic_circuit'
  | 'advanced_circuit'
  | 'uu_matter'
  | 'titanium_ingot'
  | 'iridium_plate'
  | 'vis_shard'
  | 'thaumium_ingot'
  | 'nitor'
  | 'thaumic_wand'
  | 'quantum_helmet'
  | 'quantum_chestplate'
  | 'quantum_leggings'
  | 'quantum_boots'
  | 'ic2_macerator'
  | 'ic2_compressor'
  | 'ic2_mass_fabricator'
  | 'gt_blast_furnace'
  | 'gt_fusion_reactor'
  | 'thaumic_crucible'
  // Draconic Evolution Endgame Materials, Cores, Gear & Machines
  | 'draconium_ore'
  | 'draconium_dust'
  | 'draconium_ingot'
  | 'dragon_heart'
  | 'awakened_draconium'
  | 'chaos_shard'
  | 'draconic_core'
  | 'awakened_core'
  | 'chaotic_core'
  | 'draconic_bow'
  | 'awakened_draconic_pickaxe'
  | 'awakened_draconic_sword'
  | 'awakened_draconic_axe'
  | 'draconic_fusion_core'
  | 'draconic_energy_core'
  | 'draconic_reactor'
  // Draconic Evolution Physical Fusion Crafting Injectors
  | 'fusion_injector_basic'
  | 'fusion_injector_wyvern'
  | 'fusion_injector_draconic'
  | 'fusion_injector_chaotic'
  // Expanded FTB Ultimate 18-Mod Items, Gear & Machines
  | 'nikolite_dust'
  | 'red_alloy_ingot'
  | 'coal_coke'
  | 'dark_iron_ingot'
  | 'soul_shard_gem'
  | 'gravi_chestplate'
  | 'adv_diamond_drill'
  | 'mystcraft_linking_book'
  | 'wooden_pickaxe'
  | 'stone_pickaxe'
  | 'iron_pickaxe'
  | 'diamond_pickaxe'
  | 'wooden_axe'
  | 'stone_axe'
  | 'wooden_shovel'
  | 'stone_shovel'
  | 'iron_shovel'
  | 'rp2_alloy_furnace'
  | 'rp2_blulectric_solar'
  | 'rc_coke_oven'
  | 'rc_blast_furnace'
  | 'rc_steam_boiler'
  | 'fz_crystallizer'
  | 'fz_barrel'
  | 'mfr_harvester'
  | 'mfr_mob_grinder'
  | 'mfr_laser_drill'
  | 'soul_cage'
  | 'compact_hv_solar'
  | 'compact_ultimate_solar'
  | 'ender_storage_chest'
  // Frontier Expansion: Base Defenses, Ranged Weapons, Ammo, Pet Treats & Trophy Pedestals
  | 'iron_spike_trap'
  | 'ballista_turret'
  | 'arcane_prism_turret'
  | 'draconic_laser_turret'
  | 'shield_pylon'
  | 'repeating_crossbow'
  | 'runic_longbow'
  | 'flux_railgun'
  | 'steel_bolt'
  | 'frost_arrow'
  | 'flux_cell'
  | 'pet_treat'
  | 'mount_saddle'
  | 'trophy_pedestal';

export interface CharacterAppearance {
  skinColor: string;
  shirtColor: string;
  pantsColor: string;
  hairColor: string;
  accentColor: string;
}

export interface PersonalSpawnPoint {
  x: number;
  y: number;
  z: number;
  claimId: string;
  claimLabel: string;
}

export interface WorldPlayerState {
  level: number;
  xp: number;
  credits: number;
  health: number;
  maxHealth: number;
  mana?: number;
  maxMana?: number;
  skillPoints?: number;
  allocatedSkills?: Partial<Record<SkillNodeId, number>>;
  unlockedSpellIds?: SpellId[];
  equippedSpells?: (SpellId | null)[];
  weaponRarity?: GearRarity;
  armorRarity?: GearRarity;
  tinkersModifiers?: TinkersModifierId[];
  runicEnchants?: RunicEnchantId[];
  activeDimension?: DimensionId;
  defeatedBossIds?: BossId[];
  bossKillCount?: number;
  discoveredWaystoneIds?: string[];
  hunger?: number;
  maxHunger?: number;
  saturation?: number;
  claimedQuestIds?: string[];
  pickaxeTier: PickaxeTier;
  armorTier: ArmorTier;
  weaponTier: WeaponTier;
  miningGadgetMode?: MiningGadgetMode;
  buildingGadgetMode?: BuildingGadgetMode;
  playerClass?: PlayerClassId;
  secondaryClass?: PlayerClassId | null;
  classLocked?: boolean;
  hiredWorkers?: HiredWorker[];
  hiredGuards?: HiredGuard[];
  workerMealPriority?: WorkerMealPriority;
  backEquipment?: BackEquipmentKind;
  equippedSlots?: EquippedGearSlots;
  gearDurability?: Partial<Record<ResourceItemId, number>>;
  jetpackEnergy?: number;
  maxJetpackEnergy?: number;
  ftbFlightActive?: boolean;
  ftbHoverEnabled?: boolean;
  ftbBoostTier?: 1 | 2 | 3;
  ftbFlightBoostTier?: 1 | 2 | 3;
  dankUnlocked?: boolean;
  dankAutoPickup?: boolean;
  dankInventory?: Partial<Record<ResourceItemId, number>>;
  toolEnchants?: Partial<Record<MinecraftEnchantId, number>>;
  customToolName?: string;
  homes?: Record<string, SavedHomeLocation>;
  savedHomes?: SavedHomeLocation[];
  lastBackLocation?: { x: number; y: number; z: number; dimensionId: DimensionId } | null;
  lastLocationBeforeTp?: { x: number; y: number; z: number; dimensionId: DimensionId } | null;
  kitCooldowns?: Record<string, number>;
  claimedKitTimestamps?: Record<string, number>;
  mcmmoSkills?: Partial<Record<McmmoSkillId, McmmoSkillProgress>>;
  activeJobs?: JobRoleId[];
  jobProgress?: Partial<Record<JobRoleId, JobRoleProgress>>;
  activeJobContracts?: JobBoardContract[];
  guildRankXp?: number;
  townBankCoins?: number;
  townBankLastDividendDay?: number;
  townCommissions?: TownCommissionOrder[];
  inventory: Partial<Record<ResourceItemId, number>>;
  hotbar: (ResourceItemId | null)[];
  selectedSlot: number;
  personalSpawn?: PersonalSpawnPoint | null;
  // Pure FTB Minecraft State: ProjectE EMC Knowledge, Shield, Vein-Mining
  emcBalance?: number;
  learnedEmcItems?: ResourceItemId[];
  offhandShield?: boolean;
  veinMineEnabled?: boolean;
  treeCapitatorEnabled?: boolean;
  // Private Per-Player Town Vault Chest (STRICTLY uid-private; never shared in world.chestInventories)
  personalVaultInventory?: Partial<Record<ResourceItemId, number>>;
  // Strictly ONE (1) Personal Combat & Gathering Survival Helper per joining player
  personalHelper?: PersonalSurvivalHelper | null;
  // Draconic Evolution Armor Energy Shield & Entropy
  draconicShieldPoints?: number;
  draconicShieldEntropy?: number;
  draconicArmorRf?: number;
  // Death Gravestone & JourneyMap Waypoints
  deathGravestone?: DeathGravestoneRecord | null;
  journeyWaypoints?: JourneyWaypoint[];
}

export interface CharacterProfile {
  uid: string;
  displayName: string;
  characterName: string;
  level: number;
  xp: number;
  credits: number;
  health: number;
  maxHealth: number;
  mana?: number;
  maxMana?: number;
  skillPoints?: number;
  allocatedSkills?: Partial<Record<SkillNodeId, number>>;
  unlockedSpellIds?: SpellId[];
  equippedSpells?: (SpellId | null)[];
  weaponRarity?: GearRarity;
  armorRarity?: GearRarity;
  tinkersModifiers?: TinkersModifierId[];
  runicEnchants?: RunicEnchantId[];
  activeDimension?: DimensionId;
  defeatedBossIds?: BossId[];
  bossKillCount?: number;
  discoveredWaystoneIds?: string[];
  hunger?: number;
  maxHunger?: number;
  saturation?: number;
  claimedQuestIds?: string[];
  pickaxeTier: PickaxeTier;
  armorTier: ArmorTier;
  weaponTier: WeaponTier;
  cameraMode: CameraMode;
  miningGadgetMode?: MiningGadgetMode;
  buildingGadgetMode?: BuildingGadgetMode;
  playerClass?: PlayerClassId;
  secondaryClass?: PlayerClassId | null;
  classLocked?: boolean;
  hiredWorkers?: HiredWorker[];
  hiredGuards?: HiredGuard[];
  workerMealPriority?: WorkerMealPriority;
  backEquipment?: BackEquipmentKind;
  equippedSlots?: EquippedGearSlots;
  gearDurability?: Partial<Record<ResourceItemId, number>>;
  jetpackEnergy?: number;
  maxJetpackEnergy?: number;
  ftbFlightActive?: boolean;
  ftbHoverEnabled?: boolean;
  ftbBoostTier?: 1 | 2 | 3;
  ftbFlightBoostTier?: 1 | 2 | 3;
  dankUnlocked?: boolean;
  dankAutoPickup?: boolean;
  dankInventory?: Partial<Record<ResourceItemId, number>>;
  toolEnchants?: Partial<Record<MinecraftEnchantId, number>>;
  armorEnchants?: Partial<Record<MinecraftEnchantId, number>>;
  customToolName?: string;
  homes?: Record<string, SavedHomeLocation>;
  savedHomes?: SavedHomeLocation[];
  lastBackLocation?: { x: number; y: number; z: number; dimensionId: DimensionId } | null;
  lastLocationBeforeTp?: { x: number; y: number; z: number; dimensionId: DimensionId } | null;
  kitCooldowns?: Record<string, number>;
  claimedKitTimestamps?: Record<string, number>;
  mcmmoSkills?: Partial<Record<McmmoSkillId, McmmoSkillProgress>>;
  activeJobs?: JobRoleId[];
  jobProgress?: Partial<Record<JobRoleId, JobRoleProgress>>;
  activeJobContracts?: JobBoardContract[];
  guildRankXp?: number;
  townBankCoins?: number;
  townBankLastDividendDay?: number;
  townCommissions?: TownCommissionOrder[];
  appearance: CharacterAppearance;
  inventory: Partial<Record<ResourceItemId, number>>;
  hotbar: (ResourceItemId | null)[];
  selectedSlot: number;
  totalBlocksMined: number;
  totalBlocksPlaced: number;
  updatedAtMs: number;
  // Pure FTB Minecraft State: ProjectE EMC Knowledge, Shield, Vein-Mining
  emcBalance?: number;
  learnedEmcItems?: ResourceItemId[];
  offhandShield?: boolean;
  veinMineEnabled?: boolean;
  treeCapitatorEnabled?: boolean;
  // Private Per-Player Town Vault Chest (STRICTLY uid-private; never shared in world.chestInventories)
  personalVaultInventory?: Partial<Record<ResourceItemId, number>>;
  // Strictly ONE (1) Personal Combat & Gathering Survival Helper per joining player
  personalHelper?: PersonalSurvivalHelper | null;
  // Draconic Evolution Armor Energy Shield & Entropy
  draconicShieldPoints?: number;
  draconicShieldEntropy?: number;
  draconicArmorRf?: number;
  // Death Gravestone & JourneyMap Waypoints
  deathGravestone?: DeathGravestoneRecord | null;
  journeyWaypoints?: JourneyWaypoint[];
  // Frontier Expansion: Companions, Mounts & Quiver Ammo
  unlockedPets?: PetKind[];
  activePetId?: PetKind | null;
  petXp?: Partial<Record<PetKind, number>>;
  unlockedMounts?: MountKind[];
  activeMountId?: MountKind | null;
  selectedAmmoId?: AmmoItemId;
}

export interface WorldVoxelDelta {
  x: number;
  y: number;
  z: number;
  kind: TerrainBlockKind;
  open?: boolean;
  stage?: number; // Crop / Sapling growth stage (0..3)
  powered?: boolean; // Redstone signal state for levers, lamps, doors, dust
  ownerId?: string;
  ownerName?: string;
  workerPlanted?: boolean; // Protected outer crop/farmland planted by a hired Farm Worker
  plantedAtMs?: number; // Timestamp of planting or last crop stage advance
  dimensionId?: DimensionId;
}

export interface PlacedMachine {
  id: string;
  kind: MachineKind;
  x: number;
  y: number;
  z: number;
  dimensionId?: DimensionId;
  ownerId: string;
  ownerName: string;
  enabled: boolean;
  coalFuelSeconds: number; // Remaining burn seconds for Firewood Boiler / Reactor fuel
  coalBuffer: number; // Queued fuel units (Split Firewood Bundles / Blazegold / Coal)
  storedEnergy: number; // Stored FE
  maxEnergy: number; // Max FE capacity
  manaStored?: number; // Stored Arcane Mana for Mana Condenser / Runic Infuser
  fluidKind?: FluidType | null; // Primary fluid buffer kind (Water, Steam, Brine, Liquid Mana, Lava)
  fluidMb?: number; // Current primary fluid millibuckets (1000 mB = 1 bucket)
  maxFluidMb?: number; // Max primary fluid capacity
  fluidOutKind?: FluidType | null; // Secondary output fluid kind (e.g. Steam out of Fission Reactor, Brine out of Pump)
  fluidOutMb?: number; // Output fluid buffer in mB
  filterItemId?: ResourceItemId | null; // Item whitelist filter for Auto-Sorting Hoppers & Item Pipes
  containerInventory?: Partial<Record<ResourceItemId, number>>; // Hopper/buffer contents
  selectedRecipeId: string | null;
  progress: number; // 0..100
  augments?: AugmentId[]; // Up to 3 installed FTB Machine Augment Addons
  outputBuffer: Partial<Record<ResourceItemId, number>>;
  mineCursor: number;
  // Fission Reactor & Industrial Steam Turbine Thermodynamics
  controlRodPct?: number; // 0..100 (higher = cooler & less output, lower = hotter & more steam)
  coreTempC?: number; // 25..1000 °C
  scramLockedUntilMs?: number; // Active SCRAM cooldown timestamp
  overdriveEnabled?: boolean; // +25% steam output at faster heat buildup
  turbineRpm?: number; // 0..2400 RPM
  wasteBuffer?: number; // Accumulated Plutonium Waste units
  // Productive Apiary, Void Ore Miner, Singularity & Creative State
  beeSlots?: (ResourceBeeId | null)[];
  voidLens?: VoidMinerLensId | null;
  voidTier?: 1 | 2 | 3 | 4;
  singularityTarget?: SingularityTargetId;
  singularityProgress?: Partial<Record<SingularityTargetId, number>>;
  singularityAutoFeed?: boolean;
  creativeDuplicateItemId?: ResourceItemId | null;
  creativeFluidKind?: FluidType;
  // FTB Skyblock Ex Nihilo, Cobble Gen, Auto-Hammer, Auto-Sieve & Hopping Bonsai State
  meshTier?: SieveMeshTier;
  sieveInputKind?: SieveInputKind;
  compostPct?: number; // 0..100 for Oak Barrel composting
  cobbleGenTier?: 1 | 2 | 3 | 4;
  hammerTarget?: 'gravel' | 'sand' | 'dust';
  bonsaiSaplingId?: BonsaiSaplingId;
  bonsaiSoilTier?: BonsaiSoilTier;
  // Vanilla Furnace, ProjectE, Flux Networks & Tinkers' Smeltery State
  furnaceInputId?: ResourceItemId | null;
  furnaceInputQty?: number;
  fluxChannelId?: string | null;
  emcStored?: number;
  collectorTier?: 1 | 2 | 3;
  smelteryFluids?: Partial<Record<MoltenMetalId, number>>;
  smelteryFuelMb?: number;
  // FTB Remake — Create Kinetic Engineering State
  facingAxis?: 'x' | 'y' | 'z';
  kineticRpm?: number;
  stressCapacity?: number;
  stressLoad?: number;
  overstressed?: boolean;
  // FTB Remake — Deep AE2 Channels, Buses & Crafting CPU State
  ae2ChannelUsed?: number;
  ae2ChannelMax?: number;
  ae2BusMode?: Ae2BusMode;
  ae2CpuBytes?: number; // 1024 | 4096 | 16384 | 65536
  // FTB Remake — Botania & Arcane Magic-Tech State
  manaTargetMachineId?: string | null;
  floraBurnSec?: number;
  // FTB Remake — 3D Multiblock Reactor & Pressurized Fluid State
  reactorMode?: ReactorOperationMode;
  reactorValid?: boolean;
  reactorRodCount?: number;
  reactorCasingCount?: number;
  reactorCoolantPortCount?: number;
  reactorCasingTempC?: number;
  reactorSteamPerSec?: number;
  reactorFePerTick?: number;
  // FTB Remake — Redstone Logic & Wireless Redstone State
  redstoneMode?: RedstoneControlMode;
  redstoneChannel?: string;
  redstoneClockSec?: number;
  redstonePower?: number; // 0..15
  // FTB Remake — ComputerCraft Programmable Turtle State
  turtleRole?: TurtleRole;
  turtleScript?: string;
  turtleRoutineId?: string | null;
  turtleRunning?: boolean;
  turtleFuel?: number;
  turtleFacing?: FacingCardinal;
  turtleStepCursor?: number;
  turtleLogs?: string[];
  // Draconic Evolution Live Reactor Stability & Tier 1-8 Energy Core
  draconicReactor?: DraconicReactorLiveState;
  energyCoreTier?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
}

export type ClaimPermissionKey =
  | 'build'
  | 'breakBlocks'
  | 'toggleMachines'
  | 'openChests'
  | 'useLevers'
  | 'workerStorage';

export interface TrustedFriendPermissions {
  build: boolean;
  breakBlocks: boolean;
  toggleMachines: boolean;
  openChests: boolean;
  useLevers: boolean;
  workerStorage: boolean;
}

export interface TrustedFriend {
  uid: string;
  displayName: string;
  permissions?: TrustedFriendPermissions;
}

export interface LandClaim12x12 {
  id: string;
  ownerId: string;
  ownerName: string;
  label: string;
  minX: number;
  minZ: number;
  sizeX?: number; // Expandable tiers: 12, 24, 36, 48 (legacy 24x12 / 12x24 supported)
  sizeZ?: number;
  beaconX: number;
  beaconY: number;
  beaconZ: number;
  teamColor?: string;
  claimedChunks?: FtbClaimedChunk[];
  forceLoadedChunks?: FtbClaimedChunk[];
  maxChunks?: number;
  maxClaimChunks?: number;
  maxForceLoadedChunks?: number;
  explosionProtection?: boolean;
  fakePlayersAllowed?: boolean;
  trustedFriends: TrustedFriend[];
  createdAtMs: number;
}

export interface WorldData {
  id: string;
  ownerId: string;
  ownerName: string;
  name: string;
  seed: number;
  mode: WorldMode;
  schemaVersion?: 'ftb_ultimate_draconic_v2';
  mapType?: WorldMapType;
  modpackId?: FtbModpackId;
  accessMode: WorldAccessMode;
  inviteCode: string;
  invitedUids: string[];
  adminUids?: string[];
  flyAllAllowed?: boolean | null;
  flyPlayerOverrides?: Record<string, boolean>;
  playerGameModes?: Record<string, WorldMode>;
  voxelDeltas: Record<string, WorldVoxelDelta>;
  machines: PlacedMachine[];
  cables: string[];
  storageInventory: Partial<Record<ResourceItemId, number>>; // AE2 / Refined Storage ME Network Digital Storage
  chestInventories?: Record<string, Partial<Record<ResourceItemId, number>>>; // Per-block physical Chest inventories keyed by voxelKey
  timeOffsetMs?: number; // Offset applied when sleeping in a Bed or running /time set
  weatherOverride?: WeatherKind | null; // Optional admin weather override (/weather clear|rain|fog)
  claims: LandClaim12x12[];
  hiredGuards?: HiredGuard[];
  auctionListings?: AuctionListing[];
  chestShops?: PlayerChestShop[];
  waystones?: WaystoneNode[];
  tradeOffers?: TradeOffer[];
  playerStates?: Record<string, WorldPlayerState>;
  exploredChunks?: string[];
  // Applied Energistics 2 Storage Drives, Encoded Patterns, Autocrafting Queue & Town Courier Auto-Sell
  ae2Drives?: Ae2StorageDriveId[];
  ae2Patterns?: Ae2PatternEntry[];
  ae2CraftQueue?: Ae2CraftJob[];
  ae2TownSellOrders?: Partial<Record<ResourceItemId, number>>;
  ae2AutoSellKeepThresholds?: Partial<Record<ResourceItemId, number>>;
  // Flux Networks Wireless Power Channels & Boss Progress
  fluxNetworks?: FluxNetworkChannel[];
  wirelessRedstoneChannels?: Record<string, boolean>;
  enderDragonDefeated?: boolean;
  witherDefeated?: boolean;
  // 10-Phase OneBlock persistent progression state
  oneBlockState?: OneBlockState;
  // Frontier Expansion: Placed Base Defenses, Conquered Wilderness Shrines & Boss Trophy Pedestals
  placedDefenses?: PlacedBaseDefense[];
  placedTrophies?: PlacedTrophyPedestal[];
  conqueredShrineIds?: string[];
  spawnX: number;
  spawnY: number;
  spawnZ: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export type BaseDefenseKind =
  | 'iron_spike_trap'
  | 'ballista_turret'
  | 'arcane_prism_turret'
  | 'draconic_laser_turret'
  | 'shield_pylon';

export interface PlacedBaseDefense {
  id: string;
  kind: BaseDefenseKind;
  x: number;
  y: number;
  z: number;
  dimensionId: DimensionId;
  ownerId: string;
  ownerName: string;
  tier: 1 | 2 | 3 | 4;
}

export type PetKind =
  | 'timber_wolf'
  | 'copper_hound'
  | 'arcane_fox'
  | 'draconic_wyrmling';

export type MountKind =
  | 'meadow_steed'
  | 'armored_charger'
  | 'shadow_strider'
  | 'aether_glider';

export type RangedWeaponId =
  | 'bow'
  | 'repeating_crossbow'
  | 'runic_longbow'
  | 'flux_railgun'
  | 'draconic_bow';

export type AmmoItemId = 'arrow' | 'steel_bolt' | 'frost_arrow' | 'flux_cell';

export interface WildernessShrineLandmark {
  id: string;
  name: string;
  tier: 1 | 2 | 3 | 4;
  tierLabel: string;
  x: number;
  z: number;
  dimensionId: DimensionId;
  waveCount: number;
  accentHex: string;
  rewardCoins: number;
  rewardXp: number;
}

export interface ActiveShrineTrialState {
  shrineId: string;
  shrineName: string;
  tier: 1 | 2 | 3 | 4;
  x: number;
  y: number;
  z: number;
  currentWave: number;
  totalWaves: number;
  remainingGuardians: number;
  accentHex: string;
}

export interface WanderingTraderOffer {
  id: string;
  itemId: ResourceItemId;
  qty: number;
  coinCost: number;
  stock: number;
  tag: string;
}

export interface WanderingTraderVisitState {
  id: string;
  x: number;
  y: number;
  z: number;
  dimensionId: DimensionId;
  arrivedAtMs: number;
  departsAtMs: number;
  offers: WanderingTraderOffer[];
}

export interface PlacedTrophyPedestal {
  id: string;
  x: number;
  y: number;
  z: number;
  dimensionId: DimensionId;
  ownerId: string;
  ownerName: string;
  bossId: BossId | null;
}

export interface OneBlockState {
  blocksMined: number;
  currentPhase: number; // 1..10
  currentBlockKind: TerrainBlockKind;
  nextChestAt: number;
  chestsOpened: number;
  phaseHistory?: number[];
}

export interface KineticNetworkSummary {
  id: string;
  machineIds: string[];
  rpm: number;
  stressCapacity: number;
  stressLoad: number;
  overstressed: boolean;
  alternatorFePerTick: number;
}

export interface Ae2DeepNetworkSummary {
  controllerCount: number;
  channelsUsed: number;
  channelsCapacity: number;
  overloadedMachineIds: string[];
  craftingCpuBytes: number;
  coprocessorCount: number;
  activeBuses: number;
}

export interface BotaniaNetworkSummary {
  totalManaStored: number;
  maxManaCapacity: number;
  manaGenerationPerSec: number;
  activeFloraCount: number;
  fluxfieldFePerTick: number;
  activeBurstLinks: Array<{ fromId: string; toId: string }>;
}

export interface MultiblockReactorSummary {
  controllerId: string;
  valid: boolean;
  mode: ReactorOperationMode;
  fuelRods: number;
  controlRods: number;
  casings: number;
  coolantPorts: number;
  coreTempC: number;
  casingTempC: number;
  controlRodPct: number;
  fePerTick: number;
  steamPerSec: number;
  scramActive: boolean;
  missingParts: string[];
}

export interface FtbRemakeSnapshot {
  kineticNetworks: KineticNetworkSummary[];
  machineKinetic: Record<
    string,
    { rpm: number; capacity: number; load: number; overstressed: boolean; networkId: string }
  >;
  totalStressCapacity: number;
  totalStressLoad: number;
  ae2: Ae2DeepNetworkSummary;
  machineAe2Channels: Record<string, { used: number; max: number; online: boolean }>;
  botania: BotaniaNetworkSummary;
  reactors: MultiblockReactorSummary[];
  pressurizedFluidMb: number;
  activeTurtles: number;
  totalTurtles: number;
  wirelessRedstoneChannels: Record<string, boolean>;
  redstonePoweredMachineIds: Record<string, boolean>;
  bonusFePerTick: number;
}

export interface PowerNetworkSummary {
  id: string;
  machineIds: string[];
  cableKeys: string[];
  generationKw: number; // FE/t generated
  demandKw: number; // FE/t demanded
  storedEnergy: number; // FE stored
  maxEnergy: number; // Max FE capacity
  powered: boolean;
  hasMeController?: boolean;
}

export interface WirelessBatteryTransfer {
  fromNetId: string;
  toNetId: string;
  fePerSec: number;
  forBatteryCharge?: boolean;
}

export interface WirelessChannelSummary {
  channelId: string;
  nodeCount: number;
  donorNetIds: string[];
  receiverNetIds: string[];
  totalGenKw?: number;
  totalDemandKw?: number;
  totalSurplusGenKw: number;
  totalStoredFe: number;
  transferredGenKw: number;
  transferredBatteryFePerSec: number;
}

export interface PowerGridSnapshot {
  networks: PowerNetworkSummary[];
  machinePowered: Record<string, boolean>;
  machineNetworkId: Record<string, string>;
  cablePowered: Record<string, boolean>;
  totalGenKw: number; // Total FE/t generated
  totalDemandKw: number; // Total FE/t consumed
  totalStoredEnergy: number; // Total FE stored
  totalMaxEnergy: number; // Total FE capacity
  hasOnlineMeNetwork?: boolean;
  wirelessBatteryTransfers?: WirelessBatteryTransfer[];
  wirelessChannels?: Record<string, WirelessChannelSummary>;
}

export type WeatherKind = 'clear' | 'light_rain' | 'fog';

export interface WeatherState {
  kind: WeatherKind;
  label: string;
  shortLabel: string;
  solarMultiplier: number;
  boilerFuelBurnMultiplier: number;
  fogNearFactor: number;
  fogFarFactor: number;
  rainIntensity: number;
  msUntilNextChange: number;
  formattedTimeRemaining: string;
}

export interface DayNightState {
  phase: 'dawn' | 'day' | 'dusk' | 'night';
  isNight: boolean;
  cycleProgress?: number;
  sunElevation: number;
  baseSolarEfficiency: number;
  solarEfficiency: number;
  weather: WeatherState;
  skyHex: string;
  fogHex: string;
  sunHex: string;
  ambientIntensity: number;
  sunIntensity: number;
  msUntilNextTransition: number;
  formattedTimeRemaining: string;
  cycleLabel: string;
  minecraftDay?: number;
  minecraftTicks?: number;
  clockLabel?: string;
  moonPhaseName?: string;
  lunarPhaseName?: string;
  isBloodMoon?: boolean;
}

export interface RemotePlayer {
  clientId: string;
  uid: string;
  name: string;
  appearance: CharacterAppearance;
  x: number;
  y: number;
  z: number;
  yaw: number;
  heldItem: ResourceItemId | null;
  pickaxeTier: PickaxeTier;
  armorTier: ArmorTier;
  weaponTier: WeaponTier;
  crouching: boolean;
  pvpEnabled?: boolean;
  dimensionId?: DimensionId;
}

export type RegularHostileMobKind =
  | 'zombie'
  | 'skeleton'
  | 'creeper'
  | 'spider'
  | 'enderman'
  | 'blaze'
  | 'wither_skeleton'
  // Legacy aliases kept for save compatibility
  | 'night_stalker'
  | 'slag_golem'
  | 'ice_wraith'
  | 'sand_creeper'
  | 'canyon_husk'
  | 'shadow_stalker';

export interface HostileMob {
  id: string;
  kind:
    | RegularHostileMobKind
    | 'boss_mech_warden'
    | 'boss_cinder_colossus'
    | 'boss_astral_lich'
    | 'boss_wither'
    | 'boss_ender_dragon'
    | 'boss_chaos_guardian';
  bossId?: BossId;
  isBoss?: boolean;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  attackDamage: number;
  velY?: number;
  onGround?: boolean;
  knockbackX?: number;
  knockbackZ?: number;
  hurtTimer?: number;
  attackAnim?: number;
  deathTimer?: number;
  walkPhase?: number;
  wanderAngle?: number;
  wanderTimer?: number;
  sunBurnCooldown?: number;
  burningInSunlight?: boolean;
  attackCooldown?: number;
  specialCooldown?: number;
  telegraphTimer?: number;
  bossPhase?: number;
  aoeCooldown?: number;
  aoeWindup?: number;
  homeX?: number;
  homeZ?: number;
  creeperFuse?: number;
  creeperIgnited?: boolean;
  provoked?: boolean;
  teleportCooldown?: number;
  bowCharge?: number;
  speedMultiplier?: number;
  isBloodMoonElite?: boolean;
}

export interface RoomChatMessage {
  id: string;
  senderUid: string;
  senderName: string;
  text: string;
  timestampMs: number;
  system?: boolean;
}

export interface LiveWorldSummary {
  worldId: string;
  inviteCode: string;
  name: string;
  ownerName: string;
  mode: WorldMode;
  mapType?: WorldMapType;
  accessMode: WorldAccessMode;
  playerCount: number;
  maxPlayers: number;
  seed: number;
  machineCount?: number;
  playerNames?: string[];
}

export interface MultiplayerRoomSnapshot {
  world: WorldData;
  hostClientId: string;
  players: RemotePlayer[];
  chat: RoomChatMessage[];
  sleepingClientIds?: string[];
}

export type ClientWsMessage =
  | {
      type: 'world:host';
      world: WorldData;
      player: Omit<RemotePlayer, 'clientId'>;
    }
  | {
      type: 'world:join';
      inviteCode: string;
      player: Omit<RemotePlayer, 'clientId'>;
    }
  | { type: 'world:leave' }
  | {
      type: 'player:move';
      x: number;
      y: number;
      z: number;
      yaw: number;
      crouching: boolean;
      heldItem: ResourceItemId | null;
      dimensionId?: DimensionId;
    }
  | { type: 'player:swing' }
  | { type: 'player:laser'; tx: number; ty: number; tz: number }
  | { type: 'player:set_pvp'; enabled: boolean }
  | { type: 'player:attack'; targetClientId: string; damage: number }
  | {
      type: 'player:spell_attack';
      spellId: SpellId;
      targetClientId: string;
      damage: number;
    }
  | {
      type: 'player:spell_cast';
      spellId: SpellId;
      x: number;
      y: number;
      z: number;
      tx: number;
      ty: number;
      tz: number;
    }
  | {
      type: 'voxel:set';
      x: number;
      y: number;
      z: number;
      kind: TerrainBlockKind;
      open?: boolean;
    }
  | {
      type: 'voxel:batch';
      deltas: WorldVoxelDelta[];
    }
  | { type: 'door:toggle'; x: number; y: number; z: number }
  | { type: 'cable:place'; x: number; y: number; z: number }
  | { type: 'cable:remove'; x: number; y: number; z: number }
  | { type: 'machine:place'; machine: PlacedMachine }
  | { type: 'machine:remove'; machineId: string }
  | { type: 'machine:update'; machine: PlacedMachine }
  | {
      type: 'storage:update';
      machineId?: string;
      itemId: ResourceItemId;
      delta: number;
    }
  | {
      type: 'storage:sync';
      storageInventory: Partial<Record<ResourceItemId, number>>;
    }
  | {
      type: 'claim:create';
      claim: LandClaim12x12;
      beaconMachine?: PlacedMachine;
    }
  | {
      type: 'claim:expand';
      claimId: string;
      minX: number;
      minZ: number;
      sizeX: number;
      sizeZ: number;
      claimedChunks?: FtbClaimedChunk[];
      teamColor?: string;
    }
  | {
      type: 'claim:sync_chunks';
      claimId: string;
      claimedChunks: FtbClaimedChunk[];
      teamColor?: string;
      label?: string;
    }
  | { type: 'claim:add_trusted'; claimId: string; friend: TrustedFriend }
  | {
      type: 'claim:update_trusted_perms';
      claimId: string;
      friendUid: string;
      permissions: TrustedFriendPermissions;
    }
  | { type: 'claim:remove_trusted'; claimId: string; friendUid: string }
  | { type: 'claim:rename'; claimId: string; label: string }
  | { type: 'claim:delete'; claimId: string }
  | { type: 'waystone:sync'; waystones: WaystoneNode[] }
  | {
      type: 'world:settings';
      name?: string;
      mode?: WorldMode;
      accessMode?: WorldAccessMode;
    }
  | {
      type: 'world:sync_machines';
      machines: PlacedMachine[];
      storageInventory: Partial<Record<ResourceItemId, number>>;
    }
  | {
      type: 'chest:sync';
      coordKey: string;
      inventory: Partial<Record<ResourceItemId, number>>;
    }
  | {
      type: 'world:sleep';
      timeOffsetMs: number;
    }
  | {
      type: 'world:sleep_toggle';
      sleeping: boolean;
    }
  | {
      type: 'world:set_admin';
      targetUid: string;
      targetName?: string;
      isAdmin: boolean;
    }
  | {
      type: 'world:set_gamemode';
      targetUid: string;
      targetName?: string;
      mode: WorldMode | null;
    }
  | {
      type: 'world:set_fly';
      targetUid?: string | 'all';
      targetName?: string;
      enabled: boolean | null;
    }
  | {
      type: 'world:command';
      command: string;
    }
  | {
      type: 'player:sync_state';
      state: WorldPlayerState;
    }
  | {
      type: 'world:host_autosaved';
      savedAtLabel: string;
    }
  | { type: 'chat:send'; text: string };

export type ServerWsMessage =
  | { type: 'world:joined'; clientId: string; room: MultiplayerRoomSnapshot }
  | { type: 'world:state'; room: MultiplayerRoomSnapshot }
  | { type: 'world:left' }
  | {
      type: 'world:host_left';
      hostName: string;
      world: WorldData;
    }
  | {
      type: 'world:host_autosaved';
      savedAtLabel: string;
    }
  | {
      type: 'player:state_updated';
      uid: string;
      state: WorldPlayerState;
    }
  | {
      type: 'player:moved';
      clientId: string;
      x: number;
      y: number;
      z: number;
      yaw: number;
      crouching: boolean;
      heldItem: ResourceItemId | null;
      dimensionId?: DimensionId;
    }
  | { type: 'player:swung'; clientId: string }
  | { type: 'player:laser'; clientId: string; tx: number; ty: number; tz: number }
  | {
      type: 'player:spell_vfx';
      clientId: string;
      spellId: SpellId;
      x: number;
      y: number;
      z: number;
      tx: number;
      ty: number;
      tz: number;
    }
  | { type: 'player:pvp_updated'; clientId: string; pvpEnabled: boolean }
  | {
      type: 'player:damaged';
      attackerClientId: string;
      attackerName: string;
      targetClientId: string;
      damage: number;
      knockbackX: number;
      knockbackZ: number;
    }
  | { type: 'voxel:updated'; delta: WorldVoxelDelta }
  | { type: 'voxel:batch_updated'; deltas: WorldVoxelDelta[] }
  | { type: 'cables:updated'; cables: string[] }
  | {
      type: 'machines:updated';
      machines: PlacedMachine[];
      storageInventory?: Partial<Record<ResourceItemId, number>>;
    }
  | {
      type: 'storage:updated';
      storageInventory: Partial<Record<ResourceItemId, number>>;
    }
  | {
      type: 'chest:updated';
      coordKey: string;
      inventory: Partial<Record<ResourceItemId, number>>;
    }
  | {
      type: 'world:time_updated';
      timeOffsetMs: number;
      sleptToDay?: boolean;
    }
  | {
      type: 'world:sleep_status';
      sleepingClientIds: string[];
      totalPlayers: number;
      sleepingNames: string[];
    }
  | {
      type: 'world:weather_updated';
      weatherOverride: WeatherKind | null;
    }
  | {
      type: 'command:exec';
      action: 'give' | 'tp' | 'heal' | 'feed' | 'summon' | 'kill_mobs' | 'coins';
      itemId?: ResourceItemId;
      qty?: number;
      x?: number;
      y?: number;
      z?: number;
      mobKind?: PassiveAnimalKind;
      count?: number;
      coins?: number;
      byName?: string;
    }
  | { type: 'claims:updated'; claims: LandClaim12x12[] }
  | { type: 'waystones:updated'; waystones: WaystoneNode[] }
  | { type: 'chat:message'; message: RoomChatMessage }
  | {
      type: 'notice';
      tone: 'info' | 'error' | 'claim_locked';
      message: string;
    };

export interface ActiveDraconicRitual {
  id: string;
  machineId: string;
  machineName: string;
  x: number;
  y: number;
  z: number;
  recipeId: string;
  recipeName: string;
  outputId: ResourceItemId;
  catalystChoice: ResourceItemId | '__pickaxe_tier__';
  replacedEquippedSlot: EquipmentSlotKey | null;
  chaosShardCost: number;
  extraReagents: Array<{ itemId: ResourceItemId; qty: number }>;
  startedAtMs: number;
  durationMs: number;
  accentHex: string;
  injectorCoords?: Array<{ x: number; y: number; z: number }>;
}

export type DynamicWorldEventKind = 'meteorite' | 'supply_pod';

export interface DynamicWorldEventState {
  id: string;
  kind: DynamicWorldEventKind;
  title: string;
  subtitle: string;
  x: number;
  y: number;
  z: number;
  dimensionId: DimensionId;
  accentHex: string;
  spawnedAtMs: number;
  expiresAtMs: number;
}

export interface FishingHudState {
  status: 'idle' | 'casting' | 'biting';
  nearWater: boolean;
  waterPos: { x: number; y: number; z: number } | null;
  streak: number;
  biteExpiresAtMs: number | null;
}

export interface CombatComboState {
  hits: number;
  multiplier: number;
  critBonus: number;
  tierLabel: string;
  expiresAtMs: number;
}


