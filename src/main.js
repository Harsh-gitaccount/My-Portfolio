import Lenis from 'lenis'
import { createRing } from './ring.js'
import { createShelf } from './shelf.js'

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)]
const base = import.meta.env.BASE_URL
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const touch = matchMedia('(pointer: coarse)').matches
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const smooth = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const phone = () => matchMedia('(max-aspect-ratio: 85/100)').matches
const root = document.documentElement

/* -------------------------------------------------------- scroll and links */

const lenis = calm || touch ? null : new Lenis({ lerp: 0.12 })
const curtain = $('#curtain')
let jumping = false
async function jump(id) {
  const el = $(id)
  if (!el || jumping) return
  jumping = true
  const o = { duration: calm ? 1 : 260, easing: 'ease', fill: 'forwards' }
  await curtain.animate([{ opacity: 0 }, { opacity: 1 }], o).finished
  // MantraAQ begins where its screen has just opened, at the end of the hero
  const y = id === '#mantraaq' && ring ? box.hero.top + box.hero.h - vh - 1 : el.getBoundingClientRect().top + scrollY
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo({ top: y, behavior: 'instant' })
  await new Promise((r) => setTimeout(r, 90))
  const a = curtain.animate([{ opacity: 1 }, { opacity: 0 }], o)
  await a.finished
  curtain.getAnimations().forEach((x) => x.cancel())
  history.replaceState(null, '', id)
  el.tabIndex = -1; el.focus({ preventScroll: true })
  jumping = false
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]')
  if (a) { e.preventDefault(); jump(a.getAttribute('href')) }
})
const navs = $$('nav a')
const seen = new IntersectionObserver((es) => es.forEach((e) => navs.find((a) => a.hash === '#' + e.target.id).toggleAttribute('data-on', e.isIntersecting)), { rootMargin: '-45% 0px -45%' })
for (const a of navs) seen.observe($(a.hash))

/* -------------------------------------------------------------------- form */

const form = $('#form'), status = $('#status')
form.addEventListener('submit', async (e) => {
  e.preventDefault()
  const b = form.querySelector('button')
  b.disabled = true; status.textContent = 'Sending'
  try {
    const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
    if (!r.ok) throw 0
    form.reset(); status.textContent = 'Message sent. I’ll reply by email.'
  } catch {
    status.innerHTML = 'That didn’t send. Email me at <a href="mailto:harshbca065@gmail.com">harshbca065@gmail.com</a> instead.'
  }
  b.disabled = false
})

/* ------------------------------------------------------------------ layout */

const hero = $('.hero'), stage = $('.hero .stage'), h1 = $('h1'), intro = $('.intro'), landing = $('.landing')
const shelf = $('.shelf'), strip = $('.strip'), track = $('.arc ul'), items = $$('.arc li'), tilt = $('.tilt')
const zones = $$('[data-bg]').map((el) => ({ el, c: el.dataset.bg.match(/\w\w/g).map((h) => parseInt(h, 16)) }))
let box = {}, vh = 1, vw = 1, step = 1, itemW = 1, ring = null, packs = null, dpr = Math.min(devicePixelRatio, 2)

function fitName() {
  h1.style.fontSize = '100px'
  h1.style.bottom = stage.clientHeight - intro.offsetTop + (phone() ? 20 : 26) + 'px'
  const avail = intro.clientWidth
  const r = document.createRange()
  let w = 0
  if (phone()) for (const s of h1.children) { r.selectNodeContents(s); w = Math.max(w, r.getBoundingClientRect().width) }
  else { r.selectNodeContents(h1); w = r.getBoundingClientRect().width }
  h1.style.fontSize = Math.min((100 * avail) / w, phone() ? stage.clientHeight * 0.17 : stage.clientHeight * 0.36) + 'px'
}
function measure() {
  vh = stage.clientHeight; vw = root.clientWidth
  const at = (el) => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height } }
  box = { hero: at(hero), shelf: at(shelf), strip: at(strip), tilt: { top: at($('#ar-group')).top + tilt.offsetTop, h: tilt.offsetHeight } }
  for (const z of zones) z.top = at(z.el).top
  itemW = items[0].offsetWidth; step = items[1].offsetLeft - items[0].offsetLeft
}
let lastW = 0, lastH = 0
function layout() {
  lastW = innerWidth; lastH = stage.clientHeight
  fitName()
  ring?.resize(dpr); packs?.resize(dpr)
  measure()
}
addEventListener('resize', () => { if (innerWidth !== lastW || stage.clientHeight !== lastH) layout() })
document.fonts.ready.then(layout)
new ResizeObserver(measure).observe($('main'))

/* ------------------------------------------------------------------- start */

const screens = [
  { file: 'mantraaq', to: '#mantraaq' }, { file: 'mathviz', to: '#work' }, { file: 'ar', to: '#ar-group' },
  { file: 'talentscout', to: '#work' }, { file: 'fizzix', to: '#work' }, { file: 'colleges', to: '#ar-group' },
]
try {
  ring = createRing({
    canvas: $('.ring'), stage, landing, phone, base, touch, onPick: (s) => jump(s.to),
    screens: phone() ? screens : [...screens.slice(0, 2), { file: 'shop', to: '#mantraaq' }, ...screens.slice(2, 5), { file: 'story', to: '#mantraaq' }, screens[5]],
  })
  packs = createShelf({ canvas: $('.packs'), slot: $('.slot'), base })
} catch (e) {
  console.warn('3D is unavailable, showing the plain page.', e)
  ring = packs = null
  root.classList.add('flat')
}
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
layout()

let px = 0, tx = 0
addEventListener('pointermove', (e) => { tx = (e.clientX / innerWidth) * 2 - 1 }, { passive: true })

let last = performance.now(), slow = 0, n = 0, landed = null, tint = '', shown = false
function frame(now) {
  requestAnimationFrame(frame)
  lenis?.raf(now)
  const raw = now - last, dt = Math.min(0.05, raw / 1000)
  last = now
  const y = scrollY, t = now / 1000
  px += (tx - px) * Math.min(1, dt * 5)
  const through = (b) => clamp((y - b.top) / (b.h - vh))

  // page colour drifts from one section to the next
  let a = zones[0], b = zones[0], k = 0
  for (const z of zones) if (y > z.top - vh * 0.85) { b = z }
  a = zones[Math.max(0, zones.indexOf(b) - 1)]
  k = b === zones[0] ? 1 : smooth(y, b.top - vh * 0.85, b.top - vh * 0.25)
  let rgb = b.c.map((v, i) => Math.round(a.c[i] + (v - a.c[i]) * k))

  const u = through(box.hero)
  if (y < box.hero.top + box.hero.h && ring) {
    const { o, e } = ring.frame(dt, u, calm)
    if (!shown && o > 0) { shown = true; root.classList.add('in') }
    const gone = smooth(u, 0.06, 0.4)
    h1.style.transform = `translate3d(0,${(gone * vh * 0.28).toFixed(1)}px,0)`
    h1.style.opacity = 1 - smooth(u, 0.18, 0.42)
    intro.style.opacity = 1 - smooth(u, 0.02, 0.16)
    const done = e >= 1
    if (done !== landed) { landed = done; stage.classList.toggle('landed', done) }
    rgb = zones[0].c.map((v, i) => Math.round(v + (zones[1].c[i] - v) * smooth(u, 0.4, 0.85)))
  }
  const c = `rgb(${rgb})`
  if (c !== tint) { tint = c; root.style.setProperty('--bg', c) }
  root.toggleAttribute('data-past', u > 0.2)

  if (packs && y > box.shelf.top - vh && y < box.shelf.top + box.shelf.h) packs.frame(t, through(box.shelf), touch ? Math.sin(t * 0.5) * 0.5 : px, calm)

  // the AR Group screen stands up as it arrives
  if (y > box.tilt.top - vh * 1.2 && y < box.tilt.top + box.tilt.h && !calm) {
    const q = 1 - smooth(y, box.tilt.top - vh, box.tilt.top - vh * 0.22)
    tilt.firstElementChild.style.transform = `perspective(1400px) translate3d(0,${q * 60}px,0) rotateX(${q * 34}deg) scale(${1 - q * 0.1})`
  }

  // twenty postcards bent around the reader
  if (y > box.strip.top - vh && y < box.strip.top + box.strip.h) {
    const s = through(box.strip), x0 = vw / 2 - itemW / 2 - s * step * (items.length - 1)
    for (let i = 0; i < items.length; i++) {
      const x = x0 + i * step, d = (x + itemW / 2 - vw / 2) / vw
      const off = Math.abs(d) > 0.95
      items[i].style.visibility = off ? 'hidden' : 'visible'
      if (!off) items[i].style.transform = `translate3d(${(x - i * step).toFixed(1)}px,0,${(d * d * 420).toFixed(1)}px) rotateY(${(-d * 62).toFixed(2)}deg)`
    }
  }

  // give up resolution before giving up frames
  if (raw < 200 && document.visibilityState === 'visible') {
    if (raw > 24) slow++
    if (++n === 90) { if (slow > 45 && dpr > 1) { dpr = Math.max(1, dpr - 0.34); layout() } n = slow = 0 }
  }
}
if (location.hash && $(location.hash)) requestAnimationFrame(() => jump(location.hash))
requestAnimationFrame(frame)
