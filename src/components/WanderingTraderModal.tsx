import React from 'react';
import { Coins, Compass, ShoppingBag, X } from 'lucide-react';
import type { WanderingTraderVisitState } from '../types/game';
import { ITEMS } from '../data/catalog';

interface WanderingTraderModalProps {
  isOpen: boolean;
  onClose: () => void;
  visit: WanderingTraderVisitState | null;
  playerCoins: number;
  isCreative: boolean;
  onBuyOffer: (offerId: string) => void;
}

export const WanderingTraderModal: React.FC<WanderingTraderModalProps> = ({
  isOpen,
  onClose,
  visit,
  playerCoins,
  isCreative,
  onBuyOffer,
}) => {
  if (!isOpen || !visit) return null;

  const msLeft = Math.max(0, visit.departsAtMs - Date.now());
  const minsLeft = Math.floor(msLeft / 60_000);
  const secsLeft = Math.floor((msLeft % 60_000) / 1000);

  return (
    <div
      className="mobile-sheet-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="mobile-sheet-panel w-full max-w-xl max-h-[86dvh] flex flex-col bg-slate-900 border-t-2 sm:border-2 border-amber-500/60 sm:rounded-xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/85">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-100 leading-tight">
                Wandering Frontier Caravan
              </h2>
              <p className="text-xs text-slate-400">
                Departs in{' '}
                <span className="font-mono text-amber-300 font-semibold">
                  {minsLeft}:{secsLeft.toString().padStart(2, '0')}
                </span>
                {' · '}
                Your Coins:{' '}
                <span className="font-mono text-emerald-300 font-semibold">
                  {playerCoins.toLocaleString()}c
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
            aria-label="Close Wandering Trader"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Rotating Stock List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {visit.offers.map((offer) => {
            const item = ITEMS[offer.itemId];
            const outOfStock = offer.stock <= 0;
            const canAfford = isCreative || playerCoins >= offer.coinCost;
            return (
              <div
                key={offer.id}
                className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ backgroundColor: item?.accentColor ?? '#fbbf24' }}
                    />
                    <span className="font-semibold text-sm text-slate-100 truncate">
                      {item?.name ?? offer.itemId}
                      {offer.qty > 1 ? ` ×${offer.qty}` : ''}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">
                    {offer.tag} · Stock left:{' '}
                    <span className="font-mono text-slate-200">{offer.stock}</span>
                  </p>
                </div>

                <button
                  type="button"
                  disabled={outOfStock || !canAfford}
                  onClick={() => onBuyOffer(offer.id)}
                  className="min-h-11 px-4 rounded-lg text-sm font-bold shrink-0 flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-slate-950 transition-colors cursor-pointer"
                >
                  {outOfStock ? (
                    'Sold Out'
                  ) : (
                    <>
                      <Coins className="w-4 h-4" />
                      {offer.coinCost}c
                    </>
                  )}
                </button>
              </div>
            );
          })}
          {visit.offers.length === 0 && (
            <div className="py-10 text-center text-sm text-slate-400 flex flex-col items-center gap-2">
              <ShoppingBag className="w-6 h-6 text-slate-500" />
              All caravan wares have been claimed.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
