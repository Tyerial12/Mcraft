import React from 'react';
import { Award, CheckCircle2, Sparkles, Trash2, X } from 'lucide-react';
import type { BossId, PlacedTrophyPedestal, ResourceItemId } from '../types/game';
import { BOSS_TROPHY_AURA_LIST, BOSS_TROPHY_AURAS } from '../data/frontierExpansionData';
import { ITEMS } from '../data/catalog';

interface TrophyPedestalModalProps {
  isOpen: boolean;
  onClose: () => void;
  pedestal: PlacedTrophyPedestal | null;
  allPlacedTrophies: PlacedTrophyPedestal[];
  defeatedBossIds: BossId[];
  isCreative: boolean;
  getAvailableCount: (itemId: ResourceItemId) => number;
  onMountTrophy: (pedestalId: string, bossId: BossId | null) => void;
  onPickUpPedestal: (pedestalId: string) => void;
}

export const TrophyPedestalModal: React.FC<TrophyPedestalModalProps> = ({
  isOpen,
  onClose,
  pedestal,
  allPlacedTrophies,
  defeatedBossIds,
  isCreative,
  getAvailableCount,
  onMountTrophy,
  onPickUpPedestal,
}) => {
  if (!isOpen || !pedestal) return null;

  const currentAura = pedestal.bossId ? BOSS_TROPHY_AURAS[pedestal.bossId] : null;
  const activeElsewhere = new Set(
    allPlacedTrophies
      .filter((p) => p.id !== pedestal.id && p.bossId)
      .map((p) => p.bossId as BossId)
  );

  return (
    <div
      className="mobile-sheet-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="mobile-sheet-panel w-full max-w-xl max-h-[86dvh] flex flex-col bg-slate-900 border-t-2 sm:border-2 border-slate-700 sm:rounded-xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/85">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-100 leading-tight">
                Boss Trophy Pedestal
              </h2>
              <p className="text-xs text-slate-400">
                {currentAura
                  ? `Active Aura: ${currentAura.bonusSummary}`
                  : 'Mount any Boss Trophy for a permanent base-wide character aura'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
            aria-label="Close Trophy Pedestal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Trophy List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {BOSS_TROPHY_AURA_LIST.map((aura) => {
            const isMountedHere = pedestal.bossId === aura.bossId;
            const isMountedElsewhere = activeElsewhere.has(aura.bossId);
            const itemCount = getAvailableCount(aura.trophyItemId);
            const hasDefeated = defeatedBossIds.includes(aura.bossId);
            const canMount = isCreative || itemCount > 0 || hasDefeated;
            const trophyName = ITEMS[aura.trophyItemId]?.name ?? aura.trophyItemId;

            return (
              <div
                key={aura.bossId}
                className={`p-3 rounded-lg border flex items-center justify-between gap-3 ${
                  isMountedHere
                    ? 'bg-slate-800/90 border-amber-400/80'
                    : 'bg-slate-950/80 border-slate-800'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ backgroundColor: aura.accentHex }}
                    />
                    <span className="font-semibold text-sm text-slate-100 truncate">
                      {aura.bossName}
                    </span>
                    {isMountedHere && <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />}
                  </div>
                  <p className="text-xs text-emerald-300 mt-0.5 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    {aura.bonusSummary}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Requires {trophyName} ({itemCount} owned) or boss victory
                    {isMountedElsewhere ? ' · Already active on another pedestal' : ''}
                  </p>
                </div>

                {isMountedHere ? (
                  <button
                    type="button"
                    onClick={() => onMountTrophy(pedestal.id, null)}
                    className="min-h-11 px-3.5 rounded-lg text-xs font-bold bg-slate-700 hover:bg-slate-600 text-slate-100 shrink-0 cursor-pointer"
                  >
                    Clear
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canMount}
                    onClick={() => onMountTrophy(pedestal.id, aura.bossId)}
                    className="min-h-11 px-3.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-slate-950 shrink-0 cursor-pointer"
                  >
                    Mount
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onPickUpPedestal(pedestal.id);
              onClose();
            }}
            className="min-h-11 px-3.5 rounded-lg text-xs font-semibold bg-rose-950/80 hover:bg-rose-900 border border-rose-800/70 text-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Pick Up Pedestal
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-5 rounded-lg text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
