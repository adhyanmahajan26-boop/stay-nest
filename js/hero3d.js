/* ============================================================
   StayNest hero — photographic 3D walkthrough (Three.js)
   Four REAL rooms/places captured as 360° equirectangular
   photography (CC0, Poly Haven). The camera physically dollies,
   pans and pushes through each sphere as the user scrolls, then
   slips through a dark "doorway" cross-fade into the next stay.
   No CG geometry — every pixel is a photograph.
   ============================================================ */
import * as THREE from 'three';

const stage = document.getElementById('heroStage');
const wrap = document.querySelector('.hero-wrap');
const loader = document.getElementById('heroLoader');
const loadBar = loader?.querySelector('.load-bar i');

const isMobile = matchMedia('(max-width: 860px)').matches;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- scenes: real 360° photographs ----------
   u0/u1 = start/end view direction as a fraction of the equirect
   image width (0..1, left→right). pitch in radians (up +).      */
const CDN_FULL = (s) => `https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/${s}.jpg`;
const CDN_FAST = (s, w) => `https://cdn.polyhaven.com/asset_img/primary/${s}.png?width=${w}`;

const SCENES = [
  { slug: 'hotel_room',           u0: 0.26, u1: 0.72, p0: 0.01, p1: -0.02 }, // desk → across the windows → the bed
  { slug: 'spiaggia_di_mondello', u0: 0.35, u1: 0.05, p0: 0.05, p1: 0.01 },  // palms & sun → open sea
  { slug: 'fireplace',            u0: 0.30, u1: 0.545, p0: 0.02, p1: -0.03 },// doorway glow → lit wood stove
  { slug: 'pool',                 u0: 0.55, u1: 0.86, p0: 0.03, p1: 0.00 },  // pool water → villa across the palms
];

function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

/* ---------- UI hooks (shared with fallback) ---------- */
const captions = [...document.querySelectorAll('.hero-caption')];
const heroTitle = document.getElementById('heroTitle');
const scrollHint = document.getElementById('heroScrollHint');
const progressBar = document.querySelector('.hero-progress i');
const dots = [...document.querySelectorAll('.hero-dots button')];

let targetP = 0, currentP = 0;

function readScroll() {
  if (!wrap) return;
  const rect = wrap.getBoundingClientRect();
  const total = wrap.offsetHeight - innerHeight;
  targetP = THREE.MathUtils.clamp(-rect.top / total, 0, 1);
}

function updateUI(p) {
  if (progressBar) progressBar.style.width = (p * 100).toFixed(1) + '%';
  if (heroTitle) {
    const fade = THREE.MathUtils.clamp(1 - p / 0.035, 0, 1);
    heroTitle.style.opacity = fade;
    heroTitle.style.transform = `translateY(${(1 - fade) * -40}px) scale(${1 - (1 - fade) * 0.05})`;
    heroTitle.style.pointerEvents = fade > 0.5 ? 'auto' : 'none';
  }
  if (scrollHint) scrollHint.style.opacity = p < 0.02 ? 1 : 0;
  const roomIdx = Math.min(3, Math.floor(p * 4 + 0.0001));
  const local = p * 4 - roomIdx;
  captions.forEach((c, i) => {
    const show = i === roomIdx && local > 0.12 && local < (i === 3 ? 1 : 0.72);
    c.classList.toggle('show', show);
  });
  dots.forEach((d, i) => d.classList.toggle('active', i === roomIdx));
}

/* ============================================================
   Panorama engine
   ============================================================ */
const R_SPHERE = 30;
const easeIO = (t) => t * t * (3 - 2 * t);
const yawOf = (u) => (0.5 - u) * Math.PI * 2;   // image-fraction → world yaw

let renderer, scene, camera, clock, dust;
const spheres = [];   // one textured sphere per scene

function makeSphere(tex) {
  const geo = new THREE.SphereGeometry(R_SPHERE, 72, 44);
  geo.scale(-1, 1, 1);                            // view from inside, unmirrored
  const mat = new THREE.MeshBasicMaterial({
    map: tex, side: THREE.FrontSide, transparent: true, opacity: 0, depthWrite: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.visible = false;
  scene.add(m);
  return m;
}

function loadTexture(url) {
  return new Promise((res, rej) => {
    new THREE.TextureLoader().load(url, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.mapping = THREE.EquirectangularReflectionMapping; // not used for env, but flags intent
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      res(t);
    }, undefined, rej);
  });
}

/* progressive quality: fast preview first, full-res swapped in later */
async function loadScene(i, firstPaint) {
  const s = SCENES[i];
  const fastW = isMobile ? 1536 : 2048;
  const tex = await loadTexture(CDN_FAST(s.slug, fastW));
  spheres[i].material.map = tex;
  spheres[i].material.needsUpdate = true;
  if (firstPaint) firstPaint();
  if (!isMobile) {
    loadTexture(CDN_FULL(s.slug)).then((hi) => {
      spheres[i].material.map = hi;
      spheres[i].material.needsUpdate = true;
      tex.dispose();
    }).catch(() => {});   // keep the preview if the 4K fetch fails
  }
}

/* camera state for a scene at local progress t (0..1) */
function poseFor(i, t) {
  const s = SCENES[i];
  const k = easeIO(THREE.MathUtils.clamp(t, 0, 1));
  const yaw = THREE.MathUtils.lerp(yawOf(s.u0), yawOf(s.u1), k);
  const pitch = THREE.MathUtils.lerp(s.p0, s.p1, k);
  // dolly forward along the view direction — the "walking" feel
  // (capped well inside the sphere so the photo never smears)
  const dist = THREE.MathUtils.lerp(-2, 6, k);
  const dir = new THREE.Vector3(-Math.sin(yaw), Math.sin(pitch), -Math.cos(yaw));
  return { yaw, pitch, dir, pos: dir.clone().multiplyScalar(Math.max(0, dist) * 0.9) };
}

function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;
  currentP += (targetP - currentP) * Math.min(1, dt * 3.2);
  const p = THREE.MathUtils.clamp(currentP, 0.0001, 0.9999);

  const idx = Math.min(3, Math.floor(p * 4));
  const local = p * 4 - idx;

  // cross-fade window at the end of each scene (except the last)
  const FADE_AT = 0.82;
  const fade = idx < 3 ? THREE.MathUtils.smoothstep(local, FADE_AT, 1) : 0;

  spheres.forEach((sp, i) => {
    const active = i === idx || (i === idx + 1 && fade > 0);
    sp.visible = active;
    if (i === idx) sp.material.opacity = 1 - fade;
    else if (i === idx + 1) sp.material.opacity = fade;
  });

  // current scene pose; incoming scene eases from its own start
  const a = poseFor(idx, local / FADE_AT);
  let yaw = a.yaw, pitch = a.pitch, pos = a.pos, fov = THREE.MathUtils.lerp(76, 62, easeIO(Math.min(1, local / FADE_AT)));

  if (fade > 0) {
    const b = poseFor(idx + 1, 0);
    yaw = THREE.MathUtils.lerp(a.yaw, b.yaw, fade);
    pitch = THREE.MathUtils.lerp(a.pitch, b.pitch, fade);
    pos = a.pos.clone().lerp(b.pos, fade);
    fov = THREE.MathUtils.lerp(62, 76, easeIO(fade));           // doorway squeeze → open again
  }

  // portrait screens: widen the vertical FOV so the horizontal slice of the
  // panorama stays room-sized, and soften the dolly (zoom reads stronger)
  const aspect = camera.aspect;
  if (aspect < 1) {
    fov = Math.min(106, fov * (1.9 - aspect));
    pos.multiplyScalar(0.55);
  }

  // handheld life: breathing bob + micro sway
  pos.y += Math.sin(time * 1.7) * 0.05;
  yaw += Math.sin(time * 0.9) * 0.004;

  camera.position.copy(pos);
  camera.rotation.set(0, 0, 0);
  camera.rotateY(yaw);
  camera.rotateX(pitch + Math.sin(time * 1.2) * 0.003);
  if (Math.abs(camera.fov - fov) > 0.03) { camera.fov = fov; camera.updateProjectionMatrix(); }

  // dark dip sells the door pass-through
  const dip = fade > 0 ? Math.sin(fade * Math.PI) : 0;
  renderer.toneMappingExposure = 1 - dip * 0.72;

  // dust motes drift for depth over the photograph
  if (dust) {
    dust.rotation.y = time * 0.008;
    const arr = dust.geometry.attributes.position;
    for (let i = 1; i < arr.array.length; i += 3) {
      arr.array[i] += dt * 0.06;
      if (arr.array[i] > 5) arr.array[i] = -5;
    }
    arr.needsUpdate = true;
    dust.position.copy(camera.position);
  }

  updateUI(currentP);
  renderer.render(scene, camera);
}

/* ============================================================
   Fallback: layered parallax slideshow (no WebGL / reduced motion)
   ============================================================ */
function initFallback() {
  const imgs = SCENES.map(s => CDN_FAST(s.slug, 1536));
  const fb = document.createElement('div');
  fb.className = 'hero-fallback';
  fb.innerHTML = imgs.map(src =>
    `<div class="hf-scene"><div class="hf-img" style="background-image:url('${src}')"></div><div class="hf-shade"></div></div>`).join('');
  stage.prepend(fb);
  const scenes = [...fb.querySelectorAll('.hf-scene')];
  const tick = () => {
    readScroll();
    const p = targetP;
    const idx = Math.min(3, Math.floor(p * 4));
    const local = p * 4 - idx;
    scenes.forEach((s, i) => s.classList.toggle('active', i === idx));
    const img = scenes[idx].querySelector('.hf-img');
    img.style.transform = `scale(${1.28 - local * 0.16}) translateY(${local * -26}px)`;
    updateUI(p);
    requestAnimationFrame(tick);
  };
  tick();
  finishLoader();
}

function finishLoader() {
  if (loadBar) loadBar.style.width = '100%';
  setTimeout(() => loader?.classList.add('done'), 550);
}

/* ============================================================
   Boot
   ============================================================ */
async function init() {
  if (!stage || !wrap) return;
  if (!webglOK() || reducedMotion) { initFallback(); return; }

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.6 : 2));
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  renderer.toneMapping = THREE.LinearToneMapping;   // photos are already graded
  renderer.toneMappingExposure = 1;
  stage.prepend(renderer.domElement);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x08090c);
  camera = new THREE.PerspectiveCamera(74, stage.clientWidth / stage.clientHeight, 0.1, 120);

  for (let i = 0; i < 4; i++) spheres.push(makeSphere(null));

  // floating dust adds parallax depth over the photography
  if (!isMobile) {
    const n = 260, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 16;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 10;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    dust = new THREE.Points(g, new THREE.PointsMaterial({
      color: 0xfff2dd, size: 0.035, transparent: true, opacity: 0.35,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    scene.add(dust);
  }

  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    clock = new THREE.Clock();
    readScroll();
    currentP = targetP;
    renderer.setAnimationLoop(animate);
    finishLoader();
  };

  // first scene gates the start; the rest stream in behind it
  let done = 0;
  const bump = () => { done++; if (loadBar) loadBar.style.width = Math.min(96, 20 + done * 20) + '%'; };
  if (loadBar) loadBar.style.width = '14%';
  try {
    await loadScene(0, () => { bump(); start(); });
  } catch {
    initFallback();
    return;
  }
  loadScene(1).then(bump).catch(() => {});
  loadScene(2).then(bump).catch(() => {});
  loadScene(3).then(bump).catch(() => {});

  addEventListener('scroll', readScroll, { passive: true });
  addEventListener('resize', () => {
    camera.aspect = stage.clientWidth / stage.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(stage.clientWidth, stage.clientHeight);
  });

  new IntersectionObserver(([e]) => {
    if (!started) return;
    renderer.setAnimationLoop(e.isIntersecting ? animate : null);
  }, { rootMargin: '200px' }).observe(wrap);

  dots.forEach((d, idx) => d.addEventListener('click', () => {
    const total = wrap.offsetHeight - innerHeight;
    scrollTo({ top: wrap.offsetTop + total * (idx / 4 + 0.09), behavior: 'smooth' });
  }));
}

init();
