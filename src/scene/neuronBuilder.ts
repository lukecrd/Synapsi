import * as THREE from 'three';
import { NeuronConfig, SynapseConfig } from '../simulation/types';
import { MaterialPalette } from './materials';

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Generates an organic tapered tube along a CatmullRomCurve3 so dendrites and axons
 * flow naturally from thick root collars to delicate tapered tips.
 */
export function createTaperedTubeGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radialSegments: number,
  radiusStart: number,
  radiusEnd: number,
  swellMid = 0,
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);

    const r =
      THREE.MathUtils.lerp(radiusStart, radiusEnd, Math.pow(t, 0.78)) +
      Math.sin(t * Math.PI) * swellMid;

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      normal.x = cos * N.x + sin * B.x;
      normal.y = cos * N.y + sin * B.y;
      normal.z = cos * N.z + sin * B.z;
      normal.normalize();

      vertex.x = P.x + r * normal.x;
      vertex.y = P.y + r * normal.y;
      vertex.z = P.z + r * normal.z;

      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(t, j / radialSegments);
    }
  }

  for (let i = 1; i <= tubularSegments; i++) {
    for (let j = 1; j <= radialSegments; j++) {
      const a = (radialSegments + 1) * (i - 1) + (j - 1);
      const b = (radialSegments + 1) * i + (j - 1);
      const c = (radialSegments + 1) * i + j;
      const d = (radialSegments + 1) * (i - 1) + j;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

/**
 * Generates an organic sculpted soma geometry gently pulled toward primary outgoing roots
 * so dendrites and the axon hillock emerge organically from a pyramidal cell body.
 */
function createOrganicSomaGeometry(
  baseRadius: number,
  rootDirs: THREE.Vector3[],
  isPyramidal: boolean,
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(baseRadius, 4);
  const pos = geo.attributes.position;
  const dir = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    dir.fromBufferAttribute(pos, i).normalize();
    let stretch = 1.0;

    // Subtle pyramidal teardrop silhouette for excitatory cortical neurons
    if (isPyramidal) {
      stretch += Math.max(0, dir.y) * 0.16;
      stretch -= Math.max(0, -dir.y) * 0.06;
    }

    // Pull smoothly toward each dendrite/axon root
    for (const rDir of rootDirs) {
      const d = Math.max(0, dir.dot(rDir));
      stretch += Math.pow(d, 7.5) * 0.34;
    }

    // Subtle micro-organic irregularity
    const wobble =
      Math.sin(dir.x * 5.2 + dir.y * 4.1) * Math.cos(dir.z * 4.7) * 0.032;
    const radius = baseRadius * (stretch + wobble);
    pos.setXYZ(i, dir.x * radius, dir.y * radius, dir.z * radius);
  }

  geo.computeVertexNormals();
  return geo;
}

/** Rounded pillow-like Schwann/oligodendrocyte myelin sheath segment */
function createMyelinSegmentGeometry(length: number, radius: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const half = length * 0.5;
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const y = -half + u * length;
    const edge = Math.sin(u * Math.PI);
    const r = 0.04 + radius * Math.pow(edge, 0.28);
    pts.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

export interface BuiltNeuron {
  id: string;
  config: NeuronConfig;
  group: THREE.Group;
  somaMesh: THREE.Mesh;
  somaMaterial: THREE.MeshPhysicalMaterial;
  nucleusGroup: THREE.Group;
  organellesGroup: THREE.Group;
  dendriteGroup: THREE.Group;
  dendriteMaterial: THREE.MeshPhysicalMaterial;
  hotspotSprites: { sprite: THREE.Sprite; mat: THREE.SpriteMaterial; branchT: number }[];
  hillockMesh: THREE.Mesh;
  selectionRing: THREE.Mesh;
  hitMesh: THREE.Mesh;
  dendriteBasePos: THREE.Vector3;
  nucleusBasePos: THREE.Vector3;
  organelleCount: number;
  baseScale: number;
  anchorWorld: {
    soma: THREE.Vector3;
    nucleus: THREE.Vector3;
    dendrites: THREE.Vector3;
    hillock: THREE.Vector3;
  };
}

export function buildNeuronMesh(
  cfg: NeuronConfig,
  palette: MaterialPalette,
  outgoingDirs: THREE.Vector3[],
): BuiltNeuron {
  const rng = seededRand(cfg.dendriteSeed);
  const group = new THREE.Group();
  group.position.set(cfg.position[0], cfg.position[1], cfg.position[2]);

  const isExc = cfg.type === 'excitatory';
  const radius = 0.88 * cfg.somaScale;

  // Build dendrite root directions radiating organically
  const dendriteDirs: THREE.Vector3[] = [];
  const numPrimary = isExc ? 6 : 7;

  // Apical dendrite pointing upwards on pyramidal neurons
  if (isExc) {
    dendriteDirs.push(new THREE.Vector3((rng() - 0.5) * 0.25, 0.96, (rng() - 0.5) * 0.25).normalize());
  }
  while (dendriteDirs.length < numPrimary) {
    const theta = rng() * Math.PI * 2;
    const phi = 0.4 + rng() * (Math.PI - 0.75);
    const v = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi) * 0.85,
      Math.sin(phi) * Math.sin(theta),
    ).normalize();
    // Avoid overlapping outgoing axon root direction
    if (outgoingDirs.some((od) => od.dot(v) > 0.72)) continue;
    dendriteDirs.push(v);
  }

  const allRoots = [...dendriteDirs, ...outgoingDirs.map((d) => d.clone().normalize())];

  // 1. Organic Soma Membrane (cloned material so each neuron glows independently by Vm!)
  const somaMaterial = (isExc ? palette.somaExcBase : palette.somaInhBase).clone();
  const somaGeo = createOrganicSomaGeometry(radius, allRoots, isExc);
  const somaMesh = new THREE.Mesh(somaGeo, somaMaterial);
  somaMesh.castShadow = true;
  somaMesh.receiveShadow = true;
  somaMesh.renderOrder = 2;
  group.add(somaMesh);

  // 2. Internal Nucleus + Nucleolus (visible inside translucent cell body!)
  const nucleusGroup = new THREE.Group();
  const nucMesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.42, 24, 24),
    palette.nucleus,
  );
  nucMesh.renderOrder = 1;
  const nucleolusMesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.16, 16, 16),
    palette.nucleolus,
  );
  nucleolusMesh.position.set(radius * 0.08, radius * 0.06, radius * 0.05);
  nucleolusMesh.renderOrder = 1;
  nucleusGroup.add(nucMesh, nucleolusMesh);

  // Subtle curved Endoplasmic Reticulum / Nissl cisternae shells hugging the nucleus
  if (cfg.id === 'n-hero') {
    const erGeo1 = new THREE.TorusGeometry(radius * 0.56, radius * 0.028, 8, 42, Math.PI * 1.45);
    const erGeo2 = new THREE.TorusGeometry(radius * 0.62, radius * 0.024, 8, 42, Math.PI * 1.25);
    const erMat = palette.organelle.clone();
    erMat.color.set('#7fa9d9');
    erMat.emissive.set('#38bdf8');
    erMat.emissiveIntensity = 0.42;
    const er1 = new THREE.Mesh(erGeo1, erMat);
    er1.rotation.set(Math.PI * 0.35, 0.4, 0.2);
    const er2 = new THREE.Mesh(erGeo2, erMat);
    er2.rotation.set(-Math.PI * 0.28, 1.1, 0.8);
    er1.renderOrder = 1;
    er2.renderOrder = 1;
    nucleusGroup.add(er1, er2);
  }
  group.add(nucleusGroup);

  // 3. Instanced Cytoplasmic Organelles / Mitochondria
  const organellesGroup = new THREE.Group();
  const orgCount = cfg.id === 'n-hero' ? 14 : 6;
  const orgGeo = new THREE.CapsuleGeometry(radius * 0.055, radius * 0.14, 4, 8);
  const orgInst = new THREE.InstancedMesh(orgGeo, palette.organelle, orgCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < orgCount; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = rng() * Math.PI;
    const dist = radius * (0.56 + rng() * 0.18);
    dummy.position.set(
      Math.sin(phi) * Math.cos(theta) * dist,
      Math.cos(phi) * dist,
      Math.sin(phi) * Math.sin(theta) * dist,
    );
    dummy.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
    const sc = 0.8 + rng() * 0.45;
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    orgInst.setMatrixAt(i, dummy.matrix);
  }
  orgInst.instanceMatrix.needsUpdate = true;
  orgInst.computeBoundingSphere();
  orgInst.renderOrder = 1;
  organellesGroup.add(orgInst);
  group.add(organellesGroup);

  // 4. Flared Axon Hillock collar pointing toward primary outgoing axon
  const primaryOut = outgoingDirs[0]
    ? outgoingDirs[0].clone().normalize()
    : new THREE.Vector3(1, 0, 0);
  const hillockGeo = new THREE.CylinderGeometry(radius * 0.14, radius * 0.34, radius * 0.72, 16);
  const hillockMesh = new THREE.Mesh(hillockGeo, somaMaterial);
  hillockMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), primaryOut);
  hillockMesh.position.copy(primaryOut).multiplyScalar(radius * 0.92);
  group.add(hillockMesh);

  // 5. Recursive Branching Dendritic Arbor + Instanced Spines + Local EPSP/IPSP Heatmap
  const dendriteGroup = new THREE.Group();
  // Cloned per neuron so arriving EPSPs (amber) and IPSPs (teal) heat-map locally on each arbor!
  const dendMat = (isExc ? palette.dendriteExc : palette.dendriteInh).clone();
  const spinePositions: { pos: THREE.Vector3; normal: THREE.Vector3 }[] = [];
  const hotspotSprites: { sprite: THREE.Sprite; mat: THREE.SpriteMaterial; branchT: number }[] = [];

  for (let b = 0; b < dendriteDirs.length; b++) {
    const dir = dendriteDirs[b];
    const isApical = isExc && b === 0;
    const length = radius * (isApical ? 4.3 : 2.3 + rng() * 1.4);
    const p0 = dir.clone().multiplyScalar(radius * 0.72);
    const side1 = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(0.8);
    const p1 = dir.clone().multiplyScalar(radius * 0.72 + length * 0.36).add(side1);
    const side2 = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(1.3);
    const p2 = dir.clone().multiplyScalar(radius * 0.72 + length * 0.72).add(side2);
    const p3 = dir.clone().multiplyScalar(radius * 0.72 + length).add(side2.multiplyScalar(1.2));

    const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
    const rStart = radius * (isApical ? 0.19 : 0.13);
    const rEnd = radius * 0.025;
    const branchGeo = createTaperedTubeGeometry(curve, 18, 8, rStart, rEnd);
    const branchMesh = new THREE.Mesh(branchGeo, dendMat);
    branchMesh.castShadow = false;
    dendriteGroup.add(branchMesh);

    // Local dendritic EPSP/IPSP glow hotspot anchored on primary dendritic trunks
    if (b < 4) {
      const hMat = new THREE.SpriteMaterial({
        color: '#f59e0b',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const hSprite = new THREE.Sprite(hMat);
      hSprite.position.copy(curve.getPointAt(0.32 + b * 0.12));
      hSprite.scale.setScalar(radius * 0.78);
      dendriteGroup.add(hSprite);
      hotspotSprites.push({ sprite: hSprite, mat: hMat, branchT: b / 4 });
    }

    // Collect dendritic spine attachment spots
    for (let s = 0.35; s < 0.94; s += 0.18 + rng() * 0.08) {
      const sp = curve.getPointAt(s);
      const nrm = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize();
      spinePositions.push({ pos: sp, normal: nrm });
    }

    // Secondary sub-branches sprouting mid-way
    const subCount = isApical ? 4 : 2;
    for (let k = 0; k < subCount; k++) {
      const attachT = 0.34 + k * (0.5 / subCount) + rng() * 0.08;
      const start = curve.getPointAt(Math.min(0.88, attachT));
      const tang = curve.getTangentAt(Math.min(0.88, attachT));
      const ortho = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5)
        .cross(tang)
        .normalize();
      const subDir = tang.clone().multiplyScalar(0.55).add(ortho.multiplyScalar(0.85)).normalize();
      const subLen = length * (0.34 + rng() * 0.25);
      const sp1 = start.clone().add(subDir.clone().multiplyScalar(subLen * 0.55)).add(
        new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(0.35),
      );
      const sp2 = start.clone().add(subDir.clone().multiplyScalar(subLen));
      const subCurve = new THREE.CatmullRomCurve3([start, sp1, sp2]);
      const subGeo = createTaperedTubeGeometry(subCurve, 10, 6, rStart * 0.45, rEnd * 0.65);
      dendriteGroup.add(new THREE.Mesh(subGeo, dendMat));

      // Extra spines on secondary branches
      for (let st = 0.4; st < 0.92; st += 0.28) {
        const pt = subCurve.getPointAt(st);
        const nrm = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize();
        spinePositions.push({ pos: pt, normal: nrm });
      }
    }
  }

  // 6. Instanced Mushroom Dendritic Spines
  if (spinePositions.length > 0) {
    const spineGeo = new THREE.SphereGeometry(0.055 * cfg.somaScale, 7, 6);
    const spineInst = new THREE.InstancedMesh(spineGeo, palette.spineMat, spinePositions.length);
    for (let i = 0; i < spinePositions.length; i++) {
      const { pos, normal } = spinePositions[i];
      dummy.position.copy(pos).addScaledVector(normal, 0.08 * cfg.somaScale);
      dummy.rotation.set(0, 0, 0);
      const s = 0.78 + rng() * 0.5;
      dummy.scale.set(s, s * 1.15, s);
      dummy.updateMatrix();
      spineInst.setMatrixAt(i, dummy.matrix);
    }
    spineInst.instanceMatrix.needsUpdate = true;
    spineInst.computeBoundingSphere();
    dendriteGroup.add(spineInst);
  }
  group.add(dendriteGroup);

  // 7. Subtle selection ring halo embracing the soma (no cheesy glowing pulse blob)
  const ringGeo = new THREE.TorusGeometry(radius * 1.52, 0.022, 8, 64);
  const ringMat = palette.selectionRing.clone();
  const selectionRing = new THREE.Mesh(ringGeo, ringMat);
  selectionRing.rotation.x = Math.PI * 0.42;
  selectionRing.visible = false;
  group.add(selectionRing);

  // 8. Invisible simplified raycast hit sphere on Layer 1
  const hitGeo = new THREE.SphereGeometry(radius * 1.85, 12, 10);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.layers.set(1);
  hitMesh.userData = { neuronId: cfg.id };
  group.add(hitMesh);

  const worldCenter = new THREE.Vector3(...cfg.position);
  return {
    id: cfg.id,
    config: cfg,
    group,
    somaMesh,
    somaMaterial,
    nucleusGroup,
    organellesGroup,
    dendriteGroup,
    dendriteMaterial: dendMat,
    hotspotSprites,
    hillockMesh,
    selectionRing,
    hitMesh,
    dendriteBasePos: new THREE.Vector3(0, 0, 0),
    nucleusBasePos: new THREE.Vector3(0, 0, 0),
    organelleCount: orgCount,
    baseScale: cfg.somaScale,
    anchorWorld: {
      soma: worldCenter.clone().add(new THREE.Vector3(0, radius * 0.4, 0)),
      nucleus: worldCenter.clone(),
      dendrites: worldCenter.clone().add(new THREE.Vector3(0, radius * 3.1, 0)),
      hillock: worldCenter.clone().addScaledVector(primaryOut, radius * 1.1),
    },
  };
}

export interface BuiltSynapse {
  id: string;
  config: SynapseConfig;
  group: THREE.Group;
  curve: THREE.CatmullRomCurve3;
  axonMesh: THREE.Mesh;
  axonMaterial: THREE.MeshPhysicalMaterial;
  waveMaterial: THREE.ShaderMaterial;
  myelinMeshes: THREE.Mesh[];
  myelinMaterials: THREE.MeshPhysicalMaterial[];
  nodeMeshes: THREE.Mesh[];
  nodeMaterials: THREE.MeshStandardMaterial[];
  nodePositions: { t: number; pos: THREE.Vector3 }[];
  boutonMesh: THREE.Mesh;
  boutonMaterial: THREE.MeshPhysicalMaterial;
  /** World-space position of the synaptic cleft gap */
  cleftPoint: THREE.Vector3;
  cleftTangent: THREE.Vector3;
  /** Only populated on the focal synapse for macro inspection */
  cleftAssembly?: {
    group: THREE.Group;
    vesicles: THREE.InstancedMesh;
    vesicleMat: THREE.MeshPhysicalMaterial;
    vesiclePhases: Float32Array;
    vesicleSeeds: Float32Array;
    vesicleFusedFlags: Uint8Array;
    molecules: THREE.InstancedMesh;
    moleculeMat: THREE.MeshStandardMaterial;
    /** 0 = releasing across cleft, 1 = bound to receptor, 2 = reuptake to transporter */
    molStates: Uint8Array;
    molTimers: Float32Array;
    molTargets: Uint8Array;
    molSeeds: Float32Array;
    molPositions: Float32Array;
    receptors: {
      group: THREE.Group;
      leftLobe: THREE.Mesh;
      rightLobe: THREE.Mesh;
      haloMat: THREE.MeshBasicMaterial;
      mat: THREE.MeshStandardMaterial;
      pos: THREE.Vector3;
      occupancy: number;
    }[];
    transporterPositions: THREE.Vector3[];
    transporterMat: THREE.MeshStandardMaterial;
    ionsNa: THREE.InstancedMesh;
    ionsCa: THREE.InstancedMesh;
    ionsNaMat: THREE.MeshBasicMaterial;
    ionsCaMat: THREE.MeshBasicMaterial;
    ionPhases: Float32Array;
    ionSeeds: Float32Array;
    dockingRingMat: THREE.MeshStandardMaterial;
    spineGlowMat: THREE.MeshPhysicalMaterial;
    psdBandMat: THREE.MeshStandardMaterial;
  };
}

export function buildSynapseMesh(
  cfg: SynapseConfig,
  fromCfg: NeuronConfig,
  toCfg: NeuronConfig,
  palette: MaterialPalette,
  curveIndex: number,
): BuiltSynapse {
  const rng = seededRand(curveIndex * 97 + 13);
  const group = new THREE.Group();

  const pFrom = new THREE.Vector3(...fromCfg.position);
  const pTo = new THREE.Vector3(...toCfg.position);
  const delta = pTo.clone().sub(pFrom);
  const dist = delta.length();
  const dir = delta.clone().normalize();

  // Start outside presynaptic soma hillock and stop at the synaptic cleft just outside target soma
  const startOffset = 0.92 * fromCfg.somaScale;
  const endOffset = (cfg.isFocal ? 1.58 : 1.32) * toCfg.somaScale;

  // Offset target attachment slightly around the dendritic canopy so multiple incoming axons don't overlap
  const sideAngle = curveIndex * 1.37;
  const sideOrtho = new THREE.Vector3(-dir.z, 0.35, dir.x).normalize();
  const upOrtho = new THREE.Vector3().crossVectors(dir, sideOrtho).normalize();

  const start = pFrom.clone().addScaledVector(dir, startOffset);
  const end = pTo
    .clone()
    .addScaledVector(dir, -endOffset)
    .addScaledVector(sideOrtho, Math.cos(sideAngle) * 0.42)
    .addScaledVector(upOrtho, Math.sin(sideAngle) * 0.32);

  // Graceful organic curved axonal path
  const bend1 = (rng() - 0.5) * Math.min(3.2, dist * 0.22);
  const bend2 = (rng() - 0.5) * Math.min(2.4, dist * 0.16);
  const mid1 = start
    .clone()
    .lerp(end, 0.34)
    .addScaledVector(sideOrtho, bend1)
    .addScaledVector(upOrtho, bend2);
  const mid2 = start
    .clone()
    .lerp(end, 0.68)
    .addScaledVector(sideOrtho, -bend1 * 0.55)
    .addScaledVector(upOrtho, -bend2 * 0.4 + (cfg.isFocal ? 0.45 : 0));

  const curve = new THREE.CatmullRomCurve3([start, mid1, mid2, end]);
  const isExc = cfg.type === 'excitatory';

  // 1. Main curved axon tube (individual material clone for live STDP weight brightness feedback!)
  const baseRadius = cfg.isFocal ? 0.105 : isExc ? 0.068 : 0.056;
  const axonGeo = createTaperedTubeGeometry(curve, 44, 10, baseRadius * 1.15, baseRadius * 0.85);
  const axonMaterial = (isExc ? palette.axonExc : palette.axonInh).clone();
  const axonMesh = new THREE.Mesh(axonGeo, axonMaterial);
  group.add(axonMesh);

  // 1b. Additive GLSL propagating depolarization wave sleeve hugging the axon curve
  const waveGeo = createTaperedTubeGeometry(curve, 48, 8, baseRadius * 1.52, baseRadius * 1.18);
  const waveMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uPulse0: { value: -1.0 },
      uPulse1: { value: -1.0 },
      uPulse2: { value: -1.0 },
      uColor: { value: new THREE.Color(isExc ? '#fbbf24' : '#2dd4bf') },
      uStrength: { value: 1.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormalV = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uPulse0;
      uniform float uPulse1;
      uniform float uPulse2;
      uniform vec3 uColor;
      uniform float uStrength;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;

      float band(float pos, float center) {
        if (center < 0.0 || center > 1.05) return 0.0;
        float d = pos - center;
        return exp(-(d * d) / 0.0085);
      }

      void main() {
        float w = band(vUv.x, uPulse0) + band(vUv.x, uPulse1) + band(vUv.x, uPulse2);
        float baseShimmer = 0.045 + 0.03 * sin(vUv.x * 16.0 - uTime * 2.2);
        float fres = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewPos))), 1.4);
        float alpha = clamp((baseShimmer * uStrength + w * 1.15) * (0.45 + fres * 0.75), 0.0, 0.92);
        vec3 col = mix(uColor, vec3(1.0, 0.97, 0.88), clamp(w * 0.72, 0.0, 0.85));
        gl_FragColor = vec4(col * (0.55 + w * 1.65), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
  const waveMesh = new THREE.Mesh(waveGeo, waveMaterial);
  waveMesh.renderOrder = 3;
  group.add(waveMesh);

  // 2. Segmented Myelin Sheaths & Nodes of Ranvier ion-channel rings
  const myelinMeshes: THREE.Mesh[] = [];
  const myelinMaterials: THREE.MeshPhysicalMaterial[] = [];
  const nodeMeshes: THREE.Mesh[] = [];
  const nodeMaterials: THREE.MeshStandardMaterial[] = [];
  const nodePositions: { t: number; pos: THREE.Vector3 }[] = [];

  if (cfg.myelinated) {
    const segmentCount = Math.max(3, Math.min(6, Math.floor(dist / 2.9)));
    const startT = 0.1;
    const endT = 0.88;
    const span = endT - startT;
    const gapFraction = 0.16;
    const stepT = span / segmentCount;
    const segLen = (dist * stepT * (1 - gapFraction)) * 0.94;
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i < segmentCount; i++) {
      const centerT = startT + (i + 0.5) * stepT;
      const center = curve.getPointAt(centerT);
      const tangent = curve.getTangentAt(centerT).normalize();

      const segGeo = createMyelinSegmentGeometry(segLen, baseRadius * 2.15);
      const segMat = palette.myelin.clone();
      const segMesh = new THREE.Mesh(segGeo, segMat);
      segMesh.position.copy(center);
      segMesh.quaternion.setFromUnitVectors(up, tangent);
      segMesh.userData = { baseT: centerT, segIndex: i };
      group.add(segMesh);
      myelinMeshes.push(segMesh);
      myelinMaterials.push(segMat);

      // Node of Ranvier between segments
      if (i < segmentCount - 1) {
        const nodeT = startT + (i + 1) * stepT;
        const nodePos = curve.getPointAt(nodeT);
        const nodeTan = curve.getTangentAt(nodeT).normalize();
        const nodeGeo = new THREE.TorusGeometry(baseRadius * 1.38, baseRadius * 0.42, 8, 18);
        const nodeMat = palette.ranvierNode.clone();
        const nodeMesh = new THREE.Mesh(nodeGeo, nodeMat);
        nodeMesh.position.copy(nodePos);
        nodeMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nodeTan);
        group.add(nodeMesh);
        nodeMeshes.push(nodeMesh);
        nodeMaterials.push(nodeMat);
        nodePositions.push({ t: nodeT, pos: nodePos });
      }
    }
  }

  // 3. Presynaptic Terminal Bouton sculpted bulb at the synaptic cleft
  const endTan = curve.getTangentAt(1).normalize();
  const boutonGeo = new THREE.SphereGeometry(baseRadius * (cfg.isFocal ? 2.85 : 2.35), 18, 14);
  boutonGeo.scale(1.0, 1.35, 1.0);
  const boutonMaterial = (isExc ? palette.boutonExc : palette.boutonInh).clone();
  const boutonMesh = new THREE.Mesh(boutonGeo, boutonMaterial);
  boutonMesh.position.copy(end);
  boutonMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endTan);
  group.add(boutonMesh);

  const cleftPoint = end.clone().addScaledVector(endTan, cfg.isFocal ? 0.36 : 0.22);

  // 4. Focal Macro Synaptic Cleft Assembly (Articulated Receptors + Vesicles + Free NT Molecules + Reuptake Transporters)
  let cleftAssembly: BuiltSynapse['cleftAssembly'];
  if (cfg.isFocal) {
    const cGroup = new THREE.Group();
    cGroup.position.copy(end);
    cGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endTan);

    // Postsynaptic receptor cushion / spine head across the cleft + translucent spine neck
    const spineGlowMat = palette.dendriteExc.clone();
    spineGlowMat.transparent = true;
    spineGlowMat.opacity = 0.62;
    spineGlowMat.depthWrite = false;
    const postGeo = new THREE.SphereGeometry(0.45, 24, 18);
    postGeo.scale(1.26, 0.56, 1.26);
    const postMesh = new THREE.Mesh(postGeo, spineGlowMat);
    postMesh.position.set(0, 0.8, 0);
    postMesh.renderOrder = 2;
    cGroup.add(postMesh);

    const neckGeo = new THREE.CylinderGeometry(0.24, 0.15, 0.72, 16);
    const neckMesh = new THREE.Mesh(neckGeo, spineGlowMat);
    neckMesh.position.set(0, 1.26, 0);
    neckMesh.renderOrder = 2;
    cGroup.add(neckMesh);

    // Postsynaptic density (PSD) scaffolding disc beneath receptors
    const psdBandMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#3b5b80'),
      emissive: new THREE.Color('#fbbf24'),
      emissiveIntensity: 0.25,
      roughness: 0.35,
      metalness: 0.55,
      transparent: true,
      opacity: 0.72,
    });
    const psdDisc = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.018, 8, 36), psdBandMat);
    psdDisc.rotation.x = Math.PI * 0.5;
    psdDisc.position.set(0, 0.63, 0);
    cGroup.add(psdDisc);

    // Presynaptic active zone docking collar (SNARE complex zone)
    const dockingRingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f59e0b'),
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.6,
    });
    const dockRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 10, 32), dockingRingMat);
    dockRing.rotation.x = Math.PI * 0.5;
    dockRing.position.set(0, 0.12, 0);
    cGroup.add(dockRing);

    // Subtle SNARE tether struts framing the active zone fusion rim
    const snareGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6);
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2;
      const strut = new THREE.Mesh(snareGeo, dockingRingMat);
      strut.position.set(Math.cos(ang) * 0.26, 0.04, Math.sin(ang) * 0.26);
      strut.rotation.z = Math.cos(ang) * 0.25;
      strut.rotation.x = -Math.sin(ang) * 0.25;
      cGroup.add(strut);
    }

    // 4 Presynaptic Reuptake Transporters (EAAT / DAT / SERT) around the rim
    const transporterMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#64748b'),
      emissive: new THREE.Color('#fbbf24'),
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.62,
    });
    const transporterPositions: THREE.Vector3[] = [];
    const trGeo = new THREE.TorusGeometry(0.052, 0.016, 8, 18);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const tx = Math.cos(ang) * 0.39;
      const tz = Math.sin(ang) * 0.39;
      const ty = 0.11;
      const trMesh = new THREE.Mesh(trGeo, transporterMat);
      trMesh.position.set(tx, ty, tz);
      trMesh.rotation.x = Math.PI * 0.5;
      cGroup.add(trMesh);
      transporterPositions.push(new THREE.Vector3(tx, ty + 0.02, tz));
    }

    // 12 Articulated Postsynaptic Receptors (barrel pore + hinging crown lobes + binding halo)
    const receptors: {
      group: THREE.Group;
      leftLobe: THREE.Mesh;
      rightLobe: THREE.Mesh;
      haloMat: THREE.MeshBasicMaterial;
      mat: THREE.MeshStandardMaterial;
      pos: THREE.Vector3;
      occupancy: number;
    }[] = [];
    const recBarrelGeo = new THREE.CylinderGeometry(0.036, 0.048, 0.16, 12);
    const lobeGeo = new THREE.SphereGeometry(0.028, 10, 8);
    lobeGeo.scale(1.15, 0.72, 0.92);
    const haloGeo = new THREE.TorusGeometry(0.048, 0.008, 8, 20);
    const recCount = 12;

    for (let r = 0; r < recCount; r++) {
      const isInner = r < 4;
      const ang = isInner
        ? (r / 4) * Math.PI * 2 + 0.4
        : ((r - 4) / 8) * Math.PI * 2;
      const rad = isInner ? 0.145 : 0.315;
      const rx = Math.cos(ang) * rad;
      const rz = Math.sin(ang) * rad;
      // Gently conform vertically to the spine head curvature
      const ry = 0.56 + rad * rad * 0.35;

      const rGroup = new THREE.Group();
      rGroup.position.set(rx, ry, rz);
      rGroup.rotation.y = ang;

      const rMat = palette.receptorMat.clone();
      const barrel = new THREE.Mesh(recBarrelGeo, rMat);
      barrel.position.set(0, 0.04, 0);
      rGroup.add(barrel);

      // Hinged extracellular binding lobes facing the cleft (-Y toward bouton)
      const leftLobe = new THREE.Mesh(lobeGeo, rMat);
      leftLobe.position.set(-0.026, -0.042, 0);
      const rightLobe = new THREE.Mesh(lobeGeo, rMat);
      rightLobe.position.set(0.026, -0.042, 0);
      rGroup.add(leftLobe, rightLobe);

      // Glowing binding ring flaring when occupied
      const haloMat = new THREE.MeshBasicMaterial({
        color: '#fde68a',
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.rotation.x = Math.PI * 0.5;
      halo.position.set(0, -0.048, 0);
      rGroup.add(halo);

      cGroup.add(rGroup);
      receptors.push({
        group: rGroup,
        leftLobe,
        rightLobe,
        haloMat,
        mat: rMat,
        pos: new THREE.Vector3(rx, ry - 0.055, rz),
        occupancy: 0,
      });
    }

    // 18 Translucent Lipid-Bilayer Vesicles docking & fusing at the active zone
    const vCount = 18;
    const vGeo = new THREE.SphereGeometry(0.048, 14, 10);
    const vesicleMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f59e0b'),
      emissive: new THREE.Color('#fbbf24'),
      emissiveIntensity: 0.72,
      roughness: 0.22,
      metalness: 0.05,
      transparent: true,
      opacity: 0.72,
      clearcoat: 0.85,
      clearcoatRoughness: 0.18,
    });
    const vInst = new THREE.InstancedMesh(vGeo, vesicleMat, vCount);
    const vesiclePhases = new Float32Array(vCount);
    const vesicleSeeds = new Float32Array(vCount * 3);
    const vesicleFusedFlags = new Uint8Array(vCount);
    for (let i = 0; i < vCount; i++) {
      vesiclePhases[i] = i / vCount;
      const a = rng() * Math.PI * 2;
      const rDist = 0.04 + rng() * 0.22;
      vesicleSeeds[i * 3] = Math.cos(a) * rDist;
      vesicleSeeds[i * 3 + 1] = rng() * 0.2;
      vesicleSeeds[i * 3 + 2] = Math.sin(a) * rDist;
    }
    vInst.frustumCulled = false;
    cGroup.add(vInst);

    // 96 Individual Free Neurotransmitter Molecules (release -> receptor binding -> reuptake!)
    const molCount = 96;
    const molGeo = new THREE.IcosahedronGeometry(0.017, 1);
    const moleculeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#fde68a'),
      emissive: new THREE.Color('#fbbf24'),
      emissiveIntensity: 1.45,
      roughness: 0.18,
      metalness: 0.12,
    });
    const molInst = new THREE.InstancedMesh(molGeo, moleculeMat, molCount);
    molInst.frustumCulled = false;
    molInst.renderOrder = 3;
    const molStates = new Uint8Array(molCount);
    const molTimers = new Float32Array(molCount);
    const molTargets = new Uint8Array(molCount);
    const molSeeds = new Float32Array(molCount * 3);
    const molPositions = new Float32Array(molCount * 3);
    for (let i = 0; i < molCount; i++) {
      molStates[i] = i % 3;
      molTimers[i] = rng();
      molTargets[i] = i % recCount;
      molSeeds[i * 3] = (rng() - 0.5) * 0.34;
      molSeeds[i * 3 + 1] = (rng() - 0.5) * 0.34;
      molSeeds[i * 3 + 2] = rng();
      molPositions[i * 3] = molSeeds[i * 3] * 0.4;
      molPositions[i * 3 + 1] = 0.2 + rng() * 0.3;
      molPositions[i * 3 + 2] = molSeeds[i * 3 + 1] * 0.4;
    }
    cGroup.add(molInst);

    // Instanced Postsynaptic Effector Ions / Second Messengers rushing into spine head!
    const naCount = 32;
    const caCount = 22;
    const ionGeo = new THREE.OctahedronGeometry(0.02, 0);
    const ionsNaMat = new THREE.MeshBasicMaterial({
      color: '#fde68a',
      transparent: true,
      opacity: 0.92,
    });
    const ionsCaMat = new THREE.MeshBasicMaterial({
      color: '#5eead4',
      transparent: true,
      opacity: 0.92,
    });
    const ionsNa = new THREE.InstancedMesh(ionGeo, ionsNaMat, naCount);
    const ionsCa = new THREE.InstancedMesh(ionGeo, ionsCaMat, caCount);
    ionsNa.frustumCulled = false;
    ionsCa.frustumCulled = false;
    ionsNa.renderOrder = 3;
    ionsCa.renderOrder = 3;
    const totalIons = naCount + caCount;
    const ionPhases = new Float32Array(totalIons);
    const ionSeeds = new Float32Array(totalIons * 2);
    for (let i = 0; i < totalIons; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 0.04 + rng() * 0.3;
      ionPhases[i] = rng();
      ionSeeds[i * 2] = Math.cos(ang) * rad;
      ionSeeds[i * 2 + 1] = Math.sin(ang) * rad;
    }
    cGroup.add(ionsNa, ionsCa);

    group.add(cGroup);

    cleftAssembly = {
      group: cGroup,
      vesicles: vInst,
      vesicleMat,
      vesiclePhases,
      vesicleSeeds,
      vesicleFusedFlags,
      molecules: molInst,
      moleculeMat,
      molStates,
      molTimers,
      molTargets,
      molSeeds,
      molPositions,
      receptors,
      transporterPositions,
      transporterMat,
      ionsNa,
      ionsCa,
      ionsNaMat,
      ionsCaMat,
      ionPhases,
      ionSeeds,
      dockingRingMat,
      spineGlowMat,
      psdBandMat,
    };
  }

  return {
    id: cfg.id,
    config: cfg,
    group,
    curve,
    axonMesh,
    axonMaterial,
    waveMaterial,
    myelinMeshes,
    myelinMaterials,
    nodeMeshes,
    nodeMaterials,
    nodePositions,
    boutonMesh,
    boutonMaterial,
    cleftPoint,
    cleftTangent: endTan,
    cleftAssembly,
  };
}
