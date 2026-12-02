import React, { useMemo, useState } from 'react';
import {
  Activity,
  Cog,
  Cpu,
  Droplets,
  Flame,
  Flower2,
  Play,
  Radio,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  Terminal,
  Zap,
} from 'lucide-react';
import { ITEMS, MACHINE_SPECS } from '../data/catalog';
import {
  BOTANIA_INFUSION_RECIPES,
  CREATE_MIXER_RECIPES,
  CREATE_PRESS_RECIPES,
  FLUID_DISPLAY_META,
  getDefaultTurtleScript,
  getFtbRemakeSystemGroup,
  getTurtleRoleForKind,
  TURTLE_ROUTINE_PRESETS,
} from '../data/ftbRemakeData';
import type {
  CharacterProfile,
  FluidType,
  FtbRemakeSnapshot,
  PlacedMachine,
  RedstoneControlMode,
  ResourceItemId,
  WorldData,
} from '../types/game';

interface FtbRemakeMachinePanelProps {
  machine: PlacedMachine;
  world: WorldData;
  character: CharacterProfile;
  snapshot: FtbRemakeSnapshot;
  canControl: boolean;
  onUpdateMachine: (updated: PlacedMachine) => void;
  onCollectHopper: (machineId: string) => void;
  onBotaniaInfuse: (machineId: string, recipeId: string) => void;
  onLoadMachineItem: (
    machineId: string,
    mode: 'fuel' | 'turtle_fuel' | 'cryotheum' | 'water' | 'lava' | 'mana_fluid'
  ) => void;
}

const REDSTONE_MODES: { id: RedstoneControlMode; label: string }[] = [
  { id: 'ignore', label: 'Ignore Redstone' },
  { id: 'high', label: 'Active High' },
  { id: 'low', label: 'Active Low' },
];

const COMMON_BUS_ITEMS: ResourceItemId[] = [
  'cobblestone',
  'iron_ore',
  'copper_ore',
  'gold_ore',
  'coal',
  'iron_ingot',
  'copper_ingot',
  'gold_ingot',
  'brass_ingot',
  'andesite_alloy',
  'steel_plate',
  'yellorium_ingot',
  'firewood_bundle',
  'wheat',
  'mystic_herb',
  'livingrock',
  'livingwood',
  'manasteel_ingot',
  'fluix_crystal',
  'diamond',
];

export const FtbRemakeMachinePanel: React.FC<FtbRemakeMachinePanelProps> = ({
  machine,
  world,
  character,
  snapshot,
  canControl,
  onUpdateMachine,
  onCollectHopper,
  onBotaniaInfuse,
  onLoadMachineItem,
}) => {
  const group = getFtbRemakeSystemGroup(machine.kind);
  const spec = MACHINE_SPECS[machine.kind];

  const [turtleTab, setTurtleTab] = useState<'routines' | 'script'>('routines');
  const [draftScript, setDraftScript] = useState<string>(
    () => machine.turtleScript || getDefaultTurtleScript(getTurtleRoleForKind(machine.kind))
  );
  const [channelInput, setChannelInput] = useState<string>(machine.redstoneChannel || 'alpha');

  const outputEntries = useMemo(
    () =>
      Object.entries(machine.outputBuffer || {}).filter(
        ([, qty]) => typeof qty === 'number' && qty > 0
      ) as [ResourceItemId, number][],
    [machine.outputBuffer]
  );

  const update = (patch: Partial<PlacedMachine>) => {
    if (!canControl) return;
    onUpdateMachine({ ...machine, ...patch });
  };

  if (!group) return null;

  const rsHigh = Boolean(snapshot.redstonePoweredMachineIds[machine.id]);

  return (
    <div className="space-y-4">
      {/* Shared Top Control Bar: Power/Enable & Redstone Mode */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-lg border border-slate-700/80 bg-slate-900 p-3">
        <div className="min-w-0">
          <div className="font-display text-sm font-bold tracking-wide text-slate-100 truncate">
            {spec.name}
          </div>
          <div className="text-xs text-slate-400">
            {spec.modSuite} · ({machine.x}, {machine.y}, {machine.z}) · RS:{' '}
            <span className={rsHigh ? 'font-mono text-red-400' : 'font-mono text-slate-500'}>
              {rsHigh ? 'HIGH' : 'LOW'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            disabled={!canControl}
            value={machine.redstoneMode || 'ignore'}
            onChange={(e) => update({ redstoneMode: e.target.value as RedstoneControlMode })}
            className="flex-1 sm:flex-none min-h-[44px] sm:min-h-[34px] rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm sm:text-xs text-slate-200 focus:border-amber-500 focus:outline-none disabled:opacity-50"
          >
            {REDSTONE_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!canControl}
            onClick={() => update({ enabled: !machine.enabled })}
            className={`min-h-[44px] sm:min-h-[34px] rounded-md border px-3.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer ${
              machine.enabled
                ? 'border-emerald-600/80 bg-emerald-950/60 text-emerald-300 hover:bg-emerald-900/60'
                : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-200'
            }`}
          >
            {machine.enabled ? 'Enabled' : 'Paused'}
          </button>
        </div>
      </div>

      {/* =================================================================== */}
      {/* 1. CREATE KINETIC ENGINEERING PANEL                                 */}
      {/* =================================================================== */}
      {group === 'create' && (() => {
        const km = snapshot.machineKinetic[machine.id];
        const rpm = km?.rpm ?? machine.kineticRpm ?? 0;
        const cap = km?.capacity ?? machine.stressCapacity ?? 0;
        const load = km?.load ?? machine.stressLoad ?? 0;
        const overstressed = km?.overstressed ?? Boolean(machine.overstressed);
        const pct = cap > 0 ? Math.min(100, Math.round((load / cap) * 100)) : 0;

        return (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div className="rounded-lg border border-slate-700/80 bg-slate-900 p-2.5 sm:p-3">
                <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-400">
                  <Cog className="h-3.5 w-3.5 text-amber-400 shrink-0" /> Speed
                </div>
                <div className="mt-1 font-mono text-base sm:text-lg font-bold text-amber-300 tabular-nums">
                  {rpm} RPM
                </div>
              </div>
              <div className="rounded-lg border border-slate-700/80 bg-slate-900 p-2.5 sm:p-3">
                <div className="text-[11px] sm:text-xs text-slate-400">Stress Load</div>
                <div className="mt-1 font-mono text-base sm:text-lg font-bold text-slate-100 tabular-nums">
                  {load.toLocaleString()} SU
                </div>
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-lg border border-slate-700/80 bg-slate-900 p-2.5 sm:p-3">
                <div className="text-[11px] sm:text-xs text-slate-400">Stress Capacity</div>
                <div className="mt-1 font-mono text-base sm:text-lg font-bold text-emerald-300 tabular-nums">
                  {cap.toLocaleString()} SU
                </div>
              </div>
            </div>

            <div className="border border-slate-700/80 bg-slate-900 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">Kinetic Stress Load</span>
                <span className={`font-mono ${overstressed ? 'text-red-400' : 'text-amber-300'}`}>
                  {overstressed ? 'OVERSTRESSED — STALLED' : `${pct}% utilized`}
                </span>
              </div>
              <div className="mt-2 h-2 w-full bg-slate-950">
                <div
                  className={`h-full transition-all ${overstressed ? 'bg-red-500' : 'bg-amber-500'}`}
                  style={{ width: `${overstressed ? 100 : pct}%` }}
                />
              </div>
              {overstressed && (
                <p className="mt-2 text-xs text-red-300">
                  Add another Waterwheel or Windmill Bearing to this shaft network to clear the stall.
                </p>
              )}
            </div>

            {machine.kind === 'mechanical_press' && (
              <div className="border border-slate-700/80 bg-slate-900 p-3 space-y-2">
                <div className="text-xs font-semibold text-slate-200">
                  Mechanical Press Recipe (pulls from ME/Base Storage)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {CREATE_PRESS_RECIPES.map((r) => {
                    const selected = (machine.selectedRecipeId || CREATE_PRESS_RECIPES[0].id) === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        disabled={!canControl}
                        onClick={() => update({ selectedRecipeId: r.id, progress: 0 })}
                        className={`border px-2.5 py-2 text-left text-xs transition-colors ${
                          selected
                            ? 'border-amber-500 bg-amber-950/50 text-amber-200'
                            : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <div className="font-semibold">{r.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {r.inputQty}× {ITEMS[r.inputId]?.shortName || r.inputId} → {r.outputQty}×{' '}
                          {ITEMS[r.outputId]?.shortName || r.outputId}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {machine.kind === 'mechanical_mixer' && (
              <div className="border border-slate-700/80 bg-slate-900 p-3 space-y-2">
                <div className="text-xs font-semibold text-slate-200">
                  Mechanical Mixer Basin Recipe
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {CREATE_MIXER_RECIPES.map((r) => {
                    const selected = (machine.selectedRecipeId || CREATE_MIXER_RECIPES[0].id) === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        disabled={!canControl}
                        onClick={() => update({ selectedRecipeId: r.id, progress: 0 })}
                        className={`border px-2.5 py-2 text-left text-xs transition-colors ${
                          selected
                            ? 'border-amber-500 bg-amber-950/50 text-amber-200'
                            : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <div className="font-semibold">{r.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {r.inputQty}× {ITEMS[r.inputId]?.shortName}
                          {r.secondaryInputId
                            ? ` + ${r.secondaryInputQty || 1}× ${ITEMS[r.secondaryInputId]?.shortName}`
                            : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {machine.kind === 'kinetic_alternator' && (
              <div className="border border-slate-700/80 bg-slate-900 p-3 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <Zap className="h-4 w-4 text-amber-400" /> Kinetic Dynamo Output
                </span>
                <span className="font-mono font-bold text-amber-300">
                  {Math.round(machine.storedEnergy || 0).toLocaleString()} /{' '}
                  {(machine.maxEnergy || 12000).toLocaleString()} FE buffered
                </span>
              </div>
            )}
          </div>
        );
      })()}

      {/* =================================================================== */}
      {/* 2. DEEP AE2 CHANNELS, BUSES & CRAFTING CPUS                         */}
      {/* =================================================================== */}
      {group === 'ae2_deep' && (() => {
        const ch = snapshot.machineAe2Channels[machine.id] || {
          used: machine.ae2ChannelUsed || 0,
          max: machine.ae2ChannelMax || 8,
          online: machine.enabled,
        };
        const isBus =
          machine.kind === 'me_import_bus' ||
          machine.kind === 'me_export_bus' ||
          machine.kind === 'me_storage_bus';

        return (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div className="rounded-lg border border-slate-700/80 bg-slate-900 p-2.5 sm:p-3">
                <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-400">
                  <Cpu className="h-3.5 w-3.5 text-violet-400 shrink-0" /> Node Channels
                </div>
                <div className="mt-1 font-mono text-base sm:text-lg font-bold text-violet-300 tabular-nums">
                  {ch.used} / {ch.max} ch
                </div>
              </div>
              <div className="rounded-lg border border-slate-700/80 bg-slate-900 p-2.5 sm:p-3">
                <div className="text-[11px] sm:text-xs text-slate-400">Network Budget</div>
                <div className="mt-1 font-mono text-base sm:text-lg font-bold text-cyan-300 tabular-nums">
                  {snapshot.ae2.channelsUsed} / {snapshot.ae2.channelsCapacity} ch
                </div>
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-lg border border-slate-700/80 bg-slate-900 p-2.5 sm:p-3">
                <div className="text-[11px] sm:text-xs text-slate-400">Crafting Memory</div>
                <div className="mt-1 font-mono text-base sm:text-lg font-bold text-slate-100 tabular-nums">
                  {Math.round(snapshot.ae2.craftingCpuBytes / 1024)}k B · {snapshot.ae2.coprocessorCount}{' '}
                  Co-CPU
                </div>
              </div>
            </div>

            {!ch.online && (
              <div className="border border-red-700/70 bg-red-950/50 p-2.5 text-xs text-red-200">
                Offline: Exceeded ME channel capacity or blocked by Redstone mode. Connect an ME
                Controller with 32-channel Dense Smart Cable.
              </div>
            )}

            {isBus && (
              <div className="border border-slate-700/80 bg-slate-900 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200">
                    Bus Item Whitelist Filter
                  </span>
                  {machine.filterItemId && (
                    <button
                      type="button"
                      disabled={!canControl}
                      onClick={() => update({ filterItemId: null })}
                      className="text-xs text-slate-400 hover:text-slate-200"
                    >
                      Clear filter
                    </button>
                  )}
                </div>
                <select
                  disabled={!canControl}
                  value={machine.filterItemId || ''}
                  onChange={(e) =>
                    update({
                      filterItemId: (e.target.value || null) as ResourceItemId | null,
                    })
                  }
                  className="w-full min-h-[44px] sm:min-h-[36px] rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm sm:text-xs text-slate-100 focus:border-violet-500 focus:outline-none"
                >
                  <option value="">
                    {machine.kind === 'me_export_bus'
                      ? 'Select item to export from ME Storage...'
                      : 'All Items (no whitelist filter)'}
                  </option>
                  {COMMON_BUS_ITEMS.map((id) => (
                    <option key={id} value={id}>
                      {ITEMS[id]?.name || id} ({world.storageInventory[id] || 0} in ME)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {machine.kind === 'me_crafting_cpu' && (
              <div className="rounded-lg border border-slate-700/80 bg-slate-900 p-3 space-y-2">
                <div className="text-xs font-semibold text-slate-200">
                  Crafting Storage Bank Allocation
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[1024, 4096, 16384, 65536].map((bytes) => {
                    const active = (machine.ae2CpuBytes || 4096) === bytes;
                    return (
                      <button
                        key={bytes}
                        type="button"
                        disabled={!canControl}
                        onClick={() => update({ ae2CpuBytes: bytes })}
                        className={`min-h-[44px] sm:min-h-[36px] rounded-md border py-2 font-mono text-xs font-bold cursor-pointer ${
                          active
                            ? 'border-cyan-500 bg-cyan-950/60 text-cyan-200'
                            : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {bytes / 1024}k B
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* =================================================================== */}
      {/* 3. BOTANIA & ARCANE MAGIC-TECH PANEL                                */}
      {/* =================================================================== */}
      {group === 'botania' && (() => {
        const pools = world.machines.filter(
          (m) => m.kind === 'mana_pool' || m.kind === 'mana_fluxfield'
        );
        const nearbyMana = world.machines
          .filter(
            (m) =>
              m.kind === 'mana_pool' &&
              (m.id === machine.id ||
                Math.hypot(m.x - machine.x, m.y - machine.y, m.z - machine.z) <= 12)
          )
          .reduce((s, p) => s + (p.manaStored || 0), 0);

        const stationRecipes = BOTANIA_INFUSION_RECIPES.filter((r) => r.station === machine.kind);

        return (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div className="rounded-lg border border-slate-700/80 bg-slate-900 p-2.5 sm:p-3">
                <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-400">
                  <Sparkles className="h-3.5 w-3.5 text-cyan-400 shrink-0" /> Pool Mana
                </div>
                <div className="mt-1 font-mono text-base sm:text-lg font-bold text-cyan-300 tabular-nums">
                  {Math.round(
                    machine.kind === 'mana_pool' ? machine.manaStored || 0 : nearbyMana
                  ).toLocaleString()}
                </div>
              </div>
              <div className="rounded-lg border border-slate-700/80 bg-slate-900 p-2.5 sm:p-3">
                <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-400">
                  <Flower2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" /> Flora Output
                </div>
                <div className="mt-1 font-mono text-base sm:text-lg font-bold text-emerald-300 tabular-nums">
                  {snapshot.botania.manaGenerationPerSec} /s
                </div>
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-lg border border-slate-700/80 bg-slate-900 p-2.5 sm:p-3">
                <div className="text-[11px] sm:text-xs text-slate-400">Fluxfield Bridge</div>
                <div className="mt-1 font-mono text-base sm:text-lg font-bold text-amber-300 tabular-nums">
                  {snapshot.botania.fluxfieldFePerTick} FE/t
                </div>
              </div>
            </div>

            {machine.kind === 'mana_spreader' && (
              <div className="border border-slate-700/80 bg-slate-900 p-3 space-y-2">
                <div className="text-xs font-semibold text-slate-200">
                  Bind Mana Burst Target (Pool or Mana Fluxfield)
                </div>
                <select
                  disabled={!canControl}
                  value={machine.manaTargetMachineId || ''}
                  onChange={(e) => update({ manaTargetMachineId: e.target.value || null })}
                  className="w-full border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                >
                  <option value="">Auto-Target Nearest Pool (within 12 blocks)</option>
                  {pools.map((p) => (
                    <option key={p.id} value={p.id}>
                      {MACHINE_SPECS[p.kind]?.name} @ ({p.x}, {p.y}, {p.z}) —{' '}
                      {Math.round(p.manaStored || 0).toLocaleString()} Mana
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(machine.kind === 'endoflame' || machine.kind === 'thermalily') && (
              <div className="border border-slate-700/80 bg-slate-900 p-3 flex items-center justify-between gap-2">
                <div className="text-xs text-slate-300">
                  Fuel Buffer: <span className="font-mono text-amber-300">{machine.coalBuffer || 0}</span> ·
                  Active Burn:{' '}
                  <span className="font-mono text-emerald-300">
                    {Math.round(machine.floraBurnSec || 0)}s
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!canControl}
                  onClick={() => onLoadMachineItem(machine.id, 'fuel')}
                  className="border border-amber-600/80 bg-amber-950/60 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-900/60"
                >
                  Feed Coal / Fuel
                </button>
              </div>
            )}

            {stationRecipes.length > 0 && (
              <div className="border border-slate-700/80 bg-slate-900 p-3 space-y-2">
                <div className="text-xs font-semibold text-slate-200">
                  Botanical Mana Infusion
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {stationRecipes.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      disabled={!canControl}
                      onClick={() => onBotaniaInfuse(machine.id, r.id)}
                      className="border border-cyan-700/60 bg-slate-950 p-2.5 text-left transition-colors hover:border-cyan-400 hover:bg-cyan-950/30 disabled:opacity-50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-cyan-200">{r.name}</span>
                        <span className="font-mono text-[11px] text-cyan-400">
                          {r.manaCost.toLocaleString()} M
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        {r.inputs
                          .map((inp) => `${inp.qty}× ${ITEMS[inp.itemId]?.shortName || inp.itemId}`)
                          .join(' + ')}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* =================================================================== */}
      {/* 4. 3D MULTIBLOCK REACTOR & PRESSURIZED FLUID PANEL                  */}
      {/* =================================================================== */}
      {group === 'reactor_fluid' && (() => {
        const isFluidBlock =
          machine.kind === 'fluid_tank' ||
          machine.kind === 'pressurized_fluid_pipe' ||
          machine.kind === 'reactor_coolant_port';

        const reactorSummary =
          snapshot.reactors.find((r) => r.controllerId === machine.id) ||
          (machine.kind !== 'fluid_tank' && machine.kind !== 'pressurized_fluid_pipe'
            ? snapshot.reactors[0]
            : undefined);

        const fluidMeta = machine.fluidKind ? FLUID_DISPLAY_META[machine.fluidKind] : null;
        const maxFluid =
          machine.maxFluidMb ||
          (machine.kind === 'fluid_tank'
            ? 64000
            : machine.kind === 'reactor_coolant_port'
              ? 16000
              : 4000);
        const fluidPct = Math.min(100, Math.round(((machine.fluidMb || 0) / maxFluid) * 100));

        return (
          <div className="space-y-3">
            {machine.kind === 'reactor_controller' && reactorSummary && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="border border-slate-700/80 bg-slate-900 p-2.5">
                    <div className="text-[11px] text-slate-400">Structure</div>
                    <div
                      className={`mt-0.5 font-mono text-sm font-bold ${
                        reactorSummary.valid ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {reactorSummary.valid ? 'VALID 3D' : 'INCOMPLETE'}
                    </div>
                  </div>
                  <div className="border border-slate-700/80 bg-slate-900 p-2.5">
                    <div className="text-[11px] text-slate-400">Core / Casing</div>
                    <div
                      className={`mt-0.5 font-mono text-sm font-bold ${
                        reactorSummary.coreTempC >= 700 ? 'text-red-400' : 'text-amber-300'
                      }`}
                    >
                      {reactorSummary.coreTempC}°C / {reactorSummary.casingTempC}°C
                    </div>
                  </div>
                  <div className="border border-slate-700/80 bg-slate-900 p-2.5">
                    <div className="text-[11px] text-slate-400">Output</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-cyan-300">
                      {reactorSummary.mode === 'passive_fe'
                        ? `${reactorSummary.fePerTick.toLocaleString()} FE/t`
                        : `${reactorSummary.steamPerSec.toLocaleString()} mB/s Steam`}
                    </div>
                  </div>
                  <div className="border border-slate-700/80 bg-slate-900 p-2.5">
                    <div className="text-[11px] text-slate-400">Assembly Parts</div>
                    <div className="mt-0.5 font-mono text-xs text-slate-200">
                      {reactorSummary.fuelRods}R · {reactorSummary.controlRods}C ·{' '}
                      {reactorSummary.casings}H · {reactorSummary.coolantPorts}P
                    </div>
                  </div>
                </div>

                {!reactorSummary.valid && (
                  <div className="border border-amber-600/60 bg-amber-950/40 p-3 text-xs text-amber-200 space-y-1">
                    <div className="font-semibold">Multiblock Assembly Checklist:</div>
                    {reactorSummary.missingParts.map((msg) => (
                      <div key={msg}>• {msg}</div>
                    ))}
                  </div>
                )}

                <div className="rounded-lg border border-slate-700/80 bg-slate-900 p-3 space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!canControl}
                      onClick={() => update({ reactorMode: 'passive_fe' })}
                      className={`min-h-[44px] sm:min-h-[36px] rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        (machine.reactorMode || 'passive_fe') === 'passive_fe'
                          ? 'border-amber-500 bg-amber-950/60 text-amber-200'
                          : 'border-slate-700 bg-slate-950 text-slate-400'
                      }`}
                    >
                      Passive FE Mode
                    </button>
                    <button
                      type="button"
                      disabled={!canControl}
                      onClick={() => update({ reactorMode: 'active_steam' })}
                      className={`min-h-[44px] sm:min-h-[36px] rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        machine.reactorMode === 'active_steam'
                          ? 'border-cyan-500 bg-cyan-950/60 text-cyan-200'
                          : 'border-slate-700 bg-slate-950 text-slate-400'
                      }`}
                    >
                      Active Steam Mode
                    </button>
                    <button
                      type="button"
                      disabled={!canControl}
                      onClick={() => onLoadMachineItem(machine.id, 'fuel')}
                      className="min-h-[44px] sm:min-h-[36px] rounded-md border border-yellow-600/80 bg-yellow-950/60 px-3 py-1.5 text-xs font-semibold text-yellow-200 hover:bg-yellow-900/60 cursor-pointer"
                    >
                      Load Yellorium ({machine.coalBuffer || 0})
                    </button>
                    <button
                      type="button"
                      disabled={!canControl}
                      onClick={() =>
                        update({
                          controlRodPct: 100,
                          enabled: false,
                          scramLockedUntilMs: Date.now() + 12000,
                        })
                      }
                      className="min-h-[44px] sm:min-h-[36px] rounded-md flex items-center justify-center gap-1.5 border border-red-600 bg-red-950/70 px-3 py-1.5 text-xs font-bold text-red-200 hover:bg-red-900/70 cursor-pointer"
                    >
                      <ShieldAlert className="h-4 w-4 shrink-0" /> Emergency SCRAM
                    </button>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span>Control Rod Insertion (Higher = Cooler & Safer)</span>
                      <span className="font-mono font-bold text-amber-300">
                        {machine.controlRodPct ?? 35}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      disabled={!canControl}
                      value={machine.controlRodPct ?? 35}
                      onChange={(e) => update({ controlRodPct: Number(e.target.value) })}
                      className="mt-1.5 w-full accent-amber-500"
                    />
                  </div>
                </div>
              </>
            )}

            {isFluidBlock && (
              <div className="border border-slate-700/80 bg-slate-900 p-3 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-200">
                    <Droplets className="h-4 w-4 text-sky-400" />
                    {fluidMeta ? fluidMeta.label : 'Empty Chamber'}
                  </span>
                  <span className="font-mono text-slate-300">
                    {Math.round(machine.fluidMb || 0).toLocaleString()} / {maxFluid.toLocaleString()}{' '}
                    mB ({fluidPct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full bg-slate-950">
                  <div
                    className="h-full transition-all"
                    style={{
                      width: `${fluidPct}%`,
                      backgroundColor: fluidMeta ? fluidMeta.color : '#38bdf8',
                    }}
                  />
                </div>
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!canControl}
                    onClick={() => onLoadMachineItem(machine.id, 'water')}
                    className="min-h-[44px] sm:min-h-[34px] rounded-md border border-sky-700 bg-sky-950/60 px-2.5 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-900/60 cursor-pointer"
                  >
                    + Water (4B)
                  </button>
                  <button
                    type="button"
                    disabled={!canControl}
                    onClick={() => onLoadMachineItem(machine.id, 'cryotheum')}
                    className="min-h-[44px] sm:min-h-[34px] rounded-md border border-cyan-600 bg-cyan-950/60 px-2.5 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-900/60 cursor-pointer"
                  >
                    + Cryotheum
                  </button>
                  <button
                    type="button"
                    disabled={!canControl}
                    onClick={() => onLoadMachineItem(machine.id, 'lava')}
                    className="min-h-[44px] sm:min-h-[34px] rounded-md border border-orange-700 bg-orange-950/60 px-2.5 py-1.5 text-xs font-semibold text-orange-200 hover:bg-orange-900/60 cursor-pointer"
                  >
                    + Lava
                  </button>
                  <button
                    type="button"
                    disabled={!canControl}
                    onClick={() => onLoadMachineItem(machine.id, 'mana_fluid')}
                    className="min-h-[44px] sm:min-h-[34px] rounded-md border border-teal-600 bg-teal-950/60 px-2.5 py-1.5 text-xs font-semibold text-teal-200 hover:bg-teal-900/60 cursor-pointer"
                  >
                    + Liquid Mana
                  </button>
                  <button
                    type="button"
                    disabled={!canControl}
                    onClick={() => update({ fluidMb: 0, fluidKind: null as FluidType | null })}
                    className="col-span-2 sm:col-span-1 min-h-[44px] sm:min-h-[34px] rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-red-300 cursor-pointer"
                  >
                    Purge Fluid
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* =================================================================== */}
      {/* 5. COMPUTERCRAFT TURTLES & REDSTONE LOGIC PANEL                     */}
      {/* =================================================================== */}
      {group === 'turtle_redstone' && (() => {
        const isTurtle =
          machine.kind === 'mining_turtle' ||
          machine.kind === 'farming_turtle' ||
          machine.kind === 'builder_turtle' ||
          machine.kind === 'crafter_turtle';

        if (!isTurtle) {
          return (
            <div className="border border-slate-700/80 bg-slate-900 p-3 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-slate-200">
                  <Radio className="h-4 w-4 text-red-400" /> Redstone Signal Output
                </span>
                <span className="font-mono font-bold text-red-300">
                  Power {machine.redstonePower || 0} / 15
                </span>
              </div>

              {machine.kind === 'redstone_clock' && (
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>Pulse Interval</span>
                    <span className="font-mono text-amber-300">
                      Every {machine.redstoneClockSec || 2}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    step={1}
                    disabled={!canControl}
                    value={machine.redstoneClockSec || 2}
                    onChange={(e) => update({ redstoneClockSec: Number(e.target.value) })}
                    className="mt-1.5 w-full accent-red-500"
                  />
                </div>
              )}

              {(machine.kind === 'wireless_redstone_tx' ||
                machine.kind === 'wireless_redstone_rx') && (
                <div className="space-y-2">
                  <div className="text-xs text-slate-300">
                    Wireless Redstone Channel Name (Transmitters & Receivers sharing a channel link
                    automatically across your base)
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      maxLength={24}
                      disabled={!canControl}
                      value={channelInput}
                      onChange={(e) => setChannelInput(e.target.value)}
                      placeholder="alpha"
                      className="flex-1 min-h-[44px] sm:min-h-[34px] rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-base sm:text-xs text-slate-100 focus:border-red-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={!canControl}
                      onClick={() =>
                        update({
                          redstoneChannel: channelInput.trim().toLowerCase() || 'alpha',
                        })
                      }
                      className="min-h-[44px] sm:min-h-[34px] rounded-md border border-red-600/80 bg-red-950/60 px-3.5 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-900/60 cursor-pointer whitespace-nowrap"
                    >
                      Bind Channel
                    </button>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    Active channel:{' '}
                    <span className="text-slate-200">{machine.redstoneChannel || 'alpha'}</span> ·
                    State:{' '}
                    <span
                      className={
                        snapshot.wirelessRedstoneChannels[
                          (machine.redstoneChannel || 'alpha').toLowerCase()
                        ]
                          ? 'text-red-400'
                          : 'text-slate-500'
                      }
                    >
                      {snapshot.wirelessRedstoneChannels[
                        (machine.redstoneChannel || 'alpha').toLowerCase()
                      ]
                        ? 'BROADCASTING HIGH'
                        : 'LOW'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        }

        const role = machine.turtleRole || getTurtleRoleForKind(machine.kind);

        return (
          <div className="space-y-3">
            {/* Turtle Telemetry & Run Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 border border-slate-700/80 bg-slate-900 p-3">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <div>
                  <span className="text-slate-400">Fuel:</span>{' '}
                  <span className="font-mono font-bold text-amber-300">
                    {machine.turtleFuel ?? 120}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Facing:</span>{' '}
                  <span className="font-mono font-bold text-cyan-300">
                    {machine.turtleFacing || 'N'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Step:</span>{' '}
                  <span className="font-mono text-slate-200">{machine.turtleStepCursor || 0}</span>
                </div>
              </div>
              <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 w-full sm:w-auto">
                <button
                  type="button"
                  disabled={!canControl}
                  onClick={() =>
                    update({
                      turtleRunning: !machine.turtleRunning,
                      turtleScript: draftScript,
                      enabled: true,
                    })
                  }
                  className={`min-h-[44px] sm:min-h-[34px] rounded-md flex items-center justify-center gap-1 border px-2.5 sm:px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    machine.turtleRunning
                      ? 'border-red-600 bg-red-950/60 text-red-200 hover:bg-red-900/60'
                      : 'border-emerald-600 bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900/60'
                  }`}
                >
                  {machine.turtleRunning ? (
                    <>
                      <Square className="h-3.5 w-3.5 shrink-0" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 shrink-0" /> Run
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={!canControl}
                  onClick={() => update({ turtleStepCursor: 0, turtleLogs: ['Program counter reset.'] })}
                  className="min-h-[44px] sm:min-h-[34px] rounded-md flex items-center justify-center gap-1 border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" /> Reset
                </button>
                <button
                  type="button"
                  disabled={!canControl}
                  onClick={() => onLoadMachineItem(machine.id, 'turtle_fuel')}
                  className="min-h-[44px] sm:min-h-[34px] rounded-md flex items-center justify-center gap-1 border border-amber-700 bg-amber-950/60 px-2.5 py-1.5 text-xs text-amber-200 hover:bg-amber-900/60 cursor-pointer"
                >
                  <Flame className="h-3.5 w-3.5 shrink-0" /> +80 Fuel
                </button>
              </div>
            </div>

            {/* Dual-Mode Tabs: Visual Routines vs Lua-Style Script Editor */}
            <div className="rounded-lg border border-slate-700/80 bg-slate-900 overflow-hidden">
              <div className="flex border-b border-slate-700/80">
                <button
                  type="button"
                  onClick={() => setTurtleTab('routines')}
                  className={`flex-1 min-h-[44px] sm:min-h-[36px] px-3 py-2 text-xs font-semibold cursor-pointer ${
                    turtleTab === 'routines'
                      ? 'bg-slate-800 text-amber-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Visual Routines
                </button>
                <button
                  type="button"
                  onClick={() => setTurtleTab('script')}
                  className={`flex-1 min-h-[44px] sm:min-h-[36px] flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold cursor-pointer ${
                    turtleTab === 'script'
                      ? 'bg-slate-800 text-emerald-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Terminal className="h-3.5 w-3.5 shrink-0" /> Lua Editor
                </button>
              </div>

              {turtleTab === 'routines' ? (
                <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {TURTLE_ROUTINE_PRESETS.map((preset) => {
                    const isSelected = machine.turtleRoutineId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={!canControl}
                        onClick={() => {
                          setDraftScript(preset.script);
                          update({
                            turtleRoutineId: preset.id,
                            turtleScript: preset.script,
                            turtleStepCursor: 0,
                          });
                        }}
                        className={`border p-2.5 text-left transition-colors ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-950/40 text-emerald-200'
                            : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span>{preset.name}</span>
                          {preset.role === role && (
                            <span className="font-mono text-[10px] text-amber-400 uppercase">
                              Matched
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">{preset.summary}</p>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-3 space-y-2.5">
                  <textarea
                    rows={6}
                    disabled={!canControl}
                    value={draftScript}
                    onChange={(e) => setDraftScript(e.target.value)}
                    spellCheck={false}
                    className="w-full rounded-md border border-slate-700 bg-slate-950 p-2.5 font-mono text-base sm:text-xs text-emerald-300 focus:border-emerald-500 focus:outline-none"
                  />
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400 leading-relaxed">
                      Commands: turtle.dig(), digDown(), forward(), back(), turnLeft(), turnRight(),
                      harvest(), placeDown(), suck(), craft(), drop(), repeat N ... end
                    </span>
                    <button
                      type="button"
                      disabled={!canControl}
                      onClick={() =>
                        update({
                          turtleScript: draftScript,
                          turtleRoutineId: null,
                          turtleStepCursor: 0,
                        })
                      }
                      className="w-full sm:w-auto min-h-[44px] sm:min-h-[34px] shrink-0 rounded-md border border-emerald-600 bg-emerald-950/60 px-4 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-900/60 cursor-pointer"
                    >
                      Save Script
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Live Turtle Execution Console */}
            <div className="border border-slate-700/80 bg-slate-950 p-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 mb-1">
                <Activity className="h-3 w-3 text-emerald-400" /> CraftOS Execution Log
              </div>
              <div className="max-h-24 overflow-y-auto space-y-0.5 font-mono text-[11px] text-emerald-300/90">
                {(machine.turtleLogs && machine.turtleLogs.length > 0
                  ? machine.turtleLogs
                  : ['CraftOS 1.9 Ready. Select a routine or click Run Program.']
                ).map((line, idx) => (
                  <div key={idx}>&gt; {line}</div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Shared Output Buffer Collector (Create Press/Mixer/Deployer, Pure Daisy, Reactor Cyanite, Turtle Cargo) */}
      {outputEntries.length > 0 && (
        <div className="border border-slate-700/80 bg-slate-900 p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2 text-xs">
            {outputEntries.map(([id, qty]) => (
              <span
                key={id}
                className="border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-slate-200"
              >
                {ITEMS[id]?.shortName || id} ×{qty}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onCollectHopper(machine.id)}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-[34px] rounded-md border border-amber-500 bg-amber-950/60 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-900/60 cursor-pointer"
          >
            Collect Output ({character.characterName})
          </button>
        </div>
      )}
    </div>
  );
};
