import React, { useEffect, useMemo, useState } from 'react';
import {
  Anvil,
  ArrowRight,
  Backpack,
  BookOpen,
  Check,
  Cpu,
  Flame,
  Hammer,
  Package,
  Plus,
  Search,
  Shield,
  Sparkles,
  Sword,
  Trash2,
  Utensils,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  ITEMS,
  SMELT_RECIPES,
  getArmorMeta,
  getPickaxeMeta,
  getWeaponMeta,
} from '../data/catalog';
import {
  CRAFTING_TABLE_RECIPES,
  EDIBLE_FOOD_STATS,
  MINECRAFT_ENCHANTS,
  matchCraftingGrid,
  type CraftingTableRecipe,
} from '../data/minecraftModData';
import {
  getPatternIngredientList,
  MiniPatternGrid,
  RecipeFlowRow,
  RecipeIngredientBadge,
  RecipeOutputBadge,
  RecipeRequirementPill,
} from './RecipeVisuals';
import { FtbGearArtwork, isFtbGearOrToolItem } from './FtbGearArtwork';
import { InventoryRecipeLookupModal } from './InventoryRecipeLookupModal';
import { ItemHoverRecipeOverlay } from './ItemHoverRecipeOverlay';
import { NeiSidebar } from './NeiSidebar';
import {
  computeEquippedSlotsBonus,
  countEquippedGearItems,
  EQUIPMENT_ITEM_SPECS,
  getEquipmentItemSpec,
  getEquippedSlots,
  getGearDurabilityStatus,
  getItemEquipCategory,
  getSlotCategory,
} from '../data/equipmentSlots';
import type {
  BackEquipmentKind,
  CharacterProfile,
  EquipmentSlotKey,
  MinecraftEnchantId,
  PlacedMachine,
  ResourceItemId,
  WeatherKind,
} from '../types/game';

export type WorkbenchInitialTab =
  | 'crafting'
  | 'armor'
  | 'weapons'
  | 'machines'
  | 'enchant'
  | 'dank';

interface UnifiedWorkbenchModalProps {
  character: CharacterProfile;
  storageInventory?: Partial<Record<ResourceItemId, number>>;
  machines?: PlacedMachine[];
  isCreative?: boolean;
  isWorldOwner?: boolean;
  isOpGranted?: boolean;
  isOpMode?: boolean;
  weatherOverride?: WeatherKind | null;
  is3x3Table: boolean;
  initialTab?: WorkbenchInitialTab;
  gridStoredFe: number;
  onClose: () => void;
  onCraftFromGrid: (
    recipe: CraftingTableRecipe,
    times: number
  ) => void;
  onAssignHotbar: (slotIndex: number, itemId: ResourceItemId | null) => void;
  onClearHotbar?: () => void;
  onEatFood: (itemId: ResourceItemId) => void;
  onEquipGearSlot: (slot: EquipmentSlotKey, itemId: ResourceItemId | null) => void;
  onQuickEquipItem: (itemId: ResourceItemId) => void;
  onEquipBack: (kind: BackEquipmentKind) => void;
  onRechargeJetpack: () => void;
  onUnlockOrToggleDank: (action: 'unlock' | 'toggle_autopickup') => void;
  onTransferDank: (
    itemId: ResourceItemId,
    direction: 'to_dank' | 'to_bag',
    qty: number
  ) => void;
  onDepositAllToDank: () => void;
  onApplyMinecraftEnchant: (enchantId: MinecraftEnchantId) => void;
  onRenameCustomTool: (newName: string) => void;
  onAnvilRepairGear?: (itemId: ResourceItemId, mode: 'unit' | 'full' | 'combine') => void;
  onToggleOpMode?: () => void;
  onToggleCreativeMode?: () => void;
  onSetWeather?: (weather: WeatherKind | null) => void;
  onOpSpawnItem?: (itemId: ResourceItemId, qty: number) => void;
  onOpQuickAction?: (action: 'day' | 'night' | 'heal' | 'repair_rf' | 'clear_mobs' | 'coins') => void;
}

const EMPTY_GRID: (ResourceItemId | null)[] = Array(9).fill(null);

export const UnifiedWorkbenchModal: React.FC<UnifiedWorkbenchModalProps> = ({
  character,
  storageInventory = {},
  machines = [],
  isCreative = false,
  isWorldOwner = false,
  isOpGranted = false,
  isOpMode = false,
  weatherOverride = null,
  is3x3Table,
  initialTab = 'crafting',
  gridStoredFe,
  onClose,
  onCraftFromGrid,
  onAssignHotbar,
  onClearHotbar,
  onEatFood,
  onEquipGearSlot,
  onQuickEquipItem,
  onEquipBack,
  onRechargeJetpack,
  onUnlockOrToggleDank,
  onTransferDank,
  onDepositAllToDank,
  onApplyMinecraftEnchant,
  onRenameCustomTool,
  onAnvilRepairGear,
  onToggleOpMode,
  onToggleCreativeMode,
  onSetWeather,
  onOpSpawnItem,
  onOpQuickAction,
}) => {
  const [activeTab, setActiveTab] = useState<WorkbenchInitialTab>(initialTab);
  const [jeiViewMode, setJeiViewMode] = useState<'recipes' | 'all_items'>('recipes');
  const hasOpAccess = Boolean(isWorldOwner || isOpGranted);
  const canUseOpOrCreative = Boolean(isCreative || (hasOpAccess && isOpMode));
  const [mobileSection, setMobileSection] = useState<
    | 'backpack'
    | 'crafting'
    | 'armor'
    | 'weapons'
    | 'machines'
    | 'jei'
    | 'gear'
    | 'enchant'
    | 'dank'
  >(() =>
    initialTab === 'enchant'
      ? 'enchant'
      : initialTab === 'dank'
        ? 'dank'
        : initialTab === 'armor' || initialTab === 'weapons' || initialTab === 'machines'
          ? initialTab
          : is3x3Table
            ? 'crafting'
            : 'backpack'
  );
  useEffect(() => {
    setActiveTab(initialTab);
    setMobileSection(
      initialTab === 'enchant'
        ? 'enchant'
        : initialTab === 'dank'
          ? 'dank'
          : initialTab === 'armor' || initialTab === 'weapons' || initialTab === 'machines'
            ? initialTab
            : is3x3Table
              ? 'crafting'
              : 'backpack'
    );
  }, [initialTab, is3x3Table]);
  const [grid, setGrid] = useState<(ResourceItemId | null)[]>(EMPTY_GRID);
  const [heldItem, setHeldItem] = useState<ResourceItemId | null>(null);
  const [bagFilter, setBagFilter] = useState('');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [hoveredItem, setHoveredItem] = useState<{
    id: ResourceItemId;
    rect: { x: number; y: number };
  } | null>(null);
  const [jeiQuery, setJeiQuery] = useState('');
  const [jeiCategory, setJeiCategory] = useState<
    'all' | 'armor' | 'weapons' | 'vanilla' | 'ex_nihilo' | 'logistics' | 'machines' | 'gear' | 'food'
  >('all');
  const [jeiCraftableOnly, setJeiCraftableOnly] = useState(false);
  const [selectedJeiRecipe, setSelectedJeiRecipe] = useState<CraftingTableRecipe | null>(
    () => CRAFTING_TABLE_RECIPES[0] || null
  );
  const [toolNameDraft, setToolNameDraft] = useState(
    character.customToolName || getPickaxeMeta(character.pickaxeTier).name
  );
  const [pickingSlot, setPickingSlot] = useState<EquipmentSlotKey | null>(null);
  const [recipeLookupOpen, setRecipeLookupOpen] = useState(false);
  const [recipeLookupItemId, setRecipeLookupItemId] = useState<ResourceItemId | null>(null);

  const openInventoryRecipeLookup = (itemId?: ResourceItemId | null) => {
    const targetId = itemId ?? heldItem ?? allInventoryItems[0]?.id ?? null;
    setRecipeLookupItemId(targetId);
    setRecipeLookupOpen(true);
    if (targetId) {
      const directRec = CRAFTING_TABLE_RECIPES.find((r) => r.outputId === targetId);
      if (directRec) setSelectedJeiRecipe(directRec);
    }
  };

  const allInventoryItems = useMemo(
    () =>
      Object.entries(character.inventory)
        .filter(([, qty]) => (qty || 0) > 0)
        .map(([id, qty]) => ({ id: id as ResourceItemId, qty: qty || 0 }))
        .filter((entry) => Boolean(ITEMS[entry.id]))
        .sort((a, b) => (ITEMS[a.id]?.name || a.id).localeCompare(ITEMS[b.id]?.name || b.id)),
    [character.inventory]
  );

  // Classic JEI 'R' shortcut: press R while hovering an inventory item to view its recipe
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.key === 'r' || e.key === 'R') && hoveredItem?.id && !recipeLookupOpen) {
        e.preventDefault();
        openInventoryRecipeLookup(hoveredItem.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hoveredItem?.id, recipeLookupOpen, heldItem, allInventoryItems]);

  const inventoryEntries = useMemo(() => {
    const q = bagFilter.trim().toLowerCase();
    return Object.entries(character.inventory)
      .filter(([, qty]) => (qty || 0) > 0)
      .map(([id, qty]) => ({ id: id as ResourceItemId, qty: qty || 0, meta: ITEMS[id as ResourceItemId] }))
      .filter((entry) => Boolean(entry.meta))
      .filter(
        (entry) =>
          !q ||
          entry.meta.name.toLowerCase().includes(q) ||
          entry.meta.shortName.toLowerCase().includes(q)
      )
      .sort((a, b) => a.meta.name.localeCompare(b.meta.name));
  }, [character.inventory, bagFilter]);

  const dankEntries = useMemo(() => {
    const dank = character.dankInventory || {};
    return Object.entries(dank)
      .filter(([, qty]) => (qty || 0) > 0)
      .map(([id, qty]) => ({ id: id as ResourceItemId, qty: qty || 0, meta: ITEMS[id as ResourceItemId] }))
      .filter((entry) => Boolean(entry.meta))
      .sort((a, b) => b.qty - a.qty);
  }, [character.dankInventory]);

  const matchedRecipe = useMemo(
    () => matchCraftingGrid(grid, is3x3Table),
    [grid, is3x3Table]
  );

  const getOwnedCount = (id: ResourceItemId): number =>
    (character.inventory[id] || 0) + (storageInventory[id] || 0);

  // Count how many times the matched recipe can be crafted with current bag + Omni-Vault inventory
  const maxCraftableTimes = useMemo(() => {
    if (!matchedRecipe) return 0;
    if (isCreative) return 64;
    const needed: Partial<Record<ResourceItemId, number>> = {};
    for (const cell of grid) {
      if (cell) needed[cell] = (needed[cell] || 0) + 1;
    }
    let maxTimes = 64;
    for (const [id, req] of Object.entries(needed)) {
      const have = getOwnedCount(id as ResourceItemId);
      maxTimes = Math.min(maxTimes, Math.floor(have / (req || 1)));
    }
    return Math.max(0, maxTimes);
  }, [matchedRecipe, grid, character.inventory, storageInventory, isCreative]);

  const canAutofillRecipe = (recipe: CraftingTableRecipe): boolean => {
    if (!is3x3Table && !recipe.fitsIn2x2) return false;
    if (isCreative) return true;
    const needed: Partial<Record<ResourceItemId, number>> = {};
    for (const cell of recipe.pattern) {
      if (cell) {
        needed[cell] = (needed[cell] || 0) + 1;
      }
    }
    return Object.entries(needed).every(
      ([id, req]) => getOwnedCount(id as ResourceItemId) >= (req || 1)
    );
  };

  const filteredJeiRecipes = useMemo(() => {
    const q = jeiQuery
      .trim()
      .toLowerCase()
      .replace(/molecule/g, 'molecular')
      .replace(/virtex|vertex/g, 'virex');
    return CRAFTING_TABLE_RECIPES.filter((r) => {
      if (!q && jeiCategory !== 'all' && r.category !== jeiCategory) return false;
      if (jeiCraftableOnly && !canAutofillRecipe(r)) return false;
      if (!q) return true;
      const outMeta = ITEMS[r.outputId];
      const outIdSpaced = r.outputId.toLowerCase().replace(/_/g, ' ');
      const ingMatch = getPatternIngredientList(r.pattern).some((ing) => {
        const ingMeta = ITEMS[ing.itemId];
        return (
          (ingMeta?.name || ing.itemId).toLowerCase().includes(q) ||
          (ingMeta?.shortName || '').toLowerCase().includes(q) ||
          ing.itemId.toLowerCase().includes(q)
        );
      });
      return (
        r.name.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        (outMeta && outMeta.name.toLowerCase().includes(q)) ||
        (outMeta && outMeta.shortName.toLowerCase().includes(q)) ||
        (outMeta?.modSuite && outMeta.modSuite.toLowerCase().includes(q)) ||
        r.outputId.toLowerCase().includes(q) ||
        outIdSpaced.includes(q) ||
        ingMatch
      );
    });
  }, [jeiQuery, jeiCategory, jeiCraftableOnly, character.inventory, storageInventory, is3x3Table]);

  const filteredSmeltRecipes = useMemo(() => {
    if (jeiCategory !== 'all' && jeiCategory !== 'machines') return [];
    const q = jeiQuery
      .trim()
      .toLowerCase()
      .replace(/virtex|vertex/g, 'virex');
    return SMELT_RECIPES.filter((r) => {
      const canSmelt =
        isCreative ||
        (getOwnedCount(r.inputId) >= r.inputQty &&
          (!r.secondaryInputId ||
            getOwnedCount(r.secondaryInputId) >= (r.secondaryInputQty || 1)));
      if (jeiCraftableOnly && !canSmelt) return false;
      if (!q) return true;
      const outMeta = ITEMS[r.outputId];
      const inMeta1 = ITEMS[r.inputId];
      const inMeta2 = r.secondaryInputId ? ITEMS[r.secondaryInputId] : null;
      return (
        r.name.toLowerCase().includes(q) ||
        'induction alloy smelter'.includes(q) ||
        (outMeta && outMeta.name.toLowerCase().includes(q)) ||
        (inMeta1 && inMeta1.name.toLowerCase().includes(q)) ||
        Boolean(inMeta2 && inMeta2.name.toLowerCase().includes(q))
      );
    });
  }, [jeiQuery, jeiCategory, jeiCraftableOnly, character.inventory, storageInventory, isCreative]);

  const autofillJeiRecipe = (recipe: CraftingTableRecipe) => {
    setSelectedJeiRecipe(recipe);
    if (!is3x3Table && !recipe.fitsIn2x2) return;
    setActiveTab('crafting');
    setMobileSection('crafting');
    const nextGrid: (ResourceItemId | null)[] = Array(9).fill(null);
    if (!recipe.shaped) {
      let idx = 0;
      for (const cell of recipe.pattern) {
        if (!cell) continue;
        const slotIdx = is3x3Table ? idx : [0, 1, 3, 4][idx] ?? idx;
        if (slotIdx < 9) nextGrid[slotIdx] = cell;
        idx++;
      }
    } else {
      for (let i = 0; i < 9 && i < recipe.pattern.length; i++) {
        nextGrid[i] = recipe.pattern[i] ?? null;
      }
    }
    setGrid(nextGrid);
  };

  const handleGridCellClick = (index: number, isRightClick = false) => {
    const row = Math.floor(index / 3);
    const col = index % 3;
    if (!is3x3Table && (row >= 2 || col >= 2)) return;

    setGrid((prev) => {
      const next = [...prev];
      if (isRightClick || !heldItem) {
        next[index] = null;
      } else {
        // Ensure player has enough of heldItem (bag + Omni-Vault, or Creative) to cover placed count
        const alreadyInGrid = next.filter((c, i) => i !== index && c === heldItem).length;
        const owned = getOwnedCount(heldItem);
        if (isCreative || owned > alreadyInGrid) {
          next[index] = heldItem;
        }
      }
      return next;
    });
  };

  const pickMeta = getPickaxeMeta(character.pickaxeTier);
  const weaponMeta = getWeaponMeta(character.weaponTier);
  const armorMeta = getArmorMeta(character.armorTier);
  const equippedSlots = getEquippedSlots(character);
  const equippedSlotBonus = computeEquippedSlotsBonus(character);
  const equippedCount = countEquippedGearItems(character);
  const backEquip: BackEquipmentKind = character.backEquipment || 'none';
  const jetpackFe = character.jetpackEnergy ?? 0;
  const maxJetpackFe = character.maxJetpackEnergy ?? 2000;
  const hasJetpackItem =
    isCreative || (character.inventory.flux_jetpack || 0) > 0 || backEquip === 'flux_jetpack';
  const hasGliderItem =
    isCreative || (character.inventory.hang_glider || 0) > 0 || backEquip === 'hang_glider';
  const hasDankItem = (character.inventory.dank_backpack || 0) > 0 || Boolean(character.dankUnlocked);
  const lapisCount = character.inventory.lapis_lazuli || 0;
  const activeEnchants = character.toolEnchants || {};

  const getCandidateItemsForSlot = (slot: EquipmentSlotKey): ResourceItemId[] => {
    const targetCat = getSlotCategory(slot);
    const candidates: ResourceItemId[] = [];
    for (const [id, spec] of Object.entries(EQUIPMENT_ITEM_SPECS)) {
      if (!spec || spec.category !== targetCat) continue;
      const itemId = id as ResourceItemId;
      if (isCreative || (character.inventory[itemId] || 0) > 0) {
        candidates.push(itemId);
      }
    }
    return candidates;
  };

  const totalBackpackStacks = Object.values(character.inventory).filter((q) => (q || 0) > 0).length;

  return (
    <div
      className="mobile-sheet-backdrop"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[1560px] h-full sm:h-[92dvh] flex items-stretch justify-center gap-0 sm:gap-2.5 px-0 sm:px-1 min-h-0"
        onClick={(e) => e.stopPropagation()}
      >
      <div
        className="mobile-sheet-panel flex-1 max-w-[1220px] h-full bg-[#0e141f] border border-slate-700/90 shadow-2xl flex flex-col overflow-hidden text-slate-100"
      >
        <div className="mobile-sheet-handle" />
        {/* Top Header Bar (Always keeps Close button visible on narrow phones) */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2.5 bg-[#121a28] border-b border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <Hammer className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-xs sm:text-base font-bold tracking-wide text-slate-100 truncate">
                {is3x3Table ? '3×3 Crafting Workbench' : 'Backpack · Crafting · JEI'}
              </h2>
              <p className="hidden sm:block text-[11px] text-slate-400 truncate">
                {is3x3Table
                  ? 'Full 3×3 Crafting Table unlocked — click JEI + to autofill any recipe'
                  : '2×2 Personal Grid — place & click a Crafting Table for 3×3 recipes'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Desktop Workbench Tabs */}
            <div className="hidden lg:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('crafting');
                  setJeiCategory('all');
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1 ${
                  activeTab === 'crafting'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                    : 'bg-slate-800/80 text-slate-300 border border-slate-700 hover:bg-slate-800'
                }`}
              >
                <Hammer className="w-3.5 h-3.5" />
                {is3x3Table ? '3×3 Grid' : '2×2 Grid'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('armor');
                  setJeiCategory('armor');
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1 ${
                  activeTab === 'armor'
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/50'
                    : 'bg-slate-800/80 text-slate-300 border border-slate-700 hover:bg-slate-800'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                Armor
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('weapons');
                  setJeiCategory('weapons');
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1 ${
                  activeTab === 'weapons'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/50'
                    : 'bg-slate-800/80 text-slate-300 border border-slate-700 hover:bg-slate-800'
                }`}
              >
                <Sword className="w-3.5 h-3.5" />
                Weapons
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('machines');
                  setJeiCategory('machines');
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1 ${
                  activeTab === 'machines'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50'
                    : 'bg-slate-800/80 text-slate-300 border border-slate-700 hover:bg-slate-800'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                Machines
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('enchant')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  activeTab === 'enchant'
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/50'
                    : 'bg-slate-800/80 text-slate-300 border border-slate-700 hover:bg-slate-800'
                }`}
              >
                Anvil &amp; Enchants
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('dank')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  activeTab === 'dank'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                    : 'bg-slate-800/80 text-slate-300 border border-slate-700 hover:bg-slate-800'
                }`}
              >
                Dank Pack
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] min-w-[38px] p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Close workbench"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Dedicated Section Tabs (Full-Screen Scrolling for Every Panel, Zero Clipping) */}
        <div className="shrink-0 flex lg:hidden items-center gap-1 px-2 py-1 bg-[#0b1019] border-b border-slate-800 overflow-x-auto no-scrollbar touch-pan-x">
          {(
            [
              ['backpack', `Bag (${totalBackpackStacks})`, 'amber'],
              ['crafting', is3x3Table ? '3×3 Grid' : 'Craft', 'amber'],
              ['armor', 'Armor', 'sky'],
              ['weapons', 'Weapons', 'rose'],
              ['machines', 'Machines', 'cyan'],
              ['jei', `JEI (${filteredJeiRecipes.length})`, 'sky'],
              ['gear', `Gear (${equippedCount}/9)`, 'sky'],
              ['enchant', 'Anvil', 'sky'],
              ['dank', 'Dank', 'emerald'],
            ] as const
          ).map(([sec, label, tone]) => {
            const isActive = mobileSection === sec;
            const activeClass =
              tone === 'emerald'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/60'
                : tone === 'rose'
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/60'
                  : tone === 'cyan'
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/60'
                    : tone === 'sky'
                      ? 'bg-sky-500/20 text-sky-300 border-sky-500/60'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/60';
            return (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  setMobileSection(sec);
                  if (
                    sec === 'crafting' ||
                    sec === 'armor' ||
                    sec === 'weapons' ||
                    sec === 'machines' ||
                    sec === 'enchant' ||
                    sec === 'dank'
                  ) {
                    setActiveTab(sec);
                  }
                  if (sec === 'armor' || sec === 'weapons' || sec === 'machines') {
                    setJeiCategory(sec);
                  }
                }}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? activeClass
                    : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* 3-Column Body on Desktop · Full-Height Single-Tab View on Mobile/Tablet */}
        <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[240px_1fr_300px] lg:divide-x divide-slate-800 overflow-hidden">
          {/* LEFT COLUMN: Equipment, Back Mobility & Dank */}
          <div
            className={`p-3.5 bg-[#0b1019] flex-col gap-3 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y ${
              mobileSection === 'gear' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Armor &amp; Gear Slots
                </span>
                <span className="text-[10px] font-mono text-sky-300 tabular-nums">
                  {equippedCount}/9 worn
                </span>
              </div>

              <div className="space-y-2 text-xs">
                {/* 4-PIECE MINECRAFT & FTB ARMOR SLOTS (Helmet, Chestplate, Leggings, Boots) */}
                {(() => {
                  const armorSlotDefs: {
                    key: 'helmet' | 'chestplate' | 'leggings' | 'boots';
                    label: string;
                  }[] = [
                    { key: 'helmet', label: 'Helmet' },
                    { key: 'chestplate', label: 'Chest' },
                    { key: 'leggings', label: 'Legs' },
                    { key: 'boots', label: 'Boots' },
                  ];
                  const activeArmorPick: 'helmet' | 'chestplate' | 'leggings' | 'boots' | null =
                    pickingSlot === 'helmet' ||
                    pickingSlot === 'chestplate' ||
                    pickingSlot === 'leggings' ||
                    pickingSlot === 'boots'
                      ? pickingSlot
                      : null;
                  const armorPickerItems = activeArmorPick
                    ? getCandidateItemsForSlot(activeArmorPick)
                    : [];
                  const activeSet = equippedSlotBonus.activeSetBonus;

                  return (
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-2 gap-1.5">
                        {armorSlotDefs.map(({ key, label }) => {
                          const eqItem = equippedSlots[key] || null;
                          const eqSpec = getEquipmentItemSpec(eqItem);
                          const dur = getGearDurabilityStatus(character, eqItem);
                          const bagCount = getCandidateItemsForSlot(key).length;
                          const isSelected = pickingSlot === key;
                          return (
                            <div
                              key={key}
                              className={`p-1.5 rounded-lg border flex flex-col justify-between gap-1 transition-colors ${
                                eqItem
                                  ? 'bg-[#131c2b] border-sky-500/55'
                                  : isSelected
                                    ? 'bg-[#131c2b] border-sky-400'
                                    : 'bg-[#101724] border-dashed border-slate-700/90 hover:border-sky-500/50'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setPickingSlot(isSelected ? null : key)}
                                onMouseEnter={(e) => {
                                  if (eqItem) {
                                    setHoveredItem({
                                      id: eqItem,
                                      rect: { x: e.clientX, y: e.clientY },
                                    });
                                  }
                                }}
                                onMouseMove={(e) => {
                                  if (eqItem) {
                                    setHoveredItem({
                                      id: eqItem,
                                      rect: { x: e.clientX, y: e.clientY },
                                    });
                                  }
                                }}
                                onMouseLeave={() => setHoveredItem(null)}
                                className="flex items-center gap-1.5 text-left min-w-0"
                                title={`Click to equip or swap ${label}`}
                              >
                                <div className="w-7 h-7 rounded bg-[#0b1019] border border-slate-800 flex items-center justify-center shrink-0">
                                  {eqItem ? (
                                    <FtbGearArtwork
                                      visual={{ category: 'item', itemId: eqItem }}
                                      size={20}
                                    />
                                  ) : (
                                    <Shield className="w-3.5 h-3.5 text-slate-600" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-[9px] uppercase tracking-wider text-slate-400">
                                    {label}
                                  </div>
                                  <div
                                    className={`text-[10px] font-semibold truncate ${
                                      eqItem ? 'text-sky-200' : 'text-slate-500'
                                    }`}
                                  >
                                    {eqItem ? ITEMS[eqItem]?.shortName || eqItem : 'Empty'}
                                  </div>
                                </div>
                              </button>

                              {/* Durability Bar or FE Powered Badge */}
                              {eqItem && dur.poweredByFe && (
                                <div className="flex items-center justify-between text-[9px] text-amber-300 font-semibold">
                                  <span>⚡ FE Powered</span>
                                  <span className="text-[8px] text-emerald-300">Unbreakable</span>
                                </div>
                              )}
                              {eqItem && dur.hasDurability && (
                                <div className="space-y-0.5">
                                  <div className="w-full h-1.5 rounded-full bg-[#070b12] border border-slate-800 overflow-hidden">
                                    <div
                                      className="h-full transition-all duration-200"
                                      style={{
                                        width: `${dur.percent}%`,
                                        backgroundColor: dur.barColorHex,
                                      }}
                                    />
                                  </div>
                                  <div className="flex items-center justify-between text-[8px] font-mono text-slate-400 tabular-nums">
                                    <span>
                                      {dur.current}/{dur.max}
                                    </span>
                                    {dur.current < dur.max && onAnvilRepairGear ? (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setActiveTab('enchant');
                                          setMobileSection('enchant');
                                        }}
                                        className="text-amber-300 hover:underline font-sans font-semibold"
                                        title="Open Repair Anvil"
                                      >
                                        Anvil Repair
                                      </button>
                                    ) : (
                                      <span>{dur.percent}%</span>
                                    )}
                                  </div>
                                </div>
                              )}

                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[9px] text-slate-400 truncate tabular-nums">
                                  {eqSpec
                                    ? `+${Math.round((eqSpec.defenseBonus || 0) * 100)}% DEF`
                                    : bagCount > 0
                                      ? `${bagCount} ready`
                                      : 'Craft'}
                                </span>
                                {eqItem ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onEquipGearSlot(key, null);
                                      if (isSelected) setPickingSlot(null);
                                    }}
                                    title={`Return ${label} to Backpack`}
                                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[9px] font-semibold text-slate-200 shrink-0"
                                  >
                                    Bag
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setPickingSlot(isSelected ? null : key)}
                                    className="px-1.5 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 text-[9px] font-semibold text-sky-200 shrink-0"
                                  >
                                    {isSelected ? '×' : '+'}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Active Full-Set Bonus Callout */}
                      {activeSet && (
                        <div className="px-2 py-1.5 rounded-lg bg-sky-950/60 border border-sky-500/50 text-[10px]">
                          <div className="font-semibold text-sky-200 truncate">
                            4/4 Set: {activeSet.bonusTitle}
                          </div>
                          <div className="text-sky-300/90 truncate">{activeSet.bonusSummary}</div>
                        </div>
                      )}

                      {/* Inline Picker for Selected Armor Slot */}
                      {activeArmorPick && (
                        <div className="p-2 rounded-lg bg-[#0b1019] border border-sky-500/40 space-y-1 max-h-48 overflow-y-auto">
                          <div className="flex items-center justify-between text-[10px] text-sky-300 font-semibold">
                            <span className="capitalize">Equip {activeArmorPick}</span>
                            <button
                              type="button"
                              onClick={() => setPickingSlot(null)}
                              className="text-slate-400 hover:text-white"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                          {armorPickerItems.length === 0 ? (
                            <div className="text-[10px] text-slate-400 py-1">
                              Craft Leather, Iron, Gold, Diamond, Netherite, or FTB Armor in the{' '}
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTab('armor');
                                  setJeiCategory('armor');
                                  setMobileSection('armor');
                                }}
                                className="text-sky-300 underline font-semibold"
                              >
                                Armor Tab
                              </button>{' '}
                              tab.
                            </div>
                          ) : (
                            armorPickerItems.map((itemId) => {
                              const spec = getEquipmentItemSpec(itemId);
                              const itemDur = getGearDurabilityStatus(character, itemId);
                              return (
                                <button
                                  key={itemId}
                                  type="button"
                                  onClick={() => {
                                    onEquipGearSlot(activeArmorPick, itemId);
                                    setPickingSlot(null);
                                  }}
                                  className="w-full p-1.5 rounded bg-[#131c2b] hover:bg-sky-500/20 border border-slate-800 hover:border-sky-400/60 flex items-center justify-between gap-2 text-left"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <FtbGearArtwork
                                      visual={{ category: 'item', itemId }}
                                      size={18}
                                    />
                                    <div className="min-w-0">
                                      <div className="text-[11px] font-semibold text-slate-100 truncate">
                                        {ITEMS[itemId]?.shortName}
                                      </div>
                                      <div className="text-[9px] text-sky-300 truncate">
                                        {spec?.shortBonus}
                                        {itemDur.poweredByFe
                                          ? ' · ⚡ Unbreakable'
                                          : itemDur.hasDurability
                                            ? ` · ${itemDur.current}/${itemDur.max}`
                                            : ''}
                                      </div>
                                    </div>
                                  </div>
                                  <span className="text-[10px] font-semibold text-sky-300 shrink-0">
                                    Wear
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* WEAPON SLOT */}
                {(() => {
                  const eqWeapon = equippedSlots.weapon || null;
                  const eqSpec = getEquipmentItemSpec(eqWeapon);
                  const wpnDur = getGearDurabilityStatus(character, eqWeapon);
                  const weaponBagOptions = getCandidateItemsForSlot('weapon');
                  const isPicking = pickingSlot === 'weapon';
                  const totalDmg = weaponMeta.attackDamage + equippedSlotBonus.flatMeleeDamage;
                  return (
                    <div className="rounded-lg bg-[#131c2b] border border-slate-800 overflow-hidden">
                      <div className="p-2 flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setPickingSlot(isPicking ? null : 'weapon')}
                            onMouseEnter={(e) => {
                              if (eqWeapon) {
                                setHoveredItem({
                                  id: eqWeapon,
                                  rect: { x: e.clientX, y: e.clientY },
                                });
                              }
                            }}
                            onMouseMove={(e) => {
                              if (eqWeapon) {
                                setHoveredItem({
                                  id: eqWeapon,
                                  rect: { x: e.clientX, y: e.clientY },
                                });
                              }
                            }}
                            onMouseLeave={() => setHoveredItem(null)}
                            className="flex items-center gap-2.5 min-w-0 flex-1 text-left group"
                            title="Click to equip or swap a Weapon from your Backpack"
                          >
                            <div
                              className={`w-9 h-9 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                eqWeapon
                                  ? 'bg-rose-950/50 border-rose-500/60'
                                  : 'bg-[#0b1019] border-dashed border-slate-700 group-hover:border-rose-400/70'
                              }`}
                            >
                              {eqWeapon ? (
                                <FtbGearArtwork
                                  visual={{ category: 'item', itemId: eqWeapon }}
                                  size={26}
                                />
                              ) : (
                                <FtbGearArtwork
                                  visual={{ category: 'weapon', tier: character.weaponTier }}
                                  size={24}
                                />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                                <span>Weapon Slot</span>
                                {!eqWeapon && weaponBagOptions.length > 0 && (
                                  <span className="text-rose-300 font-semibold">
                                    · {weaponBagOptions.length} in bag
                                  </span>
                                )}
                              </div>
                              <div
                                className={`font-semibold truncate ${
                                  eqWeapon ? 'text-rose-200' : 'text-slate-300'
                                }`}
                              >
                                {eqWeapon ? ITEMS[eqWeapon]?.shortName || eqWeapon : weaponMeta.name}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate tabular-nums">
                                {eqSpec
                                  ? eqSpec.shortBonus
                                  : `${totalDmg} DMG · Tap to equip`}
                              </div>
                            </div>
                          </button>
                          {eqWeapon ? (
                            <button
                              type="button"
                              onClick={() => {
                                onEquipGearSlot('weapon', null);
                                if (isPicking) setPickingSlot(null);
                              }}
                              title="Unequip back to Backpack"
                              className="px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold text-slate-200 shrink-0"
                            >
                              Bag
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPickingSlot(isPicking ? null : 'weapon')}
                              className="px-1.5 py-1 rounded bg-rose-600/25 hover:bg-rose-600/40 border border-rose-500/40 text-[10px] font-semibold text-rose-200 shrink-0"
                            >
                              {isPicking ? 'Done' : 'Equip'}
                            </button>
                          )}
                        </div>

                        {/* Weapon Durability Bar or FE Powered Badge */}
                        {eqWeapon && wpnDur.poweredByFe && (
                          <div className="flex items-center justify-between text-[9px] text-amber-300 font-semibold px-0.5">
                            <span>⚡ FE Powered Weapon</span>
                            <span className="text-emerald-300">Unbreakable (No Durability)</span>
                          </div>
                        )}
                        {eqWeapon && wpnDur.hasDurability && (
                          <div className="space-y-0.5 px-0.5">
                            <div className="w-full h-1.5 rounded-full bg-[#070b12] border border-slate-800 overflow-hidden">
                              <div
                                className="h-full transition-all duration-200"
                                style={{
                                  width: `${wpnDur.percent}%`,
                                  backgroundColor: wpnDur.barColorHex,
                                }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 tabular-nums">
                              <span>
                                Durability: {wpnDur.current}/{wpnDur.max} ({wpnDur.percent}%)
                              </span>
                              {wpnDur.current < wpnDur.max && onAnvilRepairGear && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveTab('enchant');
                                    setMobileSection('enchant');
                                  }}
                                  className="text-amber-300 hover:underline font-sans font-semibold"
                                >
                                  Anvil Repair
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                      {isPicking && (
                        <div className="px-2 pb-2 pt-1.5 border-t border-slate-800/80 bg-[#0b1019]/90 space-y-1">
                          {weaponBagOptions.length === 0 ? (
                            <div className="text-[10px] text-slate-400 py-1">
                              Craft a Sword, Battleaxe, Bow, or FTB Weapon in the{' '}
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTab('weapons');
                                  setJeiCategory('weapons');
                                  setMobileSection('weapons');
                                }}
                                className="text-rose-300 underline font-semibold"
                              >
                                Weapons Tab
                              </button>{' '}
                              tab.
                            </div>
                          ) : (
                            weaponBagOptions.map((itemId) => {
                              const spec = getEquipmentItemSpec(itemId);
                              const itemDur = getGearDurabilityStatus(character, itemId);
                              return (
                                <button
                                  key={itemId}
                                  type="button"
                                  onClick={() => {
                                    onEquipGearSlot('weapon', itemId);
                                    setPickingSlot(null);
                                  }}
                                  className="w-full p-1.5 rounded bg-[#131c2b] hover:bg-rose-500/20 border border-slate-800 hover:border-rose-400/60 flex items-center justify-between gap-2 text-left"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <FtbGearArtwork
                                      visual={{ category: 'item', itemId }}
                                      size={18}
                                    />
                                    <div className="min-w-0">
                                      <div className="text-[11px] font-semibold text-slate-100 truncate">
                                        {ITEMS[itemId]?.shortName}
                                      </div>
                                      <div className="text-[9px] text-rose-300 truncate">
                                        {spec?.shortBonus}
                                        {itemDur.poweredByFe
                                          ? ' · ⚡ Unbreakable'
                                          : itemDur.hasDurability
                                            ? ` · ${itemDur.current}/${itemDur.max}`
                                            : ''}
                                      </div>
                                    </div>
                                  </div>
                                  <span className="text-[10px] font-semibold text-rose-300 shrink-0">
                                    Equip
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* OFFHAND SLOT (SHIELD — VISIBLE IN 1ST & 3RD PERSON, BLOCKS 70% DMG WHEN CROUCHING) */}
                {(() => {
                  const eqOffhand = equippedSlots.offhand || null;
                  const eqSpec = eqOffhand ? getEquipmentItemSpec(eqOffhand) : null;
                  const offhandBagOptions = getCandidateItemsForSlot('offhand');
                  const isPicking = pickingSlot === 'offhand';
                  const offDur = eqOffhand
                    ? getGearDurabilityStatus(character, eqOffhand)
                    : {
                        hasDurability: false,
                        poweredByFe: false,
                        current: 0,
                        max: 0,
                        percent: 100,
                        barColorHex: '#22c55e',
                        repairMaterial: null,
                      };
                  return (
                    <div className="rounded-lg bg-[#121a28] border border-slate-800 overflow-hidden">
                      <div className="p-2 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setPickingSlot(isPicking ? null : 'offhand')}
                            onMouseEnter={(e) => {
                              if (eqOffhand) {
                                setHoveredItem({
                                  id: eqOffhand,
                                  rect: { x: e.clientX, y: e.clientY },
                                });
                              }
                            }}
                            onMouseMove={(e) => {
                              if (eqOffhand) {
                                setHoveredItem({
                                  id: eqOffhand,
                                  rect: { x: e.clientX, y: e.clientY },
                                });
                              }
                            }}
                            onMouseLeave={() => setHoveredItem(null)}
                            className="flex items-center gap-2 min-w-0 flex-1 text-left"
                          >
                            <div
                              className={`w-9 h-9 rounded-md border flex items-center justify-center shrink-0 ${
                                eqOffhand
                                  ? 'bg-emerald-500/15 border-emerald-400/60'
                                  : 'bg-[#0b1019] border-slate-700/80'
                              }`}
                            >
                              {eqOffhand ? (
                                <FtbGearArtwork
                                  visual={{ category: 'item', itemId: eqOffhand }}
                                  size={26}
                                />
                              ) : (
                                <Shield className="w-4 h-4 text-slate-500" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                                <span>Offhand Slot</span>
                                {!eqOffhand && offhandBagOptions.length > 0 && (
                                  <span className="text-emerald-300 font-semibold">
                                    · {offhandBagOptions.length} in bag
                                  </span>
                                )}
                              </div>
                              <div
                                className={`font-semibold truncate ${
                                  eqOffhand ? 'text-emerald-200' : 'text-slate-300'
                                }`}
                              >
                                {eqOffhand
                                  ? ITEMS[eqOffhand]?.shortName || eqOffhand
                                  : 'Empty Offhand'}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate tabular-nums">
                                {eqSpec
                                  ? `${eqSpec.shortBonus} (Shift to Block)`
                                  : 'Equip Shield · Visible on Left Hand'}
                              </div>
                            </div>
                          </button>
                          {eqOffhand ? (
                            <button
                              type="button"
                              onClick={() => {
                                onEquipGearSlot('offhand', null);
                                if (isPicking) setPickingSlot(null);
                              }}
                              title="Unequip back to Backpack"
                              className="px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold text-slate-200 shrink-0"
                            >
                              Bag
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPickingSlot(isPicking ? null : 'offhand')}
                              className="px-1.5 py-1 rounded bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-[10px] font-semibold text-emerald-200 shrink-0"
                            >
                              {isPicking ? 'Done' : 'Equip'}
                            </button>
                          )}
                        </div>

                        {/* Offhand Shield Durability Bar */}
                        {eqOffhand && offDur.hasDurability && (
                          <div className="space-y-0.5 px-0.5">
                            <div className="w-full h-1.5 rounded-full bg-[#070b12] border border-slate-800 overflow-hidden">
                              <div
                                className="h-full transition-all duration-200"
                                style={{
                                  width: `${offDur.percent}%`,
                                  backgroundColor: offDur.barColorHex,
                                }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 tabular-nums">
                              <span>
                                Durability: {offDur.current}/{offDur.max} ({offDur.percent}%)
                              </span>
                              {offDur.current < offDur.max && onAnvilRepairGear && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveTab('enchant');
                                    setMobileSection('enchant');
                                  }}
                                  className="text-amber-300 hover:underline font-sans font-semibold"
                                >
                                  Anvil Repair
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                      {isPicking && (
                        <div className="px-2 pb-2 pt-1.5 border-t border-slate-800/80 bg-[#0b1019]/90 space-y-1">
                          {offhandBagOptions.length === 0 ? (
                            <div className="text-[10px] text-slate-400 py-1">
                              Craft an Oak &amp; Iron Shield (Wood Planks + Iron Ingot) in the{' '}
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTab('armor');
                                  setJeiCategory('armor');
                                  setMobileSection('armor');
                                }}
                                className="text-emerald-300 underline font-semibold"
                              >
                                Armor Tab
                              </button>{' '}
                              tab.
                            </div>
                          ) : (
                            offhandBagOptions.map((itemId) => {
                              const spec = getEquipmentItemSpec(itemId);
                              const itemDur = getGearDurabilityStatus(character, itemId);
                              return (
                                <button
                                  key={itemId}
                                  type="button"
                                  onClick={() => {
                                    onEquipGearSlot('offhand', itemId);
                                    setPickingSlot(null);
                                  }}
                                  className="w-full p-1.5 rounded bg-[#131c2b] hover:bg-emerald-500/20 border border-slate-800 hover:border-emerald-400/60 flex items-center justify-between gap-2 text-left"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <FtbGearArtwork
                                      visual={{ category: 'item', itemId }}
                                      size={18}
                                    />
                                    <div className="min-w-0">
                                      <div className="text-[11px] font-semibold text-slate-100 truncate">
                                        {ITEMS[itemId]?.shortName}
                                      </div>
                                      <div className="text-[9px] text-emerald-300 truncate">
                                        {spec?.shortBonus}
                                        {itemDur.hasDurability
                                          ? ` · ${itemDur.current}/${itemDur.max}`
                                          : ''}
                                      </div>
                                    </div>
                                  </div>
                                  <span className="text-[10px] font-semibold text-emerald-300 shrink-0">
                                    Equip
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* RING 1 & RING 2 SLOTS (CURIOS / BAUBLES) */}
                {(() => {
                  const ringBagOptions = getCandidateItemsForSlot('ring1');
                  const activeRingPick: 'ring1' | 'ring2' | null =
                    pickingSlot === 'ring1' || pickingSlot === 'ring2' ? pickingSlot : null;
                  return (
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-2 gap-1.5">
                        {(['ring1', 'ring2'] as const).map((ringSlot, idx) => {
                          const eqRing = equippedSlots[ringSlot] || null;
                          const ringSpec = getEquipmentItemSpec(eqRing);
                          const isSelected = pickingSlot === ringSlot;
                          return (
                            <div
                              key={ringSlot}
                              className={`p-2 rounded-lg border flex flex-col justify-between gap-1.5 transition-colors ${
                                eqRing
                                  ? 'bg-[#131c2b] border-amber-500/50'
                                  : isSelected
                                    ? 'bg-[#131c2b] border-amber-400'
                                    : 'bg-[#101724] border-dashed border-slate-700/90 hover:border-amber-500/50'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setPickingSlot(isSelected ? null : ringSlot)}
                                className="flex items-center gap-1.5 text-left min-w-0"
                                title={`Click to equip or swap Ring ${idx + 1}`}
                              >
                                <div className="w-7 h-7 rounded bg-[#0b1019] border border-slate-800 flex items-center justify-center shrink-0">
                                  {eqRing ? (
                                    <FtbGearArtwork
                                      visual={{ category: 'item', itemId: eqRing }}
                                      size={20}
                                    />
                                  ) : (
                                    <Sparkles className="w-3.5 h-3.5 text-slate-600" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-[9px] uppercase tracking-wider text-slate-400">
                                    Ring {idx + 1}
                                  </div>
                                  <div
                                    className={`text-[11px] font-semibold truncate ${
                                      eqRing ? 'text-amber-200' : 'text-slate-500'
                                    }`}
                                  >
                                    {eqRing ? ITEMS[eqRing]?.shortName || eqRing : 'Empty'}
                                  </div>
                                </div>
                              </button>
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[9px] text-slate-400 truncate">
                                  {ringSpec
                                    ? ringSpec.shortBonus
                                    : ringBagOptions.length > 0
                                      ? `${ringBagOptions.length} ready`
                                      : 'Craft ring'}
                                </span>
                                {eqRing ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onEquipGearSlot(ringSlot, null);
                                      if (isSelected) setPickingSlot(null);
                                    }}
                                    title="Return Ring to Backpack"
                                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[9px] font-semibold text-slate-200 shrink-0"
                                  >
                                    Bag
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setPickingSlot(isSelected ? null : ringSlot)}
                                    className="px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 text-[9px] font-semibold text-amber-200 shrink-0"
                                  >
                                    {isSelected ? '×' : '+'}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {activeRingPick && (
                        <div className="p-2 rounded-lg bg-[#0b1019] border border-amber-500/40 space-y-1">
                          <div className="flex items-center justify-between text-[10px] text-amber-300 font-semibold">
                            <span>
                              Select {activeRingPick === 'ring1' ? 'Ring 1' : 'Ring 2'} from Bag
                            </span>
                            <button
                              type="button"
                              onClick={() => setPickingSlot(null)}
                              className="text-slate-400 hover:text-white"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                          {ringBagOptions.length === 0 ? (
                            <div className="text-[10px] text-slate-400 py-1">
                              Craft an Iron Skin Ring, Haste Ring, Valor Ring, or Angel Ring in the Crafting Table.
                            </div>
                          ) : (
                            ringBagOptions.map((itemId) => {
                              const spec = getEquipmentItemSpec(itemId);
                              return (
                                <button
                                  key={itemId}
                                  type="button"
                                  onClick={() => {
                                    onEquipGearSlot(activeRingPick, itemId);
                                    setPickingSlot(null);
                                  }}
                                  className="w-full p-1.5 rounded bg-[#131c2b] hover:bg-amber-500/20 border border-slate-800 hover:border-amber-400/60 flex items-center justify-between gap-2 text-left"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <FtbGearArtwork
                                      visual={{ category: 'item', itemId }}
                                      size={18}
                                    />
                                    <div className="min-w-0">
                                      <div className="text-[11px] font-semibold text-slate-100 truncate">
                                        {ITEMS[itemId]?.shortName}
                                      </div>
                                      <div className="text-[9px] text-amber-300 truncate">
                                        {spec?.shortBonus}
                                      </div>
                                    </div>
                                  </div>
                                  <span className="text-[10px] font-semibold text-amber-300 shrink-0">
                                    Equip
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* MINING TOOL READOUT */}
                <div className="p-2 rounded-lg bg-[#131c2b] border border-slate-800 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-md bg-[#0b1019] border border-slate-800 flex items-center justify-center shrink-0">
                    <FtbGearArtwork
                      visual={{ category: 'pickaxe', tier: character.pickaxeTier }}
                      size={22}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-400">Mining Tool</div>
                    <div className="font-semibold text-amber-300 truncate">
                      {character.customToolName || pickMeta.name}
                    </div>
                    <div className="text-[10px] text-slate-400 tabular-nums">
                      Power {pickMeta.harvestPower + equippedSlotBonus.bonusHarvestPower} · {pickMeta.speedMultiplier.toFixed(1)}×
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Active Minecraft Enchants */}
            {Object.keys(activeEnchants).length > 0 && (
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-400 mb-1.5">
                  Active Enchantments
                </div>
                <div className="space-y-1">
                  {Object.entries(activeEnchants).map(([id, lvl]) => {
                    const spec = MINECRAFT_ENCHANTS.find((e) => e.id === id);
                    if (!spec || !lvl) return null;
                    return (
                      <div
                        key={id}
                        className="flex items-center justify-between text-[11px] px-2 py-1 rounded bg-sky-950/50 border border-sky-800/40"
                      >
                        <span className="text-sky-200">{spec.name}</span>
                        <span className="font-mono text-sky-300 tabular-nums">Lv.{lvl}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Back Slot: Flux Jetpack & Hang Glider */}
            <div className="pt-2 border-t border-slate-800">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Back Mobility Slot
              </div>
              <div className="space-y-2">
                <div className="p-2.5 rounded-lg bg-[#131c2b] border border-slate-800">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-sky-300 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5" /> Flux Jetpack
                    </span>
                    <button
                      type="button"
                      disabled={!hasJetpackItem}
                      onClick={() =>
                        onEquipBack(backEquip === 'flux_jetpack' ? 'none' : 'flux_jetpack')
                      }
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold whitespace-nowrap ${
                        backEquip === 'flux_jetpack'
                          ? 'bg-sky-500 text-slate-950'
                          : hasJetpackItem
                            ? 'bg-slate-700 text-slate-100 hover:bg-slate-600'
                            : 'bg-slate-800/60 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {backEquip === 'flux_jetpack'
                        ? 'Equipped'
                        : hasJetpackItem
                          ? 'Equip'
                          : 'Craft'}
                    </button>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded overflow-hidden my-1.5">
                    <div
                      className="h-full bg-sky-400 transition-all"
                      style={{ width: `${Math.min(100, (jetpackFe / Math.max(1, maxJetpackFe)) * 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                    <span>
                      {Math.round(jetpackFe)} / {maxJetpackFe} FE
                    </span>
                    {hasJetpackItem && jetpackFe < maxJetpackFe && (
                      <button
                        type="button"
                        onClick={onRechargeJetpack}
                        disabled={gridStoredFe < 50 && (character.inventory.coal || 0) <= 0}
                        className="text-sky-300 hover:text-sky-200 underline disabled:text-slate-600 disabled:no-underline whitespace-nowrap"
                      >
                        {gridStoredFe >= 50
                          ? `Charge (${Math.round(gridStoredFe)} FE)`
                          : (character.inventory.coal || 0) > 0
                            ? `Charge (1 Coal)`
                            : `Need 50 FE / Coal`}
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-[#131c2b] border border-slate-800 flex items-center justify-between">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                      <Wind className="w-3.5 h-3.5" /> Hang Glider
                    </div>
                    <div className="text-[10px] text-slate-400">Hold Space mid-air</div>
                  </div>
                  <button
                    type="button"
                    disabled={!hasGliderItem}
                    onClick={() =>
                      onEquipBack(backEquip === 'hang_glider' ? 'none' : 'hang_glider')
                    }
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold whitespace-nowrap ${
                      backEquip === 'hang_glider'
                        ? 'bg-amber-400 text-slate-950'
                        : hasGliderItem
                          ? 'bg-slate-700 text-slate-100 hover:bg-slate-600'
                          : 'bg-slate-800/60 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {backEquip === 'hang_glider'
                      ? 'Equipped'
                      : hasGliderItem
                        ? 'Equip'
                        : 'Craft'}
                  </button>
                </div>

                <div className="p-2.5 rounded-lg bg-[#131c2b] border border-slate-800 flex items-center justify-between">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                      <Backpack className="w-3.5 h-3.5" /> Dank Backpack
                    </div>
                    <div className="text-[10px] text-slate-400 tabular-nums">
                      {character.dankUnlocked
                        ? `${dankEntries.reduce((s, e) => s + e.qty, 0)} bulk items`
                        : 'Bulk overflow bag'}
                    </div>
                  </div>
                  {character.dankUnlocked ? (
                    <button
                      type="button"
                      onClick={() => onUnlockOrToggleDank('toggle_autopickup')}
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold whitespace-nowrap ${
                        character.dankAutoPickup
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-700 text-slate-200'
                      }`}
                    >
                      {character.dankAutoPickup ? 'Auto: ON' : 'Auto: OFF'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!hasDankItem}
                      onClick={() => onUnlockOrToggleDank('unlock')}
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold whitespace-nowrap ${
                        hasDankItem
                          ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                          : 'bg-slate-800/60 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {hasDankItem ? 'Bind' : 'Craft'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* CENTER COLUMN: Active Workbench Tab + Full-Height Backpack + Pinned Hotbar */}
          <div
            className={`p-2.5 sm:p-3.5 flex-col gap-2.5 sm:gap-3 flex-1 min-h-0 overflow-hidden ${
              mobileSection === 'backpack' ||
              mobileSection === 'crafting' ||
              mobileSection === 'armor' ||
              mobileSection === 'weapons' ||
              mobileSection === 'machines' ||
              mobileSection === 'enchant' ||
              mobileSection === 'dank'
                ? 'flex'
                : 'hidden lg:flex'
            }`}
          >
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y flex flex-col gap-3 pr-0.5">
            {activeTab === 'crafting' && (
              <div
                className={`p-2.5 sm:p-3 rounded-xl bg-[#121a28] border border-slate-800 shrink-0 ${
                  mobileSection === 'crafting' ? 'block' : 'hidden lg:block'
                }`}
              >
                <div className="flex items-center justify-between mb-2.5">
                  <div className="text-xs font-semibold text-slate-200">
                    {is3x3Table ? '3×3 Shaped & Shapeless Grid' : '2×2 Personal Crafting Grid'}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    {heldItem && (
                      <span className="text-[11px] text-amber-300">
                        Brush: {ITEMS[heldItem]?.shortName}
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={allInventoryItems.length === 0}
                      onClick={() => openInventoryRecipeLookup(heldItem)}
                      title={
                        heldItem
                          ? `View crafting & processing recipes for ${ITEMS[heldItem]?.name || heldItem}`
                          : 'View crafting & processing recipes for any item in your inventory'
                      }
                      className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-40 border border-amber-500/60 text-[11px] font-semibold text-amber-200 flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <BookOpen className="w-3 h-3 shrink-0" />
                      <span>
                        {heldItem
                          ? `Recipe: ${ITEMS[heldItem]?.shortName}`
                          : 'Inventory Recipes'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setGrid(EMPTY_GRID)}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 flex items-center gap-1 whitespace-nowrap cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Clear
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-5">
                  {/* 3x3 Interactive Grid */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {grid.map((cell, idx) => {
                      const row = Math.floor(idx / 3);
                      const col = idx % 3;
                      const locked = !is3x3Table && (row >= 2 || col >= 2);
                      const meta = cell ? ITEMS[cell] : null;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={locked}
                          onClick={() => handleGridCellClick(idx, false)}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            handleGridCellClick(idx, true);
                          }}
                          title={
                            locked
                              ? 'Place a Crafting Table to unlock 3×3 slots'
                              : meta
                                ? `${meta.name} (Right-click to clear)`
                                : 'Click with an item selected below'
                          }
                          className={`w-14 h-14 rounded-lg border flex flex-col items-center justify-center p-1 transition-colors ${
                            locked
                              ? 'bg-slate-900/60 border-slate-800/60 opacity-40 cursor-not-allowed'
                              : meta
                                ? 'bg-[#1a2436] border-amber-500/50 hover:border-amber-400'
                                : 'bg-[#0b1019] border-slate-700/80 hover:border-slate-500'
                          }`}
                        >
                          {meta ? (
                            <>
                              <span
                                className="w-5 h-5 rounded-sm border border-black/40 mb-0.5 shrink-0"
                                style={{ backgroundColor: meta.color }}
                              />
                              <span className="text-[9px] leading-tight text-slate-200 truncate w-full text-center">
                                {meta.shortName}
                              </span>
                            </>
                          ) : (
                            <span className="text-[10px] text-slate-600">{locked ? '×' : ''}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <ArrowRight className="w-5 h-5 text-slate-500 shrink-0" />

                  {/* Output Preview & Craft Controls */}
                  <div className="flex-1 min-w-[200px] p-3 rounded-lg bg-[#0b1019] border border-slate-800">
                    {matchedRecipe ? (
                      <div className="space-y-2.5">
                        <div className="flex items-start gap-2.5">
                          <span
                            className="w-8 h-8 rounded border border-white/20 shrink-0 mt-0.5"
                            style={{ backgroundColor: ITEMS[matchedRecipe.outputId]?.color || '#f59e0b' }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-amber-300 truncate">
                              {matchedRecipe.outputQty}× {ITEMS[matchedRecipe.outputId]?.name || matchedRecipe.name}
                            </div>
                            <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                              {matchedRecipe.summary}
                            </p>
                            <div className="text-[10px] font-mono text-emerald-300 mt-1 tabular-nums">
                              {isCreative
                                ? 'Creative Mode: Unlimited instant crafting'
                                : `Can craft up to ${maxCraftableTimes}× (Backpack + Omni-Vault)`}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {getPatternIngredientList(matchedRecipe.pattern).map((ing) => (
                            <RecipeIngredientBadge
                              key={ing.itemId}
                              itemId={ing.itemId}
                              requiredQty={ing.qty}
                              ownedQty={getOwnedCount(ing.itemId)}
                              compact
                            />
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={maxCraftableTimes < 1}
                            onClick={() => onCraftFromGrid(matchedRecipe, 1)}
                            className="flex-1 py-1.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs whitespace-nowrap cursor-pointer"
                          >
                            Craft {matchedRecipe.outputQty}×
                          </button>
                          <button
                            type="button"
                            disabled={maxCraftableTimes < 2}
                            onClick={() => onCraftFromGrid(matchedRecipe, Math.min(16, maxCraftableTimes))}
                            className="py-1.5 px-3 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-500 text-slate-100 font-semibold text-xs whitespace-nowrap tabular-nums cursor-pointer"
                          >
                            Craft ×{Math.min(16, maxCraftableTimes)}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-300 leading-relaxed space-y-1.5">
                        <div className="font-semibold text-amber-300">How to Craft:</div>
                        <div>
                          1. Search any crafting recipe below or in the <strong>JEI Recipes</strong> panel and press{' '}
                          <span className="px-1.5 py-0.5 rounded bg-emerald-600/30 border border-emerald-500/50 text-emerald-200 font-semibold">
                            Autofill Grid
                          </span>{' '}
                          to load the exact pattern automatically.
                        </div>
                        <div className="text-[11px] text-slate-400">
                          2. Or click an item in your Backpack below to select it as a brush, then click slots in the grid.
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Inline Crafting Recipe Search Bar & Quick Browser inside Crafting Station */}
                <div className="mt-3 pt-2.5 border-t border-slate-800/90 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-3.5 h-3.5 text-amber-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={jeiQuery}
                        onChange={(e) => setJeiQuery(e.target.value)}
                        placeholder="Search crafting recipes by name, item, or ingredient..."
                        aria-label="Search crafting recipes"
                        className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-[#0b1019] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                      />
                      {jeiQuery && (
                        <button
                          type="button"
                          onClick={() => setJeiQuery('')}
                          title="Clear recipe search"
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setJeiCraftableOnly((v) => !v)}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                        jeiCraftableOnly
                          ? 'bg-emerald-600/25 border-emerald-500 text-emerald-200'
                          : 'bg-[#0b1019] border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {jeiCraftableOnly ? '✓ Craftable Only' : 'All Recipes'} ({filteredJeiRecipes.length})
                    </button>
                  </div>

                  {(jeiQuery.trim().length > 0 || jeiCraftableOnly || mobileSection === 'crafting') && (
                    <div className="max-h-44 overflow-y-auto overscroll-contain pr-1 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {filteredJeiRecipes.slice(0, 24).map((recipe) => {
                        const outMeta = ITEMS[recipe.outputId];
                        const craftable = canAutofillRecipe(recipe);
                        const needs3x3 = Boolean(!recipe.fitsIn2x2 && !is3x3Table);
                        return (
                          <div
                            key={recipe.id}
                            onClick={() => setSelectedJeiRecipe(recipe)}
                            className={`p-2 rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                              selectedJeiRecipe?.id === recipe.id
                                ? 'bg-[#1a2436] border-amber-500/70'
                                : 'bg-[#0b1019] border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-5 h-5 rounded-sm border border-black/40 shrink-0"
                                style={{ backgroundColor: outMeta?.color || '#64748b' }}
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-100 truncate">
                                  {recipe.outputQty}× {outMeta?.name || recipe.name}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate font-mono">
                                  {getPatternIngredientList(recipe.pattern)
                                    .map((ing) => `${ing.qty}× ${ITEMS[ing.itemId]?.shortName || ing.itemId}`)
                                    .join(' + ')}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={needs3x3}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  autofillJeiRecipe(recipe);
                                }}
                                title={needs3x3 ? 'Requires 3×3 Crafting Table' : 'Autofill into Crafting Grid'}
                                className={`px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                                  needs3x3
                                    ? 'bg-slate-800/60 text-slate-500 cursor-not-allowed'
                                    : craftable
                                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                      : 'bg-slate-800 hover:bg-slate-700 text-amber-300'
                                }`}
                              >
                                {needs3x3 ? '3×3' : craftable ? 'Fill' : 'Load'}
                              </button>
                              {craftable && !needs3x3 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onCraftFromGrid(recipe, 1);
                                  }}
                                  className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-bold cursor-pointer"
                                >
                                  Craft
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      {filteredJeiRecipes.length === 0 && (
                        <div className="col-span-full py-3 text-center text-xs text-slate-400">
                          No crafting recipes match "{jeiQuery}".
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* DEDICATED ARMOR, WEAPONS & MACHINES TABS (Separate Tabs in Crafting Workbench while keeping the organized UI) */}
            {(activeTab === 'armor' || activeTab === 'weapons' || activeTab === 'machines') &&
              (() => {
                const tabCategory = activeTab;
                const q = catalogSearch
                  .trim()
                  .toLowerCase()
                  .replace(/molecule/g, 'molecular')
                  .replace(/virtex|vertex/g, 'virex');
                const categoryRecipes = CRAFTING_TABLE_RECIPES.filter((r) => {
                  const catMatch =
                    tabCategory === 'machines'
                      ? r.category === 'machines' || r.category === 'logistics'
                      : r.category === tabCategory;
                  if (!catMatch) return false;
                  if (!q) return true;
                  const outMeta = ITEMS[r.outputId];
                  const outIdSpaced = r.outputId.toLowerCase().replace(/_/g, ' ');
                  return (
                    r.name.toLowerCase().includes(q) ||
                    r.summary.toLowerCase().includes(q) ||
                    r.outputId.toLowerCase().includes(q) ||
                    outIdSpaced.includes(q) ||
                    Boolean(outMeta && outMeta.name.toLowerCase().includes(q))
                  );
                });

                const tabTone =
                  tabCategory === 'armor'
                    ? {
                        title: 'Armor & Shield Crafting Station',
                        subtitle:
                          'Craft Leather, Iron, Gold, Diamond, Netherite, Shield & Flagship FTB Armor Sets',
                        badgeClass: 'text-sky-300',
                        borderClass: 'border-sky-500/45',
                        btnClass: 'bg-sky-600 hover:bg-sky-500 text-white',
                      }
                    : tabCategory === 'weapons'
                      ? {
                          title: 'Weapons & Blades Crafting Station',
                          subtitle:
                            'Craft Swords, Battleaxes, Bows, Tinkers Blades & FE-Powered FTB Weapons',
                          badgeClass: 'text-rose-300',
                          borderClass: 'border-rose-500/45',
                          btnClass: 'bg-rose-600 hover:bg-rose-500 text-white',
                        }
                      : {
                          title: 'Machines & Automation Crafting Station',
                          subtitle:
                            'Craft Foundry Processors, Power Generators, Conduits & Multi-Step Frames',
                          badgeClass: 'text-cyan-300',
                          borderClass: 'border-cyan-500/45',
                          btnClass: 'bg-cyan-600 hover:bg-cyan-500 text-slate-950',
                        };

                return (
                  <div
                    className={`p-3 rounded-xl bg-[#121a28] border border-slate-800 space-y-2.5 shrink-0 ${
                      mobileSection === tabCategory ? 'block' : 'hidden lg:block'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className={`text-xs font-bold ${tabTone.badgeClass} flex items-center gap-1.5`}>
                          {tabCategory === 'armor' ? (
                            <Shield className="w-4 h-4" />
                          ) : tabCategory === 'weapons' ? (
                            <Sword className="w-4 h-4" />
                          ) : (
                            <Cpu className="w-4 h-4" />
                          )}
                          <span>
                            {tabTone.title} ({categoryRecipes.length})
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400">{tabTone.subtitle}</div>
                      </div>
                      <div className="relative w-44 sm:w-52">
                        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={catalogSearch}
                          onChange={(e) => setCatalogSearch(e.target.value)}
                          placeholder={`Filter ${tabCategory}...`}
                          className="w-full pl-7 pr-6 py-1 rounded-md bg-[#0b1019] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                        />
                        {catalogSearch && (
                          <button
                            type="button"
                            onClick={() => setCatalogSearch('')}
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto overscroll-contain pr-0.5">
                      {categoryRecipes.map((recipe) => {
                        const outMeta = ITEMS[recipe.outputId];
                        const ingredients = getPatternIngredientList(recipe.pattern);
                        const hasAllIngredients =
                          isCreative ||
                          ingredients.every((ing) => getOwnedCount(ing.itemId) >= ing.qty);
                        const canLoadInGrid = is3x3Table || Boolean(recipe.fitsIn2x2);
                        const equipSpec = getEquipmentItemSpec(recipe.outputId);
                        const durStatus = getGearDurabilityStatus(character, recipe.outputId);
                        const ownedCount = getOwnedCount(recipe.outputId);

                        return (
                          <div
                            key={recipe.id}
                            onMouseEnter={(e) =>
                              setHoveredItem({
                                id: recipe.outputId,
                                rect: { x: e.clientX, y: e.clientY },
                              })
                            }
                            onMouseMove={(e) =>
                              setHoveredItem({
                                id: recipe.outputId,
                                rect: { x: e.clientX, y: e.clientY },
                              })
                            }
                            onMouseLeave={() => setHoveredItem(null)}
                            className={`p-2.5 rounded-lg bg-[#0b1019] border flex flex-col justify-between gap-2 transition-colors ${
                              hasAllIngredients
                                ? `${tabTone.borderClass} bg-[#0e1726]`
                                : 'border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <div className="w-8 h-8 rounded bg-[#131c2b] border border-slate-700 flex items-center justify-center shrink-0">
                                    {isFtbGearOrToolItem(recipe.outputId) ? (
                                      <FtbGearArtwork
                                        visual={{ category: 'item', itemId: recipe.outputId }}
                                        size={22}
                                      />
                                    ) : (
                                      <span
                                        className="w-4 h-4 rounded-sm border border-black/40"
                                        style={{
                                          backgroundColor: outMeta?.color || '#38bdf8',
                                        }}
                                      />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-slate-100 truncate">
                                      {recipe.outputQty}× {outMeta?.name || recipe.name}
                                    </div>
                                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                                      {equipSpec ? (
                                        <span className={tabTone.badgeClass}>
                                          {equipSpec.shortBonus}
                                        </span>
                                      ) : (
                                        <span className="truncate">{outMeta?.modSuite}</span>
                                      )}
                                      {durStatus.poweredByFe ? (
                                        <span className="text-amber-300 font-semibold">
                                          · ⚡ FE Unbreakable
                                        </span>
                                      ) : durStatus.hasDurability ? (
                                        <span className="font-mono text-slate-400">
                                          · {durStatus.max} DUR
                                        </span>
                                      ) : null}
                                    </div>
                                  </div>
                                </div>
                                {ownedCount > 0 && (
                                  <span className="font-mono text-[10px] text-emerald-300 shrink-0 tabular-nums">
                                    Have {ownedCount}
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap gap-1">
                                {ingredients.map((ing) => (
                                  <RecipeIngredientBadge
                                    key={ing.itemId}
                                    itemId={ing.itemId}
                                    requiredQty={ing.qty}
                                    ownedQty={getOwnedCount(ing.itemId)}
                                    useFullName={false}
                                    compact
                                  />
                                ))}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 pt-1 border-t border-slate-800/80">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedJeiRecipe(recipe);
                                  if (canLoadInGrid) {
                                    autofillJeiRecipe(recipe);
                                  }
                                }}
                                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold text-slate-200 whitespace-nowrap cursor-pointer"
                              >
                                {canLoadInGrid ? 'Load in Grid' : 'Inspect Blueprint'}
                              </button>
                              <button
                                type="button"
                                disabled={!hasAllIngredients}
                                onClick={() => onCraftFromGrid(recipe, 1)}
                                className={`flex-1 py-1 px-2 rounded text-[10px] font-bold whitespace-nowrap cursor-pointer disabled:bg-slate-800/70 disabled:text-slate-500 ${tabTone.btnClass}`}
                              >
                                {hasAllIngredients
                                  ? `Craft ${recipe.outputQty}×`
                                  : 'Missing Items'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

            {activeTab === 'enchant' && (
              <div
                className={`p-3 rounded-xl bg-[#121a28] border border-slate-800 space-y-3 shrink-0 ${
                  mobileSection === 'enchant' ? 'block' : 'hidden lg:block'
                }`}
              >
                {/* Anvil Rename */}
                <div className="flex flex-wrap items-center gap-2 pb-2.5 border-b border-slate-800">
                  <Anvil className="w-4 h-4 text-slate-300 shrink-0" />
                  <input
                    type="text"
                    value={toolNameDraft}
                    onChange={(e) => setToolNameDraft(e.target.value)}
                    maxLength={28}
                    placeholder="Custom tool name..."
                    className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg bg-[#0b1019] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => onRenameCustomTool(toolNameDraft)}
                    className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold text-slate-100 whitespace-nowrap"
                  >
                    Rename Tool
                  </button>
                </div>

                {/* Minecraft Repair Anvil (Armor & Weapons) */}
                {(() => {
                  const seen = new Set<ResourceItemId>();
                  const gearList: {
                    itemId: ResourceItemId;
                    slotLabel: string;
                    isEquipped: boolean;
                  }[] = [];

                  const pushEntry = (
                    itemId: ResourceItemId | null | undefined,
                    slotLabel: string,
                    isEquipped: boolean
                  ) => {
                    if (!itemId || seen.has(itemId)) return;
                    const spec = getEquipmentItemSpec(itemId);
                    if (!spec) return;
                    if (
                      spec.category !== 'helmet' &&
                      spec.category !== 'chestplate' &&
                      spec.category !== 'leggings' &&
                      spec.category !== 'boots' &&
                      spec.category !== 'weapon' &&
                      spec.category !== 'offhand'
                    ) {
                      return;
                    }
                    seen.add(itemId);
                    gearList.push({ itemId, slotLabel, isEquipped });
                  };

                  pushEntry(equippedSlots.helmet, 'Equipped Helmet', true);
                  pushEntry(equippedSlots.chestplate, 'Equipped Chestplate', true);
                  pushEntry(equippedSlots.leggings, 'Equipped Leggings', true);
                  pushEntry(equippedSlots.boots, 'Equipped Boots', true);
                  pushEntry(equippedSlots.weapon, 'Equipped Weapon', true);
                  pushEntry(equippedSlots.offhand, 'Equipped Offhand', true);

                  for (const id of Object.keys(character.inventory) as ResourceItemId[]) {
                    if ((character.inventory[id] || 0) > 0) {
                      pushEntry(id, 'In Backpack', false);
                    }
                  }

                  return (
                    <div className="space-y-2 pb-3 border-b border-slate-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                          <Anvil className="w-4 h-4" />
                          <span>Minecraft Repair Anvil — Armor, Shield &amp; Weapons</span>
                        </div>
                        <span className="text-[10px] text-slate-400">
                          ⚡ FE-Powered FTB Gear has no durability &amp; never breaks
                        </span>
                      </div>

                      {gearList.length === 0 ? (
                        <div className="p-2.5 rounded-lg bg-[#0b1019] border border-slate-800 text-xs text-slate-400">
                          Equip or craft Armor and Weapons to repair their durability with ingots, diamonds, or spare gear on the Anvil.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {gearList.map(({ itemId, slotLabel, isEquipped }) => {
                            const dur = getGearDurabilityStatus(character, itemId);
                            const matId = dur.repairMaterial;
                            const haveMat = matId ? character.inventory[matId] || 0 : 0;
                            const isDamaged = dur.hasDurability && dur.current < dur.max;
                            const missing = dur.max - dur.current;
                            const restorePerMat = Math.max(1, Math.ceil(dur.max * 0.5));
                            const fullMatsNeeded = Math.max(1, Math.ceil(missing / restorePerMat));
                            const spareCopies =
                              (character.inventory[itemId] || 0) - (isEquipped ? 0 : 1);
                            const canRepairUnit =
                              isDamaged && (isCreative || !matId || haveMat >= 1);
                            const canCombine = isDamaged && (isCreative || spareCopies >= 1);

                            return (
                              <div
                                key={itemId}
                                className="p-2.5 rounded-lg bg-[#0b1019] border border-slate-800 flex flex-col justify-between gap-2"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <div className="w-8 h-8 rounded bg-[#131c2b] border border-slate-700 flex items-center justify-center shrink-0">
                                      <FtbGearArtwork
                                        visual={{ category: 'item', itemId }}
                                        size={22}
                                      />
                                    </div>
                                    <div className="min-w-0">
                                      <div className="text-xs font-bold text-slate-100 truncate">
                                        {ITEMS[itemId]?.name || itemId}
                                      </div>
                                      <div className="text-[10px] text-slate-400 truncate">
                                        {slotLabel}
                                      </div>
                                    </div>
                                  </div>
                                  {dur.poweredByFe ? (
                                    <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-[10px] font-semibold text-amber-300 shrink-0">
                                      ⚡ Unbreakable
                                    </span>
                                  ) : (
                                    <span
                                      className="font-mono text-[11px] font-bold tabular-nums shrink-0"
                                      style={{ color: dur.barColorHex }}
                                    >
                                      {dur.current}/{dur.max}
                                    </span>
                                  )}
                                </div>

                                {dur.poweredByFe ? (
                                  <div className="text-[10px] text-emerald-300/90 bg-emerald-950/30 border border-emerald-500/30 rounded px-2 py-1">
                                    Powered by FE Grid — never loses durability or destroys on damage.
                                  </div>
                                ) : (
                                  <>
                                    <div className="w-full h-2 rounded-full bg-[#070b12] border border-slate-800 overflow-hidden">
                                      <div
                                        className="h-full transition-all duration-200"
                                        style={{
                                          width: `${dur.percent}%`,
                                          backgroundColor: dur.barColorHex,
                                        }}
                                      />
                                    </div>
                                    {matId && (
                                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                                        <span>
                                          Repair Material:{' '}
                                          <strong className="text-slate-200">
                                            {ITEMS[matId]?.shortName || matId}
                                          </strong>
                                        </span>
                                        <span
                                          className={
                                            haveMat > 0 ? 'text-emerald-300 font-mono' : 'text-rose-400 font-mono'
                                          }
                                        >
                                          Bag: {haveMat}
                                        </span>
                                      </div>
                                    )}
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <button
                                        type="button"
                                        disabled={!canRepairUnit || !onAnvilRepairGear}
                                        onClick={() => onAnvilRepairGear?.(itemId, 'unit')}
                                        className="flex-1 py-1 px-2 rounded bg-amber-600 hover:bg-amber-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[10px] font-semibold whitespace-nowrap"
                                      >
                                        {!isDamaged
                                          ? '100% Intact'
                                          : `+50% (1× ${matId ? ITEMS[matId]?.shortName : 'Mat'})`}
                                      </button>
                                      {isDamaged && fullMatsNeeded > 1 && (
                                        <button
                                          type="button"
                                          disabled={!canRepairUnit || !onAnvilRepairGear}
                                          onClick={() => onAnvilRepairGear?.(itemId, 'full')}
                                          className="py-1 px-2 rounded bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[10px] font-semibold whitespace-nowrap"
                                        >
                                          Full ({Math.min(fullMatsNeeded, Math.max(1, haveMat))}×)
                                        </button>
                                      )}
                                      {canCombine && (
                                        <button
                                          type="button"
                                          onClick={() => onAnvilRepairGear?.(itemId, 'combine')}
                                          className="py-1 px-2 rounded bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-semibold whitespace-nowrap"
                                          title="Combine with duplicate item in backpack for 100% durability"
                                        >
                                          Combine Spare
                                        </button>
                                      )}
                                    </div>
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Arcane Enchanting Table */}
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-sky-300 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" /> Enchanting Station
                  </span>
                  <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                    Level {character.level} · Lapis: {lapisCount}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {MINECRAFT_ENCHANTS.map((ench) => {
                    const currLvl = activeEnchants[ench.id] || 0;
                    const maxed = currLvl >= ench.maxLevel;
                    const xpCost = ench.baseLevelCost * (currLvl + 1);
                    const lapisCost = ench.lapisCost * (currLvl + 1);
                    const canAfford = !maxed && character.level >= xpCost && lapisCount >= lapisCost;
                    return (
                      <div
                        key={ench.id}
                        className="p-2.5 rounded-lg bg-[#0b1019] border border-slate-800 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-100">{ench.name}</span>
                            <span className="font-mono text-[11px] text-sky-300 tabular-nums">
                              {currLvl}/{ench.maxLevel}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">{ench.description}</p>
                        </div>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onApplyMinecraftEnchant(ench.id)}
                          className="w-full py-1 px-2 rounded bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[11px] font-semibold whitespace-nowrap tabular-nums"
                        >
                          {maxed
                            ? 'Max Tier'
                            : `Imbue Lv.${currLvl + 1} (Req Lv.${xpCost} · ${lapisCost} Lapis)`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'dank' && (
              <div
                className={`p-3 rounded-xl bg-[#121a28] border border-slate-800 space-y-2.5 shrink-0 ${
                  mobileSection === 'dank' ? 'block' : 'hidden lg:block'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-emerald-300">Dank Bulk Overflow Storage</div>
                    <div className="text-[11px] text-slate-400">
                      Stores thousands of cobble, dirt, gravel, ores, and mob drops cleanly.
                    </div>
                  </div>
                  {character.dankUnlocked && (
                    <button
                      type="button"
                      onClick={onDepositAllToDank}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white whitespace-nowrap"
                    >
                      Deposit Bulk
                    </button>
                  )}
                </div>

                {!character.dankUnlocked ? (
                  <div className="p-4 rounded-lg bg-[#0b1019] border border-slate-800 text-xs text-slate-400 text-center">
                    Craft a <span className="text-emerald-300 font-semibold">Dank Bulk Backpack</span> in the 3×3 Crafting Grid, then click{' '}
                    <span className="text-slate-200 font-semibold">Bind</span> on the left panel to activate bulk storage & auto-pickup.
                  </div>
                ) : dankEntries.length === 0 ? (
                  <div className="p-4 rounded-lg bg-[#0b1019] border border-slate-800 text-xs text-slate-400 text-center">
                    Dank storage is empty. Click Deposit Bulk or enable Auto-Pickup!
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-48 overflow-y-auto">
                    {dankEntries.map(({ id, qty, meta }) => (
                      <div
                        key={id}
                        className="p-2 rounded-lg bg-[#0b1019] border border-slate-800 flex items-center justify-between gap-1.5"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="w-4 h-4 rounded-sm shrink-0"
                            style={{ backgroundColor: meta.color }}
                          />
                          <div className="min-w-0">
                            <div className="text-[11px] font-medium text-slate-200 truncate">
                              {meta.shortName}
                            </div>
                            <div className="text-[10px] font-mono text-emerald-300 tabular-nums">
                              {qty}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onTransferDank(id, 'to_bag', Math.min(64, qty))}
                          className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 whitespace-nowrap"
                        >
                          Take
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Backpack Grid (Uncapped & Fully Scrollable so EVERY Stack is Visible on Mobile & Desktop) */}
            <div
              className={`flex-col ${
                mobileSection === 'backpack' || mobileSection === 'crafting'
                  ? 'flex'
                  : 'hidden lg:flex'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    Backpack ({inventoryEntries.length}
                    {bagFilter.trim() ? ` / ${totalBackpackStacks}` : ''} stacks)
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-1 sm:flex-none justify-end min-w-[140px]">
                  <div className="relative flex-1 sm:w-48 max-w-[220px]">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={bagFilter}
                      onChange={(e) => setBagFilter(e.target.value)}
                      placeholder="Filter bag..."
                      className="w-full pl-7 pr-6 py-1.5 rounded-md bg-[#0b1019] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                    />
                    {bagFilter && (
                      <button
                        type="button"
                        onClick={() => setBagFilter('')}
                        aria-label="Clear backpack filter"
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  {mobileSection === 'crafting' && (
                    <button
                      type="button"
                      onClick={() => setMobileSection('jei')}
                      className="lg:hidden px-2 py-1.5 rounded-md bg-sky-600/25 border border-sky-500/50 text-[11px] font-semibold text-sky-200 whitespace-nowrap"
                    >
                      JEI Recipes
                    </button>
                  )}
                </div>
              </div>

              {inventoryEntries.length === 0 ? (
                <div className="p-4 rounded-lg bg-[#0b1019] border border-slate-800 text-xs text-slate-400 text-center">
                  {bagFilter.trim()
                    ? `No backpack items match "${bagFilter}".`
                    : 'Your backpack is empty — mine blocks or gather resources to fill it.'}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-1.5">
                  {inventoryEntries.map(({ id, qty, meta }) => {
                    const isSelected = heldItem === id;
                    const isEdible = Boolean(EDIBLE_FOOD_STATS[id]);
                    const equipCat = getItemEquipCategory(id);
                    const hasGearSprite = isFtbGearOrToolItem(id);
                    return (
                      <div
                        key={id}
                        onClick={() => setHeldItem(isSelected ? null : id)}
                        onMouseEnter={(e) =>
                          setHoveredItem({ id, rect: { x: e.clientX, y: e.clientY } })
                        }
                        onMouseMove={(e) =>
                          setHoveredItem({ id, rect: { x: e.clientX, y: e.clientY } })
                        }
                        onMouseLeave={() => setHoveredItem(null)}
                        className={`p-2 rounded-lg border cursor-pointer transition-colors flex flex-col justify-between min-h-[60px] ${
                          isSelected
                            ? 'bg-amber-500/20 border-amber-400 ring-1 ring-amber-400/50'
                            : 'bg-[#121a28] border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          {hasGearSprite ? (
                            <FtbGearArtwork visual={{ category: 'item', itemId: id }} size={18} />
                          ) : (
                            <span
                              className="w-4 h-4 rounded-sm border border-black/40 shrink-0"
                              style={{ backgroundColor: meta.color }}
                            />
                          )}
                          <span className="font-mono text-[11px] font-bold text-amber-300 tabular-nums">
                            ×{qty}
                          </span>
                        </div>
                        <div
                          className="text-[11px] font-medium text-slate-100 leading-tight mt-1 line-clamp-2"
                          title={meta.name}
                        >
                          {meta.name}
                        </div>
                        <div className="mt-1.5 flex flex-col gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openInventoryRecipeLookup(id);
                            }}
                            title={`View recipe & uses for ${meta.name} (Shortcut: R)`}
                            className="w-full py-1 rounded bg-slate-800/90 hover:bg-amber-500/25 border border-slate-700 hover:border-amber-400/70 text-[10px] font-semibold text-amber-200 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                          >
                            <BookOpen className="w-3 h-3 shrink-0" /> Recipe
                          </button>
                          {equipCat && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onQuickEquipItem(id);
                              }}
                              className={`w-full py-1 rounded text-[10px] font-semibold flex items-center justify-center gap-1 whitespace-nowrap ${
                                equipCat === 'helmet' ||
                                equipCat === 'chestplate' ||
                                equipCat === 'leggings' ||
                                equipCat === 'boots'
                                  ? 'bg-sky-600/85 hover:bg-sky-500 text-white'
                                  : equipCat === 'weapon'
                                    ? 'bg-rose-600/85 hover:bg-rose-500 text-white'
                                    : equipCat === 'offhand'
                                      ? 'bg-emerald-600/85 hover:bg-emerald-500 text-white'
                                      : equipCat === 'ring'
                                        ? 'bg-amber-500/90 hover:bg-amber-400 text-slate-950'
                                        : 'bg-cyan-600/85 hover:bg-cyan-500 text-white'
                              }`}
                            >
                              {equipCat === 'helmet' ||
                              equipCat === 'chestplate' ||
                              equipCat === 'leggings' ||
                              equipCat === 'boots' ||
                              equipCat === 'offhand' ? (
                                <Shield className="w-3 h-3" />
                              ) : equipCat === 'weapon' ? (
                                <Sword className="w-3 h-3" />
                              ) : equipCat === 'ring' ? (
                                <Sparkles className="w-3 h-3" />
                              ) : (
                                <Zap className="w-3 h-3" />
                              )}
                              Equip{' '}
                              {equipCat === 'helmet'
                                ? 'Helm'
                                : equipCat === 'chestplate'
                                  ? 'Chest'
                                  : equipCat === 'leggings'
                                    ? 'Legs'
                                    : equipCat === 'boots'
                                      ? 'Boots'
                                      : equipCat === 'weapon'
                                        ? 'Weapon'
                                        : equipCat === 'offhand'
                                          ? 'Offhand'
                                          : equipCat === 'ring'
                                            ? 'Ring'
                                            : 'Back'}
                            </button>
                          )}
                          {isEdible && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEatFood(id);
                              }}
                              className="w-full py-1 rounded bg-emerald-700/80 hover:bg-emerald-600 text-[10px] font-semibold text-white flex items-center justify-center gap-1"
                            >
                              <Utensils className="w-3 h-3" /> Eat
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            </div>

            {/* Pinned 9-Slot Hotbar Assignment Strip (Always reachable while scrolling Backpack!) */}
            <div className="shrink-0 pt-2 border-t border-slate-800 bg-[#0e141f]">
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] text-slate-400 mb-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="uppercase tracking-wider font-semibold text-slate-300 shrink-0">
                    Hotbar (1–9)
                  </span>
                  <span className="truncate text-amber-300/90 hidden sm:inline">
                    {heldItem
                      ? `Tap a slot to bind ${ITEMS[heldItem]?.shortName}`
                      : 'Tap item to bind · × or right-click to clear'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!character.hotbar.some((s) => s !== null)}
                  onClick={() => {
                    if (onClearHotbar) {
                      onClearHotbar();
                    } else {
                      for (let i = 0; i < 9; i++) {
                        onAssignHotbar(i, null);
                      }
                    }
                  }}
                  title="Clear all 9 hotbar slots (items stay in your backpack)"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-1 min-h-[34px] sm:min-h-[26px] rounded border border-red-500/40 bg-red-950/50 hover:bg-red-900/60 text-red-200 font-semibold text-[10px] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
                >
                  <Trash2 className="w-3 h-3 shrink-0" />
                  <span>Clear Hotbar</span>
                </button>
              </div>
              <div className="flex overflow-x-auto no-scrollbar touch-pan-x gap-1.5 pb-0.5 sm:grid sm:grid-cols-9 sm:gap-1">
                {character.hotbar.slice(0, 9).map((slotId, idx) => {
                  const meta = slotId ? ITEMS[slotId] : null;
                  const count = slotId ? character.inventory[slotId] || 0 : 0;
                  return (
                    <div
                      key={idx}
                      className="relative min-w-[56px] sm:min-w-0 shrink-0"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (heldItem) {
                            onAssignHotbar(idx, heldItem);
                          } else if (slotId) {
                            setHeldItem(slotId);
                          }
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          onAssignHotbar(idx, null);
                        }}
                        onMouseEnter={(e) => {
                          if (slotId) {
                            setHoveredItem({ id: slotId, rect: { x: e.clientX, y: e.clientY } });
                          }
                        }}
                        onMouseMove={(e) => {
                          if (slotId) {
                            setHoveredItem({ id: slotId, rect: { x: e.clientX, y: e.clientY } });
                          }
                        }}
                        onMouseLeave={() => setHoveredItem(null)}
                        className={`w-full h-12 rounded-lg bg-[#0b1019] border flex flex-col items-center justify-center p-1 relative ${
                          heldItem
                            ? 'border-amber-500/50 hover:border-amber-400'
                            : 'border-slate-700/80 hover:border-amber-400/70'
                        }`}
                      >
                        <span className="absolute top-0.5 left-1 text-[9px] font-mono text-slate-500">
                          {idx + 1}
                        </span>
                        {meta ? (
                          <>
                            <span
                              className="w-4 h-4 rounded-sm border border-black/40"
                              style={{ backgroundColor: meta.color }}
                            />
                            <span className="text-[9px] text-slate-200 truncate w-full text-center mt-0.5">
                              {meta.shortName}
                            </span>
                            <span className="absolute top-0.5 right-1 text-[9px] font-mono text-amber-300 tabular-nums">
                              {count}
                            </span>
                          </>
                        ) : (
                          <span className="text-[9px] text-slate-700">—</span>
                        )}
                      </button>
                      {slotId && (
                        <button
                          type="button"
                          aria-label={`Clear hotbar slot ${idx + 1}`}
                          title={`Clear slot ${idx + 1}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onAssignHotbar(idx, null);
                          }}
                          className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-slate-900 border border-red-400/60 hover:bg-red-700 text-red-200 flex items-center justify-center cursor-pointer shadow"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Live JEI Visual Recipe Guide & FTB Creative / OP Item Spawner */}
          <div
            className={`p-3 bg-[#0b1019] flex-col gap-2.5 flex-1 min-h-0 overflow-hidden ${
              mobileSection === 'jei' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-xs font-bold tracking-wide text-amber-300 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5" /> FTB JEI Browser
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setJeiViewMode('recipes')}
                  className={`px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer transition-colors ${
                    jeiViewMode === 'recipes'
                      ? 'bg-amber-500/20 border-amber-500/60 text-amber-200'
                      : 'bg-slate-800/90 border-slate-700 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Recipes ({filteredJeiRecipes.length})
                </button>
                <button
                  type="button"
                  onClick={() => setJeiViewMode('all_items')}
                  className={`px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer transition-colors ${
                    jeiViewMode === 'all_items'
                      ? 'bg-purple-500/25 border-purple-400/70 text-purple-200'
                      : 'bg-slate-800/90 border-slate-700 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  All Items ({Object.keys(ITEMS).length})
                </button>
                {jeiViewMode === 'recipes' && (
                  <button
                    type="button"
                    onClick={() => setJeiCraftableOnly((v) => !v)}
                    className={`px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer transition-colors ${
                      jeiCraftableOnly
                        ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                        : 'bg-slate-800/90 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {jeiCraftableOnly ? '✓ Ready' : 'All'}
                  </button>
                )}
              </div>
            </div>

            {/* FTB OP & Creative Mode Header Bar (World Owner, Owner-Granted OP, or Owner-Set Creative) */}
            <div className="p-2 rounded-lg border border-slate-800 bg-[#111826] space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-[10px] font-mono font-bold text-slate-300 flex items-center gap-1">
                  {isWorldOwner ? (
                    <span className="text-emerald-400">👑 World Owner · FTB OP &amp; Creative</span>
                  ) : isOpGranted ? (
                    <span className="text-sky-400">⚡ OP (Admin) · FTB OP &amp; Creative</span>
                  ) : isCreative ? (
                    <span className="text-amber-300">✨ Creative Mode (Set by Owner)</span>
                  ) : (
                    <span className="text-slate-400">🔒 OP &amp; Creative (Ask World Owner)</span>
                  )}
                </span>
                {hasOpAccess && (
                  <div className="flex items-center gap-1">
                    {onToggleOpMode && (
                      <button
                        type="button"
                        onClick={onToggleOpMode}
                        className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold cursor-pointer transition-colors ${
                          isOpMode || isCreative
                            ? 'bg-purple-600/30 border-purple-400 text-purple-200'
                            : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                        }`}
                        title="Toggle FTB JEI Cheat Mode (/op) to spawn +1 or +64 of any item"
                      >
                        JEI Cheat: {isOpMode || isCreative ? 'ON' : 'OFF'}
                      </button>
                    )}
                    {onToggleCreativeMode && (
                      <button
                        type="button"
                        onClick={onToggleCreativeMode}
                        className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold cursor-pointer transition-colors ${
                          isCreative
                            ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200'
                            : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                        }`}
                        title="Switch between FTB Creative Mode and Survival Mode (/gamemode)"
                      >
                        Mode: {isCreative ? 'CREATIVE' : 'SURVIVAL'}
                      </button>
                    )}
                  </div>
                )}
              </div>
              {hasOpAccess && canUseOpOrCreative && onOpQuickAction && (
                <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => onOpQuickAction('day')}
                    className="px-1.5 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-[10px] font-mono text-amber-200 cursor-pointer"
                  >
                    ☀️ Day
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpQuickAction('night')}
                    className="px-1.5 py-0.5 rounded bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/40 text-[10px] font-mono text-indigo-200 cursor-pointer"
                  >
                    🌙 Night
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpQuickAction('heal')}
                    className="px-1.5 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-[10px] font-mono text-emerald-200 cursor-pointer"
                  >
                    ❤️ Heal/Feed
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpQuickAction('repair_rf')}
                    className="px-1.5 py-0.5 rounded bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-[10px] font-mono text-cyan-200 cursor-pointer"
                  >
                    ⚡ Max RF &amp; Repair
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpQuickAction('clear_mobs')}
                    className="px-1.5 py-0.5 rounded bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-[10px] font-mono text-rose-200 cursor-pointer"
                  >
                    ⚔️ Kill Mobs
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpQuickAction('coins')}
                    className="px-1.5 py-0.5 rounded bg-yellow-500/15 hover:bg-yellow-500/25 border border-yellow-500/40 text-[10px] font-mono text-yellow-200 cursor-pointer"
                  >
                    💰 +10k Coins
                  </button>
                </div>
              )}
              {isWorldOwner && onSetWeather && (
                <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-slate-800/80">
                  <span className="text-[10px] font-mono text-slate-400 mr-0.5">Weather:</span>
                  {(
                    [
                      { id: 'clear', label: '☀️ Clear' },
                      { id: 'light_rain', label: '🌧️ Rain' },
                      { id: 'fog', label: '🌫️ Fog' },
                      { id: null, label: '🔄 Auto' },
                    ] as const
                  ).map((w) => {
                    const active = weatherOverride === w.id;
                    return (
                      <button
                        key={w.label}
                        type="button"
                        onClick={() => onSetWeather(w.id)}
                        className={`px-1.5 py-0.5 rounded border text-[10px] font-mono cursor-pointer transition-colors ${
                          active
                            ? 'bg-sky-500/30 border-sky-400 text-sky-100 font-bold'
                            : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {w.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={jeiQuery}
                onChange={(e) => setJeiQuery(e.target.value)}
                placeholder="Search crafting recipes, items, or ingredients..."
                aria-label="Search JEI crafting recipes"
                className="w-full pl-7 pr-7 py-1.5 rounded-lg bg-[#121a28] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
              />
              {jeiQuery && (
                <button
                  type="button"
                  onClick={() => setJeiQuery('')}
                  title="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1">
              {(
                [
                  ['all', 'All'],
                  ['armor', 'Armor'],
                  ['weapons', 'Weapons'],
                  ['vanilla', 'Basics'],
                  ['food', 'Food'],
                  ['ex_nihilo', 'Skyblock'],
                  ['logistics', 'Pipes'],
                  ['machines', 'Machines'],
                  ['gear', 'Rings & Gear'],
                ] as const
              ).map(([cat, label]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setJeiCategory(cat)}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap cursor-pointer ${
                    jeiCategory === cat
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Selected Recipe Visual 3x3 Blueprint & Ingredient Breakdown */}
            {selectedJeiRecipe && (
              <div className="p-2.5 rounded-xl bg-[#131c2b] border border-amber-500/40 space-y-2 shrink-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <RecipeOutputBadge
                      itemId={selectedJeiRecipe.outputId}
                      outputQty={selectedJeiRecipe.outputQty}
                      ownedQty={character.inventory[selectedJeiRecipe.outputId] || 0}
                      compact
                    />
                    <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                      {selectedJeiRecipe.summary}
                    </p>
                    {selectedJeiRecipe.outputId === 'alloy_smelter' && (
                      <div className="mt-1.5 px-2 py-1 rounded bg-sky-500/15 border border-sky-400/40 text-[10px] text-sky-200 font-medium">
                        Smelts &amp; charges <strong>Virex Crystal Ore → Charged Virex Crystal</strong> (1× Ore → 1× Charged Virex, or 1× Ore + 1× Redstone → 2× Charged Virex), plus Virex Logic Cores, Voltaic Brass &amp; Steel Plates.
                      </div>
                    )}
                  </div>
                </div>

                <RecipeRequirementPill
                  fitsIn2x2={selectedJeiRecipe.fitsIn2x2}
                  shaped={selectedJeiRecipe.shaped}
                  canCraftNow={canAutofillRecipe(selectedJeiRecipe)}
                  needs3x3Table={Boolean(!selectedJeiRecipe.fitsIn2x2 && !is3x3Table)}
                />

                {/* Visual 3x3 Pattern Grid + Step-by-Step Ingredients */}
                <div className="flex items-center gap-3 pt-1">
                  <MiniPatternGrid
                    recipe={selectedJeiRecipe}
                    getOwnedCount={getOwnedCount}
                    size="sm"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      Required Ingredients (Have / Need):
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {getPatternIngredientList(selectedJeiRecipe.pattern).map((ing) => (
                        <RecipeIngredientBadge
                          key={ing.itemId}
                          itemId={ing.itemId}
                          requiredQty={ing.qty}
                          ownedQty={getOwnedCount(ing.itemId)}
                          compact
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!is3x3Table && !selectedJeiRecipe.fitsIn2x2}
                    onClick={() => autofillJeiRecipe(selectedJeiRecipe)}
                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      !is3x3Table && !selectedJeiRecipe.fitsIn2x2
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        : canAutofillRecipe(selectedJeiRecipe)
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          : 'bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-200'
                    }`}
                  >
                    {!is3x3Table && !selectedJeiRecipe.fitsIn2x2 ? (
                      'Needs 3×3 Crafting Table'
                    ) : canAutofillRecipe(selectedJeiRecipe) ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Autofill Grid
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" /> Load Pattern
                      </>
                    )}
                  </button>
                  {canAutofillRecipe(selectedJeiRecipe) && (
                    <button
                      type="button"
                      onClick={() => onCraftFromGrid(selectedJeiRecipe, 1)}
                      className="py-1.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      Craft {selectedJeiRecipe.outputQty}×
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-1.5 pr-1">
              {jeiViewMode === 'all_items' ? (
                <div className="space-y-1.5">
                  {!canUseOpOrCreative && (
                    <div className="p-2 rounded-lg border border-amber-500/40 bg-amber-500/10 text-[11px] text-amber-200">
                      {hasOpAccess
                        ? 'Enable JEI Cheat Mode or Creative Mode above to spawn any item in 1 click.'
                        : 'Ask the World Owner to grant you OP or Creative Mode to spawn items from JEI.'}
                    </div>
                  )}
                  {(Object.keys(ITEMS) as ResourceItemId[])
                    .filter((itemId) => {
                      const meta = ITEMS[itemId];
                      if (!meta) return false;
                      const q = jeiQuery.trim().toLowerCase();
                      if (
                        q &&
                        !meta.name.toLowerCase().includes(q) &&
                        !meta.shortName.toLowerCase().includes(q) &&
                        !itemId.toLowerCase().includes(q) &&
                        !(meta.modSuite || '').toLowerCase().includes(q)
                      ) {
                        return false;
                      }
                      const eqSpec = getEquipmentItemSpec(itemId);
                      const matchRec = CRAFTING_TABLE_RECIPES.find((r) => r.outputId === itemId);
                      const isArmor = Boolean(
                        eqSpec &&
                          (eqSpec.category === 'helmet' ||
                            eqSpec.category === 'chestplate' ||
                            eqSpec.category === 'leggings' ||
                            eqSpec.category === 'boots')
                      );
                      const isWeapon = eqSpec?.category === 'weapon';
                      const isMachine = matchRec?.category === 'machines';
                      if (jeiCategory === 'armor' && !isArmor) return false;
                      if (jeiCategory === 'weapons' && !isWeapon) return false;
                      if (jeiCategory === 'machines' && !isMachine) return false;
                      if (jeiCategory === 'food' && !EDIBLE_FOOD_STATS[itemId]) {
                        return false;
                      }
                      return true;
                    })
                    .map((itemId) => {
                      const meta = ITEMS[itemId];
                      const eqSpec = getEquipmentItemSpec(itemId);
                      const matchRec = CRAFTING_TABLE_RECIPES.find((r) => r.outputId === itemId);
                      const isMachineItem = matchRec?.category === 'machines';
                      const owned = character.inventory[itemId] || 0;
                      return (
                        <div
                          key={itemId}
                          onClick={() => {
                            if (matchRec) setSelectedJeiRecipe(matchRec);
                          }}
                          onMouseEnter={(e) =>
                            setHoveredItem({
                              id: itemId,
                              rect: { x: e.clientX, y: e.clientY },
                            })
                          }
                          onMouseMove={(e) =>
                            setHoveredItem({
                              id: itemId,
                              rect: { x: e.clientX, y: e.clientY },
                            })
                          }
                          onMouseLeave={() => setHoveredItem(null)}
                          className="p-2 rounded-lg border border-slate-800 hover:border-purple-500/60 bg-[#121a28] flex items-center justify-between gap-2 cursor-pointer transition-colors"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-5 h-5 rounded-sm border border-black/40 shrink-0"
                              style={{ backgroundColor: meta.color || '#64748b' }}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-100 truncate">
                                {meta.name}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate font-mono">
                                {meta.modSuite || (eqSpec ? 'FTB Equipment' : isMachineItem ? 'FTB Machine' : 'Resource')} · Bag: {owned}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {canUseOpOrCreative && onOpSpawnItem ? (
                              <>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpSpawnItem(itemId, 1);
                                  }}
                                  className="px-2 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-mono font-bold cursor-pointer"
                                  title={`Spawn 1× ${meta.name}`}
                                >
                                  +1
                                </button>
                                {!eqSpec && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onOpSpawnItem(itemId, 64);
                                    }}
                                    className="px-2 py-1 rounded bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-[10px] font-mono font-bold cursor-pointer"
                                    title={`Spawn 64× ${meta.name}`}
                                  >
                                    +64
                                  </button>
                                )}
                              </>
                            ) : matchRec ? (
                              <span className="text-[10px] font-mono text-amber-300">Recipe</span>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <>
              {filteredJeiRecipes.map((recipe) => {
                const outMeta = ITEMS[recipe.outputId];
                const craftable = canAutofillRecipe(recipe);
                const needs3x3 = Boolean(!recipe.fitsIn2x2 && !is3x3Table);
                const ingredients = getPatternIngredientList(recipe.pattern);
                return (
                  <div
                    key={recipe.id}
                    onClick={() => setSelectedJeiRecipe(recipe)}
                    onMouseEnter={(e) =>
                      setHoveredItem({
                        id: recipe.outputId,
                        rect: { x: e.clientX, y: e.clientY },
                      })
                    }
                    onMouseMove={(e) =>
                      setHoveredItem({
                        id: recipe.outputId,
                        rect: { x: e.clientX, y: e.clientY },
                      })
                    }
                    onMouseLeave={() => setHoveredItem(null)}
                    className={`p-2 rounded-lg border flex flex-col gap-1.5 cursor-pointer transition-colors ${
                      selectedJeiRecipe?.id === recipe.id
                        ? 'bg-[#1a2436] border-amber-500/70'
                        : 'bg-[#121a28] border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-5 h-5 rounded-sm border border-black/40 shrink-0"
                          style={{ backgroundColor: outMeta?.color || '#64748b' }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-100 truncate">
                            {recipe.outputQty}× {outMeta?.name || recipe.name}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {needs3x3
                              ? 'Requires 3×3 Crafting Table'
                              : recipe.fitsIn2x2
                                ? '2×2 Pocket or 3×3 Table'
                                : '3×3 Crafting Table'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {canUseOpOrCreative && onOpSpawnItem && (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpSpawnItem(recipe.outputId, 1);
                              }}
                              title="FTB JEI Cheat Mode: Spawn +1 item into inventory"
                              className="px-1.5 py-1 rounded bg-purple-600/80 hover:bg-purple-500 text-white text-[10px] font-mono font-bold cursor-pointer"
                            >
                              +1
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpSpawnItem(
                                  recipe.outputId,
                                  getEquipmentItemSpec(recipe.outputId) ? 1 : 64
                                );
                              }}
                              title="FTB JEI Cheat Mode: Spawn full stack (+64) into inventory"
                              className="px-1.5 py-1 rounded bg-fuchsia-600/80 hover:bg-fuchsia-500 text-white text-[10px] font-mono font-bold cursor-pointer"
                            >
                              {getEquipmentItemSpec(recipe.outputId) ? 'Gear' : '+64'}
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          disabled={needs3x3}
                          onClick={(e) => {
                            e.stopPropagation();
                            autofillJeiRecipe(recipe);
                          }}
                          title={needs3x3 ? 'Open a 3×3 Crafting Table to autofill' : 'Autofill into Crafting Grid'}
                          className={`px-2 py-1 rounded text-[10px] font-bold shrink-0 transition-colors flex items-center gap-1 cursor-pointer ${
                            needs3x3
                              ? 'bg-slate-800/50 text-slate-600 cursor-not-allowed'
                              : craftable
                                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                : 'bg-slate-800 hover:bg-slate-700 text-amber-300'
                          }`}
                        >
                          {craftable ? (
                            <>
                              <Check className="w-3 h-3" /> Fill
                            </>
                          ) : (
                            <>
                              <Plus className="w-3 h-3" /> View
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/*Readable Ingredient Pills directly on every recipe card */}
                    <div className="flex flex-wrap gap-1">
                      {ingredients.map((ing) => (
                        <RecipeIngredientBadge
                          key={ing.itemId}
                          itemId={ing.itemId}
                          requiredQty={ing.qty}
                          ownedQty={getOwnedCount(ing.itemId)}
                          useFullName={false}
                          compact
                        />
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* Induction Alloy Smelter Recipes (Shows how to make Charged Virex Crystal, Logic Cores & Alloys) */}
              {filteredSmeltRecipes.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <div className="px-2 py-1 rounded bg-orange-500/15 border border-orange-500/40 text-[11px] font-bold text-orange-300 flex items-center justify-between">
                    <span>Induction Alloy Smelter Recipes</span>
                    <span className="font-mono text-[10px] text-orange-200">
                      Makes Charged Virex Crystal &amp; Alloys
                    </span>
                  </div>
                  {filteredSmeltRecipes.map((sr) => {
                    const inputs = [
                      { itemId: sr.inputId, qty: sr.inputQty },
                      ...(sr.secondaryInputId && sr.secondaryInputQty
                        ? [{ itemId: sr.secondaryInputId, qty: sr.secondaryInputQty }]
                        : []),
                    ];
                    return (
                      <div
                        key={sr.id}
                        className="p-2 rounded-lg border border-orange-500/30 bg-[#121a28] flex flex-col gap-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-100 truncate">
                            {sr.name}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-300 shrink-0">
                            Induction Alloy Smelter
                          </span>
                        </div>
                        <RecipeFlowRow
                          inputs={inputs}
                          outputId={sr.outputId}
                          outputQty={sr.outputQty}
                          getOwnedCount={(id) => character.inventory[id] || 0}
                          compact
                        />
                      </div>
                    );
                  })}
                </div>
              )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Hover Overlay: Required Crafting Resources, Smelting Recipes & Live Machine Progress */}
        {!recipeLookupOpen && (
          <ItemHoverRecipeOverlay
            itemId={hoveredItem?.id || null}
            anchorRect={hoveredItem?.rect || null}
            character={character}
            storageInventory={storageInventory}
            machines={machines}
            isCreative={isCreative}
          />
        )}

        {/* Quick Inventory Recipe Lookup Modal (Triggered from Crafting Grid Header, Backpack Card, or R key) */}
        {recipeLookupOpen && (
          <InventoryRecipeLookupModal
            inventoryItems={allInventoryItems}
            initialItemId={recipeLookupItemId}
            is3x3Table={is3x3Table}
            isCreative={isCreative}
            getOwnedCount={getOwnedCount}
            canAutofillRecipe={canAutofillRecipe}
            onAutofillRecipe={autofillJeiRecipe}
            onCraftFromGrid={onCraftFromGrid}
            onClose={() => setRecipeLookupOpen(false)}
          />
        )}
      </div>
      <div className="hidden xl:flex shrink-0 h-full">
        <NeiSidebar
          inventory={character.inventory}
          onAutofillRecipe={(recipeId) => {
            const match = CRAFTING_TABLE_RECIPES.find(
              (r) => r.id === recipeId || r.outputId === recipeId
            );
            if (match) autofillJeiRecipe(match);
          }}
        />
      </div>
      </div>
    </div>
  );
};
