/* ============================================================
   StayNest — site behaviour (all pages)
   ============================================================ */
import {
  ROOMS, CATEGORIES, FEATURED_STAYS, TESTIMONIALS, VIDEO_TESTIMONIALS,
  RESOURCES, FAQS, AMENITY_META, inr, icon,
} from './data.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

/* ---------- image fallback (broken network / CDN) ---------- */
addEventListener('error', (e) => {
  const t = e.target;
  if (t.tagName === 'IMG') {
    t.style.display = 'none';
    t.parentElement?.classList.add('img-fb');
  }
}, true);

/* ---------- navbar ---------- */
const nav = $('.nav');
const onScrollNav = () => nav?.classList.toggle('solid', scrollY > 40);
addEventListener('scroll', onScrollNav, { passive: true });
onScrollNav();

const burger = $('.nav-burger');
const mobileMenu = $('.mobile-menu');
burger?.addEventListener('click', () => {
  const open = mobileMenu.classList.toggle('open');
  burger.classList.toggle('open', open);
  document.body.style.overflow = open ? 'hidden' : '';
});
$$('.mobile-menu a').forEach((a, i) => {
  a.style.transitionDelay = `${0.06 + i * 0.05}s`;
  a.addEventListener('click', () => {
    mobileMenu.classList.remove('open');
    burger.classList.remove('open');
    document.body.style.overflow = '';
  });
});

/* ---------- scroll reveals ---------- */
const revealIO = new IntersectionObserver((ents) => {
  ents.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); } });
}, { threshold: 0.12, rootMargin: '0px 0px -40px' });
function watchReveals(scope = document) {
  $$('.rv, .rv-l, .rv-r, .rv-scale', scope).forEach(el => revealIO.observe(el));
}

/* ---------- counters ---------- */
const countIO = new IntersectionObserver((ents) => {
  ents.forEach(e => {
    if (!e.isIntersecting) return;
    countIO.unobserve(e.target);
    const el = e.target, end = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0);
    const suf = el.dataset.suffix || '';
    const t0 = performance.now(), dur = 1600;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const v = end * (1 - Math.pow(1 - p, 3));
      el.textContent = v.toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}, { threshold: 0.4 });
$$('[data-count]').forEach(el => countIO.observe(el));

/* ---------- parallax on about image ---------- */
const paraImg = $('[data-parallax]');
if (paraImg) {
  addEventListener('scroll', () => {
    const r = paraImg.parentElement.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
    paraImg.style.transform = `translateY(${p * -34}px)`;
  }, { passive: true });
}

/* ---------- generic modal helpers ---------- */
function openVeil(veil) { veil.classList.add('open'); document.body.style.overflow = 'hidden'; }
function closeVeil(veil) { veil.classList.remove('open'); document.body.style.overflow = ''; }
$$('.modal-veil').forEach(v => {
  v.addEventListener('click', (e) => { if (e.target === v) closeVeil(v); });
  $('.modal-x', v)?.addEventListener('click', () => closeVeil(v));
});
addEventListener('keydown', e => { if (e.key === 'Escape') $$('.modal-veil.open').forEach(closeVeil); });

/* ============================================================
   HOME PAGE RENDERERS
   ============================================================ */

/* room categories showcase */
const catGrid = $('#catGrid');
if (catGrid) {
  const catImgs = {
    beach: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?q=80&w=900&auto=format&fit=crop',
    city: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?q=80&w=900&auto=format&fit=crop',
    mountain: 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?q=80&w=900&auto=format&fit=crop',
    villa: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?q=80&w=900&auto=format&fit=crop',
  };
  const catSubs = {
    beach: 'Step straight from your overwater deck into pristine, sapphire lagoons.',
    city: 'Gaze at the shimmering skyline lights over the coastal horizon.',
    mountain: 'Cedar logs, towering fireplaces and private hot tubs inside pine woods.',
    villa: 'Pool terraces, high-decibel acoustics and custom wet-bars, party ready.',
  };
  const catBadges = {
    beach: 'Lagoon access', city: 'Metropolitan skyline',
    mountain: 'Deep detox retreat', villa: 'Party ready optimized',
  };
  catGrid.innerHTML = Object.entries(CATEGORIES).map(([key, c], i) => {
    const catRooms = ROOMS.filter(r => r.category === key);
    const from = Math.min(...catRooms.map(r => r.price));
    return `
    <a class="cat-card rv" style="--d:${i * 0.08}s" href="rooms.html?cat=${key}">
      <div class="cat-media">
        <img src="${catImgs[key]}" alt="${c.label}" loading="lazy">
        <span class="cat-pill">${catBadges[key]}</span>
        <span class="cat-price-badge">
          <span class="cat-price-ic">${icon(c.icon)}</span>
          <span class="cat-price"><small>From</small>${inr(from)}<small>/nt</small></span>
        </span>
      </div>
      <div class="cat-body">
        <h3>${c.label}</h3>
        <p class="cat-sub">${catSubs[key]}</p>
        <span class="cat-cta">Explore Stays ${icon('arrow')}</span>
      </div>
    </a>`;
  }).join('');
  // pointer glow + 3D tilt
  $$('.cat-card', catGrid).forEach(card => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const mx = ((e.clientX - r.left) / r.width) * 100;
      const my = ((e.clientY - r.top) / r.height) * 100;
      card.style.setProperty('--mx', mx + '%');
      card.style.setProperty('--my', my + '%');
      const rx = ((e.clientY - r.top) / r.height - 0.5) * -7;
      const ry = ((e.clientX - r.left) / r.width - 0.5) * 9;
      card.style.transform = `perspective(1100px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
    });
    card.addEventListener('pointerleave', () => card.style.transform = '');
  });
}

/* property cards */
export function propCard(r, i = 0, cta = 'room.html?id=') {
  const amens = r.amenities.slice(0, 4).map(a =>
    `<span>${icon(AMENITY_META[a].icon)} ${AMENITY_META[a].label}</span>`).join('');
  return `
    <article class="prop-card rv" style="--d:${(i % 3) * 0.08}s" data-id="${r.id}">
      <div class="prop-media">
        <img src="${r.img}" alt="${r.name}" loading="lazy">
        <span class="prop-chip">${CATEGORIES[r.category].label}</span>
        <span class="prop-rating">${icon('star')} ${r.rating}</span>
      </div>
      <div class="prop-body">
        <span class="prop-loc">${icon('pin')} ${r.location}</span>
        <h3>${r.name}</h3>
        <div class="prop-amens">${amens}</div>
        <div class="prop-foot">
          <div class="prop-price">${inr(r.price)} <small>/ night</small></div>
          <a class="btn btn-ink btn-sm" href="${cta}${r.id}">View stay ${icon('arrow')}</a>
        </div>
      </div>
    </article>`;
}
const propGrid = $('#propGrid');
if (propGrid) {
  const picks = ['palolem-tide', 'marine-drive-suite', 'manali-pinewood', 'anjuna-villa', 'udaipur-lake-villa', 'havelock-lagoon'];
  propGrid.innerHTML = picks.map((id, i) => propCard(ROOMS.find(r => r.id === id), i)).join('');
}

/* featured stays */
const featScroller = $('#featScroller');
if (featScroller) {
  featScroller.innerHTML = FEATURED_STAYS.map((f, i) => `
    <article class="feat-card rv" style="--d:${i * 0.07}s">
      <img src="${f.img}" alt="${f.title}" loading="lazy">
      <div class="feat-shade"></div>
      <div class="feat-body">
        <span class="feat-stat">${f.stat}</span>
        <h3>${f.title}</h3>
        <div class="feat-place">${f.place}</div>
        <p>${f.text}</p>
      </div>
    </article>`).join('');
}

/* testimonials preview */
export function testiCard(t, i = 0) {
  const stars = Array.from({ length: 5 }, (_, s) =>
    `<svg class="ic" viewBox="0 0 24 24" fill="${s < Math.round(t.rating) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.4"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6-5.4-2.9L6.6 19.7l1.1-6L3.2 9.4l6.1-.8L12 3z"/></svg>`).join('');
  return `
    <article class="testi-card rv" style="--d:${(i % 3) * 0.08}s">
      <div class="testi-stars">${stars}</div>
      <blockquote>“${t.text}”</blockquote>
      <div class="testi-who">
        <img src="${t.avatar}" alt="${t.name}" loading="lazy">
        <div><b>${t.name}</b><span>${t.role}</span></div>
        <span class="t-stay">${t.stay}</span>
      </div>
    </article>`;
}
const testiGrid = $('#testiGrid');
if (testiGrid) testiGrid.innerHTML = TESTIMONIALS.slice(0, 3).map(testiCard).join('');

/* video testimonials (any page) */
$$('.video-grid[data-videos]').forEach(grid => {
  grid.innerHTML = VIDEO_TESTIMONIALS.map((v, i) => `
    <article class="video-card rv" style="--d:${i * 0.08}s" data-name="${v.name}">
      <img src="${v.img}" alt="${v.name}" loading="lazy">
      <div class="v-shade"></div>
      <span class="v-play">${icon('play')}</span>
      <div class="v-meta">
        <div><b>${v.name}</b><span>${v.place}</span></div>
        <span class="v-dur">${v.dur}</span>
      </div>
    </article>`).join('');
  const veil = $('#videoVeil');
  $$('.video-card', grid).forEach(card => card.addEventListener('click', () => {
    $('#videoName').textContent = card.dataset.name;
    openVeil(veil);
  }));
});

/* resource hub */
const resGrid = $('#resGrid');
if (resGrid) {
  resGrid.innerHTML = RESOURCES.map((r, i) => `
    <article class="res-card rv" style="--d:${i * 0.08}s" data-res="${r.id}">
      <div class="res-ic">${icon(r.icon)}</div>
      <h3>${r.title}</h3>
      <p>${r.blurb}</p>
      <span class="res-link">Read the guide ${icon('arrow')}</span>
    </article>`).join('');
  const veil = $('#resourceVeil');
  $$('.res-card', resGrid).forEach(card => card.addEventListener('click', () => {
    const r = RESOURCES.find(x => x.id === card.dataset.res);
    $('#resTitle').textContent = r.title;
    $('#resBlurb').textContent = r.blurb;
    $('#resList').innerHTML = r.items.map(it => `<li>${icon('check')} ${it}</li>`).join('');
    openVeil(veil);
  }));
}

/* FAQ */
const faqList = $('#faqList');
if (faqList) {
  faqList.innerHTML = FAQS.map((f) => `
    <div class="faq-item rv">
      <button class="faq-q" aria-expanded="false">
        <span class="f-cat">${f.cat}</span> ${f.q} <span class="f-x"></span>
      </button>
      <div class="faq-a"><p>${f.a}</p></div>
    </div>`).join('');
  $$('.faq-item', faqList).forEach(item => {
    const q = $('.faq-q', item), a = $('.faq-a', item);
    q.addEventListener('click', () => {
      const open = item.classList.toggle('open');
      q.setAttribute('aria-expanded', open);
      a.style.maxHeight = open ? a.scrollHeight + 'px' : 0;
      $$('.faq-item.open', faqList).forEach(other => {
        if (other !== item) {
          other.classList.remove('open');
          $('.faq-a', other).style.maxHeight = 0;
        }
      });
    });
  });
}

/* instagram strip */
const instaStrip = $('#instaStrip');
if (instaStrip) {
  const shots = [
    'photo-1512343879784-a960bf40e7f2', 'photo-1544551763-46a013bb70d5', 'photo-1470770841072-f978cf4d019e',
    'photo-1616594039964-ae9021a400a0', 'photo-1512917774080-9991f1c4c750', 'photo-1506929562872-bb421503ef21',
  ];
  instaStrip.innerHTML = shots.map((s, i) => `
    <a href="#" class="rv" style="--d:${i * 0.05}s" aria-label="StayNest on Instagram" onclick="return false">
      <img src="https://images.unsplash.com/${s}?q=80&w=440&auto=format&fit=crop" alt="Guest photo ${i + 1}" loading="lazy">
    </a>`).join('');
}

/* ============================================================
   BOOKING FORM (index + rooms page)
   ============================================================ */
const NIGHTLY = { beach: 9800, city: 10400, mountain: 7600, villa: 32000 };
$$('.booking-form form').forEach(form => {
  const inD = $('[name=checkin]', form), outD = $('[name=checkout]', form);
  const today = new Date().toISOString().slice(0, 10);
  if (inD) {
    inD.min = today;
    inD.addEventListener('change', () => {
      const d = new Date(inD.value); d.setDate(d.getDate() + 1);
      outD.min = d.toISOString().slice(0, 10);
      if (outD.value && outD.value <= inD.value) outD.value = outD.min;
      updateSummary();
    });
  }
  outD?.addEventListener('change', updateSummary);

  let stayType = 'beach';
  $$('.stay-type', form).forEach(b => b.addEventListener('click', (e) => {
    e.preventDefault();
    $$('.stay-type', form).forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    stayType = b.dataset.type;
    updateSummary();
  }));

  const stepperOut = $('.guest-stepper output', form);
  let guests = 2;
  $$('.guest-stepper button', form).forEach(b => b.addEventListener('click', (e) => {
    e.preventDefault();
    guests = Math.min(16, Math.max(1, guests + (+b.dataset.step)));
    stepperOut.textContent = guests + (guests === 1 ? ' guest' : ' guests');
    updateSummary();
  }));

  const summary = $('.bf-summary', form);
  function updateSummary() {
    if (!inD?.value || !outD?.value || outD.value <= inD.value) { summary?.classList.remove('show'); return; }
    const nights = Math.round((new Date(outD.value) - new Date(inD.value)) / 864e5);
    const total = nights * NIGHTLY[stayType];
    summary.innerHTML = `${icon('spark')} <b>${nights} night${nights > 1 ? 's' : ''}</b> · ${CATEGORIES[stayType]?.label || stayType} · ${guests} guest${guests > 1 ? 's' : ''} — from <b>${inr(total)}</b> total. No charge until the host confirms.`;
    summary.classList.add('show');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const btn = $('button[type=submit]', form);
    btn.disabled = true;
    btn.innerHTML = 'Sending request…';
    setTimeout(() => {
      form.style.display = 'none';
      const ok = $('.bf-success', form.parentElement);
      ok.classList.add('show');
      $('b', ok).textContent = ($('[name=fullname]', form)?.value || 'traveller').split(' ')[0];
      ok.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 1400);
  });
  $$('.bf-again').forEach(b => b.addEventListener('click', () => {
    const wrap2 = b.closest('.booking-form');
    if (!wrap2) return;
    $('.bf-success', wrap2).classList.remove('show');
    const f = $('form', wrap2);
    f.style.display = '';
    f.reset();
    const sb = $('button[type=submit]', f);
    sb.disabled = false;
    sb.innerHTML = `Request booking ${icon('arrow')}`;
  }));
});

/* ============================================================
   AI ASSISTANT
   ============================================================ */
const aiFab = $('#aiFab'), aiPanel = $('#aiPanel');
if (aiFab && aiPanel) {
  const body = $('.ai-body', aiPanel);
  const input = $('.ai-foot input', aiPanel);
  let state = {};

  aiFab.addEventListener('click', () => {
    const open = aiPanel.classList.toggle('open');
    if (open && !body.dataset.started) { body.dataset.started = 1; greet(); }
  });
  $('.ai-close', aiPanel).addEventListener('click', () => aiPanel.classList.remove('open'));

  const scrollDown = () => body.scrollTo({ top: body.scrollHeight, behavior: 'smooth' });
  const msg = (html, who = 'bot') => {
    const d = document.createElement('div');
    d.className = `ai-msg ${who}`;
    d.innerHTML = html;
    body.appendChild(d); scrollDown();
    return d;
  };
  const typing = () => {
    const d = document.createElement('div');
    d.className = 'ai-msg bot ai-typing';
    d.innerHTML = '<i></i><i></i><i></i>';
    body.appendChild(d); scrollDown();
    return d;
  };
  const botSay = (html, delay = 750) => new Promise(res => {
    const t = typing();
    setTimeout(() => { t.remove(); msg(html); res(); }, delay);
  });
  const chips = (opts) => {
    const d = document.createElement('div');
    d.className = 'ai-chips';
    opts.forEach(([label, fn]) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.addEventListener('click', () => { d.remove(); msg(label, 'user'); fn(); });
      d.appendChild(b);
    });
    body.appendChild(d); scrollDown();
  };

  async function greet() {
    await botSay('Namaste! I’m <b>Nest</b>, your stay concierge. I can find you a room you can literally walk through in 3D before you book. 🕊️');
    askType();
  }
  async function askType() {
    await botSay('First — what kind of trip is this?');
    chips([
      ['Romantic getaway', () => { state.trip = 'romantic'; askDates(); }],
      ['Friends trip', () => { state.trip = 'friends'; askDates(); }],
      ['Bachelor party', () => { state.trip = 'party'; askDates(); }],
      ['Workation', () => { state.trip = 'work'; askDates(); }],
    ]);
  }
  async function askDates() {
    await botSay('Nice. When are you planning to travel?');
    chips([
      ['This weekend', () => { state.dates = 'this weekend'; askGuests(); }],
      ['Next month', () => { state.dates = 'next month'; askGuests(); }],
      ['Dates are flexible', () => { state.dates = 'flexible'; askGuests(); }],
    ]);
  }
  async function askGuests() {
    await botSay('How many of you are travelling?');
    chips([
      ['Just 2', () => { state.guests = 2; askTerrain(); }],
      ['3 – 4', () => { state.guests = 4; askTerrain(); }],
      ['5 – 8', () => { state.guests = 8; askTerrain(); }],
      ['9 or more', () => { state.guests = 12; askTerrain(); }],
    ]);
  }
  async function askTerrain() {
    await botSay('Last one — what do you want outside your window?');
    chips([
      ['Ocean & sand', () => { state.terrain = 'beach'; recommend(); }],
      ['City skyline', () => { state.terrain = 'city'; recommend(); }],
      ['Forest & mountains', () => { state.terrain = 'mountain'; recommend(); }],
      ['Private pool terrace', () => { state.terrain = 'villa'; recommend(); }],
    ]);
  }
  async function recommend() {
    let cat = state.terrain;
    if (state.trip === 'party' || state.guests >= 8) cat = 'villa';
    let pool = ROOMS.filter(r => r.category === cat && r.guests >= Math.min(state.guests || 2, 8));
    if (!pool.length) pool = ROOMS.filter(r => r.category === cat);
    if (!pool.length) pool = ROOMS;
    pool = [...pool].sort((a, b) => b.rating - a.rating).slice(0, 2);
    await botSay(`Here’s what I’d book for a ${state.trip === 'party' ? 'bachelor party' : state.trip} trip (${state.dates}, ${state.guests} guests):`, 900);
    pool.forEach(r => {
      const a = document.createElement('a');
      a.className = 'ai-rec';
      a.href = `room.html?id=${r.id}`;
      a.innerHTML = `
        <img src="${r.img}" alt="${r.name}" loading="lazy">
        <div><b>${r.name}</b><span>${r.location} · ★ ${r.rating}</span>
        <span class="ai-rec-price">${inr(r.price)} / night</span></div>`;
      body.appendChild(a);
    });
    scrollDown();
    await botSay('Tap a stay to walk through it, or I can start over. Every booking is request-first — nothing is charged until the host confirms.', 900);
    chips([
      ['Start over', () => { state = {}; askType(); }],
      ['Open booking form', () => {
        aiPanel.classList.remove('open');
        (location.pathname.endsWith('rooms.html') ? $('#booking') : $('#booking'))?.scrollIntoView({ behavior: 'smooth' });
      }],
    ]);
  }
  async function freeText(text) {
    msg(text, 'user');
    const t = text.toLowerCase();
    const kw = [['beach', 'beach'], ['goa', 'beach'], ['sea', 'beach'], ['city', 'city'], ['mumbai', 'city'], ['skyline', 'city'],
      ['mountain', 'mountain'], ['cabin', 'mountain'], ['manali', 'mountain'], ['hill', 'mountain'],
      ['villa', 'villa'], ['party', 'villa'], ['bachelor', 'villa'], ['pool', 'villa']];
    const hit = kw.find(([k]) => t.includes(k));
    if (hit) {
      state.terrain = hit[1];
      state.trip = state.trip || (hit[1] === 'villa' ? 'party' : 'friends');
      state.guests = state.guests || (hit[1] === 'villa' ? 8 : 2);
      state.dates = state.dates || 'flexible';
      recommend();
    } else {
      await botSay('I’m best at finding stays! Tell me a vibe — “beach”, “mountains”, “city”, or “party villa” — or use the buttons above. 🙂');
    }
  }
  $('.ai-foot button', aiPanel).addEventListener('click', () => {
    if (input.value.trim()) { freeText(input.value.trim()); input.value = ''; }
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && input.value.trim()) { freeText(input.value.trim()); input.value = ''; }
  });
}

/* ---------- to-top ---------- */
const toTop = $('.to-top');
if (toTop) {
  addEventListener('scroll', () => toTop.classList.toggle('show', scrollY > innerHeight * 1.5), { passive: true });
  toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
}

/* ---------- marquee: duplicate track for seamless loop ---------- */
$$('.marquee-track').forEach(t => { t.innerHTML += t.innerHTML; });

/* ---------- year ---------- */
$$('.year').forEach(y => y.textContent = new Date().getFullYear());

/* ---------- hero loader safety net (if module fails to boot) ---------- */
setTimeout(() => {
  const l = $('#heroLoader');
  if (l && !l.classList.contains('done')) l.classList.add('done');
}, 6000);

watchReveals();
