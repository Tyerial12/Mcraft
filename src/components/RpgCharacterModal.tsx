import React, { useState } from 'react';
import {
  BookOpen,
  Flame,
  Gift,
  LayoutGrid,
  RotateCcw,
  Shield,
  Sparkles,
  Sword,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { ITEMS } from '../data/catalog';
import { FtbGearArtwork } from './FtbGearArtwork';
import {
  getEquipmentItemSpec,
  getEquippedSlots,
  getGearDurabilityStatus,
  hasEquippedOrCarriedItem,
} from '../data/equipmentSlots';
import {
  computeDerivedRpgStats,
  ELIXIR_SPECS,
  getGearRaritySpec,
  RPG_SKILL_TREE,
  RPG_SPELLS,
  RUNIC_ENCHANTS,
  SPELL_LIST,
  TINKERS_MODIFIERS,
} from '../data/rpgFtbData';
import type {
  ActiveCombatBuff,
  CharacterProfile,
  ElixirId,
  LootBagRarity,
  ResourceItemId,
  SkillBranch,
  SkillNodeId,
  SpellId,
} from '../types/game';

interface Props {
  character: CharacterProfile;
  storageInventory: Partial<Record<ResourceItemId, number>>;
  activeBuffs: ActiveCombatBuff[];
  onAllocateSkill: (nodeId: SkillNodeId) => void;
  onRespecSkills: () => void;
  onEquipSpellSlot: (slotIndex: number, spellId: SpellId | null) => void;
  onDrinkElixir: (elixirId: ElixirId) => void;
  onUseXpTome: () => void;
  onOpenLootBag: (rarity: LootBagRarity) => void;
  onOpenGameHub?: () => void;
  onOpenGuards?: () => void;
  onClose: () => void;
}

type RpgTab = 'skills' | 'spells' | 'gear' | 'bags';

const BRANCH_META: Record<
  SkillBranch,
  { label: string; subtitle: string; color: string; icon: React.ReactNode }
> = {
  combat: {
    label: 'Combat Mastery',
    subtitle: 'Melee damage, health, crit & defense',
    color: '#f97316',
    icon: <Sword className="w-4 h-4" />,
  },
  arcane: {
    label: 'Arcane Arts',
    subtitle: 'Mana pool, regen, spell power & haste',
    color: '#38bdf8',
    icon: <Sparkles className="w-4 h-4" />,
  },
  industry: {
    label: 'Foundry Engineering',
    subtitle: 'Ore fortune, XP rate, elixirs & coins',
    color: '#f59e0b',
    icon: <Wrench className="w-4 h-4" />,
  },
};

const SLOT_KEYS = ['Z', 'X', 'C', 'V'];

export const RpgCharacterModal: React.FC<Props> = ({
  character,
  storageInventory,
  activeBuffs,
  onAllocateSkill,
  onRespecSkills,
  onEquipSpellSlot,
  onDrinkElixir,
  onUseXpTome,
  onOpenLootBag,
  onOpenGameHub,
  onOpenGuards,
  onClose,
}) => {
  const [tab, setTab] = useState<RpgTab>('skills');
  const [selectedSpell, setSelectedSpell] = useState<SpellId>(
    character.unlockedSpellIds?.[0] || 'arcane_bolt'
  );

  const stats = computeDerivedRpgStats(character, activeBuffs);

  const skillPoints = character.skillPoints ?? 0;
  const nextLevelXp = Math.max(180, (character.level || 1) * 180);
  const xpPct = Math.max(0, Math.min(100, Math.round(((character.xp || 0) / nextLevelXp) * 100)));
  const totalSpentPoints = Object.values(character.allocatedSkills || {}).reduce(
    (sum, r) => sum + (r || 0),
    0
  );

  const unlockedSpells = new Set<SpellId>(character.unlockedSpellIds || ['arcane_bolt']);
  const equippedSpells =
    Array.isArray(character.equippedSpells) && character.equippedSpells.length === 4
      ? character.equippedSpells
      : ['arcane_bolt', null, null, null];
  const weaponRarity = getGearRaritySpec(character.weaponRarity);
  const armorRarity = getGearRaritySpec(character.armorRarity);

  const getCount = (id: ResourceItemId) =>
    (character.inventory[id] || 0) + (storageInventory[id] || 0);

  return (
    <div className="mobile-sheet-backdrop" onClick={onClose}>
      <div
        className="mobile-sheet-panel max-w-5xl flex flex-col overflow-hidden bg-[#0d1118] border border-[#2a3446] text-[#f3f5f8]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-sheet-handle" aria-hidden="true" />
        {/* Header with XP Progress & Quick Hub Navigation */}
        <div className="px-4 sm:px-6 py-3 sm:py-3.5 border-b border-[#232c3b] bg-[#121824] flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-lg bg-[#1d1630] border border-[#a855f7]/45 flex items-center justify-center text-[#c084fc] shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h2 className="font-display text-base sm:text-lg font-bold tracking-tight truncate">
                  RPG Skills &amp; Character
                </h2>
                <span
                  className={`font-mono text-xs font-bold tabular-nums ${
                    skillPoints > 0 ? 'text-[#fbbf24]' : 'text-[#94a3b8]'
                  }`}
                >
                  {skillPoints} Skill {skillPoints === 1 ? 'Point' : 'Points'} Available
                </span>
              </div>
              <div className="mt-1 flex items-center gap-3 max-w-md">
                <div className="flex-1 h-1.5 rounded-full bg-[#0a0e16] border border-[#242e40] overflow-hidden">
                  <div
                    className="h-full bg-[#a855f7] transition-all duration-150"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
                <span className="text-[11px] font-mono text-[#94a3b8] tabular-nums shrink-0">
                  Lv.{character.level} · {character.xp}/{nextLevelXp} XP
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenGuards && (
              <button
                type="button"
                onClick={onOpenGuards}
                className="min-h-[44px] px-3 rounded-lg bg-[#18202e] hover:bg-[#222d40] border border-[#2d384c] text-xs font-semibold text-[#c084fc] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Shield className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Guards</span>
              </button>
            )}
            {onOpenGameHub && (
              <button
                type="button"
                onClick={onOpenGameHub}
                className="min-h-[44px] px-3 rounded-lg bg-[#18202e] hover:bg-[#222d40] border border-[#2d384c] text-xs font-semibold text-[#cbd5e1] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <LayoutGrid className="w-4 h-4 text-[#22d3ee] shrink-0" />
                <span>Hub</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close RPG panel"
              className="min-h-[44px] min-w-[44px] rounded-lg bg-[#18202e] hover:bg-[#222d40] border border-[#2d384c] flex items-center justify-center text-[#cbd5e1] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Clean Unboxed Derived Stat Strip */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#0b0f17] border-b border-[#1e2736] grid grid-cols-3 sm:grid-cols-6 gap-x-4 gap-y-2 text-xs tabular-nums shrink-0">
          <div>
            <div className="text-[11px] text-[#8d9cb0]">Max HP</div>
            <div className="font-mono font-bold text-[#fb7185]">{stats.maxHealth}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#8d9cb0]">Max Mana</div>
            <div className="font-mono font-bold text-[#38bdf8]">
              {stats.maxMana} <span className="text-[10px] text-[#64748b]">+{stats.manaRegenPerSec.toFixed(1)}/s</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#8d9cb0]">Melee Power</div>
            <div className="font-mono font-bold text-[#fbbf24]">
              {Math.round(stats.meleeDamageMultiplier * 100)}%
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#8d9cb0]">Spell Power</div>
            <div className="font-mono font-bold text-[#c084fc]">
              {Math.round(stats.spellPowerMultiplier * 100)}%
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#8d9cb0]">Damage Reduction</div>
            <div className="font-mono font-bold text-[#34d399]">
              +{Math.round(stats.extraDamageReduction * 100)}%
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#8d9cb0]">Crit / Ore Luck</div>
            <div className="font-mono font-bold text-[#22d3ee]">
              {Math.round(stats.critChance * 100)}% / +{Math.round(stats.bonusOreDropChance * 100)}%
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-[#1e2736] bg-[#101520] flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          {(
            [
              {
                id: 'skills',
                label: skillPoints > 0 ? `Skill Tree (+${skillPoints})` : 'Skill Tree',
                icon: <Zap className="w-4 h-4" />,
              },
              { id: 'spells', label: 'Spells & Bar', icon: <Flame className="w-4 h-4" /> },
              { id: 'gear', label: 'Gear & Elixirs', icon: <Shield className="w-4 h-4" /> },
              { id: 'bags', label: 'Loot Bags', icon: <Gift className="w-4 h-4" /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[44px] px-4 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shrink-0 whitespace-nowrap border transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-[#a855f7]/20 border-[#a855f7]/70 text-[#f3e8ff]'
                  : 'bg-[#141a24] border-[#263042] text-[#94a3b8] hover:text-white hover:border-[#3b4963]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-4 sm:p-6 space-y-5">
          {tab === 'skills' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#9aa8bc]">
                  Earn +1 Skill Point every level up. Invested: {totalSpentPoints} ranks ·
                  Available: <strong className="text-[#fbbf24]">{skillPoints}</strong>
                </p>
                <button
                  type="button"
                  onClick={onRespecSkills}
                  disabled={totalSpentPoints === 0}
                  className="min-h-[40px] px-3.5 rounded-lg bg-[#161d29] hover:bg-[#1f293b] disabled:opacity-40 border border-[#2d384c] text-xs font-semibold text-[#cbd5e1] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Respec All (250 Coins)
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(['combat', 'arcane', 'industry'] as SkillBranch[]).map((branch) => {
                  const meta = BRANCH_META[branch];
                  const nodes = RPG_SKILL_TREE.filter((n) => n.branch === branch);
                  const branchRanks = nodes.reduce(
                    (sum, n) => sum + (character.allocatedSkills?.[n.id] || 0),
                    0
                  );
                  const branchMax = nodes.reduce((sum, n) => sum + n.maxRank, 0);
                  return (
                    <div
                      key={branch}
                      className="bg-[#121824] border border-[#253042] rounded-xl p-4 flex flex-col gap-3"
                    >
                      <div className="pb-2.5 border-b border-[#1f2938]">
                        <div className="flex items-center justify-between gap-2">
                          <div
                            className="flex items-center gap-2 font-display font-bold text-sm"
                            style={{ color: meta.color }}
                          >
                            {meta.icon}
                            <span>{meta.label}</span>
                          </div>
                          <span className="font-mono text-xs text-[#94a3b8] tabular-nums">
                            {branchRanks}/{branchMax}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#7f8ea3] mt-0.5">{meta.subtitle}</div>
                      </div>

                      <div className="space-y-3">
                        {nodes.map((node) => {
                          const rank = character.allocatedSkills?.[node.id] || 0;
                          const maxed = rank >= node.maxRank;
                          const prereqNode = node.requires
                            ? RPG_SKILL_TREE.find((x) => x.id === node.requires)
                            : null;
                          const prereqMet =
                            !node.requires || (character.allocatedSkills?.[node.requires] || 0) >= 1;
                          const canUpgrade = !maxed && prereqMet && skillPoints > 0;
                          return (
                            <div
                              key={node.id}
                              className={`rounded-lg p-3 border flex flex-col gap-2 transition-colors ${
                                maxed
                                  ? 'bg-[#101c1a] border-[#10b981]/40'
                                  : canUpgrade
                                  ? 'bg-[#151c2a] border-[#38bdf8]/45'
                                  : 'bg-[#0e131d] border-[#202938]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-semibold text-[#f3f5f8]">
                                  {node.name}
                                </span>
                                <span className="text-xs font-mono text-[#fbbf24] tabular-nums">
                                  {rank}/{node.maxRank}
                                </span>
                              </div>

                              {/* Visual Segmented Rank Bar */}
                              <div className="flex items-center gap-1">
                                {Array.from({ length: node.maxRank }).map((_, idx) => (
                                  <div
                                    key={idx}
                                    className="h-1.5 flex-1 rounded-xs transition-colors"
                                    style={{
                                      backgroundColor:
                                        idx < rank ? meta.color : 'rgba(148, 163, 184, 0.18)',
                                    }}
                                  />
                                ))}
                              </div>

                              <p className="text-xs text-[#94a3b8] leading-relaxed">
                                {node.description}
                              </p>

                              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                                <span className="text-[#7dd3fc]">{node.bonusPerRankLabel}</span>
                                {prereqNode && !prereqMet && (
                                  <span className="text-[#f59e0b]">Needs {prereqNode.name}</span>
                                )}
                              </div>

                              <button
                                type="button"
                                disabled={!canUpgrade}
                                onClick={() => onAllocateSkill(node.id)}
                                className={`min-h-[40px] w-full rounded-lg text-xs font-bold transition-colors ${
                                  maxed
                                    ? 'bg-[#10b981]/15 text-[#34d399] border border-[#10b981]/40 cursor-default'
                                    : canUpgrade
                                    ? 'bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#08121a] cursor-pointer'
                                    : 'bg-[#161d29] text-[#64748b] border border-[#242e40] cursor-not-allowed'
                                }`}
                              >
                                {maxed
                                  ? 'Maxed Out'
                                  : !prereqMet && prereqNode
                                  ? `Unlock ${prereqNode.name} First`
                                  : skillPoints <= 0
                                  ? 'Level Up for Skill Point'
                                  : 'Upgrade (+1 Rank)'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'spells' && (
            <div className="space-y-5">
              <div className="bg-[#121824] border border-[#253042] rounded-xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="font-display text-sm font-bold text-[#f3f5f8]">
                    Active 4-Slot Spell Bar
                  </span>
                  <span className="font-mono text-xs text-[#94a3b8]">
                    Cast with keys Z · X · C · V or tap the HUD bar
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {SLOT_KEYS.map((keyLabel, idx) => {
                    const boundId = equippedSpells[idx] as SpellId | null;
                    const boundSpell = boundId ? RPG_SPELLS[boundId] : null;
                    return (
                      <div
                        key={keyLabel}
                        className="bg-[#0d1118] border border-[#263042] rounded-lg p-3 flex flex-col justify-between gap-2.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-bold text-[#38bdf8]">
                            Slot {keyLabel}
                          </span>
                          {boundSpell && (
                            <button
                              type="button"
                              onClick={() => onEquipSpellSlot(idx, null)}
                              className="text-[#94a3b8] hover:text-[#fb7185] text-[11px] cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                        <div className="text-xs font-semibold text-[#f3f5f8] min-h-[20px]">
                          {boundSpell ? boundSpell.name : 'Empty Slot'}
                        </div>
                        <button
                          type="button"
                          disabled={!unlockedSpells.has(selectedSpell)}
                          onClick={() => onEquipSpellSlot(idx, selectedSpell)}
                          className="min-h-[40px] rounded-lg bg-[#38bdf8] hover:bg-[#7dd3fc] disabled:bg-[#161d29] disabled:text-[#64748b] text-xs font-bold text-[#08121a] cursor-pointer disabled:cursor-not-allowed"
                        >
                          Bind Selected
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {SPELL_LIST.map((sp) => {
                  const unlocked = unlockedSpells.has(sp.id);
                  const isSel = selectedSpell === sp.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => setSelectedSpell(sp.id)}
                      className={`text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                        isSel
                          ? 'bg-[#172030] border-[#38bdf8]'
                          : 'bg-[#121824] border-[#253042] hover:border-[#3b4963]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-display font-bold text-sm"
                          style={{ color: sp.colorHex }}
                        >
                          {sp.name}
                        </span>
                        <span
                          className={`text-[11px] font-mono ${
                            unlocked ? 'text-[#34d399]' : 'text-[#94a3b8]'
                          }`}
                        >
                          {unlocked ? 'Unlocked' : 'Runic Infuser'}
                        </span>
                      </div>
                      <p className="text-xs text-[#9aa8bc] mt-1.5 leading-relaxed">
                        {sp.description}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] font-mono text-[#7f8ea3] tabular-nums">
                        <span>{sp.manaCost} Mana</span>
                        <span aria-hidden="true">·</span>
                        <span>{sp.cooldownSec}s CD</span>
                        {sp.basePower > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Power {sp.basePower}</span>
                          </>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#94a3b8]">
                Unlock additional spells at a placed{' '}
                <strong className="text-[#c084fc]">Runic Infuser</strong> machine.
              </p>
            </div>
          )}

          {tab === 'gear' && (
            <div className="space-y-5">
              {/* All 9 Equipped Gear Slots Overview */}
              {(() => {
                const eq = getEquippedSlots(character);
                const backId: ResourceItemId | null =
                  character.backEquipment && character.backEquipment !== 'none'
                    ? (character.backEquipment as ResourceItemId)
                    : null;
                const slotCards: { key: string; label: string; itemId: ResourceItemId | null }[] = [
                  { key: 'helmet', label: 'Helmet', itemId: eq.helmet || null },
                  { key: 'chestplate', label: 'Chestplate', itemId: eq.chestplate || null },
                  { key: 'leggings', label: 'Leggings', itemId: eq.leggings || null },
                  { key: 'boots', label: 'Boots', itemId: eq.boots || null },
                  { key: 'weapon', label: 'Weapon', itemId: eq.weapon || null },
                  { key: 'offhand', label: 'Offhand', itemId: eq.offhand || null },
                  { key: 'ring1', label: 'Ring / Charm 1', itemId: eq.ring1 || null },
                  { key: 'ring2', label: 'Ring / Charm 2', itemId: eq.ring2 || null },
                  { key: 'back', label: 'Back Flight Gear', itemId: backId },
                ];
                return (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#94a3b8]">
                        Currently Equipped Items
                      </span>
                      <span className="font-mono text-xs text-[#38bdf8] tabular-nums">
                        {slotCards.filter((s) => Boolean(s.itemId)).length}/9 Equipped
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {slotCards.map((slot) => {
                        const meta = slot.itemId ? ITEMS[slot.itemId] : null;
                        const spec = getEquipmentItemSpec(slot.itemId);
                        const dur = getGearDurabilityStatus(character, slot.itemId);
                        return (
                          <div
                            key={slot.key}
                            className={`rounded-xl border p-2.5 flex items-center gap-2.5 ${
                              slot.itemId
                                ? 'bg-[#121824] border-[#38bdf8]/45'
                                : 'bg-[#0c111b] border-dashed border-[#253042]'
                            }`}
                          >
                            <div className="w-9 h-9 rounded-lg bg-[#090d14] border border-[#253042] flex items-center justify-center shrink-0">
                              {slot.itemId ? (
                                <FtbGearArtwork
                                  visual={{ category: 'item', itemId: slot.itemId }}
                                  size={26}
                                />
                              ) : (
                                <Shield className="w-4 h-4 text-[#475569]" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="text-[10px] font-mono uppercase tracking-wider text-[#94a3b8]">
                                {slot.label}
                              </div>
                              <div
                                className={`text-xs font-semibold truncate ${
                                  slot.itemId ? 'text-white' : 'text-[#64748b]'
                                }`}
                              >
                                {meta?.name || (slot.itemId ?? 'Empty')}
                              </div>
                              {spec?.shortBonus && (
                                <div className="text-[10px] text-[#7dd3fc] truncate">
                                  {spec.shortBonus}
                                </div>
                              )}
                              {slot.itemId && (dur.hasDurability || dur.poweredByFe) && (
                                <div className="w-full h-1 rounded-full bg-[#070b12] overflow-hidden mt-1">
                                  <div
                                    className="h-full"
                                    style={{
                                      width: `${dur.poweredByFe ? 100 : dur.percent}%`,
                                      backgroundColor: dur.barColorHex,
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Gear Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-[#121824] border border-[#253042] rounded-xl p-4 flex items-start gap-3">
                  <div className="w-11 h-11 rounded-lg bg-[#0b1019] border border-[#253042] flex items-center justify-center shrink-0">
                    <FtbGearArtwork
                      visual={
                        character.equippedSlots?.weapon
                          ? { category: 'item', itemId: character.equippedSlots.weapon }
                          : hasEquippedOrCarriedItem(character, 'draconic_staff')
                            ? { category: 'item', itemId: 'draconic_staff' }
                            : hasEquippedOrCarriedItem(character, 'tinkers_cleaver')
                              ? { category: 'item', itemId: 'tinkers_cleaver' }
                              : { category: 'weapon', tier: character.weaponTier }
                      }
                      size={32}
                    />
                  </div>
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#94a3b8]">Weapon Grade</span>
                      <span
                        className="font-display font-bold text-sm"
                        style={{ color: weaponRarity.color }}
                      >
                        {weaponRarity.label}
                      </span>
                    </div>
                    <div className="text-xs text-[#cbd5e1]">
                      Artificer Modifiers ({(character.tinkersModifiers || []).length}):{' '}
                      {(character.tinkersModifiers || []).length > 0
                        ? (character.tinkersModifiers || [])
                            .map((id) => TINKERS_MODIFIERS.find((m) => m.id === id)?.name || id)
                            .join(', ')
                        : 'None — forge at Artificer Alloy Forge'}
                    </div>
                  </div>
                </div>
                <div className="bg-[#121824] border border-[#253042] rounded-xl p-4 flex items-start gap-3">
                  <div className="w-11 h-11 rounded-lg bg-[#0b1019] border border-[#253042] flex items-center justify-center shrink-0">
                    <FtbGearArtwork
                      visual={
                        getEquippedSlots(character).chestplate ||
                        getEquippedSlots(character).helmet
                          ? {
                              category: 'item',
                              itemId: (getEquippedSlots(character).chestplate ||
                                getEquippedSlots(character).helmet)!,
                            }
                          : hasEquippedOrCarriedItem(character, 'draconic_chestplate')
                            ? { category: 'item', itemId: 'draconic_chestplate' }
                            : { category: 'armor', tier: character.armorTier }
                      }
                      size={32}
                    />
                  </div>
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#94a3b8]">Armor Grade</span>
                      <span
                        className="font-display font-bold text-sm"
                        style={{ color: armorRarity.color }}
                      >
                        {armorRarity.label}
                      </span>
                    </div>
                    <div className="text-xs text-[#cbd5e1]">
                      Runic Enchants ({(character.runicEnchants || []).length}):{' '}
                      {(character.runicEnchants || []).length > 0
                        ? (character.runicEnchants || [])
                            .map((id) => RUNIC_ENCHANTS.find((e) => e.id === id)?.name || id)
                            .join(', ')
                        : 'None — infuse at Runic Infuser'}
                    </div>
                  </div>
                </div>
              </div>

              {/* XP Tomes */}
              <div className="bg-[#121824] border border-[#253042] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <BookOpen className="w-5 h-5 text-[#34d399] shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-[#f3f5f8]">
                      Soul XP Tome ({getCount('xp_tome')} owned)
                    </div>
                    <div className="text-xs text-[#94a3b8]">
                      Consume to gain +120 RPG XP immediately (crafted in Soul Extractor).
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={getCount('xp_tome') <= 0}
                  onClick={onUseXpTome}
                  className="min-h-[44px] px-4 rounded-lg bg-[#10b981] hover:bg-[#34d399] disabled:bg-[#161d29] disabled:text-[#64748b] text-xs font-bold text-[#051a12] cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                >
                  Read Tome (+120 XP)
                </button>
              </div>

              {/* Combat Elixirs */}
              <div>
                <div className="text-xs font-semibold text-[#94a3b8] mb-2.5">
                  Alchemical Elixirs (Brewed in Alchemical Brewer)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(Object.keys(ELIXIR_SPECS) as ElixirId[]).map((eid) => {
                    const spec = ELIXIR_SPECS[eid];
                    const count = getCount(eid);
                    return (
                      <div
                        key={eid}
                        className="bg-[#121824] border border-[#253042] rounded-xl p-4 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold" style={{ color: spec.color }}>
                              {spec.name}
                            </span>
                            <span className="text-xs font-mono text-[#cbd5e1] tabular-nums">
                              x{count}
                            </span>
                          </div>
                          <p className="text-xs text-[#94a3b8] mt-1">{spec.effectLabel}</p>
                        </div>
                        <button
                          type="button"
                          disabled={count <= 0}
                          onClick={() => onDrinkElixir(eid)}
                          className="min-h-[42px] w-full rounded-lg bg-[#f59e0b] hover:bg-[#fbbf24] disabled:bg-[#161d29] disabled:text-[#64748b] text-xs font-bold text-[#140e04] cursor-pointer disabled:cursor-not-allowed"
                        >
                          Drink Elixir
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'bags' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {(
                [
                  {
                    rarity: 'common' as LootBagRarity,
                    itemId: 'loot_bag_common' as ResourceItemId,
                    color: '#cbd5e1',
                    desc: 'Drops ores, Mystic Herbs, Torches, and Coins.',
                  },
                  {
                    rarity: 'rare' as LootBagRarity,
                    itemId: 'loot_bag_rare' as ResourceItemId,
                    color: '#38bdf8',
                    desc: 'Drops Steel Plates, Energetic Alloy, Mana Crystals, and Health Elixirs.',
                  },
                  {
                    rarity: 'epic' as LootBagRarity,
                    itemId: 'loot_bag_epic' as ResourceItemId,
                    color: '#f59e0b',
                    desc: 'Drops Arcane Runes, Soul Cores, Dimensional Alloys, XP Tomes, and Coin jackpots.',
                  },
                ] as const
              ).map((bag) => {
                const count = getCount(bag.itemId);
                return (
                  <div
                    key={bag.rarity}
                    className="bg-[#121824] border border-[#253042] rounded-xl p-4 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-display font-bold text-base"
                          style={{ color: bag.color }}
                        >
                          {ITEMS[bag.itemId].name}
                        </span>
                        <span className="font-mono text-sm font-bold text-[#f3f5f8] tabular-nums">
                          x{count}
                        </span>
                      </div>
                      <p className="text-xs text-[#94a3b8] mt-2 leading-relaxed">{bag.desc}</p>
                    </div>
                    <button
                      type="button"
                      disabled={count <= 0}
                      onClick={() => onOpenLootBag(bag.rarity)}
                      className="min-h-[44px] w-full rounded-lg bg-[#f59e0b] hover:bg-[#fbbf24] disabled:bg-[#161d29] disabled:text-[#64748b] text-[#140e04] font-bold text-xs cursor-pointer disabled:cursor-not-allowed"
                    >
                      Open Loot Bag
                    </button>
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
