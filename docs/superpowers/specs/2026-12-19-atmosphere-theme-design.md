# Atmosphere Theme Design

## Intent

Adopt the bright, airy data-instrument feeling of mmaihot.com while keeping Multilingual Foresight System's global multilingual identity. Light becomes the default; the existing deep-sea sonar theme remains available as a dark mode.

## Approach

- Add a light atmosphere token layer after the existing observatory stylesheet.
- Replace the static hero signal bars with an interactive multilingual orbit instrument driven by the same six real direction counts.
- Add a fixed canvas atmosphere with slowly drifting nodes and proximity lines, disabled for reduced motion.
- Add a visible live-sync strip, a top-five daily signal list, and a light/dark theme toggle.
- Keep archive SSE, search, filters, personal library state, and technical maps unchanged.

## Motion

- Background nodes drift and connect slowly.
- Orbit planes rotate in opposite directions with breathing core and category nodes.
- Pointer movement adds a small parallax tilt to the orbit instrument.
- Reveal animations enter once; nothing flashes or loops aggressively.
- `prefers-reduced-motion` renders a static atmosphere and disables orbit motion.

## Palette

- Atmosphere: `#F2F8FF`
- Glass surface: `rgba(255,255,255,.74)`
- Ink: `#12243D`
- Cobalt: `#2878E8`
- Aqua: `#13B8B0`
- Violet: `#7258D8`

## Verification

- Existing tests remain green.
- Light and dark desktop screenshots at 1440px.
- Mobile light screenshot at 390px with no horizontal overflow.
- Theme choice persists in local storage.
- Orbit direction buttons still filter the library.
