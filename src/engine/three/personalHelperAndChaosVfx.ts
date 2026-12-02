import * as THREE from 'three';
import { computeHelperStats, HELPER_TASK_MAP } from '../../data/ftbUltimateRedesignData';
import type { DimensionId, JourneyWaypoint, PersonalSurvivalHelper } from '../../types/game';

interface ChaosCrystalEntry {
  id: number;
  x: number;
  y: number;
  z: number;
  alive: boolean;
  mesh: THREE.Mesh;
  ring: THREE.Mesh;
  beam: THREE.Mesh;
}

const CHAOS_PILLAR_COORDS: ReadonlyArray<[number, number]> = [
  [17, 0],
  [-17, 0],
  [0, 17],
  [0, -17],
];

const _up = new THREE.Vector3(0, 1, 0);
const _vStart = new THREE.Vector3();
const _vEnd = new THREE.Vector3();
const _vDir = new THREE.Vector3();

/**
 * Manages:
 * 1. The player's single Personal Survival Helper 3D companion rig (composite voxel humanoid
 *    with equipped Armor/Weapon/Tool colors, combat swing, walking gait & diegetic HP nameplate).
 * 2. Chaos Island's 4 destructible Chaos Crystals perched on obsidian pillars with shield tether beams.
 * 3. JourneyMap vertical sky-beam waypoint beacons.
 */
export interface HelperGatherSpot {
  standX: number;
  standY: number;
  standZ: number;
  lookX: number;
  lookZ: number;
  blockKey: string;
}

export class PersonalHelperAndChaosVfxManager {
  public readonly group = new THREE.Group();

  // Personal Helper 3D Rig
  private helperRoot = new THREE.Group();
  private helperLeftArm = new THREE.Group();
  private helperRightArm = new THREE.Group();
  private helperLeftLeg = new THREE.Group();
  private helperRightLeg = new THREE.Group();
  private helperArmorMat = new THREE.MeshStandardMaterial({
    color: '#3b82f6',
    roughness: 0.42,
    metalness: 0.45,
  });
  private helperWeaponMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.25,
    metalness: 0.85,
  });
  private helperToolMat = new THREE.MeshStandardMaterial({
    color: '#a16207',
    roughness: 0.55,
    metalness: 0.35,
  });
  private helperSkinMat = new THREE.MeshStandardMaterial({
    color: '#f1c29b',
    roughness: 0.82,
    metalness: 0.04,
  });
  private helperDarkMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.72,
    metalness: 0.15,
  });
  private helperPlateCanvas: HTMLCanvasElement;
  private helperPlateCtx: CanvasRenderingContext2D | null;
  private helperPlateTex: THREE.CanvasTexture;
  private helperPlateSprite: THREE.Sprite;
  private lastHelperPlateSig = '';
  private currentHelper: PersonalSurvivalHelper | null = null;
  private helperPos = new THREE.Vector3(2, 2, 2);
  private helperPosInitialized = false;
  private helperYaw = 0;
  private helperWalkPhase = 0;
  private helperMoving = false;
  private helperFighting = false;
  private helperGatherTarget: HelperGatherSpot | null = null;
  private helperGatherTaskId: string | null = null;
  private helperGatherCooldown = 0;
  private helperGatherWorkTimer = 0;
  private helperGatherTravelTimer = 0;
  private helperLastVisitedKey = '';
  private helperStuckSeconds = 0;
  private helperCachedSteerYaw = 0;
  private helperSteerCheckTimer = 0;

  // Chaos Island 4 Shield Crystals
  private chaosGroup = new THREE.Group();
  private chaosCrystals: ChaosCrystalEntry[] = [];
  private chaosCrystalMat = new THREE.MeshStandardMaterial({
    color: '#f43f5e',
    emissive: '#e11d48',
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.45,
  });
  private chaosRingMat = new THREE.MeshStandardMaterial({
    color: '#c084fc',
    emissive: '#9333ea',
    emissiveIntensity: 1.1,
    roughness: 0.3,
    metalness: 0.6,
  });
  private chaosBeamMat = new THREE.MeshBasicMaterial({
    color: '#f43f5e',
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Waypoint Beacons
  private waypointGroup = new THREE.Group();
  private waypointMeshes: THREE.Mesh[] = [];
  private waypointGeo = new THREE.CylinderGeometry(0.16, 0.24, 56, 8, 1, true);

  // Shared geometries
  private boxGeo = new THREE.BoxGeometry(1, 1, 1);
  private crystalGeo = new THREE.OctahedronGeometry(0.62, 0);
  private ringGeo = new THREE.TorusGeometry(0.88, 0.08, 8, 24);
  private beamGeo = new THREE.CylinderGeometry(0.08, 0.1, 1, 8, 1, true);

  private activeDimension: DimensionId = 'overworld';

  constructor() {
    this.group.name = 'personal_helper_and_chaos_vfx';

    // Build 10-part composite Personal Survival Helper rig (pivoted bottom-center at y=0)
    const torso = new THREE.Mesh(this.boxGeo, this.helperArmorMat);
    torso.scale.set(0.56, 0.7, 0.32);
    torso.position.set(0, 1.05, 0);
    this.helperRoot.add(torso);

    const belt = new THREE.Mesh(this.boxGeo, this.helperDarkMat);
    belt.scale.set(0.58, 0.12, 0.34);
    belt.position.set(0, 0.74, 0);
    this.helperRoot.add(belt);

    const head = new THREE.Mesh(this.boxGeo, this.helperSkinMat);
    head.scale.set(0.46, 0.46, 0.46);
    head.position.set(0, 1.64, 0);
    this.helperRoot.add(head);

    const helmetCap = new THREE.Mesh(this.boxGeo, this.helperArmorMat);
    helmetCap.scale.set(0.5, 0.16, 0.5);
    helmetCap.position.set(0, 1.84, 0);
    this.helperRoot.add(helmetCap);

    // Legs
    this.helperLeftLeg.position.set(-0.15, 0.68, 0);
    const lLeg = new THREE.Mesh(this.boxGeo, this.helperDarkMat);
    lLeg.scale.set(0.22, 0.68, 0.24);
    lLeg.position.set(0, -0.34, 0);
    this.helperLeftLeg.add(lLeg);
    this.helperRoot.add(this.helperLeftLeg);

    this.helperRightLeg.position.set(0.15, 0.68, 0);
    const rLeg = new THREE.Mesh(this.boxGeo, this.helperDarkMat);
    rLeg.scale.set(0.22, 0.68, 0.24);
    rLeg.position.set(0, -0.34, 0);
    this.helperRightLeg.add(rLeg);
    this.helperRoot.add(this.helperRightLeg);

    // Left Arm + Tool Pickaxe
    this.helperLeftArm.position.set(-0.4, 1.32, 0);
    const lArm = new THREE.Mesh(this.boxGeo, this.helperArmorMat);
    lArm.scale.set(0.2, 0.62, 0.22);
    lArm.position.set(0, -0.26, 0);
    const toolHandle = new THREE.Mesh(this.boxGeo, this.helperDarkMat);
    toolHandle.scale.set(0.07, 0.07, 0.56);
    toolHandle.position.set(0, -0.5, 0.25);
    const toolHead = new THREE.Mesh(this.boxGeo, this.helperToolMat);
    toolHead.scale.set(0.38, 0.1, 0.1);
    toolHead.position.set(0, -0.5, 0.52);
    this.helperLeftArm.add(lArm, toolHandle, toolHead);
    this.helperRoot.add(this.helperLeftArm);

    // Right Arm + Weapon Sword
    this.helperRightArm.position.set(0.4, 1.32, 0);
    const rArm = new THREE.Mesh(this.boxGeo, this.helperArmorMat);
    rArm.scale.set(0.2, 0.62, 0.22);
    rArm.position.set(0, -0.26, 0);
    const blade = new THREE.Mesh(this.boxGeo, this.helperWeaponMat);
    blade.scale.set(0.08, 0.14, 0.78);
    blade.position.set(0, -0.48, 0.42);
    const guard = new THREE.Mesh(this.boxGeo, this.helperDarkMat);
    guard.scale.set(0.24, 0.16, 0.08);
    guard.position.set(0, -0.48, 0.14);
    this.helperRightArm.add(rArm, blade, guard);
    this.helperRoot.add(this.helperRightArm);

    // Diegetic HP + Task Nameplate
    this.helperPlateCanvas = document.createElement('canvas');
    this.helperPlateCanvas.width = 420;
    this.helperPlateCanvas.height = 104;
    this.helperPlateCtx = this.helperPlateCanvas.getContext('2d');
    this.helperPlateTex = new THREE.CanvasTexture(this.helperPlateCanvas);
    this.helperPlateTex.colorSpace = THREE.SRGBColorSpace;
    this.helperPlateTex.minFilter = THREE.LinearFilter;
    this.helperPlateTex.magFilter = THREE.LinearFilter;
    const plateMat = new THREE.SpriteMaterial({
      map: this.helperPlateTex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    this.helperPlateSprite = new THREE.Sprite(plateMat);
    this.helperPlateSprite.position.set(0, 2.55, 0);
    this.helperPlateSprite.scale.set(2.35, 0.58, 1);
    this.helperPlateSprite.renderOrder = 14;
    this.helperRoot.add(this.helperPlateSprite);
    this.helperRoot.visible = false;

    this.group.add(this.helperRoot);
    this.group.add(this.chaosGroup);
    this.group.add(this.waypointGroup);

    // Build 4 Chaos Island Crystals
    CHAOS_PILLAR_COORDS.forEach(([cx, cz], idx) => {
      const cy = 14.4;
      const mesh = new THREE.Mesh(this.crystalGeo, this.chaosCrystalMat);
      mesh.position.set(cx + 0.5, cy, cz + 0.5);
      const ring = new THREE.Mesh(this.ringGeo, this.chaosRingMat);
      ring.position.set(cx + 0.5, cy, cz + 0.5);
      const beam = new THREE.Mesh(this.beamGeo, this.chaosBeamMat);
      this.chaosGroup.add(mesh, ring, beam);
      this.chaosCrystals.push({
        id: idx,
        x: cx + 0.5,
        y: cy,
        z: cz + 0.5,
        alive: true,
        mesh,
        ring,
        beam,
      });
    });
    this.chaosGroup.visible = false;
  }

  public setDimension(dim: DimensionId): void {
    const changed = this.activeDimension !== dim;
    this.activeDimension = dim;
    this.chaosGroup.visible = dim === 'chaos_island';
    if (changed && dim === 'chaos_island') {
      this.resetChaosCrystals();
    }
  }

  public resetChaosCrystals(): void {
    for (const c of this.chaosCrystals) {
      c.alive = true;
      c.mesh.visible = true;
      c.ring.visible = true;
      c.beam.visible = true;
    }
  }

  public getAliveChaosCrystalCount(): number {
    if (this.activeDimension !== 'chaos_island') return 0;
    let count = 0;
    for (const c of this.chaosCrystals) {
      if (c.alive) count++;
    }
    return count;
  }

  public tryShatterChaosCrystalNear(
    px: number,
    py: number,
    pz: number,
    maxDist = 14
  ): { shattered: boolean; remaining: number; x: number; y: number; z: number } {
    if (this.activeDimension !== 'chaos_island') {
      return { shattered: false, remaining: 0, x: 0, y: 0, z: 0 };
    }
    let best: ChaosCrystalEntry | null = null;
    let bestD = maxDist;
    for (const c of this.chaosCrystals) {
      if (!c.alive) continue;
      const d = Math.hypot(c.x - px, (c.y - py) * 0.45, c.z - pz);
      if (d <= bestD) {
        bestD = d;
        best = c;
      }
    }
    if (!best) {
      return { shattered: false, remaining: this.getAliveChaosCrystalCount(), x: 0, y: 0, z: 0 };
    }
    best.alive = false;
    best.mesh.visible = false;
    best.ring.visible = false;
    best.beam.visible = false;
    return {
      shattered: true,
      remaining: this.getAliveChaosCrystalCount(),
      x: best.x,
      y: best.y,
      z: best.z,
    };
  }

  public syncWaypoints(waypoints: JourneyWaypoint[], dim: DimensionId): void {
    for (const m of this.waypointMeshes) {
      this.waypointGroup.remove(m);
      (m.material as THREE.Material).dispose();
    }
    this.waypointMeshes = [];

    for (const wp of waypoints) {
      if (!wp.enabled || wp.dimensionId !== dim) continue;
      const mat = new THREE.MeshBasicMaterial({
        color: wp.colorHex || '#f59e0b',
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const beam = new THREE.Mesh(this.waypointGeo, mat);
      beam.position.set(wp.x + 0.5, wp.y + 28, wp.z + 0.5);
      this.waypointGroup.add(beam);
      this.waypointMeshes.push(beam);
    }
  }

  public setPersonalHelper(helper: PersonalSurvivalHelper | null): void {
    const wasAlive = Boolean(this.currentHelper?.alive);
    this.currentHelper = helper;
    if (!helper || !helper.alive) {
      this.helperRoot.visible = false;
      this.helperPosInitialized = false;
      return;
    }
    if (!wasAlive) {
      this.helperPosInitialized = false;
    }
    this.helperRoot.visible = true;
    const stats = computeHelperStats(helper);
    this.helperArmorMat.color.set(stats.armorColorHex);
    this.helperWeaponMat.color.set(stats.weaponColorHex);
    this.helperToolMat.color.set(stats.toolColorHex);

    const taskLabel = HELPER_TASK_MAP[helper.taskId]?.shortLabel || 'Gathering';
    const sig = `${helper.name}|${Math.ceil(helper.hp)}/${stats.maxHp}|${taskLabel}|${helper.stance}`;
    if (sig !== this.lastHelperPlateSig) {
      this.lastHelperPlateSig = sig;
      this.drawHelperPlate(helper.name, helper.hp, stats.maxHp, taskLabel, helper.stance);
    }
  }

  public getHelperPosition(): THREE.Vector3 {
    return this.helperPos;
  }

  private drawHelperPlate(
    name: string,
    hp: number,
    maxHp: number,
    taskLabel: string,
    stance: string
  ): void {
    const ctx = this.helperPlateCtx;
    if (!ctx) return;
    const w = this.helperPlateCanvas.width;
    const h = this.helperPlateCanvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(16, 9, 28, 0.9)';
    ctx.fillRect(4, 4, w - 8, h - 8);
    ctx.strokeStyle = '#3c1f6e';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.font = '700 22px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.textBaseline = 'top';
    ctx.fillText(name.slice(0, 22), 18, 14);

    ctx.font = '700 18px ui-monospace, monospace';
    ctx.fillStyle = '#4ade80';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.ceil(hp)}/${maxHp} HP`, w - 18, 16);
    ctx.textAlign = 'left';

    ctx.font = '600 16px ui-monospace, monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`${stance.toUpperCase()} · ${taskLabel}`, 18, 44);

    const pct = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(18, 72, w - 36, 16);
    ctx.fillStyle = pct > 0.35 ? '#22c55e' : '#ef4444';
    ctx.fillRect(18, 72, Math.max(4, Math.round((w - 36) * pct)), 16);

    this.helperPlateTex.needsUpdate = true;
  }

  private isStandableAndClear(
    wx: number,
    refY: number,
    wz: number,
    findStandableYAt: (wx: number, refY: number, wz: number) => number | null,
    isBlockedAt: (wx: number, wy: number, wz: number) => boolean
  ): number | null {
    const standY = findStandableYAt(wx, refY, wz);
    if (standY === null) return null;
    // Check center-point clearance at waist and head height (including town buildings and machines)
    // without corner-pinning when walking past trees, walls, or doorways
    if (isBlockedAt(wx, standY + 0.45, wz) || isBlockedAt(wx, standY + 1.35, wz)) {
      return null;
    }
    return standY;
  }

  private findSafeHelperSpotNear(
    originX: number,
    originY: number,
    originZ: number,
    findStandableYAt: (wx: number, refY: number, wz: number) => number | null,
    isBlockedAt: (wx: number, wy: number, wz: number) => boolean,
    getSurfaceY: (x: number, z: number) => number
  ): { x: number; y: number; z: number } {
    const radii = [2.2, 2.8, 1.7, 3.4];
    for (let rIdx = 0; rIdx < radii.length; rIdx++) {
      const r = radii[rIdx];
      for (let s = 0; s < 8; s++) {
        const ang = s * (Math.PI / 4);
        const cx = Math.floor(originX + Math.cos(ang) * r) + 0.5;
        const cz = Math.floor(originZ + Math.sin(ang) * r) + 0.5;
        const sy = this.isStandableAndClear(cx, originY, cz, findStandableYAt, isBlockedAt);
        if (sy !== null) {
          return { x: cx, y: sy, z: cz };
        }
      }
    }
    const fallbackY =
      findStandableYAt(originX, originY, originZ) ??
      getSurfaceY(Math.floor(originX), Math.floor(originZ)) + 1;
    return { x: originX, y: fallbackY, z: originZ };
  }

  public update(
    elapsed: number,
    dt: number,
    playerPos: THREE.Vector3,
    playerYaw: number,
    getSurfaceY: (x: number, z: number) => number,
    findStandableYAt: (wx: number, refY: number, wz: number) => number | null,
    isBlockedAt: (wx: number, wy: number, wz: number) => boolean,
    findGatherSpot: (
      taskId: string,
      helperX: number,
      helperZ: number,
      excludeBlockKey: string
    ) => HelperGatherSpot | null,
    combatTargetPos: THREE.Vector3 | null,
    chaosBossPos: THREE.Vector3 | null
  ): void {
    // 1. Animate Personal Survival Helper:
    // - Stands completely still when idle next to the player (never orbits or paces)
    // - Walks ONLY when walking with the player, engaging a hostile mob, or walking to an ore/tree/grass node in gather stance
    // - Uses solid-block collision, persistent obstacle steering & automatic hop-over recovery so it never gets stuck
    // - Uses proper opposite arm/leg swing phase for a natural Minecraft walk gait
    if (this.currentHelper && this.currentHelper.alive) {
      if (!this.helperPosInitialized) {
        const spawn = this.findSafeHelperSpotNear(
          playerPos.x,
          playerPos.y,
          playerPos.z,
          findStandableYAt,
          isBlockedAt,
          getSurfaceY
        );
        this.helperPos.set(spawn.x, spawn.y, spawn.z);
        this.helperYaw = playerYaw;
        this.helperCachedSteerYaw = playerYaw;
        this.helperRoot.rotation.y = this.helperYaw;
        this.helperPosInitialized = true;
        this.helperMoving = false;
        this.helperFighting = false;
        this.helperGatherTarget = null;
        this.helperStuckSeconds = 0;
      }

      const stance = this.currentHelper.stance;
      const taskId = this.currentHelper.taskId;
      if (this.helperGatherTaskId !== taskId || stance !== 'gather') {
        this.helperGatherTaskId = taskId;
        this.helperGatherTarget = null;
        this.helperGatherWorkTimer = 0;
        this.helperGatherTravelTimer = 0;
        this.helperGatherCooldown = 0.4;
      }

      if (this.helperGatherCooldown > 0) {
        this.helperGatherCooldown = Math.max(0, this.helperGatherCooldown - dt);
      }
      if (this.helperSteerCheckTimer > 0) {
        this.helperSteerCheckTimer = Math.max(0, this.helperSteerCheckTimer - dt);
      }

      const distToPlayer = Math.hypot(
        playerPos.x - this.helperPos.x,
        playerPos.z - this.helperPos.z
      );

      // Teleport safely beside the player only if separated by a huge distance (> 24 blocks) or stuck inside a newly placed block
      const currentStandY = this.isStandableAndClear(
        this.helperPos.x,
        this.helperPos.y,
        this.helperPos.z,
        findStandableYAt,
        isBlockedAt
      );
      if ((stance !== 'wait' && distToPlayer > 24) || currentStandY === null) {
        const rescueOriginX = stance === 'wait' && distToPlayer <= 24 ? this.helperPos.x : playerPos.x;
        const rescueOriginY = stance === 'wait' && distToPlayer <= 24 ? this.helperPos.y : playerPos.y;
        const rescueOriginZ = stance === 'wait' && distToPlayer <= 24 ? this.helperPos.z : playerPos.z;
        const safe = this.findSafeHelperSpotNear(
          rescueOriginX,
          rescueOriginY,
          rescueOriginZ,
          findStandableYAt,
          isBlockedAt,
          getSurfaceY
        );
        this.helperPos.set(safe.x, safe.y, safe.z);
        this.helperMoving = false;
        this.helperGatherTarget = null;
        this.helperStuckSeconds = 0;
      } else {
        this.helperPos.y = THREE.MathUtils.damp(this.helperPos.y, currentStandY, 14, dt);
      }

      let shouldWalk = false;
      let goalX = this.helperPos.x;
      let goalZ = this.helperPos.z;
      let moveSpeed = 4.4;
      let faceTargetX: number | null = null;
      let faceTargetZ: number | null = null;
      let isHarvestingNode = false;

      if (stance !== 'wait' && combatTargetPos) {
        // Priority 1: Fighting mode — walk up to melee range (1.85 blocks) of the hostile mob, then stand firm and fight
        this.helperFighting = true;
        this.helperGatherTarget = null;
        this.helperGatherWorkTimer = 0;
        const mobDist = Math.hypot(
          combatTargetPos.x - this.helperPos.x,
          combatTargetPos.z - this.helperPos.z
        );
        faceTargetX = combatTargetPos.x;
        faceTargetZ = combatTargetPos.z;
        if (mobDist > 1.85) {
          shouldWalk = true;
          goalX = combatTargetPos.x;
          goalZ = combatTargetPos.z;
          moveSpeed = 4.8;
        } else {
          this.helperMoving = false;
        }
      } else {
        if (this.helperFighting) {
          this.helperFighting = false;
          this.helperMoving = false;
        }

        // Priority 2: If player walks away (> 11.5 blocks in gather mode, or > 3.6 blocks in defend mode), walk back to player first
        const followStartDist = stance === 'gather' ? 11.5 : 3.6;
        const followStopDist = 2.35;
        if (stance !== 'wait') {
          if (!this.helperMoving && distToPlayer > followStartDist) {
            this.helperMoving = true;
            this.helperGatherTarget = null;
            this.helperGatherWorkTimer = 0;
          } else if (this.helperMoving && distToPlayer <= followStopDist) {
            this.helperMoving = false;
          }
        } else {
          this.helperMoving = false;
        }

        if (this.helperMoving) {
          shouldWalk = true;
          goalX = playerPos.x;
          goalZ = playerPos.z;
          moveSpeed = distToPlayer > 7.5 ? 5.6 : 4.4;
        } else if (stance === 'gather') {
          // Priority 3: In 'gather' stance near the player, walk directly to a nearby Ore, Tree, or Tall Grass node
          if (this.helperGatherTarget) {
            const targetPlayerDist = Math.hypot(
              this.helperGatherTarget.standX - playerPos.x,
              this.helperGatherTarget.standZ - playerPos.z
            );
            const validStand = this.isStandableAndClear(
              this.helperGatherTarget.standX,
              this.helperGatherTarget.standY,
              this.helperGatherTarget.standZ,
              findStandableYAt,
              isBlockedAt
            );
            if (targetPlayerDist > 13.5 || validStand === null) {
              this.helperGatherTarget = null;
              this.helperGatherWorkTimer = 0;
            }
          }

          if (!this.helperGatherTarget && this.helperGatherCooldown <= 0) {
            const spot = findGatherSpot(
              taskId,
              this.helperPos.x,
              this.helperPos.z,
              this.helperLastVisitedKey
            );
            if (spot) {
              this.helperGatherTarget = spot;
              this.helperGatherWorkTimer = 3.0;
              this.helperGatherTravelTimer = 5.5;
              this.helperStuckSeconds = 0;
            } else {
              this.helperGatherCooldown = 1.8;
            }
          }

          if (this.helperGatherTarget) {
            const gDist = Math.hypot(
              this.helperGatherTarget.standX - this.helperPos.x,
              this.helperGatherTarget.standZ - this.helperPos.z
            );
            if (gDist > 0.45) {
              this.helperGatherTravelTimer -= dt;
              if (this.helperGatherTravelTimer <= 0) {
                // Node took too long to reach; skip it and pick another nearby node
                this.helperLastVisitedKey = this.helperGatherTarget.blockKey;
                this.helperGatherTarget = null;
                this.helperGatherCooldown = 0.6;
              } else {
                shouldWalk = true;
                goalX = this.helperGatherTarget.standX;
                goalZ = this.helperGatherTarget.standZ;
                moveSpeed = 4.1;
              }
            } else {
              // Arrived at the Tree, Ore vein, or Grass patch: stand still, face the block, and swing tool
              faceTargetX = this.helperGatherTarget.lookX;
              faceTargetZ = this.helperGatherTarget.lookZ;
              isHarvestingNode = true;
              this.helperStuckSeconds = 0;
              this.helperGatherWorkTimer -= dt;
              if (this.helperGatherWorkTimer <= 0) {
                this.helperLastVisitedKey = this.helperGatherTarget.blockKey;
                this.helperGatherTarget = null;
                this.helperGatherCooldown = 1.4;
              }
            }
          }
        }
      }

      let actuallyMoved = false;
      if (shouldWalk) {
        const dx = goalX - this.helperPos.x;
        const dz = goalZ - this.helperPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.08) {
          const baseAngle = Math.atan2(dx, dz);
          const stepDist = Math.min(dist, dt * moveSpeed);
          const probeDist = Math.max(stepDist, 0.44);

          let chosenX: number | null = null;
          let chosenY: number | null = null;
          let chosenZ: number | null = null;
          let chosenYaw = baseAngle;

          // Keep current steering direction briefly while walking around an obstacle so the helper doesn't oscillate back and forth
          const angleDrift = Math.abs(
            Math.atan2(
              Math.sin(baseAngle - this.helperCachedSteerYaw),
              Math.cos(baseAngle - this.helperCachedSteerYaw)
            )
          );
          if (
            this.helperSteerCheckTimer > 0 &&
            this.helperStuckSeconds === 0 &&
            angleDrift < 1.35
          ) {
            const sinC = Math.sin(this.helperCachedSteerYaw);
            const cosC = Math.cos(this.helperCachedSteerYaw);
            const probeY = this.isStandableAndClear(
              this.helperPos.x + sinC * probeDist,
              this.helperPos.y,
              this.helperPos.z + cosC * probeDist,
              findStandableYAt,
              isBlockedAt
            );
            if (probeY !== null && Math.abs(probeY - this.helperPos.y) <= 2.1) {
              chosenX = this.helperPos.x + sinC * stepDist;
              chosenZ = this.helperPos.z + cosC * stepDist;
              chosenY = probeY;
              chosenYaw = this.helperCachedSteerYaw;
            }
          }

          if (chosenX === null || chosenY === null || chosenZ === null) {
            const steerAngles = [0, 0.55, -0.55, 1.1, -1.1, 1.65, -1.65, 2.25, -2.25];
            for (let i = 0; i < steerAngles.length; i++) {
              const ang = baseAngle + steerAngles[i];
              const sinA = Math.sin(ang);
              const cosA = Math.cos(ang);
              const probeX = this.helperPos.x + sinA * probeDist;
              const probeZ = this.helperPos.z + cosA * probeDist;
              const py = this.isStandableAndClear(
                probeX,
                this.helperPos.y,
                probeZ,
                findStandableYAt,
                isBlockedAt
              );
              if (py !== null && Math.abs(py - this.helperPos.y) <= 2.1) {
                chosenX = this.helperPos.x + sinA * stepDist;
                chosenZ = this.helperPos.z + cosA * stepDist;
                chosenY = py;
                chosenYaw = ang;
                this.helperCachedSteerYaw = ang;
                this.helperSteerCheckTimer = i === 0 ? 0.08 : 0.24;
                break;
              }
            }
          }

          // If boxed in by walls, trees, or ledges for 0.65s, step cleanly past the obstacle (or drop an unreachable gather target)
          if (chosenX === null || chosenY === null || chosenZ === null) {
            this.helperStuckSeconds += dt;
            this.helperSteerCheckTimer = 0;
            if (this.helperGatherTarget && this.helperStuckSeconds >= 0.45) {
              this.helperLastVisitedKey = this.helperGatherTarget.blockKey;
              this.helperGatherTarget = null;
              this.helperGatherCooldown = 0.6;
              this.helperStuckSeconds = 0;
            } else if (this.helperStuckSeconds >= 0.65) {
              const hopDist = Math.min(dist, 2.1);
              const hopX = this.helperPos.x + Math.sin(baseAngle) * hopDist;
              const hopZ = this.helperPos.z + Math.cos(baseAngle) * hopDist;
              const surfY = getSurfaceY(Math.floor(hopX), Math.floor(hopZ));
              const hopY =
                this.isStandableAndClear(
                  hopX,
                  this.helperPos.y,
                  hopZ,
                  findStandableYAt,
                  isBlockedAt
                ) ??
                this.isStandableAndClear(
                  hopX,
                  surfY + 1,
                  hopZ,
                  findStandableYAt,
                  isBlockedAt
                );
              if (hopY !== null) {
                chosenX = hopX;
                chosenY = hopY;
                chosenZ = hopZ;
                chosenYaw = baseAngle;
                this.helperCachedSteerYaw = baseAngle;
                this.helperStuckSeconds = 0;
              } else if (this.helperStuckSeconds >= 1.5) {
                // Rescue directly to a safe clear tile beside the player so the helper is never permanently stuck
                const safe = this.findSafeHelperSpotNear(
                  playerPos.x,
                  playerPos.y,
                  playerPos.z,
                  findStandableYAt,
                  isBlockedAt,
                  getSurfaceY
                );
                this.helperPos.set(safe.x, safe.y, safe.z);
                this.helperMoving = false;
                this.helperStuckSeconds = 0;
              }
            }
          } else {
            this.helperStuckSeconds = 0;
          }

          if (chosenX !== null && chosenY !== null && chosenZ !== null) {
            this.helperPos.x = chosenX;
            this.helperPos.z = chosenZ;
            this.helperPos.y = THREE.MathUtils.damp(this.helperPos.y, chosenY, 14, dt);
            const yawDiff = Math.atan2(
              Math.sin(chosenYaw - this.helperYaw),
              Math.cos(chosenYaw - this.helperYaw)
            );
            this.helperYaw += yawDiff * Math.min(1, dt * 12);
            this.helperWalkPhase += stepDist * 3.1;
            actuallyMoved = true;
          }
        }
      } else {
        this.helperStuckSeconds = 0;
      }

      if (!actuallyMoved && faceTargetX !== null && faceTargetZ !== null) {
        const fdx = faceTargetX - this.helperPos.x;
        const fdz = faceTargetZ - this.helperPos.z;
        if (Math.hypot(fdx, fdz) > 0.05) {
          const desiredYaw = Math.atan2(fdx, fdz);
          const yawDiff = Math.atan2(
            Math.sin(desiredYaw - this.helperYaw),
            Math.cos(desiredYaw - this.helperYaw)
          );
          this.helperYaw += yawDiff * Math.min(1, dt * 12);
        }
      }

      this.helperRoot.position.copy(this.helperPos);
      this.helperRoot.rotation.y = this.helperYaw;

      // Smoothly animate limbs with natural opposite arm/leg swing when walking, and settle cleanly to 0 when standing still
      const limbDamp = 1 - Math.exp(-14 * dt);
      const targetLegSwing = actuallyMoved ? Math.sin(this.helperWalkPhase) * 0.58 : 0;
      this.helperLeftLeg.rotation.x = THREE.MathUtils.lerp(
        this.helperLeftLeg.rotation.x,
        targetLegSwing,
        limbDamp
      );
      this.helperRightLeg.rotation.x = THREE.MathUtils.lerp(
        this.helperRightLeg.rotation.x,
        -targetLegSwing,
        limbDamp
      );

      // Opposite arm swing when walking; swing left-hand tool when harvesting at an ore/tree/grass node; swing right-hand sword when fighting
      const isAttacking =
        typeof this.currentHelper.attackAnimUntilMs === 'number' &&
        Date.now() < this.currentHelper.attackAnimUntilMs;
      const targetLeftArmX = isHarvestingNode
        ? -1.05 + Math.sin(elapsed * 14) * 0.5
        : actuallyMoved
          ? -targetLegSwing * 0.65
          : 0;
      const targetRightArmX = isAttacking
        ? -1.15 + Math.sin(elapsed * 22) * 0.55
        : actuallyMoved
          ? targetLegSwing * 0.65
          : 0;

      this.helperLeftArm.rotation.x = THREE.MathUtils.lerp(
        this.helperLeftArm.rotation.x,
        targetLeftArmX,
        isHarvestingNode ? 1 - Math.exp(-20 * dt) : limbDamp
      );
      this.helperRightArm.rotation.x = THREE.MathUtils.lerp(
        this.helperRightArm.rotation.x,
        targetRightArmX,
        isAttacking ? 1 - Math.exp(-24 * dt) : limbDamp
      );
    }

    // 2. Animate Chaos Island 4 Shield Crystals & Tether Beams to Chaos Guardian
    if (this.activeDimension === 'chaos_island') {
      const targetX = chaosBossPos ? chaosBossPos.x : 0;
      const targetY = chaosBossPos ? chaosBossPos.y + 3.2 : 8.5;
      const targetZ = chaosBossPos ? chaosBossPos.z : 0;

      for (const c of this.chaosCrystals) {
        if (!c.alive) continue;
        const bobY = c.y + Math.sin(elapsed * 2.4 + c.id * 1.4) * 0.28;
        c.mesh.position.y = bobY;
        c.mesh.rotation.y = elapsed * 2.1 + c.id;
        c.mesh.rotation.x = elapsed * 1.1;
        c.ring.position.y = bobY;
        c.ring.rotation.x = elapsed * 1.8;
        c.ring.rotation.y = -elapsed * 1.4;

        c.beam.visible = Boolean(chaosBossPos);
        if (chaosBossPos) {
          _vStart.set(c.x, bobY, c.z);
          _vEnd.set(targetX, targetY, targetZ);
          _vDir.subVectors(_vEnd, _vStart);
          const len = _vDir.length();
          c.beam.scale.set(1, len, 1);
          c.beam.position.copy(_vStart).addScaledVector(_vDir, 0.5);
          c.beam.quaternion.setFromUnitVectors(_up, _vDir.normalize());
        }
      }
    }
  }

  public dispose(): void {
    this.boxGeo.dispose();
    this.crystalGeo.dispose();
    this.ringGeo.dispose();
    this.beamGeo.dispose();
    this.waypointGeo.dispose();
    this.helperArmorMat.dispose();
    this.helperWeaponMat.dispose();
    this.helperToolMat.dispose();
    this.helperSkinMat.dispose();
    this.helperDarkMat.dispose();
    this.helperPlateTex.dispose();
    (this.helperPlateSprite.material as THREE.SpriteMaterial).dispose();
    this.chaosCrystalMat.dispose();
    this.chaosRingMat.dispose();
    this.chaosBeamMat.dispose();
    for (const m of this.waypointMeshes) {
      (m.material as THREE.Material).dispose();
    }
    this.waypointMeshes = [];
  }
}
