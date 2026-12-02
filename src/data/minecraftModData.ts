import type {
  MinecraftEnchantId,
  PassiveAnimalKind,
  ResourceItemId,
  TerrainBlockKind,
} from '../types/game.ts';
import { ARMOR_CRAFTING_RECIPES } from './armorSetsData.ts';
import { WEAPON_CRAFTING_RECIPES } from './weaponsData.ts';

export interface CraftingTableRecipe {
  id: string;
  name: string;
  category: 'vanilla' | 'ex_nihilo' | 'logistics' | 'machines' | 'gear' | 'armor' | 'weapons' | 'food';
  outputId: ResourceItemId;
  outputQty: number;
  /** True for shaped 3x3 patterns (row-major 9 slots, or compact 2x2/3x3 pattern); false for shapeless */
  shaped: boolean;
  /**
   * For shaped recipes: 9-element row-major 3x3 array (null = empty cell).
   * Matcher automatically trims empty outer rows/columns so smaller shapes work anywhere on the 3x3 grid!
   * For shapeless recipes: list of required items (also laid out neatly for JEI preview).
   */
  pattern: (ResourceItemId | null)[];
  /** Whether this recipe can be crafted in the 2x2 pocket grid without a Crafting Table */
  fitsIn2x2?: boolean;
  summary: string;
}

export const CRAFTING_TABLE_RECIPES: CraftingTableRecipe[] = [
  // --- Vanilla Basics & Stations ---
  {
    id: 'mc_planks',
    name: 'Treated Timber Planks (Oak Planks)',
    category: 'vanilla',
    outputId: 'wood_planks',
    outputQty: 4,
    shaped: false,
    pattern: ['wood_log', null, null, null, null, null, null, null, null],
    fitsIn2x2: true,
    summary: 'Saw 1 Timber Log into 4 Treated Timber Planks (works in 2×2 Pocket Grid & 3×3 Table).',
  },
  {
    id: 'mc_crafting_table',
    name: 'Crafting Table',
    category: 'vanilla',
    outputId: 'crafting_table',
    outputQty: 1,
    shaped: true,
    pattern: [
      'wood_planks', 'wood_planks', null,
      'wood_planks', 'wood_planks', null,
      null, null, null,
    ],
    fitsIn2x2: true,
    summary: 'Place in world and interact to unlock the full 3×3 crafting grid.',
  },
  {
    id: 'mc_torch',
    name: 'Wall Torch',
    category: 'vanilla',
    outputId: 'torch',
    outputQty: 4,
    shaped: true,
    pattern: [
      'coal', null, null,
      'wood_planks', null, null,
      null, null, null,
    ],
    fitsIn2x2: true,
    summary: 'Lights dark areas to stop mob spawns and heats Fired Crucibles.',
  },
  {
    id: 'mc_chest',
    name: 'Wooden Chest',
    category: 'vanilla',
    outputId: 'chest',
    outputQty: 1,
    shaped: true,
    pattern: [
      'wood_planks', 'wood_planks', 'wood_planks',
      'wood_planks', null, 'wood_planks',
      'wood_planks', 'wood_planks', 'wood_planks',
    ],
    summary: 'Crafted from 8 Oak Planks. Place in-world and click to store items; works with Hoppers & Pipes.',
  },
  {
    id: 'mc_chest_logs',
    name: 'Wooden Chest (From Logs)',
    category: 'vanilla',
    outputId: 'chest',
    outputQty: 1,
    shaped: true,
    pattern: [
      'wood_log', 'wood_log', null,
      'wood_log', 'wood_log', null,
      null, null, null,
    ],
    fitsIn2x2: true,
    summary: 'Craft a Wooden Chest directly in the 2×2 pocket grid from 4 Timber Logs to store items.',
  },
  {
    id: 'mc_wooden_hoe',
    name: 'Wooden Hoe',
    category: 'vanilla',
    outputId: 'wooden_hoe',
    outputQty: 1,
    shaped: true,
    pattern: [
      'wood_planks', 'wood_planks', null,
      null, 'wood_log', null,
      null, 'wood_log', null,
    ],
    summary: 'Right-click Grass or Dirt to till Farmland for Wheat, Carrots & Potatoes.',
  },
  {
    id: 'mc_bed',
    name: 'Cozy Bed',
    category: 'vanilla',
    outputId: 'bed',
    outputQty: 1,
    shaped: true,
    pattern: [
      null, null, null,
      'wool', 'wool', 'wool',
      'wood_planks', 'wood_planks', 'wood_planks',
    ],
    summary: 'Craft from 3 Wool + 3 Oak Planks. Sleep at night to make it Day (all players must sleep in multiplayer).',
  },
  {
    id: 'mc_bed_pocket',
    name: 'Cozy Bed (2×2 Pocket)',
    category: 'vanilla',
    outputId: 'bed',
    outputQty: 1,
    shaped: true,
    pattern: [
      'wool', 'wool', null,
      'wood_planks', 'wood_planks', null,
      null, null, null,
    ],
    fitsIn2x2: true,
    summary: 'Quick 2×2 Bed from 2 Wool (shear/hunt Sheep) + 2 Oak Planks. Sleep at night to make it Day.',
  },
  {
    id: 'mc_bed_camp',
    name: 'Camp Bed (Leaves & Wood)',
    category: 'vanilla',
    outputId: 'bed',
    outputQty: 1,
    shaped: true,
    pattern: [
      'leaves', 'leaves', null,
      'wood_planks', 'wood_planks', null,
      null, null, null,
    ],
    fitsIn2x2: true,
    summary: 'Early-game Bed crafted in 2×2 from 2 Leaf Blocks + 2 Oak Planks before finding Sheep.',
  },
  {
    id: 'mc_empty_bucket',
    name: 'Iron Bucket',
    category: 'vanilla',
    outputId: 'empty_bucket',
    outputQty: 1,
    shaped: true,
    pattern: [
      null, null, null,
      'iron_ingot', null, 'iron_ingot',
      null, 'iron_ingot', null,
    ],
    summary: 'Scoop and pour Water or Lava sources for Cobblestone Generators & Obsidian.',
  },
  {
    id: 'mc_anvil',
    name: 'Iron Anvil',
    category: 'vanilla',
    outputId: 'anvil',
    outputQty: 1,
    shaped: true,
    pattern: [
      'iron_block', 'iron_block', 'iron_block',
      null, 'iron_ingot', null,
      'iron_ingot', 'iron_ingot', 'iron_ingot',
    ],
    summary: 'Repair, rename, and combine enchantments on tools & armor using XP.',
  },
  {
    id: 'mc_enchanting_table',
    name: 'Enchanting Table',
    category: 'vanilla',
    outputId: 'enchanting_table',
    outputQty: 1,
    shaped: true,
    pattern: [
      null, 'diamond', null,
      'diamond', 'obsidian', 'diamond',
      'obsidian', 'obsidian', 'obsidian',
    ],
    summary: 'Spend XP levels & Lapis Lazuli to enchant tools, weapons, and armor.',
  },
  {
    id: 'mc_iron_block',
    name: 'Iron Block',
    category: 'vanilla',
    outputId: 'iron_block',
    outputQty: 1,
    shaped: true,
    pattern: [
      'iron_ingot', 'iron_ingot', 'iron_ingot',
      'iron_ingot', 'iron_ingot', 'iron_ingot',
      'iron_ingot', 'iron_ingot', 'iron_ingot',
    ],
    summary: 'Compact iron storage block used to forge Iron Anvils.',
  },
  {
    id: 'mc_lever',
    name: 'Redstone Lever',
    category: 'vanilla',
    outputId: 'lever',
    outputQty: 1,
    shaped: true,
    pattern: [
      'wood_planks', null, null,
      'cobblestone', null, null,
      null, null, null,
    ],
    fitsIn2x2: true,
    summary: 'Toggles adjacent Redstone Dust, Lamps, Iron Doors, Hoppers, and Machines.',
  },
  {
    id: 'mc_redstone_dust',
    name: 'Redstone Wire',
    category: 'vanilla',
    outputId: 'redstone_dust',
    outputQty: 4,
    shaped: false,
    pattern: ['redstone', null, null, null, null, null, null, null, null],
    fitsIn2x2: true,
    summary: 'Placeable wire that carries Redstone power from Levers to Doors & Lamps.',
  },
  {
    id: 'mc_redstone_lamp',
    name: 'Redstone Lamp',
    category: 'vanilla',
    outputId: 'redstone_lamp',
    outputQty: 1,
    shaped: true,
    pattern: [
      null, 'redstone', null,
      'redstone', 'glass', 'redstone',
      null, 'redstone', null,
    ],
    summary: 'Bright toggleable lamp powered by Redstone Levers or Dust.',
  },
  {
    id: 'mc_wood_door',
    name: 'Oak Door',
    category: 'vanilla',
    outputId: 'wood_door',
    outputQty: 2,
    shaped: true,
    pattern: [
      'wood_planks', 'wood_planks', null,
      'wood_planks', 'wood_planks', null,
      'wood_planks', 'wood_planks', null,
    ],
    summary: 'Hinged wooden door toggleable by hand or Redstone.',
  },
  {
    id: 'mc_iron_door',
    name: 'Reinforced Iron Door',
    category: 'vanilla',
    outputId: 'iron_door',
    outputQty: 2,
    shaped: true,
    pattern: [
      'iron_ingot', 'iron_ingot', null,
      'iron_ingot', 'iron_ingot', null,
      'iron_ingot', 'iron_ingot', null,
    ],
    summary: 'Heavy security door opened via Redstone Lever or owner interaction.',
  },
  {
    id: 'mc_bonemeal',
    name: 'Bonemeal Fertilizer',
    category: 'vanilla',
    outputId: 'bonemeal',
    outputQty: 3,
    shaped: false,
    pattern: ['bone', null, null, null, null, null, null, null, null],
    fitsIn2x2: true,
    summary: 'Instantly grows Wheat, Carrots, Potatoes, and Oak Saplings.',
  },
  {
    id: 'mc_wool_from_string',
    name: 'White Wool',
    category: 'vanilla',
    outputId: 'wool',
    outputQty: 1,
    shaped: true,
    pattern: [
      'string', 'string', null,
      'string', 'string', null,
      null, null, null,
    ],
    fitsIn2x2: true,
    summary: 'Weave mob String into Wool for crafting Beds.',
  },
  // --- Food & Cooking ---
  {
    id: 'mc_bread',
    name: 'Fresh Bread',
    category: 'food',
    outputId: 'bread',
    outputQty: 2,
    shaped: true,
    pattern: [
      null, null, null,
      'wheat', 'wheat', 'wheat',
      null, null, null,
    ],
    summary: 'Fresh loaf restoring +52% Hunger, +72% Saturation, and +16 HP.',
  },
  {
    id: 'mc_cooked_beef_craft',
    name: 'Campfire Steak',
    category: 'food',
    outputId: 'cooked_beef',
    outputQty: 2,
    shaped: false,
    pattern: ['raw_beef', 'raw_beef', null, 'coal', null, null, null, null, null],
    fitsIn2x2: true,
    summary: 'Prime seared steak restoring +80% Hunger, +100% Saturation, and +30 HP (also heals Base Guards).',
  },
  {
    id: 'mc_cooked_pork_craft',
    name: 'Roast Porkchop',
    category: 'food',
    outputId: 'cooked_pork',
    outputQty: 2,
    shaped: false,
    pattern: ['raw_pork', 'raw_pork', null, 'coal', null, null, null, null, null],
    fitsIn2x2: true,
    summary: 'Savory roast pork restoring +75% Hunger, +95% Saturation, and +26 HP (also heals Base Guards).',
  },
  {
    id: 'mc_baked_potato_craft',
    name: 'Baked Potato',
    category: 'food',
    outputId: 'baked_potato',
    outputQty: 2,
    shaped: false,
    pattern: ['potato', 'potato', null, 'coal', null, null, null, null, null],
    fitsIn2x2: true,
    summary: 'Warm baked potato restoring +56% Hunger, +78% Saturation, and +18 HP.',
  },
  // --- Ex Nihilo Skyblock Progression ---
  {
    id: 'ex_wood_hammer',
    name: 'Wooden Hammer',
    category: 'ex_nihilo',
    outputId: 'wood_hammer',
    outputQty: 1,
    shaped: true,
    pattern: [
      null, 'wood_planks', null,
      null, 'wood_log', 'wood_planks',
      'wood_log', null, null,
    ],
    summary: 'Hold in hotbar while mining to crush Cobble → Gravel → Sand → Dust.',
  },
  {
    id: 'ex_stone_hammer',
    name: 'Stone Hammer',
    category: 'ex_nihilo',
    outputId: 'stone_hammer',
    outputQty: 1,
    shaped: true,
    pattern: [
      null, 'cobblestone', null,
      null, 'wood_log', 'cobblestone',
      'wood_log', null, null,
    ],
    summary: 'Faster Ex Nihilo crusher with +25% bonus crushed gravel/sand/dust.',
  },
  {
    id: 'ex_iron_hammer',
    name: 'Iron Hammer',
    category: 'ex_nihilo',
    outputId: 'iron_hammer',
    outputQty: 1,
    shaped: true,
    pattern: [
      null, 'iron_ingot', null,
      null, 'wood_log', 'iron_ingot',
      'wood_log', null, null,
    ],
    summary: 'Heavy Ex Nihilo crusher with +50% yield when pulverizing blocks.',
  },
  {
    id: 'ex_oak_sieve',
    name: 'Oak Heavy Sieve',
    category: 'ex_nihilo',
    outputId: 'sieve',
    outputQty: 1,
    shaped: true,
    pattern: [
      'wood_planks', 'string', 'wood_planks',
      'wood_planks', 'wood_planks', 'wood_planks',
      'wood_log', null, 'wood_log',
    ],
    summary: 'Sift Gravel, Sand, Dust, or Dirt to extract Ores, Diamonds, Redstone & Seeds.',
  },
  {
    id: 'ex_crucible',
    name: 'Fired Crucible',
    category: 'ex_nihilo',
    outputId: 'crucible',
    outputQty: 1,
    shaped: true,
    pattern: [
      'cobblestone', null, 'cobblestone',
      'cobblestone', null, 'cobblestone',
      'cobblestone', 'cobblestone', 'cobblestone',
    ],
    summary: 'Place over a Torch or Lava and feed Cobblestone to melt Liquid Lava.',
  },
  // --- Logistics: Hoppers & Pipes ---
  {
    id: 'mc_hopper',
    name: 'Auto-Sorting Hopper',
    category: 'logistics',
    outputId: 'hopper',
    outputQty: 1,
    shaped: true,
    pattern: [
      'iron_ingot', null, 'iron_ingot',
      'iron_ingot', 'chest', 'iron_ingot',
      null, 'iron_ingot', null,
    ],
    summary: 'Pulls items from machines/chests and routes them with optional whitelist filtering.',
  },
  {
    id: 'mod_item_pipe',
    name: 'Item Transport Pipe',
    category: 'logistics',
    outputId: 'item_pipe',
    outputQty: 6,
    shaped: true,
    pattern: [
      'iron_ingot', 'glass', 'iron_ingot',
      'copper_ingot', 'redstone', 'copper_ingot',
      null, null, null,
    ],
    summary: 'Automatically transfers items between machines, hoppers, chests, and ME storage.',
  },
  {
    id: 'mod_fluid_pipe',
    name: 'Fluid Conduit Pipe',
    category: 'logistics',
    outputId: 'fluid_pipe',
    outputQty: 6,
    shaped: true,
    pattern: [
      'copper_ingot', 'glass', 'copper_ingot',
      'copper_ingot', 'empty_bucket', 'copper_ingot',
      null, null, null,
    ],
    summary: 'Pumps liquid Lava and Water between Crucibles, Boilers, and Machines.',
  },
  {
    id: 'mod_power_cable',
    name: 'Universal Power Conduit',
    category: 'logistics',
    outputId: 'power_cable',
    outputQty: 6,
    shaped: true,
    pattern: [
      'copper_ingot', 'redstone', 'copper_ingot',
      'iron_ingot', 'copper_ingot', 'iron_ingot',
      null, null, null,
    ],
    summary: 'Connects generators, solar panels, batteries, and machines into a single FE grid.',
  },
  // --- Modded Machines & Dark-Room Mob Farm ---
  {
    id: 'mod_laser_quarry',
    name: 'Automated Laser Quarry',
    category: 'machines',
    outputId: 'laser_quarry',
    outputQty: 1,
    shaped: true,
    pattern: [
      'iron_ingot', 'redstone', 'iron_ingot',
      'gold_ingot', 'diamond', 'gold_ingot',
      'iron_block', 'crystal_ore', 'iron_block',
    ],
    summary: 'High-output FE laser rig that auto-excavates deep ores, obsidian, lapis & stone.',
  },
  {
    id: 'mod_tree_harvester',
    name: 'Tree Farm Harvester',
    category: 'machines',
    outputId: 'tree_harvester',
    outputQty: 1,
    shaped: true,
    pattern: [
      'iron_ingot', 'oak_sapling', 'iron_ingot',
      'wood_log', 'redstone', 'wood_log',
      'copper_ingot', 'iron_ingot', 'copper_ingot',
    ],
    summary: 'Auto-plants saplings and harvests Timber Logs, Apples, Saplings & Leaves.',
  },
  {
    id: 'mod_mob_grinder',
    name: 'Mechanical Mob Grinder',
    category: 'machines',
    outputId: 'mob_grinder',
    outputQty: 1,
    shaped: true,
    pattern: [
      'iron_ingot', 'diamond', 'iron_ingot',
      'redstone', 'iron_block', 'redstone',
      'cobblestone', 'hopper', 'cobblestone',
    ],
    summary: 'Spinning dark-room blades that auto-harvest hostile mobs into Bones, String, Gunpowder & Essence.',
  },
  {
    id: 'mod_cursed_earth',
    name: 'Cursed Dark-Room Earth',
    category: 'machines',
    outputId: 'cursed_earth',
    outputQty: 4,
    shaped: true,
    pattern: [
      'dirt', 'monster_essence', 'dirt',
      'monster_essence', 'obsidian', 'monster_essence',
      'dirt', 'monster_essence', 'dirt',
    ],
    summary: 'Place in dark unlit rooms to accelerate hostile mob spawning for Mob Grinders.',
  },
  {
    id: 'mod_solar_array',
    name: 'Photovoltaic Solar Panel',
    category: 'machines',
    outputId: 'solar_array',
    outputQty: 1,
    shaped: true,
    pattern: [
      'glass', 'glass', 'glass',
      'lapis_lazuli', 'copper_ingot', 'lapis_lazuli',
      'iron_ingot', 'redstone', 'iron_ingot',
    ],
    summary: 'Clean daytime FE generator ideal for Skyblock islands & remote outposts.',
  },
  {
    id: 'mod_alloy_smelter',
    name: 'Induction Alloy Smelter',
    category: 'machines',
    outputId: 'alloy_smelter',
    outputQty: 1,
    shaped: true,
    pattern: [
      'cobblestone', 'iron_ingot', 'cobblestone',
      'cobblestone', 'coal', 'cobblestone',
      'cobblestone', 'copper_ingot', 'cobblestone',
    ],
    summary: 'Smelts & charges Virex Crystal Ore into Charged Virex Crystal, smelts raw ores & clumps into ingots, sand into glass, and fuses Steel, Voltaic Brass & Virex Logic Cores.',
  },
  {
    id: 'mod_auto_cooker',
    name: 'Foundry Auto-Cooker (Max 4)',
    category: 'machines',
    outputId: 'auto_cooker',
    outputQty: 1,
    shaped: true,
    pattern: [
      'iron_ingot', 'iron_ingot', 'iron_ingot',
      'cobblestone', 'coal', 'cobblestone',
      'brick', 'brick', 'brick',
    ],
    summary: 'Max 4 per player. Automatically cooks raw crops & meats stored in Base Storage into ready meals.',
  },
  {
    id: 'mod_me_controller',
    name: 'ME Controller (Omni-Vault Core)',
    category: 'machines',
    outputId: 'me_controller',
    outputQty: 1,
    shaped: true,
    pattern: [
      'iron_ingot', 'aether_crystal', 'iron_ingot',
      'glass', 'certus_processor', 'glass',
      'iron_ingot', 'aether_crystal', 'iron_ingot',
    ],
    summary: 'Digitizes all base items into an ME / Omni-Vault Storage Network and encodes autocrafting patterns.',
  },
  {
    id: 'mod_molecular_assembler',
    name: 'Molecular Assembler (Pattern Fabricator)',
    category: 'machines',
    outputId: 'molecular_assembler',
    outputQty: 1,
    shaped: true,
    pattern: [
      'steel_plate', 'glass', 'steel_plate',
      'certus_processor', 'energetic_alloy', 'certus_processor',
      'steel_plate', 'glass', 'steel_plate',
    ],
    summary: 'AE2 Molecular Assembler that pairs with an ME Controller to auto-craft encoded patterns from Omni-Vault storage.',
  },
  // --- Modded Mobility & Portable Bulk Storage ---
  {
    id: 'mod_hang_glider',
    name: 'Canvas Hang Glider',
    category: 'gear',
    outputId: 'hang_glider',
    outputQty: 1,
    shaped: true,
    pattern: [
      'leather', 'iron_ingot', 'leather',
      'leather', 'wood_planks', 'leather',
      'string', null, 'string',
    ],
    summary: 'Equip in Back Slot and hold Jump mid-air to glide smoothly over Skyblock voids.',
  },
  {
    id: 'mod_flux_jetpack',
    name: 'Flux Thruster Jetpack',
    category: 'gear',
    outputId: 'flux_jetpack',
    outputQty: 1,
    shaped: true,
    pattern: [
      'iron_ingot', 'energetic_alloy', 'iron_ingot',
      'gold_ingot', 'flux_battery', 'gold_ingot',
      'redstone', null, 'redstone',
    ],
    summary: 'Equip in Back Slot for rechargeable FE-powered vertical flight.',
  },
  {
    id: 'mod_dank_backpack',
    name: 'Dank Bulk Backpack',
    category: 'gear',
    outputId: 'dank_backpack',
    outputQty: 1,
    shaped: true,
    pattern: [
      'leather', 'obsidian', 'leather',
      'chest', 'diamond', 'chest',
      'leather', 'hopper', 'leather',
    ],
    summary: 'Portable bulk storage with auto-pickup overflow for massive mining & quarry trips.',
  },
  // --- Curios / Baubles Equippable FTB Rings ---
  {
    id: 'mod_ring_of_iron_skin',
    name: 'Band of Iron Skin',
    category: 'gear',
    outputId: 'ring_of_iron_skin',
    outputQty: 1,
    shaped: true,
    pattern: [
      null, 'iron_ingot', null,
      'iron_ingot', 'gold_ingot', 'iron_ingot',
      null, 'iron_ingot', null,
    ],
    summary: 'Equip in Ring 1 or Ring 2 slot for +12% DEF and +20 Max HP while freeing inventory space.',
  },
  {
    id: 'mod_ring_of_haste',
    name: 'Ring of Swift Haste',
    category: 'gear',
    outputId: 'ring_of_haste',
    outputQty: 1,
    shaped: true,
    pattern: [
      null, 'gold_ingot', null,
      'redstone_dust', 'feather', 'redstone_dust',
      null, 'gold_ingot', null,
    ],
    summary: 'Equip in Ring 1 or Ring 2 slot for +18% Move Speed and +1 Mining Harvest Power.',
  },
  {
    id: 'mod_ring_of_valor',
    name: 'Ring of Draconic Valor',
    category: 'gear',
    outputId: 'ring_of_valor',
    outputQty: 1,
    shaped: true,
    pattern: [
      null, 'gold_ingot', null,
      'gold_ingot', 'diamond', 'gold_ingot',
      null, 'redstone_dust', null,
    ],
    summary: 'Equip in Ring 1 or Ring 2 slot for +18 Melee DMG and +10% Crit Chance.',
  },
  // --- Multi-Step 3x3 Workbench Structural Components & Assembly ---
  {
    id: 'mc_machine_frame',
    name: 'Sturdy FTB Machine Frame (×2)',
    category: 'machines',
    outputId: 'machine_frame',
    outputQty: 2,
    shaped: true,
    pattern: [
      'cobblestone', 'wood_planks', 'cobblestone',
      'wood_planks', 'iron_ingot', 'wood_planks',
      'cobblestone', 'iron_ingot', 'cobblestone',
    ],
    summary: '3×3 structural chassis used to assemble FTB Machines at a major ingot discount and fulfill Spawn Town Blacksmith commissions.',
  },
  {
    id: 'mc_copper_coil',
    name: 'Wound Copper Induction Coil (×2)',
    category: 'machines',
    outputId: 'copper_coil',
    outputQty: 2,
    shaped: true,
    pattern: [
      null, 'copper_ingot', null,
      'copper_ingot', 'iron_ingot', 'copper_ingot',
      null, null, null,
    ],
    summary: 'Precision copper coil wound around an iron core for 3×3 machine assembly and Town Engineer commissions.',
  },
  {
    id: 'mc_gear_assembly',
    name: 'Reinforced Iron Gear Assembly (×2)',
    category: 'machines',
    outputId: 'gear_assembly',
    outputQty: 2,
    shaped: true,
    pattern: [
      null, 'iron_ingot', null,
      'cobblestone', 'copper_ingot', 'cobblestone',
      null, 'iron_ingot', null,
    ],
    summary: 'Heavy gear train used in 3×3 multi-step crusher, sawmill, and quarry assemblies.',
  },
  {
    id: 'mc_tool_rod',
    name: 'Treated Tinkers Tool Rod (×2)',
    category: 'gear',
    outputId: 'tool_rod',
    outputQty: 2,
    shaped: true,
    pattern: [
      'wood_planks', null, null,
      'iron_ingot', null, null,
      'wood_planks', null, null,
    ],
    summary: 'Reinforced tool haft used to forge Job Mastery weapons and Tinkers tools.',
  },
  {
    id: 'mc_assemble_sag_mill',
    name: '3×3 Assembly: Kinetic Ore Mill',
    category: 'machines',
    outputId: 'sag_mill',
    outputQty: 1,
    shaped: true,
    pattern: [
      null, 'gear_assembly', null,
      'cobblestone', 'machine_frame', 'cobblestone',
      null, 'copper_coil', null,
    ],
    summary: 'Multi-step 3×3 assembly of the Kinetic Ore Mill using a Sturdy Machine Frame, Gear Assembly & Copper Coil.',
  },
  {
    id: 'mc_assemble_firewood_boiler',
    name: '3×3 Assembly: Steamfire Boiler',
    category: 'machines',
    outputId: 'firewood_boiler',
    outputQty: 1,
    shaped: true,
    pattern: [
      'brick', 'copper_coil', 'brick',
      'brick', 'machine_frame', 'brick',
      'firewood_bundle', 'firewood_bundle', 'firewood_bundle',
    ],
    summary: 'Multi-step 3×3 assembly of the High-Pressure Steamfire Boiler using a Sturdy Machine Frame & Copper Coil.',
  },
  // --- Regular Minecraft & Flagship FTB Armor Sets (Helmet, Chestplate, Leggings, Boots) ---
  ...ARMOR_CRAFTING_RECIPES,
  // --- Regular Minecraft & Flagship FTB Weapons ---
  ...WEAPON_CRAFTING_RECIPES,
];

/** Trims outer empty rows/cols of a 3x3 grid into a canonical bounding-box signature */
function extractTrimmedShape(grid: (ResourceItemId | null)[]): {
  w: number;
  h: number;
  cells: (ResourceItemId | null)[];
} {
  let minR = 3;
  let maxR = -1;
  let minC = 3;
  let maxC = -1;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (grid[r * 3 + c]) {
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }
  }
  if (maxR < minR || maxC < minC) return { w: 0, h: 0, cells: [] };
  const h = maxR - minR + 1;
  const w = maxC - minC + 1;
  const cells: (ResourceItemId | null)[] = [];
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      cells.push(grid[r * 3 + c] ?? null);
    }
  }
  return { w, h, cells };
}

function getIngredientCounts(grid: (ResourceItemId | null)[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const cell of grid) {
    if (!cell) continue;
    counts[cell] = (counts[cell] || 0) + 1;
  }
  return counts;
}

export function matchCraftingGrid(
  grid: (ResourceItemId | null)[],
  is3x3Unlocked = true
): CraftingTableRecipe | null {
  const inputShape = extractTrimmedShape(grid);
  if (inputShape.w === 0 || inputShape.h === 0) return null;
  if (!is3x3Unlocked && (inputShape.w > 2 || inputShape.h > 2)) return null;

  const inputCounts = getIngredientCounts(grid);
  const inputKeys = Object.keys(inputCounts).sort();

  for (const recipe of CRAFTING_TABLE_RECIPES) {
    if (!is3x3Unlocked && !recipe.fitsIn2x2) continue;
    if (recipe.shaped) {
      const targetShape = extractTrimmedShape(recipe.pattern);
      if (targetShape.w !== inputShape.w || targetShape.h !== inputShape.h) continue;
      let match = true;
      for (let i = 0; i < targetShape.cells.length; i++) {
        if (targetShape.cells[i] !== inputShape.cells[i]) {
          match = false;
          break;
        }
      }
      if (match) return recipe;
    } else {
      const targetCounts = getIngredientCounts(recipe.pattern);
      const targetKeys = Object.keys(targetCounts).sort();
      if (targetKeys.length !== inputKeys.length) continue;
      let match = true;
      for (let i = 0; i < targetKeys.length; i++) {
        const k = targetKeys[i];
        if (k !== inputKeys[i] || targetCounts[k] !== inputCounts[k]) {
          match = false;
          break;
        }
      }
      if (match) return recipe;
    }
  }
  return null;
}

// --- Ex Nihilo Hammers & Sieves ---
export const HAMMER_CRUSH_MAP: Partial<Record<TerrainBlockKind, ResourceItemId>> = {
  stone: 'cobblestone',
  cobblestone: 'gravel',
  gravel: 'sand',
  sand: 'dust',
};

export function isHammerItem(itemId: ResourceItemId | null | undefined): boolean {
  return itemId === 'wood_hammer' || itemId === 'stone_hammer' || itemId === 'iron_hammer';
}

export interface SieveLootEntry {
  itemId: ResourceItemId;
  chance: number;
  minQty?: number;
  maxQty?: number;
}

export const SIEVE_LOOT_TABLES: Partial<Record<ResourceItemId, SieveLootEntry[]>> = {
  gravel: [
    { itemId: 'coal', chance: 0.45 },
    { itemId: 'iron_ore', chance: 0.42 },
    { itemId: 'copper_ore', chance: 0.38 },
    { itemId: 'gold_ore', chance: 0.22 },
    { itemId: 'lapis_lazuli', chance: 0.18 },
    { itemId: 'diamond', chance: 0.08 },
  ],
  sand: [
    { itemId: 'iron_ore', chance: 0.28 },
    { itemId: 'gold_ore', chance: 0.28 },
    { itemId: 'crystal_ore', chance: 0.22 },
    { itemId: 'wheat_seeds', chance: 0.35 },
    { itemId: 'carrot', chance: 0.16 },
    { itemId: 'potato', chance: 0.16 },
  ],
  dust: [
    { itemId: 'redstone', chance: 0.52 },
    { itemId: 'bonemeal', chance: 0.42 },
    { itemId: 'gunpowder', chance: 0.24 },
    { itemId: 'crystal_ore', chance: 0.22 },
    { itemId: 'lapis_lazuli', chance: 0.2 },
  ],
  dirt: [
    { itemId: 'wheat_seeds', chance: 0.55 },
    { itemId: 'oak_sapling', chance: 0.32 },
    { itemId: 'carrot', chance: 0.2 },
    { itemId: 'potato', chance: 0.2 },
    { itemId: 'cobblestone', chance: 0.65 },
  ],
};

export function rollSieveDrops(inputId: ResourceItemId): Partial<Record<ResourceItemId, number>> {
  const table = SIEVE_LOOT_TABLES[inputId];
  if (!table) return {};
  const drops: Partial<Record<ResourceItemId, number>> = {};
  let anyDrop = false;
  for (const entry of table) {
    if (Math.random() < entry.chance) {
      const qty =
        entry.maxQty && entry.maxQty > 1
          ? (entry.minQty || 1) + Math.floor(Math.random() * (entry.maxQty - (entry.minQty || 1) + 1))
          : 1;
      drops[entry.itemId] = (drops[entry.itemId] || 0) + qty;
      anyDrop = true;
    }
  }
  if (!anyDrop && table.length > 0) {
    // Guarantee at least one drop from the top resource so sifting always feels rewarding
    drops[table[0].itemId] = 1;
  }
  return drops;
}

// --- Vanilla Minecraft Enchanting Table & Anvil ---
export interface MinecraftEnchantSpec {
  id: MinecraftEnchantId;
  name: string;
  target: 'Pickaxe / Drill' | 'Weapon' | 'Armor / Boots';
  maxLevel: number;
  baseLevelCost: number;
  lapisCost: number;
  description: string;
}

export const MINECRAFT_ENCHANTS: MinecraftEnchantSpec[] = [
  {
    id: 'efficiency',
    name: 'Efficiency',
    target: 'Pickaxe / Drill',
    maxLevel: 5,
    baseLevelCost: 2,
    lapisCost: 1,
    description: '+20% faster block mining speed per level.',
  },
  {
    id: 'fortune',
    name: 'Fortune',
    target: 'Pickaxe / Drill',
    maxLevel: 3,
    baseLevelCost: 4,
    lapisCost: 2,
    description: '+30% chance per level for bonus ore, diamond & crop drops.',
  },
  {
    id: 'sharpness',
    name: 'Sharpness',
    target: 'Weapon',
    maxLevel: 5,
    baseLevelCost: 3,
    lapisCost: 1,
    description: '+18% melee attack damage per level against hostile mobs.',
  },
  {
    id: 'looting',
    name: 'Looting',
    target: 'Weapon',
    maxLevel: 3,
    baseLevelCost: 4,
    lapisCost: 2,
    description: '+1 bonus Bones, String, Gunpowder & Essence per level on kills.',
  },
  {
    id: 'protection',
    name: 'Protection',
    target: 'Armor / Boots',
    maxLevel: 4,
    baseLevelCost: 3,
    lapisCost: 2,
    description: '+8% flat incoming damage reduction per level.',
  },
  {
    id: 'feather_falling',
    name: 'Feather Falling',
    target: 'Armor / Boots',
    maxLevel: 4,
    baseLevelCost: 2,
    lapisCost: 1,
    description: 'Reduces fall damage by 20% per level.',
  },
  {
    id: 'unbreaking',
    name: 'Unbreaking',
    target: 'Pickaxe / Drill',
    maxLevel: 3,
    baseLevelCost: 2,
    lapisCost: 1,
    description: 'Reduces mining hunger exhaustion by 15% per level.',
  },
];

export function computeMinecraftEnchantBonuses(
  enchants?: Partial<Record<MinecraftEnchantId, number>>
) {
  const e = enchants || {};
  return {
    miningSpeedMultiplier: 1 + (e.efficiency || 0) * 0.2,
    fortuneBonusChance: (e.fortune || 0) * 0.3,
    sharpnessMultiplier: 1 + (e.sharpness || 0) * 0.18,
    lootingBonusDrops: e.looting || 0,
    protectionReduction: Math.min(0.32, (e.protection || 0) * 0.08),
    featherFallingReduction: Math.min(0.8, (e.feather_falling || 0) * 0.2),
    exhaustionReduction: Math.min(0.45, (e.unbreaking || 0) * 0.15),
  };
}

// --- Edible Food Registry ---
export interface FoodStatSpec {
  itemId: ResourceItemId;
  hunger: number;
  saturation: number;
  heal: number;
  label: string;
}

export const EDIBLE_FOOD_STATS: Partial<Record<ResourceItemId, FoodStatSpec>> = {
  cooked_beef: { itemId: 'cooked_beef', hunger: 80, saturation: 100, heal: 30, label: 'Cooked Steak' },
  cooked_pork: { itemId: 'cooked_pork', hunger: 75, saturation: 95, heal: 26, label: 'Roast Porkchop' },
  baked_potato: { itemId: 'baked_potato', hunger: 56, saturation: 78, heal: 18, label: 'Baked Potato' },
  bread: { itemId: 'bread', hunger: 52, saturation: 72, heal: 16, label: 'Fresh Bread' },
  cooked_ration: { itemId: 'cooked_ration', hunger: 24, saturation: 25, heal: 5, label: 'Field Ration' },
  carrot: { itemId: 'carrot', hunger: 22, saturation: 28, heal: 6, label: 'Crisp Carrot' },
  apple: { itemId: 'apple', hunger: 22, saturation: 26, heal: 6, label: 'Red Apple' },
  potato: { itemId: 'potato', hunger: 12, saturation: 14, heal: 3, label: 'Raw Potato' },
};

// --- Worker Meal Nutrition, Upkeep & 2-Minute Self-Foraging Registry ---
export interface WorkerMealSpec {
  itemId: ResourceItemId;
  label: string;
  shortLabel: string;
  staminaRestore: number; // % restored on eat
  drainPerTrip: number; // Stamina drained per completed expedition haul
  boostTrips: number; // Expeditions receiving productivity bonus
  boostChance: number; // Probability of +1 extra primary output (0.5 or 1.0)
  boostLabel: string;
  approxTripsLabel: string;
}

export const WORKER_FORAGING_DURATION_MS = 120_000; // 2 minutes foraging downtime when storage has no food
export const WORKER_SELF_FORAGED_STAMINA = 60;
export const WORKER_SELF_FORAGED_DRAIN = 18;

export const WORKER_MEAL_ORDER_BEST_FIRST: ResourceItemId[] = [
  'cooked_beef',
  'cooked_pork',
  'baked_potato',
  'bread',
  'cooked_ration',
];

export const WORKER_MEAL_ORDER_BASIC_FIRST: ResourceItemId[] = [
  'cooked_ration',
  'bread',
  'baked_potato',
  'cooked_pork',
  'cooked_beef',
];

export const PLAYER_EAT_MEAL_ORDER: ResourceItemId[] = [
  'cooked_beef',
  'cooked_pork',
  'baked_potato',
  'bread',
  'cooked_ration',
  'carrot',
  'apple',
];

export const WORKER_MEAL_SPECS: Record<string, WorkerMealSpec> = {
  cooked_beef: {
    itemId: 'cooked_beef',
    label: 'Cooked Steak',
    shortLabel: 'Steak',
    staminaRestore: 100,
    drainPerTrip: 9,
    boostTrips: 6,
    boostChance: 1.0,
    boostLabel: 'Steak Boost · +1 haul',
    approxTripsLabel: '~11 trips',
  },
  cooked_pork: {
    itemId: 'cooked_pork',
    label: 'Roast Porkchop',
    shortLabel: 'Roast Pork',
    staminaRestore: 100,
    drainPerTrip: 10,
    boostTrips: 5,
    boostChance: 1.0,
    boostLabel: 'Pork Boost · +1 haul',
    approxTripsLabel: '~10 trips',
  },
  baked_potato: {
    itemId: 'baked_potato',
    label: 'Baked Potato',
    shortLabel: 'Baked Potato',
    staminaRestore: 100,
    drainPerTrip: 13,
    boostTrips: 5,
    boostChance: 0.5,
    boostLabel: 'Warm Meal · 50% +1',
    approxTripsLabel: '~8 trips',
  },
  bread: {
    itemId: 'bread',
    label: 'Fresh Bread',
    shortLabel: 'Bread',
    staminaRestore: 100,
    drainPerTrip: 13,
    boostTrips: 4,
    boostChance: 0.5,
    boostLabel: 'Fresh Bread · 50% +1',
    approxTripsLabel: '~8 trips',
  },
  cooked_ration: {
    itemId: 'cooked_ration',
    label: 'Field Ration',
    shortLabel: 'Ration',
    staminaRestore: 65,
    drainPerTrip: 16,
    boostTrips: 0,
    boostChance: 0,
    boostLabel: 'Emergency Ration',
    approxTripsLabel: '~4 trips',
  },
};

export function countCookedMealsInPool(
  inv: Partial<Record<ResourceItemId, number>>,
  storage?: Partial<Record<ResourceItemId, number>>
): number {
  let total = 0;
  for (const id of WORKER_MEAL_ORDER_BEST_FIRST) {
    total += (inv[id] || 0) + (storage ? storage[id] || 0 : 0);
  }
  return total;
}

export function pickWorkerMealId(
  pool: Partial<Record<ResourceItemId, number>>,
  priority: 'best_first' | 'basic_first' = 'best_first'
): ResourceItemId | null {
  const order =
    priority === 'basic_first' ? WORKER_MEAL_ORDER_BASIC_FIRST : WORKER_MEAL_ORDER_BEST_FIRST;
  for (const id of order) {
    if ((pool[id] || 0) > 0) return id;
  }
  return null;
}

// Realistic multi-stage crop growth timings (milliseconds per stage: 0->1, 1->2, 2->3)
// Full growth: Wheat ~2.7 min (~2.0m watered), Carrots & Potatoes ~3.2 min (~2.4m watered)
export const CROP_STAGE_DURATION_MS: Record<'wheat_crop' | 'carrot_crop' | 'potato_crop', [number, number, number]> = {
  wheat_crop: [50_000, 55_000, 55_000],
  carrot_crop: [60_000, 65_000, 65_000],
  potato_crop: [60_000, 65_000, 65_000],
};

export const WATERED_CROP_SPEED_MULTIPLIER = 0.75; // ~25% faster near water (within 4 blocks)

// --- Passive Farm Animal Specs ---
export interface PassiveAnimalSpec {
  kind: PassiveAnimalKind;
  name: string;
  maxHp: number;
  breedFood: ResourceItemId;
  interactDrop?: ResourceItemId;
  interactLabel?: string;
  killDrops: { itemId: ResourceItemId; min: number; max: number }[];
  bodyColor: string;
  accentColor: string;
}

export const PASSIVE_ANIMAL_SPECS: Record<PassiveAnimalKind, PassiveAnimalSpec> = {
  cow: {
    kind: 'cow',
    name: 'Meadow Cow',
    maxHp: 22,
    breedFood: 'wheat',
    killDrops: [
      { itemId: 'raw_beef', min: 1, max: 3 },
      { itemId: 'leather', min: 1, max: 2 },
    ],
    bodyColor: '#5c3c24',
    accentColor: '#e5ded5',
  },
  sheep: {
    kind: 'sheep',
    name: 'Woolly Sheep',
    maxHp: 18,
    breedFood: 'wheat',
    interactDrop: 'wool',
    interactLabel: 'Shear Wool',
    killDrops: [
      { itemId: 'wool', min: 1, max: 2 },
      { itemId: 'raw_pork', min: 1, max: 2 },
    ],
    bodyColor: '#eceae4',
    accentColor: '#d4b89c',
  },
  pig: {
    kind: 'pig',
    name: 'Farm Pig',
    maxHp: 20,
    breedFood: 'carrot',
    killDrops: [{ itemId: 'raw_pork', min: 1, max: 3 }],
    bodyColor: '#f2a4a8',
    accentColor: '#d97a82',
  },
  chicken: {
    kind: 'chicken',
    name: 'Homestead Chicken',
    maxHp: 10,
    breedFood: 'wheat_seeds',
    interactDrop: 'feather',
    interactLabel: 'Collect Feather',
    killDrops: [
      { itemId: 'feather', min: 1, max: 2 },
      { itemId: 'cooked_ration', min: 1, max: 1 },
    ],
    bodyColor: '#f8fafc',
    accentColor: '#eab308',
  },
};
