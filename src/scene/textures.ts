import * as THREE from 'three';

export interface ProceduralTextureSet {
  membraneBump: THREE.CanvasTexture;
  membraneRoughness: THREE.CanvasTexture;
  myelinColor: THREE.CanvasTexture;
  myelinBump: THREE.CanvasTexture;
  nucleusColor: THREE.CanvasTexture;
  haloSprite: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const rng = seededRand(4217);

  // 1. Organic lipid bilayer membrane bump map (linear)
  const [bumpCanvas, bCtx] = createCanvas(256);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const r = 4 + rng() * 18;
    const val = Math.floor(105 + (rng() - 0.5) * 90);
    const g = bCtx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${val},${val},${val},0.38)`);
    g.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = g;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }
  const membraneBump = new THREE.CanvasTexture(bumpCanvas);
  membraneBump.wrapS = membraneBump.wrapT = THREE.RepeatWrapping;
  membraneBump.repeat.set(2, 2);
  membraneBump.anisotropy = maxAnisotropy;

  // 2. Membrane micro-roughness variation map (linear)
  const [roughCanvas, rCtx] = createCanvas(256);
  rCtx.fillStyle = '#606060';
  rCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 280; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const r = 6 + rng() * 22;
    const v = Math.floor(70 + rng() * 90);
    const g = rCtx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${v},${v},${v},0.4)`);
    g.addColorStop(1, 'rgba(96,96,96,0)');
    rCtx.fillStyle = g;
    rCtx.beginPath();
    rCtx.arc(x, y, r, 0, Math.PI * 2);
    rCtx.fill();
  }
  const membraneRoughness = new THREE.CanvasTexture(roughCanvas);
  membraneRoughness.wrapS = membraneRoughness.wrapT = THREE.RepeatWrapping;
  membraneRoughness.anisotropy = maxAnisotropy;

  // 3. Myelin lamellar sheath albedo (SRGB)
  const [myelinC, mCtx] = createCanvas(256);
  const grad = mCtx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#c2d3e8');
  grad.addColorStop(0.2, '#dde7f4');
  grad.addColorStop(0.5, '#c8d7ea');
  grad.addColorStop(0.8, '#e1eaf5');
  grad.addColorStop(1, '#bccde3');
  mCtx.fillStyle = grad;
  mCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 6) {
    const alpha = 0.04 + rng() * 0.09;
    mCtx.fillStyle = rng() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(80,115,155,${alpha})`;
    mCtx.fillRect(0, y, 256, 2 + rng() * 2);
  }
  const myelinColor = new THREE.CanvasTexture(myelinC);
  myelinColor.colorSpace = THREE.SRGBColorSpace;
  myelinColor.wrapS = myelinColor.wrapT = THREE.RepeatWrapping;
  myelinColor.anisotropy = maxAnisotropy;

  // 4. Myelin subtle striation bump map (linear)
  const [myelinBC, mbCtx] = createCanvas(256);
  mbCtx.fillStyle = '#808080';
  mbCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    mbCtx.fillStyle = y % 16 === 0 ? '#989898' : '#6c6c6c';
    mbCtx.fillRect(0, y, 256, 3);
  }
  const myelinBump = new THREE.CanvasTexture(myelinBC);
  myelinBump.wrapS = myelinBump.wrapT = THREE.RepeatWrapping;
  myelinBump.anisotropy = maxAnisotropy;

  // 5. Nucleus chromatin texture (SRGB)
  const [nucC, nCtx] = createCanvas(256);
  nCtx.fillStyle = '#332b5e';
  nCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const r = 6 + rng() * 24;
    const g = nCtx.createRadialGradient(x, y, 0, x, y, r);
    const warm = rng() > 0.65;
    g.addColorStop(0, warm ? 'rgba(245, 178, 86, 0.34)' : 'rgba(110, 155, 225, 0.35)');
    g.addColorStop(1, 'rgba(51, 43, 94, 0)');
    nCtx.fillStyle = g;
    nCtx.beginPath();
    nCtx.arc(x, y, r, 0, Math.PI * 2);
    nCtx.fill();
  }
  const nucleusColor = new THREE.CanvasTexture(nucC);
  nucleusColor.colorSpace = THREE.SRGBColorSpace;
  nucleusColor.anisotropy = maxAnisotropy;

  // 6. Soft bioluminescent halo sprite (SRGB)
  const [haloC, hCtx] = createCanvas(128);
  const hg = hCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
  hg.addColorStop(0, 'rgba(255,255,255,1.0)');
  hg.addColorStop(0.22, 'rgba(255,244,214,0.72)');
  hg.addColorStop(0.55, 'rgba(245,170,60,0.20)');
  hg.addColorStop(1, 'rgba(245,158,11,0)');
  hCtx.fillStyle = hg;
  hCtx.fillRect(0, 0, 128, 128);
  const haloSprite = new THREE.CanvasTexture(haloC);
  haloSprite.colorSpace = THREE.SRGBColorSpace;

  return {
    membraneBump,
    membraneRoughness,
    myelinColor,
    myelinBump,
    nucleusColor,
    haloSprite,
    dispose: () => {
      membraneBump.dispose();
      membraneRoughness.dispose();
      myelinColor.dispose();
      myelinBump.dispose();
      nucleusColor.dispose();
      haloSprite.dispose();
    },
  };
}
