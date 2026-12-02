import React, { useState } from 'react';
import {
  Check,
  Cpu,
  Hammer,
  Lock,
  Pickaxe,
  Play,
  Sparkles,
  Sprout,
  Swords,
  Trees,
} from 'lucide-react';
import { normalizeToFtbJobId, PLAYER_CLASSES } from '../data/catalog';
import type {
  CharacterAppearance,
  PlayerClassId,
  WorldMapType,
} from '../types/game';

const SKIN_PRESETS = ['#f4cbb2', '#e0ac8b', '#c68863', '#8d583a', '#593622', '#fcd9b6'];
const HAIR_PRESETS = ['#1e293b', '#451a03', '#92400e', '#d97706', '#e2e8f0', '#7c2d12'];
const SHIRT_PRESETS = ['#0284c7', '#d97706', '#059669', '#dc2626', '#7c3aed', '#334155', '#0d9488'];
const PANTS_PRESETS = ['#1e293b', '#312e81', '#3f3f46', '#422006', '#0f172a', '#374151'];
const ACCENT_PRESETS = ['#22d3ee', '#10b981', '#f59e0b', '#a855f7', '#f43f5e', '#facc15'];

interface CharacterCreationModalProps {
  worldName: string;
  mapType?: WorldMapType;
  initialName: string;
  initialAppearance: CharacterAppearance;
  initialMainClass: PlayerClassId;
  initialSecondaryClass: PlayerClassId | null;
  classLocked?: boolean;
  onConfirm: (result: {
    characterName: string;
    appearance: CharacterAppearance;
    playerClass: PlayerClassId;
    secondaryClass: PlayerClassId | null;
  }) => void;
}

export const CharacterCreationModal: React.FC<CharacterCreationModalProps> = ({
  worldName,
  mapType = 'standard',
  initialName,
  initialAppearance,
  initialMainClass,
  initialSecondaryClass,
  classLocked = false,
  onConfirm,
}) => {
  const [nameDraft, setNameDraft] = useState<string>(initialName);
  const [appDraft, setAppDraft] = useState<CharacterAppearance>({ ...initialAppearance });
  const [mainClass, setMainClass] = useState<PlayerClassId>(() =>
    normalizeToFtbJobId(initialMainClass || 'crafter')
  );
  const [secondaryClass, setSecondaryClass] = useState<PlayerClassId | null>(() => {
    const normMain = normalizeToFtbJobId(initialMainClass || 'crafter');
    const normSec = initialSecondaryClass ? normalizeToFtbJobId(initialSecondaryClass) : null;
    if (normSec && normSec !== normMain) {
      return normSec;
    }
    if (initialSecondaryClass === null) return null;
    return normMain === 'miner' ? 'crafter' : 'miner';
  });

  const mainSpec =
    PLAYER_CLASSES.find((c) => c.id === normalizeToFtbJobId(mainClass)) || PLAYER_CLASSES[0];
  const secondarySpec =
    secondaryClass && normalizeToFtbJobId(secondaryClass) !== mainSpec.id
      ? PLAYER_CLASSES.find((c) => c.id === normalizeToFtbJobId(secondaryClass)) || null
      : null;

  const renderClassIcon = (id: PlayerClassId) => {
    switch (normalizeToFtbJobId(id)) {
      case 'farmer':
        return <Sprout className="w-4 h-4" />;
      case 'woodcutter':
        return <Trees className="w-4 h-4" />;
      case 'hunter':
        return <Swords className="w-4 h-4" />;
      case 'builder':
        return <Hammer className="w-4 h-4" />;
      case 'crafter':
        return <Cpu className="w-4 h-4" />;
      case 'miner':
      default:
        return <Pickaxe className="w-4 h-4" />;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normMain = normalizeToFtbJobId(mainClass);
    const normSecondary =
      secondaryClass && normalizeToFtbJobId(secondaryClass) !== normMain
        ? normalizeToFtbJobId(secondaryClass)
        : null;
    onConfirm({
      characterName: nameDraft.trim().slice(0, 28) || initialName || 'Pioneer',
      appearance: appDraft,
      playerClass: normMain,
      secondaryClass: normSecondary,
    });
  };

  // Pure FTB Minecraft has no player classes — show Character Skin & Display Name on all worlds
  const isClasslessMap = true;

  return (
    <div className="mobile-sheet-backdrop">
      <form
        onSubmit={handleSubmit}
        className="mobile-sheet-panel w-full max-w-xl mc-panel flex flex-col overflow-hidden"
      >
        <div className="mobile-sheet-handle" aria-hidden="true" />
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#323b49] bg-[#171c24] px-4 sm:px-6 py-3 shrink-0">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base sm:text-xl font-bold text-[#f3f5f8]">
                {isClasslessMap
                  ? 'Character Skin & Display Name'
                  : 'Character Creation & FTB Jobs Reborn Loadout'}
              </h2>
              <span className="border border-[#22d3ee]/45 bg-[#22d3ee]/12 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#22d3ee]">
                Joining: {worldName}
              </span>
              {mapType === 'skyblock' && (
                <span className="border border-[#10b981]/50 bg-[#10b981]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#34d399]">
                  FTB SKYBLOCK · CLASSIC 5×5 TREE ISLE · EX NIHILO · VOID RESCUE
                </span>
              )}
              {mapType === 'oneblock' && (
                <span className="border border-[#38bdf8]/50 bg-[#38bdf8]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#7dd3fc]">
                  10-PHASE ONEBLOCK · REGENERATING ORIGIN BLOCK
                </span>
              )}
            </div>
            <p className="text-xs text-[#8d9cb0] mt-0.5">
              {isClasslessMap
                ? 'Customize your 3D voxel character appearance and display name.'
                : 'Customize your 3D character and pick your 2 starting FTB Minecraft Jobs Reborn professions. You earn live Vault Coins & Job XP on every action and can swap or level all 6 FTB Jobs anytime in-game!'}
            </p>
          </div>

          {!isClasslessMap && (
            <span className="inline-flex items-center gap-1.5 border border-[#10b981]/50 bg-[#10b981]/15 px-3 py-1 font-mono text-xs font-bold text-[#34d399]">
              <Sparkles className="w-3.5 h-3.5" />
              All Classes Unlocked · Switch Anytime
            </span>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3.5 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Character Appearance & Active Multi-Class Summary */}
          <div className={`${isClasslessMap ? 'lg:col-span-12' : 'lg:col-span-5'} space-y-4`}>
            <div className="border border-[#323b49] bg-[#171c24] p-4 space-y-4">
              <div className="flex items-center gap-3.5">
                {/* 2D Voxel Character Rig Preview */}
                <div className="w-16 h-20 border border-white/20 bg-[#0b0f17] flex flex-col items-center justify-center p-1.5 shrink-0">
                  <div
                    className="w-6 h-2 rounded-t-xs"
                    style={{ backgroundColor: appDraft.hairColor }}
                  />
                  <div
                    className="w-6 h-5 relative flex items-center justify-center"
                    style={{ backgroundColor: appDraft.skinColor }}
                  >
                    <div
                      className="w-4 h-1.5"
                      style={{ backgroundColor: appDraft.accentColor }}
                    />
                  </div>
                  <div
                    className="w-8 h-5"
                    style={{ backgroundColor: appDraft.shirtColor }}
                  />
                  <div
                    className="w-6 h-4"
                    style={{ backgroundColor: appDraft.pantsColor }}
                  />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-base font-bold text-white truncate">
                    {nameDraft || initialName || 'Pioneer'}
                  </div>
                  {!isClasslessMap && (
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono font-bold border"
                        style={{
                          borderColor: mainSpec.accentColor,
                          color: mainSpec.accentColor,
                          backgroundColor: `${mainSpec.accentColor}1a`,
                        }}
                      >
                        {renderClassIcon(mainSpec.id)}
                        Main: {mainSpec.name} (100%)
                      </span>
                      {secondarySpec ? (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono font-semibold border"
                          style={{
                            borderColor: `${secondarySpec.accentColor}88`,
                            color: secondarySpec.accentColor,
                            backgroundColor: `${secondarySpec.accentColor}14`,
                          }}
                        >
                          {renderClassIcon(secondarySpec.id)}
                          2nd: {secondarySpec.name} (50%)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono text-[#94a3b8] border border-[#323b49]">
                          No 2nd Class
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-3 text-xs pt-3 border-t border-[#262e3c]">
                <div>
                  <label className="block text-[#cbd5e1] font-medium mb-1">
                    Character Display Name
                  </label>
                  <input
                    type="text"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    maxLength={28}
                    placeholder="Enter character name..."
                    className="w-full border border-[#323b49] bg-[#0f131a] px-3 py-2 text-white focus:outline-none focus:border-[#22d3ee]"
                  />
                </div>

                <div>
                  <span className="block text-[#cbd5e1] font-medium mb-1">Skin Tone</span>
                  <div className="flex flex-wrap gap-1.5">
                    {SKIN_PRESETS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAppDraft({ ...appDraft, skinColor: c })}
                        className={`w-6 h-6 border-2 cursor-pointer ${
                          appDraft.skinColor === c ? 'border-white scale-110' : 'border-black/40'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[#cbd5e1] font-medium mb-1">Hair Color</span>
                  <div className="flex flex-wrap gap-1.5">
                    {HAIR_PRESETS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAppDraft({ ...appDraft, hairColor: c })}
                        className={`w-6 h-6 border-2 cursor-pointer ${
                          appDraft.hairColor === c ? 'border-white scale-110' : 'border-black/40'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[#cbd5e1] font-medium mb-1">Tunic / Jumpsuit</span>
                  <div className="flex flex-wrap gap-1.5">
                    {SHIRT_PRESETS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAppDraft({ ...appDraft, shirtColor: c })}
                        className={`w-6 h-6 border-2 cursor-pointer ${
                          appDraft.shirtColor === c ? 'border-white scale-110' : 'border-black/40'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[#cbd5e1] font-medium mb-1">Trousers Color</span>
                  <div className="flex flex-wrap gap-1.5">
                    {PANTS_PRESETS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAppDraft({ ...appDraft, pantsColor: c })}
                        className={`w-6 h-6 border-2 cursor-pointer ${
                          appDraft.pantsColor === c ? 'border-white scale-110' : 'border-black/40'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[#cbd5e1] font-medium mb-1">Visor &amp; Accent</span>
                  <div className="flex flex-wrap gap-1.5">
                    {ACCENT_PRESETS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAppDraft({ ...appDraft, accentColor: c })}
                        className={`w-6 h-6 border-2 cursor-pointer ${
                          appDraft.accentColor === c ? 'border-white scale-110' : 'border-black/40'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Active Multi-Class Synergy Box */}
            {!isClasslessMap && (
              <div className="border border-[#323b49] bg-[#12161f] p-3.5 space-y-2 text-xs">
                <div className="font-display font-bold text-white">
                  Active Multi-Class Synergy Preview
                </div>
                <div className="space-y-1">
                  <div className="text-[#34d399] font-semibold">
                    1. Main Class — {mainSpec.name} (100% Full Power):
                  </div>
                  <p className="text-[#cbd5e1] text-[11px] leading-relaxed">
                    {mainSpec.bonuses.join(' · ')}
                  </p>
                </div>
                <div className="space-y-1 pt-1.5 border-t border-[#262e3c]">
                  <div className="text-[#38bdf8] font-semibold">
                    2. Second Class —{' '}
                    {secondarySpec ? `${secondarySpec.name} (50% Sub-Class Power)` : 'None Selected'}:
                  </div>
                  <p className="text-[#94a3b8] text-[11px] leading-relaxed">
                    {secondarySpec
                      ? secondarySpec.secondaryBonuses.join(' · ')
                      : 'Choose a Second Class on the right to gain 50% secondary passive bonuses alongside your Main Class.'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Primary & Secondary FTB Jobs Reborn Selection Cards */}
          {!isClasslessMap && (
          <div className="lg:col-span-7 space-y-3.5">
            <div className="border border-[#10b981]/40 bg-[#10b981]/10 p-3 text-xs text-[#a7f3d0]">
              <strong>Choose Your 2 Starting FTB Jobs Reborn Professions:</strong> Pick{' '}
              <strong>Job Slot 1 (Primary · 100% Perk Power)</strong> and{' '}
              <strong>Job Slot 2 (Secondary · Live Payouts + Sub-Perks)</strong>. You can switch,
              level up, and unlock a 3rd active FTB Job slot anytime in-game at Spawn Town!
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {PLAYER_CLASSES.map((cls) => {
                const isMain = cls.id === mainSpec.id;
                const isSecond = cls.id === secondarySpec?.id;
                return (
                  <div
                    key={cls.id}
                    className={`border p-3.5 flex flex-col justify-between transition-colors ${
                      isMain
                        ? 'border-[#10b981] bg-[#10b981]/14'
                        : isSecond
                        ? 'border-[#38bdf8] bg-[#38bdf8]/14'
                        : 'border-[#323b49] bg-[#171c24]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="p-2 border"
                            style={{
                              borderColor: cls.accentColor,
                              color: cls.accentColor,
                              backgroundColor: `${cls.accentColor}1a`,
                            }}
                          >
                            {renderClassIcon(cls.id)}
                          </span>
                          <div>
                            <div className="font-display text-sm font-bold text-white">
                              {cls.name}
                            </div>
                            <div
                              className="text-[11px] font-medium"
                              style={{ color: cls.accentColor }}
                            >
                              {cls.paySummary}
                            </div>
                          </div>
                        </div>
                        {isMain && (
                          <span className="inline-flex items-center gap-1 bg-[#10b981] px-2 py-0.5 text-[10px] font-mono font-bold text-[#06130e]">
                            <Check className="w-3 h-3" />
                            JOB #1
                          </span>
                        )}
                        {isSecond && (
                          <span className="inline-flex items-center gap-1 bg-[#38bdf8] px-2 py-0.5 text-[10px] font-mono font-bold text-[#06131a]">
                            <Check className="w-3 h-3" />
                            JOB #2
                          </span>
                        )}
                      </div>

                      <div className="mt-2.5 border-t border-[#262e3c] pt-2 space-y-2 text-[11px]">
                        <div>
                          <div className="font-mono text-[10px] font-bold text-[#34d399] mb-0.5">
                            FTB Job Perks &amp; Level Milestones:
                          </div>
                          <ul className="space-y-1 text-[#cbd5e1]">
                            {cls.bonuses.slice(0, 4).map((b, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <span
                                  className="mt-1.5 w-1.5 h-1.5 shrink-0"
                                  style={{ backgroundColor: cls.accentColor }}
                                />
                                <span>{b}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-[#262e3c] grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={isMain}
                        onClick={() => {
                          if (secondaryClass === cls.id) {
                            setSecondaryClass(mainClass);
                          }
                          setMainClass(cls.id);
                        }}
                        className={`py-1.5 px-2 text-[11px] font-semibold border transition-colors ${
                          isMain
                            ? 'border-[#10b981] bg-[#10b981]/25 text-[#34d399] cursor-default'
                            : 'border-[#323b49] bg-[#10141b] text-white hover:border-[#10b981] hover:bg-[#10b981] hover:text-[#06130e] cursor-pointer'
                        }`}
                      >
                        {isMain ? 'Active Job #1' : 'Set Job #1'}
                      </button>

                      <button
                        type="button"
                        disabled={isMain}
                        onClick={() => {
                          if (isMain) return;
                          setSecondaryClass(isSecond ? null : cls.id);
                        }}
                        className={`py-1.5 px-2 text-[11px] font-semibold border transition-colors ${
                          isSecond
                            ? 'border-[#38bdf8] bg-[#38bdf8]/25 text-[#7dd3fc] cursor-pointer'
                            : isMain
                            ? 'border-[#323b49] bg-[#10141b] text-[#64748b] cursor-not-allowed'
                            : 'border-[#323b49] bg-[#10141b] text-white hover:border-[#38bdf8] hover:bg-[#38bdf8] hover:text-[#06131a] cursor-pointer'
                        }`}
                      >
                        {isSecond ? 'Job #2 · Clear' : 'Set Job #2'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          )}
        </div>

        {/* Footer Confirm Action */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#323b49] bg-[#141922] px-4 sm:px-6 py-3 shrink-0">
          <div className="text-xs text-[#94a3b8]">
            {mapType === 'skyblock' ? (
              <span>
                Zero-to-Hero FTB Skyblock: Spawn on your Classic{' '}
                <strong className="text-[#34d399]">5×5 Tree Island</strong> with a{' '}
                <strong className="text-[#38bdf8]">Wooden Crook, Pebbles &amp; Sapling</strong>{' '}
                inside your pre-claimed 24×24 zone.
              </span>
            ) : mapType === 'oneblock' ? (
              <span>
                10-Phase FTB OneBlock: Mine the regenerating{' '}
                <strong className="text-[#38bdf8]">Origin Block</strong> to advance through all 10 FTB phases.
              </span>
            ) : (
              <span>
                Pure FTB Modded Survival — <strong className="text-[#34d399]">no classes</strong>, craft &amp; automate every mod freely.
              </span>
            )}
          </div>
          <button
            type="submit"
            className="bg-[#10b981] hover:bg-[#34d399] px-5 py-2.5 font-display text-xs sm:text-sm font-bold text-[#06130e] inline-flex items-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Complete Character Creation &amp; Enter Game
          </button>
        </div>
      </form>
    </div>
  );
};
