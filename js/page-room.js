/* StayNest — room detail page */
import { ROOMS, CATEGORIES, TESTIMONIALS, AMENITY_META, inr, icon } from './data.js';
import { propCard, testiCard } from './main.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

const id = new URLSearchParams(location.search).get('id');
const room = ROOMS.find(r => r.id === id) || ROOMS[0];

document.title = `${room.name} — StayNest`;

$('#rdGallery').innerHTML = room.gallery.slice(0, 3).map((g, i) =>
  `<a href="${g}" target="_blank" rel="noopener"><img src="${g}" alt="${room.name} photo ${i + 1}" ${i ? 'loading="lazy"' : ''}></a>`).join('');
$('#rdCat').textContent = CATEGORIES[room.category].label;
$('#rdName').textContent = room.name;
$('#rdSub').innerHTML = `
  <span>${icon('pin')} ${room.location}</span>
  <span>${icon('star')} ${room.rating} · ${room.reviews} reviews</span>
  <span>${icon('guests')} Up to ${room.guests} guests</span>
  <span>${icon('bed')} ${room.beds} bed${room.beds > 1 ? 's' : ''}</span>
  <span>${icon('bath')} ${room.baths} bath${room.baths > 1 ? 's' : ''}</span>
  <span>${icon('size')} ${room.size}</span>`;
$('#rdDesc').textContent = room.desc;
$('#rdTags').innerHTML = room.tags.map(t => `<span>${t}</span>`).join('');
$('#rdAmens').innerHTML = room.amenities.map(a =>
  `<div class="rd-amen">${icon(AMENITY_META[a].icon)} ${AMENITY_META[a].label}</div>`).join('');

/* reviews: pick testimonials mentioning this stay, else top two */
const revs = TESTIMONIALS.filter(t => t.stay === room.name);
const shown = revs.length ? revs : TESTIMONIALS.slice(0, 2);
$('#rdReviews').innerHTML = shown.slice(0, 2).map(testiCard).join('');
$$('#rdReviews .rv').forEach(el => el.classList.add('in'));

/* similar stays */
const similar = ROOMS.filter(r => r.id !== room.id && r.category === room.category).slice(0, 3);
const fill = ROOMS.filter(r => r.id !== room.id && !similar.includes(r)).slice(0, 3 - similar.length);
$('#rdSimilar').innerHTML = [...similar, ...fill].map((r, i) => propCard(r, i)).join('');
$$('#rdSimilar .rv').forEach(el => el.classList.add('in'));

/* booking card */
$('#rdPrice').innerHTML = `${inr(room.price)} <small>/ night · taxes in</small>`;
$('#rdRate').innerHTML = `${icon('star')} ${room.rating} · ${room.reviews} verified reviews`;

const form = $('.rd-book form');
const inD = $('#rdin'), outD = $('#rdout');
const today = new Date().toISOString().slice(0, 10);
inD.min = today;
let guests = 2;
const stepperOut = $('.rd-book .guest-stepper output');
$$('.rd-book .guest-stepper button').forEach(b => b.addEventListener('click', (e) => {
  e.preventDefault();
  guests = Math.min(room.guests, Math.max(1, guests + (+b.dataset.step)));
  stepperOut.textContent = guests + (guests === 1 ? ' guest' : ' guests');
}));

const calc = $('#rdCalc');
function updateCalc() {
  if (!inD.value || !outD.value || outD.value <= inD.value) { calc.classList.remove('show'); return; }
  const nights = Math.round((new Date(outD.value) - new Date(inD.value)) / 864e5);
  const base = nights * room.price;
  const clean = Math.round(room.price * 0.08);
  const disc = nights >= 7 ? -Math.round(base * 0.1) : 0;
  const total = base + clean + disc;
  calc.innerHTML = `
    <div class="row"><span>${inr(room.price)} × ${nights} night${nights > 1 ? 's' : ''}</span><span>${inr(base)}</span></div>
    <div class="row"><span>Cleaning & turnover</span><span>${inr(clean)}</span></div>
    ${disc ? `<div class="row" style="color:var(--pine)"><span>Weekly stay discount (10%)</span><span>−${inr(-disc)}</span></div>` : ''}
    <div class="row total"><span>Total</span><span>${inr(total)}</span></div>`;
  calc.classList.add('show');
}
inD.addEventListener('change', () => {
  const d = new Date(inD.value); d.setDate(d.getDate() + 1);
  outD.min = d.toISOString().slice(0, 10);
  if (outD.value && outD.value <= inD.value) outD.value = outD.min;
  updateCalc();
});
outD.addEventListener('change', updateCalc);

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const btn = $('button[type=submit]', form);
  btn.disabled = true;
  btn.textContent = 'Sending request…';
  setTimeout(() => {
    form.style.display = 'none';
    $('.rd-book .bf-success').classList.add('show');
  }, 1200);
});
$('.rd-book .bf-again')?.addEventListener('click', () => {
  $('.rd-book .bf-success').classList.remove('show');
  form.style.display = '';
  const btn = $('button[type=submit]', form);
  btn.disabled = false;
  btn.innerHTML = `Request this room ${icon('arrow')}`;
});
