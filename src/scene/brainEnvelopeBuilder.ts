import * as THREE from 'three';

export interface BrainRegionRuntime {
  id: string;
  label: string;
  detail: string;
  neuronIds: string[];
  anchorPos: THREE.Vector3;
  accent: 'amber' | 'teal' | 'slate';
  material: THREE.ShaderMaterial;
  mesh: THREE.Mesh;
  activity: number;
}

export interface BrainEnvelope {
  group: THREE.Group;
  shellUniforms: { uTime: { value: number }; uFade: { value: number } };
  regions: BrainRegionRuntime[];
  setFade: (fade: number) => void;
  update: (
    elapsed: number,
    fade: number,
    getNeuronGlow: (id: string) => number,
  ) => void;
  dispose: () => void;
}

interface RegionSpec {
  id: string;
  label: string;
  detail: string;
  pos: [number, number, number];
  scale: [number, number, number];
  color: string;
  neuronIds: string[];
  labelOffset: [number, number, number];
  accent: 'amber' | 'teal' | 'slate';
}

const REGION_SPECS: RegionSpec[] = [
  {
    id: 'reg-sensoriale',
    label: 'Vista e Sensi',
    detail: 'Occhi, tatto e sensi',
    pos: [-18.8, 5.2, -1.6],
    scale: [9.5, 8.2, 8.0],
    color: '#f59e0b',
    neuronIds: ['n-d1', 'n-a', 'n-b'],
    labelOffset: [-2.8, 8.6, 0],
    accent: 'amber',
  },
  {
    id: 'reg-uditiva',
    label: 'Suoni e Udito',
    detail: 'Ascolto e percezioni',
    pos: [-14.2, -7.6, 0.2],
    scale: [11.2, 6.2, 7.6],
    color: '#fb923c',
    neuronIds: ['n-c', 'n-v1', 'n-h3'],
    labelOffset: [-3.5, -6.4, 0],
    accent: 'amber',
  },
  {
    id: 'reg-associativa',
    label: 'Collegamento idee',
    detail: 'Unisce ciò che percepiamo',
    pos: [-0.8, 3.8, -0.5],
    scale: [10.4, 8.8, 8.6],
    color: '#fbbf24',
    neuronIds: ['n-hero', 'n-h2', 'n-inh2'],
    labelOffset: [0.0, 9.8, 0],
    accent: 'amber',
  },
  {
    id: 'reg-gaba',
    label: 'Controllo e calma',
    detail: 'Frena le distrazioni',
    pos: [5.4, -6.8, 0.4],
    scale: [9.2, 6.0, 7.8],
    color: '#2dd4bf',
    neuronIds: ['n-inh1', 'n-inh3'],
    labelOffset: [1.5, -6.2, 0],
    accent: 'teal',
  },
  {
    id: 'reg-prefrontale',
    label: 'Scelte e attenzione',
    detail: 'Valuta e decide',
    pos: [13.2, 6.8, 0.2],
    scale: [9.4, 7.8, 8.0],
    color: '#60a5fa',
    neuronIds: ['n-h4', 'n-out1'],
    labelOffset: [2.2, 8.2, 0],
    accent: 'slate',
  },
  {
    id: 'reg-motoria',
    label: 'Movimento e Memoria',
    detail: 'Azioni e ricordi duraturi',
    pos: [20.4, 1.4, -0.6],
    scale: [8.6, 9.2, 7.4],
    color: '#38bdf8',
    neuronIds: ['n-out2', 'n-out3'],
    labelOffset: [3.2, -7.8, 0],
    accent: 'slate',
  },
  {
    id: 'reg-cervelletto',
    label: 'Cervelletto',
    detail: 'Equilibrio e gesti precisi',
    pos: [-19.5, -13.2, -2.2],
    scale: [7.6, 5.4, 6.8],
    color: '#a78bfa',
    neuronIds: ['n-cb1', 'n-cb2'],
    labelOffset: [-1.8, -5.6, 0],
    accent: 'slate',
  },
  {
    id: 'reg-tronco',
    label: 'Tronco encefalico',
    detail: 'Respiro, battito e riflessi',
    pos: [-6.1, -15.2, -1.8],
    scale: [3.8, 6.6, 3.8],
    color: '#67e8f9',
    neuronIds: ['n-bs1'],
    labelOffset: [1.6, -6.2, 0],
    accent: 'teal',
  },
];

/**
 * Deforms a unit sphere into an organic lateral-view cerebral hemisphere silhouette
 * with frontal rounding, temporal dip, occipital taper, and layered gyri/sulci folds.
 */
function buildCerebrumGeometry(scaleX: number, scaleY: number, scaleZ: number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 64, 44);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x;
    const ny = v.y;
    const nz = v.z;

    // Gentle cranial dome profile: slightly fuller anteriorly (+X), tapered posteriorly (-X)
    const frontRound = nx > 0 ? 1.0 + 0.06 * Math.sin(nx * Math.PI * 0.5) : 1.0 - 0.08 * Math.abs(nx);
    // Temporal lobe fullness underneath & slight ventral indentation at Sylvian zone
    const tempBump =
      Math.exp(-Math.pow((nx + 0.12) / 0.55, 2) - Math.pow((ny + 0.52) / 0.36, 2)) * 0.14;
    // Slight inward flattening along medial floor
    const baseFlat = ny < -0.58 ? 0.72 + 0.28 * (1 + (ny + 0.58) / 0.42) : 1.0;

    // Multi-frequency gyri/sulci cortical folding waves
    const fold =
      Math.sin(nx * 7.8 + Math.cos(ny * 5.2 + nz * 3.1) * 1.15) * 0.028 +
      Math.cos(ny * 8.4 + Math.sin(nx * 6.3 - nz * 2.8) * 0.95) * 0.022 +
      Math.sin((nx + ny) * 11.2 + nz * 4.5) * 0.012;

    const rMult = frontRound + tempBump + fold;
    pos.setXYZ(
      i,
      nx * scaleX * rMult,
      ny * scaleY * rMult * baseFlat + Math.sin(nx * 1.4) * 0.65,
      nz * scaleZ * (0.94 + Math.abs(fold) * 1.4),
    );
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a translucent glass-atlas brain envelope enveloping the 15-neuron cortical circuit,
 * complete with gyri/sulci folding shader, cerebellum, brainstem, corpus callosum arch,
 * and six volumetric functional lobes that glow dynamically as neurons fire.
 */
export function buildBrainEnvelope(): BrainEnvelope {
  const group = new THREE.Group();
  group.renderOrder = -1;

  const disposables: { dispose: () => void }[] = [];

  const shellUniforms = {
    uTime: { value: 0 },
    uFade: { value: 1 },
  };

  // Translucent anatomical glass brain shader with Fresnel silhouette & subtle gyri ridge contours
  const shellMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: shellUniforms.uTime,
      uFade: shellUniforms.uFade,
      uRimColor: { value: new THREE.Color('#4f8fcf') },
      uFoldColor: { value: new THREE.Color('#275080') },
    },
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      varying float vCamDist;
      void main() {
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vec3 toCam = cameraPosition - wp.xyz;
        vCamDist = length(toCam);
        vViewDir = normalize(toCam);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uFade;
      uniform vec3 uRimColor;
      uniform vec3 uFoldColor;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      varying float vCamDist;
      void main() {
        float ndotv = clamp(abs(dot(normalize(vNormalW), normalize(vViewDir))), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.35);

        // Delicate organic gyri contour shading sweeping across the translucent shell
        float waveA = sin(vLocalPos.x * 0.42 + cos(vLocalPos.y * 0.38 + vLocalPos.z * 0.25) * 1.4);
        float waveB = cos(vLocalPos.y * 0.56 - sin(vLocalPos.x * 0.32) * 1.2);
        float ridge = smoothstep(0.68, 0.98, abs(waveA * 0.6 + waveB * 0.4));

        // Faint traveling cortical rhythm shimmer across surface
        float pulse = 0.88 + 0.12 * sin(vLocalPos.x * 0.12 - uTime * 0.45);

        // Soft atmospheric perspective: distant rear contours recede gently so foreground neurons pop
        float depthSoft = smoothstep(115.0, 38.0, vCamDist);
        depthSoft = 0.42 + 0.58 * depthSoft;

        vec3 col = mix(uFoldColor, uRimColor, fresnel * 0.85 + ridge * 0.25) * pulse * depthSoft;
        float alpha = (fresnel * 0.27 + ridge * 0.048 + 0.022) * uFade * depthSoft;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
  disposables.push(shellMat);

  // Primary translucent cerebral hemisphere envelope
  const cerebrumGeo = buildCerebrumGeometry(30.5, 16.5, 13.8);
  disposables.push(cerebrumGeo);
  const cerebrumMesh = new THREE.Mesh(cerebrumGeo, shellMat);
  cerebrumMesh.position.set(0.4, 0.8, -0.6);
  group.add(cerebrumMesh);

  // Subtle inner silhouette shell (depth echo giving true volumetric glass thickness)
  const innerMat = shellMat.clone();
  innerMat.uniforms = {
    uTime: shellUniforms.uTime,
    uFade: shellUniforms.uFade,
    uRimColor: { value: new THREE.Color('#2d6098') },
    uFoldColor: { value: new THREE.Color('#193354') },
  };
  innerMat.side = THREE.BackSide;
  disposables.push(innerMat);
  const innerMesh = new THREE.Mesh(cerebrumGeo, innerMat);
  innerMesh.position.set(0.4, 0.8, -0.6);
  innerMesh.scale.setScalar(0.955);
  group.add(innerMesh);

  // Cerebellum silhouette tucked beneath the posterior-occipital lobe (left-lower)
  const cerebGeo = new THREE.SphereGeometry(1, 36, 26);
  const cPos = cerebGeo.attributes.position as THREE.BufferAttribute;
  const cv = new THREE.Vector3();
  for (let i = 0; i < cPos.count; i++) {
    cv.fromBufferAttribute(cPos, i);
    // Fine horizontal folia ridges typical of the cerebellum
    const folia = Math.sin(cv.y * 22.0) * 0.032;
    cPos.setXYZ(i, cv.x * (7.2 + folia * 4), cv.y * (5.2 + folia), cv.z * (6.8 + folia * 3));
  }
  cerebGeo.computeVertexNormals();
  disposables.push(cerebGeo);
  const cerebellumMesh = new THREE.Mesh(cerebGeo, shellMat);
  cerebellumMesh.position.set(-19.5, -13.2, -2.2);
  cerebellumMesh.rotation.z = 0.22;
  group.add(cerebellumMesh);

  // Subtle curved brainstem tapering downward from the base of the brain
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.5, -9.5, -1.6),
    new THREE.Vector3(-6.2, -15.5, -1.8),
    new THREE.Vector3(-7.6, -21.8, -2.1),
  ]);
  const stemGeo = new THREE.TubeGeometry(stemCurve, 18, 2.75, 16, false);
  const sPos = stemGeo.attributes.position as THREE.BufferAttribute;
  const sv = new THREE.Vector3();
  for (let i = 0; i < sPos.count; i++) {
    sv.fromBufferAttribute(sPos, i);
    const t = THREE.MathUtils.clamp((-sv.y - 9.5) / 12.5, 0, 1);
    const center = stemCurve.getPointAt(t);
    const shrink = 1.0 - t * 0.26;
    sv.sub(center).multiplyScalar(shrink).add(center);
    sPos.setXYZ(i, sv.x, sv.y, sv.z);
  }
  stemGeo.computeVertexNormals();
  disposables.push(stemGeo);
  const stemMesh = new THREE.Mesh(stemGeo, shellMat);
  group.add(stemMesh);

  // Subtle Corpus Callosum arch spanning inside the central brain vault
  const ccCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-12.5, 1.5, -2.2),
    new THREE.Vector3(-5.0, 5.8, -1.8),
    new THREE.Vector3(3.5, 6.2, -1.8),
    new THREE.Vector3(11.8, 2.8, -2.0),
  ]);
  const ccGeo = new THREE.TubeGeometry(ccCurve, 28, 1.25, 12, false);
  disposables.push(ccGeo);
  const ccMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#3b6fa6'),
    transparent: true,
    opacity: 0.085,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(ccMat);
  const ccMesh = new THREE.Mesh(ccGeo, ccMat);
  group.add(ccMesh);

  // Six volumetric functional lobes that glow dynamically as their neurons fire
  const lobeGeo = new THREE.SphereGeometry(1, 28, 20);
  disposables.push(lobeGeo);

  const regions: BrainRegionRuntime[] = REGION_SPECS.map((spec) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(spec.color) },
        uIntensity: { value: 0.08 },
        uFade: shellUniforms.uFade,
      },
      vertexShader: `
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uIntensity;
        uniform float uFade;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        void main() {
          float ndotv = clamp(abs(dot(normalize(vNormalW), normalize(vViewDir))), 0.0, 1.0);
          // Soft center core + smooth falloff so lobes blend organically like fMRI heat zones
          float core = pow(ndotv, 1.65);
          float alpha = core * uIntensity * uFade;
          gl_FragColor = vec4(uColor * (0.75 + 0.55 * core), alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
    });
    disposables.push(mat);

    const mesh = new THREE.Mesh(lobeGeo, mat);
    mesh.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    mesh.scale.set(spec.scale[0], spec.scale[1], spec.scale[2]);
    group.add(mesh);

    return {
      id: spec.id,
      label: spec.label,
      detail: spec.detail,
      neuronIds: spec.neuronIds,
      anchorPos: new THREE.Vector3(
        spec.pos[0] + spec.labelOffset[0],
        spec.pos[1] + spec.labelOffset[1],
        spec.pos[2] + spec.labelOffset[2],
      ),
      accent: spec.accent,
      material: mat,
      mesh,
      activity: 0,
    };
  });

  // Subtle cortical outline ring lines tracing the lateral profile for crystal-clear reading at distance
  const ringPts: number[] = [];
  const ringSegs = 72;
  for (let i = 0; i < ringSegs; i++) {
    const a0 = (i / ringSegs) * Math.PI * 2;
    const a1 = ((i + 1) / ringSegs) * Math.PI * 2;
    const samplePt = (ang: number) => {
      const nx = Math.cos(ang);
      const ny = Math.sin(ang);
      const frontRound = nx > 0 ? 1.0 + 0.06 * Math.sin(nx * Math.PI * 0.5) : 1.0 - 0.08 * Math.abs(nx);
      const tempBump =
        Math.exp(-Math.pow((nx + 0.12) / 0.55, 2) - Math.pow((ny + 0.52) / 0.36, 2)) * 0.14;
      const baseFlat = ny < -0.58 ? 0.72 + 0.28 * (1 + (ny + 0.58) / 0.42) : 1.0;
      const rMult = frontRound + tempBump;
      return [
        0.4 + nx * 30.8 * rMult,
        0.8 + ny * 16.8 * rMult * baseFlat + Math.sin(nx * 1.4) * 0.65,
        -0.6,
      ];
    };
    const p0 = samplePt(a0);
    const p1 = samplePt(a1);
    ringPts.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]);
  }
  const ringGeo = new THREE.BufferGeometry();
  ringGeo.setAttribute('position', new THREE.Float32BufferAttribute(ringPts, 3));
  disposables.push(ringGeo);
  const ringMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#4780b8'),
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });
  disposables.push(ringMat);
  const ringLine = new THREE.LineSegments(ringGeo, ringMat);
  group.add(ringLine);

  // Delicate translucent internal association fibers linking brain areas for volumetric depth
  const fiberPts: number[] = [];
  const fiberPairs: [number, number][] = [
    [0, 2],
    [1, 2],
    [2, 3],
    [2, 4],
    [4, 5],
    [0, 4],
    [1, 3],
    [3, 5],
    [1, 6],
    [6, 7],
    [6, 5],
    [7, 3],
    [7, 5],
  ];
  for (let p = 0; p < fiberPairs.length; p++) {
    const a = REGION_SPECS[fiberPairs[p][0]].pos;
    const b = REGION_SPECS[fiberPairs[p][1]].pos;
    for (let strand = 0; strand < 3; strand++) {
      const zSpread = (strand - 1) * 3.1;
      const archY = 2.6 + strand * 1.15 - (p % 2) * 1.6;
      const p0 = new THREE.Vector3(a[0], a[1], a[2] + zSpread * 0.6);
      const p3 = new THREE.Vector3(b[0], b[1], b[2] - zSpread * 0.55);
      const mid1 = new THREE.Vector3(
        THREE.MathUtils.lerp(p0.x, p3.x, 0.33),
        THREE.MathUtils.lerp(p0.y, p3.y, 0.33) + archY,
        THREE.MathUtils.lerp(p0.z, p3.z, 0.33) + zSpread * 0.85,
      );
      const mid2 = new THREE.Vector3(
        THREE.MathUtils.lerp(p0.x, p3.x, 0.67),
        THREE.MathUtils.lerp(p0.y, p3.y, 0.67) + archY * 0.72,
        THREE.MathUtils.lerp(p0.z, p3.z, 0.67) - zSpread * 0.65,
      );
      const curve = new THREE.CatmullRomCurve3([p0, mid1, mid2, p3]);
      const segs = 20;
      const pts = curve.getPoints(segs);
      for (let s = 0; s < segs; s++) {
        fiberPts.push(
          pts[s].x, pts[s].y, pts[s].z,
          pts[s + 1].x, pts[s + 1].y, pts[s + 1].z,
        );
      }
    }
  }
  const fiberGeo = new THREE.BufferGeometry();
  fiberGeo.setAttribute('position', new THREE.Float32BufferAttribute(fiberPts, 3));
  disposables.push(fiberGeo);
  const fiberMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#9ec9f2'),
    transparent: true,
    opacity: 0.125,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(fiberMat);
  const fiberLines = new THREE.LineSegments(fiberGeo, fiberMat);
  group.add(fiberLines);

  return {
    group,
    shellUniforms,
    regions,
    setFade: (fade: number) => {
      const f = THREE.MathUtils.clamp(fade, 0, 1);
      shellUniforms.uFade.value = f;
      ccMat.opacity = 0.085 * f;
      ringMat.opacity = 0.18 * f;
      fiberMat.opacity = 0.125 * f;
      group.visible = f > 0.015;
    },
    update: (elapsed, fade, getNeuronGlow) => {
      shellUniforms.uTime.value = elapsed;
      const f = THREE.MathUtils.clamp(fade, 0, 1);
      shellUniforms.uFade.value = f;
      ccMat.opacity = 0.085 * f;
      ringMat.opacity = 0.18 * f;
      fiberMat.opacity = 0.125 * f;
      group.visible = f > 0.015;
      if (!group.visible) return;

      for (let i = 0; i < regions.length; i++) {
        const reg = regions[i];
        let peak = 0;
        let sum = 0;
        for (let j = 0; j < reg.neuronIds.length; j++) {
          const g = getNeuronGlow(reg.neuronIds[j]);
          sum += g;
          if (g > peak) peak = g;
        }
        const target = Math.min(1, peak * 0.65 + (sum / Math.max(1, reg.neuronIds.length)) * 0.55);
        reg.activity += (target - reg.activity) * 0.08;
        reg.material.uniforms.uIntensity.value = 0.055 + reg.activity * 0.28;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
