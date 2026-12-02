import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  CloudFog,
  CloudRain,
  Coins,
  Compass,
  Crown,
  Feather,
  Flame,
  Gift,
  Heart,
  Home,
  Lock,
  MapPin,
  Moon,
  Navigation,
  Package,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Skull,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Terminal,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  ESSENTIALSX_KITS,
  ITEMS,
  MCMMO_SKILL_SPECS,
} from '../data/catalog';
import type {
  AuctionListing,
  DeathGravestoneRecord,
  DimensionId,
  JobBoardContract,
  JobRoleId,
  JobRoleProgress,
  JourneyWaypoint,
  McmmoSkillId,
  McmmoSkillProgress,
  PassiveAnimalKind,
  RemotePlayer,
  ResourceItemId,
  SavedHomeLocation,
  WeatherKind,
  WorldMapType,
  WorldMode,
} from '../types/game';

export type ServerPluginTab = 'essentials' | 'waypoints' | 'mcmmo' | 'owner_op' | 'auction' | 'jobs';

interface ServerPluginsModalProps {
  initialTab?: ServerPluginTab;
  mapType?: WorldMapType;
  credits: number;
  inventory: Partial<Record<ResourceItemId, number>>;
  savedHomes: SavedHomeLocation[];
  kitCooldowns: Record<string, number>;
  mcmmoSkills: Record<McmmoSkillId, McmmoSkillProgress>;
  activeMcmmoAbility: { skill: McmmoSkillId; expiresAt: number } | null;
  activeJobs: JobRoleId[];
  jobProgress?: Partial<Record<JobRoleId, JobRoleProgress>>;
  activeJobContracts?: JobBoardContract[];
  guildRankXp?: number;
  maxActiveJobs?: number;
  auctionListings: AuctionListing[];
  onlinePlayers: RemotePlayer[];
  localUid: string;
  onSetHome: (name: string) => void;
  onTeleportHome: (name: string) => void;
  onDeleteHome: (name: string) => void;
  onClaimKit: (kitId: string) => void;
  onServerWarp: (target: 'spawn' | 'village' | 'mine' | 'arena' | 'back' | 'rtp') => void;
  onActivateMcmmoAbility: (skillId: McmmoSkillId) => void;
  onToggleJob: (jobId: JobRoleId) => void;
  onClaimJobContract?: (contractId: string) => void;
  onRefreshJobContracts?: () => void;
  onListAuctionItem: (itemId: ResourceItemId, qty: number, priceCoins: number) => void;
  onBuyAuctionListing: (listingId: string) => void;
  onPayPlayer: (targetName: string, amount: number) => void;
  journeyWaypoints?: JourneyWaypoint[];
  onCreateWaypoint?: (name: string, color: string) => void;
  onDeleteWaypoint?: (id: string) => void;
  onToggleWaypointBeam?: (id: string) => void;
  onTeleportWaypoint?: (wp: JourneyWaypoint) => void;
  deathGravestone?: DeathGravestoneRecord | null;
  onRecoverGravestone?: () => void;
  treeCapitatorEnabled?: boolean;
  onToggleTreeCapitator?: () => void;
  veinMineEnabled?: boolean;
  onToggleVeinMine?: () => void;
  onOpenPortableWorkbench?: () => void;
  onOpenPrivateTownVault?: () => void;
  // Strictly World Owner OP Console props
  isWorldOwner?: boolean;
  worldName?: string;
  worldSeed?: number;
  worldMode?: WorldMode;
  opModeEnabled?: boolean;
  weatherOverride?: WeatherKind | null;
  flyAllAllowed?: boolean | null;
  adminUids?: string[];
  playerGameModes?: Record<string, WorldMode>;
  flyPlayerOverrides?: Record<string, boolean>;
  activeDimension?: DimensionId;
  playerPos?: { x: number; y: number; z: number };
  playerLevel?: number;
  helperAlive?: boolean;
  onToggleOpMode?: () => void;
  onSetWorldMode?: (mode: WorldMode) => void;
  onSetTime?: (target: 'day' | 'night' | 'dawn' | 'dusk') => void;
  onSetWeather?: (weather: WeatherKind | null) => void;
  onExecuteOpCommand?: (command: string) => void;
  onGiveOpItem?: (itemId: ResourceItemId, qty: number) => void;
  onGrantXpLevels?: (levels: number) => void;
  onReviveHelper?: () => void;
  onSetWorldAdmin?: (targetUid: string, targetName: string, isAdmin: boolean) => void;
  onSetPlayerGameMode?: (targetUid: string, targetName: string, mode: WorldMode | null) => void;
  onSetWorldFly?: (targetUid: string | 'all', enabled: boolean | null, targetName?: string) => void;
  onTravelDimension?: (dim: DimensionId) => void;
  onTriggerWorldEvent?: (kind: 'meteorite' | 'supply_pod' | 'clear') => void;
  onClose: () => void;
}

const QUICK_OP_COMMANDS: ReadonlyArray<{ label: string; cmd: string }> = [
  { label: '/gamemode creative', cmd: '/gamemode creative' },
  { label: '/gamemode survival', cmd: '/gamemode survival' },
  { label: '/time set day', cmd: '/time set day' },
  { label: '/weather clear', cmd: '/weather clear' },
  { label: '/event meteor', cmd: '/event meteor' },
  { label: '/event supply', cmd: '/event supply' },
  { label: '/heal', cmd: '/heal' },
  { label: '/fly', cmd: '/fly' },
  { label: '/kill mobs', cmd: '/kill mobs' },
  { label: '/give angel_ring 1', cmd: '/give angel_ring 1' },
  { label: '/give draconic_chestplate 1', cmd: '/give draconic_chestplate 1' },
  { label: '/coins 5000', cmd: '/coins 5000' },
];

export const ServerPluginsModal: React.FC<ServerPluginsModalProps> = ({
  initialTab = 'essentials',
  mapType = 'overworld',
  credits,
  savedHomes,
  kitCooldowns,
  mcmmoSkills,
  activeMcmmoAbility,
  onlinePlayers,
  onSetHome,
  onTeleportHome,
  onDeleteHome,
  onClaimKit,
  onServerWarp,
  onActivateMcmmoAbility,
  journeyWaypoints = [],
  onCreateWaypoint,
  onDeleteWaypoint,
  onToggleWaypointBeam,
  onTeleportWaypoint,
  deathGravestone = null,
  onRecoverGravestone,
  treeCapitatorEnabled = true,
  onToggleTreeCapitator,
  veinMineEnabled = true,
  onToggleVeinMine,
  onOpenPortableWorkbench,
  onOpenPrivateTownVault,
  isWorldOwner = false,
  worldName = 'FTB World',
  worldSeed = 0,
  worldMode = 'survival',
  opModeEnabled = false,
  weatherOverride = null,
  flyAllAllowed = null,
  adminUids = [],
  playerGameModes = {},
  flyPlayerOverrides = {},
  activeDimension = 'overworld',
  playerPos = { x: 0, y: 8, z: 0 },
  playerLevel = 1,
  helperAlive = true,
  onToggleOpMode,
  onSetWorldMode,
  onSetTime,
  onSetWeather,
  onExecuteOpCommand,
  onGiveOpItem,
  onGrantXpLevels,
  onReviveHelper,
  onSetWorldAdmin,
  onSetPlayerGameMode,
  onSetWorldFly,
  onTravelDimension,
  onTriggerWorldEvent,
  onClose,
}) => {
  const resolveInitialTab = (t: ServerPluginTab): ServerPluginTab => {
    if (t === 'owner_op' && !isWorldOwner) return 'essentials';
    if (t === 'jobs' || t === 'auction') return 'essentials';
    return t;
  };

  const [tab, setTab] = useState<ServerPluginTab>(() => resolveInitialTab(initialTab));
  const [newHomeName, setNewHomeName] = useState('base');
  const [newWpName, setNewWpName] = useState('Quarry Outpost');
  const [newWpColor, setNewWpColor] = useState('#38bdf8');

  // Owner OP Console state
  const [opCmdInput, setOpCmdInput] = useState('');
  const [opCmdLog, setOpCmdLog] = useState<Array<{ id: string; text: string; time: string }>>([]);
  const [giveSearch, setGiveSearch] = useState('');
  const [giveQty, setGiveQty] = useState<number>(16);
  const [tpX, setTpX] = useState<string>(String(Math.round(playerPos.x)));
  const [tpY, setTpY] = useState<string>(String(Math.round(playerPos.y)));
  const [tpZ, setTpZ] = useState<string>(String(Math.round(playerPos.z)));

  useEffect(() => {
    if (tab === 'owner_op' && !isWorldOwner) {
      setTab('essentials');
    }
  }, [isWorldOwner, tab]);

  const now = Date.now();

  const filteredGiveItems = useMemo(() => {
    const q = giveSearch.trim().toLowerCase();
    const entries = Object.entries(ITEMS) as Array<[ResourceItemId, (typeof ITEMS)[ResourceItemId]]>;
    const matched = q
      ? entries.filter(
          ([id, meta]) =>
            id.toLowerCase().includes(q) ||
            meta.name.toLowerCase().includes(q) ||
            meta.shortName.toLowerCase().includes(q)
        )
      : entries;
    return matched.slice(0, 30);
  }, [giveSearch]);

  const runOpCommand = (rawCommand: string) => {
    if (!isWorldOwner || !onExecuteOpCommand) return;
    const trimmed = rawCommand.trim();
    if (!trimmed) return;
    const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    onExecuteOpCommand(normalized);
    const stamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setOpCmdLog((prev) => [
      { id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, text: normalized, time: stamp },
      ...prev.slice(0, 11),
    ]);
  };

  return (
    <div className="mobile-sheet-backdrop" onClick={onClose}>
      <div
        className="mobile-sheet-panel w-full max-w-4xl max-h-[93dvh] sm:max-h-[92dvh] mc-panel flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-sheet-handle" />
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#323b49] bg-[#171c24] px-3 sm:px-5 py-2.5 sm:py-3 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-lg font-bold text-[#f3f5f8] truncate flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#fbbf24] shrink-0" />
              <span className="sm:hidden">FTB SMP Plugins</span>
              <span className="hidden sm:inline">FTB SMP Plugins · EssentialsX · JourneyMap · McMMO · Gravestones</span>
            </h2>
            <p className="hidden sm:block text-xs text-[#8d9cb0]">
              Authentic modded SMP utilities: /spawn, /home, /back, /workbench, /enderchest, 3D Waypoints, TreeCapitator &amp; Gravestones.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#fbbf24] border border-[#fbbf24]/40 bg-[#fbbf24]/10 px-2.5 py-1 tabular-nums">
              <Coins className="w-3.5 h-3.5" />
              {credits.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Server Plugins Hub"
              className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] p-1.5 rounded-lg flex items-center justify-center border border-[#323b49] bg-[#1e242e] text-[#a3b0c2] hover:text-[#f3f5f8] cursor-pointer"
            >
              <X className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex overflow-x-auto no-scrollbar border-b border-[#323b49] bg-[#141922] px-2 sm:px-5 shrink-0">
          <button
            type="button"
            onClick={() => setTab('essentials')}
            className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2.5 text-xs font-semibold border-b-2 cursor-pointer whitespace-nowrap ${
              tab === 'essentials'
                ? 'border-[#10b981] text-[#34d399] bg-[#10b981]/10'
                : 'border-transparent text-[#8d9cb0] hover:text-[#f3f5f8]'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>EssentialsX &amp; Utilities</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('waypoints')}
            className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2.5 text-xs font-semibold border-b-2 cursor-pointer whitespace-nowrap ${
              tab === 'waypoints'
                ? 'border-[#38bdf8] text-[#7dd3fc] bg-[#38bdf8]/10'
                : 'border-transparent text-[#8d9cb0] hover:text-[#f3f5f8]'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>JourneyMap Waypoints ({journeyWaypoints.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('mcmmo')}
            className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2.5 text-xs font-semibold border-b-2 cursor-pointer whitespace-nowrap ${
              tab === 'mcmmo'
                ? 'border-[#f43f5e] text-[#fda4af] bg-[#f43f5e]/10'
                : 'border-transparent text-[#8d9cb0] hover:text-[#f3f5f8]'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>McMMO Skills (/mcmmo)</span>
          </button>
          {isWorldOwner && (
            <button
              type="button"
              onClick={() => setTab('owner_op')}
              className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer whitespace-nowrap ${
                tab === 'owner_op'
                  ? 'border-[#fbbf24] text-[#fde68a] bg-[#78350f]/30'
                  : 'border-transparent text-[#fbbf24]/85 hover:text-[#fde68a]'
              }`}
            >
              <Crown className="w-3.5 h-3.5 text-[#fbbf24]" />
              <span>OP Commands (Owner)</span>
            </button>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3 sm:p-5 space-y-5">
          {tab === 'essentials' && (
            <div className="space-y-5">
              {/* Server Warps & /rtp */}
              <div className="border border-[#323b49] bg-[#171c24] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display text-sm font-bold text-[#f3f5f8] flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#10b981]" />
                    EssentialsX Instant Warps &amp; Random Wilderness Teleport (/warp · /rtp · /back)
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                  <button
                    type="button"
                    onClick={() => onServerWarp('spawn')}
                    className="border border-[#10b981]/60 bg-[#10b981]/15 hover:bg-[#10b981]/25 p-2.5 text-left cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#34d399]">🏰 /spawn</div>
                    <div className="text-[10px] font-mono text-[#94a3b8]">Haven Town (0, 0)</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onServerWarp('village')}
                    className="border border-[#38bdf8]/60 bg-[#38bdf8]/15 hover:bg-[#38bdf8]/25 p-2.5 text-left cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#7dd3fc]">🏘️ /warp village</div>
                    <div className="text-[10px] font-mono text-[#94a3b8]">Nearest FTB Village</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onServerWarp('rtp')}
                    className="border border-[#c084fc]/60 bg-[#a855f7]/15 hover:bg-[#a855f7]/25 p-2.5 text-left cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#e9d5ff]">🎲 /rtp</div>
                    <div className="text-[10px] font-mono text-[#94a3b8]">Random Wilderness</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onServerWarp('mine')}
                    className="border border-[#fbbf24]/60 bg-[#fbbf24]/15 hover:bg-[#fbbf24]/25 p-2.5 text-left cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#fde68a]">⛏️ /warp mine</div>
                    <div className="text-[10px] font-mono text-[#94a3b8]">Craggy Ore Frontier</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onServerWarp('arena')}
                    className="border border-[#f43f5e]/60 bg-[#f43f5e]/15 hover:bg-[#f43f5e]/25 p-2.5 text-left cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#fda4af]">⚔️ /warp arena</div>
                    <div className="text-[10px] font-mono text-[#94a3b8]">Overworld Boss Arena</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onServerWarp('back')}
                    className="border border-[#323b49] bg-[#10141b] hover:border-[#38bdf8] p-2.5 text-left cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#f3f5f8] flex items-center gap-1">
                      <RotateCcw className="w-3 h-3" /> /back
                    </div>
                    <div className="text-[10px] font-mono text-[#94a3b8]">Previous Location</div>
                  </button>
                </div>

                {/* Portable EssentialsX + VeinMiner/TreeCapitator + Gravestone Recovery Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[#262e3c]">
                  {onOpenPortableWorkbench && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPortableWorkbench();
                      }}
                      className="min-h-[42px] border border-[#f59e0b]/50 bg-[#f59e0b]/12 hover:bg-[#f59e0b]/22 px-3 py-2 text-left cursor-pointer"
                    >
                      <div className="text-xs font-bold text-[#fbbf24]">/workbench</div>
                      <div className="text-[10px] font-mono text-[#94a3b8]">Open Portable 3×3 Grid</div>
                    </button>
                  )}
                  {onOpenPrivateTownVault && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPrivateTownVault();
                      }}
                      className="min-h-[42px] border border-[#a855f7]/50 bg-[#a855f7]/12 hover:bg-[#a855f7]/22 px-3 py-2 text-left cursor-pointer"
                    >
                      <div className="text-xs font-bold text-[#d8b4fe]">/enderchest</div>
                      <div className="text-[10px] font-mono text-[#94a3b8]">Open Private Town Vault</div>
                    </button>
                  )}
                  {onToggleTreeCapitator && (
                    <button
                      type="button"
                      onClick={onToggleTreeCapitator}
                      className={`min-h-[42px] border px-3 py-2 text-left cursor-pointer ${
                        treeCapitatorEnabled
                          ? 'border-[#10b981]/60 bg-[#10b981]/15 text-[#34d399]'
                          : 'border-[#323b49] bg-[#10141b] text-[#94a3b8]'
                      }`}
                    >
                      <div className="text-xs font-bold">
                        TreeCapitator: {treeCapitatorEnabled ? 'ON' : 'OFF'}
                      </div>
                      <div className="text-[10px] font-mono text-[#94a3b8]">
                        Fells up to 14 connected tree logs at once
                      </div>
                    </button>
                  )}
                  {onToggleVeinMine && (
                    <button
                      type="button"
                      onClick={onToggleVeinMine}
                      className={`min-h-[42px] border px-3 py-2 text-left cursor-pointer ${
                        veinMineEnabled
                          ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15 text-[#7dd3fc]'
                          : 'border-[#323b49] bg-[#10141b] text-[#94a3b8]'
                      }`}
                    >
                      <div className="text-xs font-bold">
                        FTB Ultimine VeinMiner: {veinMineEnabled ? 'ON' : 'OFF'}
                      </div>
                      <div className="text-[10px] font-mono text-[#94a3b8]">
                        Chain-mines up to 10 connected ore blocks
                      </div>
                    </button>
                  )}
                </div>

                {deathGravestone && onRecoverGravestone && (
                  <div className="border border-[#ef4444]/60 bg-[#ef4444]/12 p-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs">
                      <div className="font-bold text-[#fca5a5]">
                        Death Gravestone Active at ({Math.round(deathGravestone.x)}, {Math.round(deathGravestone.y)}, {Math.round(deathGravestone.z)})
                      </div>
                      <div className="text-[11px] font-mono text-[#fecaca]">
                        {Object.values(deathGravestone.items).reduce((s, q) => s + (q || 0), 0)} saved items waiting for recovery.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onRecoverGravestone}
                      className="min-h-[40px] px-3 py-1.5 bg-[#10b981] hover:bg-[#34d399] text-[#08130e] text-xs font-bold cursor-pointer"
                    >
                      Recover Gravestone Items
                    </button>
                  </div>
                )}
              </div>

              {/* Saved Homes (/sethome & /home) */}
              <div className="border border-[#323b49] bg-[#171c24] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-display text-sm font-bold text-[#f3f5f8] flex items-center gap-2">
                      <Home className="w-4 h-4 text-[#38bdf8]" />
                      Saved Player Homes ({savedHomes.length}/5 · /sethome &amp; /home)
                    </div>
                    <p className="text-xs text-[#8d9cb0]">
                      Save up to 5 named home locations across the endless world and teleport back anytime.
                    </p>
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const clean = newHomeName.trim().toLowerCase() || 'home';
                      onSetHome(clean);
                      setNewHomeName('');
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={newHomeName}
                      onChange={(e) => setNewHomeName(e.target.value)}
                      placeholder="Home name (e.g. base)"
                      maxLength={20}
                      className="border border-[#323b49] bg-[#10141b] px-2.5 py-1.5 text-xs text-[#f3f5f8] w-36"
                    />
                    <button
                      type="submit"
                      className="bg-[#38bdf8] hover:bg-[#7dd3fc] px-3 py-1.5 text-xs font-bold text-[#08131a] cursor-pointer inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      /sethomeHere
                    </button>
                  </form>
                </div>

                {savedHomes.length === 0 ? (
                  <div className="border border-[#262e3c] bg-[#10141b] p-3 text-xs text-[#8d9cb0]">
                    No homes saved yet. Type a name above and click <strong>/sethome Here</strong> (or use <code>/sethome base</code> in chat).
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {savedHomes.map((h) => (
                      <div
                        key={h.name}
                        className="border border-[#262e3c] bg-[#10141b] p-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-bold text-[#f3f5f8] font-mono">/home {h.name}</div>
                          <div className="text-[10px] font-mono text-[#94a3b8]">
                            ({Math.round(h.x)}, {Math.round(h.y)}, {Math.round(h.z)}) · {h.dimensionId}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onTeleportHome(h.name)}
                            className="bg-[#10b981] hover:bg-[#34d399] px-2.5 py-1 text-[11px] font-bold text-[#08130e] cursor-pointer"
                          >
                            Warp
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteHome(h.name)}
                            className="p-1 text-[#ef4444] hover:text-[#fca5a5] cursor-pointer"
                            title="Delete Home"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* EssentialsX Job Kits (/kit) — 1 Kit Per World · Locked to Each Job */}
              {(() => {
                const claimedKit = ESSENTIALSX_KITS.find((k) => (kitCooldowns[k.id] || 0) > 0);
                return (
                  <div className="border border-[#323b49] bg-[#171c24] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-display text-sm font-bold text-[#f3f5f8] flex items-center gap-2">
                        <Gift className="w-4 h-4 text-[#fbbf24]" />
                        Starter Kits (All Unlocked · Pick 1 Per World)
                      </div>
                      <span
                        className={`px-2 py-0.5 border font-mono text-[10px] font-bold ${
                          claimedKit
                            ? 'border-[#34d399]/50 bg-[#064e3b]/40 text-[#6ee7b7]'
                            : 'border-[#fbbf24]/50 bg-[#78350f]/30 text-[#fde68a]'
                        }`}
                      >
                        {claimedKit ? `1/1 Kit Claimed (${claimedKit.name})` : '0/1 Kit Claimed · Pick 1'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#94a3b8]">
                      All starter kits are <strong className="text-[#34d399]">unlocked with no class lock</strong> — pick <strong className="text-[#fde68a]">any 1 kit per world</strong>!
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {ESSENTIALSX_KITS.map((kit) => {
                        const isThisClaimed = claimedKit?.id === kit.id;
                        const isLockedByOther = Boolean(claimedKit && claimedKit.id !== kit.id);
                        const ready = !claimedKit;
                        return (
                          <div
                            key={kit.id}
                            className={`border p-3.5 flex flex-col justify-between gap-2.5 text-xs ${
                              isThisClaimed
                                ? 'border-[#34d399]/60 bg-[#064e3b]/20'
                                : isLockedByOther
                                  ? 'border-[#262e3c] bg-[#10141b]/60 opacity-65'
                                  : 'border-[#38bdf8]/45 bg-[#10141b]'
                            }`}
                          >
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono font-bold border border-[#10b981]/50 bg-[#10b981]/15 text-[#34d399]">
                                  <Check className="w-2.5 h-2.5" />
                                  Unlocked · {kit.requiredJobName} Kit
                                </span>
                                <span className="font-mono text-[10px] text-[#34d399]">
                                  /kit {kit.id}
                                </span>
                              </div>
                              <div className="font-display font-bold text-sm text-[#fde68a]">
                                🎁 {kit.name}
                              </div>
                              <p className="text-[11px] text-[#94a3b8] mt-1">{kit.description}</p>
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {kit.items.map((it) => (
                                  <span
                                    key={it.itemId}
                                    className="px-1.5 py-0.5 border border-[#323b49] bg-[#171c24] font-mono text-[10px] text-[#e2e8f0]"
                                  >
                                    {it.qty}× {ITEMS[it.itemId]?.shortName || it.itemId}
                                  </span>
                                ))}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!ready}
                              onClick={() => onClaimKit(kit.id)}
                              className={`w-full py-1.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                                isThisClaimed
                                  ? 'bg-[#065f46] text-[#a7f3d0] cursor-not-allowed'
                                  : ready
                                    ? 'bg-[#fbbf24] hover:bg-[#fcd34d] text-[#08130e] cursor-pointer'
                                    : 'bg-[#1e2634] text-[#64748b] cursor-not-allowed'
                              }`}
                            >
                              {!isThisClaimed && !ready && <Lock className="w-3 h-3" />}
                              {isThisClaimed
                                ? 'Claimed ✓ (1/1 World Kit)'
                                : isLockedByOther
                                  ? '1 Kit Limit Reached'
                                  : `Claim /kit ${kit.id} (1 Per World)`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {tab === 'waypoints' && (
            <div className="space-y-4">
              <div className="border border-[#323b49] bg-[#171c24] p-4 space-y-3">
                <div className="font-display text-sm font-bold text-[#7dd3fc] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#38bdf8]" />
                  JourneyMap 3D Sky-Beam Waypoints
                </div>
                <p className="text-xs text-[#94a3b8]">
                  Drop color-coded 3D beacon beams across the Overworld, Nether, The End, and Outer End Chaos Island so you never lose your Starter Town, quarry, or Reactor site.
                </p>
                {onCreateWaypoint && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const clean = newWpName.trim();
                      if (!clean) return;
                      onCreateWaypoint(clean, newWpColor);
                      setNewWpName('');
                    }}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <input
                      type="text"
                      value={newWpName}
                      onChange={(e) => setNewWpName(e.target.value)}
                      placeholder="Waypoint name..."
                      maxLength={24}
                      className="border border-[#323b49] bg-[#10141b] px-2.5 py-2 text-xs text-white flex-1 min-w-[160px]"
                    />
                    <div className="flex items-center gap-1">
                      {['#38bdf8', '#fbbf24', '#34d399', '#f97316', '#c084fc', '#f43f5e'].map(
                        (hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => setNewWpColor(hex)}
                            className={`w-7 h-7 border-2 cursor-pointer ${
                              newWpColor === hex ? 'border-white scale-110' : 'border-black/60'
                            }`}
                            style={{ backgroundColor: hex }}
                            aria-label={`Select waypoint color ${hex}`}
                          />
                        )
                      )}
                    </div>
                    <button
                      type="submit"
                      className="min-h-[38px] bg-[#38bdf8] hover:bg-[#7dd3fc] px-3 py-1.5 text-xs font-bold text-[#08131a] cursor-pointer inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Waypoint Here
                    </button>
                  </form>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {journeyWaypoints.map((wp) => (
                    <div
                      key={wp.id}
                      className="border border-[#262e3c] bg-[#10141b] p-3 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-white flex items-center gap-1.5 truncate">
                          <span
                            className="w-3 h-3 shrink-0 border border-black"
                            style={{ backgroundColor: wp.colorHex }}
                          />
                          <span className="truncate">{wp.name}</span>
                        </div>
                        <div className="text-[10px] font-mono text-[#94a3b8] tabular-nums">
                          ({Math.round(wp.x)}, {Math.round(wp.y)}, {Math.round(wp.z)}) · {wp.dimensionId}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {onToggleWaypointBeam && (
                          <button
                            type="button"
                            onClick={() => onToggleWaypointBeam(wp.id)}
                            className={`px-2 py-1 text-[10px] font-mono font-bold cursor-pointer ${
                              wp.enabled
                                ? 'bg-[#38bdf8]/20 text-[#7dd3fc] border border-[#38bdf8]/50'
                                : 'bg-[#1e2631] text-[#64748b] border border-[#323b49]'
                            }`}
                          >
                            {wp.enabled ? 'Beam ON' : 'Hidden'}
                          </button>
                        )}
                        {onTeleportWaypoint && (
                          <button
                            type="button"
                            onClick={() => {
                              onTeleportWaypoint(wp);
                              onClose();
                            }}
                            className="px-2 py-1 text-[10px] font-bold bg-[#10b981] text-[#08130e] cursor-pointer"
                          >
                            Warp
                          </button>
                        )}
                        {onDeleteWaypoint && (
                          <button
                            type="button"
                            onClick={() => onDeleteWaypoint(wp.id)}
                            className="p-1 text-[#ef4444] hover:text-[#fca5a5] cursor-pointer"
                            title="Delete Waypoint"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {journeyWaypoints.length === 0 && (
                    <div className="col-span-full border border-[#262e3c] bg-[#10141b] p-3 text-xs text-[#8d9cb0]">
                      No JourneyMap waypoints yet. Add one at your current coordinates above!
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'mcmmo' && (
            <div className="space-y-4">
              <div className="border border-[#323b49] bg-[#171c24] p-4 space-y-1 text-xs">
                <div className="font-display text-sm font-bold text-[#fda4af] flex items-center gap-2">
                  <Flame className="w-4 h-4 text-[#f43f5e]" />
                  McMMO RPG Skill Progression &amp; Active Super Abilities (/mcmmo)
                </div>
                <p className="text-[#9aa8bc]">
                  Every block you mine, tree you chop, crop you harvest, or mob you slay levels up your McMMO skills for permanent passive double-drop chances and active Super Abilities!
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {MCMMO_SKILL_SPECS.map((spec) => {
                  const prog = mcmmoSkills[spec.id] || { level: 1, xp: 0 };
                  const xpNeed = prog.level * 100;
                  const pct = Math.min(100, Math.round((prog.xp / Math.max(1, xpNeed)) * 100));
                  const isActive =
                    activeMcmmoAbility?.skill === spec.id && activeMcmmoAbility.expiresAt > now;
                  return (
                    <div
                      key={spec.id}
                      className="border border-[#323b49] bg-[#141922] p-4 flex flex-col justify-between gap-3 text-xs"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-display text-sm font-bold"
                            style={{ color: spec.color }}
                          >
                            {spec.name} · Lv. {prog.level}
                          </span>
                          <span className="font-mono text-[11px] text-[#34d399]">
                            +{Math.min(50, prog.level * 2)}% Bonus Yield
                          </span>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] font-mono text-[#94a3b8]">
                            <span>XP: {prog.xp} / {xpNeed}</span>
                            <span>{pct}%</span>
                          </div>
                          <div className="w-full h-2 bg-[#0b0f17] border border-[#262e3c]">
                            <div
                              className="h-full transition-all"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: spec.color,
                              }}
                            />
                          </div>
                        </div>
                        <div className="text-[11px] text-[#e2e8f0]">
                          <strong>Active ({spec.activeAbilityName}):</strong>{' '}
                          <span className="text-[#94a3b8]">{spec.description}</span>
                        </div>
                        <div className="text-[11px] text-[#94a3b8]">
                          <strong>Passive:</strong> {spec.passiveName}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onActivateMcmmoAbility(spec.id)}
                        className={`w-full py-2 px-3 text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                          isActive
                            ? 'bg-[#10b981] text-[#08130e]'
                            : 'bg-[#f43f5e] hover:bg-[#fb7185] text-white'
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5" />
                        {isActive
                          ? `${spec.activeAbilityName} ACTIVE!`
                          : `Activate ${spec.activeAbilityName} (20s)`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'owner_op' && isWorldOwner && (
            <div className="space-y-4">
              {/* Owner Verification & World Summary Banner */}
              <div className="border-2 border-[#fbbf24]/60 bg-[#221a0f] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="font-display text-sm sm:text-base font-bold text-[#fde68a] flex items-center gap-2">
                    <Crown className="w-4 h-4 text-[#fbbf24] shrink-0" />
                    <span>FTB Server Operator Console · World Owner Only</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-[#d6c296] tabular-nums">
                    <span>World: {worldName}</span>
                    <span>·</span>
                    <span>Seed: {worldSeed}</span>
                    <span>·</span>
                    <span>
                      Pos: ({Math.round(playerPos.x)}, {Math.round(playerPos.y)}, {Math.round(playerPos.z)})
                    </span>
                    <span>·</span>
                    <span>Mode: {worldMode === 'peaceful' ? 'CREATIVE' : 'SURVIVAL'}</span>
                  </div>
                </div>
                <span className="px-2.5 py-1 border border-[#fbbf24]/60 bg-[#fbbf24]/15 font-mono text-[11px] font-bold text-[#fde68a]">
                  OP LEVEL 4 · OWNER
                </span>
              </div>

              {/* 1. Live FTB Slash Command Terminal */}
              <div className="border border-[#323b49] bg-[#141922] p-4 space-y-3">
                <div className="font-display text-sm font-bold text-[#f3f5f8] flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-[#fbbf24]" />
                  FTB Slash Command Terminal (/op · /gamemode · /give · /time · /weather · /tp)
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!opCmdInput.trim()) return;
                    runOpCommand(opCmdInput);
                    setOpCmdInput('');
                  }}
                  className="flex flex-col sm:flex-row gap-2"
                >
                  <div className="flex-1 flex items-center border border-[#323b49] bg-[#0b0f17] px-2.5">
                    <span className="font-mono text-xs text-[#fbbf24] font-bold mr-1.5">&gt;</span>
                    <input
                      type="text"
                      value={opCmdInput}
                      onChange={(e) => setOpCmdInput(e.target.value)}
                      placeholder="/give draconic_chestplate 1  |  /time set day  |  /tp 0 12 0  |  /kill mobs"
                      maxLength={140}
                      className="w-full bg-transparent py-2.5 text-xs font-mono text-[#f3f5f8] placeholder-[#64748b] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[42px] px-4 bg-[#d97706] hover:bg-[#f59e0b] text-[#111419] text-xs font-bold cursor-pointer border-t border-l border-[#fde68a]/60 border-b-2 border-r-2 border-[#78350f] whitespace-nowrap"
                  >
                    Run Command
                  </button>
                </form>

                {/* Quick-run FTB command presets */}
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_OP_COMMANDS.map((preset) => (
                    <button
                      key={preset.cmd}
                      type="button"
                      onClick={() => runOpCommand(preset.cmd)}
                      className="px-2 py-1 border border-[#323b49] bg-[#1b2230] hover:border-[#fbbf24]/70 hover:text-[#fde68a] font-mono text-[11px] text-[#cbd5e1] cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {opCmdLog.length > 0 && (
                  <div className="border border-[#262e3c] bg-[#0b0f17] p-2.5 max-h-28 overflow-y-auto space-y-1 font-mono text-[11px]">
                    {opCmdLog.map((entry) => (
                      <div key={entry.id} className="flex items-center justify-between gap-2 text-[#cbd5e1]">
                        <span className="text-[#34d399] truncate">$ {entry.text}</span>
                        <span className="text-[#64748b] shrink-0 tabular-nums">{entry.time}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. Core FTB OP Mode, Gamemode, Flight & Vitals */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="border border-[#323b49] bg-[#171c24] p-4 space-y-3">
                  <div className="font-display text-sm font-bold text-[#f3f5f8] flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[#fbbf24]" />
                    OP Mode, Gamemode &amp; Flight
                  </div>

                  {/* OP Cheat Mode Toggle */}
                  {onToggleOpMode && (
                    <button
                      type="button"
                      onClick={onToggleOpMode}
                      className={`w-full min-h-[42px] px-3 py-2 border text-xs font-bold flex items-center justify-between cursor-pointer ${
                        opModeEnabled
                          ? 'border-[#fbbf24]/80 bg-[#78350f]/35 text-[#fde68a]'
                          : 'border-[#323b49] bg-[#10141b] text-[#cbd5e1] hover:border-[#fbbf24]/60'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Crown className="w-3.5 h-3.5 text-[#fbbf24]" />
                        FTB OP Cheat Mode (/op · NEI/JEI Spawner)
                      </span>
                      <span className="font-mono text-[11px]">
                        {opModeEnabled ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  )}

                  {/* Gamemode Switch */}
                  {onSetWorldMode && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onSetWorldMode('survival')}
                        className={`min-h-[40px] px-3 py-2 border text-xs font-bold cursor-pointer ${
                          worldMode === 'survival'
                            ? 'border-[#10b981] bg-[#10b981]/20 text-[#34d399]'
                            : 'border-[#323b49] bg-[#10141b] text-[#94a3b8] hover:text-white'
                        }`}
                      >
                        /gm 0 · Survival
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetWorldMode('peaceful')}
                        className={`min-h-[40px] px-3 py-2 border text-xs font-bold cursor-pointer ${
                          worldMode === 'peaceful'
                            ? 'border-[#38bdf8] bg-[#38bdf8]/20 text-[#7dd3fc]'
                            : 'border-[#323b49] bg-[#10141b] text-[#94a3b8] hover:text-white'
                        }`}
                      >
                        /gm 1 · Creative
                      </button>
                    </div>
                  )}

                  {/* Flight Controls */}
                  <div className="space-y-1.5 pt-1 border-t border-[#262e3c]">
                    <div className="text-[11px] font-mono text-[#94a3b8] flex items-center gap-1.5">
                      <Feather className="w-3.5 h-3.5 text-[#38bdf8]" />
                      Flight Controls (/fly)
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        onClick={() => runOpCommand('/fly')}
                        className="min-h-[36px] px-2 py-1.5 border border-[#38bdf8]/60 bg-[#38bdf8]/15 hover:bg-[#38bdf8]/25 text-[11px] font-bold text-[#7dd3fc] cursor-pointer"
                      >
                        Toggle /fly
                      </button>
                      {onSetWorldFly && (
                        <>
                          <button
                            type="button"
                            onClick={() => onSetWorldFly('all', true)}
                            className={`min-h-[36px] px-2 py-1.5 border text-[11px] font-bold cursor-pointer ${
                              flyAllAllowed === true
                                ? 'border-[#10b981] bg-[#10b981]/20 text-[#34d399]'
                                : 'border-[#323b49] bg-[#10141b] text-[#cbd5e1]'
                            }`}
                          >
                            All Fly ON
                          </button>
                          <button
                            type="button"
                            onClick={() => onSetWorldFly('all', false)}
                            className={`min-h-[36px] px-2 py-1.5 border text-[11px] font-bold cursor-pointer ${
                              flyAllAllowed === false
                                ? 'border-[#ef4444] bg-[#ef4444]/20 text-[#fca5a5]'
                                : 'border-[#323b49] bg-[#10141b] text-[#cbd5e1]'
                            }`}
                          >
                            All Fly OFF
                          </button>
                          <button
                            type="button"
                            onClick={() => onSetWorldFly('all', null)}
                            className={`min-h-[36px] px-2 py-1.5 border text-[11px] font-bold cursor-pointer ${
                              flyAllAllowed === null
                                ? 'border-[#fbbf24] bg-[#fbbf24]/15 text-[#fde68a]'
                                : 'border-[#323b49] bg-[#10141b] text-[#94a3b8]'
                            }`}
                          >
                            Default
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Vitals, XP, Coins & Helper OP Controls */}
                <div className="border border-[#323b49] bg-[#171c24] p-4 space-y-3">
                  <div className="font-display text-sm font-bold text-[#f3f5f8] flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <Heart className="w-4 h-4 text-[#f43f5e]" />
                      Vitals, XP &amp; Economy OP
                    </span>
                    <span className="font-mono text-[11px] text-[#a3e635]">
                      Lv.{playerLevel}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => runOpCommand('/heal')}
                      className="min-h-[38px] px-2.5 py-1.5 border border-[#10b981]/60 bg-[#10b981]/15 hover:bg-[#10b981]/25 text-xs font-bold text-[#34d399] cursor-pointer"
                    >
                      /heal (Full HP/Mana)
                    </button>
                    <button
                      type="button"
                      onClick={() => runOpCommand('/feed')}
                      className="min-h-[38px] px-2.5 py-1.5 border border-[#f59e0b]/60 bg-[#f59e0b]/15 hover:bg-[#f59e0b]/25 text-xs font-bold text-[#fde68a] cursor-pointer"
                    >
                      /feed (Full Hunger)
                    </button>
                    {onGrantXpLevels && (
                      <>
                        <button
                          type="button"
                          onClick={() => onGrantXpLevels(10)}
                          className="min-h-[38px] px-2.5 py-1.5 border border-[#84cc16]/60 bg-[#84cc16]/15 hover:bg-[#84cc16]/25 text-xs font-bold text-[#bef264] cursor-pointer"
                        >
                          /xp +10 Levels
                        </button>
                        <button
                          type="button"
                          onClick={() => onGrantXpLevels(50)}
                          className="min-h-[38px] px-2.5 py-1.5 border border-[#84cc16]/60 bg-[#84cc16]/15 hover:bg-[#84cc16]/25 text-xs font-bold text-[#bef264] cursor-pointer"
                        >
                          /xp +50 Levels
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => runOpCommand('/coins 1000')}
                      className="min-h-[38px] px-2.5 py-1.5 border border-[#fbbf24]/60 bg-[#fbbf24]/15 hover:bg-[#fbbf24]/25 text-xs font-bold text-[#fde68a] cursor-pointer"
                    >
                      /coins +1,000
                    </button>
                    <button
                      type="button"
                      onClick={() => runOpCommand('/coins 10000')}
                      className="min-h-[38px] px-2.5 py-1.5 border border-[#fbbf24]/60 bg-[#fbbf24]/15 hover:bg-[#fbbf24]/25 text-xs font-bold text-[#fde68a] cursor-pointer"
                    >
                      /coins +10,000
                    </button>
                  </div>
                  {onReviveHelper && (
                    <button
                      type="button"
                      onClick={onReviveHelper}
                      className="w-full min-h-[38px] px-3 py-1.5 border border-[#34d399]/60 bg-[#064e3b]/35 hover:bg-[#065f46]/55 text-xs font-bold text-[#6ee7b7] cursor-pointer"
                    >
                      {helperAlive
                        ? 'Full Heal & Summon Personal Helper Beside You'
                        : 'Instant Revive Personal Helper (Skip 20s Timer)'}
                    </button>
                  )}
                </div>
              </div>

              {/* 3. World Time, Weather & Dimension Controls (NEI / FTB Utilities Bar) */}
              <div className="border border-[#323b49] bg-[#171c24] p-4 space-y-3">
                <div className="font-display text-sm font-bold text-[#f3f5f8] flex items-center gap-2">
                  <Sun className="w-4 h-4 text-[#fbbf24]" />
                  World Time, Weather &amp; Dimension Control
                </div>

                {onSetTime && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => onSetTime('dawn')}
                      className="min-h-[38px] px-2.5 py-1.5 border border-[#f59e0b]/50 bg-[#10141b] hover:bg-[#f59e0b]/15 text-xs font-bold text-[#fcd34d] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sunrise className="w-3.5 h-3.5" /> /time dawn
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetTime('day')}
                      className="min-h-[38px] px-2.5 py-1.5 border border-[#fbbf24]/60 bg-[#fbbf24]/15 hover:bg-[#fbbf24]/25 text-xs font-bold text-[#fde68a] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sun className="w-3.5 h-3.5" /> /time day
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetTime('dusk')}
                      className="min-h-[38px] px-2.5 py-1.5 border border-[#fb923c]/50 bg-[#10141b] hover:bg-[#fb923c]/15 text-xs font-bold text-[#fdba74] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sunset className="w-3.5 h-3.5" /> /time dusk
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetTime('night')}
                      className="min-h-[38px] px-2.5 py-1.5 border border-[#818cf8]/50 bg-[#10141b] hover:bg-[#818cf8]/15 text-xs font-bold text-[#c7d2fe] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Moon className="w-3.5 h-3.5" /> /time night
                    </button>
                  </div>
                )}

                {onSetWeather && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => onSetWeather('clear')}
                      className={`min-h-[38px] px-2.5 py-1.5 border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        weatherOverride === 'clear'
                          ? 'border-[#38bdf8] bg-[#38bdf8]/20 text-[#7dd3fc]'
                          : 'border-[#323b49] bg-[#10141b] text-[#cbd5e1]'
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" /> /weather clear
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetWeather('light_rain')}
                      className={`min-h-[38px] px-2.5 py-1.5 border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        weatherOverride === 'light_rain'
                          ? 'border-[#38bdf8] bg-[#38bdf8]/20 text-[#7dd3fc]'
                          : 'border-[#323b49] bg-[#10141b] text-[#cbd5e1]'
                      }`}
                    >
                      <CloudRain className="w-3.5 h-3.5" /> /weather rain
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetWeather('fog')}
                      className={`min-h-[38px] px-2.5 py-1.5 border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        weatherOverride === 'fog'
                          ? 'border-[#38bdf8] bg-[#38bdf8]/20 text-[#7dd3fc]'
                          : 'border-[#323b49] bg-[#10141b] text-[#cbd5e1]'
                      }`}
                    >
                      <CloudFog className="w-3.5 h-3.5" /> /weather fog
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetWeather(null)}
                      className={`min-h-[38px] px-2.5 py-1.5 border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        weatherOverride === null
                          ? 'border-[#10b981] bg-[#10b981]/20 text-[#34d399]'
                          : 'border-[#323b49] bg-[#10141b] text-[#94a3b8]'
                      }`}
                    >
                      /weather auto
                    </button>
                  </div>
                )}

                {onTravelDimension && mapType !== 'skyblock' && mapType !== 'oneblock' && (
                  <div className="pt-2 border-t border-[#262e3c] space-y-1.5">
                    <div className="text-[11px] font-mono text-[#94a3b8]">
                      OP Dimension Warp (/tpx)
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          { id: 'overworld', label: 'Overworld (0)' },
                          { id: 'nether', label: 'Nether (-1)' },
                          { id: 'the_end', label: 'The End (1)' },
                          { id: 'chaos_island', label: 'Chaos Island' },
                        ] as Array<{ id: DimensionId; label: string }>
                      ).map((dim) => (
                        <button
                          key={dim.id}
                          type="button"
                          onClick={() => {
                            onTravelDimension(dim.id);
                            onClose();
                          }}
                          className={`min-h-[36px] px-2.5 py-1.5 border text-xs font-bold cursor-pointer ${
                            activeDimension === dim.id
                              ? 'border-[#c084fc] bg-[#a855f7]/25 text-[#e9d5ff]'
                              : 'border-[#323b49] bg-[#10141b] text-[#cbd5e1] hover:border-[#c084fc]/60'
                          }`}
                        >
                          {dim.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 4. FTB /give Item Spawner */}
              <div className="border border-[#323b49] bg-[#171c24] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-display text-sm font-bold text-[#f3f5f8] flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#34d399]" />
                    FTB /give Item Spawner
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[1, 16, 64].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setGiveQty(q)}
                        className={`px-2.5 py-1 border font-mono text-xs font-bold cursor-pointer ${
                          giveQty === q
                            ? 'border-[#34d399] bg-[#10b981]/20 text-[#34d399]'
                            : 'border-[#323b49] bg-[#10141b] text-[#94a3b8]'
                        }`}
                      >
                        ×{q}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center border border-[#323b49] bg-[#10141b] px-2.5">
                  <Search className="w-3.5 h-3.5 text-[#64748b] mr-2 shrink-0" />
                  <input
                    type="text"
                    value={giveSearch}
                    onChange={(e) => setGiveSearch(e.target.value)}
                    placeholder="Search any FTB item, ore, machine, or Draconic gear (e.g. draconic, quarry, angel_ring, diamond)..."
                    className="w-full bg-transparent py-2 text-xs text-[#f3f5f8] placeholder-[#64748b] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                  {filteredGiveItems.map(([id, meta]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        if (onGiveOpItem) {
                          onGiveOpItem(id, giveQty);
                        } else {
                          runOpCommand(`/give ${id} ${giveQty}`);
                        }
                      }}
                      className="border border-[#262e3c] bg-[#10141b] hover:border-[#34d399]/70 px-2.5 py-2 text-left flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#f3f5f8] truncate">
                          {meta.name}
                        </div>
                        <div className="text-[10px] font-mono text-[#64748b] truncate">
                          {id}
                        </div>
                      </div>
                      <span className="px-1.5 py-0.5 bg-[#10b981]/20 border border-[#10b981]/40 font-mono text-[10px] font-bold text-[#34d399] shrink-0">
                        +{giveQty}
                      </span>
                    </button>
                  ))}
                  {filteredGiveItems.length === 0 && (
                    <div className="col-span-full text-xs text-[#8d9cb0] p-2">
                      No matching items found for &ldquo;{giveSearch}&rdquo;.
                    </div>
                  )}
                </div>
              </div>

              {/* 5. Coordinate /tp & Entity Control (/kill mobs, /summon) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="border border-[#323b49] bg-[#171c24] p-4 space-y-3">
                  <div className="font-display text-sm font-bold text-[#f3f5f8] flex items-center gap-2">
                    <Navigation className="w-4 h-4 text-[#38bdf8]" />
                    Coordinate Teleport (/tp)
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      runOpCommand(`/tp ${tpX.trim() || 0} ${tpY.trim() || 10} ${tpZ.trim() || 0}`);
                      onClose();
                    }}
                    className="space-y-2"
                  >
                    <div className="grid grid-cols-3 gap-2">
                      <label className="text-[10px] font-mono text-[#94a3b8] space-y-1">
                        <span>X</span>
                        <input
                          type="number"
                          value={tpX}
                          onChange={(e) => setTpX(e.target.value)}
                          className="w-full border border-[#323b49] bg-[#10141b] px-2 py-1.5 text-xs text-white"
                        />
                      </label>
                      <label className="text-[10px] font-mono text-[#94a3b8] space-y-1">
                        <span>Y</span>
                        <input
                          type="number"
                          value={tpY}
                          onChange={(e) => setTpY(e.target.value)}
                          className="w-full border border-[#323b49] bg-[#10141b] px-2 py-1.5 text-xs text-white"
                        />
                      </label>
                      <label className="text-[10px] font-mono text-[#94a3b8] space-y-1">
                        <span>Z</span>
                        <input
                          type="number"
                          value={tpZ}
                          onChange={(e) => setTpZ(e.target.value)}
                          className="w-full border border-[#323b49] bg-[#10141b] px-2 py-1.5 text-xs text-white"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="submit"
                        className="min-h-[38px] bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#08131a] text-xs font-bold cursor-pointer"
                      >
                        /tp Coordinates
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          runOpCommand('/tp spawn');
                          onClose();
                        }}
                        className="min-h-[38px] border border-[#323b49] bg-[#10141b] hover:border-[#38bdf8] text-xs font-bold text-[#e2e8f0] cursor-pointer"
                      >
                        /tp spawn
                      </button>
                    </div>
                  </form>
                </div>

                <div className="border border-[#323b49] bg-[#171c24] p-4 space-y-3">
                  <div className="font-display text-sm font-bold text-[#f3f5f8] flex items-center gap-2">
                    <Skull className="w-4 h-4 text-[#f43f5e]" />
                    Entity Control (/kill &amp; /summon)
                  </div>
                  <button
                    type="button"
                    onClick={() => runOpCommand('/kill mobs')}
                    className="w-full min-h-[38px] px-3 py-1.5 border border-[#ef4444]/70 bg-[#ef4444]/15 hover:bg-[#ef4444]/25 text-xs font-bold text-[#fca5a5] cursor-pointer"
                  >
                    /kill mobs — Purge All Hostile Mobs
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['sheep', 'cow', 'pig', 'chicken'] as PassiveAnimalKind[]).map((kind) => (
                      <div key={kind} className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => runOpCommand(`/summon ${kind} 1`)}
                          className="flex-1 min-h-[34px] px-2 py-1 border border-[#323b49] bg-[#10141b] hover:border-[#34d399] text-[11px] font-bold text-[#e2e8f0] capitalize cursor-pointer"
                        >
                          +1 {kind}
                        </button>
                        <button
                          type="button"
                          onClick={() => runOpCommand(`/summon ${kind} 4`)}
                          className="min-h-[34px] px-2 py-1 border border-[#323b49] bg-[#10141b] hover:border-[#fbbf24] font-mono text-[11px] font-bold text-[#fbbf24] cursor-pointer"
                        >
                          ×4
                        </button>
                      </div>
                    ))}
                  </div>
                  {onTriggerWorldEvent && (
                    <div className="pt-2 border-t border-[#262e3c] space-y-1.5">
                      <div className="text-[11px] font-mono text-[#fbbf24] uppercase tracking-wider">
                        3D World Events (/event)
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onTriggerWorldEvent('meteorite');
                            const stamp = new Date().toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            });
                            setOpCmdLog((prev) => [
                              { id: `${Date.now()}_evt_m`, text: '/event meteor', time: stamp },
                              ...prev.slice(0, 7),
                            ]);
                          }}
                          className="min-h-[34px] px-2 py-1 border border-[#f97316]/65 bg-[#f97316]/15 hover:bg-[#f97316]/28 text-[11px] font-bold text-[#fdba74] cursor-pointer"
                        >
                          ☄️ Meteor
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onTriggerWorldEvent('supply_pod');
                            const stamp = new Date().toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            });
                            setOpCmdLog((prev) => [
                              { id: `${Date.now()}_evt_s`, text: '/event supply', time: stamp },
                              ...prev.slice(0, 7),
                            ]);
                          }}
                          className="min-h-[34px] px-2 py-1 border border-[#38bdf8]/65 bg-[#38bdf8]/15 hover:bg-[#38bdf8]/28 text-[11px] font-bold text-[#7dd3fc] cursor-pointer"
                        >
                          📦 Supply Pod
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onTriggerWorldEvent('clear');
                            const stamp = new Date().toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            });
                            setOpCmdLog((prev) => [
                              { id: `${Date.now()}_evt_c`, text: '/event clear', time: stamp },
                              ...prev.slice(0, 7),
                            ]);
                          }}
                          className="min-h-[34px] px-2 py-1 border border-[#323b49] bg-[#10141b] hover:border-[#ef4444] text-[11px] font-bold text-[#94a3b8] hover:text-[#fca5a5] cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 6. Multiplayer OP & Gamemode Management */}
              <div className="border border-[#323b49] bg-[#171c24] p-4 space-y-3">
                <div className="font-display text-sm font-bold text-[#f3f5f8] flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#10b981]" />
                    Server Players · /op, /deop, /gamemode &amp; /fly
                  </span>
                  <span className="font-mono text-[11px] text-[#94a3b8]">
                    {onlinePlayers.length > 0 ? `${onlinePlayers.length} remote online` : 'Solo Owner Session'}
                  </span>
                </div>

                {onlinePlayers.length === 0 ? (
                  <div className="border border-[#262e3c] bg-[#10141b] p-3 text-xs text-[#94a3b8]">
                    No other players are connected right now. When friends join your hosted world via Invite Code, you can grant/revoke <code className="text-[#fde68a]">/op</code>, switch their gamemode, toggle their flight, or teleport to them right here.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {onlinePlayers.map((p) => {
                      const pIsOp = adminUids.includes(p.uid);
                      const pMode = playerGameModes[p.uid] ?? null;
                      const pFly = flyPlayerOverrides[p.uid];
                      return (
                        <div
                          key={p.clientId}
                          className="border border-[#262e3c] bg-[#10141b] p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <div className="font-bold text-[#f3f5f8] flex items-center gap-1.5">
                              <span>{p.name}</span>
                              {pIsOp && (
                                <span className="px-1.5 py-0.5 bg-[#fbbf24]/20 border border-[#fbbf24]/50 font-mono text-[10px] text-[#fde68a]">
                                  OP
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] font-mono text-[#94a3b8]">
                              ({Math.round(p.x)}, {Math.round(p.y)}, {Math.round(p.z)}) · Mode:{' '}
                              {pMode ? (pMode === 'peaceful' ? 'Creative' : 'Survival') : 'World Default'}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {onSetWorldAdmin && (
                              <button
                                type="button"
                                onClick={() => onSetWorldAdmin(p.uid, p.name, !pIsOp)}
                                className={`px-2 py-1 border text-[11px] font-bold cursor-pointer ${
                                  pIsOp
                                    ? 'border-[#ef4444]/60 bg-[#ef4444]/15 text-[#fca5a5]'
                                    : 'border-[#fbbf24]/60 bg-[#fbbf24]/15 text-[#fde68a]'
                                }`}
                              >
                                {pIsOp ? '/deop' : '/op'}
                              </button>
                            )}
                            {onSetPlayerGameMode && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onSetPlayerGameMode(p.uid, p.name, 'peaceful')}
                                  className="px-2 py-1 border border-[#38bdf8]/50 bg-[#38bdf8]/15 text-[11px] font-bold text-[#7dd3fc] cursor-pointer"
                                >
                                  Creative
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onSetPlayerGameMode(p.uid, p.name, 'survival')}
                                  className="px-2 py-1 border border-[#10b981]/50 bg-[#10b981]/15 text-[11px] font-bold text-[#34d399] cursor-pointer"
                                >
                                  Survival
                                </button>
                              </>
                            )}
                            {onSetWorldFly && (
                              <button
                                type="button"
                                onClick={() => onSetWorldFly(p.uid, pFly === true ? false : true, p.name)}
                                className="px-2 py-1 border border-[#323b49] bg-[#171c24] text-[11px] font-bold text-[#cbd5e1] cursor-pointer"
                              >
                                Fly: {pFly === true ? 'ON' : pFly === false ? 'OFF' : 'Auto'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                runOpCommand(`/tp ${Math.round(p.x)} ${Math.round(p.y)} ${Math.round(p.z)}`);
                                onClose();
                              }}
                              className="px-2 py-1 bg-[#38bdf8] text-[#08131a] text-[11px] font-bold cursor-pointer"
                            >
                              /tp
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
