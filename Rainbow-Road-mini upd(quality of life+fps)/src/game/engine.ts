import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CosmicAudioEngine } from './audio';
import { getLevelById, getSkinById, LEVELS } from './catalog';
import { FramePacer } from './core/framePacer';
import {
  clampEditableRing,
  clampSegment,
  formatRotationDegrees,
  stepCustomEditorRotation,
  toPlayableLevelConfig,
} from './custom/customLevelRules';
import { CustomLevelDefinition } from './custom/customLevelTypes';
import { ChunkBufferPool } from './perf/chunkBufferPool';
import { EngineMeshCache } from './perf/meshCache';
import { SpatialPickupIndex } from './perf/spatialPickupIndex';
import {
  APOTHEM,
  applyNonShardPowerUpPickup,
  BALL_RADIUS,
  BALL_Y_OFFSET,
  checkTunnelCollision,
  compute2PBackdropPlacement,
  computeAutopilotTargetDelta,
  computeInfiniteAutopilotDelta,
  computeSkinPowerSpeedMultiplier,
  createIdleAbilitySlotState,
  findSafeAdjacentRotation,
  normalizeAngle,
  OMEGA_POST_ABILITY_IFRAME,
  OMEGA_WARP_DISTANCE,
  PlayerAbilitySlotState,
  RING_SPACING,
  SEGMENTS,
  shouldMagnetAttractPickup,
  START_EXTRA_RINGS,
  stepPlayerAbilitySlot,
  stepSkinPowerTimers,
  triggerPlayerAbilitySlot,
  TUNNEL_RADIUS,
} from './rules';
import {
  AnimatedSkinRig,
  buildCosmicBackdrop,
  buildFinishPortal,
  buildMenuAstrolabe,
  buildPlayerSkinGroup,
  buildPowerUpMesh,
  CosmicBackdropHandle,
  createBallBumpTexture,
  createStarSpriteTexture,
  createTileTexture,
  FinishPortalHandle,
} from './shaders';
import {
  ChallengeConfig,
  GameMode,
  GamePhase,
  GameSettings,
  HudSnapshot,
  ImpactMode,
  LevelConfig,
  Local2PPlayerHud,
  PowerUpType,
  RunOutcome,
  SkinId,
  ThemeMode,
} from './types';
import { buildGpuStarfield, stepCosmicEnvironment } from './world/starfield';

interface SpawnedPickup {
  mesh: THREE.Group;
  type: PowerUpType;
  ring: number;
  segment: number;
  angle: number;
  z: number;
  collected: boolean;
}

interface ParticleSlot {
  active: boolean;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  vz: number;
}

interface InfiniteChunk {
  startRing: number;
  endRing: number;
  group: THREE.Group;
  bridgeMesh?: THREE.Mesh;
  pickups: SpawnedPickup[];
}

interface InfiniteRunnerState {
  playerIdx: 1 | 2;
  offsetX: number;
  skinId: SkinId;
  containerGroup: THREE.Group;
  chunksGroup: THREE.Group;
  rootGroup: THREE.Group;
  rig: AnimatedSkinRig;
  light: THREE.PointLight;
  camera: THREE.PerspectiveCamera;
  cutsceneRingMesh: THREE.Mesh;
  cutsceneRingMat: THREE.MeshBasicMaterial;
  chunks: InfiniteChunk[];
  holeGrid: Map<number, boolean[]>;
  nextChunkRing: number;
  zPos: number;
  speed: number;
  rotVelocity: number;
  fallVelocityY: number;
  alive: boolean;
  isFalling: boolean;
  shards: number;
  shieldCharges: number;
  shieldInvulnTimer: number;
  activePowerUp: PowerUpType | null;
  activePowerUpTimer: number;
  magnetTimer: number;
  ability: PlayerAbilitySlotState;
  impactFrameTimer: number;
  impactMode: ImpactMode;
  impactTitle: string | null;
  impactColor: string | null;
  impactBannerTimer: number;
  hitstopTimer: number;
  hoverOffsetY: number;
  squashScale: number;
  fovOffset: number;
  cameraRollKick: number;
  cameraTrauma: number;
  lastBridgeVisible: boolean;
  heldLeft: boolean;
  heldRight: boolean;
}

export interface EditorPickResult {
  kind: 'pickup' | 'tile';
  ring: number;
  segment: number;
  pickupId?: string;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onRunFinished: (outcome: RunOutcome) => void;
  onRequestPauseToggle: () => void;
  onEditorRotationChange?: (deg: number) => void;
  onEditorCursorChange?: (ring: number) => void;
}

const _vec3 = new THREE.Vector3();
const _color = new THREE.Color();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);

const MAX_PARTICLES = 320;
const INF_CHUNK_RINGS = 40;

export class RainbowRoadEngine {
  private mountEl: HTMLElement;
  private audio: CosmicAudioEngine;
  private callbacks: EngineCallbacks;

  private isSoftwareGl = false;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private tileTexture!: THREE.CanvasTexture;
  private bumpTexture!: THREE.CanvasTexture;

  private playerGroup!: THREE.Group;
  private playerRig: AnimatedSkinRig | null = null;
  private currentRigSkin: SkinId = 'prism';
  private ballLight!: THREE.PointLight;

  private tunnelGroup: THREE.Group | null = null;
  private holeBridgeMesh: THREE.Mesh | null = null;
  private holeBridgeMat: THREE.MeshStandardMaterial | null = null;
  private archesMesh: THREE.InstancedMesh | null = null;
  private finishPortal: FinishPortalHandle | null = null;
  private menuAstrolabe: THREE.Group | null = null;
  private starSpriteTexture: THREE.CanvasTexture | null = null;
  private starfieldPoints: THREE.Points | null = null;
  private cosmicBackdrop: CosmicBackdropHandle | null = null;
  private pickupGroup = new THREE.Group();
  private pickups: SpawnedPickup[] = [];
  private pickupIndex = new SpatialPickupIndex<SpawnedPickup>(8);

  // Shared GPU Mesh/Material Cache & Pre-Allocated Chunk Scratch Pool
  private meshCache!: EngineMeshCache;
  private chunkPool = new ChunkBufferPool(INF_CHUNK_RINGS);

  // Local 2P Infinite Mode container & runners
  private infiniteRoot = new THREE.Group();
  private runners2P: [InfiniteRunnerState, InfiniteRunnerState] | null = null;
  private finishTimeout: number | null = null;
  private finish2PTimeout: number | null = null;

  // Custom Level & Live 3D Editor Preview State
  private activeCustomLevel: CustomLevelDefinition | null = null;
  private boostGrid: boolean[][] = [];
  private boostPadTimer = 0;
  private editorPreviewActive = false;
  private editorCursorRing = 12;
  private editorCursorMesh: THREE.Mesh | null = null;
  private editorRaycaster = new THREE.Raycaster();
  private editorPointer = new THREE.Vector2();
  private editorPickables: THREE.Object3D[] = [];
  private editorRotationZ = 0;
  private editorRotVelocity = 0;
  private editorHeldLeft = false;
  private editorHeldRight = false;
  private editorHeldForward = false;
  private editorHeldBackward = false;
  private editorStepHoldTimer = 0;
  private lastReportedEditorRotDeg = -1;

  // GPU-driven Starfield Scrolling (zero CPU vertex loop per frame)
  private starScrollUniform = { value: 0 };

  // Pre-allocated Particle Pool (Zero-GC)
  private particlePoints!: THREE.Points;
  private particlePositions = new Float32Array(MAX_PARTICLES * 3);
  private particleColors = new Float32Array(MAX_PARTICLES * 3);
  private particleSlots: ParticleSlot[] = Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    life: 0,
    maxLife: 1,
    vx: 0,
    vy: 0,
    vz: 0,
  }));
  private particleCursor = 0;

  // Game & Simulation State
  private phase: GamePhase = 'title';
  private mode: GameMode = 'campaign';
  private settings: GameSettings;
  private activeLevel: LevelConfig = getLevelById(1);
  private activeChallenge: ChallengeConfig | null = null;
  private activeSkinId: SkinId = 'prism';
  private isTutorial = false;
  private isFalling = false;
  private isTimeStopped = false;
  private tutorialStep = 0;
  private tutorialTimer = 0;
  private tutorialTitle: string | null = null;
  private tutorialDesc: string | null = null;

  private holeGrid: boolean[][] = [];
  private numRings = 450;
  private tunnelLength = 1800;

  private currentSpeed = 0.85;
  private rotVelocity = 0;
  private fallVelocityY = 0;
  private hitstopTimer = 0;
  private cameraTrauma = 0;
  private squashScale = 1;
  private fovOffset = 0;
  private cameraRollKick = 0;
  private lastArchRingPassed = -1;

  // Impact frames, Skin Cutscenes & Shield i-frames
  private cutsceneRingMesh: THREE.Mesh | null = null;
  private cutsceneRingMat: THREE.MeshBasicMaterial | null = null;
  private skinCutsceneTimer = 0;
  private skinCutsceneDuration = 0.85;
  private skinCutsceneSeq = 0;
  private skinCutsceneSkin: SkinId = 'prism';
  private skinCutscenePlayerNum: 1 | 2 = 1;
  private skinCutscenePhase: 'impact' | 'climax' | 'burst' = 'impact';
  private impactFrameTimer = 0;
  private impactTitle: string | null = null;
  private impactColor: string | null = null;
  private impactBannerTimer = 0;
  private shieldInvulnTimer = 0;

  // Run Pickups & Powers
  private shardsRun = 0;
  private shieldCharges = 0;
  private activePowerUp: PowerUpType | null = null;
  private activePowerUpTimer = 0;
  private magnetTimer = 0;
  private skinPowerCooldownTimer = 0;
  private skinPowerActiveTimer = 0;
  private hoverOffsetY = 0;

  // Input state
  private heldLeft = false;
  private heldRight = false;
  private touchSteer: -1 | 0 | 1 = 0;

  // Loop, Timing & Adaptive Monitor-Hz V-Sync Pacer
  private framePacer!: FramePacer;
  private lastFrameFromRaf = false;
  private lastTimeMs = performance.now();
  private elapsedTime = 0;
  private hudSyncAccum = 0;
  private currentFps = 60;
  private disposed = false;

  // Bound handlers
  private handleResizeBound: () => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;
  private handleBlurBound: () => void;
  private handleVisibilityBound: () => void;

  constructor(
    mountEl: HTMLElement,
    initialSettings: GameSettings,
    initialSkin: SkinId,
    audio: CosmicAudioEngine,
    callbacks: EngineCallbacks
  ) {
    this.mountEl = mountEl;
    this.settings = initialSettings;
    this.activeSkinId = initialSkin;
    this.audio = audio;
    this.callbacks = callbacks;

    this.handleResizeBound = this.onResize.bind(this);
    this.handleKeyDownBound = this.onKeyDown.bind(this);
    this.handleKeyUpBound = this.onKeyUp.bind(this);
    this.handleBlurBound = this.clearHeldInputs.bind(this);
    this.handleVisibilityBound = () => {
      if (document.hidden) this.clearHeldInputs();
    };

    this.initScene();
    this.attachListeners();
    this.startLoop();
  }

  private detectSoftwareGl(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private initScene(): void {
    this.isSoftwareGl = this.detectSoftwareGl();

    const titleBgHex = this.settings.theme === 'light' ? 0xf1f5f9 : 0x04040e;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(titleBgHex);
    this.scene.fog = new THREE.FogExp2(titleBgHex, this.settings.theme === 'light' ? 0.0022 : 0.0036);

    const width = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
    const height = Math.max(1, this.mountEl.clientHeight || window.innerHeight);

    this.camera = new THREE.PerspectiveCamera(this.settings.fov, width / height, 0.1, 1650);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.applyRendererQuality();
    this.renderer.setSize(width, height);
    this.mountEl.appendChild(this.renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0xa5b4fc, 0x1e1b4b, 0.9);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.35);
    keyLight.position.set(18, 42, 24);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.75);
    rimLight.position.set(-22, -14, -30);
    this.scene.add(rimLight);

    this.tileTexture = createTileTexture(this.renderer.capabilities.getMaxAnisotropy());
    this.bumpTexture = createBallBumpTexture();
    this.meshCache = new EngineMeshCache(this.tileTexture);
    this.framePacer = new FramePacer(this.isSoftwareGl);

    this.starSpriteTexture = createStarSpriteTexture();
    this.buildStarfield(this.settings.starDensity);
    this.rebuildCosmicBackdrop(this.settings.theme);
    this.initParticlePool();

    this.playerGroup = new THREE.Group();
    this.scene.add(this.playerGroup);
    this.scene.add(this.pickupGroup);
    this.scene.add(this.infiniteRoot);

    this.ballLight = new THREE.PointLight(0xffd700, 2.2, 34);
    this.ballLight.position.set(0, BALL_Y_OFFSET + 2.2, -2);
    this.playerGroup.add(this.ballLight);
    this.playerGroup.add(this.camera);

    this.cutsceneRingMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.cutsceneRingMesh = new THREE.Mesh(this.meshCache.cutsceneRingGeo1P, this.cutsceneRingMat);
    this.cutsceneRingMesh.position.set(0, BALL_Y_OFFSET, 0);
    this.cutsceneRingMesh.visible = false;
    this.playerGroup.add(this.cutsceneRingMesh);

    this.editorCursorMesh = new THREE.Mesh(
      this.meshCache.editorCursorGeo,
      this.meshCache.editorCursorMat
    );
    this.editorCursorMesh.visible = false;
    this.scene.add(this.editorCursorMesh);

    this.rebuildPlayerRig(this.activeSkinId);

    // Centered at (0, BALL_Y_OFFSET, -22) along exact optical axis for concentric alignment
    this.menuAstrolabe = buildMenuAstrolabe(BALL_Y_OFFSET, -22);
    this.scene.add(this.menuAstrolabe);

    this.buildLevelGeometry(this.activeLevel, false, null);
    this.applyTitleCameraFraming();
    this.setSceneVisibilityForPhase('title');
    this.setThemeMode(this.settings.theme);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.renderFrame();
  }

  private resetPlayerTransformOrigin(): void {
    this.playerGroup.position.set(0, 0, 0);
    this.playerGroup.rotation.set(0, 0, 0);
    this.playerGroup.scale.set(1, 1, 1);
    this.playerGroup.updateMatrixWorld(true);
    if (this.playerRig) {
      this.playerRig.group.position.set(0, BALL_Y_OFFSET, 0);
      this.playerRig.group.rotation.set(0, 0, 0);
      this.playerRig.group.scale.set(1, 1, 1);
      this.playerRig.shieldHalo.visible = false;
    }
  }

  private applyTitleCameraFraming(): void {
    this.resetPlayerTransformOrigin();
    const width = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
    const height = Math.max(1, this.mountEl.clientHeight || window.innerHeight);

    // Both playerRig.group (z=0, y=BALL_Y_OFFSET) and menuAstrolabe (z=-22, y=BALL_Y_OFFSET)
    // lie along x=0, y=BALL_Y_OFFSET. Placing camera along that exact axis guarantees dead-center concentric alignment!
    this.camera.up.set(0, 1, 0);
    this.camera.rotation.set(0, 0, 0);
    this.camera.fov = this.settings.fov;
    this.camera.position.set(0, BALL_Y_OFFSET, 8.6);
    this.camera.lookAt(0, BALL_Y_OFFSET, -22);
    this.camera.rotation.z = 0;

    if (width >= 1024) {
      // Shift view frustum right so the centered ball+astrolabe frames cleanly beside the left TitleMenu card
      this.camera.setViewOffset(width, height, -Math.round(width * 0.14), 0, width, height);
    } else {
      this.camera.clearViewOffset();
    }
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  private applyGameplayCameraFraming(): void {
    this.resetPlayerTransformOrigin();
    const width = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
    const height = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
    this.camera.clearViewOffset();
    this.camera.up.set(0, 1, 0);
    this.camera.rotation.set(0, 0, 0);
    this.camera.aspect = width / height;
    this.camera.fov = this.settings.fov;
    this.camera.position.set(0, BALL_Y_OFFSET + 3.4, 8.8);
    this.camera.lookAt(0, BALL_Y_OFFSET + 0.4, -16);
    this.camera.rotation.z = 0;
    this.camera.updateProjectionMatrix();
  }

  private applyRendererQuality(isSplitScreen = false): void {
    const cap = isSplitScreen ? Math.min(this.settings.pixelRatioScale, 1.0) : this.settings.pixelRatioScale;
    const ratio = this.isSoftwareGl
      ? 1
      : Math.min(window.devicePixelRatio || 1, cap);
    this.renderer.setPixelRatio(ratio);
  }

  private rebuildPlayerRig(skinId: SkinId): void {
    if (this.playerRig) {
      this.playerGroup.remove(this.playerRig.group);
      this.disposeObject(this.playerRig.group);
    }
    this.currentRigSkin = skinId;
    this.playerRig = buildPlayerSkinGroup(skinId, this.settings.shaderQuality, this.bumpTexture);
    this.playerRig.group.position.set(0, BALL_Y_OFFSET, 0);
    this.playerGroup.add(this.playerRig.group);

    const skinCfg = getSkinById(skinId);
    this.ballLight.color.setHex(skinCfg.accentHex);
  }

  private rebuildCosmicBackdrop(theme: ThemeMode): void {
    if (this.cosmicBackdrop) {
      this.scene.remove(this.cosmicBackdrop.group);
      this.disposeObject(this.cosmicBackdrop.group);
      this.cosmicBackdrop = null;
    }
    this.cosmicBackdrop = buildCosmicBackdrop(theme);
    this.scene.add(this.cosmicBackdrop.group);
  }

  private buildStarfield(count: number): void {
    if (this.starfieldPoints) {
      this.scene.remove(this.starfieldPoints);
      this.starfieldPoints.geometry.dispose();
      (this.starfieldPoints.material as THREE.Material).dispose();
    }

    this.starfieldPoints = buildGpuStarfield(
      count,
      this.settings.theme,
      this.starSpriteTexture,
      this.starScrollUniform
    );
    this.scene.add(this.starfieldPoints);
  }

  private recenterCosmicField(originZ = 0, originX = 0): void {
    this.starScrollUniform.value = 0;
    if (this.starfieldPoints) {
      this.starfieldPoints.position.set(originX, 0, originZ);
    }

    if (this.cosmicBackdrop) {
      this.cosmicBackdrop.group.position.set(originX, 0, originZ);
      this.cosmicBackdrop.planetGroup.position.set(104, 44, -440);
      for (const sp of this.cosmicBackdrop.nebulaSprites) {
        const baseZ = typeof sp.userData?.baseZ === 'number' ? sp.userData.baseZ : -400;
        sp.position.z = baseZ;
      }
    }
  }

  private initParticlePool(): void {
    const geo = new THREE.BufferGeometry();
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particlePositions[i * 3] = 0;
      this.particlePositions[i * 3 + 1] = -9999;
      this.particlePositions[i * 3 + 2] = 0;
      this.particleColors[i * 3] = 1;
      this.particleColors[i * 3 + 1] = 1;
      this.particleColors[i * 3 + 2] = 1;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(this.particlePositions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.particleColors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.48,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.particlePoints = new THREE.Points(geo, mat);
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);
  }

  private spawnBurst(worldX: number, worldY: number, worldZ: number, hex: number, count: number): void {
    const densityMult =
      this.settings.particleDensity === 'low'
        ? 0.4
        : this.settings.particleDensity === 'medium'
          ? 0.75
          : 1.0;
    const vsyncScale = this.framePacer.getParticleBudgetScale(this.settings.vsyncMode || 'adaptive');
    const n = Math.max(2, Math.round(count * densityMult * vsyncScale));
    _color.setHex(hex);

    for (let i = 0; i < n; i++) {
      const idx = this.particleCursor;
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;

      const slot = this.particleSlots[idx];
      slot.active = true;
      slot.life = 0;
      slot.maxLife = 0.45 + Math.random() * 0.45;
      slot.vx = (Math.random() - 0.5) * 14;
      slot.vy = (Math.random() - 0.35) * 14;
      slot.vz = (Math.random() - 0.5) * 14;

      this.particlePositions[idx * 3] = worldX;
      this.particlePositions[idx * 3 + 1] = worldY;
      this.particlePositions[idx * 3 + 2] = worldZ;

      this.particleColors[idx * 3] = _color.r;
      this.particleColors[idx * 3 + 1] = _color.g;
      this.particleColors[idx * 3 + 2] = _color.b;
    }
    this.particlePoints.geometry.attributes.position.needsUpdate = true;
    this.particlePoints.geometry.attributes.color.needsUpdate = true;
  }

  private computeTileColor(level: LevelConfig, ring: number, seg: number): void {
    // Dominant per-level signature color across ~75% of the track with harmonic accent bands
    const positiveR = ring + START_EXTRA_RINGS;
    const isAccentBand = positiveR % 14 === 0 || positiveR % 14 === 1;
    if (isAccentBand) {
      const accentHue = (level.dominantHue + 0.14 + (seg % 4) * 0.04) % 1;
      _color.setHSL(accentHue, 0.96, 0.56);
    } else {
      const hueDrift = Math.sin(positiveR * 0.18 + seg * 0.25) * 0.045;
      const hue = (level.dominantHue + hueDrift + 1) % 1;
      const light = 0.44 + 0.07 * Math.cos(positiveR * 0.22 + seg * 0.4);
      _color.setHSL(hue, 0.98, light);
    }
  }

  private buildLevelGeometry(
    level: LevelConfig,
    tutorialMode: boolean,
    challenge: ChallengeConfig | null
  ): void {
    if (this.tunnelGroup) {
      this.scene.remove(this.tunnelGroup);
      this.disposeObject(this.tunnelGroup);
    }
    if (this.archesMesh) {
      this.scene.remove(this.archesMesh);
      this.disposeObject(this.archesMesh);
      this.archesMesh = null;
    }
    if (this.finishPortal) {
      this.scene.remove(this.finishPortal.group);
      this.disposeObject(this.finishPortal.group);
      this.finishPortal = null;
    }
    this.clearPickups();
    this.editorPickables = [];

    this.holeBridgeMesh = null;
    this.holeBridgeMat = null;
    this.tunnelGroup = new THREE.Group();
    this.scene.add(this.tunnelGroup);

    this.scene.background = new THREE.Color(level.fogColor);
    const fogDensity = challenge?.denseFog ? 0.0095 : 0.0034;
    this.scene.fog = new THREE.FogExp2(level.fogColor, fogDensity);

    this.tunnelLength = tutorialMode ? 1400 : level.length;
    this.numRings = Math.floor(this.tunnelLength / RING_SPACING);
    this.holeGrid = [];
    this.boostGrid = [];

    const segmentAngle = (Math.PI * 2) / SEGMENTS;
    const positions: number[] = [];
    const normals: number[] = [];
    const colors: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    let vertexOffset = 0;

    const bPositions: number[] = [];
    const bNormals: number[] = [];
    const bUvs: number[] = [];
    const bIndices: number[] = [];
    let bVertexOffset = 0;

    const maxHoles = tutorialMode ? 1 : Math.min(5, level.maxHolesPerRing + (challenge && challenge.holeMultiplier > 1.2 ? 1 : 0));
    const baseHoleProb =
      (tutorialMode ? 0.08 : level.holeProbability) * (challenge ? challenge.holeMultiplier : 1);

    const standardPowerTypes: PowerUpType[] = challenge?.noShields
      ? ['turbo', 'magnet', 'bridge']
      : ['shield', 'turbo', 'magnet', 'bridge'];

    for (let r = -START_EXTRA_RINGS; r < this.numRings; r++) {
      if (r >= 0) {
        this.holeGrid[r] = new Array(SEGMENTS).fill(false);
      }

      const isSafeZone = r < 30 || r > this.numRings - 22;
      const progressRatio = Math.max(0, r / this.numRings);
      const holeProb = baseHoleProb * (0.7 + 0.55 * progressRatio);

      const z1 = -r * RING_SPACING;
      const z2 = -(r + 1) * RING_SPACING;
      let holesInRing = 0;

      for (let s = 0; s < SEGMENTS; s++) {
        let isHole = false;
        if (!isSafeZone && r >= 0) {
          if (Math.random() < holeProb && holesInRing < maxHoles) {
            isHole = true;
            holesInRing++;
          }
        }
        if (r >= 0) {
          this.holeGrid[r][s] = isHole;
        }

        const centerAngle = s * segmentAngle;
        const a1 = centerAngle - segmentAngle / 2;
        const a2 = centerAngle + segmentAngle / 2;
        const cos1 = Math.cos(a1);
        const sin1 = Math.sin(a1);
        const cos2 = Math.cos(a2);
        const sin2 = Math.sin(a2);

        if (isHole) {
          bPositions.push(TUNNEL_RADIUS * cos1, TUNNEL_RADIUS * sin1, z1);
          bPositions.push(TUNNEL_RADIUS * cos2, TUNNEL_RADIUS * sin2, z1);
          bPositions.push(TUNNEL_RADIUS * cos1, TUNNEL_RADIUS * sin1, z2);
          bPositions.push(TUNNEL_RADIUS * cos2, TUNNEL_RADIUS * sin2, z2);
          bNormals.push(-cos1, -sin1, 0, -cos2, -sin2, 0, -cos1, -sin1, 0, -cos2, -sin2, 0);
          bUvs.push(0, 0, 1, 0, 0, 1, 1, 1);
          bIndices.push(
            bVertexOffset,
            bVertexOffset + 2,
            bVertexOffset + 1,
            bVertexOffset + 1,
            bVertexOffset + 2,
            bVertexOffset + 3
          );
          bVertexOffset += 4;
        } else {
          positions.push(TUNNEL_RADIUS * cos1, TUNNEL_RADIUS * sin1, z1);
          positions.push(TUNNEL_RADIUS * cos2, TUNNEL_RADIUS * sin2, z1);
          positions.push(TUNNEL_RADIUS * cos1, TUNNEL_RADIUS * sin1, z2);
          positions.push(TUNNEL_RADIUS * cos2, TUNNEL_RADIUS * sin2, z2);

          normals.push(-cos1, -sin1, 0, -cos2, -sin2, 0, -cos1, -sin1, 0, -cos2, -sin2, 0);

          if (r >= this.numRings - 12) {
            const isBlack = r % 2 === 0 ? s % 2 === 0 : s % 2 !== 0;
            _color.setHex(isBlack ? 0x10101a : 0xf8fafc);
          } else {
            this.computeTileColor(level, r, s);
          }

          for (let i = 0; i < 4; i++) {
            colors.push(_color.r, _color.g, _color.b);
          }
          uvs.push(0, 0, 1, 0, 0, 1, 1, 1);

          indices.push(
            vertexOffset,
            vertexOffset + 2,
            vertexOffset + 1,
            vertexOffset + 1,
            vertexOffset + 2,
            vertexOffset + 3
          );
          vertexOffset += 4;

          // Spawn Power-Ups, Impact Nova & Cosmic Shards on safe tiles (no shards/nova in Tutorial)
          if (r > 14 && r < this.numRings - 16 && r % 3 === 0) {
            const roll = Math.random();
            if (roll < level.powerUpDensity * 0.45) {
              const pType =
                !tutorialMode && Math.random() < 0.2
                  ? 'nova'
                  : standardPowerTypes[Math.floor(Math.random() * standardPowerTypes.length)];
              this.spawnPickup(pType, r, s, centerAngle, (z1 + z2) * 0.5);
            } else if (!tutorialMode && roll < level.powerUpDensity * 0.45 + level.shardDensity * 0.42) {
              this.spawnPickup('shard', r, s, centerAngle, (z1 + z2) * 0.5);
            }
          }
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    const tunnelMesh = new THREE.Mesh(geo, this.meshCache.tunnelMat);
    this.tunnelGroup.add(tunnelMesh);

    if (bIndices.length > 0) {
      const bGeo = new THREE.BufferGeometry();
      bGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPositions, 3));
      bGeo.setAttribute('normal', new THREE.Float32BufferAttribute(bNormals, 3));
      bGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bUvs, 2));
      bGeo.setIndex(bIndices);

      this.holeBridgeMat = this.meshCache.bridgeMat;
      this.holeBridgeMesh = new THREE.Mesh(bGeo, this.holeBridgeMat);
      this.holeBridgeMesh.visible = false;
      this.tunnelGroup.add(this.holeBridgeMesh);
    }

    const archSpacing = 90;
    const archCount = Math.max(1, Math.floor(this.tunnelLength / archSpacing));
    const archMat = this.meshCache.getArchMaterial(level.archColor);

    this.archesMesh = new THREE.InstancedMesh(this.meshCache.archGeo1P, archMat, archCount);
    for (let i = 0; i < archCount; i++) {
      _vec3.set(0, 0, -(28 + i * archSpacing));
      _quat.identity();
      _scale.set(1, 1, 1);
      _mat4.compose(_vec3, _quat, _scale);
      this.archesMesh.setMatrixAt(i, _mat4);
    }
    this.archesMesh.instanceMatrix.needsUpdate = true;
    this.archesMesh.computeBoundingSphere();
    this.scene.add(this.archesMesh);

    const portalAccent = new THREE.Color(level.accentColor).getHex();
    this.finishPortal = buildFinishPortal(-this.tunnelLength + 1.5, 0, portalAccent);
    this.scene.add(this.finishPortal.group);
    this.pickupIndex.rebuild(this.pickups);
  }

  private buildCustomLevelGeometry(custom: CustomLevelDefinition, isPreview: boolean): void {
    if (this.tunnelGroup) {
      this.scene.remove(this.tunnelGroup);
      this.disposeObject(this.tunnelGroup);
    }
    if (this.archesMesh) {
      this.scene.remove(this.archesMesh);
      this.disposeObject(this.archesMesh);
      this.archesMesh = null;
    }
    if (this.finishPortal) {
      this.scene.remove(this.finishPortal.group);
      this.disposeObject(this.finishPortal.group);
      this.finishPortal = null;
    }
    this.clearPickups();
    this.editorPickables = [];

    this.holeBridgeMesh = null;
    this.holeBridgeMat = null;
    this.tunnelGroup = new THREE.Group();
    this.scene.add(this.tunnelGroup);

    const playable = toPlayableLevelConfig(custom);
    this.scene.background = new THREE.Color(playable.fogColor);
    this.scene.fog = new THREE.FogExp2(playable.fogColor, 0.0034);

    this.tunnelLength = custom.lengthRings * RING_SPACING;
    this.numRings = custom.lengthRings;
    this.holeGrid = [];
    this.boostGrid = [];

    const pieceLookup = new Map<string, 'hole' | 'boost'>();
    for (const pc of custom.pieces) {
      pieceLookup.set(`${pc.ring}:${pc.segment}`, pc.kind);
    }

    const segmentAngle = (Math.PI * 2) / SEGMENTS;
    const positions: number[] = [];
    const normals: number[] = [];
    const colors: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    let vertexOffset = 0;

    const boostPositions: number[] = [];
    const boostNormals: number[] = [];
    const boostUvs: number[] = [];
    const boostIndices: number[] = [];
    let boostVertexOffset = 0;

    const bPositions: number[] = [];
    const bNormals: number[] = [];
    const bUvs: number[] = [];
    const bIndices: number[] = [];
    let bVertexOffset = 0;

    for (let r = -START_EXTRA_RINGS; r < this.numRings; r++) {
      if (r >= 0) {
        this.holeGrid[r] = new Array(SEGMENTS).fill(false);
        this.boostGrid[r] = new Array(SEGMENTS).fill(false);
      }

      const isSafeZone = r < 4 || r >= this.numRings - 12;
      const z1 = -r * RING_SPACING;
      const z2 = -(r + 1) * RING_SPACING;

      for (let s = 0; s < SEGMENTS; s++) {
        const kind = !isSafeZone && r >= 0 ? pieceLookup.get(`${r}:${s}`) : undefined;
        const isHole = kind === 'hole';
        const isBoost = kind === 'boost';

        if (r >= 0) {
          this.holeGrid[r][s] = isHole;
          this.boostGrid[r][s] = isBoost;
        }

        const centerAngle = s * segmentAngle;
        const a1 = centerAngle - segmentAngle / 2;
        const a2 = centerAngle + segmentAngle / 2;
        const cos1 = Math.cos(a1);
        const sin1 = Math.sin(a1);
        const cos2 = Math.cos(a2);
        const sin2 = Math.sin(a2);

        if (isHole) {
          bPositions.push(TUNNEL_RADIUS * cos1, TUNNEL_RADIUS * sin1, z1);
          bPositions.push(TUNNEL_RADIUS * cos2, TUNNEL_RADIUS * sin2, z1);
          bPositions.push(TUNNEL_RADIUS * cos1, TUNNEL_RADIUS * sin1, z2);
          bPositions.push(TUNNEL_RADIUS * cos2, TUNNEL_RADIUS * sin2, z2);
          bNormals.push(-cos1, -sin1, 0, -cos2, -sin2, 0, -cos1, -sin1, 0, -cos2, -sin2, 0);
          bUvs.push(0, 0, 1, 0, 0, 1, 1, 1);
          bIndices.push(
            bVertexOffset,
            bVertexOffset + 2,
            bVertexOffset + 1,
            bVertexOffset + 1,
            bVertexOffset + 2,
            bVertexOffset + 3
          );
          bVertexOffset += 4;
        } else if (isBoost) {
          boostPositions.push(TUNNEL_RADIUS * cos1, TUNNEL_RADIUS * sin1, z1);
          boostPositions.push(TUNNEL_RADIUS * cos2, TUNNEL_RADIUS * sin2, z1);
          boostPositions.push(TUNNEL_RADIUS * cos1, TUNNEL_RADIUS * sin1, z2);
          boostPositions.push(TUNNEL_RADIUS * cos2, TUNNEL_RADIUS * sin2, z2);
          boostNormals.push(-cos1, -sin1, 0, -cos2, -sin2, 0, -cos1, -sin1, 0, -cos2, -sin2, 0);
          boostUvs.push(0, 0, 1, 0, 0, 1, 1, 1);
          boostIndices.push(
            boostVertexOffset,
            boostVertexOffset + 2,
            boostVertexOffset + 1,
            boostVertexOffset + 1,
            boostVertexOffset + 2,
            boostVertexOffset + 3
          );
          boostVertexOffset += 4;
        } else {
          positions.push(TUNNEL_RADIUS * cos1, TUNNEL_RADIUS * sin1, z1);
          positions.push(TUNNEL_RADIUS * cos2, TUNNEL_RADIUS * sin2, z1);
          positions.push(TUNNEL_RADIUS * cos1, TUNNEL_RADIUS * sin1, z2);
          positions.push(TUNNEL_RADIUS * cos2, TUNNEL_RADIUS * sin2, z2);
          normals.push(-cos1, -sin1, 0, -cos2, -sin2, 0, -cos1, -sin1, 0, -cos2, -sin2, 0);

          if (r >= this.numRings - 12) {
            const isBlack = r % 2 === 0 ? s % 2 === 0 : s % 2 !== 0;
            _color.setHex(isBlack ? 0x10101a : 0xf8fafc);
          } else {
            this.computeTileColor(playable, r, s);
          }
          for (let i = 0; i < 4; i++) {
            colors.push(_color.r, _color.g, _color.b);
          }
          uvs.push(0, 0, 1, 0, 0, 1, 1, 1);
          indices.push(
            vertexOffset,
            vertexOffset + 2,
            vertexOffset + 1,
            vertexOffset + 1,
            vertexOffset + 2,
            vertexOffset + 3
          );
          vertexOffset += 4;
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    const tunnelMesh = new THREE.Mesh(geo, this.meshCache.tunnelMat);
    this.tunnelGroup.add(tunnelMesh);
    this.editorPickables.push(tunnelMesh);

    if (boostIndices.length > 0) {
      const boostGeo = new THREE.BufferGeometry();
      boostGeo.setAttribute('position', new THREE.Float32BufferAttribute(boostPositions, 3));
      boostGeo.setAttribute('normal', new THREE.Float32BufferAttribute(boostNormals, 3));
      boostGeo.setAttribute('uv', new THREE.Float32BufferAttribute(boostUvs, 2));
      boostGeo.setIndex(boostIndices);
      const boostMesh = new THREE.Mesh(boostGeo, this.meshCache.boostPadMat);
      this.tunnelGroup.add(boostMesh);
      this.editorPickables.push(boostMesh);
    }

    if (bIndices.length > 0) {
      const bGeo = new THREE.BufferGeometry();
      bGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPositions, 3));
      bGeo.setAttribute('normal', new THREE.Float32BufferAttribute(bNormals, 3));
      bGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bUvs, 2));
      bGeo.setIndex(bIndices);

      if (isPreview) {
        const holePreviewMesh = new THREE.Mesh(bGeo, this.meshCache.editorHoleMat);
        this.tunnelGroup.add(holePreviewMesh);
        this.editorPickables.push(holePreviewMesh);
      } else {
        this.holeBridgeMat = this.meshCache.bridgeMat;
        this.holeBridgeMesh = new THREE.Mesh(bGeo, this.holeBridgeMat);
        this.holeBridgeMesh.visible = false;
        this.tunnelGroup.add(this.holeBridgeMesh);
      }
    }

    if (custom.arches.length > 0) {
      const archMat = this.meshCache.getArchMaterial(playable.archColor);
      this.archesMesh = new THREE.InstancedMesh(
        this.meshCache.archGeo1P,
        archMat,
        custom.arches.length
      );
      for (let i = 0; i < custom.arches.length; i++) {
        _vec3.set(0, 0, -custom.arches[i] * RING_SPACING);
        _quat.identity();
        _scale.set(1, 1, 1);
        _mat4.compose(_vec3, _quat, _scale);
        this.archesMesh.setMatrixAt(i, _mat4);
      }
      this.archesMesh.instanceMatrix.needsUpdate = true;
      this.archesMesh.computeBoundingSphere();
      this.scene.add(this.archesMesh);
    }

    const portalAccent = new THREE.Color(playable.accentColor).getHex();
    this.finishPortal = buildFinishPortal(-this.tunnelLength + 1.5, 0, portalAccent);
    this.scene.add(this.finishPortal.group);

    for (const pk of custom.pickups) {
      if (pk.ring < 0 || pk.ring >= this.numRings) continue;
      const angle = pk.segment * segmentAngle;
      const z = -(pk.ring + 0.5) * RING_SPACING;
      this.spawnPickup(pk.type, pk.ring, pk.segment, angle, z);
      const spawned = this.pickups[this.pickups.length - 1];
      if (spawned) {
        spawned.mesh.userData = {
          editorPickupId: pk.id,
          ring: pk.ring,
          segment: pk.segment,
        };
        this.editorPickables.push(spawned.mesh);
      }
    }

    if (!this.editorCursorMesh) {
      this.editorCursorMesh = new THREE.Mesh(
        this.meshCache.editorCursorGeo,
        this.meshCache.editorCursorMat
      );
      this.scene.add(this.editorCursorMesh);
    }
    this.editorCursorMesh.visible = isPreview;
    this.pickupIndex.rebuild(this.pickups);
  }

  private spawnPickup(
    type: PowerUpType,
    ring: number,
    segment: number,
    angle: number,
    z: number
  ): void {
    const mesh = buildPowerUpMesh(type);
    const r = APOTHEM - 1.35;
    mesh.position.set(Math.cos(angle) * r, Math.sin(angle) * r, z);
    this.pickupGroup.add(mesh);
    this.pickups.push({ mesh, type, ring, segment, angle, z, collected: false });
  }

  private clearPickups(): void {
    for (const p of this.pickups) {
      this.pickupGroup.remove(p.mesh);
      this.disposeObject(p.mesh);
    }
    this.pickups = [];
  }

  private clearPendingFinishTimers(): void {
    if (this.finishTimeout !== null) {
      window.clearTimeout(this.finishTimeout);
      this.finishTimeout = null;
    }
    if (this.finish2PTimeout !== null) {
      window.clearTimeout(this.finish2PTimeout);
      this.finish2PTimeout = null;
    }
  }

  private clearInfinite2P(): void {
    this.clearPendingFinishTimers();
    while (this.infiniteRoot.children.length > 0) {
      const child = this.infiniteRoot.children[0];
      this.infiniteRoot.remove(child);
      this.disposeObject(child);
    }
    this.runners2P = null;
  }

  private setSceneVisibilityForPhase(phase: GamePhase): void {
    const is2P = this.mode === 'infinite2p' && phase !== 'title';
    const showSingleTrack = this.editorPreviewActive || (phase !== 'title' && !is2P);

    document.body.dataset.enginePhase = this.editorPreviewActive ? 'editor' : phase;
    this.playerGroup.visible = !is2P && !this.editorPreviewActive;
    if (this.tunnelGroup) this.tunnelGroup.visible = showSingleTrack;
    if (this.archesMesh) this.archesMesh.visible = showSingleTrack;
    if (this.finishPortal) this.finishPortal.group.visible = showSingleTrack;
    this.pickupGroup.visible = showSingleTrack;
    if (this.editorCursorMesh) this.editorCursorMesh.visible = this.editorPreviewActive;
    if (this.menuAstrolabe) this.menuAstrolabe.visible = phase === 'title' && !this.editorPreviewActive;
    this.infiniteRoot.visible = is2P && !this.editorPreviewActive;
  }

  public setThemeMode(theme: ThemeMode): void {
    this.rebuildCosmicBackdrop(theme);
    this.buildStarfield(this.settings.starDensity);
    this.recenterCosmicField(this.phase === 'title' ? 0 : this.playerGroup.position.z);
    if (this.phase === 'title' && this.scene) {
      const hex = theme === 'light' ? 0xf1f5f9 : 0x04040e;
      this.scene.background = new THREE.Color(hex);
      this.scene.fog = new THREE.FogExp2(hex, theme === 'light' ? 0.0022 : 0.0036);
      this.renderFrame();
    }
  }

  public updateSettings(next: GameSettings): void {
    const prevStar = this.settings.starDensity;
    const prevShader = this.settings.shaderQuality;
    const prevPixel = this.settings.pixelRatioScale;
    const prevTheme = this.settings.theme;
    const prevVsync = this.settings.vsyncMode;
    this.settings = next;

    if (prevVsync !== next.vsyncMode) {
      this.framePacer?.resetVsyncState();
    }
    if (prevTheme !== next.theme) {
      this.setThemeMode(next.theme);
    }
    if (this.camera.fov !== next.fov) {
      this.camera.fov = next.fov;
      this.camera.updateProjectionMatrix();
    }
    if (this.runners2P) {
      for (const r of this.runners2P) {
        r.camera.fov = next.fov;
        r.camera.updateProjectionMatrix();
      }
    }
    if (prevPixel !== next.pixelRatioScale) {
      this.applyRendererQuality(this.mode === 'infinite2p');
    }
    if (prevStar !== next.starDensity) {
      this.buildStarfield(next.starDensity);
      this.recenterCosmicField(this.phase === 'title' ? 0 : this.playerGroup.position.z);
    }
    if (prevShader !== next.shaderQuality) {
      this.rebuildPlayerRig(this.activeSkinId);
    }
  }

  public setPreviewSkin(skinId: SkinId): void {
    this.activeSkinId = skinId;
    if (this.currentRigSkin !== skinId) {
      this.rebuildPlayerRig(skinId);
    }
  }

  public enterCustomEditorPreview(custom: CustomLevelDefinition, cursorRing: number): void {
    const wasPreview = this.editorPreviewActive;
    this.clearPendingFinishTimers();
    this.clearInfinite2P();
    this.applyRendererQuality(false);
    this.renderer.setScissorTest(false);
    const width = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
    const height = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
    this.renderer.setViewport(0, 0, width, height);

    this.phase = 'title';
    this.mode = 'custom';
    this.activeCustomLevel = custom;
    this.activeLevel = toPlayableLevelConfig(custom);
    this.editorPreviewActive = true;
    this.editorCursorRing = clampEditableRing(cursorRing, custom.lengthRings);
    if (!wasPreview) {
      this.resetEditorTunnelState(true);
    }

    this.buildCustomLevelGeometry(custom, true);
    this.setSceneVisibilityForPhase('title');
    this.applyEditorTunnelRotation(true);
    this.positionCustomEditorCamera(this.editorCursorRing);
    this.recenterCosmicField(-this.editorCursorRing * RING_SPACING);
    this.renderFrame();
  }

  public setCustomEditorCursorRing(cursorRing: number): void {
    if (!this.editorPreviewActive || !this.activeCustomLevel) return;
    this.editorCursorRing = clampEditableRing(cursorRing, this.activeCustomLevel.lengthRings);
    this.positionCustomEditorCamera(this.editorCursorRing);
    this.recenterCosmicField(-this.editorCursorRing * RING_SPACING);
    this.renderFrame();
  }

  public rotateCustomEditorBy(deltaRad: number): number {
    if (!this.editorPreviewActive) return 0;
    this.editorRotationZ = stepCustomEditorRotation(this.editorRotationZ, deltaRad);
    this.applyEditorTunnelRotation(true);
    this.renderFrame();
    return formatRotationDegrees(this.editorRotationZ);
  }

  public resetCustomEditorRotation(): number {
    this.editorRotationZ = 0;
    this.editorRotVelocity = 0;
    this.applyEditorTunnelRotation(true);
    if (this.editorPreviewActive) {
      this.renderFrame();
    }
    return 0;
  }

  public getCustomEditorRotationDeg(): number {
    return formatRotationDegrees(this.editorRotationZ);
  }

  private stepEditorCursorBy(deltaRings: number): void {
    if (!this.editorPreviewActive || !this.activeCustomLevel) return;
    const nextRing = clampEditableRing(
      this.editorCursorRing + deltaRings,
      this.activeCustomLevel.lengthRings
    );
    if (nextRing === this.editorCursorRing) return;
    this.setCustomEditorCursorRing(nextRing);
    this.callbacks.onEditorCursorChange?.(nextRing);
  }

  private resetEditorTunnelState(notify = false): void {
    this.editorRotationZ = 0;
    this.editorRotVelocity = 0;
    this.editorHeldLeft = false;
    this.editorHeldRight = false;
    this.editorHeldForward = false;
    this.editorHeldBackward = false;
    this.editorStepHoldTimer = 0;
    this.applyEditorTunnelRotation(notify);
  }

  private applyEditorTunnelRotation(forceNotify = false): void {
    const rot = this.editorRotationZ;
    if (this.tunnelGroup) this.tunnelGroup.rotation.z = rot;
    this.pickupGroup.rotation.z = rot;
    if (this.archesMesh) this.archesMesh.rotation.z = rot;
    if (this.finishPortal) this.finishPortal.group.rotation.z = rot;

    const deg = formatRotationDegrees(rot);
    if (forceNotify || deg !== this.lastReportedEditorRotDeg) {
      this.lastReportedEditorRotDeg = deg;
      this.callbacks.onEditorRotationChange?.(deg);
    }
  }

  private positionCustomEditorCamera(cursorRing: number): void {
    const width = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
    const height = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
    const focusZ = -cursorRing * RING_SPACING;

    this.resetPlayerTransformOrigin();
    this.camera.clearViewOffset();
    this.camera.up.set(0, 1, 0);
    this.camera.rotation.set(0, 0, 0);
    this.camera.aspect = width / height;
    this.camera.fov = this.settings.fov;
    this.camera.position.set(0, 1.4, focusZ + 17);
    this.camera.lookAt(0, -1.2, focusZ - 26);
    this.camera.updateProjectionMatrix();

    if (this.editorCursorMesh) {
      this.editorCursorMesh.position.set(0, 0, focusZ - RING_SPACING * 0.5);
      this.editorCursorMesh.visible = true;
    }
  }

  public pickCustomEditorTarget(clientX: number, clientY: number): EditorPickResult | null {
    if (!this.editorPreviewActive || !this.activeCustomLevel || this.editorPickables.length === 0) {
      return null;
    }
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    this.editorPointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.editorPointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.editorRaycaster.setFromCamera(this.editorPointer, this.camera);

    const hits = this.editorRaycaster.intersectObjects(this.editorPickables, true);
    if (hits.length === 0) return null;

    for (const hit of hits) {
      let cur: THREE.Object3D | null = hit.object;
      while (cur) {
        if (typeof cur.userData?.editorPickupId === 'string') {
          return {
            kind: 'pickup',
            pickupId: cur.userData.editorPickupId,
            ring: clampEditableRing(Number(cur.userData.ring) || 0, this.activeCustomLevel.lengthRings),
            segment: clampSegment(Number(cur.userData.segment) || 0),
          };
        }
        cur = cur.parent;
      }
    }

    const firstTileHit = hits[0];
    if (this.tunnelGroup) {
      this.tunnelGroup.updateMatrixWorld();
      this.tunnelGroup.worldToLocal(_vec3.copy(firstTileHit.point));
    } else {
      _vec3.copy(firstTileHit.point);
    }
    const segAngle = (Math.PI * 2) / SEGMENTS;
    const rawTheta = Math.atan2(_vec3.y, _vec3.x);
    const segIdx = Math.floor(normalizeAngle(rawTheta + segAngle * 0.5) / segAngle) % SEGMENTS;
    const rawRing = Math.floor(-_vec3.z / RING_SPACING);

    return {
      kind: 'tile',
      ring: clampEditableRing(rawRing, this.activeCustomLevel.lengthRings),
      segment: clampSegment(segIdx),
    };
  }

  public startCustomLevel(custom: CustomLevelDefinition, skinId: SkinId): void {
    this.clearPendingFinishTimers();
    this.clearInfinite2P();
    this.editorPreviewActive = false;
    this.resetEditorTunnelState();
    this.applyRendererQuality(false);
    this.renderer.setScissorTest(false);
    const width = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
    const height = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
    this.renderer.setViewport(0, 0, width, height);

    this.activeCustomLevel = custom;
    this.activeLevel = toPlayableLevelConfig(custom);
    this.activeChallenge = null;
    this.activeSkinId = skinId;
    this.isTutorial = false;
    this.mode = 'custom';

    if (this.currentRigSkin !== skinId) {
      this.rebuildPlayerRig(skinId);
    }

    this.buildCustomLevelGeometry(custom, false);
    this.setSceneVisibilityForPhase('playing');

    this.phase = 'playing';
    this.isFalling = false;
    this.isTimeStopped = false;
    this.tutorialStep = 0;
    this.tutorialTimer = 0;
    this.tutorialTitle = null;
    this.tutorialDesc = null;

    this.shardsRun = 0;
    this.shieldCharges = 0;
    this.shieldInvulnTimer = 0;
    this.skinCutsceneTimer = 0;
    if (this.cutsceneRingMesh) this.cutsceneRingMesh.visible = false;
    this.ballLight.intensity = 2.2;
    this.impactFrameTimer = 0;
    this.impactBannerTimer = 0;
    this.impactTitle = null;
    this.impactColor = null;
    document.body.dataset.impact = '0';

    this.activePowerUp = null;
    this.activePowerUpTimer = 0;
    this.magnetTimer = 0;
    this.boostPadTimer = 0;
    this.skinPowerCooldownTimer = 0;
    this.skinPowerActiveTimer = 0;
    this.hoverOffsetY = 0;
    this.rotVelocity = 0;
    this.fallVelocityY = 0;
    this.hitstopTimer = 0;
    this.cameraTrauma = 0;
    this.squashScale = 1;
    this.fovOffset = 0;
    this.cameraRollKick = 0;
    this.lastArchRingPassed = -1;
    this.currentSpeed = this.activeLevel.baseSpeed;

    this.applyGameplayCameraFraming();
    this.recenterCosmicField(0);

    this.clearHeldInputs();
    this.audio.setPaused(false);
    this.audio.startMusic();
    this.emitHud();
  }

  public startRun(
    levelId: number,
    skinId: SkinId,
    tutorialMode: boolean,
    challenge: ChallengeConfig | null = null
  ): void {
    this.clearPendingFinishTimers();
    this.clearInfinite2P();
    this.editorPreviewActive = false;
    this.resetEditorTunnelState();
    this.activeCustomLevel = null;
    this.applyRendererQuality(false);
    this.renderer.setScissorTest(false);
    const width = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
    const height = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
    this.renderer.setViewport(0, 0, width, height);

    this.activeLevel = getLevelById(challenge ? challenge.levelId : levelId);
    this.activeChallenge = challenge;
    this.activeSkinId = skinId;
    this.isTutorial = tutorialMode;
    this.mode = tutorialMode ? 'tutorial' : challenge ? 'challenge' : 'campaign';

    if (this.currentRigSkin !== skinId) {
      this.rebuildPlayerRig(skinId);
    }

    this.buildLevelGeometry(this.activeLevel, tutorialMode, challenge);
    this.setSceneVisibilityForPhase('playing');

    this.phase = 'playing';
    this.isFalling = false;
    this.isTimeStopped = false;
    this.tutorialStep = 0;
    this.tutorialTimer = 0;
    this.tutorialTitle = null;
    this.tutorialDesc = null;

    this.shardsRun = 0;
    this.shieldCharges = 0;
    this.shieldInvulnTimer = 0;
    this.skinCutsceneTimer = 0;
    if (this.cutsceneRingMesh) this.cutsceneRingMesh.visible = false;
    this.ballLight.intensity = 2.2;
    this.impactFrameTimer = 0;
    this.impactBannerTimer = 0;
    this.impactTitle = null;
    this.impactColor = null;
    document.body.dataset.impact = '0';

    this.activePowerUp = null;
    this.activePowerUpTimer = 0;
    this.magnetTimer = 0;
    this.boostPadTimer = 0;
    this.skinPowerCooldownTimer = 0;
    this.skinPowerActiveTimer = 0;
    this.hoverOffsetY = 0;
    this.rotVelocity = 0;
    this.fallVelocityY = 0;
    this.hitstopTimer = 0;
    this.cameraTrauma = 0;
    this.squashScale = 1;
    this.fovOffset = 0;
    this.cameraRollKick = 0;
    this.lastArchRingPassed = -1;
    this.currentSpeed = this.activeLevel.baseSpeed * (challenge?.speedMultiplier ?? 1);

    this.applyGameplayCameraFraming();
    this.recenterCosmicField(0);

    this.clearHeldInputs();
    this.audio.setPaused(false);
    this.audio.startMusic();
    this.emitHud();
  }

  public startInfinite2P(p1Skin: SkinId, p2Skin: SkinId): void {
    this.clearInfinite2P();
    this.clearPickups();
    this.editorPreviewActive = false;
    this.resetEditorTunnelState();
    this.applyRendererQuality(true);

    this.mode = 'infinite2p';
    this.phase = 'playing';
    this.isTutorial = false;
    this.activeChallenge = null;
    this.skinCutsceneTimer = 0;
    this.impactFrameTimer = 0;
    this.impactBannerTimer = 0;
    this.impactTitle = null;
    this.impactColor = null;
    document.body.dataset.impact = '0';

    this.scene.background = new THREE.Color(0x040615);
    this.scene.fog = new THREE.FogExp2(0x040615, 0.0055);

    const width = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
    const height = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
    const halfAspect = Math.max(0.4, (width / 2) / height);

    const createRunner = (playerIdx: 1 | 2, offsetX: number, skinId: SkinId): InfiniteRunnerState => {
      const containerGroup = new THREE.Group();
      this.infiniteRoot.add(containerGroup);

      const chunksGroup = new THREE.Group();
      containerGroup.add(chunksGroup);

      const rootGroup = new THREE.Group();
      rootGroup.position.set(offsetX, 0, 0);
      containerGroup.add(rootGroup);

      const rig = buildPlayerSkinGroup(skinId, this.settings.shaderQuality, this.bumpTexture);
      rig.group.position.set(0, BALL_Y_OFFSET, 0);
      rootGroup.add(rig.group);

      const skinCfg = getSkinById(skinId);
      const light = new THREE.PointLight(skinCfg.accentHex, 2.2, 34);
      light.position.set(0, BALL_Y_OFFSET + 2.2, -2);
      rootGroup.add(light);

      const camera = new THREE.PerspectiveCamera(this.settings.fov, halfAspect, 0.1, 620);
      camera.position.set(0, BALL_Y_OFFSET + 3.4, 8.8);
      camera.lookAt(0, BALL_Y_OFFSET + 0.4, -16);
      rootGroup.add(camera);

      const cutsceneRingMat = new THREE.MeshBasicMaterial({
        color: skinCfg.accentHex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const cutsceneRingMesh = new THREE.Mesh(this.meshCache.cutsceneRingGeo2P, cutsceneRingMat);
      cutsceneRingMesh.position.set(0, BALL_Y_OFFSET, 0);
      cutsceneRingMesh.visible = false;
      rootGroup.add(cutsceneRingMesh);

      const runner: InfiniteRunnerState = {
        playerIdx,
        offsetX,
        skinId,
        containerGroup,
        chunksGroup,
        rootGroup,
        rig,
        light,
        camera,
        cutsceneRingMesh,
        cutsceneRingMat,
        chunks: [],
        holeGrid: new Map(),
        nextChunkRing: -START_EXTRA_RINGS,
        zPos: 0,
        speed: 0.92,
        rotVelocity: 0,
        fallVelocityY: 0,
        alive: true,
        isFalling: false,
        shards: 0,
        shieldCharges: 0,
        shieldInvulnTimer: 0,
        activePowerUp: null,
        activePowerUpTimer: 0,
        magnetTimer: 0,
        ability: createIdleAbilitySlotState(),
        impactFrameTimer: 0,
        impactMode: null,
        impactTitle: null,
        impactColor: null,
        impactBannerTimer: 0,
        hitstopTimer: 0,
        hoverOffsetY: 0,
        squashScale: 1,
        fovOffset: 0,
        cameraRollKick: 0,
        cameraTrauma: 0,
        lastBridgeVisible: false,
        heldLeft: false,
        heldRight: false,
      };

      // Stagger initial chunk counts (P1: 3 chunks, P2: 4 chunks) so future chunk builds never spike simultaneously!
      const initialChunkCount = playerIdx === 1 ? 3 : 4;
      for (let i = 0; i < initialChunkCount; i++) {
        this.appendInfiniteChunk(runner);
      }

      return runner;
    };

    const r1 = createRunner(1, -150, p1Skin);
    const r2 = createRunner(2, 150, p2Skin);
    this.runners2P = [r1, r2];

    this.setSceneVisibilityForPhase('playing');
    this.recenterCosmicField(0, r1.offsetX);
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, r1.camera);
      this.renderer.compile(this.scene, r2.camera);
    }
    this.clearHeldInputs();
    this.audio.setPaused(false);
    this.audio.startMusic();
    this.emitHud();
  }

  private appendInfiniteChunk(runner: InfiniteRunnerState): void {
    const startRing = runner.nextChunkRing;
    const endRing = startRing + INF_CHUNK_RINGS;
    runner.nextChunkRing = endRing;

    const chunkGroup = new THREE.Group();
    chunkGroup.position.set(runner.offsetX, 0, 0);
    runner.chunksGroup.add(chunkGroup);

    const segmentAngle = (Math.PI * 2) / SEGMENTS;
    const posBuf = this.chunkPool.pos;
    const normBuf = this.chunkPool.norm;
    const colBuf = this.chunkPool.col;
    const uvBuf = this.chunkPool.uv;
    const idxBuf = this.chunkPool.idx;
    const bPosBuf = this.chunkPool.bridgePos;
    const bNormBuf = this.chunkPool.bridgeNorm;
    const bUvBuf = this.chunkPool.bridgeUv;
    const bIdxBuf = this.chunkPool.bridgeIdx;

    const pickups: SpawnedPickup[] = [];
    let vertexOffset = 0;
    let indexOffset = 0;
    let bVertexOffset = 0;
    let bIndexOffset = 0;

    // Cycle through the level dominant themes every 40 rings as distance increases!
    const themeIdx = Math.max(0, Math.floor(Math.max(0, startRing) / INF_CHUNK_RINGS)) % LEVELS.length;
    const themeLevel = LEVELS[themeIdx];
    const powerTypes: PowerUpType[] = ['shield', 'turbo', 'magnet', 'bridge', 'nova'];

    for (let r = startRing; r < endRing; r++) {
      const row = new Array(SEGMENTS).fill(false);
      if (r >= 0) {
        runner.holeGrid.set(r, row);
      }

      const isSafeZone = r < 24;
      const difficultyRamp = Math.min(1.0, Math.max(0, r / 600));
      const holeProb = 0.09 + 0.13 * difficultyRamp;
      const maxHoles = r > 220 ? 3 : 2;

      const z1 = -r * RING_SPACING;
      const z2 = -(r + 1) * RING_SPACING;
      let holesInRing = 0;

      for (let s = 0; s < SEGMENTS; s++) {
        let isHole = false;
        if (!isSafeZone && r >= 0 && Math.random() < holeProb && holesInRing < maxHoles) {
          isHole = true;
          holesInRing++;
        }
        if (r >= 0) row[s] = isHole;

        const centerAngle = s * segmentAngle;
        const a1 = centerAngle - segmentAngle / 2;
        const a2 = centerAngle + segmentAngle / 2;
        const cos1 = Math.cos(a1);
        const sin1 = Math.sin(a1);
        const cos2 = Math.cos(a2);
        const sin2 = Math.sin(a2);

        if (isHole) {
          const p3 = bVertexOffset * 3;
          bPosBuf[p3] = TUNNEL_RADIUS * cos1;
          bPosBuf[p3 + 1] = TUNNEL_RADIUS * sin1;
          bPosBuf[p3 + 2] = z1;
          bPosBuf[p3 + 3] = TUNNEL_RADIUS * cos2;
          bPosBuf[p3 + 4] = TUNNEL_RADIUS * sin2;
          bPosBuf[p3 + 5] = z1;
          bPosBuf[p3 + 6] = TUNNEL_RADIUS * cos1;
          bPosBuf[p3 + 7] = TUNNEL_RADIUS * sin1;
          bPosBuf[p3 + 8] = z2;
          bPosBuf[p3 + 9] = TUNNEL_RADIUS * cos2;
          bPosBuf[p3 + 10] = TUNNEL_RADIUS * sin2;
          bPosBuf[p3 + 11] = z2;

          bNormBuf[p3] = -cos1;
          bNormBuf[p3 + 1] = -sin1;
          bNormBuf[p3 + 2] = 0;
          bNormBuf[p3 + 3] = -cos2;
          bNormBuf[p3 + 4] = -sin2;
          bNormBuf[p3 + 5] = 0;
          bNormBuf[p3 + 6] = -cos1;
          bNormBuf[p3 + 7] = -sin1;
          bNormBuf[p3 + 8] = 0;
          bNormBuf[p3 + 9] = -cos2;
          bNormBuf[p3 + 10] = -sin2;
          bNormBuf[p3 + 11] = 0;

          const u2 = bVertexOffset * 2;
          bUvBuf[u2] = 0;
          bUvBuf[u2 + 1] = 0;
          bUvBuf[u2 + 2] = 1;
          bUvBuf[u2 + 3] = 0;
          bUvBuf[u2 + 4] = 0;
          bUvBuf[u2 + 5] = 1;
          bUvBuf[u2 + 6] = 1;
          bUvBuf[u2 + 7] = 1;

          bIdxBuf[bIndexOffset] = bVertexOffset;
          bIdxBuf[bIndexOffset + 1] = bVertexOffset + 2;
          bIdxBuf[bIndexOffset + 2] = bVertexOffset + 1;
          bIdxBuf[bIndexOffset + 3] = bVertexOffset + 1;
          bIdxBuf[bIndexOffset + 4] = bVertexOffset + 2;
          bIdxBuf[bIndexOffset + 5] = bVertexOffset + 3;
          bVertexOffset += 4;
          bIndexOffset += 6;
        } else {
          const p3 = vertexOffset * 3;
          posBuf[p3] = TUNNEL_RADIUS * cos1;
          posBuf[p3 + 1] = TUNNEL_RADIUS * sin1;
          posBuf[p3 + 2] = z1;
          posBuf[p3 + 3] = TUNNEL_RADIUS * cos2;
          posBuf[p3 + 4] = TUNNEL_RADIUS * sin2;
          posBuf[p3 + 5] = z1;
          posBuf[p3 + 6] = TUNNEL_RADIUS * cos1;
          posBuf[p3 + 7] = TUNNEL_RADIUS * sin1;
          posBuf[p3 + 8] = z2;
          posBuf[p3 + 9] = TUNNEL_RADIUS * cos2;
          posBuf[p3 + 10] = TUNNEL_RADIUS * sin2;
          posBuf[p3 + 11] = z2;

          normBuf[p3] = -cos1;
          normBuf[p3 + 1] = -sin1;
          normBuf[p3 + 2] = 0;
          normBuf[p3 + 3] = -cos2;
          normBuf[p3 + 4] = -sin2;
          normBuf[p3 + 5] = 0;
          normBuf[p3 + 6] = -cos1;
          normBuf[p3 + 7] = -sin1;
          normBuf[p3 + 8] = 0;
          normBuf[p3 + 9] = -cos2;
          normBuf[p3 + 10] = -sin2;
          normBuf[p3 + 11] = 0;

          this.computeTileColor(themeLevel, r, s);
          colBuf[p3] = _color.r;
          colBuf[p3 + 1] = _color.g;
          colBuf[p3 + 2] = _color.b;
          colBuf[p3 + 3] = _color.r;
          colBuf[p3 + 4] = _color.g;
          colBuf[p3 + 5] = _color.b;
          colBuf[p3 + 6] = _color.r;
          colBuf[p3 + 7] = _color.g;
          colBuf[p3 + 8] = _color.b;
          colBuf[p3 + 9] = _color.r;
          colBuf[p3 + 10] = _color.g;
          colBuf[p3 + 11] = _color.b;

          const u2 = vertexOffset * 2;
          uvBuf[u2] = 0;
          uvBuf[u2 + 1] = 0;
          uvBuf[u2 + 2] = 1;
          uvBuf[u2 + 3] = 0;
          uvBuf[u2 + 4] = 0;
          uvBuf[u2 + 5] = 1;
          uvBuf[u2 + 6] = 1;
          uvBuf[u2 + 7] = 1;

          idxBuf[indexOffset] = vertexOffset;
          idxBuf[indexOffset + 1] = vertexOffset + 2;
          idxBuf[indexOffset + 2] = vertexOffset + 1;
          idxBuf[indexOffset + 3] = vertexOffset + 1;
          idxBuf[indexOffset + 4] = vertexOffset + 2;
          idxBuf[indexOffset + 5] = vertexOffset + 3;
          vertexOffset += 4;
          indexOffset += 6;

          if (r > 12 && r % 4 === 0) {
            const roll = Math.random();
            if (roll < 0.022) {
              const pType = powerTypes[Math.floor(Math.random() * powerTypes.length)];
              const mesh = buildPowerUpMesh(pType);
              const rad = APOTHEM - 1.35;
              const midZ = (z1 + z2) * 0.5;
              mesh.position.set(Math.cos(centerAngle) * rad, Math.sin(centerAngle) * rad, midZ);
              chunkGroup.add(mesh);
              pickups.push({ mesh, type: pType, ring: r, segment: s, angle: centerAngle, z: midZ, collected: false });
            } else if (roll < 0.075) {
              const mesh = buildPowerUpMesh('shard');
              const rad = APOTHEM - 1.35;
              const midZ = (z1 + z2) * 0.5;
              mesh.position.set(Math.cos(centerAngle) * rad, Math.sin(centerAngle) * rad, midZ);
              chunkGroup.add(mesh);
              pickups.push({ mesh, type: 'shard', ring: r, segment: s, angle: centerAngle, z: midZ, collected: false });
            }
          }
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(posBuf.subarray(0, vertexOffset * 3)), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(normBuf.subarray(0, vertexOffset * 3)), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colBuf.subarray(0, vertexOffset * 3)), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvBuf.subarray(0, vertexOffset * 2)), 2));
    geo.setIndex(new THREE.BufferAttribute(new Uint16Array(idxBuf.subarray(0, indexOffset)), 1));

    const tunnelMesh = new THREE.Mesh(geo, this.meshCache.tunnelMat);
    chunkGroup.add(tunnelMesh);

    let bridgeMesh: THREE.Mesh | undefined;
    if (bIndexOffset > 0) {
      const bGeo = new THREE.BufferGeometry();
      bGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bPosBuf.subarray(0, bVertexOffset * 3)), 3));
      bGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(bNormBuf.subarray(0, bVertexOffset * 3)), 3));
      bGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bUvBuf.subarray(0, bVertexOffset * 2)), 2));
      bGeo.setIndex(new THREE.BufferAttribute(new Uint16Array(bIdxBuf.subarray(0, bIndexOffset)), 1));
      bridgeMesh = new THREE.Mesh(bGeo, this.meshCache.bridgeMat);
      bridgeMesh.visible = runner.activePowerUp === 'bridge';
      chunkGroup.add(bridgeMesh);
    }

    // 2 glowing theme arches per chunk (using cached arch geometry & material per theme color)
    const archMat = this.meshCache.getArchMaterial(themeLevel.archColor);
    for (const archOffset of [14, 42]) {
      const archRing = startRing + archOffset;
      if (archRing > 0) {
        const arch = new THREE.Mesh(this.meshCache.archGeo2P, archMat);
        arch.position.set(0, 0, -archRing * RING_SPACING);
        chunkGroup.add(arch);
      }
    }

    runner.chunks.push({ startRing, endRing, group: chunkGroup, bridgeMesh, pickups });
  }

  public setPaused(paused: boolean): void {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    this.phase = paused ? 'paused' : 'playing';
    this.audio.setPaused(paused);
    if (paused) this.clearHeldInputs();
  }

  public returnToTitle(skinId: SkinId): void {
    this.clearPendingFinishTimers();
    this.clearInfinite2P();
    this.editorPreviewActive = false;
    this.resetEditorTunnelState();
    this.activeCustomLevel = null;
    this.applyRendererQuality(false);
    this.mode = 'campaign';
    this.activeChallenge = null;
    this.phase = 'title';
    this.isTutorial = false;
    this.isFalling = false;
    this.isTimeStopped = false;
    this.hitstopTimer = 0;
    this.cameraTrauma = 0;
    this.fovOffset = 0;
    this.cameraRollKick = 0;
    this.squashScale = 1;
    this.skinCutsceneTimer = 0;
    if (this.cutsceneRingMesh) this.cutsceneRingMesh.visible = false;
    this.ballLight.intensity = 2.2;
    this.impactFrameTimer = 0;
    this.impactBannerTimer = 0;
    this.impactTitle = null;
    this.impactColor = null;
    this.tutorialTitle = null;
    this.tutorialDesc = null;
    document.body.dataset.impact = '0';
    this.audio.setPaused(false);
    this.audio.stopMusic();
    this.clearHeldInputs();

    this.renderer.setScissorTest(false);
    const width = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
    const height = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
    this.renderer.setViewport(0, 0, width, height);

    const titleBgHex = this.settings.theme === 'light' ? 0xf1f5f9 : 0x04040e;
    this.scene.background = new THREE.Color(titleBgHex);
    this.scene.fog = new THREE.FogExp2(titleBgHex, this.settings.theme === 'light' ? 0.0022 : 0.0036);

    this.setPreviewSkin(skinId);
    this.setSceneVisibilityForPhase('title');
    this.applyTitleCameraFraming();
    this.recenterCosmicField(0);
    this.renderFrame();
  }

  public enterPermanentQuit(): void {
    this.clearPendingFinishTimers();
    this.clearInfinite2P();
    this.editorPreviewActive = false;
    this.resetEditorTunnelState();
    this.phase = 'quit';
    this.isFalling = false;
    this.isTimeStopped = false;
    this.hitstopTimer = 0;
    this.skinCutsceneTimer = 0;
    this.impactFrameTimer = 0;
    this.impactBannerTimer = 0;
    document.body.dataset.impact = '0';
    document.body.dataset.enginePhase = 'quit';
    this.audio.setPaused(true);
    this.audio.stopMusic();
    this.clearHeldInputs();

    this.renderer.setScissorTest(false);
    const width = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
    const height = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
    this.renderer.setViewport(0, 0, width, height);

    const bgHex = this.settings.theme === 'light' ? 0xf1f5f9 : 0x04040e;
    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.FogExp2(bgHex, this.settings.theme === 'light' ? 0.0022 : 0.0036);
    this.setSceneVisibilityForPhase('title');
    if (this.menuAstrolabe) this.menuAstrolabe.visible = false;
    this.playerGroup.visible = false;
    this.recenterCosmicField(0);
    this.renderFrame();
  }

  public setTouchSteer(dir: -1 | 0 | 1): void {
    this.touchSteer = dir;
  }

  private beginSkinCutscene(skinId: SkinId, playerNum: 1 | 2, isSplitScreen: boolean): void {
    const skinCfg = getSkinById(skinId);
    const dur = isSplitScreen ? 0.78 : 1.02;
    this.skinCutsceneDuration = dur;
    this.skinCutsceneTimer = dur;
    this.skinCutsceneSeq++;
    this.skinCutsceneSkin = skinId;
    this.skinCutscenePlayerNum = playerNum;
    this.skinCutscenePhase = 'impact';

    if (!isSplitScreen) {
      const flashSkins: SkinId[] = ['solar', 'zenith', 'celestial'];
      const impactMode = flashSkins.includes(skinId) ? 'flash' : 'invert';
      document.body.dataset.impact = impactMode;
      this.impactFrameTimer = 0.24;
      this.hitstopTimer = 0.08;
      this.cameraTrauma = Math.max(this.cameraTrauma, 0.74);
      this.ballLight.intensity = 6.5;

      const secHex = new THREE.Color(skinCfg.secondaryColor).getHex();
      if (this.cutsceneRingMesh && this.cutsceneRingMat) {
        this.cutsceneRingMat.color.setHex(skinCfg.accentHex);
        this.cutsceneRingMat.opacity = 0.95;
        this.cutsceneRingMesh.scale.set(0.6, 0.6, 0.6);
        this.cutsceneRingMesh.rotation.set(Math.PI * 0.2, Math.PI * 0.1, 0);
        this.cutsceneRingMesh.visible = true;
      }
      if (this.playerRig) {
        this.playerGroup.updateMatrixWorld();
        this.playerRig.group.getWorldPosition(_vec3);
        this.spawnBurst(_vec3.x, _vec3.y, _vec3.z, skinCfg.accentHex, 24);
        this.spawnBurst(_vec3.x, _vec3.y, _vec3.z, secHex, 18);
      }
    } else {
      document.body.dataset.impact = 'chroma';
      this.impactFrameTimer = 0.14;
    }

    this.audio.playCutsceneSfx(skinId);
  }

  public triggerSkinPower(): void {
    if (this.phase !== 'playing' || this.isFalling || this.mode === 'infinite2p') return;
    if (this.isTimeStopped) {
      this.isTimeStopped = false;
      this.tutorialTitle = null;
      this.tutorialDesc = null;
      this.emitHud();
      return;
    }
    if (this.isTutorial) return;
    if (this.skinPowerCooldownTimer > 0 || this.skinPowerActiveTimer > 0) return;

    const skinCfg = getSkinById(this.activeSkinId);
    this.skinPowerActiveTimer = skinCfg.powerDuration;
    this.skinPowerCooldownTimer = skinCfg.powerCooldown;
    this.squashScale = 1.38;

    // Every single skin launches a dedicated multi-phase Cutscene + Impact Frame!
    this.beginSkinCutscene(this.activeSkinId, 1, false);

    if (this.activeSkinId === 'prism') {
      this.fovOffset = 14;
      this.cameraRollKick = 0.12;
    } else if (this.activeSkinId === 'sakura') {
      if (!this.activeChallenge?.noShields) {
        this.shieldCharges = Math.min(2, this.shieldCharges + 1);
      }
      this.fovOffset = 10;
      this.cameraRollKick = -0.1;
    } else if (this.activeSkinId === 'solar') {
      if (!this.activeChallenge?.noShields) {
        this.shieldCharges = Math.min(2, this.shieldCharges + 1);
      }
      this.fovOffset = 16;
      this.cameraRollKick = 0.15;
    } else if (this.activeSkinId === 'aurora') {
      this.fovOffset = 12;
      this.cameraRollKick = -0.12;
    } else if (this.activeSkinId === 'chronos') {
      this.rotVelocity = 0;
      this.fovOffset = 11;
      this.cameraRollKick = 0.1;
    } else if (this.activeSkinId === 'magnetar') {
      this.fovOffset = 13;
      this.cameraRollKick = -0.14;
    } else if (this.activeSkinId === 'zenith') {
      this.fovOffset = 20;
      this.cameraRollKick = 0.16;
    } else if (this.activeSkinId === 'omega') {
      const currentAbsZ = Math.abs(this.playerGroup.position.z);
      const targetZ = Math.max(
        currentAbsZ,
        Math.min(this.tunnelLength - 40, currentAbsZ + OMEGA_WARP_DISTANCE)
      );
      const ringIdx = Math.floor(targetZ / RING_SPACING);
      const currentSeg = Math.floor(
        ((normalizeAngle(1.5 * Math.PI + this.playerGroup.rotation.z) + Math.PI / SEGMENTS) /
          ((Math.PI * 2) / SEGMENTS)) %
          SEGMENTS
      );
      if (this.holeGrid[ringIdx]?.[currentSeg]) {
        this.playerGroup.rotation.z = findSafeAdjacentRotation(
          ringIdx,
          currentSeg,
          this.holeGrid,
          SEGMENTS,
          this.playerGroup.rotation.z
        );
      }
      this.playerGroup.position.z = -targetZ;
      this.shieldInvulnTimer = Math.max(
        this.shieldInvulnTimer,
        skinCfg.powerDuration + OMEGA_POST_ABILITY_IFRAME
      );
      this.fovOffset = 22;
      this.cameraRollKick = -0.2;
    } else if (this.activeSkinId === 'celestial') {
      if (!this.activeChallenge?.noShields) {
        this.shieldCharges = Math.min(2, this.shieldCharges + 1);
      }
      this.fovOffset = 17;
      this.cameraRollKick = 0.14;
    }
    this.emitHud();
  }

  private triggerImpactFrame(title: string, color: string): void {
    this.impactFrameTimer = 0.2;
    this.impactBannerTimer = 1.15;
    this.impactTitle = title;
    this.impactColor = color;
    this.hitstopTimer = 0.055;
    this.cameraTrauma = Math.max(this.cameraTrauma, 0.72);
    this.fovOffset = 18;
    this.cameraRollKick = (Math.random() > 0.5 ? 1 : -1) * 0.14;
    this.squashScale = 1.38;
    // Use bright vivid cosmic glow instead of negative invert filter
    document.body.dataset.impact = 'nova';
    this.audio.playSfx('impact');
  }

  private triggerRunner2PPower(runner: InfiniteRunnerState): void {
    if (!runner.alive || runner.ability.cooldownTimer > 0 || runner.ability.activeTimer > 0) return;
    const skinCfg = getSkinById(runner.skinId);
    runner.ability = triggerPlayerAbilitySlot(runner.ability, runner.skinId, 0.78);
    runner.squashScale = 1.34;
    runner.cameraTrauma = Math.max(runner.cameraTrauma, 0.58);
    runner.light.intensity = 6.2;
    runner.hitstopTimer = 0.055;

    const flashSkins: SkinId[] = ['solar', 'zenith', 'celestial'];
    runner.impactMode = flashSkins.includes(runner.skinId) ? 'flash' : 'invert';
    runner.impactFrameTimer = 0.22;

    runner.cutsceneRingMat.color.setHex(skinCfg.accentHex);
    runner.cutsceneRingMat.opacity = 0.95;
    runner.cutsceneRingMesh.scale.set(0.6, 0.6, 0.6);
    runner.cutsceneRingMesh.rotation.set(Math.PI * 0.2, Math.PI * 0.1, 0);
    runner.cutsceneRingMesh.visible = true;

    this.audio.playCutsceneSfx(runner.skinId);

    runner.rootGroup.updateMatrixWorld();
    runner.rig.group.getWorldPosition(_vec3);
    const secHex = new THREE.Color(skinCfg.secondaryColor).getHex();
    this.spawnBurst(_vec3.x, _vec3.y, _vec3.z, skinCfg.accentHex, 18);
    this.spawnBurst(_vec3.x, _vec3.y, _vec3.z, secHex, 12);

    if (runner.skinId === 'prism') {
      runner.fovOffset = 12;
      runner.cameraRollKick = 0.1;
    } else if (runner.skinId === 'solar' || runner.skinId === 'sakura' || runner.skinId === 'celestial') {
      runner.shieldCharges = Math.min(2, runner.shieldCharges + 1);
      runner.fovOffset = runner.skinId === 'celestial' ? 14 : 11;
      runner.cameraRollKick = runner.skinId === 'sakura' ? -0.09 : 0.11;
    } else if (runner.skinId === 'chronos') {
      runner.rotVelocity = 0;
      runner.fovOffset = 9;
      runner.cameraRollKick = 0.09;
    } else if (runner.skinId === 'zenith') {
      runner.fovOffset = 15;
      runner.cameraRollKick = 0.13;
    } else if (runner.skinId === 'omega') {
      runner.zPos += OMEGA_WARP_DISTANCE;
      runner.rootGroup.position.z = -runner.zPos;
      const postWarpRing = Math.floor(runner.zPos / RING_SPACING);
      while (runner.nextChunkRing - postWarpRing < INF_CHUNK_RINGS * 2.1) {
        this.appendInfiniteChunk(runner);
      }
      runner.shieldInvulnTimer = Math.max(
        runner.shieldInvulnTimer,
        skinCfg.powerDuration + OMEGA_POST_ABILITY_IFRAME
      );
      runner.fovOffset = 16;
      runner.cameraRollKick = -0.16;
      runner.cameraTrauma = 0.6;
    } else {
      runner.fovOffset = 11;
      runner.cameraRollKick = -0.1;
    }
    this.emitHud();
  }

  public resumeTutorialStep(): void {
    if (this.isTimeStopped) {
      this.isTimeStopped = false;
      this.tutorialTitle = null;
      this.tutorialDesc = null;
      this.emitHud();
    }
  }

  private clearHeldInputs(): void {
    this.heldLeft = false;
    this.heldRight = false;
    this.touchSteer = 0;
    this.editorHeldLeft = false;
    this.editorHeldRight = false;
    this.editorHeldForward = false;
    this.editorHeldBackward = false;
    this.editorStepHoldTimer = 0;
    this.editorRotVelocity = 0;
    if (this.runners2P) {
      this.runners2P[0].heldLeft = false;
      this.runners2P[0].heldRight = false;
      this.runners2P[1].heldLeft = false;
      this.runners2P[1].heldRight = false;
    }
  }

  private attachListeners(): void {
    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);
    window.addEventListener('blur', this.handleBlurBound);
    document.addEventListener('visibilitychange', this.handleVisibilityBound);
  }

  private onResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
    const height = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
    this.renderer.setSize(width, height);

    if (this.editorPreviewActive) {
      this.positionCustomEditorCamera(this.editorCursorRing);
    } else if (this.phase === 'title') {
      this.applyTitleCameraFraming();
    } else if (this.mode === 'infinite2p' && this.runners2P) {
      const halfAspect = Math.max(0.4, (width / 2) / height);
      for (const r of this.runners2P) {
        r.camera.aspect = halfAspect;
        r.camera.updateProjectionMatrix();
      }
    } else {
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
    }
    this.renderFrame();
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (this.editorPreviewActive) {
      const activeEl = document.activeElement as HTMLElement | null;
      const tag = activeEl?.tagName;
      if (
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        (tag === 'INPUT' && (activeEl as HTMLInputElement).type !== 'range')
      ) {
        return;
      }
      const ekb = this.settings.editorKeyBindings || {
        forward: 'KeyW',
        backward: 'KeyS',
        rotateLeft: 'ArrowLeft',
        rotateRight: 'ArrowRight',
      };
      const nudge = (Math.PI * 2) / SEGMENTS / 2;

      if (e.code === ekb.rotateLeft) {
        e.preventDefault();
        this.editorHeldLeft = true;
        if (!e.repeat) {
          this.rotateCustomEditorBy(nudge);
        }
      }
      if (e.code === ekb.rotateRight) {
        e.preventDefault();
        this.editorHeldRight = true;
        if (!e.repeat) {
          this.rotateCustomEditorBy(-nudge);
        }
      }
      if (e.code === ekb.forward) {
        e.preventDefault();
        this.editorHeldForward = true;
        if (!e.repeat) {
          this.stepEditorCursorBy(1);
          this.editorStepHoldTimer = 0.22;
        }
      }
      if (e.code === ekb.backward) {
        e.preventDefault();
        this.editorHeldBackward = true;
        if (!e.repeat) {
          this.stepEditorCursorBy(-1);
          this.editorStepHoldTimer = 0.22;
        }
      }
      return;
    }

    if (this.phase !== 'playing' && this.phase !== 'paused') return;

    const kb = this.settings.keyBindings;
    if (e.code === kb.pause || e.code === 'KeyP' || e.code === 'Escape') {
      if (!e.repeat) {
        this.callbacks.onRequestPauseToggle();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    if (this.mode === 'infinite2p' && this.runners2P) {
      const [p1, p2] = this.runners2P;
      const kb2 = this.settings.p2KeyBindings;
      if (e.code === kb.left) p1.heldLeft = true;
      if (e.code === kb.right) p1.heldRight = true;
      if (e.code === kb.power && !e.repeat) {
        e.preventDefault();
        this.triggerRunner2PPower(p1);
      }

      if (e.code === kb2.left) p2.heldLeft = true;
      if (e.code === kb2.right) p2.heldRight = true;
      if (e.code === kb2.power && !e.repeat) {
        e.preventDefault();
        this.triggerRunner2PPower(p2);
      }
      return;
    }

    if (e.code === kb.left || e.code === 'ArrowLeft' || e.code === 'KeyA') {
      this.heldLeft = true;
    }
    if (e.code === kb.right || e.code === 'ArrowRight' || e.code === 'KeyD') {
      this.heldRight = true;
    }
    if ((e.code === kb.power || e.code === 'Space' || e.code === 'KeyE') && !e.repeat) {
      e.preventDefault();
      this.triggerSkinPower();
    }
  }

  private onKeyUp(e: KeyboardEvent): void {
    if (this.editorPreviewActive) {
      const ekb = this.settings.editorKeyBindings || {
        forward: 'KeyW',
        backward: 'KeyS',
        rotateLeft: 'ArrowLeft',
        rotateRight: 'ArrowRight',
      };
      if (e.code === ekb.rotateLeft) this.editorHeldLeft = false;
      if (e.code === ekb.rotateRight) this.editorHeldRight = false;
      if (e.code === ekb.forward) this.editorHeldForward = false;
      if (e.code === ekb.backward) this.editorHeldBackward = false;
      return;
    }

    const kb = this.settings.keyBindings;
    if (this.mode === 'infinite2p' && this.runners2P) {
      const [p1, p2] = this.runners2P;
      const kb2 = this.settings.p2KeyBindings;
      if (e.code === kb.left) p1.heldLeft = false;
      if (e.code === kb.right) p1.heldRight = false;
      if (e.code === kb2.left) p2.heldLeft = false;
      if (e.code === kb2.right) p2.heldRight = false;
      return;
    }

    if (e.code === kb.left || e.code === 'ArrowLeft' || e.code === 'KeyA') {
      this.heldLeft = false;
    }
    if (e.code === kb.right || e.code === 'ArrowRight' || e.code === 'KeyD') {
      this.heldRight = false;
    }
  }

  private scheduleNextFrame(tick: () => void): void {
    const res = this.framePacer.scheduleNext(
      tick,
      this.isSoftwareGl,
      (cb) => this.afterDraw(cb)
    );
    this.lastFrameFromRaf = res.fromRaf;
  }

  private startLoop(): void {
    this.lastTimeMs = performance.now();
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTimeMs) / 1000;
      this.lastTimeMs = now;

      const pacing = this.framePacer.stepFrame(
        rawDt,
        this.lastFrameFromRaf,
        this.settings.vsyncMode || 'adaptive'
      );
      this.currentFps = pacing.fps;
      this.update(pacing.dt);
      this.renderFrame();
      this.scheduleNextFrame(tick);
    };

    if (this.isSoftwareGl) {
      this.lastFrameFromRaf = false;
      this.afterDraw(tick);
    } else {
      this.scheduleNextFrame(tick);
    }
  }

  private renderFrame(): void {
    if (this.mode === 'infinite2p' && this.phase !== 'title' && this.phase !== 'quit' && this.runners2P) {
      const width = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
      const height = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
      const halfW = Math.floor(width / 2);
      const [p1, p2] = this.runners2P;

      this.renderer.setScissorTest(true);

      // Left viewport: Player 1 (isolated visibility & per-viewport cosmic backdrop clearance)
      p1.containerGroup.visible = true;
      p2.containerGroup.visible = false;
      const p1Backdrop = compute2PBackdropPlacement(p1.offsetX, p1.zPos);
      if (this.starfieldPoints) {
        this.starfieldPoints.position.set(p1Backdrop.groupX, 0, p1Backdrop.groupZ);
      }
      if (this.cosmicBackdrop) {
        this.cosmicBackdrop.group.position.set(p1Backdrop.groupX, p1Backdrop.groupY, p1Backdrop.groupZ);
      }
      this.renderer.setViewport(0, 0, halfW, height);
      this.renderer.setScissor(0, 0, halfW, height);
      this.renderer.render(this.scene, p1.camera);

      // Right viewport: Player 2 (isolated visibility & per-viewport cosmic backdrop clearance)
      p1.containerGroup.visible = false;
      p2.containerGroup.visible = true;
      const p2Backdrop = compute2PBackdropPlacement(p2.offsetX, p2.zPos);
      if (this.starfieldPoints) {
        this.starfieldPoints.position.set(p2Backdrop.groupX, 0, p2Backdrop.groupZ);
      }
      if (this.cosmicBackdrop) {
        this.cosmicBackdrop.group.position.set(p2Backdrop.groupX, p2Backdrop.groupY, p2Backdrop.groupZ);
      }
      this.renderer.setViewport(halfW, 0, width - halfW, height);
      this.renderer.setScissor(halfW, 0, width - halfW, height);
      this.renderer.render(this.scene, p2.camera);

      p1.containerGroup.visible = true;
      p2.containerGroup.visible = true;
      this.renderer.setScissorTest(false);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.framePacer.trackExternalTimeout(window.setTimeout(cb, 80));
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.framePacer.trackExternalTimeout(window.setTimeout(poll, 5));
      } else {
        if (sync) gl.deleteSync(sync);
        this.framePacer.trackExternalTimeout(window.setTimeout(cb, 80));
      }
    };
    this.framePacer.trackExternalTimeout(window.setTimeout(poll, 5));
  }

  private update(dt: number): void {
    this.elapsedTime += dt;

    if (this.impactFrameTimer > 0) {
      this.impactFrameTimer = Math.max(0, this.impactFrameTimer - dt);
      if (this.skinCutsceneTimer > 0 && this.impactFrameTimer <= 0.11 && document.body.dataset.impact !== 'chroma') {
        document.body.dataset.impact = 'chroma';
      }
      if (this.impactFrameTimer <= 0) {
        document.body.dataset.impact = '0';
      }
    }
    if (this.impactBannerTimer > 0) {
      this.impactBannerTimer = Math.max(0, this.impactBannerTimer - dt);
      if (this.impactBannerTimer <= 0) {
        this.impactTitle = null;
        this.impactColor = null;
      }
    }

    if (this.skinCutsceneTimer > 0) {
      const prevPhase = this.skinCutscenePhase;
      this.skinCutsceneTimer = Math.max(0, this.skinCutsceneTimer - dt);
      const elapsedCutscene = this.skinCutsceneDuration - this.skinCutsceneTimer;
      this.skinCutscenePhase =
        elapsedCutscene < 0.16 ? 'impact' : elapsedCutscene < 0.56 ? 'climax' : 'burst';
      if (prevPhase !== this.skinCutscenePhase || this.skinCutsceneTimer <= 0) {
        this.emitHud();
      }
    }

    if (this.cutsceneRingMesh && this.cutsceneRingMat && this.cutsceneRingMesh.visible) {
      if (this.skinCutsceneTimer > 0) {
        const progress = 1 - this.skinCutsceneTimer / Math.max(0.1, this.skinCutsceneDuration);
        const s = 0.6 + progress * 7.5;
        this.cutsceneRingMesh.scale.set(s, s, s);
        this.cutsceneRingMesh.rotation.z += dt * 6;
        this.cutsceneRingMat.opacity = Math.max(0, (1 - progress) * 0.92);
      } else {
        this.cutsceneRingMesh.visible = false;
      }
    }

    this.ballLight.intensity = THREE.MathUtils.damp(this.ballLight.intensity, 2.2, 6, dt);

    if (this.playerRig && this.mode !== 'infinite2p') {
      for (const mat of this.playerRig.shaderMaterials) {
        const shader = mat.userData?.shader;
        if (shader?.uniforms?.uTime) {
          shader.uniforms.uTime.value = this.elapsedTime;
        }
      }
      if (this.phase !== 'paused') {
        for (const sp of this.playerRig.spinParts) {
          sp.mesh.rotation.x += sp.rx * dt;
          sp.mesh.rotation.y += sp.ry * dt;
          sp.mesh.rotation.z += sp.rz * dt;
        }
      }
    }

    // Custom 3D Editor Preview idle + configurable rotation & forward/backward traversal
    if (this.editorPreviewActive) {
      let dir = 0;
      if (this.editorHeldLeft) dir += 1;
      if (this.editorHeldRight) dir -= 1;
      const targetVel = dir * 2.4;
      this.editorRotVelocity = THREE.MathUtils.damp(this.editorRotVelocity, targetVel, 14, dt);
      if (Math.abs(this.editorRotVelocity) > 0.002) {
        this.editorRotationZ = stepCustomEditorRotation(
          this.editorRotationZ,
          this.editorRotVelocity * dt
        );
        this.applyEditorTunnelRotation(false);
      }

      const stepDir = (this.editorHeldForward ? 1 : 0) - (this.editorHeldBackward ? 1 : 0);
      if (stepDir !== 0) {
        this.editorStepHoldTimer -= dt;
        if (this.editorStepHoldTimer <= 0) {
          this.stepEditorCursorBy(stepDir);
          this.editorStepHoldTimer = 0.095;
        }
      }

      for (const p of this.pickups) {
        p.mesh.rotation.y += 2.0 * dt;
      }
      if (this.editorCursorMesh) {
        const pulse = 1 + 0.025 * Math.sin(this.elapsedTime * 5);
        this.editorCursorMesh.scale.set(pulse, pulse, 1);
      }
      if (this.finishPortal) {
        this.finishPortal.portalMat.uniforms.uTime.value = this.elapsedTime;
      }
      this.advanceStarfield(dt, 18, -this.editorCursorRing * RING_SPACING);
      return;
    }

    // Title Screen Scenic Showcase (Ball & Astrolabe centered & aligned!)
    if (this.phase === 'title') {
      if (this.menuAstrolabe) {
        this.menuAstrolabe.children.forEach((c) => {
          const ud = c.userData;
          c.rotation.x += (ud.speedX || 0.2) * dt;
          c.rotation.y += (ud.speedY || 0.3) * dt;
          c.rotation.z += (ud.speedZ || 0.1) * dt;
        });
      }
      if (this.playerRig) {
        this.playerRig.group.rotation.y += 0.72 * dt;
        this.playerRig.group.position.y = BALL_Y_OFFSET + Math.sin(this.elapsedTime * 2.1) * 0.09;
      }
      this.advanceStarfield(dt, 45, 0);
      return;
    }

    if (this.phase === 'paused' || this.phase === 'quit') return;

    this.updateParticles(dt);

    if (this.mode === 'infinite2p' && this.runners2P) {
      this.updateInfinite2P(dt);
      return;
    }

    if (this.finishPortal) {
      this.finishPortal.portalMat.uniforms.uTime.value = this.elapsedTime;
      for (const ring of this.finishPortal.spinRings) {
        ring.rotation.z += (ring.userData.spinZ || 0.8) * dt;
      }
    }

    // Camera trauma, FOV damping, roll kick, squash & per-skin cutscene choreography
    this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.8);
    this.fovOffset = THREE.MathUtils.damp(this.fovOffset, 0, 5.5, dt);
    this.squashScale = THREE.MathUtils.damp(this.squashScale, 1, 10, dt);
    this.cameraRollKick = THREE.MathUtils.damp(this.cameraRollKick, 0, 8, dt);

    let cutsceneCamX = 0;
    let cutsceneCamY = 0;
    let cutsceneCamZ = 8.8;
    if (this.skinCutsceneTimer > 0 && this.phase === 'playing') {
      const p = 1 - this.skinCutsceneTimer / Math.max(0.1, this.skinCutsceneDuration);
      const env = Math.sin(p * Math.PI);
      if (this.skinCutsceneSkin === 'prism' || this.skinCutsceneSkin === 'celestial') {
        cutsceneCamX = Math.sin(p * Math.PI * 2) * 1.65 * env;
        cutsceneCamY = env * 0.95;
        cutsceneCamZ = 8.8 - env * 2.3;
      } else if (this.skinCutsceneSkin === 'sakura' || this.skinCutsceneSkin === 'aurora') {
        cutsceneCamX = Math.cos(p * Math.PI * 1.5) * 1.35 * env;
        cutsceneCamY = env * 0.7;
        cutsceneCamZ = 8.8 - env * 1.85;
      } else if (this.skinCutsceneSkin === 'solar' || this.skinCutsceneSkin === 'magnetar') {
        cutsceneCamY = -env * 0.55;
        cutsceneCamZ = 8.8 - env * 2.6;
      } else {
        // chronos, zenith, omega high-speed thrust zoom
        cutsceneCamZ = 8.8 + env * 1.6;
        cutsceneCamY = env * 0.45;
      }
    }

    const shakeAmt = this.settings.cameraShake ? this.cameraTrauma * this.cameraTrauma * 0.65 : 0;
    this.camera.position.x = THREE.MathUtils.damp(
      this.camera.position.x,
      cutsceneCamX + (Math.random() - 0.5) * shakeAmt,
      18,
      dt
    );
    this.camera.position.y = THREE.MathUtils.damp(
      this.camera.position.y,
      BALL_Y_OFFSET + 3.4 + cutsceneCamY + (Math.random() - 0.5) * shakeAmt,
      18,
      dt
    );
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, cutsceneCamZ, 16, dt);
    this.camera.rotation.z = this.cameraRollKick;
    const targetFov = this.settings.fov + this.fovOffset;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    if (this.phase === 'gameover') {
      if (this.isFalling && this.playerRig) {
        this.fallVelocityY += 26 * dt;
        this.playerRig.group.position.y -= this.fallVelocityY * dt;
        const s = Math.max(0.05, this.playerRig.group.scale.x - 1.4 * dt);
        this.playerRig.group.scale.set(s, s, s);
      }
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    if (this.shieldInvulnTimer > 0) {
      this.shieldInvulnTimer = Math.max(0, this.shieldInvulnTimer - dt);
    }
    const nextPowerTimers = stepSkinPowerTimers(
      this.skinPowerActiveTimer,
      this.skinPowerCooldownTimer,
      dt
    );
    this.skinPowerActiveTimer = nextPowerTimers.activeTimer;
    this.skinPowerCooldownTimer = nextPowerTimers.cooldownTimer;
    if (this.activePowerUpTimer > 0) {
      this.activePowerUpTimer = Math.max(0, this.activePowerUpTimer - dt);
      if (this.activePowerUpTimer <= 0) {
        this.activePowerUp = null;
      }
    }
    if (this.magnetTimer > 0) {
      this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    }
    if (this.boostPadTimer > 0) {
      this.boostPadTimer = Math.max(0, this.boostPadTimer - dt);
    }

    if (this.isTimeStopped) {
      this.tutorialTimer -= dt;
      if (this.tutorialTimer <= 0) {
        this.resumeTutorialStep();
      }
    }

    let speedMult = 1.0;
    if (this.isTimeStopped) speedMult *= 0.06;
    if (this.activePowerUp === 'turbo') {
      speedMult *= 1.42;
      this.fovOffset = THREE.MathUtils.damp(this.fovOffset, 12, 6, dt);
    }
    if (this.boostPadTimer > 0) {
      speedMult *= 1.34;
      this.fovOffset = THREE.MathUtils.damp(this.fovOffset, 13, 8, dt);
    }
    const skinSpeedMult = computeSkinPowerSpeedMultiplier(
      this.activeSkinId,
      this.skinPowerActiveTimer > 0
    );
    if (skinSpeedMult > 1) {
      speedMult *= skinSpeedMult;
      this.fovOffset = THREE.MathUtils.damp(this.fovOffset, skinSpeedMult > 1.2 ? 12 : 9, 6, dt);
    }

    if (this.holeBridgeMesh && this.holeBridgeMat) {
      const bridgeOn = this.activePowerUp === 'bridge';
      this.holeBridgeMesh.visible = bridgeOn;
      if (bridgeOn) {
        this.holeBridgeMat.opacity =
          this.activePowerUpTimer <= 0.85
            ? 0.42 + 0.36 * Math.abs(Math.sin(this.elapsedTime * 18))
            : 0.78;
      }
    }

    const frameUnits = this.currentSpeed * speedMult * (dt * 60);
    this.playerGroup.position.z -= frameUnits;

    const targetHover =
      this.activeSkinId === 'prism' && this.skinPowerActiveTimer > 0
        ? 1.55
        : (this.activeSkinId === 'aurora' ||
            this.activeSkinId === 'sakura' ||
            this.activeSkinId === 'celestial') &&
            this.skinPowerActiveTimer > 0
          ? 0.85
          : 0;
    this.hoverOffsetY = THREE.MathUtils.damp(this.hoverOffsetY, targetHover, 14, dt);

    if (this.playerRig) {
      this.playerRig.group.position.y = BALL_Y_OFFSET + this.hoverOffsetY;
      this.playerRig.group.scale.set(
        this.squashScale,
        2 - this.squashScale,
        this.squashScale
      );
      this.playerRig.shieldHalo.visible =
        this.shieldCharges > 0 ||
        this.shieldInvulnTimer > 0 ||
        this.activePowerUp === 'turbo' ||
        this.activePowerUp === 'bridge' ||
        this.skinPowerActiveTimer > 0;
      this.playerRig.group.rotation.x -= frameUnits / BALL_RADIUS;
    }

    const zPos = Math.abs(this.playerGroup.position.z);
    const dodgeActive = this.activeSkinId === 'chronos' && this.skinPowerActiveTimer > 0;

    if (this.isTutorial) {
      const deltaRot = computeAutopilotTargetDelta(
        zPos,
        this.playerGroup.rotation.z,
        this.holeGrid,
        this.numRings
      );
      this.playerGroup.rotation.z += deltaRot * (dt * 60);
      this.updateTutorialBeats(zPos);
    } else if (dodgeActive) {
      const deltaRot = computeAutopilotTargetDelta(
        zPos,
        this.playerGroup.rotation.z,
        this.holeGrid,
        this.numRings
      );
      this.rotVelocity = 0;
      this.playerGroup.rotation.z += deltaRot * (dt * 60) * 1.45;
    } else {
      let dir = 0;
      if (this.heldLeft || this.touchSteer === -1) dir -= 1;
      if (this.heldRight || this.touchSteer === 1) dir += 1;

      const targetVel = dir * 2.85;
      this.rotVelocity = THREE.MathUtils.damp(this.rotVelocity, targetVel, 12, dt);
      this.playerGroup.rotation.z += this.rotVelocity * dt;
    }

    const archIdx = Math.floor(zPos / 120);
    if (archIdx > this.lastArchRingPassed && zPos > 20) {
      this.lastArchRingPassed = archIdx;
      this.audio.playSfx('archPass');
    }

    this.updatePickups(dt, zPos);

    const col = checkTunnelCollision(
      zPos,
      this.playerGroup.rotation.z,
      this.holeGrid,
      this.numRings
    );

    if (col.isWin) {
      this.finishRun(true);
      return;
    }

    if (
      this.boostGrid[col.ringIndex]?.[col.segmentIndex] &&
      this.boostPadTimer < 0.45
    ) {
      this.boostPadTimer = 0.85;
      this.fovOffset = Math.max(this.fovOffset, 13);
      this.squashScale = 1.24;
      this.audio.playSfx('powerup');
      if (this.playerRig) {
        this.playerGroup.updateMatrixWorld();
        this.playerRig.group.getWorldPosition(_vec3);
        this.spawnBurst(_vec3.x, _vec3.y, _vec3.z, 0x38bdf8, 12);
      }
    }

    const isHoleInvulnerable =
      this.skinCutsceneTimer > 0 ||
      this.shieldInvulnTimer > 0 ||
      this.activePowerUp === 'bridge' ||
      this.activePowerUp === 'turbo' ||
      (this.activeSkinId === 'prism' && this.skinPowerActiveTimer > 0) ||
      (this.activeSkinId === 'zenith' && this.skinPowerActiveTimer > 0) ||
      (this.activeSkinId === 'omega' && this.skinPowerActiveTimer > 0) ||
      (this.activeSkinId === 'celestial' && this.skinPowerActiveTimer > 0);

    if (col.isHole && !isHoleInvulnerable) {
      if (dodgeActive) {
        // Perfect Dodge safety snap: smoothly sidesteps any corner-case gap without losing shield or momentum
        this.playerGroup.rotation.z = findSafeAdjacentRotation(
          col.ringIndex,
          col.segmentIndex,
          this.holeGrid,
          SEGMENTS,
          this.playerGroup.rotation.z
        );
      } else if (this.shieldCharges > 0) {
        // Shield Save: verified multi-ring safe landing + zero residual velocity + 1.35s i-frames!
        this.shieldCharges--;
        this.rotVelocity = 0;
        this.shieldInvulnTimer = 1.35;
        this.playerGroup.rotation.z = findSafeAdjacentRotation(
          col.ringIndex,
          col.segmentIndex,
          this.holeGrid,
          SEGMENTS,
          this.playerGroup.rotation.z
        );
        this.hitstopTimer = 0.055;
        this.cameraTrauma = 0.55;
        this.squashScale = 1.32;
        this.audio.playSfx('shieldSave');
        if (this.playerRig) {
          this.playerGroup.updateMatrixWorld();
          this.playerRig.group.getWorldPosition(_vec3);
          this.spawnBurst(_vec3.x, _vec3.y, _vec3.z, 0x22d3ee, 24);
        }
        this.emitHud();
      } else {
        this.finishRun(false);
        return;
      }
    }

    const challengeMult = this.activeChallenge?.speedMultiplier ?? 1;
    this.currentSpeed =
      Math.min(
        this.activeLevel.baseSpeed + this.activeLevel.maxSpeedBonus,
        this.activeLevel.baseSpeed + (zPos / this.tunnelLength) * this.activeLevel.maxSpeedBonus
      ) * challengeMult;

    this.advanceStarfield(dt, 60 * speedMult, this.playerGroup.position.z);

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.08) {
      this.hudSyncAccum = 0;
      this.emitHud();
    }
  }

  private updateInfinite2P(dt: number): void {
    if (!this.runners2P) return;

    let bothDead = true;
    let shouldEmitImmediateHud = false;
    let maxRunnerSpeed = 0.92;
    let chunkBuiltThisFrame = false;
    let chunkDisposedThisFrame = false;

    for (const r of this.runners2P) {
      for (const mat of r.rig.shaderMaterials) {
        const shader = mat.userData?.shader;
        if (shader?.uniforms?.uTime) shader.uniforms.uTime.value = this.elapsedTime;
      }
      for (const sp of r.rig.spinParts) {
        sp.mesh.rotation.x += sp.rx * dt;
        sp.mesh.rotation.y += sp.ry * dt;
        sp.mesh.rotation.z += sp.rz * dt;
      }

      if (r.impactFrameTimer > 0) {
        r.impactFrameTimer = Math.max(0, r.impactFrameTimer - dt);
        if (r.ability.cutsceneTimer > 0 && r.impactFrameTimer <= 0.11 && r.impactMode !== 'chroma') {
          r.impactMode = 'chroma';
          shouldEmitImmediateHud = true;
        }
        if (r.impactFrameTimer <= 0) {
          r.impactMode = null;
          shouldEmitImmediateHud = true;
        }
      }
      if (r.impactBannerTimer > 0) {
        r.impactBannerTimer = Math.max(0, r.impactBannerTimer - dt);
        if (r.impactBannerTimer <= 0) {
          r.impactTitle = null;
          r.impactColor = null;
          shouldEmitImmediateHud = true;
        }
      }

      if (r.cutsceneRingMesh.visible) {
        if (r.ability.cutsceneTimer > 0) {
          const prog = 1 - r.ability.cutsceneTimer / Math.max(0.1, r.ability.cutsceneDuration);
          const s = 0.6 + prog * 7.2;
          r.cutsceneRingMesh.scale.set(s, s, s);
          r.cutsceneRingMesh.rotation.z += dt * 6;
          r.cutsceneRingMat.opacity = Math.max(0, (1 - prog) * 0.92);
        } else {
          r.cutsceneRingMesh.visible = false;
        }
      }

      if (!r.alive) {
        if (r.isFalling) {
          r.fallVelocityY += 26 * dt;
          r.rig.group.position.y -= r.fallVelocityY * dt;
          const s = Math.max(0.05, r.rig.group.scale.x - 1.4 * dt);
          r.rig.group.scale.set(s, s, s);
        }
        continue;
      }

      bothDead = false;

      if (r.hitstopTimer > 0) {
        r.hitstopTimer = Math.max(0, r.hitstopTimer - dt);
        continue;
      }

      if (r.shieldInvulnTimer > 0) r.shieldInvulnTimer = Math.max(0, r.shieldInvulnTimer - dt);

      const prevCutscenePhase = r.ability.cutscenePhase;
      const hadCutscene = r.ability.cutsceneTimer > 0;
      r.ability = stepPlayerAbilitySlot(r.ability, dt);
      if (
        (hadCutscene && r.ability.cutsceneTimer <= 0) ||
        (r.ability.cutsceneTimer > 0 && prevCutscenePhase !== r.ability.cutscenePhase)
      ) {
        shouldEmitImmediateHud = true;
      }

      if (r.activePowerUpTimer > 0) {
        r.activePowerUpTimer = Math.max(0, r.activePowerUpTimer - dt);
        if (r.activePowerUpTimer <= 0) r.activePowerUp = null;
      }
      if (r.magnetTimer > 0) {
        r.magnetTimer = Math.max(0, r.magnetTimer - dt);
      }

      r.light.intensity = THREE.MathUtils.damp(r.light.intensity, 2.2, 6, dt);
      r.cameraTrauma = Math.max(0, r.cameraTrauma - dt * 1.8);
      r.fovOffset = THREE.MathUtils.damp(r.fovOffset, 0, 5.5, dt);
      r.squashScale = THREE.MathUtils.damp(r.squashScale, 1, 10, dt);
      r.cameraRollKick = THREE.MathUtils.damp(r.cameraRollKick, 0, 8, dt);

      let cutsceneCamX = 0;
      let cutsceneCamY = 0;
      let cutsceneCamZ = 8.8;
      if (r.ability.cutsceneTimer > 0) {
        const p = 1 - r.ability.cutsceneTimer / Math.max(0.1, r.ability.cutsceneDuration);
        const env = Math.sin(p * Math.PI);
        if (r.skinId === 'prism' || r.skinId === 'celestial') {
          cutsceneCamX = Math.sin(p * Math.PI * 2) * 1.3 * env;
          cutsceneCamY = env * 0.8;
          cutsceneCamZ = 8.8 - env * 2.0;
        } else if (r.skinId === 'sakura' || r.skinId === 'aurora') {
          cutsceneCamX = Math.cos(p * Math.PI * 1.5) * 1.1 * env;
          cutsceneCamY = env * 0.6;
          cutsceneCamZ = 8.8 - env * 1.65;
        } else if (r.skinId === 'solar' || r.skinId === 'magnetar') {
          cutsceneCamY = -env * 0.45;
          cutsceneCamZ = 8.8 - env * 2.1;
        } else {
          cutsceneCamZ = 8.8 + env * 1.4;
          cutsceneCamY = env * 0.4;
        }
      }

      const shakeAmt = this.settings.cameraShake ? r.cameraTrauma * r.cameraTrauma * 0.65 : 0;
      r.camera.position.x = THREE.MathUtils.damp(
        r.camera.position.x,
        cutsceneCamX + (Math.random() - 0.5) * shakeAmt,
        18,
        dt
      );
      r.camera.position.y = THREE.MathUtils.damp(
        r.camera.position.y,
        BALL_Y_OFFSET + 3.4 + cutsceneCamY + (Math.random() - 0.5) * shakeAmt,
        18,
        dt
      );
      r.camera.position.z = THREE.MathUtils.damp(r.camera.position.z, cutsceneCamZ, 16, dt);
      r.camera.rotation.z = r.cameraRollKick;
      const targetFov = this.settings.fov + r.fovOffset;
      if (Math.abs(r.camera.fov - targetFov) > 0.05) {
        r.camera.fov = targetFov;
        r.camera.updateProjectionMatrix();
      }

      let speedMult = 1.0;
      if (r.activePowerUp === 'turbo') {
        speedMult *= 1.4;
        r.fovOffset = THREE.MathUtils.damp(r.fovOffset, 11, 6, dt);
      }
      const skinSpeedMult = computeSkinPowerSpeedMultiplier(r.skinId, r.ability.activeTimer > 0);
      if (skinSpeedMult > 1) {
        speedMult *= skinSpeedMult;
        r.fovOffset = THREE.MathUtils.damp(r.fovOffset, skinSpeedMult > 1.2 ? 11 : 8.5, 6, dt);
      }
      maxRunnerSpeed = Math.max(maxRunnerSpeed, r.speed * speedMult);

      const frameUnits = r.speed * speedMult * (dt * 60);
      r.zPos += frameUnits;
      r.rootGroup.position.z = -r.zPos;

      const targetHover =
        r.skinId === 'prism' && r.ability.activeTimer > 0
          ? 1.55
          : (r.skinId === 'aurora' || r.skinId === 'sakura' || r.skinId === 'celestial') &&
              r.ability.activeTimer > 0
            ? 0.85
            : 0;
      r.hoverOffsetY = THREE.MathUtils.damp(r.hoverOffsetY, targetHover, 14, dt);
      r.rig.group.position.y = BALL_Y_OFFSET + r.hoverOffsetY;
      r.rig.group.scale.set(r.squashScale, 2 - r.squashScale, r.squashScale);
      r.rig.shieldHalo.visible =
        r.shieldCharges > 0 ||
        r.shieldInvulnTimer > 0 ||
        r.activePowerUp === 'turbo' ||
        r.activePowerUp === 'bridge' ||
        r.ability.activeTimer > 0;
      r.rig.group.rotation.x -= frameUnits / BALL_RADIUS;

      const dodgeActive = r.skinId === 'chronos' && r.ability.activeTimer > 0;
      if (dodgeActive) {
        const deltaRot = computeInfiniteAutopilotDelta(
          r.zPos,
          r.rootGroup.rotation.z,
          r.holeGrid
        );
        r.rotVelocity = 0;
        r.rootGroup.rotation.z += deltaRot * (dt * 60) * 1.45;
      } else {
        let dir = 0;
        if (r.heldLeft) dir -= 1;
        if (r.heldRight) dir += 1;
        r.rotVelocity = THREE.MathUtils.damp(r.rotVelocity, dir * 2.9, 12, dt);
        r.rootGroup.rotation.z += r.rotVelocity * dt;
      }

      // Stream at most 1 infinite chunk & dispose 1 old chunk per frame to eliminate 2P frame hitches!
      const currentRing = Math.floor(r.zPos / RING_SPACING);
      const aheadRings = r.nextChunkRing - currentRing;
      if (aheadRings < INF_CHUNK_RINGS * 2.1 && (!chunkBuiltThisFrame || aheadRings < 18)) {
        this.appendInfiniteChunk(r);
        chunkBuiltThisFrame = true;
      }
      if (!chunkDisposedThisFrame && r.chunks.length > 0 && r.chunks[0].endRing < currentRing - 14) {
        const old = r.chunks.shift()!;
        for (let ring = old.startRing; ring < old.endRing; ring++) {
          r.holeGrid.delete(ring);
        }
        r.chunksGroup.remove(old.group);
        this.disposeObject(old.group);
        chunkDisposedThisFrame = true;
      }

      // Toggle hole bridge meshes in 2P chunks ONLY when bridge state changes
      const bridgeOn = r.activePowerUp === 'bridge';
      if (bridgeOn !== r.lastBridgeVisible) {
        r.lastBridgeVisible = bridgeOn;
        for (const ch of r.chunks) {
          if (ch.bridgeMesh) {
            ch.bridgeMesh.visible = bridgeOn;
          }
        }
      }

      // Update chunk pickups for this runner (with coarse chunk range culling!)
      r.rootGroup.updateMatrixWorld();
      r.rig.group.getWorldPosition(_vec3);
      const magnetActive =
        r.magnetTimer > 0 ||
        r.activePowerUp === 'magnet' ||
        ((r.skinId === 'magnetar' || r.skinId === 'aurora') && r.ability.activeTimer > 0);
      const unrestrictedMagnet = r.skinId === 'magnetar' && r.ability.activeTimer > 0;
      const baseRadiusSq = 2.35 * 2.35;
      const magnetRadiusSq = 7.2 * 7.2;
      const shardMult =
        r.activePowerUp === 'turbo' ||
        ((r.skinId === 'magnetar' ||
          r.skinId === 'aurora' ||
          r.skinId === 'zenith' ||
          r.skinId === 'celestial') &&
          r.ability.activeTimer > 0)
          ? 2
          : 1;

      const localBallX = _vec3.x - r.offsetX;
      const localBallY = _vec3.y;
      const localBallZ = _vec3.z;

      for (const chunk of r.chunks) {
        const chunkMinZ = chunk.startRing * RING_SPACING;
        const chunkMaxZ = chunk.endRing * RING_SPACING;
        if (r.zPos + 50 < chunkMinZ || r.zPos - 46 > chunkMaxZ) continue;

        for (const p of chunk.pickups) {
          if (p.collected) continue;
          if (Math.abs(-p.z - r.zPos) > 45) continue;
          p.mesh.rotation.y += 2.2 * dt;
          p.mesh.rotation.x += 1.1 * dt;
          if (p.type !== 'shard') {
            p.mesh.scale.setScalar(1 + 0.14 * Math.sin(this.elapsedTime * 5.2 + p.ring));
          }

          const attract = magnetActive && shouldMagnetAttractPickup(p.type, unrestrictedMagnet);
          if (attract && Math.abs(-p.z - r.zPos) < 26) {
            p.mesh.position.x = THREE.MathUtils.lerp(p.mesh.position.x, localBallX, Math.min(1, dt * 10));
            p.mesh.position.y = THREE.MathUtils.lerp(p.mesh.position.y, localBallY, Math.min(1, dt * 10));
            p.mesh.position.z = THREE.MathUtils.lerp(p.mesh.position.z, localBallZ, Math.min(1, dt * 10));
          }

          const dx = p.mesh.position.x - localBallX;
          const dy = p.mesh.position.y - localBallY;
          const dz = p.mesh.position.z - localBallZ;
          const effectiveRadiusSq = attract ? magnetRadiusSq : baseRadiusSq;
          if (dx * dx + dy * dy + dz * dz <= effectiveRadiusSq) {
            p.collected = true;
            p.mesh.visible = false;
            if (p.type === 'shard') {
              r.shards += 2 * shardMult;
              this.audio.playSfx('pickup');
              this.spawnBurst(_vec3.x, _vec3.y, _vec3.z, 0xfacc15, 7);
            } else if (p.type === 'nova') {
              r.shards += 15;
              r.shieldInvulnTimer = Math.max(r.shieldInvulnTimer, 2.0);
              r.activePowerUp = 'turbo';
              r.activePowerUpTimer = 2.4;
              r.impactMode = 'nova';
              r.impactFrameTimer = 0.2;
              r.impactTitle = `P${r.playerIdx} IMPACT NOVA!`;
              r.impactColor = '#f472b6';
              r.impactBannerTimer = 1.1;
              r.hitstopTimer = 0.06;
              r.cameraTrauma = Math.max(r.cameraTrauma, 0.7);
              r.fovOffset = 16;
              r.squashScale = 1.35;
              this.audio.playSfx('impact');
              this.spawnBurst(_vec3.x, _vec3.y, _vec3.z, 0xf472b6, 20);
              shouldEmitImmediateHud = true;
            } else {
              this.audio.playSfx('powerup');
              r.squashScale = 1.18;
              const nextState = applyNonShardPowerUpPickup(
                {
                  activePowerUp: r.activePowerUp,
                  activePowerUpTimer: r.activePowerUpTimer,
                  magnetTimer: r.magnetTimer,
                  shieldCharges: r.shieldCharges,
                  shieldInvulnTimer: r.shieldInvulnTimer,
                },
                p.type,
                { magnetActive, maxShields: 2 }
              );
              r.activePowerUp = nextState.activePowerUp;
              r.activePowerUpTimer = nextState.activePowerUpTimer;
              r.magnetTimer = nextState.magnetTimer;
              r.shieldCharges = nextState.shieldCharges;
              r.shieldInvulnTimer = nextState.shieldInvulnTimer;
              const colorHex =
                p.type === 'shield'
                  ? 0x00e5ff
                  : p.type === 'turbo'
                    ? 0xff6d00
                    : p.type === 'magnet'
                      ? 0x00e676
                      : 0xa020f0;
              this.spawnBurst(_vec3.x, _vec3.y, _vec3.z, colorHex, 14);
            }
          }
        }
      }

      // Check collision with endless holeGrid map
      const row = r.holeGrid.get(currentRing);
      const seg = Math.floor(
        ((normalizeAngle(1.5 * Math.PI + r.rootGroup.rotation.z) + Math.PI / SEGMENTS) /
          ((Math.PI * 2) / SEGMENTS)) %
          SEGMENTS
      );
      const isHole = Boolean(row?.[seg]);
      const isInvuln =
        r.ability.cutsceneTimer > 0 ||
        r.shieldInvulnTimer > 0 ||
        r.activePowerUp === 'bridge' ||
        r.activePowerUp === 'turbo' ||
        (r.skinId === 'prism' && r.ability.activeTimer > 0) ||
        (r.skinId === 'zenith' && r.ability.activeTimer > 0) ||
        (r.skinId === 'omega' && r.ability.activeTimer > 0) ||
        (r.skinId === 'celestial' && r.ability.activeTimer > 0);

      if (isHole && !isInvuln) {
        if (dodgeActive) {
          const localSlice: boolean[][] = [];
          for (let i = 0; i <= 7; i++) {
            localSlice[currentRing + i] = r.holeGrid.get(currentRing + i) || new Array(SEGMENTS).fill(false);
          }
          r.rootGroup.rotation.z = findSafeAdjacentRotation(
            currentRing,
            seg,
            localSlice,
            SEGMENTS,
            r.rootGroup.rotation.z
          );
        } else if (r.shieldCharges > 0) {
          r.shieldCharges--;
          r.rotVelocity = 0;
          r.shieldInvulnTimer = 1.35;
          const localSlice: boolean[][] = [];
          for (let i = 0; i <= 7; i++) {
            localSlice[currentRing + i] = r.holeGrid.get(currentRing + i) || new Array(SEGMENTS).fill(false);
          }
          r.rootGroup.rotation.z = findSafeAdjacentRotation(
            currentRing,
            seg,
            localSlice,
            SEGMENTS,
            r.rootGroup.rotation.z
          );
          r.cameraTrauma = 0.55;
          r.squashScale = 1.32;
          this.audio.playSfx('shieldSave');
          this.spawnBurst(_vec3.x, _vec3.y, _vec3.z, 0x22d3ee, 18);
        } else {
          r.alive = false;
          r.isFalling = true;
          r.cameraTrauma = 0.7;
          this.audio.playSfx('wipeout');
          this.spawnBurst(_vec3.x, _vec3.y, _vec3.z, 0xff0055, 22);
          shouldEmitImmediateHud = true;
        }
      }

      // Gradually escalate infinite speed
      r.speed = Math.min(2.35, 0.92 + r.zPos / 2800);
    }

    // Advance starfield locally & spin Venus once per frame (positioned per-viewport in renderFrame)
    this.advanceStarfield(dt, maxRunnerSpeed * 55, 0, true);

    this.hudSyncAccum += dt;
    if (shouldEmitImmediateHud || this.hudSyncAccum >= 0.08) {
      this.hudSyncAccum = 0;
      this.emitHud();
    }

    if (bothDead && this.phase === 'playing') {
      this.phase = 'gameover';
      this.audio.setPaused(false);
      this.audio.stopMusic();
      const [p1, p2] = this.runners2P;
      const d1 = Math.floor(p1.zPos);
      const d2 = Math.floor(p2.zPos);
      const winner: 1 | 2 | 0 = d1 > d2 ? 1 : d2 > d1 ? 2 : 0;
      this.audio.playSfx('victory');

      this.finish2PTimeout = window.setTimeout(() => {
        if (this.disposed) return;
        this.callbacks.onRunFinished({
          victory: true,
          mode: 'infinite2p',
          levelId: 1,
          levelName: 'Modalità Locale 2P · Infinite',
          distance: Math.max(d1, d2),
          percent: 100,
          shardsEarned: p1.shards + p2.shards,
          isTutorial: false,
          newlyUnlockedLevel: null,
          newlyUnlockedSkin: null,
          challengeId: null,
          challengeName: null,
          challengeRewardShards: 0,
          isInfinite2P: true,
          winnerPlayer: winner,
          p1Distance: d1,
          p2Distance: d2,
          p1Skin: p1.skinId,
          p2Skin: p2.skinId,
          isNewInfiniteRecord: false,
        });
      }, 650);
    }
  }

  private updateTutorialBeats(zPos: number): void {
    if (zPos > 45 && this.tutorialStep === 0) {
      this.tutorialStep = 1;
      this.triggerTutorialBanner(
        'CONTROLLI & STERZATA',
        'Usa A / D o le Frecce per ruotare attorno al tunnel e schivare i varchi!'
      );
    } else if (zPos > 145 && this.tutorialStep === 1) {
      this.tutorialStep = 2;
      this.triggerTutorialBanner(
        'SCHIVA I BUCHI',
        'Osserva come l’Autopilot anticipa i varchi neri scegliendo la corsia più sicura!'
      );
    } else if (zPos > 270 && this.tutorialStep === 2) {
      this.tutorialStep = 3;
      this.triggerTutorialBanner(
        'POWER-UP & SCUDI',
        'Raccogli Scudi, Turbo e Ponti Temporali nella pista. Shards e poteri Skin si sbloccano nei livelli!'
      );
    }
  }

  private triggerTutorialBanner(title: string, desc: string): void {
    this.isTimeStopped = true;
    this.tutorialTimer = 4.2;
    this.tutorialTitle = title;
    this.tutorialDesc = desc;
    this.audio.playSfx('powerup');
    this.emitHud();
  }

  private updatePickups(dt: number, zPos: number): void {
    if (!this.playerRig) return;
    this.playerGroup.updateMatrixWorld();
    this.playerRig.group.getWorldPosition(_vec3);

    const magnetActive =
      this.magnetTimer > 0 ||
      this.activePowerUp === 'magnet' ||
      ((this.activeSkinId === 'magnetar' || this.activeSkinId === 'aurora') &&
        this.skinPowerActiveTimer > 0);
    const unrestrictedMagnet =
      this.activeSkinId === 'magnetar' && this.skinPowerActiveTimer > 0;
    const baseRadiusSq = 2.35 * 2.35;
    const magnetRadiusSq = 7.5 * 7.5;
    const shardMultiplier =
      this.activePowerUp === 'turbo' ||
      ((this.activeSkinId === 'magnetar' ||
        this.activeSkinId === 'aurora' ||
        this.activeSkinId === 'zenith' ||
        this.activeSkinId === 'celestial') &&
        this.skinPowerActiveTimer > 0)
        ? 2
        : 1;

    const centerRing = Math.floor(zPos / RING_SPACING);
    this.pickupIndex.queryRange(centerRing - 10, centerRing + 16, (p) => {
      if (Math.abs(-p.z - zPos) > 45) return;

      p.mesh.rotation.y += 2.2 * dt;
      p.mesh.rotation.x += 1.1 * dt;
      if (p.type !== 'shard') {
        p.mesh.scale.setScalar(1 + 0.14 * Math.sin(this.elapsedTime * 5.2 + p.ring));
      }

      const attract = magnetActive && shouldMagnetAttractPickup(p.type, unrestrictedMagnet);
      if (attract && Math.abs(-p.z - zPos) < 28) {
        p.mesh.position.lerp(_vec3, Math.min(1, dt * 10));
      }

      const dx = p.mesh.position.x - _vec3.x;
      const dy = p.mesh.position.y - _vec3.y;
      const dz = p.mesh.position.z - _vec3.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      const effectiveRadiusSq = attract ? magnetRadiusSq : baseRadiusSq;

      if (distSq <= effectiveRadiusSq) {
        p.collected = true;
        p.mesh.visible = false;

        if (p.type === 'shard') {
          if (!this.isTutorial) {
            this.shardsRun += 2 * shardMultiplier;
          }
          this.audio.playSfx('pickup');
          this.spawnBurst(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, 0xfacc15, 8);
        } else if (p.type === 'nova') {
          if (!this.isTutorial) {
            this.shardsRun += 15;
          }
          this.shieldInvulnTimer = Math.max(this.shieldInvulnTimer, 2.0);
          this.activePowerUp = 'turbo';
          this.activePowerUpTimer = 2.6;
          this.triggerImpactFrame(
            this.isTutorial ? 'IMPACT NOVA SURGE!' : 'IMPACT NOVA SURGE! +15',
            '#f472b6'
          );
          this.spawnBurst(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, 0xf472b6, 26);
        } else {
          this.audio.playSfx('powerup');
          this.hitstopTimer = 0.025;
          this.squashScale = 1.18;
          const nextState = applyNonShardPowerUpPickup(
            {
              activePowerUp: this.activePowerUp,
              activePowerUpTimer: this.activePowerUpTimer,
              magnetTimer: this.magnetTimer,
              shieldCharges: this.shieldCharges,
              shieldInvulnTimer: this.shieldInvulnTimer,
            },
            p.type,
            {
              magnetActive,
              maxShields: this.activeChallenge?.noShields ? 0 : 2,
            }
          );
          this.activePowerUp = nextState.activePowerUp;
          this.activePowerUpTimer = nextState.activePowerUpTimer;
          this.magnetTimer = nextState.magnetTimer;
          this.shieldInvulnTimer = nextState.shieldInvulnTimer;
          this.shieldCharges = nextState.shieldCharges;
          const colorHex =
            p.type === 'shield'
              ? 0x00e5ff
              : p.type === 'turbo'
                ? 0xff6d00
                : p.type === 'magnet'
                  ? 0x00e676
                  : 0xa020f0;
          this.spawnBurst(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, colorHex, 16);
        }
        this.emitHud();
      }
    });
  }

  private updateParticles(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const slot = this.particleSlots[i];
      if (!slot.active) continue;
      anyChanged = true;
      slot.life += dt;
      if (slot.life >= slot.maxLife) {
        slot.active = false;
        this.particlePositions[i * 3 + 1] = -9999;
        continue;
      }
      this.particlePositions[i * 3] += slot.vx * dt;
      this.particlePositions[i * 3 + 1] += slot.vy * dt;
      this.particlePositions[i * 3 + 2] += slot.vz * dt;
    }
    if (anyChanged) {
      this.particlePoints.geometry.attributes.position.needsUpdate = true;
    }
  }

  private advanceStarfield(dt: number, speed: number, playerZ: number, skipPositionMove = false): void {
    stepCosmicEnvironment(
      dt,
      speed,
      playerZ,
      this.starScrollUniform,
      this.starfieldPoints,
      this.cosmicBackdrop,
      skipPositionMove
    );
  }

  private finishRun(victory: boolean): void {
    this.phase = 'gameover';
    this.isFalling = !victory;
    this.skinCutsceneTimer = 0;
    if (this.cutsceneRingMesh) this.cutsceneRingMesh.visible = false;
    document.body.dataset.impact = '0';
    this.audio.setPaused(false);
    this.audio.stopMusic();

    const dist = Math.floor(Math.abs(this.playerGroup.position.z));
    const percent = victory
      ? 100
      : Math.min(99, Math.floor((dist / this.tunnelLength) * 100));

    if (victory) {
      this.audio.playSfx('victory');
      if (this.playerRig) {
        this.playerGroup.updateMatrixWorld();
        this.playerRig.group.getWorldPosition(_vec3);
        this.spawnBurst(_vec3.x, _vec3.y, _vec3.z, 0xfacc15, 28);
      }
    } else {
      this.audio.playSfx('wipeout');
      this.cameraTrauma = 0.7;
      if (this.playerRig) {
        this.playerGroup.updateMatrixWorld();
        this.playerRig.group.getWorldPosition(_vec3);
        this.spawnBurst(_vec3.x, _vec3.y, _vec3.z, 0xff0055, 24);
      }
    }

    const delayMs = victory ? 250 : 650;
    this.clearPendingFinishTimers();
    this.finishTimeout = window.setTimeout(() => {
      this.finishTimeout = null;
      if (this.disposed) return;
      this.callbacks.onRunFinished({
        victory,
        mode: this.mode,
        levelId: this.activeLevel.id,
        levelName: this.activeLevel.name,
        customLevelId: this.activeCustomLevel?.id ?? null,
        distance: dist,
        percent,
        shardsEarned: this.shardsRun,
        isTutorial: this.isTutorial,
        newlyUnlockedLevel: null,
        newlyUnlockedSkin: null,
        challengeId: this.activeChallenge?.id ?? null,
        challengeName: this.activeChallenge?.name ?? null,
        challengeRewardShards: 0,
        isInfinite2P: false,
        winnerPlayer: null,
        p1Distance: 0,
        p2Distance: 0,
        p1Skin: this.activeSkinId,
        p2Skin: 'prism',
        isNewInfiniteRecord: false,
      });
    }, delayMs);
  }

  private mapRunnerHud(r: InfiniteRunnerState): Local2PPlayerHud {
    const skinCfg = getSkinById(r.skinId);
    const cdTotal = Math.max(0.1, skinCfg.powerCooldown);
    return {
      distance: Math.floor(r.zPos),
      speed: Math.round(r.speed * 120),
      shards: r.shards,
      alive: r.alive,
      shieldCharges: r.shieldCharges,
      shieldInvulnRemaining: Number(r.shieldInvulnTimer.toFixed(1)),
      activePowerUp: r.activePowerUp,
      activePowerUpRemaining: Number(r.activePowerUpTimer.toFixed(1)),
      magnetRemaining: Number(r.magnetTimer.toFixed(1)),
      skinPowerReady: r.ability.cooldownTimer <= 0 && r.ability.activeTimer <= 0 && r.alive,
      skinPowerCooldownRatio: Math.max(0, Math.min(1, 1 - r.ability.cooldownTimer / cdTotal)),
      skinPowerActiveRemaining: Number(r.ability.activeTimer.toFixed(1)),
      cutscene:
        r.ability.cutsceneTimer > 0
          ? {
              seq: r.ability.cutsceneSeq,
              skinId: r.skinId,
              playerNum: r.playerIdx,
              phase: r.ability.cutscenePhase,
            }
          : null,
      impactMode: r.impactMode,
      impactTitle: r.impactTitle,
      impactColor: r.impactColor,
    };
  }

  private emitHud(): void {
    const activeCutscene =
      this.skinCutsceneTimer > 0
        ? {
            seq: this.skinCutsceneSeq,
            skinId: this.skinCutsceneSkin,
            playerNum: this.skinCutscenePlayerNum,
            phase: this.skinCutscenePhase,
          }
        : null;

    if (this.mode === 'infinite2p' && this.runners2P) {
      const [r1, r2] = this.runners2P;
      this.callbacks.onHudUpdate({
        mode: 'infinite2p',
        distance: Math.max(Math.floor(r1.zPos), Math.floor(r2.zPos)),
        percent: 100,
        speed: Math.round(Math.max(r1.speed, r2.speed) * 120),
        shardsRun: r1.shards + r2.shards,
        shieldCharges: 0,
        shieldInvulnActive: false,
        shieldInvulnRemaining: 0,
        activePowerUp: null,
        activePowerUpRemaining: 0,
        magnetRemaining: 0,
        skinPowerReady: false,
        skinPowerCooldownRatio: 1,
        skinPowerActiveRemaining: 0,
        fps: this.currentFps,
        tutorialTitle: null,
        tutorialDesc: null,
        impactTitle: null,
        impactColor: null,
        cutscene: null,
        activeChallengeId: null,
        activeChallengeName: null,
        local2p: {
          p1: this.mapRunnerHud(r1),
          p2: this.mapRunnerHud(r2),
          p1Skin: r1.skinId,
          p2Skin: r2.skinId,
        },
      });
      return;
    }

    const zPos = Math.abs(this.playerGroup.position.z);
    const percent = Math.min(100, Math.floor((zPos / this.tunnelLength) * 100));
    const skinCfg = getSkinById(this.activeSkinId);
    const cdTotal = Math.max(0.1, skinCfg.powerCooldown);

    this.callbacks.onHudUpdate({
      mode: this.mode,
      distance: Math.floor(zPos),
      percent,
      speed: Math.round(this.currentSpeed * 120),
      shardsRun: this.shardsRun,
      shieldCharges: this.shieldCharges,
      shieldInvulnActive: this.shieldInvulnTimer > 0,
      shieldInvulnRemaining: Number(this.shieldInvulnTimer.toFixed(1)),
      activePowerUp: this.activePowerUp,
      activePowerUpRemaining: Number(this.activePowerUpTimer.toFixed(1)),
      magnetRemaining: Number(this.magnetTimer.toFixed(1)),
      skinPowerReady: this.skinPowerCooldownTimer <= 0 && this.skinPowerActiveTimer <= 0,
      skinPowerCooldownRatio: Math.max(0, Math.min(1, 1 - this.skinPowerCooldownTimer / cdTotal)),
      skinPowerActiveRemaining: Number(this.skinPowerActiveTimer.toFixed(1)),
      fps: this.currentFps,
      tutorialTitle: this.tutorialTitle,
      tutorialDesc: this.tutorialDesc,
      impactTitle: this.impactTitle,
      impactColor: this.impactColor,
      cutscene: activeCutscene,
      activeChallengeId: this.activeChallenge?.id ?? null,
      activeChallengeName: this.activeChallenge?.name ?? null,
      customLevelName: this.activeCustomLevel?.name ?? null,
    });
  }

  private disposeObject(obj: THREE.Object3D): void {
    obj.traverse((child) => {
      const geo = (child as THREE.Mesh).geometry;
      if (geo && !geo.userData?.shared) {
        geo.dispose();
      }
      const mat = (child as THREE.Mesh).material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => {
          if (!m.userData?.shared) {
            const map = (m as THREE.SpriteMaterial).map;
            if (map && !map.userData?.shared) map.dispose();
            m.dispose();
          }
        });
      } else if (mat && !mat.userData?.shared) {
        const map = (mat as THREE.SpriteMaterial).map;
        if (map && !map.userData?.shared) map.dispose();
        mat.dispose();
      }
    });
  }

  public dispose(): void {
    this.disposed = true;
    this.framePacer?.dispose();
    if (this.finishTimeout !== null) {
      window.clearTimeout(this.finishTimeout);
    }
    if (this.finish2PTimeout !== null) {
      window.clearTimeout(this.finish2PTimeout);
    }

    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    window.removeEventListener('blur', this.handleBlurBound);
    document.removeEventListener('visibilitychange', this.handleVisibilityBound);

    this.clearPickups();
    this.clearInfinite2P();
    this.disposeObject(this.scene);
    this.meshCache?.dispose();
    this.tileTexture.dispose();
    this.bumpTexture.dispose();
    this.starSpriteTexture?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.mountEl) {
      this.mountEl.removeChild(this.renderer.domElement);
    }
  }
}
