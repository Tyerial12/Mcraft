import React, { useMemo, useState } from 'react';
import { Castle, Compass, Flame, Globe, Landmark, MapPin, ShieldCheck, Skull, Sparkles, X } from 'lucide-react';
import { ITEMS } from '../data/catalog';
import { DIMENSION_SPECS, WORLD_BOSS_LIST, WORLD_BOSSES } from '../data/rpgFtbData';
import { getWorldTowns } from '../engine/safeZones';
import {
  findNearestBiomes,
  getBiomeAt,
  getLandmarkBuildsInRange,
  getSurfaceHeight,
} from '../engine/terrain';
import type {
  BossId,
  DimensionId,
  PlacedMachine,
  ResourceItemId,
  WaystoneNode,
} from '../types/game';

interface Props {
  seed?: number;
  playerPos?: { x: number; z: number };
  activeDimension: DimensionId;
  waystones: WaystoneNode[];
  machines: PlacedMachine[];
  defeatedBossIds: BossId[];
  inventory: Partial<Record<ResourceItemId, number>>;
  storageInventory: Partial<Record<ResourceItemId, number>>;
  onWarpToWaystone: (dim: DimensionId, x: number, y: number, z: number, label: string) => void;
  onTravelDimension: (dim: DimensionId) => void;
  onWarpToBossArena: (bossId: BossId, summonWithKey?: boolean) => void;
  onClose: () => void;
}

type TravelTab = 'waystones' | 'villages_builds' | 'dimensions' | 'bosses';

const ARCHETYPE_BADGE: Record<string, { label: string; colorClass: string; desc: string }> = {
  blacksmith_village: {
    label: 'Blacksmith & Forge Village',
    colorClass: 'text-amber-300 border-amber-500/50 bg-amber-500/15',
    desc: 'Safe Zone · Lava Forge, Anvil, Bell Watchtower, Supply & Trade Shops',
  },
  windmill_farmstead: {
    label: 'Windmill & Farmstead Village',
    colorClass: 'text-emerald-300 border-emerald-500/50 bg-emerald-500/15',
    desc: 'Safe Zone · 4-Sail Timber Windmill, Irrigated Crop Terrace, Granary & Trader',
  },
  frontier_hamlet: {
    label: 'Arcane Library & Hamlet',
    colorClass: 'text-sky-300 border-sky-500/50 bg-sky-500/15',
    desc: 'Safe Zone · Enchanter Spire, Cobblestone Well, Timber Cottages & Trader',
  },
  hard_raid_village: {
    label: 'HARD RAID STRONGHOLD',
    colorClass: 'text-rose-300 border-rose-500/70 bg-rose-500/20',
    desc: 'Hostile Raid Zone · Guarded by Biome-Locked Elite Raiders · Plunder Raid Vault!',
  },
};

export const WaystonesDimensionModal: React.FC<Props> = ({
  seed = 1001,
  playerPos = { x: 0, z: 0 },
  activeDimension,
  waystones,
  machines,
  defeatedBossIds,
  inventory,
  storageInventory,
  onWarpToWaystone,
  onTravelDimension,
  onWarpToBossArena,
  onClose,
}) => {
  const [tab, setTab] = useState<TravelTab>('waystones');

  const hasPortal = (dim: DimensionId) => {
    if (dim === 'overworld') return true;
    const neededKind =
      dim === 'nether'
        ? 'nether_portal'
        : dim === 'the_end'
          ? 'end_portal'
          : 'twilight_portal';
    return machines.some((m) => m.kind === neededKind);
  };

  const getCount = (id: ResourceItemId) => (inventory[id] || 0) + (storageInventory[id] || 0);

  const currentBiome = useMemo(
    () => getBiomeAt(seed, playerPos.x, playerPos.z),
    [seed, playerPos.x, playerPos.z]
  );

  const biomeSamples = useMemo(
    () => findNearestBiomes(seed, playerPos.x, playerPos.z),
    [seed, playerPos.x, playerPos.z]
  );

  const farVillages = useMemo(() => {
    const all = getWorldTowns(seed, playerPos.x, playerPos.z, 540).filter((t) => !t.isMainSpawn);
    return all
      .map((v) => ({
        ...v,
        dist: Math.round(Math.hypot(v.centerX - playerPos.x, v.centerZ - playerPos.z)),
      }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 8);
  }, [seed, playerPos.x, playerPos.z]);

  const wildernessBuilds = useMemo(() => {
    const builds = getLandmarkBuildsInRange(seed, playerPos.x, playerPos.z, 260);
    return builds
      .map((b) => ({
        ...b,
        dist: Math.round(Math.hypot(b.x - playerPos.x, b.z - playerPos.z)),
      }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 6);
  }, [seed, playerPos.x, playerPos.z]);

  return (
    <div className="mobile-sheet-backdrop" onClick={onClose}>
      <div
        className="mobile-sheet-panel mc-panel w-full max-w-3xl max-h-[92dvh] sm:max-h-[90dvh] flex flex-col overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-sheet-handle" />
        {/* Header */}
        <div className="px-3.5 sm:px-4 py-2.5 sm:py-3 border-b border-slate-700/80 flex items-center justify-between gap-2 bg-slate-900">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-lg font-bold truncate">
                Warp Obelisks, Biomes, Villages &amp; Bosses
              </h2>
              <p className="text-xs text-slate-400">
                Current Realm:{' '}
                <span className="text-cyan-300 font-semibold">
                  {DIMENSION_SPECS[activeDimension].name}
                </span>
                {' · '}Biome:{' '}
                <span className="font-semibold" style={{ color: currentBiome.accentColor }}>
                  {currentBiome.name}
                </span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Warp Obelisks modal"
            className="min-h-[44px] min-w-[44px] rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 flex items-center justify-center text-slate-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-4 pt-3 pb-2 border-b border-slate-800 flex gap-2 overflow-x-auto no-scrollbar">
          {(
            [
              {
                id: 'waystones',
                label: `Obelisks (${waystones.length + 1})`,
                icon: <MapPin className="w-4 h-4" />,
              },
              {
                id: 'villages_builds',
                label: `Biomes, Villages & Builds (${farVillages.length})`,
                icon: <Castle className="w-4 h-4" />,
              },
              { id: 'dimensions', label: '4 Dimensions', icon: <Globe className="w-4 h-4" /> },
              {
                id: 'bosses',
                label: `Bosses (${defeatedBossIds.length}/${WORLD_BOSS_LIST.length})`,
                icon: <Skull className="w-4 h-4" />,
              },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`min-h-[44px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 shrink-0 border ${
                tab === t.id
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-4 space-y-3">
          {tab === 'waystones' && (
            <>
              <div className="bg-slate-900 border border-emerald-700/60 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-display font-bold text-sm text-emerald-300">
                    Sanctuary Town Plaza (Spawn Obelisk)
                  </div>
                  <div className="text-xs text-slate-400 tabular-nums">
                    Sunlit Frontier · (0, 2) · Non-PvP Safe Haven &amp; Shops
                  </div>
                </div>
                <button
                  onClick={() => {
                    onWarpToWaystone('overworld', 0.5, 3, 2.5, 'Sanctuary Town');
                    onClose();
                  }}
                  className="min-h-[44px] px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
                >
                  Warp Now
                </button>
              </div>

              {waystones.length === 0 ? (
                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 text-xs text-slate-400">
                  Place a <span className="text-cyan-300 font-semibold">Warp Obelisk</span> from
                  the Foundry Market inside your Build Zone or near dungeons to add instant
                  fast-travel anchors here, or open the{' '}
                  <button
                    type="button"
                    onClick={() => setTab('villages_builds')}
                    className="text-amber-300 underline font-semibold cursor-pointer"
                  >
                    Villages &amp; Builds Atlas
                  </button>{' '}
                  to scout far-apart villages and hard raid strongholds!
                </div>
              ) : (
                waystones.map((ws) => (
                  <div
                    key={ws.id}
                    className="bg-slate-900 border border-slate-700/80 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-display font-bold text-sm text-slate-100">{ws.name}</div>
                      <div className="text-xs text-slate-400 tabular-nums">
                        {DIMENSION_SPECS[ws.dimensionId].name} · ({ws.x}, {ws.z}) · Placed by{' '}
                        {ws.ownerName}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        onWarpToWaystone(
                          ws.dimensionId,
                          ws.x + 0.5,
                          ws.y + 1,
                          ws.z + 1.5,
                          ws.name
                        );
                        onClose();
                      }}
                      className="min-h-[44px] px-4 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white"
                    >
                      Warp Now
                    </button>
                  </div>
                ))
              )}
            </>
          )}

          {tab === 'villages_builds' && (
            <div className="space-y-4">
              {/* 6 Frontier World Biomes Scout & Fast-Travel Grid */}
              <div className="space-y-2">
                <h3 className="text-xs font-mono uppercase tracking-wider text-emerald-300">
                  Frontier World Biomes ({biomeSamples.length} Biomes · Specialty Ores &amp; Native Mobs)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {biomeSamples.map((s) => {
                    const surfY = getSurfaceHeight(seed, s.x, s.z) + 1.5;
                    const isHere = currentBiome.id === s.biome.id;
                    return (
                      <div
                        key={s.biome.id}
                        className={`bg-slate-900 border rounded-xl p-3 flex items-center justify-between gap-2 ${
                          isHere ? 'border-emerald-500/70' : 'border-slate-700/80'
                        }`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: s.biome.accentColor }}
                            />
                            <span
                              className="font-display font-bold text-xs truncate"
                              style={{ color: s.biome.accentColor }}
                            >
                              {s.biome.name}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300 truncate">
                            {s.biome.specialtyOres}
                          </div>
                          <div className="text-[10px] text-rose-300 truncate">
                            Native Hostiles: {s.biome.hostileMobLabel}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                            ({s.x}, {s.z}) · {isHere ? 'Current Biome' : `${s.dist}m away`}
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            onWarpToWaystone('overworld', s.x + 0.5, surfY, s.z + 0.5, s.biome.name);
                            onClose();
                          }}
                          className="min-h-[38px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shrink-0"
                        >
                          Explore
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-amber-300">
                    Far-Apart World Villages &amp; Hard Raid Strongholds (125–300+ Blocks Apart)
                  </h3>
                </div>
                <div className="space-y-2.5">
                  {farVillages.map((v) => {
                    const meta = ARCHETYPE_BADGE[v.archetype] || ARCHETYPE_BADGE.frontier_hamlet;
                    const outskirtsZ = v.centerZ + v.radius + 3;
                    const surfY = getSurfaceHeight(seed, v.centerX, outskirtsZ) + 1;
                    return (
                      <div
                        key={v.id}
                        className={`bg-slate-900 border rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 ${
                          v.isHardVillage ? 'border-rose-500/60' : 'border-slate-700/80'
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {v.isHardVillage ? (
                              <Skull className="w-4 h-4 text-rose-400 shrink-0" />
                            ) : (
                              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                            )}
                            <span className="font-display font-bold text-sm text-white">
                              {v.name}
                            </span>
                            <span
                              className={`text-[10px] font-mono px-2 py-0.5 rounded border ${meta.colorClass}`}
                            >
                              {meta.label}
                            </span>
                          </div>
                          <div className="text-xs text-slate-300">{meta.desc}</div>
                          <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                            Coords: ({v.centerX}, {v.centerZ}) · {v.dist}m away
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            onWarpToWaystone(
                              'overworld',
                              v.centerX + 0.5,
                              surfY,
                              outskirtsZ + 0.5,
                              v.name
                            );
                            onClose();
                          }}
                          className={`min-h-[44px] px-3.5 rounded-lg text-xs font-bold text-white shrink-0 ${
                            v.isHardVillage
                              ? 'bg-rose-600 hover:bg-rose-500'
                              : 'bg-amber-600 hover:bg-amber-500'
                          }`}
                        >
                          {v.isHardVillage ? 'Raid Outskirts' : 'Scout Village'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-800">
                <h3 className="text-xs font-mono uppercase tracking-wider text-violet-300">
                  Nearby Frontier Wilderness Builds (Pyramids, Watchtowers, Shrines &amp; Cabins)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {wildernessBuilds.map((b) => {
                    const surfY = getSurfaceHeight(seed, b.x, b.z + b.halfExtent + 2) + 1;
                    return (
                      <div
                        key={b.id}
                        className="bg-slate-900 border border-slate-700/80 rounded-xl p-3 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <Landmark className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                            <span className="font-display font-bold text-xs text-violet-200 truncate">
                              {b.name}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-slate-400 tabular-nums mt-0.5">
                            ({b.x}, {b.z}) · {b.dist}m away · Loot Chest
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            onWarpToWaystone(
                              'overworld',
                              b.x + 0.5,
                              surfY,
                              b.z + b.halfExtent + 2.5,
                              b.name
                            );
                            onClose();
                          }}
                          className="min-h-[38px] px-3 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shrink-0"
                        >
                          Warp
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'dimensions' && (
            <div className="grid grid-cols-1 gap-3">
              {(['overworld', 'nether', 'the_end', 'twilight'] as DimensionId[]).map((dimId) => {
                const spec = DIMENSION_SPECS[dimId];
                const boss = WORLD_BOSSES[spec.bossId];
                const unlocked = hasPortal(dimId);
                const isHere = activeDimension === dimId;
                return (
                  <div
                    key={dimId}
                    className="bg-slate-900 border border-slate-700/80 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1 max-w-lg">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-display font-bold text-base"
                          style={{ color: spec.accentColor }}
                        >
                          {spec.name}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">
                          (Recommended Lv.{spec.recommendedLevel}+)
                        </span>
                      </div>
                      <p className="text-xs text-slate-300">{spec.subtitle}</p>
                      <p className="text-[11px] text-slate-400">
                        Boss: {boss.name} at ({boss.arenaX}, {boss.arenaZ}) ·{' '}
                        {unlocked
                          ? 'Portal Active'
                          : `Craft & place ${
                              dimId === 'nether'
                                ? 'Nether Portal'
                                : dimId === 'the_end'
                                  ? 'End Portal Frame (Eyes of Ender)'
                                  : 'Twilight Portal'
                            }`}
                      </p>
                    </div>
                    <button
                      disabled={!unlocked}
                      onClick={() => {
                        onTravelDimension(dimId);
                        onClose();
                      }}
                      className={`min-h-[44px] px-4 rounded-lg text-xs font-bold ${
                        isHere
                          ? 'bg-emerald-700/70 text-emerald-100'
                          : unlocked
                            ? 'bg-sky-600 hover:bg-sky-500 text-white'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {isHere
                        ? 'Warp to Realm Spawn'
                        : unlocked
                          ? 'Enter Realm'
                          : 'Rift Locked'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'bosses' && (
            <div className="space-y-3">
              {WORLD_BOSS_LIST.map((boss) => {
                const slain = defeatedBossIds.includes(boss.id);
                const realmUnlocked = hasPortal(boss.dimensionId);
                const hasKey = getCount('boss_key') > 0;
                return (
                  <div
                    key={boss.id}
                    className="bg-slate-900 border border-slate-700/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {boss.id === 'cinder_colossus' ? (
                          <Flame className="w-4 h-4 text-orange-400" />
                        ) : (
                          <Sparkles className="w-4 h-4 text-violet-400" />
                        )}
                        <span
                          className="font-display font-bold text-sm"
                          style={{ color: boss.accentColor }}
                        >
                          {boss.name}
                        </span>
                        <span className="text-[11px] font-mono text-amber-300">
                          [{boss.difficultyLabel}]
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">
                          {slain ? '[Defeated]' : '[Active]'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300">
                        {boss.title} · {DIMENSION_SPECS[boss.dimensionId].name} ({boss.arenaX},{' '}
                        {boss.arenaZ})
                      </p>
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        {boss.maxHp} HP · Spawns Tier {boss.difficultyTier} Loot Chest with{' '}
                        {boss.signatureGearIds.map((id) => ITEMS[id]?.name || id).join(', ')},{' '}
                        {ITEMS[boss.trophyId]?.name || boss.trophyId}, custom gear &amp; +{boss.rewardXp} XP
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        disabled={!realmUnlocked}
                        onClick={() => {
                          onWarpToBossArena(boss.id, false);
                          onClose();
                        }}
                        className="min-h-[44px] px-3.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-600 text-xs font-bold text-slate-100"
                      >
                        Warp to Arena
                      </button>
                      <button
                        disabled={!realmUnlocked || !hasKey}
                        onClick={() => {
                          onWarpToBossArena(boss.id, true);
                          onClose();
                        }}
                        className="min-h-[44px] px-3.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:bg-slate-800 disabled:text-slate-500 text-xs font-bold text-white"
                      >
                        {hasKey ? 'Summon (Boss Key)' : 'Need Boss Key'}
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
