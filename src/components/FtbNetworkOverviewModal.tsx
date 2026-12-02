import React from 'react';
import {
  Cog,
  Cpu,
  Droplets,
  Flower2,
  MapPin,
  Radio,
  Terminal,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { MACHINE_SPECS } from '../data/catalog';
import { getFtbRemakeSystemGroup } from '../data/ftbRemakeData';
import type { FtbRemakeSnapshot, PlacedMachine, WorldData } from '../types/game';

interface FtbNetworkOverviewModalProps {
  world: WorldData;
  snapshot: FtbRemakeSnapshot;
  onClose: () => void;
  onOpenMachine: (machineId: string) => void;
  onTeleportToMachine: (machine: PlacedMachine) => void;
}

export const FtbNetworkOverviewModal: React.FC<FtbNetworkOverviewModalProps> = ({
  world,
  snapshot,
  onClose,
  onOpenMachine,
  onTeleportToMachine,
}) => {
  const remakeMachines = world.machines.filter((m) => getFtbRemakeSystemGroup(m.kind) !== null);
  const activeWireless = Object.entries(snapshot.wirelessRedstoneChannels).filter(([, on]) => on);

  return (
    <div className="mobile-sheet-backdrop" onClick={onClose}>
      <div
        className="mobile-sheet-panel flex max-h-[92dvh] sm:max-h-[88dvh] w-full max-w-4xl flex-col border border-slate-700 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-sheet-handle" />
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b border-slate-800 px-3.5 sm:px-5 py-2.5 sm:py-3">
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold tracking-wide text-slate-100 truncate">
              FTB Kitchen-Sink Systems Overview
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-400 truncate">
              Create Kinetic · Deep AE2 · Botania · Reactors · Turtles
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] shrink-0 rounded-lg border border-slate-700 bg-slate-900 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close overview"
          >
            <X className="h-5 w-5 sm:h-4 sm:w-4" />
          </button>
        </div>

        {/* Unified Mobile-Friendly Scroll Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
          {/* 6 Ecosystem Telemetry Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3 p-3 sm:p-4 border-b border-slate-800">
            <div className="rounded-lg border border-slate-800 bg-slate-900 p-2.5 sm:p-3">
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-amber-300">
                <Cog className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span className="truncate">Create Kinetic</span>
              </div>
              <div className="mt-1.5 font-mono text-sm sm:text-base font-bold text-slate-100 tabular-nums">
                {snapshot.totalStressLoad.toLocaleString()} /{' '}
                {snapshot.totalStressCapacity.toLocaleString()} SU
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {snapshot.kineticNetworks.length} net(s) ·{' '}
                {snapshot.kineticNetworks.filter((n) => n.overstressed).length} stalled
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900 p-2.5 sm:p-3">
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-violet-300">
                <Cpu className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span className="truncate">Deep AE2</span>
              </div>
              <div className="mt-1.5 font-mono text-sm sm:text-base font-bold text-slate-100 tabular-nums">
                {snapshot.ae2.channelsUsed} / {snapshot.ae2.channelsCapacity} ch
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {Math.round(snapshot.ae2.craftingCpuBytes / 1024)}k B · {snapshot.ae2.coprocessorCount}{' '}
                Co · {snapshot.ae2.activeBuses} Bus
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900 p-2.5 sm:p-3">
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-cyan-300">
                <Flower2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span className="truncate">Botania Mana</span>
              </div>
              <div className="mt-1.5 font-mono text-sm sm:text-base font-bold text-slate-100 tabular-nums">
                {snapshot.botania.totalManaStored.toLocaleString()} M
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                +{snapshot.botania.manaGenerationPerSec}/s · {snapshot.botania.fluxfieldFePerTick} FE/t
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900 p-2.5 sm:p-3">
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-yellow-300">
                <Droplets className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span className="truncate">Reactors &amp; Fluids</span>
              </div>
              <div className="mt-1.5 font-mono text-sm sm:text-base font-bold text-slate-100 tabular-nums">
                {snapshot.reactors.filter((r) => r.valid).length} / {snapshot.reactors.length} Cores
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {Math.round(snapshot.pressurizedFluidMb / 1000)}B fluid buffered
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900 p-2.5 sm:p-3">
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-emerald-300">
                <Terminal className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span className="truncate">CC Turtles</span>
              </div>
              <div className="mt-1.5 font-mono text-sm sm:text-base font-bold text-slate-100 tabular-nums">
                {snapshot.activeTurtles} / {snapshot.totalTurtles} Active
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                Lua &amp; visual routines
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900 p-2.5 sm:p-3">
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-red-300">
                <Radio className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span className="truncate">Wireless &amp; FE</span>
              </div>
              <div className="mt-1.5 font-mono text-sm sm:text-base font-bold text-slate-100 flex items-center gap-1 tabular-nums">
                <Zap className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                +{snapshot.bonusFePerTick.toLocaleString()} FE/t
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {activeWireless.length} active wireless ch
              </div>
            </div>
          </div>

          {/* Deployed Machines Directory */}
          <div className="p-3 sm:p-4">
            <div className="mb-2.5 text-xs font-semibold text-slate-300">
              Deployed Mod Machines ({remakeMachines.length})
            </div>
            {remakeMachines.length === 0 ? (
              <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-5 text-center text-xs sm:text-sm text-slate-400">
                No Create, Deep AE2, Botania, Multiblock Reactor, or ComputerCraft machines placed
                yet. Craft them in your Workbench or check the Kitchen-Sink Questbook!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {remakeMachines.map((m) => {
                  const spec = MACHINE_SPECS[m.kind];
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs sm:text-sm font-semibold text-slate-100">
                          {spec?.name || m.kind}
                        </div>
                        <div className="font-mono text-[11px] text-slate-400 truncate">
                          {spec?.modSuite} · ({m.x}, {m.y}, {m.z})
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenMachine(m.id);
                          }}
                          className="min-h-[44px] sm:min-h-[34px] flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-500 hover:text-amber-300 cursor-pointer whitespace-nowrap"
                        >
                          <Wrench className="h-3.5 w-3.5 shrink-0" /> Inspect
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onTeleportToMachine(m);
                          }}
                          className="min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] rounded-lg border border-slate-700 bg-slate-950 flex items-center justify-center text-slate-300 hover:text-cyan-300 cursor-pointer"
                          title="Warp to machine"
                          aria-label={`Warp to ${spec?.name || m.kind}`}
                        >
                          <MapPin className="h-4 w-4" />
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
