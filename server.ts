import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import {
  DOOR_KINDS,
  ITEMS,
  MACHINE_KINDS,
  MAX_AUTO_COOKERS_PER_PLAYER,
  VALID_TERRAIN_BLOCKS,
} from './src/data/catalog.ts';
import {
  canAccessPosition,
  computeBoundingBoxFromChunks,
  computeClaimOrigin12x12,
  DEFAULT_TRUSTED_PERMISSIONS,
  findClaimAt,
  getBlockOwnershipError,
  getClaimAccessError,
  getClaimDimensions,
  getCropZoneMachinePlacementError,
  getWorkerCropProtectionError,
  isClaimOwner,
  isInsideAnyClaim,
  MAX_TRUSTED_FRIENDS,
  sanitizeClaims,
  validateClaimExpansion,
} from './src/engine/claims.ts';
import {
  computeSleepOffsetToDawn,
  computeTimeOffsetForTarget,
  getDayNightState,
} from './src/engine/dayNight.ts';
import {
  findTownAtCoord,
  getTownProtectionError,
  validateNewClaimOutsideSafeZones,
} from './src/engine/safeZones.ts';
import {
  ensureSkyblockPlayerIsland,
  isWithinWorldBounds,
  voxelKey,
} from './src/engine/terrain.ts';
import type {
  ClientWsMessage,
  LiveWorldSummary,
  MultiplayerRoomSnapshot,
  PassiveAnimalKind,
  RemotePlayer,
  ResourceItemId,
  RoomChatMessage,
  ServerWsMessage,
  WeatherKind,
  WorldData,
} from './src/types/game.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const MAX_PLAYERS_PER_WORLD = 8;
const MAX_CHAT_HISTORY = 40;
const ARCHIVE_FILE = path.join(os.tmpdir(), 'aethercraft_v2_host_worlds.json');

interface ConnectedClient {
  id: string;
  ws: WebSocket;
  inviteCode: string | null;
  uid: string | null;
  lastChatMs: number;
  lastPvpAttackMs: number;
}

interface ActiveWorldRoom {
  world: WorldData;
  hostClientId: string;
  players: Map<string, RemotePlayer>;
  chat: RoomChatMessage[];
  sleepingClientIds: Set<string>;
}

const clients = new Map<string, ConnectedClient>();
const roomsByCode = new Map<string, ActiveWorldRoom>();
const archivedHostWorlds = new Map<string, WorldData>();

function loadArchivedWorlds() {
  try {
    if (!fs.existsSync(ARCHIVE_FILE)) return;
    const raw = fs.readFileSync(ARCHIVE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, WorldData>;
    if (!parsed || typeof parsed !== 'object') return;
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v.id === 'string') archivedHostWorlds.set(k, v);
    }
  } catch {
    // Ignore ephemeral read failures
  }
}

function archiveHostWorld(world: WorldData) {
  try {
    if (archivedHostWorlds.has(world.id)) {
      archivedHostWorlds.delete(world.id);
    }
    archivedHostWorlds.set(world.id, { ...world, updatedAtMs: Date.now() });
    while (archivedHostWorlds.size > 40) {
      const oldestKey = archivedHostWorlds.keys().next().value;
      if (oldestKey === undefined) break;
      archivedHostWorlds.delete(oldestKey);
    }
    const obj: Record<string, WorldData> = {};
    for (const [k, v] of archivedHostWorlds.entries()) {
      obj[k] = v;
    }
    fs.writeFileSync(ARCHIVE_FILE, JSON.stringify(obj), 'utf8');
  } catch {
    // Ignore write failures
  }
}

loadArchivedWorlds();

function cleanStr(val: unknown, fallback: string, maxLen: number): string {
  if (typeof val !== 'string') return fallback;
  const s = val.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
  return s || fallback;
}

function sendMsg(client: ConnectedClient, msg: ServerWsMessage) {
  if (client.ws.readyState === WebSocket.OPEN) {
    client.ws.send(JSON.stringify(msg));
  }
}

function broadcastRoom(room: ActiveWorldRoom, msg: ServerWsMessage, excludeClientId?: string) {
  const raw = JSON.stringify(msg);
  for (const cid of room.players.keys()) {
    if (excludeClientId && cid === excludeClientId) continue;
    const c = clients.get(cid);
    if (c && c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(raw);
    }
  }
}

function pushSystemChat(room: ActiveWorldRoom, text: string) {
  const message: RoomChatMessage = {
    id: `sys_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    senderUid: 'system',
    senderName: 'World Server',
    text,
    timestampMs: Date.now(),
    system: true,
  };
  room.chat = [...room.chat.slice(-(MAX_CHAT_HISTORY - 1)), message];
  broadcastRoom(room, { type: 'chat:message', message });
}

function sendPrivateSystemChat(client: ConnectedClient, text: string) {
  const message: RoomChatMessage = {
    id: `sys_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    senderUid: 'system',
    senderName: 'World Server',
    text,
    timestampMs: Date.now(),
    system: true,
  };
  sendMsg(client, { type: 'chat:message', message });
}

function isRoomOwner(room: ActiveWorldRoom, uid: string): boolean {
  return room.world.ownerId === uid;
}

function isRoomAdmin(room: ActiveWorldRoom, uid: string): boolean {
  return (
    room.world.ownerId === uid ||
    (Array.isArray(room.world.adminUids) && room.world.adminUids.includes(uid))
  );
}

function getServerEffectivePlayerMode(world: WorldData, uid: string): 'survival' | 'peaceful' {
  const override = world.playerGameModes?.[uid];
  if (override === 'survival' || override === 'peaceful') return override;
  const hasPrivileges =
    world.ownerId === uid ||
    (Array.isArray(world.adminUids) && world.adminUids.includes(uid));
  return hasPrivileges ? world.mode : 'survival';
}

function resolveCatalogItemId(rawQuery: string): ResourceItemId | null {
  const q = rawQuery.trim().toLowerCase().replace(/\s+/g, '_');
  if (!q) return null;
  if (q in ITEMS) return q as ResourceItemId;
  const aliases: Record<string, ResourceItemId> = {
    planks: 'wood_planks',
    oak_planks: 'wood_planks',
    log: 'wood_log',
    wood: 'wood_log',
    cobble: 'cobblestone',
    iron: 'iron_ingot',
    gold: 'gold_ingot',
    copper: 'copper_ingot',
    ration: 'cooked_ration',
    steak: 'cooked_beef',
    porkchop: 'cooked_pork',
    bread: 'bread',
    seeds: 'wheat_seeds',
    table: 'crafting_table',
    workbench: 'crafting_table',
    cooker: 'auto_cooker',
    autocooker: 'auto_cooker',
  };
  if (aliases[q]) return aliases[q];
  for (const [id, meta] of Object.entries(ITEMS)) {
    if (
      meta.name.toLowerCase().replace(/\s+/g, '_') === q ||
      meta.shortName.toLowerCase() === q
    ) {
      return id as ResourceItemId;
    }
  }
  return null;
}

function findRoomPlayerByName(
  room: ActiveWorldRoom,
  nameQuery: string
): { clientId: string; player: RemotePlayer } | null {
  const q = nameQuery.trim().toLowerCase();
  if (!q) return null;
  for (const [cid, p] of room.players.entries()) {
    if (p.name.toLowerCase() === q || p.uid.toLowerCase() === q) {
      return { clientId: cid, player: p };
    }
  }
  for (const [cid, p] of room.players.entries()) {
    if (p.name.toLowerCase().startsWith(q)) {
      return { clientId: cid, player: p };
    }
  }
  return null;
}

function getSleepNames(room: ActiveWorldRoom): string[] {
  const names: string[] = [];
  for (const cid of room.sleepingClientIds) {
    const p = room.players.get(cid);
    if (p) names.push(p.name);
  }
  return names;
}

function broadcastSleepStatus(room: ActiveWorldRoom) {
  broadcastRoom(room, {
    type: 'world:sleep_status',
    sleepingClientIds: Array.from(room.sleepingClientIds),
    totalPlayers: room.players.size,
    sleepingNames: getSleepNames(room),
  });
}

function evaluateMultiplayerSleepConsensus(room: ActiveWorldRoom): boolean {
  // Prune any stale IDs not currently connected to the room
  for (const cid of Array.from(room.sleepingClientIds)) {
    if (!room.players.has(cid)) {
      room.sleepingClientIds.delete(cid);
    }
  }

  const nowMs = Date.now();
  const dn = getDayNightState(
    nowMs,
    room.world.createdAtMs,
    room.world.seed,
    room.world.timeOffsetMs || 0
  );

  if (!dn.isNight) {
    if (room.sleepingClientIds.size > 0) {
      room.sleepingClientIds.clear();
      broadcastSleepStatus(room);
    }
    return false;
  }

  if (room.players.size > 0 && room.sleepingClientIds.size >= room.players.size) {
    const nextOffset = computeSleepOffsetToDawn(
      nowMs,
      room.world.createdAtMs,
      room.world.timeOffsetMs || 0
    );
    room.world.timeOffsetMs = nextOffset;
    room.sleepingClientIds.clear();
    broadcastRoom(room, {
      type: 'world:time_updated',
      timeOffsetMs: nextOffset,
      sleptToDay: true,
    });
    broadcastSleepStatus(room);
    pushSystemChat(
      room,
      room.players.size === 1
        ? '☀️ Slept through the night — Good morning! It is now Day.'
        : `☀️ All ${room.players.size} players slept in bed — Good morning! Night skipped to Day.`
    );
    return true;
  }

  broadcastSleepStatus(room);
  return false;
}

function serializeRoom(room: ActiveWorldRoom): MultiplayerRoomSnapshot {
  return {
    world: room.world,
    hostClientId: room.hostClientId,
    players: Array.from(room.players.values()),
    chat: room.chat,
    sleepingClientIds: Array.from(room.sleepingClientIds),
  };
}

function removeClientFromRoom(client: ConnectedClient) {
  if (!client.inviteCode) return;
  const room = roomsByCode.get(client.inviteCode);
  client.inviteCode = null;
  if (!room) return;

  const leaving = room.players.get(client.id);
  const wasHost = room.hostClientId === client.id;

  // Always archive host world automatically when host leaves or closes connection
  if (wasHost) {
    archiveHostWorld(room.world);
  }

  room.players.delete(client.id);
  room.sleepingClientIds.delete(client.id);

  if (wasHost) {
    if (room.players.size > 0) {
      const hostName = leaving?.name || room.world.ownerName || 'Host';
      broadcastRoom(room, {
        type: 'world:host_left',
        hostName,
        world: room.world,
      });
      for (const cid of room.players.keys()) {
        const guestClient = clients.get(cid);
        if (guestClient) {
          guestClient.inviteCode = null;
        }
      }
    }
    roomsByCode.delete(room.world.inviteCode);
    return;
  }

  if (room.players.size === 0) {
    archiveHostWorld(room.world);
    roomsByCode.delete(room.world.inviteCode);
    return;
  }

  if (leaving) {
    pushSystemChat(room, `${leaving.name} left the world.`);
  }

  broadcastRoom(room, { type: 'world:state', room: serializeRoom(room) });
  if (room.sleepingClientIds.size > 0) {
    evaluateMultiplayerSleepConsensus(room);
  }
}

function handleWsMessage(client: ConnectedClient, rawData: string) {
  let msg: ClientWsMessage;
  try {
    msg = JSON.parse(rawData) as ClientWsMessage;
  } catch {
    return;
  }
  if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;

  if (msg.type === 'world:host') {
    removeClientFromRoom(client);
    const w = msg.world;
    if (!w || typeof w.id !== 'string' || typeof w.inviteCode !== 'string') return;
    const code = cleanStr(w.inviteCode, 'WORLD1', 12).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const playerUid = cleanStr(msg.player?.uid, client.id, 128);
    client.uid = playerUid;

    const hostName = cleanStr(msg.player?.name, 'Builder', 32);
    let sanitizedWorld: WorldData = {
      ...w,
      name: cleanStr(w.name, 'Industrial Frontier', 48),
      ownerName: cleanStr(w.ownerName, 'Builder', 64),
      inviteCode: code,
      mode: w.mode === 'peaceful' ? 'peaceful' : 'survival',
      mapType: w.mapType === 'skyblock' ? 'skyblock' : 'standard',
      accessMode:
        w.accessMode === 'public' || w.accessMode === 'friends' ? w.accessMode : 'private',
      adminUids: Array.isArray(w.adminUids)
        ? w.adminUids.filter((u): u is string => typeof u === 'string').slice(0, 24)
        : [],
      flyAllAllowed: typeof w.flyAllAllowed === 'boolean' ? w.flyAllAllowed : null,
      flyPlayerOverrides:
        w.flyPlayerOverrides && typeof w.flyPlayerOverrides === 'object'
          ? Object.fromEntries(
              Object.entries(w.flyPlayerOverrides)
                .filter(([k, v]) => typeof k === 'string' && typeof v === 'boolean')
                .slice(0, 32)
            )
          : {},
      playerGameModes:
        w.playerGameModes && typeof w.playerGameModes === 'object'
          ? Object.fromEntries(
              Object.entries(w.playerGameModes)
                .filter(
                  ([k, v]) =>
                    typeof k === 'string' && (v === 'survival' || v === 'peaceful')
                )
                .slice(0, 32)
            )
          : {},
      weatherOverride:
        w.weatherOverride === 'clear' ||
        w.weatherOverride === 'light_rain' ||
        w.weatherOverride === 'fog'
          ? w.weatherOverride
          : null,
      claims: sanitizeClaims(w.claims),
      machines: Array.isArray(w.machines) ? w.machines.slice(0, 120) : [],
      cables: Array.isArray(w.cables) ? w.cables.slice(0, 500) : [],
      voxelDeltas: w.voxelDeltas && typeof w.voxelDeltas === 'object' ? w.voxelDeltas : {},
      storageInventory: w.storageInventory && typeof w.storageInventory === 'object' ? w.storageInventory : {},
      chestInventories: w.chestInventories && typeof w.chestInventories === 'object' ? { ...w.chestInventories } : {},
      waystones: Array.isArray(w.waystones) ? w.waystones.slice(0, 32) : [],
    };

    const hostPlayer: RemotePlayer = {
      ...msg.player,
      clientId: client.id,
      uid: playerUid,
      name: hostName,
      pvpEnabled: Boolean(msg.player?.pvpEnabled),
    };

    if (sanitizedWorld.mapType === 'skyblock') {
      const provisioned = ensureSkyblockPlayerIsland(sanitizedWorld, playerUid, hostName);
      sanitizedWorld = provisioned.world;
      hostPlayer.x = provisioned.spawnX;
      hostPlayer.y = provisioned.spawnY;
      hostPlayer.z = provisioned.spawnZ;
    }

    const room: ActiveWorldRoom = {
      world: sanitizedWorld,
      hostClientId: client.id,
      players: new Map([[client.id, hostPlayer]]),
      chat: [],
      sleepingClientIds: new Set(),
    };

    roomsByCode.set(code, room);
    client.inviteCode = code;
    sendMsg(client, { type: 'world:joined', clientId: client.id, room: serializeRoom(room) });
    const modeLabel =
      sanitizedWorld.mapType === 'skyblock'
        ? 'SKYBLOCK'
        : sanitizedWorld.mode === 'peaceful'
          ? 'CREATIVE'
          : 'FTB TECH';
    pushSystemChat(
      room,
      `${hostPlayer.name} opened "${sanitizedWorld.name}" (${modeLabel} · Code ${code}).`
    );
    return;
  }

  if (msg.type === 'world:join') {
    const code = cleanStr(msg.inviteCode, '', 12).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const room = roomsByCode.get(code);
    if (!room) {
      sendMsg(client, {
        type: 'notice',
        tone: 'error',
        message: `No live world found for invite code "${code}". Ask the host to open their world.`,
      });
      return;
    }

    const playerUid = cleanStr(msg.player?.uid, client.id, 128);
    if (room.world.accessMode === 'private' && room.world.ownerId !== playerUid) {
      sendMsg(client, {
        type: 'notice',
        tone: 'error',
        message: `"${room.world.name}" is set to Private (Solo). Ask the host to switch it to Friends or Public.`,
      });
      return;
    }

    if (!room.players.has(client.id) && room.players.size >= MAX_PLAYERS_PER_WORLD) {
      sendMsg(client, {
        type: 'notice',
        tone: 'error',
        message: `World "${room.world.name}" is full (${MAX_PLAYERS_PER_WORLD} players max).`,
      });
      return;
    }

    removeClientFromRoom(client);
    client.uid = playerUid;
    client.inviteCode = code;

    const joinerName = cleanStr(msg.player?.name, 'Builder', 32);
    const joiner: RemotePlayer = {
      ...msg.player,
      clientId: client.id,
      uid: playerUid,
      name: joinerName,
      pvpEnabled: Boolean(msg.player?.pvpEnabled),
    };

    if (room.world.mapType === 'skyblock') {
      const provisioned = ensureSkyblockPlayerIsland(room.world, playerUid, joinerName);
      room.world = provisioned.world;
      joiner.x = provisioned.spawnX;
      joiner.y = provisioned.spawnY;
      joiner.z = provisioned.spawnZ;
      if (provisioned.created) {
        pushSystemChat(
          room,
          `🏝️ Assigned ${joinerName}'s Protected 12×12 Skyblock Island with 1× Solar Panel & 1× Auto Miner!`
        );
      }
    }

    room.players.set(client.id, joiner);

    sendMsg(client, { type: 'world:joined', clientId: client.id, room: serializeRoom(room) });
    broadcastRoom(room, { type: 'world:state', room: serializeRoom(room) }, client.id);
    if (room.sleepingClientIds.size > 0) {
      broadcastSleepStatus(room);
    }
    pushSystemChat(room, `${joiner.name} joined the world.`);
    return;
  }

  if (msg.type === 'world:leave') {
    removeClientFromRoom(client);
    sendMsg(client, { type: 'world:left' });
    return;
  }

  // Remaining messages require an active room
  if (!client.inviteCode) return;
  const room = roomsByCode.get(client.inviteCode);
  if (!room) return;
  const player = room.players.get(client.id);
  if (!player) return;

  const identity = { uid: player.uid, displayName: player.name };

  switch (msg.type) {
    case 'player:move': {
      player.x = Number.isFinite(msg.x) ? msg.x : player.x;
      player.y = Number.isFinite(msg.y) ? msg.y : player.y;
      player.z = Number.isFinite(msg.z) ? msg.z : player.z;
      player.yaw = Number.isFinite(msg.yaw) ? msg.yaw : player.yaw;
      player.crouching = Boolean(msg.crouching);
      player.heldItem = msg.heldItem ?? null;
      broadcastRoom(
        room,
        {
          type: 'player:moved',
          clientId: client.id,
          x: player.x,
          y: player.y,
          z: player.z,
          yaw: player.yaw,
          crouching: player.crouching,
          heldItem: player.heldItem,
        },
        client.id
      );
      break;
    }

    case 'player:swing': {
      broadcastRoom(room, { type: 'player:swung', clientId: client.id }, client.id);
      break;
    }

    case 'player:laser': {
      const tx = Number(msg.tx);
      const ty = Number(msg.ty);
      const tz = Number(msg.tz);
      if (!Number.isFinite(tx) || !Number.isFinite(ty) || !Number.isFinite(tz)) break;
      broadcastRoom(room, { type: 'player:laser', clientId: client.id, tx, ty, tz }, client.id);
      break;
    }

    case 'player:set_pvp': {
      const nextPvp = Boolean(msg.enabled);
      if (Boolean(player.pvpEnabled) === nextPvp) break;
      player.pvpEnabled = nextPvp;
      broadcastRoom(room, {
        type: 'player:pvp_updated',
        clientId: client.id,
        pvpEnabled: nextPvp,
      });
      pushSystemChat(
        room,
        nextPvp
          ? `⚔️ ${player.name} turned PvP ON (can duel other PvP-enabled players outside Safe Zones).`
          : `🛡️ ${player.name} turned PvP OFF (protected from player attacks; mobs remain active).`
      );
      break;
    }

    case 'player:attack': {
      const now = Date.now();
      if (now - client.lastPvpAttackMs < 320) break;
      client.lastPvpAttackMs = now;

      if (room.world.mode !== 'survival') {
        sendMsg(client, {
          type: 'notice',
          tone: 'info',
          message: 'PvP combat is only available in Survival / FTB Tech worlds.',
        });
        break;
      }

      const targetId = typeof msg.targetClientId === 'string' ? msg.targetClientId : '';
      if (!targetId || targetId === client.id) break;
      const target = room.players.get(targetId);
      if (!target) break;

      // Enforce Non-PvP Safe Zones (Main Spawn Town & all Villages)
      const attackerTown = findTownAtCoord(room.world.seed, player.x, player.z);
      if (attackerTown) {
        sendMsg(client, {
          type: 'notice',
          tone: 'claim_locked',
          message: `Safe Zone (${attackerTown.name}): Non-PvP sanctuary — PvP combat is disabled here.`,
        });
        break;
      }
      const targetTown = findTownAtCoord(room.world.seed, target.x, target.z);
      if (targetTown) {
        sendMsg(client, {
          type: 'notice',
          tone: 'claim_locked',
          message: `Safe Zone (${targetTown.name}): ${target.name} is inside a Non-PvP sanctuary.`,
        });
        break;
      }

      // Also protect Claimed Build Zones from PvP
      if (isInsideAnyClaim(room.world.claims, player.x, player.z) || isInsideAnyClaim(room.world.claims, target.x, target.z)) {
        sendMsg(client, {
          type: 'notice',
          tone: 'claim_locked',
          message: 'Protected Build Zone: PvP combat is disabled inside claimed build zones.',
        });
        break;
      }

      // Enforce Mutual Opt-In PvP: BOTH attacker and target must have PvP turned ON
      if (!player.pvpEnabled) {
        sendMsg(client, {
          type: 'notice',
          tone: 'claim_locked',
          message: 'PvP Blocked: Turn ON your PvP toggle to fight other players.',
        });
        break;
      }
      if (!target.pvpEnabled) {
        sendMsg(client, {
          type: 'notice',
          tone: 'claim_locked',
          message: `PvP Blocked: ${target.name} has PvP turned OFF — both players must enable PvP to fight.`,
        });
        break;
      }

      // Enforce server-side melee reach check
      const dx = target.x - player.x;
      const dy = target.y - player.y;
      const dz = target.z - player.z;
      const dist3d = Math.hypot(dx, dy, dz);
      if (!Number.isFinite(dist3d) || dist3d > 5.4) break;

      const clampedDamage = Math.max(4, Math.min(85, Math.round(Number(msg.damage) || 10)));
      const horizDist = Math.max(0.01, Math.hypot(dx, dz));
      const knockbackX = (dx / horizDist) * 0.55;
      const knockbackZ = (dz / horizDist) * 0.55;

      broadcastRoom(room, {
        type: 'player:damaged',
        attackerClientId: client.id,
        attackerName: player.name,
        targetClientId: target.clientId,
        damage: clampedDamage,
        knockbackX,
        knockbackZ,
      });
      break;
    }

    case 'player:spell_attack': {
      const now = Date.now();
      if (now - client.lastPvpAttackMs < 260) break;
      client.lastPvpAttackMs = now;
      if (room.world.mode !== 'survival') break;
      const targetId = typeof msg.targetClientId === 'string' ? msg.targetClientId : '';
      if (!targetId || targetId === client.id) break;
      const target = room.players.get(targetId);
      if (!target) break;

      // Mutual Opt-In PvP + Safe Zone + Protected Build Zone enforcement for spells
      if (!player.pvpEnabled || !target.pvpEnabled) {
        sendMsg(client, {
          type: 'notice',
          tone: 'claim_locked',
          message: !player.pvpEnabled
            ? 'PvP Blocked: Turn ON your PvP toggle to hit players with spells.'
            : `PvP Blocked: ${target.name} has PvP OFF — both players must enable PvP.`,
        });
        break;
      }
      if (
        findTownAtCoord(room.world.seed, player.x, player.z) ||
        findTownAtCoord(room.world.seed, target.x, target.z) ||
        isInsideAnyClaim(room.world.claims, player.x, player.z) ||
        isInsideAnyClaim(room.world.claims, target.x, target.z)
      ) {
        sendMsg(client, {
          type: 'notice',
          tone: 'claim_locked',
          message: 'Safe Zone / Build Zone: Spell PvP is disabled inside sanctuaries and claims.',
        });
        break;
      }

      const dx = target.x - player.x;
      const dy = target.y - player.y;
      const dz = target.z - player.z;
      const dist3d = Math.hypot(dx, dy, dz);
      if (!Number.isFinite(dist3d) || dist3d > 24) break;

      const clampedDamage = Math.max(4, Math.min(95, Math.round(Number(msg.damage) || 16)));
      const horizDist = Math.max(0.01, Math.hypot(dx, dz));
      broadcastRoom(room, {
        type: 'player:damaged',
        attackerClientId: client.id,
        attackerName: player.name,
        targetClientId: target.clientId,
        damage: clampedDamage,
        knockbackX: (dx / horizDist) * 0.48,
        knockbackZ: (dz / horizDist) * 0.48,
      });
      break;
    }

    case 'player:spell_cast': {
      const x = Number.isFinite(Number(msg.x)) ? Number(msg.x) : player.x;
      const y = Number.isFinite(Number(msg.y)) ? Number(msg.y) : player.y;
      const z = Number.isFinite(Number(msg.z)) ? Number(msg.z) : player.z;
      const tx = Number(msg.tx);
      const ty = Number(msg.ty);
      const tz = Number(msg.tz);
      if (!Number.isFinite(tx) || !Number.isFinite(ty) || !Number.isFinite(tz)) break;
      broadcastRoom(
        room,
        {
          type: 'player:spell_vfx',
          clientId: client.id,
          spellId: msg.spellId,
          x,
          y,
          z,
          tx,
          ty,
          tz,
        },
        client.id
      );
      break;
    }

    case 'voxel:batch': {
      if (!Array.isArray(msg.deltas) || msg.deltas.length === 0) return;
      const accepted: typeof msg.deltas = [];
      for (const d of msg.deltas.slice(0, 32)) {
        const bx = Math.floor(Number(d.x));
        const by = Math.floor(Number(d.y));
        const bz = Math.floor(Number(d.z));
        if (!isWithinWorldBounds(bx, by, bz) || !VALID_TERRAIN_BLOCKS.has(d.kind)) continue;
        const townErr = getTownProtectionError(
          room.world.seed,
          bx,
          bz,
          d.kind === 'air' ? 'mine blocks' : 'build',
          room.world.mapType
        );
        if (townErr) continue;
        const lockErr = getClaimAccessError(
          room.world.claims,
          bx,
          bz,
          identity,
          d.kind === 'air' ? 'mine blocks here' : 'build here',
          d.kind === 'air' ? 'breakBlocks' : 'build'
        );
        if (lockErr) continue;
        const key = voxelKey(bx, by, bz);
        const batchCropErr = getWorkerCropProtectionError(
          bx,
          by,
          bz,
          room.world.voxelDeltas,
          identity
        );
        if (batchCropErr) continue;
        if (d.kind === 'air') {
          const ownErr = getBlockOwnershipError(
            room.world.voxelDeltas[key],
            room.world.claims,
            identity
          );
          if (ownErr) continue;
        }
        const delta =
          d.kind === 'air'
            ? { x: bx, y: by, z: bz, kind: d.kind, dimensionId: d.dimensionId }
            : DOOR_KINDS.has(d.kind)
              ? {
                  x: bx,
                  y: by,
                  z: bz,
                  kind: d.kind,
                  open: Boolean(d.open),
                  ownerId: player.uid,
                  ownerName: player.name,
                  dimensionId: d.dimensionId,
                }
              : {
                  x: bx,
                  y: by,
                  z: bz,
                  kind: d.kind,
                  ...(typeof d.stage === 'number'
                    ? { stage: Math.max(0, Math.min(3, Math.floor(d.stage))) }
                    : {}),
                  ...(typeof d.plantedAtMs === 'number' ? { plantedAtMs: d.plantedAtMs } : {}),
                  ...(d.workerPlanted ? { workerPlanted: true } : {}),
                  ownerId: player.uid,
                  ownerName: player.name,
                  dimensionId: d.dimensionId,
                };
        room.world.voxelDeltas[key] = delta;
        accepted.push(delta);
      }
      if (accepted.length > 0) {
        broadcastRoom(room, { type: 'voxel:batch_updated', deltas: accepted }, client.id);
      }
      break;
    }

    case 'voxel:set': {
      const bx = Math.floor(Number(msg.x));
      const by = Math.floor(Number(msg.y));
      const bz = Math.floor(Number(msg.z));
      if (!isWithinWorldBounds(bx, by, bz) || !VALID_TERRAIN_BLOCKS.has(msg.kind)) return;
      const townErr = getTownProtectionError(
        room.world.seed,
        bx,
        bz,
        msg.kind === 'air' ? 'mine blocks' : 'build',
        room.world.mapType
      );
      if (townErr) {
        sendMsg(client, { type: 'notice', tone: 'claim_locked', message: townErr });
        sendMsg(client, { type: 'world:state', room: serializeRoom(room) });
        return;
      }
      const lockErr = getClaimAccessError(
        room.world.claims,
        bx,
        bz,
        identity,
        msg.kind === 'air' ? 'mine blocks here' : 'build here',
        msg.kind === 'air' ? 'breakBlocks' : 'build'
      );
      if (lockErr) {
        sendMsg(client, { type: 'notice', tone: 'claim_locked', message: lockErr });
        sendMsg(client, { type: 'world:state', room: serializeRoom(room) });
        return;
      }
      const key = voxelKey(bx, by, bz);
      const cropProtErr = getWorkerCropProtectionError(
        bx,
        by,
        bz,
        room.world.voxelDeltas,
        identity
      );
      if (cropProtErr) {
        sendMsg(client, { type: 'notice', tone: 'claim_locked', message: cropProtErr });
        sendMsg(client, { type: 'world:state', room: serializeRoom(room) });
        return;
      }
      if (msg.kind === 'air') {
        const ownErr = getBlockOwnershipError(
          room.world.voxelDeltas[key],
          room.world.claims,
          identity
        );
        if (ownErr) {
          sendMsg(client, { type: 'notice', tone: 'claim_locked', message: ownErr });
          sendMsg(client, { type: 'world:state', room: serializeRoom(room) });
          return;
        }
      }
      const delta =
        msg.kind === 'air'
          ? { x: bx, y: by, z: bz, kind: msg.kind }
          : DOOR_KINDS.has(msg.kind)
            ? {
                x: bx,
                y: by,
                z: bz,
                kind: msg.kind,
                open: Boolean(msg.open),
                ownerId: player.uid,
                ownerName: player.name,
              }
            : {
                x: bx,
                y: by,
                z: bz,
                kind: msg.kind,
                ownerId: player.uid,
                ownerName: player.name,
              };
      room.world.voxelDeltas[key] = delta;
      broadcastRoom(room, { type: 'voxel:updated', delta });
      break;
    }

    case 'door:toggle': {
      const bx = Math.floor(Number(msg.x));
      const by = Math.floor(Number(msg.y));
      const bz = Math.floor(Number(msg.z));
      const key = voxelKey(bx, by, bz);
      const existing = room.world.voxelDeltas[key];
      if (!existing || !DOOR_KINDS.has(existing.kind)) return;
      const lockErr = getClaimAccessError(
        room.world.claims,
        bx,
        bz,
        identity,
        'open this door',
        'useLevers'
      );
      if (lockErr) {
        sendMsg(client, { type: 'notice', tone: 'claim_locked', message: lockErr });
        return;
      }
      const next = { ...existing, open: !existing.open };
      room.world.voxelDeltas[key] = next;
      broadcastRoom(room, { type: 'voxel:updated', delta: next });
      break;
    }

    case 'cable:place': {
      const bx = Math.floor(Number(msg.x));
      const by = Math.floor(Number(msg.y));
      const bz = Math.floor(Number(msg.z));
      if (!isWithinWorldBounds(bx, by, bz)) return;
      const townErr = getTownProtectionError(room.world.seed, bx, bz, 'wire power cables');
      if (townErr) {
        sendMsg(client, { type: 'notice', tone: 'claim_locked', message: townErr });
        sendMsg(client, { type: 'cables:updated', cables: room.world.cables });
        return;
      }
      const lockErr = getClaimAccessError(
        room.world.claims,
        bx,
        bz,
        identity,
        'wire power cables here',
        'build'
      );
      if (lockErr) {
        sendMsg(client, { type: 'notice', tone: 'claim_locked', message: lockErr });
        sendMsg(client, { type: 'cables:updated', cables: room.world.cables });
        return;
      }
      const cropZoneCableErr = getCropZoneMachinePlacementError(
        bx,
        by,
        bz,
        room.world.voxelDeltas
      );
      if (cropZoneCableErr) {
        sendMsg(client, { type: 'notice', tone: 'claim_locked', message: cropZoneCableErr });
        sendMsg(client, { type: 'cables:updated', cables: room.world.cables });
        return;
      }
      const key = voxelKey(bx, by, bz);
      if (!room.world.cables.includes(key) && room.world.cables.length < 500) {
        room.world.cables = [...room.world.cables, key];
      }
      broadcastRoom(room, { type: 'cables:updated', cables: room.world.cables });
      break;
    }

    case 'cable:remove': {
      const bx = Math.floor(Number(msg.x));
      const by = Math.floor(Number(msg.y));
      const bz = Math.floor(Number(msg.z));
      const townErr = getTownProtectionError(room.world.seed, bx, bz, 'remove power cables');
      if (townErr) {
        sendMsg(client, { type: 'notice', tone: 'claim_locked', message: townErr });
        sendMsg(client, { type: 'cables:updated', cables: room.world.cables });
        return;
      }
      const lockErr = getClaimAccessError(
        room.world.claims,
        bx,
        bz,
        identity,
        'remove power cables here',
        'build'
      );
      if (lockErr) {
        sendMsg(client, { type: 'notice', tone: 'claim_locked', message: lockErr });
        sendMsg(client, { type: 'cables:updated', cables: room.world.cables });
        return;
      }
      const key = voxelKey(bx, by, bz);
      room.world.cables = room.world.cables.filter((c) => c !== key);
      broadcastRoom(room, { type: 'cables:updated', cables: room.world.cables });
      break;
    }

    case 'machine:place': {
      const m = msg.machine;
      if (!m || !MACHINE_KINDS.has(m.kind)) return;
      const bx = Math.floor(Number(m.x));
      const by = Math.floor(Number(m.y));
      const bz = Math.floor(Number(m.z));
      if (!isWithinWorldBounds(bx, by, bz)) return;
      const townErr = getTownProtectionError(room.world.seed, bx, bz, 'place machines');
      if (townErr) {
        sendMsg(client, { type: 'notice', tone: 'claim_locked', message: townErr });
        sendMsg(client, { type: 'machines:updated', machines: room.world.machines });
        return;
      }
      const lockErr = getClaimAccessError(
        room.world.claims,
        bx,
        bz,
        identity,
        'place machines here',
        'build'
      );
      if (lockErr) {
        sendMsg(client, { type: 'notice', tone: 'claim_locked', message: lockErr });
        sendMsg(client, { type: 'machines:updated', machines: room.world.machines });
        return;
      }
      const cropZoneMachErr = getCropZoneMachinePlacementError(
        bx,
        by,
        bz,
        room.world.voxelDeltas
      );
      if (cropZoneMachErr) {
        sendMsg(client, { type: 'notice', tone: 'claim_locked', message: cropZoneMachErr });
        sendMsg(client, { type: 'machines:updated', machines: room.world.machines });
        return;
      }
      if (m.kind === 'auto_cooker') {
        const ownedCookers = room.world.machines.filter(
          (e) => e.kind === 'auto_cooker' && (e.ownerId || room.world.ownerId) === player.uid
        ).length;
        if (ownedCookers >= MAX_AUTO_COOKERS_PER_PLAYER) {
          sendMsg(client, {
            type: 'notice',
            tone: 'claim_locked',
            message: `Auto-Cooker Limit Reached (${ownedCookers}/${MAX_AUTO_COOKERS_PER_PLAYER}): Each player can place at most ${MAX_AUTO_COOKERS_PER_PLAYER} Foundry Auto-Cookers.`,
          });
          sendMsg(client, { type: 'machines:updated', machines: room.world.machines });
          return;
        }
      }
      if (!room.world.machines.some((e) => e.id === m.id) && room.world.machines.length < 400) {
        room.world.machines = [
          ...room.world.machines,
          { ...m, x: bx, y: by, z: bz, ownerId: player.uid, ownerName: player.name },
        ];
      }
      broadcastRoom(room, { type: 'machines:updated', machines: room.world.machines });
      break;
    }

    case 'machine:remove': {
      const target = room.world.machines.find((m) => m.id === msg.machineId);
      if (!target) return;
      const townErr = getTownProtectionError(room.world.seed, target.x, target.z, 'dismantle machines');
      if (townErr) {
        sendMsg(client, { type: 'notice', tone: 'claim_locked', message: townErr });
        sendMsg(client, { type: 'machines:updated', machines: room.world.machines });
        return;
      }
      // Strict Placer Ownership: ONLY the player who placed this machine can dismantle it.
      const isMachinePlacer =
        target.ownerId === player.uid ||
        (target.ownerId === 'system' && room.world.ownerId === player.uid);
      if (!isMachinePlacer) {
        sendMsg(client, {
          type: 'notice',
          tone: 'claim_locked',
          message: `Locked: Only ${target.ownerName || 'the player who placed this machine'} can dismantle this machine.`,
        });
        sendMsg(client, { type: 'machines:updated', machines: room.world.machines });
        return;
      }
      room.world.machines = room.world.machines.filter((m) => m.id !== msg.machineId);
      broadcastRoom(room, { type: 'machines:updated', machines: room.world.machines });
      break;
    }

    case 'machine:update': {
      const incoming = msg.machine;
      const existing = room.world.machines.find((m) => m.id === incoming?.id);
      if (!existing) return;
      const isMachinePlacer =
        existing.ownerId === player.uid ||
        (existing.ownerId === 'system' && room.world.ownerId === player.uid);
      const claimAtMachine = findClaimAt(room.world.claims, existing.x, existing.z);
      const hasTogglePerm =
        Boolean(claimAtMachine) &&
        canAccessPosition(room.world.claims, existing.x, existing.z, identity, 'toggleMachines');
      const hasContainerPerm =
        Boolean(claimAtMachine) &&
        (canAccessPosition(room.world.claims, existing.x, existing.z, identity, 'openChests') ||
          canAccessPosition(room.world.claims, existing.x, existing.z, identity, 'workerStorage'));
      if (!isMachinePlacer && !hasTogglePerm && !hasContainerPerm) {
        sendMsg(client, {
          type: 'notice',
          tone: 'claim_locked',
          message: `Locked: Only ${existing.ownerName || 'the player who placed this machine'} (or Trusted Friends with Machine / Worker Storage permission) can use this machine.`,
        });
        sendMsg(client, { type: 'machines:updated', machines: room.world.machines });
        return;
      }
      const sanitizeItemMap = (
        raw: Partial<Record<ResourceItemId, number>> | undefined,
        fallback: Partial<Record<ResourceItemId, number>> | undefined
      ): Partial<Record<ResourceItemId, number>> | undefined => {
        if (!raw || typeof raw !== 'object') return fallback;
        const clean: Partial<Record<ResourceItemId, number>> = {};
        let count = 0;
        for (const [k, v] of Object.entries(raw)) {
          if (count >= 120) break;
          const q = Math.max(0, Math.min(999999, Math.floor(Number(v) || 0)));
          if (q > 0) {
            clean[k as ResourceItemId] = q;
            count++;
          }
        }
        return clean;
      };
      const canEditControls = isMachinePlacer || hasTogglePerm;
      room.world.machines = room.world.machines.map((m) =>
        m.id === existing.id
          ? {
              ...existing,
              enabled: canEditControls ? Boolean(incoming.enabled) : existing.enabled,
              coalFuelSeconds: canEditControls
                ? Math.max(0, Math.min(10000, Number(incoming.coalFuelSeconds) || 0))
                : existing.coalFuelSeconds,
              coalBuffer: Math.max(0, Math.min(500, Math.floor(Number(incoming.coalBuffer) || 0))),
              selectedRecipeId: canEditControls
                ? (incoming.selectedRecipeId ?? existing.selectedRecipeId)
                : existing.selectedRecipeId,
              augments:
                canEditControls && Array.isArray(incoming.augments)
                  ? incoming.augments.slice(0, 3)
                  : existing.augments,
              filterItemId:
                canEditControls && incoming.filterItemId !== undefined
                  ? incoming.filterItemId
                  : existing.filterItemId,
              outputBuffer:
                sanitizeItemMap(incoming.outputBuffer, existing.outputBuffer) || {},
              containerInventory:
                incoming.containerInventory !== undefined
                  ? sanitizeItemMap(incoming.containerInventory, existing.containerInventory)
                  : existing.containerInventory,
              redstoneMode:
                canEditControls && incoming.redstoneMode !== undefined
                  ? incoming.redstoneMode
                  : existing.redstoneMode,
              redstoneChannel:
                canEditControls && typeof incoming.redstoneChannel === 'string'
                  ? incoming.redstoneChannel.slice(0, 24)
                  : existing.redstoneChannel,
              redstoneClockSec:
                canEditControls && typeof incoming.redstoneClockSec === 'number'
                  ? Math.max(1, Math.min(10, Math.round(incoming.redstoneClockSec)))
                  : existing.redstoneClockSec,
              ae2CpuBytes:
                canEditControls && typeof incoming.ae2CpuBytes === 'number'
                  ? Math.max(1024, Math.min(65536, Math.round(incoming.ae2CpuBytes)))
                  : existing.ae2CpuBytes,
              manaTargetMachineId:
                canEditControls && incoming.manaTargetMachineId !== undefined
                  ? incoming.manaTargetMachineId
                  : existing.manaTargetMachineId,
              reactorMode:
                canEditControls &&
                (incoming.reactorMode === 'passive_fe' || incoming.reactorMode === 'active_steam')
                  ? incoming.reactorMode
                  : existing.reactorMode,
              controlRodPct:
                canEditControls && typeof incoming.controlRodPct === 'number'
                  ? Math.max(0, Math.min(100, Math.round(incoming.controlRodPct)))
                  : existing.controlRodPct,
              scramLockedUntilMs:
                canEditControls && typeof incoming.scramLockedUntilMs === 'number'
                  ? incoming.scramLockedUntilMs
                  : existing.scramLockedUntilMs,
              fluidKind:
                canEditControls && incoming.fluidKind !== undefined
                  ? incoming.fluidKind
                  : existing.fluidKind,
              fluidMb:
                canEditControls && typeof incoming.fluidMb === 'number'
                  ? Math.max(0, Math.min(64000, Math.round(incoming.fluidMb)))
                  : existing.fluidMb,
              turtleScript:
                canEditControls && typeof incoming.turtleScript === 'string'
                  ? incoming.turtleScript.slice(0, 2048)
                  : existing.turtleScript,
              turtleRoutineId:
                canEditControls && incoming.turtleRoutineId !== undefined
                  ? incoming.turtleRoutineId
                  : existing.turtleRoutineId,
              turtleRunning:
                canEditControls && typeof incoming.turtleRunning === 'boolean'
                  ? incoming.turtleRunning
                  : existing.turtleRunning,
              turtleStepCursor:
                canEditControls && typeof incoming.turtleStepCursor === 'number'
                  ? Math.max(0, Math.min(256, Math.floor(incoming.turtleStepCursor)))
                  : existing.turtleStepCursor,
              turtleFuel:
                canEditControls && typeof incoming.turtleFuel === 'number'
                  ? Math.max(0, Math.min(10000, Math.floor(incoming.turtleFuel)))
                  : existing.turtleFuel,
              turtleFacing:
                canEditControls &&
                (incoming.turtleFacing === 'N' ||
                  incoming.turtleFacing === 'E' ||
                  incoming.turtleFacing === 'S' ||
                  incoming.turtleFacing === 'W')
                  ? incoming.turtleFacing
                  : existing.turtleFacing,
              turtleLogs:
                canEditControls && Array.isArray(incoming.turtleLogs)
                  ? incoming.turtleLogs.filter((l): l is string => typeof l === 'string').slice(-14)
                  : existing.turtleLogs,
            }
          : m
      );
      broadcastRoom(room, { type: 'machines:updated', machines: room.world.machines });
      break;
    }

    case 'storage:update': {
      if (msg.machineId) {
        const terminal = room.world.machines.find((m) => m.id === msg.machineId);
        if (terminal) {
          const lockErr = getClaimAccessError(
            room.world.claims,
            terminal.x,
            terminal.z,
            identity,
            'access this Storage Terminal',
            'openChests'
          );
          if (lockErr) {
            sendMsg(client, { type: 'notice', tone: 'claim_locked', message: lockErr });
            return;
          }
        }
      }
      const delta = Math.trunc(Number(msg.delta) || 0);
      if (!msg.itemId || delta === 0) return;
      const curr = room.world.storageInventory[msg.itemId] || 0;
      const next = Math.max(0, curr + delta);
      if (next === 0) delete room.world.storageInventory[msg.itemId];
      else room.world.storageInventory[msg.itemId] = next;
      broadcastRoom(room, {
        type: 'storage:updated',
        storageInventory: room.world.storageInventory,
      });
      break;
    }

    case 'storage:sync': {
      if (msg.storageInventory && typeof msg.storageInventory === 'object') {
        room.world.storageInventory = msg.storageInventory;
        broadcastRoom(
          room,
          {
            type: 'storage:updated',
            storageInventory: room.world.storageInventory,
          },
          client.id
        );
      }
      break;
    }

    case 'claim:create': {
      const c = msg.claim;
      if (!c) return;
      const { sizeX, sizeZ } = getClaimDimensions(c);
      const err = validateNewClaimOutsideSafeZones(
        room.world.claims,
        player.uid,
        Math.floor(c.minX),
        Math.floor(c.minZ),
        room.world.seed,
        sizeX,
        sizeZ
      );
      if (err) {
        sendMsg(client, { type: 'notice', tone: 'error', message: err });
        sendMsg(client, { type: 'claims:updated', claims: room.world.claims });
        sendMsg(client, { type: 'machines:updated', machines: room.world.machines });
        return;
      }
      const newClaim = {
        ...c,
        ownerId: player.uid,
        ownerName: player.name,
        minX: Math.floor(c.minX),
        minZ: Math.floor(c.minZ),
        sizeX,
        sizeZ,
        label: cleanStr(c.label, `${player.name}'s ${sizeX}×${sizeZ} Claim`, 36),
        trustedFriends: [],
        createdAtMs: Date.now(),
      };
      room.world.claims = [...room.world.claims, newClaim];
      if (msg.beaconMachine && !room.world.machines.some((m) => m.id === msg.beaconMachine!.id)) {
        room.world.machines = [
          ...room.world.machines,
          { ...msg.beaconMachine, ownerId: player.uid, ownerName: player.name },
        ];
        broadcastRoom(room, { type: 'machines:updated', machines: room.world.machines });
      }
      broadcastRoom(room, { type: 'claims:updated', claims: room.world.claims });
      pushSystemChat(room, `${player.name} claimed a ${sizeX}×${sizeZ} Build Zone ("${newClaim.label}").`);
      break;
    }

    case 'claim:expand': {
      const claim = room.world.claims.find((c) => c.id === msg.claimId);
      if (!claim) return;
      if (!isClaimOwner(claim, identity)) {
        sendMsg(client, {
          type: 'notice',
          tone: 'claim_locked',
          message: 'Only the Build Zone owner can expand this zone.',
        });
        return;
      }
      const nextSizeX = Math.floor(Number(msg.sizeX) || 24);
      const nextSizeZ = Math.floor(Number(msg.sizeZ) || nextSizeX);
      const { minX, minZ, sizeX, sizeZ } = computeClaimOrigin12x12(
        claim.beaconX,
        claim.beaconZ,
        nextSizeX,
        nextSizeZ
      );
      const err = validateClaimExpansion(
        room.world.claims,
        claim.id,
        minX,
        minZ,
        sizeX,
        sizeZ
      );
      if (err) {
        sendMsg(client, { type: 'notice', tone: 'error', message: err });
        sendMsg(client, { type: 'claims:updated', claims: room.world.claims });
        return;
      }
      const nextClaim = {
        ...claim,
        minX: msg.claimedChunks?.length ? computeBoundingBoxFromChunks(msg.claimedChunks).minX : minX,
        minZ: msg.claimedChunks?.length ? computeBoundingBoxFromChunks(msg.claimedChunks).minZ : minZ,
        sizeX: msg.claimedChunks?.length ? computeBoundingBoxFromChunks(msg.claimedChunks).sizeX : sizeX,
        sizeZ: msg.claimedChunks?.length ? computeBoundingBoxFromChunks(msg.claimedChunks).sizeZ : sizeZ,
        claimedChunks: msg.claimedChunks ?? claim.claimedChunks,
        teamColor: msg.teamColor ?? claim.teamColor,
        label: msg.claimedChunks?.length
          ? `${player.name}'s FTB Chunks (${msg.claimedChunks.length})`
          : `Protected Zone (${sizeX}×${sizeZ})`,
      };
      room.world.claims = room.world.claims.map((c) => (c.id === claim.id ? nextClaim : c));
      broadcastRoom(room, { type: 'claims:updated', claims: room.world.claims });
      pushSystemChat(room, `${player.name} updated FTB Chunks ("${nextClaim.label}")!`);
      break;
    }

    case 'claim:sync_chunks': {
      const claim = room.world.claims.find((c) => c.id === msg.claimId);
      if (!claim) return;
      if (!isClaimOwner(claim, identity)) {
        sendMsg(client, {
          type: 'notice',
          tone: 'claim_locked',
          message: 'Only the FTB Team owner can modify claimed chunks.',
        });
        return;
      }
      const chunks = Array.isArray(msg.claimedChunks) ? msg.claimedChunks.slice(0, 64) : [];
      if (chunks.length === 0) {
        room.world.claims = room.world.claims.filter((c) => c.id !== claim.id);
        broadcastRoom(room, { type: 'claims:updated', claims: room.world.claims });
        return;
      }
      const box = computeBoundingBoxFromChunks(chunks);
      const nextClaim = {
        ...claim,
        minX: box.minX,
        minZ: box.minZ,
        sizeX: box.sizeX,
        sizeZ: box.sizeZ,
        claimedChunks: chunks,
        teamColor: msg.teamColor ?? claim.teamColor,
        label: msg.label ? cleanStr(msg.label, claim.label, 36) : claim.label,
      };
      room.world.claims = room.world.claims.map((c) => (c.id === claim.id ? nextClaim : c));
      broadcastRoom(room, { type: 'claims:updated', claims: room.world.claims });
      break;
    }

    case 'waystone:sync': {
      if (Array.isArray(msg.waystones)) {
        room.world.waystones = msg.waystones.slice(0, 32);
        broadcastRoom(room, { type: 'waystones:updated', waystones: room.world.waystones }, client.id);
      }
      break;
    }

    case 'claim:add_trusted': {
      const claim = room.world.claims.find((c) => c.id === msg.claimId);
      if (!claim) return;
      if (!isClaimOwner(claim, identity)) {
        sendMsg(client, {
          type: 'notice',
          tone: 'claim_locked',
          message: 'Only the claim creator can add Trusted Friends to this claim.',
        });
        return;
      }
      const friendName = cleanStr(msg.friend?.displayName, '', 32);
      const friendUid = cleanStr(msg.friend?.uid, '', 128);
      if (!friendName && !friendUid) return;
      if (claim.trustedFriends.length >= MAX_TRUSTED_FRIENDS) return;
      const exists = claim.trustedFriends.some(
        (f) =>
          (friendUid && f.uid === friendUid) ||
          (friendName && f.displayName.toLowerCase() === friendName.toLowerCase())
      );
      if (!exists) {
        const rawPerms = msg.friend?.permissions;
        claim.trustedFriends = [
          ...claim.trustedFriends,
          {
            uid: friendUid,
            displayName: friendName || friendUid.slice(0, 12),
            permissions: rawPerms
              ? {
                  toggleMachines: Boolean(rawPerms.toggleMachines),
                  build: Boolean(rawPerms.build),
                  breakBlocks:
                    typeof rawPerms.breakBlocks === 'boolean'
                      ? rawPerms.breakBlocks
                      : Boolean(rawPerms.build),
                  openChests: Boolean(rawPerms.openChests),
                  useLevers: Boolean(rawPerms.useLevers),
                  workerStorage:
                    typeof rawPerms.workerStorage === 'boolean'
                      ? rawPerms.workerStorage
                      : Boolean(rawPerms.toggleMachines) && Boolean(rawPerms.openChests),
                }
              : { ...DEFAULT_TRUSTED_PERMISSIONS },
          },
        ];
      }
      broadcastRoom(room, { type: 'claims:updated', claims: room.world.claims });
      pushSystemChat(room, `${player.name} added ${friendName || friendUid} as a Trusted Friend on "${claim.label}".`);
      break;
    }

    case 'claim:update_trusted_perms': {
      const claim = room.world.claims.find((c) => c.id === msg.claimId);
      if (!claim) return;
      if (!isClaimOwner(claim, identity)) {
        sendMsg(client, {
          type: 'notice',
          tone: 'claim_locked',
          message: 'Only the claim creator can edit Trusted Friend permissions.',
        });
        return;
      }
      const rawPerms = msg.permissions;
      if (!rawPerms || typeof rawPerms !== 'object') return;
      const nextPerms = {
        toggleMachines: Boolean(rawPerms.toggleMachines),
        build: Boolean(rawPerms.build),
        breakBlocks:
          typeof rawPerms.breakBlocks === 'boolean'
            ? rawPerms.breakBlocks
            : Boolean(rawPerms.build),
        openChests: Boolean(rawPerms.openChests),
        useLevers: Boolean(rawPerms.useLevers),
        workerStorage:
          typeof rawPerms.workerStorage === 'boolean'
            ? rawPerms.workerStorage
            : Boolean(rawPerms.toggleMachines) && Boolean(rawPerms.openChests),
      };
      claim.trustedFriends = claim.trustedFriends.map((f) => {
        const match =
          f.uid === msg.friendUid ||
          f.displayName.toLowerCase() === String(msg.friendUid || '').toLowerCase();
        return match ? { ...f, permissions: nextPerms } : f;
      });
      broadcastRoom(room, { type: 'claims:updated', claims: room.world.claims });
      break;
    }

    case 'claim:remove_trusted': {
      const claim = room.world.claims.find((c) => c.id === msg.claimId);
      if (!claim) return;
      if (!isClaimOwner(claim, identity)) {
        sendMsg(client, {
          type: 'notice',
          tone: 'claim_locked',
          message: 'Only the claim creator can remove Trusted Friends.',
        });
        return;
      }
      claim.trustedFriends = claim.trustedFriends.filter(
        (f) =>
          f.uid !== msg.friendUid &&
          f.displayName.toLowerCase() !== msg.friendUid.toLowerCase()
      );
      broadcastRoom(room, { type: 'claims:updated', claims: room.world.claims });
      break;
    }

    case 'claim:rename': {
      const claim = room.world.claims.find((c) => c.id === msg.claimId);
      if (!claim || !isClaimOwner(claim, identity)) return;
      claim.label = cleanStr(msg.label, claim.label, 36);
      broadcastRoom(room, { type: 'claims:updated', claims: room.world.claims });
      break;
    }

    case 'claim:delete': {
      const claim = room.world.claims.find((c) => c.id === msg.claimId);
      if (!claim) return;
      if (!isClaimOwner(claim, identity)) {
        sendMsg(client, {
          type: 'notice',
          tone: 'claim_locked',
          message: 'Only the claim creator can unclaim this 12×12 area.',
        });
        return;
      }
      room.world.claims = room.world.claims.filter((c) => c.id !== msg.claimId);
      room.world.machines = room.world.machines.filter(
        (m) => !(m.kind === 'claim_beacon' && m.x === claim.beaconX && m.z === claim.beaconZ)
      );
      broadcastRoom(room, { type: 'claims:updated', claims: room.world.claims });
      broadcastRoom(room, { type: 'machines:updated', machines: room.world.machines });
      break;
    }

    case 'world:settings': {
      const isOwner = isRoomOwner(room, player.uid);
      if (!isOwner) {
        sendMsg(client, {
          type: 'notice',
          tone: 'error',
          message: 'Permission denied: Only the World Owner can use OP or Creative Mode.',
        });
        break;
      }
      if (isOwner) {
        if (msg.name) room.world.name = cleanStr(msg.name, room.world.name, 48);
        if (msg.accessMode === 'private' || msg.accessMode === 'friends' || msg.accessMode === 'public') {
          room.world.accessMode = msg.accessMode;
        }
      }
      if ((msg.mode === 'survival' || msg.mode === 'peaceful') && msg.mode !== room.world.mode) {
        room.world.mode = msg.mode;
        pushSystemChat(
          room,
          `⚡ ${player.name} switched world mode to ${msg.mode === 'peaceful' ? 'Creative' : 'Survival'}.`
        );
      }
      broadcastRoom(room, { type: 'world:state', room: serializeRoom(room) });
      break;
    }

    case 'world:set_admin': {
      if (!isRoomOwner(room, player.uid)) {
        sendMsg(client, {
          type: 'notice',
          tone: 'error',
          message: 'Only the World Owner can grant or revoke OP on other players.',
        });
        break;
      }
      const targetUid = cleanStr(msg.targetUid, '', 128);
      if (!targetUid || targetUid === room.world.ownerId) break;
      const currentAdmins = new Set(room.world.adminUids || []);
      const targetPlayer = Array.from(room.players.values()).find((p) => p.uid === targetUid);
      const label = targetPlayer?.name || cleanStr(msg.targetName, targetUid.slice(0, 10), 32);
      if (msg.isAdmin) {
        currentAdmins.add(targetUid);
        room.world.adminUids = Array.from(currentAdmins).slice(0, 24);
        pushSystemChat(room, `👑 ${player.name} granted OP (Admin) to ${label}.`);
      } else {
        currentAdmins.delete(targetUid);
        room.world.adminUids = Array.from(currentAdmins);
        pushSystemChat(room, `🛡️ ${player.name} revoked OP (Admin) from ${label}.`);
      }
      broadcastRoom(room, { type: 'world:state', room: serializeRoom(room) });
      break;
    }

    case 'world:set_gamemode': {
      if (!isRoomOwner(room, player.uid)) {
        sendMsg(client, {
          type: 'notice',
          tone: 'error',
          message: 'Only the World Owner can set another player’s gamemode.',
        });
        break;
      }
      const targetUid = cleanStr(msg.targetUid, '', 128);
      if (!targetUid) break;
      const nextMode =
        msg.mode === 'survival' || msg.mode === 'peaceful'
          ? msg.mode
          : msg.mode === null
            ? null
            : undefined;
      if (nextMode === undefined) break;

      const targetPlayer = Array.from(room.players.values()).find((p) => p.uid === targetUid);
      const label = targetPlayer?.name || cleanStr(msg.targetName, targetUid.slice(0, 10), 32);
      const overrides = { ...(room.world.playerGameModes || {}) };

      if (targetUid === room.world.ownerId && nextMode !== null) {
        room.world.mode = nextMode;
        delete overrides[targetUid];
        room.world.playerGameModes = overrides;
        pushSystemChat(
          room,
          `⚡ ${player.name} set world mode to ${nextMode === 'peaceful' ? 'Creative' : 'Survival'}.`
        );
      } else if (nextMode === null) {
        delete overrides[targetUid];
        room.world.playerGameModes = overrides;
        pushSystemChat(room, `⚡ ${player.name} reset ${label}’s gamemode to world default.`);
      } else {
        overrides[targetUid] = nextMode;
        room.world.playerGameModes = Object.fromEntries(Object.entries(overrides).slice(0, 32));
        pushSystemChat(
          room,
          `⚡ ${player.name} set ${label}’s gamemode to ${nextMode === 'peaceful' ? 'Creative' : 'Survival'}.`
        );
      }
      broadcastRoom(room, { type: 'world:state', room: serializeRoom(room) });
      break;
    }

    case 'world:set_fly': {
      if (!isRoomOwner(room, player.uid)) {
        sendMsg(client, {
          type: 'notice',
          tone: 'error',
          message: 'Only the World Owner can turn Fly ON or OFF for players.',
        });
        break;
      }
      const targetUid = cleanStr(msg.targetUid, 'all', 128);
      if (targetUid === 'all') {
        room.world.flyAllAllowed = typeof msg.enabled === 'boolean' ? msg.enabled : null;
        room.world.flyPlayerOverrides = {};
        pushSystemChat(
          room,
          room.world.flyAllAllowed === null
            ? `🕊️ ${player.name} reset Fly permissions to mode defaults (Creative ON, Survival OFF).`
            : `🕊️ ${player.name} turned Fly ${room.world.flyAllAllowed ? 'ON' : 'OFF'} for all players.`
        );
      } else {
        const overrides = { ...(room.world.flyPlayerOverrides || {}) };
        const targetPlayer = Array.from(room.players.values()).find((p) => p.uid === targetUid);
        const label = targetPlayer?.name || cleanStr(msg.targetName, targetUid.slice(0, 10), 32);
        if (typeof msg.enabled === 'boolean') {
          overrides[targetUid] = msg.enabled;
          room.world.flyPlayerOverrides = Object.fromEntries(Object.entries(overrides).slice(0, 32));
          pushSystemChat(
            room,
            `🕊️ ${player.name} turned Fly ${msg.enabled ? 'ON' : 'OFF'} for ${label}.`
          );
        } else {
          delete overrides[targetUid];
          room.world.flyPlayerOverrides = overrides;
          pushSystemChat(room, `🕊️ ${player.name} reset Fly for ${label} to world default.`);
        }
      }
      broadcastRoom(room, { type: 'world:state', room: serializeRoom(room) });
      break;
    }

    case 'world:command': {
      const rawCmd = cleanStr(msg.command, '', 180);
      if (!rawCmd.startsWith('/')) break;
      const parts = rawCmd.slice(1).trim().split(/\s+/).filter(Boolean);
      const cmd = (parts[0] || '').toLowerCase();
      const args = parts.slice(1);
      const owner = isRoomOwner(room, player.uid);
      const admin = isRoomAdmin(room, player.uid);

      const requireAdmin = (): boolean => {
        if (!admin) {
          sendPrivateSystemChat(
            client,
            'Permission denied — You must be the World Owner or granted OP by the World Owner.'
          );
          return false;
        }
        return true;
      };

      if (cmd === 'help' || cmd === '?') {
        sendPrivateSystemChat(
          client,
          'Commands: /help · /seed · /list · /admins' +
            (admin
              ? ' · /gamemode <creative|survival> · /time set <day|night|dawn|dusk> · /give <item> [qty] · /tp <x y z|player|spawn> · /heal · /feed · /summon <sheep|cow|pig|chicken> [qty] · /kill mobs · /coins <amt>'
              : '') +
            (owner
              ? ' · /weather <clear|rain|fog|auto> · /op <player> · /deop <player> · /gamemode <creative|survival|reset> <player> · /fly <on|off|reset> · /fly <player> <on|off>'
              : '')
        );
        break;
      }

      if (cmd === 'seed') {
        sendPrivateSystemChat(client, `World Seed: ${room.world.seed}`);
        break;
      }

      if (cmd === 'list') {
        const names = Array.from(room.players.values()).map((p) => {
          const tag = isRoomOwner(room, p.uid) ? ' [Owner]' : isRoomAdmin(room, p.uid) ? ' [Admin]' : '';
          return `${p.name}${tag}`;
        });
        sendPrivateSystemChat(client, `Online (${room.players.size}/${MAX_PLAYERS_PER_WORLD}): ${names.join(', ')}`);
        break;
      }

      if (cmd === 'admins') {
        const adminUids = room.world.adminUids || [];
        const onlineAdmins = Array.from(room.players.values())
          .filter((p) => adminUids.includes(p.uid) && p.uid !== room.world.ownerId)
          .map((p) => p.name);
        sendPrivateSystemChat(
          client,
          `Owner: ${room.world.ownerName} · Admins (${adminUids.length}): ${
            onlineAdmins.length > 0 ? onlineAdmins.join(', ') : adminUids.length > 0 ? `${adminUids.length} configured` : 'None'
          }`
        );
        break;
      }

      if (cmd === 'op' || cmd === 'deop') {
        if (!owner) {
          sendPrivateSystemChat(client, 'Only the World Owner can run /op or /deop.');
          break;
        }
        const targetQuery = args.join(' ');
        if (!targetQuery) {
          sendPrivateSystemChat(client, `Usage: /${cmd} <playerName>`);
          break;
        }
        const match = findRoomPlayerByName(room, targetQuery);
        if (!match) {
          sendPrivateSystemChat(client, `Player "${targetQuery}" not found online in this world.`);
          break;
        }
        if (match.player.uid === room.world.ownerId) {
          sendPrivateSystemChat(client, 'The World Owner always has Admin privileges.');
          break;
        }
        const nextAdmins = new Set(room.world.adminUids || []);
        if (cmd === 'op') {
          nextAdmins.add(match.player.uid);
          room.world.adminUids = Array.from(nextAdmins).slice(0, 24);
          pushSystemChat(room, `👑 ${player.name} granted Admin (OP) to ${match.player.name}.`);
        } else {
          nextAdmins.delete(match.player.uid);
          room.world.adminUids = Array.from(nextAdmins);
          pushSystemChat(room, `🛡️ ${player.name} removed Admin (OP) from ${match.player.name}.`);
        }
        broadcastRoom(room, { type: 'world:state', room: serializeRoom(room) });
        break;
      }

      if (cmd === 'fly') {
        if (!owner) {
          sendPrivateSystemChat(client, 'Only the World Owner can run /fly.');
          break;
        }
        const parseOnOff = (token?: string): boolean | null => {
          const t = (token || '').toLowerCase();
          if (t === 'on' || t === 'true' || t === 'enable' || t === 'enabled' || t === '1') return true;
          if (t === 'off' || t === 'false' || t === 'disable' || t === 'disabled' || t === '0') return false;
          return null;
        };
        const a0 = (args[0] || '').toLowerCase();
        const a1 = (args[1] || '').toLowerCase();

        // /fly reset -> back to mode default (Creative ON, Survival OFF)
        if (a0 === 'reset' || a0 === 'default') {
          room.world.flyAllAllowed = null;
          room.world.flyPlayerOverrides = {};
          broadcastRoom(room, { type: 'world:state', room: serializeRoom(room) });
          pushSystemChat(
            room,
            `🕊️ ${player.name} reset Fly permissions to mode defaults (Creative ON, Survival OFF).`
          );
          break;
        }

        // /fly -> toggle owner's own fly
        if (args.length === 0) {
          const curOverrides = { ...(room.world.flyPlayerOverrides || {}) };
          const curAllowed =
            typeof curOverrides[player.uid] === 'boolean'
              ? curOverrides[player.uid]
              : typeof room.world.flyAllAllowed === 'boolean'
                ? room.world.flyAllAllowed
                : getServerEffectivePlayerMode(room.world, player.uid) === 'peaceful';
          const next = !curAllowed;
          curOverrides[player.uid] = next;
          room.world.flyPlayerOverrides = Object.fromEntries(Object.entries(curOverrides).slice(0, 32));
          broadcastRoom(room, { type: 'world:state', room: serializeRoom(room) });
          pushSystemChat(room, `🕊️ ${player.name} turned Fly ${next ? 'ON' : 'OFF'} for ${player.name}.`);
          break;
        }

        // /fly on | /fly off | /fly all on|off | /fly @a on|off
        const directBool = parseOnOff(a0);
        if (directBool !== null && args.length === 1) {
          room.world.flyAllAllowed = directBool;
          room.world.flyPlayerOverrides = {};
          broadcastRoom(room, { type: 'world:state', room: serializeRoom(room) });
          pushSystemChat(
            room,
            `🕊️ ${player.name} turned Fly ${directBool ? 'ON' : 'OFF'} for all players.`
          );
          break;
        }

        if ((a0 === 'all' || a0 === '@a' || a0 === '*') && parseOnOff(a1) !== null) {
          const enabled = parseOnOff(a1)!;
          room.world.flyAllAllowed = enabled;
          room.world.flyPlayerOverrides = {};
          broadcastRoom(room, { type: 'world:state', room: serializeRoom(room) });
          pushSystemChat(
            room,
            `🕊️ ${player.name} turned Fly ${enabled ? 'ON' : 'OFF'} for all players.`
          );
          break;
        }

        // Support BOTH `/fly <player> <on|off>` and `/fly <on|off> <player>` and `/fly <player>` (toggle)
        let targetQuery = '';
        let explicitState: boolean | null = null;
        if (directBool !== null && args.length >= 2) {
          explicitState = directBool;
          targetQuery = args.slice(1).join(' ');
        } else {
          const lastBool = args.length >= 2 ? parseOnOff(args[args.length - 1]) : null;
          if (lastBool !== null) {
            explicitState = lastBool;
            targetQuery = args.slice(0, -1).join(' ');
          } else {
            targetQuery = args.join(' ');
          }
        }

        const match = findRoomPlayerByName(room, targetQuery);
        if (!match) {
          sendPrivateSystemChat(
            client,
            `Player "${targetQuery}" not found. Usage: /fly <on|off|reset> | /fly <player> <on|off>`
          );
          break;
        }
        const overrides = { ...(room.world.flyPlayerOverrides || {}) };
        const currentTargetFly =
          typeof overrides[match.player.uid] === 'boolean'
            ? overrides[match.player.uid]
            : typeof room.world.flyAllAllowed === 'boolean'
              ? room.world.flyAllAllowed
              : getServerEffectivePlayerMode(room.world, match.player.uid) === 'peaceful';
        const nextVal = explicitState !== null ? explicitState : !currentTargetFly;
        overrides[match.player.uid] = nextVal;
        room.world.flyPlayerOverrides = Object.fromEntries(Object.entries(overrides).slice(0, 32));
        broadcastRoom(room, { type: 'world:state', room: serializeRoom(room) });
        pushSystemChat(
          room,
          `🕊️ ${player.name} turned Fly ${nextVal ? 'ON' : 'OFF'} for ${match.player.name}.`
        );
        break;
      }

      if (cmd === 'gamemode' || cmd === 'gm') {
        const parseModeToken = (token?: string): 'peaceful' | 'survival' | 'reset' | null => {
          const t = (token || '').toLowerCase();
          if (t === 'creative' || t === 'c' || t === '1' || t === 'peaceful') return 'peaceful';
          if (t === 'survival' || t === 's' || t === '0') return 'survival';
          if (t === 'reset' || t === 'default') return 'reset';
          return null;
        };

        let parsedMode: 'peaceful' | 'survival' | 'reset' | null = null;
        let targetQuery = '';

        const firstMode = parseModeToken(args[0]);
        if (firstMode) {
          parsedMode = firstMode;
          targetQuery = args.slice(1).join(' ').trim();
        } else if (args.length >= 2) {
          const lastMode = parseModeToken(args[args.length - 1]);
          if (lastMode) {
            parsedMode = lastMode;
            targetQuery = args.slice(0, -1).join(' ').trim();
          }
        }

        if (!parsedMode) {
          sendPrivateSystemChat(
            client,
            'Usage: /gamemode <creative|survival> [player] or /gamemode reset <player>'
          );
          break;
        }

        if (targetQuery) {
          if (!owner) {
            sendPrivateSystemChat(
              client,
              'Permission denied — Only the World Owner can set another player’s gamemode.'
            );
            break;
          }
          const match = findRoomPlayerByName(room, targetQuery);
          if (!match) {
            sendPrivateSystemChat(
              client,
              `Player "${targetQuery}" not found online in this world.`
            );
            break;
          }
          const overrides = { ...(room.world.playerGameModes || {}) };
          if (parsedMode === 'reset') {
            delete overrides[match.player.uid];
            room.world.playerGameModes = overrides;
            broadcastRoom(room, { type: 'world:state', room: serializeRoom(room) });
            pushSystemChat(
              room,
              `⚡ ${player.name} reset ${match.player.name}’s gamemode to world default.`
            );
            break;
          }
          if (match.player.uid === room.world.ownerId) {
            room.world.mode = parsedMode;
            delete overrides[match.player.uid];
            room.world.playerGameModes = overrides;
            broadcastRoom(room, { type: 'world:state', room: serializeRoom(room) });
            pushSystemChat(
              room,
              `⚡ ${player.name} set world mode to ${parsedMode === 'peaceful' ? 'Creative' : 'Survival'}.`
            );
            break;
          }
          overrides[match.player.uid] = parsedMode;
          room.world.playerGameModes = Object.fromEntries(Object.entries(overrides).slice(0, 32));
          broadcastRoom(room, { type: 'world:state', room: serializeRoom(room) });
          pushSystemChat(
            room,
            `⚡ ${player.name} set ${match.player.name}’s gamemode to ${
              parsedMode === 'peaceful' ? 'Creative' : 'Survival'
            }.`
          );
          break;
        }

        if (!requireAdmin()) break;
        const overrides = { ...(room.world.playerGameModes || {}) };
        if (parsedMode === 'reset') {
          delete overrides[player.uid];
          room.world.playerGameModes = overrides;
          broadcastRoom(room, { type: 'world:state', room: serializeRoom(room) });
          pushSystemChat(room, `⚡ ${player.name} reset their gamemode to world default.`);
          break;
        }
        if (owner) {
          room.world.mode = parsedMode;
          delete overrides[player.uid];
          room.world.playerGameModes = overrides;
          broadcastRoom(room, { type: 'world:state', room: serializeRoom(room) });
          pushSystemChat(
            room,
            `⚡ ${player.name} set world mode to ${parsedMode === 'peaceful' ? 'Creative' : 'Survival'}.`
          );
        } else {
          overrides[player.uid] = parsedMode;
          room.world.playerGameModes = Object.fromEntries(Object.entries(overrides).slice(0, 32));
          broadcastRoom(room, { type: 'world:state', room: serializeRoom(room) });
          pushSystemChat(
            room,
            `⚡ ${player.name} switched their gamemode to ${
              parsedMode === 'peaceful' ? 'Creative' : 'Survival'
            }.`
          );
        }
        break;
      }

      if (cmd === 'time' || cmd === 'day' || cmd === 'night') {
        if (!requireAdmin()) break;
        let target: 'day' | 'night' | 'dawn' | 'dusk' | null = null;
        if (cmd === 'day') target = 'day';
        else if (cmd === 'night') target = 'night';
        else {
          const rawArg = (args[0] === 'set' ? args[1] : args[0] || '').toLowerCase();
          if (rawArg === 'day' || rawArg === 'morning' || rawArg === 'noon' || rawArg === '1000') target = 'day';
          else if (rawArg === 'night' || rawArg === 'midnight' || rawArg === '13000') target = 'night';
          else if (rawArg === 'dawn' || rawArg === 'sunrise' || rawArg === '0') target = 'dawn';
          else if (rawArg === 'dusk' || rawArg === 'sunset' || rawArg === '12000') target = 'dusk';
        }
        if (!target) {
          sendPrivateSystemChat(client, 'Usage: /time set <day|night|dawn|dusk>');
          break;
        }
        const nextOffset = computeTimeOffsetForTarget(
          Date.now(),
          room.world.createdAtMs,
          room.world.timeOffsetMs || 0,
          target
        );
        room.world.timeOffsetMs = nextOffset;
        room.sleepingClientIds.clear();
        broadcastRoom(room, {
          type: 'world:time_updated',
          timeOffsetMs: nextOffset,
        });
        broadcastSleepStatus(room);
        pushSystemChat(
          room,
          `☀️ ${player.name} set world time to ${target.charAt(0).toUpperCase() + target.slice(1)}.`
        );
        break;
      }

      if (cmd === 'weather') {
        if (!owner) {
          sendPrivateSystemChat(
            client,
            'Permission denied — Only the World Owner can set world weather.'
          );
          break;
        }
        const wArg = (args[0] || '').toLowerCase();
        let nextWeather: WeatherKind | null | undefined;
        if (wArg === 'clear' || wArg === 'sun') nextWeather = 'clear';
        else if (wArg === 'rain' || wArg === 'light_rain' || wArg === 'storm') nextWeather = 'light_rain';
        else if (wArg === 'fog' || wArg === 'mist') nextWeather = 'fog';
        else if (wArg === 'auto' || wArg === 'reset') nextWeather = null;
        if (nextWeather === undefined) {
          sendPrivateSystemChat(client, 'Usage: /weather <clear|rain|fog|auto>');
          break;
        }
        room.world.weatherOverride = nextWeather;
        broadcastRoom(room, { type: 'world:weather_updated', weatherOverride: nextWeather });
        pushSystemChat(
          room,
          `🌤️ ${player.name} set weather to ${
            nextWeather === null ? 'Auto Cycle' : nextWeather === 'light_rain' ? 'Rain' : nextWeather === 'fog' ? 'Fog' : 'Clear'
          }.`
        );
        break;
      }

      if (cmd === 'give') {
        if (!requireAdmin()) break;
        if (args.length < 1) {
          sendPrivateSystemChat(client, 'Usage: /give [player] <item_id> [qty]');
          break;
        }
        let targetClient = client;
        let targetPlayer = player;
        let itemArg = args[0];
        let qtyArg = args[1];

        const maybePlayer = findRoomPlayerByName(room, args[0]);
        if (maybePlayer && args.length >= 2) {
          const targetConn = clients.get(maybePlayer.clientId);
          if (targetConn) {
            targetClient = targetConn;
            targetPlayer = maybePlayer.player;
            itemArg = args[1];
            qtyArg = args[2];
          }
        }
        const resolvedId = resolveCatalogItemId(itemArg);
        if (!resolvedId) {
          sendPrivateSystemChat(client, `Unknown item "${itemArg}". Try e.g. bed, chest, wood_planks, wool, diamond.`);
          break;
        }
        const qty = Math.max(1, Math.min(256, Number.parseInt(qtyArg || '1', 10) || 1));
        sendMsg(targetClient, {
          type: 'command:exec',
          action: 'give',
          itemId: resolvedId,
          qty,
          byName: player.name,
        });
        pushSystemChat(
          room,
          `🎁 ${player.name} gave ${qty}× ${ITEMS[resolvedId].name} to ${targetPlayer.name}.`
        );
        break;
      }

      if (cmd === 'tp' || cmd === 'teleport') {
        if (!requireAdmin()) break;
        if (args.length === 1) {
          if (args[0].toLowerCase() === 'spawn') {
            sendMsg(client, {
              type: 'command:exec',
              action: 'tp',
              x: room.world.spawnX,
              y: room.world.spawnY,
              z: room.world.spawnZ,
            });
            sendPrivateSystemChat(client, 'Teleported to World Spawn.');
            break;
          }
          const match = findRoomPlayerByName(room, args[0]);
          if (!match) {
            sendPrivateSystemChat(client, `Player "${args[0]}" not found.`);
            break;
          }
          sendMsg(client, {
            type: 'command:exec',
            action: 'tp',
            x: match.player.x + 1,
            y: match.player.y,
            z: match.player.z + 1,
          });
          sendPrivateSystemChat(client, `Teleported to ${match.player.name}.`);
          break;
        }
        if (args.length >= 3) {
          const tx = Number(args[0]);
          const ty = Number(args[1]);
          const tz = Number(args[2]);
          if (!Number.isFinite(tx) || !Number.isFinite(ty) || !Number.isFinite(tz)) {
            sendPrivateSystemChat(client, 'Usage: /tp <x> <y> <z> | /tp <player> | /tp spawn');
            break;
          }
          sendMsg(client, { type: 'command:exec', action: 'tp', x: tx, y: ty, z: tz });
          sendPrivateSystemChat(client, `Teleported to (${Math.floor(tx)}, ${Math.floor(ty)}, ${Math.floor(tz)}).`);
          break;
        }
        sendPrivateSystemChat(client, 'Usage: /tp <x> <y> <z> | /tp <player> | /tp spawn');
        break;
      }

      if (cmd === 'heal' || cmd === 'feed') {
        if (!requireAdmin()) break;
        sendMsg(client, { type: 'command:exec', action: cmd });
        sendPrivateSystemChat(client, cmd === 'heal' ? 'Restored full Health, Hunger & Mana.' : 'Restored full Hunger & Saturation.');
        break;
      }

      if (cmd === 'summon') {
        if (!requireAdmin()) break;
        const rawKind = (args[0] || '').toLowerCase();
        const validKinds: PassiveAnimalKind[] = ['sheep', 'cow', 'pig', 'chicken'];
        if (!validKinds.includes(rawKind as PassiveAnimalKind)) {
          sendPrivateSystemChat(client, 'Usage: /summon <sheep|cow|pig|chicken> [count]');
          break;
        }
        const count = Math.max(1, Math.min(6, Number.parseInt(args[1] || '1', 10) || 1));
        sendMsg(client, {
          type: 'command:exec',
          action: 'summon',
          mobKind: rawKind as PassiveAnimalKind,
          count,
        });
        sendPrivateSystemChat(client, `Summoned ${count}× ${rawKind}.`);
        break;
      }

      if (cmd === 'kill') {
        if (!requireAdmin()) break;
        const target = (args[0] || 'mobs').toLowerCase();
        if (target === 'mobs' || target === '@e' || target === 'hostiles') {
          broadcastRoom(room, { type: 'command:exec', action: 'kill_mobs' });
          pushSystemChat(room, `⚔️ ${player.name} cleared all nearby hostile mobs.`);
        } else {
          sendPrivateSystemChat(client, 'Usage: /kill mobs');
        }
        break;
      }

      if (cmd === 'coins' || cmd === 'eco') {
        if (!requireAdmin()) break;
        const amt = Math.max(1, Math.min(100000, Number.parseInt(args[0] || '500', 10) || 500));
        sendMsg(client, { type: 'command:exec', action: 'coins', coins: amt });
        sendPrivateSystemChat(client, `Granted +${amt.toLocaleString()} Coins.`);
        break;
      }

      sendPrivateSystemChat(client, `Unknown command "/${cmd}". Type /help for available commands.`);
      break;
    }

    case 'world:sync_machines': {
      // Only the room host syncs periodic 1Hz machine simulation updates
      if (room.hostClientId !== client.id) return;
      if (Array.isArray(msg.machines)) {
        room.world.machines = msg.machines.slice(0, 120);
      }
      if (msg.storageInventory && typeof msg.storageInventory === 'object') {
        room.world.storageInventory = msg.storageInventory;
      }
      broadcastRoom(
        room,
        {
          type: 'machines:updated',
          machines: room.world.machines,
          storageInventory: room.world.storageInventory,
        },
        client.id
      );
      break;
    }

    case 'player:sync_state': {
      if (!msg.state || typeof msg.state !== 'object') break;
      room.world.playerStates = {
        ...(room.world.playerStates || {}),
        [player.uid]: msg.state,
      };
      broadcastRoom(
        room,
        {
          type: 'player:state_updated',
          uid: player.uid,
          state: msg.state,
        },
        client.id
      );
      break;
    }

    case 'world:host_autosaved': {
      if (room.hostClientId !== client.id) break;
      archiveHostWorld(room.world);
      broadcastRoom(
        room,
        {
          type: 'world:host_autosaved',
          savedAtLabel: cleanStr(msg.savedAtLabel, 'Host Auto-Saved', 40),
        },
        client.id
      );
      break;
    }

    case 'chat:send': {
      const now = Date.now();
      if (now - client.lastChatMs < 400) return;
      client.lastChatMs = now;
      const text = cleanStr(msg.text, '', 180);
      if (!text) return;
      const chatMsg: RoomChatMessage = {
        id: `c_${now}_${crypto.randomBytes(2).toString('hex')}`,
        senderUid: player.uid,
        senderName: player.name,
        text,
        timestampMs: now,
      };
      room.chat = [...room.chat.slice(-(MAX_CHAT_HISTORY - 1)), chatMsg];
      broadcastRoom(room, { type: 'chat:message', message: chatMsg });
      break;
    }

    case 'chest:sync': {
      const coordKey = cleanStr(msg.coordKey, '', 48);
      if (!coordKey) break;
      if (!room.world.chestInventories) room.world.chestInventories = {};
      const nextInv =
        msg.inventory && typeof msg.inventory === 'object' ? { ...msg.inventory } : {};
      room.world.chestInventories[coordKey] = nextInv;
      broadcastRoom(
        room,
        {
          type: 'chest:updated',
          coordKey,
          inventory: nextInv,
        },
        client.id
      );
      break;
    }

    case 'world:sleep_toggle':
    case 'world:sleep': {
      const wantsSleep = msg.type === 'world:sleep' ? true : Boolean(msg.sleeping);
      if (!wantsSleep) {
        if (room.sleepingClientIds.delete(client.id)) {
          broadcastSleepStatus(room);
          pushSystemChat(
            room,
            `${player.name} left their Bed (${room.sleepingClientIds.size}/${room.players.size} sleeping).`
          );
        }
        break;
      }

      const currentDn = getDayNightState(
        Date.now(),
        room.world.createdAtMs,
        room.world.seed,
        room.world.timeOffsetMs || 0
      );
      if (!currentDn.isNight) {
        room.sleepingClientIds.delete(client.id);
        broadcastSleepStatus(room);
        sendMsg(client, {
          type: 'notice',
          tone: 'error',
          message: 'You can only sleep at night!',
        });
        break;
      }

      const wasSleeping = room.sleepingClientIds.has(client.id);
      room.sleepingClientIds.add(client.id);
      const advanced = evaluateMultiplayerSleepConsensus(room);
      if (!advanced && !wasSleeping) {
        const count = room.sleepingClientIds.size;
        const total = room.players.size;
        pushSystemChat(
          room,
          `🌙 ${player.name} is sleeping in a Bed (${count}/${total} players sleeping — all players must sleep to make it Day).`
        );
      }
      break;
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeWorlds: roomsByCode.size });
  });

  app.get('/api/worlds/live', (_req, res) => {
    const worlds: LiveWorldSummary[] = [];
    for (const room of roomsByCode.values()) {
      if (room.world.accessMode !== 'public') continue;
      worlds.push({
        worldId: room.world.id,
        inviteCode: room.world.inviteCode,
        name: room.world.name,
        ownerName: room.world.ownerName,
        mode: room.world.mode,
        mapType: room.world.mapType === 'skyblock' ? 'skyblock' : 'standard',
        accessMode: room.world.accessMode,
        playerCount: room.players.size,
        maxPlayers: MAX_PLAYERS_PER_WORLD,
        seed: room.world.seed,
        machineCount: room.world.machines.length,
        playerNames: Array.from(room.players.values()).map((p) => p.name),
      });
    }
    res.json({ worlds });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });
  const noopWss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    let pathname = '/';
    try {
      const parsed = new URL(req.url || '/', 'http://localhost');
      pathname = parsed.pathname;
    } catch {
      pathname = (req.url || '/').split('?')[0];
    }

    if (pathname === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    } else {
      // Cleanly accept any stray Vite client WebSocket upgrade so the browser
      // never logs "Error: WebSocket closed without opened".
      noopWss.handleUpgrade(req, socket, head, (ws) => {
        ws.on('error', () => {
          // Ignore errors on dummy HMR socket
        });
        try {
          ws.send(JSON.stringify({ type: 'connected' }));
        } catch {
          // Ignore send errors on dummy HMR socket
        }
      });
    }
  });

  wss.on('connection', (ws) => {
    const clientId = `p_${crypto.randomBytes(5).toString('hex')}`;
    const client: ConnectedClient = {
      id: clientId,
      ws,
      inviteCode: null,
      uid: null,
      lastChatMs: 0,
      lastPvpAttackMs: 0,
    };
    clients.set(clientId, client);

    ws.on('message', (data) => {
      handleWsMessage(client, data.toString());
    });

    const cleanupSocket = () => {
      removeClientFromRoom(client);
      clients.delete(clientId);
    };

    ws.on('close', cleanupSocket);
    ws.on('error', cleanupSocket);
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, watch: null },
      appType: 'spa',
    });

    // Vite 6 still injects /@vite/client with a hardcoded default hmrPort (24678)
    // even when hmr: false in middlewareMode. On Cloud Run port 24678 is closed,
    // causing "[vite] Error: WebSocket closed without opened." on every page load.
    // Patch the client transport to a clean no-op while preserving all exports
    // (createHotContext, updateStyle, removeStyle, injectQuery).
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const transformed = await vite.transformRequest('/@vite/client');
        if (transformed?.code) {
          const patched = transformed.code
            .replace(/const hmrPort = \d+;/g, 'const hmrPort = null;')
            .replace(/await wsTransport\.connect\(handlers\);/g, 'return;')
            .replace(/await wsTransport\.disconnect\(\);/g, 'return;')
            .replace(/wsTransport\.send\(data\);/g, 'return;');
          res
            .status(200)
            .setHeader('Content-Type', 'application/javascript; charset=utf-8')
            .setHeader('Cache-Control', 'no-cache')
            .send(patched);
          return;
        }
      } catch {
        // Fall back to Vite's default middleware if transform fails
      }
      next();
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`AetherCraft Voxel Sandbox server listening on http://localhost:${PORT}`);
  });
}

void startServer();
