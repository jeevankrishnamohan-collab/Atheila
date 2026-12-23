# Athelia AI landing page

React + TypeScript, with a 3D scene (three.js) that is driven by scrolling.

## Run it

```
npm install
npm run dev
```

Then open the address it prints. `npm run build` makes the finished site in `dist/`, which any web host can serve.

## Use it in another React app

1. Copy the folder `src/athelia` into the app.
2. Run `npm install three` (and `npm install -D @types/three` for TypeScript).
3. Load the two fonts: copy the three Google Fonts `<link>` lines from `index.html`.
4. Render it:

```tsx
import { AtheliaLanding } from './athelia';

<AtheliaLanding contactEmail="hello@yourdomain.com" />
```

It works as it is in Vite and in the Next.js app router. Leave out `contactEmail` and the contact links stay hidden.

## Where to change things

| What | File |
| --- | --- |
| All words | top of `src/athelia/AtheliaLanding.tsx` |
| Colours, type and spacing | `src/athelia/athelia.css` |
| The 3D flight: timing, glass, panels | `src/athelia/scene.ts` |
| How long the scroll is | `.ath-flight` height in `athelia.css` |
| The mountains | `src/athelia/Mountains.tsx` |

People who turn on "reduce motion", and browsers without 3D, get a still version of the same page.
