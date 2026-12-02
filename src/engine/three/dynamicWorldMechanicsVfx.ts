import * as THREE from 'three';
import type { DynamicWorldEventState } from '../../types/game';

interface DashRingEffect {
  group: THREE.Group;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
}

/**
 * Procedural 3D Three.js VFX controller for Dynamic World Mechanics:
 * 1. Composite 8-part Starfall Meteorite & FTB Orbital Supply Pod with sky beacon & drop-in comet animation
 * 2. Composite 4-part Water Fishing Bobber, dynamic catenary fishing line & splash ripple ring
 * 3. Kinetic Flux Dash expanding shockwave rings
 */
export class DynamicWorldMechanicsVfxManager {
  public readonly group = new THREE.Group();

  // Dynamic World Event state
  private activeEventId: string | null = null;
  private eventGroup: THREE.Group | null = null;
  private eventSpinners: THREE.Object3D[] = [];
  private eventBeamMat: THREE.MeshBasicMaterial | null = null;
  private eventCoreMat: THREE.MeshStandardMaterial | null = null;
  private eventDropProgress = 1; // 0 -> 1 orbital drop-in animation
  private eventTargetPos = new THREE.Vector3();
  private eventCometMesh: THREE.Mesh | null = null;

  // 3D Fishing Bobber + Line + Ripple
  private fishingGroup: THREE.Group;
  private bobberPivot: THREE.Group;
  private rippleRing: THREE.Mesh;
  private rippleMat: THREE.MeshBasicMaterial;
  private fishingLine: THREE.Line;
  private fishingLinePositions: Float32Array;
  private fishingActive = false;
  private fishingBiting = false;
  private fishingTarget = new THREE.Vector3();

  // Flux Dash rings
  private dashRings: DashRingEffect[] = [];
  private sharedDashRingGeo: THREE.TorusGeometry;
  private sharedSparkGeo: THREE.OctahedronGeometry;

  // Reusable scratch vectors (zero GC in render loop)
  private readonly _p0 = new THREE.Vector3();
  private readonly _p1 = new THREE.Vector3();

  constructor() {
    this.group.name = 'dynamic_world_mechanics_vfx';

    // --- Fishing Composite Rig (4 distinct parts + catenary line + splash ripple) ---
    this.fishingGroup = new THREE.Group();
    this.fishingGroup.visible = false;

    this.bobberPivot = new THREE.Group();
    const bobberBottomGeo = new THREE.SphereGeometry(0.11, 14, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
    const bobberTopGeo = new THREE.SphereGeometry(0.11, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const whiteFloatMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.25,
      metalness: 0.05,
    });
    const redFloatMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.08,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.3,
      metalness: 0.85,
    });

    const bottomHalf = new THREE.Mesh(bobberBottomGeo, whiteFloatMat);
    const topHalf = new THREE.Mesh(bobberTopGeo, redFloatMat);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.16, 8), whiteFloatMat);
    stem.position.y = 0.13;
    const eyeRing = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.01, 8, 14), brassMat);
    eyeRing.position.y = 0.21;
    this.bobberPivot.add(bottomHalf, topHalf, stem, eyeRing);
    this.fishingGroup.add(this.bobberPivot);

    // Expanding splash ripple ring on water surface
    const rippleGeo = new THREE.RingGeometry(0.18, 0.28, 24);
    rippleGeo.rotateX(-Math.PI / 2);
    this.rippleMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.rippleRing = new THREE.Mesh(rippleGeo, this.rippleMat);
    this.rippleRing.position.y = 0.03;
    this.fishingGroup.add(this.rippleRing);

    // 12-segment catenary fishing line
    const lineGeo = new THREE.BufferGeometry();
    this.fishingLinePositions = new Float32Array(13 * 3);
    lineGeo.setAttribute('position', new THREE.BufferAttribute(this.fishingLinePositions, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.85,
    });
    this.fishingLine = new THREE.Line(lineGeo, lineMat);
    this.fishingLine.frustumCulled = false;
    this.fishingGroup.add(this.fishingLine);

    this.group.add(this.fishingGroup);

    // Shared geometries for Flux Dash shockwaves
    this.sharedDashRingGeo = new THREE.TorusGeometry(0.65, 0.06, 10, 28);
    this.sharedSparkGeo = new THREE.OctahedronGeometry(0.09, 0);
  }

  public syncWorldEvent(ev: DynamicWorldEventState | null, activeDimension: string) {
    if (!ev || ev.dimensionId !== activeDimension) {
      this.clearEventMesh();
      this.activeEventId = null;
      return;
    }
    if (this.activeEventId === ev.id && this.eventGroup) {
      return;
    }
    this.clearEventMesh();
    this.activeEventId = ev.id;
    this.eventTargetPos.set(ev.x + 0.5, ev.y + 1.0, ev.z + 0.5);
    this.eventDropProgress = 0;

    if (ev.kind === 'meteorite') {
      this.buildMeteoriteEventMesh(this.eventTargetPos);
    } else {
      this.buildSupplyPodEventMesh(this.eventTargetPos);
    }
  }

  private buildMeteoriteEventMesh(pos: THREE.Vector3) {
    const root = new THREE.Group();
    root.position.copy(pos);

    const basaltMat = new THREE.MeshStandardMaterial({
      color: 0x26222c,
      roughness: 0.88,
      metalness: 0.18,
      flatShading: true,
    });
    const moltenCoreMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 1.5,
      roughness: 0.25,
      metalness: 0.35,
    });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xe879f9,
      emissive: 0xc026d3,
      emissiveIntensity: 1.25,
      roughness: 0.16,
      metalness: 0.65,
      flatShading: true,
    });
    const scorchMat = new THREE.MeshStandardMaterial({
      color: 0x1c1419,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.45,
      roughness: 0.92,
      metalness: 0.05,
    });
    this.eventCoreMat = moltenCoreMat;

    // 1. Scorched crater rim base (grounded at y=0)
    const craterRim = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.95, 0.28, 12), scorchMat);
    craterRim.position.y = 0.14;
    root.add(craterRim);

    // 2. Main faceted meteorite boulder
    const mainRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), basaltMat);
    mainRock.position.y = 0.92;
    mainRock.scale.set(1.12, 0.92, 1.05);
    mainRock.castShadow = true;
    root.add(mainRock);

    // 3. Glowing magma core veins protruding through the rock
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.76, 0), moltenCoreMat);
    core.position.y = 0.95;
    root.add(core);

    // 4. Secondary jagged boulder buttresses
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + 0.4;
      const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), basaltMat);
      chunk.position.set(Math.cos(ang) * 0.95, 0.42, Math.sin(ang) * 0.95);
      chunk.rotation.set(i * 0.7, ang, i * 0.5);
      root.add(chunk);
    }

    // 5. Orbiting Starfall Crystal Halo (spins in update loop)
    const orbitGroup = new THREE.Group();
    orbitGroup.position.y = 1.45;
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), crystalMat);
      shard.scale.set(0.65, 1.65, 0.65);
      shard.position.set(Math.cos(ang) * 1.45, Math.sin(i * 1.6) * 0.22, Math.sin(ang) * 1.45);
      orbitGroup.add(shard);
    }
    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.045, 8, 32),
      new THREE.MeshBasicMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0.72,
      })
    );
    haloRing.rotation.x = Math.PI / 2;
    orbitGroup.add(haloRing);
    root.add(orbitGroup);
    this.eventSpinners.push(orbitGroup);

    // 6. Towering translucent sky beacon beam (visible from across chunks!)
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.eventBeamMat = beamMat;
    const skyBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.62, 72, 12, 1, true), beamMat);
    skyBeam.position.y = 36;
    root.add(skyBeam);

    // 7. Incoming blazing comet streak (animates during dropProgress 0 -> 1)
    const cometMat = new THREE.MeshBasicMaterial({
      color: 0xfdba74,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const comet = new THREE.Mesh(new THREE.ConeGeometry(0.85, 8.5, 10), cometMat);
    comet.position.set(14, 38, -10);
    comet.rotation.z = 0.36;
    comet.rotation.x = 0.25;
    root.add(comet);
    this.eventCometMesh = comet;

    this.eventGroup = root;
    this.group.add(root);
  }

  private buildSupplyPodEventMesh(pos: THREE.Vector3) {
    const root = new THREE.Group();
    root.position.copy(pos);

    const hullMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.34,
      metalness: 0.78,
    });
    const accentTrimMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.28,
      metalness: 0.85,
    });
    const holoMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.45,
      roughness: 0.18,
      metalness: 0.5,
    });
    this.eventCoreMat = holoMat;

    // 1. Landing pad ring (grounded at y=0)
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 0.16, 6), hullMat);
    pad.position.y = 0.08;
    root.add(pad);

    // 2. Hexagonal drop pod chassis
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.98, 1.55, 6), hullMat);
    body.position.y = 0.92;
    body.castShadow = true;
    root.add(body);

    // 3. Glowing cyan energy bands around chassis
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.95, 0.26, 6), holoMat);
    band.position.y = 0.95;
    root.add(band);

    // 4. 4 Angled stabilizer landing legs
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.22), accentTrimMat);
      strut.position.set(Math.cos(ang) * 1.02, 0.48, Math.sin(ang) * 1.02);
      strut.rotation.y = -ang;
      strut.rotation.z = 0.32;
      root.add(strut);
    }

    // 5. Rotating top transceiver radar ring + glowing beacon emitter
    const topCap = new THREE.Mesh(new THREE.ConeGeometry(0.84, 0.42, 6), accentTrimMat);
    topCap.position.y = 1.9;
    root.add(topCap);

    const holoSpinner = new THREE.Group();
    holoSpinner.position.y = 2.25;
    const holoRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.045, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
    );
    holoRing.rotation.x = Math.PI / 2;
    const beaconDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), holoMat);
    holoSpinner.add(holoRing, beaconDiamond);
    root.add(holoSpinner);
    this.eventSpinners.push(holoSpinner);

    // 6. Towering Cyan Orbital Beam
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.eventBeamMat = beamMat;
    const skyBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.55, 72, 12, 1, true), beamMat);
    skyBeam.position.y = 36;
    root.add(skyBeam);

    this.eventGroup = root;
    this.group.add(root);
  }

  private clearEventMesh() {
    if (!this.eventGroup) return;
    this.group.remove(this.eventGroup);
    this.eventGroup.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material.dispose();
      }
    });
    this.eventGroup = null;
    this.eventSpinners = [];
    this.eventBeamMat = null;
    this.eventCoreMat = null;
    this.eventCometMesh = null;
  }

  public setFishingState(target: { x: number; y: number; z: number } | null, biting: boolean) {
    if (!target) {
      this.fishingActive = false;
      this.fishingBiting = false;
      this.fishingGroup.visible = false;
      return;
    }
    this.fishingActive = true;
    this.fishingBiting = biting;
    this.fishingTarget.set(target.x + 0.5, target.y + 0.92, target.z + 0.5);
    this.fishingGroup.visible = true;
  }

  public spawnDashBurst(pos: THREE.Vector3, yaw: number) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 0.95, pos.z);
    grp.rotation.y = yaw;

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(this.sharedDashRingGeo, ringMat);
    grp.add(ring);

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const spark = new THREE.Mesh(this.sharedSparkGeo, ringMat);
      spark.position.set(Math.cos(ang) * 0.72, Math.sin(ang) * 0.55, 0.25);
      grp.add(spark);
    }

    this.group.add(grp);
    this.dashRings.push({
      group: grp,
      ring,
      ringMat,
      age: 0,
      maxAge: 0.42,
    });
  }

  public update(elapsed: number, dt: number, playerPos: THREE.Vector3, playerYaw: number) {
    // 1. Animate active Dynamic World Event
    if (this.eventGroup) {
      for (let i = 0; i < this.eventSpinners.length; i++) {
        this.eventSpinners[i].rotation.y = elapsed * (1.25 + i * 0.35);
      }
      if (this.eventBeamMat) {
        this.eventBeamMat.opacity = 0.18 + Math.sin(elapsed * 3.2) * 0.08;
      }
      if (this.eventCoreMat) {
        this.eventCoreMat.emissiveIntensity = 1.2 + Math.sin(elapsed * 4.5) * 0.45;
      }
      if (this.eventDropProgress < 1) {
        this.eventDropProgress = Math.min(1, this.eventDropProgress + dt * 0.9);
        const inv = 1 - this.eventDropProgress;
        const ease = inv * inv * inv;
        if (this.eventCometMesh) {
          this.eventCometMesh.position.set(14 * ease, 38 * ease + 1.2, -10 * ease);
          const cMat = this.eventCometMesh.material as THREE.MeshBasicMaterial;
          cMat.opacity = Math.max(0, 0.92 * inv);
          if (this.eventDropProgress >= 1) {
            this.eventCometMesh.visible = false;
          }
        } else {
          // Orbital pod vertical drop-in
          this.eventGroup.position.y = this.eventTargetPos.y + ease * 26;
        }
      }
    }

    // 2. Animate 3D Fishing Bobber, Splash Ripple & Catenary Line
    if (this.fishingActive) {
      const bobOffset = this.fishingBiting
        ? -0.14 + Math.sin(elapsed * 26) * 0.075
        : Math.sin(elapsed * 3.4) * 0.045;
      this.bobberPivot.position.set(
        this.fishingTarget.x,
        this.fishingTarget.y + bobOffset,
        this.fishingTarget.z
      );
      this.bobberPivot.rotation.z = Math.sin(elapsed * (this.fishingBiting ? 18 : 2.5)) * 0.14;

      this.rippleRing.position.set(
        this.fishingTarget.x,
        this.fishingTarget.y + 0.02,
        this.fishingTarget.z
      );
      if (this.fishingBiting) {
        const pulse = (elapsed * 2.6) % 1;
        const scale = 1.0 + pulse * 3.2;
        this.rippleRing.scale.set(scale, 1, scale);
        this.rippleMat.opacity = (1 - pulse) * 0.85;
      } else {
        const gentle = (elapsed * 0.7) % 1;
        const scale = 0.85 + gentle * 1.1;
        this.rippleRing.scale.set(scale, 1, scale);
        this.rippleMat.opacity = (1 - gentle) * 0.26;
      }

      // Update catenary curve from player's right hand to bobber eyelet
      const rightX = Math.cos(playerYaw) * 0.42 - Math.sin(playerYaw) * 0.35;
      const rightZ = -Math.sin(playerYaw) * 0.42 - Math.cos(playerYaw) * 0.35;
      this._p0.set(playerPos.x + rightX, playerPos.y + 1.32, playerPos.z + rightZ);
      this._p1.set(
        this.bobberPivot.position.x,
        this.bobberPivot.position.y + 0.21,
        this.bobberPivot.position.z
      );
      const sag = this.fishingBiting ? 0.18 : 0.62;
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        const idx = i * 3;
        const x = this._p0.x + (this._p1.x - this._p0.x) * t;
        const z = this._p0.z + (this._p1.z - this._p0.z) * t;
        const y =
          this._p0.y + (this._p1.y - this._p0.y) * t - Math.sin(t * Math.PI) * sag;
        this.fishingLinePositions[idx] = x;
        this.fishingLinePositions[idx + 1] = y;
        this.fishingLinePositions[idx + 2] = z;
      }
      (this.fishingLine.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // 3. Animate Flux Dash Kinetic Rings
    for (let i = this.dashRings.length - 1; i >= 0; i--) {
      const fx = this.dashRings[i];
      fx.age += dt;
      if (fx.age >= fx.maxAge) {
        this.group.remove(fx.group);
        fx.ringMat.dispose();
        this.dashRings.splice(i, 1);
        continue;
      }
      const p = fx.age / fx.maxAge;
      const scale = 0.75 + p * 2.15;
      fx.group.scale.set(scale, scale, 1 + p * 0.8);
      fx.ringMat.opacity = (1 - p) * 0.85;
    }
  }

  public dispose() {
    this.clearEventMesh();
    for (const fx of this.dashRings) {
      this.group.remove(fx.group);
      fx.ringMat.dispose();
    }
    this.dashRings = [];
    this.sharedDashRingGeo.dispose();
    this.sharedSparkGeo.dispose();

    this.fishingGroup.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material.dispose();
      }
    });
  }
}
