import * as THREE from 'three';
import type {
  FtbModpackId,
  LobbyPortalId,
  WorldData,
  WorldMapType,
} from '../../types/game';

export interface LobbyPortalSpec {
  id: LobbyPortalId;
  title: string;
  subtitle: string;
  mapType: WorldMapType;
  modpackId: FtbModpackId;
  defaultWorldName: string;
  x: number;
  y: number;
  z: number;
  rotationY: number;
  accentHex: string;
  frameHex: string;
  trimHex: string;
  triggerRadius: number;
  promptRadius: number;
}

export const LOBBY_SPAWN = { x: 0.5, y: 1.5, z: 6.5 } as const;

export const LOBBY_TERMINAL_POS = { x: 4.5, y: 1.0, z: 2.5 } as const;

export const LOBBY_PORTALS: LobbyPortalSpec[] = [
  {
    id: 'all_in_one',
    title: 'ALL-IN-ONE OMNI',
    subtitle: 'All Mods Combined · Tech · Magic · EMC · Sieves · Draconic',
    mapType: 'standard',
    modpackId: 'all_in_one',
    defaultWorldName: 'FTB All-In-One Omni World',
    x: 0.5,
    y: 1.0,
    z: -15.5,
    rotationY: 0,
    accentHex: '#f43f5e',
    frameHex: '#3b1525',
    trimHex: '#fb7185',
    triggerRadius: 2.0,
    promptRadius: 5.2,
  },
  {
    id: 'ftb_ultimate',
    title: 'FTB ULTIMATE',
    subtitle: 'IC2 · GregTech · Thermal · AE2 · Thaumcraft · Bees',
    mapType: 'standard',
    modpackId: 'ftb_ultimate',
    defaultWorldName: 'FTB Ultimate Frontier',
    x: -8.5,
    y: 1.0,
    z: -12.5,
    rotationY: 0.61,
    accentHex: '#f59e0b',
    frameHex: '#3b2b1a',
    trimHex: '#fbbf24',
    triggerRadius: 1.85,
    promptRadius: 4.8,
  },
  {
    id: 'draconic_evolution',
    title: 'DRACONIC EVOLUTION',
    subtitle: 'Chaos Shards · Ritual Infusion · Tier-8 Core · Reactor',
    mapType: 'standard',
    modpackId: 'draconic_evolution',
    defaultWorldName: 'Draconic Evolution Endgame',
    x: 9.5,
    y: 1.0,
    z: -12.5,
    rotationY: -0.61,
    accentHex: '#a855f7',
    frameHex: '#2b193e',
    trimHex: '#c084fc',
    triggerRadius: 1.85,
    promptRadius: 4.8,
  },
  {
    id: 'skyblock',
    title: 'SKYFACTORY SKYBLOCK',
    subtitle: 'Ex Nihilo Void Island · Sieves · Crucibles · Bonsais',
    mapType: 'skyblock',
    modpackId: 'skyfactory',
    defaultWorldName: 'FTB SkyFactory Island',
    x: -14.5,
    y: 1.0,
    z: -5.0,
    rotationY: 1.22,
    accentHex: '#10b981',
    frameHex: '#1f3b2e',
    trimHex: '#34d399',
    triggerRadius: 1.85,
    promptRadius: 4.8,
  },
  {
    id: 'oneblock',
    title: '10-PHASE ONEBLOCK',
    subtitle: 'Infinite Origin Block → All Mods & Draconic Endgame',
    mapType: 'oneblock',
    modpackId: 'all_in_one',
    defaultWorldName: 'FTB OneBlock (10-Phase)',
    x: 15.5,
    y: 1.0,
    z: -5.0,
    rotationY: -1.22,
    accentHex: '#eab308',
    frameHex: '#382e18',
    trimHex: '#fde047',
    triggerRadius: 1.85,
    promptRadius: 4.8,
  },
  {
    id: 'infinity_evolved',
    title: 'INFINITY EVOLVED',
    subtitle: 'Thermal · EnderIO · Mekanism · Create · Botania · AE2',
    mapType: 'standard',
    modpackId: 'infinity_evolved',
    defaultWorldName: 'FTB Infinity Evolved',
    x: -15.0,
    y: 1.0,
    z: 4.5,
    rotationY: 1.83,
    accentHex: '#34d399',
    frameHex: '#1c3832',
    trimHex: '#6ee7b7',
    triggerRadius: 1.85,
    promptRadius: 4.8,
  },
  {
    id: 'direwolf20',
    title: 'FTB DIREWOLF20',
    subtitle: 'AE2 Autocrafting · Flux Networks · Turtles · Gadgets',
    mapType: 'standard',
    modpackId: 'direwolf20',
    defaultWorldName: 'FTB Direwolf20 Automation',
    x: 16.0,
    y: 1.0,
    z: 4.5,
    rotationY: -1.83,
    accentHex: '#22d3ee',
    frameHex: '#1c3140',
    trimHex: '#38bdf8',
    triggerRadius: 1.85,
    promptRadius: 4.8,
  },
  {
    id: 'revelations',
    title: 'FTB REVELATIONS',
    subtitle: 'IC2 · Mekanism 5x Ores · Create Kinetics · Reactors',
    mapType: 'standard',
    modpackId: 'revelations',
    defaultWorldName: 'FTB Revelations Industry',
    x: -10.0,
    y: 1.0,
    z: 12.5,
    rotationY: 2.44,
    accentHex: '#fb923c',
    frameHex: '#3a2318',
    trimHex: '#fdba74',
    triggerRadius: 1.85,
    promptRadius: 4.8,
  },
  {
    id: 'unleashed',
    title: 'FTB UNLEASHED',
    subtitle: 'Botania Mana · Tinkers Forge · Forestry Bees · ProjectE',
    mapType: 'standard',
    modpackId: 'unleashed',
    defaultWorldName: 'FTB Unleashed Magic & Tech',
    x: 11.0,
    y: 1.0,
    z: 12.5,
    rotationY: -2.44,
    accentHex: '#c084fc',
    frameHex: '#2d1c3d',
    trimHex: '#e879f9',
    triggerRadius: 1.85,
    promptRadius: 4.8,
  },
];

export function matchesLobbyPortalWorld(
  world: WorldData,
  spec: LobbyPortalSpec
): boolean {
  const wMap = world.mapType || 'standard';
  if (spec.mapType === 'skyblock') return wMap === 'skyblock';
  if (spec.mapType === 'oneblock') return wMap === 'oneblock';
  if (wMap !== 'standard') return false;
  const wPack: FtbModpackId = world.modpackId || 'ftb_ultimate';
  return wPack === spec.modpackId;
}

function createPortalSignSprite(
  title: string,
  subtitle: string,
  accentHex: string
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Classic beveled FTB stone sign backdrop
    ctx.fillStyle = 'rgba(13, 18, 28, 0.92)';
    ctx.fillRect(10, 12, 492, 120);

    // Inner bevel & colored accent border
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 5;
    ctx.strokeRect(12, 14, 488, 116);

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 20, 476, 104);

    // Title
    const titleFontPx = title.length > 16 ? 32 : title.length > 13 ? 36 : 42;
    ctx.font = `900 ${titleFontPx}px "JetBrains Mono", "Inter", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accentHex;
    ctx.fillText(title, 256, 56, 460);

    // Subtitle
    ctx.font = '600 20px "Inter", sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(subtitle, 256, 102);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(4.8, 1.35, 1);
  return sprite;
}

function createPortalVeilMaterial(accentHex: string): THREE.ShaderMaterial {
  const col = new THREE.Color(accentHex);
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: col },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uColor;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float dist = length(p);
        float angle = atan(p.y, p.x);
        float swirl = sin(dist * 9.0 - uTime * 3.2 + angle * 3.0) * 0.5 + 0.5;
        float ripples = sin(vUv.y * 18.0 - uTime * 2.4 + sin(vUv.x * 8.0 + uTime)) * 0.5 + 0.5;
        float edgeGlow = smoothstep(0.96, 0.52, max(abs(p.x), abs(p.y)));
        float core = 0.55 + 0.45 * mix(swirl, ripples, 0.45);
        vec3 col = mix(uColor * 0.55, vec3(1.0), core * 0.42);
        col += uColor * (1.0 - edgeGlow) * 0.9;
        float alpha = clamp(0.62 + core * 0.28, 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

export interface LobbySanctuaryController {
  group: THREE.Group;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

/**
 * Builds composite 3D architectural portal gates for the FTB Ultimate Lobby Sanctuary:
 * - Stepped plinth base, chamfered stone pillars, lintel keystone, glowing rune trims,
 *   animated GLSL portal curtain, orbiting crystal finial, and crisp overhead signpost.
 * - Plus a Worlds & Co-op Terminal pedestal to the east of spawn.
 */
export function buildLobbySanctuaryProps(): LobbySanctuaryController {
  const group = new THREE.Group();
  const veilMaterials: THREE.ShaderMaterial[] = [];
  const finials: Array<{ mesh: THREE.Object3D; baseY: number; phase: number }> = [];
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // Shared composite architectural geometries
  const plinthGeo = trackGeo(new THREE.BoxGeometry(4.6, 0.42, 1.55));
  const pillarGeo = trackGeo(new THREE.BoxGeometry(0.72, 4.4, 0.92));
  const capGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.36, 1.12));
  const lintelGeo = trackGeo(new THREE.BoxGeometry(4.8, 0.72, 1.04));
  const keystoneGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.96, 1.2));
  const trimVertGeo = trackGeo(new THREE.BoxGeometry(0.14, 3.9, 1.02));
  const trimHorizGeo = trackGeo(new THREE.BoxGeometry(3.2, 0.16, 1.08));
  const veilGeo = trackGeo(new THREE.PlaneGeometry(2.85, 3.85));
  const crystalGeo = trackGeo(new THREE.OctahedronGeometry(0.42, 0));

  for (let i = 0; i < LOBBY_PORTALS.length; i++) {
    const spec = LOBBY_PORTALS[i];
    const isCenter = spec.id === 'ftb_ultimate';
    const scale = isCenter ? 1.12 : 1.0;

    const gate = new THREE.Group();
    gate.position.set(spec.x, spec.y, spec.z);
    gate.rotation.y = spec.rotationY;
    gate.scale.setScalar(scale);

    const frameMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: spec.frameHex,
        roughness: 0.52,
        metalness: 0.45,
      })
    );
    const trimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: spec.trimHex,
        emissive: spec.accentHex,
        emissiveIntensity: 1.15,
        roughness: 0.25,
        metalness: 0.65,
      })
    );

    // Stepped Plinth
    const plinth = new THREE.Mesh(plinthGeo, frameMat);
    plinth.position.set(0, 0.21, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    gate.add(plinth);

    // Left & Right Pillars with Base/Top Caps
    for (const side of [-1, 1]) {
      const px = side * 1.72;
      const pillar = new THREE.Mesh(pillarGeo, frameMat);
      pillar.position.set(px, 2.4, 0);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      gate.add(pillar);

      const baseCap = new THREE.Mesh(capGeo, frameMat);
      baseCap.position.set(px, 0.55, 0);
      gate.add(baseCap);

      const topCap = new THREE.Mesh(capGeo, frameMat);
      topCap.position.set(px, 4.42, 0);
      gate.add(topCap);

      // Glowing Rune Trim Strip on Inner Pillar Edge
      const trimV = new THREE.Mesh(trimVertGeo, trimMat);
      trimV.position.set(side * 1.38, 2.38, 0);
      gate.add(trimV);
    }

    // Lintel & Center Keystone
    const lintel = new THREE.Mesh(lintelGeo, frameMat);
    lintel.position.set(0, 4.78, 0);
    lintel.castShadow = true;
    gate.add(lintel);

    const keystone = new THREE.Mesh(keystoneGeo, frameMat);
    keystone.position.set(0, 4.92, 0);
    gate.add(keystone);

    const trimH = new THREE.Mesh(trimHorizGeo, trimMat);
    trimH.position.set(0, 4.38, 0);
    gate.add(trimH);

    // Swirling Portal Veil Shader
    const veilMat = createPortalVeilMaterial(spec.accentHex);
    veilMaterials.push(veilMat);
    disposableMats.push(veilMat);
    const veil = new THREE.Mesh(veilGeo, veilMat);
    veil.position.set(0, 2.35, 0);
    gate.add(veil);

    // Floating Rotating Crystal Finial atop Keystone
    const crystal = new THREE.Mesh(crystalGeo, trimMat);
    crystal.position.set(0, 5.85, 0);
    gate.add(crystal);
    finials.push({ mesh: crystal, baseY: 5.85, phase: i * 1.9 });

    // Overhead Crisp Signpost
    const sign = createPortalSignSprite(spec.title, spec.subtitle, spec.accentHex);
    sign.position.set(0, 6.85, 0);
    gate.add(sign);
    disposableMats.push(sign.material as THREE.Material);

    group.add(gate);
  }

  // --- Worlds & Co-op Terminal Pedestal (East of Spawn) ---
  const termGroup = new THREE.Group();
  termGroup.position.set(LOBBY_TERMINAL_POS.x, LOBBY_TERMINAL_POS.y, LOBBY_TERMINAL_POS.z);
  termGroup.rotation.y = -Math.PI * 0.25;

  const termBaseMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.72 })
  );
  const termScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0ea5e9',
      emissiveIntensity: 0.95,
      roughness: 0.2,
      metalness: 0.4,
    })
  );

  const pedBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 1.15, 1.1)), termBaseMat);
  pedBase.position.set(0, 0.58, 0);
  pedBase.castShadow = true;
  termGroup.add(pedBase);

  const pedScreen = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.02, 0.68, 0.14)), termScreenMat);
  pedScreen.position.set(0, 1.52, -0.05);
  pedScreen.rotation.x = -0.18;
  termGroup.add(pedScreen);

  const termSign = createPortalSignSprite('WORLDS & CO-OP', 'Saves · Modpacks · Invite Codes', '#38bdf8');
  termSign.scale.set(3.4, 0.96, 1);
  termSign.position.set(0, 2.75, 0);
  termGroup.add(termSign);
  disposableMats.push(termSign.material as THREE.Material);

  group.add(termGroup);

  return {
    group,
    update: (elapsed: number, dt: number) => {
      for (const vm of veilMaterials) {
        vm.uniforms.uTime.value = elapsed;
      }
      for (const f of finials) {
        f.mesh.rotation.y += dt * 1.35;
        f.mesh.position.y = f.baseY + Math.sin(elapsed * 2.2 + f.phase) * 0.16;
      }
    },
    dispose: () => {
      for (const g of disposableGeos) g.dispose();
      for (const m of disposableMats) {
        const sm = m as THREE.SpriteMaterial;
        if (sm.map) sm.map.dispose();
        m.dispose();
      }
    },
  };
}

export function getNearestLobbyPortal(
  px: number,
  py: number,
  pz: number
): { spec: LobbyPortalSpec; dist: number; insideTrigger: boolean } | null {
  if (py < -2 || py > 9) return null;
  let best: { spec: LobbyPortalSpec; dist: number; insideTrigger: boolean } | null = null;
  for (const spec of LOBBY_PORTALS) {
    const dist = Math.hypot(px - spec.x, pz - spec.z);
    if (dist <= spec.promptRadius && (!best || dist < best.dist)) {
      best = {
        spec,
        dist,
        insideTrigger: dist <= spec.triggerRadius,
      };
    }
  }
  return best;
}

export function isNearLobbyTerminal(px: number, pz: number): boolean {
  return Math.hypot(px - LOBBY_TERMINAL_POS.x, pz - LOBBY_TERMINAL_POS.z) <= 3.2;
}
