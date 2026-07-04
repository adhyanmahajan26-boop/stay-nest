# StayNest — Step inside before you book

A premium room-booking website with a **photographic 3D scroll walkthrough** hero: four real places captured in 360° photography (city suite → beach → mountain cabin → party villa), rendered in Three.js. As you scroll, the camera pans, dollies and slips through a doorway-fade into the next stay.

![status](https://img.shields.io/badge/stack-HTML%2FCSS%2FJS%20%2B%20Three.js-c8a15f)

## Features

- 🎥 **Scroll-driven 360° walkthrough hero** — real equirectangular photography on inverted spheres, progressive 2K→4K texture streaming, portrait-aware FOV, WebGL fallback slideshow
- 🧭 **360° room experience** — drag-to-look-around photographed suite with clickable hotspots (beds, bathroom, fireplace, view, amenities)
- 🏠 **12 curated stays** across 4 categories (beach / city / mountain / party villa) with filters, sorting and quick-preview modals
- 📅 **Request-first booking** — no-reload form with live nightly-total summary, guest steppers and stay-type selection
- 🤖 **"Nest" AI assistant** — guided trip-type → dates → guests → terrain flow with real room recommendations
- ⭐ Testimonials, video placeholders, featured stays, resource-hub guides, FAQ accordion — fully responsive

## Run it

No build step. Any static server works:

```bash
cd staynest
python3 -m http.server 8080
# open http://localhost:8080
```

> ES modules + CDN import maps require http:// — opening `index.html` via `file://` won't work.

## Structure

```
index.html          # 14-section homepage
rooms.html          # listings + filters + booking
room.html?id=…      # room detail + price calculator
testimonials.html   # reviews, videos, success stories
css/style.css       # design system (charcoal / cream / gold)
js/hero3d.js        # 360° pano walkthrough engine (Three.js)
js/viewer360.js     # drag-look room viewer with hotspots
js/data.js          # rooms, testimonials, FAQs, icons
js/main.js          # nav, reveals, booking, AI assistant
```

## Credits

- 360° panoramas: [Poly Haven](https://polyhaven.com) (CC0)
- Photos: [Unsplash](https://unsplash.com)
- Fonts: Fraunces & Outfit (Google Fonts)
