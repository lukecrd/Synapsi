import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

import {
  NEURON_CONFIGS,
  NeuralSimulationEngine,
  SYNAPSE_CONFIGS,
} from '../simulation/neuronEngine';
import { NEUROTRANSMITTER_BY_ID } from '../simulation/neurotransmitters';
import { POV_ROUTE_BY_ID } from '../simulation/povRoutes';
import {
  NeurotransmitterId,
  PovRouteId,
  PovSnapshot,
  PovStageKind,
  ProjectedLabel,
  SimSnapshot,
  SynapticCleftTelemetry,
  ViewMode,
} from '../simulation/types';
import { AstrocyteCluster, buildAstrocyteTissue } from './astrocyteBuilder';
import { BrainEnvelope, buildBrainEnvelope } from './brainEnvelopeBuilder';
import { createMaterialPalette } from './materials';
import { BuiltNeuron, BuiltSynapse, buildNeuronMesh, buildSynapseMesh } from './neuronBuilder';
import { createProceduralTextures } from './textures';

// Pre-allocated math helpers (zero GC inside animation loop)
const _vec3 = new THREE.Vector3();
const _vec3b = new THREE.Vector3();
const _povPos = new THREE.Vector3();
const _povLook = new THREE.Vector3();
const _povLookCur = new THREE.Vector3();
const _povTangent = new THREE.Vector3();
const _povRight = new THREE.Vector3();
const _povUp = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _dummy = new THREE.Object3D();
const _cExcRest = new THREE.Color('#1f3b5c');
const _cExcEmRest = new THREE.Color('#0c1e36');
const _cExcSpike = new THREE.Color('#fff1c1');
const _cExcEmSpike = new THREE.Color('#f59e0b');
const _cInhRest = new THREE.Color('#12424d');
const _cInhEmRest = new THREE.Color('#082a33');
const _cInhSpike = new THREE.Color('#99f6e4');
const _cInhEmSpike = new THREE.Color('#14b8a6');
const _cLtd = new THREE.Color('#38bdf8');
const _cLtp = new THREE.Color('#fbbf24');
const _cAxonExcBase = new THREE.Color('#142b47');
const _cAxonInhBase = new THREE.Color('#0b353c');
const _cNodeBase = new THREE.Color('#d97706');
const _cNodePeak = new THREE.Color('#fff6d6');
const _cDendExcBase = new THREE.Color('#0e233d');
const _cDendInhBase = new THREE.Color('#0a2e34');
const _cEpsp = new THREE.Color('#f59e0b');
const _cIpsp = new THREE.Color('#2dd4bf');
const _tmpColor = new THREE.Color();
const _cNtPrimary = new THREE.Color('#fbbf24');
const _cNtVesicle = new THREE.Color('#f59e0b');
const _cNtGlow = new THREE.Color('#fde68a');
const _cNtBaseRec = new THREE.Color('#1f456e');
const _cBlocked = new THREE.Color('#fb7185');
const _recOccCount = new Uint8Array(12);

interface PulseVisual {
  group: THREE.Group;
  core: THREE.Mesh;
  coreMat: THREE.MeshBasicMaterial;
  halo: THREE.Sprite;
  haloMat: THREE.SpriteMaterial;
  trail: { sprite: THREE.Sprite; mat: THREE.SpriteMaterial }[];
}

interface CameraPreset {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

export interface NeuralSceneCallbacks {
  onSnapshot: (snapshot: SimSnapshot) => void;
  onLabels: (labels: ProjectedLabel[]) => void;
  onNeuronSelected: (neuronId: string) => void;
  onPovUpdate: (pov: PovSnapshot) => void;
  onCleftUpdate: (telemetry: SynapticCleftTelemetry) => void;
  onContextLost: () => void;
  onContextRestored: () => void;
}

export class NeuralSceneController {
  private container: HTMLElement;
  private engine: NeuralSimulationEngine;
  private callbacks: NeuralSceneCallbacks;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;

  private textures: ReturnType<typeof createProceduralTextures>;
  private palette: ReturnType<typeof createMaterialPalette>;

  private neurons = new Map<string, BuiltNeuron>();
  private synapses = new Map<string, BuiltSynapse>();
  private hitMeshes: THREE.Object3D[] = [];
  private pulsePool: PulseVisual[] = [];
  private ripplePool: {
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    active: boolean;
    age: number;
    maxScale: number;
  }[] = [];
  private focalSynapse: BuiltSynapse | null = null;
  private dustPoints: THREE.Points;
  private bgNodesGroup: THREE.Group;
  private astrocyteTissue: AstrocyteCluster;
  private brainEnvelope: BrainEnvelope;
  private brainFade = 1;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = new THREE.Vector2();
  private lastHoverCheck = 0;
  private hoveredNeuronId: string | null = null;

  private viewMode: ViewMode = 'rete';
  private showLabels = true;
  private dockOpen = true;
  private explodeTarget = 0;
  private explodeCurrent = 0;
  private cleftExcitation = 0;

  // POV signal ride state & visual rig
  private pov = {
    active: false,
    routeId: 'sensoriale_corticale' as PovRouteId,
    segmentIndex: 0,
    segmentT: 0,
    playing: true,
    loop: true,
    speed: 0.48,
    completed: false,
    arrivalTriggeredSeg: -1,
    originTriggeredSeg: -1,
    initializedCam: false,
    stageKind: 'soma_partenza' as PovStageKind,
    stageTitle: 'Innesco dell’impulso',
    stageDescription: '',
  };
  private povHeadlight: THREE.PointLight;
  private povBeacon: {
    group: THREE.Group;
    core: THREE.Mesh;
    coreMat: THREE.MeshBasicMaterial;
    halo: THREE.Sprite;
    haloMat: THREE.SpriteMaterial;
  };
  private lastPovEmit = 0;

  // Advanced synaptic cleft neurotransmitter simulation state
  private activeNeurotransmitter: NeurotransmitterId = 'glutammato';
  private manualReuptakeBlock = false;
  private totalVesiclesFused = 0;
  private lastCleftEmit = 0;
  private cleftBoundCount = 0;
  private cleftConcentration = 0.25;
  private cleftFusingCount = 0;

  private camTransition: {
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  } = {
    active: false,
    pos: new THREE.Vector3(0, 4.5, 27),
    target: new THREE.Vector3(0, 0.2, 0),
  };

  private presets: Record<ViewMode, CameraPreset>;
  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private lastSnapshotTime = 0;
  private lastLabelTime = 0;
  private resizeObserver: ResizeObserver;
  private contextLostHandler: (e: Event) => void;
  private contextRestoredHandler: () => void;

  constructor(
    container: HTMLElement,
    engine: NeuralSimulationEngine,
    callbacks: NeuralSceneCallbacks,
  ) {
    this.container = container;
    this.engine = engine;
    this.callbacks = callbacks;

    // 1. Software WebGL probe (cost-only gating per Three.js directives)
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // Context safety listeners
    this.contextLostHandler = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost();
    };
    this.contextRestoredHandler = () => {
      this.callbacks.onContextRestored();
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.contextLostHandler);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.contextRestoredHandler);

    // 2. Scene, backdrop & horizon-matched fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#070a10');
    this.scene.fog = new THREE.FogExp2('#070a10', 0.0088);

    // Mandatory Studio PMREM reflections on every device
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 3. Camera & OrbitControls (wide framing for full brain shell + cerebellum shifted right of left sidebar)
    this.camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 280);
    this.camera.position.set(-5.8, 5.2, 60.0);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.055;
    this.controls.minDistance = 2.0;
    this.controls.maxDistance = 108.0;
    this.controls.target.set(-6.4, -0.8, -0.6);
    this.controls.addEventListener('start', () => {
      this.camTransition.active = false;
    });

    // 4. Balanced 3-point warm/cool studio lighting rig
    const hemi = new THREE.HemisphereLight('#7aa6d8', '#141a28', 0.85);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff2dc', 2.05);
    keyLight.position.set(28, 34, 28);
    if (!this.isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 135;
      keyLight.shadow.camera.left = -44;
      keyLight.shadow.camera.right = 44;
      keyLight.shadow.camera.top = 34;
      keyLight.shadow.camera.bottom = -34;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
    }
    this.scene.add(keyLight);

    // Cool sapphire rim light behind the cortical network
    const rimLight = new THREE.DirectionalLight('#4ba3e3', 1.25);
    rimLight.position.set(-24, 10, -28);
    this.scene.add(rimLight);

    // Soft warm focal accent light near hero soma
    const heroFill = new THREE.PointLight('#f59e0b', 1.9, 28, 2);
    heroFill.position.set(3.2, 3.5, 6.5);
    this.scene.add(heroFill);

    // 5. Procedural textures & PBR materials
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.palette = createMaterialPalette(this.textures, this.isSoftwareGl);

    // 6. Build layered cortical microcircuit
    this.buildCircuit();

    // 7. Ambient volumetric microscopy backdrop dome + astrocytes + extracellular dust + glial depth
    this.buildBackdropDome();
    this.astrocyteTissue = buildAstrocyteTissue(this.textures.haloSprite);
    this.scene.add(this.astrocyteTissue.group);
    this.brainEnvelope = buildBrainEnvelope();
    this.scene.add(this.brainEnvelope.group);
    this.dustPoints = this.buildExtracellularDust();
    this.bgNodesGroup = this.buildBackgroundContext();

    // Assign soft halo texture to all dendritic EPSP/IPSP hotspot sprites
    this.neurons.forEach((b) => {
      b.hotspotSprites.forEach((h) => {
        h.mat.map = this.textures.haloSprite;
        h.mat.needsUpdate = true;
      });
    });

    // 8. Pre-allocate traveling action potential pulse pool, soma firing ripples & POV rider beacon/headlight
    this.initPulsePool(96);
    this.initRipplePool(28);

    this.povHeadlight = new THREE.PointLight('#fbbf24', 0, 22, 1.5);
    this.scene.add(this.povHeadlight);

    const povCoreMat = new THREE.MeshBasicMaterial({ color: '#fff8db' });
    const povCore = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), povCoreMat);
    const povHaloMat = new THREE.SpriteMaterial({
      map: this.textures.haloSprite,
      color: '#fbbf24',
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const povHalo = new THREE.Sprite(povHaloMat);
    povHalo.scale.set(1.85, 1.85, 1.85);
    const povGroup = new THREE.Group();
    povGroup.add(povCore, povHalo);
    povGroup.visible = false;
    this.scene.add(povGroup);
    this.povBeacon = {
      group: povGroup,
      core: povCore,
      coreMat: povCoreMat,
      halo: povHalo,
      haloMat: povHaloMat,
    };

    // 9. Define cinematic camera presets (offset gently so the mind map sits cleanly right of the left sidebar)
    const focalPos = this.focalSynapse
      ? this.focalSynapse.cleftPoint.clone()
      : new THREE.Vector3(6, 1.8, 0);
    const focalSide = new THREE.Vector3(-0.6, 0.75, 2.55);

    this.presets = {
      rete: {
        position: new THREE.Vector3(-5.8, 5.2, 60.0),
        target: new THREE.Vector3(-6.4, -0.8, -0.6),
      },
      apprendimento: {
        position: new THREE.Vector3(-5.6, 3.8, 57.5),
        target: new THREE.Vector3(-6.2, -0.8, -0.6),
      },
      simulazioni: {
        position: new THREE.Vector3(-5.6, 4.4, 58.5),
        target: new THREE.Vector3(-6.2, -0.8, -0.6),
      },
      clinica: {
        position: new THREE.Vector3(-5.6, 4.6, 59.0),
        target: new THREE.Vector3(-6.2, -0.8, -0.6),
      },
      neurone: {
        position: new THREE.Vector3(0.4, 3.0, 8.2),
        target: new THREE.Vector3(-1.2, 1.0, 0.5),
      },
      sinapsi: {
        position: focalPos.clone().add(focalSide),
        target: focalPos.clone().add(new THREE.Vector3(-0.35, 0.22, 0.0)),
      },
      pov: {
        position: new THREE.Vector3(-12.5, 4.5, 12.0),
        target: new THREE.Vector3(0, 1.0, 0.5),
      },
    };

    // 10. Optional hardware-GPU bloom post-processing (skipped on software WebGL)
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.42,
        0.48,
        0.74,
      );
      this.composer.addPass(this.bloomPass);
      this.renderer.compile(this.scene, this.camera);
    }

    // 11. Pointer interaction & Raycasting
    this.raycaster.layers.set(1);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointermove', this.handlePointerMove);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Start simulation animation loop
    this.lastTime = performance.now();
    this.tick();
  }

  private buildCircuit() {
    const cfgMap = new Map(NEURON_CONFIGS.map((c) => [c.id, c]));

    // Build neuron meshes with accurate outgoing axon directions so hillocks align smoothly
    for (const cfg of NEURON_CONFIGS) {
      const outDirs: THREE.Vector3[] = [];
      for (const s of SYNAPSE_CONFIGS) {
        if (s.from !== cfg.id) continue;
        const target = cfgMap.get(s.to);
        if (!target) continue;
        outDirs.push(
          new THREE.Vector3(
            target.position[0] - cfg.position[0],
            target.position[1] - cfg.position[1],
            target.position[2] - cfg.position[2],
          ).normalize(),
        );
      }
      const built = buildNeuronMesh(cfg, this.palette, outDirs);
      this.neurons.set(cfg.id, built);
      this.scene.add(built.group);
      this.hitMeshes.push(built.hitMesh);
    }

    // Build synapses
    SYNAPSE_CONFIGS.forEach((synCfg, idx) => {
      const fromCfg = cfgMap.get(synCfg.from);
      const toCfg = cfgMap.get(synCfg.to);
      if (!fromCfg || !toCfg) return;
      const builtSyn = buildSynapseMesh(synCfg, fromCfg, toCfg, this.palette, idx);
      this.synapses.set(synCfg.id, builtSyn);
      this.scene.add(builtSyn.group);
      if (synCfg.isFocal) {
        this.focalSynapse = builtSyn;
      }
    });
  }

  private buildExtracellularDust(): THREE.Points {
    const count = 720;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 140;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 70;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 84 - 8;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.3,
      map: this.textures.haloSprite,
      color: new THREE.Color('#7da8d6'),
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geo, mat);
    this.scene.add(pts);
    return pts;
  }

  private buildBackgroundContext(): THREE.Group {
    const grp = new THREE.Group();
    const bgGeo = new THREE.IcosahedronGeometry(0.62, 1);
    const bgMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#132238'),
      transparent: true,
      opacity: 0.42,
    });
    const count = 48;
    const inst = new THREE.InstancedMesh(bgGeo, bgMat, count);
    const linePts: number[] = [];

    const positions: THREE.Vector3[] = [];
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const rad = 34 + Math.random() * 34;
      const p = new THREE.Vector3(
        Math.cos(ang) * rad * 1.22,
        (Math.random() - 0.5) * 32,
        -22 - Math.random() * 28,
      );
      positions.push(p);
      _dummy.position.copy(p);
      const s = 0.65 + Math.random() * 0.9;
      _dummy.scale.set(s, s, s);
      _dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
      _dummy.updateMatrix();
      inst.setMatrixAt(i, _dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    grp.add(inst);

    // Subtle distant faint cortical web threads
    for (let i = 0; i < count; i++) {
      const next = (i + 1 + (i % 3)) % count;
      linePts.push(
        positions[i].x,
        positions[i].y,
        positions[i].z,
        positions[next].x,
        positions[next].y,
        positions[next].z,
      );
    }
    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
    const lMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#1d3557'),
      transparent: true,
      opacity: 0.22,
    });
    grp.add(new THREE.LineSegments(lGeo, lMat));
    this.scene.add(grp);
    return grp;
  }

  private initPulsePool(size: number) {
    const coreGeo = new THREE.SphereGeometry(0.16, 12, 10);
    for (let i = 0; i < size; i++) {
      const group = new THREE.Group();
      const coreMat = new THREE.MeshBasicMaterial({ color: '#fff7d6' });
      const core = new THREE.Mesh(coreGeo, coreMat);
      const haloMat = new THREE.SpriteMaterial({
        map: this.textures.haloSprite,
        color: '#f59e0b',
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(1.15, 1.15, 1.15);
      group.add(core, halo);
      group.visible = false;
      this.scene.add(group);

      const trail: { sprite: THREE.Sprite; mat: THREE.SpriteMaterial }[] = [];
      for (let t = 0; t < 3; t++) {
        const tMat = new THREE.SpriteMaterial({
          map: this.textures.haloSprite,
          color: '#f59e0b',
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const tSprite = new THREE.Sprite(tMat);
        tSprite.visible = false;
        this.scene.add(tSprite);
        trail.push({ sprite: tSprite, mat: tMat });
      }

      this.pulsePool.push({ group, core, coreMat, halo, haloMat, trail });
    }
  }

  private buildBackdropDome() {
    const geo = new THREE.SphereGeometry(160, 32, 24);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color('#0c1729') },
        uMid: { value: new THREE.Color('#070a10') },
        uBottom: { value: new THREE.Color('#0b0e1b') },
      },
      vertexShader: `
        varying vec3 vWorld;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorld = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uBottom;
        varying vec3 vWorld;
        void main() {
          float h = normalize(vWorld).y;
          vec3 col = h >= 0.0
            ? mix(uMid, uTop, pow(clamp(h, 0.0, 1.0), 0.72))
            : mix(uMid, uBottom, pow(clamp(-h, 0.0, 1.0), 0.8));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const dome = new THREE.Mesh(geo, mat);
    this.scene.add(dome);
  }

  private initRipplePool(size: number) {
    const geo = new THREE.RingGeometry(0.92, 1.06, 40);
    for (let i = 0; i < size; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.ripplePool.push({ mesh, mat, active: false, age: 0, maxScale: 3.4 });
    }
  }

  notifySpike(neuronId: string, isInhibitory: boolean) {
    const built = this.neurons.get(neuronId);
    if (!built) return;
    const slot = this.ripplePool.find((r) => !r.active) ?? this.ripplePool[0];
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxScale = 2.6 * built.baseScale + 1.1;
    slot.mesh.position.copy(built.group.position);
    slot.mesh.lookAt(this.camera.position);
    slot.mesh.scale.setScalar(built.baseScale * 0.9);
    slot.mat.color.set(isInhibitory ? '#2dd4bf' : '#fbbf24');
    slot.mat.opacity = 0.68;
    slot.mesh.visible = true;
  }

  setAutoRotate(enabled: boolean) {
    this.controls.autoRotate = enabled && !this.isSoftwareGl;
    this.controls.autoRotateSpeed = 0.65;
  }

  captureScreenshot(): string {
    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    return this.renderer.domElement.toDataURL('image/png');
  }

  private updatePointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos.set(e.clientX, e.clientY);
  };

  private handlePointerUp = (e: PointerEvent) => {
    // Only treat as click if pointer didn't drag to orbit
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 36) return;

    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
    if (hits.length > 0) {
      const neuronId = hits[0].object.userData?.neuronId as string | undefined;
      if (neuronId) {
        this.engine.setSelectedNeuron(neuronId);
        this.engine.stimulateNeuron(neuronId, 38);
        this.callbacks.onNeuronSelected(neuronId);
      }
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastHoverCheck < 55) return;
    this.lastHoverCheck = now;

    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
    if (hits.length > 0) {
      this.hoveredNeuronId = (hits[0].object.userData?.neuronId as string | undefined) ?? null;
      this.renderer.domElement.style.cursor = 'pointer';
    } else {
      this.hoveredNeuronId = null;
      this.renderer.domElement.style.cursor = 'grab';
    }
  };

  setViewMode(mode: ViewMode) {
    this.viewMode = mode;
    if (mode === 'pov') {
      this.startPov(this.pov.routeId);
      return;
    }
    this.pov.active = false;
    this.povBeacon.group.visible = false;
    this.povHeadlight.intensity = 0;
    this.controls.enabled = true;
    const preset = this.presets[mode];
    if (preset) {
      this.camTransition.pos.copy(preset.position);
      this.camTransition.target.copy(preset.target);
      this.camTransition.active = true;
    }
    if (mode !== 'neurone') {
      this.explodeTarget = 0;
    }
    if (mode === 'neurone') {
      this.engine.setSelectedNeuron('n-hero');
    }
    this.emitPovSnapshot();
  }

  startPov(routeId: PovRouteId = this.pov.routeId) {
    this.viewMode = 'pov';
    this.pov.active = true;
    this.pov.routeId = routeId;
    this.pov.segmentIndex = 0;
    this.pov.segmentT = 0;
    this.pov.playing = true;
    this.pov.completed = false;
    this.pov.originTriggeredSeg = -1;
    this.pov.arrivalTriggeredSeg = -1;
    this.pov.initializedCam = false;
    this.explodeTarget = 0;
    this.camTransition.active = false;
    this.controls.enabled = false;
    this.controls.autoRotate = false;
    const first = POV_ROUTE_BY_ID[routeId].segments[0];
    if (first) {
      this.engine.triggerPovNeuron(first.fromId);
      this.pov.originTriggeredSeg = 0;
    }
    this.emitPovSnapshot();
  }

  togglePovPlaying() {
    if (!this.pov.active) return;
    if (this.pov.completed) {
      this.restartPov();
      return;
    }
    this.pov.playing = !this.pov.playing;
    this.emitPovSnapshot();
  }

  restartPov() {
    if (!this.pov.active) {
      this.startPov(this.pov.routeId);
      return;
    }
    this.pov.segmentIndex = 0;
    this.pov.segmentT = 0;
    this.pov.completed = false;
    this.pov.playing = true;
    this.pov.originTriggeredSeg = -1;
    this.pov.arrivalTriggeredSeg = -1;
    const first = POV_ROUTE_BY_ID[this.pov.routeId].segments[0];
    if (first) {
      this.engine.triggerPovNeuron(first.fromId);
      this.pov.originTriggeredSeg = 0;
    }
    this.emitPovSnapshot();
  }

  setPovSpeed(speed: number) {
    this.pov.speed = THREE.MathUtils.clamp(speed, 0.2, 1.25);
    this.emitPovSnapshot();
  }

  setPovLoop(loop: boolean) {
    this.pov.loop = loop;
    this.emitPovSnapshot();
  }

  exitPov(nextMode: ViewMode = 'rete') {
    this.setViewMode(nextMode);
  }

  getPovSnapshot(): PovSnapshot {
    const route = POV_ROUTE_BY_ID[this.pov.routeId];
    const seg = route.segments[this.pov.segmentIndex] ?? route.segments[0];
    const count = route.segments.length;
    const totalProgress = this.pov.completed
      ? 1
      : Math.min(1, (this.pov.segmentIndex + this.pov.segmentT) / Math.max(1, count));
    return {
      active: this.pov.active,
      routeId: route.id,
      routeTitle: route.title,
      segmentIndex: this.pov.segmentIndex,
      segmentCount: count,
      segmentLabel: seg.label,
      fromId: seg.fromId,
      toId: seg.toId,
      synapseId: seg.synapseId,
      synapseType: seg.type,
      stageKind: this.pov.stageKind,
      stageTitle: this.pov.stageTitle,
      stageDescription: this.pov.stageDescription,
      segmentProgress: this.pov.segmentT,
      totalProgress,
      playing: this.pov.playing,
      loop: this.pov.loop,
      speed: this.pov.speed,
      completed: this.pov.completed,
    };
  }

  private emitPovSnapshot() {
    this.callbacks.onPovUpdate(this.getPovSnapshot());
  }

  setNeurotransmitter(id: NeurotransmitterId) {
    this.activeNeurotransmitter = id;
    const nt = NEUROTRANSMITTER_BY_ID[id];
    _cNtPrimary.set(nt.primaryColor);
    _cNtVesicle.set(nt.vesicleColor);
    _cNtGlow.set(nt.glowColor);
    if (this.focalSynapse?.cleftAssembly) {
      const ca = this.focalSynapse.cleftAssembly;
      ca.vesicleMat.color.copy(_cNtVesicle);
      ca.vesicleMat.emissive.copy(_cNtPrimary);
      ca.moleculeMat.color.copy(_cNtGlow);
      ca.moleculeMat.emissive.copy(_cNtPrimary);
      ca.dockingRingMat.color.copy(_cNtPrimary);
      ca.dockingRingMat.emissive.copy(_cNtPrimary);
      ca.psdBandMat.emissive.copy(_cNtPrimary);
      ca.ionsNaMat.color.set(nt.effectorAColor);
      ca.ionsCaMat.color.set(nt.effectorBColor);
      for (const rec of ca.receptors) {
        rec.haloMat.color.copy(_cNtGlow);
      }
    }
    this.triggerNeurotransmitterBurst();
    this.emitCleftSnapshot();
  }

  setReuptakeBlocked(blocked: boolean) {
    this.manualReuptakeBlock = blocked;
    this.emitCleftSnapshot();
  }

  triggerNeurotransmitterBurst() {
    this.cleftExcitation = 1.0;
    const ca = this.focalSynapse?.cleftAssembly;
    if (!ca) return;
    // Push a dramatic volley of vesicles straight into fusion & release molecules into the cleft
    for (let i = 0; i < ca.vesiclePhases.length; i += 2) {
      if (ca.vesiclePhases[i] < 0.6) {
        ca.vesiclePhases[i] = 0.62 + (i % 4) * 0.05;
      }
    }
    for (let i = 0; i < ca.molStates.length; i += 2) {
      if (ca.molStates[i] === 2) {
        ca.molStates[i] = 0;
        ca.molTimers[i] = 0;
        ca.molPositions[i * 3] = ca.molSeeds[i * 3] * 0.35;
        ca.molPositions[i * 3 + 1] = 0.13;
        ca.molPositions[i * 3 + 2] = ca.molSeeds[i * 3 + 1] * 0.35;
      }
    }
    this.emitCleftSnapshot();
  }

  private isReuptakeBlocked(): boolean {
    return (
      this.manualReuptakeBlock ||
      (this.activeNeurotransmitter === 'serotonina' && this.engine.activeClinicalId === 'ssri')
    );
  }

  getCleftTelemetry(): SynapticCleftTelemetry {
    return {
      neurotransmitterId: this.activeNeurotransmitter,
      boundReceptors: this.cleftBoundCount,
      totalReceptors: this.focalSynapse?.cleftAssembly?.receptors.length ?? 12,
      cleftConcentration: Math.round(THREE.MathUtils.clamp(this.cleftConcentration, 0, 1) * 100),
      vesiclesFusing: this.cleftFusingCount,
      totalFused: this.totalVesiclesFused,
      reuptakeBlocked: this.isReuptakeBlocked(),
    };
  }

  private emitCleftSnapshot() {
    this.callbacks.onCleftUpdate(this.getCleftTelemetry());
  }

  setShowLabels(show: boolean) {
    this.showLabels = show;
  }

  setDockOpen(open: boolean) {
    this.dockOpen = open;
  }

  setExplode(amount: number) {
    this.explodeTarget = THREE.MathUtils.clamp(amount, 0, 1);
  }

  resetCamera() {
    this.setViewMode(this.viewMode);
  }

  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w, h);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 6);
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    // 1. Advance biophysical simulation
    this.engine.step(dt);

    // 2. Smoothly damp exploded anatomy factor
    this.explodeCurrent = THREE.MathUtils.damp(this.explodeCurrent, this.explodeTarget, 5.5, dt);

    // 3. Smooth FOV & camera control (POV signal ride vs OrbitControls)
    const targetFov = this.pov.active ? 58 : 50;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 4.5, dt);
      this.camera.updateProjectionMatrix();
    }

    if (this.pov.active) {
      this.updatePovFlight(dt, now * 0.001);
    } else {
      if (this.camTransition.active) {
        const k = 1 - Math.exp(-4.2 * dt);
        this.camera.position.lerp(this.camTransition.pos, k);
        this.controls.target.lerp(this.camTransition.target, k);
        if (
          this.camera.position.distanceTo(this.camTransition.pos) < 0.04 &&
          this.controls.target.distanceTo(this.camTransition.target) < 0.04
        ) {
          this.camTransition.active = false;
        }
      }
      this.controls.update();
    }

    // 4. Sync 3D visuals with simulation state
    this.syncVisuals(dt, now * 0.001);

    // 5. Render (EffectComposer on GPU, direct render on software WebGL)
    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    // 6. Throttled state snapshot, POV readout & projected 3D DOM labels
    if (now - this.lastSnapshotTime > 85) {
      this.lastSnapshotTime = now;
      this.callbacks.onSnapshot(this.engine.getSnapshot());
    }
    if (this.pov.active && now - this.lastPovEmit > 75) {
      this.lastPovEmit = now;
      this.emitPovSnapshot();
    }
    if ((this.viewMode === 'sinapsi' || this.viewMode === 'pov') && now - this.lastCleftEmit > 100) {
      this.lastCleftEmit = now;
      this.emitCleftSnapshot();
    }
    if (now - this.lastLabelTime > 48) {
      this.lastLabelTime = now;
      this.updateProjectedLabels();
    }

    // 7. Schedule next frame
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private syncVisuals(dt: number, elapsed: number) {
    const myelination = this.engine.params.myelination;

    // Subtle biological breathing drift of extracellular dust
    this.dustPoints.rotation.y = elapsed * 0.012;
    this.bgNodesGroup.rotation.y = Math.sin(elapsed * 0.04) * 0.03;

    // Track node flash intensities per synapse from active pulses
    const nodeFlashMap = new Map<string, number>();
    for (const p of this.engine.pulses) {
      const syn = this.synapses.get(p.synapseId);
      if (!syn) continue;
      for (let i = 0; i < syn.nodePositions.length; i++) {
        const distT = Math.abs(p.progress - syn.nodePositions[i].t);
        if (distT < 0.08) {
          const strength = 1 - distT / 0.08;
          const key = `${p.synapseId}:${i}`;
          nodeFlashMap.set(key, Math.max(nodeFlashMap.get(key) ?? 0, strength));
        }
      }
      if (syn.config.isFocal && p.progress > 0.72) {
        this.cleftExcitation = Math.min(1, this.cleftExcitation + dt * 5.2);
      }
    }
    this.cleftExcitation = Math.max(0, this.cleftExcitation - dt * 1.15);

    // Update neuron somas, selection halos, and exploded anatomy
    for (const nState of this.engine.neurons) {
      const built = this.neurons.get(nState.id);
      if (!built) continue;
      const isExc = nState.type === 'excitatory';
      const g = THREE.MathUtils.clamp(nState.glow, 0, 1);

      if (isExc) {
        built.somaMaterial.color.copy(_cExcRest).lerp(_cExcSpike, g * 0.65);
        built.somaMaterial.emissive.copy(_cExcEmRest).lerp(_cExcEmSpike, g);
      } else {
        built.somaMaterial.color.copy(_cInhRest).lerp(_cInhSpike, g * 0.65);
        built.somaMaterial.emissive.copy(_cInhEmRest).lerp(_cInhEmSpike, g);
      }
      built.somaMaterial.emissiveIntensity = 0.4 + g * 2.1;

      // Subtle physiological soma swell on spike peak
      const swell = 1 + g * 0.055;
      built.somaMesh.scale.setScalar(swell);

      // Selection / hover halo ring (always faces camera softly with a crisp breathing pulse)
      const selected = nState.id === this.engine.selectedNeuronId;
      const hovered = nState.id === this.hoveredNeuronId;
      built.selectionRing.visible = selected || hovered;
      if (selected || hovered) {
        built.selectionRing.lookAt(this.camera.position);
        const breath = selected ? 1.0 + Math.sin(elapsed * 2.8) * 0.065 + g * 0.14 : 0.98;
        built.selectionRing.scale.setScalar(breath);
        const rMat = built.selectionRing.material as THREE.MeshBasicMaterial;
        rMat.color.copy(isExc ? _cLtp : _cInhSpike);
        rMat.opacity = selected ? 0.68 + g * 0.28 : 0.36;
      }

      // Subtle organic floating drift on astrocytes (updated only once per neuron loop guard below)

      // Local dendritic EPSP (amber) / IPSP (teal) heatmap & hotspot flare
      const synFlash = THREE.MathUtils.clamp(nState.synapticFlash, 0, 1);
      const isPositive = nState.synapticFlashSign >= 0;
      const dBase = isExc ? _cDendExcBase : _cDendInhBase;
      const dTint = isPositive ? _cEpsp : _cIpsp;
      built.dendriteMaterial.emissive.copy(dBase).lerp(dTint, synFlash * 0.85 + g * 0.25);
      built.dendriteMaterial.emissiveIntensity = 0.28 + synFlash * 1.45 + g * 0.55;

      for (let h = 0; h < built.hotspotSprites.length; h++) {
        const hs = built.hotspotSprites[h];
        const wave = Math.max(0, synFlash - Math.abs(synFlash - (1 - hs.branchT * 0.5)) * 0.65);
        hs.mat.color.copy(dTint);
        hs.mat.opacity = Math.min(0.75, wave * 0.72 + g * 0.12);
        const sScale = built.baseScale * (0.58 + wave * 0.55);
        hs.sprite.scale.setScalar(sScale);
      }

      // Exploded anatomy strictly on hero neuron for crystal-clear intracellular inspection
      const exp = nState.id === 'n-hero' ? this.explodeCurrent : 0;
      built.nucleusGroup.position.set(0, exp * 2.15, exp * 1.35);
      built.organellesGroup.position.set(-exp * 1.35, -exp * 1.15, exp * 1.2);
      built.dendriteGroup.position.set(0, exp * 1.65, 0);
      built.somaMaterial.opacity = THREE.MathUtils.lerp(
        this.isSoftwareGl ? 0.86 : 0.82,
        0.34,
        exp,
      );
    }

    // Gentle living micro-tissue breathing drift on star-shaped astrocytes
    for (let i = 0; i < this.astrocyteTissue.astrocytes.length; i++) {
      const a = this.astrocyteTissue.astrocytes[i];
      a.rotation.y = Math.sin(elapsed * 0.11 + i * 1.4) * 0.08;
      a.rotation.x = Math.cos(elapsed * 0.09 + i * 1.9) * 0.05;
    }

    // Update translucent brain envelope & six live fMRI-style functional lobes (fade out inside macro views, subtle shell in POV)
    const targetBrainFade =
      this.viewMode === 'neurone' || this.viewMode === 'sinapsi'
        ? 0
        : this.viewMode === 'pov'
          ? 0.28
          : 1;
    this.brainFade += (targetBrainFade - this.brainFade) * Math.min(1, dt * 4.5);
    this.brainEnvelope.update(
      elapsed,
      this.brainFade,
      (id) => this.engine.getNeuron(id)?.glow ?? 0,
    );

    // Animate pooled expanding soma firing ripple rings
    for (let i = 0; i < this.ripplePool.length; i++) {
      const r = this.ripplePool[i];
      if (!r.active) continue;
      r.age += dt;
      const u = r.age / 0.85;
      if (u >= 1) {
        r.active = false;
        r.mesh.visible = false;
      } else {
        const ease = 1 - Math.pow(1 - u, 2.5);
        r.mesh.scale.setScalar(0.85 + ease * r.maxScale);
        r.mesh.lookAt(this.camera.position);
        r.mat.opacity = (1 - u) * 0.55;
      }
    }

    // Group active pulse progress coordinates per synapse for GLSL depolarization wave sleeve
    const synPulsesMap = new Map<string, number[]>();
    for (const p of this.engine.pulses) {
      let arr = synPulsesMap.get(p.synapseId);
      if (!arr) {
        arr = [];
        synPulsesMap.set(p.synapseId, arr);
      }
      if (arr.length < 3) arr.push(p.progress);
    }

    // Update synapses (myelin visibility/thickness, saltatory nodes, wave sleeve, and live STDP weight visuals!)
    for (const synState of this.engine.synapses) {
      const built = this.synapses.get(synState.id);
      if (!built) continue;

      const ratio = synState.weight / synState.baseWeight; // >1 strengthened, <1 weakened
      const isExc = synState.type === 'excitatory';
      const baseEm = isExc ? _cAxonExcBase : _cAxonInhBase;

      // Sync traveling depolarization wave shader uniforms
      const pList = synPulsesMap.get(synState.id);
      const u = built.waveMaterial.uniforms;
      u.uTime.value = elapsed;
      u.uStrength.value = THREE.MathUtils.clamp(ratio * 0.95 + synState.deltaFlash * 1.4, 0.35, 2.2);
      u.uPulse0.value = pList && pList.length > 0 ? pList[0] : -1.0;
      u.uPulse1.value = pList && pList.length > 1 ? pList[1] : -1.0;
      u.uPulse2.value = pList && pList.length > 2 ? pList[2] : -1.0;

      // Color blend: base -> radiant gold on LTP flash, or cool cerulean on LTD flash
      _tmpColor.copy(baseEm);
      if (synState.deltaFlash > 0.02) {
        const flashColor = synState.lastDelta >= 0 ? _cLtp : _cLtd;
        _tmpColor.lerp(flashColor, synState.deltaFlash * 0.92);
        u.uColor.value.copy(flashColor);
      } else {
        u.uColor.value.set(isExc ? '#fbbf24' : '#2dd4bf');
      }
      built.axonMaterial.emissive.copy(_tmpColor);
      built.axonMaterial.emissiveIntensity =
        0.24 + (ratio - 0.5) * 0.55 + synState.deltaFlash * 1.9;

      // Bouton scales slightly with synaptic strength (real structural plasticity cue!)
      const bScale = THREE.MathUtils.clamp(0.76 + ratio * 0.28, 0.72, 1.48);
      built.boutonMesh.scale.setScalar(bScale);
      built.boutonMaterial.emissive.copy(_tmpColor);
      built.boutonMaterial.emissiveIntensity = 0.22 + (ratio - 0.5) * 0.45 + synState.deltaFlash * 1.6;

      // Myelin sheaths react dynamically to Myelination slider
      const mScale = 0.25 + myelination * 0.82;
      const mVisible = myelination > 0.04;
      for (let i = 0; i < built.myelinMeshes.length; i++) {
        const mesh = built.myelinMeshes[i];
        mesh.visible = mVisible;
        mesh.scale.set(mScale, 0.65 + myelination * 0.35, mScale);
        built.myelinMaterials[i].opacity = 0.16 + myelination * 0.74;

        // Gently separate myelin segments outward when exploding hero neuron
        if (synState.from === 'n-hero') {
          const baseT = (mesh.userData.baseT as number) ?? 0.5;
          built.curve.getPointAt(baseT, _vec3);
          mesh.position.copy(_vec3);
          if (this.explodeCurrent > 0.002) {
            mesh.position.add(
              _vec3b.set(
                0,
                Math.sin(i * 1.7) * this.explodeCurrent * 1.0,
                Math.cos(i * 1.4) * this.explodeCurrent * 0.85,
              ),
            );
          }
        }
      }

      // Nodes of Ranvier flash brightly during saltatory impulse jump
      for (let i = 0; i < built.nodeMaterials.length; i++) {
        const flash = nodeFlashMap.get(`${synState.id}:${i}`) ?? 0;
        const nMat = built.nodeMaterials[i];
        nMat.emissive.copy(_cNodeBase).lerp(_cNodePeak, flash);
        nMat.emissiveIntensity = 0.32 + flash * 2.4 + (1 - myelination) * 0.15;
      }

      // Animate advanced macro synaptic cleft: vesicles -> fusion/exocytosis -> NT molecules -> receptor docking/opening -> ion cascade -> reuptake!
      if (built.cleftAssembly) {
        const ca = built.cleftAssembly;
        const nt = NEUROTRANSMITTER_BY_ID[this.activeNeurotransmitter];
        _cNtPrimary.set(nt.primaryColor);
        _cNtGlow.set(nt.glowColor);
        const blocked = this.isReuptakeBlocked();
        const excit = this.cleftExcitation;

        // 1. Docked translucent lipid vesicles descending to SNARE rim and flattening during exocytosis
        const vSpeed = (0.14 + excit * 0.62) * nt.releaseSpeed;
        const vCount = ca.vesiclePhases.length;
        let fusingNow = 0;
        for (let i = 0; i < vCount; i++) {
          const prevPh = ca.vesiclePhases[i];
          const ph = (prevPh + dt * vSpeed * (0.72 + (i % 5) * 0.11)) % 1;
          ca.vesiclePhases[i] = ph;
          if (ph < prevPh) ca.vesicleFusedFlags[i] = 0;

          const sx = ca.vesicleSeeds[i * 3];
          const sz = ca.vesicleSeeds[i * 3 + 2];

          if (ph < 0.72) {
            // Descending from presynaptic reserve pool down to active zone
            const u = ph / 0.72;
            const y = THREE.MathUtils.lerp(-0.26, 0.11, u * u);
            const pull = 1 - u * 0.18;
            _dummy.position.set(sx * pull + Math.sin(elapsed * 2.1 + i) * 0.015, y, sz * pull);
            _dummy.scale.setScalar(0.86 + excit * 0.16);
          } else {
            // Exocytosis fusion: vesicle flattens wide against presynaptic membrane releasing NT cargo
            fusingNow += 1;
            if (ca.vesicleFusedFlags[i] === 0) {
              ca.vesicleFusedFlags[i] = 1;
              this.totalVesiclesFused += 1;
            }
            const fu = (ph - 0.72) / 0.28;
            const y = 0.11 + fu * 0.028;
            const wide = 1.0 + fu * 0.55;
            const flat = Math.max(0.18, 1.0 - fu * 0.85);
            _dummy.position.set(sx * 0.85, y, sz * 0.85);
            _dummy.scale.set(wide, flat, wide);
          }
          _dummy.rotation.set(0, 0, 0);
          _dummy.updateMatrix();
          ca.vesicles.setMatrixAt(i, _dummy.matrix);
        }
        ca.vesicles.instanceMatrix.needsUpdate = true;
        this.cleftFusingCount = fusingNow;

        // 2. Free neurotransmitter molecules: 0 = release/diffuse, 1 = bind receptor, 2 = reuptake to transporter
        _recOccCount.fill(0);
        const molCount = ca.molStates.length;
        let inCleftCount = 0;
        const recCount = ca.receptors.length;

        for (let i = 0; i < molCount; i++) {
          let state = ca.molStates[i];
          let timer = ca.molTimers[i];
          const targetIdx = ca.molTargets[i] % recCount;
          const rec = ca.receptors[targetIdx];
          const rx = rec.pos.x;
          const ry = rec.pos.y;
          const rz = rec.pos.z;
          const seedX = ca.molSeeds[i * 3];
          const seedZ = ca.molSeeds[i * 3 + 1];
          const seedR = ca.molSeeds[i * 3 + 2];

          const px = ca.molPositions[i * 3];
          const py = ca.molPositions[i * 3 + 1];
          const pz = ca.molPositions[i * 3 + 2];

          let nx = px;
          let ny = py;
          let nz = pz;
          let mScale = 0.92;

          if (state === 0) {
            // Released from vesicle fusion pore -> diffuse swiftly across synaptic cleft toward receptor pocket
            inCleftCount += 1;
            const moveRate = (0.48 + excit * 0.95) * nt.releaseSpeed * (0.75 + seedR * 0.45);
            timer += dt * moveRate;
            const k = Math.min(1, timer);
            const swirl = Math.sin(k * Math.PI) * 0.08;
            nx = THREE.MathUtils.lerp(seedX * 0.55, rx, k) + Math.cos(elapsed * 4.2 + i) * swirl;
            ny = THREE.MathUtils.lerp(0.14, ry, k);
            nz = THREE.MathUtils.lerp(seedZ * 0.55, rz, k) + Math.sin(elapsed * 3.8 + i) * swirl;
            mScale = 0.8 + k * 0.35;

            if (timer >= 1.0) {
              state = 1;
              timer = 0;
            }
          } else if (state === 1) {
            // Bound tightly inside the postsynaptic receptor binding site (lingers much longer when reuptake blocked!)
            inCleftCount += 1;
            _recOccCount[targetIdx] += 1;
            const holdMult = blocked ? 0.36 : 1.0;
            timer += dt * (holdMult / nt.bindDurationSec) * (0.75 + seedR * 0.5);
            nx = rx + Math.sin(elapsed * 7.5 + i) * 0.008;
            ny = ry + Math.cos(elapsed * 6.8 + i) * 0.006;
            nz = rz + Math.cos(elapsed * 7.2 + i) * 0.008;
            mScale = 1.25;

            if (timer >= 1.0) {
              state = 2;
              timer = 0;
            }
          } else {
            // Returning toward presynaptic reuptake transporter (EAAT / DAT / SERT) — or trapped if blocked!
            const tr = ca.transporterPositions[i % ca.transporterPositions.length];
            if (blocked) {
              // Trapped in the synaptic cleft hovering near outer rim (visual SSRI / reuptake blockade!)
              inCleftCount += 1;
              timer += dt * 0.28;
              nx = THREE.MathUtils.lerp(px, seedX * 1.15 + Math.sin(elapsed * 1.9 + i) * 0.06, Math.min(1, dt * 2.5));
              ny = THREE.MathUtils.lerp(py, 0.34 + Math.cos(elapsed * 2.3 + i) * 0.09, Math.min(1, dt * 2.5));
              nz = THREE.MathUtils.lerp(pz, seedZ * 1.15 + Math.cos(elapsed * 1.7 + i) * 0.06, Math.min(1, dt * 2.5));
              mScale = 0.95;
              if (timer >= 1.0) {
                state = 0;
                timer = 0.2;
                ca.molTargets[i] = (targetIdx + 3 + (i % 5)) % recCount;
              }
            } else {
              const rate = (0.38 + nt.reuptakeStrength * 0.52) * (0.7 + seedR * 0.55);
              timer += dt * rate;
              const u = Math.min(1, timer);
              nx = THREE.MathUtils.lerp(rx, tr.x, u);
              ny = THREE.MathUtils.lerp(ry, tr.y, u) + Math.sin(u * Math.PI) * 0.05;
              nz = THREE.MathUtils.lerp(rz, tr.z, u);
              mScale = u > 0.85 ? (1 - u) * 6.0 : 0.88;
              if (u >= 1.0) {
                state = 0;
                timer = 0;
                nx = seedX * 0.45;
                ny = 0.12;
                nz = seedZ * 0.45;
                ca.molTargets[i] = (targetIdx + 1 + (i % 7)) % recCount;
              }
            }
          }

          ca.molStates[i] = state;
          ca.molTimers[i] = timer;
          ca.molPositions[i * 3] = nx;
          ca.molPositions[i * 3 + 1] = ny;
          ca.molPositions[i * 3 + 2] = nz;

          _dummy.position.set(nx, ny, nz);
          _dummy.scale.setScalar(Math.max(0.05, mScale));
          _dummy.rotation.set(elapsed * 1.5 + i, elapsed * 1.1, 0);
          _dummy.updateMatrix();
          ca.molecules.setMatrixAt(i, _dummy.matrix);
        }
        ca.molecules.instanceMatrix.needsUpdate = true;

        // 3. Articulated receptors open their binding lobes & illuminate individually when occupied
        let boundNow = 0;
        for (let r = 0; r < recCount; r++) {
          const rec = ca.receptors[r];
          const targetOcc = _recOccCount[r] > 0 ? 1 : 0;
          rec.occupancy = THREE.MathUtils.damp(rec.occupancy, targetOcc, 7.5, dt);
          if (rec.occupancy > 0.35) boundNow += 1;

          // Physical conformational gating: extracellular lobes hinge open outward
          const open = rec.occupancy;
          rec.leftLobe.position.x = -0.026 - open * 0.014;
          rec.leftLobe.rotation.z = open * 0.48;
          rec.rightLobe.position.x = 0.026 + open * 0.014;
          rec.rightLobe.rotation.z = -open * 0.48;

          rec.mat.emissive.copy(_cNtBaseRec).lerp(_cNtPrimary, open * 0.94);
          rec.mat.emissiveIntensity = 0.38 + open * 2.15;
          rec.haloMat.color.copy(_cNtGlow);
          rec.haloMat.opacity = 0.08 + open * 0.82;
        }
        this.cleftBoundCount = boundNow;
        this.cleftConcentration = inCleftCount / molCount;

        // Presynaptic reuptake transporters highlight amber/ntColor when pumping, rose when blocked!
        ca.transporterMat.emissive.copy(blocked ? _cBlocked : _cNtPrimary);
        ca.transporterMat.emissiveIntensity = blocked ? 1.15 : 0.35 + excit * 0.55;

        // 4. Effector ions / second messengers stream inward proportional to bound receptors!
        const boundRatio = boundNow / recCount;
        const ionSpeed = 0.22 + boundRatio * 1.45 + excit * 0.65;
        const naCount = ca.ionsNa.count;
        const caCount = ca.ionsCa.count;
        const ionVis = 0.28 + boundRatio * 0.85;
        for (let i = 0; i < naCount + caCount; i++) {
          ca.ionPhases[i] = (ca.ionPhases[i] + dt * ionSpeed * (0.7 + (i % 4) * 0.14)) % 1;
          const ph = ca.ionPhases[i];
          const srcRec = ca.receptors[i % recCount];
          // Start right inside each receptor pore mouth and funnel into spine neck
          const sx = THREE.MathUtils.lerp(srcRec.pos.x, ca.ionSeeds[i * 2] * 0.35, ph);
          const sz = THREE.MathUtils.lerp(srcRec.pos.z, ca.ionSeeds[i * 2 + 1] * 0.35, ph);
          const y = 0.58 + ph * 0.92;
          _dummy.position.set(
            sx + Math.cos(elapsed * 3.2 + i) * 0.014,
            y,
            sz + Math.sin(elapsed * 3.0 + i) * 0.014,
          );
          const sc = ph > 0.85 ? (1 - ph) * 6.0 : ionVis;
          _dummy.scale.setScalar(Math.max(0.04, sc));
          _dummy.rotation.set(elapsed * 2 + i, elapsed * 1.5, 0);
          _dummy.updateMatrix();
          if (i < naCount) ca.ionsNa.setMatrixAt(i, _dummy.matrix);
          else ca.ionsCa.setMatrixAt(i - naCount, _dummy.matrix);
        }
        ca.ionsNa.instanceMatrix.needsUpdate = true;
        ca.ionsCa.instanceMatrix.needsUpdate = true;

        ca.dockingRingMat.emissiveIntensity = 0.5 + excit * 1.9 + fusingNow * 0.15;
        ca.psdBandMat.emissive.copy(_cNtPrimary);
        ca.psdBandMat.emissiveIntensity = 0.2 + boundRatio * 1.1;
        ca.spineGlowMat.emissive.copy(_cDendExcBase).lerp(_cNtPrimary, boundRatio * 0.52 + excit * 0.28);
        ca.spineGlowMat.emissiveIntensity = 0.32 + boundRatio * 1.15 + excit * 0.45;
      }
    }

    // Update traveling action potential pulse pool & luminous comet trails
    const pulses = this.engine.pulses;
    for (let i = 0; i < this.pulsePool.length; i++) {
      const pv = this.pulsePool[i];
      if (i >= pulses.length) {
        pv.group.visible = false;
        for (let t = 0; t < pv.trail.length; t++) pv.trail[t].sprite.visible = false;
        continue;
      }
      const p = pulses[i];
      const syn = this.synapses.get(p.synapseId);
      if (!syn) {
        pv.group.visible = false;
        for (let t = 0; t < pv.trail.length; t++) pv.trail[t].sprite.visible = false;
        continue;
      }

      // When myelinated, visually emphasize saltatory jumping rhythm!
      let visualT = p.progress;
      if (syn.config.myelinated && myelination > 0.45) {
        const steps = Math.max(3, syn.nodePositions.length + 1);
        const sPos = visualT * steps;
        const idx = Math.floor(sPos);
        const frac = sPos - idx;
        // Fast leap across internode, brief crisp pause at Node of Ranvier
        const eased = Math.pow(frac, 0.62);
        visualT = Math.min(1, (idx + eased) / steps);
      }

      const clampedT = THREE.MathUtils.clamp(visualT, 0, 1);
      syn.curve.getPointAt(clampedT, _vec3);
      pv.group.position.copy(_vec3);
      pv.group.visible = true;

      const isExc = p.type === 'excitatory';
      const wScale = THREE.MathUtils.clamp(0.75 + (p.weight / 1.0) * 0.42, 0.65, 1.55);
      pv.core.scale.setScalar(wScale);
      pv.halo.scale.setScalar(wScale * 1.24);
      pv.coreMat.color.set(isExc ? '#fff6d1' : '#ccfbf1');
      pv.haloMat.color.set(isExc ? '#f59e0b' : '#2dd4bf');
      pv.haloMat.opacity = THREE.MathUtils.clamp(0.66 + wScale * 0.28, 0.52, 1.0);

      // Update tapered 3-node luminous comet tail behind the moving spike
      const tailLag0 = 0.032;
      const tailLagStep = 0.036;
      for (let t = 0; t < pv.trail.length; t++) {
        const tr = pv.trail[t];
        const backT = clampedT - (tailLag0 + t * tailLagStep);
        if (backT <= 0.005) {
          tr.sprite.visible = false;
          continue;
        }
        syn.curve.getPointAt(backT, _vec3b);
        tr.sprite.position.copy(_vec3b);
        const falloff = t === 0 ? 0.96 : t === 1 ? 0.72 : 0.48;
        const opacity = t === 0 ? 0.48 : t === 1 ? 0.28 : 0.13;
        tr.sprite.scale.setScalar(wScale * falloff);
        tr.mat.color.set(isExc ? '#fbbf24' : '#2dd4bf');
        tr.mat.opacity = opacity;
        tr.sprite.visible = true;
      }
    }
  }

  private projectToScreen(worldPos: THREE.Vector3): { x: number; y: number; visible: boolean } {
    _vec3.copy(worldPos).project(this.camera);
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const inFront = _vec3.z > -1 && _vec3.z < 1;
    const x = (_vec3.x * 0.5 + 0.5) * w;
    const y = (-_vec3.y * 0.5 + 0.5) * h;
    const inBounds = x > 40 && x < w - 40 && y > 40 && y < h - 110;
    return { x, y, visible: inFront && inBounds };
  }

  private updateProjectedLabels() {
    if (!this.showLabels) {
      this.callbacks.onLabels([]);
      return;
    }

    const labels: ProjectedLabel[] = [];
    const hero = this.neurons.get('n-hero');

    if (
      this.viewMode === 'rete' ||
      this.viewMode === 'apprendimento' ||
      this.viewMode === 'simulazioni' ||
      this.viewMode === 'clinica'
    ) {
      // Subtle outer functional brain region labels with real-time activation %
      if (
        this.viewMode === 'rete' ||
        this.viewMode === 'simulazioni' ||
        this.viewMode === 'clinica'
      ) {
        for (const reg of this.brainEnvelope.regions) {
          const p = this.projectToScreen(reg.anchorPos);
          labels.push({
            id: reg.id,
            title: reg.label,
            detail: `${Math.round(reg.activity * 100)}% attivo`,
            x: p.x,
            y: p.y,
            visible: p.visible,
            accent: reg.accent,
          });
        }
      }

      const ids =
        this.viewMode === 'apprendimento'
          ? ['n-d1', 'n-a', 'n-b', 'n-c', 'n-v1', 'n-hero', 'n-h4', 'n-inh1', 'n-inh3', 'n-cb1', 'n-cb2', 'n-bs1', 'n-out1', 'n-out2', 'n-out3']
          : ['n-a', 'n-hero', 'n-inh1', 'n-out1'];
      for (const id of ids) {
        const b = this.neurons.get(id);
        const st = this.engine.getNeuron(id);
        if (!b || !st) continue;
        _vec3b.copy(b.group.position).add(new THREE.Vector3(0, 1.55 * b.baseScale, 0));
        const p = this.projectToScreen(_vec3b);
        labels.push({
          id,
          title:
            this.viewMode === 'apprendimento' && st.inputChannel
              ? `Sensore ${st.inputChannel}`
              : st.shortLabel,
          detail: `${st.voltage.toFixed(0)} mV`,
          x: p.x,
          y: p.y,
          visible: p.visible,
          accent: st.type === 'inhibitory' ? 'teal' : 'amber',
        });
      }
    } else if (this.viewMode === 'neurone' && hero) {
      const items: { id: string; title: string; detail: string; pos: THREE.Vector3; accent: 'amber' | 'teal' | 'slate' }[] = [
        {
          id: 'soma',
          title: 'Corpo del neurone',
          detail: 'Elabora i messaggi',
          pos: hero.group.position.clone().add(new THREE.Vector3(-1.3, 0.2, 0.5)),
          accent: 'slate',
        },
        {
          id: 'nucleus',
          title: 'Centro di comando',
          detail: 'Nucleo cellulare',
          pos: hero.group.position.clone().add(hero.nucleusGroup.position).add(new THREE.Vector3(0.4, 0.65, 0)),
          accent: 'amber',
        },
        {
          id: 'dend',
          title: 'Rami che ascoltano',
          detail: 'Ricevono segnali dai vicini',
          pos: hero.group.position.clone().add(hero.dendriteGroup.position).add(new THREE.Vector3(0.2, 3.6, 0)),
          accent: 'slate',
        },
        {
          id: 'hillock',
          title: 'Punto di partenza',
          detail: 'Da qui scatta l’impulso',
          pos: hero.anchorWorld.hillock,
          accent: 'amber',
        },
      ];
      for (const it of items) {
        const p = this.projectToScreen(it.pos);
        labels.push({
          id: it.id,
          title: it.title,
          detail: it.detail,
          x: p.x,
          y: p.y,
          visible: p.visible,
          accent: it.accent,
        });
      }
    } else if (this.viewMode === 'sinapsi' && this.focalSynapse) {
      const cp = this.focalSynapse.cleftPoint;
      const nt = NEUROTRANSMITTER_BY_ID[this.activeNeurotransmitter];
      const blocked = this.isReuptakeBlocked();
      const items: { id: string; title: string; detail: string; pos: THREE.Vector3; accent: 'amber' | 'teal' | 'slate' }[] = [
        {
          id: 'pre',
          title: 'Bolle di rilascio',
          detail: `Liberano ${nt.shortLabel}`,
          pos: cp.clone().add(new THREE.Vector3(-0.42, -0.34, 0)),
          accent: 'amber',
        },
        {
          id: 'transporter',
          title: 'Pompa di riciclo',
          detail: blocked ? 'Bloccata · resta nello spazio' : 'Recupero attivo',
          pos: cp.clone().add(new THREE.Vector3(0.42, -0.26, 0.25)),
          accent: blocked ? 'amber' : 'slate',
        },
        {
          id: 'post',
          title: 'Porte di ricezione',
          detail: `${this.cleftBoundCount}/12 aperte`,
          pos: cp.clone().add(new THREE.Vector3(0.48, 0.46, 0)),
          accent: 'teal',
        },
        {
          id: 'ions',
          title: 'Energia in ingresso',
          detail: 'Attiva il neurone vicino',
          pos: cp.clone().add(new THREE.Vector3(-0.36, 0.94, 0.25)),
          accent: 'teal',
        },
      ];
      for (const it of items) {
        const p = this.projectToScreen(it.pos);
        labels.push({
          id: it.id,
          title: it.title,
          detail: it.detail,
          x: p.x,
          y: p.y,
          visible: p.visible,
          accent: it.accent,
        });
      }
    } else if (this.viewMode === 'pov' && this.pov.active) {
      const route = POV_ROUTE_BY_ID[this.pov.routeId];
      const seg = route.segments[this.pov.segmentIndex] ?? route.segments[0];
      const fromBuilt = this.neurons.get(seg.fromId);
      const toBuilt = this.neurons.get(seg.toId);
      const fromState = this.engine.getNeuron(seg.fromId);
      const toState = this.engine.getNeuron(seg.toId);
      const syn = this.synapses.get(seg.synapseId);

      if (fromBuilt && fromState && this.pov.segmentT < 0.55) {
        _vec3b.copy(fromBuilt.group.position).add(new THREE.Vector3(0, 1.85 * fromBuilt.baseScale, 0));
        const p = this.projectToScreen(_vec3b);
        labels.push({
          id: 'pov-from',
          title: `Partenza · ${fromState.shortLabel}`,
          detail: `${fromState.voltage.toFixed(0)} mV`,
          x: p.x,
          y: p.y,
          visible: p.visible,
          accent: fromState.type === 'inhibitory' ? 'teal' : 'amber',
        });
      }
      if (toBuilt && toState) {
        _vec3b.copy(toBuilt.group.position).add(new THREE.Vector3(0, 1.9 * toBuilt.baseScale, 0));
        const p = this.projectToScreen(_vec3b);
        labels.push({
          id: 'pov-to',
          title: `Arrivo · ${toState.shortLabel}`,
          detail: `${toState.voltage.toFixed(0)} mV`,
          x: p.x,
          y: p.y,
          visible: p.visible,
          accent: toState.type === 'inhibitory' ? 'teal' : 'amber',
        });
      }
      if (syn && syn.config.isFocal && this.pov.segmentT > 0.45 && this.pov.segmentT < 0.94) {
        const p = this.projectToScreen(syn.cleftPoint);
        labels.push({
          id: 'pov-cleft',
          title: 'Spazio tra i neuroni',
          detail: 'Bolle chimiche e porte',
          x: p.x,
          y: p.y,
          visible: p.visible,
          accent: 'amber',
        });
      }
    }

    // Relax visible labels to prevent overlap, keep clear of the left sidebar, and preserve exact anchor points for leader lines
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const safeLeft = this.dockOpen && w > 640 ? 324 : 24;
    const safeRight = w - 24;
    const safeTop = 78;
    const safeBottom = this.viewMode === 'pov' ? h - 88 : h - 30;
    const labelH = 34;

    const visibleLabels = labels.filter((l) => l.visible);
    for (let i = 0; i < visibleLabels.length; i++) {
      const l = visibleLabels[i];
      l.anchorX = l.x;
      l.anchorY = l.y;
      l.y = l.y - 20;
      const halfW = Math.min(92, Math.max(46, Math.max(l.title.length, l.detail.length) * 3.3 + 12));
      if (l.x - halfW < safeLeft) l.x = safeLeft + halfW;
      if (l.x + halfW > safeRight) l.x = safeRight - halfW;
      if (l.y - labelH < safeTop) l.y = safeTop + labelH;
      if (l.y > safeBottom) l.y = safeBottom;
    }

    // Iterative collision relaxation (vertical separation with gentle horizontal nudge if tight)
    for (let iter = 0; iter < 6; iter++) {
      for (let i = 0; i < visibleLabels.length; i++) {
        const a = visibleLabels[i];
        const aHalfW = Math.min(92, Math.max(46, Math.max(a.title.length, a.detail.length) * 3.3 + 12));
        for (let j = i + 1; j < visibleLabels.length; j++) {
          const b = visibleLabels[j];
          const bHalfW = Math.min(92, Math.max(46, Math.max(b.title.length, b.detail.length) * 3.3 + 12));
          const minDx = aHalfW + bHalfW + 8;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          if (Math.abs(dx) < minDx && Math.abs(dy) < labelH + 6) {
            const pushY = (labelH + 6 - Math.abs(dy)) * 0.55;
            if (dy <= 0) {
              a.y -= pushY;
              b.y += pushY;
            } else {
              a.y += pushY;
              b.y -= pushY;
            }
            if (a.y - labelH < safeTop) a.y = safeTop + labelH;
            if (b.y > safeBottom) b.y = safeBottom;
            if (b.y - labelH < safeTop) b.y = safeTop + labelH;
            if (a.y > safeBottom) a.y = safeBottom;
          }
        }
      }
    }

    this.callbacks.onLabels(labels);
  }

  private updatePovFlight(dt: number, elapsed: number) {
    const route = POV_ROUTE_BY_ID[this.pov.routeId];
    const segCount = route.segments.length;
    const seg = route.segments[this.pov.segmentIndex] ?? route.segments[0];
    const syn = this.synapses.get(seg.synapseId);
    if (!syn) return;

    // Trigger origin neuron glow when entering a segment
    if (this.pov.originTriggeredSeg !== this.pov.segmentIndex) {
      this.pov.originTriggeredSeg = this.pov.segmentIndex;
      this.engine.triggerPovNeuron(seg.fromId);
    }

    // Slow down gracefully inside the synaptic cleft (0.72..0.90) so the user can watch neurotransmitter release
    const inCleftSlow = this.pov.segmentT > 0.70 && this.pov.segmentT < 0.91 ? 0.56 : 1.0;
    const myelinFactor = syn.config.myelinated ? 0.65 + this.engine.params.myelination * 0.45 : 0.78;
    const stepDt = this.pov.playing && !this.pov.completed && !this.engine.paused
      ? dt * 0.27 * this.pov.speed * myelinFactor * inCleftSlow
      : 0;

    this.pov.segmentT += stepDt;

    // Advance across synaptic cleft -> trigger arrival flash & next neuron!
    if (this.pov.segmentT >= 0.88 && this.pov.arrivalTriggeredSeg !== this.pov.segmentIndex) {
      this.pov.arrivalTriggeredSeg = this.pov.segmentIndex;
      this.engine.emitGuidedSynapseArrival(seg.synapseId);
      if (seg.type === 'excitatory') {
        this.engine.triggerPovNeuron(seg.toId);
      }
    }

    // Move smoothly onto next segment or complete/loop
    if (this.pov.segmentT >= 1.0) {
      if (this.pov.segmentIndex < segCount - 1) {
        this.pov.segmentIndex += 1;
        this.pov.segmentT = 0;
        this.emitPovSnapshot();
      } else if (this.pov.loop) {
        this.pov.segmentIndex = 0;
        this.pov.segmentT = 0;
        this.pov.originTriggeredSeg = -1;
        this.pov.arrivalTriggeredSeg = -1;
        this.emitPovSnapshot();
      } else {
        this.pov.segmentT = 1.0;
        this.pov.completed = true;
        this.pov.playing = false;
        this.emitPovSnapshot();
      }
    }

    const activeSeg = route.segments[this.pov.segmentIndex] ?? route.segments[0];
    const activeSyn = this.synapses.get(activeSeg.synapseId) ?? syn;
    const t = THREE.MathUtils.clamp(this.pov.segmentT, 0, 1);

    // Boost focal macro synaptic cleft vesicles & Na+/Ca2+ ion flow right when flying through s-hero-out1
    if (activeSyn.config.isFocal && t > 0.62 && t < 0.96) {
      this.cleftExcitation = Math.max(this.cleftExcitation, 0.92);
    }

    // Determine semantic anatomical stage for HUD narration
    let nearNode = false;
    for (let i = 0; i < activeSyn.nodePositions.length; i++) {
      if (Math.abs(t - activeSyn.nodePositions[i].t) < 0.055) {
        nearNode = true;
        break;
      }
    }
    if (t < 0.14) {
      this.pov.stageKind = 'soma_partenza';
      this.pov.stageTitle = 'Innesco dell’impulso';
      this.pov.stageDescription = activeSeg.axonNote;
    } else if (t < 0.72) {
      if (nearNode && activeSyn.config.myelinated && this.engine.params.myelination > 0.35) {
        this.pov.stageKind = 'nodo';
        this.pov.stageTitle = 'Salto veloce lungo l’isolante';
        this.pov.stageDescription =
          'In questi piccoli punti senza guaina l’impulso riprende forza e rimbalza subito in avanti.';
      } else {
        this.pov.stageKind = 'assone';
        this.pov.stageTitle = activeSyn.config.myelinated
          ? 'Lungo il filo isolato'
          : 'Lungo il filo lento';
        this.pov.stageDescription = activeSeg.axonNote;
      }
    } else if (t < 0.91) {
      this.pov.stageKind = 'sinapsi';
      this.pov.stageTitle = 'Passaggio chimico tra neuroni';
      this.pov.stageDescription = activeSeg.cleftNote;
    } else {
      this.pov.stageKind = 'soma_arrivo';
      this.pov.stageTitle = 'Arrivo al neurone vicino';
      this.pov.stageDescription = activeSeg.arrivalNote;
    }

    // Sample curve frame cleanly (zero GC)
    activeSyn.curve.getPointAt(t, _vec3);
    activeSyn.curve.getTangentAt(t, _povTangent).normalize();
    _povRight.crossVectors(_povTangent, _worldUp);
    if (_povRight.lengthSq() < 0.001) _povRight.set(0, 0, 1);
    else _povRight.normalize();
    _povUp.crossVectors(_povRight, _povTangent).normalize();

    // Update glowing action potential rider orb right along the axon curve
    const isExc = activeSeg.type === 'excitatory';
    this.povBeacon.group.visible = true;
    this.povBeacon.group.position.copy(_vec3);
    this.povBeacon.coreMat.color.set(isExc ? '#fff8db' : '#ccfbf1');
    this.povBeacon.haloMat.color.set(isExc ? '#fbbf24' : '#2dd4bf');
    const pulseScale = 1 + Math.sin(elapsed * 9) * 0.12 + (nearNode ? 0.35 : 0);
    this.povBeacon.core.scale.setScalar(pulseScale);
    this.povBeacon.halo.scale.setScalar(pulseScale * 1.9);

    // Camera choreography: ride right behind & slightly above the glowing spike, stepping laterally in the synaptic cleft
    const cleftBlend = THREE.MathUtils.smoothstep(t, 0.66, 0.84) * (1 - THREE.MathUtils.smoothstep(t, 0.90, 0.99));
    const backDist = activeSyn.config.isFocal ? THREE.MathUtils.lerp(4.4, 2.35, cleftBlend) : THREE.MathUtils.lerp(5.2, 3.3, cleftBlend);
    const upDist = THREE.MathUtils.lerp(1.55, 0.95, cleftBlend);
    const sideDist = THREE.MathUtils.lerp(0.85, 2.45, cleftBlend) * (Math.sin(this.pov.segmentIndex * 1.7) >= 0 ? 1 : -1);

    if (activeSyn.config.isFocal && cleftBlend > 0.05) {
      // Frame the gorgeous 3D macro synaptic cleft & Na+/Ca2+ ion stream directly
      _povPos.copy(_vec3)
        .addScaledVector(_povTangent, -backDist)
        .addScaledVector(_povUp, upDist * 0.72)
        .addScaledVector(_povRight, sideDist * 1.15);
      _povLook.copy(activeSyn.cleftPoint).lerp(_vec3, 0.35);
    } else {
      const lookAheadT = Math.min(1, t + 0.12);
      activeSyn.curve.getPointAt(lookAheadT, _povLook);
      _povPos.copy(_vec3)
        .addScaledVector(_povTangent, -backDist)
        .addScaledVector(_povUp, upDist)
        .addScaledVector(_povRight, sideDist);
    }

    // Soft endoscopic headlight illuminating nearby myelin sheaths, nodes & glia
    this.povHeadlight.position.copy(_povPos);
    this.povHeadlight.color.set(isExc ? '#fbbf24' : '#2dd4bf');
    this.povHeadlight.intensity = 3.2;

    if (!this.pov.initializedCam) {
      this.camera.position.copy(_povPos);
      _povLookCur.copy(_povLook);
      this.pov.initializedCam = true;
    } else {
      const k = 1 - Math.exp(-3.8 * dt);
      this.camera.position.lerp(_povPos, k);
      _povLookCur.lerp(_povLook, 1 - Math.exp(-5.0 * dt));
    }
    this.camera.lookAt(_povLookCur);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('webglcontextlost', this.contextLostHandler);
    dom.removeEventListener('webglcontextrestored', this.contextRestoredHandler);

    this.controls.dispose();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry?.dispose();
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose();
      }
    });
    this.astrocyteTissue.dispose();
    this.brainEnvelope.dispose();
    this.textures.dispose();
    this.palette.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
