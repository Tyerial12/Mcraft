import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Cpu,
  Download,
  Flame,
  Globe,
  HardDrive,
  Layers,
  Link2,
  Lock,
  LogIn,
  LogOut,
  Palette,
  Pickaxe,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Sparkles,
  Sprout,
  Swords,
  Trash2,
  Trees,
  Upload,
  User,
  Users,
  Wrench,
} from 'lucide-react';
import { normalizeToFtbJobId, PLAYER_CLASSES } from '../data/catalog';
import { FTB_MODPACK_PROFILES, getFtbModpackProfile } from '../data/ftbModpacksData';
import { fetchLivePublicWorlds } from '../services/multiplayerClient';
import { FullscreenToggleButton } from './FullscreenToggleButton';
import { PWAInstallButton } from './PWAInstallButton';
import type {
  CharacterAppearance,
  CharacterProfile,
  FtbModpackId,
  LiveWorldSummary,
  PlayerClassId,
  WorldAccessMode,
  WorldData,
  WorldMapType,
  WorldMode,
} from '../types/game';

interface AuthHubProps {
  authLoading: boolean;
  isSignedIn: boolean;
  userEmail: string | null;
  authError: string | null;
  character: CharacterProfile | null;
  myWorlds: WorldData[];
  worldsLoading: boolean;
  cloudQuotaPaused?: boolean;
  initialInviteCode?: string;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveCharacter: (updated: CharacterProfile) => Promise<void>;
  onCreateWorld: (params: {
    name: string;
    seed: number;
    mode: WorldMode;
    accessMode: WorldAccessMode;
    mapType: WorldMapType;
    modpackId: FtbModpackId;
    playerClass: PlayerClassId;
    secondaryClass: PlayerClassId | null;
  }) => Promise<WorldData | null>;
  onDeleteWorld: (worldId: string) => Promise<void>;
  onUpdateWorldAccess: (world: WorldData, mode: WorldMode, accessMode: WorldAccessMode) => Promise<void>;
  onLaunchWorld: (world: WorldData, hostMultiplayer: boolean) => void;
  onJoinByCode: (inviteCode: string) => void;
  onExportLocalBackup?: () => void;
  onImportLocalBackup?: (file: File) => Promise<void>;
  onRetryCloudSync?: () => Promise<void>;
  onReturnTo3DLobby?: () => void;
}

const SKIN_PRESETS = ['#f4cbb2', '#e0ac8b', '#c68863', '#8d583a', '#593622', '#fcd9b6'];
const HAIR_PRESETS = ['#1e293b', '#451a03', '#92400e', '#d97706', '#e2e8f0', '#7c2d12'];
const SHIRT_PRESETS = ['#0284c7', '#d97706', '#059669', '#dc2626', '#7c3aed', '#334155', '#0d9488'];
const PANTS_PRESETS = ['#1e293b', '#312e81', '#3f3f46', '#422006', '#0f172a', '#374151'];
const ACCENT_PRESETS = ['#22d3ee', '#10b981', '#f59e0b', '#a855f7', '#f43f5e', '#facc15'];

type HubTab = 'factories' | 'multiplayer' | 'engineer';

export const AuthHub: React.FC<AuthHubProps> = ({
  authLoading,
  isSignedIn,
  userEmail,
  authError,
  character,
  myWorlds,
  worldsLoading,
  cloudQuotaPaused = false,
  initialInviteCode = '',
  onSignInGoogle,
  onSignOut,
  onSaveCharacter,
  onCreateWorld,
  onDeleteWorld,
  onUpdateWorldAccess,
  onLaunchWorld,
  onJoinByCode,
  onExportLocalBackup,
  onImportLocalBackup,
  onRetryCloudSync,
  onReturnTo3DLobby,
}) => {
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);
  const [retryingSync, setRetryingSync] = useState(false);
  const [activeTab, setActiveTab] = useState<HubTab>(() =>
    initialInviteCode ? 'multiplayer' : 'factories'
  );
  const [newWorldName, setNewWorldName] = useState('FTB Ultimate Frontier');
  const [newWorldSeed, setNewWorldSeed] = useState(() => Math.floor(Math.random() * 89999) + 10000);
  const [newWorldMode, setNewWorldMode] = useState<WorldMode>('survival');
  const [newWorldAccess, setNewWorldAccess] = useState<WorldAccessMode>('friends');
  const [newWorldMapType, setNewWorldMapType] = useState<WorldMapType>('standard');
  const [newWorldModpack, setNewWorldModpack] = useState<FtbModpackId>('ftb_ultimate');
  const [creatingWorld, setCreatingWorld] = useState(false);

  const [inviteCodeInput, setInviteCodeInput] = useState(initialInviteCode);
  const [liveWorlds, setLiveWorlds] = useState<LiveWorldSummary[]>([]);
  const [loadingLiveWorlds, setLoadingLiveWorlds] = useState(false);

  const [charNameInput, setCharNameInput] = useState(character?.characterName || '');
  const [selectedClass, setSelectedClass] = useState<PlayerClassId>(() =>
    normalizeToFtbJobId(character?.playerClass || 'crafter')
  );
  const [selectedSecondaryClass, setSelectedSecondaryClass] = useState<PlayerClassId | null>(() => {
    const main = normalizeToFtbJobId(character?.playerClass || 'crafter');
    const sec = character?.secondaryClass ? normalizeToFtbJobId(character.secondaryClass) : null;
    if (sec && sec !== main) return sec;
    return main === 'miner' ? 'crafter' : 'miner';
  });
  const [appearanceInput, setAppearanceInput] = useState<CharacterAppearance | null>(
    character?.appearance || null
  );
  const [savingRig, setSavingRig] = useState(false);
  const [rigSavedNotice, setRigSavedNotice] = useState(false);

  const isCharacterClassLocked = false;

  useEffect(() => {
    if (initialInviteCode) {
      setInviteCodeInput(initialInviteCode);
      setActiveTab('multiplayer');
    }
  }, [initialInviteCode]);

  useEffect(() => {
    if (character) {
      const main = normalizeToFtbJobId(character.playerClass || 'crafter');
      const sec = character.secondaryClass ? normalizeToFtbJobId(character.secondaryClass) : null;
      setCharNameInput(character.characterName);
      setSelectedClass(main);
      setSelectedSecondaryClass(
        sec && sec !== main
          ? sec
          : character.secondaryClass === null
          ? null
          : main === 'miner'
          ? 'crafter'
          : 'miner'
      );
      setAppearanceInput({ ...character.appearance });
    }
  }, [character?.uid, character?.playerClass, character?.secondaryClass]);

  const refreshLiveWorlds = useCallback(async () => {
    setLoadingLiveWorlds(true);
    try {
      const list = await fetchLivePublicWorlds();
      setLiveWorlds(list);
    } finally {
      setLoadingLiveWorlds(false);
    }
  }, []);

  useEffect(() => {
    if (!isSignedIn) return;
    void refreshLiveWorlds();
    const timer = window.setInterval(() => {
      void refreshLiveWorlds();
    }, 6000);
    return () => window.clearInterval(timer);
  }, [isSignedIn, refreshLiveWorlds]);

  const handleSaveCharEdit = async (
    e?: React.FormEvent,
    overrideMainClass?: PlayerClassId,
    overrideSecondaryClass?: PlayerClassId | null,
    lockClasses?: boolean
  ) => {
    if (e) e.preventDefault();
    if (!character || !appearanceInput || savingRig) return;
    const nextMain = normalizeToFtbJobId(overrideMainClass || selectedClass);
    let nextSecondary =
      overrideSecondaryClass !== undefined
        ? overrideSecondaryClass
          ? normalizeToFtbJobId(overrideSecondaryClass)
          : null
        : selectedSecondaryClass
        ? normalizeToFtbJobId(selectedSecondaryClass)
        : null;
    if (nextSecondary === nextMain) {
      nextSecondary = nextMain === 'miner' ? 'crafter' : 'miner';
    }
    const nextActiveJobs = nextSecondary ? [nextMain, nextSecondary] : [nextMain];
    setSavingRig(true);
    try {
      await onSaveCharacter({
        ...character,
        characterName: charNameInput.trim().slice(0, 28) || character.characterName,
        playerClass: nextMain,
        secondaryClass: nextSecondary,
        activeJobs: nextActiveJobs,
        classLocked: false,
        appearance: appearanceInput,
      });
      setRigSavedNotice(true);
      window.setTimeout(() => setRigSavedNotice(false), 2200);
    } finally {
      setSavingRig(false);
    }
  };

  const handleCreateAndPlay = async (hostMultiplayer: boolean) => {
    if (creatingWorld) return;
    setCreatingWorld(true);
    try {
      const effectiveAccess: WorldAccessMode =
        hostMultiplayer && newWorldAccess === 'private' ? 'friends' : newWorldAccess;
      const normMain = normalizeToFtbJobId(selectedClass);
      const safeSecondary =
        selectedSecondaryClass && normalizeToFtbJobId(selectedSecondaryClass) !== normMain
          ? normalizeToFtbJobId(selectedSecondaryClass)
          : null;
      const selectedPack = getFtbModpackProfile(newWorldModpack, newWorldMapType);
      const world = await onCreateWorld({
        name:
          newWorldName.trim() ||
          `${selectedPack.shortName} World`,
        seed: Number(newWorldSeed) || 20260,
        mode: newWorldMode,
        accessMode: effectiveAccess,
        mapType: newWorldMapType,
        modpackId: newWorldModpack,
        playerClass: normMain,
        secondaryClass: safeSecondary,
      });
      if (world) {
        onLaunchWorld(world, hostMultiplayer);
      }
    } finally {
      setCreatingWorld(false);
    }
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inviteCodeInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!cleaned) return;
    onJoinByCode(cleaned);
  };

  const renderClassIcon = (id: PlayerClassId) => {
    switch (normalizeToFtbJobId(id)) {
      case 'farmer':
        return <Sprout className="w-4 h-4" />;
      case 'woodcutter':
        return <Trees className="w-4 h-4" />;
      case 'hunter':
        return <Swords className="w-4 h-4" />;
      case 'builder':
        return <Wrench className="w-4 h-4" />;
      case 'crafter':
        return <Cpu className="w-4 h-4" />;
      case 'miner':
      default:
        return <Pickaxe className="w-4 h-4" />;
    }
  };

  const activeClassSpec =
    PLAYER_CLASSES.find((c) => c.id === normalizeToFtbJobId(selectedClass)) || PLAYER_CLASSES[0];
  const activeSecondarySpec = selectedSecondaryClass
    ? PLAYER_CLASSES.find((c) => c.id === normalizeToFtbJobId(selectedSecondaryClass)) || null
    : null;

  return (
    <div className="h-dvh w-full bg-[#0b0f17] text-[#f3f5f8] flex flex-col overflow-y-auto overflow-x-hidden overscroll-y-contain touch-pan-y safe-pt safe-pb safe-pl safe-pr">
      {/* Responsive Top Bar: 3-zone single row on md+, clean 2-row layout on mobile phones */}
      <header className="w-full border-b border-white/10 bg-[#0d121c]/95 sticky top-0 z-20 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-13 sm:h-16 flex items-center justify-between gap-2 sm:gap-6">
          <div className="flex items-center gap-2 min-w-0">
            <div className="font-display text-sm sm:text-lg font-bold tracking-tight text-white truncate">
              FTB Ultimate · Draconic Evolution
            </div>
            <span className="hidden lg:inline-block text-[11px] font-mono text-[#f97316] shrink-0">
              · 18-Mod Survival · Starter Town · Personal Helper
            </span>
          </div>

          {isSignedIn && (
            <nav className="hidden md:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('factories')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === 'factories'
                    ? 'bg-white/10 text-white'
                    : 'text-[#94a3b8] hover:text-white'
                }`}
              >
                My Worlds
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('multiplayer');
                  void refreshLiveWorlds();
                }}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === 'multiplayer'
                    ? 'bg-[#22d3ee]/18 text-[#22d3ee]'
                    : 'text-[#94a3b8] hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Multiplayer
                {liveWorlds.length > 0 && (
                  <span className="font-mono text-[11px] text-[#34d399]">
                    ({liveWorlds.length})
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('engineer')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === 'engineer'
                    ? 'bg-[#10b981]/20 text-[#34d399] border border-[#10b981]/40'
                    : 'text-[#94a3b8] hover:text-white'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                Skin &amp; Profile
              </button>
            </nav>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <FullscreenToggleButton variant="hub" />
            <PWAInstallButton />
            {isSignedIn && (
              <button
                type="button"
                onClick={() => void onSignOut()}
                title={userEmail ? `Sign out (${userEmail})` : 'Sign Out'}
                className="rounded-lg border border-white/12 bg-white/5 hover:border-[#ef4444]/60 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[#e2e8f0] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Full-Width 3-Tab Bar (Fits 100% cleanly on narrow phones) */}
        {isSignedIn && (
          <nav className="md:hidden border-t border-white/8 px-2.5 py-1.5 grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('factories')}
              className={`py-1.5 px-1.5 rounded-lg text-[11px] font-semibold text-center truncate transition-colors cursor-pointer ${
                activeTab === 'factories'
                  ? 'bg-white/12 text-white'
                  : 'text-[#94a3b8] hover:text-white'
              }`}
            >
              My Worlds
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('multiplayer');
                void refreshLiveWorlds();
              }}
              className={`py-1.5 px-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 truncate transition-colors cursor-pointer ${
                activeTab === 'multiplayer'
                  ? 'bg-[#22d3ee]/18 text-[#22d3ee]'
                  : 'text-[#94a3b8] hover:text-white'
              }`}
            >
              <Users className="w-3 h-3 shrink-0" />
              <span className="truncate">
                Co-op{liveWorlds.length > 0 ? ` (${liveWorlds.length})` : ''}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('engineer')}
              className={`py-1.5 px-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 truncate transition-colors cursor-pointer ${
                activeTab === 'engineer'
                  ? 'bg-[#10b981]/20 text-[#34d399]'
                  : 'text-[#94a3b8] hover:text-white'
              }`}
            >
              <Palette className="w-3 h-3 shrink-0" />
              <span className="truncate">Skin</span>
            </button>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="max-w-6xl w-full mx-auto flex-1 px-3 sm:px-6 py-4 sm:py-8">
        {!isSignedIn ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-4 sm:py-8">
            <div className="lg:col-span-7 space-y-5">
              <div className="text-xs font-mono text-[#f97316]">
                Pure FTB Ultimate + Draconic Evolution · 18 Authentic Mods &amp; SMP Plugins
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-white">
                FTB Ultimate Survival, Starter Town &amp; Full Draconic Evolution Endgame.
              </h1>
              <p className="text-sm sm:text-base text-[#94a3b8] leading-relaxed max-w-2xl">
                Build a classic 18-mod <strong>FTB Ultimate</strong> industrial empire (IC2, GregTech, Thermal Expansion, Applied Energistics, BuildCraft, RedPower 2, Railcraft, Factorization, MFR, Soul Shards, Compact Solars, GraviSuite, EnderStorage, Mystcraft, ComputerCraft, Forestry, Thaumcraft) culminating in <strong>Draconic Evolution</strong> Fusion Crafting, Tier 8 Energy Cores, live Reactor stability, and the Outer End Chaos Guardian.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2 text-xs">
                <div className="rounded-xl border border-white/10 bg-[#111723] p-4 space-y-1.5">
                  <div className="font-semibold text-[#fbbf24] flex items-center gap-1.5">
                    <Flame className="w-4 h-4" />
                    Starter Town &amp; Private Vault
                  </div>
                  <p className="text-[#94a3b8] leading-relaxed">
                    Spawn in Starter Town with a Coin Shop for basic resources &amp; starter tools plus a strictly per-player Private Town Vault Chest.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#111723] p-4 space-y-1.5">
                  <div className="font-semibold text-[#10b981] flex items-center gap-1.5">
                    <Layers className="w-4 h-4" />
                    1 Combat Survival Helper Each
                  </div>
                  <p className="text-[#94a3b8] leading-relaxed">
                    Every joining player gets 1 personal Helper that gathers your chosen resources/food, fights mobs, upgrades armor/weapons/tools, and respawns in 20s.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#111723] p-4 space-y-1.5">
                  <div className="font-semibold text-[#f97316] flex items-center gap-1.5">
                    <Users className="w-4 h-4" />
                    True Survival &amp; Chaos Endgame
                  </div>
                  <p className="text-[#94a3b8] leading-relaxed">
                    Craft every FTB &amp; Draconic machine in classic NEI GUIs, manage Draconic Armor Shields, stabilize Reactors, and shatter Chaos Crystals.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="mc-panel p-6 sm:p-7 space-y-5">
                <div className="space-y-1.5">
                  <h2 className="font-display text-xl font-bold text-white">
                    Frontier Cloud Sign-In
                  </h2>
                  <p className="text-xs text-[#94a3b8] leading-relaxed">
                    Sign in with Google to customize your character &amp; class, save your endless
                    worlds to Firestore, or join a friend&apos;s server.
                  </p>
                </div>

                {initialInviteCode && (
                  <div className="rounded-lg border border-[#22d3ee]/40 bg-[#22d3ee]/10 px-3.5 py-2.5 text-xs text-[#bae6fd]">
                    Invite code <strong className="font-mono text-white">{initialInviteCode}</strong>{' '}
                    detected — sign in to join right away.
                  </div>
                )}

                {authError && (
                  <div className="rounded-lg border border-[#ef4444]/60 bg-[#ef4444]/10 p-3 text-xs text-[#fca5a5]">
                    {authError}
                  </div>
                )}

                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void onSignInGoogle()}
                  className="w-full rounded-xl bg-[#22d3ee] hover:bg-[#38bdf8] disabled:opacity-50 py-3 px-4 font-display font-bold text-sm text-[#06131a] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  {authLoading ? 'Connecting Account...' : 'Sign In with Google'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Quick Character & Class Summary Bar on Worlds Tab */}
            {activeTab === 'factories' && character && appearanceInput && (
              <div className="mb-6 rounded-xl border border-white/12 bg-[#111723] p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  {/* Mini Voxel Avatar Preview */}
                  <div className="w-12 h-12 rounded-xl border border-white/20 bg-[#0b0f17] flex flex-col items-center justify-center p-1 shrink-0">
                    <div
                      className="w-4 h-1.5 rounded-t-sm"
                      style={{ backgroundColor: appearanceInput.hairColor }}
                    />
                    <div
                      className="w-4 h-3.5 relative flex items-center justify-center"
                      style={{ backgroundColor: appearanceInput.skinColor }}
                    >
                      <div
                        className="w-3 h-1"
                        style={{ backgroundColor: appearanceInput.accentColor }}
                      />
                    </div>
                    <div
                      className="w-5 h-3"
                      style={{ backgroundColor: appearanceInput.shirtColor }}
                    />
                    <div
                      className="w-4 h-2"
                      style={{ backgroundColor: appearanceInput.pantsColor }}
                    />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-base font-bold text-white">
                        {character.characterName}
                      </span>
                      <span className="text-xs font-mono text-[#34d399]">
                        · Pure FTB Minecraft Survivor
                      </span>
                    </div>
                    <div className="text-xs text-[#94a3b8] mt-0.5">
                      Customize your Minecraft character appearance and display name across solo &amp; co-op worlds.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('engineer')}
                  className="rounded-lg border border-[#10b981]/50 bg-[#10b981]/15 hover:bg-[#10b981]/25 px-3.5 py-2 text-xs font-semibold text-[#34d399] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5" />
                  Customize Skin
                </button>
              </div>
            )}

            {/* TAB 1: MY WORLDS (Create & Launch Solo or Host Co-op) */}
            {activeTab === 'factories' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Create New World Panel */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="mc-panel p-3.5 sm:p-5 space-y-3.5 sm:space-y-4">
                    <div>
                      <h2 className="font-display text-sm sm:text-base font-bold text-white flex items-center gap-2">
                        <Plus className="w-4 h-4 text-[#f97316] shrink-0" />
                        New FTB Ultimate + Draconic World
                      </h2>
                      <p className="text-xs text-[#94a3b8] mt-0.5">
                        Fresh pure FTB Ultimate survival Overworld with Starter Town, Private Vault Chest, 1 Personal Survival Helper per player, and Draconic Evolution endgame.
                      </p>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div className="rounded-lg border border-[#f97316]/45 bg-[#1a1310] p-2.5 sm:p-3 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="font-display font-bold text-xs text-[#fb923c]">
                            FTB Ultimate + Draconic (18 Mods)
                          </span>
                          <span className="text-[10px] font-mono text-[#34d399]">
                            Starter Town · True Survival
                          </span>
                        </div>
                        <div className="text-[11px] text-[#cbd5e1] leading-relaxed">
                          IC2 · GregTech · Thermal Expansion · Applied Energistics · BuildCraft · RedPower 2 · Railcraft · Factorization · MFR · Soul Shards · Compact Solars · GraviSuite · EnderStorage · Mystcraft · ComputerCraft · Forestry · Thaumcraft · Draconic Evolution.
                        </div>
                        <div className="text-[10px] text-[#94a3b8]">
                          Starter Town Coin Shop sells basic resources &amp; starter tools only. All FTB &amp; Draconic machines are 100% survival crafted.
                        </div>
                      </div>

                      <div>
                        <label className="block text-[#cbd5e1] font-medium mb-1">World Name</label>
                        <input
                          type="text"
                          value={newWorldName}
                          onChange={(e) => setNewWorldName(e.target.value)}
                          maxLength={40}
                          className="w-full min-w-0 rounded-lg border border-white/12 bg-[#0b0f17] px-3 py-2 text-white focus:outline-none focus:border-[#22d3ee]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="min-w-0">
                          <label className="block text-[#cbd5e1] font-medium mb-1">World Seed</label>
                          <input
                            type="number"
                            value={newWorldSeed}
                            onChange={(e) => setNewWorldSeed(Number(e.target.value))}
                            className="w-full min-w-0 rounded-lg border border-white/12 bg-[#0b0f17] px-3 py-2 font-mono text-white focus:outline-none focus:border-[#22d3ee]"
                          />
                        </div>
                        <div className="min-w-0">
                          <label className="block text-[#cbd5e1] font-medium mb-1">Visibility</label>
                          <select
                            value={newWorldAccess}
                            onChange={(e) => setNewWorldAccess(e.target.value as WorldAccessMode)}
                            className="w-full min-w-0 rounded-lg border border-white/12 bg-[#0b0f17] px-2.5 py-2 text-white focus:outline-none focus:border-[#22d3ee]"
                          >
                            <option value="friends">Friends (Code)</option>
                            <option value="public">Public Browser</option>
                            <option value="private">Private Solo</option>
                          </select>
                        </div>
                      </div>

                      <div className="min-w-0">
                        <label className="block text-[#cbd5e1] font-medium mb-1">Gameplay Mode</label>
                        <select
                          value={newWorldMode}
                          onChange={(e) => setNewWorldMode(e.target.value as WorldMode)}
                          className="w-full min-w-0 rounded-lg border border-white/12 bg-[#0b0f17] px-3 py-2 text-white focus:outline-none focus:border-[#22d3ee]"
                        >
                          <option value="survival">
                            Survival FTB Minecraft (10 Hearts, Hunger &amp; Full Tech)
                          </option>
                          <option value="peaceful">Creative / Peaceful (Infinite Building &amp; Tech)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={creatingWorld}
                        onClick={() => void handleCreateAndPlay(false)}
                        className="rounded-lg border border-white/15 bg-white/6 hover:bg-white/12 disabled:opacity-50 py-2.5 px-3 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        {creatingWorld ? 'Creating...' : 'Create & Play Solo'}
                      </button>
                      <button
                        type="button"
                        disabled={creatingWorld}
                        onClick={() => void handleCreateAndPlay(true)}
                        className="rounded-lg bg-[#22d3ee] hover:bg-[#38bdf8] disabled:opacity-50 py-2.5 px-3 text-xs font-display font-bold text-[#06131a] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Radio className="w-3.5 h-3.5" />
                        {creatingWorld ? 'Creating...' : 'Create & Host Co-op'}
                      </button>
                    </div>
                  </div>

                  {/* Quick Jump to Multiplayer */}
                  <div className="rounded-xl border border-[#22d3ee]/25 bg-[#101827] p-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-white">
                        Have a Friend&apos;s Invite Code?
                      </div>
                      <div className="text-[11px] text-[#94a3b8] mt-0.5">
                        {liveWorlds.length > 0
                          ? `${liveWorlds.length} public server${liveWorlds.length === 1 ? '' : 's'} live right now`
                          : 'Join a friend’s world or browse public co-op servers.'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('multiplayer')}
                      className="rounded-lg border border-[#22d3ee]/50 bg-[#22d3ee]/12 hover:bg-[#22d3ee]/22 px-3 py-2 text-xs font-semibold text-[#22d3ee] whitespace-nowrap cursor-pointer"
                    >
                      Open Lobby
                    </button>
                  </div>
                </div>

                {/* Saved Worlds List */}
                <div className="lg:col-span-7">
                  <div className="mc-panel p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
                        {cloudQuotaPaused ? (
                          <HardDrive className="w-4 h-4 text-[#f59e0b]" />
                        ) : (
                          <Wrench className="w-4 h-4 text-[#22d3ee]" />
                        )}
                        {cloudQuotaPaused ? 'Saved Worlds (Local Device)' : 'Saved Worlds'} ({myWorlds.length})
                      </h2>
                      <div className="flex items-center gap-1.5">
                        {onExportLocalBackup && (
                          <button
                            type="button"
                            onClick={onExportLocalBackup}
                            title="Download all worlds & character as a local .json backup file"
                            className="rounded-lg border border-white/12 bg-white/5 hover:bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-[#cbd5e1] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5 text-[#22d3ee]" />
                            Backup
                          </button>
                        )}
                        {onImportLocalBackup && (
                          <>
                            <input
                              ref={backupFileInputRef}
                              type="file"
                              accept="application/json,.json"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  void onImportLocalBackup(file);
                                }
                                e.target.value = '';
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => backupFileInputRef.current?.click()}
                              title="Import a local .json backup file"
                              className="rounded-lg border border-white/12 bg-white/5 hover:bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-[#cbd5e1] inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Upload className="w-3.5 h-3.5 text-[#10b981]" />
                              Import
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {cloudQuotaPaused && (
                      <div className="rounded-xl border border-[#f59e0b]/40 bg-[#f59e0b]/10 p-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-xs font-bold text-[#fbbf24] flex items-center gap-1.5">
                            <HardDrive className="w-3.5 h-3.5 shrink-0" />
                            Firestore Daily Quota Reached · Auto-Saving to This Device
                          </div>
                          <p className="text-[11px] text-[#fde68a]/90">
                            All world &amp; character progress is automatically stored on your device. Cloud sync resumes when quota resets tomorrow.
                          </p>
                        </div>
                        {onRetryCloudSync && (
                          <button
                            type="button"
                            disabled={retryingSync}
                            onClick={async () => {
                              setRetryingSync(true);
                              try {
                                await onRetryCloudSync();
                              } finally {
                                setRetryingSync(false);
                              }
                            }}
                            className="rounded-lg border border-[#f59e0b]/50 bg-[#f59e0b]/20 hover:bg-[#f59e0b]/30 px-2.5 py-1.5 text-[11px] font-semibold text-[#fde68a] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${retryingSync ? 'animate-spin' : ''}`} />
                            {retryingSync ? 'Checking...' : 'Retry Cloud Sync'}
                          </button>
                        )}
                      </div>
                    )}

                    {worldsLoading ? (
                      <div className="py-10 text-center text-xs text-[#94a3b8]">
                        Loading your saved worlds...
                      </div>
                    ) : myWorlds.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-white/12 py-10 px-4 text-center text-xs text-[#94a3b8] space-y-1.5">
                        <div className="font-semibold text-[#e2e8f0]">
                          Clean Slate Ready · Legacy Worlds Cleared
                        </div>
                        <p>
                          Create your fresh FTB Ultimate + Draconic Evolution world on the left to spawn in Starter Town with your Personal Survival Helper.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {myWorlds.map((w) => {
                          const meCount = Object.values(w.storageInventory || {}).reduce(
                            (a, b) => a + (b || 0),
                            0
                          );
                          const isSkyblock = w.mapType === 'skyblock';
                          const isOneBlock = w.mapType === 'oneblock';
                          const packMeta = getFtbModpackProfile(w.modpackId, w.mapType);
                          return (
                            <div
                              key={w.id}
                              className="rounded-xl border border-white/10 bg-[#121826] p-4 space-y-3"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-display text-sm font-bold text-white truncate">
                                      {w.name}
                                    </span>
                                    {isSkyblock ? (
                                      <span className="rounded border border-[#10b981]/50 bg-[#10b981]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#34d399]">
                                        SKYBLOCK · {packMeta.shortName.toUpperCase()}
                                      </span>
                                    ) : isOneBlock ? (
                                      <span className="rounded border border-[#38bdf8]/50 bg-[#38bdf8]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#7dd3fc]">
                                        ONEBLOCK · PHASE {w.oneBlockState?.currentPhase || 1}/10
                                      </span>
                                    ) : (
                                      <span className="rounded border border-[#f59e0b]/40 bg-[#f59e0b]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#fde68a]">
                                        {packMeta.shortName.toUpperCase()}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs text-[#94a3b8] font-mono mt-0.5 tabular-nums">
                                    Code <span className="text-[#22d3ee]">{w.inviteCode}</span> · Seed{' '}
                                    {w.seed} · {w.machines.length} Machines · {w.cables.length}{' '}
                                    Conduits · {meCount} Stored Items
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => void onDeleteWorld(w.id)}
                                  title="Delete World"
                                  aria-label="Delete World"
                                  className="p-1.5 rounded-lg text-[#64748b] hover:text-[#ef4444] hover:bg-white/5 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/8">
                                <div className="flex flex-wrap items-center gap-2">
                                  <select
                                    value={w.mode}
                                    onChange={(e) =>
                                      void onUpdateWorldAccess(
                                        w,
                                        e.target.value as WorldMode,
                                        w.accessMode
                                      )
                                    }
                                    aria-label="World Mode"
                                    className="rounded-lg border border-white/12 bg-[#0b0f17] px-2.5 py-1.5 text-xs text-[#e2e8f0]"
                                  >
                                    <option value="survival">Survival</option>
                                    <option value="peaceful">Creative</option>
                                  </select>

                                  <select
                                    value={w.accessMode}
                                    onChange={(e) =>
                                      void onUpdateWorldAccess(
                                        w,
                                        w.mode,
                                        e.target.value as WorldAccessMode
                                      )
                                    }
                                    aria-label="Multiplayer Visibility"
                                    className="rounded-lg border border-white/12 bg-[#0b0f17] px-2.5 py-1.5 text-xs text-[#e2e8f0]"
                                  >
                                    <option value="private">Private</option>
                                    <option value="friends">Friends Code</option>
                                    <option value="public">Public Server</option>
                                  </select>
                                </div>

                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => onLaunchWorld(w, false)}
                                    className="rounded-lg border border-white/15 bg-white/6 hover:bg-white/12 px-3 py-1.5 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Play className="w-3.5 h-3.5" />
                                    Solo
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const hostWorld =
                                        w.accessMode === 'private'
                                          ? { ...w, accessMode: 'friends' as WorldAccessMode }
                                          : w;
                                      if (w.accessMode === 'private') {
                                        void onUpdateWorldAccess(w, w.mode, 'friends');
                                      }
                                      onLaunchWorld(hostWorld, true);
                                    }}
                                    className="rounded-lg bg-[#22d3ee] hover:bg-[#38bdf8] px-3.5 py-1.5 text-xs font-semibold text-[#06131a] inline-flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Radio className="w-3.5 h-3.5" />
                                    Host Co-op
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: MULTIPLAYER SERVER BROWSER & JOIN BY CODE */}
            {activeTab === 'multiplayer' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Join by Invite Code */}
                <div className="lg:col-span-5 space-y-4">
                  <form onSubmit={handleJoinSubmit} className="mc-panel p-5 space-y-4">
                    <div>
                      <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
                        <Link2 className="w-4 h-4 text-[#22d3ee]" />
                        Join Friend&apos;s World by Code
                      </h2>
                      <p className="text-xs text-[#94a3b8] mt-0.5">
                        Enter a 6-character invite code shared by a host to jump directly into their
                        live 3D world session.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-[#cbd5e1]">
                        Invite Code
                      </label>
                      <input
                        type="text"
                        value={inviteCodeInput}
                        onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                        placeholder="e.g. A7K9P2"
                        maxLength={12}
                        className="w-full rounded-lg border border-white/15 bg-[#0b0f17] px-3.5 py-2.5 font-mono text-base tracking-[0.2em] text-[#22d3ee] placeholder-[#475569] uppercase focus:outline-none focus:border-[#22d3ee]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={!inviteCodeInput.trim()}
                      className="w-full rounded-lg bg-[#22d3ee] hover:bg-[#38bdf8] disabled:opacity-40 py-2.5 px-4 font-display font-bold text-sm text-[#06131a] inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Users className="w-4 h-4" />
                      Join Live World
                    </button>
                  </form>

                  <div className="rounded-xl border border-white/10 bg-[#111723] p-4 space-y-2 text-xs">
                    <div className="font-semibold text-white">How Co-op &amp; Skyblock Sync Works</div>
                    <ul className="space-y-1.5 text-[#94a3b8]">
                      <li>• Up to 8 players share one real-time 3D world via WebSockets.</li>
                      <li>• On Skyblock maps, every player who joins gets their own spacious pre-claimed 24×24 island + 1 Solar Panel &amp; 1 Auto Miner.</li>
                      <li>• Add Trusted Friends and toggle 5 granular permissions per friend (Place, Break, Machines, Chests, Levers).</li>
                    </ul>
                  </div>
                </div>

                {/* Live Public Servers Browser */}
                <div className="lg:col-span-7">
                  <div className="mc-panel p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
                          <Globe className="w-4 h-4 text-[#10b981]" />
                          Live Public BlockCraft Servers ({liveWorlds.length})
                        </h2>
                        <p className="text-xs text-[#94a3b8] mt-0.5">
                          Auto-refreshes every 6 seconds from the live multiplayer server.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void refreshLiveWorlds()}
                        disabled={loadingLiveWorlds}
                        className="rounded-lg border border-white/12 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs font-medium text-[#e2e8f0] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${loadingLiveWorlds ? 'animate-spin' : ''}`}
                        />
                        Refresh
                      </button>
                    </div>

                    {liveWorlds.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-white/12 py-12 px-5 text-center space-y-3">
                        <div className="text-sm font-semibold text-white">
                          No Public Servers Open Right Now
                        </div>
                        <p className="text-xs text-[#94a3b8] max-w-sm mx-auto">
                          Switch to My Worlds and click &ldquo;Host Co-op&rdquo; with visibility
                          set to Public Server to start one immediately.
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab('factories')}
                          className="rounded-lg bg-[#10b981] hover:bg-[#34d399] px-4 py-2 text-xs font-semibold text-[#06130e] cursor-pointer"
                        >
                          Host a Public World
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {liveWorlds.map((srv) => (
                          <div
                            key={srv.inviteCode}
                            className="rounded-xl border border-white/10 bg-[#121826] p-4 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-[#10b981] shrink-0" />
                                <span className="font-display text-sm font-bold text-white truncate">
                                  {srv.name}
                                </span>
                                {srv.mapType === 'skyblock' && (
                                  <span className="rounded border border-[#10b981]/50 bg-[#10b981]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#34d399]">
                                    SKYBLOCK
                                  </span>
                                )}
                                <span className="font-mono text-xs text-[#22d3ee]">
                                  {srv.inviteCode}
                                </span>
                              </div>
                              <div className="text-xs text-[#94a3b8] font-mono tabular-nums">
                                Host {srv.ownerName} ·{' '}
                                {srv.mode === 'peaceful' ? 'Creative' : 'Survival'} ·{' '}
                                {srv.playerCount}/{srv.maxPlayers} Players
                                {typeof srv.machineCount === 'number'
                                  ? ` · ${srv.machineCount} Machines`
                                  : ''}
                              </div>
                              {srv.playerNames && srv.playerNames.length > 0 && (
                                <div className="text-[11px] text-[#64748b] truncate">
                                  Online: {srv.playerNames.join(', ')}
                                </div>
                              )}
                            </div>

                            <button
                              type="button"
                              disabled={srv.playerCount >= srv.maxPlayers}
                              onClick={() => onJoinByCode(srv.inviteCode)}
                              className="rounded-lg bg-[#10b981] hover:bg-[#34d399] disabled:opacity-40 px-4 py-2 text-xs font-semibold text-[#06130e] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                            >
                              <Play className="w-3.5 h-3.5" />
                              {srv.playerCount >= srv.maxPlayers ? 'Full' : 'Join Server'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: CHARACTER CUSTOMIZER & MULTI-CLASS CREATION */}
            {activeTab === 'engineer' && character && appearanceInput && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Column: Voxel Character Appearance Customizer */}
                <form
                  onSubmit={(e) => void handleSaveCharEdit(e)}
                  className="lg:col-span-5 mc-panel p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {/* Live 2D Voxel Character Rig Preview */}
                      <div className="w-16 h-20 rounded-xl border border-white/20 bg-[#0b0f17] flex flex-col items-center justify-center p-1.5 shrink-0">
                        <div
                          className="w-6 h-2 rounded-t-sm"
                          style={{ backgroundColor: appearanceInput.hairColor }}
                        />
                        <div
                          className="w-6 h-5 relative flex items-center justify-center"
                          style={{ backgroundColor: appearanceInput.skinColor }}
                        >
                          <div
                            className="w-4 h-1.5"
                            style={{ backgroundColor: appearanceInput.accentColor }}
                          />
                        </div>
                        <div
                          className="w-8 h-5 rounded-sm"
                          style={{ backgroundColor: appearanceInput.shirtColor }}
                        />
                        <div
                          className="w-6 h-4"
                          style={{ backgroundColor: appearanceInput.pantsColor }}
                        />
                      </div>
                      <div>
                        <h2 className="font-display text-base font-bold text-white">
                          {charNameInput || character.characterName}
                        </h2>
                        <div className="font-mono text-xs text-[#34d399]">
                          Pure FTB Minecraft Survivor
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3.5 text-xs pt-2 border-t border-white/10">
                    <div>
                      <label className="block text-[#cbd5e1] font-medium mb-1">
                        Character Display Name
                      </label>
                      <input
                        type="text"
                        value={charNameInput}
                        onChange={(e) => setCharNameInput(e.target.value)}
                        maxLength={28}
                        className="w-full rounded-lg border border-white/12 bg-[#0b0f17] px-3 py-2 text-white focus:outline-none focus:border-[#22d3ee]"
                      />
                    </div>

                    <div>
                      <span className="block text-[#cbd5e1] font-medium mb-1.5">Skin Tone</span>
                      <div className="flex flex-wrap gap-2">
                        {SKIN_PRESETS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setAppearanceInput({ ...appearanceInput, skinColor: c })}
                            className={`w-7 h-7 rounded-lg border-2 cursor-pointer transition-transform ${
                              appearanceInput.skinColor === c
                                ? 'border-white scale-110'
                                : 'border-black/40'
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="block text-[#cbd5e1] font-medium mb-1.5">Hair Color</span>
                      <div className="flex flex-wrap gap-2">
                        {HAIR_PRESETS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setAppearanceInput({ ...appearanceInput, hairColor: c })}
                            className={`w-7 h-7 rounded-lg border-2 cursor-pointer transition-transform ${
                              appearanceInput.hairColor === c
                                ? 'border-white scale-110'
                                : 'border-black/40'
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="block text-[#cbd5e1] font-medium mb-1.5">
                        Jumpsuit / Tunic Color
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {SHIRT_PRESETS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setAppearanceInput({ ...appearanceInput, shirtColor: c })}
                            className={`w-7 h-7 rounded-lg border-2 cursor-pointer transition-transform ${
                              appearanceInput.shirtColor === c
                                ? 'border-white scale-110'
                                : 'border-black/40'
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="block text-[#cbd5e1] font-medium mb-1.5">Trousers Color</span>
                      <div className="flex flex-wrap gap-2">
                        {PANTS_PRESETS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setAppearanceInput({ ...appearanceInput, pantsColor: c })}
                            className={`w-7 h-7 rounded-lg border-2 cursor-pointer transition-transform ${
                              appearanceInput.pantsColor === c
                                ? 'border-white scale-110'
                                : 'border-black/40'
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="block text-[#cbd5e1] font-medium mb-1.5">
                        Visor &amp; Trim Accent Color
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {ACCENT_PRESETS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() =>
                              setAppearanceInput({ ...appearanceInput, accentColor: c })
                            }
                            className={`w-7 h-7 rounded-lg border-2 cursor-pointer transition-transform ${
                              appearanceInput.accentColor === c
                                ? 'border-white scale-110'
                                : 'border-black/40'
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-[#10b981]">
                      {rigSavedNotice ? 'Character saved to cloud!' : ''}
                    </span>
                    <button
                      type="submit"
                      disabled={savingRig}
                      className="min-h-[44px] sm:min-h-[36px] rounded-lg bg-[#10b981] hover:bg-[#34d399] disabled:opacity-50 px-4 py-2 text-xs font-semibold text-[#06130e] cursor-pointer"
                    >
                      {savingRig ? 'Saving...' : 'Save Character'}
                    </button>
                  </div>
                </form>

                {/* Right Column: Pure FTB Modpack Features Summary */}
                <div className="lg:col-span-7 mc-panel p-5 space-y-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#22d3ee]" />
                      Pure FTB Minecraft Mechanics
                    </h2>
                    <p className="text-xs text-[#94a3b8] mt-1">
                      Every player starts on equal footing—zero pay-to-win shortcuts. Progression comes from Minecraft survival, mining, crafting, Base Guards, and FTB automation.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg border border-white/10 bg-[#121826] p-3.5 space-y-1">
                      <div className="font-bold text-[#34d399]">Vanilla Core &amp; Combat</div>
                      <p className="text-[#94a3b8]">3×3 Crafting, Cobblestone Furnace, Bookshelf Enchanting, Anvil, Offhand Shield, Light-Level Mob Spawning, and Passive Animal Breeding.</p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-[#121826] p-3.5 space-y-1">
                      <div className="font-bold text-[#38bdf8]">FTB Chunks &amp; Vein-Mining</div>
                      <p className="text-[#94a3b8]">Press M to open the 15×15 FTB Chunks map to claim (max 25) and force-load (max 8) chunks with Creeper protection, F9 for borders, and ~ for Vein-Mining.</p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-[#121826] p-3.5 space-y-1">
                      <div className="font-bold text-[#fbbf24]">ProjectE &amp; Tinkers&apos; Smeltery</div>
                      <p className="text-[#94a3b8]">Burn items into EMC at the Transmutation Table, upgrade MK1–MK3 Energy Collectors, and melt 2× ores &amp; Manyullyn alloys in the Smeltery.</p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-[#121826] p-3.5 space-y-1">
                      <div className="font-bold text-[#c084fc]">AE2, Flux Networks &amp; The End</div>
                      <p className="text-[#94a3b8]">Store thousands of items in ME Drives, beam wireless FE across dimensions via Flux Plugs/Points, and defeat the Wither &amp; Ender Dragon.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};
