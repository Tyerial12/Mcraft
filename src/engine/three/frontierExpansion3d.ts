import * as THREE from 'three';
import type {
  ActiveShrineTrialState,
  AmmoItemId,
  BaseDefenseKind,
  BossId,
  DimensionId,
  MountKind,
  PetKind,
  PlacedBaseDefense,
  PlacedTrophyPedestal,
  RangedWeaponId,
  WanderingTraderVisitState,
  WildernessShrineLandmark,
  WorldMode,
} from '../../types/game';
import {
  AMMO_SPECS,
  BASE_DEFENSE_SPECS,
  BOSS_TROPHY_AURAS,
  MOUNT_SPECS,
  PET_SPECS,
  RANGED_WEAPON_SPECS,
  getPetLevelFromXp,
} from '../../data/frontierExpansionData';

export interface FrontierMobSnapshot {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  isBoss?: boolean;
  isDead?: boolean;
}

export type FrontierInteractTarget =
  | {
      kind: 'shrine';
      id: string;
      label: string;
      sublabel: string;
      x: number;
      y: number;
      z: number;
      distance: number;
      shrine: WildernessShrineLandmark;
      conquered: boolean;
    }
  | {
      kind: 'trader';
      id: string;
      label: string;
      sublabel: string;
      x: number;
      y: number;
      z: number;
      distance: number;
    }
  | {
      kind: 'pedestal';
      id: string;
      label: string;
      sublabel: string;
      x: number;
      y: number;
      z: number;
      distance: number;
      pedestal: PlacedTrophyPedestal;
    };

export interface FrontierTickContext {
  dt: number;
  elapsed: number;
  activeDimension: DimensionId;
  worldMode: WorldMode;
  isBloodMoon: boolean;
  isThirdPerson: boolean;
  playerPos: THREE.Vector3;
  playerYaw: number;
  playerSpeedHoriz: number;
  mobs: FrontierMobSnapshot[];
  getSurfaceY: (x: number, z: number) => number;
  isBlockedAt: (x: number, y: number, z: number) => boolean;
  onDefenseHitMob: (
    mobId: string,
    damage: number,
    defenseKind: BaseDefenseKind,
    knockback: number,
    sourceX: number,
    sourceZ: number
  ) => void;
  onPetHitMob: (mobId: string, damage: number, petKind: PetKind) => void;
  onProjectileHitMob: (
    mobId: string,
    damage: number,
    isWeakPoint: boolean,
    ammoId: AmmoItemId,
    splashRadius: number,
    hitX: number,
    hitY: number,
    hitZ: number
  ) => void;
}

interface DefenseVisualEntry {
  data: PlacedBaseDefense;
  root: THREE.Group;
  headPivot: THREE.Object3D | null;
  pulseRing: THREE.Mesh | null;
  cooldownSec: number;
  pulseAge: number;
}

interface ActiveProjectile {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  gravity: number;
  damage: number;
  weakPointCritMult: number;
  ammoId: AmmoItemId;
  splashRadius: number;
  colorHex: number;
  age: number;
  maxAge: number;
}

interface ActiveBeamEffect {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  expandRing?: boolean;
}

interface ShrineVisualEntry {
  shrine: WildernessShrineLandmark;
  root: THREE.Group;
  crystal: THREE.Object3D;
  ring: THREE.Object3D;
  beamMat: THREE.MeshBasicMaterial;
  crystalMat: THREE.MeshStandardMaterial;
  y: number;
  conquered: boolean;
}

interface PedestalVisualEntry {
  pedestal: PlacedTrophyPedestal;
  root: THREE.Group;
  relicPivot: THREE.Object3D | null;
}

function disposeHierarchy(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => m.dispose());
    } else if (mat) {
      mat.dispose();
    }
  });
}

function colorHexNum(hex: string): number {
  return parseInt(hex.replace('#', ''), 16) || 0xffffff;
}

export class FrontierExpansion3DManager {
  public readonly group = new THREE.Group();

  // Sub-groups for clean separation
  private defensesGroup = new THREE.Group();
  private projectilesGroup = new THREE.Group();
  private effectsGroup = new THREE.Group();
  private shrinesGroup = new THREE.Group();
  private pedestalsGroup = new THREE.Group();
  private traderGroup = new THREE.Group();
  private petContainer = new THREE.Group();
  private mountContainer = new THREE.Group();

  // Placed defenses
  private defenseEntries = new Map<string, DefenseVisualEntry>();
  private placedDefensesData: PlacedBaseDefense[] = [];

  // Projectiles & tracer beams
  private projectiles: ActiveProjectile[] = [];
  private beams: ActiveBeamEffect[] = [];

  // Shrines
  private shrineEntries = new Map<string, ShrineVisualEntry>();
  private shrineLandmarks: WildernessShrineLandmark[] = [];
  private conqueredShrineIds = new Set<string>();
  private activeTrialId: string | null = null;
  private shrinesDimension: DimensionId = 'overworld';

  // Pedestals
  private pedestalEntries = new Map<string, PedestalVisualEntry>();
  private placedTrophiesData: PlacedTrophyPedestal[] = [];

  // Wandering Trader
  private traderVisit: WanderingTraderVisitState | null = null;
  private traderRoot: THREE.Group | null = null;
  private traderLantern: THREE.Object3D | null = null;
  private traderLlamaHead: THREE.Object3D | null = null;

  // Active Pet
  private activePetKind: PetKind | null = null;
  private activePetLevel = 1;
  private petRoot: THREE.Group | null = null;
  private petPos = new THREE.Vector3(0, 10, 0);
  private petYaw = 0;
  private petInitialized = false;
  private petAttackCooldown = 0;
  private petWalkPhase = 0;
  private petLegs: THREE.Object3D[] = [];
  private petTail: THREE.Object3D | null = null;
  private petWings: THREE.Object3D[] = [];

  // Active Mount
  private activeMountKind: MountKind | null = null;
  private isMounted = false;
  private mountRoot: THREE.Group | null = null;
  private mountBodyGroup: THREE.Object3D | null = null;
  private mountLegs: THREE.Object3D[] = [];
  private mountWings: THREE.Object3D[] = [];
  private mountWalkPhase = 0;

  // Scratch vectors (zero GC in per-frame update)
  private readonly _v1 = new THREE.Vector3();
  private readonly _v2 = new THREE.Vector3();
  private readonly _v3 = new THREE.Vector3();
  private readonly _up = new THREE.Vector3(0, 1, 0);
  private readonly _quat = new THREE.Quaternion();

  constructor() {
    this.group.name = 'frontier_expansion_3d';
    this.group.add(
      this.defensesGroup,
      this.projectilesGroup,
      this.effectsGroup,
      this.shrinesGroup,
      this.pedestalsGroup,
      this.traderGroup,
      this.petContainer,
      this.mountContainer
    );
  }

  // --- 1. Placed Base Defenses ---
  public syncPlacedDefenses(defenses: PlacedBaseDefense[], activeDimension: DimensionId) {
    this.placedDefensesData = defenses;
    const validIds = new Set<string>();
    for (const def of defenses) {
      if (def.dimensionId !== activeDimension) continue;
      validIds.add(def.id);
      if (!this.defenseEntries.has(def.id)) {
        const built = this.buildDefenseMesh(def);
        built.root.position.set(def.x + 0.5, def.y, def.z + 0.5);
        this.defensesGroup.add(built.root);
        this.defenseEntries.set(def.id, {
          data: def,
          root: built.root,
          headPivot: built.headPivot,
          pulseRing: built.pulseRing,
          cooldownSec: 0.35,
          pulseAge: 99,
        });
      }
    }
    for (const [id, entry] of this.defenseEntries.entries()) {
      if (!validIds.has(id)) {
        this.defensesGroup.remove(entry.root);
        disposeHierarchy(entry.root);
        this.defenseEntries.delete(id);
      }
    }
  }

  private buildDefenseMesh(def: PlacedBaseDefense): {
    root: THREE.Group;
    headPivot: THREE.Object3D | null;
    pulseRing: THREE.Mesh | null;
  } {
    const root = new THREE.Group();
    const spec = BASE_DEFENSE_SPECS[def.kind];
    const accentNum = colorHexNum(spec.projectileColor);

    const darkIronMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.45,
      metalness: 0.72,
    });
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.85,
      metalness: 0.08,
    });
    const accentGlowMat = new THREE.MeshStandardMaterial({
      color: accentNum,
      emissive: accentNum,
      emissiveIntensity: 1.25,
      roughness: 0.25,
      metalness: 0.4,
    });

    if (def.kind === 'iron_spike_trap') {
      // Grounded steel plate + 5 crimson-tipped spikes + corner bolts
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.92), darkIronMat);
      plate.position.y = 0.04;
      plate.receiveShadow = true;
      root.add(plate);

      const spikeMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.32,
        metalness: 0.85,
      });
      const tipMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0x7f1d1d,
        emissiveIntensity: 0.45,
        roughness: 0.35,
        metalness: 0.5,
      });
      const offsets: [number, number][] = [
        [0, 0],
        [-0.27, -0.27],
        [0.27, -0.27],
        [-0.27, 0.27],
        [0.27, 0.27],
      ];
      for (const [ox, oz] of offsets) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.42, 6), spikeMat);
        cone.position.set(ox, 0.27, oz);
        root.add(cone);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.14, 6), tipMat);
        tip.position.set(ox, 0.46, oz);
        root.add(tip);
      }
      return { root, headPivot: null, pulseRing: null };
    }

    if (def.kind === 'ballista_turret') {
      const woodMat = new THREE.MeshStandardMaterial({
        color: 0x78350f,
        roughness: 0.78,
        metalness: 0.08,
      });
      // Pedestal + 3 tripod legs
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.22, 8), stoneMat);
      plinth.position.y = 0.11;
      root.add(plinth);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.65, 8), darkIronMat);
      post.position.y = 0.54;
      root.add(post);

      // Swiveling cross-bow carriage
      const headPivot = new THREE.Group();
      headPivot.position.y = 0.92;
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.95), woodMat);
      headPivot.add(stock);
      const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.09, 0.12), darkIronMat);
      leftArm.position.set(-0.34, 0.02, 0.34);
      leftArm.rotation.y = 0.28;
      headPivot.add(leftArm);
      const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.09, 0.12), darkIronMat);
      rightArm.position.set(0.34, 0.02, 0.34);
      rightArm.rotation.y = -0.28;
      headPivot.add(rightArm);
      const boltTip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.28, 6), accentGlowMat);
      boltTip.rotation.x = Math.PI / 2;
      boltTip.position.set(0, 0.08, 0.56);
      headPivot.add(boltTip);

      root.add(headPivot);
      return { root, headPivot, pulseRing: null };
    }

    if (def.kind === 'arcane_prism_turret') {
      const obsidianMat = new THREE.MeshStandardMaterial({
        color: 0x1e1b4b,
        roughness: 0.38,
        metalness: 0.45,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        roughness: 0.28,
        metalness: 0.85,
      });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.26, 6), obsidianMat);
      base.position.y = 0.13;
      root.add(base);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.72, 6), obsidianMat);
      col.position.y = 0.62;
      root.add(col);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 8, 20), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.96;
      root.add(ring);

      const headPivot = new THREE.Group();
      headPivot.position.y = 1.35;
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), accentGlowMat);
      crystal.scale.set(0.85, 1.35, 0.85);
      headPivot.add(crystal);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 6, 20), accentGlowMat);
      halo.rotation.x = 0.8;
      headPivot.add(halo);
      root.add(headPivot);
      return { root, headPivot, pulseRing: null };
    }

    if (def.kind === 'shield_pylon') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.56, 0.26, 8), darkIronMat);
      base.position.y = 0.13;
      root.add(base);
      const coreCol = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.05, 8), darkIronMat);
      coreCol.position.y = 0.78;
      root.add(coreCol);
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.82, 0.28), stoneMat);
        fin.position.set(Math.cos(ang) * 0.26, 0.68, Math.sin(ang) * 0.26);
        fin.rotation.y = -ang;
        root.add(fin);
      }
      const headPivot = new THREE.Group();
      headPivot.position.y = 1.5;
      const emitter = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), accentGlowMat);
      headPivot.add(emitter);
      root.add(headPivot);

      const pulseGeo = new THREE.TorusGeometry(0.75, 0.06, 8, 28);
      pulseGeo.rotateX(Math.PI / 2);
      const pulseMat = new THREE.MeshBasicMaterial({
        color: accentNum,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const pulseRing = new THREE.Mesh(pulseGeo, pulseMat);
      pulseRing.position.y = 0.55;
      root.add(pulseRing);
      return { root, headPivot, pulseRing };
    }

    // draconic_laser_turret
    const dracoDark = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.32,
      metalness: 0.78,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, 0.28, 8), dracoDark);
    base.position.y = 0.14;
    root.add(base);
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.76, 8), dracoDark);
    pedestal.position.y = 0.66;
    root.add(pedestal);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 20), accentGlowMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0.88;
    root.add(trim);

    const headPivot = new THREE.Group();
    headPivot.position.y = 1.25;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.62), dracoDark);
    headPivot.add(housing);
    const barrelL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.72, 8), darkIronMat);
    barrelL.rotation.x = Math.PI / 2;
    barrelL.position.set(-0.13, 0.02, 0.48);
    headPivot.add(barrelL);
    const barrelR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.72, 8), darkIronMat);
    barrelR.rotation.x = Math.PI / 2;
    barrelR.position.set(0.13, 0.02, 0.48);
    headPivot.add(barrelR);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), accentGlowMat);
    lens.position.set(0, 0.02, 0.34);
    headPivot.add(lens);
    root.add(headPivot);
    return { root, headPivot, pulseRing: null };
  }

  private spawnBeamTracer(
    fromX: number,
    fromY: number,
    fromZ: number,
    toX: number,
    toY: number,
    toZ: number,
    colorHex: number,
    radius = 0.055,
    maxAge = 0.22
  ) {
    if (this.beams.length >= 22) {
      const oldest = this.beams.shift();
      if (oldest) {
        this.effectsGroup.remove(oldest.mesh);
        oldest.mesh.geometry.dispose();
        oldest.mat.dispose();
      }
    }
    this._v1.set(fromX, fromY, fromZ);
    this._v2.set(toX, toY, toZ);
    this._v3.subVectors(this._v2, this._v1);
    const len = Math.max(0.1, this._v3.length());
    const geo = new THREE.CylinderGeometry(radius, radius, len, 6, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(this._v1).addScaledVector(this._v3, 0.5);
    this._v3.normalize();
    this._quat.setFromUnitVectors(this._up, this._v3);
    mesh.quaternion.copy(this._quat);
    this.effectsGroup.add(mesh);
    this.beams.push({ mesh, mat, age: 0, maxAge });
  }

  private spawnImpactRing(x: number, y: number, z: number, colorHex: number, maxAge = 0.28) {
    const geo = new THREE.TorusGeometry(0.28, 0.045, 6, 16);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    this.effectsGroup.add(mesh);
    this.beams.push({ mesh, mat, age: 0, maxAge, expandRing: true });
  }

  // --- 2. 3D Ranged Projectiles ---
  public firePlayerProjectile(params: {
    origin: THREE.Vector3;
    direction: THREE.Vector3;
    weaponId: RangedWeaponId;
    ammoId: AmmoItemId;
    damageMultiplier: number;
    mobs: FrontierMobSnapshot[];
  }) {
    const weapon = RANGED_WEAPON_SPECS[params.weaponId];
    const ammo = AMMO_SPECS[params.ammoId];
    const speed = weapon.projectileSpeed + ammo.speedBonus;
    const damage = Math.max(
      4,
      Math.round(weapon.baseDamage * ammo.damageMultiplier * params.damageMultiplier)
    );
    const colorNum = colorHexNum(ammo.id === 'arrow' ? weapon.trailColor : ammo.color);

    // Gentle mobile-friendly soft aim-assist within ~9 degree cone up to 34m
    const dir = this._v1.copy(params.direction).normalize();
    let bestScore = 0.986; // cos(~9.5 deg)
    let aimTarget: FrontierMobSnapshot | null = null;
    for (const mob of params.mobs) {
      if (mob.isDead || mob.hp <= 0) continue;
      this._v2.set(
        mob.x - params.origin.x,
        mob.y + (mob.isBoss ? 1.85 : 1.15) - params.origin.y,
        mob.z - params.origin.z
      );
      const dist = this._v2.length();
      if (dist < 1.5 || dist > 36) continue;
      this._v2.divideScalar(dist);
      const dot = dir.dot(this._v2);
      if (dot > bestScore) {
        bestScore = dot;
        aimTarget = mob;
      }
    }
    if (aimTarget) {
      // Blend 65% toward target center/upper-chest for crisp mobile targeting without snapping awkwardly
      this._v2
        .set(
          aimTarget.x - params.origin.x,
          aimTarget.y + (aimTarget.isBoss ? 1.95 : 1.18) - params.origin.y,
          aimTarget.z - params.origin.z
        )
        .normalize();
      dir.lerp(this._v2, 0.65).normalize();
    }

    // Build 3D composite arrow / plasma slug
    const projGroup = new THREE.Group();
    const isPlasma = params.weaponId === 'flux_railgun' || params.ammoId === 'flux_cell';
    const shaftMat = new THREE.MeshStandardMaterial({
      color: isPlasma ? colorNum : 0x92400e,
      emissive: isPlasma ? colorNum : 0x000000,
      emissiveIntensity: isPlasma ? 1.3 : 0,
      roughness: 0.4,
      metalness: isPlasma ? 0.5 : 0.15,
    });
    const tipMat = new THREE.MeshStandardMaterial({
      color: colorNum,
      emissive: colorNum,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.7,
    });

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(isPlasma ? 0.045 : 0.024, isPlasma ? 0.045 : 0.024, isPlasma ? 0.75 : 0.68, 6),
      shaftMat
    );
    shaft.rotation.x = Math.PI / 2;
    projGroup.add(shaft);

    const head = new THREE.Mesh(new THREE.ConeGeometry(isPlasma ? 0.075 : 0.052, 0.22, 6), tipMat);
    head.rotation.x = Math.PI / 2;
    head.position.z = 0.42;
    projGroup.add(head);

    const trailMat = new THREE.MeshBasicMaterial({
      color: colorNum,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const trail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.65, 6), trailMat);
    trail.rotation.x = -Math.PI / 2;
    trail.position.z = -0.58;
    projGroup.add(trail);

    const startPos = params.origin.clone().addScaledVector(dir, 0.55);
    projGroup.position.copy(startPos);
    const vel = dir.clone().multiplyScalar(speed);
    this._v3.copy(startPos).add(vel);
    projGroup.lookAt(this._v3);

    this.projectilesGroup.add(projGroup);
    if (this.projectiles.length >= 24) {
      const oldest = this.projectiles.shift();
      if (oldest) {
        this.projectilesGroup.remove(oldest.mesh);
        disposeHierarchy(oldest.mesh);
      }
    }

    this.projectiles.push({
      mesh: projGroup,
      pos: startPos,
      vel,
      gravity: weapon.gravity,
      damage,
      weakPointCritMult: weapon.weakPointCritMult,
      ammoId: params.ammoId,
      splashRadius: weapon.splashRadius,
      colorHex: colorNum,
      age: 0,
      maxAge: 2.6,
    });

    // Railgun instant muzzle flash tracer
    if (params.weaponId === 'flux_railgun') {
      this.spawnBeamTracer(
        startPos.x,
        startPos.y,
        startPos.z,
        startPos.x + dir.x * 4.5,
        startPos.y + dir.y * 4.5,
        startPos.z + dir.z * 4.5,
        colorNum,
        0.045,
        0.14
      );
    }
  }

  // --- 3. Companions & Rideable Mounts ---
  public syncCompanionAndMount(
    petKind: PetKind | null,
    petXp: number,
    mountKind: MountKind | null,
    isMounted: boolean
  ) {
    this.activePetLevel = getPetLevelFromXp(petXp);
    if (this.activePetKind !== petKind) {
      this.activePetKind = petKind;
      if (this.petRoot) {
        this.petContainer.remove(this.petRoot);
        disposeHierarchy(this.petRoot);
        this.petRoot = null;
        this.petLegs = [];
        this.petTail = null;
        this.petWings = [];
      }
      if (petKind) {
        this.petRoot = this.buildPetRig(petKind);
        this.petContainer.add(this.petRoot);
        this.petInitialized = false;
      }
    }

    this.isMounted = isMounted && Boolean(mountKind);
    if (this.activeMountKind !== mountKind) {
      this.activeMountKind = mountKind;
      if (this.mountRoot) {
        this.mountContainer.remove(this.mountRoot);
        disposeHierarchy(this.mountRoot);
        this.mountRoot = null;
        this.mountBodyGroup = null;
        this.mountLegs = [];
        this.mountWings = [];
      }
      if (mountKind) {
        this.mountRoot = this.buildMountRig(mountKind);
        this.mountContainer.add(this.mountRoot);
      }
    }
    if (this.mountRoot) {
      this.mountRoot.visible = this.isMounted;
    }
  }

  private buildPetRig(kind: PetKind): THREE.Group {
    const spec = PET_SPECS[kind];
    const root = new THREE.Group();
    const primaryMat = new THREE.MeshStandardMaterial({
      color: colorHexNum(spec.primaryColor),
      roughness: kind === 'copper_hound' ? 0.32 : 0.72,
      metalness: kind === 'copper_hound' ? 0.78 : 0.12,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: colorHexNum(spec.accentColor),
      emissive: colorHexNum(spec.accentColor),
      emissiveIntensity: kind === 'arcane_fox' || kind === 'draconic_wyrmling' ? 0.9 : 0.35,
      roughness: 0.35,
      metalness: 0.35,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });

    if (kind === 'draconic_wyrmling') {
      // Hovering winged baby drake (grounded hover offset handled in tick)
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.78), primaryMat);
      torso.position.y = 0.95;
      root.add(torso);

      const belly = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.66), accentMat);
      belly.position.set(0, 0.79, 0);
      root.add(belly);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.38), primaryMat);
      head.position.set(0, 1.12, 0.52);
      root.add(head);

      const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 5), accentMat);
      hornL.position.set(-0.11, 1.32, 0.44);
      hornL.rotation.x = -0.35;
      root.add(hornL);
      const hornR = hornL.clone();
      hornR.position.x = 0.11;
      root.add(hornR);

      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.05), accentMat);
      eyeL.position.set(-0.14, 1.15, 0.68);
      root.add(eyeL);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.14;
      root.add(eyeR);

      const wingL = new THREE.Group();
      wingL.position.set(-0.2, 1.05, 0.05);
      const wingLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 0.42), accentMat);
      wingLMesh.position.x = -0.36;
      wingL.add(wingLMesh);
      root.add(wingL);

      const wingR = new THREE.Group();
      wingR.position.set(0.2, 1.05, 0.05);
      const wingRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 0.42), accentMat);
      wingRMesh.position.x = 0.36;
      wingR.add(wingRMesh);
      root.add(wingR);
      this.petWings = [wingL, wingR];

      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.58, 6), primaryMat);
      tail.rotation.x = -Math.PI / 2 + 0.2;
      tail.position.set(0, 0.92, -0.62);
      root.add(tail);
      this.petTail = tail;
      return root;
    }

    // Quadruped companion (Wolf, Copper Hound, Arcane Fox)
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.84), primaryMat);
    body.position.y = 0.56;
    body.castShadow = true;
    root.add(body);

    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.12, 0.16), accentMat);
    collar.position.set(0, 0.62, 0.34);
    root.add(collar);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.36), primaryMat);
    head.position.set(0, 0.72, 0.56);
    root.add(head);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.22), darkMat);
    snout.position.set(0, 0.65, 0.8);
    root.add(snout);

    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 4), accentMat);
    earL.position.set(-0.12, 0.96, 0.54);
    root.add(earL);
    const earR = earL.clone();
    earR.position.x = 0.12;
    root.add(earR);

    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), accentMat);
    eyeL.position.set(-0.11, 0.76, 0.74);
    root.add(eyeL);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.11;
    root.add(eyeR);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.46), accentMat);
    tail.position.set(0, 0.68, -0.58);
    tail.rotation.x = 0.35;
    root.add(tail);
    this.petTail = tail;

    const legGeo = new THREE.BoxGeometry(0.13, 0.4, 0.13);
    const legOffsets: [number, number][] = [
      [-0.15, 0.28],
      [0.15, 0.28],
      [-0.15, -0.28],
      [0.15, -0.28],
    ];
    this.petLegs = [];
    for (const [lx, lz] of legOffsets) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 0.4, lz);
      const legMesh = new THREE.Mesh(legGeo, primaryMat);
      legMesh.position.y = -0.2;
      pivot.add(legMesh);
      root.add(pivot);
      this.petLegs.push(pivot);
    }

    return root;
  }

  private buildMountRig(kind: MountKind): THREE.Group {
    const spec = MOUNT_SPECS[kind];
    const root = new THREE.Group();
    const primaryMat = new THREE.MeshStandardMaterial({
      color: colorHexNum(spec.primaryColor),
      roughness: kind === 'armored_charger' ? 0.35 : 0.7,
      metalness: kind === 'armored_charger' ? 0.72 : 0.15,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: colorHexNum(spec.accentColor),
      emissive: colorHexNum(spec.accentColor),
      emissiveIntensity: kind === 'shadow_strider' || kind === 'aether_glider' ? 0.75 : 0.18,
      roughness: 0.35,
      metalness: 0.45,
    });
    const saddleMat = new THREE.MeshStandardMaterial({
      color: 0x5c2d0e,
      roughness: 0.78,
      metalness: 0.12,
    });

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);
    this.mountBodyGroup = bodyGroup;

    // Steed / Drake torso (grounded so legs touch y=0)
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.64, 1.52), primaryMat);
    torso.position.set(0, 1.02, 0.05);
    torso.castShadow = true;
    bodyGroup.add(torso);

    // Saddle & straps
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.62), saddleMat);
    saddle.position.set(0, 1.36, 0.0);
    bodyGroup.add(saddle);

    // Neck & head forward (visible gently ahead in 1st person too!)
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.66, 0.42), primaryMat);
    neck.position.set(0, 1.44, 0.74);
    neck.rotation.x = 0.35;
    root.add(neck);

    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 0.18), accentMat);
    mane.position.set(0, 1.48, 0.56);
    mane.rotation.x = 0.35;
    root.add(mane);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.58), primaryMat);
    head.position.set(0, 1.72, 1.02);
    head.rotation.x = 0.25;
    root.add(head);

    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.08), accentMat);
    earL.position.set(-0.12, 1.96, 0.88);
    root.add(earL);
    const earR = earL.clone();
    earR.position.x = 0.12;
    root.add(earR);

    // 4 articulated legs
    const legGeo = new THREE.BoxGeometry(0.19, 0.76, 0.19);
    const legOffsets: [number, number][] = [
      [-0.25, 0.56],
      [0.25, 0.56],
      [-0.25, -0.52],
      [0.25, -0.52],
    ];
    this.mountLegs = [];
    for (const [lx, lz] of legOffsets) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 0.76, lz);
      const legMesh = new THREE.Mesh(legGeo, primaryMat);
      legMesh.position.y = -0.38;
      pivot.add(legMesh);
      bodyGroup.add(pivot);
      this.mountLegs.push(pivot);
    }

    // Glider wings for Aether Drake Glider
    this.mountWings = [];
    if (kind === 'aether_glider') {
      const wingL = new THREE.Group();
      wingL.position.set(-0.38, 1.24, 0.1);
      const meshL = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 0.74), accentMat);
      meshL.position.x = -0.72;
      wingL.add(meshL);
      bodyGroup.add(wingL);

      const wingR = new THREE.Group();
      wingR.position.set(0.38, 1.24, 0.1);
      const meshR = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 0.74), accentMat);
      meshR.position.x = 0.72;
      wingR.add(meshR);
      bodyGroup.add(wingR);
      this.mountWings = [wingL, wingR];
    }

    return root;
  }

  // --- 4. Wilderness Challenge Shrines ---
  public syncShrines(
    landmarks: WildernessShrineLandmark[],
    conqueredIds: string[],
    activeTrial: ActiveShrineTrialState | null,
    activeDimension: DimensionId,
    getSurfaceY: (x: number, z: number) => number
  ) {
    this.shrineLandmarks = landmarks;
    this.conqueredShrineIds = new Set(conqueredIds);
    this.activeTrialId = activeTrial?.shrineId ?? null;
    this.shrinesDimension = activeDimension;

    const validIds = new Set<string>();
    for (const s of landmarks) {
      if (s.dimensionId !== activeDimension) continue;
      validIds.add(s.id);
      const isConquered = this.conqueredShrineIds.has(s.id);
      const existing = this.shrineEntries.get(s.id);
      if (existing) {
        existing.conquered = isConquered;
        existing.crystalMat.emissiveIntensity = isConquered ? 0.35 : 1.45;
        existing.beamMat.opacity = isConquered ? 0.06 : this.activeTrialId === s.id ? 0.32 : 0.16;
      } else {
        const y = getSurfaceY(s.x, s.z) + 1;
        const built = this.buildShrineMesh(s, isConquered);
        built.root.position.set(s.x + 0.5, y, s.z + 0.5);
        this.shrinesGroup.add(built.root);
        this.shrineEntries.set(s.id, {
          shrine: s,
          root: built.root,
          crystal: built.crystal,
          ring: built.ring,
          beamMat: built.beamMat,
          crystalMat: built.crystalMat,
          y,
          conquered: isConquered,
        });
      }
    }
    for (const [id, entry] of this.shrineEntries.entries()) {
      if (!validIds.has(id)) {
        this.shrinesGroup.remove(entry.root);
        disposeHierarchy(entry.root);
        this.shrineEntries.delete(id);
      }
    }
  }

  private buildShrineMesh(
    shrine: WildernessShrineLandmark,
    conquered: boolean
  ): {
    root: THREE.Group;
    crystal: THREE.Object3D;
    ring: THREE.Object3D;
    beamMat: THREE.MeshBasicMaterial;
    crystalMat: THREE.MeshStandardMaterial;
  } {
    const root = new THREE.Group();
    const accentNum = colorHexNum(shrine.accentHex);

    const ruinStoneMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.88,
      metalness: 0.12,
    });
    const darkStoneMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.78,
      metalness: 0.22,
    });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: accentNum,
      emissive: accentNum,
      emissiveIntensity: conquered ? 0.35 : 1.45,
      roughness: 0.18,
      metalness: 0.55,
    });

    // Stepped stone dais (grounded at y=0)
    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 0.32, 8), ruinStoneMat);
    step1.position.y = 0.16;
    step1.receiveShadow = true;
    root.add(step1);

    const step2 = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.7, 0.28, 8), darkStoneMat);
    step2.position.y = 0.46;
    root.add(step2);

    // Twin monolith pillars + rune arch lintel
    const pillarGeo = new THREE.BoxGeometry(0.56, 3.6, 0.56);
    const leftPillar = new THREE.Mesh(pillarGeo, ruinStoneMat);
    leftPillar.position.set(-1.35, 2.1, 0);
    leftPillar.castShadow = true;
    root.add(leftPillar);

    const rightPillar = new THREE.Mesh(pillarGeo, ruinStoneMat);
    rightPillar.position.set(1.35, 2.1, 0);
    rightPillar.castShadow = true;
    root.add(rightPillar);

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.52, 0.72), darkStoneMat);
    lintel.position.set(0, 4.05, 0);
    root.add(lintel);

    const runeTrim = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.78), crystalMat);
    runeTrim.position.set(0, 4.05, 0);
    root.add(runeTrim);

    // Floating center seal crystal & orbiting rune ring
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), crystalMat);
    crystal.scale.set(0.8, 1.45, 0.8);
    crystal.position.set(0, 2.25, 0);
    root.add(crystal);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.055, 8, 28),
      new THREE.MeshBasicMaterial({
        color: accentNum,
        transparent: true,
        opacity: 0.72,
      })
    );
    ring.position.set(0, 2.25, 0);
    root.add(ring);

    // Tall translucent sky beacon for Overworld exploration visibility
    const beamMat = new THREE.MeshBasicMaterial({
      color: accentNum,
      transparent: true,
      opacity: conquered ? 0.06 : 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const skyBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.52, 54, 10, 1, true), beamMat);
    skyBeam.position.y = 29;
    root.add(skyBeam);

    return { root, crystal, ring, beamMat, crystalMat };
  }

  // --- 5. Wandering Trader & Boss Trophy Pedestals ---
  public syncWanderingTrader(visit: WanderingTraderVisitState | null, activeDimension: DimensionId) {
    this.traderVisit = visit;
    if (!visit || visit.dimensionId !== activeDimension) {
      if (this.traderRoot) {
        this.traderGroup.remove(this.traderRoot);
        disposeHierarchy(this.traderRoot);
        this.traderRoot = null;
        this.traderLantern = null;
        this.traderLlamaHead = null;
      }
      return;
    }

    if (!this.traderRoot) {
      this.traderRoot = this.buildWanderingTraderMesh();
      this.traderGroup.add(this.traderRoot);
    }
    this.traderRoot.position.set(visit.x + 0.5, visit.y, visit.z + 0.5);
  }

  private buildWanderingTraderMesh(): THREE.Group {
    const root = new THREE.Group();

    const cloakMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.72 });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.35,
      metalness: 0.75,
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2b89b, roughness: 0.68 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });

    // Trader figure (grounded at y=0)
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.35, 8), cloakMat);
    robe.position.y = 0.68;
    robe.castShadow = true;
    root.add(robe);

    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.18, 8), trimMat);
    sash.position.y = 0.92;
    root.add(sash);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.42), skinMat);
    head.position.y = 1.58;
    root.add(head);

    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.52, 0.08, 10), cloakMat);
    hatBrim.position.y = 1.82;
    root.add(hatBrim);

    const hatCrown = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.42, 8), cloakMat);
    hatCrown.position.y = 2.06;
    root.add(hatCrown);

    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.6, 0.28), packMat);
    backpack.position.set(0, 1.05, -0.32);
    root.add(backpack);

    // Lantern staff
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.0, 6), packMat);
    staff.position.set(0.48, 1.0, 0.2);
    root.add(staff);

    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), lanternMat);
    lantern.position.set(0.48, 2.06, 0.2);
    root.add(lantern);
    this.traderLantern = lantern;

    // Companion pack-llama standing beside trader
    const llamaMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.82 });
    const llamaGroup = new THREE.Group();
    llamaGroup.position.set(-1.35, 0, 0.25);
    llamaGroup.rotation.y = 0.45;
    const lBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.58, 1.08), llamaMat);
    lBody.position.y = 0.92;
    llamaGroup.add(lBody);
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.64), cloakMat);
    carpet.position.y = 1.2;
    llamaGroup.add(carpet);
    const lNeck = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.64, 0.28), llamaMat);
    lNeck.position.set(0, 1.44, 0.44);
    llamaGroup.add(lNeck);
    const lHead = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.4), llamaMat);
    lHead.position.set(0, 1.76, 0.56);
    llamaGroup.add(lHead);
    this.traderLlamaHead = lHead;
    for (const [lx, lz] of [
      [-0.18, 0.38],
      [0.18, 0.38],
      [-0.18, -0.38],
      [0.18, -0.38],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.66, 0.15), llamaMat);
      leg.position.set(lx, 0.33, lz);
      llamaGroup.add(leg);
    }
    root.add(llamaGroup);

    // Subtle warm sky marker so players spot the caravan easily
    const markerMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.35, 36, 8, 1, true), markerMat);
    beacon.position.y = 19;
    root.add(beacon);

    return root;
  }

  public syncPlacedTrophies(trophies: PlacedTrophyPedestal[], activeDimension: DimensionId) {
    this.placedTrophiesData = trophies;
    const validIds = new Set<string>();
    for (const t of trophies) {
      if (t.dimensionId !== activeDimension) continue;
      validIds.add(t.id);
      const existing = this.pedestalEntries.get(t.id);
      if (existing && existing.pedestal.bossId === t.bossId) {
        continue;
      }
      if (existing) {
        this.pedestalsGroup.remove(existing.root);
        disposeHierarchy(existing.root);
        this.pedestalEntries.delete(t.id);
      }
      const built = this.buildTrophyPedestalMesh(t);
      built.root.position.set(t.x + 0.5, t.y, t.z + 0.5);
      this.pedestalsGroup.add(built.root);
      this.pedestalEntries.set(t.id, {
        pedestal: t,
        root: built.root,
        relicPivot: built.relicPivot,
      });
    }
    for (const [id, entry] of this.pedestalEntries.entries()) {
      if (!validIds.has(id)) {
        this.pedestalsGroup.remove(entry.root);
        disposeHierarchy(entry.root);
        this.pedestalEntries.delete(id);
      }
    }
  }

  private buildTrophyPedestalMesh(pedestal: PlacedTrophyPedestal): {
    root: THREE.Group;
    relicPivot: THREE.Object3D | null;
  } {
    const root = new THREE.Group();
    const slateMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.55,
      metalness: 0.35,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.28,
      metalness: 0.85,
    });

    // Stepped stone-and-gold pedestal (grounded at y=0)
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.18, 0.84), slateMat);
    base.position.y = 0.09;
    root.add(base);

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.68, 0.5), slateMat);
    pillar.position.y = 0.52;
    root.add(pillar);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.76), goldMat);
    cap.position.y = 0.92;
    root.add(cap);

    const relicPivot = new THREE.Group();
    relicPivot.position.y = 1.44;
    if (pedestal.bossId && BOSS_TROPHY_AURAS[pedestal.bossId]) {
      const aura = BOSS_TROPHY_AURAS[pedestal.bossId];
      const accentNum = colorHexNum(aura.accentHex);
      const relicMat = new THREE.MeshStandardMaterial({
        color: accentNum,
        emissive: accentNum,
        emissiveIntensity: 1.25,
        roughness: 0.2,
        metalness: 0.65,
      });
      const coreGeo =
        pedestal.bossId === 'ender_dragon' || pedestal.bossId === 'chaos_guardian'
          ? new THREE.IcosahedronGeometry(0.28, 0)
          : pedestal.bossId === 'wither'
            ? new THREE.OctahedronGeometry(0.28, 0)
            : new THREE.DodecahedronGeometry(0.26, 0);
      const relic = new THREE.Mesh(coreGeo, relicMat);
      relicPivot.add(relic);

      const auraRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.42, 0.03, 8, 22),
        new THREE.MeshBasicMaterial({
          color: accentNum,
          transparent: true,
          opacity: 0.8,
        })
      );
      auraRing.rotation.x = Math.PI / 2.4;
      relicPivot.add(auraRing);
    } else {
      // Empty pedestal subtle ring indicator
      const emptyRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.26, 0.025, 6, 18),
        new THREE.MeshBasicMaterial({
          color: 0x94a3b8,
          transparent: true,
          opacity: 0.55,
        })
      );
      emptyRing.rotation.x = Math.PI / 2;
      emptyRing.position.y = -0.35;
      relicPivot.add(emptyRing);
    }
    root.add(relicPivot);
    return { root, relicPivot };
  }

  // --- Proximity Interactable Lookup ---
  public getNearbyInteractable(
    playerPos: THREE.Vector3,
    activeDimension: DimensionId
  ): FrontierInteractTarget | null {
    let best: FrontierInteractTarget | null = null;
    let bestDist = Infinity;

    // 1. Wandering Trader (<= 6.5m)
    if (this.traderVisit && this.traderVisit.dimensionId === activeDimension) {
      const d = Math.hypot(
        this.traderVisit.x + 0.5 - playerPos.x,
        this.traderVisit.z + 0.5 - playerPos.z
      );
      if (d <= 6.5 && d < bestDist) {
        bestDist = d;
        const minsLeft = Math.max(
          1,
          Math.ceil((this.traderVisit.departsAtMs - Date.now()) / 60_000)
        );
        best = {
          kind: 'trader',
          id: this.traderVisit.id,
          label: 'Wandering Trader',
          sublabel: `Trade Rare Stock · ${minsLeft}m left`,
          x: this.traderVisit.x,
          y: this.traderVisit.y,
          z: this.traderVisit.z,
          distance: d,
        };
      }
    }

    // 2. Placed Trophy Pedestals (<= 5.0m)
    for (const p of this.placedTrophiesData) {
      if (p.dimensionId !== activeDimension) continue;
      const d = Math.hypot(p.x + 0.5 - playerPos.x, p.z + 0.5 - playerPos.z);
      if (d <= 5.0 && d < bestDist) {
        bestDist = d;
        const aura = p.bossId ? BOSS_TROPHY_AURAS[p.bossId] : null;
        best = {
          kind: 'pedestal',
          id: p.id,
          label: aura ? `${aura.bossName} Pedestal` : 'Empty Trophy Pedestal',
          sublabel: aura ? aura.bonusSummary : 'Mount a Boss Trophy for a passive aura',
          x: p.x,
          y: p.y,
          z: p.z,
          distance: d,
          pedestal: p,
        };
      }
    }

    // 3. Wilderness Challenge Shrines (<= 7.2m)
    if (this.shrinesDimension === activeDimension) {
      for (const entry of this.shrineEntries.values()) {
        const d = Math.hypot(
          entry.shrine.x + 0.5 - playerPos.x,
          entry.shrine.z + 0.5 - playerPos.z
        );
        if (d <= 7.2 && d < bestDist) {
          bestDist = d;
          best = {
            kind: 'shrine',
            id: entry.shrine.id,
            label: entry.shrine.name,
            sublabel: entry.conquered
              ? 'Conquered · Re-run Challenge Trial'
              : `${entry.shrine.tierLabel} · ${entry.shrine.waveCount} Wave${entry.shrine.waveCount > 1 ? 's' : ''}`,
            x: entry.shrine.x,
            y: entry.y,
            z: entry.shrine.z,
            distance: d,
            shrine: entry.shrine,
            conquered: entry.conquered,
          };
        }
      }
    }

    return best;
  }

  public getPlacedDefenseAt(x: number, z: number, dimensionId: DimensionId): PlacedBaseDefense | null {
    for (const d of this.placedDefensesData) {
      if (d.dimensionId === dimensionId && d.x === x && d.z === z) return d;
    }
    return null;
  }

  // --- Main Per-Frame Simulation Update ---
  public update(ctx: FrontierTickContext) {
    const { dt, elapsed } = ctx;

    this.updateDefenses(ctx);
    this.updateProjectiles(ctx);
    this.updateBeams(dt);
    this.updatePet(ctx);
    this.updateMount(ctx);
    this.updateShrinesAndLandmarks(elapsed);
  }

  private updateDefenses(ctx: FrontierTickContext) {
    const { dt, elapsed, mobs, worldMode, isBloodMoon, onDefenseHitMob } = ctx;
    const canAttack = worldMode === 'survival';

    for (const entry of this.defenseEntries.values()) {
      const spec = BASE_DEFENSE_SPECS[entry.data.kind];
      entry.cooldownSec = Math.max(0, entry.cooldownSec - dt);

      // Idle visual animations
      if (entry.headPivot) {
        if (entry.data.kind === 'arcane_prism_turret' || entry.data.kind === 'shield_pylon') {
          entry.headPivot.rotation.y += dt * 1.4;
          entry.headPivot.position.y =
            (entry.data.kind === 'shield_pylon' ? 1.5 : 1.35) + Math.sin(elapsed * 2.8) * 0.08;
        }
      }
      if (entry.pulseRing && entry.pulseAge < 0.75) {
        entry.pulseAge += dt;
        const p = Math.min(1, entry.pulseAge / 0.75);
        const s = 1 + p * 8.5;
        entry.pulseRing.scale.set(s, s, s);
        (entry.pulseRing.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.72;
      }

      if (!canAttack || entry.cooldownSec > 0 || mobs.length === 0) continue;

      const dx0 = entry.data.x + 0.5;
      const dy0 = entry.data.y + 1.15;
      const dz0 = entry.data.z + 0.5;
      const dmg = Math.round(spec.damage * (isBloodMoon ? spec.bloodMoonMultiplier : 1));
      const accentNum = colorHexNum(spec.projectileColor);

      if (spec.isTrap) {
        // Spike trap damages any hostile mob stepping across it
        let hitAny = false;
        for (const mob of mobs) {
          if (mob.isDead || mob.hp <= 0) continue;
          const dist = Math.hypot(mob.x - dx0, mob.z - dz0);
          if (dist <= spec.range && Math.abs(mob.y - entry.data.y) <= 1.6) {
            onDefenseHitMob(mob.id, dmg, entry.data.kind, spec.knockback, dx0, dz0);
            this.spawnImpactRing(mob.x, mob.y + 0.35, mob.z, accentNum, 0.24);
            hitAny = true;
          }
        }
        if (hitAny) {
          entry.cooldownSec = spec.fireIntervalSec;
        }
        continue;
      }

      if (spec.isRepulsor) {
        // Shield pylon pulses shockwave knocking back all mobs in range
        let hitAny = false;
        for (const mob of mobs) {
          if (mob.isDead || mob.hp <= 0) continue;
          const dist = Math.hypot(mob.x - dx0, mob.z - dz0);
          if (dist <= spec.range) {
            onDefenseHitMob(mob.id, dmg, entry.data.kind, spec.knockback, dx0, dz0);
            hitAny = true;
          }
        }
        if (hitAny) {
          entry.cooldownSec = spec.fireIntervalSec;
          entry.pulseAge = 0;
        }
        continue;
      }

      // Automated targeting turrets (Ballista, Arcane Prism, Draconic Laser)
      const inRange: Array<{ mob: FrontierMobSnapshot; dist: number }> = [];
      for (const mob of mobs) {
        if (mob.isDead || mob.hp <= 0) continue;
        const dist = Math.hypot(mob.x - dx0, mob.z - dz0);
        if (dist <= spec.range) {
          inRange.push({ mob, dist });
        }
      }
      if (inRange.length === 0) continue;
      inRange.sort((a, b) => a.dist - b.dist);
      const primary = inRange[0]!.mob;

      if (entry.headPivot && entry.data.kind !== 'arcane_prism_turret') {
        entry.headPivot.rotation.y = Math.atan2(primary.x - dx0, primary.z - dz0);
      }

      onDefenseHitMob(primary.id, dmg, entry.data.kind, spec.knockback, dx0, dz0);
      this.spawnBeamTracer(
        dx0,
        dy0,
        dz0,
        primary.x,
        primary.y + (primary.isBoss ? 1.6 : 1.0),
        primary.z,
        accentNum,
        entry.data.kind === 'draconic_laser_turret' ? 0.085 : 0.048,
        entry.data.kind === 'draconic_laser_turret' ? 0.28 : 0.18
      );
      this.spawnImpactRing(primary.x, primary.y + 0.9, primary.z, accentNum, 0.22);

      // Arcane Prism chains to secondary nearby target
      if (spec.chainTargets && spec.chainTargets > 1 && inRange.length > 1) {
        const secondary = inRange[1]!.mob;
        onDefenseHitMob(
          secondary.id,
          Math.round(dmg * 0.72),
          entry.data.kind,
          spec.knockback * 0.65,
          primary.x,
          primary.z
        );
        this.spawnBeamTracer(
          primary.x,
          primary.y + 1.0,
          primary.z,
          secondary.x,
          secondary.y + 1.0,
          secondary.z,
          accentNum,
          0.042,
          0.2
        );
      }

      entry.cooldownSec = spec.fireIntervalSec;
    }
  }

  private updateProjectiles(ctx: FrontierTickContext) {
    const { dt, mobs, isBlockedAt, onProjectileHitMob } = ctx;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i]!;
      p.age += dt;
      if (p.age >= p.maxAge) {
        this.projectilesGroup.remove(p.mesh);
        disposeHierarchy(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }

      p.vel.y -= p.gravity * dt;
      const stepX = p.vel.x * dt;
      const stepY = p.vel.y * dt;
      const stepZ = p.vel.z * dt;
      p.pos.x += stepX;
      p.pos.y += stepY;
      p.pos.z += stepZ;
      p.mesh.position.copy(p.pos);
      this._v3.copy(p.pos).add(p.vel);
      p.mesh.lookAt(this._v3);

      // Check mob collision
      let hitMob: FrontierMobSnapshot | null = null;
      for (const mob of mobs) {
        if (mob.isDead || mob.hp <= 0) continue;
        const radius = mob.isBoss ? 1.55 : 0.88;
        const height = mob.isBoss ? 3.5 : 2.1;
        const distHoriz = Math.hypot(p.pos.x - mob.x, p.pos.z - mob.z);
        if (distHoriz <= radius && p.pos.y >= mob.y - 0.15 && p.pos.y <= mob.y + height) {
          hitMob = mob;
          break;
        }
      }

      if (hitMob) {
        const weakPointThreshold = hitMob.y + (hitMob.isBoss ? 2.1 : 1.18);
        const isWeakPoint = p.pos.y >= weakPointThreshold;
        const finalDamage = isWeakPoint
          ? Math.round(p.damage * p.weakPointCritMult)
          : p.damage;
        onProjectileHitMob(
          hitMob.id,
          finalDamage,
          isWeakPoint,
          p.ammoId,
          p.splashRadius,
          p.pos.x,
          p.pos.y,
          p.pos.z
        );
        this.spawnImpactRing(
          p.pos.x,
          p.pos.y,
          p.pos.z,
          isWeakPoint ? 0xfacc15 : p.colorHex,
          0.3
        );
        this.projectilesGroup.remove(p.mesh);
        disposeHierarchy(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }

      // Check terrain block impact
      if (isBlockedAt(p.pos.x, p.pos.y, p.pos.z)) {
        this.spawnImpactRing(p.pos.x, p.pos.y + 0.08, p.pos.z, p.colorHex, 0.22);
        this.projectilesGroup.remove(p.mesh);
        disposeHierarchy(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateBeams(dt: number) {
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i]!;
      b.age += dt;
      if (b.age >= b.maxAge) {
        this.effectsGroup.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mat.dispose();
        this.beams.splice(i, 1);
        continue;
      }
      const ratio = 1 - b.age / b.maxAge;
      b.mat.opacity = ratio * 0.9;
      if (b.expandRing) {
        const s = 1 + (1 - ratio) * 3.2;
        b.mesh.scale.set(s, s, s);
      }
    }
  }

  private updatePet(ctx: FrontierTickContext) {
    if (!this.activePetKind || !this.petRoot) return;
    const spec = PET_SPECS[this.activePetKind];
    const { dt, elapsed, playerPos, playerYaw, mobs, worldMode, getSurfaceY, onPetHitMob } = ctx;

    // Desired follow point slightly behind-right of player
    const rightX = Math.cos(playerYaw);
    const rightZ = -Math.sin(playerYaw);
    const backX = Math.sin(playerYaw);
    const backZ = Math.cos(playerYaw);
    let targetX = playerPos.x + rightX * 1.9 + backX * 1.6;
    let targetZ = playerPos.z + rightZ * 1.9 + backZ * 1.6;

    if (!this.petInitialized) {
      const sy = getSurfaceY(Math.floor(targetX), Math.floor(targetZ)) + 1;
      this.petPos.set(targetX, sy, targetZ);
      this.petInitialized = true;
    }

    // Teleport catch-up if player fast-traveled or moved far away
    if (Math.hypot(playerPos.x - this.petPos.x, playerPos.z - this.petPos.z) > 26) {
      const sy = getSurfaceY(Math.floor(targetX), Math.floor(targetZ)) + 1;
      this.petPos.set(targetX, sy, targetZ);
    }

    this.petAttackCooldown = Math.max(0, this.petAttackCooldown - dt);

    // Seek nearby hostile mob in Survival mode
    let targetMob: FrontierMobSnapshot | null = null;
    if (worldMode === 'survival' && mobs.length > 0) {
      let bestDist = 11.5;
      for (const mob of mobs) {
        if (mob.isDead || mob.hp <= 0) continue;
        const dPlayer = Math.hypot(mob.x - playerPos.x, mob.z - playerPos.z);
        if (dPlayer < bestDist) {
          bestDist = dPlayer;
          targetMob = mob;
        }
      }
    }

    if (targetMob) {
      targetX = targetMob.x;
      targetZ = targetMob.z;
    }

    const dx = targetX - this.petPos.x;
    const dz = targetZ - this.petPos.z;
    const dist = Math.hypot(dx, dz);
    let moving = false;

    if (dist > (targetMob ? 1.55 : 0.9)) {
      const speed = spec.moveSpeed * (dist > 8 ? 1.35 : 1.0);
      const step = Math.min(dist, speed * dt);
      this.petPos.x += (dx / dist) * step;
      this.petPos.z += (dz / dist) * step;
      this.petYaw = Math.atan2(dx, dz);
      moving = true;
    }

    const groundY = getSurfaceY(Math.floor(this.petPos.x), Math.floor(this.petPos.z)) + 1;
    this.petPos.y = THREE.MathUtils.lerp(this.petPos.y, groundY, Math.min(1, dt * 10));

    // Attack mob if close enough
    if (targetMob && dist <= 2.3 && this.petAttackCooldown <= 0) {
      const dmg = Math.round(spec.baseAttackDamage * (1 + (this.activePetLevel - 1) * 0.12));
      onPetHitMob(targetMob.id, dmg, this.activePetKind);
      this.spawnImpactRing(
        targetMob.x,
        targetMob.y + 0.9,
        targetMob.z,
        colorHexNum(spec.accentColor),
        0.24
      );
      this.petAttackCooldown = spec.attackIntervalSec;
    }

    // Apply transform & limb animation
    const hoverOffset =
      this.activePetKind === 'draconic_wyrmling' ? Math.sin(elapsed * 4.5) * 0.18 : 0;
    this.petRoot.position.set(this.petPos.x, this.petPos.y + hoverOffset, this.petPos.z);
    this.petRoot.rotation.y = this.petYaw;

    if (moving) {
      this.petWalkPhase += dt * 12;
    }
    const swing = moving ? Math.sin(this.petWalkPhase) * 0.55 : 0;
    if (this.petLegs.length === 4) {
      this.petLegs[0]!.rotation.x = swing;
      this.petLegs[1]!.rotation.x = -swing;
      this.petLegs[2]!.rotation.x = -swing;
      this.petLegs[3]!.rotation.x = swing;
    }
    if (this.petTail) {
      this.petTail.rotation.y = Math.sin(elapsed * 7.5) * 0.35;
    }
    if (this.petWings.length === 2) {
      const flap = Math.sin(elapsed * 9.5) * 0.45;
      this.petWings[0]!.rotation.z = flap;
      this.petWings[1]!.rotation.z = -flap;
    }
  }

  private updateMount(ctx: FrontierTickContext) {
    if (!this.mountRoot || !this.isMounted) return;
    const { dt, elapsed, playerPos, playerYaw, playerSpeedHoriz, isThirdPerson } = ctx;

    this.mountRoot.visible = true;
    // In 1st-person view, hide rear body so camera never clips inside torso, keeping neck/mane visible ahead
    if (this.mountBodyGroup) {
      this.mountBodyGroup.visible = isThirdPerson;
    }
    this.mountRoot.position.set(playerPos.x, playerPos.y - 0.08, playerPos.z);
    this.mountRoot.rotation.y = playerYaw + Math.PI;

    const moving = playerSpeedHoriz > 0.35;
    if (moving) {
      this.mountWalkPhase += dt * Math.min(18, 7 + playerSpeedHoriz * 1.4);
    }
    const gallop = moving ? Math.sin(this.mountWalkPhase) * 0.65 : 0;
    if (this.mountLegs.length === 4) {
      this.mountLegs[0]!.rotation.x = gallop;
      this.mountLegs[1]!.rotation.x = -gallop * 0.85;
      this.mountLegs[2]!.rotation.x = -gallop;
      this.mountLegs[3]!.rotation.x = gallop * 0.85;
    }
    if (this.mountWings.length === 2) {
      const wingAngle = moving ? Math.sin(elapsed * 7) * 0.32 : Math.sin(elapsed * 2.2) * 0.08;
      this.mountWings[0]!.rotation.z = wingAngle;
      this.mountWings[1]!.rotation.z = -wingAngle;
    }
  }

  private updateShrinesAndLandmarks(elapsed: number) {
    for (const entry of this.shrineEntries.values()) {
      entry.crystal.rotation.y = elapsed * (entry.conquered ? 0.45 : 1.25);
      entry.crystal.position.y = 2.25 + Math.sin(elapsed * 2.2) * 0.18;
      entry.ring.rotation.x = Math.PI / 2 + Math.sin(elapsed * 1.3) * 0.35;
      entry.ring.rotation.z = elapsed * 0.9;
    }
    for (const p of this.pedestalEntries.values()) {
      if (p.relicPivot) {
        p.relicPivot.rotation.y = elapsed * 1.1;
        p.relicPivot.position.y = 1.44 + Math.sin(elapsed * 2.5) * 0.09;
      }
    }
    if (this.traderLantern) {
      this.traderLantern.rotation.y = elapsed * 1.4;
      this.traderLantern.position.y = 2.06 + Math.sin(elapsed * 3.1) * 0.05;
    }
    if (this.traderLlamaHead) {
      this.traderLlamaHead.rotation.y = Math.sin(elapsed * 1.2) * 0.25;
    }
  }

  public dispose() {
    for (const p of this.projectiles) {
      this.projectilesGroup.remove(p.mesh);
      disposeHierarchy(p.mesh);
    }
    this.projectiles = [];
    for (const b of this.beams) {
      this.effectsGroup.remove(b.mesh);
      b.mesh.geometry.dispose();
      b.mat.dispose();
    }
    this.beams = [];
    disposeHierarchy(this.group);
    this.defenseEntries.clear();
    this.shrineEntries.clear();
    this.pedestalEntries.clear();
  }
}
