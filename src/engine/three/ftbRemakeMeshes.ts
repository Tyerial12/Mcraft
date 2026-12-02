import * as THREE from 'three';
import { FLUID_DISPLAY_META } from '../../data/ftbRemakeData';
import type { FacingCardinal, PlacedMachine } from '../../types/game';

function pbr(
  color: string,
  roughness = 0.55,
  metalness = 0.25,
  emissive?: string,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: emissive ? new THREE.Color(emissive) : new THREE.Color('#000000'),
    emissiveIntensity: emissive ? emissiveIntensity : 0,
  });
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  name?: string
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (name) mesh.name = name;
  parent.add(mesh);
  return mesh;
}

function addCyl(
  parent: THREE.Object3D,
  rt: number,
  rb: number,
  h: number,
  seg: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  rotX = 0,
  rotZ = 0,
  name?: string
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rotX, 0, rotZ);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (name) mesh.name = name;
  parent.add(mesh);
  return mesh;
}

const FACING_ROT_Y: Record<FacingCardinal, number> = {
  N: Math.PI,
  E: Math.PI / 2,
  S: 0,
  W: -Math.PI / 2,
};

/**
 * Builds high-craft composite PBR 3D meshes (3-12 parts) for all 5 FTB Remake mod systems.
 * Returns null if `machine.kind` belongs to legacy/base machines handled by `machineMeshes.ts`.
 */
export function buildFtbRemakeMachineMesh(
  machine: PlacedMachine,
  powered: boolean
): THREE.Group | null {
  const kind = machine.kind;
  const g = new THREE.Group();
  const active =
    machine.enabled &&
    (powered ||
      (machine.kineticRpm || 0) > 0 ||
      Boolean(machine.turtleRunning) ||
      (machine.manaStored || 0) > 0 ||
      (machine.redstonePower || 0) > 0);

  // =========================================================================
  // 1. CREATE KINETIC ENGINEERING
  // =========================================================================
  if (kind === 'waterwheel') {
    const oak = pbr('#8c6239', 0.82, 0.05);
    const andesite = pbr('#64748b', 0.65, 0.45);
    const brass = pbr('#d97706', 0.34, 0.82);

    addBox(g, 0.94, 0.16, 0.94, 0, 0.08, 0, andesite);
    const wheel = new THREE.Group();
    wheel.name = 'spinner';
    wheel.position.set(0, 0.56, 0);
    addCyl(wheel, 0.14, 0.14, 0.92, 10, 0, 0, 0, andesite, Math.PI / 2, 0);
    addCyl(wheel, 0.24, 0.24, 0.42, 12, 0, 0, 0, brass, Math.PI / 2, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 0.48), oak);
      paddle.position.set(Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0);
      paddle.rotation.z = a;
      paddle.castShadow = true;
      wheel.add(paddle);
    }
    g.add(wheel);
    return g;
  }

  if (kind === 'windmill_bearing') {
    const stone = pbr('#475569', 0.72, 0.35);
    const brass = pbr('#f59e0b', 0.3, 0.85);
    const sail = pbr('#f1f5f9', 0.88, 0.04);
    const oak = pbr('#78350f', 0.8, 0.06);

    addBox(g, 0.82, 0.54, 0.82, 0, 0.27, 0, stone);
    addBox(g, 0.64, 0.18, 0.64, 0, 0.63, 0, brass);
    const rotor = new THREE.Group();
    rotor.name = 'spinner';
    rotor.position.set(0, 0.82, 0);
    addCyl(rotor, 0.16, 0.16, 0.24, 10, 0, 0, 0, oak);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const arm = new THREE.Group();
      arm.rotation.y = a;
      addBox(arm, 0.92, 0.06, 0.08, 0.46, 0.04, 0, oak);
      addBox(arm, 0.78, 0.03, 0.24, 0.5, 0.06, 0.12, sail);
      rotor.add(arm);
    }
    g.add(rotor);
    return g;
  }

  if (kind === 'kinetic_shaft') {
    const andesite = pbr('#94a3b8', 0.5, 0.58);
    const collar = pbr('#475569', 0.6, 0.45);
    addBox(g, 0.32, 0.14, 0.32, 0, 0.07, 0, collar);
    const shaft = new THREE.Group();
    shaft.name = 'spinner';
    shaft.position.set(0, 0.5, 0);
    addCyl(shaft, 0.12, 0.12, 0.98, 8, 0, 0, 0, andesite, 0, Math.PI / 2);
    addCyl(shaft, 0.12, 0.12, 0.98, 8, 0, 0, 0, andesite, Math.PI / 2, 0);
    addBox(shaft, 0.28, 0.28, 0.28, 0, 0, 0, collar);
    g.add(shaft);
    return g;
  }

  if (kind === 'cogwheel') {
    const brass = pbr('#d97706', 0.32, 0.82);
    const oak = pbr('#92400e', 0.75, 0.08);
    const steel = pbr('#64748b', 0.48, 0.62);
    addBox(g, 0.34, 0.14, 0.34, 0, 0.07, 0, steel);
    const cog = new THREE.Group();
    cog.name = 'spinner';
    cog.position.set(0, 0.5, 0);
    addCyl(cog, 0.11, 0.11, 0.92, 8, 0, 0, 0, steel);
    addCyl(cog, 0.36, 0.36, 0.16, 14, 0, 0, 0, oak);
    addCyl(cog, 0.22, 0.22, 0.2, 12, 0, 0, 0, brass);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.12), brass);
      tooth.position.set(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4);
      tooth.rotation.y = -a;
      cog.add(tooth);
    }
    g.add(cog);
    return g;
  }

  if (kind === 'gearbox') {
    const casing = pbr('#78350f', 0.72, 0.18);
    const trim = pbr('#d97706', 0.35, 0.78);
    const hub = pbr('#94a3b8', 0.45, 0.6);
    addBox(g, 0.86, 0.86, 0.86, 0, 0.43, 0, casing);
    addBox(g, 0.92, 0.12, 0.92, 0, 0.06, 0, trim);
    addBox(g, 0.92, 0.12, 0.92, 0, 0.84, 0, trim);
    const cross = new THREE.Group();
    cross.name = 'spinner';
    cross.position.set(0, 0.45, 0);
    addCyl(cross, 0.12, 0.12, 0.98, 8, 0, 0, 0, hub, 0, Math.PI / 2);
    addCyl(cross, 0.12, 0.12, 0.98, 8, 0, 0, 0, hub, Math.PI / 2, 0);
    g.add(cross);
    return g;
  }

  if (kind === 'mechanical_press') {
    const frame = pbr('#475569', 0.56, 0.55);
    const brass = pbr('#d97706', 0.32, 0.82);
    const iron = pbr('#cbd5e1', 0.36, 0.78);
    const anvil = pbr('#1e293b', 0.62, 0.6);
    addBox(g, 0.92, 0.18, 0.92, 0, 0.09, 0, anvil);
    addBox(g, 0.16, 0.84, 0.84, -0.38, 0.52, 0, frame);
    addBox(g, 0.16, 0.84, 0.84, 0.38, 0.52, 0, frame);
    addBox(g, 0.92, 0.22, 0.88, 0, 0.9, 0, brass);
    const piston = new THREE.Group();
    piston.name = 'bobber';
    piston.position.set(0, 0.65, 0);
    addCyl(piston, 0.1, 0.1, 0.44, 8, 0, 0.12, 0, iron);
    addBox(piston, 0.54, 0.16, 0.54, 0, -0.14, 0, iron);
    g.add(piston);
    return g;
  }

  if (kind === 'mechanical_mixer') {
    const basin = pbr('#334155', 0.58, 0.62);
    const brass = pbr('#f59e0b', 0.32, 0.82);
    const steel = pbr('#e2e8f0', 0.3, 0.85);
    addBox(g, 0.86, 0.34, 0.86, 0, 0.17, 0, basin);
    addBox(g, 0.14, 0.72, 0.14, -0.36, 0.54, -0.36, brass);
    addBox(g, 0.14, 0.72, 0.14, 0.36, 0.54, 0.36, brass);
    addBox(g, 0.84, 0.18, 0.84, 0, 0.92, 0, brass);
    const whisk = new THREE.Group();
    whisk.name = 'spinner';
    whisk.position.set(0, 0.52, 0);
    addCyl(whisk, 0.07, 0.07, 0.58, 8, 0, 0.06, 0, steel);
    addBox(whisk, 0.42, 0.08, 0.06, 0, -0.18, 0, steel);
    addBox(whisk, 0.06, 0.08, 0.42, 0, -0.18, 0, steel);
    g.add(whisk);
    return g;
  }

  if (kind === 'mechanical_belt') {
    const rubber = pbr('#1e293b', 0.86, 0.08);
    const trim = pbr('#64748b', 0.5, 0.6);
    const brass = pbr('#d97706', 0.34, 0.8);
    addBox(g, 0.98, 0.24, 0.78, 0, 0.24, 0, rubber);
    addBox(g, 0.98, 0.1, 0.86, 0, 0.12, 0, trim);
    const roller = new THREE.Group();
    roller.name = 'spinner';
    roller.position.set(0, 0.24, 0);
    addCyl(roller, 0.13, 0.13, 0.84, 10, -0.36, 0, 0, brass, Math.PI / 2, 0);
    addCyl(roller, 0.13, 0.13, 0.84, 10, 0.36, 0, 0, brass, Math.PI / 2, 0);
    g.add(roller);
    return g;
  }

  if (kind === 'deployer') {
    const brass = pbr('#d97706', 0.32, 0.82);
    const wood = pbr('#78350f', 0.74, 0.12);
    const hand = pbr('#fbbf24', 0.38, 0.75);
    addBox(g, 0.86, 0.58, 0.86, 0, 0.29, 0, wood);
    addBox(g, 0.9, 0.16, 0.9, 0, 0.6, 0, brass);
    const arm = new THREE.Group();
    arm.name = 'bobber';
    arm.position.set(0, 0.76, 0);
    addCyl(arm, 0.09, 0.09, 0.28, 8, 0, 0, 0, brass);
    addBox(arm, 0.32, 0.12, 0.32, 0, 0.16, 0, hand);
    g.add(arm);
    return g;
  }

  if (kind === 'kinetic_alternator') {
    const slate = pbr('#334155', 0.52, 0.6);
    const copper = pbr(
      '#ea580c',
      0.34,
      0.85,
      active ? '#f97316' : undefined,
      active ? 0.55 : 0
    );
    const brass = pbr('#eab308', 0.32, 0.82);
    addBox(g, 0.92, 0.22, 0.92, 0, 0.11, 0, slate);
    addBox(g, 0.88, 0.22, 0.88, 0, 0.86, 0, slate);
    const coil = new THREE.Group();
    coil.name = 'spinner';
    coil.position.set(0, 0.5, 0);
    addCyl(coil, 0.34, 0.34, 0.52, 12, 0, 0, 0, copper);
    addBox(coil, 0.78, 0.12, 0.16, 0, 0, 0, brass);
    addBox(coil, 0.16, 0.12, 0.78, 0, 0, 0, brass);
    g.add(coil);
    return g;
  }

  // =========================================================================
  // 2. DEEP AE2 CHANNELS, BUSES & CRAFTING CPUS
  // =========================================================================
  if (kind === 'me_glass_cable' || kind === 'me_dense_cable') {
    const isDense = kind === 'me_dense_cable';
    const r = isDense ? 0.24 : 0.13;
    const jacket = pbr('#1e1b4b', 0.35, 0.45);
    const core = pbr(
      isDense ? '#a855f7' : '#818cf8',
      0.22,
      0.3,
      active ? (isDense ? '#c084fc' : '#38bdf8') : '#4c1d95',
      active ? 0.9 : 0.2
    );
    addBox(g, r * 2.1, r * 2.1, r * 2.1, 0, 0.5, 0, jacket);
    addBox(g, 0.98, r, r, 0, 0.5, 0, core);
    addBox(g, r, r, 0.98, 0, 0.5, 0, core);
    if (isDense) {
      addBox(g, r, 0.92, r, 0, 0.5, 0, core);
    }
    return g;
  }

  if (
    kind === 'me_import_bus' ||
    kind === 'me_export_bus' ||
    kind === 'me_storage_bus' ||
    kind === 'me_interface'
  ) {
    const hull = pbr('#1e293b', 0.46, 0.64);
    const accentHex =
      kind === 'me_import_bus'
        ? '#22c55e'
        : kind === 'me_export_bus'
          ? '#f97316'
          : kind === 'me_storage_bus'
            ? '#eab308'
            : '#38bdf8';
    const accent = pbr(accentHex, 0.25, 0.45, active ? accentHex : undefined, active ? 0.75 : 0);
    addBox(g, 0.86, 0.86, 0.86, 0, 0.43, 0, hull);
    addBox(g, 0.62, 0.62, 0.92, 0, 0.45, 0, accent);
    addBox(g, 0.92, 0.62, 0.62, 0, 0.45, 0, accent);
    addBox(g, 0.44, 0.14, 0.44, 0, 0.92, 0, accent);
    return g;
  }

  if (kind === 'me_crafting_cpu' || kind === 'me_coprocessor') {
    const isCo = kind === 'me_coprocessor';
    const chassis = pbr('#0f172a', 0.4, 0.72);
    const frame = pbr('#475569', 0.45, 0.65);
    const ledHex = isCo ? '#a855f7' : '#22d3ee';
    const led = pbr(ledHex, 0.18, 0.35, ledHex, active ? 1.15 : 0.3);
    addBox(g, 0.92, 0.92, 0.92, 0, 0.46, 0, chassis);
    addBox(g, 0.96, 0.12, 0.96, 0, 0.08, 0, frame);
    addBox(g, 0.96, 0.12, 0.96, 0, 0.88, 0, frame);
    for (let row = 0; row < 3; row++) {
      addBox(g, 0.7, 0.1, 0.95, 0, 0.28 + row * 0.2, 0, led);
      addBox(g, 0.95, 0.1, 0.7, 0, 0.28 + row * 0.2, 0, led);
    }
    return g;
  }

  // =========================================================================
  // 3. BOTANIA & ARCANE MAGIC-TECH
  // =========================================================================
  if (kind === 'mana_pool') {
    const livingrock = pbr('#e7e5e4', 0.78, 0.08);
    const trim = pbr('#a8a29e', 0.7, 0.12);
    const fillRatio = Math.max(0.06, Math.min(1, (machine.manaStored || 0) / 100000));
    const manaMat = pbr('#06b6d4', 0.15, 0.2, '#22d3ee', 0.95);
    addBox(g, 0.94, 0.18, 0.94, 0, 0.09, 0, trim);
    addBox(g, 0.94, 0.38, 0.14, 0, 0.34, -0.4, livingrock);
    addBox(g, 0.94, 0.38, 0.14, 0, 0.34, 0.4, livingrock);
    addBox(g, 0.14, 0.38, 0.68, -0.4, 0.34, 0, livingrock);
    addBox(g, 0.14, 0.38, 0.68, 0.4, 0.34, 0, livingrock);
    addBox(g, 0.66, 0.08 + fillRatio * 0.26, 0.66, 0, 0.22 + fillRatio * 0.12, 0, manaMat, 'bobber');
    return g;
  }

  if (kind === 'mana_spreader') {
    const livingwood = pbr('#78350f', 0.72, 0.08);
    const gold = pbr('#eab308', 0.28, 0.85);
    const core = pbr('#22d3ee', 0.15, 0.25, '#06b6d4', active ? 1.1 : 0.4);
    addBox(g, 0.42, 0.26, 0.42, 0, 0.13, 0, livingwood);
    addBox(g, 0.64, 0.56, 0.64, 0, 0.56, 0, livingwood);
    addBox(g, 0.68, 0.1, 0.68, 0, 0.84, 0, gold);
    addBox(g, 0.32, 0.32, 0.72, 0, 0.56, 0, core);
    return g;
  }

  if (
    kind === 'pure_daisy' ||
    kind === 'endoflame' ||
    kind === 'hydroangeas' ||
    kind === 'thermalily' ||
    kind === 'rosa_arcana'
  ) {
    const pot = pbr('#57534e', 0.84, 0.05);
    const stem = pbr('#15803d', 0.78, 0.05);
    const petalColor =
      kind === 'pure_daisy'
        ? '#f8fafc'
        : kind === 'endoflame'
          ? '#f97316'
          : kind === 'hydroangeas'
            ? '#38bdf8'
            : kind === 'thermalily'
              ? '#ef4444'
              : '#ec4899';
    const petal = pbr(petalColor, 0.38, 0.12, petalColor, active ? 0.65 : 0.22);
    const center = pbr('#fde047', 0.25, 0.2, '#facc15', 0.85);
    addCyl(g, 0.3, 0.24, 0.22, 8, 0, 0.11, 0, pot);
    addCyl(g, 0.05, 0.06, 0.46, 6, 0, 0.42, 0, stem);
    const bloom = new THREE.Group();
    bloom.name = 'bobber';
    bloom.position.set(0, 0.72, 0);
    addBox(bloom, 0.2, 0.14, 0.2, 0, 0, 0, center);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.28), petal);
      p.position.set(Math.cos(a) * 0.22, 0.02, Math.sin(a) * 0.22);
      p.rotation.y = -a;
      bloom.add(p);
    }
    g.add(bloom);
    return g;
  }

  if (kind === 'botania_runic_altar' || kind === 'terrasteel_plate') {
    const isTerra = kind === 'terrasteel_plate';
    const base = pbr(isTerra ? '#1e3a8a' : '#e7e5e4', 0.6, 0.25);
    const glyphHex = isTerra ? '#22c55e' : '#38bdf8';
    const glyph = pbr(glyphHex, 0.2, 0.5, glyphHex, 0.9);
    addBox(g, 0.9, 0.22, 0.9, 0, 0.11, 0, base);
    if (!isTerra) {
      addCyl(g, 0.24, 0.3, 0.4, 8, 0, 0.42, 0, base);
      addBox(g, 0.78, 0.16, 0.78, 0, 0.68, 0, base);
    } else {
      addBox(g, 0.74, 0.12, 0.74, 0, 0.26, 0, glyph);
    }
    const ring = new THREE.Group();
    ring.name = 'spinner';
    ring.position.set(0, isTerra ? 0.58 : 0.94, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      addBox(ring, 0.14, 0.14, 0.14, Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32, glyph);
    }
    g.add(ring);
    return g;
  }

  if (kind === 'mana_fluxfield') {
    const rock = pbr('#d6d3d1', 0.65, 0.18);
    const mana = pbr('#06b6d4', 0.22, 0.4, '#22d3ee', active ? 1.0 : 0.35);
    const flux = pbr('#ef4444', 0.3, 0.7, '#f43f5e', active ? 0.85 : 0.2);
    addBox(g, 0.88, 0.88, 0.88, 0, 0.44, 0, rock);
    const core = new THREE.Group();
    core.name = 'spinner';
    core.position.set(0, 0.46, 0);
    addBox(core, 0.94, 0.28, 0.28, 0, 0, 0, mana);
    addBox(core, 0.28, 0.28, 0.94, 0, 0, 0, flux);
    g.add(core);
    return g;
  }

  // =========================================================================
  // 4. 3D MULTIBLOCK REACTORS & PRESSURIZED FLUID PIPES
  // =========================================================================
  if (kind === 'reactor_casing') {
    const hull = pbr('#1e293b', 0.52, 0.72);
    const rivet = pbr('#475569', 0.42, 0.78);
    addBox(g, 0.98, 0.98, 0.98, 0, 0.49, 0, hull);
    addBox(g, 1.0, 0.12, 1.0, 0, 0.06, 0, rivet);
    addBox(g, 1.0, 0.12, 1.0, 0, 0.92, 0, rivet);
    return g;
  }

  if (kind === 'reactor_fuel_rod') {
    const cap = pbr('#334155', 0.48, 0.74);
    const fuel = pbr('#eab308', 0.22, 0.35, '#facc15', 1.15);
    const glass = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.34,
    });
    addBox(g, 0.94, 0.14, 0.94, 0, 0.07, 0, cap);
    addBox(g, 0.94, 0.14, 0.94, 0, 0.93, 0, cap);
    addCyl(g, 0.24, 0.24, 0.78, 12, 0, 0.5, 0, fuel);
    addBox(g, 0.84, 0.76, 0.84, 0, 0.5, 0, glass);
    return g;
  }

  if (kind === 'reactor_control_rod') {
    const hull = pbr('#1e293b', 0.5, 0.72);
    const graphite = pbr('#0f172a', 0.68, 0.45);
    const indicator = pbr('#f59e0b', 0.3, 0.6, '#fbbf24', 0.7);
    addBox(g, 0.96, 0.72, 0.96, 0, 0.36, 0, hull);
    addCyl(g, 0.26, 0.26, 0.28, 10, 0, 0.82, 0, graphite);
    addCyl(g, 0.12, 0.12, 0.16, 8, 0, 0.98, 0, indicator);
    return g;
  }

  if (kind === 'reactor_coolant_port' || kind === 'reactor_controller') {
    const isCtrl = kind === 'reactor_controller';
    const hull = pbr('#1e293b', 0.48, 0.72);
    const screenHex = isCtrl ? (machine.reactorValid ? '#22c55e' : '#f59e0b') : '#38bdf8';
    const screen = pbr(screenHex, 0.2, 0.4, screenHex, active ? 1.05 : 0.4);
    const valve = pbr('#cbd5e1', 0.35, 0.8);
    addBox(g, 0.96, 0.96, 0.96, 0, 0.48, 0, hull);
    addBox(g, 0.68, 0.44, 0.99, 0, 0.54, 0, screen);
    addBox(g, 0.99, 0.44, 0.68, 0, 0.54, 0, screen);
    if (!isCtrl) {
      addCyl(g, 0.18, 0.18, 0.2, 10, 0, 1.0, 0, valve);
    }
    return g;
  }

  if (kind === 'pressurized_fluid_pipe') {
    const fluidMeta = machine.fluidKind ? FLUID_DISPLAY_META[machine.fluidKind] : null;
    const flange = pbr('#b45309', 0.38, 0.78);
    const fluidCore = pbr(
      fluidMeta ? fluidMeta.color : '#64748b',
      0.22,
      0.2,
      fluidMeta ? fluidMeta.accent : undefined,
      fluidMeta && (machine.fluidMb || 0) > 0 ? 0.65 : 0
    );
    addBox(g, 0.34, 0.34, 0.34, 0, 0.5, 0, flange);
    addCyl(g, 0.14, 0.14, 0.98, 10, 0, 0.5, 0, fluidCore, 0, Math.PI / 2);
    addCyl(g, 0.14, 0.14, 0.98, 10, 0, 0.5, 0, fluidCore, Math.PI / 2, 0);
    return g;
  }

  if (kind === 'fluid_tank') {
    const steel = pbr('#334155', 0.45, 0.74);
    const glass = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.14,
      metalness: 0.1,
      transparent: true,
      opacity: 0.28,
    });
    const fluidMeta = machine.fluidKind ? FLUID_DISPLAY_META[machine.fluidKind] : null;
    const fill = Math.max(0, Math.min(1, (machine.fluidMb || 0) / (machine.maxFluidMb || 64000)));
    addBox(g, 0.92, 0.12, 0.92, 0, 0.06, 0, steel);
    addBox(g, 0.92, 0.12, 0.92, 0, 0.92, 0, steel);
    for (const [sx, sz] of [
      [-0.38, -0.38],
      [0.38, -0.38],
      [-0.38, 0.38],
      [0.38, 0.38],
    ]) {
      addBox(g, 0.1, 0.84, 0.1, sx, 0.5, sz, steel);
    }
    addBox(g, 0.78, 0.78, 0.78, 0, 0.5, 0, glass);
    if (fluidMeta && fill > 0.01) {
      const fluidMat = pbr(fluidMeta.color, 0.18, 0.15, fluidMeta.accent, 0.55);
      const h = Math.max(0.08, fill * 0.74);
      addBox(g, 0.68, h, 0.68, 0, 0.12 + h * 0.5, 0, fluidMat);
    }
    return g;
  }

  // =========================================================================
  // 5. COMPUTERCRAFT PROGRAMMABLE TURTLES & REDSTONE LOGIC
  // =========================================================================
  if (
    kind === 'mining_turtle' ||
    kind === 'farming_turtle' ||
    kind === 'builder_turtle' ||
    kind === 'crafter_turtle'
  ) {
    const shellHex =
      kind === 'mining_turtle'
        ? '#eab308'
        : kind === 'farming_turtle'
          ? '#22c55e'
          : kind === 'builder_turtle'
            ? '#f97316'
            : '#38bdf8';
    const shell = pbr(shellHex, 0.34, 0.74);
    const chassis = pbr('#334155', 0.5, 0.62);
    const visor = pbr(
      '#052e16',
      0.16,
      0.3,
      machine.turtleRunning ? '#22c55e' : '#065f46',
      machine.turtleRunning ? 1.15 : 0.35
    );
    const toolMat = pbr(kind === 'mining_turtle' ? '#22d3ee' : '#cbd5e1', 0.25, 0.85);

    const bot = new THREE.Group();
    bot.name = machine.turtleRunning ? 'bobber' : 'turtle_idle';
    bot.position.set(0, 0.44, 0);
    bot.rotation.y = FACING_ROT_Y[machine.turtleFacing || 'N'];
    addBox(bot, 0.68, 0.56, 0.68, 0, 0, 0, shell);
    addBox(bot, 0.54, 0.34, 0.08, 0, 0.02, 0.34, visor);
    addBox(bot, 0.44, 0.38, 0.16, 0, -0.02, -0.38, chassis);
    addBox(bot, 0.12, 0.12, 0.44, -0.36, -0.22, 0, chassis);
    addBox(bot, 0.12, 0.12, 0.44, 0.36, -0.22, 0, chassis);
    // Side tool blade (pickaxe / hoe / trowel / craft table arm)
    addBox(bot, 0.1, 0.42, 0.14, 0.4, 0.04, 0.18, toolMat);
    addBox(bot, 0.1, 0.12, 0.32, 0.4, 0.24, 0.24, toolMat);
    g.add(bot);
    return g;
  }

  if (
    kind === 'redstone_repeater' ||
    kind === 'redstone_comparator' ||
    kind === 'redstone_clock' ||
    kind === 'wireless_redstone_tx' ||
    kind === 'wireless_redstone_rx'
  ) {
    const slab = pbr('#64748b', 0.78, 0.18);
    const activeRed = (machine.redstonePower || 0) > 0;
    const redMat = pbr(
      activeRed ? '#ef4444' : '#7f1d1d',
      0.3,
      0.25,
      activeRed ? '#ff3b3b' : undefined,
      activeRed ? 1.25 : 0
    );
    const quartz = pbr('#e2e8f0', 0.35, 0.25);

    addBox(g, 0.92, 0.16, 0.92, 0, 0.08, 0, slab);
    if (kind === 'wireless_redstone_tx' || kind === 'wireless_redstone_rx') {
      const isTx = kind === 'wireless_redstone_tx';
      const tower = pbr(isTx ? '#334155' : '#1e293b', 0.46, 0.7);
      const pearlHex = isTx ? '#ef4444' : '#38bdf8';
      const pearl = pbr(pearlHex, 0.18, 0.4, pearlHex, activeRed ? 1.3 : 0.35);
      addCyl(g, 0.08, 0.14, 0.54, 8, 0, 0.42, 0, tower);
      addBox(g, 0.26, 0.26, 0.26, 0, 0.78, 0, pearl, 'bobber');
    } else if (kind === 'redstone_clock') {
      addBox(g, 0.56, 0.14, 0.56, 0, 0.22, 0, redMat);
      addCyl(g, 0.07, 0.07, 0.28, 6, -0.22, 0.34, -0.22, redMat);
      addCyl(g, 0.07, 0.07, 0.28, 6, 0.22, 0.34, 0.22, redMat);
    } else {
      addBox(g, 0.14, 0.06, 0.62, 0, 0.18, 0, redMat);
      addCyl(g, 0.07, 0.07, 0.32, 6, -0.2, 0.3, -0.18, redMat);
      addCyl(g, 0.07, 0.07, 0.32, 6, 0.2, 0.3, -0.18, redMat);
      if (kind === 'redstone_comparator') {
        addBox(g, 0.16, 0.22, 0.16, 0, 0.26, 0.24, quartz);
      }
    }
    return g;
  }

  return null;
}
