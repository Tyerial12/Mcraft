import * as THREE from 'three';
import { CLAIM_SIZE, getClaimDimensions } from '../claims';
import { normalizeMachineKind } from '../powerGrid';
import type { TownSafeZone } from '../safeZones';
import type {
  ArmorTier,
  BackEquipmentKind,
  BossId,
  CharacterAppearance,
  GuardTierId,
  HiredGuard,
  HiredWorker,
  LandClaim12x12,
  PassiveAnimalKind,
  PickaxeTier,
  PlacedMachine,
  RegularHostileMobKind,
  ResourceItemId,
  WeaponTier,
  WorkerTask,
  WorldVoxelDelta,
} from '../../types/game';
import { getArmorVisualPalette, type ArmorVisualPalette } from '../../data/armorSetsData';
import { getWeaponVisualPalette } from '../../data/weaponsData';
import { ITEMS } from '../../data/catalog';
import { getEquipmentItemSpec } from '../../data/equipmentSlots';
import { buildFtbRemakeMachineMesh } from './ftbRemakeMeshes';

/**
 * Shared GPU geometries and materials tracked in SHARED_RESOURCES so disposeObject3D()
 * frees all dynamic per-instance geometries/materials without touching shared pools.
 */
const SHARED_RESOURCES = new WeakSet<THREE.BufferGeometry | THREE.Material>();

function sharedGeo<T extends THREE.BufferGeometry>(geo: T): T {
  SHARED_RESOURCES.add(geo);
  return geo;
}

function sharedMat<T extends THREE.Material>(mat: T): T {
  SHARED_RESOURCES.add(mat);
  return mat;
}

export function disposeObject3D(root: THREE.Object3D): void {
  const disposeMat = (m: THREE.Material) => {
    if (!m || SHARED_RESOURCES.has(m)) return;
    const mapped = m as THREE.MeshBasicMaterial | THREE.SpriteMaterial;
    if (mapped.map instanceof THREE.CanvasTexture) {
      mapped.map.dispose();
    }
    m.dispose();
  };
  root.traverse((obj) => {
    if (obj instanceof THREE.InstancedMesh) {
      obj.dispose();
    }
    const mesh = obj as THREE.Mesh | THREE.Line | THREE.LineSegments | THREE.Sprite;
    if (!(obj instanceof THREE.Sprite) && mesh.geometry && !SHARED_RESOURCES.has(mesh.geometry)) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      for (const m of mat) {
        disposeMat(m);
      }
    } else if (mat) {
      disposeMat(mat);
    }
  });
}

export function clearGroupAndDispose(group: THREE.Group): void {
  for (let i = group.children.length - 1; i >= 0; i--) {
    const child = group.children[i];
    disposeObject3D(child);
    group.remove(child);
  }
}

// --- Shared Unit Geometries ---
const UNIT_BOX_GEO = sharedGeo(new THREE.BoxGeometry(1, 1, 1));
const UNIT_CYL_8_GEO = sharedGeo(new THREE.CylinderGeometry(1, 1, 1, 8));
const UNIT_CYL_10_GEO = sharedGeo(new THREE.CylinderGeometry(1, 1, 1, 10));
const UNIT_CONE_6_GEO = sharedGeo(new THREE.ConeGeometry(1, 1, 6));
const UNIT_OCTA_GEO = sharedGeo(new THREE.OctahedronGeometry(1, 0));
const UNIT_PLANE_GEO = sharedGeo(new THREE.PlaneGeometry(1, 1));

// --- Shared FTB Industrial Materials ---
const invisibleHitMat = sharedMat(new THREE.MeshBasicMaterial({ visible: false }));
const darkSteelMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#1e2633', roughness: 0.42, metalness: 0.78 }));
const lightSteelMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#8e9bae', roughness: 0.32, metalness: 0.8 }));
const copperMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#c25e2e', roughness: 0.35, metalness: 0.74 }));
const forestryGreenMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.45, metalness: 0.4 }));
const firewoodTimberMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#854d27', roughness: 0.8, metalness: 0.08 }));
const powahRedMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.4,
  })
);
const warningAmberMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#d97706',
    emissiveIntensity: 0.75,
    roughness: 0.3,
    metalness: 0.2,
  })
);
const unpoweredAmberMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#473c2e',
    roughness: 0.7,
    metalness: 0.2,
  })
);
const furnaceGlowMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#fb923c',
    emissive: '#ea580c',
    emissiveIntensity: 1.25,
    roughness: 0.25,
  })
);
const furnaceOffMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#1b1f27',
    roughness: 0.9,
    metalness: 0.1,
  })
);
const ae2CyanGlowMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#22d3ee',
    emissive: '#06b6d4',
    emissiveIntensity: 1.05,
  })
);
const nuclearGreenGlowMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#4ade80',
    emissive: '#22c55e',
    emissiveIntensity: 1.15,
    roughness: 0.22,
    metalness: 0.35,
  })
);
const waterFluidMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#0284c7',
    emissive: '#0369a1',
    emissiveIntensity: 0.55,
    roughness: 0.14,
    metalness: 0.15,
  })
);
const steamFluidMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    emissive: '#bae6fd',
    emissiveIntensity: 0.75,
    roughness: 0.35,
  })
);
const witchWaterMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#7c3aed',
    emissive: '#6d28d9',
    emissiveIntensity: 0.9,
    roughness: 0.18,
    metalness: 0.2,
  })
);
const creativeGoldMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    emissive: '#d97706',
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.9,
  })
);
const antimatterMagentaMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#ec4899',
    emissive: '#db2777',
    emissiveIntensity: 1.2,
    roughness: 0.18,
    metalness: 0.45,
  })
);
const stoneMasonryMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#64748b',
    roughness: 0.85,
    metalness: 0.08,
  })
);
const compostDirtMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#6b4226',
    roughness: 0.92,
    metalness: 0.04,
  })
);
const terracottaMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#b45309',
    roughness: 0.78,
    metalness: 0.05,
  })
);
const ae2PurpleGlowMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#a855f7',
    emissive: '#9333ea',
    emissiveIntensity: 0.95,
    roughness: 0.22,
  })
);
const terminalScreenOff = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#142029',
    roughness: 0.5,
  })
);
const solarCellOnMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#1d4ed8',
    emissive: '#0284c7',
    emissiveIntensity: 0.42,
    roughness: 0.16,
    metalness: 0.72,
  })
);
const solarCellDimMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#172554',
    roughness: 0.28,
    metalness: 0.62,
  })
);
const claimOwnedCrystalMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#10b981',
    emissive: '#059669',
    emissiveIntensity: 0.95,
    roughness: 0.2,
    metalness: 0.3,
  })
);
const claimLockedCrystalMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 0.95,
    roughness: 0.2,
    metalness: 0.3,
  })
);

// Bundled Ender IO Universal Conduit Materials (FE Red/Amber + ME Cyan + Item Emerald)
const conduitFeOnMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#ea580c',
    emissiveIntensity: 0.85,
    roughness: 0.3,
    metalness: 0.6,
  })
);
const conduitMeOnMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.5,
  })
);
const conduitItemMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#10b981',
    emissive: '#059669',
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.5,
  })
);
const cableIdleMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#475569',
    roughness: 0.55,
    metalness: 0.65,
  })
);

// Augment Badge Materials
const augSpeedMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 0.9 })
);
const augYieldMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#10b981', emissive: '#059669', emissiveIntensity: 0.9 })
);
const augCoilMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#d97706', emissiveIntensity: 0.9 })
);
const augMeMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.9 })
);

const charEyeMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4 }));

// Shared Mob Materials
const golemBodyMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#3f2e2b', roughness: 0.82, metalness: 0.3 })
);
const golemTrimMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.75, metalness: 0.45 })
);
const stalkerBodyMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#2b4c3f', roughness: 0.82, metalness: 0.1 })
);
const stalkerShirtMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.85, metalness: 0.08 })
);
const stalkerPantsMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#312e81', roughness: 0.85, metalness: 0.08 })
);
const golemEyeMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#f97316',
    emissive: '#ea580c',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  })
);
const stalkerEyeMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  })
);
// Biome-Exclusive Hostile Mob PBR Materials (varied roughness & metalness per Three.js studio standards)
const iceWraithRobeMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.72, metalness: 0.12 })
);
const iceWraithCrystalMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#7dd3fc',
    emissive: '#0284c7',
    emissiveIntensity: 0.65,
    roughness: 0.18,
    metalness: 0.48,
  })
);
const iceWraithEyeMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    emissive: '#38bdf8',
    emissiveIntensity: 1.65,
    roughness: 0.12,
  })
);
const sandCreeperBodyMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#d4b876', roughness: 0.9, metalness: 0.04 })
);
const sandCreeperCamoMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#7b9a47', roughness: 0.84, metalness: 0.06 })
);
const sandCreeperEyeMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#a3e635',
    emissive: '#65a30d',
    emissiveIntensity: 1.45,
    roughness: 0.2,
  })
);
const sandCreeperMouthMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.95 })
);
const canyonHuskSkinMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#a85a3a', roughness: 0.88, metalness: 0.08 })
);
const canyonHuskWrapMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#d6bfa0', roughness: 0.92, metalness: 0.04 })
);
const canyonHuskArmorMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.36, metalness: 0.68 })
);
const shadowStalkerBodyMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#1e1b2e', roughness: 0.78, metalness: 0.18 })
);
const shadowStalkerCloakMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#3b1d5e', roughness: 0.86, metalness: 0.1 })
);
const shadowStalkerEyeMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#e879f9',
    emissive: '#a855f7',
    emissiveIntensity: 1.6,
    roughness: 0.15,
  })
);
// Authentic Minecraft Hostile Mob PBR Materials
const mcCreeperGreenMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#4ea832', roughness: 0.86, metalness: 0.04 })
);
const mcCreeperDarkMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#2c6d1b', roughness: 0.9, metalness: 0.04 })
);
const mcCreeperSwellMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    emissive: '#ffffff',
    emissiveIntensity: 1.5,
    roughness: 0.3,
  })
);
const mcZombieSkinMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#5c8c42', roughness: 0.85, metalness: 0.05 })
);
const mcZombieShirtMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#0e7490', roughness: 0.88, metalness: 0.05 })
);
const mcZombiePantsMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#3730a3', roughness: 0.88, metalness: 0.05 })
);
const mcSkeletonBoneMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.72, metalness: 0.08 })
);
const mcSkeletonDarkMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85, metalness: 0.12 })
);
const mcSpiderBodyMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#27242b', roughness: 0.84, metalness: 0.14 })
);
const mcEndermanBodyMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#111015', roughness: 0.78, metalness: 0.15 })
);
const mcBlazeCoreMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#f59e0b',
    emissiveIntensity: 1.35,
    roughness: 0.28,
    metalness: 0.2,
  })
);
const mcWitherBodyMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.76, metalness: 0.25 })
);
const mcDragonScaleMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.45, metalness: 0.42 })
);
const mcDragonWingMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#2e1065',
    emissive: '#581c87',
    emissiveIntensity: 0.35,
    roughness: 0.6,
    metalness: 0.15,
    side: THREE.DoubleSide,
  })
);
const mcSearedBrickMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#363942', roughness: 0.82, metalness: 0.18 })
);
const mcEmcGoldMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#d97706',
    emissiveIntensity: 0.65,
    roughness: 0.24,
    metalness: 0.78,
  })
);
const mcEndPortalVortexMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#042f2e',
    emissive: '#14b8a6',
    emissiveIntensity: 1.15,
    roughness: 0.12,
    metalness: 0.5,
  })
);
const mobHurtFlashMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#ff3b3b',
    emissive: '#dc2626',
    emissiveIntensity: 1.15,
    roughness: 0.35,
  })
);
const mobSunburnFlashMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#fb923c',
    emissive: '#ea580c',
    emissiveIntensity: 1.35,
    roughness: 0.3,
  })
);
const mobFireOuterMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#f97316',
    emissive: '#ea580c',
    emissiveIntensity: 1.85,
    roughness: 0.25,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
  })
);
const mobFireInnerMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#facc15',
    emissiveIntensity: 2.1,
    roughness: 0.2,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  })
);
const mobHpBgMat = sharedMat(
  new THREE.MeshBasicMaterial({ color: '#090d14', transparent: true, opacity: 0.82 })
);
const mobHpGreenMat = sharedMat(new THREE.MeshBasicMaterial({ color: '#22c55e' }));
const mobHpAmberMat = sharedMat(new THREE.MeshBasicMaterial({ color: '#f59e0b' }));
const mobHpRedMat = sharedMat(new THREE.MeshBasicMaterial({ color: '#ef4444' }));

// Shared 12x12 Claim Border Materials
const claimLineOwnedMat = sharedMat(
  new THREE.LineBasicMaterial({ color: '#10b981', transparent: true, opacity: 0.95 })
);
const claimLineLockedMat = sharedMat(
  new THREE.LineBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.95 })
);
const claimPostOwnedMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#10b981',
    emissive: '#10b981',
    emissiveIntensity: 0.7,
    roughness: 0.25,
    transparent: true,
    opacity: 0.9,
  })
);
const claimPostLockedMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#ef4444',
    emissiveIntensity: 0.7,
    roughness: 0.25,
    transparent: true,
    opacity: 0.9,
  })
);
const claimWallOwnedMat = sharedMat(
  new THREE.MeshBasicMaterial({
    color: '#10b981',
    transparent: true,
    opacity: 0.1,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
);
const claimWallLockedMat = sharedMat(
  new THREE.MeshBasicMaterial({
    color: '#ef4444',
    transparent: true,
    opacity: 0.1,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
);

// Shared Claim Preview Materials
const previewLineValidMat = sharedMat(
  new THREE.LineBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.9 })
);
const previewLineInvalidMat = sharedMat(
  new THREE.LineBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.9 })
);
const previewWallValidMat = sharedMat(
  new THREE.MeshBasicMaterial({
    color: '#34d399',
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
);
const previewWallInvalidMat = sharedMat(
  new THREE.MeshBasicMaterial({
    color: '#ef4444',
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
);
const previewPostValidMat = sharedMat(
  new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.65 })
);
const previewPostInvalidMat = sharedMat(
  new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.65 })
);

function box(w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(UNIT_BOX_GEO, mat);
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function cyl(
  r: number,
  h: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  highSeg = false
): THREE.Mesh {
  const mesh = new THREE.Mesh(highSeg ? UNIT_CYL_10_GEO : UNIT_CYL_8_GEO, mat);
  mesh.scale.set(r, h, r);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Builds a composite procedural 3D FTB Direwolf20 machine assembly grounded at bottom-center (y = 0..1).
 */
export function buildMachineMesh(
  machine: PlacedMachine,
  powered: boolean,
  isClaimAccessible = true
): THREE.Group {
  const group = new THREE.Group();
  const normKind = normalizeMachineKind(machine.kind);

  group.userData = {
    interactKind: 'machine',
    machineId: machine.id,
    machineKind: normKind,
    blockX: machine.x,
    blockY: machine.y,
    blockZ: machine.z,
  };

  const remakeMesh = buildFtbRemakeMachineMesh(machine, powered);
  if (remakeMesh) {
    group.add(remakeMesh);
    const hitBox = new THREE.Mesh(UNIT_BOX_GEO, invisibleHitMat);
    hitBox.scale.set(0.98, 1.0, 0.98);
    hitBox.position.set(0, 0.5, 0);
    hitBox.userData = group.userData;
    group.add(hitBox);
    group.position.set(machine.x + 0.5, machine.y, machine.z + 0.5);
    return group;
  }

  // Base Mekanism/Thermal dark steel machine chassis plinth
  group.add(box(0.94, 0.14, 0.94, darkSteelMat, 0, 0.07, 0));

  switch (normKind) {
    case 'firewood_splitter': {
      // Saw table bed + timber guides + spinning circular saw blade
      group.add(box(0.86, 0.44, 0.84, copperMat, 0, 0.36, 0));
      group.add(box(0.76, 0.08, 0.74, lightSteelMat, 0, 0.6, 0));
      // Log resting on saw bed
      group.add(box(0.26, 0.24, 0.68, firewoodTimberMat, -0.16, 0.72, 0));
      // Spinning saw blade disc
      const blade = cyl(0.28, 0.05, lightSteelMat, 0.12, 0.74, 0, true);
      blade.rotation.z = Math.PI / 2;
      blade.name = 'spinner';
      group.add(blade);
      group.add(box(0.2, 0.08, 0.2, powered ? warningAmberMat : unpoweredAmberMat, 0.28, 0.66, 0.28));
      break;
    }

    case 'firewood_boiler': {
      const burning = powered && (machine.coalFuelSeconds > 0 || machine.coalBuffer > 0);
      // Firebox base + copper high-pressure steam tank + twin exhaust stacks
      group.add(box(0.86, 0.42, 0.84, darkSteelMat, 0, 0.35, 0));
      group.add(box(0.6, 0.26, 0.08, burning ? furnaceGlowMat : furnaceOffMat, 0, 0.34, 0.4));
      group.add(cyl(0.36, 0.44, copperMat, 0, 0.76, 0, true));
      group.add(cyl(0.1, 0.35, darkSteelMat, -0.22, 1.02, -0.2));
      group.add(cyl(0.1, 0.35, darkSteelMat, 0.22, 1.02, -0.2));
      // Stacked firewood bundle on side rack
      group.add(box(0.16, 0.22, 0.48, firewoodTimberMat, 0.44, 0.32, 0));
      break;
    }

    case 'forestry_multifarm': {
      // Forestry green farm gearbox casing + central miniature arboretum tree + rotating harvester arm
      group.add(box(0.88, 0.42, 0.88, forestryGreenMat, 0, 0.35, 0));
      group.add(box(0.92, 0.08, 0.92, copperMat, 0, 0.56, 0));
      // Miniature sapling trunk & canopy
      group.add(box(0.18, 0.38, 0.18, firewoodTimberMat, 0, 0.76, 0));
      group.add(box(0.46, 0.26, 0.46, forestryGreenMat, 0, 1.0, 0));
      const arm = box(0.76, 0.06, 0.1, lightSteelMat, 0, 0.68, 0);
      arm.name = 'spinner';
      group.add(arm);
      break;
    }

    case 'solar_array': {
      // Composite Photovoltaic Solar Panel Array: base junction box, mast, tilted frame, cell grid & power LED
      group.add(box(0.56, 0.24, 0.56, darkSteelMat, 0, 0.26, 0));
      group.add(cyl(0.1, 0.46, lightSteelMat, 0, 0.56, 0));
      group.add(box(0.28, 0.14, 0.22, copperMat, 0, 0.34, 0.28));
      group.add(
        box(0.12, 0.08, 0.06, powered ? ae2CyanGlowMat : unpoweredAmberMat, 0, 0.36, 0.4)
      );

      // Tilted solar array panel head
      const panelPivot = new THREE.Group();
      panelPivot.position.set(0, 0.82, 0);
      panelPivot.rotation.x = -0.34;

      // Aluminum bezel frame
      panelPivot.add(box(0.92, 0.06, 0.82, lightSteelMat, 0, 0, 0));
      // Deep-blue silicon solar cell bed
      panelPivot.add(box(0.82, 0.04, 0.72, powered ? solarCellOnMat : solarCellDimMat, 0, 0.025, 0));
      // Silver photovoltaic grid busbars
      panelPivot.add(box(0.82, 0.045, 0.03, lightSteelMat, 0, 0.03, -0.18));
      panelPivot.add(box(0.82, 0.045, 0.03, lightSteelMat, 0, 0.03, 0.18));
      panelPivot.add(box(0.03, 0.045, 0.72, lightSteelMat, -0.18, 0.03, 0));
      panelPivot.add(box(0.03, 0.045, 0.72, lightSteelMat, 0.18, 0.03, 0));
      group.add(panelPivot);
      break;
    }

    case 'powah_reactor': {
      // Powah! black/red high-voltage reactor core with glowing red/cyan plasma core
      group.add(box(0.86, 0.78, 0.86, darkSteelMat, 0, 0.52, 0));
      // 4 corner cooling fins
      group.add(box(0.14, 0.86, 0.14, lightSteelMat, -0.38, 0.56, -0.38));
      group.add(box(0.14, 0.86, 0.14, lightSteelMat, 0.38, 0.56, -0.38));
      group.add(box(0.14, 0.86, 0.14, lightSteelMat, -0.38, 0.56, 0.38));
      group.add(box(0.14, 0.86, 0.14, lightSteelMat, 0.38, 0.56, 0.38));
      // Glowing Nitro reactor core windows
      const coreMat = powered ? powahRedMat : unpoweredAmberMat;
      group.add(box(0.54, 0.48, 0.9, coreMat, 0, 0.54, 0));
      group.add(box(0.9, 0.48, 0.54, coreMat, 0, 0.54, 0));
      const crystal = new THREE.Mesh(UNIT_OCTA_GEO, powered ? warningAmberMat : unpoweredAmberMat);
      crystal.scale.setScalar(0.2);
      crystal.position.set(0, 1.04, 0);
      crystal.name = 'spinner';
      group.add(crystal);
      break;
    }

    case 'flux_battery': {
      const chargePct = machine.maxEnergy > 0 ? Math.min(1, machine.storedEnergy / machine.maxEnergy) : 0;
      group.add(box(0.82, 0.7, 0.76, darkSteelMat, 0, 0.49, 0));
      // Red/Amber Thermal Flux cells
      group.add(cyl(0.18, 0.64, copperMat, -0.22, 0.52, 0.05, true));
      group.add(cyl(0.18, 0.64, copperMat, 0.22, 0.52, 0.05, true));
      const barH = Math.max(0.08, 0.52 * chargePct);
      group.add(
        box(0.18, barH, 0.08, chargePct > 0.04 ? warningAmberMat : unpoweredAmberMat, 0, 0.22 + barH / 2, 0.38)
      );
      group.add(box(0.68, 0.08, 0.2, powahRedMat, 0, 0.88, 0));
      break;
    }

    case 'digital_miner': {
      // Mekanism 4-pillar Digital Miner with holographic scanner screen & rotary laser drill
      group.add(box(0.12, 0.82, 0.12, darkSteelMat, -0.36, 0.52, -0.36));
      group.add(box(0.12, 0.82, 0.12, darkSteelMat, 0.36, 0.52, -0.36));
      group.add(box(0.12, 0.82, 0.12, darkSteelMat, -0.36, 0.52, 0.36));
      group.add(box(0.12, 0.82, 0.12, darkSteelMat, 0.36, 0.52, 0.36));
      group.add(box(0.88, 0.18, 0.88, lightSteelMat, 0, 0.88, 0));
      // Front digital monitor
      group.add(box(0.48, 0.24, 0.06, powered ? ae2CyanGlowMat : terminalScreenOff, 0, 0.66, 0.42));
      const drill = new THREE.Mesh(UNIT_CONE_6_GEO, powered ? ae2CyanGlowMat : copperMat);
      drill.scale.set(0.24, 0.64, 0.24);
      drill.rotation.x = Math.PI;
      drill.position.set(0, 0.44, 0);
      drill.name = 'spinner';
      group.add(drill);
      break;
    }

    case 'sag_mill': {
      // Ender IO SAG Mill with dual grinding pistons & top ore hopper
      group.add(box(0.86, 0.64, 0.84, darkSteelMat, 0, 0.46, 0));
      group.add(box(0.64, 0.18, 0.64, lightSteelMat, 0, 0.86, 0));
      // Grinding teeth window
      group.add(box(0.58, 0.28, 0.08, powered ? augYieldMat : furnaceOffMat, 0, 0.48, 0.41));
      const crusherWheel = cyl(0.22, 0.52, lightSteelMat, 0, 0.52, 0, true);
      crusherWheel.rotation.z = Math.PI / 2;
      crusherWheel.name = 'spinner';
      group.add(crusherWheel);
      break;
    }

    case 'alloy_smelter': {
      // Ender IO Alloy Smelter with triple induction blast chambers
      group.add(box(0.86, 0.74, 0.84, darkSteelMat, 0, 0.51, 0));
      group.add(box(0.64, 0.34, 0.08, powered ? furnaceGlowMat : furnaceOffMat, 0, 0.45, 0.41));
      group.add(box(0.08, 0.46, 0.56, copperMat, -0.45, 0.5, 0));
      group.add(box(0.08, 0.46, 0.56, copperMat, 0.45, 0.5, 0));
      group.add(box(0.58, 0.12, 0.58, lightSteelMat, 0, 0.92, 0));
      break;
    }

    case 'me_controller': {
      // Applied Energistics 2 ME Controller & Drive rack with glowing cyan/purple channels
      group.add(box(0.86, 0.86, 0.86, darkSteelMat, 0, 0.57, 0));
      const coreGlow = powered ? ae2CyanGlowMat : terminalScreenOff;
      const accentGlow = powered ? ae2PurpleGlowMat : terminalScreenOff;
      // Crossed AE2 neon channel lines on all faces
      group.add(box(0.22, 0.74, 0.9, coreGlow, 0, 0.57, 0));
      group.add(box(0.9, 0.74, 0.22, coreGlow, 0, 0.57, 0));
      group.add(box(0.9, 0.2, 0.9, accentGlow, 0, 0.57, 0));
      break;
    }

    case 'molecular_assembler': {
      // AE2 Molecular Assembler with translucent-look crafting chamber & bobbing laser head
      group.add(box(0.88, 0.42, 0.88, darkSteelMat, 0, 0.35, 0));
      group.add(box(0.76, 0.06, 0.76, ae2CyanGlowMat, 0, 0.58, 0));
      group.add(box(0.1, 0.38, 0.1, lightSteelMat, -0.36, 0.76, -0.36));
      group.add(box(0.1, 0.38, 0.1, lightSteelMat, 0.36, 0.76, -0.36));
      group.add(box(0.1, 0.38, 0.1, lightSteelMat, -0.36, 0.76, 0.36));
      group.add(box(0.1, 0.38, 0.1, lightSteelMat, 0.36, 0.76, 0.36));
      group.add(box(0.84, 0.08, 0.84, darkSteelMat, 0, 0.94, 0));
      const head = box(0.24, 0.2, 0.24, powered ? ae2PurpleGlowMat : unpoweredAmberMat, 0, 0.78, 0);
      head.name = 'bobber';
      group.add(head);
      break;
    }

    case 'dire_automator': {
      // Just Dire Things Block Automator with Blazegold emitter aperture
      group.add(box(0.84, 0.74, 0.84, darkSteelMat, 0, 0.51, 0));
      group.add(box(0.46, 0.46, 0.08, powered ? warningAmberMat : unpoweredAmberMat, 0, 0.52, 0.41));
      group.add(box(0.66, 0.1, 0.66, copperMat, 0, 0.92, 0));
      break;
    }

    case 'claim_beacon': {
      const crystalMat = isClaimAccessible ? claimOwnedCrystalMat : claimLockedCrystalMat;
      group.add(box(0.68, 0.22, 0.68, darkSteelMat, 0, 0.24, 0));
      group.add(box(0.46, 0.14, 0.46, lightSteelMat, 0, 0.42, 0));
      const crystal = new THREE.Mesh(UNIT_OCTA_GEO, crystalMat);
      crystal.scale.setScalar(0.24);
      crystal.position.set(0, 0.84, 0);
      crystal.name = 'spinner';
      group.add(crystal);
      group.add(box(0.08, 0.42, 0.08, lightSteelMat, -0.26, 0.62, -0.26));
      group.add(box(0.08, 0.42, 0.08, lightSteelMat, 0.26, 0.62, -0.26));
      group.add(box(0.08, 0.42, 0.08, lightSteelMat, -0.26, 0.62, 0.26));
      group.add(box(0.08, 0.42, 0.08, lightSteelMat, 0.26, 0.62, 0.26));
      break;
    }

    case 'mana_condenser': {
      // Botania-inspired Arcane Mana Pool & floating crystal flower
      group.add(box(0.9, 0.34, 0.9, lightSteelMat, 0, 0.3, 0));
      group.add(box(0.7, 0.12, 0.7, powered ? ae2CyanGlowMat : terminalScreenOff, 0, 0.48, 0));
      const lotus = new THREE.Mesh(UNIT_OCTA_GEO, powered ? ae2CyanGlowMat : unpoweredAmberMat);
      lotus.scale.setScalar(0.22);
      lotus.position.set(0, 0.84, 0);
      lotus.name = 'spinner';
      group.add(lotus);
      break;
    }

    case 'runic_infuser': {
      // Arcane Runic Altar with floating amethyst core
      group.add(box(0.78, 0.48, 0.78, darkSteelMat, 0, 0.36, 0));
      group.add(box(0.88, 0.12, 0.88, powered ? ae2PurpleGlowMat : lightSteelMat, 0, 0.64, 0));
      const rune = new THREE.Mesh(UNIT_OCTA_GEO, powered ? ae2PurpleGlowMat : unpoweredAmberMat);
      rune.scale.setScalar(0.2);
      rune.position.set(0, 0.92, 0);
      rune.name = 'bobber';
      group.add(rune);
      break;
    }

    case 'tinkers_forge': {
      // Tinkers' Smeltery Crucible & Anvil Forge
      group.add(box(0.9, 0.56, 0.86, darkSteelMat, 0, 0.42, 0));
      group.add(box(0.62, 0.16, 0.58, powered ? furnaceGlowMat : furnaceOffMat, 0, 0.72, 0));
      group.add(box(0.42, 0.22, 0.24, lightSteelMat, 0, 0.9, 0));
      group.add(box(0.22, 0.14, 0.22, copperMat, -0.34, 0.76, 0.3));
      break;
    }

    case 'alchemical_brewer': {
      // Alchemical Brewing Alembic with dual glowing reagent flasks
      group.add(box(0.84, 0.3, 0.84, darkSteelMat, 0, 0.28, 0));
      group.add(cyl(0.08, 0.66, copperMat, 0, 0.68, 0));
      group.add(cyl(0.14, 0.32, powered ? ae2PurpleGlowMat : terminalScreenOff, -0.24, 0.58, 0.12));
      group.add(cyl(0.14, 0.32, powered ? augYieldMat : terminalScreenOff, 0.24, 0.58, -0.12));
      break;
    }

    case 'soul_extractor': {
      // Dark-steel Soul Cage with orbiting spectral orb
      group.add(box(0.84, 0.26, 0.84, darkSteelMat, 0, 0.26, 0));
      group.add(box(0.1, 0.62, 0.1, lightSteelMat, -0.32, 0.64, -0.32));
      group.add(box(0.1, 0.62, 0.1, lightSteelMat, 0.32, 0.64, -0.32));
      group.add(box(0.1, 0.62, 0.1, lightSteelMat, -0.32, 0.64, 0.32));
      group.add(box(0.1, 0.62, 0.1, lightSteelMat, 0.32, 0.64, 0.32));
      group.add(box(0.84, 0.1, 0.84, darkSteelMat, 0, 0.96, 0));
      const orb = new THREE.Mesh(UNIT_OCTA_GEO, powered ? claimOwnedCrystalMat : unpoweredAmberMat);
      orb.scale.setScalar(0.22);
      orb.position.set(0, 0.64, 0);
      orb.name = 'spinner';
      group.add(orb);
      break;
    }

    case 'botany_pot': {
      // Self-watering Terracotta/Steel Botany Pot with miniature crystal crop
      group.add(box(0.76, 0.38, 0.76, copperMat, 0, 0.32, 0));
      group.add(box(0.62, 0.1, 0.62, darkSteelMat, 0, 0.52, 0));
      group.add(box(0.14, 0.36, 0.14, firewoodTimberMat, 0, 0.72, 0));
      const canopy = box(0.48, 0.32, 0.48, powered ? augYieldMat : terminalScreenOff, 0, 0.96, 0);
      canopy.name = 'bobber';
      group.add(canopy);
      break;
    }

    case 'auto_cooker': {
      // Foundry Auto-Cooker: Cast-iron hearth oven, glowing firebox, copper simmering cauldron & chimney
      group.add(box(0.88, 0.56, 0.86, darkSteelMat, 0, 0.41, 0));
      // Warm copper stovetop rim
      group.add(box(0.92, 0.08, 0.9, copperMat, 0, 0.72, 0));
      // Glowing front oven window + cast-iron grate bar
      group.add(box(0.52, 0.3, 0.06, powered ? furnaceGlowMat : furnaceOffMat, 0, 0.38, 0.42));
      group.add(box(0.56, 0.05, 0.08, lightSteelMat, 0, 0.54, 0.43));
      // Side chimney flue pipe
      group.add(box(0.16, 0.62, 0.16, lightSteelMat, -0.32, 0.98, -0.28));
      // Copper cooking pot on top + simmering stew bobber
      group.add(box(0.46, 0.24, 0.46, copperMat, 0.1, 0.88, 0.06));
      const stew = box(0.34, 0.08, 0.34, powered ? furnaceGlowMat : terminalScreenOff, 0.1, 1.02, 0.06);
      stew.name = 'bobber';
      group.add(stew);
      break;
    }

    case 'enrichment_chamber': {
      // Mekanism Emerald Enrichment Chamber
      group.add(box(0.88, 0.8, 0.86, darkSteelMat, 0, 0.54, 0));
      group.add(box(0.56, 0.44, 0.08, powered ? augYieldMat : furnaceOffMat, 0, 0.54, 0.41));
      group.add(box(0.12, 0.66, 0.12, ae2CyanGlowMat, -0.42, 0.54, 0.38));
      group.add(box(0.12, 0.66, 0.12, ae2CyanGlowMat, 0.42, 0.54, 0.38));
      break;
    }

    case 'waystone': {
      // Tall carved Waystone Obelisk with luminous cyan teleport runes
      group.add(box(0.72, 0.24, 0.72, darkSteelMat, 0, 0.24, 0));
      group.add(box(0.46, 0.95, 0.46, lightSteelMat, 0, 0.82, 0));
      group.add(box(0.5, 0.12, 0.5, ae2CyanGlowMat, 0, 0.68, 0));
      group.add(box(0.5, 0.12, 0.5, ae2CyanGlowMat, 0, 1.06, 0));
      const cap = new THREE.Mesh(UNIT_OCTA_GEO, ae2CyanGlowMat);
      cap.scale.setScalar(0.2);
      cap.position.set(0, 1.54, 0);
      cap.name = 'spinner';
      group.add(cap);
      break;
    }

    case 'nether_portal': {
      // Brimstone Nether Portal Archway with fiery orange vortex core
      group.add(box(0.18, 1.65, 0.26, darkSteelMat, -0.44, 0.92, 0));
      group.add(box(0.18, 1.65, 0.26, darkSteelMat, 0.44, 0.92, 0));
      group.add(box(1.06, 0.2, 0.28, darkSteelMat, 0, 1.72, 0));
      const vortex = box(0.72, 1.42, 0.08, furnaceGlowMat, 0, 0.92, 0);
      vortex.name = 'bobber';
      group.add(vortex);
      break;
    }

    case 'twilight_portal': {
      // Arcane Twilight Portal Archway with luminous purple-emerald vortex core
      group.add(box(0.18, 1.65, 0.26, lightSteelMat, -0.44, 0.92, 0));
      group.add(box(0.18, 1.65, 0.26, lightSteelMat, 0.44, 0.92, 0));
      group.add(box(1.06, 0.2, 0.28, lightSteelMat, 0, 1.72, 0));
      const vortex = box(0.72, 1.42, 0.08, ae2PurpleGlowMat, 0, 0.92, 0);
      vortex.name = 'bobber';
      group.add(vortex);
      break;
    }

    case 'sieve': {
      // Oak Ex Nihilo Sieve: 4 legs, timber hopper frame, tier-colored woven mesh
      const legCoords: [number, number][] = [
        [-0.36, -0.36],
        [0.36, -0.36],
        [-0.36, 0.36],
        [0.36, 0.36],
      ];
      for (const [lx, lz] of legCoords) {
        group.add(box(0.11, 0.68, 0.11, firewoodTimberMat, lx, 0.34, lz));
      }
      group.add(box(0.92, 0.24, 0.1, firewoodTimberMat, 0, 0.76, -0.41));
      group.add(box(0.92, 0.24, 0.1, firewoodTimberMat, 0, 0.76, 0.41));
      group.add(box(0.1, 0.24, 0.74, firewoodTimberMat, -0.41, 0.76, 0));
      group.add(box(0.1, 0.24, 0.74, firewoodTimberMat, 0.41, 0.76, 0));
      const meshMat =
        machine.meshTier === 'diamond'
          ? ae2CyanGlowMat
          : machine.meshTier === 'iron'
            ? lightSteelMat
            : machine.meshTier === 'flint'
              ? stoneMasonryMat
              : warningAmberMat;
      for (let i = -3; i <= 3; i++) {
        group.add(box(0.72, 0.025, 0.03, meshMat, 0, 0.72, i * 0.1));
        group.add(box(0.03, 0.025, 0.72, meshMat, i * 0.1, 0.73, 0));
      }
      break;
    }

    case 'oak_barrel': {
      // Ex Nihilo Oak Composting & Fluid Barrel with iron hoops and live fill interior
      group.add(box(0.76, 0.12, 0.76, firewoodTimberMat, 0, 0.06, 0));
      group.add(box(0.84, 0.78, 0.1, firewoodTimberMat, 0, 0.46, -0.37));
      group.add(box(0.84, 0.78, 0.1, firewoodTimberMat, 0, 0.46, 0.37));
      group.add(box(0.1, 0.78, 0.66, firewoodTimberMat, -0.37, 0.46, 0));
      group.add(box(0.1, 0.78, 0.66, firewoodTimberMat, 0.37, 0.46, 0));
      // Twin iron barrel bands
      group.add(box(0.88, 0.07, 0.88, darkSteelMat, 0, 0.24, 0));
      group.add(box(0.88, 0.07, 0.88, darkSteelMat, 0, 0.72, 0));
      const compostRatio = Math.max(0, Math.min(1, (machine.compostPct || 0) / 100));
      const fluidRatio = Math.max(0, Math.min(1, (machine.fluidMb || 0) / (machine.maxFluidMb || 1000)));
      if (fluidRatio > 0.02) {
        const fh = 0.12 + fluidRatio * 0.56;
        const fMat =
          machine.fluidKind === 'witch_water'
            ? witchWaterMat
            : machine.fluidKind === 'lava'
              ? furnaceGlowMat
              : waterFluidMat;
        group.add(box(0.64, fh, 0.64, fMat, 0, 0.12 + fh * 0.5, 0));
      } else if (compostRatio > 0.02) {
        const ch = 0.1 + compostRatio * 0.58;
        group.add(box(0.64, ch, 0.64, compostRatio >= 0.8 ? compostDirtMat : forestryGreenMat, 0, 0.12 + ch * 0.5, 0));
      }
      break;
    }

    case 'stone_barrel': {
      // Heat-proof Ex Nihilo Stone Barrel with reinforced steel collars and live Lava/Witch Water/Water fill
      group.add(box(0.78, 0.14, 0.78, stoneMasonryMat, 0, 0.07, 0));
      group.add(box(0.86, 0.78, 0.11, stoneMasonryMat, 0, 0.48, -0.38));
      group.add(box(0.86, 0.78, 0.11, stoneMasonryMat, 0, 0.48, 0.38));
      group.add(box(0.11, 0.78, 0.66, stoneMasonryMat, -0.38, 0.48, 0));
      group.add(box(0.11, 0.78, 0.66, stoneMasonryMat, 0.38, 0.48, 0));
      group.add(box(0.9, 0.08, 0.9, darkSteelMat, 0, 0.82, 0));
      group.add(box(0.9, 0.08, 0.9, darkSteelMat, 0, 0.22, 0));
      const fillRatio = Math.max(0, Math.min(1, (machine.fluidMb || 0) / (machine.maxFluidMb || 1000)));
      if (fillRatio > 0.02) {
        const fh = 0.12 + fillRatio * 0.56;
        const fMat =
          machine.fluidKind === 'lava'
            ? furnaceGlowMat
            : machine.fluidKind === 'witch_water'
              ? witchWaterMat
              : waterFluidMat;
        group.add(box(0.64, fh, 0.64, fMat, 0, 0.14 + fh * 0.5, 0));
      }
      break;
    }

    case 'cobble_generator': {
      // Tiered Cobblestone Generator: twin Lava & Water chambers converging on central stone extruder
      const tier = machine.cobbleGenTier || 1;
      const trimMat =
        tier >= 4
          ? ae2CyanGlowMat
          : tier === 3
            ? creativeGoldMat
            : tier === 2
              ? lightSteelMat
              : stoneMasonryMat;
      group.add(box(0.94, 0.18, 0.94, darkSteelMat, 0, 0.09, 0));
      group.add(box(0.94, 0.14, 0.94, trimMat, 0, 0.88, 0));
      // Corner struts
      for (const sx of [-0.38, 0.38]) {
        for (const sz of [-0.38, 0.38]) {
          group.add(box(0.12, 0.7, 0.12, darkSteelMat, sx, 0.5, sz));
        }
      }
      // Left Water tank + Right Lava tank + Center cobblestone core
      group.add(box(0.24, 0.54, 0.56, waterFluidMat, -0.26, 0.48, 0));
      group.add(box(0.24, 0.54, 0.56, furnaceGlowMat, 0.26, 0.48, 0));
      const cobbleCore = box(0.28, 0.38, 0.38, stoneMasonryMat, 0, 0.48, 0);
      cobbleCore.name = 'bobber';
      group.add(cobbleCore);
      break;
    }

    case 'auto_hammer': {
      // Powered Auto-Hammer: heavy steel frame, stone anvil deck, reciprocating hammer head
      group.add(box(0.92, 0.2, 0.92, darkSteelMat, 0, 0.1, 0));
      group.add(box(0.14, 0.72, 0.14, lightSteelMat, -0.36, 0.52, -0.36));
      group.add(box(0.14, 0.72, 0.14, lightSteelMat, 0.36, 0.52, -0.36));
      group.add(box(0.14, 0.72, 0.14, lightSteelMat, -0.36, 0.52, 0.36));
      group.add(box(0.14, 0.72, 0.14, lightSteelMat, 0.36, 0.52, 0.36));
      group.add(box(0.92, 0.14, 0.92, darkSteelMat, 0, 0.9, 0));
      group.add(box(0.54, 0.18, 0.54, stoneMasonryMat, 0, 0.28, 0));
      const hammerHead = new THREE.Group();
      hammerHead.position.set(0, 0.58, 0);
      hammerHead.name = 'bobber';
      hammerHead.add(box(0.46, 0.22, 0.32, powered ? warningAmberMat : unpoweredAmberMat, 0, 0, 0));
      hammerHead.add(box(0.12, 0.32, 0.12, lightSteelMat, 0, 0.2, 0));
      group.add(hammerHead);
      break;
    }

    case 'auto_sieve': {
      // Powered Heavy Auto-Sieve: motorized steel chassis, vibrating tiered mesh deck, side flux coil
      group.add(box(0.92, 0.24, 0.92, darkSteelMat, 0, 0.12, 0));
      group.add(box(0.86, 0.36, 0.86, lightSteelMat, 0, 0.42, 0));
      group.add(box(0.94, 0.18, 0.12, darkSteelMat, 0, 0.78, -0.4));
      group.add(box(0.94, 0.18, 0.12, darkSteelMat, 0, 0.78, 0.4));
      group.add(box(0.12, 0.18, 0.72, darkSteelMat, -0.4, 0.78, 0));
      group.add(box(0.12, 0.18, 0.72, darkSteelMat, 0.4, 0.78, 0));
      const meshMat =
        machine.meshTier === 'diamond'
          ? ae2CyanGlowMat
          : machine.meshTier === 'iron'
            ? lightSteelMat
            : machine.meshTier === 'flint'
              ? stoneMasonryMat
              : warningAmberMat;
      const tray = new THREE.Group();
      tray.position.set(0, 0.74, 0);
      if (powered) tray.name = 'bobber';
      for (let i = -2; i <= 2; i++) {
        tray.add(box(0.68, 0.03, 0.04, meshMat, 0, 0, i * 0.14));
        tray.add(box(0.04, 0.03, 0.68, meshMat, i * 0.14, 0.01, 0));
      }
      group.add(tray);
      group.add(box(0.18, 0.3, 0.28, powered ? ae2CyanGlowMat : terminalScreenOff, 0.48, 0.44, 0));
      break;
    }

    case 'bonsai_pot': {
      // Hopping Bonsai Pot: hopper pedestal, terracotta planter, soil bed, miniature 3D bonsai tree!
      group.add(box(0.56, 0.2, 0.56, darkSteelMat, 0, 0.1, 0));
      group.add(box(0.84, 0.24, 0.84, terracottaMat, 0, 0.3, 0));
      const soilMat =
        machine.bonsaiSoilTier === 'supremium'
          ? powahRedMat
          : machine.bonsaiSoilTier === 'inferium'
            ? nuclearGreenGlowMat
            : machine.bonsaiSoilTier === 'grass'
              ? forestryGreenMat
              : compostDirtMat;
      group.add(box(0.68, 0.08, 0.68, soilMat, 0, 0.44, 0));
      // Miniature bonsai tree trunk & canopy scaling with growth progress
      const growthScale = 0.55 + 0.45 * Math.max(0, Math.min(1, (machine.progress || 50) / 100));
      const treeGrp = new THREE.Group();
      treeGrp.position.set(0, 0.48, 0);
      treeGrp.scale.setScalar(growthScale);
      treeGrp.add(box(0.14, 0.34, 0.14, firewoodTimberMat, 0, 0.17, 0));
      const canopyMat =
        machine.bonsaiSaplingId === 'supremium_essence'
          ? powahRedMat
          : machine.bonsaiSaplingId === 'prudentium_essence'
            ? ae2CyanGlowMat
            : machine.bonsaiSaplingId === 'inferium_essence'
              ? nuclearGreenGlowMat
              : forestryGreenMat;
      treeGrp.add(box(0.54, 0.26, 0.54, canopyMat, 0, 0.42, 0));
      treeGrp.add(box(0.36, 0.2, 0.36, canopyMat, 0, 0.58, 0));
      group.add(treeGrp);
      break;
    }

    case 'crucible': {
      // Fired Porcelain Lava Crucible with dynamic molten lava fill level
      const ceramicMat = lightSteelMat;
      group.add(box(0.74, 0.14, 0.74, ceramicMat, 0, 0.07, 0));
      group.add(box(0.84, 0.74, 0.1, ceramicMat, 0, 0.48, -0.37));
      group.add(box(0.84, 0.74, 0.1, ceramicMat, 0, 0.48, 0.37));
      group.add(box(0.1, 0.74, 0.66, ceramicMat, -0.37, 0.48, 0));
      group.add(box(0.1, 0.74, 0.66, ceramicMat, 0.37, 0.48, 0));
      // Iron band around the rim
      group.add(box(0.88, 0.08, 0.88, darkSteelMat, 0, 0.82, 0));
      const fillRatio = Math.max(0, Math.min(1, (machine.fluidMb || 0) / (machine.maxFluidMb || 4000)));
      if (fillRatio > 0.02) {
        const lavaH = 0.1 + fillRatio * 0.56;
        group.add(box(0.64, lavaH, 0.64, furnaceGlowMat, 0, 0.14 + lavaH * 0.5, 0));
      } else if (machine.coalBuffer > 0) {
        // Queued solid cobble ready to melt
        group.add(box(0.56, 0.24, 0.56, darkSteelMat, 0, 0.28, 0));
      }
      break;
    }

    case 'hopper': {
      // Auto-Sorting Iron Funnel Hopper with filter indicator ring
      group.add(box(0.88, 0.32, 0.88, darkSteelMat, 0, 0.78, 0));
      group.add(box(0.68, 0.12, 0.68, furnaceOffMat, 0, 0.9, 0));
      group.add(box(0.56, 0.28, 0.56, lightSteelMat, 0, 0.48, 0));
      group.add(box(0.28, 0.34, 0.28, darkSteelMat, 0, 0.17, 0));
      group.add(box(0.62, 0.06, 0.62, machine.filterItemId ? ae2CyanGlowMat : warningAmberMat, 0, 0.6, 0));
      break;
    }

    case 'item_pipe': {
      // Pressurized Item Pipe central manifold + flanged connectors
      group.add(box(0.42, 0.42, 0.42, darkSteelMat, 0, 0.5, 0));
      group.add(box(0.96, 0.24, 0.24, lightSteelMat, 0, 0.5, 0));
      group.add(box(0.24, 0.24, 0.96, lightSteelMat, 0, 0.5, 0));
      group.add(box(0.32, 0.32, 0.32, ae2CyanGlowMat, 0, 0.5, 0));
      break;
    }

    case 'fluid_pipe': {
      // Thermal Fluid Pipe with dynamic color-coded fluid sight core
      const sightMat =
        machine.fluidKind === 'water'
          ? waterFluidMat
          : machine.fluidKind === 'steam'
            ? steamFluidMat
            : machine.fluidKind === 'brine'
              ? warningAmberMat
              : machine.fluidKind === 'witch_water'
                ? witchWaterMat
                : machine.fluidKind === 'liquid_mana'
                  ? ae2PurpleGlowMat
                  : furnaceGlowMat;
      group.add(box(0.44, 0.44, 0.44, copperMat, 0, 0.5, 0));
      group.add(box(0.96, 0.26, 0.26, copperMat, 0, 0.5, 0));
      group.add(box(0.26, 0.26, 0.96, copperMat, 0, 0.5, 0));
      group.add(box(0.3, 0.3, 0.3, sightMat, 0, 0.5, 0));
      break;
    }

    case 'laser_quarry': {
      // Automated Laser Quarry: heavy industrial frame, spinning optic, downward laser beam
      group.add(box(0.92, 0.22, 0.92, darkSteelMat, 0, 0.11, 0));
      group.add(box(0.14, 0.78, 0.14, warningAmberMat, -0.36, 0.54, -0.36));
      group.add(box(0.14, 0.78, 0.14, warningAmberMat, 0.36, 0.54, -0.36));
      group.add(box(0.14, 0.78, 0.14, warningAmberMat, -0.36, 0.54, 0.36));
      group.add(box(0.14, 0.78, 0.14, warningAmberMat, 0.36, 0.54, 0.36));
      group.add(box(0.94, 0.18, 0.94, lightSteelMat, 0, 0.92, 0));
      const emitter = box(0.34, 0.34, 0.34, powered ? powahRedMat : unpoweredAmberMat, 0, 0.58, 0);
      emitter.name = 'spinner';
      group.add(emitter);
      if (powered) {
        const beam = box(0.1, 1.3, 0.1, powahRedMat, 0, 0.15, 0);
        beam.name = 'bobber';
        group.add(beam);
      }
      break;
    }

    case 'tree_harvester': {
      // Tree Farm Harvester: forestry green chassis, twin front saws, log chute
      group.add(box(0.9, 0.76, 0.86, forestryGreenMat, 0, 0.42, 0));
      group.add(box(0.94, 0.16, 0.9, darkSteelMat, 0, 0.86, 0));
      const saw = box(0.76, 0.08, 0.26, powered ? lightSteelMat : darkSteelMat, 0, 0.34, 0.48);
      saw.name = 'spinner';
      group.add(saw);
      group.add(box(0.28, 0.24, 0.1, powered ? ae2CyanGlowMat : terminalScreenOff, 0, 0.62, 0.44));
      break;
    }

    case 'mob_grinder': {
      // Mechanical Mob Grinder: dark armored cube + front spinning twin alloy blades
      group.add(box(0.88, 0.88, 0.78, darkSteelMat, 0, 0.44, -0.04));
      group.add(box(0.92, 0.12, 0.84, powahRedMat, 0, 0.84, -0.04));
      const bladeHub = new THREE.Group();
      bladeHub.position.set(0, 0.46, 0.42);
      bladeHub.name = 'spinner';
      bladeHub.add(box(0.84, 0.12, 0.05, lightSteelMat, 0, 0, 0));
      bladeHub.add(box(0.12, 0.84, 0.05, lightSteelMat, 0, 0, 0));
      bladeHub.add(box(0.2, 0.2, 0.12, powered ? powahRedMat : unpoweredAmberMat, 0, 0, 0.02));
      group.add(bladeHub);
      break;
    }

    // =========================================================================
    // SIX-AGE FTB EXPANSION COMPOSITE PBR MACHINES (14 MACHINES)
    // =========================================================================

    case 'water_pump': {
      // Electric Water & Brine Pump: steel base, intake pipe, twin Water/Brine glass chambers
      group.add(box(0.92, 0.2, 0.92, darkSteelMat, 0, 0.1, 0));
      group.add(box(0.32, 0.64, 0.32, waterFluidMat, -0.22, 0.52, 0));
      group.add(box(0.32, 0.64, 0.32, warningAmberMat, 0.22, 0.52, 0));
      group.add(box(0.94, 0.16, 0.94, lightSteelMat, 0, 0.9, 0));
      const impeller = box(0.24, 0.08, 0.24, powered ? ae2CyanGlowMat : unpoweredAmberMat, 0, 1.0, 0);
      impeller.name = 'spinner';
      group.add(impeller);
      break;
    }

    case 'purification_chamber': {
      // Age II 3x Ore Purification Chamber: copper-banded pressure vessel + cyan oxygen core
      group.add(box(0.92, 0.84, 0.88, darkSteelMat, 0, 0.42, 0));
      group.add(box(0.96, 0.12, 0.92, copperMat, 0, 0.16, 0));
      group.add(box(0.96, 0.12, 0.92, copperMat, 0, 0.82, 0));
      group.add(box(0.48, 0.42, 0.12, powered ? ae2CyanGlowMat : terminalScreenOff, 0, 0.48, 0.44));
      group.add(box(0.36, 0.16, 0.36, lightSteelMat, 0, 0.92, 0));
      break;
    }

    case 'chemical_washer': {
      // Age III 4x Chemical Ore Washer: dual brine manifold tanks + spinning centrifuge window
      group.add(box(0.92, 0.22, 0.92, darkSteelMat, 0, 0.11, 0));
      group.add(box(0.28, 0.68, 0.72, warningAmberMat, -0.3, 0.54, 0));
      group.add(box(0.56, 0.68, 0.84, lightSteelMat, 0.16, 0.54, 0));
      const drum = box(0.36, 0.36, 0.14, powered ? ae2CyanGlowMat : terminalScreenOff, 0.16, 0.54, 0.42);
      drum.name = 'spinner';
      group.add(drum);
      break;
    }

    case 'crystal_dissolver': {
      // Age IV 5x Crystal Ore Dissolver: obsidian chamber + violet plasma lenses + hovering crystal
      group.add(box(0.94, 0.22, 0.94, darkSteelMat, 0, 0.11, 0));
      group.add(box(0.14, 0.76, 0.14, ae2PurpleGlowMat, -0.36, 0.54, -0.36));
      group.add(box(0.14, 0.76, 0.14, ae2PurpleGlowMat, 0.36, 0.54, -0.36));
      group.add(box(0.14, 0.76, 0.14, ae2PurpleGlowMat, -0.36, 0.54, 0.36));
      group.add(box(0.14, 0.76, 0.14, ae2PurpleGlowMat, 0.36, 0.54, 0.36));
      group.add(box(0.94, 0.14, 0.94, darkSteelMat, 0, 0.92, 0));
      const crystal = new THREE.Mesh(UNIT_OCTA_GEO, powered ? ae2CyanGlowMat : unpoweredAmberMat);
      crystal.scale.set(0.22, 0.3, 0.22);
      crystal.position.set(0, 0.56, 0);
      crystal.name = 'bobber';
      group.add(crystal);
      break;
    }

    case 'fission_reactor': {
      // Age V Nuclear Fission Reactor Core: lead-shielded cage + 4 fuel rods glowing by coreTempC!
      const temp = machine.coreTempC ?? 25;
      const rodMat =
        !powered && temp < 80
          ? furnaceOffMat
          : temp >= 800
            ? powahRedMat
            : temp >= 450
              ? warningAmberMat
              : nuclearGreenGlowMat;
      group.add(box(0.96, 0.18, 0.96, darkSteelMat, 0, 0.09, 0));
      group.add(box(0.96, 0.16, 0.96, darkSteelMat, 0, 0.92, 0));
      for (const sx of [-0.38, 0.38]) {
        for (const sz of [-0.38, 0.38]) {
          group.add(box(0.14, 0.74, 0.14, warningAmberMat, sx, 0.52, sz));
        }
      }
      // 4 glowing Uranium fuel rods inside core
      for (const rx of [-0.16, 0.16]) {
        for (const rz of [-0.16, 0.16]) {
          group.add(box(0.12, 0.68, 0.12, rodMat, rx, 0.52, rz));
        }
      }
      // Control rod cap sliding vertically with controlRodPct
      const rodDrop = ((machine.controlRodPct ?? 50) / 100) * 0.22;
      group.add(box(0.54, 0.12, 0.54, lightSteelMat, 0, 1.06 - rodDrop, 0));
      break;
    }

    case 'steam_turbine': {
      // Age V Industrial Steam Turbine: heavy housing + front spinning turbine impeller + copper stator coils
      group.add(box(0.92, 0.2, 0.94, darkSteelMat, 0, 0.1, 0));
      group.add(box(0.84, 0.74, 0.72, lightSteelMat, 0, 0.52, -0.06));
      group.add(box(0.92, 0.22, 0.44, copperMat, 0, 0.52, -0.06));
      const rotor = new THREE.Group();
      rotor.position.set(0, 0.52, 0.4);
      if ((machine.turbineRpm || 0) > 40 || powered) rotor.name = 'spinner';
      rotor.add(box(0.76, 0.1, 0.06, steamFluidMat, 0, 0, 0));
      rotor.add(box(0.1, 0.76, 0.06, steamFluidMat, 0, 0, 0));
      rotor.add(box(0.24, 0.24, 0.14, powered ? ae2CyanGlowMat : darkSteelMat, 0, 0, 0.02));
      group.add(rotor);
      break;
    }

    case 'growth_accelerator': {
      // Mystical Growth Accelerator Pedestal: obsidian base + emerald aura ring + levitating spire
      group.add(box(0.86, 0.22, 0.86, darkSteelMat, 0, 0.11, 0));
      group.add(box(0.68, 0.12, 0.68, powered ? nuclearGreenGlowMat : forestryGreenMat, 0, 0.28, 0));
      group.add(box(0.32, 0.34, 0.32, lightSteelMat, 0, 0.5, 0));
      const crystal = new THREE.Mesh(UNIT_OCTA_GEO, powered ? nuclearGreenGlowMat : unpoweredAmberMat);
      crystal.scale.set(0.2, 0.28, 0.2);
      crystal.position.set(0, 0.84, 0);
      crystal.name = 'bobber';
      group.add(crystal);
      break;
    }

    case 'productive_apiary': {
      // Productive Resource Apiary: tiered timber/gold hive box + orbiting golden bee ring
      group.add(box(0.88, 0.2, 0.88, firewoodTimberMat, 0, 0.1, 0));
      group.add(box(0.82, 0.48, 0.82, warningAmberMat, 0, 0.44, 0));
      group.add(box(0.94, 0.16, 0.94, firewoodTimberMat, 0, 0.76, 0));
      group.add(box(0.34, 0.1, 0.08, furnaceOffMat, 0, 0.34, 0.42));
      const beeOrbit = new THREE.Group();
      beeOrbit.position.set(0, 0.92, 0);
      beeOrbit.name = 'spinner';
      beeOrbit.add(box(0.14, 0.1, 0.18, creativeGoldMat, 0.34, 0, 0));
      beeOrbit.add(box(0.14, 0.1, 0.18, ae2CyanGlowMat, -0.34, 0.06, 0));
      group.add(beeOrbit);
      break;
    }

    case 'void_ore_miner': {
      // Age V Deep Void Ore Miner (T1-T4): 4-pillar gantry + focusing lens emitter + downward void laser
      const tier = machine.voidTier || 1;
      const frameMat = tier >= 4 ? creativeGoldMat : tier === 3 ? ae2PurpleGlowMat : lightSteelMat;
      group.add(box(0.94, 0.2, 0.94, darkSteelMat, 0, 0.1, 0));
      for (const sx of [-0.36, 0.36]) {
        for (const sz of [-0.36, 0.36]) {
          group.add(box(0.14, 0.78, 0.14, frameMat, sx, 0.52, sz));
        }
      }
      group.add(box(0.94, 0.16, 0.94, darkSteelMat, 0, 0.92, 0));
      const ring = box(0.46, 0.14, 0.46, powered ? ae2PurpleGlowMat : unpoweredAmberMat, 0, 0.58, 0);
      ring.name = 'spinner';
      group.add(ring);
      if (powered) {
        const laserMat =
          machine.voidLens === 'lens_uranium'
            ? nuclearGreenGlowMat
            : machine.voidLens === 'lens_nether'
              ? furnaceGlowMat
              : machine.voidLens === 'lens_quantum'
                ? antimatterMagentaMat
                : ae2CyanGlowMat;
        const beam = box(0.14, 1.35, 0.14, laserMat, 0, 0.14, 0);
        beam.name = 'bobber';
        group.add(beam);
      }
      break;
    }

    case 'singularity_compressor': {
      // Age VI Quantum Singularity Compressor: obsidian containment cradle + floating dark-matter core
      group.add(box(0.94, 0.22, 0.94, darkSteelMat, 0, 0.11, 0));
      group.add(box(0.94, 0.16, 0.94, darkSteelMat, 0, 0.92, 0));
      group.add(box(0.16, 0.68, 0.16, creativeGoldMat, -0.36, 0.52, -0.36));
      group.add(box(0.16, 0.68, 0.16, creativeGoldMat, 0.36, 0.52, 0.36));
      const core = new THREE.Mesh(UNIT_OCTA_GEO, powered ? antimatterMagentaMat : furnaceOffMat);
      core.scale.set(0.26, 0.26, 0.26);
      core.position.set(0, 0.54, 0);
      core.name = 'spinner';
      group.add(core);
      break;
    }

    case 'antimatter_synthesizer': {
      // Age VI Supercritical Phase Shifter: dual magenta/cyan accelerator rings + containment core
      group.add(box(0.94, 0.2, 0.94, darkSteelMat, 0, 0.1, 0));
      group.add(box(0.84, 0.14, 0.84, antimatterMagentaMat, 0, 0.32, 0));
      group.add(box(0.84, 0.14, 0.84, ae2CyanGlowMat, 0, 0.74, 0));
      group.add(box(0.94, 0.16, 0.94, darkSteelMat, 0, 0.92, 0));
      const orb = new THREE.Mesh(UNIT_OCTA_GEO, powered ? antimatterMagentaMat : unpoweredAmberMat);
      orb.scale.set(0.24, 0.24, 0.24);
      orb.position.set(0, 0.54, 0);
      orb.name = 'spinner';
      group.add(orb);
      break;
    }

    case 'creative_flux_cell':
    case 'creative_fluid_tank':
    case 'creative_compressor': {
      // Age VI Creative Infinity Machine Chassis: brushed gold infinity frame + glowing magenta/cyan core
      group.add(box(0.96, 0.18, 0.96, creativeGoldMat, 0, 0.09, 0));
      group.add(box(0.96, 0.18, 0.96, creativeGoldMat, 0, 0.91, 0));
      for (const sx of [-0.38, 0.38]) {
        for (const sz of [-0.38, 0.38]) {
          group.add(box(0.14, 0.72, 0.14, creativeGoldMat, sx, 0.5, sz));
        }
      }
      const coreMat =
        normKind === 'creative_flux_cell'
          ? antimatterMagentaMat
          : normKind === 'creative_fluid_tank'
            ? waterFluidMat
            : ae2PurpleGlowMat;
      const core = new THREE.Mesh(UNIT_OCTA_GEO, coreMat);
      core.scale.set(0.3, 0.3, 0.3);
      core.position.set(0, 0.5, 0);
      core.name = 'spinner';
      group.add(core);
      break;
    }

    case 'ender_tesseract': {
      // Thermal Expansion Ender Tesseract: dark Enderium cage frame with glowing rotating quantum core
      group.add(box(0.94, 0.14, 0.94, darkSteelMat, 0, 0.07, 0));
      group.add(box(0.94, 0.14, 0.94, darkSteelMat, 0, 0.93, 0));
      for (const sx of [-0.39, 0.39]) {
        for (const sz of [-0.39, 0.39]) {
          group.add(box(0.14, 0.74, 0.14, darkSteelMat, sx, 0.5, sz));
        }
      }
      group.add(box(0.66, 0.66, 0.66, waterFluidMat, 0, 0.5, 0));
      const core = new THREE.Mesh(UNIT_OCTA_GEO, powered ? ae2CyanGlowMat : unpoweredAmberMat);
      core.scale.set(0.28, 0.28, 0.28);
      core.position.set(0, 0.5, 0);
      core.name = 'spinner';
      group.add(core);
      break;
    }

    case 'furnace': {
      // Authentic Minecraft Cobblestone Furnace: carved masonry body, top vent, glowing firebox mouth
      const burning = (machine.coalFuelSeconds || 0) > 0 || (machine.coalBuffer || 0) > 0;
      group.add(box(0.92, 0.84, 0.92, stoneMasonryMat, 0, 0.52, 0));
      group.add(box(0.96, 0.1, 0.96, darkSteelMat, 0, 0.94, 0));
      group.add(box(0.62, 0.22, 0.08, furnaceOffMat, 0, 0.72, 0.45));
      group.add(box(0.62, 0.24, 0.08, burning ? furnaceGlowMat : furnaceOffMat, 0, 0.34, 0.45));
      if (burning) {
        group.add(box(0.46, 0.12, 0.06, warningAmberMat, 0, 0.3, 0.48));
      }
      break;
    }

    case 'transmutation_table': {
      // ProjectE Transmutation Table: low obsidian slab with glowing alchemical gold & emerald/red-matter core
      group.add(box(0.94, 0.28, 0.94, darkSteelMat, 0, 0.22, 0));
      group.add(box(0.76, 0.06, 0.76, mcEmcGoldMat, 0, 0.38, 0));
      group.add(box(0.54, 0.08, 0.54, darkSteelMat, 0, 0.42, 0));
      group.add(box(0.28, 0.09, 0.28, powahRedMat, 0, 0.44, 0));
      const philosopherOrb = new THREE.Mesh(UNIT_OCTA_GEO, ae2CyanGlowMat);
      philosopherOrb.scale.setScalar(0.16);
      philosopherOrb.position.set(0, 0.72, 0);
      philosopherOrb.name = 'spinner';
      group.add(philosopherOrb);
      break;
    }

    case 'emc_collector': {
      // ProjectE Energy Collector MK1-MK3: glowstone solar dome + tiered gold/dark/red matter trim
      const tier = machine.collectorTier || 1;
      const trimMat = tier >= 3 ? powahRedMat : tier === 2 ? ae2PurpleGlowMat : mcEmcGoldMat;
      group.add(box(0.88, 0.66, 0.88, darkSteelMat, 0, 0.46, 0));
      group.add(box(0.92, 0.12, 0.92, trimMat, 0, 0.82, 0));
      group.add(box(0.72, 0.12, 0.72, warningAmberMat, 0, 0.92, 0));
      group.add(box(0.56, 0.36, 0.9, trimMat, 0, 0.48, 0));
      group.add(box(0.9, 0.36, 0.56, trimMat, 0, 0.48, 0));
      break;
    }

    case 'flux_plug':
    case 'flux_point': {
      // Flux Networks Wireless Plug (crimson) or Point (emerald) floating obsidian cube + corner clamps
      const accentMat = normKind === 'flux_plug' ? powahRedMat : claimOwnedCrystalMat;
      group.add(box(0.54, 0.54, 0.54, darkSteelMat, 0, 0.52, 0));
      for (const sx of [-0.26, 0.26]) {
        for (const sz of [-0.26, 0.26]) {
          group.add(box(0.14, 0.62, 0.14, accentMat, sx, 0.52, sz));
        }
      }
      const core = new THREE.Mesh(UNIT_OCTA_GEO, powered ? accentMat : unpoweredAmberMat);
      core.scale.setScalar(0.18);
      core.position.set(0, 0.52, 0);
      core.name = 'spinner';
      group.add(core);
      break;
    }

    case 'flux_controller': {
      // Flux Networks Controller: obsidian ring frame + levitating wireless plasma core
      group.add(box(0.88, 0.2, 0.88, darkSteelMat, 0, 0.16, 0));
      group.add(box(0.88, 0.14, 0.88, darkSteelMat, 0, 0.88, 0));
      for (const sx of [-0.36, 0.36]) {
        for (const sz of [-0.36, 0.36]) {
          group.add(box(0.12, 0.68, 0.12, powahRedMat, sx, 0.52, sz));
        }
      }
      const orb = new THREE.Mesh(UNIT_OCTA_GEO, powered ? ae2CyanGlowMat : powahRedMat);
      orb.scale.setScalar(0.24);
      orb.position.set(0, 0.52, 0);
      orb.name = 'spinner';
      group.add(orb);
      break;
    }

    case 'smeltery_controller': {
      // Tinkers' Construct Seared Brick Smeltery Controller: dark seared masonry + lava crucible tank + brass faucet
      group.add(box(0.94, 0.86, 0.92, mcSearedBrickMat, 0, 0.52, 0));
      group.add(box(0.98, 0.1, 0.96, darkSteelMat, 0, 0.94, 0));
      const hasMolten =
        (machine.smelteryFuelMb || 0) > 0 ||
        Object.values(machine.smelteryFluids || {}).some((v) => (v || 0) > 0);
      group.add(box(0.62, 0.42, 0.08, hasMolten ? furnaceGlowMat : furnaceOffMat, 0, 0.54, 0.45));
      // Seared spout faucet on front-right
      group.add(box(0.18, 0.12, 0.22, copperMat, 0.3, 0.28, 0.52));
      group.add(box(0.32, 0.1, 0.32, darkSteelMat, 0.3, 0.14, 0.56));
      break;
    }

    case 'end_portal': {
      // Stronghold End Portal Frame & starry teal-obsidian dimensional vortex
      group.add(box(0.96, 0.24, 0.96, stoneMasonryMat, 0, 0.18, 0));
      group.add(box(0.94, 0.16, 0.18, forestryGreenMat, 0, 0.36, -0.38));
      group.add(box(0.94, 0.16, 0.18, forestryGreenMat, 0, 0.36, 0.38));
      group.add(box(0.18, 0.16, 0.62, forestryGreenMat, -0.38, 0.36, 0));
      group.add(box(0.18, 0.16, 0.62, forestryGreenMat, 0.38, 0.36, 0));
      // 4 Eyes of Ender perched on corners
      for (const sx of [-0.36, 0.36]) {
        for (const sz of [-0.36, 0.36]) {
          group.add(box(0.12, 0.12, 0.12, claimOwnedCrystalMat, sx, 0.48, sz));
        }
      }
      const vortex = box(0.62, 0.08, 0.62, mcEndPortalVortexMat, 0, 0.34, 0);
      vortex.name = 'bobber';
      group.add(vortex);
      break;
    }

    case 'draconic_fusion_core': {
      // Draconic Evolution Fusion Crafting Core: obsidian pedestal, 4 chaos injector emitter prongs & floating awakened core
      group.add(box(0.92, 0.22, 0.92, darkSteelMat, 0, 0.19, 0));
      group.add(box(0.68, 0.18, 0.68, darkSteelMat, 0, 0.38, 0));
      group.add(box(0.74, 0.06, 0.74, powered ? creativeGoldMat : copperMat, 0, 0.31, 0));
      // 4 angled corner Chaos Injector emitter prongs
      for (const sx of [-0.34, 0.34]) {
        for (const sz of [-0.34, 0.34]) {
          group.add(box(0.12, 0.42, 0.12, darkSteelMat, sx, 0.5, sz));
          group.add(box(0.14, 0.1, 0.14, powered ? furnaceGlowMat : unpoweredAmberMat, sx, 0.73, sz));
        }
      }
      // Central floating Awakened Draconium fusion crystal
      const coreCrystal = new THREE.Mesh(
        UNIT_OCTA_GEO,
        powered ? furnaceGlowMat : unpoweredAmberMat
      );
      coreCrystal.scale.setScalar(0.24);
      coreCrystal.position.set(0, 0.88, 0);
      coreCrystal.name = 'spinner';
      group.add(coreCrystal);
      // Glowing containment halo bar
      const halo = box(0.46, 0.05, 0.46, powered ? creativeGoldMat : lightSteelMat, 0, 0.56, 0);
      halo.name = 'bobber';
      group.add(halo);
      break;
    }

    case 'draconic_energy_core': {
      // Draconic Evolution Tier 8 Energy Core: heavy obsidian base, 4 stabilizer pylons & suspended plasma core
      group.add(box(0.94, 0.24, 0.94, darkSteelMat, 0, 0.2, 0));
      group.add(box(0.84, 0.06, 0.84, powered ? furnaceGlowMat : unpoweredAmberMat, 0, 0.34, 0));
      for (const sx of [-0.36, 0.36]) {
        for (const sz of [-0.36, 0.36]) {
          group.add(box(0.12, 0.68, 0.12, darkSteelMat, sx, 0.62, sz));
          group.add(box(0.14, 0.12, 0.14, powered ? creativeGoldMat : copperMat, sx, 0.96, sz));
        }
      }
      const tierScale = 0.24 + ((machine.energyCoreTier || 1) - 1) * 0.032;
      const orb = new THREE.Mesh(UNIT_OCTA_GEO, powered ? creativeGoldMat : unpoweredAmberMat);
      orb.scale.setScalar(tierScale);
      orb.position.set(0, 0.78, 0);
      orb.name = 'spinner';
      group.add(orb);
      break;
    }

    case 'draconic_reactor': {
      // Draconic Chaos Reactor: reinforced obsidian stabilizer frame & unstable crimson chaos core
      const isCrit = machine.draconicReactor?.phase === 'critical';
      const isRunning =
        machine.draconicReactor?.phase === 'running' ||
        machine.draconicReactor?.phase === 'warming_up' ||
        isCrit;
      group.add(box(0.94, 0.22, 0.94, darkSteelMat, 0, 0.19, 0));
      group.add(box(0.16, 0.76, 0.16, darkSteelMat, -0.38, 0.64, 0));
      group.add(box(0.16, 0.76, 0.16, darkSteelMat, 0.38, 0.64, 0));
      group.add(box(0.16, 0.76, 0.16, darkSteelMat, 0, 0.64, -0.38));
      group.add(box(0.16, 0.76, 0.16, darkSteelMat, 0, 0.64, 0.38));
      group.add(
        box(
          0.86,
          0.1,
          0.86,
          isCrit ? powahRedMat : isRunning || powered ? furnaceGlowMat : darkSteelMat,
          0,
          1.0,
          0
        )
      );
      const chaosCore = new THREE.Mesh(
        UNIT_OCTA_GEO,
        isCrit ? powahRedMat : isRunning || powered ? furnaceGlowMat : unpoweredAmberMat
      );
      chaosCore.scale.setScalar(isCrit ? 0.36 : 0.28);
      chaosCore.position.set(0, 0.68, 0);
      chaosCore.name = 'spinner';
      group.add(chaosCore);
      break;
    }

    case 'fusion_injector_basic':
    case 'fusion_injector_wyvern':
    case 'fusion_injector_draconic':
    case 'fusion_injector_chaotic': {
      // Physical Draconic Evolution Fusion Crafting Injector pedestal + glowing emitter spire
      const tierGlow =
        machine.kind === 'fusion_injector_chaotic'
          ? powahRedMat
          : machine.kind === 'fusion_injector_draconic'
            ? furnaceGlowMat
            : machine.kind === 'fusion_injector_wyvern'
              ? ae2PurpleGlowMat
              : ae2CyanGlowMat;
      const trim =
        machine.kind === 'fusion_injector_draconic' || machine.kind === 'fusion_injector_chaotic'
          ? creativeGoldMat
          : lightSteelMat;
      group.add(box(0.84, 0.2, 0.84, darkSteelMat, 0, 0.18, 0));
      group.add(box(0.56, 0.44, 0.56, darkSteelMat, 0, 0.48, 0));
      group.add(box(0.64, 0.08, 0.64, trim, 0, 0.72, 0));
      // 4 focus prongs
      for (const [px, pz] of [[-0.22, -0.22], [0.22, -0.22], [0.22, 0.22], [-0.22, 0.22]]) {
        group.add(box(0.08, 0.26, 0.08, trim, px, 0.86, pz));
      }
      const emitter = new THREE.Mesh(UNIT_OCTA_GEO, tierGlow);
      emitter.scale.setScalar(0.18);
      emitter.position.set(0, 0.96, 0);
      emitter.name = 'spinner';
      group.add(emitter);
      break;
    }

    case 'rp2_alloy_furnace':
    case 'rc_coke_oven':
    case 'rc_blast_furnace': {
      const accent =
        machine.kind === 'rp2_alloy_furnace'
          ? powahRedMat
          : machine.kind === 'rc_blast_furnace'
            ? furnaceGlowMat
            : copperMat;
      group.add(box(0.92, 0.86, 0.92, copperMat, 0, 0.5, 0));
      group.add(box(0.52, 0.42, 0.08, powered ? accent : darkSteelMat, 0, 0.46, 0.45));
      group.add(box(0.96, 0.1, 0.96, darkSteelMat, 0, 0.92, 0));
      break;
    }

    case 'rp2_blulectric_solar':
    case 'compact_hv_solar':
    case 'compact_ultimate_solar': {
      const panelMat =
        machine.kind === 'compact_ultimate_solar'
          ? ae2PurpleGlowMat
          : machine.kind === 'compact_hv_solar'
            ? creativeGoldMat
            : ae2CyanGlowMat;
      group.add(box(0.94, 0.48, 0.94, darkSteelMat, 0, 0.32, 0));
      group.add(box(0.86, 0.12, 0.86, panelMat, 0, 0.62, 0));
      group.add(box(0.96, 0.06, 0.96, lightSteelMat, 0, 0.56, 0));
      break;
    }

    case 'rc_steam_boiler': {
      group.add(box(0.94, 0.34, 0.94, darkSteelMat, 0, 0.25, 0));
      group.add(box(0.84, 0.54, 0.84, lightSteelMat, 0, 0.68, 0));
      group.add(box(0.46, 0.22, 0.08, powered ? furnaceGlowMat : unpoweredAmberMat, 0, 0.26, 0.46));
      group.add(box(0.22, 0.35, 0.22, darkSteelMat, 0.22, 1.05, -0.22));
      break;
    }

    case 'fz_crystallizer':
    case 'soul_cage':
    case 'ender_storage_chest': {
      const glow =
        machine.kind === 'ender_storage_chest'
          ? ae2CyanGlowMat
          : machine.kind === 'soul_cage'
            ? ae2PurpleGlowMat
            : claimOwnedCrystalMat;
      group.add(box(0.88, 0.24, 0.88, darkSteelMat, 0, 0.2, 0));
      group.add(box(0.76, 0.54, 0.76, darkSteelMat, 0, 0.58, 0));
      const core = new THREE.Mesh(UNIT_OCTA_GEO, glow);
      core.scale.setScalar(0.22);
      core.position.set(0, 0.64, 0);
      core.name = 'spinner';
      group.add(core);
      break;
    }

    case 'fz_barrel': {
      group.add(box(0.88, 0.88, 0.88, copperMat, 0, 0.5, 0));
      group.add(box(0.92, 0.1, 0.92, darkSteelMat, 0, 0.24, 0));
      group.add(box(0.92, 0.1, 0.92, darkSteelMat, 0, 0.76, 0));
      break;
    }

    case 'mfr_harvester':
    case 'mfr_mob_grinder':
    case 'mfr_laser_drill': {
      const mfrGlow =
        machine.kind === 'mfr_harvester'
          ? claimOwnedCrystalMat
          : machine.kind === 'mfr_mob_grinder'
            ? powahRedMat
            : ae2CyanGlowMat;
      group.add(box(0.92, 0.84, 0.92, lightSteelMat, 0, 0.5, 0));
      group.add(box(0.72, 0.48, 0.08, powered ? mfrGlow : darkSteelMat, 0, 0.52, 0.45));
      group.add(box(0.32, 0.18, 0.32, mfrGlow, 0, 0.96, 0));
      break;
    }
  }

  // Render installed FTB Machine Augment Addon modules on the side of the machine!
  if (machine.augments && machine.augments.length > 0) {
    for (let i = 0; i < Math.min(3, machine.augments.length); i++) {
      const augId = machine.augments[i];
      const mat =
        augId === 'aug_speed_flux'
          ? augSpeedMat
          : augId === 'aug_yield_sieve'
            ? augYieldMat
            : augId === 'aug_fe_coil'
              ? augCoilMat
              : augMeMat;
      group.add(box(0.08, 0.14, 0.14, mat, -0.46, 0.28 + i * 0.2, -0.22 + i * 0.2));
    }
  }

  // Invisible full-block click proxy
  const hitBox = new THREE.Mesh(UNIT_BOX_GEO, invisibleHitMat);
  hitBox.scale.set(0.98, 1.0, 0.98);
  hitBox.position.set(0, 0.5, 0);
  hitBox.userData = group.userData;
  group.add(hitBox);

  group.position.set(machine.x + 0.5, machine.y, machine.z + 0.5);
  return group;
}

/**
 * Builds an Ender IO Universal Conduit bundle (FE Energy + AE2 ME Data + Item Pipe in a single voxel space).
 */
export function buildPowerCableMesh(
  x: number,
  y: number,
  z: number,
  neighbors: { px: boolean; nx: boolean; py: boolean; ny: boolean; pz: boolean; nz: boolean },
  powered: boolean
): THREE.Group {
  const group = new THREE.Group();
  const feMat = powered ? conduitFeOnMat : cableIdleMat;
  const meMat = powered ? conduitMeOnMat : cableIdleMat;

  group.userData = {
    interactKind: 'cable',
    blockX: x,
    blockY: y,
    blockZ: z,
  };

  // Central Ender IO conduit connector plate
  const hub = new THREE.Mesh(UNIT_BOX_GEO, darkSteelMat);
  hub.scale.set(0.32, 0.32, 0.32);
  hub.position.set(0, 0.5, 0);
  group.add(hub);

  const core = new THREE.Mesh(UNIT_BOX_GEO, feMat);
  core.scale.set(0.22, 0.22, 0.22);
  core.position.set(0, 0.5, 0);
  group.add(core);

  const addBundledArm = (sx: number, sy: number, sz: number, px: number, py: number, pz: number) => {
    // Primary FE energy pipe
    const feArm = new THREE.Mesh(UNIT_BOX_GEO, feMat);
    feArm.scale.set(sx, sy, sz);
    feArm.position.set(px, py + 0.05, pz);
    group.add(feArm);

    // Parallel AE2 ME data & item conduit strand
    const meArm = new THREE.Mesh(UNIT_BOX_GEO, meMat);
    meArm.scale.set(sx * 0.85, sy * 0.75, sz * 0.85);
    meArm.position.set(px, py - 0.06, pz);
    group.add(meArm);

    const itemArm = new THREE.Mesh(UNIT_BOX_GEO, conduitItemMat);
    itemArm.scale.set(sx * 0.65, sy * 0.65, sz * 0.65);
    itemArm.position.set(px, py, pz + (sx > sz ? 0.06 : 0));
    group.add(itemArm);
  };

  if (neighbors.px) addBundledArm(0.42, 0.1, 0.1, 0.29, 0.5, 0);
  if (neighbors.nx) addBundledArm(0.42, 0.1, 0.1, -0.29, 0.5, 0);
  if (neighbors.py) addBundledArm(0.1, 0.42, 0.1, 0, 0.79, 0);
  if (neighbors.ny) addBundledArm(0.1, 0.42, 0.1, 0, 0.21, 0);
  if (neighbors.pz) addBundledArm(0.1, 0.1, 0.42, 0, 0.5, 0.29);
  if (neighbors.nz) addBundledArm(0.1, 0.1, 0.42, 0, 0.5, -0.29);

  const proxy = new THREE.Mesh(UNIT_BOX_GEO, invisibleHitMat);
  proxy.scale.set(0.65, 0.65, 0.65);
  proxy.position.set(0, 0.5, 0);
  proxy.userData = group.userData;
  group.add(proxy);

  group.position.set(x + 0.5, y, z + 0.5);
  return group;
}

export interface PlayerEquipmentVisualConfig {
  pickaxeTier?: PickaxeTier;
  weaponTier?: WeaponTier;
  armorTier?: ArmorTier;
  heldItemId?: ResourceItemId | null;
  equippedWeaponId?: ResourceItemId | null;
  helmetItemId?: ResourceItemId | null;
  chestplateItemId?: ResourceItemId | null;
  leggingsItemId?: ResourceItemId | null;
  bootsItemId?: ResourceItemId | null;
  offhandItemId?: ResourceItemId | null;
  ring1ItemId?: ResourceItemId | null;
  ring2ItemId?: ResourceItemId | null;
  backEquipment?: BackEquipmentKind;
  hasAngelRing?: boolean;
  hasDraconicChest?: boolean;
  hasCreativeFlightMatrix?: boolean;
}

const dynamicArmorMatCache = new Map<string, THREE.MeshStandardMaterial>();
function getDynamicGearMat(
  color: string,
  emissive?: string,
  metalness = 0.72,
  roughness = 0.28
): THREE.MeshStandardMaterial {
  const key = `${color}|${emissive || ''}|${metalness}|${roughness}`;
  const existing = dynamicArmorMatCache.get(key);
  if (existing) return existing;
  const mat = sharedMat(
    new THREE.MeshStandardMaterial({
      color,
      emissive: emissive || '#000000',
      emissiveIntensity: emissive ? 0.42 : 0,
      metalness,
      roughness,
    })
  );
  dynamicArmorMatCache.set(key, mat);
  return mat;
}

function getArmorMatForPalette(pal: ArmorVisualPalette): {
  main: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
} {
  const isLeather = pal.setId === 'leather';
  const main = getDynamicGearMat(
    pal.primary,
    pal.glow,
    isLeather ? 0.12 : 0.78,
    isLeather ? 0.78 : 0.24
  );
  const trim = getDynamicGearMat(
    pal.trim,
    pal.techVisor ? pal.glow || pal.trim : undefined,
    isLeather ? 0.15 : 0.82,
    isLeather ? 0.75 : 0.22
  );
  return { main, trim };
}

const armorLeatherMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.72, metalness: 0.15 }));
const armorLeatherTrimMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.8, metalness: 0.1 }));
const armorDusksteelMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.25, metalness: 0.85 }));
const armorDusksteelDarkMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.35, metalness: 0.78 }));
const armorTitaniumMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.18, metalness: 0.9 }));
const armorDraconicMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#f97316',
    emissive: '#ea580c',
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.82,
  })
);
const armorGoldWingMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#fde047',
    emissive: '#eab308',
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.75,
  })
);
const tinkersPurpleMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#a855f7',
    emissive: '#7e22ce',
    emissiveIntensity: 0.45,
    roughness: 0.24,
    metalness: 0.82,
  })
);

/**
 * Builds a detailed 3D Bow with curved wooden limbs, grip wrap, bowstring, and knocked flint-tipped arrow.
 */
function buildFtbBowMeshGroup(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = firewoodTimberMat;
  const gripMat = armorLeatherMat;
  const stringMat = getDynamicGearMat('#e2e8f0', undefined, 0.1, 0.85);
  const flintMat = armorDusksteelDarkMat;
  const fletchMat = powahRedMat;

  // Center grip & curved upper/lower bow staves
  g.add(box(0.055, 0.16, 0.065, gripMat, 0, 0.28, -0.02));
  g.add(box(0.048, 0.22, 0.055, woodMat, 0, 0.45, 0.02));
  g.add(box(0.044, 0.18, 0.05, woodMat, 0, 0.61, 0.09));
  g.add(box(0.048, 0.22, 0.055, woodMat, 0, 0.11, 0.02));
  g.add(box(0.044, 0.18, 0.05, woodMat, 0, -0.05, 0.09));
  // Taut bowstring
  g.add(box(0.014, 0.72, 0.014, stringMat, 0, 0.28, 0.13));
  // Knocked arrow ready to loose
  g.add(box(0.024, 0.024, 0.46, woodMat, 0, 0.28, -0.08));
  g.add(box(0.042, 0.042, 0.09, flintMat, 0, 0.28, -0.32));
  g.add(box(0.052, 0.052, 0.07, fletchMat, 0, 0.28, 0.12));
  return g;
}

/**
 * Builds a small glowing 3D ring band + mounted gemstone for equipped Ring 1 / Ring 2 slots.
 */
function buildEquippedRingBandMesh(itemId: ResourceItemId): THREE.Group {
  const g = new THREE.Group();
  const meta = ITEMS[itemId];
  const primary = meta?.color || '#facc15';
  const accent = meta?.accentColor || '#22d3ee';
  const bandMat = getDynamicGearMat(primary, primary, 0.88, 0.18);
  const gemMat = getDynamicGearMat(accent, accent, 0.65, 0.15);

  // Band wrapping around the fist/knuckle
  g.add(box(0.185, 0.038, 0.185, bandMat, 0, 0, 0));
  // Mounted glowing gemstone on top/outer side of the band
  const gem = new THREE.Mesh(UNIT_OCTA_GEO, gemMat);
  gem.scale.setScalar(0.048);
  gem.position.set(0, 0.01, -0.098);
  g.add(gem);
  return g;
}

/**
 * Builds a detailed 3D composite held-item mesh for ANY non-weapon item held in the player's hand
 * (blocks, machines, ingots, ores, torches, food, potions, armor pieces, rings, hammers, shields, etc.).
 */
function buildGenericHeldItemMeshGroup(itemId: ResourceItemId): THREE.Group {
  const g = new THREE.Group();
  const meta = ITEMS[itemId];
  const color = meta?.color || '#38bdf8';
  const accent = meta?.accentColor || '#0f172a';
  const lowerId = String(itemId).toLowerCase();

  // Shield held directly in main hand
  if (itemId === 'shield') {
    const sh = buildFtbShieldMeshGroup();
    sh.scale.setScalar(0.55);
    sh.position.set(0, 0.24, -0.04);
    sh.rotation.set(0, Math.PI * 0.5, 0);
    g.add(sh);
    return g;
  }

  // Ex Nihilo / Crafting Hammers (wood_hammer, stone_hammer, iron_hammer, diamond_hammer)
  if (lowerId.includes('hammer')) {
    const headMat = getDynamicGearMat(
      color,
      lowerId.includes('diamond') ? accent : undefined,
      lowerId.includes('wood') || lowerId.includes('stone') ? 0.15 : 0.82,
      lowerId.includes('wood') || lowerId.includes('stone') ? 0.78 : 0.24
    );
    const trimMat = getDynamicGearMat(accent, undefined, 0.4, 0.5);
    g.add(box(0.055, 0.56, 0.055, firewoodTimberMat, 0, 0.18, 0));
    g.add(box(0.075, 0.08, 0.075, trimMat, 0, 0.36, 0));
    g.add(box(0.18, 0.17, 0.34, headMat, 0, 0.45, 0));
    g.add(box(0.195, 0.13, 0.06, trimMat, 0, 0.45, -0.15));
    return g;
  }

  // Torches / Lanterns / Glow lamps
  if (lowerId.includes('torch') || lowerId.includes('lantern')) {
    const flameMat = getDynamicGearMat(color, color, 0.2, 0.2);
    const coreMat = getDynamicGearMat('#fef08a', '#f59e0b', 0.1, 0.15);
    g.add(box(0.065, 0.46, 0.065, firewoodTimberMat, 0, 0.18, 0));
    g.add(box(0.095, 0.11, 0.095, flameMat, 0, 0.44, 0));
    g.add(box(0.06, 0.08, 0.06, coreMat, 0, 0.5, 0));
    return g;
  }

  // Armor piece held in hand (miniature sculpted helmet/chestplate/leggings/boots)
  const armorPal = getArmorVisualPalette(itemId);
  if (armorPal) {
    const { main, trim } = getArmorMatForPalette(armorPal);
    const spec = getEquipmentItemSpec(itemId);
    const cat = spec?.category;
    if (cat === 'helmet') {
      g.add(box(0.24, 0.18, 0.24, main, 0, 0.26, 0));
      g.add(box(0.2, 0.06, 0.05, trim, 0, 0.22, -0.11));
    } else if (cat === 'leggings') {
      g.add(box(0.24, 0.09, 0.14, main, 0, 0.33, 0));
      g.add(box(0.095, 0.24, 0.12, main, -0.065, 0.18, 0));
      g.add(box(0.095, 0.24, 0.12, main, 0.065, 0.18, 0));
      g.add(box(0.25, 0.04, 0.15, trim, 0, 0.34, 0));
    } else if (cat === 'boots') {
      g.add(box(0.1, 0.14, 0.16, main, -0.075, 0.18, -0.02));
      g.add(box(0.1, 0.14, 0.16, main, 0.075, 0.18, -0.02));
      g.add(box(0.11, 0.04, 0.17, trim, -0.075, 0.12, -0.02));
      g.add(box(0.11, 0.04, 0.17, trim, 0.075, 0.12, -0.02));
    } else {
      // Chestplate
      g.add(box(0.26, 0.26, 0.14, main, 0, 0.26, 0));
      g.add(box(0.11, 0.11, 0.16, trim, 0, 0.28, 0));
      g.add(box(0.08, 0.12, 0.12, main, -0.16, 0.33, 0));
      g.add(box(0.08, 0.12, 0.12, main, 0.16, 0.33, 0));
    }
    return g;
  }

  // Rings, Flight Matrix, Klein Star, Philosopher's Stone
  const eqSpec = getEquipmentItemSpec(itemId);
  if (eqSpec?.category === 'ring' || lowerId.includes('ring')) {
    const bandMat = getDynamicGearMat(color, color, 0.85, 0.2);
    const gemMat = getDynamicGearMat(accent, accent, 0.5, 0.15);
    if (itemId === 'klein_star' || itemId === 'philosophers_stone' || itemId === 'creative_flight_matrix') {
      const crystal = new THREE.Mesh(UNIT_OCTA_GEO, bandMat);
      crystal.scale.setScalar(0.15);
      crystal.position.set(0, 0.26, 0);
      g.add(crystal);
      g.add(box(0.22, 0.035, 0.22, gemMat, 0, 0.26, 0));
      return g;
    }
    // Sculpted 4-segment hollow ring + radiant gem
    g.add(box(0.18, 0.035, 0.035, bandMat, 0, 0.33, 0));
    g.add(box(0.18, 0.035, 0.035, bandMat, 0, 0.17, 0));
    g.add(box(0.035, 0.16, 0.035, bandMat, -0.08, 0.25, 0));
    g.add(box(0.035, 0.16, 0.035, bandMat, 0.08, 0.25, 0));
    const gem = new THREE.Mesh(UNIT_OCTA_GEO, gemMat);
    gem.scale.setScalar(0.065);
    gem.position.set(0, 0.37, 0);
    g.add(gem);
    return g;
  }

  // Back equipment held in hand (Jetpack / Hang Glider)
  if (itemId === 'flux_jetpack') {
    g.add(box(0.09, 0.24, 0.09, armorTitaniumMat, -0.075, 0.24, 0));
    g.add(box(0.09, 0.24, 0.09, armorTitaniumMat, 0.075, 0.24, 0));
    g.add(box(0.22, 0.08, 0.07, powahRedMat, 0, 0.26, 0));
    g.add(box(0.06, 0.05, 0.06, furnaceGlowMat, -0.075, 0.1, 0));
    g.add(box(0.06, 0.05, 0.06, furnaceGlowMat, 0.075, 0.1, 0));
    return g;
  }
  if (itemId === 'hang_glider') {
    g.add(box(0.46, 0.03, 0.18, ae2CyanGlowMat, 0, 0.28, 0));
    g.add(box(0.28, 0.035, 0.1, armorTitaniumMat, 0, 0.29, 0.02));
    return g;
  }

  const mainMat = getDynamicGearMat(
    color,
    meta?.category === 'augment' || lowerId.includes('glow') || lowerId.includes('crystal') || lowerId.includes('star')
      ? accent
      : undefined,
    meta?.category === 'ingot' || meta?.category === 'machine' ? 0.8 : 0.22,
    meta?.category === 'ingot' ? 0.22 : meta?.category === 'machine' ? 0.32 : 0.72
  );
  const accentMat = getDynamicGearMat(accent, undefined, 0.45, 0.45);

  if (meta?.category === 'ingot') {
    // Beveled metallic ingot bar
    g.add(box(0.14, 0.09, 0.28, mainMat, 0, 0.2, 0));
    g.add(box(0.1, 0.04, 0.22, accentMat, 0, 0.25, 0));
    g.add(box(0.15, 0.03, 0.06, accentMat, 0, 0.2, 0));
    return g;
  }

  if (meta?.category === 'ore' || meta?.category === 'clump') {
    // Faceted rocky mineral cluster with glowing ore veins
    const rockMat = getDynamicGearMat('#64748b', undefined, 0.12, 0.88);
    const veinMat = getDynamicGearMat(color, accent, 0.6, 0.28);
    g.add(box(0.22, 0.2, 0.22, rockMat, 0, 0.22, 0));
    g.add(box(0.14, 0.14, 0.14, veinMat, 0.06, 0.27, -0.05));
    g.add(box(0.11, 0.11, 0.11, veinMat, -0.07, 0.18, 0.06));
    g.add(box(0.09, 0.09, 0.09, accentMat, 0.02, 0.31, 0.04));
    return g;
  }

  if (meta?.category === 'machine') {
    // Miniature industrial machine housing
    g.add(box(0.28, 0.28, 0.28, darkSteelMat, 0, 0.24, 0));
    g.add(box(0.22, 0.2, 0.295, mainMat, 0, 0.24, 0));
    g.add(box(0.295, 0.16, 0.2, mainMat, 0, 0.24, 0));
    g.add(box(0.16, 0.05, 0.16, accentMat, 0, 0.39, 0));
    return g;
  }

  if (meta?.category === 'block') {
    // Classic 3D voxel block cube with top/side accent trim
    g.add(box(0.26, 0.26, 0.26, mainMat, 0, 0.23, 0));
    g.add(box(0.265, 0.055, 0.265, accentMat, 0, 0.335, 0));
    g.add(box(0.265, 0.04, 0.265, accentMat, 0, 0.12, 0));
    return g;
  }

  if (meta?.category === 'consumable') {
    if (lowerId.includes('elixir') || lowerId.includes('potion') || lowerId.includes('vial')) {
      const liqMat = getDynamicGearMat(color, color, 0.25, 0.18);
      const glassMat = getDynamicGearMat('#e0f2fe', undefined, 0.2, 0.15);
      g.add(box(0.16, 0.18, 0.16, liqMat, 0, 0.19, 0));
      g.add(box(0.08, 0.09, 0.08, glassMat, 0, 0.31, 0));
      g.add(box(0.07, 0.05, 0.07, armorLeatherMat, 0, 0.37, 0));
      return g;
    }
    // Hearty voxel food / meal ration
    g.add(box(0.22, 0.12, 0.18, mainMat, 0, 0.21, 0));
    g.add(box(0.18, 0.05, 0.14, accentMat, 0, 0.28, 0));
    g.add(box(0.05, 0.07, 0.05, firewoodTimberMat, 0.07, 0.22, 0.06));
    return g;
  }

  // Default detailed tech / utility / augment / resource item module
  g.add(box(0.2, 0.2, 0.2, mainMat, 0, 0.22, 0));
  g.add(box(0.22, 0.06, 0.22, accentMat, 0, 0.22, 0));
  g.add(box(0.1, 0.24, 0.1, accentMat, 0, 0.22, 0));
  return g;
}

/**
 * Builds a detailed FTB Modded Minecraft 3D tool/weapon/held-item mesh group for either first-person or third-person hand attachment.
 */
export function buildFtbToolMeshGroup(
  pickaxeTier: string,
  heldItemId?: ResourceItemId | null,
  weaponTier?: WeaponTier,
  equippedWeaponId?: ResourceItemId | null
): THREE.Group {
  const toolGroup = new THREE.Group();
  const activeWeaponId =
    heldItemId &&
    (heldItemId === 'tinkers_hammer' ||
      heldItemId === 'draconic_staff' ||
      heldItemId === 'tinkers_cleaver' ||
      heldItemId === 'tinkers_rapier' ||
      heldItemId === 'bow' ||
      getWeaponVisualPalette(heldItemId))
      ? heldItemId
      : !heldItemId
        ? equippedWeaponId
        : null;

  // Check if player has an explicit FTB relic/tool/weapon selected in hotbar or Weapon slot
  if (activeWeaponId === 'bow') {
    return buildFtbBowMeshGroup();
  }

  if (activeWeaponId === 'tinkers_hammer') {
    // Tinkers' Construct 3x3 Manyullyn & Gold Flux Forge Hammer
    toolGroup.add(box(0.065, 0.62, 0.065, firewoodTimberMat, 0, 0.2, 0));
    toolGroup.add(box(0.085, 0.1, 0.085, warningAmberMat, 0, 0.38, 0)); // Gold flux binding
    toolGroup.add(box(0.22, 0.22, 0.48, tinkersPurpleMat, 0, 0.5, 0)); // Heavy hammer head
    toolGroup.add(box(0.24, 0.18, 0.08, warningAmberMat, 0, 0.5, -0.22)); // Front striking plate
    toolGroup.add(box(0.24, 0.18, 0.08, lightSteelMat, 0, 0.5, 0.22)); // Rear counter-face
    toolGroup.add(box(0.1, 0.25, 0.18, ae2PurpleGlowMat, 0, 0.52, 0)); // Cobalt core crest
    return toolGroup;
  }

  if (activeWeaponId === 'draconic_staff') {
    // Draconic Evolution Staff of Power
    toolGroup.add(box(0.06, 0.76, 0.06, darkSteelMat, 0, 0.26, 0));
    toolGroup.add(box(0.08, 0.12, 0.08, armorDraconicMat, 0, 0.16, 0));
    toolGroup.add(box(0.08, 0.12, 0.08, armorDraconicMat, 0, 0.44, 0));
    // Wyvern winged head + Chaos Energy Orb
    toolGroup.add(box(0.07, 0.26, 0.46, armorDraconicMat, 0, 0.64, 0));
    toolGroup.add(box(0.06, 0.18, 0.12, armorGoldWingMat, 0, 0.68, -0.25));
    toolGroup.add(box(0.06, 0.18, 0.12, armorGoldWingMat, 0, 0.68, 0.25));
    const orb = new THREE.Mesh(UNIT_OCTA_GEO, ae2CyanGlowMat);
    orb.scale.setScalar(0.14);
    orb.position.set(0, 0.72, 0);
    toolGroup.add(orb);
    return toolGroup;
  }

  if (activeWeaponId === 'tinkers_cleaver' || (heldItemId === undefined && !activeWeaponId && weaponTier === 'aether_cleaver')) {
    // Tinkers' / Redstone Arsenal Flux-Infused Broad Cleaver
    toolGroup.add(box(0.06, 0.24, 0.06, darkSteelMat, 0, 0.06, 0));
    toolGroup.add(box(0.09, 0.08, 0.28, armorGoldWingMat, 0, 0.2, 0)); // Winged crossguard
    toolGroup.add(box(0.05, 0.56, 0.16, armorDraconicMat, 0, 0.5, -0.02)); // Broad plasma blade
    toolGroup.add(box(0.06, 0.54, 0.05, armorGoldWingMat, 0, 0.5, -0.1)); // Glowing cutting edge
    return toolGroup;
  }

  if (activeWeaponId === 'tinkers_rapier') {
    // Tinkers' Construct Flux-Infused Rapier
    toolGroup.add(box(0.06, 0.22, 0.06, darkSteelMat, 0, 0.08, 0));
    toolGroup.add(box(0.14, 0.14, 0.24, armorGoldWingMat, 0, 0.22, 0)); // Swept cup hilt
    toolGroup.add(box(0.04, 0.56, 0.05, ae2CyanGlowMat, 0, 0.52, 0)); // Thin high-frequency blade
    return toolGroup;
  }

  const customWeaponPal = getWeaponVisualPalette(activeWeaponId);
  if (customWeaponPal) {
    const bladeMat = getDynamicGearMat(customWeaponPal.blade, customWeaponPal.glow, 0.8, 0.22);
    const guardMat = getDynamicGearMat(customWeaponPal.guard, undefined, 0.65, 0.35);
    const handleMat = getDynamicGearMat(customWeaponPal.handle, undefined, 0.2, 0.75);
    if (customWeaponPal.shape === 'axe') {
      toolGroup.add(box(0.055, 0.62, 0.055, handleMat, 0, 0.2, 0));
      toolGroup.add(box(0.08, 0.22, 0.26, bladeMat, 0, 0.46, -0.09));
      toolGroup.add(box(0.09, 0.12, 0.12, guardMat, 0, 0.44, 0.05));
    } else if (customWeaponPal.shape === 'disassembler') {
      toolGroup.add(box(0.06, 0.68, 0.06, handleMat, 0, 0.22, 0));
      toolGroup.add(box(0.1, 0.14, 0.18, guardMat, 0, 0.48, -0.04));
      toolGroup.add(box(0.045, 0.32, 0.16, bladeMat, 0, 0.58, -0.14));
      toolGroup.add(box(0.07, 0.09, 0.26, bladeMat, 0, 0.54, 0.02));
    } else {
      // Classic Minecraft / FTB Sword
      toolGroup.add(box(0.055, 0.22, 0.055, handleMat, 0, 0.06, 0));
      toolGroup.add(box(0.085, 0.075, 0.26, guardMat, 0, 0.2, 0));
      toolGroup.add(box(0.045, 0.54, 0.1, bladeMat, 0, 0.48, 0));
      toolGroup.add(box(0.05, 0.12, 0.06, bladeMat, 0, 0.78, 0));
    }
    return toolGroup;
  }

  // Render ANY other item selected in the player's hotbar (blocks, machines, ingots, ores, food, armor, rings, torches, etc.)
  if (heldItemId) {
    return buildGenericHeldItemMeshGroup(heldItemId);
  }

  if (pickaxeTier === 'titanium_drill' || pickaxeTier === 'mining_gadget' || pickaxeTier === 'flux_drill') {
    // Solaris Matter Drill & Direwolf20 Mining Gadget
    toolGroup.add(box(0.14, 0.18, 0.34, darkSteelMat, 0, 0.22, -0.04)); // Chassis
    toolGroup.add(box(0.16, 0.12, 0.16, powahRedMat, 0, 0.2, 0.12)); // Rear RF flux cell
    toolGroup.add(box(0.12, 0.12, 0.18, armorTitaniumMat, 0, 0.23, -0.24)); // Front barrel
    toolGroup.add(box(0.16, 0.06, 0.24, ae2CyanGlowMat, 0, 0.31, -0.06)); // Top holographic sight
    // Helical laser bore tip
    const cone = new THREE.Mesh(UNIT_OCTA_GEO, ae2CyanGlowMat);
    cone.scale.set(0.09, 0.09, 0.22);
    cone.position.set(0, 0.23, -0.4);
    toolGroup.add(cone);
    return toolGroup;
  }

  // Tinkers' Construct Modular Pickaxes (wood, stone, iron, diamond)
  const isDiamond = pickaxeTier === 'diamond';
  const isIron = pickaxeTier === 'iron';
  const isStone = pickaxeTier === 'stone';

  const headMat = isDiamond
    ? ae2CyanGlowMat
    : isIron
    ? armorTitaniumMat
    : isStone
    ? armorDusksteelDarkMat
    : firewoodTimberMat;

  const bindingMat = isDiamond
    ? tinkersPurpleMat
    : isIron
    ? powahRedMat
    : isStone
    ? copperMat
    : armorLeatherMat;

  const rodMat = isDiamond || isIron ? darkSteelMat : firewoodTimberMat;

  // Tool rod + Grip wrap + Modular Tinkers' Cross-Binding
  toolGroup.add(box(0.055, 0.58, 0.055, rodMat, 0, 0.18, 0));
  toolGroup.add(box(0.068, 0.14, 0.068, bindingMat, 0, 0.12, 0));
  toolGroup.add(box(0.085, 0.11, 0.11, bindingMat, 0, 0.43, 0));

  // Curved Tinkers' Pickaxe Head + Beveled Mining Tips
  toolGroup.add(box(0.065, 0.09, 0.38, headMat, 0, 0.44, 0));
  toolGroup.add(box(0.06, 0.08, 0.13, headMat, 0, 0.39, -0.22));
  toolGroup.add(box(0.06, 0.08, 0.13, headMat, 0, 0.39, 0.22));
  if (isIron || isDiamond) {
    // Glowing Flux capacitor strip along the pickaxe spine
    toolGroup.add(
      box(0.075, 0.04, 0.28, isDiamond ? ae2CyanGlowMat : warningAmberMat, 0, 0.49, 0)
    );
  }

  return toolGroup;
}

export function buildVoxelCharacterRig(
  appearance: CharacterAppearance,
  equipment?: PlayerEquipmentVisualConfig
): THREE.Group {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: appearance.skinColor, roughness: 0.85 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: appearance.shirtColor, roughness: 0.78 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: appearance.pantsColor, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: appearance.hairColor, roughness: 0.9 });
  const accentMat = new THREE.MeshStandardMaterial({ color: appearance.accentColor, roughness: 0.4, metalness: 0.5 });

  const armorTier: ArmorTier = equipment?.armorTier ?? 'none';
  const helmPal = getArmorVisualPalette(equipment?.helmetItemId);
  const chestPal = getArmorVisualPalette(equipment?.chestplateItemId);
  const legsPal = getArmorVisualPalette(equipment?.leggingsItemId);
  const bootsPal = getArmorVisualPalette(equipment?.bootsItemId);
  const hasDraconic = Boolean(equipment?.hasDraconicChest) || chestPal?.setId === 'draconic';
  const hasAngelRing = Boolean(equipment?.hasAngelRing);
  const backEquip: BackEquipmentKind = equipment?.backEquipment ?? 'none';

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.13, 0.33, 0);
  leftLeg.name = 'leftLeg';
  leftLeg.add(box(0.24, 0.66, 0.24, pantsMat, 0, 0, 0));

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.13, 0.33, 0);
  rightLeg.name = 'rightLeg';
  rightLeg.add(box(0.24, 0.66, 0.24, pantsMat, 0, 0, 0));

  // 3D Minecraft & FTB Armor Leggings & Boots on Legs
  const legArmorMat = legsPal
    ? getArmorMatForPalette(legsPal).main
    : hasDraconic
      ? armorDraconicMat
      : armorTier === 'titanium'
        ? armorTitaniumMat
        : armorTier === 'iron'
          ? armorDusksteelMat
          : armorTier === 'leather'
            ? armorLeatherMat
            : null;
  const bootArmorMat = bootsPal
    ? getArmorMatForPalette(bootsPal).main
    : bootsPal === null && (hasDraconic || armorTier !== 'none')
      ? hasDraconic || armorTier === 'titanium'
        ? ae2CyanGlowMat
        : armorDusksteelDarkMat
      : null;

  for (const leg of [leftLeg, rightLeg]) {
    if (legArmorMat) {
      leg.add(box(0.26, 0.28, 0.26, legArmorMat, 0, 0.02, 0)); // Leggings greave plate
    }
    if (bootArmorMat) {
      leg.add(box(0.27, 0.17, 0.28, bootArmorMat, 0, -0.25, 0.01)); // Armored boot
    }
  }
  root.add(leftLeg, rightLeg);

  // Base Torso
  root.add(box(0.52, 0.64, 0.28, shirtMat, 0, 0.98, 0));
  root.add(box(0.55, 0.1, 0.31, accentMat, 0, 0.72, 0));

  // 3D Minecraft & FTB Chestplate Overlay
  if (chestPal) {
    const { main, trim } = getArmorMatForPalette(chestPal);
    root.add(box(0.58, 0.55, 0.34, main, 0, 1.0, 0));
    if (chestPal.techVisor) {
      root.add(box(0.22, 0.22, 0.37, trim, 0, 1.04, 0));
      root.add(box(0.46, 0.09, 0.36, trim, 0, 0.83, 0));
    } else {
      root.add(box(0.32, 0.2, 0.355, trim, 0, 1.04, 0));
    }
  } else if (hasDraconic) {
    root.add(box(0.58, 0.56, 0.34, armorDraconicMat, 0, 1.0, 0));
    root.add(box(0.22, 0.22, 0.37, ae2CyanGlowMat, 0, 1.04, 0));
    root.add(box(0.42, 0.1, 0.36, armorGoldWingMat, 0, 0.84, 0));
  } else if (armorTier === 'titanium') {
    root.add(box(0.57, 0.54, 0.33, armorTitaniumMat, 0, 1.0, 0));
    root.add(box(0.2, 0.2, 0.36, ae2CyanGlowMat, 0, 1.03, 0));
    root.add(box(0.48, 0.08, 0.35, darkSteelMat, 0, 0.82, 0));
  } else if (armorTier === 'iron') {
    root.add(box(0.56, 0.52, 0.32, armorDusksteelMat, 0, 1.0, 0));
    root.add(box(0.32, 0.22, 0.34, armorDusksteelDarkMat, 0, 1.04, 0));
  } else if (armorTier === 'leather') {
    root.add(box(0.55, 0.5, 0.31, armorLeatherMat, 0, 0.99, 0));
    root.add(box(0.14, 0.48, 0.33, armorLeatherTrimMat, 0, 0.99, 0));
  }

  // 3D Back Equipment: Angel Ring Golden Wings, Creative Flight Matrix Halo/Wings, Flux Jetpack, or Hang Glider
  const hasFlightMatrix =
    Boolean(equipment?.hasCreativeFlightMatrix) ||
    equipment?.ring1ItemId === 'creative_flight_matrix' ||
    equipment?.ring2ItemId === 'creative_flight_matrix';
  if (hasAngelRing) {
    root.add(box(0.36, 0.12, 0.06, armorGoldWingMat, -0.34, 1.14, -0.2));
    root.add(box(0.44, 0.12, 0.06, armorGoldWingMat, -0.42, 1.02, -0.22));
    root.add(box(0.32, 0.1, 0.06, armorGoldWingMat, -0.32, 0.9, -0.2));
    root.add(box(0.36, 0.12, 0.06, armorGoldWingMat, 0.34, 1.14, -0.2));
    root.add(box(0.44, 0.12, 0.06, armorGoldWingMat, 0.42, 1.02, -0.22));
    root.add(box(0.32, 0.1, 0.06, armorGoldWingMat, 0.32, 0.9, -0.2));
  }
  if (hasFlightMatrix) {
    root.add(box(0.42, 0.08, 0.05, ae2CyanGlowMat, -0.38, 1.18, -0.22));
    root.add(box(0.48, 0.08, 0.05, ae2CyanGlowMat, -0.46, 1.04, -0.24));
    root.add(box(0.42, 0.08, 0.05, ae2CyanGlowMat, 0.38, 1.18, -0.22));
    root.add(box(0.48, 0.08, 0.05, ae2CyanGlowMat, 0.46, 1.04, -0.24));
    const coreHalo = new THREE.Mesh(UNIT_OCTA_GEO, ae2CyanGlowMat);
    coreHalo.scale.setScalar(0.11);
    coreHalo.position.set(0, 1.1, -0.24);
    root.add(coreHalo);
  }
  if (backEquip === 'flux_jetpack') {
    root.add(box(0.16, 0.42, 0.16, armorTitaniumMat, -0.14, 1.02, -0.24));
    root.add(box(0.16, 0.42, 0.16, armorTitaniumMat, 0.14, 1.02, -0.24));
    root.add(box(0.38, 0.14, 0.12, powahRedMat, 0, 1.06, -0.22));
    root.add(box(0.1, 0.08, 0.1, furnaceGlowMat, -0.14, 0.78, -0.24));
    root.add(box(0.1, 0.08, 0.1, furnaceGlowMat, 0.14, 0.78, -0.24));
  } else if (backEquip === 'hang_glider') {
    root.add(box(1.36, 0.05, 0.48, ae2CyanGlowMat, 0, 1.32, -0.26));
    root.add(box(0.84, 0.06, 0.28, armorTitaniumMat, 0, 1.34, -0.18));
  }

  // Sheathed Equipped Weapon across back when holding a different item in main hand
  if (
    equipment?.equippedWeaponId &&
    equipment?.heldItemId &&
    equipment.heldItemId !== equipment.equippedWeaponId
  ) {
    const backWeapon = buildFtbToolMeshGroup(
      equipment?.pickaxeTier ?? 'wood',
      equipment.equippedWeaponId,
      equipment?.weaponTier,
      equipment.equippedWeaponId
    );
    backWeapon.scale.setScalar(0.88);
    backWeapon.position.set(0.12, 0.78, -0.2);
    backWeapon.rotation.set(0.08, Math.PI * 0.5, -0.58);
    root.add(backWeapon);
  }

  // Floating shoulder relics for Klein Star / Philosopher's Stone when equipped in Ring slots
  for (const [rIdx, rId] of [
    [0, equipment?.ring1ItemId],
    [1, equipment?.ring2ItemId],
  ] as const) {
    if (rId === 'klein_star' || rId === 'philosophers_stone') {
      const rMeta = ITEMS[rId];
      const orbMat = getDynamicGearMat(
        rMeta?.color || '#38bdf8',
        rMeta?.accentColor || '#22d3ee',
        0.5,
        0.15
      );
      const relicOrb = new THREE.Mesh(UNIT_OCTA_GEO, orbMat);
      relicOrb.scale.setScalar(0.1);
      relicOrb.position.set(rIdx === 0 ? 0.54 : -0.54, 1.46, -0.05);
      root.add(relicOrb);
    }
  }

  const pauldronMat = chestPal
    ? getArmorMatForPalette(chestPal).main
    : hasDraconic
      ? armorDraconicMat
      : armorTier === 'titanium'
        ? armorTitaniumMat
        : armorTier === 'iron'
          ? armorDusksteelMat
          : armorTier === 'leather'
            ? armorLeatherMat
            : null;

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.36, 0.98, 0);
  leftArm.name = 'leftArm';
  leftArm.add(box(0.2, 0.62, 0.22, shirtMat, 0, 0, 0));
  if (pauldronMat) {
    leftArm.add(box(0.25, 0.22, 0.26, pauldronMat, -0.02, 0.22, 0));
  }
  if (equipment?.ring2ItemId) {
    const r2 = buildEquippedRingBandMesh(equipment.ring2ItemId);
    r2.scale.setScalar(1.18);
    r2.position.set(0, -0.23, 0);
    leftArm.add(r2);
  }
  if (equipment?.offhandItemId === 'shield') {
    const offhandShield = buildFtbShieldMeshGroup();
    offhandShield.scale.setScalar(0.88);
    offhandShield.position.set(-0.14, -0.06, 0.14);
    offhandShield.rotation.set(0.06, -0.36, 0.04);
    leftArm.add(offhandShield);
  } else if (equipment?.offhandItemId) {
    const offItem = buildGenericHeldItemMeshGroup(equipment.offhandItemId);
    offItem.scale.setScalar(0.75);
    offItem.position.set(0, -0.26, 0.14);
    leftArm.add(offItem);
  }

  const rightArmGroup = new THREE.Group();
  rightArmGroup.position.set(0.36, 1.24, 0);
  rightArmGroup.name = 'rightArm';
  rightArmGroup.add(box(0.2, 0.62, 0.22, shirtMat, 0, -0.26, 0));
  if (pauldronMat) {
    rightArmGroup.add(box(0.25, 0.22, 0.26, pauldronMat, 0.02, -0.04, 0));
  }
  if (equipment?.ring1ItemId) {
    const r1 = buildEquippedRingBandMesh(equipment.ring1ItemId);
    r1.scale.setScalar(1.18);
    r1.position.set(0, -0.48, 0);
    rightArmGroup.add(r1);
  }

  // Held 3D Minecraft / FTB Tool, Weapon, or Hotbar Item in Right Hand
  const heldTool = buildFtbToolMeshGroup(
    equipment?.pickaxeTier ?? 'wood',
    equipment?.heldItemId,
    equipment?.weaponTier,
    equipment?.equippedWeaponId
  );
  heldTool.position.set(0, -0.52, 0.16);
  heldTool.rotation.x = Math.PI * 0.38;
  rightArmGroup.add(heldTool);

  root.add(leftArm, rightArmGroup);

  // Head + Hair + Minecraft/FTB Armor Helmet / Visor
  root.add(box(0.46, 0.46, 0.46, skinMat, 0, 1.54, 0));
  root.add(box(0.48, 0.14, 0.48, hairMat, 0, 1.72, 0));
  root.add(box(0.07, 0.07, 0.04, charEyeMat, -0.1, 1.54, 0.23));
  root.add(box(0.07, 0.07, 0.04, charEyeMat, 0.1, 1.54, 0.23));

  if (helmPal) {
    const { main, trim } = getArmorMatForPalette(helmPal);
    root.add(box(0.52, 0.2, 0.52, main, 0, 1.73, 0));
    if (helmPal.techVisor) {
      root.add(box(0.44, 0.1, 0.06, trim, 0, 1.55, 0.24)); // Tech visor
    } else {
      root.add(box(0.1, 0.16, 0.06, trim, 0, 1.62, 0.24)); // Classic Minecraft helmet nasal guard
    }
  } else if (hasDraconic || armorTier === 'titanium') {
    const helmMat = hasDraconic ? armorDraconicMat : armorTitaniumMat;
    root.add(box(0.52, 0.18, 0.52, helmMat, 0, 1.73, 0));
    root.add(box(0.44, 0.1, 0.06, ae2CyanGlowMat, 0, 1.55, 0.24));
  } else if (armorTier === 'iron') {
    root.add(box(0.51, 0.18, 0.51, armorDusksteelMat, 0, 1.73, 0));
    root.add(box(0.1, 0.16, 0.06, armorDusksteelDarkMat, 0, 1.62, 0.24));
  } else if (armorTier === 'leather') {
    root.add(box(0.5, 0.15, 0.5, armorLeatherMat, 0, 1.72, 0));
  }

  return root;
}

export function buildPlayerNameplateSprite(
  name: string,
  accentColor = '#22d3ee',
  pvpEnabled = false
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 288;
  canvas.height = 60;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = pvpEnabled ? 'rgba(42, 10, 14, 0.9)' : 'rgba(11, 16, 26, 0.86)';
    ctx.strokeStyle = pvpEnabled ? '#ef4444' : accentColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(10, 8, 268, 44, 10);
    } else {
      ctx.rect(10, 8, 268, 44);
    }
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pvpEnabled ? '#fecaca' : '#f8fafc';
    const baseName = name.length > 13 ? `${name.slice(0, 12)}…` : name;
    const label = pvpEnabled ? `${baseName} [PvP]` : baseName;
    ctx.fillText(label, 144, 30);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.82, 0.38, 1);
  sprite.position.set(0, 2.25, 0);
  sprite.renderOrder = 10;
  return sprite;
}

export interface HiredWorkerRigParts {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  toolTip: THREE.Object3D;
  carryBundle: THREE.Group;
  nameplate: THREE.Sprite;
}

const workerSkinMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#ecc09b', roughness: 0.85 }));
const workerWoodShirtMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.82 }));
const workerWoodPantsMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.88 }));
const workerWoodHatMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.9 }));

const workerIronShirtMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.72 }));
const workerIronPantsMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.86 }));
const workerHardHatYellowMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.32, metalness: 0.25 }));

const workerStoneShirtMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.78 }));
const workerStonePantsMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.86 }));
const workerHardHatGrayMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.35, metalness: 0.55 }));

const workerFoodShirtMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#047857', roughness: 0.82 }));
const workerFoodPantsMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.88 }));
const workerStrawHatMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.92 }));

const workerEngShirtMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#0c4a6e', roughness: 0.52, metalness: 0.32 }));
const workerEngPantsMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.75, metalness: 0.2 }));
const workerEngHelmetMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.32, metalness: 0.65 }));

const workerRareShirtMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#581c87', roughness: 0.44, metalness: 0.42 }));
const workerRarePantsMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.65, metalness: 0.3 }));
const workerRareHelmetMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#2e1065', roughness: 0.28, metalness: 0.7 }));
const workerRareGlowMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#c084fc',
    emissive: '#a855f7',
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.2,
  })
);

const workerContactShadowMat = sharedMat(
  new THREE.MeshBasicMaterial({
    color: '#000000',
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  })
);

const workerCarpenterShirtMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.78 }));
const workerCarpenterApronMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.85 }));

const workerSmelterShirtMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.68, metalness: 0.25 }));
const workerSmelterApronMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.82, metalness: 0.35 }));

const workerHunterShirtMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#3f6212', roughness: 0.82 }));
const workerHunterCloakMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#365314', roughness: 0.88 }));

const workerAlchemistShirtMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#0d9488', roughness: 0.58, metalness: 0.25 }));
const workerAlchemistGlowMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#34d399',
    emissive: '#10b981',
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.2,
  })
);

const workerCourierShirtMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.55, metalness: 0.25 }));
const workerCourierVestMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.45, metalness: 0.15 }));

const workerArcanistShirtMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#701a75', roughness: 0.42, metalness: 0.48 }));
const workerArcanistGlowMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#f472b6',
    emissive: '#db2777',
    emissiveIntensity: 0.95,
    roughness: 0.18,
    metalness: 0.3,
  })
);

const WORKER_TASK_META: Record<
  WorkerTask,
  { accent: string; roleShort: string; actionLabel: string }
> = {
  wood: { accent: '#f59e0b', roleShort: 'Wood', actionLabel: 'CHOPPING' },
  iron: { accent: '#38bdf8', roleShort: 'Iron', actionLabel: 'MINING' },
  stone: { accent: '#94a3b8', roleShort: 'Stone', actionLabel: 'QUARRYING' },
  food: { accent: '#10b981', roleShort: 'Farm', actionLabel: 'TENDING CROPS' },
  engineer: { accent: '#22d3ee', roleShort: 'Engineer', actionLabel: 'TUNING' },
  rare: { accent: '#c084fc', roleShort: 'Rare', actionLabel: 'PROSPECTING' },
  carpenter: { accent: '#fb923c', roleShort: 'Carpenter', actionLabel: 'SAWING PLANKS' },
  smelter: { accent: '#f87171', roleShort: 'Foundry', actionLabel: 'FORGING INGOTS' },
  hunter: { accent: '#a3e635', roleShort: 'Hunter', actionLabel: 'HUNTING WILDS' },
  alchemist: { accent: '#2dd4bf', roleShort: 'Alchemist', actionLabel: 'CULTIVATING HERBS' },
  courier: { accent: '#38bdf8', roleShort: 'Courier', actionLabel: 'SUPPLY RUN' },
  arcanist: { accent: '#e879f9', roleShort: 'Arcanist', actionLabel: 'CHANNELING FLUX' },
};

const WORKER_NAMEPLATE_W = 224;
const WORKER_NAMEPLATE_H = 56;

function drawWorkerNameplateCanvas(
  canvas: HTMLCanvasElement,
  name: string,
  task: WorkerTask,
  active: boolean,
  starving: boolean,
  statusOverride?: string,
  isForaging?: boolean
): void {
  const meta = WORKER_TASK_META[task] || WORKER_TASK_META.wood;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, WORKER_NAMEPLATE_W, WORKER_NAMEPLATE_H);
  const borderCol = isForaging
    ? '#f59e0b'
    : starving
    ? '#ef4444'
    : !active
    ? '#64748b'
    : meta.accent;
  ctx.fillStyle = isForaging
    ? 'rgba(42, 26, 8, 0.92)'
    : starving
    ? 'rgba(46, 10, 14, 0.92)'
    : 'rgba(11, 16, 26, 0.88)';
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(6, 4, WORKER_NAMEPLATE_W - 12, WORKER_NAMEPLATE_H - 8, 7);
  } else {
    ctx.rect(6, 4, WORKER_NAMEPLATE_W - 12, WORKER_NAMEPLATE_H - 8);
  }
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const shortName = name.length > 16 ? `${name.slice(0, 15)}…` : name;
  ctx.font = 'bold 14px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(shortName, WORKER_NAMEPLATE_W * 0.5, 19);

  ctx.font = 'bold 10px ui-monospace, SFMono-Regular, monospace';
  ctx.fillStyle = isForaging
    ? '#fcd34d'
    : starving
    ? '#fca5a5'
    : !active
    ? '#94a3b8'
    : meta.accent;
  const statusText = statusOverride
    ? `${meta.roleShort} · ${statusOverride}`
    : isForaging
    ? `${meta.roleShort} · FORAGING`
    : starving
    ? `${meta.roleShort} · HUNGRY`
    : !active
    ? `${meta.roleShort} · PAUSED`
    : `${meta.roleShort} · ${meta.actionLabel}`;
  ctx.fillText(statusText, WORKER_NAMEPLATE_W * 0.5, 38);
}

export function buildWorkerNameplateSprite(
  name: string,
  task: WorkerTask,
  active: boolean,
  starving: boolean,
  statusOverride?: string,
  isForaging?: boolean
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = WORKER_NAMEPLATE_W;
  canvas.height = WORKER_NAMEPLATE_H;
  drawWorkerNameplateCanvas(canvas, name, task, active, starving, statusOverride, isForaging);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.04, 0.52, 1);
  sprite.position.set(0, 2.36, 0);
  sprite.renderOrder = 10;
  sprite.userData.canvas = canvas;
  sprite.userData.texture = tex;
  return sprite;
}

/**
 * Redraws an existing worker nameplate canvas in place (zero sprite/material/texture churn).
 */
export function updateWorkerNameplateSprite(
  sprite: THREE.Sprite,
  name: string,
  task: WorkerTask,
  active: boolean,
  starving: boolean,
  statusOverride?: string,
  isForaging?: boolean
): void {
  const canvas = sprite.userData.canvas as HTMLCanvasElement | undefined;
  const tex = sprite.userData.texture as THREE.CanvasTexture | undefined;
  if (!canvas || !tex) return;
  drawWorkerNameplateCanvas(canvas, name, task, active, starving, statusOverride, isForaging);
  tex.needsUpdate = true;
}

// --- Shared Vertex-Colored Worker Materials & Cached Per-Task Merged Limb Geometries ---
// Cuts per-worker GPU cost from ~55 draw calls (with shadow passes) down to ~7 draw calls with zero shadows.
const workerOpaqueVertexMat = sharedMat(
  new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.68,
    metalness: 0.18,
  })
);
const workerEmissiveVertexMat = sharedMat(
  new THREE.MeshBasicMaterial({
    vertexColors: true,
  })
);

interface WorkerBoxSpec {
  w: number;
  h: number;
  d: number;
  mat: THREE.Material;
  x: number;
  y: number;
  z: number;
}

interface WorkerPartMergedGeos {
  opaque: THREE.BufferGeometry | null;
  emissive: THREE.BufferGeometry | null;
}

interface CachedWorkerTaskGeos {
  leg: WorkerPartMergedGeos;
  torso: WorkerPartMergedGeos;
  head: WorkerPartMergedGeos;
  leftArm: WorkerPartMergedGeos;
  rightArm: WorkerPartMergedGeos;
  carryBundle: WorkerPartMergedGeos;
  toolTipPos: [number, number, number];
  hasArcanistRune: boolean;
}

const WORKER_TASK_GEO_CACHE = new Map<WorkerTask, CachedWorkerTaskGeos>();

function isEmissiveMat(mat: THREE.Material): boolean {
  const std = mat as THREE.MeshStandardMaterial;
  return Boolean(std.emissive && (std.emissiveIntensity ?? 0) > 0.1 && std.emissive.getHex() !== 0);
}

function mergeWorkerBoxSpecs(specs: WorkerBoxSpec[]): THREE.BufferGeometry | null {
  if (specs.length === 0) return null;
  const srcPos = UNIT_BOX_GEO.getAttribute('position') as THREE.BufferAttribute;
  const srcNorm = UNIT_BOX_GEO.getAttribute('normal') as THREE.BufferAttribute;
  const srcIdx = UNIT_BOX_GEO.getIndex();
  const vertsPerBox = srcPos.count;
  const idxPerBox = srcIdx ? srcIdx.count : vertsPerBox;

  const positions = new Float32Array(specs.length * vertsPerBox * 3);
  const normals = new Float32Array(specs.length * vertsPerBox * 3);
  const colors = new Float32Array(specs.length * vertsPerBox * 3);
  const indices = new Uint16Array(specs.length * idxPerBox);

  const tmpColor = new THREE.Color();

  for (let b = 0; b < specs.length; b++) {
    const s = specs[b];
    const matAny = s.mat as THREE.MeshStandardMaterial;
    if (matAny.color) {
      tmpColor.copy(matAny.color);
    } else {
      tmpColor.setHex(0xffffff);
    }
    const vOffset = b * vertsPerBox;
    for (let v = 0; v < vertsPerBox; v++) {
      const dst = (vOffset + v) * 3;
      positions[dst] = srcPos.getX(v) * s.w + s.x;
      positions[dst + 1] = srcPos.getY(v) * s.h + s.y;
      positions[dst + 2] = srcPos.getZ(v) * s.d + s.z;

      normals[dst] = srcNorm.getX(v);
      normals[dst + 1] = srcNorm.getY(v);
      normals[dst + 2] = srcNorm.getZ(v);

      colors[dst] = tmpColor.r;
      colors[dst + 1] = tmpColor.g;
      colors[dst + 2] = tmpColor.b;
    }

    const iOffset = b * idxPerBox;
    if (srcIdx) {
      for (let i = 0; i < idxPerBox; i++) {
        indices[iOffset + i] = srcIdx.getX(i) + vOffset;
      }
    } else {
      for (let i = 0; i < idxPerBox; i++) {
        indices[iOffset + i] = vOffset + i;
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeBoundingSphere();
  return sharedGeo(geo);
}

function splitAndMergeWorkerPart(specs: WorkerBoxSpec[]): WorkerPartMergedGeos {
  const opaqueSpecs: WorkerBoxSpec[] = [];
  const emissiveSpecs: WorkerBoxSpec[] = [];
  for (let i = 0; i < specs.length; i++) {
    if (isEmissiveMat(specs[i].mat)) {
      emissiveSpecs.push(specs[i]);
    } else {
      opaqueSpecs.push(specs[i]);
    }
  }
  return {
    opaque: mergeWorkerBoxSpecs(opaqueSpecs),
    emissive: mergeWorkerBoxSpecs(emissiveSpecs),
  };
}

function attachMergedPart(parent: THREE.Group, part: WorkerPartMergedGeos): void {
  if (part.opaque) {
    const m = new THREE.Mesh(part.opaque, workerOpaqueVertexMat);
    m.castShadow = false;
    m.receiveShadow = false;
    parent.add(m);
  }
  if (part.emissive) {
    const m = new THREE.Mesh(part.emissive, workerEmissiveVertexMat);
    m.castShadow = false;
    m.receiveShadow = false;
    parent.add(m);
  }
}

function getOrBuildWorkerTaskGeos(task: WorkerTask): CachedWorkerTaskGeos {
  const cached = WORKER_TASK_GEO_CACHE.get(task);
  if (cached) return cached;

  const shirtMat =
    task === 'wood'
      ? workerWoodShirtMat
      : task === 'carpenter'
      ? workerCarpenterShirtMat
      : task === 'iron'
      ? workerIronShirtMat
      : task === 'smelter'
      ? workerSmelterShirtMat
      : task === 'stone'
      ? workerStoneShirtMat
      : task === 'food'
      ? workerFoodShirtMat
      : task === 'hunter'
      ? workerHunterShirtMat
      : task === 'alchemist'
      ? workerAlchemistShirtMat
      : task === 'courier'
      ? workerCourierShirtMat
      : task === 'arcanist'
      ? workerArcanistShirtMat
      : task === 'rare'
      ? workerRareShirtMat
      : workerEngShirtMat;

  const pantsMat =
    task === 'wood' || task === 'carpenter'
      ? workerWoodPantsMat
      : task === 'iron' || task === 'smelter' || task === 'courier'
      ? workerIronPantsMat
      : task === 'stone'
      ? workerStonePantsMat
      : task === 'food' || task === 'hunter' || task === 'alchemist'
      ? workerFoodPantsMat
      : task === 'rare' || task === 'arcanist'
      ? workerRarePantsMat
      : workerEngPantsMat;

  const beltMat =
    task === 'engineer' || task === 'courier'
      ? ae2CyanGlowMat
      : task === 'rare'
      ? workerRareGlowMat
      : task === 'arcanist'
      ? workerArcanistGlowMat
      : task === 'alchemist'
      ? workerAlchemistGlowMat
      : task === 'iron' || task === 'smelter'
      ? warningAmberMat
      : task === 'food' || task === 'hunter'
      ? forestryGreenMat
      : darkSteelMat;

  const addSpec = (arr: WorkerBoxSpec[], w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0) => {
    arr.push({ w, h, d, mat, x, y, z });
  };

  // Leg
  const legSpecs: WorkerBoxSpec[] = [];
  addSpec(legSpecs, 0.22, 0.66, 0.22, pantsMat, 0, -0.33, 0);
  addSpec(legSpecs, 0.24, 0.14, 0.26, darkSteelMat, 0, -0.59, 0.02);

  // Torso + Apron/Vest + Backpack
  const torsoSpecs: WorkerBoxSpec[] = [];
  addSpec(torsoSpecs, 0.5, 0.62, 0.28, shirtMat, 0, 0.31, 0);
  addSpec(torsoSpecs, 0.53, 0.1, 0.31, beltMat, 0, 0.06, 0);

  if (task === 'carpenter') {
    addSpec(torsoSpecs, 0.44, 0.48, 0.04, workerCarpenterApronMat, 0, 0.26, 0.15);
  } else if (task === 'smelter') {
    addSpec(torsoSpecs, 0.46, 0.52, 0.04, workerSmelterApronMat, 0, 0.26, 0.15);
    addSpec(torsoSpecs, 0.16, 0.12, 0.05, furnaceGlowMat, 0, 0.38, 0.16);
  } else if (task === 'courier') {
    addSpec(torsoSpecs, 0.52, 0.44, 0.3, workerCourierVestMat, 0, 0.34, 0);
  } else if (task === 'alchemist') {
    addSpec(torsoSpecs, 0.12, 0.16, 0.08, workerAlchemistGlowMat, -0.14, 0.36, 0.16);
    addSpec(torsoSpecs, 0.12, 0.16, 0.08, workerRareGlowMat, 0.14, 0.28, 0.16);
  } else if (task === 'arcanist') {
    addSpec(torsoSpecs, 0.22, 0.22, 0.06, workerArcanistGlowMat, 0, 0.36, 0.15);
  }

  if (task === 'wood' || task === 'carpenter') {
    addSpec(torsoSpecs, 0.38, 0.16, 0.16, firewoodTimberMat, 0, 0.36, -0.22);
    addSpec(torsoSpecs, 0.38, 0.16, 0.16, firewoodTimberMat, 0, 0.19, -0.22);
    if (task === 'carpenter') {
      addSpec(torsoSpecs, 0.46, 0.1, 0.12, workerStrawHatMat, 0, 0.5, -0.22);
    }
  } else if (task === 'engineer' || task === 'courier') {
    addSpec(torsoSpecs, 0.38, 0.44, 0.2, darkSteelMat, 0, 0.33, -0.22);
    addSpec(torsoSpecs, 0.16, 0.28, 0.06, ae2CyanGlowMat, 0, 0.33, -0.32);
    addSpec(torsoSpecs, 0.06, 0.22, 0.06, copperMat, 0.12, 0.58, -0.22);
  } else if (task === 'food') {
    addSpec(torsoSpecs, 0.36, 0.38, 0.2, workerStrawHatMat, 0, 0.3, -0.22);
    addSpec(torsoSpecs, 0.28, 0.1, 0.14, forestryGreenMat, 0, 0.5, -0.22);
  } else if (task === 'hunter') {
    addSpec(torsoSpecs, 0.22, 0.46, 0.16, workerCarpenterApronMat, 0.08, 0.34, -0.22);
    addSpec(torsoSpecs, 0.05, 0.22, 0.05, lightSteelMat, 0.06, 0.62, -0.22);
    addSpec(torsoSpecs, 0.05, 0.22, 0.05, lightSteelMat, 0.13, 0.6, -0.22);
  } else if (task === 'alchemist') {
    addSpec(torsoSpecs, 0.36, 0.42, 0.18, workerCarpenterApronMat, 0, 0.32, -0.22);
    addSpec(torsoSpecs, 0.16, 0.24, 0.12, workerAlchemistGlowMat, -0.09, 0.48, -0.24);
    addSpec(torsoSpecs, 0.14, 0.2, 0.12, workerRareGlowMat, 0.1, 0.46, -0.24);
  } else if (task === 'rare' || task === 'arcanist') {
    addSpec(torsoSpecs, 0.38, 0.44, 0.2, workerRareHelmetMat, 0, 0.33, -0.22);
    addSpec(
      torsoSpecs,
      0.18,
      0.28,
      0.08,
      task === 'arcanist' ? workerArcanistGlowMat : workerRareGlowMat,
      0,
      0.34,
      -0.33
    );
    addSpec(torsoSpecs, 0.1, 0.14, 0.1, ae2CyanGlowMat, 0.12, 0.56, -0.22);
  } else if (task === 'smelter') {
    addSpec(torsoSpecs, 0.38, 0.42, 0.2, darkSteelMat, 0, 0.32, -0.22);
    addSpec(torsoSpecs, 0.26, 0.16, 0.08, furnaceGlowMat, 0, 0.38, -0.32);
  } else {
    addSpec(torsoSpecs, 0.34, 0.4, 0.18, darkSteelMat, 0, 0.32, -0.22);
    addSpec(torsoSpecs, 0.26, 0.12, 0.06, task === 'iron' ? copperMat : lightSteelMat, 0, 0.44, -0.31);
  }

  // Head + Headgear
  const headSpecs: WorkerBoxSpec[] = [];
  addSpec(headSpecs, 0.44, 0.44, 0.44, workerSkinMat, 0, 0.22, 0);
  addSpec(headSpecs, 0.06, 0.06, 0.04, charEyeMat, -0.09, 0.22, 0.22);
  addSpec(headSpecs, 0.06, 0.06, 0.04, charEyeMat, 0.09, 0.22, 0.22);

  if (task === 'wood') {
    addSpec(headSpecs, 0.48, 0.16, 0.48, workerWoodHatMat, 0, 0.42, 0);
    addSpec(headSpecs, 0.14, 0.1, 0.14, workerWoodHatMat, 0, 0.53, 0);
  } else if (task === 'carpenter') {
    addSpec(headSpecs, 0.48, 0.14, 0.48, workerCarpenterApronMat, 0, 0.42, 0);
    addSpec(headSpecs, 0.44, 0.05, 0.16, workerCarpenterShirtMat, 0, 0.36, 0.26);
    addSpec(headSpecs, 0.38, 0.09, 0.05, warningAmberMat, 0, 0.26, 0.23);
  } else if (task === 'iron') {
    addSpec(headSpecs, 0.5, 0.14, 0.5, workerHardHatYellowMat, 0, 0.42, 0);
    addSpec(headSpecs, 0.48, 0.06, 0.12, workerHardHatYellowMat, 0, 0.36, 0.24);
    addSpec(headSpecs, 0.12, 0.09, 0.07, warningAmberMat, 0, 0.44, 0.26);
  } else if (task === 'smelter') {
    addSpec(headSpecs, 0.5, 0.2, 0.5, darkSteelMat, 0, 0.42, 0);
    addSpec(headSpecs, 0.46, 0.14, 0.08, workerSmelterApronMat, 0, 0.25, 0.23);
    addSpec(headSpecs, 0.34, 0.05, 0.09, furnaceGlowMat, 0, 0.25, 0.24);
  } else if (task === 'stone') {
    addSpec(headSpecs, 0.5, 0.16, 0.5, workerHardHatGrayMat, 0, 0.43, 0);
    addSpec(headSpecs, 0.12, 0.06, 0.52, darkSteelMat, 0, 0.52, 0);
  } else if (task === 'food') {
    addSpec(headSpecs, 0.76, 0.06, 0.76, workerStrawHatMat, 0, 0.39, 0);
    addSpec(headSpecs, 0.44, 0.16, 0.44, workerStrawHatMat, 0, 0.48, 0);
    addSpec(headSpecs, 0.46, 0.05, 0.46, workerFoodShirtMat, 0, 0.42, 0);
  } else if (task === 'hunter') {
    addSpec(headSpecs, 0.5, 0.18, 0.5, workerHunterCloakMat, 0, 0.42, 0);
    addSpec(headSpecs, 0.08, 0.22, 0.14, warningAmberMat, 0.22, 0.52, -0.05);
  } else if (task === 'alchemist') {
    addSpec(headSpecs, 0.52, 0.18, 0.52, workerAlchemistShirtMat, 0, 0.42, 0);
    addSpec(headSpecs, 0.42, 0.1, 0.06, workerAlchemistGlowMat, 0, 0.25, 0.23);
  } else if (task === 'courier') {
    addSpec(headSpecs, 0.5, 0.14, 0.5, workerCourierShirtMat, 0, 0.42, 0);
    addSpec(headSpecs, 0.46, 0.05, 0.14, workerCourierVestMat, 0, 0.36, 0.25);
    addSpec(headSpecs, 0.44, 0.08, 0.06, ae2CyanGlowMat, 0, 0.24, 0.23);
  } else if (task === 'arcanist') {
    addSpec(headSpecs, 0.52, 0.16, 0.52, workerRareHelmetMat, 0, 0.43, 0);
    addSpec(headSpecs, 0.46, 0.1, 0.07, workerArcanistGlowMat, 0, 0.25, 0.24);
    addSpec(headSpecs, 0.1, 0.16, 0.1, armorGoldWingMat, -0.2, 0.54, 0.18);
    addSpec(headSpecs, 0.1, 0.16, 0.1, armorGoldWingMat, 0.2, 0.54, 0.18);
    addSpec(headSpecs, 0.12, 0.2, 0.1, workerArcanistGlowMat, 0, 0.56, 0.2);
  } else if (task === 'rare') {
    addSpec(headSpecs, 0.52, 0.18, 0.52, workerRareHelmetMat, 0, 0.43, 0);
    addSpec(headSpecs, 0.46, 0.1, 0.07, workerRareGlowMat, 0, 0.25, 0.24);
    addSpec(headSpecs, 0.12, 0.12, 0.08, ae2CyanGlowMat, 0, 0.52, 0.22);
  } else {
    addSpec(headSpecs, 0.5, 0.16, 0.5, workerEngHelmetMat, 0, 0.43, 0);
    addSpec(headSpecs, 0.46, 0.1, 0.06, ae2CyanGlowMat, 0, 0.25, 0.24);
  }

  // Left Arm
  const leftArmSpecs: WorkerBoxSpec[] = [];
  addSpec(leftArmSpecs, 0.19, 0.58, 0.2, shirtMat, 0, -0.24, 0);
  addSpec(leftArmSpecs, 0.17, 0.13, 0.18, workerSkinMat, 0, -0.52, 0);

  // Right Arm + Held 3D Tool (tool offset baked at y=-0.5, z=0.14)
  const rightArmSpecs: WorkerBoxSpec[] = [];
  addSpec(rightArmSpecs, 0.19, 0.58, 0.2, shirtMat, 0, -0.24, 0);
  addSpec(rightArmSpecs, 0.17, 0.13, 0.18, workerSkinMat, 0, -0.52, 0);
  const addTool = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => {
    addSpec(rightArmSpecs, w, h, d, mat, x, y - 0.5, z + 0.14);
  };

  let toolTipPos: [number, number, number] = [0, -0.48, 0.72];
  let hasArcanistRune = false;

  if (task === 'wood') {
    addTool(0.06, 0.06, 0.68, firewoodTimberMat, 0, 0.02, 0.22);
    addTool(0.07, 0.24, 0.18, lightSteelMat, 0, -0.06, 0.48);
    addTool(0.05, 0.14, 0.12, darkSteelMat, 0, 0.08, 0.48);
    toolTipPos = [0, -0.6, 0.7];
  } else if (task === 'carpenter') {
    addTool(0.07, 0.16, 0.16, firewoodTimberMat, 0, 0.02, 0.08);
    addTool(0.035, 0.14, 0.56, lightSteelMat, 0, 0.02, 0.42);
    addTool(0.04, 0.04, 0.52, darkSteelMat, 0, -0.06, 0.42);
    toolTipPos = [0, -0.54, 0.8];
  } else if (task === 'iron') {
    addTool(0.06, 0.06, 0.72, firewoodTimberMat, 0, 0.02, 0.24);
    addTool(0.07, 0.44, 0.11, lightSteelMat, 0, 0.02, 0.52);
    addTool(0.06, 0.12, 0.12, lightSteelMat, 0, -0.22, 0.46);
    addTool(0.06, 0.12, 0.12, lightSteelMat, 0, 0.26, 0.46);
    toolTipPos = [0, -0.72, 0.69];
  } else if (task === 'smelter') {
    addTool(0.065, 0.065, 0.66, darkSteelMat, 0, 0.02, 0.22);
    addTool(0.22, 0.28, 0.22, darkSteelMat, 0, 0.02, 0.52);
    addTool(0.24, 0.08, 0.24, furnaceGlowMat, 0, -0.11, 0.52);
    toolTipPos = [0, -0.64, 0.7];
  } else if (task === 'stone') {
    addTool(0.07, 0.07, 0.72, firewoodTimberMat, 0, 0.02, 0.24);
    addTool(0.22, 0.28, 0.22, darkSteelMat, 0, 0.02, 0.54);
    addTool(0.24, 0.06, 0.24, lightSteelMat, 0, -0.1, 0.54);
    toolTipPos = [0, -0.62, 0.72];
  } else if (task === 'food') {
    addTool(0.055, 0.055, 0.76, firewoodTimberMat, 0, 0.02, 0.26);
    addTool(0.08, 0.24, 0.09, lightSteelMat, 0, -0.1, 0.56);
    addTool(0.18, 0.06, 0.11, copperMat, 0, -0.22, 0.56);
    toolTipPos = [0, -0.72, 0.72];
  } else if (task === 'hunter') {
    addTool(0.05, 0.58, 0.06, firewoodTimberMat, 0, 0.02, 0.26);
    addTool(0.05, 0.12, 0.14, firewoodTimberMat, 0, 0.28, 0.18);
    addTool(0.05, 0.12, 0.14, firewoodTimberMat, 0, -0.24, 0.18);
    addTool(0.02, 0.56, 0.02, lightSteelMat, 0, 0.02, 0.12);
    addTool(0.03, 0.03, 0.48, warningAmberMat, 0, 0.02, 0.32);
    toolTipPos = [0, -0.48, 0.7];
  } else if (task === 'alchemist') {
    addTool(0.055, 0.055, 0.74, firewoodTimberMat, 0, 0.02, 0.26);
    addTool(0.16, 0.16, 0.16, workerAlchemistGlowMat, 0, 0.02, 0.58);
    addTool(0.2, 0.06, 0.06, armorGoldWingMat, 0, 0.02, 0.5);
    toolTipPos = [0, -0.48, 0.78];
  } else if (task === 'courier') {
    addTool(0.1, 0.12, 0.44, darkSteelMat, 0, 0.02, 0.2);
    addTool(0.14, 0.06, 0.18, workerCourierVestMat, 0, 0.08, 0.26);
    addTool(0.08, 0.08, 0.18, ae2CyanGlowMat, 0, 0.02, 0.46);
    toolTipPos = [0, -0.48, 0.7];
  } else if (task === 'arcanist') {
    addTool(0.06, 0.06, 0.74, darkSteelMat, 0, 0.02, 0.26);
    addTool(0.14, 0.14, 0.08, armorGoldWingMat, 0, 0.02, 0.52);
    hasArcanistRune = true;
    toolTipPos = [0, -0.48, 0.82];
  } else if (task === 'rare') {
    addTool(0.06, 0.06, 0.74, darkSteelMat, 0, 0.02, 0.24);
    addTool(0.08, 0.46, 0.12, workerRareGlowMat, 0, 0.02, 0.54);
    addTool(0.07, 0.14, 0.14, ae2CyanGlowMat, 0, -0.24, 0.48);
    addTool(0.07, 0.14, 0.14, ae2CyanGlowMat, 0, 0.28, 0.48);
    toolTipPos = [0, -0.74, 0.7];
  } else {
    addTool(0.08, 0.09, 0.62, darkSteelMat, 0, 0.02, 0.22);
    addTool(0.09, 0.22, 0.14, copperMat, 0, 0.02, 0.46);
    addTool(0.07, 0.07, 0.18, ae2CyanGlowMat, 0, 0.09, 0.56);
    addTool(0.07, 0.07, 0.18, ae2CyanGlowMat, 0, -0.05, 0.56);
    toolTipPos = [0, -0.48, 0.8];
  }

  // Carry Bundle
  const crateBodyMat =
    task === 'food' || task === 'hunter'
      ? workerStrawHatMat
      : task === 'wood' || task === 'carpenter'
      ? firewoodTimberMat
      : task === 'rare' || task === 'arcanist' || task === 'alchemist'
      ? workerRareHelmetMat
      : task === 'engineer' || task === 'courier'
      ? copperMat
      : darkSteelMat;
  const crateAccentMat =
    task === 'food' || task === 'hunter'
      ? forestryGreenMat
      : task === 'alchemist'
      ? workerAlchemistGlowMat
      : task === 'arcanist'
      ? workerArcanistGlowMat
      : task === 'iron' || task === 'smelter'
      ? warningAmberMat
      : task === 'rare'
      ? workerRareGlowMat
      : task === 'engineer' || task === 'courier'
      ? ae2CyanGlowMat
      : lightSteelMat;
  const bundleSpecs: WorkerBoxSpec[] = [];
  addSpec(bundleSpecs, 0.46, 0.34, 0.36, crateBodyMat, 0, 0, 0);
  addSpec(bundleSpecs, 0.48, 0.08, 0.38, crateAccentMat, 0, 0.14, 0);
  addSpec(bundleSpecs, 0.14, 0.14, 0.14, crateAccentMat, -0.1, 0.21, 0);
  addSpec(bundleSpecs, 0.14, 0.12, 0.14, crateAccentMat, 0.1, 0.2, 0.02);

  const built: CachedWorkerTaskGeos = {
    leg: splitAndMergeWorkerPart(legSpecs),
    torso: splitAndMergeWorkerPart(torsoSpecs),
    head: splitAndMergeWorkerPart(headSpecs),
    leftArm: splitAndMergeWorkerPart(leftArmSpecs),
    rightArm: splitAndMergeWorkerPart(rightArmSpecs),
    carryBundle: splitAndMergeWorkerPart(bundleSpecs),
    toolTipPos,
    hasArcanistRune,
  };
  WORKER_TASK_GEO_CACHE.set(task, built);
  return built;
}

export function buildHiredWorkerRig(worker: HiredWorker): HiredWorkerRigParts {
  const root = new THREE.Group();
  const task = worker.task;
  const geos = getOrBuildWorkerTaskGeos(task);

  // Grounded soft contact shadow disc at y = 0.02 (replaces expensive shadow-map casts)
  const shadowMesh = new THREE.Mesh(UNIT_CYL_8_GEO, workerContactShadowMat);
  shadowMesh.scale.set(0.42, 0.01, 0.42);
  shadowMesh.position.set(0, 0.02, 0);
  shadowMesh.castShadow = false;
  shadowMesh.receiveShadow = false;
  root.add(shadowMesh);

  // Articulated legs pivoted at hip (y = 0.66)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.13, 0.66, 0);
  attachMergedPart(leftLeg, geos.leg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.13, 0.66, 0);
  attachMergedPart(rightLeg, geos.leg);
  root.add(leftLeg, rightLeg);

  // Upper torso pivoted at waist (y = 0.66)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.66, 0);
  attachMergedPart(torsoGroup, geos.torso);

  // Articulated Head + Task-specific Headgear
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.64, 0);
  attachMergedPart(headGroup, geos.head);
  torsoGroup.add(headGroup);

  // Left Arm
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.35, 0.56, 0);
  attachMergedPart(leftArm, geos.leftArm);
  torsoGroup.add(leftArm);

  // Right Arm + Task-Specific 3D Held Tool
  const rightArm = new THREE.Group();
  rightArm.position.set(0.35, 0.56, 0);
  attachMergedPart(rightArm, geos.rightArm);
  if (geos.hasArcanistRune) {
    const runeCore = new THREE.Mesh(UNIT_OCTA_GEO, workerArcanistGlowMat);
    runeCore.scale.setScalar(0.13);
    runeCore.position.set(0, -0.48, 0.8);
    runeCore.castShadow = false;
    runeCore.receiveShadow = false;
    rightArm.add(runeCore);
  }
  const toolTip = new THREE.Object3D();
  toolTip.position.set(geos.toolTipPos[0], geos.toolTipPos[1], geos.toolTipPos[2]);
  rightArm.add(toolTip);
  torsoGroup.add(rightArm);

  // Visible 3D Carried Resource Bundle
  const carryBundle = new THREE.Group();
  carryBundle.position.set(0, 0.3, 0.42);
  attachMergedPart(carryBundle, geos.carryBundle);
  carryBundle.visible = false;
  torsoGroup.add(carryBundle);

  root.add(torsoGroup);

  const isForaging = Boolean(worker.foragingUntilMs && worker.foragingUntilMs > Date.now());
  const isStarving = Boolean(worker.starving) || (worker.hunger ?? 100) <= 0;
  const nameplate = buildWorkerNameplateSprite(
    worker.name,
    worker.task,
    worker.active,
    isStarving,
    undefined,
    isForaging
  );
  root.add(nameplate);

  return {
    root,
    torsoGroup,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    toolTip,
    carryBundle,
    nameplate,
  };
}

const tilledDirtFurrowMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#45230e', roughness: 0.92 })
);
const wetDirtFurrowMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#2e1608', roughness: 0.78 })
);
const irrigationWaterMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#0284c7',
    emissive: '#0369a1',
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.15,
  })
);
const cropWheatGoldMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.72 })
);

/**
 * Builds a 3D Protected Worker Dirt Crop Plot with raised tilled dirt furrows, central irrigation channel,
 * growing crop stalks (wheat/greens or glowing mystic herbs), and a 4-corner fenced ward enclosure
 * that protects the worker and crops from hostile mobs.
 */
export function buildWorkerCropPlotMesh(isMystic = false): THREE.Group {
  const group = new THREE.Group();

  // Raised Tilled Dirt Farmland Pad (2.4 x 2.4 blocks around the crop center)
  group.add(box(2.36, 0.12, 2.36, tilledDirtFurrowMat, 0, 0.06, 0));
  // Central irrigation water channel
  group.add(box(0.26, 0.13, 2.1, irrigationWaterMat, 0, 0.065, 0));

  // Raised dark wet soil furrows on left and right of irrigation trench
  const furrowX = [-0.78, -0.42, 0.42, 0.78];
  const cropsGroup = new THREE.Group();
  cropsGroup.name = 'cropStalks';

  for (const fx of furrowX) {
    group.add(box(0.24, 0.16, 2.08, wetDirtFurrowMat, fx, 0.08, 0));
    for (let zIdx = -2; zIdx <= 2; zIdx++) {
      const fz = zIdx * 0.42;
      const stalkMat = isMystic
        ? (Math.abs(zIdx) % 2 === 0 ? workerAlchemistGlowMat : workerRareGlowMat)
        : (Math.abs(zIdx) % 2 === 0 ? forestryGreenMat : cropWheatGoldMat);
      const stalkH = 0.28 + ((Math.abs(zIdx) + (fx > 0 ? 1 : 0)) % 2) * 0.1;
      cropsGroup.add(box(0.12, stalkH, 0.12, stalkMat, fx, 0.14 + stalkH * 0.5, fz));
      if (isMystic || Math.abs(zIdx) % 2 === 1) {
        cropsGroup.add(
          box(
            0.16,
            0.09,
            0.16,
            isMystic ? ae2CyanGlowMat : cropWheatGoldMat,
            fx,
            0.16 + stalkH,
            fz
          )
        );
      }
    }
  }
  group.add(cropsGroup);

  // Protective Oak & Iron Fence Perimeter + 4 Corner Ward Lantern Posts
  const r = 1.18;
  const wardMat = isMystic ? workerAlchemistGlowMat : warningAmberMat;
  const corners: [number, number][] = [
    [-r, -r],
    [r, -r],
    [r, r],
    [-r, r],
  ];
  for (const [cx, cz] of corners) {
    // Corner fence post
    group.add(box(0.16, 0.82, 0.16, firewoodTimberMat, cx, 0.41, cz));
    // Iron cap + Glowing Protection Ward Lantern
    group.add(box(0.2, 0.06, 0.2, darkSteelMat, cx, 0.84, cz));
    group.add(box(0.14, 0.16, 0.14, wardMat, cx, 0.94, cz));
    group.add(box(0.2, 0.05, 0.2, darkSteelMat, cx, 1.04, cz));
  }

  // Horizontal protective fence rails (North, South, West, East with slight gateway notch)
  for (const railY of [0.32, 0.62]) {
    group.add(box(2.26, 0.07, 0.07, firewoodTimberMat, 0, railY, -r));
    group.add(box(2.26, 0.07, 0.07, firewoodTimberMat, 0, railY, r));
    group.add(box(0.07, 0.07, 2.26, firewoodTimberMat, -r, railY, 0));
    group.add(box(0.07, 0.07, 2.26, firewoodTimberMat, r, railY, 0));
  }

  // Subtle glowing protection ward boundary ring
  const shieldRingMat = isMystic ? ae2CyanGlowMat : warningAmberMat;
  group.add(box(2.44, 0.03, 0.04, shieldRingMat, 0, 0.03, -r - 0.04));
  group.add(box(2.44, 0.03, 0.04, shieldRingMat, 0, 0.03, r + 0.04));
  group.add(box(0.04, 0.03, 2.44, shieldRingMat, -r - 0.04, 0.03, 0));
  group.add(box(0.04, 0.03, 2.44, shieldRingMat, r + 0.04, 0.03, 0));

  return group;
}

/**
 * Builds a contiguous 3D Protected Dirt Crop Perimeter around all worker-planted dirt farmland patches.
 * Only exposed outer edges of a worker's dirt crop patch receive oak-and-iron rails, glowing protection
 * ward lines, and corner ward lantern posts, so multi-tile dirt farms merge into a unified protected enclosure.
 */
export function buildWorkerCropProtectionPerimeter(
  deltas: Record<string, WorldVoxelDelta>,
  localUid: string
): THREE.Group {
  const group = new THREE.Group();
  const farmTiles = new Map<string, { x: number; y: number; z: number; ownerId: string }>();

  for (const d of Object.values(deltas)) {
    if (!d || (d.dimensionId || 'overworld') !== 'overworld') continue;
    if (d.workerPlanted && d.kind === 'farmland') {
      farmTiles.set(`${d.x},${d.z}`, {
        x: d.x,
        y: d.y + 1,
        z: d.z,
        ownerId: d.ownerId || '',
      });
    } else if (
      d.workerPlanted &&
      (d.kind === 'wheat_crop' || d.kind === 'carrot_crop' || d.kind === 'potato_crop')
    ) {
      const k = `${d.x},${d.z}`;
      if (!farmTiles.has(k)) {
        farmTiles.set(k, {
          x: d.x,
          y: d.y,
          z: d.z,
          ownerId: d.ownerId || '',
        });
      }
    }
  }

  if (farmTiles.size === 0) return group;

  type BoxTransform = [number, number, number, number, number, number];
  const timberInstances: BoxTransform[] = [];
  const steelInstances: BoxTransform[] = [];
  const ownedWardInstances: BoxTransform[] = [];
  const otherWardInstances: BoxTransform[] = [];

  const placedPosts = new Set<string>();
  const addCornerWardPost = (px: number, py: number, pz: number, owned: boolean) => {
    const pk = `${px.toFixed(2)},${pz.toFixed(2)}`;
    if (placedPosts.has(pk)) return;
    placedPosts.add(pk);
    timberInstances.push([0.14, 0.72, 0.14, px, py + 0.36, pz]);
    steelInstances.push([0.18, 0.06, 0.18, px, py + 0.74, pz]);
    if (owned) {
      ownedWardInstances.push([0.13, 0.14, 0.13, px, py + 0.84, pz]);
    } else {
      otherWardInstances.push([0.13, 0.14, 0.13, px, py + 0.84, pz]);
    }
  };

  for (const tile of farmTiles.values()) {
    const { x, y, z, ownerId } = tile;
    const owned = !ownerId || ownerId === localUid;
    const wardList = owned ? ownedWardInstances : otherWardInstances;

    const sameOwnerAt = (nx: number, nz: number) => {
      const n = farmTiles.get(`${nx},${nz}`);
      return Boolean(n && n.ownerId === ownerId);
    };

    const hasNorth = sameOwnerAt(x, z - 1);
    const hasSouth = sameOwnerAt(x, z + 1);
    const hasWest = sameOwnerAt(x - 1, z);
    const hasEast = sameOwnerAt(x + 1, z);

    if (!hasNorth) {
      timberInstances.push([1.02, 0.06, 0.06, x + 0.5, y + 0.36, z + 0.03]);
      wardList.push([1.04, 0.04, 0.05, x + 0.5, y + 0.04, z + 0.02]);
      addCornerWardPost(x + 0.04, y, z + 0.04, owned);
      addCornerWardPost(x + 0.96, y, z + 0.04, owned);
    }
    if (!hasSouth) {
      timberInstances.push([1.02, 0.06, 0.06, x + 0.5, y + 0.36, z + 0.97]);
      wardList.push([1.04, 0.04, 0.05, x + 0.5, y + 0.04, z + 0.98]);
      addCornerWardPost(x + 0.04, y, z + 0.96, owned);
      addCornerWardPost(x + 0.96, y, z + 0.96, owned);
    }
    if (!hasWest) {
      timberInstances.push([0.06, 0.06, 1.02, x + 0.03, y + 0.36, z + 0.5]);
      wardList.push([0.05, 0.04, 1.04, x + 0.02, y + 0.04, z + 0.5]);
      addCornerWardPost(x + 0.04, y, z + 0.04, owned);
      addCornerWardPost(x + 0.04, y, z + 0.96, owned);
    }
    if (!hasEast) {
      timberInstances.push([0.06, 0.06, 1.02, x + 0.97, y + 0.36, z + 0.5]);
      wardList.push([0.05, 0.04, 1.04, x + 0.98, y + 0.04, z + 0.5]);
      addCornerWardPost(x + 0.96, y, z + 0.04, owned);
      addCornerWardPost(x + 0.96, y, z + 0.96, owned);
    }
  }

  const addInstancedBatch = (items: BoxTransform[], mat: THREE.Material) => {
    if (items.length === 0) return;
    const inst = new THREE.InstancedMesh(UNIT_BOX_GEO, mat, items.length);
    inst.castShadow = false;
    inst.receiveShadow = false;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < items.length; i++) {
      const [sx, sy, sz, px, py, pz] = items[i];
      dummy.position.set(px, py, pz);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  };

  addInstancedBatch(timberInstances, firewoodTimberMat);
  addInstancedBatch(steelInstances, darkSteelMat);
  addInstancedBatch(ownedWardInstances, workerAlchemistGlowMat);
  addInstancedBatch(otherWardInstances, warningAmberMat);

  return group;
}

export interface HiredGuardRigParts {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  carryBundle: THREE.Group;
  nameplate: THREE.Sprite;
}

export function buildGuardNameplateSprite(
  guardName: string,
  tier: GuardTierId,
  hp: number,
  maxHp: number,
  kills: number,
  statusText: string
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 72;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const badgeColor =
    tier === 'draconic_warden' ? '#c084fc' : tier === 'diamond_sentinel' ? '#38bdf8' : '#cbd5e1';

  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  ctx.strokeStyle = badgeColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(8, 6, 240, 60, 8);
  ctx.fill();
  ctx.stroke();

  ctx.font = 'bold 18px monospace';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.fillText(`🛡️ ${guardName}`, 128, 26);

  // HP Bar
  const hpPct = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(28, 34, 200, 10);
  ctx.fillStyle = hpPct > 0.45 ? '#22c55e' : hpPct > 0.2 ? '#f59e0b' : '#ef4444';
  ctx.fillRect(28, 34, Math.round(200 * hpPct), 10);

  ctx.font = 'bold 13px monospace';
  ctx.fillStyle = badgeColor;
  ctx.fillText(`${statusText} • ⚔️${kills}`, 128, 58);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.15, 0.6, 1);
  sprite.position.set(0, 2.45, 0);
  sprite.renderOrder = 10;
  return sprite;
}

export function buildHiredGuardRig(guard: HiredGuard): HiredGuardRigParts {
  const root = new THREE.Group();
  const tier = guard.tier;

  const armorMat =
    tier === 'draconic_warden'
      ? workerRareHelmetMat
      : tier === 'diamond_sentinel'
        ? ae2CyanGlowMat
        : lightSteelMat;

  const trimMat =
    tier === 'draconic_warden'
      ? warningAmberMat
      : tier === 'diamond_sentinel'
        ? workerRareGlowMat
        : darkSteelMat;

  // Contact shadow disc
  const shadowMesh = new THREE.Mesh(UNIT_CYL_8_GEO, workerContactShadowMat);
  shadowMesh.scale.set(0.45, 0.01, 0.45);
  shadowMesh.position.set(0, 0.02, 0);
  root.add(shadowMesh);

  // Armored Greaves & Boots
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.66, 0);
  leftLeg.add(box(0.24, 0.66, 0.24, armorMat, 0, -0.33, 0));
  leftLeg.add(box(0.26, 0.16, 0.28, trimMat, 0, -0.58, 0.02));

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.66, 0);
  rightLeg.add(box(0.24, 0.66, 0.24, armorMat, 0, -0.33, 0));
  rightLeg.add(box(0.26, 0.16, 0.28, trimMat, 0, -0.58, 0.02));
  root.add(leftLeg, rightLeg);

  // Armored Chestplate & Pauldrons
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.66, 0);
  torsoGroup.add(box(0.54, 0.66, 0.32, armorMat, 0, 0.33, 0));
  torsoGroup.add(box(0.58, 0.12, 0.35, trimMat, 0, 0.08, 0));
  torsoGroup.add(box(0.22, 0.22, 0.36, trimMat, 0, 0.38, 0));

  // Mob Loot Carry Bundle (shown when guard is hauling mob loot back to claim)
  const carryBundle = new THREE.Group();
  carryBundle.position.set(0, 0.3, 0.36);
  carryBundle.add(box(0.36, 0.3, 0.32, trimMat, 0, 0, 0));
  carryBundle.add(box(0.38, 0.08, 0.34, armorMat, 0, 0.05, 0));
  carryBundle.visible = false;
  torsoGroup.add(carryBundle);

  // Head & Greathelm
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.66, 0);
  headGroup.add(box(0.46, 0.46, 0.46, armorMat, 0, 0.23, 0));
  headGroup.add(box(0.4, 0.12, 0.06, darkSteelMat, 0, 0.24, 0.23));
  headGroup.add(box(0.14, 0.18, 0.5, trimMat, 0, 0.48, 0));
  torsoGroup.add(headGroup);

  // Left Arm + Shield
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.38, 0.56, 0);
  leftArm.add(box(0.22, 0.58, 0.22, armorMat, 0, -0.24, 0));
  leftArm.add(box(0.08, 0.62, 0.48, trimMat, -0.14, -0.28, 0.12)); // Voxel tower shield
  leftArm.add(box(0.1, 0.54, 0.4, armorMat, -0.15, -0.28, 0.12));
  torsoGroup.add(leftArm);

  // Right Arm + Tiered Weapon (Iron Broadsword / Diamond Cleaver / Draconic Flux Halberd)
  const rightArm = new THREE.Group();
  rightArm.position.set(0.38, 0.56, 0);
  rightArm.add(box(0.22, 0.58, 0.22, armorMat, 0, -0.24, 0));
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.48, 0.16);
  weaponGroup.add(box(0.06, 0.06, 0.32, firewoodTimberMat, 0, 0, 0.06));
  weaponGroup.add(box(0.24, 0.08, 0.08, trimMat, 0, 0, 0.22));
  const bladeLen = tier === 'draconic_warden' ? 0.86 : tier === 'diamond_sentinel' ? 0.74 : 0.64;
  const bladeW = tier === 'diamond_sentinel' ? 0.16 : 0.11;
  weaponGroup.add(box(bladeW, 0.06, bladeLen, armorMat, 0, 0, 0.24 + bladeLen * 0.5));
  rightArm.add(weaponGroup);
  torsoGroup.add(rightArm);

  root.add(torsoGroup);

  const nameplate = buildGuardNameplateSprite(
    guard.name,
    guard.tier,
    guard.hp,
    guard.maxHp,
    guard.kills ?? guard.mobsSlain ?? guard.totalKills ?? 0,
    guard.stance === 'hold_post' ? 'HOLDING POST' : guard.stance === 'follow_owner' ? 'ESCORTING' : 'PATROLLING'
  );
  root.add(nameplate);

  return {
    root,
    torsoGroup,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    carryBundle,
    nameplate,
  };
}

export interface HostileMobRigParts {
  headGroup: THREE.Group;
  leftArmGroup: THREE.Group;
  rightArmGroup: THREE.Group;
  leftLegGroup: THREE.Group;
  rightLegGroup: THREE.Group;
  hpBarGroup: THREE.Group;
  hpBarFill: THREE.Mesh;
  sunFireGroup: THREE.Group;
  tintTargets: Array<{ mesh: THREE.Mesh; baseMat: THREE.Material }>;
}

export function buildHostileMobRig(kind: RegularHostileMobKind): THREE.Group {
  const root = new THREE.Group();
  const isGolem = kind === 'slag_golem';
  const isIceWraith = kind === 'ice_wraith';
  const isSandCreeper = kind === 'sand_creeper';
  const isCreeper = kind === 'creeper';
  const isZombie = kind === 'zombie';
  const isSkeleton = kind === 'skeleton';
  const isWitherSkeleton = kind === 'wither_skeleton';
  const isSpider = kind === 'spider';
  const isEnderman = kind === 'enderman';
  const isBlaze = kind === 'blaze';
  const isCanyonHusk = kind === 'canyon_husk';
  const isShadowStalker = kind === 'shadow_stalker';

  const skinMat = isCreeper
    ? mcCreeperGreenMat
    : isZombie
      ? mcZombieSkinMat
      : isSkeleton
        ? mcSkeletonBoneMat
        : isWitherSkeleton
          ? mcWitherBodyMat
          : isSpider
            ? mcSpiderBodyMat
            : isEnderman
              ? mcEndermanBodyMat
              : isBlaze
                ? mcBlazeCoreMat
                : isGolem
                  ? golemBodyMat
                  : isIceWraith
                    ? iceWraithRobeMat
                    : isSandCreeper
                      ? sandCreeperBodyMat
                      : isCanyonHusk
                        ? canyonHuskSkinMat
                        : isShadowStalker
                          ? shadowStalkerBodyMat
                          : stalkerBodyMat;

  const torsoMat = isCreeper
    ? mcCreeperGreenMat
    : isZombie
      ? mcZombieShirtMat
      : isSkeleton
        ? mcSkeletonBoneMat
        : isWitherSkeleton
          ? mcWitherBodyMat
          : isSpider
            ? mcSpiderBodyMat
            : isEnderman
              ? mcEndermanBodyMat
              : isBlaze
                ? mcBlazeCoreMat
                : isGolem
                  ? golemTrimMat
                  : isIceWraith
                    ? iceWraithCrystalMat
                    : isSandCreeper
                      ? sandCreeperCamoMat
                      : isCanyonHusk
                        ? canyonHuskWrapMat
                        : isShadowStalker
                          ? shadowStalkerCloakMat
                          : stalkerShirtMat;

  const legMat = isCreeper
    ? mcCreeperDarkMat
    : isZombie
      ? mcZombiePantsMat
      : isSkeleton
        ? mcSkeletonBoneMat
        : isWitherSkeleton
          ? mcWitherBodyMat
          : isSpider
            ? mcSpiderBodyMat
            : isEnderman
              ? mcEndermanBodyMat
              : isBlaze
                ? furnaceGlowMat
                : isGolem
                  ? golemBodyMat
                  : isIceWraith
                    ? iceWraithRobeMat
                    : isSandCreeper
                      ? sandCreeperBodyMat
                      : isCanyonHusk
                        ? canyonHuskArmorMat
                        : isShadowStalker
                          ? shadowStalkerBodyMat
                          : stalkerPantsMat;

  const eyeMat = isCreeper
    ? sandCreeperMouthMat
    : isZombie
      ? sandCreeperMouthMat
      : isSkeleton || isWitherSkeleton
        ? mcSkeletonDarkMat
        : isSpider
          ? stalkerEyeMat
          : isEnderman
            ? shadowStalkerEyeMat
            : isBlaze
              ? mobFireInnerMat
              : isGolem
                ? golemEyeMat
                : isIceWraith
                  ? iceWraithEyeMat
                  : isSandCreeper
                    ? sandCreeperEyeMat
                    : isCanyonHusk
                      ? golemEyeMat
                      : isShadowStalker
                        ? shadowStalkerEyeMat
                        : stalkerEyeMat;

  const s = isGolem
    ? 1.18
    : isWitherSkeleton
      ? 1.2
      : isEnderman
        ? 1.0
        : isCanyonHusk
          ? 1.06
          : isShadowStalker
            ? 1.04
            : 0.98;
  const tintTargets: Array<{ mesh: THREE.Mesh; baseMat: THREE.Material }> = [];
  const trackMesh = (m: THREE.Mesh, baseMat: THREE.Material) => {
    tintTargets.push({ mesh: m, baseMat });
    return m;
  };

  const leftLegGroup = new THREE.Group();
  const rightLegGroup = new THREE.Group();
  const leftArmGroup = new THREE.Group();
  const rightArmGroup = new THREE.Group();
  const headGroup = new THREE.Group();

  if (isSpider) {
    // Authentic low-profile 8-legged Minecraft Spider with glowing red eyes
    leftLegGroup.position.set(0, 0.36, 0);
    rightLegGroup.position.set(0, 0.36, 0);
    for (let i = 0; i < 4; i++) {
      const zOff = -0.34 + i * 0.22;
      const legL = trackMesh(box(0.62, 0.1, 0.1, mcSpiderBodyMat, -0.42, -0.1, zOff), mcSpiderBodyMat);
      legL.rotation.z = 0.35;
      leftLegGroup.add(legL);
      const legR = trackMesh(box(0.62, 0.1, 0.1, mcSpiderBodyMat, 0.42, -0.1, zOff), mcSpiderBodyMat);
      legR.rotation.z = -0.35;
      rightLegGroup.add(legR);
    }
    const abdomen = trackMesh(box(0.68, 0.46, 0.72, mcSpiderBodyMat, 0, 0.48, -0.34), mcSpiderBodyMat);
    const thorax = trackMesh(box(0.46, 0.34, 0.36, mcSpiderBodyMat, 0, 0.44, 0.18), mcSpiderBodyMat);
    headGroup.position.set(0, 0.42, 0.42);
    headGroup.add(
      trackMesh(box(0.44, 0.36, 0.36, mcSpiderBodyMat, 0, 0, 0), mcSpiderBodyMat),
      box(0.08, 0.06, 0.05, stalkerEyeMat, -0.11, 0.05, 0.18),
      box(0.08, 0.06, 0.05, stalkerEyeMat, 0.11, 0.05, 0.18),
      box(0.05, 0.05, 0.05, stalkerEyeMat, -0.17, -0.02, 0.18),
      box(0.05, 0.05, 0.05, stalkerEyeMat, 0.17, -0.02, 0.18)
    );
    root.add(leftLegGroup, rightLegGroup, abdomen, thorax, headGroup, leftArmGroup, rightArmGroup);
  } else if (isEnderman) {
    // Authentic tall 2.9-block Minecraft Enderman with long thin limbs and glowing violet eyes
    leftLegGroup.position.set(-0.15, 1.38, 0);
    leftLegGroup.add(trackMesh(box(0.14, 1.38, 0.14, mcEndermanBodyMat, 0, -0.69, 0), mcEndermanBodyMat));
    rightLegGroup.position.set(0.15, 1.38, 0);
    rightLegGroup.add(trackMesh(box(0.14, 1.38, 0.14, mcEndermanBodyMat, 0, -0.69, 0), mcEndermanBodyMat));
    const torsoMesh = trackMesh(box(0.48, 0.74, 0.26, mcEndermanBodyMat, 0, 1.75, 0), mcEndermanBodyMat);
    leftArmGroup.position.set(-0.32, 2.08, 0);
    leftArmGroup.add(trackMesh(box(0.12, 1.42, 0.12, mcEndermanBodyMat, 0, -0.7, 0), mcEndermanBodyMat));
    rightArmGroup.position.set(0.32, 2.08, 0);
    rightArmGroup.add(trackMesh(box(0.12, 1.42, 0.12, mcEndermanBodyMat, 0, -0.7, 0), mcEndermanBodyMat));
    headGroup.position.set(0, 2.14, 0);
    headGroup.add(
      trackMesh(box(0.48, 0.48, 0.48, mcEndermanBodyMat, 0, 0.24, 0), mcEndermanBodyMat),
      box(0.16, 0.06, 0.05, shadowStalkerEyeMat, -0.12, 0.24, 0.245),
      box(0.16, 0.06, 0.05, shadowStalkerEyeMat, 0.12, 0.24, 0.245)
    );
    root.add(leftLegGroup, rightLegGroup, torsoMesh, leftArmGroup, rightArmGroup, headGroup);
  } else if (isBlaze) {
    // Authentic floating Nether Blaze with spinning golden blaze rods
    leftLegGroup.position.set(0, 0.7, 0);
    rightLegGroup.position.set(0, 0.7, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      leftLegGroup.add(
        trackMesh(box(0.1, 0.58, 0.1, mcBlazeCoreMat, Math.cos(a) * 0.42, 0.15, Math.sin(a) * 0.42), mcBlazeCoreMat)
      );
      rightLegGroup.add(
        trackMesh(box(0.1, 0.58, 0.1, furnaceGlowMat, Math.cos(a + 0.78) * 0.28, -0.18, Math.sin(a + 0.78) * 0.28), furnaceGlowMat)
      );
    }
    const corePillar = trackMesh(box(0.24, 0.85, 0.24, furnaceGlowMat, 0, 0.88, 0), furnaceGlowMat);
    headGroup.position.set(0, 1.38, 0);
    headGroup.add(
      trackMesh(box(0.46, 0.46, 0.46, mcBlazeCoreMat, 0, 0.23, 0), mcBlazeCoreMat),
      box(0.11, 0.08, 0.05, mobFireInnerMat, -0.11, 0.26, 0.24),
      box(0.11, 0.08, 0.05, mobFireInnerMat, 0.11, 0.26, 0.24)
    );
    root.add(leftLegGroup, rightLegGroup, corePillar, headGroup, leftArmGroup, rightArmGroup);
  } else {
    if (isCreeper || isSandCreeper) {
      // Classic 4-legged Minecraft Creeper stance: front/back pairs stride oppositely
      leftLegGroup.position.set(0, 0.44 * s, 0);
      leftLegGroup.add(
        trackMesh(box(0.24 * s, 0.44 * s, 0.24 * s, legMat, -0.15 * s, -0.22 * s, 0.18 * s), legMat),
        trackMesh(box(0.24 * s, 0.44 * s, 0.24 * s, legMat, 0.15 * s, -0.22 * s, -0.18 * s), legMat)
      );
      rightLegGroup.position.set(0, 0.44 * s, 0);
      rightLegGroup.add(
        trackMesh(box(0.24 * s, 0.44 * s, 0.24 * s, legMat, 0.15 * s, -0.22 * s, 0.18 * s), legMat),
        trackMesh(box(0.24 * s, 0.44 * s, 0.24 * s, legMat, -0.15 * s, -0.22 * s, -0.18 * s), legMat)
      );
    } else if (isIceWraith) {
      leftLegGroup.position.set(-0.14 * s, 0.66 * s, 0);
      leftLegGroup.add(
        trackMesh(box(0.18 * s, 0.42 * s, 0.22 * s, iceWraithRobeMat, 0, -0.22 * s, 0), iceWraithRobeMat),
        box(0.1 * s, 0.22 * s, 0.1 * s, iceWraithCrystalMat, 0, -0.42 * s, 0)
      );
      rightLegGroup.position.set(0.14 * s, 0.66 * s, 0);
      rightLegGroup.add(
        trackMesh(box(0.18 * s, 0.42 * s, 0.22 * s, iceWraithRobeMat, 0, -0.22 * s, 0), iceWraithRobeMat),
        box(0.1 * s, 0.22 * s, 0.1 * s, iceWraithCrystalMat, 0, -0.42 * s, 0)
      );
    } else {
      const legW = isSkeleton || isWitherSkeleton ? 0.13 * s : 0.24 * s;
      leftLegGroup.position.set(-0.15 * s, 0.64 * s, 0);
      leftLegGroup.add(trackMesh(box(legW, 0.64 * s, legW, legMat, 0, -0.32 * s, 0), legMat));
      rightLegGroup.position.set(0.15 * s, 0.64 * s, 0);
      rightLegGroup.add(trackMesh(box(legW, 0.64 * s, legW, legMat, 0, -0.32 * s, 0), legMat));
    }

    const torsoY = isCreeper || isSandCreeper ? 0.88 * s : 0.98 * s;
    const torsoW = isCreeper || isSandCreeper ? 0.46 * s : isSkeleton || isWitherSkeleton ? 0.44 * s : 0.56 * s;
    const torsoH = isCreeper || isSandCreeper ? 0.86 * s : 0.68 * s;
    const torsoD = isCreeper || isSandCreeper ? 0.34 * s : isSkeleton || isWitherSkeleton ? 0.22 * s : 0.32 * s;
    const torsoMesh = trackMesh(box(torsoW, torsoH, torsoD, torsoMat, 0, torsoY, 0), torsoMat);
    root.add(leftLegGroup, rightLegGroup, torsoMesh);

    if (isCreeper) {
      // Iconic mottled green creeper camouflage pixels
      root.add(
        trackMesh(box(0.5 * s, 0.22 * s, 0.36 * s, mcCreeperDarkMat, 0, 0.72 * s, 0), mcCreeperDarkMat),
        trackMesh(box(0.2 * s, 0.2 * s, 0.36 * s, mcCreeperDarkMat, 0.12 * s, 1.05 * s, 0), mcCreeperDarkMat)
      );
    } else if (isSkeleton || isWitherSkeleton) {
      // Ribcage bars
      for (const ry of [0.84, 0.98, 1.12]) {
        root.add(box(0.46 * s, 0.05 * s, 0.24 * s, mcSkeletonDarkMat, 0, ry * s, 0));
      }
    } else if (isGolem) {
      root.add(box(0.24 * s, 0.24 * s, 0.36 * s, furnaceGlowMat, 0, 1.02 * s, 0));
      root.add(trackMesh(box(0.24 * s, 0.18 * s, 0.32 * s, golemTrimMat, -0.38 * s, 1.32 * s, 0), golemTrimMat));
      root.add(trackMesh(box(0.24 * s, 0.18 * s, 0.32 * s, golemTrimMat, 0.38 * s, 1.32 * s, 0), golemTrimMat));
    } else if (isIceWraith) {
      root.add(box(0.2 * s, 0.3 * s, 0.36 * s, iceWraithEyeMat, 0, 1.02 * s, 0));
      const leftShard = new THREE.Mesh(UNIT_CONE_6_GEO, iceWraithCrystalMat);
      leftShard.scale.set(0.11 * s, 0.42 * s, 0.11 * s);
      leftShard.position.set(-0.44 * s, 1.46 * s, -0.05 * s);
      leftShard.rotation.z = 0.28;
      const rightShard = new THREE.Mesh(UNIT_CONE_6_GEO, iceWraithCrystalMat);
      rightShard.scale.set(0.11 * s, 0.42 * s, 0.11 * s);
      rightShard.position.set(0.44 * s, 1.46 * s, -0.05 * s);
      rightShard.rotation.z = -0.28;
      root.add(leftShard, rightShard);
    } else if (isSandCreeper) {
      root.add(
        trackMesh(box(0.5 * s, 0.24 * s, 0.36 * s, sandCreeperBodyMat, 0, 0.68 * s, 0), sandCreeperBodyMat),
        box(0.18 * s, 0.26 * s, 0.37 * s, warningAmberMat, 0, 0.96 * s, 0)
      );
    } else if (isCanyonHusk) {
      root.add(
        box(0.6 * s, 0.14 * s, 0.36 * s, canyonHuskArmorMat, 0, 1.12 * s, 0),
        box(0.2 * s, 0.2 * s, 0.37 * s, warningAmberMat, 0, 0.96 * s, 0),
        trackMesh(box(0.24 * s, 0.16 * s, 0.34 * s, canyonHuskArmorMat, -0.38 * s, 1.28 * s, 0), canyonHuskArmorMat),
        trackMesh(box(0.24 * s, 0.16 * s, 0.34 * s, canyonHuskArmorMat, 0.38 * s, 1.28 * s, 0), canyonHuskArmorMat)
      );
    } else if (isShadowStalker) {
      root.add(
        box(0.18 * s, 0.28 * s, 0.36 * s, shadowStalkerEyeMat, 0, 1.02 * s, 0),
        trackMesh(box(0.64 * s, 0.16 * s, 0.38 * s, shadowStalkerCloakMat, 0, 1.28 * s, 0), shadowStalkerCloakMat)
      );
    }

    leftArmGroup.position.set(-0.4 * s, 1.24 * s, 0);
    rightArmGroup.position.set(0.4 * s, 1.24 * s, 0);

    if (!isCreeper && !isSandCreeper) {
      const armW = isSkeleton || isWitherSkeleton ? 0.12 * s : isIceWraith ? 0.16 * s : 0.22 * s;
      const armH = isShadowStalker ? 0.74 * s : 0.66 * s;
      leftArmGroup.add(trackMesh(box(armW, armH, armW, skinMat, 0, -0.25 * s, 0), skinMat));
      rightArmGroup.add(trackMesh(box(armW, armH, armW, skinMat, 0, -0.25 * s, 0), skinMat));
      if (isSkeleton) {
        // Held wooden Bow in right hand!
        rightArmGroup.add(
          box(0.06 * s, 0.66 * s, 0.06 * s, firewoodTimberMat, 0, -0.52 * s, 0.18 * s),
          box(0.04 * s, 0.56 * s, 0.03 * s, mcSkeletonBoneMat, 0, -0.52 * s, 0.08 * s)
        );
      } else if (isWitherSkeleton) {
        // Held Stone Sword
        rightArmGroup.add(
          box(0.07 * s, 0.78 * s, 0.12 * s, stoneMasonryMat, 0, -0.68 * s, 0.18 * s),
          box(0.08 * s, 0.08 * s, 0.26 * s, darkSteelMat, 0, -0.38 * s, 0.18 * s)
        );
      } else if (isIceWraith) {
        leftArmGroup.add(box(0.12 * s, 0.2 * s, 0.12 * s, iceWraithCrystalMat, 0, -0.58 * s, 0));
        rightArmGroup.add(box(0.12 * s, 0.2 * s, 0.12 * s, iceWraithCrystalMat, 0, -0.58 * s, 0));
      }
      leftArmGroup.rotation.x = isZombie || isSkeleton ? -Math.PI * 0.48 : -Math.PI * 0.42;
      rightArmGroup.rotation.x = isZombie || isSkeleton ? -Math.PI * 0.48 : -Math.PI * 0.42;
    }
    root.add(leftArmGroup, rightArmGroup);

    headGroup.position.set(0, 1.32 * s, 0);
    const headMesh = trackMesh(box(0.48 * s, 0.48 * s, 0.48 * s, skinMat, 0, 0.24 * s, 0), skinMat);
    const leftEye = box(0.11 * s, 0.08 * s, 0.05 * s, eyeMat, -0.11 * s, 0.26 * s, 0.24 * s);
    const rightEye = box(0.11 * s, 0.08 * s, 0.05 * s, eyeMat, 0.11 * s, 0.26 * s, 0.24 * s);
    headGroup.add(headMesh, leftEye, rightEye);

    if (isCreeper || isSandCreeper) {
      headGroup.add(
        box(0.14 * s, 0.1 * s, 0.05 * s, sandCreeperMouthMat, 0, 0.15 * s, 0.245 * s),
        box(0.07 * s, 0.12 * s, 0.05 * s, sandCreeperMouthMat, -0.09 * s, 0.09 * s, 0.245 * s),
        box(0.07 * s, 0.12 * s, 0.05 * s, sandCreeperMouthMat, 0.09 * s, 0.09 * s, 0.245 * s)
      );
    } else if (isIceWraith) {
      for (const cx of [-0.15, 0, 0.15]) {
        const spike = new THREE.Mesh(UNIT_CONE_6_GEO, iceWraithCrystalMat);
        spike.scale.set(0.08 * s, (cx === 0 ? 0.34 : 0.24) * s, 0.08 * s);
        spike.position.set(cx * s, 0.56 * s, 0);
        headGroup.add(spike);
      }
    } else if (isCanyonHusk) {
      headGroup.add(
        trackMesh(box(0.52 * s, 0.14 * s, 0.52 * s, canyonHuskWrapMat, 0, 0.44 * s, 0), canyonHuskWrapMat),
        box(0.5 * s, 0.06 * s, 0.5 * s, canyonHuskArmorMat, 0, 0.36 * s, 0)
      );
    } else if (isShadowStalker) {
      headGroup.add(
        box(0.08 * s, 0.28 * s, 0.08 * s, shadowStalkerEyeMat, -0.22 * s, 0.56 * s, 0),
        box(0.08 * s, 0.28 * s, 0.08 * s, shadowStalkerEyeMat, 0.22 * s, 0.56 * s, 0)
      );
    }
    root.add(headGroup);
  }

  // Daytime Sunlight Fire Wrap (animated multi-tongue blaze around burning undead mobs)
  const sunFireGroup = new THREE.Group();
  sunFireGroup.position.set(0, 0.35 * s, 0);
  const flameOffsets: Array<[number, number, number, number, number, number, THREE.Material]> = [
    [0, 0.55 * s, 0.24 * s, 0.58 * s, 0.92 * s, 0.16 * s, mobFireOuterMat],
    [0, 0.55 * s, -0.24 * s, 0.58 * s, 0.92 * s, 0.16 * s, mobFireOuterMat],
    [-0.32 * s, 0.58 * s, 0, 0.18 * s, 0.88 * s, 0.44 * s, mobFireOuterMat],
    [0.32 * s, 0.58 * s, 0, 0.18 * s, 0.88 * s, 0.44 * s, mobFireOuterMat],
    [0, 1.05 * s, 0.08 * s, 0.42 * s, 0.72 * s, 0.36 * s, mobFireInnerMat],
    [0, 1.48 * s, 0, 0.28 * s, 0.48 * s, 0.28 * s, mobFireInnerMat],
  ];
  for (let fi = 0; fi < flameOffsets.length; fi++) {
    const [fx, fy, fz, fw, fh, fd, fmat] = flameOffsets[fi];
    const tongue = box(fw, fh, fd, fmat, fx, fy, fz);
    tongue.userData.baseY = fy;
    tongue.userData.phase = fi * 1.37;
    sunFireGroup.add(tongue);
  }
  sunFireGroup.visible = false;
  root.add(sunFireGroup);

  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.set(0, isEnderman ? 2.86 : isSpider ? 1.15 : 2.12 * s, 0);
  const hpBg = box(0.86, 0.11, 0.04, mobHpBgMat, 0, 0, 0);
  const hpBarFill = box(0.8, 0.07, 0.05, mobHpGreenMat, 0, 0, 0.005);
  hpBarGroup.add(hpBg, hpBarFill);
  root.add(hpBarGroup);

  const parts: HostileMobRigParts = {
    headGroup,
    leftArmGroup,
    rightArmGroup,
    leftLegGroup,
    rightLegGroup,
    hpBarGroup,
    hpBarFill,
    sunFireGroup,
    tintTargets,
  };
  root.userData.mobParts = parts;
  root.userData.creeperSwellMat = mcCreeperSwellMat;

  return root;
}

export function buildWorldBossRig(bossId: BossId): THREE.Group {
  const root = new THREE.Group();
  const isWither = bossId === 'wither';
  const isDragon = bossId === 'ender_dragon' || bossId === 'chaos_guardian';
  const isChaosGuardian = bossId === 'chaos_guardian';
  const isWarden = bossId === 'mech_warden';
  const isCinder = bossId === 'cinder_colossus';
  const s = isChaosGuardian ? 2.75 : isDragon ? 2.4 : isWither ? 1.9 : isCinder ? 2.35 : isWarden ? 2.15 : 2.05;

  const tintTargets: Array<{ mesh: THREE.Mesh; baseMat: THREE.Material }> = [];
  const trackMesh = (m: THREE.Mesh, baseMat: THREE.Material) => {
    tintTargets.push({ mesh: m, baseMat });
    return m;
  };

  const leftLegGroup = new THREE.Group();
  const rightLegGroup = new THREE.Group();
  const leftArmGroup = new THREE.Group();
  const rightArmGroup = new THREE.Group();
  const headGroup = new THREE.Group();

  if (isWither) {
    // Authentic Floating 3-Headed Minecraft Wither Boss
    const spine = trackMesh(box(0.28 * s, 1.35 * s, 0.28 * s, mcWitherBodyMat, 0, 1.35 * s, 0), mcWitherBodyMat);
    const shoulders = trackMesh(box(1.55 * s, 0.24 * s, 0.28 * s, mcWitherBodyMat, 0, 1.95 * s, 0), mcWitherBodyMat);
    root.add(spine, shoulders);
    for (const ry of [1.15, 1.4, 1.65]) {
      root.add(trackMesh(box(0.76 * s, 0.1 * s, 0.34 * s, mcWitherBodyMat, 0, ry * s, 0), mcWitherBodyMat));
    }
    headGroup.position.set(0, 2.08 * s, 0);
    // Center primary Wither skull + 2 side skulls
    for (const [hx, hs] of [
      [0, 0.56],
      [-0.62, 0.4],
      [0.62, 0.4],
    ]) {
      headGroup.add(
        trackMesh(box(hs * s, hs * s, hs * s, mcWitherBodyMat, hx * s, (hs * 0.5) * s, 0), mcWitherBodyMat),
        box(hs * 0.24 * s, hs * 0.14 * s, 0.06 * s, ae2CyanGlowMat, (hx - hs * 0.22) * s, (hs * 0.55) * s, (hs * 0.51) * s),
        box(hs * 0.24 * s, hs * 0.14 * s, 0.06 * s, ae2CyanGlowMat, (hx + hs * 0.22) * s, (hs * 0.55) * s, (hs * 0.51) * s)
      );
    }
    root.add(headGroup, leftLegGroup, rightLegGroup, leftArmGroup, rightArmGroup);
  } else if (isDragon) {
    // Authentic Winged Minecraft Ender Dragon Boss
    const body = trackMesh(box(0.9 * s, 0.72 * s, 2.1 * s, mcDragonScaleMat, 0, 1.8 * s, 0), mcDragonScaleMat);
    const tail = trackMesh(box(0.36 * s, 0.34 * s, 1.6 * s, mcDragonScaleMat, 0, 1.85 * s, -1.75 * s), mcDragonScaleMat);
    // Dorsal silver-purple spine crests
    for (let i = -2; i <= 2; i++) {
      root.add(box(0.14 * s, 0.24 * s, 0.22 * s, lightSteelMat, 0, 2.26 * s, i * 0.38 * s));
    }
    // Sweeping articulated dragon wings (driven by leftArmGroup / rightArmGroup swing!)
    leftArmGroup.position.set(-0.45 * s, 2.05 * s, 0.2 * s);
    leftArmGroup.add(
      trackMesh(box(1.9 * s, 0.08 * s, 0.95 * s, mcDragonWingMat, -0.95 * s, 0, 0), mcDragonWingMat),
      box(1.9 * s, 0.12 * s, 0.14 * s, mcDragonScaleMat, -0.95 * s, 0.04 * s, 0.46 * s)
    );
    rightArmGroup.position.set(0.45 * s, 2.05 * s, 0.2 * s);
    rightArmGroup.add(
      trackMesh(box(1.9 * s, 0.08 * s, 0.95 * s, mcDragonWingMat, 0.95 * s, 0, 0), mcDragonWingMat),
      box(1.9 * s, 0.12 * s, 0.14 * s, mcDragonScaleMat, 0.95 * s, 0.04 * s, 0.46 * s)
    );
    // Long neck + horned snout + glowing magenta dragon eyes
    headGroup.position.set(0, 1.9 * s, 1.15 * s);
    headGroup.add(
      trackMesh(box(0.46 * s, 0.42 * s, 0.95 * s, mcDragonScaleMat, 0, 0.1 * s, 0.35 * s), mcDragonScaleMat),
      trackMesh(box(0.68 * s, 0.52 * s, 0.74 * s, mcDragonScaleMat, 0, 0.22 * s, 1.05 * s), mcDragonScaleMat),
      trackMesh(box(0.48 * s, 0.3 * s, 0.55 * s, mcDragonScaleMat, 0, 0.12 * s, 1.62 * s), mcDragonScaleMat),
      box(0.16 * s, 0.09 * s, 0.08 * s, isChaosGuardian ? powahRedMat : shadowStalkerEyeMat, -0.22 * s, 0.32 * s, 1.44 * s),
      box(0.16 * s, 0.09 * s, 0.08 * s, isChaosGuardian ? powahRedMat : shadowStalkerEyeMat, 0.22 * s, 0.32 * s, 1.44 * s),
      box(0.1 * s, 0.28 * s, 0.1 * s, isChaosGuardian ? powahRedMat : lightSteelMat, -0.22 * s, 0.58 * s, 0.92 * s),
      box(0.1 * s, 0.28 * s, 0.1 * s, isChaosGuardian ? powahRedMat : lightSteelMat, 0.22 * s, 0.58 * s, 0.92 * s)
    );
    root.add(body, tail, leftArmGroup, rightArmGroup, headGroup, leftLegGroup, rightLegGroup);
  } else {
    const bodyMat = isWarden ? darkSteelMat : isCinder ? golemBodyMat : ae2PurpleGlowMat;
    const trimMat = isWarden ? lightSteelMat : isCinder ? golemTrimMat : darkSteelMat;
    const coreMat = isWarden ? ae2CyanGlowMat : isCinder ? furnaceGlowMat : claimOwnedCrystalMat;

    leftLegGroup.position.set(-0.22 * s, 0.64 * s, 0);
    leftLegGroup.add(trackMesh(box(0.28 * s, 0.66 * s, 0.28 * s, bodyMat, 0, -0.32 * s, 0), bodyMat));
    rightLegGroup.position.set(0.22 * s, 0.64 * s, 0);
    rightLegGroup.add(trackMesh(box(0.28 * s, 0.66 * s, 0.28 * s, bodyMat, 0, -0.32 * s, 0), bodyMat));

    const torsoMesh = trackMesh(box(0.74 * s, 0.78 * s, 0.44 * s, trimMat, 0, 1.02 * s, 0), trimMat);
    const coreMesh = box(0.32 * s, 0.32 * s, 0.48 * s, coreMat, 0, 1.06 * s, 0);
    root.add(leftLegGroup, rightLegGroup, torsoMesh, coreMesh);

    root.add(trackMesh(box(0.32 * s, 0.26 * s, 0.38 * s, bodyMat, -0.52 * s, 1.32 * s, 0), bodyMat));
    root.add(trackMesh(box(0.32 * s, 0.26 * s, 0.38 * s, bodyMat, 0.52 * s, 1.32 * s, 0), bodyMat));

    leftArmGroup.position.set(-0.54 * s, 1.28 * s, 0);
    leftArmGroup.add(trackMesh(box(0.26 * s, 0.78 * s, 0.26 * s, bodyMat, 0, -0.32 * s, 0), bodyMat));
    leftArmGroup.rotation.x = -Math.PI * 0.28;

    rightArmGroup.position.set(0.54 * s, 1.28 * s, 0);
    rightArmGroup.add(trackMesh(box(0.26 * s, 0.78 * s, 0.26 * s, bodyMat, 0, -0.32 * s, 0), bodyMat));
    rightArmGroup.add(box(0.14 * s, 0.62 * s, 0.14 * s, coreMat, 0, -0.78 * s, 0.16 * s));
    rightArmGroup.rotation.x = -Math.PI * 0.28;
    root.add(leftArmGroup, rightArmGroup);

    headGroup.position.set(0, 1.44 * s, 0);
    headGroup.add(trackMesh(box(0.5 * s, 0.48 * s, 0.48 * s, bodyMat, 0, 0.24 * s, 0), bodyMat));
    headGroup.add(box(0.36 * s, 0.1 * s, 0.08 * s, coreMat, 0, 0.26 * s, 0.25 * s));
    headGroup.add(box(0.1 * s, 0.28 * s, 0.1 * s, coreMat, -0.22 * s, 0.56 * s, 0));
    headGroup.add(box(0.1 * s, 0.28 * s, 0.1 * s, coreMat, 0.22 * s, 0.56 * s, 0));
    headGroup.add(box(0.12 * s, 0.34 * s, 0.12 * s, coreMat, 0, 0.6 * s, 0));
    root.add(headGroup);
  }

  const sunFireGroup = new THREE.Group();
  sunFireGroup.visible = false;
  root.add(sunFireGroup);

  const aoeGeo = new THREE.RingGeometry(4.6, 5.4, 32);
  const aoeMat = new THREE.MeshBasicMaterial({
    color: isDragon ? '#c084fc' : isWither ? '#38bdf8' : isWarden ? '#38bdf8' : isCinder ? '#f97316' : '#c084fc',
    transparent: true,
    opacity: 0.7,
    side: THREE.DoubleSide,
  });
  const aoeRing = new THREE.Mesh(aoeGeo, aoeMat);
  aoeRing.rotation.x = -Math.PI / 2;
  aoeRing.position.set(0, 0.12, 0);
  aoeRing.visible = false;
  aoeRing.name = 'bossAoeRing';
  root.add(aoeRing);

  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.set(0, isDragon ? 3.2 * s : isWither ? 2.9 * s : 2.24 * s, 0);
  const hpBg = box(1.8, 0.18, 0.05, mobHpBgMat, 0, 0, 0);
  const hpBarFill = box(1.7, 0.12, 0.06, mobHpRedMat, 0, 0, 0.008);
  hpBarGroup.add(hpBg, hpBarFill);
  root.add(hpBarGroup);

  const parts: HostileMobRigParts = {
    headGroup,
    leftArmGroup,
    rightArmGroup,
    leftLegGroup,
    rightLegGroup,
    hpBarGroup,
    hpBarFill,
    sunFireGroup,
    tintTargets,
  };
  root.userData.mobParts = parts;
  root.userData.isBoss = true;
  root.userData.bossId = bossId;
  return root;
}

export function updateHostileMobRigVisuals(
  rig: THREE.Group,
  params: {
    hp: number;
    maxHp: number;
    hurtActive: boolean;
    sunBurning: boolean;
    cameraPos: THREE.Vector3;
    elapsed?: number;
  }
): void {
  const parts = rig.userData.mobParts as HostileMobRigParts | undefined;
  if (!parts) return;

  const showFire = Boolean(params.sunBurning && !rig.userData.isBoss);

  // Update hurt / sunburn material flash
  for (const item of parts.tintTargets) {
    if (params.hurtActive) {
      item.mesh.material = showFire ? mobSunburnFlashMat : mobHurtFlashMat;
    } else {
      item.mesh.material = item.baseMat;
    }
  }

  parts.sunFireGroup.visible = showFire;
  if (showFire) {
    const t = params.elapsed ?? performance.now() * 0.001;
    parts.sunFireGroup.rotation.y = Math.sin(t * 7.5) * 0.14;
    const children = parts.sunFireGroup.children;
    for (let i = 0; i < children.length; i++) {
      const tongue = children[i];
      const phase = (tongue.userData.phase as number | undefined) ?? i;
      const baseY = (tongue.userData.baseY as number | undefined) ?? tongue.position.y;
      const flicker = 0.78 + Math.sin(t * 17 + phase) * 0.26 + Math.cos(t * 11 + phase * 1.7) * 0.14;
      tongue.scale.y = Math.max(0.45, flicker);
      tongue.scale.x = 0.9 + Math.sin(t * 13 + phase) * 0.12;
      tongue.scale.z = 0.9 + Math.cos(t * 14 + phase) * 0.12;
      tongue.position.y = baseY + Math.sin(t * 15 + phase) * 0.05;
    }
  }

  // Update HP bar ratio & color
  const ratio = Math.max(0.02, Math.min(1, params.hp / Math.max(1, params.maxHp)));
  parts.hpBarFill.scale.x = ratio;
  parts.hpBarFill.position.x = -0.4 * (1 - ratio);
  parts.hpBarFill.material =
    ratio > 0.55 ? mobHpGreenMat : ratio > 0.25 ? mobHpAmberMat : mobHpRedMat;

  // Billboard HP bar toward camera
  parts.hpBarGroup.lookAt(params.cameraPos);
}

export interface MobSpawnerRigParts {
  miniMobGroup: THREE.Group;
  coreMesh: THREE.Mesh;
  emberGroup: THREE.Group;
  emberMeshes: THREE.Mesh[];
}

/**
 * Builds a Minecraft-authentic forged-iron Monster Spawner cage with:
 * - Invisible 1x1x1 raycast hitbox
 * - 12 outer iron corner beams + vertical grate bars (open lattice so you see inside)
 * - Glowing ember hearth core at the base
 * - Spinning miniature hostile mob (Night Stalker or Slag Golem) suspended inside
 * - Orbiting/rising ember sparks that flare outward when a mob spawns
 */
export function buildMobSpawnerMesh(
  wx: number,
  wy: number,
  wz: number,
  mobKind: RegularHostileMobKind
): THREE.Group {
  const root = new THREE.Group();
  root.position.set(wx + 0.5, wy + 0.5, wz + 0.5);
  root.userData = {
    interactKind: 'spawner',
    blockX: wx,
    blockY: wy,
    blockZ: wz,
    blockKind: 'mob_spawner',
    spawnerMobKind: mobKind,
  };

  // Full-block invisible raycast hitbox so mining/hovering any face feels crisp
  const hitBox = new THREE.Mesh(UNIT_BOX_GEO, invisibleHitMat);
  hitBox.userData = {
    interactKind: 'spawner',
    blockX: wx,
    blockY: wy,
    blockZ: wz,
    blockKind: 'mob_spawner',
    spawnerMobKind: mobKind,
  };
  root.add(hitBox);

  // Outer forged-iron cube frame (4 vertical corner posts + 8 top/bottom rim beams)
  const postThickness = 0.11;
  const edge = 0.445;
  const corners: [number, number][] = [
    [-edge, -edge],
    [edge, -edge],
    [-edge, edge],
    [edge, edge],
  ];
  for (const [cx, cz] of corners) {
    const post = box(postThickness, 1.0, postThickness, darkSteelMat, cx, 0, cz);
    post.castShadow = true;
    post.receiveShadow = true;
    root.add(post);
  }

  for (const yOff of [-edge, edge]) {
    const beamN = box(1.0, postThickness, postThickness, darkSteelMat, 0, yOff, -edge);
    const beamS = box(1.0, postThickness, postThickness, darkSteelMat, 0, yOff, edge);
    const beamW = box(postThickness, postThickness, 0.88, darkSteelMat, -edge, yOff, 0);
    const beamE = box(postThickness, postThickness, 0.88, darkSteelMat, edge, yOff, 0);
    root.add(beamN, beamS, beamW, beamE);
  }

  // Open dungeon iron grate bars on all 4 vertical faces + top/bottom crossbars
  const barThick = 0.045;
  for (const offset of [-0.18, 0.18]) {
    // Front & back vertical grate bars
    root.add(box(barThick, 0.82, barThick, lightSteelMat, offset, 0, edge));
    root.add(box(barThick, 0.82, barThick, lightSteelMat, offset, 0, -edge));
    // Left & right vertical grate bars
    root.add(box(barThick, 0.82, barThick, lightSteelMat, edge, 0, offset));
    root.add(box(barThick, 0.82, barThick, lightSteelMat, -edge, 0, offset));
  }
  // Horizontal mid-ring bars around the cage
  root.add(box(0.86, barThick, barThick, darkSteelMat, 0, 0, edge));
  root.add(box(0.86, barThick, barThick, darkSteelMat, 0, 0, -edge));
  root.add(box(barThick, barThick, 0.86, darkSteelMat, edge, 0, 0));
  root.add(box(barThick, barThick, 0.86, darkSteelMat, -edge, 0, 0));

  // Base ember hearth core inside the cage
  const coreMesh = box(0.36, 0.12, 0.36, unpoweredAmberMat, 0, -0.36, 0);
  root.add(coreMesh);

  // Miniature spinning biome-native mob suspended inside the iron cage
  const miniMobGroup = new THREE.Group();
  miniMobGroup.position.set(0, -0.14, 0);
  const isGolem = mobKind === 'slag_golem';
  const isIce = mobKind === 'ice_wraith';
  const isCreeper = mobKind === 'sand_creeper';
  const isHusk = mobKind === 'canyon_husk';
  const isShadow = mobKind === 'shadow_stalker';

  const skinMat = isGolem
    ? golemBodyMat
    : isIce
      ? iceWraithRobeMat
      : isCreeper
        ? sandCreeperBodyMat
        : isHusk
          ? canyonHuskSkinMat
          : isShadow
            ? shadowStalkerBodyMat
            : stalkerBodyMat;
  const torsoMat = isGolem
    ? golemTrimMat
    : isIce
      ? iceWraithCrystalMat
      : isCreeper
        ? sandCreeperCamoMat
        : isHusk
          ? canyonHuskWrapMat
          : isShadow
            ? shadowStalkerCloakMat
            : stalkerShirtMat;
  const legMat = isGolem
    ? golemBodyMat
    : isIce
      ? iceWraithRobeMat
      : isCreeper
        ? sandCreeperBodyMat
        : isHusk
          ? canyonHuskArmorMat
          : isShadow
            ? shadowStalkerBodyMat
            : stalkerPantsMat;
  const eyeMat = isGolem
    ? golemEyeMat
    : isIce
      ? iceWraithEyeMat
      : isCreeper
        ? sandCreeperEyeMat
        : isHusk
          ? golemEyeMat
          : isShadow
            ? shadowStalkerEyeMat
            : stalkerEyeMat;
  const ms = isGolem ? 0.31 : 0.28;

  // Mini legs, torso, arms (if non-creeper), head + glowing eyes
  miniMobGroup.add(box(0.24 * ms, 0.52 * ms, 0.24 * ms, legMat, -0.14 * ms, 0.26 * ms, 0));
  miniMobGroup.add(box(0.24 * ms, 0.52 * ms, 0.24 * ms, legMat, 0.14 * ms, 0.26 * ms, 0));
  miniMobGroup.add(box(0.56 * ms, 0.64 * ms, 0.3 * ms, torsoMat, 0, 0.82 * ms, 0));
  if (isGolem) {
    miniMobGroup.add(box(0.24 * ms, 0.24 * ms, 0.34 * ms, furnaceGlowMat, 0, 0.86 * ms, 0));
  } else if (isIce) {
    miniMobGroup.add(box(0.2 * ms, 0.26 * ms, 0.34 * ms, iceWraithEyeMat, 0, 0.86 * ms, 0));
  } else if (isShadow) {
    miniMobGroup.add(box(0.2 * ms, 0.24 * ms, 0.34 * ms, shadowStalkerEyeMat, 0, 0.86 * ms, 0));
  }
  if (!isCreeper) {
    miniMobGroup.add(box(0.2 * ms, 0.2 * ms, 0.56 * ms, skinMat, -0.38 * ms, 1.0 * ms, 0.22 * ms));
    miniMobGroup.add(box(0.2 * ms, 0.2 * ms, 0.56 * ms, skinMat, 0.38 * ms, 1.0 * ms, 0.22 * ms));
  }
  miniMobGroup.add(box(0.46 * ms, 0.46 * ms, 0.46 * ms, skinMat, 0, 1.36 * ms, 0));
  miniMobGroup.add(box(0.11 * ms, 0.08 * ms, 0.06 * ms, eyeMat, -0.11 * ms, 1.38 * ms, 0.23 * ms));
  miniMobGroup.add(box(0.11 * ms, 0.08 * ms, 0.06 * ms, eyeMat, 0.11 * ms, 1.38 * ms, 0.23 * ms));
  root.add(miniMobGroup);

  // Rising/orbiting 3D ember spark cubes inside the cage
  const emberGroup = new THREE.Group();
  const emberMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const spark = box(
      0.085,
      0.085,
      0.085,
      i % 2 === 0 ? furnaceGlowMat : warningAmberMat,
      0,
      0,
      0
    );
    emberGroup.add(spark);
    emberMeshes.push(spark);
  }
  emberGroup.visible = false;
  root.add(emberGroup);

  const parts: MobSpawnerRigParts = {
    miniMobGroup,
    coreMesh,
    emberGroup,
    emberMeshes,
  };
  root.userData.spawnerParts = parts;
  return root;
}

export function updateMobSpawnerVisuals(
  rig: THREE.Group,
  params: {
    active: boolean;
    spinAngle: number;
    flameBurst: number;
    elapsed: number;
  }
): void {
  const parts = rig.userData.spawnerParts as MobSpawnerRigParts | undefined;
  if (!parts) return;

  parts.miniMobGroup.rotation.y = params.spinAngle;
  parts.miniMobGroup.position.y =
    -0.15 + Math.sin(params.elapsed * (params.active ? 3.8 : 1.4)) * 0.045;

  const isLit = params.active || params.flameBurst > 0;
  parts.coreMesh.material = isLit ? furnaceGlowMat : unpoweredAmberMat;
  parts.emberGroup.visible = isLit;

  if (isLit) {
    const burstExpand = params.flameBurst > 0 ? 1 + params.flameBurst * 1.45 : 1;
    for (let i = 0; i < parts.emberMeshes.length; i++) {
      const spark = parts.emberMeshes[i];
      const phase = params.elapsed * 2.1 + i * 1.57;
      const radius = (0.21 + 0.07 * Math.sin(phase * 1.6)) * burstExpand;
      const heightCycle = ((params.elapsed * 0.9 + i * 0.25) % 1) * 0.72 - 0.34;
      spark.position.set(
        Math.cos(phase) * radius,
        heightCycle + (params.flameBurst > 0 ? params.flameBurst * 0.25 : 0),
        Math.sin(phase) * radius
      );
      const sc = params.flameBurst > 0 ? 1.45 : 0.75 + 0.35 * Math.sin(phase * 2.2);
      spark.scale.set(sc, sc, sc);
      spark.rotation.set(phase, phase * 1.3, 0);
    }
  }
}


const fpSleeveMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.72, metalness: 0.1 })
);
const fpSkinMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#e0a97f', roughness: 0.65, metalness: 0.05 })
);

export function buildFirstPersonToolRig(
  pickaxeTier: string,
  heldItemId?: ResourceItemId | null,
  weaponTier?: WeaponTier,
  equippedWeaponId?: ResourceItemId | null,
  equipment?: PlayerEquipmentVisualConfig,
  appearance?: CharacterAppearance
): THREE.Group {
  const root = new THREE.Group();

  const sleeveMat = appearance?.shirtColor
    ? getDynamicGearMat(appearance.shirtColor, undefined, 0.1, 0.76)
    : fpSleeveMat;
  const skinMat = appearance?.skinColor
    ? getDynamicGearMat(appearance.skinColor, undefined, 0.05, 0.68)
    : fpSkinMat;

  // Voxel Forearm & Hand
  const armGroup = new THREE.Group();
  const sleeve = box(0.18, 0.36, 0.18, sleeveMat, 0, -0.1, 0.08);
  sleeve.rotation.x = -0.55;
  const fist = box(0.16, 0.18, 0.16, skinMat, 0, 0.04, -0.08);
  fist.rotation.x = -0.55;
  armGroup.add(sleeve, fist);

  // Equipped Chestplate Armored Forearm Sleeve & Gauntlet Trim visible in 1st-person
  const chestPal = getArmorVisualPalette(equipment?.chestplateItemId);
  const armorTier: ArmorTier = equipment?.armorTier ?? 'none';
  const hasDraconic = Boolean(equipment?.hasDraconicChest) || chestPal?.setId === 'draconic';
  const armorMainMat = chestPal
    ? getArmorMatForPalette(chestPal).main
    : hasDraconic
      ? armorDraconicMat
      : armorTier === 'titanium'
        ? armorTitaniumMat
        : armorTier === 'iron'
          ? armorDusksteelMat
          : armorTier === 'leather'
            ? armorLeatherMat
            : null;
  const armorTrimMat = chestPal
    ? getArmorMatForPalette(chestPal).trim
    : hasDraconic
      ? armorGoldWingMat
      : armorTier === 'titanium'
        ? ae2CyanGlowMat
        : armorTier === 'iron'
          ? armorDusksteelDarkMat
          : armorTier === 'leather'
            ? armorLeatherTrimMat
            : null;
  if (armorMainMat) {
    const armPlate = box(0.205, 0.28, 0.205, armorMainMat, 0, -0.11, 0.09);
    armPlate.rotation.x = -0.55;
    armGroup.add(armPlate);
    if (armorTrimMat) {
      const cuff = box(0.215, 0.06, 0.215, armorTrimMat, 0, -0.01, -0.01);
      cuff.rotation.x = -0.55;
      armGroup.add(cuff);
    }
  }

  // Equipped Ring 1 (and Ring 2 if no offhand shield is shown) rendered visibly on the 1st-person hand
  if (equipment?.ring1ItemId) {
    const r1 = buildEquippedRingBandMesh(equipment.ring1ItemId);
    r1.position.set(0, 0.055, -0.09);
    r1.rotation.x = -0.55;
    armGroup.add(r1);
  }
  if (equipment?.ring2ItemId && equipment?.offhandItemId !== 'shield') {
    const r2 = buildEquippedRingBandMesh(equipment.ring2ItemId);
    r2.position.set(0, 0.015, -0.05);
    r2.rotation.x = -0.55;
    armGroup.add(r2);
  }

  // Detailed Minecraft / FTB Modded 3D Tool, Weapon, or Held Item in fist
  const toolGroup = buildFtbToolMeshGroup(
    pickaxeTier,
    heldItemId,
    weaponTier,
    equippedWeaponId
  );
  toolGroup.position.set(0, 0.08, -0.14);
  toolGroup.rotation.x = -0.35;

  root.add(armGroup, toolGroup);
  return root;
}

const shieldOakMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#a16c3c', roughness: 0.82, metalness: 0.04 })
);
const shieldOakDarkMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#6b4222', roughness: 0.88, metalness: 0.04 })
);
const shieldIronRimMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.26, metalness: 0.85 })
);
const shieldIronBossMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.2, metalness: 0.92 })
);
const shieldGripMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.78, metalness: 0.12 })
);

export function buildFtbShieldMeshGroup(): THREE.Group {
  const g = new THREE.Group();

  // Main oak plank board (front +Z, rear -Z)
  g.add(box(0.46, 0.72, 0.045, shieldOakMat, 0, 0, 0));

  // Vertical wood-plank seam grooves (visible on both faces)
  g.add(box(0.016, 0.64, 0.052, shieldOakDarkMat, -0.11, 0, 0));
  g.add(box(0.016, 0.64, 0.052, shieldOakDarkMat, 0.11, 0, 0));

  // Forged iron outer rim frame (top, bottom, left, right)
  g.add(box(0.5, 0.055, 0.062, shieldIronRimMat, 0, 0.36, 0));
  g.add(box(0.5, 0.055, 0.062, shieldIronRimMat, 0, -0.36, 0));
  g.add(box(0.052, 0.74, 0.062, shieldIronRimMat, -0.23, 0, 0));
  g.add(box(0.052, 0.74, 0.062, shieldIronRimMat, 0.23, 0, 0));

  // Forged iron horizontal reinforcement straps (front & rear)
  g.add(box(0.42, 0.045, 0.056, shieldIronRimMat, 0, 0.17, 0));
  g.add(box(0.42, 0.045, 0.056, shieldIronRimMat, 0, -0.17, 0));

  // Raised central forged iron boss plate (front face +Z)
  g.add(box(0.14, 0.14, 0.036, shieldIronBossMat, 0, 0, 0.028));
  g.add(box(0.07, 0.07, 0.03, shieldIronRimMat, 0, 0, 0.044));

  // Four corner iron rivets (protruding slightly on both faces)
  const rivetOffsets: [number, number][] = [
    [-0.18, 0.29],
    [0.18, 0.29],
    [-0.18, -0.29],
    [0.18, -0.29],
  ];
  for (const [rx, ry] of rivetOffsets) {
    g.add(box(0.032, 0.032, 0.074, shieldIronBossMat, rx, ry, 0));
  }

  // Rear forearm handle & iron bracket (-Z side)
  g.add(box(0.07, 0.22, 0.055, shieldGripMat, 0, -0.02, -0.052));
  g.add(box(0.16, 0.036, 0.042, shieldIronRimMat, 0, 0.08, -0.044));
  g.add(box(0.16, 0.036, 0.042, shieldIronRimMat, 0, -0.12, -0.044));

  return g;
}

export function buildFirstPersonOffhandShieldRig(
  equipment?: PlayerEquipmentVisualConfig,
  appearance?: CharacterAppearance
): THREE.Group {
  const root = new THREE.Group();

  const sleeveMat = appearance?.shirtColor
    ? getDynamicGearMat(appearance.shirtColor, undefined, 0.1, 0.76)
    : fpSleeveMat;
  const skinMat = appearance?.skinColor
    ? getDynamicGearMat(appearance.skinColor, undefined, 0.05, 0.68)
    : fpSkinMat;

  // Left voxel forearm & hand gripping the rear shield handle
  const armGroup = new THREE.Group();
  const sleeve = box(0.16, 0.32, 0.16, sleeveMat, -0.04, -0.16, 0.14);
  sleeve.rotation.x = -0.48;
  sleeve.rotation.z = -0.14;
  const fist = box(0.14, 0.14, 0.14, skinMat, -0.01, -0.02, 0.02);
  fist.rotation.x = -0.45;
  armGroup.add(sleeve, fist);

  // Left forearm armor sleeve when wearing chestplate
  const chestPal = getArmorVisualPalette(equipment?.chestplateItemId);
  const armorTier: ArmorTier = equipment?.armorTier ?? 'none';
  const hasDraconic = Boolean(equipment?.hasDraconicChest) || chestPal?.setId === 'draconic';
  const armorMainMat = chestPal
    ? getArmorMatForPalette(chestPal).main
    : hasDraconic
      ? armorDraconicMat
      : armorTier === 'titanium'
        ? armorTitaniumMat
        : armorTier === 'iron'
          ? armorDusksteelMat
          : armorTier === 'leather'
            ? armorLeatherMat
            : null;
  if (armorMainMat) {
    const leftPlate = box(0.185, 0.24, 0.185, armorMainMat, -0.04, -0.16, 0.14);
    leftPlate.rotation.x = -0.48;
    leftPlate.rotation.z = -0.14;
    armGroup.add(leftPlate);
  }

  // Ring 2 on left hand when holding offhand shield
  if (equipment?.ring2ItemId) {
    const r2 = buildEquippedRingBandMesh(equipment.ring2ItemId);
    r2.scale.setScalar(0.88);
    r2.position.set(-0.01, -0.01, 0.01);
    r2.rotation.x = -0.45;
    armGroup.add(r2);
  }

  // Oak & Iron Shield mounted in front of the left fist (angled cleanly for 1st-person clarity)
  const shieldMesh = buildFtbShieldMeshGroup();
  shieldMesh.scale.setScalar(0.62);
  shieldMesh.position.set(0.03, 0.06, -0.05);
  // Orient front face outward (-Z) while keeping rich oak & iron rim clearly visible from camera (+Z)
  shieldMesh.rotation.set(0.04, Math.PI, 0);

  root.add(armGroup, shieldMesh);
  return root;
}

export function buildMeleeSlashArcMesh(): THREE.Mesh {
  const geo = new THREE.RingGeometry(0.32, 0.62, 18, 1, -Math.PI * 0.4, Math.PI * 0.8);
  const mat = new THREE.MeshBasicMaterial({
    color: '#fef08a',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthTest: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 25;
  return mesh;
}

export function buildClaimPerimeter12x12(
  claim: LandClaim12x12,
  accessible: boolean,
  getSurfaceY: (x: number, z: number) => number
): THREE.Group {
  const group = new THREE.Group();
  const lineMat = accessible ? claimLineOwnedMat : claimLineLockedMat;
  const postMat = accessible ? claimPostOwnedMat : claimPostLockedMat;
  const wallMat = accessible ? claimWallOwnedMat : claimWallLockedMat;

  const { sizeX, sizeZ } = getClaimDimensions(claim);
  const x0 = claim.minX;
  const x1 = claim.minX + sizeX;
  const z0 = claim.minZ;
  const z1 = claim.minZ + sizeZ;
  const centerX = x0 + sizeX / 2;
  const centerZ = z0 + sizeZ / 2;

  const corners: [number, number][] = [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ];

  // Add middle chunk-divider posts when the claim spans 2 chunks (24x12 or 12x24)
  if (sizeX === CLAIM_SIZE * 2) {
    corners.push([x0 + CLAIM_SIZE, z0], [x0 + CLAIM_SIZE, z1]);
  } else if (sizeZ === CLAIM_SIZE * 2) {
    corners.push([x0, z0 + CLAIM_SIZE], [x1, z0 + CLAIM_SIZE]);
  }

  let minCornerY = 99;
  let maxCornerY = -99;
  for (const [cx, cz] of corners) {
    const sy = getSurfaceY(cx === x1 ? cx - 1 : cx, cz === z1 ? cz - 1 : cz) + 1;
    if (sy < minCornerY) minCornerY = sy;
    if (sy > maxCornerY) maxCornerY = sy;
    const postH = 8.0;
    const post = new THREE.Mesh(UNIT_BOX_GEO, postMat);
    post.scale.set(0.22, postH, 0.22);
    post.position.set(cx, sy + postH / 2 - 0.5, cz);
    group.add(post);

    const cap = new THREE.Mesh(UNIT_OCTA_GEO, postMat);
    cap.scale.setScalar(0.28);
    cap.position.set(cx, sy + postH - 0.2, cz);
    group.add(cap);
  }

  const wallHeight = Math.max(7, maxCornerY - minCornerY + 7);
  const wallCenterY = minCornerY + wallHeight / 2 - 0.5;
  const northWall = new THREE.Mesh(UNIT_PLANE_GEO, wallMat);
  northWall.scale.set(sizeX, wallHeight, 1);
  northWall.position.set(centerX, wallCenterY, z0);

  const southWall = new THREE.Mesh(UNIT_PLANE_GEO, wallMat);
  southWall.scale.set(sizeX, wallHeight, 1);
  southWall.position.set(centerX, wallCenterY, z1);

  const westWall = new THREE.Mesh(UNIT_PLANE_GEO, wallMat);
  westWall.scale.set(sizeZ, wallHeight, 1);
  westWall.rotation.y = Math.PI / 2;
  westWall.position.set(x0, wallCenterY, centerZ);

  const eastWall = new THREE.Mesh(UNIT_PLANE_GEO, wallMat);
  eastWall.scale.set(sizeZ, wallHeight, 1);
  eastWall.rotation.y = Math.PI / 2;
  eastWall.position.set(x1, wallCenterY, centerZ);

  group.add(northWall, southWall, westWall, eastWall);

  const positions: number[] = [];
  const pushEdge = (ax: number, az: number, bx: number, bz: number, yOffset: number) => {
    const steps = Math.max(CLAIM_SIZE, Math.round(Math.hypot(bx - ax, bz - az)));
    let prevX = 0;
    let prevY = 0;
    let prevZ = 0;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = ax + (bx - ax) * t;
      const pz = az + (bz - az) * t;
      const sy =
        getSurfaceY(
          Math.min(x1 - 1, Math.max(x0, Math.floor(px))),
          Math.min(z1 - 1, Math.max(z0, Math.floor(pz)))
        ) + 1;
      const py = sy + yOffset;
      if (i > 0) {
        positions.push(prevX, prevY, prevZ, px, py, pz);
      }
      prevX = px;
      prevY = py;
      prevZ = pz;
    }
  };

  for (const yOff of [0.16, 2.6, 5.4]) {
    pushEdge(x0, z0, x1, z0, yOff);
    pushEdge(x1, z0, x1, z1, yOff);
    pushEdge(x1, z1, x0, z1, yOff);
    pushEdge(x0, z1, x0, z0, yOff);
    // Internal 12x12 chunk divider line showing the two 12x12 chunks
    if (sizeX === CLAIM_SIZE * 2) {
      pushEdge(x0 + CLAIM_SIZE, z0, x0 + CLAIM_SIZE, z1, yOff);
    } else if (sizeZ === CLAIM_SIZE * 2) {
      pushEdge(x0, z0 + CLAIM_SIZE, x1, z0 + CLAIM_SIZE, yOff);
    }
  }

  const railGeo = new THREE.BufferGeometry();
  railGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  group.add(new THREE.LineSegments(railGeo, lineMat));

  return group;
}

export function buildClaimPreview12x12(
  minX: number,
  minZ: number,
  valid: boolean,
  getSurfaceY: (x: number, z: number) => number,
  sizeX: number = CLAIM_SIZE * 2,
  sizeZ: number = CLAIM_SIZE
): THREE.Group {
  const group = new THREE.Group();
  const lineMat = valid ? previewLineValidMat : previewLineInvalidMat;
  const wallMat = valid ? previewWallValidMat : previewWallInvalidMat;
  const postMat = valid ? previewPostValidMat : previewPostInvalidMat;

  const x0 = minX;
  const x1 = minX + sizeX;
  const z0 = minZ;
  const z1 = minZ + sizeZ;
  const sy = getSurfaceY(minX + Math.floor(sizeX / 2), minZ + Math.floor(sizeZ / 2)) + 1;

  const corners: [number, number][] = [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ];
  if (sizeX === CLAIM_SIZE * 2) {
    corners.push([x0 + CLAIM_SIZE, z0], [x0 + CLAIM_SIZE, z1]);
  } else if (sizeZ === CLAIM_SIZE * 2) {
    corners.push([x0, z0 + CLAIM_SIZE], [x1, z0 + CLAIM_SIZE]);
  }
  for (const [cx, cz] of corners) {
    const post = new THREE.Mesh(UNIT_BOX_GEO, postMat);
    post.scale.set(0.16, 5.5, 0.16);
    post.position.set(cx, sy + 2.5, cz);
    group.add(post);
  }

  const yLo = sy + 0.25;
  const yHi = sy + 4.75;
  const segList: number[] = [
    x0, yLo, z0, x1, yLo, z0,
    x1, yLo, z0, x1, yLo, z1,
    x1, yLo, z1, x0, yLo, z1,
    x0, yLo, z1, x0, yLo, z0,
    x0, yHi, z0, x1, yHi, z0,
    x1, yHi, z0, x1, yHi, z1,
    x1, yHi, z1, x0, yHi, z1,
    x0, yHi, z1, x0, yHi, z0,
  ];
  if (sizeX === CLAIM_SIZE * 2) {
    const xm = x0 + CLAIM_SIZE;
    segList.push(xm, yLo, z0, xm, yLo, z1, xm, yHi, z0, xm, yHi, z1);
  } else if (sizeZ === CLAIM_SIZE * 2) {
    const zm = z0 + CLAIM_SIZE;
    segList.push(x0, yLo, zm, x1, yLo, zm, x0, yHi, zm, x1, yHi, zm);
  }
  const segs = new Float32Array(segList);
  const outlineGeo = new THREE.BufferGeometry();
  outlineGeo.setAttribute('position', new THREE.BufferAttribute(segs, 3));
  group.add(new THREE.LineSegments(outlineGeo, lineMat));

  const floorPlane = new THREE.Mesh(UNIT_PLANE_GEO, wallMat);
  floorPlane.scale.set(sizeX, sizeZ, 1);
  floorPlane.rotation.x = -Math.PI / 2;
  floorPlane.position.set(x0 + sizeX / 2, sy + 0.12, z0 + sizeZ / 2);
  group.add(floorPlane);

  return group;
}

/**
 * Builds a 3D Redstone Machine Control Lever block with a cobblestone plinth
 * and a pivoting switch handle that tilts & glows red when switched ON.
 */
export function buildLeverMesh(
  wx: number,
  wy: number,
  wz: number,
  isOn: boolean
): THREE.Group {
  const root = new THREE.Group();
  root.position.set(wx + 0.5, wy, wz + 0.5);
  root.userData = {
    interactKind: 'door',
    blockX: wx,
    blockY: wy,
    blockZ: wz,
    blockKind: 'lever',
    leverOn: isOn,
  };

  // Invisible click hitbox covering the switch area
  const hitBox = box(0.68, 0.72, 0.68, invisibleHitMat, 0, 0.36, 0);
  hitBox.userData = {
    interactKind: 'door',
    blockX: wx,
    blockY: wy,
    blockZ: wz,
    blockKind: 'lever',
    leverOn: isOn,
  };
  root.add(hitBox);

  // Stone switch housing plate
  const basePlate = box(0.46, 0.16, 0.58, darkSteelMat, 0, 0.08, 0);
  const slotGroove = box(0.12, 0.18, 0.36, lightSteelMat, 0, 0.12, 0);
  root.add(basePlate, slotGroove);

  // Pivoting lever arm + redstone tip
  const pivot = new THREE.Group();
  pivot.position.set(0, 0.15, 0);
  pivot.rotation.x = isOn ? 0.58 : -0.58;
  const shaft = box(0.09, 0.44, 0.09, firewoodTimberMat, 0, 0.2, 0);
  const tip = box(
    0.16,
    0.14,
    0.16,
    isOn ? powahRedMat : unpoweredAmberMat,
    0,
    0.44,
    0
  );
  pivot.add(shaft, tip);
  root.add(pivot);

  return root;
}

// --- Shared Town & Village Sanctuary Materials ---
const townStoneMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.88, metalness: 0.08 })
);
const townCobbleMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.92, metalness: 0.05 })
);
const townPlasterMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#e7e0cf', roughness: 0.85, metalness: 0.02 })
);
const townDarkOakMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.82, metalness: 0.05 })
);
const townCounterOakMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#9a6234', roughness: 0.76, metalness: 0.05 })
);
const townAwningCreamMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7, metalness: 0.02 })
);
const townAwningAmberMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.65, metalness: 0.05 })
);
const townAwningCyanMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.65, metalness: 0.08 })
);
const townLanternGlowMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 1.55,
    roughness: 0.2,
  })
);
const townWindowGlowMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#fde68a',
    emissive: '#f59e0b',
    emissiveIntensity: 0.85,
    roughness: 0.25,
  })
);
const townWaterMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#0ea5e9',
    emissive: '#0369a1',
    emissiveIntensity: 0.25,
    roughness: 0.15,
    metalness: 0.15,
  })
);
const townGoldMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    emissive: '#b45309',
    emissiveIntensity: 0.25,
    roughness: 0.3,
    metalness: 0.82,
  })
);
const townEmeraldRobeMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#059669', roughness: 0.72, metalness: 0.06 })
);
const townBlueRobeMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.72, metalness: 0.06 })
);
const townSkinMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#f1c29b', roughness: 0.78, metalness: 0.02 })
);
const townEyeMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4, metalness: 0.1 })
);
const townSafeRingLineMat = sharedMat(
  new THREE.LineBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.72 })
);
const townDangerRingLineMat = sharedMat(
  new THREE.LineBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.85 })
);
const townObsidianMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#1e1b2e', roughness: 0.65, metalness: 0.35 })
);
const townCrimsonMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.72, metalness: 0.15 })
);
const townRoofMatCache = new Map<string, THREE.MeshStandardMaterial>();

function getTownRoofMat(hex: string): THREE.MeshStandardMaterial {
  let mat = townRoofMatCache.get(hex);
  if (!mat) {
    mat = sharedMat(
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.75, metalness: 0.08 })
    );
    townRoofMatCache.set(hex, mat);
  }
  return mat;
}

export interface TownSolidBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

/**
 * Returns compact world-space solid collision boxes for buildings, wells, forges, windmills,
 * and raid keeps inside a Spawn Town, Peaceful Village, or Hard Raid Stronghold Village.
 */
export function getTownSolidBoxes(town: TownSafeZone, baseY: number): TownSolidBox[] {
  const cx = town.centerX;
  const cz = town.centerZ;
  const y0 = baseY;
  const boxes: TownSolidBox[] = [];

  if (town.isMainSpawn) {
    // Trade Shop Pavilion (counter & rear stall)
    boxes.push({
      minX: cx + 3.4,
      maxX: cx + 7.6,
      minY: y0,
      maxY: y0 + 3.6,
      minZ: cz - 6.3,
      maxZ: cz - 2.7,
    });
    // Supply & Equipment Shop Pavilion
    boxes.push({
      minX: cx - 7.6,
      maxX: cx - 3.4,
      minY: y0,
      maxY: y0 + 3.6,
      minZ: cz - 6.3,
      maxZ: cz - 2.7,
    });
    // Central Sanctuary Fountain / Obelisk
    boxes.push({
      minX: cx - 1.25,
      maxX: cx + 1.25,
      minY: y0,
      maxY: y0 + 2.8,
      minZ: cz - 8.2,
      maxZ: cz - 5.7,
    });
    // South-West & South-East Town Cottages
    boxes.push({
      minX: cx - 9.4,
      maxX: cx - 5.4,
      minY: y0,
      maxY: y0 + 4.4,
      minZ: cz + 3.5,
      maxZ: cz + 7.5,
    });
    boxes.push({
      minX: cx + 5.4,
      maxX: cx + 9.4,
      minY: y0,
      maxY: y0 + 4.4,
      minZ: cz + 3.5,
      maxZ: cz + 7.5,
    });
    // South-Central Resource Coin Shop Kiosk & Merchant NPC
    boxes.push({
      minX: cx - 2.2,
      maxX: cx + 2.2,
      minY: y0,
      maxY: y0 + 3.6,
      minZ: cz + 3.9,
      maxZ: cz + 7.5,
    });
  } else if (town.isHardVillage) {
    // Hard Raid Village Central Bell Keep
    boxes.push({
      minX: cx - 2.2,
      maxX: cx + 2.2,
      minY: y0,
      maxY: y0 + 7.2,
      minZ: cz - 2.4,
      maxZ: cz + 1.8,
    });
    // Raid Vault Kiosk (North-East)
    boxes.push({
      minX: cx + 3.1,
      maxX: cx + 6.7,
      minY: y0,
      maxY: y0 + 3.8,
      minZ: cz - 5.5,
      maxZ: cz - 2.1,
    });
    // 3 Fortified Raider Barracks & Watchtowers
    boxes.push({
      minX: cx - 7.1,
      maxX: cx - 3.3,
      minY: y0,
      maxY: y0 + 6.4,
      minZ: cz - 5.4,
      maxZ: cz - 1.6,
    });
    boxes.push({
      minX: cx - 7.1,
      maxX: cx - 3.3,
      minY: y0,
      maxY: y0 + 5.8,
      minZ: cz + 2.9,
      maxZ: cz + 6.7,
    });
    boxes.push({
      minX: cx + 3.3,
      maxX: cx + 7.1,
      minY: y0,
      maxY: y0 + 5.8,
      minZ: cz + 2.9,
      maxZ: cz + 6.7,
    });
  } else {
    // Peaceful Village Central Well
    boxes.push({
      minX: cx - 1.15,
      maxX: cx + 1.15,
      minY: y0,
      maxY: y0 + 2.8,
      minZ: cz - 1.65,
      maxZ: cz + 0.65,
    });
    // Village Trader Stall (North-East)
    boxes.push({
      minX: cx + 3.0,
      maxX: cx + 6.6,
      minY: y0,
      maxY: y0 + 3.4,
      minZ: cz - 5.4,
      maxZ: cz - 2.2,
    });
    // North-West Structure (Blacksmith Forge / Windmill Tower / Library Spire)
    boxes.push({
      minX: cx - 7.1,
      maxX: cx - 3.3,
      minY: y0,
      maxY: y0 + 6.8,
      minZ: cz - 5.4,
      maxZ: cz - 1.6,
    });
    // South-West Structure (Watchtower / Farm Plot / Cottage)
    boxes.push({
      minX: cx - 7.0,
      maxX: cx - 3.4,
      minY: y0,
      maxY: y0 + (town.archetype === 'windmill_farmstead' ? 0.9 : 5.6),
      minZ: cz + 3.0,
      maxZ: cz + 6.6,
    });
    // South-East Cottage / Barn
    boxes.push({
      minX: cx + 3.4,
      maxX: cx + 7.0,
      minY: y0,
      maxY: y0 + 4.4,
      minZ: cz + 3.0,
      maxZ: cz + 6.6,
    });
  }

  return boxes;
}

function buildSignboardSprite(
  title: string,
  subtitle: string,
  accentHex: string,
  widthWorld = 3.2,
  heightWorld = 0.85
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 136;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(11, 18, 32, 0.9)';
    ctx.fillRect(4, 4, 504, 128);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 120);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 32px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 50);

    ctx.fillStyle = accentHex;
    ctx.font = '600 21px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(subtitle, 256, 94);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(widthWorld, heightWorld, 1);
  return sprite;
}

function buildLanternPost(x: number, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(
    box(0.55, 0.35, 0.55, townCobbleMat, 0, 0.175, 0),
    box(0.22, 2.75, 0.22, townDarkOakMat, 0, 1.55, 0),
    box(0.56, 0.14, 0.56, darkSteelMat, 0, 2.95, 0),
    box(0.36, 0.42, 0.36, townLanternGlowMat, 0, 2.66, 0),
    box(0.46, 0.12, 0.46, darkSteelMat, 0, 2.4, 0)
  );
  return g;
}

function buildRaidBrazierPost(x: number, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(
    box(0.68, 0.45, 0.68, townObsidianMat, 0, 0.225, 0),
    box(0.34, 2.8, 0.34, darkSteelMat, 0, 1.6, 0),
    box(0.76, 0.24, 0.76, townObsidianMat, 0, 2.95, 0),
    box(0.54, 0.54, 0.54, furnaceGlowMat, 0, 3.28, 0)
  );
  return g;
}

function buildMerchantNpc(
  robeMat: THREE.Material,
  hatMat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rotY = 0
): THREE.Group {
  const npc = new THREE.Group();
  npc.position.set(x, y, z);
  npc.rotation.y = rotY;
  npc.add(
    // Legs / lower robe
    box(0.52, 0.68, 0.36, townDarkOakMat, 0, 0.34, 0),
    // Tunic torso + gold sash
    box(0.58, 0.68, 0.38, robeMat, 0, 1.0, 0),
    box(0.6, 0.12, 0.4, townGoldMat, 0, 0.8, 0),
    // Arms folded forward
    box(0.18, 0.5, 0.22, robeMat, -0.36, 0.98, 0.06),
    box(0.18, 0.5, 0.22, robeMat, 0.36, 0.98, 0.06),
    // Head + eyes
    box(0.46, 0.46, 0.46, townSkinMat, 0, 1.58, 0),
    box(0.08, 0.08, 0.04, townEyeMat, -0.1, 1.62, 0.23),
    box(0.08, 0.08, 0.04, townEyeMat, 0.1, 1.62, 0.23),
    // Merchant cap / brim
    box(0.64, 0.1, 0.64, hatMat, 0, 1.84, 0),
    box(0.44, 0.22, 0.44, hatMat, 0, 1.98, 0)
  );
  return npc;
}

function buildVillageCottage(
  x: number,
  y: number,
  z: number,
  width: number,
  depth: number,
  roofMat: THREE.Material,
  rotY = 0
): THREE.Group {
  const c = new THREE.Group();
  c.position.set(x, y, z);
  c.rotation.y = rotY;
  const hw = width * 0.5;
  const hd = depth * 0.5;

  // Cobble plinth foundation
  c.add(box(width + 0.2, 0.45, depth + 0.2, townCobbleMat, 0, 0.225, 0));
  // Main plaster body
  c.add(box(width - 0.12, 2.35, depth - 0.12, townPlasterMat, 0, 1.6, 0));
  // 4 Corner oak beams
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      c.add(box(0.28, 2.55, 0.28, townDarkOakMat, sx * (hw - 0.1), 1.68, sz * (hd - 0.1)));
    }
  }
  // Horizontal fascia beam
  c.add(box(width + 0.1, 0.22, depth + 0.1, townDarkOakMat, 0, 2.8, 0));
  // Front oak door + warm glowing windows
  c.add(
    box(0.92, 1.72, 0.16, townCounterOakMat, 0, 1.3, hd - 0.02),
    box(0.75, 0.72, 0.12, townWindowGlowMat, -hw * 0.56, 1.68, hd - 0.01),
    box(0.75, 0.72, 0.12, townWindowGlowMat, hw * 0.56, 1.68, hd - 0.01),
    box(0.12, 0.72, 0.85, townWindowGlowMat, hw - 0.01, 1.68, 0),
    box(0.12, 0.72, 0.85, townWindowGlowMat, -hw + 0.01, 1.68, 0)
  );
  // Stepped Minecraft-style pitched roof
  c.add(
    box(width + 0.55, 0.38, depth + 0.55, roofMat, 0, 3.05, 0),
    box(width - 0.25, 0.42, depth - 0.15, roofMat, 0, 3.45, 0),
    box(width - 1.15, 0.42, depth - 0.65, roofMat, 0, 3.85, 0),
    box(width - 2.0, 0.34, depth - 1.15, townDarkOakMat, 0, 4.18, 0),
    // Stone chimney
    box(0.62, 1.4, 0.62, townStoneMat, hw * 0.48, 3.85, -hd * 0.35)
  );
  return c;
}

/**
 * Builds an authentic Minecraft Village Blacksmith Forge with:
 * - Stone-brick foundation & open-air covered forge patio
 * - Glowing molten lava hearth & furnace hood + tall brick chimney
 * - Forged dark-steel Anvil on an oak block
 * - Clickable Supply & Gear Shop hitbox so players can upgrade weapons, armor & pickaxes at Blacksmith Villages!
 */
function buildBlacksmithForge(params: {
  x: number;
  y: number;
  z: number;
  roofMat: THREE.Material;
  townName: string;
  rotY: number;
  interactiveTargets: THREE.Object3D[];
}): THREE.Group {
  const { x, y, z, roofMat, townName, rotY, interactiveTargets } = params;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  // Raised stone-brick foundation
  g.add(box(3.8, 0.42, 3.8, townCobbleMat, 0, 0.21, 0));
  // Rear enclosed smithy cabin
  g.add(box(3.5, 2.4, 1.8, townStoneMat, 0, 1.6, -0.8));
  // Front patio support beams
  g.add(
    box(0.28, 2.5, 0.28, townDarkOakMat, -1.55, 1.65, 1.55),
    box(0.28, 2.5, 0.28, townDarkOakMat, 1.55, 1.65, 1.55)
  );
  // Molten Lava Basin & Furnace Hearth on the patio right side
  g.add(
    box(1.3, 1.1, 1.1, townCobbleMat, 1.0, 0.96, 0.8),
    box(0.86, 0.22, 0.72, furnaceGlowMat, 1.0, 1.45, 0.8),
    box(0.9, 1.8, 0.9, townStoneMat, 1.0, 3.8, -0.5)
  );
  // Forged Iron Anvil on the patio left side
  g.add(
    box(0.55, 0.34, 0.38, darkSteelMat, -0.85, 0.59, 0.95),
    box(0.32, 0.28, 0.26, darkSteelMat, -0.85, 0.88, 0.95),
    box(0.72, 0.24, 0.42, lightSteelMat, -0.85, 1.12, 0.95)
  );
  // Heavy stone-slab & timber roof
  g.add(
    box(4.0, 0.36, 4.0, townCobbleMat, 0, 2.98, 0),
    box(3.4, 0.34, 3.4, roofMat, 0, 3.32, 0),
    box(2.4, 0.3, 2.4, townDarkOakMat, 0, 3.62, 0)
  );
  // Friendly Blacksmith NPC
  g.add(buildMerchantNpc(townBlueRobeMat, darkSteelMat, -0.2, 0.42, 0.3, 0));

  const sign = buildSignboardSprite(
    'BLACKSMITH FORGE',
    'CLICK OR PRESS E FOR GEAR',
    '#38bdf8',
    3.2,
    0.85
  );
  sign.position.set(0, 4.35, 0.4);
  g.add(sign);

  const hitBox = box(3.9, 3.4, 3.9, invisibleHitMat, 0, 1.8, 0);
  hitBox.userData = {
    interactKind: 'supply_shop',
    shopName: `${townName} Blacksmith Forge`,
    townName,
    blockX: Math.floor(x),
    blockY: Math.floor(y + 1),
    blockZ: Math.floor(z),
  };
  g.add(hitBox);
  interactiveTargets.push(hitBox);
  return g;
}

/**
 * Builds a tall Minecraft Timber & Sail Windmill Tower with 4 grand angled wooden sails.
 */
function buildVillageWindmill(
  x: number,
  y: number,
  z: number,
  roofMat: THREE.Material,
  rotY = 0
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  // Cobblestone base & tapered plaster tower
  g.add(
    box(3.6, 1.6, 3.6, townCobbleMat, 0, 0.8, 0),
    box(3.1, 2.6, 3.1, townPlasterMat, 0, 2.9, 0),
    box(2.6, 1.8, 2.6, townPlasterMat, 0, 5.1, 0),
    box(3.0, 0.38, 3.0, roofMat, 0, 6.18, 0),
    box(2.1, 0.42, 2.1, roofMat, 0, 6.56, 0),
    box(1.1, 0.45, 1.1, townDarkOakMat, 0, 6.95, 0)
  );
  // Corner timber framing
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      g.add(box(0.24, 4.4, 0.24, townDarkOakMat, sx * 1.42, 2.8, sz * 1.42));
    }
  }
  // Rotor axle hub & 4 Windmill Sails on the front (+Z) face
  const rotor = new THREE.Group();
  rotor.position.set(0, 4.75, 1.55);
  rotor.rotation.z = Math.PI * 0.18;
  rotor.add(box(0.46, 0.46, 0.65, townDarkOakMat, 0, 0, 0));
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Group();
    blade.rotation.z = (i * Math.PI) / 2;
    blade.add(
      box(0.16, 2.9, 0.16, townDarkOakMat, 0, 1.5, 0.12),
      box(0.68, 2.1, 0.06, townAwningCreamMat, 0.28, 1.75, 0.16)
    );
    rotor.add(blade);
  }
  g.add(rotor);
  return g;
}

/**
 * Builds an irrigated Minecraft Village Crop & Herb Garden with oak log borders, central water canal, and terraced crop rows.
 */
function buildVillageFarmPlot(x: number, y: number, z: number, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  // Oak log perimeter frame
  g.add(
    box(3.6, 0.38, 3.6, townDarkOakMat, 0, 0.19, 0),
    box(3.1, 0.42, 3.1, townCounterOakMat, 0, 0.21, 0),
    // Central irrigation water trench
    box(0.56, 0.44, 2.9, townWaterMat, 0, 0.23, 0)
  );
  // Lush green & golden crop rows on both sides of the water trench
  for (const sx of [-1.05, -0.58, 0.58, 1.05]) {
    const mat = Math.abs(sx) > 0.8 ? forestryGreenMat : townGoldMat;
    g.add(box(0.32, 0.46, 2.7, mat, sx, 0.56, 0));
  }
  return g;
}

/**
 * Builds a tall Minecraft Cobblestone & Dark-Oak Bell Watchtower with rooftop crenellations & beacon lantern.
 */
function buildVillageWatchtower(
  x: number,
  y: number,
  z: number,
  roofMat: THREE.Material,
  isHard = false
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const wallMat = isHard ? townObsidianMat : townCobbleMat;
  const beamMat = isHard ? darkSteelMat : townDarkOakMat;
  const glowMat = isHard ? furnaceGlowMat : townLanternGlowMat;

  g.add(
    box(3.2, 4.6, 3.2, wallMat, 0, 2.3, 0),
    box(3.6, 0.35, 3.6, beamMat, 0, 4.72, 0)
  );
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      g.add(
        box(0.28, 6.1, 0.28, beamMat, sx * 1.48, 3.05, sz * 1.48),
        box(0.55, 0.55, 0.55, wallMat, sx * 1.48, 6.25, sz * 1.48)
      );
    }
  }
  // Arrow slit windows + hanging bell / lantern
  g.add(
    box(0.28, 0.95, 3.28, glowMat, 0, 2.8, 0),
    box(3.28, 0.95, 0.28, glowMat, 0, 2.8, 0),
    box(0.52, 0.58, 0.52, glowMat, 0, 5.45, 0),
    box(3.5, 0.34, 3.5, roofMat, 0, 6.08, 0),
    box(2.3, 0.36, 2.3, roofMat, 0, 6.44, 0)
  );
  return g;
}

/**
 * Builds an Arcane Library & Enchanter's Spire for Frontier Villages.
 */
function buildLibrarySpire(
  x: number,
  y: number,
  z: number,
  roofMat: THREE.Material,
  rotY = 0
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  g.add(
    box(3.6, 0.48, 3.6, townCobbleMat, 0, 0.24, 0),
    box(3.2, 3.2, 3.2, townPlasterMat, 0, 2.0, 0),
    box(3.6, 0.35, 3.6, roofMat, 0, 3.75, 0),
    box(2.7, 0.45, 2.7, roofMat, 0, 4.15, 0),
    box(1.8, 0.55, 1.8, roofMat, 0, 4.65, 0),
    box(0.95, 0.75, 0.95, roofMat, 0, 5.3, 0),
    box(0.36, 0.85, 0.36, ae2CyanGlowMat, 0, 6.05, 0),
    box(0.85, 1.4, 3.3, townWindowGlowMat, 0, 2.1, 0),
    box(3.3, 1.4, 0.85, townWindowGlowMat, 0, 2.1, 0)
  );
  return g;
}

/**
 * Builds the central Dark-Stone Raid Keep & Bell Tower for a Hard Raid Village.
 */
function buildHardRaidKeep(x: number, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  g.add(
    box(4.2, 0.55, 4.2, townObsidianMat, 0, 0.275, 0),
    box(3.6, 3.8, 3.6, darkSteelMat, 0, 2.4, 0),
    box(4.1, 0.38, 4.1, townCrimsonMat, 0, 4.45, 0),
    box(2.9, 1.8, 2.9, townObsidianMat, 0, 5.5, 0),
    box(3.3, 0.36, 3.3, townCrimsonMat, 0, 6.55, 0),
    box(2.1, 0.42, 2.1, townCrimsonMat, 0, 6.95, 0),
    // Glowing crimson/amber raid core & golden raid bell
    box(0.75, 1.6, 3.7, furnaceGlowMat, 0, 2.3, 0),
    box(3.7, 1.6, 0.75, furnaceGlowMat, 0, 2.3, 0),
    box(0.62, 0.68, 0.62, townGoldMat, 0, 5.5, 0)
  );
  // Corner obsidian battlements
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      g.add(
        box(0.45, 4.9, 0.45, townObsidianMat, sx * 1.75, 2.55, sz * 1.75),
        box(0.32, 0.42, 0.32, furnaceGlowMat, sx * 1.75, 5.15, sz * 1.75)
      );
    }
  }
  return g;
}

/**
 * Builds the interactive Raid Vault Chest Pavilion inside a Hard Raid Village.
 * Players can click or press E to plunder high-tier Raid Vault rewards!
 */
function buildRaidVaultPavilion(params: {
  x: number;
  y: number;
  z: number;
  villageId: string;
  townName: string;
  facingRotY: number;
  interactiveTargets: THREE.Object3D[];
}): THREE.Group {
  const { x, y, z, villageId, townName, facingRotY, interactiveTargets } = params;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = facingRotY;

  g.add(
    box(3.6, 0.36, 3.2, townObsidianMat, 0, 0.18, 0),
    // 4 Dark steel corner pillars
    box(0.28, 2.8, 0.28, darkSteelMat, -1.5, 1.55, -1.3),
    box(0.28, 2.8, 0.28, darkSteelMat, 1.5, 1.55, -1.3),
    box(0.28, 2.8, 0.28, darkSteelMat, -1.5, 1.55, 1.3),
    box(0.28, 2.8, 0.28, darkSteelMat, 1.5, 1.55, 1.3),
    // Ornate Gold & Obsidian Raid Vault Chest on pedestal
    box(1.8, 0.65, 1.2, townObsidianMat, 0, 0.68, 0),
    box(1.35, 0.82, 0.92, townCrimsonMat, 0, 1.4, 0),
    box(1.42, 0.16, 0.98, townGoldMat, 0, 1.44, 0),
    box(0.24, 0.32, 0.14, townGoldMat, 0, 1.42, 0.48),
    // Crimson fortress canopy roof
    box(3.8, 0.32, 3.4, townCrimsonMat, 0, 3.05, 0),
    box(2.9, 0.32, 2.5, townObsidianMat, 0, 3.38, 0),
    box(0.42, 0.42, 0.42, furnaceGlowMat, 0, 2.68, 0)
  );

  const sign = buildSignboardSprite(
    'STRONGHOLD RAID VAULT',
    'CLICK OR PRESS E TO PLUNDER LOOT',
    '#f87171',
    3.5,
    0.9
  );
  sign.position.set(0, 4.2, 0.15);
  g.add(sign);

  const hitBox = box(3.8, 3.3, 3.4, invisibleHitMat, 0, 1.7, 0);
  hitBox.userData = {
    interactKind: 'raid_vault',
    villageId,
    shopName: `${townName} Raid Vault`,
    townName,
    blockX: Math.floor(x),
    blockY: Math.floor(y + 1),
    blockZ: Math.floor(z),
  };
  g.add(hitBox);
  interactiveTargets.push(hitBox);
  return g;
}

function buildShopPavilion(params: {
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
  awningMat: THREE.Material;
  npcRobeMat: THREE.Material;
  signTitle: string;
  signSub: string;
  signAccent: string;
  interactKind: 'trade_shop' | 'supply_shop';
  shopName: string;
  townName: string;
  facingRotY: number;
  interactiveTargets: THREE.Object3D[];
}): THREE.Group {
  const {
    x,
    y,
    z,
    width,
    depth,
    awningMat,
    npcRobeMat,
    signTitle,
    signSub,
    signAccent,
    interactKind,
    shopName,
    townName,
    facingRotY,
    interactiveTargets,
  } = params;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = facingRotY;

  const hw = width * 0.5;
  const hd = depth * 0.5;

  // Raised stone-brick base slab
  g.add(box(width + 0.25, 0.26, depth + 0.25, townStoneMat, 0, 0.13, 0));
  // 4 Corner oak columns
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      g.add(box(0.26, 2.75, 0.26, townDarkOakMat, sx * (hw - 0.18), 1.6, sz * (hd - 0.18)));
    }
  }
  // Rear wooden wall + display shelf
  g.add(
    box(width - 0.2, 2.4, 0.22, townPlasterMat, 0, 1.45, -hd + 0.18),
    box(width - 0.6, 0.14, 0.45, townCounterOakMat, 0, 1.35, -hd + 0.45),
    box(0.45, 0.45, 0.45, townGoldMat, -0.75, 1.65, -hd + 0.46),
    box(0.45, 0.45, 0.45, copperMat, 0.0, 1.65, -hd + 0.46),
    box(0.45, 0.45, 0.45, forestryGreenMat, 0.75, 1.65, -hd + 0.46)
  );
  // Front sales counter + displayed ingots/crates
  g.add(
    box(width - 0.3, 0.96, 0.68, townCounterOakMat, 0, 0.74, hd - 0.42),
    box(width - 0.16, 0.12, 0.82, townDarkOakMat, 0, 1.24, hd - 0.42),
    box(0.42, 0.26, 0.3, townGoldMat, -0.95, 1.43, hd - 0.42),
    box(0.38, 0.24, 0.28, lightSteelMat, 0.95, 1.42, hd - 0.42)
  );
  // Striped pitched market awning roof
  const stripeCount = 5;
  const stripeW = (width + 0.5) / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const sx = -(width + 0.5) * 0.5 + stripeW * (i + 0.5);
    const mat = i % 2 === 0 ? awningMat : townAwningCreamMat;
    g.add(
      box(stripeW, 0.24, depth + 0.65, mat, sx, 3.04, 0),
      box(stripeW, 0.24, depth - 0.35, mat, sx, 3.3, 0)
    );
  }
  // Hanging shop lantern
  g.add(box(0.3, 0.36, 0.3, townLanternGlowMat, 0, 2.68, hd - 0.2));

  // Friendly Shopkeeper NPC behind counter
  g.add(buildMerchantNpc(npcRobeMat, awningMat, 0, 0.26, -0.15, 0));

  // Crisp floating signboard above awning
  const sign = buildSignboardSprite(signTitle, signSub, signAccent, 3.3, 0.88);
  sign.position.set(0, 4.18, 0.2);
  g.add(sign);

  // Dedicated clickable hitbox for raycasting (Click or press E to open Shop/Trade!)
  const hitBox = box(width + 0.2, 3.2, depth + 0.2, invisibleHitMat, 0, 1.7, 0);
  hitBox.userData = {
    interactKind,
    shopName,
    townName,
    blockX: Math.floor(x),
    blockY: Math.floor(y + 1),
    blockZ: Math.floor(z),
  };
  g.add(hitBox);
  interactiveTargets.push(hitBox);

  return g;
}

export function buildTownSafeZoneVisual(
  town: TownSafeZone,
  getSurfaceY: (x: number, z: number) => number
): THREE.Group {
  const root = new THREE.Group();
  const cx = town.centerX;
  const cz = town.centerZ;
  const baseY = getSurfaceY(Math.floor(cx), Math.floor(cz)) + 1;
  const interactiveTargets: THREE.Object3D[] = [];

  // 1. Perimeter Ring (Emerald for Peaceful Sanctuary, Crimson for Hard Raid Village!)
  const segs = 48;
  const ringPts: THREE.Vector3[] = [];
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const px = cx + Math.cos(a) * town.radius;
    const pz = cz + Math.sin(a) * town.radius;
    const py = getSurfaceY(Math.floor(px), Math.floor(pz)) + 1.08;
    ringPts.push(new THREE.Vector3(px, py, pz));
  }
  const ringGeo = new THREE.BufferGeometry().setFromPoints(ringPts);
  const ringLine = new THREE.Line(
    ringGeo,
    town.isHardVillage ? townDangerRingLineMat : townSafeRingLineMat
  );
  root.add(ringLine);

  if (town.isMainSpawn) {
    // 2. 8 Sanctuary Lantern Posts around Spawn Town perimeter
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const lx = cx + Math.cos(a) * (town.radius - 0.8);
      const lz = cz + Math.sin(a) * (town.radius - 0.8);
      const ly = getSurfaceY(Math.floor(lx), Math.floor(lz)) + 1;
      root.add(buildLanternPost(lx, ly, lz));
    }

    // 3. North Welcome Archway with Safe Zone / Non-PvP Banner
    const arch = new THREE.Group();
    arch.position.set(cx, baseY, cz - 10.6);
    arch.add(
      box(0.85, 0.7, 0.85, townCobbleMat, -2.6, 0.35, 0),
      box(0.85, 0.7, 0.85, townCobbleMat, 2.6, 0.35, 0),
      box(0.55, 3.6, 0.55, townDarkOakMat, -2.6, 2.3, 0),
      box(0.55, 3.6, 0.55, townDarkOakMat, 2.6, 2.3, 0),
      box(6.2, 0.52, 0.65, townDarkOakMat, 0, 4.15, 0),
      box(0.32, 0.4, 0.32, townLanternGlowMat, -1.8, 3.7, 0),
      box(0.32, 0.4, 0.32, townLanternGlowMat, 1.8, 3.7, 0)
    );
    const townBanner = buildSignboardSprite(
      'FTB ULTIMATE · STARTER TOWN',
      'SAFE ZONE · BASIC SHOP & PRIVATE VAULT CHEST',
      '#34d399',
      5.4,
      1.12
    );
    townBanner.position.set(0, 5.1, 0);
    arch.add(townBanner);
    root.add(arch);

    // 4. Starter Town Shop Pavilion (Strictly Basic Resources & Starter Tools ONLY)
    root.add(
      buildShopPavilion({
        x: cx + 5.5,
        y: baseY,
        z: cz - 4.5,
        width: 4.4,
        depth: 3.4,
        awningMat: townAwningAmberMat,
        npcRobeMat: townEmeraldRobeMat,
        signTitle: 'STARTER TOWN SHOP',
        signSub: 'BASIC RESOURCES & STARTER TOOLS (E)',
        signAccent: '#fbbf24',
        interactKind: 'trade_shop',
        shopName: 'Starter Town Shop',
        townName: town.name,
        facingRotY: -0.45,
        interactiveTargets,
      })
    );

    // 5. Private Per-Player Town Vault Chest (Obsidian & Gold Double-Chest — ONLY visible to the depositing player!)
    const privateVaultGroup = new THREE.Group();
    privateVaultGroup.position.set(cx - 5.2, baseY, cz - 4.4);
    privateVaultGroup.rotation.y = 0.45;
    privateVaultGroup.userData = {
      interactKind: 'supply_shop',
      shopName: 'Personal Town Vault Chest (Private)',
      townName: town.name,
    };
    privateVaultGroup.add(
      // Stone dais platform
      box(3.4, 0.28, 2.4, townCobbleMat, 0, 0.14, 0),
      box(3.0, 0.08, 2.0, townObsidianMat, 0, 0.32, 0),
      // 4 protective gazebo posts + amethyst canopy
      box(0.24, 2.6, 0.24, townDarkOakMat, -1.4, 1.5, -0.95),
      box(0.24, 2.6, 0.24, townDarkOakMat, 1.4, 1.5, -0.95),
      box(0.24, 2.6, 0.24, townDarkOakMat, -1.4, 1.5, 0.95),
      box(0.24, 2.6, 0.24, townDarkOakMat, 1.4, 1.5, 0.95),
      box(3.3, 0.18, 2.3, townObsidianMat, 0, 2.86, 0),
      // Double Obsidian-Gold Vault Chest body + lid + golden lock latch
      box(1.9, 0.72, 0.96, townObsidianMat, 0, 0.72, 0),
      box(1.94, 0.28, 1.0, creativeGoldMat, 0, 1.18, 0),
      box(0.24, 0.32, 0.12, townLanternGlowMat, 0, 1.04, 0.52),
      // Floating glowing purple lock crystal above chest
      box(0.28, 0.28, 0.28, ae2PurpleGlowMat, 0, 1.72, 0)
    );
    const vaultHit = new THREE.Mesh(UNIT_BOX_GEO, invisibleHitMat);
    vaultHit.scale.set(3.4, 2.8, 2.4);
    vaultHit.position.set(0, 1.4, 0);
    vaultHit.userData = {
      interactKind: 'supply_shop',
      shopName: 'Personal Town Vault Chest (Private)',
      townName: town.name,
    };
    privateVaultGroup.add(vaultHit);
    interactiveTargets.push(vaultHit);

    const vaultSign = buildSignboardSprite(
      'PERSONAL TOWN VAULT CHEST',
      'PRIVATE STORAGE · ONLY YOU CAN SEE YOUR ITEMS (E)',
      '#c084fc',
      4.8,
      0.96
    );
    vaultSign.position.set(0, 3.65, 0);
    privateVaultGroup.add(vaultSign);
    root.add(privateVaultGroup);

    // 6. Central Sanctuary Healing & Mana Fountain
    const fountain = new THREE.Group();
    fountain.position.set(cx, baseY, cz - 7.0);
    fountain.add(
      box(2.4, 0.55, 2.4, townCobbleMat, 0, 0.275, 0),
      box(1.9, 0.48, 1.9, townWaterMat, 0, 0.34, 0),
      box(0.55, 1.85, 0.55, townStoneMat, 0, 1.1, 0),
      box(0.45, 0.45, 0.45, townLanternGlowMat, 0, 2.22, 0)
    );
    const fountainSign = buildSignboardSprite(
      'SANCTUARY HEALING FOUNTAIN',
      'SAFE ZONE: +HP/MANA REGEN · +10% SELL BONUS',
      '#34d399',
      3.8,
      0.86
    );
    fountainSign.position.set(0, 3.05, 0);
    fountain.add(fountainSign);
    root.add(fountain);

    // 7. Two Spawn Town Cottages flanking the south plaza
    const spawnRoofMat = getTownRoofMat(town.roofAccent);
    root.add(buildVillageCottage(cx - 7.4, baseY, cz + 5.5, 3.8, 3.8, spawnRoofMat, Math.PI * 0.75));
    root.add(buildVillageCottage(cx + 7.4, baseY, cz + 5.5, 3.8, 3.8, spawnRoofMat, -Math.PI * 0.75));
  } else if (town.isHardVillage) {
    // --- Far-Apart HARD RAID VILLAGE (Fortified Stronghold with Elite Defenders & Plunderable Raid Vault) ---
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const lx = cx + Math.cos(a) * (town.radius - 1.1);
      const lz = cz + Math.sin(a) * (town.radius - 1.1);
      const ly = getSurfaceY(Math.floor(lx), Math.floor(lz)) + 1;
      root.add(buildRaidBrazierPost(lx, ly, lz));
    }

    // Hard Village Warning Banner
    const post = new THREE.Group();
    post.position.set(cx, baseY, cz - 9.2);
    post.add(box(0.38, 2.6, 0.38, townObsidianMat, 0, 1.3, 0));
    const banner = buildSignboardSprite(
      town.name.toUpperCase(),
      'HARD RAID VILLAGE · HOSTILE DEFENDERS · RAID VAULT',
      '#f87171',
      5.0,
      1.04
    );
    banner.position.set(0, 3.15, 0);
    post.add(banner);
    root.add(post);

    // Central Dark-Stone Raid Keep & Bell Tower
    root.add(buildHardRaidKeep(cx, baseY, cz - 0.3));

    // Plunderable Raid Vault Pavilion (North-East)
    root.add(
      buildRaidVaultPavilion({
        x: cx + 4.9,
        y: baseY,
        z: cz - 3.8,
        villageId: town.id,
        townName: town.name,
        facingRotY: -0.55,
        interactiveTargets,
      })
    );

    // 2 Fortified Guard Watchtowers + 1 Raider Barracks
    root.add(buildVillageWatchtower(cx - 5.2, baseY, cz - 3.5, townCrimsonMat, true));
    root.add(buildVillageWatchtower(cx + 5.2, baseY, cz + 4.8, townCrimsonMat, true));
    root.add(buildVillageCottage(cx - 5.2, baseY, cz + 4.8, 3.6, 3.6, townCrimsonMat, 2.45));
  } else {
    // --- Far-Apart Peaceful Minecraft-Style Village (Blacksmith / Windmill Farmstead / Arcane Library Hamlet) ---
    const roofMat = getTownRoofMat(town.roofAccent);

    // 4 Corner Village Lantern Posts
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const lx = cx + Math.cos(a) * (town.radius - 1.2);
      const lz = cz + Math.sin(a) * (town.radius - 1.2);
      const ly = getSurfaceY(Math.floor(lx), Math.floor(lz)) + 1;
      root.add(buildLanternPost(lx, ly, lz));
    }

    const archSubtitle =
      town.archetype === 'blacksmith_village'
        ? 'BLACKSMITH FORGE & WATCHTOWER · SAFE ZONE'
        : town.archetype === 'windmill_farmstead'
          ? 'WINDMILL & FARMSTEAD VILLAGE · SAFE ZONE'
          : 'ARCANE LIBRARY HAMLET · SAFE ZONE';

    // Village Welcome Signpost
    const post = new THREE.Group();
    post.position.set(cx, baseY, cz - 8.6);
    post.add(box(0.32, 2.3, 0.32, townDarkOakMat, 0, 1.15, 0));
    const banner = buildSignboardSprite(
      town.name.toUpperCase(),
      archSubtitle,
      '#34d399',
      4.6,
      1.0
    );
    banner.position.set(0, 2.9, 0);
    post.add(banner);
    root.add(post);

    // Classic Village Cobblestone Well at center
    const well = new THREE.Group();
    well.position.set(cx, baseY, cz - 0.5);
    well.add(
      box(2.1, 0.7, 2.1, townCobbleMat, 0, 0.35, 0),
      box(1.5, 0.62, 1.5, townWaterMat, 0, 0.42, 0),
      box(0.2, 2.0, 0.2, townDarkOakMat, -0.82, 1.5, -0.82),
      box(0.2, 2.0, 0.2, townDarkOakMat, 0.82, 1.5, -0.82),
      box(0.2, 2.0, 0.2, townDarkOakMat, -0.82, 1.5, 0.82),
      box(0.2, 2.0, 0.2, townDarkOakMat, 0.82, 1.5, 0.82),
      box(2.3, 0.3, 2.3, roofMat, 0, 2.58, 0),
      box(1.5, 0.28, 1.5, roofMat, 0, 2.86, 0)
    );
    root.add(well);

    // Village Market Trader Stall (clickable to Trade!)
    root.add(
      buildShopPavilion({
        x: cx + 4.8,
        y: baseY,
        z: cz - 3.8,
        width: 3.5,
        depth: 3.0,
        awningMat: roofMat,
        npcRobeMat: townEmeraldRobeMat,
        signTitle: 'VILLAGE TRADER',
        signSub: 'CLICK OR PRESS E TO TRADE',
        signAccent: '#fbbf24',
        interactKind: 'trade_shop',
        shopName: `${town.name} Trader`,
        townName: town.name,
        facingRotY: -0.55,
        interactiveTargets,
      })
    );

    if (town.archetype === 'blacksmith_village') {
      // Blacksmith Forge (clickable for Gear & Supplies!) + Bell Watchtower + Timber Cottage
      root.add(
        buildBlacksmithForge({
          x: cx - 5.2,
          y: baseY,
          z: cz - 3.5,
          roofMat,
          townName: town.name,
          rotY: 0.45,
          interactiveTargets,
        })
      );
      root.add(buildVillageWatchtower(cx - 5.2, baseY, cz + 4.8, roofMat, false));
      root.add(buildVillageCottage(cx + 5.2, baseY, cz + 4.8, 3.5, 3.5, roofMat, -2.45));
    } else if (town.archetype === 'windmill_farmstead') {
      // Tall Windmill Tower + Irrigated Terraced Crop Plot + Granary Barn Cottage
      root.add(buildVillageWindmill(cx - 5.2, baseY, cz - 3.5, roofMat, 0.5));
      root.add(buildVillageFarmPlot(cx - 5.2, baseY, cz + 4.8, 0));
      root.add(buildVillageCottage(cx + 5.2, baseY, cz + 4.8, 3.7, 3.7, roofMat, -2.45));
    } else {
      // Arcane Library Spire + 2 Cozy Timber Cottages
      root.add(buildLibrarySpire(cx - 5.2, baseY, cz - 3.5, roofMat, 0.45));
      root.add(buildVillageCottage(cx - 5.2, baseY, cz + 4.8, 3.5, 3.5, roofMat, 2.45));
      root.add(buildVillageCottage(cx + 5.2, baseY, cz + 4.8, 3.5, 3.5, roofMat, -2.45));
    }
  }

  root.userData.interactiveTargets = interactiveTargets;
  return root;
}

const spawnPadBaseMat = sharedMat(
  new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.65 })
);
const spawnPadGlowMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0ea5e9',
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.2,
  })
);
const spawnPadCoreMat = sharedMat(
  new THREE.MeshStandardMaterial({
    color: '#a7f3d0',
    emissive: '#10b981',
    emissiveIntensity: 1.6,
    roughness: 0.15,
  })
);
const spawnPadRingLineMat = sharedMat(
  new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.9 })
);

export function buildPersonalSpawnMarker(x: number, y: number, z: number): THREE.Group {
  const group = new THREE.Group();
  const baseY = Math.floor(y);

  const padBase = new THREE.Mesh(UNIT_BOX_GEO, spawnPadBaseMat);
  padBase.scale.set(0.92, 0.08, 0.92);
  padBase.position.set(0, 0.04, 0);
  group.add(padBase);

  const innerRing = new THREE.Mesh(UNIT_BOX_GEO, spawnPadGlowMat);
  innerRing.scale.set(0.62, 0.09, 0.62);
  innerRing.position.set(0, 0.048, 0);
  group.add(innerRing);

  const centerCore = new THREE.Mesh(UNIT_BOX_GEO, spawnPadCoreMat);
  centerCore.scale.set(0.32, 0.1, 0.32);
  centerCore.position.set(0, 0.055, 0);
  group.add(centerCore);

  const offsets: [number, number][] = [
    [-0.42, -0.42],
    [0.42, -0.42],
    [0.42, 0.42],
    [-0.42, 0.42],
  ];
  for (let i = 0; i < offsets.length; i++) {
    const [ox, oz] = offsets[i];
    const pin = new THREE.Mesh(UNIT_BOX_GEO, spawnPadBaseMat);
    pin.scale.set(0.1, 0.24, 0.1);
    pin.position.set(ox, 0.12, oz);
    group.add(pin);

    const gem = new THREE.Mesh(UNIT_OCTA_GEO, spawnPadGlowMat);
    gem.scale.setScalar(0.08);
    gem.position.set(ox, 0.28, oz);
    group.add(gem);
  }

  const segments = 20;
  const ringVerts: number[] = [];
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2;
    const a1 = ((i + 1) / segments) * Math.PI * 2;
    ringVerts.push(
      Math.cos(a0) * 0.68, 0.14, Math.sin(a0) * 0.68,
      Math.cos(a1) * 0.68, 0.14, Math.sin(a1) * 0.68
    );
  }
  const ringGeo = new THREE.BufferGeometry();
  ringGeo.setAttribute('position', new THREE.Float32BufferAttribute(ringVerts, 3));
  group.add(new THREE.LineSegments(ringGeo, spawnPadRingLineMat));

  group.position.set(Math.floor(x) + 0.5, baseY, Math.floor(z) + 0.5);
  return group;
}

// --- Shared Passive Farm Animal Materials ---
const cowHideMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#4b3222', roughness: 0.9 }));
const cowSpotMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.9 }));
const sheepWoolMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.96 }));
const sheepFaceMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#d6bfa8', roughness: 0.88 }));
const pigSkinMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#f4a8b8', roughness: 0.86 }));
const pigSnoutMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#e3839a', roughness: 0.85 }));
const chickenFeatherMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 }));
const chickenBeakMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.7 }));
const chickenWattleMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.7 }));
const animalEyeMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4 }));
const animalHoofMat = sharedMat(new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.8 }));

/**
 * Builds a composite voxel 3D Passive Farm Animal (`cow`, `sheep`, `pig`, `chicken`)
 * with articulated limbs (`legFL`, `legFR`, `legBL`, `legBR`) and clickable hit proxy.
 */
export function buildPassiveAnimalMesh(
  id: string,
  kind: PassiveAnimalKind,
  sheared = false
): THREE.Group {
  const root = new THREE.Group();
  root.userData = { interactKind: 'animal', animalId: id, animalKind: kind };

  if (kind === 'cow') {
    const legFL = box(0.18, 0.48, 0.18, cowHideMat, -0.22, 0.24, 0.34);
    legFL.name = 'legFL';
    const legFR = box(0.18, 0.48, 0.18, cowHideMat, 0.22, 0.24, 0.34);
    legFR.name = 'legFR';
    const legBL = box(0.18, 0.48, 0.18, cowHideMat, -0.22, 0.24, -0.34);
    legBL.name = 'legBL';
    const legBR = box(0.18, 0.48, 0.18, cowHideMat, 0.22, 0.24, -0.34);
    legBR.name = 'legBR';
    root.add(legFL, legFR, legBL, legBR);
    root.add(box(0.68, 0.56, 1.05, cowHideMat, 0, 0.74, 0));
    root.add(box(0.7, 0.28, 0.36, cowSpotMat, 0, 0.82, -0.14));
    root.add(box(0.46, 0.44, 0.42, cowHideMat, 0, 0.96, 0.62));
    root.add(box(0.36, 0.18, 0.1, cowSpotMat, 0, 0.82, 0.83));
    root.add(box(0.08, 0.16, 0.08, cowSpotMat, -0.24, 1.2, 0.54));
    root.add(box(0.08, 0.16, 0.08, cowSpotMat, 0.24, 1.2, 0.54));
    root.add(box(0.07, 0.07, 0.04, animalEyeMat, -0.14, 1.0, 0.84));
    root.add(box(0.07, 0.07, 0.04, animalEyeMat, 0.14, 1.0, 0.84));
  } else if (kind === 'sheep') {
    const legFL = box(0.16, 0.42, 0.16, sheepFaceMat, -0.2, 0.21, 0.3);
    legFL.name = 'legFL';
    const legFR = box(0.16, 0.42, 0.16, sheepFaceMat, 0.2, 0.21, 0.3);
    legFR.name = 'legFR';
    const legBL = box(0.16, 0.42, 0.16, sheepFaceMat, -0.2, 0.21, -0.3);
    legBL.name = 'legBL';
    const legBR = box(0.16, 0.42, 0.16, sheepFaceMat, 0.2, 0.21, -0.3);
    legBR.name = 'legBR';
    root.add(legFL, legFR, legBL, legBR);
    root.add(box(sheared ? 0.52 : 0.72, sheared ? 0.44 : 0.62, sheared ? 0.84 : 0.96, sheared ? sheepFaceMat : sheepWoolMat, 0, 0.66, 0));
    root.add(box(0.38, 0.36, 0.4, sheepFaceMat, 0, 0.82, 0.56));
    if (!sheared) {
      root.add(box(0.42, 0.16, 0.28, sheepWoolMat, 0, 1.02, 0.48));
    }
    root.add(box(0.07, 0.07, 0.04, animalEyeMat, -0.12, 0.84, 0.77));
    root.add(box(0.07, 0.07, 0.04, animalEyeMat, 0.12, 0.84, 0.77));
  } else if (kind === 'pig') {
    const legFL = box(0.16, 0.32, 0.16, pigSkinMat, -0.19, 0.16, 0.28);
    legFL.name = 'legFL';
    const legFR = box(0.16, 0.32, 0.16, pigSkinMat, 0.19, 0.16, 0.28);
    legFR.name = 'legFR';
    const legBL = box(0.16, 0.32, 0.16, pigSkinMat, -0.19, 0.16, -0.28);
    legBL.name = 'legBL';
    const legBR = box(0.16, 0.32, 0.16, pigSkinMat, 0.19, 0.16, -0.28);
    legBR.name = 'legBR';
    root.add(legFL, legFR, legBL, legBR);
    root.add(box(0.58, 0.48, 0.88, pigSkinMat, 0, 0.54, 0));
    root.add(box(0.44, 0.4, 0.4, pigSkinMat, 0, 0.68, 0.52));
    root.add(box(0.24, 0.16, 0.1, pigSnoutMat, 0, 0.6, 0.74));
    root.add(box(0.07, 0.07, 0.04, animalEyeMat, -0.14, 0.72, 0.73));
    root.add(box(0.07, 0.07, 0.04, animalEyeMat, 0.14, 0.72, 0.73));
  } else {
    // Chicken
    const legFL = box(0.08, 0.24, 0.08, chickenBeakMat, -0.11, 0.12, 0);
    legFL.name = 'legFL';
    const legFR = box(0.08, 0.24, 0.08, chickenBeakMat, 0.11, 0.12, 0);
    legFR.name = 'legFR';
    root.add(legFL, legFR);
    root.add(box(0.36, 0.34, 0.46, chickenFeatherMat, 0, 0.38, 0));
    root.add(box(0.06, 0.22, 0.32, chickenFeatherMat, -0.21, 0.38, 0));
    root.add(box(0.06, 0.22, 0.32, chickenFeatherMat, 0.21, 0.38, 0));
    root.add(box(0.24, 0.26, 0.22, chickenFeatherMat, 0, 0.62, 0.22));
    root.add(box(0.14, 0.08, 0.14, chickenBeakMat, 0, 0.6, 0.36));
    root.add(box(0.08, 0.08, 0.08, chickenWattleMat, 0, 0.52, 0.33));
    root.add(box(0.05, 0.05, 0.04, animalEyeMat, -0.09, 0.66, 0.34));
    root.add(box(0.05, 0.05, 0.04, animalEyeMat, 0.09, 0.66, 0.34));
  }

  // Clickable proxy hitbox
  const hit = new THREE.Mesh(UNIT_BOX_GEO, invisibleHitMat);
  hit.scale.set(0.95, 1.15, 1.25);
  hit.position.set(0, 0.6, 0.1);
  hit.userData = root.userData;
  root.add(hit);

  // Subtle hoof contact anchor
  root.add(box(0.02, 0.02, 0.02, animalHoofMat, 0, 0.01, 0));
  return root;
}
