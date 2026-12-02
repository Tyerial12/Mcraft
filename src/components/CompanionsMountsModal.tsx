import React, { useState } from 'react';
import {
  Crosshair,
  Heart,
  PawPrint,
  Sparkles,
  Swords,
  Wind,
  X,
} from 'lucide-react';
import type {
  AmmoItemId,
  CharacterProfile,
  MountKind,
  PetKind,
  ResourceItemId,
} from '../types/game';
import {
  AMMO_ORDER,
  AMMO_SPECS,
  MOUNT_LIST,
  PET_LIST,
  getPetLevelFromXp,
} from '../data/frontierExpansionData';
import { ITEMS } from '../data/catalog';

interface CompanionsMountsModalProps {
  isOpen: boolean;
  onClose: () => void;
  character: CharacterProfile;
  isMounted: boolean;
  isCreative: boolean;
  getAvailableCount: (itemId: ResourceItemId) => number;
  onUnlockPet: (petId: PetKind) => void;
  onSelectPet: (petId: PetKind | null) => void;
  onFeedPet: (petId: PetKind) => void;
  onUnlockMount: (mountId: MountKind) => void;
  onSelectMount: (mountId: MountKind) => void;
  onToggleMount: () => void;
  onSelectAmmo: (ammoId: AmmoItemId) => void;
}

export const CompanionsMountsModal: React.FC<CompanionsMountsModalProps> = ({
  isOpen,
  onClose,
  character,
  isMounted,
  isCreative,
  getAvailableCount,
  onUnlockPet,
  onSelectPet,
  onFeedPet,
  onUnlockMount,
  onSelectMount,
  onToggleMount,
  onSelectAmmo,
}) => {
  const [tab, setTab] = useState<'pets' | 'mounts' | 'quiver'>('pets');

  if (!isOpen) return null;

  const unlockedPets = character.unlockedPets ?? [];
  const activePetId = character.activePetId ?? null;
  const petXpMap = character.petXp ?? {};
  const unlockedMounts = character.unlockedMounts ?? [];
  const activeMountId = character.activeMountId ?? null;
  const selectedAmmoId: AmmoItemId = character.selectedAmmoId ?? 'arrow';
  const treatCount = getAvailableCount('pet_treat');

  return (
    <div
      className="mobile-sheet-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="mobile-sheet-panel w-full max-w-2xl max-h-[88dvh] flex flex-col bg-slate-900 border-t-2 sm:border-2 border-slate-700 sm:rounded-xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-2.5">
            <PawPrint className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <h2 className="font-display text-base font-bold tracking-wide text-slate-100 leading-tight">
                Companions, Mounts & Quiver
              </h2>
              <p className="text-xs text-slate-400">
                Coins: <span className="text-amber-300 font-mono font-semibold">{character.credits.toLocaleString()}c</span>
                {' · '}
                Treats: <span className="text-emerald-300 font-mono font-semibold">{treatCount}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
            aria-label="Close Companions & Mounts"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-3 border-b border-slate-800 bg-slate-950/50">
          <button
            type="button"
            onClick={() => setTab('pets')}
            className={`min-h-11 flex items-center justify-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer border-b-2 ${
              tab === 'pets'
                ? 'border-amber-400 text-amber-300 bg-slate-900/80'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <PawPrint className="w-4 h-4" />
            Pets ({unlockedPets.length}/4)
          </button>
          <button
            type="button"
            onClick={() => setTab('mounts')}
            className={`min-h-11 flex items-center justify-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer border-b-2 ${
              tab === 'mounts'
                ? 'border-sky-400 text-sky-300 bg-slate-900/80'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Wind className="w-4 h-4" />
            Mounts ({unlockedMounts.length}/4)
          </button>
          <button
            type="button"
            onClick={() => setTab('quiver')}
            className={`min-h-11 flex items-center justify-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer border-b-2 ${
              tab === 'quiver'
                ? 'border-emerald-400 text-emerald-300 bg-slate-900/80'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Crosshair className="w-4 h-4" />
            Quiver
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {tab === 'pets' &&
            PET_LIST.map((pet) => {
              const unlocked = isCreative || unlockedPets.includes(pet.id);
              const isActive = activePetId === pet.id;
              const xp = petXpMap[pet.id] ?? 0;
              const level = getPetLevelFromXp(xp);
              const scaledDamage = Math.round(pet.baseAttackDamage * (1 + (level - 1) * 0.12));
              const canAffordCoins = isCreative || character.credits >= pet.unlockCoinCost;
              const canAffordItems =
                isCreative ||
                pet.unlockInputs.every((inp) => getAvailableCount(inp.itemId) >= inp.qty);
              const canUnlock = canAffordCoins && canAffordItems;

              return (
                <div
                  key={pet.id}
                  className={`p-3.5 rounded-lg border transition-colors ${
                    isActive
                      ? 'bg-slate-800/90 border-amber-400/80'
                      : 'bg-slate-950/75 border-slate-800'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-sm inline-block shrink-0"
                          style={{ backgroundColor: pet.accentColor }}
                        />
                        <h3 className="font-display text-base font-bold text-slate-100">
                          {pet.name}
                        </h3>
                        {unlocked && (
                          <span className="text-xs font-mono text-amber-300 font-semibold">
                            Lv.{level}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{pet.roleLabel}</p>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-mono text-slate-300">
                      <Swords className="w-3.5 h-3.5 text-rose-400" />
                      {scaledDamage} DMG
                    </div>
                  </div>

                  <p className="text-xs text-emerald-300 mt-2 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    {pet.passiveBonusText}
                  </p>

                  {unlocked ? (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectPet(isActive ? null : pet.id)}
                        className={`min-h-11 px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-slate-700 hover:bg-slate-600 text-slate-100'
                            : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        }`}
                      >
                        {isActive ? 'Dismiss Pet' : 'Summon Pet'}
                      </button>
                      <button
                        type="button"
                        disabled={!isCreative && treatCount < 1}
                        onClick={() => onFeedPet(pet.id)}
                        className="min-h-11 px-3.5 rounded-lg text-sm font-semibold bg-emerald-600/90 hover:bg-emerald-500 disabled:opacity-45 disabled:cursor-not-allowed text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Heart className="w-4 h-4" />
                        Feed Treat (+120 XP)
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs text-slate-300 space-y-0.5">
                        <div>
                          Cost:{' '}
                          <span className={canAffordCoins ? 'text-amber-300' : 'text-rose-400'}>
                            {pet.unlockCoinCost}c
                          </span>
                          {pet.unlockInputs.map((inp) => {
                            const have = getAvailableCount(inp.itemId);
                            const name = ITEMS[inp.itemId]?.shortName ?? inp.itemId;
                            return (
                              <span
                                key={inp.itemId}
                                className={`ml-2 ${have >= inp.qty ? 'text-slate-300' : 'text-rose-400'}`}
                              >
                                {name} {have}/{inp.qty}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canUnlock}
                        onClick={() => onUnlockPet(pet.id)}
                        className="min-h-11 px-4 rounded-lg text-sm font-semibold bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 transition-colors cursor-pointer"
                      >
                        Tame Companion
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

          {tab === 'mounts' && (
            <>
              {activeMountId && (
                <div className="p-3 rounded-lg bg-sky-950/60 border border-sky-700/70 flex items-center justify-between gap-3">
                  <div className="text-xs text-sky-200">
                    Active Steed:{' '}
                    <span className="font-bold text-white">
                      {MOUNT_LIST.find((m) => m.id === activeMountId)?.name}
                    </span>
                    <div className="text-slate-400 mt-0.5">
                      Press <span className="font-mono text-slate-200">H</span> on desktop or tap the quick Mount toggle in the HUD.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleMount();
                      onClose();
                    }}
                    className={`min-h-11 px-4 rounded-lg text-sm font-bold shrink-0 cursor-pointer ${
                      isMounted
                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                        : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                    }`}
                  >
                    {isMounted ? 'Dismount' : 'Ride Now'}
                  </button>
                </div>
              )}

              {MOUNT_LIST.map((mount) => {
                const unlocked = isCreative || unlockedMounts.includes(mount.id);
                const isSelected = activeMountId === mount.id;
                const canAffordCoins = isCreative || character.credits >= mount.unlockCoinCost;
                const canAffordItems =
                  isCreative ||
                  mount.unlockInputs.every((inp) => getAvailableCount(inp.itemId) >= inp.qty);
                const canUnlock = canAffordCoins && canAffordItems;

                return (
                  <div
                    key={mount.id}
                    className={`p-3.5 rounded-lg border transition-colors ${
                      isSelected
                        ? 'bg-slate-800/90 border-sky-400/80'
                        : 'bg-slate-950/75 border-slate-800'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-sm inline-block shrink-0"
                            style={{ backgroundColor: mount.accentColor }}
                          />
                          <h3 className="font-display text-base font-bold text-slate-100">
                            {mount.name}
                          </h3>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{mount.roleLabel}</p>
                      </div>
                      <div className="text-xs font-mono text-sky-300">
                        {Math.round((mount.speedMultiplier - 1) * 100)}% SPD ·{' '}
                        {Math.round((mount.jumpMultiplier - 1) * 100)}% JMP
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 mt-2">{mount.bonusText}</p>

                    {unlocked ? (
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectMount(mount.id)}
                          className={`min-h-11 px-4 rounded-lg text-sm font-semibold cursor-pointer ${
                            isSelected
                              ? 'bg-sky-600 text-white'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                          }`}
                        >
                          {isSelected ? 'Selected Steed' : 'Set Active Steed'}
                        </button>
                      </div>
                    ) : (
                      <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-slate-300">
                          Cost:{' '}
                          <span className={canAffordCoins ? 'text-amber-300' : 'text-rose-400'}>
                            {mount.unlockCoinCost}c
                          </span>
                          {mount.unlockInputs.map((inp) => {
                            const have = getAvailableCount(inp.itemId);
                            const name = ITEMS[inp.itemId]?.shortName ?? inp.itemId;
                            return (
                              <span
                                key={inp.itemId}
                                className={`ml-2 ${have >= inp.qty ? 'text-slate-300' : 'text-rose-400'}`}
                              >
                                {name} {have}/{inp.qty}
                              </span>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          disabled={!canUnlock}
                          onClick={() => onUnlockMount(mount.id)}
                          className="min-h-11 px-4 rounded-lg text-sm font-semibold bg-sky-400 hover:bg-sky-300 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 transition-colors cursor-pointer"
                        >
                          Unlock Mount
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}

          {tab === 'quiver' && (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-400">
                Select which ammo type your Bows, Crossbows, and Flux Railgun draw first. If empty,
                your quiver automatically falls back to any available ammo in your Bag or Vault.
              </p>
              {AMMO_ORDER.map((ammoId) => {
                const spec = AMMO_SPECS[ammoId];
                const count = getAvailableCount(ammoId);
                const selected = selectedAmmoId === ammoId;
                return (
                  <button
                    key={ammoId}
                    type="button"
                    onClick={() => onSelectAmmo(ammoId)}
                    className={`w-full min-h-14 p-3 rounded-lg border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-slate-800 border-emerald-400'
                        : 'bg-slate-950/75 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-sm inline-block"
                          style={{ backgroundColor: spec.color }}
                        />
                        <span className="font-semibold text-sm text-slate-100">{spec.name}</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {Math.round(spec.damageMultiplier * 100)}% Damage
                        {spec.speedBonus > 0 ? ` · +${spec.speedBonus} Velocity` : ''}
                        {spec.chillsTarget ? ' · Chills Target' : ''}
                      </p>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-sm font-bold text-slate-100">
                        {isCreative ? 'INF' : count}
                      </div>
                      <div className="text-[11px] text-emerald-400">
                        {selected ? 'Active' : 'Select'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
