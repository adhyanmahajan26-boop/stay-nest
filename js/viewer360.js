/* ============================================================
   StayNest — 360° room experience
   A REAL room, captured in 360° photography (CC0, Poly Haven).
   Drag to look around; hotspots reveal details.
   ============================================================ */
import * as THREE from 'three';

const stageEl = document.getElementById('expStage');
if (stageEl) {
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { io.disconnect(); build(); }
  }, { rootMargin: '300px' });
  io.observe(stageEl);
}

const PANO_FAST = 'https://cdn.polyhaven.com/asset_img/primary/lythwood_room.png?width=2048';
const PANO_FULL = 'https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/lythwood_room.jpg';

/* hotspots: u = fraction of the pano width (0..1), p = pitch (rad, up +) */
const HOTSPOTS = [
  { id: 'bed', icon: 'bed', label: 'King beds', u: 0.045, p: -0.06,
    text: 'Two king beds in Kashmiri wool throws. Blackout drapes, reading sconces, and a proper mattress — not the “firm surprise” kind.' },
  { id: 'view', icon: 'eye', label: 'The view', u: 0.615, p: 0.03,
    text: 'A bay window over the estate gardens. Morning tea arrives at this sill at 7 am sharp — birdsong included, no extra charge.' },
  { id: 'bath', icon: 'bath', label: 'Bathroom', u: 0.275, p: -0.02,
    text: 'Through the door: a claw-foot tub, twin vanity and heated stone floors. StayNest signature amenities, restocked daily.' },
  { id: 'balcony', icon: 'flame', label: 'Fireplace lounge', u: 0.73, p: -0.03,
    text: 'A working fireplace with an armchair pair — lit for you before turndown on cold evenings.' },
  { id: 'amen', icon: 'spark', label: 'Amenities', u: 0.345, p: -0.03,
    text: 'Writing desk, espresso tray, 300 Mbps fibre, in-room safe, and a pantry call button that actually gets answered.' },
];

const yawOf = (u) => (0.5 - u) * Math.PI * 2;
const dirOf = (u, p) => new THREE.Vector3(-Math.sin(yawOf(u)) * Math.cos(p), Math.sin(p), -Math.cos(yawOf(u)) * Math.cos(p));

function build() {
  const isMobile = matchMedia('(max-width: 860px)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(stageEl.clientWidth, stageEl.clientHeight);
  renderer.toneMapping = THREE.LinearToneMapping;
  stageEl.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101318);
  const camera = new THREE.PerspectiveCamera(72, stageEl.clientWidth / stageEl.clientHeight, 0.1, 100);

  const geo = new THREE.SphereGeometry(30, 72, 44);
  geo.scale(-1, 1, 1);
  const mat = new THREE.MeshBasicMaterial();
  scene.add(new THREE.Mesh(geo, mat));

  const applyTex = (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    mat.map = t; mat.needsUpdate = true;
  };
  const loaderT = new THREE.TextureLoader();
  loaderT.load(PANO_FAST, (t) => {
    applyTex(t);
    if (!isMobile) loaderT.load(PANO_FULL, applyTex);
  });

  /* ------- look-around controls ------- */
  let yaw = yawOf(0.615), pitch = 0, tYaw = yaw, tPitch = 0;   // open facing the garden window
  let dragging = false, px0 = 0, py0 = 0, interacted = false;
  const hint = document.getElementById('expHint');

  stageEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.hotspot,.exp-card')) return;
    dragging = true; px0 = e.clientX; py0 = e.clientY; interacted = true;
    if (hint) hint.style.opacity = 0;
    stageEl.setPointerCapture(e.pointerId);
  });
  stageEl.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    tYaw += (e.clientX - px0) * 0.0042;
    tPitch = THREE.MathUtils.clamp(tPitch + (e.clientY - py0) * 0.0032, -0.6, 0.55);
    px0 = e.clientX; py0 = e.clientY;
  });
  addEventListener('pointerup', () => dragging = false);

  /* ------- hotspot DOM ------- */
  const card = document.getElementById('expCard');
  const cardTitle = card.querySelector('h4');
  const cardText = card.querySelector('p');
  const els = HOTSPOTS.map(h => {
    const b = document.createElement('button');
    b.className = 'hotspot';
    b.setAttribute('aria-label', h.label);
    b.innerHTML = document.getElementById(`hs-ic-${h.icon}`)?.innerHTML ||
      '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/></svg>';
    stageEl.appendChild(b);
    b.addEventListener('click', () => activate(h, b));
    return { ...h, el: b, v: dirOf(h.u, h.p).multiplyScalar(26) };
  });
  let activeId = null;
  function activate(h, btn) {
    interacted = true;
    if (activeId === h.id) { closeCard(); return; }
    activeId = h.id;
    els.forEach(e => e.el.classList.toggle('active', e.id === h.id));
    document.querySelectorAll('.exp-legend button').forEach(b => b.classList.toggle('active', b.dataset.hs === h.id));
    cardTitle.innerHTML = (btn ? btn.innerHTML : '') + h.label;
    cardText.textContent = h.text;
    card.classList.add('show');
    tYaw = yawOf(h.u);
    tPitch = THREE.MathUtils.clamp(h.p, -0.6, 0.55);
  }
  function closeCard() {
    activeId = null;
    card.classList.remove('show');
    els.forEach(e => e.el.classList.remove('active'));
    document.querySelectorAll('.exp-legend button').forEach(b => b.classList.remove('active'));
  }
  card.querySelector('.exp-card-x')?.addEventListener('click', closeCard);
  document.querySelectorAll('.exp-legend button').forEach(b => {
    b.addEventListener('click', () => {
      const h = els.find(e => e.id === b.dataset.hs);
      if (h) activate(h, h.el);
    });
  });

  /* ------- render loop ------- */
  const clock = new THREE.Clock();
  let running = true;
  new IntersectionObserver(([e]) => running = e.isIntersecting, { rootMargin: '100px' }).observe(stageEl);

  function frame() {
    requestAnimationFrame(frame);
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!interacted) tYaw += dt * 0.055;            // idle drift until touched
    yaw += shortestLerp(yaw, tYaw, Math.min(1, dt * 6));
    pitch += (tPitch - pitch) * Math.min(1, dt * 6);
    camera.rotation.set(0, 0, 0);
    camera.rotateY(yaw);
    camera.rotateX(pitch);

    const rect = stageEl.getBoundingClientRect();
    els.forEach(h => {
      const v = h.v.clone().project(camera);
      const behind = v.z > 1;
      h.el.style.display = behind ? 'none' : '';
      if (!behind) {
        h.el.style.left = ((v.x + 1) / 2 * rect.width) + 'px';
        h.el.style.top = ((1 - (v.y + 1) / 2) * rect.height) + 'px';
      }
      if (h.id === activeId && !behind) {
        const cw = card.offsetWidth, ch = card.offsetHeight;
        let cx = (v.x + 1) / 2 * rect.width + 26;
        let cy = (1 - (v.y + 1) / 2) * rect.height - ch / 2;
        cx = Math.min(Math.max(10, cx), rect.width - cw - 10);
        cy = Math.min(Math.max(10, cy), rect.height - ch - 10);
        card.style.left = cx + 'px';
        card.style.top = cy + 'px';
      }
    });
    renderer.render(scene, camera);
  }
  const shortestLerp = (from, to, k) => {
    let d = (to - from) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d * k;
  };
  frame();

  addEventListener('resize', () => {
    camera.aspect = stageEl.clientWidth / stageEl.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(stageEl.clientWidth, stageEl.clientHeight);
  });
}
