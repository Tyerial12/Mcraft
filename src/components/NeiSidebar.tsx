import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, Sparkles, X } from 'lucide-react';
import { CRAFT_RECIPES, ITEMS, SMELT_RECIPES } from '../data/catalog';
import { DRACONIC_RITUAL_INFUSIONS } from '../data/ftbUltimateDraconicData';
import { FTB_ULTIMATE_18_MODS } from '../data/ftbUltimateRedesignData';
import type { ResourceItemId } from '../types/game';
import { ItemIcon } from './ItemIcon';

interface NeiSidebarProps {
  inventory: Partial<Record<ResourceItemId, number>>;
  onAutofillRecipe?: (recipeId: string) => void;
  onSelectItem?: (itemId: ResourceItemId) => void;
  className?: string;
}

const ITEMS_PER_PAGE = 24;

export const NeiSidebar: React.FC<NeiSidebarProps> = ({
  inventory,
  onAutofillRecipe,
  onSelectItem,
  className = '',
}) => {
  const [search, setSearch] = useState('');
  const [selectedMod, setSelectedMod] = useState('All Mods');
  const [page, setPage] = useState(0);
  const [inspectItemId, setInspectItemId] = useState<ResourceItemId | null>(null);
  const [inspectMode, setInspectMode] = useState<'recipes' | 'uses'>('recipes');

  const allItems = useMemo(() => {
    return Object.values(ITEMS).filter((item) => item && item.id && item.name);
  }, []);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems.filter((item) => {
      const modName = (item.modSuite || 'Minecraft').toLowerCase();
      if (selectedMod !== 'All Mods') {
        const target = selectedMod.toLowerCase();
        if (!modName.includes(target) && !(target === 'minecraft' && modName.includes('frontier'))) {
          return false;
        }
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        modName.includes(q)
      );
    });
  }, [allItems, search, selectedMod]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleItems = filteredItems.slice(
    safePage * ITEMS_PER_PAGE,
    (safePage + 1) * ITEMS_PER_PAGE
  );

  const inspectedCraftRecipes = useMemo(() => {
    if (!inspectItemId) return [];
    if (inspectMode === 'recipes') {
      return CRAFT_RECIPES.filter((r) => r.outputId === inspectItemId);
    }
    return CRAFT_RECIPES.filter((r) => r.inputs.some((i) => i.itemId === inspectItemId));
  }, [inspectItemId, inspectMode]);

  const inspectedSmeltRecipes = useMemo(() => {
    if (!inspectItemId) return [];
    if (inspectMode === 'recipes') {
      return SMELT_RECIPES.filter((r) => r.outputId === inspectItemId);
    }
    return SMELT_RECIPES.filter(
      (r) => r.inputId === inspectItemId || r.secondaryInputId === inspectItemId
    );
  }, [inspectItemId, inspectMode]);

  const inspectedRituals = useMemo(() => {
    if (!inspectItemId) return [];
    if (inspectMode === 'recipes') {
      return DRACONIC_RITUAL_INFUSIONS.filter((r) => r.outputId === inspectItemId);
    }
    return DRACONIC_RITUAL_INFUSIONS.filter(
      (r) =>
        r.acceptedCatalysts.includes(inspectItemId) ||
        r.extraReagents.some((e) => e.itemId === inspectItemId) ||
        (inspectItemId === 'chaos_shard' && r.chaosShardCost > 0)
    );
  }, [inspectItemId, inspectMode]);

  const inspectedMeta = inspectItemId ? ITEMS[inspectItemId] : null;

  return (
    <aside
      className={`mc-gui-window flex flex-col w-full lg:w-[300px] shrink-0 overflow-hidden ${className}`}
      aria-label="NEI Item and Recipe Browser"
    >
      {/* Header */}
      <div className="px-2.5 py-2 border-b-2 border-[#555555] bg-[#b8b8b8] flex items-center justify-between gap-2">
        <div>
          <div className="text-[12px] font-bold tracking-tight text-[#2b2b2b] leading-tight">
            Not Enough Items (NEI)
          </div>
          <div className="text-[10px] text-[#4b4b4b] tabular-nums">
            {filteredItems.length} items · Page {safePage + 1}/{totalPages}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPage((p) => (p <= 0 ? totalPages - 1 : p - 1))}
            className="mc-gui-btn w-7 h-7 flex items-center justify-center"
            title="Previous NEI Page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setPage((p) => (p >= totalPages - 1 ? 0 : p + 1))}
            className="mc-gui-btn w-7 h-7 flex items-center justify-center"
            title="Next NEI Page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Search & Mod Filter */}
      <div className="p-2 space-y-1.5 border-b-2 border-[#8c8c8c] bg-[#c0c0c0]">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#9ca3af] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Search items or @mod..."
            className="mc-gui-input w-full pl-7 pr-6 py-1 text-xs outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setPage(0);
              }}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#cbd5e1] hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <select
          value={selectedMod}
          onChange={(e) => {
            setSelectedMod(e.target.value);
            setPage(0);
          }}
          className="mc-gui-input w-full px-2 py-1 text-[11px] outline-none"
        >
          {FTB_ULTIMATE_18_MODS.map((mod) => (
            <option key={mod} value={mod}>
              {mod}
            </option>
          ))}
        </select>
      </div>

      {/* Inspected Item Recipe / Uses Drawer */}
      {inspectItemId && inspectedMeta && (
        <div className="p-2 border-b-2 border-[#555555] bg-[#140e1f] text-[#f4f4f8] max-h-[220px] overflow-y-auto">
          <div className="flex items-start justify-between gap-2 pb-1.5 border-b border-[#3c1f6e]">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 mc-gui-slot flex items-center justify-center shrink-0">
                <ItemIcon itemId={inspectItemId} size={22} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">{inspectedMeta.name}</div>
                <div className="text-[10px] italic text-[#93c5fd] truncate">
                  {inspectedMeta.modSuite || 'Minecraft'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInspectItemId(null)}
              className="text-[#cbd5e1] hover:text-white p-0.5"
              title="Close recipe view"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 my-1.5">
            <button
              type="button"
              onClick={() => setInspectMode('recipes')}
              className={`flex-1 py-1 text-[10px] font-bold rounded-xs border ${
                inspectMode === 'recipes'
                  ? 'bg-[#3c1f6e] border-[#a855f7] text-white'
                  : 'bg-[#1c152b] border-[#33274d] text-[#cbd5e1]'
              }`}
            >
              [R] Recipe ({CRAFT_RECIPES.filter((r) => r.outputId === inspectItemId).length + SMELT_RECIPES.filter((r) => r.outputId === inspectItemId).length + DRACONIC_RITUAL_INFUSIONS.filter((r) => r.outputId === inspectItemId).length})
            </button>
            <button
              type="button"
              onClick={() => setInspectMode('uses')}
              className={`flex-1 py-1 text-[10px] font-bold rounded-xs border ${
                inspectMode === 'uses'
                  ? 'bg-[#3c1f6e] border-[#a855f7] text-white'
                  : 'bg-[#1c152b] border-[#33274d] text-[#cbd5e1]'
              }`}
            >
              [U] Uses
            </button>
          </div>

          {inspectedCraftRecipes.length === 0 &&
            inspectedSmeltRecipes.length === 0 &&
            inspectedRituals.length === 0 && (
              <div className="text-[11px] text-[#cbd5e1] py-1.5">
                {inspectMode === 'recipes'
                  ? 'Gathered in world, dropped by mobs/bosses, or sold at Starter Town Shop.'
                  : 'End-tier item or no downstream recipes registered.'}
              </div>
            )}

          <div className="space-y-1.5">
            {inspectedCraftRecipes.slice(0, 4).map((recipe) => {
              const canCraft = recipe.inputs.every((i) => (inventory[i.itemId] || 0) >= i.qty);
              return (
                <div
                  key={recipe.id}
                  className="p-1.5 rounded-xs bg-[#1e1730] border border-[#3c2d63] space-y-1"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-semibold text-[#fbbf24] truncate">
                      3×3 Craft → {recipe.outputQty}× {ITEMS[recipe.outputId]?.shortName || recipe.outputId}
                    </span>
                    {onAutofillRecipe && (
                      <button
                        type="button"
                        onClick={() => onAutofillRecipe(recipe.id)}
                        disabled={!canCraft}
                        className={`px-1.5 py-0.5 text-[10px] font-bold rounded-xs ${
                          canCraft
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                        }`}
                        title={canCraft ? 'Craft recipe' : 'Missing ingredients'}
                      >
                        + Craft
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {recipe.inputs.map((inp) => {
                      const have = inventory[inp.itemId] || 0;
                      const ok = have >= inp.qty;
                      return (
                        <button
                          key={inp.itemId}
                          type="button"
                          onClick={() => setInspectItemId(inp.itemId)}
                          className={`inline-flex items-center gap-1 px-1 py-0.5 text-[10px] rounded-xs border tabular-nums ${
                            ok
                              ? 'bg-emerald-950/70 border-emerald-700 text-emerald-200'
                              : 'bg-rose-950/70 border-rose-800 text-rose-200'
                          }`}
                        >
                          <ItemIcon itemId={inp.itemId} size={12} />
                          <span>
                            {inp.qty}× {ITEMS[inp.itemId]?.shortName || inp.itemId}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {inspectedSmeltRecipes.slice(0, 3).map((smelt) => (
              <div
                key={smelt.id}
                className="p-1.5 rounded-xs bg-[#261614] border border-[#7c2d12] text-[10px]"
              >
                <div className="font-semibold text-[#fb923c]">
                  Furnace / Machine ({smelt.modSuite})
                </div>
                <div className="text-[#fde68a] mt-0.5">
                  {smelt.inputQty}× {ITEMS[smelt.inputId]?.shortName || smelt.inputId}
                  {smelt.secondaryInputId
                    ? ` + ${smelt.secondaryInputQty || 1}× ${ITEMS[smelt.secondaryInputId]?.shortName || smelt.secondaryInputId}`
                    : ''}{' '}
                  → {smelt.outputQty}× {ITEMS[smelt.outputId]?.shortName || smelt.outputId}
                </div>
              </div>
            ))}

            {inspectedRituals.slice(0, 3).map((ritual) => (
              <div
                key={ritual.id}
                className="p-1.5 rounded-xs bg-[#24102b] border border-[#9333ea] text-[10px]"
              >
                <div className="font-semibold text-[#f0abfc] flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Draconic Fusion ({ritual.energyCostLabel})
                </div>
                <div className="text-[#e9d5ff] mt-0.5">
                  {ritual.chaosShardCost > 0 ? `${ritual.chaosShardCost}× Chaos Shard · ` : ''}
                  {ritual.extraReagents
                    .map((r) => `${r.qty}× ${ITEMS[r.itemId]?.shortName || r.itemId}`)
                    .join(' + ')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Classic NEI 6-Column Item Grid */}
      <div className="p-2 flex-1 overflow-y-auto">
        <div className="grid grid-cols-6 gap-1">
          {visibleItems.map((item) => {
            const owned = inventory[item.id] || 0;
            const isSelected = inspectItemId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setInspectItemId(item.id);
                  setInspectMode('recipes');
                  onSelectItem?.(item.id);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setInspectItemId(item.id);
                  setInspectMode('uses');
                }}
                title={`${item.name} (${item.modSuite || 'Minecraft'}) — Left-click: [R] Recipe · Right-click: [U] Uses`}
                className={`relative h-10 flex items-center justify-center ${
                  isSelected ? 'mc-gui-slot-selected' : 'mc-gui-slot'
                }`}
              >
                <ItemIcon itemId={item.id} size={24} />
                {owned > 0 && (
                  <span className="absolute bottom-0 right-0.5 text-[9px] font-bold text-white drop-shadow-[0_1px_1px_#000] tabular-nums">
                    {owned > 999 ? `${Math.floor(owned / 1000)}k` : owned}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer Hint */}
      <div className="px-2.5 py-1.5 border-t-2 border-[#8c8c8c] bg-[#b8b8b8] text-[10px] text-[#3f3f3f] flex items-center justify-between">
        <span>Click: [R] Recipe</span>
        <span>Right-click: [U] Uses</span>
      </div>
    </aside>
  );
};
