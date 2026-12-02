import React, { useState } from 'react';
import {
  Box,
  Cpu,
  Eye,
  EyeOff,
  Grid,
  Hammer,
  Home,
  Lock,
  MapPin,
  PackageCheck,
  Pickaxe,
  RotateCcw,
  ShieldCheck,
  ToggleLeft,
  Trash2,
  UserMinus,
  UserPlus,
  X,
  Zap,
} from 'lucide-react';
import {
  CLAIM_PERMISSION_LABELS,
  CLAIM_SIZE,
  DEFAULT_MAX_FTB_CLAIM_CHUNKS,
  DEFAULT_MAX_FTB_FORCE_LOADED_CHUNKS,
  DEFAULT_TRUSTED_PERMISSIONS,
  findClaimAtChunk,
  FTB_TEAM_COLORS,
  getClaimDimensions,
  getClaimedChunksForClaim,
  getTrustedFriendPermissions,
  isClaimOwner,
  isInsideClaim12x12,
  isTrustedFriendOnClaim,
  worldToFtbChunk,
} from '../engine/claims';
import { getBiomeAt, getSettlementNear } from '../engine/terrain';
import { ITEMS } from '../data/catalog';
import { getNextBuildZoneTier } from '../data/rpgFtbData';
import type {
  CharacterProfile,
  ClaimPermissionKey,
  FtbClaimedChunk,
  LandClaim12x12,
  PersonalSpawnPoint,
  RemotePlayer,
  ResourceItemId,
  TrustedFriend,
  TrustedFriendPermissions,
} from '../types/game';

interface ClaimManagerModalProps {
  seed?: number;
  claims: LandClaim12x12[];
  focusedClaimId: string | null;
  localUid: string;
  localDisplayName: string;
  character?: CharacterProfile;
  storageInventory?: Partial<Record<ResourceItemId, number>>;
  playerX: number;
  playerZ: number;
  onlinePlayers: RemotePlayer[];
  showClaimBorders: boolean;
  personalSpawn: PersonalSpawnPoint | null;
  claimSizeX: number;
  claimSizeZ: number;
  onChangeClaimSize: (sizeX: number, sizeZ: number) => void;
  onToggleClaimBorders: () => void;
  onClaimHere: () => void;
  onSyncFtbChunks?: (
    claimId: string,
    claimedChunks: FtbClaimedChunk[],
    teamColor?: string
  ) => void;
  onExpandClaim?: (claimId: string, nextSize: number) => void;
  onSetSpawnHere: () => void;
  onSetSpawnAtClaim: (claimId: string) => void;
  onClearPersonalSpawn: () => void;
  onTeleportToSpawn: () => void;
  onAddTrustedFriend: (claimId: string, friend: TrustedFriend) => void;
  onUpdateTrustedFriendPermissions: (
    claimId: string,
    friendUidOrName: string,
    permissions: TrustedFriendPermissions
  ) => void;
  onRemoveTrustedFriend: (claimId: string, friendUidOrName: string) => void;
  onRenameClaim: (claimId: string, label: string) => void;
  onDeleteClaim: (claimId: string) => void;
  onClose: () => void;
}

const PERMISSION_KEYS: ClaimPermissionKey[] = [
  'build',
  'breakBlocks',
  'toggleMachines',
  'openChests',
  'useLevers',
  'workerStorage',
];

export const ClaimManagerModal: React.FC<ClaimManagerModalProps> = ({
  seed = 1001,
  claims,
  focusedClaimId,
  localUid,
  localDisplayName,
  character,
  storageInventory,
  playerX,
  playerZ,
  onlinePlayers,
  showClaimBorders,
  personalSpawn,
  onToggleClaimBorders,
  onClaimHere,
  onSyncFtbChunks,
  onExpandClaim,
  onSetSpawnHere,
  onSetSpawnAtClaim,
  onClearPersonalSpawn,
  onTeleportToSpawn,
  onAddTrustedFriend,
  onUpdateTrustedFriendPermissions,
  onRemoveTrustedFriend,
  onRenameClaim,
  onDeleteClaim,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(
    focusedClaimId || claims.find((c) => c.ownerId === localUid)?.id || claims[0]?.id || null
  );
  const [mapMode, setMapMode] = useState<'claim' | 'forceload'>('claim');
  const [friendNameInput, setFriendNameInput] = useState('');
  const [newFriendPerms, setNewFriendPerms] = useState<TrustedFriendPermissions>({
    ...DEFAULT_TRUSTED_PERMISSIONS,
  });
  const [renameInput, setRenameInput] = useState('');

  const identity = { uid: localUid, displayName: localDisplayName };
  const myOwnedClaim = claims.find((c) => isClaimOwner(c, identity)) || null;
  const activeClaim =
    claims.find((c) => c.id === selectedId) || myOwnedClaim || claims[0] || null;
  const isOwner = activeClaim ? isClaimOwner(activeClaim, identity) : false;
  const isTrusted = activeClaim ? isTrustedFriendOnClaim(activeClaim, identity) : false;
  const standingInActiveClaim = activeClaim
    ? isInsideClaim12x12(activeClaim, playerX, playerZ)
    : false;
  const standingClaim = claims.find((c) => isInsideClaim12x12(c, playerX, playerZ)) || null;
  const canSetSpawnWhereStanding = standingClaim
    ? isTrustedFriendOnClaim(standingClaim, identity)
    : false;

  const otherOnlinePlayers = onlinePlayers.filter((p) => p.uid !== localUid);
  const activeDims = activeClaim ? getClaimDimensions(activeClaim) : { sizeX: 12, sizeZ: 12 };
  const activeClaimedChunks = activeClaim ? getClaimedChunksForClaim(activeClaim) : [];
  const activeChunkCount = activeClaimedChunks.length || 1;
  const forceLoadedCount = activeClaimedChunks.filter((ch) => ch.forceLoaded).length;
  const maxChunks = activeClaim?.maxChunks || DEFAULT_MAX_FTB_CLAIM_CHUNKS;
  const maxForceLoaded =
    activeClaim?.maxForceLoadedChunks || DEFAULT_MAX_FTB_FORCE_LOADED_CHUNKS;
  const teamColor = activeClaim?.teamColor || '#10b981';

  const nextExpandTier =
    activeClaim && isOwner ? getNextBuildZoneTier(activeDims.sizeX, activeDims.sizeZ) : null;
  const getCombinedCount = (itemId: ResourceItemId): number =>
    (character?.inventory[itemId] || 0) + (storageInventory?.[itemId] || 0);

  const { cx: playerCx, cz: playerCz } = worldToFtbChunk(playerX, playerZ);
  const gridRadius = 4; // 9x9 interactive FTB Chunks map centered on player

  const handleChunkCellClick = (cx: number, cz: number) => {
    const worldCenterX = cx * CLAIM_SIZE + CLAIM_SIZE * 0.5;
    const worldCenterZ = cz * CLAIM_SIZE + CLAIM_SIZE * 0.5;
    const townAtChunk = getSettlementNear(seed, worldCenterX, worldCenterZ, 4);
    if (townAtChunk) return;

    const existingOwnerHit = findClaimAtChunk(claims, cx, cz);
    const existingOwnerClaim = existingOwnerHit?.claim || null;
    if (existingOwnerClaim && !isClaimOwner(existingOwnerClaim, identity)) {
      setSelectedId(existingOwnerClaim.id);
      return;
    }

    if (!myOwnedClaim) {
      onClaimHere();
      return;
    }

    if (!onSyncFtbChunks) return;
    const currentChunks = getClaimedChunksForClaim(myOwnedClaim);
    const idx = currentChunks.findIndex((ch) => ch.cx === cx && ch.cz === cz);

    if (mapMode === 'forceload') {
      if (idx === -1) {
        if (currentChunks.length >= maxChunks) return;
        const canForce = forceLoadedCount < maxForceLoaded;
        onSyncFtbChunks(
          myOwnedClaim.id,
          [...currentChunks, { cx, cz, forceLoaded: canForce }],
          myOwnedClaim.teamColor || '#10b981'
        );
      } else {
        const cur = currentChunks[idx];
        if (!cur.forceLoaded && forceLoadedCount >= maxForceLoaded) return;
        const updated = currentChunks.map((ch, i) =>
          i === idx ? { ...ch, forceLoaded: !ch.forceLoaded } : ch
        );
        onSyncFtbChunks(myOwnedClaim.id, updated, myOwnedClaim.teamColor || '#10b981');
      }
      return;
    }

    // Claim / Unclaim mode
    if (idx === -1) {
      if (currentChunks.length >= maxChunks) return;
      onSyncFtbChunks(
        myOwnedClaim.id,
        [...currentChunks, { cx, cz, forceLoaded: false }],
        myOwnedClaim.teamColor || '#10b981'
      );
    } else if (currentChunks.length > 1) {
      const updated = currentChunks.filter((_, i) => i !== idx);
      onSyncFtbChunks(myOwnedClaim.id, updated, myOwnedClaim.teamColor || '#10b981');
    }
  };

  const renderPermIcon = (key: ClaimPermissionKey) => {
    switch (key) {
      case 'toggleMachines':
        return <Cpu className="w-3 h-3" />;
      case 'build':
        return <Hammer className="w-3 h-3" />;
      case 'breakBlocks':
        return <Pickaxe className="w-3 h-3" />;
      case 'openChests':
        return <Box className="w-3 h-3" />;
      case 'useLevers':
        return <ToggleLeft className="w-3 h-3" />;
      case 'workerStorage':
        return <PackageCheck className="w-3 h-3" />;
    }
  };

  return (
    <div className="mobile-sheet-backdrop" onClick={onClose}>
      <div
        className="mobile-sheet-panel w-full max-w-4xl max-h-[93dvh] sm:max-h-[92dvh] mc-panel flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-sheet-handle" />
        <div className="flex items-center justify-between gap-2 border-b border-[#323b49] bg-[#171c24] px-3 sm:px-5 py-2.5 sm:py-3 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-lg font-bold text-[#f3f5f8] truncate flex items-center gap-2">
              <Grid className="w-4 h-4 text-[#10b981] shrink-0" />
              <span className="sm:hidden">FTB Chunks &amp; FTB Teams</span>
              <span className="hidden sm:inline">
                FTB Chunks &amp; FTB Teams · Chunk Map, Chunkloading &amp; Ally Permissions
              </span>
            </h2>
            <p className="hidden sm:block text-xs text-[#8d9cb0]">
              Click any 12×12 chunk cell on the biome map to Claim (up to {maxChunks} chunks) or Force-Load (up to {maxForceLoaded} chunks). Creeper explosions &amp; PvP are warded out inside claimed FTB Chunks.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close FTB Chunks Map"
            className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] p-1.5 rounded-lg flex items-center justify-center border border-[#323b49] bg-[#1e242e] text-[#a3b0c2] hover:text-[#f3f5f8] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5 sm:w-4 sm:h-4" />
          </button>
        </div>

        {/* FTB Chunks Status Toolbar */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 border-b border-[#323b49] bg-[#12161d] px-3 sm:px-5 py-2 shrink-0">
          <div className="flex flex-wrap items-center justify-between sm:justify-start gap-x-3 gap-y-1">
            <span className="text-[11px] sm:text-xs font-mono text-[#a3b0c2] tabular-nums">
              Chunk: [{playerCx}, {playerCz}] · Pos: ({Math.floor(playerX)}, {Math.floor(playerZ)})
            </span>
            <span className="text-[11px] font-mono text-[#10b981] tabular-nums">
              Claimed: {myOwnedClaim ? getClaimedChunksForClaim(myOwnedClaim).length : 0}/{maxChunks}
            </span>
            <span className="text-[11px] font-mono text-[#fbbf24] tabular-nums">
              ⚡ Force-Loaded: {forceLoadedCount}/{maxForceLoaded}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {!myOwnedClaim && (
              <button
                type="button"
                onClick={onClaimHere}
                className="min-h-[38px] inline-flex items-center justify-center gap-1.5 bg-[#10b981] px-3 py-1.5 text-xs font-bold text-[#08130e] hover:bg-[#34d399] cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                Claim Current FTB Chunk
              </button>
            )}
            <button
              type="button"
              onClick={onToggleClaimBorders}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 border border-[#323b49] bg-[#1e242e] px-2.5 py-1.5 text-xs text-[#f3f5f8] hover:border-[#10b981] cursor-pointer"
            >
              {showClaimBorders ? (
                <Eye className="w-3.5 h-3.5 text-[#10b981]" />
              ) : (
                <EyeOff className="w-3.5 h-3.5" />
              )}
              {showClaimBorders ? '3D Chunk Grid: On' : '3D Chunk Grid: Off'}
            </button>
          </div>
        </div>

        {/* Personal Spawn Point Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#323b49] bg-[#141922] px-3 sm:px-5 py-2 text-xs shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Home
              className={`w-4 h-4 shrink-0 ${
                personalSpawn ? 'text-[#38bdf8]' : 'text-[#fbbf24]'
              }`}
            />
            <div className="min-w-0 truncate">
              <span className="text-[#8d9cb0]">FTB Home Spawn: </span>
              {personalSpawn ? (
                <span className="font-mono text-[#38bdf8]">
                  {personalSpawn.claimLabel} ({Math.floor(personalSpawn.x)},{' '}
                  {Math.floor(personalSpawn.z)})
                </span>
              ) : (
                <span className="text-[#fbbf24]">Haven Town Square</span>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {canSetSpawnWhereStanding && (
              <button
                type="button"
                onClick={onSetSpawnHere}
                className="inline-flex items-center gap-1 bg-[#38bdf8] px-2.5 py-1 text-xs font-semibold text-[#08131a] hover:bg-[#7dd3fc] cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                Set Spawn
              </button>
            )}
            {personalSpawn && (
              <>
                <button
                  type="button"
                  onClick={onTeleportToSpawn}
                  className="inline-flex items-center gap-1 border border-[#38bdf8]/60 bg-[#1e242e] px-2.5 py-1 text-xs text-[#38bdf8] hover:border-[#38bdf8] cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5" />
                  Warp Home
                </button>
                <button
                  type="button"
                  onClick={onClearPersonalSpawn}
                  title="Reset spawn back to Haven Town Square"
                  className="inline-flex items-center gap-1 border border-[#323b49] bg-[#1e242e] px-2.5 py-1 text-xs text-[#a3b0c2] hover:text-[#f3f5f8] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          {/* Left Column: Interactive FTB Chunks 2D Biome Grid Map + Team Color + Claims List */}
          <div className="lg:col-span-5 space-y-3">
            <div className="border border-[#323b49] bg-[#171c24] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#f3f5f8] font-display">
                  FTB Chunks Map (9×9 Chunks)
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setMapMode('claim')}
                    className={`px-2 py-1 text-[10px] font-mono border cursor-pointer ${
                      mapMode === 'claim'
                        ? 'border-[#10b981] bg-[#10b981]/20 text-[#34d399] font-bold'
                        : 'border-[#323b49] bg-[#10141b] text-[#94a3b8]'
                    }`}
                  >
                    🛡️ Claim
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapMode('forceload')}
                    className={`px-2 py-1 text-[10px] font-mono border cursor-pointer inline-flex items-center gap-1 ${
                      mapMode === 'forceload'
                        ? 'border-[#fbbf24] bg-[#fbbf24]/20 text-[#fcd34d] font-bold'
                        : 'border-[#323b49] bg-[#10141b] text-[#94a3b8]'
                    }`}
                  >
                    <Zap className="w-3 h-3" />
                    Chunkload
                  </button>
                </div>
              </div>

              {/* 9x9 Interactive Overhead FTB Chunks Grid */}
              <div className="grid grid-cols-9 gap-0.5 bg-[#0b0e13] p-1.5 border border-[#262e3c] aspect-square max-w-[310px] mx-auto">
                {Array.from({ length: (gridRadius * 2 + 1) * (gridRadius * 2 + 1) }).map(
                  (_, idx) => {
                    const gx = (idx % (gridRadius * 2 + 1)) - gridRadius;
                    const gz = Math.floor(idx / (gridRadius * 2 + 1)) - gridRadius;
                    const cx = playerCx + gx;
                    const cz = playerCz + gz;
                    const isPlayerChunk = gx === 0 && gz === 0;
                    const sampleX = cx * CLAIM_SIZE + 6;
                    const sampleZ = cz * CLAIM_SIZE + 6;
                    const biome = getBiomeAt(seed, sampleX, sampleZ);
                    const settlement = getSettlementNear(seed, sampleX, sampleZ, 4);
                    const ownerHit = findClaimAtChunk(claims, cx, cz);
                    const ownerClaim = ownerHit?.claim || null;
                    const ownedByMe = ownerClaim ? isClaimOwner(ownerClaim, identity) : false;
                    const chunkEntry = ownerHit?.chunk;
                    const isForceLoaded = Boolean(chunkEntry?.forceLoaded);
                    const [r, g, b] = biome.minimapBaseRgb;
                    const claimColor =
                      ownerClaim?.teamColor || (ownedByMe ? '#10b981' : '#ef4444');

                    return (
                      <button
                        key={`${cx},${cz}`}
                        type="button"
                        onClick={() => handleChunkCellClick(cx, cz)}
                        title={`Chunk [${cx}, ${cz}] · ${biome.shortName}${
                          settlement
                            ? ` · ${settlement.name}`
                            : ownerClaim
                              ? ` · Claimed by ${ownerClaim.ownerName}${
                                  isForceLoaded ? ' (Force-Loaded)' : ''
                                }`
                              : ' · Click to Claim/Chunkload'
                        }`}
                        style={{
                          backgroundColor: `rgb(${r}, ${g}, ${b})`,
                          borderColor: ownerClaim
                            ? claimColor
                            : isPlayerChunk
                              ? '#f8fafc'
                              : 'rgba(15,23,42,0.55)',
                        }}
                        className="relative w-full h-full border flex items-center justify-center text-[9px] font-mono select-none cursor-pointer transition-transform hover:scale-105"
                      >
                        {ownerClaim && (
                          <span
                            style={{ backgroundColor: claimColor }}
                            className="absolute inset-0 opacity-45 pointer-events-none"
                          />
                        )}
                        {settlement && (
                          <span className="relative z-10 text-[9px] font-bold text-[#fde047] drop-shadow">
                            🏰
                          </span>
                        )}
                        {!settlement && isForceLoaded && (
                          <span className="relative z-10 text-[10px] font-bold text-[#fef08a] drop-shadow">
                            ⚡
                          </span>
                        )}
                        {isPlayerChunk && !isForceLoaded && !settlement && (
                          <span className="relative z-10 w-2 h-2 bg-white border border-black" />
                        )}
                      </button>
                    );
                  }
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#94a3b8]">
                <span>⬜ You ({playerCx}, {playerCz})</span>
                <span>⚡ Force-Loaded</span>
                <span>🏰 Town/Village</span>
              </div>

              {/* FTB Team Color Picker */}
              {myOwnedClaim && onSyncFtbChunks && (
                <div className="pt-2 border-t border-[#262e3c] flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-[#a3b0c2]">FTB Team Color:</span>
                  <div className="flex items-center gap-1.5">
                    {FTB_TEAM_COLORS.map((hexColor) => (
                      <button
                        key={hexColor}
                        type="button"
                        onClick={() =>
                          onSyncFtbChunks(
                            myOwnedClaim.id,
                            getClaimedChunksForClaim(myOwnedClaim),
                            hexColor
                          )
                        }
                        title={`Team Color ${hexColor}`}
                        style={{ backgroundColor: hexColor }}
                        className={`w-5 h-5 border cursor-pointer ${
                          teamColor === hexColor ? 'border-white scale-110' : 'border-black/60'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Active FTB Team Claims List */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[#8d9cb0]">
                Active FTB Team Claims ({claims.length})
              </div>
              {claims.map((c) => {
                const owned = isClaimOwner(c, identity);
                const allowed = isTrustedFriendOnClaim(c, identity);
                const cChunks = getClaimedChunksForClaim(c);
                const cForced = cChunks.filter((ch) => ch.forceLoaded).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(c.id);
                      setRenameInput(c.label);
                    }}
                    className={`w-full text-left p-2.5 border transition-colors cursor-pointer ${
                      activeClaim?.id === c.id
                        ? 'border-[#10b981] bg-[#10b981]/15'
                        : 'border-[#323b49] bg-[#171c24] hover:border-[#4b586d]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs sm:text-sm font-semibold text-[#f3f5f8] truncate flex items-center gap-1.5">
                        <span
                          style={{ backgroundColor: c.teamColor || '#10b981' }}
                          className="w-2.5 h-2.5 inline-block shrink-0"
                        />
                        {c.label}
                      </span>
                      <span
                        className={`font-mono text-[10px] ${
                          owned
                            ? 'text-[#10b981]'
                            : allowed
                              ? 'text-[#38bdf8]'
                              : 'text-[#ef4444]'
                        }`}
                      >
                        {owned ? 'TEAM OWNER' : allowed ? 'TEAM ALLY' : 'LOCKED'}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-[#34d399] tabular-nums">
                      {cChunks.length} Claimed {cChunks.length === 1 ? 'Chunk' : 'Chunks'} · ⚡{' '}
                      {cForced} Force-Loaded · {c.trustedFriends.length} Allies
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Selected FTB Team Claim Details & Ally Permissions */}
          <div className="lg:col-span-7">
            {!activeClaim ? (
              <div className="border border-[#323b49] bg-[#171c24] p-5 text-center text-xs text-[#8d9cb0]">
                Click any chunk on the FTB Chunks Map to claim your first 12×12 chunk and configure FTB Team Allies.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="border border-[#323b49] bg-[#171c24] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-display text-base font-bold text-[#f3f5f8] flex items-center gap-2">
                        <span
                          style={{ backgroundColor: activeClaim.teamColor || '#10b981' }}
                          className="w-3 h-3 inline-block"
                        />
                        {activeClaim.label}
                      </div>
                      <div className="mt-1 font-mono text-xs text-[#34d399] tabular-nums">
                        {activeChunkCount} FTB {activeChunkCount === 1 ? 'Chunk' : 'Chunks'} (
                        {activeDims.sizeX}×{activeDims.sizeZ} bounding box) · ⚡ {forceLoadedCount}{' '}
                        Force-Loaded
                      </div>
                      <div className="mt-1 text-xs text-[#8d9cb0]">
                        FTB Team Leader:{' '}
                        <span className="text-[#f3f5f8] font-medium">{activeClaim.ownerName}</span>{' '}
                        · Explosion Protection &amp; Creeper Defusal ON
                      </div>
                    </div>
                    <div
                      className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-mono shrink-0 ${
                        isTrusted ? 'text-[#10b981]' : 'text-[#ef4444]'
                      }`}
                    >
                      {isTrusted ? (
                        <ShieldCheck className="w-3.5 h-3.5" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                      {isOwner ? 'Team Owner' : isTrusted ? 'Team Ally' : 'Locked'}
                    </div>
                  </div>

                  {isTrusted && (
                    <div className="mt-3 pt-3 border-t border-[#262e3c] flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-[#9aa8bc]">
                        {personalSpawn?.claimId === activeClaim.id
                          ? `Your respawn is set here at (${Math.floor(personalSpawn.x)}, ${Math.floor(personalSpawn.z)}).`
                          : 'Set your personal spawn inside this FTB Team claim.'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSetSpawnAtClaim(activeClaim.id)}
                        className="inline-flex items-center gap-1.5 border border-[#38bdf8]/70 bg-[#38bdf8]/15 px-3 py-1.5 text-xs font-medium text-[#7dd3fc] hover:bg-[#38bdf8]/25 cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        {standingInActiveClaim ? 'Set Spawn at My Feet' : 'Set Spawn at Claim'}
                      </button>
                    </div>
                  )}

                  {isOwner && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (renameInput.trim()) {
                          onRenameClaim(activeClaim.id, renameInput.trim());
                        }
                      }}
                      className="mt-3 flex flex-col sm:flex-row gap-2"
                    >
                      <input
                        type="text"
                        value={renameInput}
                        onChange={(e) => setRenameInput(e.target.value)}
                        placeholder={activeClaim.label}
                        maxLength={32}
                        className="w-full sm:flex-1 min-h-[40px] sm:min-h-0 border border-[#323b49] bg-[#10141b] px-2.5 py-1.5 text-xs text-[#f3f5f8]"
                      />
                      <button
                        type="submit"
                        className="w-full sm:w-auto min-h-[40px] sm:min-h-0 border border-[#323b49] bg-[#1e242e] px-3 py-1.5 text-xs text-[#f3f5f8] hover:border-[#10b981] cursor-pointer"
                      >
                        Rename Team Claim
                      </button>
                    </form>
                  )}

                  {isOwner && nextExpandTier && onExpandClaim && (
                    <div className="mt-3 pt-3 border-t border-[#262e3c] space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-semibold text-[#fbbf24]">
                            Quick-Claim Ring → {nextExpandTier.label}
                          </div>
                          <div className="text-[11px] font-mono text-[#94a3b8] mt-0.5 flex flex-wrap gap-x-2">
                            <span
                              className={
                                (character?.credits ?? 0) >= nextExpandTier.coinCost
                                  ? 'text-[#fbbf24]'
                                  : 'text-[#f87171]'
                              }
                            >
                              {nextExpandTier.coinCost} Coins
                            </span>
                            {nextExpandTier.resourceCosts.map((rc) => {
                              const have = getCombinedCount(rc.itemId);
                              return (
                                <span
                                  key={rc.itemId}
                                  className={have >= rc.qty ? 'text-[#10b981]' : 'text-[#f87171]'}
                                >
                                  {rc.qty} {ITEMS[rc.itemId]?.shortName} ({have})
                                </span>
                              );
                            })}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={
                            (character?.credits ?? 0) < nextExpandTier.coinCost ||
                            nextExpandTier.resourceCosts.some(
                              (rc) => getCombinedCount(rc.itemId) < rc.qty
                            )
                          }
                          onClick={() => onExpandClaim(activeClaim.id, nextExpandTier.size)}
                          className="w-full sm:w-auto min-h-[40px] sm:min-h-[38px] bg-[#f59e0b] hover:bg-[#fbbf24] disabled:opacity-35 px-3 py-1.5 text-xs font-bold text-[#10141b] cursor-pointer shrink-0"
                        >
                          Expand Ring to {nextExpandTier.size}×{nextExpandTier.size}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* FTB Team Allies (Trusted Friends) & Granular 6-Permission Toggles */}
                <div className="border border-[#323b49] bg-[#171c24] p-4 space-y-3">
                  <div>
                    <div className="text-xs font-semibold text-[#f3f5f8]">
                      FTB Team Allies &amp; Granular Permissions ({activeClaim.trustedFriends.length})
                    </div>
                    <p className="text-[11px] text-[#8d9cb0] mt-0.5">
                      Grant FTB Team Allies permission to build, use machines, open chests, or let their Base Guards deposit loot directly inside your claim&apos;s machines.
                    </p>
                  </div>

                  {isOwner ? (
                    <div className="space-y-2.5 border border-[#262e3c] bg-[#12161e] p-3">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const clean = friendNameInput.trim();
                          if (!clean) return;
                          const matchedOnline = otherOnlinePlayers.find(
                            (p) =>
                              p.name.toLowerCase() === clean.toLowerCase() || p.uid === clean
                          );
                          onAddTrustedFriend(activeClaim.id, {
                            uid: matchedOnline?.uid || '',
                            displayName: matchedOnline?.name || clean,
                            permissions: { ...newFriendPerms },
                          });
                          setFriendNameInput('');
                        }}
                        className="flex flex-col sm:flex-row gap-2"
                      >
                        <input
                          type="text"
                          value={friendNameInput}
                          onChange={(e) => setFriendNameInput(e.target.value)}
                          placeholder="Ally player name..."
                          maxLength={32}
                          className="w-full sm:flex-1 min-h-[40px] sm:min-h-0 border border-[#323b49] bg-[#10141b] px-3 py-1.5 text-xs text-[#f3f5f8] focus:border-[#10b981] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="w-full sm:w-auto min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1 bg-[#10b981] px-3 py-1.5 text-xs font-semibold text-[#08130e] hover:bg-[#34d399] cursor-pointer whitespace-nowrap"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Add FTB Team Ally
                        </button>
                      </form>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-mono text-[#8d9cb0] mr-1">
                          Default Ally Permissions:
                        </span>
                        {PERMISSION_KEYS.map((permKey) => {
                          const enabled = newFriendPerms[permKey];
                          return (
                            <button
                              key={permKey}
                              type="button"
                              onClick={() =>
                                setNewFriendPerms((prev) => ({
                                  ...prev,
                                  [permKey]: !prev[permKey],
                                }))
                              }
                              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono border cursor-pointer transition-colors ${
                                enabled
                                  ? 'border-[#10b981] bg-[#10b981]/20 text-[#34d399]'
                                  : 'border-[#323b49] bg-[#10141b] text-[#64748b]'
                              }`}
                            >
                              {renderPermIcon(permKey)}
                              {CLAIM_PERMISSION_LABELS[permKey]}: {enabled ? 'YES' : 'NO'}
                            </button>
                          );
                        })}
                      </div>

                      {otherOnlinePlayers.length > 0 && (
                        <div>
                          <div className="text-[11px] text-[#8d9cb0] mb-1.5">
                            Quick-Add Online Players:
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {otherOnlinePlayers.map((p) => (
                              <button
                                key={p.clientId}
                                type="button"
                                onClick={() =>
                                  onAddTrustedFriend(activeClaim.id, {
                                    uid: p.uid,
                                    displayName: p.name,
                                    permissions: { ...newFriendPerms },
                                  })
                                }
                                className="border border-[#323b49] bg-[#10141b] px-2.5 py-1 text-xs text-[#f3f5f8] hover:border-[#10b981] cursor-pointer"
                              >
                                + {p.name}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-xs text-[#8d9cb0]">
                      Only {activeClaim.ownerName} can manage FTB Team Allies on this claim.
                    </div>
                  )}

                  {activeClaim.trustedFriends.length === 0 ? (
                    <div className="text-xs text-[#8d9cb0] py-2">
                      No FTB Team Allies added yet.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {activeClaim.trustedFriends.map((f, idx) => {
                        const perms = getTrustedFriendPermissions(f);
                        const friendKey = f.uid || f.displayName;
                        return (
                          <div
                            key={`${friendKey}_${idx}`}
                            className="border border-[#262e3c] bg-[#10141b] p-3 text-xs space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <ShieldCheck className="w-3.5 h-3.5 text-[#38bdf8]" />
                                <span className="font-semibold text-[#f3f5f8]">
                                  {f.displayName}
                                </span>
                                <span className="text-[10px] font-mono text-[#10b981]">
                                  FTB TEAM ALLY
                                </span>
                              </div>
                              {isOwner && (
                                <button
                                  type="button"
                                  onClick={() => onRemoveTrustedFriend(activeClaim.id, friendKey)}
                                  className="inline-flex items-center gap-1 text-[#ef4444] hover:text-[#fca5a5] cursor-pointer"
                                >
                                  <UserMinus className="w-3.5 h-3.5" />
                                  Remove
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1">
                              {PERMISSION_KEYS.map((permKey) => {
                                const allowed = perms[permKey];
                                return (
                                  <button
                                    key={permKey}
                                    type="button"
                                    disabled={!isOwner}
                                    onClick={() => {
                                      if (!isOwner) return;
                                      onUpdateTrustedFriendPermissions(activeClaim.id, friendKey, {
                                        ...perms,
                                        [permKey]: !allowed,
                                      });
                                    }}
                                    className={`flex items-center justify-between gap-1 px-2 py-1.5 border text-[10px] font-mono transition-colors ${
                                      allowed
                                        ? 'border-[#10b981]/70 bg-[#10b981]/15 text-[#34d399]'
                                        : 'border-[#323b49] bg-[#151a23] text-[#64748b]'
                                    } ${isOwner ? 'cursor-pointer hover:border-[#38bdf8]' : 'cursor-default'}`}
                                  >
                                    <span className="inline-flex items-center gap-1 truncate">
                                      {renderPermIcon(permKey)}
                                      <span className="truncate">
                                        {permKey === 'toggleMachines'
                                          ? 'Machines'
                                          : permKey === 'build'
                                            ? 'Place'
                                            : permKey === 'breakBlocks'
                                              ? 'Break'
                                              : permKey === 'openChests'
                                                ? 'Chests'
                                                : permKey === 'workerStorage'
                                                  ? 'Guard Loot'
                                                  : 'Levers'}
                                      </span>
                                    </span>
                                    <span className="font-bold shrink-0">
                                      {allowed ? 'ON' : 'OFF'}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {isOwner && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteClaim(activeClaim.id);
                        setSelectedId(null);
                      }}
                      className="inline-flex items-center gap-1.5 border border-[#ef4444]/50 px-3 py-1.5 text-xs text-[#fca5a5] hover:bg-[#ef4444]/15 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Unclaim All FTB Chunks
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
