import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Grid,
  Layers,
  Pin,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ALCHEMICAL_RECIPES,
  BONSAI_SAPLING_SPECS,
  CHEMICAL_WASHER_RECIPES,
  CRAFT_RECIPES,
  CRYSTAL_DISSOLVER_RECIPES,
  ENRICHMENT_RECIPES,
  FIREWOOD_SPLITTER_RECIPES,
  ITEMS,
  MACHINE_SPECS,
  PURIFICATION_RECIPES,
  RUNIC_RECIPES,
  SAG_MILL_RECIPES,
  SIEVE_DROP_TABLES,
  SMELT_RECIPES,
  SOUL_RECIPES,
} from '../data/catalog';
import { FTB_MINECRAFT_QUESTS } from '../data/ftbMinecraftData';
import {
  FTB_MODPACK_EXTRA_CHAPTERS,
  FTB_MODPACK_EXTRA_QUESTS,
  FTB_MODPACK_PROFILES,
  getFtbModpackProfile,
} from '../data/ftbModpacksData';
import {
  BOTANIA_INFUSION_RECIPES,
  CREATE_MIXER_RECIPES,
  CREATE_PRESS_RECIPES,
  FTB_REMAKE_QUESTS,
} from '../data/ftbRemakeData';
import { CRAFTING_TABLE_RECIPES, type CraftingTableRecipe } from '../data/minecraftModData';
import {
  DIMENSION_SPECS,
  FTB_QUEST_CHAPTERS,
  SKYBLOCK_ALL_IN_ONE_QUESTS,
  SKYBLOCK_FTB_CHAPTERS,
  WORLD_BOSS_LIST,
} from '../data/rpgFtbData';
import {
  getPatternIngredientList,
  MiniPatternGrid,
  RecipeFlowRow,
  RecipeIngredientBadge,
  RecipeOutputBadge,
  RecipeRequirementPill,
} from './RecipeVisuals';
import type {
  BonsaiSaplingId,
  CharacterProfile,
  FtbModpackId,
  ResourceItemId,
  SieveInputKind,
  WorldData,
} from '../types/game';

interface Props {
  initialMode: 'quests' | 'jei';
  character: CharacterProfile;
  world: WorldData;
  pinnedQuestId: string | null;
  onPinQuest: (questId: string | null) => void;
  onClaimQuest: (questId: string) => void;
  onCraftRecipe: (recipeId: string) => void;
  onOpenShop: () => void;
  onEmergencySkyblockRecovery?: () => void;
  onClose: () => void;
}

type JeiCategory = 'all' | 'table_3x3' | 'crafting' | 'processing' | 'machines' | 'magic';
type ModpackFilter = 'all' | FtbModpackId;

interface CodexEntry {
  key: string;
  name: string;
  category: JeiCategory;
  source: string;
  summary: string;
  outputId: ResourceItemId;
  outputQty: number;
  bonusOutputId?: ResourceItemId;
  bonusOutputQty?: number;
  inputs: { itemId: ResourceItemId; qty: number }[];
  coinCost?: number;
  tableRecipe?: CraftingTableRecipe;
  craftRecipeId?: string;
  canCraft?: boolean;
  isMarket?: boolean;
  isBoss?: boolean;
}

export const FtbQuestsJeiModal: React.FC<Props> = ({
  initialMode,
  character,
  world,
  pinnedQuestId,
  onPinQuest,
  onClaimQuest,
  onCraftRecipe,
  onEmergencySkyblockRecovery,
  onClose,
}) => {
  const isSkyblock = world.mapType === 'skyblock';
  const isAllInOne = world.modpackId === 'all_in_one';
  const currentPack = getFtbModpackProfile(world.modpackId, world.mapType);

  const allChapters = useMemo(() => {
    const base = isAllInOne
      ? [...FTB_QUEST_CHAPTERS, ...SKYBLOCK_FTB_CHAPTERS]
      : isSkyblock
        ? SKYBLOCK_FTB_CHAPTERS
        : FTB_QUEST_CHAPTERS;
    const seen = new Set<string>();
    const combined = [...base, ...FTB_MODPACK_EXTRA_CHAPTERS];
    return combined.filter((c) => {
      if (seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });
  }, [isSkyblock, isAllInOne]);

  const activeQuests = useMemo(
    () =>
      isAllInOne
        ? [
            ...FTB_MINECRAFT_QUESTS,
            ...FTB_REMAKE_QUESTS,
            ...SKYBLOCK_ALL_IN_ONE_QUESTS,
            ...FTB_MODPACK_EXTRA_QUESTS,
          ]
        : isSkyblock
          ? [...SKYBLOCK_ALL_IN_ONE_QUESTS, ...FTB_MODPACK_EXTRA_QUESTS]
          : [...FTB_MINECRAFT_QUESTS, ...FTB_REMAKE_QUESTS, ...FTB_MODPACK_EXTRA_QUESTS],
    [isSkyblock, isAllInOne]
  );

  const [mode, setMode] = useState<'quests' | 'jei'>(initialMode);
  const [packFilter, setPackFilter] = useState<ModpackFilter>('all');
  const [activeChapter, setActiveChapter] = useState<string>(allChapters[0]?.id || 'ch_getting_started');
  const [search, setSearch] = useState('');
  const [jeiCat, setJeiCat] = useState<JeiCategory>('all');
  const [craftableOnly, setCraftableOnly] = useState(false);

  const visibleChapters = useMemo(() => {
    if (packFilter === 'all') return allChapters;
    const pack = FTB_MODPACK_PROFILES.find((p) => p.id === packFilter);
    if (!pack) return allChapters;
    const recSet = new Set(pack.recommendedChapters);
    const filtered = allChapters.filter((c) => recSet.has(c.id));
    return filtered.length > 0 ? filtered : allChapters;
  }, [allChapters, packFilter]);

  const effectiveChapterId = visibleChapters.some((c) => c.id === activeChapter)
    ? activeChapter
    : visibleChapters[0]?.id || allChapters[0]?.id;

  const getCount = (id: ResourceItemId) =>
    (character.inventory[id] || 0) + (world.storageInventory[id] || 0);

  const getBagCount = (id: ResourceItemId) => character.inventory[id] || 0;

  const claimedSet = useMemo(
    () => new Set(character.claimedQuestIds || []),
    [character.claimedQuestIds]
  );

  const chapterQuests = useMemo(
    () => activeQuests.filter((q) => q.chapterId === effectiveChapterId),
    [activeQuests, effectiveChapterId]
  );

  const needsEmergencySapling =
    isSkyblock && getCount('oak_sapling') === 0 && getCount('wood_log') === 0;

  const jeiEntries = useMemo(() => {
    const q = search
      .trim()
      .toLowerCase()
      .replace(/virtex|vertex/g, 'virex');
    const list: CodexEntry[] = [];

    const isCreative = world.mode === 'peaceful';

    // 1. 2x2 & 3x3 Crafting Table Recipes
    for (const tr of CRAFTING_TABLE_RECIPES) {
      const inputs = getPatternIngredientList(tr.pattern);
      const matchingHandRecipe = CRAFT_RECIPES.find((cr) => cr.outputId === tr.outputId);
      const canCraft = isCreative || inputs.every((i) => getCount(i.itemId) >= i.qty);
      list.push({
        key: `tbl_${tr.id}`,
        name: ITEMS[tr.outputId]?.name || tr.name,
        category: 'table_3x3',
        source: tr.fitsIn2x2
          ? '2×2 Inventory Grid or 3×3 Crafting Table'
          : '3×3 Crafting Table',
        summary: tr.summary,
        outputId: tr.outputId,
        outputQty: tr.outputQty,
        inputs,
        tableRecipe: tr,
        craftRecipeId: matchingHandRecipe?.id,
        canCraft,
      });
    }

    // 2. AE2 / Hand Crafting Recipes
    for (const r of CRAFT_RECIPES) {
      const canCraft = isCreative || r.inputs.every((i) => getCount(i.itemId) >= i.qty);
      const outMeta = ITEMS[r.outputId];
      list.push({
        key: `rec_${r.id}`,
        name: outMeta?.name || r.name,
        category: outMeta?.category === 'machine' ? 'machines' : 'crafting',
        source: `AE2 Terminal & Hand Craft · ${r.modSuite}`,
        summary: outMeta?.description || r.name,
        outputId: r.outputId,
        outputQty: r.outputQty,
        inputs: r.inputs,
        craftRecipeId: r.id,
        canCraft,
      });
    }

    // 3. Machine Processing & FTB Ore Multiplication Chains
    const machineRecipeGroups = [
      {
        label: 'Sawmill & Timber Splitter',
        items: FIREWOOD_SPLITTER_RECIPES,
        cat: 'processing' as JeiCategory,
      },
      {
        label: 'EnderIO SAG Mill / Thermal Pulverizer (2× Clumps)',
        items: SAG_MILL_RECIPES,
        cat: 'processing' as JeiCategory,
      },
      {
        label: 'Mekanism Enrichment Chamber (3× Ore)',
        items: ENRICHMENT_RECIPES,
        cat: 'processing' as JeiCategory,
      },
      {
        label: 'Mekanism Purification Chamber (3× Water)',
        items: PURIFICATION_RECIPES,
        cat: 'processing' as JeiCategory,
      },
      {
        label: 'Mekanism Chemical Washer (4× Slurry)',
        items: CHEMICAL_WASHER_RECIPES,
        cat: 'processing' as JeiCategory,
      },
      {
        label: 'Mekanism Crystal Dissolver (5× Brine)',
        items: CRYSTAL_DISSOLVER_RECIPES,
        cat: 'processing' as JeiCategory,
      },
      {
        label: 'EnderIO Alloy Smelter / Induction Smelter',
        items: SMELT_RECIPES,
        cat: 'processing' as JeiCategory,
      },
      {
        label: 'Alchemical Brewing Still',
        items: ALCHEMICAL_RECIPES,
        cat: 'magic' as JeiCategory,
      },
      {
        label: 'Runic Altar',
        items: RUNIC_RECIPES,
        cat: 'magic' as JeiCategory,
      },
      {
        label: 'Essence Distiller',
        items: SOUL_RECIPES,
        cat: 'magic' as JeiCategory,
      },
      {
        label: 'Create Mechanical Press',
        items: CREATE_PRESS_RECIPES,
        cat: 'processing' as JeiCategory,
      },
      {
        label: 'Create Mechanical Mixer',
        items: CREATE_MIXER_RECIPES,
        cat: 'processing' as JeiCategory,
      },
    ];

    for (const br of BOTANIA_INFUSION_RECIPES) {
      const canCraft = isCreative || br.inputs.every((i) => getCount(i.itemId) >= i.qty);
      const outMeta = ITEMS[br.outputId];
      list.push({
        key: `bot_${br.id}`,
        name: outMeta?.name || br.name,
        category: 'magic',
        source: `Botania ${MACHINE_SPECS[br.station]?.name || br.station} · ${br.manaCost.toLocaleString()} Mana`,
        summary: br.name,
        outputId: br.outputId,
        outputQty: br.outputQty,
        inputs: br.inputs,
        canCraft,
      });
    }

    for (const grp of machineRecipeGroups) {
      for (const r of grp.items) {
        const inputs: { itemId: ResourceItemId; qty: number }[] = [
          { itemId: r.inputId, qty: r.inputQty },
        ];
        if (r.secondaryInputId && r.secondaryInputQty) {
          inputs.push({ itemId: r.secondaryInputId, qty: r.secondaryInputQty });
        }
        const canCraft = inputs.every((i) => getCount(i.itemId) >= i.qty);
        const outMeta = ITEMS[r.outputId];
        list.push({
          key: `proc_${r.id}`,
          name: outMeta?.name || r.name,
          category: grp.cat,
          source: `FTB Machine: ${grp.label}`,
          summary: r.name,
          outputId: r.outputId,
          outputQty: r.outputQty,
          bonusOutputId: r.bonusOutputId,
          bonusOutputQty: r.bonusOutputQty,
          inputs,
          canCraft,
        });
      }
    }

    // 3B. Ex Nihilo Sieve Drop Tables & Hopping Bonsai Pots
    for (const inputKind of Object.keys(SIEVE_DROP_TABLES) as SieveInputKind[]) {
      const drops = SIEVE_DROP_TABLES[inputKind];
      for (const d of drops) {
        const outMeta = ITEMS[d.itemId];
        list.push({
          key: `sieve_${inputKind}_${d.itemId}`,
          name: outMeta?.name || d.itemId,
          category: 'processing',
          source: `Ex Nihilo Sieve (${d.minMesh.toUpperCase()} Mesh+) · ${Math.round(d.chance * 100)}% Drop`,
          summary: `Sift ${ITEMS[inputKind]?.name || inputKind} through a ${d.minMesh} mesh or higher (${d.qtyMin}–${d.qtyMax}× per roll).`,
          outputId: d.itemId,
          outputQty: d.qtyMin,
          inputs: [{ itemId: inputKind, qty: 1 }],
          canCraft: getCount(inputKind) >= 1,
        });
      }
    }
    for (const sapId of Object.keys(BONSAI_SAPLING_SPECS) as BonsaiSaplingId[]) {
      const b = BONSAI_SAPLING_SPECS[sapId];
      list.push({
        key: `bonsai_${sapId}`,
        name: b.name,
        category: 'processing',
        source: 'Hopping Bonsai Pot (Zero-FE Automated Tree)',
        summary: `Continuously harvests ${b.primaryQty}× ${ITEMS[b.primaryDrop]?.shortName} + ${b.secondaryQty}× ${ITEMS[b.secondaryDrop]?.shortName} + bonus ${ITEMS[b.bonusDrop]?.shortName}.`,
        outputId: b.primaryDrop,
        outputQty: b.primaryQty,
        bonusOutputId: b.secondaryDrop,
        bonusOutputQty: b.secondaryQty,
        inputs: [{ itemId: sapId, qty: 1 }],
        canCraft: getCount(sapId) >= 1,
      });
    }

    // 4. Dimension Boss Drops
    for (const boss of WORLD_BOSS_LIST) {
      const sigNames = boss.signatureGearIds.map((id) => ITEMS[id]?.name || id).join(', ');
      list.push({
        key: `boss_${boss.id}`,
        name: `${boss.name} (${boss.difficultyLabel})`,
        category: 'magic',
        source: `Dimension Boss · ${DIMENSION_SPECS[boss.dimensionId]?.name || 'Overworld'} (${boss.arenaX}, ${boss.arenaZ})`,
        summary: `HP ${boss.maxHp} · Drops Tier ${boss.difficultyTier} Boss Chest containing ${sigNames}, ${ITEMS[boss.trophyId]?.name || boss.trophyId} & +${boss.rewardXp} XP.`,
        outputId: boss.trophyId,
        outputQty: 1,
        inputs: [],
        isBoss: true,
      });
    }

    return list.filter((entry) => {
      if (jeiCat !== 'all' && entry.category !== jeiCat) return false;
      if (craftableOnly && !entry.canCraft) return false;
      if (!q) return true;
      const ingMatch = entry.inputs.some((i) =>
        (ITEMS[i.itemId]?.name || i.itemId).toLowerCase().includes(q)
      );
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.source.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        ingMatch
      );
    });
  }, [
    search,
    jeiCat,
    craftableOnly,
    character.inventory,
    world.mode,
    world.storageInventory,
  ]);

  return (
    <div className="mobile-sheet-backdrop" onClick={onClose}>
      <div
        className="mobile-sheet-panel ftb-panel w-full max-w-5xl h-[93dvh] sm:h-[90dvh] flex flex-col overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-sheet-handle" />
        {/* Classic FTB Top Bar */}
        <div className="shrink-0 px-2.5 sm:px-4 py-2 sm:py-3 border-b-2 border-[#171b22] flex items-center justify-between gap-2 bg-[#1e232c]">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setMode('quests')}
              className={`min-h-[44px] px-3 sm:px-3.5 text-xs sm:text-sm font-bold flex items-center gap-1.5 sm:gap-2 border-2 whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'quests'
                  ? 'bg-[#2a2518] border-[#fbbf24] text-[#fde68a]'
                  : 'ftb-slot text-slate-300'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span className="sm:hidden">
                FTB Quests ({activeQuests.filter((q) => claimedSet.has(q.id)).length}/{activeQuests.length})
              </span>
              <span className="hidden sm:inline">
                FTB Quests Book · {currentPack.shortName} ({activeQuests.filter((q) => claimedSet.has(q.id)).length}/{activeQuests.length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMode('jei')}
              className={`min-h-[44px] px-3 sm:px-3.5 text-xs sm:text-sm font-bold flex items-center gap-1.5 sm:gap-2 border-2 whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'jei'
                  ? 'bg-[#172530] border-[#38bdf8] text-[#bae6fd]'
                  : 'ftb-slot text-slate-300'
              }`}
            >
              <Compass className="w-4 h-4 shrink-0" />
              <span className="sm:hidden">JEI Recipes</span>
              <span className="hidden sm:inline">JEI Recipe &amp; Drop Index</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close FTB Quests and JEI"
            className="min-h-[44px] min-w-[44px] shrink-0 ftb-slot hover:border-[#64748b] flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {mode === 'quests' ? (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Multi-Modpack FTB Filter Bar */}
            <div className="shrink-0 px-3 py-2 border-b border-[#171b22] bg-[#191d24] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400 shrink-0 mr-1">
                <Layers className="w-3.5 h-3.5 text-[#38bdf8]" />
                Modpack:
              </span>
              <button
                type="button"
                onClick={() => setPackFilter('all')}
                className={`min-h-[34px] px-2.5 text-[11px] font-mono font-bold border shrink-0 cursor-pointer ${
                  packFilter === 'all'
                    ? 'bg-[#2a313d] border-[#fbbf24] text-[#fde68a]'
                    : 'bg-[#1f242d] border-[#353c48] text-slate-300 hover:text-white'
                }`}
              >
                All 5 FTB Packs
              </button>
              {FTB_MODPACK_PROFILES.map((pack) => {
                const isSelected = packFilter === pack.id;
                const isWorldPack = currentPack.id === pack.id;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => setPackFilter(pack.id)}
                    className={`min-h-[34px] px-2.5 text-[11px] font-mono font-bold border shrink-0 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#2a313d] text-white'
                        : 'bg-[#1f242d] border-[#353c48] text-slate-300 hover:text-white'
                    }`}
                    style={isSelected ? { borderColor: pack.accentColor, color: pack.accentColor } : undefined}
                  >
                    {pack.shortName}
                    {isWorldPack ? ' ★' : ''}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
              {/* Chapter Sidebar */}
              <div className="sm:w-60 border-b sm:border-b-0 sm:border-r-2 border-[#171b22] bg-[#181c23] p-2.5 flex sm:flex-col gap-1.5 overflow-x-auto sm:overflow-y-auto overscroll-contain touch-pan-y no-scrollbar shrink-0">
                {(() => {
                  const allReadyQuests = activeQuests.filter(
                    (q) => !claimedSet.has(q.id) && q.isCompleted(character, world)
                  );
                  if (allReadyQuests.length === 0) return null;
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        for (const rq of allReadyQuests) {
                          onClaimQuest(rq.id);
                        }
                      }}
                      className="min-h-[42px] px-3 py-2 text-left border-2 bg-[#d97706] hover:bg-[#f59e0b] border-[#fbbf24] text-[#111419] text-xs font-bold shrink-0 sm:shrink cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span>Claim All Ready</span>
                        <span className="px-1.5 py-0.5 bg-black/20 text-[10px] font-mono tabular-nums">
                          {allReadyQuests.length}
                        </span>
                      </div>
                    </button>
                  );
                })()}
                {visibleChapters.map((ch) => {
                  const qs = activeQuests.filter((q) => q.chapterId === ch.id);
                  const doneCount = qs.filter((q) => claimedSet.has(q.id)).length;
                  const readyCount = qs.filter(
                    (q) => !claimedSet.has(q.id) && q.isCompleted(character, world)
                  ).length;
                  return (
                    <button
                      key={ch.id}
                      onClick={() => setActiveChapter(ch.id)}
                      className={`min-h-[44px] px-3 py-2 text-left border-2 shrink-0 sm:shrink transition-colors cursor-pointer ${
                        effectiveChapterId === ch.id
                          ? 'bg-[#2a313d] border-[#fbbf24] text-white'
                          : 'bg-[#1f242d] border-[#313845] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div
                          className="text-xs font-bold truncate"
                          style={{ color: effectiveChapterId === ch.id ? ch.accentColor : undefined }}
                        >
                          {ch.title}
                        </div>
                        {readyCount > 0 && (
                          <span className="px-1.5 py-0.5 bg-[#fbbf24] text-[#111419] text-[10px] font-bold tabular-nums shrink-0">
                            {readyCount}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        {doneCount}/{qs.length} Claimed
                      </div>
                    </button>
                  );
                })}

                {isSkyblock && onEmergencySkyblockRecovery && (
                  <button
                    type="button"
                    onClick={onEmergencySkyblockRecovery}
                    className={`mt-auto min-h-[42px] px-3 py-2 text-left border-2 text-[11px] font-semibold shrink-0 cursor-pointer ${
                      needsEmergencySapling
                        ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200'
                        : 'bg-[#1f242d] border-[#353c48] text-slate-300 hover:border-emerald-500'
                    }`}
                  >
                    <div className="font-bold">SkyFactory Recovery</div>
                    <div className="text-[10px] text-slate-400">
                      {needsEmergencySapling
                        ? 'No Sapling/Logs — Claim +1 Sapling & Crook'
                        : 'Soft-lock Safeguard (+1 Sapling if empty)'}
                    </div>
                  </button>
                )}
              </div>

              {/* Quest Cards */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3.5 sm:p-4 space-y-3">
                {chapterQuests.map((q) => {
                  const claimed = claimedSet.has(q.id);
                  const prereqMet =
                    q.prereqIds.length === 0 || q.prereqIds.every((pid) => claimedSet.has(pid));
                  const done = q.isCompleted(character, world);
                  const canClaim = !claimed && done;
                  const isPinned = pinnedQuestId === q.id;
                  return (
                    <div
                      key={q.id}
                      className={`p-3.5 ftb-bevel-box ${
                        claimed
                          ? 'bg-[#17241e] border-emerald-700/60'
                          : canClaim
                            ? 'bg-[#262115] border-[#fbbf24]/80'
                            : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            {claimed && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            )}
                            <h3 className="font-display font-bold text-sm text-slate-100">
                              {q.title}
                            </h3>
                          </div>
                          <p className="text-xs text-slate-300 mt-1">{q.subtitle}</p>
                          <div className="mt-1.5 text-[11px] font-mono text-cyan-300">
                            Task: {q.objectiveSummary}
                          </div>
                          <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-400 tabular-nums">
                            <span>
                              Status:{' '}
                              <strong className="text-slate-200">
                                {claimed ? 'Claimed' : done ? 'Ready to Claim' : 'In Progress'}
                              </strong>
                            </span>
                            {q.rewardCredits > 0 && (
                              <span className="text-amber-300">+{q.rewardCredits} Coins</span>
                            )}
                            <span className="text-emerald-300">+{q.rewardXp} XP</span>
                            {q.rewardItems?.map((ri) => (
                              <span key={ri.itemId} className="text-sky-300">
                                +{ri.qty}× {ITEMS[ri.itemId]?.name || ri.itemId}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {!claimed && (
                            <button
                              type="button"
                              onClick={() => onPinQuest(isPinned ? null : q.id)}
                              className={`min-h-[40px] px-2.5 border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                                isPinned
                                  ? 'bg-[#162736] border-[#38bdf8] text-sky-200'
                                  : 'ftb-slot text-slate-300'
                              }`}
                            >
                              <Pin className="w-3.5 h-3.5" />
                              <span>{isPinned ? 'Pinned' : 'Pin'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={!canClaim}
                            onClick={() => onClaimQuest(q.id)}
                            className={`min-h-[40px] px-3.5 text-xs font-bold border ${
                              claimed
                                ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300 cursor-default'
                                : canClaim
                                  ? 'bg-[#d97706] hover:bg-[#f59e0b] border-[#fbbf24] text-[#111419] cursor-pointer'
                                  : 'bg-[#1a1e26] border-[#323946] text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {claimed
                              ? 'Claimed'
                              : canClaim
                                ? 'Claim Reward'
                                : !prereqMet
                                  ? 'Locked'
                                  : 'In Progress'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-3 sm:p-4 gap-3">
            {/* JEI Search & Category Filters */}
            <div className="flex flex-col lg:flex-row gap-2 shrink-0">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="JEI Search: machine, ingot, conduit, augment, ore chain, Botania..."
                  className="w-full min-h-[42px] pl-9 pr-3 ftb-slot text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#38bdf8]"
                />
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'all', label: 'All JEI' },
                    { id: 'table_3x3', label: '3×3 Grid' },
                    { id: 'crafting', label: 'AE2 / Hand' },
                    { id: 'processing', label: 'Ore & Machines' },
                    { id: 'machines', label: 'FTB Machines' },
                    { id: 'magic', label: 'Botania & Boss' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setJeiCat(c.id)}
                    className={`min-h-[40px] px-3 text-xs font-semibold border shrink-0 cursor-pointer ${
                      jeiCat === c.id
                        ? 'bg-[#172530] border-[#38bdf8] text-[#bae6fd]'
                        : 'ftb-slot text-slate-300'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCraftableOnly((v) => !v)}
                  className={`min-h-[40px] px-3 text-xs font-semibold border shrink-0 flex items-center gap-1 cursor-pointer ${
                    craftableOnly
                      ? 'bg-[#142b23] border-[#34d399] text-emerald-200'
                      : 'ftb-slot text-slate-300'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Craftable Now</span>
                </button>
              </div>
            </div>

            {/* Visual Legend Strip */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2 ftb-slot text-[11px] text-slate-300">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-emerald-500/60 border border-emerald-400" />
                  <span>Green = Materials Ready</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-rose-500/60 border border-rose-400" />
                  <span>Red = Missing Ingredients (Have / Need)</span>
                </span>
              </div>
              <span className="font-mono text-slate-400 tabular-nums">
                {jeiEntries.length} JEI recipes
              </span>
            </div>

            {/* JEI Visual Recipe Cards */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y grid grid-cols-1 md:grid-cols-2 gap-3 pr-1">
              {jeiEntries.map((item) => {
                const outMeta = ITEMS[item.outputId];
                const ownedCount = getCount(item.outputId);
                return (
                  <div
                    key={item.key}
                    className={`ftb-bevel-box p-3.5 flex flex-col justify-between gap-3 ${
                      item.canCraft ? 'border-emerald-600/60' : ''
                    }`}
                  >
                    <div className="space-y-2.5">
                      {/* Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-7 h-7 ftb-slot shrink-0"
                            style={{ backgroundColor: outMeta?.color || '#38bdf8' }}
                          />
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-white truncate">
                              {item.outputQty > 1 ? `${item.outputQty}× ` : ''}
                              {item.name}
                            </div>
                            <div className="text-[11px] text-amber-300 flex items-center gap-1 truncate">
                              <Sparkles className="w-3 h-3 shrink-0" />
                              <span className="truncate">{item.source}</span>
                            </div>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono px-2 py-0.5 ftb-slot text-cyan-300 tabular-nums shrink-0">
                          Owned: {ownedCount}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">{item.summary}</p>

                      {item.tableRecipe ? (
                        <div className="p-2.5 ftb-slot space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
                              <Grid className="w-3 h-3 text-amber-400" />
                              3×3 Crafting Grid
                            </span>
                            <RecipeRequirementPill
                              fitsIn2x2={item.tableRecipe.fitsIn2x2}
                              shaped={item.tableRecipe.shaped}
                              canCraftNow={item.canCraft}
                            />
                          </div>
                          <div className="flex flex-wrap items-center gap-3">
                            <MiniPatternGrid
                              recipe={item.tableRecipe}
                              getOwnedCount={getBagCount}
                              size="sm"
                            />
                            <div className="flex-1 min-w-[160px] space-y-1.5">
                              <div className="text-[10px] font-mono text-slate-400">
                                Ingredients Required (In Backpack):
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {item.inputs.map((inp) => (
                                  <RecipeIngredientBadge
                                    key={inp.itemId}
                                    itemId={inp.itemId}
                                    requiredQty={inp.qty}
                                    ownedQty={getBagCount(inp.itemId)}
                                    compact
                                  />
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : !item.isBoss ? (
                        <div className="p-2.5 ftb-slot space-y-1.5">
                          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                            Formula (Backpack + AE2 ME Storage):
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <RecipeFlowRow
                              inputs={item.inputs}
                              outputId={item.outputId}
                              outputQty={item.outputQty}
                              bonusOutputId={item.bonusOutputId}
                              bonusOutputQty={item.bonusOutputQty}
                              getOwnedCount={getCount}
                              compact
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="p-2 ftb-slot text-xs flex items-center justify-between">
                          <span className="text-slate-400">Guaranteed Boss Drop:</span>
                          <RecipeOutputBadge
                            itemId={item.outputId}
                            outputQty={1}
                            ownedQty={ownedCount}
                            compact
                          />
                        </div>
                      )}
                    </div>

                    {item.craftRecipeId && (
                      <button
                        disabled={!item.canCraft}
                        onClick={() => onCraftRecipe(item.craftRecipeId!)}
                        className="min-h-[38px] bg-[#0284c7] hover:bg-[#0ea5e9] disabled:bg-[#1a1e26] disabled:text-slate-500 border border-[#38bdf8]/40 disabled:border-[#323946] text-xs font-bold text-white cursor-pointer"
                      >
                        {item.canCraft
                          ? `Craft ${item.outputQty}× ${outMeta?.name || item.name}`
                          : 'Missing Ingredients'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
