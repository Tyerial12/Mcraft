import * as THREE from 'three';
import type { ActiveDraconicRitual } from '../../types/game';

interface RitualRig {
  ritual: ActiveDraconicRitual;
  group: THREE.Group;
  coreOrb: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  ringMat: THREE.MeshStandardMaterial;
  verticalBeam: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  injectorBeams: THREE.Mesh[];
  injectorCrystals: THREE.Mesh[];
  injectorSourceOffsets: Array<[number, number, number]>;
  injectorCrystalMat: THREE.MeshStandardMaterial;
  sparkMotes: THREE.Mesh[];
  sparkMat: THREE.MeshBasicMaterial;
  glowLight: THREE.PointLight;
  progressSprite: THREE.Sprite;
  progressCanvas: HTMLCanvasElement;
  progressCtx: CanvasRenderingContext2D | null;
  progressTexture: THREE.CanvasTexture;
  lastRenderedPct: number;
}

interface CompletionBurst {
  group: THREE.Group;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  orb: THREE.Mesh;
  orbMat: THREE.MeshBasicMaterial;
  light: THREE.PointLight;
  age: number;
  duration: number;
}

const INJECTOR_OFFSETS: ReadonlyArray<[number, number]> = [
  [-1.65, -1.65],
  [1.65, -1.65],
  [1.65, 1.65],
  [-1.65, 1.65],
];

const CORE_BASE_Y = 2.05;
const INJECTOR_TIP_Y = 1.28;

const COLOR_CHAOS = new THREE.Color('#ef4444');
const COLOR_FUSION = new THREE.Color('#f97316');
const COLOR_AWAKENED = new THREE.Color('#facc15');
const COLOR_PEAK = new THREE.Color('#fef08a');
const _tmpColor = new THREE.Color();
const _upVec = new THREE.Vector3(0, 1, 0);
const _beamDir = new THREE.Vector3();
const _beamStart = new THREE.Vector3();
const _beamEnd = new THREE.Vector3();

export function getDraconicFusionPhaseLabel(progress01: number): {
  index: number;
  label: string;
  shortLabel: string;
} {
  if (progress01 < 0.25) {
    return { index: 0, label: 'Charging Chaos Injectors', shortLabel: 'Charging Injectors' };
  }
  if (progress01 < 0.55) {
    return { index: 1, label: 'Fracturing Catalyst Lattice', shortLabel: 'Fracturing Lattice' };
  }
  if (progress01 < 0.85) {
    return { index: 2, label: 'Binding Awakened Draconium', shortLabel: 'Binding Matrix' };
  }
  return { index: 3, label: 'Stabilizing Fusion Containment', shortLabel: 'Stabilizing Core' };
}

/**
 * Manages live 3D Draconic Evolution Ritual Infusion visual rigs in the Three.js scene:
 * - 4 surrounding Chaos Injector pylons firing animated converging energy beams
 * - Levitating central fusion core with counter-rotating containment rings & orbiting motes
 * - Floating 3D diegetic progress plate displaying ritual name, phase & live percentage
 * - Golden completion shockwave burst when a ritual finishes
 */
export class DraconicRitualVfxManager {
  public readonly group = new THREE.Group();

  private rigs = new Map<string, RitualRig>();
  private bursts: CompletionBurst[] = [];

  // Shared geometries owned and disposed by this manager
  private readonly pedestalGeo = new THREE.BoxGeometry(0.42, 0.24, 0.42);
  private readonly shaftGeo = new THREE.BoxGeometry(0.24, 0.88, 0.24);
  private readonly collarGeo = new THREE.BoxGeometry(0.34, 0.1, 0.34);
  private readonly crystalGeo = new THREE.OctahedronGeometry(0.16, 0);
  private readonly coreGeo = new THREE.OctahedronGeometry(0.32, 0);
  private readonly outerRingGeo = new THREE.TorusGeometry(0.68, 0.045, 8, 28);
  private readonly innerRingGeo = new THREE.TorusGeometry(0.48, 0.035, 8, 24);
  private readonly beamGeo = new THREE.CylinderGeometry(0.055, 0.075, 1, 8, 1, true);
  private readonly verticalBeamGeo = new THREE.CylinderGeometry(0.12, 0.22, 1.3, 10, 1, true);
  private readonly sparkGeo = new THREE.OctahedronGeometry(0.07, 0);
  private readonly burstRingGeo = new THREE.TorusGeometry(0.9, 0.08, 8, 28);
  private readonly burstOrbGeo = new THREE.IcosahedronGeometry(0.45, 1);

  private readonly obsidianMat = new THREE.MeshStandardMaterial({
    color: '#171923',
    roughness: 0.45,
    metalness: 0.72,
  });
  private readonly goldTrimMat = new THREE.MeshStandardMaterial({
    color: '#d97706',
    emissive: '#92400e',
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.85,
  });

  constructor() {
    this.group.name = 'draconic_ritual_vfx_group';
  }

  public syncRituals(rituals: ActiveDraconicRitual[]): void {
    const incomingIds = new Set<string>();
    for (const ritual of rituals) {
      incomingIds.add(ritual.id);
      const existing = this.rigs.get(ritual.id);
      if (existing) {
        existing.ritual = ritual;
        existing.group.position.set(ritual.x + 0.5, ritual.y, ritual.z + 0.5);
      } else {
        const rig = this.createRitualRig(ritual);
        this.rigs.set(ritual.id, rig);
        this.group.add(rig.group);
      }
    }

    for (const [id, rig] of this.rigs.entries()) {
      if (!incomingIds.has(id)) {
        this.disposeRig(rig);
        this.rigs.delete(id);
      }
    }
  }

  public triggerCompletionBurst(x: number, y: number, z: number): void {
    const burstGroup = new THREE.Group();
    burstGroup.position.set(x + 0.5, y + CORE_BASE_Y, z + 0.5);

    const ringMat = new THREE.MeshBasicMaterial({
      color: '#facc15',
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(this.burstRingGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    burstGroup.add(ring);

    const orbMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const orb = new THREE.Mesh(this.burstOrbGeo, orbMat);
    burstGroup.add(orb);

    const light = new THREE.PointLight('#facc15', 6.5, 11);
    burstGroup.add(light);

    this.group.add(burstGroup);
    this.bursts.push({
      group: burstGroup,
      ring,
      ringMat,
      orb,
      orbMat,
      light,
      age: 0,
      duration: 1.15,
    });
  }

  private createRitualRig(ritual: ActiveDraconicRitual): RitualRig {
    const root = new THREE.Group();
    root.position.set(ritual.x + 0.5, ritual.y, ritual.z + 0.5);

    const coreMat = new THREE.MeshStandardMaterial({
      color: '#f97316',
      emissive: '#ef4444',
      emissiveIntensity: 1.6,
      roughness: 0.18,
      metalness: 0.45,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: '#fb923c',
      emissive: '#ea580c',
      emissiveIntensity: 1.35,
      roughness: 0.25,
      metalness: 0.65,
    });
    const injectorCrystalMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#dc2626',
      emissiveIntensity: 1.45,
      roughness: 0.2,
      metalness: 0.35,
    });
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#f97316',
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const sparkMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // Vertical plasma column rising from the Fusion Core block up to the floating orb
    const verticalBeam = new THREE.Mesh(this.verticalBeamGeo, beamMat);
    verticalBeam.position.set(0, 1.35, 0);
    root.add(verticalBeam);

    // Central levitating fusion orb
    const coreOrb = new THREE.Mesh(this.coreGeo, coreMat);
    coreOrb.position.set(0, CORE_BASE_Y, 0);
    root.add(coreOrb);

    // Counter-rotating Draconic containment rings
    const outerRing = new THREE.Mesh(this.outerRingGeo, ringMat);
    outerRing.position.set(0, CORE_BASE_Y, 0);
    root.add(outerRing);

    const innerRing = new THREE.Mesh(this.innerRingGeo, ringMat);
    innerRing.position.set(0, CORE_BASE_Y, 0);
    root.add(innerRing);

    // Converging Chaos Injector beams: use REAL placed Fusion Injector coordinates when present!
    const injectorCrystals: THREE.Mesh[] = [];
    const injectorBeams: THREE.Mesh[] = [];
    const injectorSourceOffsets: Array<[number, number, number]> = [];
    const hasPhysicalInjectors =
      Array.isArray(ritual.injectorCoords) && ritual.injectorCoords.length > 0;

    if (hasPhysicalInjectors && ritual.injectorCoords) {
      for (const coord of ritual.injectorCoords) {
        const ox = coord.x - ritual.x;
        const oy = coord.y - ritual.y + 1.05;
        const oz = coord.z - ritual.z;
        injectorSourceOffsets.push([ox, oy, oz]);

        const crystal = new THREE.Mesh(this.crystalGeo, injectorCrystalMat);
        crystal.position.set(ox, oy, oz);
        root.add(crystal);
        injectorCrystals.push(crystal);

        const beam = new THREE.Mesh(this.beamGeo, beamMat);
        _beamStart.set(ox, oy, oz);
        _beamEnd.set(0, CORE_BASE_Y, 0);
        _beamDir.subVectors(_beamEnd, _beamStart);
        const len = _beamDir.length();
        beam.scale.set(1, len, 1);
        beam.position.copy(_beamStart).addScaledVector(_beamDir, 0.5);
        beam.quaternion.setFromUnitVectors(_upVec, _beamDir.normalize());
        root.add(beam);
        injectorBeams.push(beam);
      }
    } else {
      for (const [ox, oz] of INJECTOR_OFFSETS) {
        injectorSourceOffsets.push([ox, INJECTOR_TIP_Y, oz]);
        const ped = new THREE.Mesh(this.pedestalGeo, this.obsidianMat);
        ped.position.set(ox, 0.12, oz);
        root.add(ped);

        const shaft = new THREE.Mesh(this.shaftGeo, this.obsidianMat);
        shaft.position.set(ox, 0.64, oz);
        root.add(shaft);

        const collar = new THREE.Mesh(this.collarGeo, this.goldTrimMat);
        collar.position.set(ox, 1.04, oz);
        root.add(collar);

        const crystal = new THREE.Mesh(this.crystalGeo, injectorCrystalMat);
        crystal.position.set(ox, INJECTOR_TIP_Y, oz);
        root.add(crystal);
        injectorCrystals.push(crystal);

        const beam = new THREE.Mesh(this.beamGeo, beamMat);
        _beamStart.set(ox, INJECTOR_TIP_Y, oz);
        _beamEnd.set(0, CORE_BASE_Y, 0);
        _beamDir.subVectors(_beamEnd, _beamStart);
        const len = _beamDir.length();
        beam.scale.set(1, len, 1);
        beam.position.copy(_beamStart).addScaledVector(_beamDir, 0.5);
        beam.quaternion.setFromUnitVectors(_upVec, _beamDir.normalize());
        root.add(beam);
        injectorBeams.push(beam);
      }
    }

    // 6 orbiting Chaos/Awakened energy sparks
    const sparkMotes: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const mote = new THREE.Mesh(this.sparkGeo, sparkMat);
      mote.position.set(0, CORE_BASE_Y, 0);
      root.add(mote);
      sparkMotes.push(mote);
    }

    // Dynamic altar point light
    const glowLight = new THREE.PointLight('#f97316', 3.4, 9.5);
    glowLight.position.set(0, CORE_BASE_Y + 0.15, 0);
    root.add(glowLight);

    // Floating 3D diegetic progress plate above the fusion core
    const progressCanvas = document.createElement('canvas');
    progressCanvas.width = 512;
    progressCanvas.height = 144;
    const progressCtx = progressCanvas.getContext('2d');
    const progressTexture = new THREE.CanvasTexture(progressCanvas);
    progressTexture.colorSpace = THREE.SRGBColorSpace;
    progressTexture.minFilter = THREE.LinearFilter;
    progressTexture.magFilter = THREE.LinearFilter;

    const spriteMat = new THREE.SpriteMaterial({
      map: progressTexture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const progressSprite = new THREE.Sprite(spriteMat);
    progressSprite.position.set(0, CORE_BASE_Y + 1.35, 0);
    progressSprite.scale.set(2.9, 0.82, 1);
    progressSprite.renderOrder = 15;
    root.add(progressSprite);

    const rig: RitualRig = {
      ritual,
      group: root,
      coreOrb,
      coreMat,
      outerRing,
      innerRing,
      ringMat,
      verticalBeam,
      beamMat,
      injectorBeams,
      injectorCrystals,
      injectorSourceOffsets,
      injectorCrystalMat,
      sparkMotes,
      sparkMat,
      glowLight,
      progressSprite,
      progressCanvas,
      progressCtx,
      progressTexture,
      lastRenderedPct: -1,
    };

    this.drawProgressPlate(rig, 0);
    return rig;
  }

  private drawProgressPlate(rig: RitualRig, progress01: number): void {
    const ctx = rig.progressCtx;
    if (!ctx) return;

    const pct = Math.max(0, Math.min(100, Math.round(progress01 * 100)));
    if (pct === rig.lastRenderedPct) return;
    rig.lastRenderedPct = pct;

    const w = rig.progressCanvas.width;
    const h = rig.progressCanvas.height;
    const phase = getDraconicFusionPhaseLabel(progress01);

    ctx.clearRect(0, 0, w, h);

    // Solid obsidian plate with molten amber border
    ctx.fillStyle = 'rgba(13, 15, 23, 0.92)';
    ctx.fillRect(6, 6, w - 12, h - 12);

    ctx.strokeStyle = progress01 >= 0.85 ? '#facc15' : progress01 >= 0.4 ? '#f97316' : '#ef4444';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    // Top accent rule
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fillRect(10, 10, w - 20, 4);

    // Title
    ctx.font = '700 24px ui-sans-serif, system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.textBaseline = 'top';
    const title = rig.ritual.recipeName.length > 28
      ? `${rig.ritual.recipeName.slice(0, 27)}…`
      : rig.ritual.recipeName;
    ctx.fillText(title, 26, 24);

    // Percentage on top-right
    ctx.font = '700 28px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = progress01 >= 0.85 ? '#fde047' : '#fb923c';
    ctx.textAlign = 'right';
    ctx.fillText(`${pct}%`, w - 26, 22);
    ctx.textAlign = 'left';

    // Phase subtitle
    ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`PHASE ${phase.index + 1}/4 · ${phase.shortLabel.toUpperCase()}`, 26, 60);

    // Progress bar track
    const barX = 26;
    const barY = 96;
    const barW = w - 52;
    const barH = 22;
    ctx.fillStyle = '#1e2433';
    ctx.fillRect(barX, barY, barW, barH);

    // Progress bar fill
    const fillW = Math.max(4, Math.round(barW * progress01));
    const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    grad.addColorStop(0, '#ef4444');
    grad.addColorStop(0.55, '#f97316');
    grad.addColorStop(1, '#facc15');
    ctx.fillStyle = grad;
    ctx.fillRect(barX, barY, fillW, barH);

    // Track border
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barW, barH);

    rig.progressTexture.needsUpdate = true;
  }

  public update(nowMs: number, elapsed: number, dt: number): void {
    // Animate active Draconic Ritual rigs
    for (const rig of this.rigs.values()) {
      const duration = Math.max(1000, rig.ritual.durationMs);
      const progress = Math.max(0, Math.min(1, (nowMs - rig.ritual.startedAtMs) / duration));

      // Interpolate color across Chaos Red -> Fusion Amber -> Awakened Gold -> Peak White-Gold
      if (progress < 0.45) {
        _tmpColor.copy(COLOR_CHAOS).lerp(COLOR_FUSION, progress / 0.45);
      } else if (progress < 0.85) {
        _tmpColor.copy(COLOR_FUSION).lerp(COLOR_AWAKENED, (progress - 0.45) / 0.4);
      } else {
        _tmpColor.copy(COLOR_AWAKENED).lerp(COLOR_PEAK, (progress - 0.85) / 0.15);
      }

      const spinRate = 1.6 + progress * 6.4;
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * (4.5 + progress * 8.5));
      const coreBobY = CORE_BASE_Y + Math.sin(elapsed * 2.8) * 0.12;

      rig.coreOrb.position.y = coreBobY;
      rig.coreOrb.rotation.y += dt * spinRate;
      rig.coreOrb.rotation.x += dt * (spinRate * 0.6);
      const coreScale = 0.92 + progress * 0.45 + pulse * 0.12;
      rig.coreOrb.scale.setScalar(coreScale);
      rig.coreMat.color.copy(_tmpColor);
      rig.coreMat.emissive.copy(_tmpColor);
      rig.coreMat.emissiveIntensity = 1.4 + progress * 1.6 + pulse * 0.4;

      // Counter-rotating containment rings tighten slightly as fusion approaches completion
      const ringScale = 1.12 - progress * 0.18 + pulse * 0.04;
      rig.outerRing.position.y = coreBobY;
      rig.outerRing.scale.setScalar(ringScale);
      rig.outerRing.rotation.x = elapsed * (1.2 + progress * 3.1);
      rig.outerRing.rotation.y = elapsed * (0.9 + progress * 2.4);

      rig.innerRing.position.y = coreBobY;
      rig.innerRing.scale.setScalar(ringScale);
      rig.innerRing.rotation.x = -elapsed * (1.7 + progress * 3.8);
      rig.innerRing.rotation.z = elapsed * (1.4 + progress * 2.9);

      rig.ringMat.color.copy(_tmpColor);
      rig.ringMat.emissive.copy(_tmpColor);
      rig.ringMat.emissiveIntensity = 1.1 + progress * 1.4;

      // Injector crystals & converging beams
      rig.injectorCrystalMat.color.copy(_tmpColor);
      rig.injectorCrystalMat.emissive.copy(_tmpColor);
      rig.injectorCrystalMat.emissiveIntensity = 1.2 + pulse * 0.9;

      rig.beamMat.color.copy(_tmpColor);
      rig.beamMat.opacity = 0.48 + progress * 0.36 + pulse * 0.14;

      const beamWidth = 0.8 + progress * 0.75 + pulse * 0.25;
      for (let i = 0; i < rig.injectorCrystals.length; i++) {
        const crys = rig.injectorCrystals[i];
        const [ox, oy, oz] = rig.injectorSourceOffsets[i] || [0, INJECTOR_TIP_Y, 0];
        crys.rotation.y = elapsed * (2.4 + progress * 3.5) + i * 1.57;
        crys.position.y = oy + Math.sin(elapsed * 3.5 + i * 1.3) * 0.05;

        const beam = rig.injectorBeams[i];
        _beamStart.set(ox, crys.position.y, oz);
        _beamEnd.set(0, coreBobY, 0);
        _beamDir.subVectors(_beamEnd, _beamStart);
        const len = _beamDir.length();
        beam.scale.set(beamWidth, len, beamWidth);
        beam.position.copy(_beamStart).addScaledVector(_beamDir, 0.5);
        beam.quaternion.setFromUnitVectors(_upVec, _beamDir.normalize());
      }

      rig.verticalBeam.scale.set(0.75 + progress * 0.65, 1, 0.75 + progress * 0.65);

      // Orbiting energy sparks spiraling inward as progress rises
      const orbitRadius = 1.45 - progress * 0.85;
      for (let i = 0; i < rig.sparkMotes.length; i++) {
        const angle = elapsed * (2.2 + progress * 4.5) + (i / rig.sparkMotes.length) * Math.PI * 2;
        const mote = rig.sparkMotes[i];
        mote.position.set(
          Math.cos(angle) * orbitRadius,
          coreBobY + Math.sin(angle * 2 + i) * 0.38,
          Math.sin(angle) * orbitRadius
        );
        mote.rotation.y += dt * 4.5;
      }

      rig.glowLight.color.copy(_tmpColor);
      rig.glowLight.intensity = 2.6 + progress * 3.6 + pulse * 0.8;

      this.drawProgressPlate(rig, progress);
    }

    // Animate completion shockwaves
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += dt;
      const t = Math.min(1, b.age / b.duration);
      const easeOut = 1 - Math.pow(1 - t, 3);
      b.ring.scale.setScalar(0.6 + easeOut * 3.4);
      b.ringMat.opacity = Math.max(0, (1 - t) * 0.95);
      b.orb.scale.setScalar(0.8 + easeOut * 1.9);
      b.orbMat.opacity = Math.max(0, (1 - t) * 0.85);
      b.light.intensity = Math.max(0, (1 - t) * 7.5);

      if (b.age >= b.duration) {
        this.group.remove(b.group);
        b.ringMat.dispose();
        b.orbMat.dispose();
        this.bursts.splice(i, 1);
      }
    }
  }

  private disposeRig(rig: RitualRig): void {
    this.group.remove(rig.group);
    rig.coreMat.dispose();
    rig.ringMat.dispose();
    rig.injectorCrystalMat.dispose();
    rig.beamMat.dispose();
    rig.sparkMat.dispose();
    rig.progressTexture.dispose();
    (rig.progressSprite.material as THREE.SpriteMaterial).dispose();
  }

  public dispose(): void {
    for (const rig of this.rigs.values()) {
      this.disposeRig(rig);
    }
    this.rigs.clear();

    for (const b of this.bursts) {
      this.group.remove(b.group);
      b.ringMat.dispose();
      b.orbMat.dispose();
    }
    this.bursts = [];

    this.pedestalGeo.dispose();
    this.shaftGeo.dispose();
    this.collarGeo.dispose();
    this.crystalGeo.dispose();
    this.coreGeo.dispose();
    this.outerRingGeo.dispose();
    this.innerRingGeo.dispose();
    this.beamGeo.dispose();
    this.verticalBeamGeo.dispose();
    this.sparkGeo.dispose();
    this.burstRingGeo.dispose();
    this.burstOrbGeo.dispose();
    this.obsidianMat.dispose();
    this.goldTrimMat.dispose();
  }
}
