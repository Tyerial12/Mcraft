import * as THREE from 'three';
import type { TerrainBlockKind } from '../../types/game';

function seededRand(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 10000) / 10000;
  };
}

function makePixelTexture(
  draw: (ctx: CanvasRenderingContext2D, rand: () => number) => void,
  seed: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, seededRand(seed));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.anisotropy = Math.min(2, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function fillNoise(
  ctx: CanvasRenderingContext2D,
  rand: () => number,
  baseHex: string,
  variance: number
) {
  const base = new THREE.Color(baseHex);
  const br = Math.round(base.r * 255);
  const bg = Math.round(base.g * 255);
  const bb = Math.round(base.b * 255);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const delta = Math.round((rand() - 0.5) * 2 * variance);
      const r = Math.max(0, Math.min(255, br + delta));
      const g = Math.max(0, Math.min(255, bg + delta));
      const b = Math.max(0, Math.min(255, bb + delta));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawOreSpecks(
  ctx: CanvasRenderingContext2D,
  rand: () => number,
  oreHex: string,
  highlightHex: string,
  shadowHex = '#4b5058'
) {
  // Authentic 16x16 Minecraft stone strata background
  fillNoise(ctx, rand, '#7d7d7d', 12);
  for (let y = 0; y < 16; y += 2) {
    const sx = Math.floor(rand() * 12);
    ctx.fillStyle = rand() > 0.5 ? '#6e6e6e' : '#8a8a8a';
    ctx.fillRect(sx, y, 3, 1);
  }
  const clusters = [
    [2, 3],
    [10, 2],
    [5, 7],
    [11, 8],
    [3, 12],
    [9, 12],
  ];
  for (const [cx, cy] of clusters) {
    ctx.fillStyle = shadowHex;
    ctx.fillRect(cx, cy + 2, 2, 1);
    ctx.fillStyle = oreHex;
    ctx.fillRect(cx, cy, 2, 2);
    ctx.fillRect(cx + 2, cy + 1, 1, 1);
    ctx.fillStyle = highlightHex;
    ctx.fillRect(cx, cy, 1, 1);
  }
}

export interface VoxelMaterialLibrary {
  getMaterial: (kind: TerrainBlockKind) => THREE.Material | THREE.Material[];
  updateFluids: (elapsedSec: number, sunDir?: THREE.Vector3) => void;
  dispose: () => void;
}

export function createVoxelMaterialLibrary(maxAnisotropy: number): VoxelMaterialLibrary {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = (t: THREE.CanvasTexture) => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const grassTop = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#59a535', 16);
      for (let i = 0; i < 20; i++) {
        ctx.fillStyle = rand() > 0.5 ? '#4b8f2b' : '#6cb944';
        ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 1, 1);
      }
    }, 101, maxAnisotropy)
  );
  const dirtTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#866043', 16);
      for (let i = 0; i < 22; i++) {
        ctx.fillStyle = rand() > 0.5 ? '#63452c' : '#9c7352';
        ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 1, 1);
      }
    }, 102, maxAnisotropy)
  );
  const grassSide = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#866043', 16);
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = rand() > 0.5 ? '#63452c' : '#9c7352';
        ctx.fillRect(Math.floor(rand() * 16), 4 + Math.floor(rand() * 12), 1, 1);
      }
      for (let x = 0; x < 16; x++) {
        const overhang = 2 + Math.floor(rand() * 4);
        for (let y = 0; y < overhang; y++) {
          ctx.fillStyle = y === 0 ? '#65b33f' : y === overhang - 1 ? '#458327' : '#569c32';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }, 103, maxAnisotropy)
  );
  const stoneTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#7d7d7d', 11);
      for (let y = 0; y < 16; y += 2) {
        const sx = Math.floor(rand() * 13);
        ctx.fillStyle = rand() > 0.45 ? '#6d6d6d' : '#8d8d8d';
        ctx.fillRect(sx, y, 3, 1);
      }
    }, 104, maxAnisotropy)
  );
  const cobbleTex = trackTex(
    makePixelTexture((ctx, rand) => {
      // Classic 16x16 Minecraft Cobblestone irregular stone cells with dark mortar & top highlights
      fillNoise(ctx, rand, '#767676', 14);
      const stones = [
        [0, 0, 5, 4],
        [5, 0, 6, 5],
        [11, 0, 5, 4],
        [0, 4, 4, 5],
        [4, 5, 6, 5],
        [10, 4, 6, 5],
        [0, 9, 6, 4],
        [6, 10, 5, 4],
        [11, 9, 5, 4],
        [0, 13, 5, 3],
        [5, 14, 6, 2],
        [11, 13, 5, 3],
      ];
      for (const [sx, sy, sw, sh] of stones) {
        ctx.fillStyle = '#4a4a4a';
        ctx.fillRect(sx, sy + sh - 1, sw, 1);
        ctx.fillRect(sx + sw - 1, sy, 1, sh);
        ctx.fillStyle = '#969696';
        ctx.fillRect(sx, sy, sw - 1, 1);
        ctx.fillStyle = '#828282';
        ctx.fillRect(sx + 1, sy + 1, Math.max(1, sw - 2), Math.max(1, sh - 2));
      }
    }, 105, maxAnisotropy)
  );
  const woodLogSide = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#6b5130', 10);
      for (let x = 0; x < 16; x += 2) {
        ctx.fillStyle = x % 4 === 0 ? '#4e3920' : '#7c5f3a';
        ctx.fillRect(x, 0, 1, 16);
      }
    }, 106, maxAnisotropy)
  );
  const woodLogTop = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#b8945f', 8);
      ctx.strokeStyle = '#6b5130';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 14, 14);
      ctx.strokeStyle = '#967444';
      ctx.lineWidth = 1;
      ctx.strokeRect(4, 4, 8, 8);
    }, 107, maxAnisotropy)
  );
  const planksTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#b8945f', 10);
      ctx.fillStyle = '#7e623b';
      for (let y = 3; y < 16; y += 4) ctx.fillRect(0, y, 16, 1);
      ctx.fillRect(7, 0, 1, 4);
      ctx.fillRect(13, 4, 1, 4);
      ctx.fillRect(4, 8, 1, 4);
      ctx.fillRect(10, 12, 1, 4);
    }, 108, maxAnisotropy)
  );
  const leavesTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#3b7d28', 22);
      for (let i = 0; i < 32; i++) {
        ctx.fillStyle = rand() > 0.45 ? '#245217' : '#539e3b';
        ctx.fillRect(Math.floor(rand() * 15), Math.floor(rand() * 15), 2, 1);
      }
    }, 109, maxAnisotropy)
  );
  const sandTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#dbd3a0', 10);
      for (let y = 1; y < 16; y += 3) {
        ctx.fillStyle = '#c9be86';
        ctx.fillRect((y * 3) % 11, y, 4, 1);
      }
    }, 110, maxAnisotropy)
  );
  const brickTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#964b3b', 12);
      ctx.fillStyle = '#bcaea0';
      for (let y = 3; y < 16; y += 4) ctx.fillRect(0, y, 16, 1);
      for (let row = 0; row < 4; row++) {
        const off = (row % 2) * 4;
        ctx.fillRect((off + 0) % 16, row * 4, 1, 4);
        ctx.fillRect((off + 8) % 16, row * 4, 1, 4);
      }
    }, 111, maxAnisotropy)
  );
  const glassTex = trackTex(
    makePixelTexture((ctx) => {
      ctx.fillStyle = 'rgba(200, 238, 255, 0.16)';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#d8f3ff';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(15, 0, 1, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, 2, 1, 1);
      ctx.fillRect(3, 3, 1, 1);
      ctx.fillRect(4, 4, 1, 1);
      ctx.fillRect(11, 11, 1, 1);
      ctx.fillRect(12, 12, 1, 1);
    }, 112, maxAnisotropy)
  );
  const ironBlockTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#dcdcdc', 6);
      ctx.strokeStyle = '#a8a8a8';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 14, 14);
      ctx.fillStyle = '#c4c4c4';
      for (let y = 4; y < 14; y += 3) ctx.fillRect(3, y, 10, 1);
    }, 113, maxAnisotropy)
  );
  const woodDoorTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#8e5f36', 10);
      ctx.strokeStyle = '#57361a';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 14, 14);
      ctx.fillStyle = '#6c4524';
      ctx.fillRect(4, 3, 8, 4);
      ctx.fillRect(4, 9, 8, 4);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(12, 8, 2, 2);
    }, 114, maxAnisotropy)
  );
  const ironDoorTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#9aa7b8', 8);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 14, 14);
      ctx.fillStyle = '#334155';
      ctx.fillRect(4, 3, 8, 4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(12, 8, 2, 2);
    }, 115, maxAnisotropy)
  );
  const coalOreTex = trackTex(
    makePixelTexture((ctx, rand) => drawOreSpecks(ctx, rand, '#1d2128', '#3c424d', '#111317'), 116, maxAnisotropy)
  );
  const copperOreTex = trackTex(
    makePixelTexture((ctx, rand) => drawOreSpecks(ctx, rand, '#c26532', '#f0945d', '#3d7a64'), 117, maxAnisotropy)
  );
  const ironOreTex = trackTex(
    makePixelTexture((ctx, rand) => drawOreSpecks(ctx, rand, '#d8af93', '#f2decb', '#8c6954'), 118, maxAnisotropy)
  );
  const goldOreTex = trackTex(
    makePixelTexture((ctx, rand) => drawOreSpecks(ctx, rand, '#fcee4b', '#ffffb5', '#b8860b'), 119, maxAnisotropy)
  );
  const crystalOreTex = trackTex(
    makePixelTexture((ctx, rand) => drawOreSpecks(ctx, rand, '#38bdf8', '#bae6fd', '#0369a1'), 120, maxAnisotropy)
  );
  const diamondOreTex = trackTex(
    makePixelTexture((ctx, rand) => drawOreSpecks(ctx, rand, '#4eedd0', '#ccfff5', '#158f7b'), 121, maxAnisotropy)
  );
  const bedrockTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#363636', 26);
      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = rand() > 0.5 ? '#141414' : '#646464';
        ctx.fillRect(Math.floor(rand() * 14), Math.floor(rand() * 14), 2, 2);
      }
    }, 122, maxAnisotropy)
  );
  const spawnerTex = trackTex(
    makePixelTexture((ctx) => {
      ctx.fillStyle = '#0c1118';
      ctx.fillRect(0, 0, 16, 16);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 14, 14);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(7, 1, 2, 14);
      ctx.fillRect(1, 7, 14, 2);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(3, 3, 3, 3);
      ctx.fillRect(10, 3, 3, 3);
      ctx.fillRect(3, 10, 3, 3);
      ctx.fillRect(10, 10, 3, 3);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(4, 4, 1, 1);
      ctx.fillRect(11, 11, 1, 1);
    }, 123, maxAnisotropy)
  );
  const chestTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#a86b32', 12);
      ctx.strokeStyle = '#3b2310';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 14, 14);
      ctx.fillStyle = '#241408';
      ctx.fillRect(1, 6, 14, 2);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(7, 5, 2, 4);
    }, 124, maxAnisotropy)
  );
  const leverTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#5c6470', 14);
      ctx.strokeStyle = '#2d333b';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 14, 14);
      ctx.fillStyle = '#1e242b';
      ctx.fillRect(5, 4, 6, 8);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(7, 5, 2, 6);
    }, 125, maxAnisotropy)
  );
  const farmlandTopTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#52331a', 12);
      for (let y = 1; y < 16; y += 3) {
        ctx.fillStyle = '#361f0e';
        ctx.fillRect(0, y, 16, 1);
      }
    }, 126, maxAnisotropy)
  );
  const wheatCropTex = trackTex(
    makePixelTexture((ctx) => {
      ctx.clearRect(0, 0, 16, 16);
      const stalks = [2, 5, 8, 11, 13];
      for (const sx of stalks) {
        ctx.fillStyle = '#65a30d';
        ctx.fillRect(sx, 7, 1, 9);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(sx, 2, 2, 6);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(sx, 2, 1, 2);
      }
    }, 127, maxAnisotropy)
  );
  const carrotCropTex = trackTex(
    makePixelTexture((ctx) => {
      ctx.clearRect(0, 0, 16, 16);
      for (const cx of [3, 8, 12]) {
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(cx - 1, 5, 3, 6);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(cx, 3, 1, 4);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(cx, 11, 2, 4);
      }
    }, 129, maxAnisotropy)
  );
  const potatoCropTex = trackTex(
    makePixelTexture((ctx) => {
      ctx.clearRect(0, 0, 16, 16);
      for (const px of [3, 8, 12]) {
        ctx.fillStyle = '#15803d';
        ctx.fillRect(px - 1, 6, 3, 6);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(px, 4, 2, 3);
        ctx.fillStyle = '#d6a45b';
        ctx.fillRect(px, 12, 2, 3);
      }
    }, 130, maxAnisotropy)
  );
  const saplingTex = trackTex(
    makePixelTexture((ctx) => {
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(7, 9, 2, 7);
      ctx.fillStyle = '#2f6f26';
      ctx.fillRect(4, 3, 8, 7);
      ctx.fillStyle = '#4ea53b';
      ctx.fillRect(5, 2, 6, 5);
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(6, 3, 3, 2);
    }, 131, maxAnisotropy)
  );
  const gravelTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#858890', 24);
      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = rand() > 0.5 ? '#5b5f68' : '#b2b5bc';
        ctx.fillRect(Math.floor(rand() * 14), Math.floor(rand() * 14), 2, 2);
      }
    }, 132, maxAnisotropy)
  );
  const dustTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#dfd8c6', 12);
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = '#c4baa3';
        ctx.fillRect(Math.floor(rand() * 15), Math.floor(rand() * 15), 2, 1);
      }
    }, 133, maxAnisotropy)
  );
  const obsidianTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#161026', 10);
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = rand() > 0.45 ? '#3b1f63' : '#090612';
        ctx.fillRect(Math.floor(rand() * 14), Math.floor(rand() * 14), 2, 2);
      }
    }, 134, maxAnisotropy)
  );
  const craftTopTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#c28c54', 10);
      ctx.strokeStyle = '#5c3818';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 14, 14);
      ctx.fillStyle = '#472a11';
      ctx.fillRect(5, 2, 1, 12);
      ctx.fillRect(10, 2, 1, 12);
      ctx.fillRect(2, 5, 12, 1);
      ctx.fillRect(2, 10, 12, 1);
    }, 135, maxAnisotropy)
  );
  const craftSideTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#a8743e', 10);
      ctx.strokeStyle = '#5c3818';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 14, 14);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(4, 4, 3, 7);
      ctx.fillStyle = '#475569';
      ctx.fillRect(10, 4, 3, 3);
      ctx.fillStyle = '#6b421f';
      ctx.fillRect(11, 7, 1, 5);
    }, 136, maxAnisotropy)
  );
  const anvilTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#3b424f', 12);
      ctx.strokeStyle = '#1e242e';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 14, 14);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(3, 3, 10, 2);
    }, 137, maxAnisotropy)
  );
  const enchantTopTex = trackTex(
    makePixelTexture((ctx) => {
      ctx.fillStyle = '#181028';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(1, 1, 2, 2);
      ctx.fillRect(13, 1, 2, 2);
      ctx.fillRect(1, 13, 2, 2);
      ctx.fillRect(13, 13, 2, 2);
    }, 138, maxAnisotropy)
  );
  const bedTopTex = trackTex(
    makePixelTexture((ctx) => {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(0, 12, 16, 4);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(2, 1, 12, 5);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(2, 5, 12, 1);
    }, 139, maxAnisotropy)
  );
  const redstoneDustTex = trackTex(
    makePixelTexture((ctx) => {
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(6, 1, 4, 14);
      ctx.fillRect(1, 6, 14, 4);
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(7, 7, 2, 2);
    }, 140, maxAnisotropy)
  );
  const redstoneLampTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#b4782b', 14);
      ctx.strokeStyle = '#4a2c0d';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 14, 14);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#4a2c0d';
      ctx.fillRect(7, 2, 2, 12);
      ctx.fillRect(2, 7, 12, 2);
    }, 141, maxAnisotropy)
  );
  const cursedEarthTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#1d1226', 14);
      for (let i = 0; i < 20; i++) {
        ctx.fillStyle = rand() > 0.4 ? '#6b21a8' : '#3b0764';
        ctx.fillRect(Math.floor(rand() * 14), Math.floor(rand() * 14), 2, 1);
      }
    }, 142, maxAnisotropy)
  );

  // Classic 16x16 Minecraft Water Texture (NearestFilter + RepeatWrapping for zero-lag UV scroll)
  const waterTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#2464d8', 10);
      const ripples = [
        [1, 2, 5],
        [9, 4, 4],
        [3, 7, 6],
        [11, 10, 4],
        [2, 13, 5],
        [8, 15, 5],
      ];
      for (const [rx, ry, rw] of ripples) {
        ctx.fillStyle = '#4a89f3';
        ctx.fillRect(rx, ry, rw, 1);
        ctx.fillStyle = '#1b4ca8';
        ctx.fillRect(rx, (ry + 1) % 16, rw, 1);
      }
    }, 143, maxAnisotropy)
  );
  waterTex.wrapS = THREE.RepeatWrapping;
  waterTex.wrapT = THREE.RepeatWrapping;

  // Classic 16x16 Minecraft Lava Texture (NearestFilter + RepeatWrapping for zero-lag UV scroll)
  const lavaTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#d9480f', 16);
      const hotspots = [
        [2, 2, 4, 3, '#ff922b', '#ffd43b'],
        [9, 1, 5, 4, '#f76707', '#fcc419'],
        [1, 8, 5, 4, '#f76707', '#ffd43b'],
        [8, 7, 6, 4, '#ff922b', '#fff3bf'],
        [3, 13, 6, 2, '#f76707', '#ffd43b'],
        [11, 12, 4, 3, '#c92a2a', '#ff922b'],
      ] as const;
      for (const [lx, ly, lw, lh, midHex, coreHex] of hotspots) {
        ctx.fillStyle = midHex;
        ctx.fillRect(lx, ly, lw, lh);
        ctx.fillStyle = coreHex;
        ctx.fillRect(lx + 1, ly + 1, Math.max(1, lw - 2), Math.max(1, lh - 2));
      }
    }, 144, maxAnisotropy)
  );
  lavaTex.wrapS = THREE.RepeatWrapping;
  lavaTex.wrapT = THREE.RepeatWrapping;

  const fireTex = trackTex(
    makePixelTexture((ctx, rand) => {
      ctx.clearRect(0, 0, 16, 16);
      for (let x = 0; x < 16; x++) {
        const peak = 3 + Math.floor(rand() * 7);
        for (let y = 15; y >= peak; y--) {
          const ratio = (15 - y) / Math.max(1, 15 - peak);
          if (ratio < 0.32) {
            ctx.fillStyle = '#fef08a';
          } else if (ratio < 0.65) {
            ctx.fillStyle = '#f97316';
          } else {
            ctx.fillStyle = '#dc2626';
          }
          ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.fillStyle = '#fde047';
      ctx.fillRect(3, 2, 1, 1);
      ctx.fillRect(11, 1, 1, 1);
      ctx.fillRect(7, 3, 1, 1);
    }, 128, maxAnisotropy)
  );

  const std = (map: THREE.Texture, roughness = 0.88, metalness = 0.05) =>
    trackMat(new THREE.MeshStandardMaterial({ map, roughness, metalness }));

  const grassTopMat = std(grassTop, 0.92, 0.02);
  const grassSideMat = std(grassSide, 0.92, 0.02);
  const dirtMat = std(dirtTex, 0.95, 0.02);
  const woodSideMat = std(woodLogSide, 0.9, 0.02);
  const woodTopMat = std(woodLogTop, 0.88, 0.02);

  const farmlandTopMat = std(farmlandTopTex, 0.96, 0.02);
  const craftTopMat = std(craftTopTex, 0.82, 0.05);
  const craftSideMat = std(craftSideTex, 0.82, 0.05);
  const enchantTopMat = std(enchantTopTex, 0.45, 0.25);
  const obsidianMat = std(obsidianTex, 0.48, 0.32);
  const bedTopMat = std(bedTopTex, 0.9, 0.02);

  const deepslateTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#4a4d57', 12);
      for (let y = 0; y < 16; y += 2) {
        const sx = Math.floor(rand() * 11);
        ctx.fillStyle = rand() > 0.5 ? '#373a42' : '#5e626e';
        ctx.fillRect(sx, y, 5, 1);
      }
    }, 145, maxAnisotropy)
  );
  const netherrackTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#6d2f2f', 16);
      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = rand() > 0.5 ? '#4c1e1e' : '#8d4343';
        ctx.fillRect(Math.floor(rand() * 15), Math.floor(rand() * 15), 2, 1);
      }
    }, 146, maxAnisotropy)
  );
  const glowstoneTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#c28b37', 18);
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = rand() > 0.38 ? '#fef08a' : '#f59e0b';
        ctx.fillRect(Math.floor(rand() * 14), Math.floor(rand() * 14), 2, 2);
      }
      ctx.fillStyle = '#784814';
      ctx.fillRect(4, 3, 2, 1);
      ctx.fillRect(10, 8, 2, 1);
      ctx.fillRect(6, 13, 3, 1);
    }, 147, maxAnisotropy)
  );
  const endStoneTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#dbde9b', 14);
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = rand() > 0.5 ? '#b9bd78' : '#eef0bc';
        ctx.fillRect(Math.floor(rand() * 14), Math.floor(rand() * 14), 2, 2);
      }
    }, 148, maxAnisotropy)
  );
  const bookshelfSideTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#b8945f', 8);
      ctx.fillStyle = '#7e623b';
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillRect(0, 7, 16, 2);
      ctx.fillRect(0, 14, 16, 2);
      const spines = ['#b91c1c', '#1d4ed8', '#15803d', '#9333ea', '#ca8a04', '#0e7490'];
      for (let row = 0; row < 2; row++) {
        const sy = row === 0 ? 2 : 9;
        for (let x = 1; x < 15; x += 2) {
          ctx.fillStyle = spines[Math.floor(rand() * spines.length)];
          ctx.fillRect(x, sy, 2, 5);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(x, sy + 1, 1, 1);
        }
      }
    }, 149, maxAnisotropy)
  );
  const sandstoneTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#dfcf9b', 10);
      ctx.fillStyle = '#c9b378';
      ctx.fillRect(0, 4, 16, 1);
      ctx.fillRect(0, 11, 16, 1);
      ctx.fillStyle = '#efe5be';
      ctx.fillRect(0, 0, 16, 2);
    }, 150, maxAnisotropy)
  );
  const mossyCobbleTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#727574', 14);
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = rand() > 0.42 ? '#4d7c2e' : '#3a6121';
        ctx.fillRect(Math.floor(rand() * 14), Math.floor(rand() * 14), 2, 2);
      }
      ctx.fillStyle = '#4a4a4a';
      ctx.fillRect(0, 5, 16, 1);
      ctx.fillRect(0, 11, 16, 1);
    }, 151, maxAnisotropy)
  );
  const spruceLogSideTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#3f2918', 9);
      for (let x = 0; x < 16; x += 2) {
        ctx.fillStyle = x % 4 === 0 ? '#2b1b0e' : '#523722';
        ctx.fillRect(x, 0, 1, 16);
      }
    }, 152, maxAnisotropy)
  );
  const spruceLeavesTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#2d5738', 18);
      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = rand() > 0.45 ? '#1c3b25' : '#3f734d';
        ctx.fillRect(Math.floor(rand() * 15), Math.floor(rand() * 15), 2, 1);
      }
    }, 153, maxAnisotropy)
  );
  const birchLogSideTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#e5e2d9', 8);
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = rand() > 0.4 ? '#2e2b27' : '#635e56';
        ctx.fillRect(Math.floor(rand() * 12), Math.floor(rand() * 15), 3 + Math.floor(rand() * 3), 1);
      }
    }, 154, maxAnisotropy)
  );
  const cactusSideTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#3b7a2c', 12);
      for (let x = 2; x < 16; x += 4) {
        ctx.fillStyle = '#25521a';
        ctx.fillRect(x, 0, 1, 16);
      }
      ctx.fillStyle = '#182b12';
      for (let y = 2; y < 16; y += 4) {
        ctx.fillRect(1, y, 1, 1);
        ctx.fillRect(14, y + 1, 1, 1);
      }
    }, 155, maxAnisotropy)
  );
  const furnaceFrontTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#7b7b7b', 12);
      ctx.strokeStyle = '#474747';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, 15, 15);
      ctx.fillStyle = '#242424';
      ctx.fillRect(3, 3, 10, 4);
      ctx.fillRect(3, 10, 10, 4);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(4, 11, 8, 2);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(6, 11, 4, 1);
    }, 156, maxAnisotropy)
  );
  const endPortalFrameTopTex = trackTex(
    makePixelTexture((ctx, rand) => {
      fillNoise(ctx, rand, '#dbde9b', 10);
      ctx.fillStyle = '#2c6b63';
      ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = '#16423c';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(6, 6, 4, 4);
    }, 157, maxAnisotropy)
  );

  const planksMat = std(planksTex, 0.82, 0.04);
  const bookshelfSideMat = std(bookshelfSideTex, 0.85, 0.03);
  const spruceSideMat = std(spruceLogSideTex, 0.9, 0.02);
  const birchSideMat = std(birchLogSideTex, 0.88, 0.02);
  const stoneFaceMat = std(stoneTex, 0.88, 0.04);
  const furnaceFrontMat = std(furnaceFrontTex, 0.82, 0.08);
  const endStoneMat = std(endStoneTex, 0.9, 0.03);
  const endPortalTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: endPortalFrameTopTex,
      emissive: '#0f766e',
      emissiveIntensity: 0.35,
      roughness: 0.45,
      metalness: 0.2,
    })
  );

  const matMap: Record<Exclude<TerrainBlockKind, 'air'>, THREE.Material | THREE.Material[]> = {
    grass: [grassSideMat, grassSideMat, grassTopMat, dirtMat, grassSideMat, grassSideMat],
    dirt: dirtMat,
    farmland: [dirtMat, dirtMat, farmlandTopMat, dirtMat, dirtMat, dirtMat],
    wheat_crop: trackMat(
      new THREE.MeshStandardMaterial({
        map: wheatCropTex,
        transparent: true,
        alphaTest: 0.2,
        roughness: 0.88,
        side: THREE.DoubleSide,
      })
    ),
    carrot_crop: trackMat(
      new THREE.MeshStandardMaterial({
        map: carrotCropTex,
        transparent: true,
        alphaTest: 0.2,
        roughness: 0.88,
        side: THREE.DoubleSide,
      })
    ),
    potato_crop: trackMat(
      new THREE.MeshStandardMaterial({
        map: potatoCropTex,
        transparent: true,
        alphaTest: 0.2,
        roughness: 0.88,
        side: THREE.DoubleSide,
      })
    ),
    oak_sapling: trackMat(
      new THREE.MeshStandardMaterial({
        map: saplingTex,
        transparent: true,
        alphaTest: 0.2,
        roughness: 0.85,
        side: THREE.DoubleSide,
      })
    ),
    tall_grass: trackMat(
      new THREE.MeshStandardMaterial({
        map: wheatCropTex,
        color: '#4ade80',
        transparent: true,
        alphaTest: 0.2,
        roughness: 0.9,
        side: THREE.DoubleSide,
      })
    ),
    stone: stoneFaceMat,
    deepslate: std(deepslateTex, 0.9, 0.06),
    cobblestone: std(cobbleTex, 0.9, 0.04),
    mossy_cobble: std(mossyCobbleTex, 0.92, 0.03),
    gravel: std(gravelTex, 0.94, 0.02),
    dust: std(dustTex, 0.96, 0.01),
    obsidian: obsidianMat,
    netherrack: std(netherrackTex, 0.92, 0.04),
    glowstone: trackMat(
      new THREE.MeshStandardMaterial({
        map: glowstoneTex,
        emissive: '#f59e0b',
        emissiveMap: glowstoneTex,
        emissiveIntensity: 0.95,
        roughness: 0.35,
      })
    ),
    end_stone: endStoneMat,
    end_portal_frame: [endStoneMat, endStoneMat, endPortalTopMat, endStoneMat, endStoneMat, endStoneMat],
    wood_log: [woodSideMat, woodSideMat, woodTopMat, woodTopMat, woodSideMat, woodSideMat],
    spruce_log: [spruceSideMat, spruceSideMat, woodTopMat, woodTopMat, spruceSideMat, spruceSideMat],
    birch_log: [birchSideMat, birchSideMat, woodTopMat, woodTopMat, birchSideMat, birchSideMat],
    wood_planks: planksMat,
    bookshelf: [bookshelfSideMat, bookshelfSideMat, planksMat, planksMat, bookshelfSideMat, bookshelfSideMat],
    leaves: std(leavesTex, 0.9, 0.0),
    spruce_leaves: std(spruceLeavesTex, 0.9, 0.0),
    sand: std(sandTex, 0.94, 0.02),
    sandstone: std(sandstoneTex, 0.88, 0.03),
    cactus: std(cactusSideTex, 0.88, 0.02),
    brick: std(brickTex, 0.84, 0.05),
    glass: trackMat(
      new THREE.MeshStandardMaterial({
        map: glassTex,
        transparent: true,
        opacity: 0.48,
        roughness: 0.16,
        metalness: 0.12,
        depthWrite: false,
      })
    ),
    iron_block: std(ironBlockTex, 0.35, 0.72),
    torch: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#ea580c',
        emissiveIntensity: 0.9,
        roughness: 0.4,
      })
    ),
    wood_door: std(woodDoorTex, 0.78, 0.08),
    iron_door: std(ironDoorTex, 0.32, 0.78),
    chest: std(chestTex, 0.72, 0.14),
    lever: std(leverTex, 0.65, 0.35),
    redstone_dust: trackMat(
      new THREE.MeshStandardMaterial({
        map: redstoneDustTex,
        transparent: true,
        alphaTest: 0.2,
        emissive: '#dc2626',
        emissiveIntensity: 0.55,
        roughness: 0.5,
        side: THREE.DoubleSide,
      })
    ),
    redstone_lamp: trackMat(
      new THREE.MeshStandardMaterial({
        map: redstoneLampTex,
        emissive: '#f59e0b',
        emissiveIntensity: 0.22,
        roughness: 0.45,
        metalness: 0.15,
      })
    ),
    crafting_table: [craftSideMat, craftSideMat, craftTopMat, woodTopMat, craftSideMat, craftSideMat],
    furnace_block: [stoneFaceMat, stoneFaceMat, stoneFaceMat, stoneFaceMat, furnaceFrontMat, stoneFaceMat],
    anvil: std(anvilTex, 0.38, 0.78),
    enchanting_table: [obsidianMat, obsidianMat, enchantTopMat, obsidianMat, obsidianMat, obsidianMat],
    bed: [woodSideMat, woodSideMat, bedTopMat, woodTopMat, woodSideMat, woodSideMat],
    cursed_earth: trackMat(
      new THREE.MeshStandardMaterial({
        map: cursedEarthTex,
        emissive: '#581c87',
        emissiveIntensity: 0.28,
        roughness: 0.9,
      })
    ),
    coal_ore: std(coalOreTex, 0.86, 0.08),
    copper_ore: std(copperOreTex, 0.78, 0.22),
    iron_ore: std(ironOreTex, 0.76, 0.26),
    gold_ore: std(goldOreTex, 0.68, 0.42),
    crystal_ore: trackMat(
      new THREE.MeshStandardMaterial({
        map: crystalOreTex,
        emissive: '#0284c7',
        emissiveIntensity: 0.25,
        roughness: 0.55,
        metalness: 0.25,
      })
    ),
    diamond_ore: trackMat(
      new THREE.MeshStandardMaterial({
        map: diamondOreTex,
        emissive: '#06b6d4',
        emissiveIntensity: 0.28,
        roughness: 0.48,
        metalness: 0.35,
      })
    ),
    mob_spawner: trackMat(
      new THREE.MeshStandardMaterial({
        map: spawnerTex,
        emissive: '#9a3412',
        emissiveIntensity: 0.35,
        roughness: 0.42,
        metalness: 0.72,
      })
    ),
    // Zero-Lag Classic 16x16 Minecraft Water (MeshLambertMaterial with lightweight UV scroll, no per-fragment shaders)
    water: trackMat(
      new THREE.MeshLambertMaterial({
        map: waterTex,
        color: '#3b82f6',
        transparent: true,
        opacity: 0.74,
        depthWrite: false,
      })
    ),
    // Zero-Lag Classic 16x16 Minecraft Lava (Emissive MeshLambertMaterial with lightweight UV scroll, no double-pass shaders)
    lava: trackMat(
      new THREE.MeshLambertMaterial({
        map: lavaTex,
        emissive: '#ea580c',
        emissiveMap: lavaTex,
        emissiveIntensity: 0.92,
      })
    ),
    fire: trackMat(
      new THREE.MeshStandardMaterial({
        map: fireTex,
        transparent: true,
        alphaTest: 0.18,
        emissive: '#f97316',
        emissiveIntensity: 1.35,
        roughness: 0.28,
        metalness: 0.0,
        side: THREE.DoubleSide,
      })
    ),
    bedrock: std(bedrockTex, 0.96, 0.05),
  };

  return {
    getMaterial: (kind) => (kind === 'air' ? matMap.stone : matMap[kind]),
    updateFluids: (elapsedSec: number) => {
      // Stepped 16x16 pixel-art UV frame scroll like classic Minecraft animated fluid strips
      const waterStep = Math.floor(elapsedSec * 4) / 16;
      const lavaStep = Math.floor(elapsedSec * 2) / 16;
      waterTex.offset.set(waterStep, waterStep);
      lavaTex.offset.set(lavaStep, 0);
    },
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
