import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Position de l'emblème : x/y en coordonnées écran (-1…1), size = diamètre en fraction du plus petit côté. */
export interface EmblemLayout {
  x: number;
  y: number;
  size: number;
  glow: number;
}

export interface SceneOptions {
  reducedMotion: boolean;
  lowPower: boolean;
}

const EMBLEM_DIAMETER = 2.4;

function radialTexture(stops: [number, string][], size = 256): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) grad.addColorStop(o, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function raysTexture(size = 512, rays = 28): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.translate(size / 2, size / 2);
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    const w = (i % 2 ? 0.035 : 0.06) * Math.PI;
    const grad = g.createRadialGradient(0, 0, size * 0.08, 0, 0, size / 2);
    grad.addColorStop(0, 'rgba(255,214,150,0.55)');
    grad.addColorStop(0.5, 'rgba(255,170,90,0.14)');
    grad.addColorStop(1, 'rgba(255,140,60,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, size / 2, a - w / 2, a + w / 2);
    g.closePath();
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const PARTICLE_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uBoost;
  attribute float aSeed;
  attribute float aSize;
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    vec3 p = position;
    float speed = (0.05 + aSeed * 0.08) * (1.0 + uBoost * 4.0);
    p.y = mod(p.y + uTime * speed + 5.0, 10.0) - 5.0;
    p.x += sin(uTime * 0.35 + aSeed * 40.0) * 0.3;
    p.z += cos(uTime * 0.25 + aSeed * 25.0) * 0.2;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixelRatio * (7.0 / -mv.z);
    float edge = smoothstep(5.0, 3.2, abs(p.y));
    float twinkle = 0.55 + 0.45 * sin(uTime * (1.0 + aSeed) + aSeed * 60.0);
    vAlpha = edge * twinkle * (0.35 + 0.65 * fract(aSeed * 7.13)) * (1.0 + uBoost);
    vColor = mix(vec3(1.0, 0.82, 0.52), vec3(1.0, 0.52, 0.32), fract(aSeed * 3.7));
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor, a * a * vAlpha);
  }
`;

export class KairosScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  private root = new THREE.Group(); // position/échelle
  private emblem = new THREE.Group(); // rotation
  private markers: THREE.Mesh[] = [];
  private markerMats: THREE.MeshPhysicalMaterial[] = [];
  private spark = new THREE.Group();
  private glowCore: THREE.Sprite;
  private glowHalo: THREE.Sprite;
  private rays: THREE.Sprite;
  private particleUniforms = { uTime: { value: 0 }, uPixelRatio: { value: 1 }, uBoost: { value: 0 } };
  private crossMat: THREE.MeshPhysicalMaterial;
  private fill: THREE.PointLight;
  private timer = new THREE.Timer();
  private elapsed = 0;
  private transitionUntil = 0;
  /** Appelé avant chaque image (suivi de l'emplacement de l'emblème dans la page). */
  beforeFrame: (() => void) | null = null;
  private raf = 0;
  private running = false;
  private width = 1;
  private height = 1;
  private target: EmblemLayout = { x: 0, y: 0.3, size: 0.6, glow: 1 };
  private current: EmblemLayout = { x: 0, y: 0.3, size: 0.6, glow: 1 };
  private pointer = new THREE.Vector2();
  private pointerSmooth = new THREE.Vector2();
  private spin = 0;
  private spinVelocity = 0;
  private boost = 0;
  private disposables: { dispose(): void }[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    private opts: SceneOptions,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    const dpr = Math.min(window.devicePixelRatio || 1, opts.lowPower ? 1.6 : 2);
    this.renderer.setPixelRatio(dpr);
    this.particleUniforms.uPixelRatio.value = dpr;

    this.camera.position.set(0, 0, 9);

    // Reflets « studio » pour un or crédible, sans fichier HDR à charger.
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
    this.scene.environment = envTex;
    this.disposables.push(envTex, pmrem);

    // Lumières chaudes
    this.scene.add(new THREE.HemisphereLight('#ffd9b0', '#3a1208', 0.7));
    const key = new THREE.DirectionalLight('#ffe2b8', 2.6);
    key.position.set(3, 4, 6);
    this.scene.add(key);
    const rim = new THREE.PointLight('#ff5a32', 40, 14, 2);
    rim.position.set(-3, -2, -2);
    this.scene.add(rim);
    this.fill = new THREE.PointLight('#ffb35c', 26, 12, 2);
    this.fill.position.set(2.5, 1.5, 3);
    this.scene.add(this.fill);

    // Matériaux
    const gold = new THREE.MeshPhysicalMaterial({
      color: '#f3c36b',
      metalness: 1,
      roughness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.3,
    });
    const paleGold = gold.clone();
    paleGold.color.set('#ffe2a6');
    paleGold.roughness = 0.28;
    this.crossMat = new THREE.MeshPhysicalMaterial({
      color: '#ffd98e',
      metalness: 0.85,
      roughness: 0.14,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      emissive: '#ff9440',
      emissiveIntensity: 0.32,
      envMapIntensity: 1.4,
    });
    this.disposables.push(gold, paleGold, this.crossMat);

    const seg = opts.lowPower ? 1 : 1.6;

    // Halo-cadran
    const ringGeo = new THREE.TorusGeometry(1, 0.085, Math.round(40 * seg), Math.round(180 * seg));
    const ring = new THREE.Mesh(ringGeo, gold);
    const innerGeo = new THREE.TorusGeometry(0.8, 0.016, 16, Math.round(140 * seg));
    const inner = new THREE.Mesh(innerGeo, paleGold);
    const outerGeo = new THREE.TorusGeometry(1.17, 0.01, 12, Math.round(160 * seg));
    const outer = new THREE.Mesh(outerGeo, paleGold);
    this.emblem.add(ring, inner, outer);
    this.disposables.push(ringGeo, innerGeo, outerGeo);

    // 12 repères d'heure
    const markGeo = new RoundedBoxGeometry(0.05, 0.13, 0.05, 2, 0.02);
    const topGeo = new THREE.OctahedronGeometry(0.075, 0);
    this.disposables.push(markGeo, topGeo);
    for (let i = 0; i < 12; i++) {
      const mat = gold.clone();
      mat.emissive = new THREE.Color('#ffb04d');
      mat.emissiveIntensity = 0;
      this.markerMats.push(mat);
      this.disposables.push(mat);
      const m = new THREE.Mesh(i === 0 ? topGeo : markGeo, mat);
      const a = Math.PI / 2 - (i / 12) * Math.PI * 2;
      m.position.set(Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0);
      m.rotation.z = a - Math.PI / 2;
      if (i === 0) m.scale.set(0.8, 1.25, 0.8);
      this.markers.push(m);
      this.emblem.add(m);
    }

    // Croix lumineuse
    const vGeo = new RoundedBoxGeometry(0.17, 1.2, 0.17, 4, 0.05);
    const hGeo = new RoundedBoxGeometry(0.8, 0.17, 0.17, 4, 0.05);
    const vBar = new THREE.Mesh(vGeo, this.crossMat);
    vBar.position.y = -0.04;
    const hBar = new THREE.Mesh(hGeo, this.crossMat);
    hBar.position.y = 0.2;
    this.emblem.add(vBar, hBar);
    this.disposables.push(vGeo, hGeo);

    // Étincelle des secondes, qui fait le tour du halo
    const sparkTex = radialTexture([
      [0, 'rgba(255,255,240,1)'],
      [0.25, 'rgba(255,214,140,0.9)'],
      [1, 'rgba(255,150,60,0)'],
    ]);
    const sparkMat = new THREE.SpriteMaterial({ map: sparkTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
    const sparkSprite = new THREE.Sprite(sparkMat);
    sparkSprite.scale.setScalar(0.32);
    this.spark.add(sparkSprite);
    this.emblem.add(this.spark);
    this.disposables.push(sparkTex, sparkMat);

    // Lueurs
    const coreTex = radialTexture([
      [0, 'rgba(255,236,190,1)'],
      [0.22, 'rgba(255,190,110,0.65)'],
      [0.55, 'rgba(255,120,60,0.18)'],
      [1, 'rgba(255,90,40,0)'],
    ]);
    const haloTex = radialTexture([
      [0, 'rgba(255,170,90,0.55)'],
      [0.5, 'rgba(230,90,50,0.16)'],
      [1, 'rgba(120,30,20,0)'],
    ]);
    const raysTex = raysTexture();
    const mk = (map: THREE.Texture, opacity: number) => {
      const mat = new THREE.SpriteMaterial({ map, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity });
      this.disposables.push(map, mat);
      return new THREE.Sprite(mat);
    };
    this.glowCore = mk(coreTex, 0.9);
    this.glowCore.scale.setScalar(2.7);
    this.glowCore.position.z = -0.35;
    this.glowHalo = mk(haloTex, 0.75);
    this.glowHalo.scale.setScalar(7.5);
    this.glowHalo.position.z = -1.2;
    this.rays = mk(raysTex, 0.32);
    this.rays.scale.setScalar(6.2);
    this.rays.position.z = -0.9;
    this.root.add(this.glowHalo, this.rays, this.glowCore, this.emblem);
    this.scene.add(this.root);

    // Particules de lumière
    const count = opts.lowPower ? 160 : 320;
    const pos = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const sizes = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 10;
      pos[i * 3 + 2] = -6 + Math.random() * 8;
      seeds[i] = Math.random();
      sizes[i] = 6 + Math.random() * 16;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    pGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    pGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    const pMat = new THREE.ShaderMaterial({
      uniforms: this.particleUniforms,
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(pGeo, pMat);
    points.frustumCulled = false;
    this.scene.add(points);
    this.disposables.push(pGeo, pMat);
  }

  /** Nouvelle cible de mise en page ; suivie exactement, sauf pendant une transition. */
  track(l: EmblemLayout, immediate = false) {
    const prev = this.target;
    const jump = Math.abs(l.x - prev.x) + Math.abs(l.y - prev.y) + Math.abs(l.size - prev.size) * 2;
    if (jump > 0.14) this.beginTransition(); // saut (changement d'écran, retour en haut…) → glissement
    this.target = l;
    if (immediate || this.opts.reducedMotion) this.current = { ...l };
  }

  /** Glissement doux vers la prochaine cible (changement d'écran). */
  beginTransition() {
    this.transitionUntil = this.elapsed + 1.1;
  }

  setPointer(x: number, y: number) {
    this.pointer.set(x, y);
  }

  /** Effet de célébration (heure miroir) : rotation, lueur et pluie de lumière. */
  celebrate() {
    if (this.opts.reducedMotion) {
      this.boost = 0.6;
      return;
    }
    this.spinVelocity = 9;
    this.boost = 1.2;
  }

  resize(w: number, h: number) {
    this.width = Math.max(1, w);
    this.height = Math.max(1, h);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.timer.reset();
    const loop = (ts: number) => {
      if (!this.running) return;
      this.frame(ts);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private frame(ts?: number) {
    this.timer.update(ts);
    const dt = Math.min(this.timer.getDelta(), 0.05);
    const t = (this.elapsed = this.timer.getElapsed());
    const calm = this.opts.reducedMotion ? 0.25 : 1;
    const k = 1 - Math.pow(0.0015, dt); // lissage indépendant du nombre d'images/s

    // Mise en page : l'emblème suit son emplacement (défilement compris), glisse lors des changements d'écran
    this.beforeFrame?.();
    const gliding = t < this.transitionUntil && !this.opts.reducedMotion;
    for (const key of ['x', 'y', 'size'] as const) {
      this.current[key] = gliding ? this.current[key] + (this.target[key] - this.current[key]) * k : this.target[key];
    }
    this.current.glow += (this.target.glow - this.current.glow) * k;
    const halfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.position.z;
    const aspect = this.camera.aspect;
    const minWorld = 2 * halfH * Math.min(aspect, 1);
    const scale = (this.current.size * minWorld) / EMBLEM_DIAMETER;
    const float = Math.sin(t * 0.9) * 0.035 * calm;
    this.root.position.set(this.current.x * halfH * aspect, this.current.y * halfH + float * scale, 0);
    this.root.scale.setScalar(scale);

    // Rotation vivante + parallaxe
    this.pointerSmooth.lerp(this.pointer, 1 - Math.pow(0.02, dt));
    this.spin += this.spinVelocity * dt;
    this.spinVelocity *= Math.pow(0.18, dt);
    this.boost *= Math.pow(0.35, dt);
    this.emblem.rotation.y = Math.sin(t * 0.32) * 0.38 * calm + this.pointerSmooth.x * 0.35 * calm + this.spin;
    this.emblem.rotation.x = Math.sin(t * 0.24) * 0.1 * calm - this.pointerSmooth.y * 0.22 * calm;
    this.rays.material.rotation = t * 0.035;

    // Horloge : étincelle des secondes + repère de l'heure courante
    const now = new Date();
    const sec = now.getSeconds() + now.getMilliseconds() / 1000;
    const a = Math.PI / 2 - (sec / 60) * Math.PI * 2;
    this.spark.position.set(Math.cos(a), Math.sin(a), 0.1);
    const activeMarker = now.getHours() % 12;
    this.markerMats.forEach((m, i) => {
      const targetI = i === activeMarker ? 1.4 + Math.sin(t * 2.4) * 0.3 : 0;
      m.emissiveIntensity += (targetI - m.emissiveIntensity) * k;
    });

    // Lueurs et reflets qui respirent
    const glow = this.current.glow * (1 + this.boost * 0.8);
    const breathe = 0.92 + Math.sin(t * 1.3) * 0.08;
    this.glowCore.material.opacity = 0.85 * glow * breathe;
    this.glowHalo.material.opacity = 0.7 * glow;
    this.rays.material.opacity = 0.3 * glow;
    this.crossMat.emissiveIntensity = 0.28 + 0.12 * breathe + this.boost * 0.5;
    this.fill.position.set(Math.cos(t * 0.5) * 3, 1.5 + Math.sin(t * 0.7), 3);

    this.particleUniforms.uTime.value = t * calm;
    this.particleUniforms.uBoost.value = this.boost;

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.stop();
    this.beforeFrame = null;
    this.timer.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
  }
}

export function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
