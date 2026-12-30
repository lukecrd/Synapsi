import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

export interface MaterialPalette {
  somaExcBase: THREE.MeshPhysicalMaterial;
  somaInhBase: THREE.MeshPhysicalMaterial;
  nucleus: THREE.MeshPhysicalMaterial;
  nucleolus: THREE.MeshStandardMaterial;
  organelle: THREE.MeshStandardMaterial;
  dendriteExc: THREE.MeshPhysicalMaterial;
  dendriteInh: THREE.MeshPhysicalMaterial;
  spineMat: THREE.MeshStandardMaterial;
  axonExc: THREE.MeshPhysicalMaterial;
  axonInh: THREE.MeshPhysicalMaterial;
  myelin: THREE.MeshPhysicalMaterial;
  ranvierNode: THREE.MeshStandardMaterial;
  boutonExc: THREE.MeshPhysicalMaterial;
  boutonInh: THREE.MeshPhysicalMaterial;
  receptorMat: THREE.MeshStandardMaterial;
  vesicleExc: THREE.MeshStandardMaterial;
  vesicleInh: THREE.MeshStandardMaterial;
  selectionRing: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createMaterialPalette(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): MaterialPalette {
  const somaExcBase = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#1f3d62'),
    emissive: new THREE.Color('#0c213c'),
    emissiveIntensity: 0.44,
    roughness: 0.3,
    roughnessMap: textures.membraneRoughness,
    metalness: 0.08,
    clearcoat: 0.85,
    clearcoatRoughness: 0.18,
    sheen: 0.65,
    sheenColor: new THREE.Color('#6db4ff'),
    sheenRoughness: 0.38,
    iridescence: isSoftwareGl ? 0 : 0.45,
    iridescenceIOR: 1.34,
    bumpMap: textures.membraneBump,
    bumpScale: 0.052,
    transparent: true,
    opacity: isSoftwareGl ? 0.86 : 0.82,
    depthWrite: true,
  });

  const somaInhBase = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#114854'),
    emissive: new THREE.Color('#072d38'),
    emissiveIntensity: 0.48,
    roughness: 0.28,
    roughnessMap: textures.membraneRoughness,
    metalness: 0.08,
    clearcoat: 0.88,
    clearcoatRoughness: 0.16,
    sheen: 0.7,
    sheenColor: new THREE.Color('#5eead4'),
    sheenRoughness: 0.36,
    iridescence: isSoftwareGl ? 0 : 0.5,
    iridescenceIOR: 1.36,
    bumpMap: textures.membraneBump,
    bumpScale: 0.048,
    transparent: true,
    opacity: isSoftwareGl ? 0.86 : 0.82,
    depthWrite: true,
  });

  // Nucleus sits deeper inside with distinctly higher roughness (>= 0.25 contrast vs membrane!)
  const nucleus = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#4b3d7a'),
    map: textures.nucleusColor,
    emissive: new THREE.Color('#5c3c18'),
    emissiveIntensity: 0.32,
    roughness: 0.68,
    metalness: 0.02,
    clearcoat: 0.15,
  });

  const nucleolus = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f5b041'),
    emissive: new THREE.Color('#f59e0b'),
    emissiveIntensity: 0.85,
    roughness: 0.42,
    metalness: 0.12,
  });

  const organelle = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5685b8'),
    emissive: new THREE.Color('#2d6da3'),
    emissiveIntensity: 0.55,
    roughness: 0.52,
    metalness: 0.1,
  });

  const dendriteExc = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#27476e'),
    emissive: new THREE.Color('#0e233d'),
    emissiveIntensity: 0.28,
    roughness: 0.4,
    metalness: 0.06,
    clearcoat: 0.45,
    bumpMap: textures.membraneBump,
    bumpScale: 0.02,
  });

  const dendriteInh = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#134c54'),
    emissive: new THREE.Color('#0a2e34'),
    emissiveIntensity: 0.3,
    roughness: 0.38,
    metalness: 0.06,
    clearcoat: 0.5,
  });

  const spineMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#4a76a8'),
    emissive: new THREE.Color('#1b3d63'),
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.1,
  });

  const axonExc = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#35567c'),
    emissive: new THREE.Color('#142b47'),
    emissiveIntensity: 0.32,
    roughness: 0.32,
    metalness: 0.12,
    clearcoat: 0.65,
  });

  const axonInh = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#1c606a'),
    emissive: new THREE.Color('#0b353c'),
    emissiveIntensity: 0.38,
    roughness: 0.32,
    metalness: 0.12,
    clearcoat: 0.65,
  });

  // Pearlescent lipid myelin sheaths
  const myelin = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#c7d8ea'),
    map: textures.myelinColor,
    bumpMap: textures.myelinBump,
    bumpScale: 0.018,
    emissive: new THREE.Color('#172d4a'),
    emissiveIntensity: 0.22,
    roughness: 0.18,
    metalness: 0.04,
    clearcoat: 0.92,
    clearcoatRoughness: 0.16,
    iridescence: isSoftwareGl ? 0 : 0.65,
    iridescenceIOR: 1.38,
    transparent: true,
    opacity: 0.88,
  });

  // Metallic ion-channel rings at Nodes of Ranvier
  const ranvierNode = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c99442'),
    emissive: new THREE.Color('#d97706'),
    emissiveIntensity: 0.42,
    roughness: 0.24,
    metalness: 0.72,
  });

  const boutonExc = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#3a5f88'),
    emissive: new THREE.Color('#2a1d08'),
    emissiveIntensity: 0.25,
    roughness: 0.28,
    metalness: 0.12,
    clearcoat: 0.82,
  });

  const boutonInh = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#1d6e78'),
    emissive: new THREE.Color('#092c30'),
    emissiveIntensity: 0.32,
    roughness: 0.28,
    metalness: 0.12,
    clearcoat: 0.82,
  });

  const receptorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#80b5e3'),
    emissive: new THREE.Color('#285a8a'),
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.65,
  });

  const vesicleExc = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fcd34d'),
    emissive: new THREE.Color('#f59e0b'),
    emissiveIntensity: 1.35,
    roughness: 0.22,
    metalness: 0.08,
  });

  const vesicleInh = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5eead4'),
    emissive: new THREE.Color('#14b8a6'),
    emissiveIntensity: 1.25,
    roughness: 0.22,
    metalness: 0.08,
  });

  const selectionRing = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#fbbf24'),
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });

  const all: THREE.Material[] = [
    somaExcBase,
    somaInhBase,
    nucleus,
    nucleolus,
    organelle,
    dendriteExc,
    dendriteInh,
    spineMat,
    axonExc,
    axonInh,
    myelin,
    ranvierNode,
    boutonExc,
    boutonInh,
    receptorMat,
    vesicleExc,
    vesicleInh,
    selectionRing,
  ];

  return {
    somaExcBase,
    somaInhBase,
    nucleus,
    nucleolus,
    organelle,
    dendriteExc,
    dendriteInh,
    spineMat,
    axonExc,
    axonInh,
    myelin,
    ranvierNode,
    boutonExc,
    boutonInh,
    receptorMat,
    vesicleExc,
    vesicleInh,
    selectionRing,
    dispose: () => all.forEach((m) => m.dispose()),
  };
}
