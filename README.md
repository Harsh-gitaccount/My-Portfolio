# Harsh Kumar, portfolio

The name HARSH KUMAR stands as large 3D letters. Each of its two A's is a doorway: the first opens onto
[MantraAQ](https://mantraaq.com), the second onto [AR Group of Institution](https://argroupofinstitution.com).
Scrolling walks the camera through both.

## Run it

```bash
npm install
npm run dev      # local server
npm run build    # output in dist/
```

Vercel reads `vercel.json`, so pushing to the production branch is enough to deploy.

## Where things are

| File | What it holds |
| --- | --- |
| `index.html` | All the words: projects, education, tools, contact |
| `src/style.css` | Type, colour and layout |
| `src/main.js` | Scroll timeline, camera positions, light, form, page transitions |
| `src/worlds.js` | The three scenes: the name, the pond, the sky |
| `src/portal.js` | Renders one scene inside a doorway of another |
| `src/name.js`, `src/glyphs.js` | The letters and the redrawn A |
| `public/` | Site captures, pack art and college photos |

To change a project capture, replace the matching file in `public/` and keep its dimensions.

## How it behaves

- Phones get a condensed, taller cut of the name, fewer objects and a lower pixel ratio. Resolution drops further if frames run slow.
- Visitors who prefer reduced motion see each scene at rest. Without WebGL the page reads as a normal document.
- Drawing stops while the text sections are on screen.

Built with three.js, Lenis and Vite. Typeface: Anek Latin by Ek Type (OFL).
