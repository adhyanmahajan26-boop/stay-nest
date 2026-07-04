/* StayNest — rooms listing: filters, sort, quick preview */
import { ROOMS, CATEGORIES, AMENITY_META, inr, icon } from './data.js';
import { propCard } from './main.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

const grid = $('#roomsGrid');
const empty = $('#roomsEmpty');
const count = $('#fCount');

const state = {
  cat: new URLSearchParams(location.search).get('cat') || 'all',
  guests: 0,
  price: 'all',
  sort: 'rec',
};
if (!CATEGORIES[state.cat]) state.cat = 'all';

/* chips */
$$('#catChips .f-chip').forEach(b => {
  b.classList.toggle('active', b.dataset.cat === state.cat);
  b.addEventListener('click', () => {
    state.cat = b.dataset.cat;
    $$('#catChips .f-chip').forEach(x => x.classList.toggle('active', x === b));
    render();
  });
});
$('#fGuests').addEventListener('change', e => { state.guests = +e.target.value; render(); });
$('#fPrice').addEventListener('change', e => { state.price = e.target.value; render(); });
$('#fSort').addEventListener('change', e => { state.sort = e.target.value; render(); });

const revealIO = new IntersectionObserver((ents) => {
  ents.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); } });
}, { threshold: 0.08 });

function render() {
  let list = ROOMS.filter(r =>
    (state.cat === 'all' || r.category === state.cat) &&
    (state.guests === 0 || r.guests >= state.guests) &&
    (state.price === 'all' ||
      (state.price === 'lo' && r.price < 8000) ||
      (state.price === 'mid' && r.price >= 8000 && r.price <= 15000) ||
      (state.price === 'hi' && r.price > 15000))
  );
  if (state.sort === 'asc') list.sort((a, b) => a.price - b.price);
  if (state.sort === 'desc') list.sort((a, b) => b.price - a.price);
  if (state.sort === 'rate') list.sort((a, b) => b.rating - a.rating);

  grid.innerHTML = list.map((r, i) => propCard(r, i)).join('');
  empty.classList.toggle('show', !list.length);
  count.innerHTML = `Showing <b>${list.length}</b> of ${ROOMS.length} verified stays${state.cat !== 'all' ? ` in <b>${CATEGORIES[state.cat].label}</b>` : ''} — click a photo for a quick preview.`;
  $$('.rv', grid).forEach(el => revealIO.observe(el));

  /* quick preview on photo click */
  $$('.prop-card', grid).forEach(card => {
    $('.prop-media', card).style.cursor = 'zoom-in';
    $('.prop-media', card).addEventListener('click', () => openPreview(card.dataset.id));
  });
}

/* ---------- quick preview modal ---------- */
const veil = $('#previewVeil');
function openPreview(id) {
  const r = ROOMS.find(x => x.id === id);
  if (!r) return;
  $('#pmName').textContent = r.name;
  $('#pmDesc').textContent = r.desc;
  $('#pmPrice').innerHTML = `${inr(r.price)} <small style="color:var(--tx-dim-dark)">/ night · all-in</small>`;
  $('#pmLink').href = `room.html?id=${r.id}`;
  $('#pmMeta').innerHTML = `
    <span>${icon('pin')} ${r.location}</span>
    <span>${icon('star')} ${r.rating} (${r.reviews})</span>
    <span>${icon('guests')} ${r.guests} guests</span>
    <span>${icon('bed')} ${r.beds} bed${r.beds > 1 ? 's' : ''}</span>
    <span>${icon('size')} ${r.size}</span>`;
  const main = $('#pmMain');
  main.src = r.gallery[0];
  main.alt = r.name;
  $('#pmThumbs').innerHTML = r.gallery.map((g, i) =>
    `<img src="${g}" alt="" class="${i === 0 ? 'active' : ''}" data-src="${g}">`).join('');
  $$('#pmThumbs img').forEach(t => t.addEventListener('click', () => {
    main.src = t.dataset.src;
    $$('#pmThumbs img').forEach(x => x.classList.toggle('active', x === t));
  }));
  veil.classList.add('open');
  document.body.style.overflow = 'hidden';
}

render();
