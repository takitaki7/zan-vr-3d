import * as THREE from 'three';
import {
  GamePhase,
  HudSnapshot,
  Lang,
  StageConfig,
  StageId,
  WeaponConfig,
  WeaponId,
} from '../types';
import { computeRank, STAGES, UI_TEXT, WEAPONS } from './data';
import { samuraiAudio } from './audio';
import {
  ArticulatedEnemyRig,
  buildEnemyRig,
  createKatanaMesh,
  createStoneLantern,
  createToriiGate,
} from './meshes';

type EnemyState = 'run' | 'windup' | 'strike' | 'recover' | 'stagger' | 'dead';

interface EnemyEntity {
  id: number;
  type: 'ashigaru' | 'ninja' | 'armor' | 'boss';
  rig: ArticulatedEnemyRig;
  x: number;
  z: number;
  targetZ: number;
  speed: number;
  hp: number;
  maxHp: number;
  posture: number;
  maxPosture: number;
  state: EnemyState;
  stateTimer: number;
  attackCooldown: number;
  animT: number;
  flashT: number;
  feinted: boolean;
  hitWindowOpen: boolean;
  struckPlayer: boolean;
  deathVel: THREE.Vector3;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface SlashArc {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snap: HudSnapshot) => void;
  onRunFinished: (result: {
    phase: 'stage_clear' | 'victory' | 'gameover';
    score: number;
    kills: number;
    parries: number;
    maxCombo: number;
    rank: string;
    stageId: StageId;
    weaponId: WeaponId;
  }) => void;
}

export class Zan3DEngine {
  private container: HTMLElement;
  private cb: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envGroup = new THREE.Group();
  private entityGroup = new THREE.Group();
  private fxGroup = new THREE.Group();

  private katanaPivot = new THREE.Group();
  private katanaMesh: THREE.Group | null = null;
  private petalPoints: THREE.Points | null = null;

  private ambientLight!: THREE.AmbientLight;
  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.PointLight;

  private rafId = 0;
  private lastTime = 0;
  private worldTime = 0;
  private hudEmitTimer = 0;

  private lang: Lang = 'ja';
  private phase: GamePhase = 'title';
  private stage: StageConfig = STAGES[0];
  private weapon: WeaponConfig = WEAPONS[0];
  private swingMode: 'drag' | 'hover' = 'drag';

  private score = 0;
  private wave = 1;
  private hp = 100;
  private maxHp = 100;
  private posture = 0;
  private maxPosture = 100;
  private combo = 0;
  private maxCombo = 0;
  private kills = 0;
  private parries = 0;
  private deathblows = 0;
  private iai = 25;

  private enemies: EnemyEntity[] = [];
  private sparks: SparkParticle[] = [];
  private arcs: SlashArc[] = [];
  private nextEnemyId = 1;
  private waveToSpawn = 0;
  private spawnTimer = 0;
  private bossSpawned = false;

  private hitStop = 0;
  private slowMo = 0;
  private shake = 0;
  private fovKick = 0;

  private bannerText = '';
  private bannerSub = '';
  private bannerTimer = 0;
  private feedbackText = '';
  private feedbackColor = '#fde047';
  private feedbackKey = 0;
  private lastIsNewBest = false;

  // Input / Katana pose
  private pointerDown = false;
  private guardHeld = false;
  private guardTime = 0;
  private mouseNdc = new THREE.Vector2(0, 0);
  private lastPt = { x: 0, y: 0 };
  private katanaSlashAnim = 0;
  private katanaSlashDir = 1;

  // Shared geometries
  private readonly sparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.28);

  constructor(container: HTMLElement, cb: EngineCallbacks) {
    this.container = container;
    this.cb = cb;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      62,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      140
    );
    this.camera.position.set(0, 2.05, 0);
    this.scene.add(this.camera);

    // Lights
    this.ambientLight = new THREE.AmbientLight(0x3b4266, 1.35);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.DirectionalLight(0xfda4af, 2.2);
    this.keyLight.position.set(4, 16, -24);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.PointLight(0xfb7185, 2.8, 28);
    this.rimLight.position.set(0, 4.2, -3.5);
    this.scene.add(this.rimLight);

    this.scene.add(this.envGroup, this.entityGroup, this.fxGroup);

    // Attach first-person katana to camera
    this.katanaPivot.position.set(0.68, -0.58, -1.05);
    this.camera.add(this.katanaPivot);
    this.equipWeapon(this.weapon.id);
    this.buildEnvironment(this.stage);

    this.bindEvents();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  public setLang(lang: Lang): void {
    this.lang = lang;
    this.emitHud();
  }

  public setSwingMode(mode: 'drag' | 'hover'): void {
    this.swingMode = mode;
    this.emitHud();
  }

  public toggleMute(): boolean {
    const m = samuraiAudio.toggleMute();
    this.emitHud();
    return m;
  }

  public setStage(stageId: StageId): void {
    const found = STAGES.find((s) => s.id === stageId);
    if (!found) return;
    this.stage = found;
    this.buildEnvironment(found);
    this.emitHud();
  }

  public equipWeapon(weaponId: WeaponId): void {
    const found = WEAPONS.find((w) => w.id === weaponId);
    if (!found) return;
    this.weapon = found;
    if (this.katanaMesh) this.katanaPivot.remove(this.katanaMesh);
    this.katanaMesh = createKatanaMesh(found);
    this.katanaMesh.rotation.set(-0.35, -0.3, 0.42);
    this.katanaPivot.add(this.katanaMesh);
    this.emitHud();
  }

  public startRun(stageId: StageId, weaponId: WeaponId): void {
    samuraiAudio.init();
    samuraiAudio.playTaiko();
    this.setStage(stageId);
    this.equipWeapon(weaponId);

    this.clearEntities();
    this.score = 0;
    this.wave = 1;
    this.hp = 100;
    this.maxHp = 100;
    this.posture = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.kills = 0;
    this.parries = 0;
    this.deathblows = 0;
    this.iai = 25;
    this.bossSpawned = false;
    this.hitStop = 0;
    this.slowMo = 0;
    this.shake = 0;
    this.lastIsNewBest = false;
    this.guardHeld = false;
    this.phase = 'playing';

    this.startWave(1);
    this.emitHud();
  }

  public pause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.emitHud();
    }
  }

  public resume(): void {
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastTime = performance.now();
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.clearEntities();
    this.phase = 'title';
    this.bannerTimer = 0;
    this.bannerText = '';
    this.emitHud();
  }

  public triggerGuard(active: boolean): void {
    if (this.phase !== 'playing') return;
    samuraiAudio.init();
    if (active && !this.guardHeld) {
      this.guardTime = 0;
      samuraiAudio.playSwish();
    }
    this.guardHeld = active;
  }

  public triggerIai(): void {
    if (this.phase !== 'playing' || this.iai < 100) return;
    samuraiAudio.init();
    samuraiAudio.playDeathblow();
    this.iai = 0;
    this.slowMo = 0.55;
    this.hitStop = 0.14;
    this.shake = 0.45;
    this.fovKick = 12;

    const L = UI_TEXT[this.lang];
    this.showBanner(L.iaiBanner, '', 1.2);
    this.showFeedback(L.cleave, '#fde047');

    // Wide crimson arc across the whole screen
    this.spawnSlashArc(0, 0, Math.PI * 0.06, 0xfb7185, 2.2);
    this.spawnSlashArc(0, 0, -Math.PI * 0.08, 0xfde047, 2.0);

    for (const e of this.enemies) {
      if (e.state === 'dead') continue;
      e.posture = e.maxPosture;
      this.damageEnemy(e, e.type === 'boss' ? 6 : 99, 999, true);
      this.spawnSparks(e.rig.root.position.x, 1.8, e.rig.root.position.z, 0xfde047, 16);
    }
    this.emitHud();
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
    this.renderer.dispose();
  }

  private clearEntities(): void {
    for (const e of this.enemies) this.entityGroup.remove(e.rig.root);
    this.enemies = [];
    for (const s of this.sparks) this.fxGroup.remove(s.mesh);
    this.sparks = [];
    for (const a of this.arcs) this.fxGroup.remove(a.mesh);
    this.arcs = [];
  }

  private buildEnvironment(st: StageConfig): void {
    while (this.envGroup.children.length > 0) {
      this.envGroup.remove(this.envGroup.children[0]);
    }

    this.scene.background = new THREE.Color(st.skyTop);
    this.scene.fog = new THREE.FogExp2(st.fogColor, st.fogDensity);
    this.ambientLight.color.setHex(st.ambientColor);
    this.keyLight.color.setHex(st.keyLightColor);
    this.rimLight.color.setHex(st.moonGlow);

    // Moon in the distance
    const moon = new THREE.Mesh(
      new THREE.CircleGeometry(14, 36),
      new THREE.MeshBasicMaterial({ color: st.moonColor, fog: false })
    );
    moon.position.set(0, 22, -78);
    this.envGroup.add(moon);

    const halo = new THREE.Mesh(
      new THREE.CircleGeometry(21, 36),
      new THREE.MeshBasicMaterial({
        color: st.moonGlow,
        transparent: true,
        opacity: 0.22,
        fog: false,
      })
    );
    halo.position.set(0, 22, -79);
    this.envGroup.add(halo);

    // Wet reflective stone walkway
    const pathMat = new THREE.MeshStandardMaterial({
      color: 0x1b1e28,
      roughness: 0.26,
      metalness: 0.42,
    });
    const path = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 110), pathMat);
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, 0, -45);
    this.envGroup.add(path);

    // Outer ground
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x0b0d14,
      roughness: 0.9,
      metalness: 0.05,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 120), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.04, -45);
    this.envGroup.add(ground);

    // Stone path border slabs
    const slabMat = new THREE.MeshStandardMaterial({ color: 0x2e3240, roughness: 0.65 });
    for (let z = -4; z > -76; z -= 4.5) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.06, 2.2), slabMat);
      slab.position.set(0, 0.02, z);
      this.envGroup.add(slab);
    }

    // Torii Gates along the shrine path
    for (let i = 0; i < 6; i++) {
      const gate = createToriiGate(st.toriiColor);
      gate.position.z = -9 - i * 11.5;
      this.envGroup.add(gate);
    }

    // Stone Lanterns with warm lights
    for (let i = 0; i < 5; i++) {
      const z = -6 - i * 12.5;
      const lL = createStoneLantern();
      lL.position.set(-4.8, 0, z);
      const lR = createStoneLantern();
      lR.position.set(4.8, 0, z);
      this.envGroup.add(lL, lR);
      if (i < 2) {
        const pt = new THREE.PointLight(0xffa94d, 1.35, 14);
        pt.position.set(-4.2, 2.2, z);
        const pt2 = pt.clone();
        pt2.position.x = 4.2;
        this.envGroup.add(pt, pt2);
      }
    }

    // Dense Bamboo forest walls
    const bambooMat = new THREE.MeshStandardMaterial({
      color: st.id === 'bamboo' ? 0x164e3f : st.id === 'citadel' ? 0x2b1616 : 0x132620,
      roughness: 0.72,
    });
    const bambooGeo = new THREE.CylinderGeometry(0.18, 0.24, 18, 6);
    for (let i = 0; i < 54; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const b = new THREE.Mesh(bambooGeo, bambooMat);
      b.position.set(
        side * (6.8 + Math.random() * 12),
        8.5,
        2 - Math.random() * 72
      );
      b.rotation.z = (Math.random() - 0.5) * 0.1;
      this.envGroup.add(b);
    }

    // 3D Sakura Petals / Embers
    const count = 260;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 28;
      positions[i * 3 + 1] = Math.random() * 12;
      positions[i * 3 + 2] = -Math.random() * 58;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: st.petalColor,
      size: st.id === 'citadel' ? 0.22 : 0.19,
      transparent: true,
      opacity: 0.85,
    });
    this.petalPoints = new THREE.Points(pGeo, pMat);
    this.envGroup.add(this.petalPoints);
  }

  private startWave(w: number): void {
    this.wave = w;
    const L = UI_TEXT[this.lang];
    const isBossWave = w === this.stage.waves;
    if (isBossWave) {
      this.bossSpawned = true;
      this.spawnEnemy('boss');
      this.waveToSpawn = 1;
      this.spawnTimer = 2.8;
      samuraiAudio.playTaiko();
      this.showBanner(this.lang === 'ja' ? this.stage.bossNameJa : this.stage.bossNameEn, `WAVE ${w}/${this.stage.waves}`, 2.1);
    } else {
      this.waveToSpawn = 3 + w * 2;
      this.spawnTimer = 0.2;
      this.showBanner(`WAVE ${w}`, this.lang === 'ja' ? this.stage.nameJa : this.stage.nameEn, 1.5);
    }
    void L;
  }

  private spawnEnemy(type: 'ashigaru' | 'ninja' | 'armor' | 'boss'): void {
    const accent =
      type === 'ninja'
        ? 0x818cf8
        : type === 'armor'
        ? 0xfbbf24
        : type === 'boss'
        ? 0xfb7185
        : 0xf43f5e;
    const rig = buildEnemyRig(type, accent);
    const xLane = type === 'boss' ? 0 : (Math.random() - 0.5) * 6.2;
    const zStart = type === 'boss' ? -30 : -34 - Math.random() * 8;
    rig.root.position.set(xLane, 0, zStart);
    this.entityGroup.add(rig.root);

    const hp =
      type === 'boss'
        ? this.stage.bossHp
        : type === 'armor'
        ? 5
        : type === 'ninja'
        ? 2
        : 3;
    const maxPosture =
      type === 'boss'
        ? this.stage.bossPosture
        : type === 'armor'
        ? 85
        : 55;

    this.enemies.push({
      id: this.nextEnemyId++,
      type,
      rig,
      x: xLane,
      z: zStart,
      targetZ: type === 'boss' ? -4.9 : -3.9 - Math.random() * 0.7,
      speed: (type === 'ninja' ? 11.2 : type === 'armor' ? 6.8 : type === 'boss' ? 6.2 : 8.4) * this.stage.enemySpeedScale,
      hp,
      maxHp: hp,
      posture: 0,
      maxPosture,
      state: 'run',
      stateTimer: 0,
      attackCooldown: 0.7 + Math.random() * 0.9,
      animT: Math.random() * 10,
      flashT: 0,
      feinted: false,
      hitWindowOpen: false,
      struckPlayer: false,
      deathVel: new THREE.Vector3(),
    });
  }

  private showBanner(text: string, sub: string, dur = 1.5): void {
    this.bannerText = text;
    this.bannerSub = sub;
    this.bannerTimer = dur;
  }

  private showFeedback(text: string, color: string): void {
    this.feedbackText = text;
    this.feedbackColor = color;
    this.feedbackKey++;
  }

  private spawnSparks(x: number, y: number, z: number, colorHex: number, count = 12): void {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.sparkGeo, mat);
      m.position.set(x, y, z);
      this.fxGroup.add(m);
      this.sparks.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 9,
          2 + Math.random() * 6,
          (Math.random() - 0.5) * 7
        ),
        life: 0.28 + Math.random() * 0.26,
        maxLife: 0.54,
      });
    }
  }

  private spawnSlashArc(x: number, y: number, angle: number, colorHex: number, scale = 1): void {
    const geo = new THREE.RingGeometry(0.95 * scale, 1.18 * scale, 24, 1, -0.85, 1.7);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, 1.7 + y * 0.3, -2.55);
    m.rotation.z = angle;
    this.fxGroup.add(m);
    this.arcs.push({ mesh: m, life: 0.22, maxLife: 0.22 });
  }

  private performPlayerSlash(angle: number): void {
    if (this.phase !== 'playing') return;
    samuraiAudio.init();
    samuraiAudio.playSwish();
    this.katanaSlashAnim = 1.0;
    this.katanaSlashDir = Math.cos(angle) >= 0 ? 1 : -1;

    const arcHex = new THREE.Color(this.weapon.auraHex).getHex();
    this.spawnSlashArc(this.mouseNdc.x * 1.1, this.mouseNdc.y * 0.5, angle, arcHex, 1.05);

    const L = UI_TEXT[this.lang];

    // Check closest front enemy
    let closest: EnemyEntity | null = null;
    let bestDist = Infinity;
    for (const e of this.enemies) {
      if (e.state === 'dead') continue;
      if (e.z > -9.2 && e.z < -0.5) {
        const d = Math.hypot(e.x, e.z);
        if (d < bestDist) {
          bestDist = d;
          closest = e;
        }
      }
    }
    if (!closest) return;

    // 1) DEATHBLOW on staggered enemy!
    if (closest.state === 'stagger') {
      samuraiAudio.playDeathblow();
      this.deathblows++;
      this.combo += 2;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.iai = Math.min(100, this.iai + 18 * this.weapon.iaiGainMult);
      this.score += (closest.type === 'boss' ? 1800 : 650) * Math.min(8, 1 + Math.floor(this.combo / 5));
      this.hitStop = 0.11;
      this.slowMo = 0.38;
      this.shake = 0.38;
      this.fovKick = 10;
      this.spawnSparks(closest.x, 1.8, closest.z, 0xfde047, 22);
      this.showFeedback(L.cleave, '#fde047');

      if (closest.type === 'boss' && closest.hp > 6) {
        closest.hp = Math.max(0, closest.hp - 6);
        closest.posture = 0;
        closest.state = 'recover';
        closest.stateTimer = 1.0;
        closest.flashT = 0.25;
      } else {
        this.killEnemy(closest);
      }
      this.emitHud();
      return;
    }

    // 2) CLASH / COUNTER PARRY if enemy is mid-strike!
    if (closest.state === 'strike' || (closest.state === 'windup' && closest.stateTimer < 0.22)) {
      this.resolveDeflect(closest, true);
      return;
    }

    // 3) Standard katana slash (deals HP & posture damage)
    const isGuarded = closest.type === 'armor' && closest.state === 'recover';
    const dmg = (isGuarded ? 0.6 : 1.0) * this.weapon.dmgMult;
    const posGain = (isGuarded ? 12 : 22) * this.weapon.postureMult;
    this.damageEnemy(closest, dmg, posGain, false);
  }

  private resolveDeflect(e: EnemyEntity, perfect: boolean): void {
    const L = UI_TEXT[this.lang];
    samuraiAudio.playParry(perfect);
    this.parries++;
    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.iai = Math.min(100, this.iai + (perfect ? 16 : 9) * this.weapon.iaiGainMult);
    this.posture = Math.max(0, this.posture - (perfect ? 18 : 6));
    this.score += (perfect ? 420 : 220) * Math.min(6, 1 + Math.floor(this.combo / 5));

    e.struckPlayer = true;
    e.posture += (perfect ? 46 : 26) * this.weapon.postureMult;
    e.flashT = 0.16;
    (e.rig.telegraphMesh.material as THREE.MeshBasicMaterial).opacity = 0;
    this.hitStop = perfect ? 0.085 : 0.045;
    this.slowMo = perfect ? 0.26 : 0;
    this.shake = perfect ? 0.28 : 0.14;
    this.fovKick = perfect ? 7 : 3;

    this.spawnSparks(e.x, 1.85, e.z + 0.8, perfect ? 0xfde047 : 0x38bdf8, perfect ? 24 : 12);

    if (e.posture >= e.maxPosture) {
      e.posture = e.maxPosture;
      e.state = 'stagger';
      e.stateTimer = 2.8;
      samuraiAudio.playPostureBreak();
      this.showFeedback(L.postureBreak, '#fb7185');
    } else {
      e.state = 'recover';
      e.stateTimer = perfect ? 0.85 : 0.5;
      this.showFeedback(perfect ? L.perfectParry : L.parry, perfect ? '#fde047' : '#38bdf8');
    }
    this.emitHud();
  }

  private damageEnemy(e: EnemyEntity, hpDmg: number, postureDmg: number, fromIai: boolean): void {
    e.hp -= hpDmg;
    e.posture = Math.min(e.maxPosture, e.posture + postureDmg);
    e.flashT = 0.14;
    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.score += Math.round(140 * Math.min(8, 1 + Math.floor(this.combo / 5)));
    this.iai = Math.min(100, this.iai + 6 * this.weapon.iaiGainMult);
    this.hitStop = Math.max(this.hitStop, 0.032);
    this.shake = Math.max(this.shake, 0.11);
    this.spawnSparks(e.x, 1.75, e.z + 0.5, 0xfb7185, 10);
    samuraiAudio.playSlice(this.combo);

    if (e.hp <= 0) {
      this.killEnemy(e);
    } else if (!fromIai && e.posture >= e.maxPosture && e.state !== 'stagger') {
      e.state = 'stagger';
      e.stateTimer = 2.8;
      samuraiAudio.playPostureBreak();
      this.showFeedback(UI_TEXT[this.lang].postureBreak, '#fb7185');
    }
    this.emitHud();
  }

  private killEnemy(e: EnemyEntity): void {
    if (e.state === 'dead') return;
    e.state = 'dead';
    e.stateTimer = 0.85;
    (e.rig.telegraphMesh.material as THREE.MeshBasicMaterial).opacity = 0;
    (e.rig.deathblowRing.material as THREE.MeshBasicMaterial).opacity = 0;
    e.deathVel.set((Math.random() - 0.5) * 6, 4.5, -5.5);
    this.kills++;
    this.score += e.type === 'boss' ? 3500 : 280;
    this.spawnSparks(e.x, 1.8, e.z, 0xf43f5e, 18);
  }

  private hurtPlayer(dmg: number): void {
    this.hp = Math.max(0, this.hp - dmg);
    this.posture = Math.min(this.maxPosture, this.posture + 22);
    this.combo = 0;
    this.shake = 0.36;
    this.hitStop = 0.06;
    samuraiAudio.playHurt();
    this.spawnSparks(0, 1.8, -1.2, 0xe11d48, 12);
    this.emitHud();

    if (this.hp <= 0) {
      this.phase = 'gameover';
      this.cb.onRunFinished({
        phase: 'gameover',
        score: this.score,
        kills: this.kills,
        parries: this.parries,
        maxCombo: this.maxCombo,
        rank: computeRank(this.score),
        stageId: this.stage.id,
        weaponId: this.weapon.id,
      });
      this.emitHud();
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
  }

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.phase !== 'playing') return;
    samuraiAudio.init();
    if (e.button === 2) {
      this.triggerGuard(true);
      return;
    }
    this.pointerDown = true;
    this.lastPt = { x: e.clientX, y: e.clientY };
  };

  private onPointerMove = (e: PointerEvent): void => {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    this.mouseNdc.set((e.clientX / w) * 2 - 1, -((e.clientY / h) * 2 - 1));

    if (this.phase !== 'playing') return;
    const active = this.swingMode === 'hover' || this.pointerDown;
    if (!active) {
      this.lastPt = { x: e.clientX, y: e.clientY };
      return;
    }
    const dx = e.clientX - this.lastPt.x;
    const dy = e.clientY - this.lastPt.y;
    if (Math.hypot(dx, dy) > (this.swingMode === 'hover' ? 38 : 26)) {
      this.performPlayerSlash(Math.atan2(dy, dx));
      this.lastPt = { x: e.clientX, y: e.clientY };
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (e.button === 2) {
      this.triggerGuard(false);
    }
    this.pointerDown = false;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const k = e.key.toLowerCase();
    if (k === 'escape' || k === 'p') {
      if (this.phase === 'playing') this.pause();
      else if (this.phase === 'paused') this.resume();
    } else if (k === 'e' || k === 'shift') {
      this.triggerGuard(true);
    } else if (k === ' ' && this.phase === 'playing') {
      e.preventDefault();
      this.triggerIai();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    const k = e.key.toLowerCase();
    if (k === 'e' || k === 'shift') {
      this.triggerGuard(false);
    }
  };

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.worldTime += rawDt;

    this.update(rawDt);
    this.renderer.render(this.scene, this.camera);
  };

  private update(rawDt: number): void {
    // Animate ambient 3D sakura petals
    if (this.petalPoints) {
      const attr = this.petalPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += Math.sin(this.worldTime + i) * 0.65 * rawDt;
        arr[i + 1] -= 1.35 * rawDt;
        arr[i + 2] += 3.2 * rawDt;
        if (arr[i + 1] < 0 || arr[i + 2] > 2) {
          arr[i] = (Math.random() - 0.5) * 28;
          arr[i + 1] = 8 + Math.random() * 6;
          arr[i + 2] = -Math.random() * 58;
        }
      }
      attr.needsUpdate = true;
    }

    // Camera subtle VR head sway
    const targetRotY = -this.mouseNdc.x * 0.14;
    const targetRotX = this.mouseNdc.y * 0.08;
    this.camera.rotation.y += (targetRotY - this.camera.rotation.y) * Math.min(1, rawDt * 5);
    this.camera.rotation.x += (targetRotX - this.camera.rotation.x) * Math.min(1, rawDt * 5);

    // Camera FOV kick & screen shake
    this.fovKick = Math.max(0, this.fovKick - rawDt * 28);
    this.camera.fov = 62 + this.fovKick;
    this.camera.updateProjectionMatrix();

    if (this.shake > 0.01) {
      this.camera.position.x = (Math.random() - 0.5) * this.shake;
      this.camera.position.y = 2.05 + (Math.random() - 0.5) * this.shake * 0.8;
      this.shake = Math.max(0, this.shake - rawDt * 1.45);
    } else {
      this.camera.position.x += (0 - this.camera.position.x) * Math.min(1, rawDt * 10);
      this.camera.position.y += (2.05 - this.camera.position.y) * Math.min(1, rawDt * 10);
    }

    // First-person Katana animation
    this.katanaSlashAnim = Math.max(0, this.katanaSlashAnim - rawDt * 5.2);
    if (this.guardHeld) {
      this.guardTime += rawDt;
      this.katanaPivot.position.lerp(new THREE.Vector3(0.05, -0.35, -0.95), Math.min(1, rawDt * 18));
      this.katanaPivot.rotation.set(0.2, 0.35, 1.38);
    } else if (this.katanaSlashAnim > 0) {
      const p = 1 - this.katanaSlashAnim;
      this.katanaPivot.position.set(
        this.katanaSlashDir * (0.8 - p * 1.6),
        -0.42 - Math.sin(p * Math.PI) * 0.25,
        -1.08
      );
      this.katanaPivot.rotation.set(-0.2 + p * 0.9, -0.35, this.katanaSlashDir * (-0.6 + p * 2.1));
    } else {
      const bob = Math.sin(this.worldTime * 2.1) * 0.025;
      this.katanaPivot.position.lerp(
        new THREE.Vector3(0.68 + this.mouseNdc.x * 0.16, -0.56 + bob + this.mouseNdc.y * 0.1, -1.05),
        Math.min(1, rawDt * 12)
      );
      this.katanaPivot.rotation.set(-0.22, -0.25, 0.32 - this.mouseNdc.x * 0.25);
    }

    // Update Sparks & Slash Arcs
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= rawDt;
      s.vel.y -= 12 * rawDt;
      s.mesh.position.addScaledVector(s.vel, rawDt);
      s.mesh.scale.setScalar(Math.max(0.01, s.life / s.maxLife));
      if (s.life <= 0) {
        this.fxGroup.remove(s.mesh);
        this.sparks.splice(i, 1);
      }
    }
    for (let i = this.arcs.length - 1; i >= 0; i--) {
      const a = this.arcs[i];
      a.life -= rawDt;
      (a.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, a.life / a.maxLife);
      a.mesh.scale.setScalar(1 + (1 - a.life / a.maxLife) * 0.35);
      if (a.life <= 0) {
        this.fxGroup.remove(a.mesh);
        this.arcs.splice(i, 1);
      }
    }

    if (this.phase !== 'playing') return;

    if (this.bannerTimer > 0) {
      this.bannerTimer -= rawDt;
      if (this.bannerTimer <= 0) {
        this.bannerText = '';
        this.bannerSub = '';
      }
    }

    if (this.hitStop > 0) {
      this.hitStop -= rawDt;
      return;
    }

    const slowScale = this.slowMo > 0 ? 0.32 : 1;
    if (this.slowMo > 0) this.slowMo -= rawDt;
    const dt = rawDt * slowScale;

    // Player posture cools down slowly when not guarding
    if (!this.guardHeld && this.posture > 0) {
      this.posture = Math.max(0, this.posture - 10 * dt);
    }

    // Spawner
    const aliveCount = this.enemies.filter((e) => e.state !== 'dead').length;
    if (this.waveToSpawn > 0 && aliveCount < 2) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const r = Math.random();
        const type =
          this.stage.order >= 2 && r > 0.65
            ? 'ninja'
            : this.wave >= 2 && r > 0.72
            ? 'armor'
            : 'ashigaru';
        this.spawnEnemy(type);
        this.waveToSpawn--;
        this.spawnTimer = 1.65;
      }
    }

    // Update articulated enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.animT += dt;
      if (e.flashT > 0) {
        e.flashT -= rawDt;
        e.rig.armorMaterials[0].emissive.setHex(e.flashT > 0 ? 0xffffff : 0x000000);
        e.rig.armorMaterials[0].emissiveIntensity = e.flashT > 0 ? 0.85 : 0;
      }

      if (e.state === 'dead') {
        e.stateTimer -= rawDt;
        e.deathVel.y -= 14 * rawDt;
        e.rig.root.position.addScaledVector(e.deathVel, rawDt);
        e.rig.root.rotation.x -= 4.5 * rawDt;
        e.rig.root.rotation.z += 2.2 * rawDt;
        if (e.stateTimer <= 0) {
          this.entityGroup.remove(e.rig.root);
          this.enemies.splice(i, 1);
        }
        continue;
      }

      // Face player gently
      e.rig.root.position.set(e.x, 0, e.z);
      e.rig.root.lookAt(0, 0, 0);

      // Update telegraph & deathblow visibility
      const tMat = e.rig.telegraphMesh.material as THREE.MeshBasicMaterial;
      const dMat = e.rig.deathblowRing.material as THREE.MeshBasicMaterial;

      if (e.state === 'run') {
        tMat.opacity = 0;
        dMat.opacity = 0;
        e.z += e.speed * dt;
        // Center smoothly as approaching
        e.x += (0 - e.x) * Math.min(1, dt * 1.4);
        if (e.type === 'ninja' && !e.feinted && e.z > -16) {
          e.feinted = true;
          e.x = (Math.random() > 0.5 ? 1 : -1) * 2.2;
        }
        // Running limb animation
        const swing = Math.sin(e.animT * 11) * 0.7;
        e.rig.leftLeg.rotation.x = swing;
        e.rig.rightLeg.rotation.x = -swing;
        e.rig.leftArm.rotation.x = -swing * 0.7;
        e.rig.rightArm.rotation.x = -0.35 + swing * 0.3;
        e.rig.swordPivot.rotation.x = 0.25;
        e.rig.body.position.y = 1.15 + Math.abs(Math.sin(e.animT * 11)) * 0.14;

        if (e.z >= e.targetZ) {
          e.z = e.targetZ;
          e.state = 'windup';
          e.stateTimer = e.type === 'ninja' ? 0.58 : e.type === 'boss' ? 0.72 : 0.78;
          e.struckPlayer = false;
        }
      } else if (e.state === 'windup') {
        dMat.opacity = 0;
        e.stateTimer -= dt;
        // Dramatic overhead sword raise!
        e.rig.leftLeg.rotation.x = 0.22;
        e.rig.rightLeg.rotation.x = -0.22;
        e.rig.rightArm.rotation.x = -2.25;
        e.rig.swordPivot.rotation.x = -0.4;
        e.rig.body.position.y = 1.24;
        // Shrinking crimson warning ring
        const prog = Math.max(0, Math.min(1, e.stateTimer / 0.75));
        tMat.opacity = 0.9;
        e.rig.telegraphMesh.scale.setScalar(0.55 + prog * 1.45);
        if (e.stateTimer <= 0) {
          e.state = 'strike';
          e.stateTimer = 0.26;
          e.hitWindowOpen = true;
          samuraiAudio.playSwish();
        }
      } else if (e.state === 'strike') {
        tMat.opacity = 0.4;
        e.stateTimer -= dt;
        // Fierce downward slash!
        e.rig.rightArm.rotation.x = -0.15;
        e.rig.swordPivot.rotation.x = 1.35;
        e.rig.body.position.y = 1.05;

        if (e.hitWindowOpen && !e.struckPlayer) {
          e.hitWindowOpen = false;
          if (this.guardHeld) {
            this.resolveDeflect(e, this.guardTime < 0.28);
          } else {
            this.hurtPlayer(e.type === 'boss' ? 24 : 16);
          }
        }
        if (e.stateTimer <= 0 && e.state === 'strike') {
          e.state = 'recover';
          e.stateTimer = e.type === 'boss' ? 0.85 : 1.05;
        }
      } else if (e.state === 'recover') {
        tMat.opacity = 0;
        dMat.opacity = 0;
        e.stateTimer -= dt;
        e.rig.rightArm.rotation.x = -0.6;
        e.rig.swordPivot.rotation.x = 0.3;
        e.rig.body.position.y = 1.12;
        if (e.stateTimer <= 0) {
          e.state = 'windup';
          e.stateTimer = e.type === 'ninja' ? 0.56 : 0.74;
          e.struckPlayer = false;
        }
      } else if (e.state === 'stagger') {
        tMat.opacity = 0;
        e.stateTimer -= dt;
        // Kneel down, exposed for Deathblow!
        e.rig.body.position.y = 0.86;
        e.rig.body.rotation.x = 0.32;
        e.rig.rightArm.rotation.x = 0.35;
        dMat.opacity = 0.95;
        const pulse = 1.0 + Math.sin(this.worldTime * 14) * 0.22;
        e.rig.deathblowRing.scale.setScalar(pulse);
        if (e.stateTimer <= 0) {
          e.rig.body.rotation.x = 0;
          e.posture = e.maxPosture * 0.35;
          e.state = 'recover';
          e.stateTimer = 0.6;
        }
      }
    }

    // Check Wave / Stage clear
    if (this.waveToSpawn <= 0 && this.enemies.filter((e) => e.state !== 'dead').length === 0) {
      if (this.wave < this.stage.waves) {
        this.score += 500;
        this.startWave(this.wave + 1);
      } else {
        const isFinal = this.stage.order === STAGES.length;
        const finishPhase = isFinal ? 'victory' : 'stage_clear';
        this.phase = finishPhase;
        samuraiAudio.playTaiko();
        this.cb.onRunFinished({
          phase: finishPhase,
          score: this.score,
          kills: this.kills,
          parries: this.parries,
          maxCombo: this.maxCombo,
          rank: computeRank(this.score),
          stageId: this.stage.id,
          weaponId: this.weapon.id,
        });
        this.emitHud();
      }
    }

    this.hudEmitTimer += rawDt;
    if (this.hudEmitTimer >= 0.05) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private emitHud(): void {
    const boss = this.enemies.find((e) => e.type === 'boss' && e.state !== 'dead');
    const canDeathblow = this.enemies.some((e) => e.state === 'stagger');
    const parryWindowActive = this.enemies.some(
      (e) => e.state === 'windup' && e.stateTimer < 0.34
    );

    this.cb.onHudUpdate({
      phase: this.phase,
      score: this.score,
      wave: this.wave,
      maxWaves: this.stage.waves,
      hp: this.hp,
      maxHp: this.maxHp,
      posture: this.posture,
      maxPosture: this.maxPosture,
      combo: this.combo,
      maxCombo: this.maxCombo,
      kills: this.kills,
      parries: this.parries,
      deathblows: this.deathblows,
      iai: Math.min(100, this.iai),
      bossActive: Boolean(boss),
      bossName: this.lang === 'ja' ? this.stage.bossNameJa : this.stage.bossNameEn,
      bossHp: boss ? Math.max(0, boss.hp) : 0,
      bossMaxHp: boss ? boss.maxHp : 1,
      bossPosture: boss ? boss.posture : 0,
      bossMaxPosture: boss ? boss.maxPosture : 100,
      canDeathblow,
      parryWindowActive,
      bannerText: this.bannerText,
      bannerSub: this.bannerSub,
      feedbackText: this.feedbackText,
      feedbackColor: this.feedbackColor,
      feedbackKey: this.feedbackKey,
      rank: computeRank(this.score),
      isNewBest: this.lastIsNewBest,
      stageId: this.stage.id,
      weaponId: this.weapon.id,
      swingMode: this.swingMode,
      muted: samuraiAudio.isMuted(),
    });
  }
}
