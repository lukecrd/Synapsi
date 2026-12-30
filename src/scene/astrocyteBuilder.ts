import * as THREE from 'three';
import { createTaperedTubeGeometry } from './neuronBuilder';

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface AstrocyteCluster {
  group: THREE.Group;
  astrocytes: THREE.Group[];
  dispose: () => void;
}

const ASTROCYTE_LAYOUT: { pos: [number, number, number]; scale: number; seed: number }[] = [
  { pos: [-10.8, -7.6, -8.5], scale: 1.15, seed: 1111 },
  { pos: [8.8, 9.2, -9.2], scale: 1.08, seed: 2222 },
  { pos: [-6.4, 2.2, -12.5], scale: 1.24, seed: 3333 },
  { pos: [11.2, -7.2, -6.8], scale: 1.02, seed: 4444 },
  { pos: [-1.4, -9.8, 7.6], scale: 0.96, seed: 5555 },
  { pos: [-14.2, 8.6, -9.8], scale: 1.04, seed: 6666 },
  { pos: [15.4, 7.8, -10.4], scale: 1.1, seed: 7777 },
  { pos: [-20.8, -8.4, -10.2], scale: 1.12, seed: 8888 },
  { pos: [21.6, 10.4, -11.4], scale: 1.16, seed: 9999 },
];

/**
 * Builds translucent star-shaped astrocytes (glial support cells) and subtle deep
 * cortical extracellular matrix / micro-capillary fibers for authentic brain-tissue depth.
 */
export function buildAstrocyteTissue(haloSprite: THREE.Texture): AstrocyteCluster {
  const group = new THREE.Group();
  const astrocytes: THREE.Group[] = [];

  const astroSomaMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#283b5c'),
    emissive: new THREE.Color('#224b6e'),
    emissiveIntensity: 0.35,
    roughness: 0.56,
    metalness: 0.02,
    clearcoat: 0.25,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  const astroBranchMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#34507a'),
    emissive: new THREE.Color('#1a3b5c'),
    emissiveIntensity: 0.28,
    roughness: 0.62,
    metalness: 0.0,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });

  const endFootMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#4b79a8'),
    emissive: new THREE.Color('#2c628c'),
    emissiveIntensity: 0.42,
    roughness: 0.45,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });

  const coreHaloMat = new THREE.SpriteMaterial({
    map: haloSprite,
    color: new THREE.Color('#5a98d4'),
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const coreGeo = new THREE.IcosahedronGeometry(0.42, 2);
  const footGeo = new THREE.SphereGeometry(0.11, 8, 6);

  for (const cfg of ASTROCYTE_LAYOUT) {
    const rng = seededRand(cfg.seed);
    const aGrp = new THREE.Group();
    aGrp.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    aGrp.scale.setScalar(cfg.scale);

    // Sculpted star-like glial soma
    const somaMesh = new THREE.Mesh(coreGeo, astroSomaMat);
    aGrp.add(somaMesh);

    const halo = new THREE.Sprite(coreHaloMat);
    halo.scale.set(2.2, 2.2, 2.2);
    aGrp.add(halo);

    // 10-12 delicate radiating astrocytic processes with end-feet
    const procCount = 10 + Math.floor(rng() * 3);
    for (let i = 0; i < procCount; i++) {
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      const dir = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi),
        Math.sin(phi) * Math.sin(theta),
      ).normalize();

      const len = 2.0 + rng() * 2.1;
      const p0 = dir.clone().multiplyScalar(0.28);
      const bend1 = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(0.65);
      const p1 = dir.clone().multiplyScalar(len * 0.45).add(bend1);
      const bend2 = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(0.95);
      const p2 = dir.clone().multiplyScalar(len).add(bend2);

      const curve = new THREE.CatmullRomCurve3([p0, p1, p2]);
      const tube = createTaperedTubeGeometry(curve, 12, 6, 0.085, 0.018);
      aGrp.add(new THREE.Mesh(tube, astroBranchMat));

      // Perivascular end-foot knob on longer processes
      if (i % 3 === 0) {
        const foot = new THREE.Mesh(footGeo, endFootMat);
        foot.position.copy(p2);
        foot.scale.set(1.2, 0.7, 1.2);
        aGrp.add(foot);
      }

      // Fine secondary twig
      if (i % 2 === 0) {
        const start = curve.getPointAt(0.45 + rng() * 0.25);
        const tang = curve.getTangentAt(0.5);
        const ortho = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).cross(tang).normalize();
        const subDir = tang.multiplyScalar(0.5).add(ortho.multiplyScalar(0.85)).normalize();
        const sCurve = new THREE.CatmullRomCurve3([
          start,
          start.clone().addScaledVector(subDir, 0.65),
          start.clone().addScaledVector(subDir, 1.2 + rng() * 0.6),
        ]);
        aGrp.add(new THREE.Mesh(createTaperedTubeGeometry(sCurve, 8, 5, 0.036, 0.01), astroBranchMat));
      }
    }

    group.add(aGrp);
    astrocytes.push(aGrp);
  }

  // Deep translucent cortical extracellular / micro-capillary ribbon strands (background depth)
  const fiberMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1d2e4a'),
    emissive: new THREE.Color('#122642'),
    emissiveIntensity: 0.22,
    roughness: 0.72,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });

  const fiberCurves: THREE.Vector3[][] = [
    [
      new THREE.Vector3(-48, -14, -20),
      new THREE.Vector3(-18, -5, -15),
      new THREE.Vector3(14, 4, -18),
      new THREE.Vector3(48, 16, -22),
    ],
    [
      new THREE.Vector3(-46, 18, -22),
      new THREE.Vector3(-14, 10, -16),
      new THREE.Vector3(16, -4, -19),
      new THREE.Vector3(46, -15, -24),
    ],
    [
      new THREE.Vector3(-40, -19, -15),
      new THREE.Vector3(-6, -13, -17),
      new THREE.Vector3(19, -9, -16),
      new THREE.Vector3(44, -2, -21),
    ],
  ];

  fiberCurves.forEach((pts, idx) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = createTaperedTubeGeometry(curve, 32, 7, 0.22 + idx * 0.03, 0.14 + idx * 0.02);
    group.add(new THREE.Mesh(geo, fiberMat));
  });

  return {
    group,
    astrocytes,
    dispose: () => {
      astroSomaMat.dispose();
      astroBranchMat.dispose();
      endFootMat.dispose();
      coreHaloMat.dispose();
      fiberMat.dispose();
      coreGeo.dispose();
      footGeo.dispose();
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry?.dispose();
        }
      });
    },
  };
}
