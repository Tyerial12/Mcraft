import React, { useState } from 'react';
import { Coins, Hammer, Package, Store, X } from 'lucide-react';
import { ITEMS } from '../data/catalog';
import {
  STARTER_TOWN_BASIC_RESOURCES,
  STARTER_TOWN_SELL_RATES,
  STARTER_TOWN_STARTER_TOOLS,
} from '../data/ftbUltimateRedesignData';
import type { ResourceItemId } from '../types/game';
import { ItemIcon } from './ItemIcon';

interface StarterTownShopModalProps {
  credits: number;
  inventory: Partial<Record<ResourceItemId, number>>;
  onBuyItem: (itemId: ResourceItemId, qty: number, totalCost: number) => void;
  onSellItem: (itemId: ResourceItemId, qty: number, totalEarned: number) => void;
  onClose: () => void;
}

export const StarterTownShopModal: React.FC<StarterTownShopModalProps> = ({
  credits,
  inventory,
  onBuyItem,
  onSellItem,
  onClose,
}) => {
  const [tab, setTab] = useState<'resources' | 'tools' | 'sell'>('resources');

  return (
    <div className="mobile-sheet-backdrop" onClick={onClose}>
      <div
        className="mobile-sheet-panel mc-gui-window max-w-3xl w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-sheet-handle" />

        {/* Classic Minecraft Window Header */}
        <div className="px-4 py-3 border-b-2 border-[#555555] bg-[#b8b8b8] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 mc-gui-slot flex items-center justify-center shrink-0">
              <Store className="w-5 h-5 text-[#fbbf24]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#222222] leading-tight truncate">
                Starter Town Shop · Basic Resources &amp; Starter Tools
              </h2>
              <p className="text-[11px] text-[#454545]">
                Coins buy early-game supplies &amp; starter tools only · All FTB Ultimate &amp; Draconic machines are crafted in survival.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="px-2.5 py-1.5 mc-gui-input flex items-center gap-1.5 text-xs font-bold text-[#fbbf24] tabular-nums">
              <Coins className="w-3.5 h-3.5" />
              <span>{credits.toLocaleString()} Coins</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="mc-gui-btn w-9 h-9 flex items-center justify-center"
              aria-label="Close Starter Town Shop"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Classic Tabs */}
        <div className="px-4 pt-3 pb-2 flex flex-wrap gap-2 bg-[#c6c6c6] border-b-2 border-[#8c8c8c]">
          <button
            type="button"
            onClick={() => setTab('resources')}
            className={`px-3.5 py-2 text-xs min-h-[40px] flex items-center gap-1.5 ${
              tab === 'resources' ? 'mc-gui-btn-primary' : 'mc-gui-btn'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            Basic Resources
          </button>
          <button
            type="button"
            onClick={() => setTab('tools')}
            className={`px-3.5 py-2 text-xs min-h-[40px] flex items-center gap-1.5 ${
              tab === 'tools' ? 'mc-gui-btn-primary' : 'mc-gui-btn'
            }`}
          >
            <Hammer className="w-3.5 h-3.5" />
            Starter Tools &amp; Stations
          </button>
          <button
            type="button"
            onClick={() => setTab('sell')}
            className={`px-3.5 py-2 text-xs min-h-[40px] flex items-center gap-1.5 ${
              tab === 'sell' ? 'mc-gui-btn-primary' : 'mc-gui-btn'
            }`}
          >
            <Coins className="w-3.5 h-3.5" />
            Sell Raw Surplus
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 bg-[#c6c6c6]">
          {tab === 'resources' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {STARTER_TOWN_BASIC_RESOURCES.map((entry) => {
                const item = ITEMS[entry.itemId];
                const owned = inventory[entry.itemId] || 0;
                const canAfford = credits >= entry.priceCoins;
                return (
                  <div
                    key={entry.itemId}
                    className="mc-gui-subpanel p-2.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-11 h-11 mc-gui-slot flex items-center justify-center shrink-0 relative">
                        <ItemIcon itemId={entry.itemId} size={28} />
                        <span className="absolute bottom-0 right-1 text-[10px] font-bold text-white drop-shadow-[0_1px_1px_#000] tabular-nums">
                          {entry.qty}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#1f1f1f] truncate">
                          {entry.qty}× {item?.name || entry.itemId}
                        </div>
                        <div className="text-[11px] text-[#454545] line-clamp-1">{entry.note}</div>
                        <div className="text-[10px] text-[#2b2b2b] font-semibold mt-0.5 tabular-nums">
                          Owned: {owned}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyItem(entry.itemId, entry.qty, entry.priceCoins)}
                      className={`px-3 py-2 text-xs min-h-[40px] shrink-0 tabular-nums ${
                        canAfford ? 'mc-gui-btn-primary' : 'mc-gui-btn'
                      }`}
                    >
                      {entry.priceCoins}c
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'tools' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {STARTER_TOWN_STARTER_TOOLS.map((entry) => {
                const item = ITEMS[entry.itemId];
                const owned = inventory[entry.itemId] || 0;
                const canAfford = credits >= entry.priceCoins;
                return (
                  <div
                    key={entry.itemId}
                    className="mc-gui-subpanel p-2.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-11 h-11 mc-gui-slot flex items-center justify-center shrink-0">
                        <ItemIcon itemId={entry.itemId} size={28} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#1f1f1f] truncate">
                          {item?.name || entry.itemId}
                        </div>
                        <div className="text-[11px] text-[#454545] line-clamp-1">{entry.note}</div>
                        <div className="text-[10px] text-[#2b2b2b] font-semibold mt-0.5 tabular-nums">
                          Owned: {owned}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyItem(entry.itemId, entry.qty, entry.priceCoins)}
                      className={`px-3 py-2 text-xs min-h-[40px] shrink-0 tabular-nums ${
                        canAfford ? 'mc-gui-btn-primary' : 'mc-gui-btn'
                      }`}
                    >
                      {entry.priceCoins}c
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'sell' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {STARTER_TOWN_SELL_RATES.map((rate) => {
                const owned = inventory[rate.itemId] || 0;
                const sell8 = Math.min(owned, 8);
                return (
                  <div
                    key={rate.itemId}
                    className="mc-gui-subpanel p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 mc-gui-slot flex items-center justify-center shrink-0">
                        <ItemIcon itemId={rate.itemId} size={24} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#1f1f1f] truncate">
                          {rate.label}
                        </div>
                        <div className="text-[11px] text-[#3f3f3f] tabular-nums">
                          {rate.unitPrice} Coins ea · Have {owned}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={owned < 1}
                        onClick={() => onSellItem(rate.itemId, 1, rate.unitPrice)}
                        className="mc-gui-btn px-2.5 py-1.5 text-[11px] min-h-[36px] tabular-nums"
                      >
                        +1
                      </button>
                      <button
                        type="button"
                        disabled={sell8 < 1}
                        onClick={() => onSellItem(rate.itemId, sell8, sell8 * rate.unitPrice)}
                        className="mc-gui-btn-primary px-2.5 py-1.5 text-[11px] min-h-[36px] tabular-nums"
                      >
                        Sell {sell8 > 0 ? sell8 : 8}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
