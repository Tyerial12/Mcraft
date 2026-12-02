import React, { useMemo, useState } from 'react';
import {
  Grid3x3,
  Layers,
  MapPin,
  Shield,
  ShieldAlert,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  FTB_MAX_CLAIMED_CHUNKS,
  FTB_MAX_FORCE_LOADED_CHUNKS,
  getPlayerFtbChunkStats,
  worldToFtbChunk,
} from '../engine/claims';
import { CHUNK_SIZE, getBiomeIdAt } from '../engine/terrain';
import type { DimensionId, LandClaim12x12 } from '../types/game';

interface FtbChunksMapModalProps {
  open: boolean;
  onClose: () => void;
  seed: number;
  dimensionId: DimensionId;
  playerX: number;
  playerZ: number;
  localUid: string;
  localDisplayName: string;
  claims: LandClaim12x12[];
  showChunkBorders: boolean;
  onToggleChunkBorders: () => void;
  onToggleChunkClaim: (cx: number, cz: number, teamColor: string) => void;
  onToggleChunkForceLoad: (cx: number, cz: number) => void;
  onToggleExplosionProtection: (enabled: boolean) => void;
  onUpdateTeamColor: (color: string) => void;
  onAddTrustedFriend: (name: string) => void;
  onRemoveTrustedFriend: (name: string) => void;
}

const TEAM_COLORS = [
  '#10b981',
  '#38bdf8',
  '#f59e0b',
  '#a855f7',
  '#ef4444',
  '#ec4899',
];

function getChunkBiomeColor(seed: number, cx: number, cz: number, dim: DimensionId): string {
  if (dim === 'nether') return '#5c2323';
  if (dim === 'the_end') return '#3f3b2e';
  if (dim === 'twilight') return '#1c3a32';
  const wx = cx * CHUNK_SIZE + Math.floor(CHUNK_SIZE / 2);
  const wz = cz * CHUNK_SIZE + Math.floor(CHUNK_SIZE / 2);
  const biome = getBiomeIdAt(seed, wx, wz);
  switch (biome) {
    case 'emerald_plains':
      return '#2d5a27';
    case 'dark_forest':
      return '#182f22';
    case 'desert_dunes':
      return '#8a7a47';
    case 'snowy_tundra':
      return '#6a7f8c';
    case 'mesa_badlands':
      return '#75462b';
    case 'craggy_highlands':
      return '#4b5563';
    default:
      return '#2d5a27';
  }
}

export const FtbChunksMapModal: React.FC<FtbChunksMapModalProps> = ({
  open,
  onClose,
  seed,
  dimensionId,
  playerX,
  playerZ,
  localUid,
  claims,
  showChunkBorders,
  onToggleChunkBorders,
  onToggleChunkClaim,
  onToggleChunkForceLoad,
  onToggleExplosionProtection,
  onUpdateTeamColor,
  onAddTrustedFriend,
  onRemoveTrustedFriend,
}) => {
  const [clickMode, setClickMode] = useState<'claim' | 'forceload'>('claim');
  const [friendInput, setFriendInput] = useState('');
  const [hoveredChunk, setHoveredChunk] = useState<{ cx: number; cz: number } | null>(null);

  const playerChunk = useMemo(
    () => worldToFtbChunk(Math.floor(playerX), Math.floor(playerZ)),
    [playerX, playerZ]
  );

  const myClaimRecord = useMemo(
    () => claims.find((c) => c.ownerId === localUid) ?? null,
    [claims, localUid]
  );

  const stats = useMemo(
    () => getPlayerFtbChunkStats(claims, localUid),
    [claims, localUid]
  );

  const teamColor = myClaimRecord?.teamColor || '#10b981';
  const explosionProtected = myClaimRecord?.explosionProtection !== false;
  const trustedFriends = myClaimRecord?.trustedFriends || [];

  const chunkOwnerMap = useMemo(() => {
    const map = new Map<
      string,
      {
        ownerId: string;
        ownerName: string;
        teamColor: string;
        forceLoaded: boolean;
      }
    >();
    for (const claim of claims) {
      const color = claim.teamColor || '#10b981';
      if (Array.isArray(claim.claimedChunks) && claim.claimedChunks.length > 0) {
        for (const ch of claim.claimedChunks) {
          map.set(`${ch.cx},${ch.cz}`, {
            ownerId: claim.ownerId,
            ownerName: claim.ownerName,
            teamColor: color,
            forceLoaded: Boolean(ch.forceLoaded),
          });
        }
      } else {
        const originChunk = worldToFtbChunk(claim.minX, claim.minZ);
        map.set(`${originChunk.cx},${originChunk.cz}`, {
          ownerId: claim.ownerId,
          ownerName: claim.ownerName,
          teamColor: color,
          forceLoaded: false,
        });
      }
    }
    return map;
  }, [claims]);

  if (!open) return null;

  const RADIUS = 7; // 15x15 interactive FTB Chunks grid
  const rows: number[] = [];
  const cols: number[] = [];
  for (let dz = -RADIUS; dz <= RADIUS; dz++) rows.push(playerChunk.cz + dz);
  for (let dx = -RADIUS; dx <= RADIUS; dx++) cols.push(playerChunk.cx + dx);

  const hoveredKey = hoveredChunk ? `${hoveredChunk.cx},${hoveredChunk.cz}` : null;
  const hoveredClaim = hoveredKey ? chunkOwnerMap.get(hoveredKey) : undefined;

  const handleCellClick = (e: React.MouseEvent, cx: number, cz: number) => {
    e.preventDefault();
    if (e.shiftKey || clickMode === 'forceload') {
      onToggleChunkForceLoad(cx, cz);
    } else {
      onToggleChunkClaim(cx, cz, teamColor);
    }
  };

  const handleAddFriend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = friendInput.trim();
    if (!trimmed) return;
    onAddTrustedFriend(trimmed);
    setFriendInput('');
  };

  return (
    <div className="mobile-sheet-backdrop" onClick={onClose}>
      <div
        className="mobile-sheet-panel ftb-panel w-full max-w-4xl flex flex-col overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-sheet-handle" aria-hidden="true" />
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between border-b-2 border-[#171b22] bg-[#1e232c] px-4 sm:px-5 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <MapPin className="h-5 w-5 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-['Oxanium'] text-sm sm:text-base font-bold tracking-wide text-slate-100 truncate">
                FTB CHUNKS — LAND CLAIMING &amp; FORCE-LOADING
              </h2>
              <p className="font-mono text-[11px] sm:text-xs text-slate-400 truncate">
                Tap/Click: Claim · Shift/Toggle: Force-Load · Chunk ({playerChunk.cx}, {playerChunk.cz})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center ftb-slot text-slate-300 hover:border-slate-500 hover:text-white cursor-pointer shrink-0"
            title="Close (M / Esc)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y grid grid-cols-1 gap-5 p-4 sm:p-5 lg:grid-cols-[1fr_290px]">
          {/* Left: 15x15 Interactive Chunk Grid */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setClickMode('claim')}
                  className={`flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    clickMode === 'claim'
                      ? 'border-emerald-500 bg-emerald-950/80 text-emerald-300'
                      : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Shield className="h-3.5 w-3.5" />
                  Claim Mode
                </button>
                <button
                  onClick={() => setClickMode('forceload')}
                  className={`flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    clickMode === 'forceload'
                      ? 'border-amber-500 bg-amber-950/80 text-amber-300'
                      : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  Force-Load Mode
                </button>
              </div>

              <button
                onClick={onToggleChunkBorders}
                className={`flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  showChunkBorders
                    ? 'border-cyan-500 bg-cyan-950/80 text-cyan-300'
                    : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Grid3x3 className="h-3.5 w-3.5" />
                3D Borders (F9): {showChunkBorders ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Map Grid */}
            <div className="mx-auto w-full max-w-[495px] border border-slate-700 bg-[#080b10] p-2">
              <div className="mb-1 flex justify-between font-mono text-[10px] text-slate-500">
                <span>NW</span>
                <span>NORTH (-Z)</span>
                <span>NE</span>
              </div>
              <div
                className="grid gap-[1px] bg-slate-800/80"
                style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}
              >
                {rows.map((cz) =>
                  cols.map((cx) => {
                    const key = `${cx},${cz}`;
                    const claimed = chunkOwnerMap.get(key);
                    const isMine = claimed?.ownerId === localUid;
                    const isPlayerHere = cx === playerChunk.cx && cz === playerChunk.cz;
                    const bg = getChunkBiomeColor(seed, cx, cz, dimensionId);

                    return (
                      <button
                        key={key}
                        onClick={(e) => handleCellClick(e, cx, cz)}
                        onMouseEnter={() => setHoveredChunk({ cx, cz })}
                        onMouseLeave={() => setHoveredChunk(null)}
                        className="relative aspect-square w-full transition-transform hover:z-10 hover:scale-105 focus:outline-none"
                        style={{
                          backgroundColor: bg,
                          boxShadow: claimed
                            ? `inset 0 0 0 2px ${claimed.teamColor}`
                            : undefined,
                        }}
                        title={`Chunk (${cx}, ${cz})${
                          claimed
                            ? ` — ${claimed.ownerName}${claimed.forceLoaded ? ' [Force-Loaded]' : ''}`
                            : ' — Wilderness'
                        }`}
                      >
                        {claimed && (
                          <div
                            className="absolute inset-0"
                            style={{
                              backgroundColor: claimed.teamColor,
                              opacity: isMine ? 0.36 : 0.28,
                            }}
                          />
                        )}
                        {claimed?.forceLoaded && (
                          <div
                            className="absolute inset-0"
                            style={{
                              backgroundImage:
                                'repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(251,191,36,0.75) 3px, rgba(251,191,36,0.75) 5px)',
                            }}
                          />
                        )}
                        {isPlayerHere && (
                          <span className="absolute inset-0 flex items-center justify-center">
                            <span className="h-2.5 w-2.5 border border-black bg-white shadow" />
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
              {/* Hover Coordinate Readout */}
              <div className="mt-2 flex items-center justify-between border-t border-slate-800 pt-1.5 font-mono text-xs text-slate-300">
                <span>
                  {hoveredChunk
                    ? `Chunk (${hoveredChunk.cx}, ${hoveredChunk.cz}) · X ${hoveredChunk.cx * CHUNK_SIZE}..${
                        hoveredChunk.cx * CHUNK_SIZE + CHUNK_SIZE - 1
                      }`
                    : `Standing in Chunk (${playerChunk.cx}, ${playerChunk.cz})`}
                </span>
                <span className="text-emerald-400">
                  {hoveredClaim
                    ? `${hoveredClaim.ownerName}${hoveredClaim.forceLoaded ? ' · Force-Loaded' : ''}`
                    : 'Wilderness'}
                </span>
              </div>
            </div>
          </div>

          {/* Right: FTB Chunks Settings & Party Panel */}
          <div className="flex flex-col gap-4 border-l border-slate-800 pl-0 lg:pl-5">
            {/* Quotas */}
            <div className="border border-slate-800 bg-slate-900/70 p-3">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Layers className="h-3.5 w-3.5 text-emerald-400" />
                Chunk Quotas
              </div>
              <div className="space-y-2 font-mono text-xs tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Claimed Chunks</span>
                  <span className="font-bold text-emerald-400">
                    {stats.claimedCount} / {FTB_MAX_CLAIMED_CHUNKS}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-slate-800">
                  <div
                    className="h-full bg-emerald-500"
                    style={{
                      width: `${Math.min(100, (stats.claimedCount / FTB_MAX_CLAIMED_CHUNKS) * 100)}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-slate-300">Force-Loaded</span>
                  <span className="font-bold text-amber-400">
                    {stats.forceLoadedCount} / {FTB_MAX_FORCE_LOADED_CHUNKS}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-slate-800">
                  <div
                    className="h-full bg-amber-400"
                    style={{
                      width: `${Math.min(
                        100,
                        (stats.forceLoadedCount / FTB_MAX_FORCE_LOADED_CHUNKS) * 100
                      )}%`,
                    }}
                  />
                </div>
                <p className="pt-1 font-sans text-[11px] leading-relaxed text-slate-400">
                  Force-loaded chunks keep reactors, Flux networks, ME drives, and Auto-Sieves running even while exploring the Nether or The End.
                </p>
              </div>
            </div>

            {/* Explosion & Team Protection */}
            <div className="border border-slate-800 bg-slate-900/70 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                  Creeper Grief Protection
                </span>
                <button
                  onClick={() => onToggleExplosionProtection(!explosionProtected)}
                  className={`border px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                    explosionProtected
                      ? 'border-emerald-500 bg-emerald-950 text-emerald-300'
                      : 'border-rose-500 bg-rose-950 text-rose-300'
                  }`}
                >
                  {explosionProtected ? 'PROTECTED' : 'OFF'}
                </button>
              </div>

              <div className="mt-3">
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Team Claim Color
                </div>
                <div className="flex items-center gap-2">
                  {TEAM_COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => onUpdateTeamColor(c)}
                      className={`h-6 w-6 border-2 ${
                        teamColor === c ? 'border-white scale-110' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: c }}
                      title={c}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Trusted Allies */}
            <div className="border border-slate-800 bg-slate-900/70 p-3">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Users className="h-3.5 w-3.5 text-sky-400" />
                FTB Teams — Trusted Allies
              </div>
              <form onSubmit={handleAddFriend} className="mb-2 flex gap-1.5">
                <input
                  type="text"
                  value={friendInput}
                  onChange={(e) => setFriendInput(e.target.value)}
                  placeholder="Player name..."
                  className="min-w-0 flex-1 border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex items-center gap-1 border border-emerald-600 bg-emerald-900/70 px-2.5 py-1 text-xs font-semibold text-emerald-200 hover:bg-emerald-800"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Add
                </button>
              </form>
              {trustedFriends.length === 0 ? (
                <p className="text-[11px] text-slate-500">
                  No allies added. Only you can build, mine, or open chests inside claimed chunks.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {trustedFriends.map((f) => {
                    const key = f.uid || f.displayName;
                    return (
                      <span
                        key={key}
                        className="inline-flex items-center gap-1.5 border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-[11px] text-slate-200"
                      >
                        {f.displayName}
                        <button
                          onClick={() => onRemoveTrustedFriend(key)}
                          className="text-slate-500 hover:text-rose-400"
                        >
                          ×
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
