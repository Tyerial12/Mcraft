import React, { useMemo, useState } from 'react';
import {
  Apple,
  Heart,
  Pickaxe,
  Shield,
  Skull,
  Swords,
  Timer,
  UserCheck,
  X,
} from 'lucide-react';
import { ITEMS } from '../data/catalog';
import {
  computeHelperStats,
  HELPER_ARMOR_CATALOG,
  HELPER_FOOD_TASKS,
  HELPER_RESOURCE_TASKS,
  HELPER_TOOL_CATALOG,
  HELPER_WEAPON_CATALOG,
} from '../data/ftbUltimateRedesignData';
import type {
  PersonalHelperDelivery,
  PersonalHelperStance,
  PersonalHelperTaskId,
  PersonalSurvivalHelper,
  ResourceItemId,
} from '../types/game';
import { ItemIcon } from './ItemIcon';

interface PersonalHelperModalProps {
  helper: PersonalSurvivalHelper;
  inventory: Partial<Record<ResourceItemId, number>>;
  nowMs: number;
  onSelectTask: (taskId: PersonalHelperTaskId, category: 'resource' | 'food') => void;
  onSetStance: (stance: PersonalHelperStance) => void;
  onSetDelivery: (delivery: PersonalHelperDelivery) => void;
  onEquipGear: (slot: 'armor' | 'weapon' | 'tool', itemId: ResourceItemId | null) => void;
  onSummonToPlayer: () => void;
  onClose: () => void;
}

export const PersonalHelperModal: React.FC<PersonalHelperModalProps> = ({
  helper,
  inventory,
  nowMs,
  onSelectTask,
  onSetStance,
  onSetDelivery,
  onEquipGear,
  onSummonToPlayer,
  onClose,
}) => {
  const [taskTab, setTaskTab] = useState<'resource' | 'food'>(helper.category);
  const [equipPickerSlot, setEquipPickerSlot] = useState<'armor' | 'weapon' | 'tool' | null>(null);

  const stats = useMemo(() => computeHelperStats(helper), [helper]);

  const respawnRemainingSec =
    !helper.alive && helper.respawnAtMs
      ? Math.max(0, Math.ceil((helper.respawnAtMs - nowMs) / 1000))
      : 0;

  const hpPct = Math.max(0, Math.min(100, Math.round((helper.hp / Math.max(1, stats.maxHp)) * 100)));

  const candidateItemsForSlot = useMemo(() => {
    if (!equipPickerSlot) return [];
    const catalog =
      equipPickerSlot === 'armor'
        ? HELPER_ARMOR_CATALOG
        : equipPickerSlot === 'weapon'
          ? HELPER_WEAPON_CATALOG
          : HELPER_TOOL_CATALOG;
    return (Object.keys(catalog) as ResourceItemId[]).filter(
      (itemId) => (inventory[itemId] || 0) > 0
    );
  }, [equipPickerSlot, inventory]);

  return (
    <div className="mobile-sheet-backdrop" onClick={onClose}>
      <div
        className="mobile-sheet-panel mc-gui-window max-w-4xl w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-sheet-handle" />

        {/* Header */}
        <div className="shrink-0 px-3 sm:px-4 py-2 sm:py-3 border-b-2 border-[#555555] bg-[#b8b8b8] flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 mc-gui-slot flex items-center justify-center shrink-0">
              {helper.alive ? (
                <UserCheck className="w-4 h-4 sm:w-5 sm:h-5 text-[#16a34a]" />
              ) : (
                <Skull className="w-4 h-4 sm:w-5 sm:h-5 text-[#dc2626]" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-[#1f1f1f] truncate">
                {helper.name} · Survival Helper
              </h2>
              <p className="hidden sm:block text-[11px] text-[#454545] truncate">
                Every player gets strictly one combat-ready Helper · Fights hostile mobs &amp; respawns beside you in 20s if slain.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {helper.alive && (
              <button
                type="button"
                onClick={onSummonToPlayer}
                className="mc-gui-btn px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs min-h-[34px] sm:min-h-[36px] whitespace-nowrap"
              >
                Call Here
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="mc-gui-btn w-9 h-9 flex items-center justify-center shrink-0"
              aria-label="Close Personal Helper Menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-2.5 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 bg-[#c6c6c6]">
          {/* Left Column: Live Health / Respawn, Combat Stats, Stance & 3 Equipment Upgrade Slots */}
          <div className="lg:col-span-5 space-y-3">
            {/* Status & HP */}
            <div className="mc-gui-subpanel p-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#1f1f1f]">
                <span className="flex items-center gap-1.5">
                  {helper.alive ? (
                    <Heart className="w-4 h-4 text-[#dc2626]" />
                  ) : (
                    <Timer className="w-4 h-4 text-[#b91c1c]" />
                  )}
                  {helper.alive ? 'Helper Alive' : 'Slain in Combat'}
                </span>
                <span className="tabular-nums">
                  {helper.alive
                    ? `${Math.ceil(helper.hp)} / ${stats.maxHp} HP`
                    : `Respawning at you in ${respawnRemainingSec}s`}
                </span>
              </div>

              <div className="h-3.5 w-full bg-[#3a3a3a] border border-[#1f1f1f] overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    helper.alive ? 'bg-[#dc2626]' : 'bg-[#f59e0b]'
                  }`}
                  style={{
                    width: helper.alive
                      ? `${hpPct}%`
                      : `${Math.max(5, Math.round(((20 - respawnRemainingSec) / 20) * 100))}%`,
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                <div className="bg-[#c8c8c8] border border-[#737373] px-2 py-1.5">
                  <div className="text-[#4b4b4b]">Armor Reduction</div>
                  <div className="font-bold text-[#1c1c1c] tabular-nums">
                    {stats.damageReductionPct}% DMG Block
                  </div>
                </div>
                <div className="bg-[#c8c8c8] border border-[#737373] px-2 py-1.5">
                  <div className="text-[#4b4b4b]">Melee Attack</div>
                  <div className="font-bold text-[#1c1c1c] tabular-nums">
                    {stats.attackDamage} DMG / hit
                  </div>
                </div>
                <div className="bg-[#c8c8c8] border border-[#737373] px-2 py-1.5">
                  <div className="text-[#4b4b4b]">Gather Cycle</div>
                  <div className="font-bold text-[#1c1c1c] tabular-nums">
                    {stats.gatherCycleSec}s / haul
                  </div>
                </div>
                <div className="bg-[#c8c8c8] border border-[#737373] px-2 py-1.5">
                  <div className="text-[#4b4b4b]">Lifetime Record</div>
                  <div className="font-bold text-[#1c1c1c] tabular-nums">
                    {helper.totalGathered} items · {helper.mobsSlain} kills
                  </div>
                </div>
              </div>
            </div>

            {/* Upgradeable Equipment Slots: Armor, Weapon, Tool */}
            <div className="mc-gui-subpanel p-3 space-y-2">
              <div className="text-xs font-bold text-[#1f1f1f]">
                Helper Equipment Upgrades (Survive Longer &amp; Gather Faster)
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    {
                      slot: 'armor' as const,
                      label: 'Armor',
                      equipped: helper.equippedArmor,
                      icon: Shield,
                      hint: '+HP & Def',
                    },
                    {
                      slot: 'weapon' as const,
                      label: 'Weapon',
                      equipped: helper.equippedWeapon,
                      icon: Swords,
                      hint: '+Mob DMG',
                    },
                    {
                      slot: 'tool' as const,
                      label: 'Tool',
                      equipped: helper.equippedTool,
                      icon: Pickaxe,
                      hint: '+Speed',
                    },
                  ] as const
                ).map(({ slot, label, equipped, icon: SlotIcon, hint }) => {
                  const isOpen = equipPickerSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setEquipPickerSlot(isOpen ? null : slot)}
                      className={`p-2 flex flex-col items-center justify-center gap-1 min-h-[82px] ${
                        isOpen ? 'mc-gui-slot-selected' : 'mc-gui-slot'
                      }`}
                    >
                      {equipped ? (
                        <ItemIcon itemId={equipped} size={28} />
                      ) : (
                        <SlotIcon className="w-6 h-6 text-[#d4d4d8]" />
                      )}
                      <span className="text-[10px] font-bold text-white drop-shadow-[0_1px_1px_#000]">
                        {label}
                      </span>
                      <span className="text-[9px] text-[#e5e7eb] truncate max-w-full">
                        {equipped ? ITEMS[equipped]?.shortName || equipped : hint}
                      </span>
                    </button>
                  );
                })}
              </div>

              {equipPickerSlot && (
                <div className="p-2 bg-[#c8c8c8] border border-[#666666] space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#1f1f1f]">
                    <span>Select {equipPickerSlot.toUpperCase()} from Backpack</span>
                    {(equipPickerSlot === 'armor'
                      ? helper.equippedArmor
                      : equipPickerSlot === 'weapon'
                        ? helper.equippedWeapon
                        : helper.equippedTool) && (
                      <button
                        type="button"
                        onClick={() => {
                          onEquipGear(equipPickerSlot, null);
                          setEquipPickerSlot(null);
                        }}
                        className="mc-gui-btn-danger px-2 py-0.5 text-[10px]"
                      >
                        Unequip
                      </button>
                    )}
                  </div>

                  {candidateItemsForSlot.length === 0 ? (
                    <div className="text-[11px] text-[#454545] py-1">
                      No compatible {equipPickerSlot} in your backpack yet. Buy starter tools at Starter Town Shop or craft armor/weapons via NEI!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-1 max-h-[140px] overflow-y-auto">
                      {candidateItemsForSlot.map((itemId) => {
                        const meta = ITEMS[itemId];
                        const extraLabel =
                          equipPickerSlot === 'armor'
                            ? `+${HELPER_ARMOR_CATALOG[itemId]?.bonusHp} HP · ${HELPER_ARMOR_CATALOG[itemId]?.damageReductionPct}% Block`
                            : equipPickerSlot === 'weapon'
                              ? `${HELPER_WEAPON_CATALOG[itemId]?.attackDamage} Attack DMG`
                              : `${HELPER_TOOL_CATALOG[itemId]?.speedMultiplier}× Gather Speed`;
                        return (
                          <button
                            key={itemId}
                            type="button"
                            onClick={() => {
                              onEquipGear(equipPickerSlot, itemId);
                              setEquipPickerSlot(null);
                            }}
                            className="mc-gui-btn px-2 py-1.5 flex items-center justify-between gap-2 text-left"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <ItemIcon itemId={itemId} size={18} />
                              <span className="text-[11px] truncate">{meta?.name || itemId}</span>
                            </span>
                            <span className="text-[10px] text-[#14532d] shrink-0 tabular-nums">
                              {extraLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Stance & Delivery */}
            <div className="mc-gui-subpanel p-3 space-y-2.5">
              <div>
                <div className="text-[11px] font-bold text-[#1f1f1f] mb-1.5">Combat &amp; Gathering Stance</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'gather' as const, label: 'Gather + Fight' },
                      { id: 'defend' as const, label: 'Follow & Defend' },
                      { id: 'wait' as const, label: 'Hold Position' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSetStance(opt.id)}
                      className={`py-2 px-1.5 text-[11px] min-h-[38px] ${
                        helper.stance === opt.id ? 'mc-gui-btn-primary' : 'mc-gui-btn'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-bold text-[#1f1f1f] mb-1.5">Drop Delivery Target</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSetDelivery('backpack')}
                    className={`py-2 text-[11px] min-h-[38px] ${
                      helper.delivery === 'backpack' ? 'mc-gui-btn-primary' : 'mc-gui-btn'
                    }`}
                  >
                    My Backpack
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetDelivery('chest')}
                    className={`py-2 text-[11px] min-h-[38px] ${
                      helper.delivery === 'chest' ? 'mc-gui-btn-primary' : 'mc-gui-btn'
                    }`}
                  >
                    My Private Town Vault
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Choose Exact Basic Resource or Food to Gather */}
          <div className="lg:col-span-7 mc-gui-subpanel p-3 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[#7a7a7a]">
              <div>
                <div className="text-xs font-bold text-[#1f1f1f]">
                  Choose What Your Helper Goes To Gather
                </div>
                <div className="text-[11px] text-[#454545]">
                  Switch anytime between Basic Resources or Food rations.
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTaskTab('resource')}
                  className={`px-3 py-1.5 text-xs min-h-[36px] flex items-center gap-1.5 ${
                    taskTab === 'resource' ? 'mc-gui-btn-primary' : 'mc-gui-btn'
                  }`}
                >
                  <Pickaxe className="w-3.5 h-3.5" />
                  Basic Resources
                </button>
                <button
                  type="button"
                  onClick={() => setTaskTab('food')}
                  className={`px-3 py-1.5 text-xs min-h-[36px] flex items-center gap-1.5 ${
                    taskTab === 'food' ? 'mc-gui-btn-primary' : 'mc-gui-btn'
                  }`}
                >
                  <Apple className="w-3.5 h-3.5" />
                  Food
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1 overflow-y-auto pr-0.5">
              {(taskTab === 'resource' ? HELPER_RESOURCE_TASKS : HELPER_FOOD_TASKS).map((task) => {
                const isActive = helper.taskId === task.id;
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onSelectTask(task.id, task.category)}
                    className={`p-2.5 text-left transition-colors rounded-xs border-2 ${
                      isActive
                        ? 'bg-[#2f6f3e] border-[#194223] text-white'
                        : 'bg-[#c8c8c8] border-[#737373] text-[#1f1f1f] hover:bg-[#d4d4d4]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">{task.label}</span>
                      <span
                        className={`text-[10px] font-bold tabular-nums ${
                          isActive ? 'text-[#bbf7d0]' : 'text-[#4b4b4b]'
                        }`}
                      >
                        {isActive ? 'ACTIVE' : `${task.baseCycleSec}s base`}
                      </span>
                    </div>
                    <p
                      className={`text-[10px] mt-1 ${
                        isActive ? 'text-[#e2fbe8]' : 'text-[#4a4a4a]'
                      }`}
                    >
                      {task.description}
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {task.drops.map((d) => (
                        <span
                          key={d.itemId}
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold rounded-xs ${
                            isActive
                              ? 'bg-[#194223] text-white'
                              : 'bg-[#8b8b8b] text-white'
                          }`}
                        >
                          <ItemIcon itemId={d.itemId} size={13} />
                          {d.qty}× {ITEMS[d.itemId]?.shortName || d.itemId}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
