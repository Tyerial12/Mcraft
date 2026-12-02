import React, { useMemo, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Lock, Search, X } from 'lucide-react';
import { ITEMS } from '../data/catalog';
import type { ResourceItemId } from '../types/game';
import { ItemIcon } from './ItemIcon';

interface PrivateTownVaultModalProps {
  ownerName: string;
  vaultInventory: Partial<Record<ResourceItemId, number>>;
  playerInventory: Partial<Record<ResourceItemId, number>>;
  onDeposit: (itemId: ResourceItemId, qty: number) => void;
  onWithdraw: (itemId: ResourceItemId, qty: number) => void;
  onClose: () => void;
}

export const PrivateTownVaultModal: React.FC<PrivateTownVaultModalProps> = ({
  ownerName,
  vaultInventory,
  playerInventory,
  onDeposit,
  onWithdraw,
  onClose,
}) => {
  const [search, setSearch] = useState('');

  const vaultEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (Object.entries(vaultInventory) as [ResourceItemId, number][])
      .filter(([id, qty]) => {
        if (!qty || qty <= 0) return false;
        if (!q) return true;
        const meta = ITEMS[id];
        return (meta?.name || id).toLowerCase().includes(q) || id.toLowerCase().includes(q);
      })
      .sort((a, b) => b[1] - a[1]);
  }, [vaultInventory, search]);

  const bagEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (Object.entries(playerInventory) as [ResourceItemId, number][])
      .filter(([id, qty]) => {
        if (!qty || qty <= 0) return false;
        if (!q) return true;
        const meta = ITEMS[id];
        return (meta?.name || id).toLowerCase().includes(q) || id.toLowerCase().includes(q);
      })
      .sort((a, b) => b[1] - a[1]);
  }, [playerInventory, search]);

  const totalVaultStacks = vaultEntries.length;
  const totalVaultItems = vaultEntries.reduce((acc, [, q]) => acc + q, 0);

  return (
    <div className="mobile-sheet-backdrop" onClick={onClose}>
      <div
        className="mobile-sheet-panel mc-gui-window max-w-4xl w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-sheet-handle" />

        {/* Classic Double-Chest Header */}
        <div className="px-4 py-3 border-b-2 border-[#555555] bg-[#b8b8b8] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 mc-gui-slot flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-[#c084fc]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#1f1f1f] truncate">
                Personal Town Vault Chest · {ownerName}
              </h2>
              <p className="text-[11px] font-semibold text-[#4c1d95]">
                Private Per-Player Storage · Only YOU can see or access items stored here — completely hidden from all other players!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mc-gui-btn w-9 h-9 flex items-center justify-center shrink-0"
            aria-label="Close Personal Town Vault"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search + Stats Bar */}
        <div className="px-4 py-2 bg-[#c0c0c0] border-b-2 border-[#8c8c8c] flex flex-wrap items-center justify-between gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-[#9ca3af] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter vault or backpack..."
              className="mc-gui-input w-full pl-8 pr-2.5 py-1.5 text-xs outline-none"
            />
          </div>
          <div className="text-xs font-bold text-[#333333] tabular-nums">
            {totalVaultStacks} unique stacks · {totalVaultItems.toLocaleString()} items secured privately
          </div>
        </div>

        {/* Dual Pane: Top = Personal Private Vault Chest, Bottom = Player Inventory */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#c6c6c6]">
          {/* Vault Chest */}
          <div className="mc-gui-subpanel p-3 flex flex-col min-h-[260px]">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#7a7a7a]">
              <span className="text-xs font-bold text-[#1f1f1f] flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#6d28d9]" />
                Your Private Vault Chest
              </span>
              <span className="text-[10px] font-semibold text-[#454545]">Click to Withdraw</span>
            </div>

            {vaultEntries.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-xs text-[#4b4b4b]">
                <Lock className="w-7 h-7 text-[#6b7280] mb-1.5" />
                <div className="font-bold text-[#2b2b2b]">Your Personal Vault is empty</div>
                <div className="text-[11px] max-w-[220px] mt-0.5">
                  Deposit items from your backpack on the right. Other players opening this chest see only their own items.
                </div>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-0.5">
                {vaultEntries.map(([itemId, qty]) => {
                  const meta = ITEMS[itemId];
                  return (
                    <div
                      key={itemId}
                      className="flex items-center justify-between gap-2 bg-[#c8c8c8] border border-[#737373] px-2 py-1.5 rounded-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-9 h-9 mc-gui-slot flex items-center justify-center shrink-0">
                          <ItemIcon itemId={itemId} size={22} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#1c1c1c] truncate">
                            {meta?.name || itemId}
                          </div>
                          <div className="text-[10px] text-[#444444] tabular-nums">
                            Stored: {qty.toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onWithdraw(itemId, 1)}
                          className="mc-gui-btn px-2 py-1 text-[10px] min-h-[32px]"
                        >
                          -1
                        </button>
                        {qty >= 16 && (
                          <button
                            type="button"
                            onClick={() => onWithdraw(itemId, 16)}
                            className="mc-gui-btn px-2 py-1 text-[10px] min-h-[32px]"
                          >
                            -16
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onWithdraw(itemId, qty)}
                          className="mc-gui-btn-primary px-2 py-1 text-[10px] min-h-[32px] flex items-center gap-1"
                        >
                          <ArrowUpFromLine className="w-3 h-3" />
                          All
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Player Backpack */}
          <div className="mc-gui-subpanel p-3 flex flex-col min-h-[260px]">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#7a7a7a]">
              <span className="text-xs font-bold text-[#1f1f1f]">Your Backpack</span>
              <span className="text-[10px] font-semibold text-[#454545]">Click to Deposit</span>
            </div>

            {bagEntries.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-xs text-[#4b4b4b] py-8">
                No matching items in your backpack.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-0.5">
                {bagEntries.map(([itemId, qty]) => {
                  const meta = ITEMS[itemId];
                  return (
                    <div
                      key={itemId}
                      className="flex items-center justify-between gap-2 bg-[#c8c8c8] border border-[#737373] px-2 py-1.5 rounded-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-9 h-9 mc-gui-slot flex items-center justify-center shrink-0">
                          <ItemIcon itemId={itemId} size={22} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#1c1c1c] truncate">
                            {meta?.name || itemId}
                          </div>
                          <div className="text-[10px] text-[#444444] tabular-nums">
                            In Bag: {qty.toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onDeposit(itemId, 1)}
                          className="mc-gui-btn px-2 py-1 text-[10px] min-h-[32px]"
                        >
                          +1
                        </button>
                        {qty >= 16 && (
                          <button
                            type="button"
                            onClick={() => onDeposit(itemId, 16)}
                            className="mc-gui-btn px-2 py-1 text-[10px] min-h-[32px]"
                          >
                            +16
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeposit(itemId, qty)}
                          className="mc-gui-btn-primary px-2 py-1 text-[10px] min-h-[32px] flex items-center gap-1"
                        >
                          <ArrowDownToLine className="w-3 h-3" />
                          All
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
    </div>
  );
};
