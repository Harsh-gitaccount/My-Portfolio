# Harsh Kumar, portfolio

The opening screen is a ring of real project screens turning in front of the name. Scrolling opens the
[MantraAQ](https://mantraaq.com) screen out of the ring until it fills the page; the MantraAQ packs,
[AR Group of Institution](https://argroupofinstitution.com), work history and other projects follow.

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
| `src/main.js` | Scroll timeline, page colour, postcards, form, links |
| `src/ring.js` | The ring of screens and the one that opens (three.js) |
| `src/shelf.js` | The 3D packs |
| `public/w/` | Project screens, a wide and a phone (`-m`) version of each |
| `public/c/` | College photos |

To change a project screen, replace both files in `public/w/` and keep their shape (16:10 and 390:700).

## How it behaves

- Phones get phone screens in the ring and their own layouts. Resolution drops if frames run slow.
- Without WebGL, or with reduced motion on, the page still reads from top to bottom.

Built with three.js, Lenis and Vite. Typeface: Mona Sans by GitHub (OFL).
