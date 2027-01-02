import * as THREE from 'three'
import Lenis from 'lenis'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { nameWorld, pondWorld, skyWorld, NIGHT } from './worlds.js'
import { Portal } from './portal.js'
import { rail } from './path.js'

const $ = (s) => document.querySelector(s)
const $$ = (s) => [...document.querySelectorAll(s)]
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const touch = matchMedia('(pointer: coarse)').matches
const clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep

/* ---------------------------------------------------------------- document */

const lenis = calm || touch ? null : new Lenis({ lerp: 0.11, wheelMultiplier: 0.95 })
const marks = { top: $('#top'), pond: $('#mantraaq'), b1: $$('.bridge')[0], sky: $('#ar-group'), b2: $$('.bridge')[1], work: $('#about'), end: $('#end') }
let Y = {}, vh = innerHeight, vw = innerWidth
function measure() {
  vh = innerHeight; vw = innerWidth
  for (const k in marks) Y[k] = marks[k].getBoundingClientRect().top + scrollY
  Y.max = document.documentElement.scrollHeight - vh
}

// In-page links drop a curtain, move, and lift it, so nobody is dragged through three worlds.
const curtain = $('#curtain')
let jumping = false
async function jump(id) {
  const el = $(id)
  if (!el || jumping) return
  jumping = true
  const world = { '#mantraaq': 0.27, '#ar-group': 0.25 }[id]
  const y = el.getBoundingClientRect().top + scrollY + (world ? world * (el.offsetHeight) : 0)
  const o = { duration: calm ? 1 : 420, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }
  await curtain.animate([{ clipPath: 'inset(100% 0 0)' }, { clipPath: 'inset(0)' }], o).finished
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true })
  else scrollTo({ top: y, behavior: 'instant' })
  T = null
  await new Promise((r) => setTimeout(r, 140))
  await curtain.animate([{ clipPath: 'inset(0)' }, { clipPath: 'inset(0 0 100%)' }], o).finished
  curtain.getAnimations().forEach((a) => a.cancel())
  history.replaceState(null, '', id)
  if (!el.hasAttribute('tabindex')) el.tabIndex = -1
  el.focus({ preventScroll: true })
  el.style.outline = 'none'
  jumping = false
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]')
  if (!a) return
  e.preventDefault()
  jump(a.getAttribute('href'))
})

// The row nearest the middle of the screen is set in the widest cut of the typeface.
const rows = $$('.list li').map((li) => ({ li, t: li.querySelector('.t'), w: 75 }))
let hovered = null
if (!touch) rows.forEach((r) => {
  r.li.addEventListener('pointerenter', () => { hovered = r })
  r.li.addEventListener('pointerleave', () => { if (hovered === r) hovered = null })
})
function widenRows() {
  for (const r of rows) {
    const b = r.li.getBoundingClientRect()
    if (b.bottom < -80 || b.top > vh + 80) continue
    const d = Math.abs((b.top + b.bottom) / 2 - vh * 0.48) / b.height
    const goal = hovered ? (hovered === r ? 120 : 75) : 75 + 45 * clamp(1 - d * 0.75, 0, 1)
    r.w += (goal - r.w) * (calm ? 1 : 0.16)
    const s = r.w.toFixed(1)
    if (s !== r.s) { r.s = s; r.t.style.setProperty('--w', s + '%') }
  }
}

const form = $('#form'), status = $('#status')
form.addEventListener('submit', async (e) => {
  e.preventDefault()
  const b = form.querySelector('button')
  b.disabled = true
  status.textContent = 'Sending'
  try {
    const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
    if (!r.ok) throw 0
    form.reset()
    status.textContent = 'Message sent. I’ll reply by email.'
  } catch {
    status.innerHTML = 'That didn’t send. Email me at <a href="mailto:harshbca065@gmail.com">harshbca065@gmail.com</a> instead.'
  }
  b.disabled = false
})

const navLinks = $$('nav a')
const seen = new IntersectionObserver((es) => es.forEach((e) => {
  const l = navLinks.find((a) => a.hash === '#' + e.target.id)
  if (e.isIntersecting) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current')
}), { rootMargin: '-45% 0px -45%' })
for (const id of ['#about', '#work', '#contact']) seen.observe($(id))

/* ------------------------------------------------------------------- stage */

let T = null
const beats = $$('.beat').map((el) => ({ el, world: el.parentElement.id, a: +el.dataset.in, b: +el.dataset.out }))
const intro = $('.intro')

function start() {
  const canvas = $('#stage')
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  const lite = touch || (navigator.hardwareConcurrency || 8) <= 4
  let dpr = Math.min(devicePixelRatio, lite ? 1.75 : 2)
  const loader = new THREE.TextureLoader()
  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 400)
  const pm = new THREE.PMREMGenerator(renderer)
  const env = pm.fromScene(new RoomEnvironment(), 0.03).texture
  const nameMat = () => new THREE.MeshPhysicalMaterial({ color: '#c9c3ba', roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25, envMap: env, envMapIntensity: 0.34 })

  let W, portrait = null, rails

  function build() {
    const o = { loader, renderer, portrait, lite, nameMat, env }
    const name = nameWorld(o), pond = pondWorld(o), sky = skyWorld(o)
    const H = name.harsh.capH
    const dH = name.harsh.door, dK = name.kumar.door
    const eye = dH.h * 0.46
    const P1 = new THREE.Vector3(dH.x, name.step + eye, -3.38)   // HARSH doorway, back plane
    const P3 = new THREE.Vector3(dK.x, eye, 0.02)                 // KUMAR doorway
    const exitPond = new THREE.Vector3(0, eye, -71.98)
    const exitSky = new THREE.Vector3(0, eye - metricsEye(H), -85.98)
    // where each exit leads back out into the yellow
    const out1 = new THREE.Vector3(dK.x - (portrait ? 3 : 15), 3.2, portrait ? 34 : 25)
    const out2 = new THREE.Vector3(portrait ? 0 : 3, H * 2 + 7, 42)
    const link = (from, door, to, at, dest, fallback) => {
      const p = new Portal({ geometry: door.geometry, to, offset: dest.clone().sub(at), fallback })
      door.letter.add(p.mesh)
      p.plane = at.z; p.at = at
      from.portals.push(p)
      return p
    }
    const a = link(name, dH, pond, P1, new THREE.Vector3(0, eye, 0), '#0c2c24')
    const c = link(name, dK, sky, P3, new THREE.Vector3(0, 0, 0), '#8fbce2')
    const b = link(pond, pond.door.door, name, exitPond, out1, NIGHT)
    const d = link(sky, sky.door.door, name, exitSky, out2, NIGHT)
    return { name, pond, sky, a, b, c, d, P1, P3, out1, out2, exitPond, exitSky, eye, H }
  }
  const metricsEye = (H) => H * 0.27

  // pose = [x, y, z, lookX, lookY, lookZ, fov, shiftX, shiftY]
  // Every resting view is fitted to the space the words leave free, measured from the page itself.
  const H0 = () => canvas.clientHeight
  function free(el) {
    const h = $('.probe').offsetHeight, head = 62, box = el.offsetHeight
    if (portrait) return { x: 0, y: head, w: vw, h: Math.max(150, h - box - parseFloat(getComputedStyle(el.parentElement).paddingBottom) - head - 14) }
    return null
  }
  function frameIn(w, h, fov, r) {
    const V = H0(), tan = Math.tan((fov * Math.PI) / 360)
    const d = Math.max((w * vw) / (2 * tan * (vw / V) * r.w), (h * V) / (2 * tan * r.h))
    return { d, sx: (r.x + r.w / 2) / vw - 0.5, sy: 0.5 - (r.y + r.h / 2) / V }
  }

  function lay() {
    const { name, pond, sky, P1, P3, out1, out2, exitPond, exitSky, eye, H } = W
    const V = H0()
    const top = name.step + H
    const q = (p, l, f, sx = 0, sy = 0) => [...p, ...l, f, sx, sy]
    const fwd = (p, f, sx = 0, sy = 0) => q(p, [p[0], p[1], p[2] - 12], f, sx, sy)
    const copies = $$('.copy')
    const hr = portrait ? free(intro) : { x: vw * 0.05, y: 70, w: vw * 0.9, h: V * 0.69 }
    const fov = portrait ? 40 : 32
    const n = frameIn(name.width + (portrait ? 1.1 : 1.5), top + (portrait ? 1.4 : 1), fov, hr)
    n.d += 2.2
    const look = [0, top * 0.48, 0]
    const hero = q([-n.d * (portrait ? 0.16 : 0.2), top * 0.66, n.d * 0.98], look, fov, n.sx, n.sy)
    const heroB = q([n.d * 0.14, top * 0.8, n.d * 0.93], look, fov, n.sx, n.sy)

    const side = { x: vw * 0.4, y: 74, w: vw * 0.57, h: V - 130 }
    const pf = portrait ? 44 : 40
    const fit = (i, w, h) => frameIn(w, h, pf, portrait ? free(copies[i]) : side)
    const A = fit(0, pond.slab.w + 0.7, pond.slab.h + (portrait ? 0.7 : 1.2)), B = fit(1, portrait ? 6.9 : 8.6, portrait ? 4 : 4.8)
    const C = fit(2, sky.slab.w + (portrait ? 0.8 : 1.6), sky.slab.h + 1.6), D = fit(3, sky.slab.w + (portrait ? 0.8 : 1.6), sky.slab.h + 1.6)
    const cy = pond.slab.h / 2 + 0.35

    const last = frameIn(name.width + 1.6, top + 1.4, fov, portrait ? { x: 0, y: 62, w: vw, h: V * 0.72 } : { x: vw * 0.06, y: 70, w: vw * 0.88, h: V * 0.8 })
    last.d += 2.2

    rails = {
      hero: rail([
        [0, hero], [0.4, heroB],
        [0.82, fwd([P1.x, P1.y, portrait ? 9 : 8], 42)],
        [1, fwd([P1.x, P1.y, P1.z], 50)],
      ]),
      pond: rail([
        [0, fwd([0, eye, 0], 50)],
        [0.16, fwd([0, cy, -30 + A.d + 2], pf, A.sx, A.sy)],
        [0.5, fwd([0, cy, -30 + A.d], pf, A.sx, A.sy)],
        [0.66, fwd([0, 1.95, -47 + B.d + 1.6], pf, B.sx, B.sy)],
        [0.84, fwd([0, 1.9, -47 + B.d + 0.4], pf, B.sx, B.sy)],
        [0.95, fwd([0, eye, -60], 46)],
        [1, fwd([0, eye, exitPond.z], 50)],
      ]),
      back: rail([
        [0, fwd([out1.x, out1.y, out1.z], 50)],
        [0.34, portrait ? q([-9, 4.2, 27], [0, 5.6, 0], 46) : q([-20, 3.2, 15], [-3, 4.6, 0], 44)],
        [0.72, q([P3.x - 1.2, P3.y + 0.6, 12], [P3.x, P3.y + 0.2, 0], 44)],
        [1, fwd([P3.x, P3.y, P3.z], 50)],
      ]),
      sky: rail([
        [0, fwd([0, 0, 0], 50)],
        [0.15, fwd([0, 0, -34 + C.d + 2], pf, C.sx, C.sy)],
        [0.42, fwd([0, 0, -34 + C.d], pf, C.sx, C.sy)],
        [0.58, fwd([0, 0, -60 + D.d + 1], pf, D.sx, D.sy)],
        [0.77, fwd([0, 0, -60 + D.d], pf, D.sx, D.sy)],
        [0.92, fwd([0, 0, -72], 46)],
        [1, fwd([0, 0, exitSky.z], 50)],
      ]),
      out: rail([
        [0, fwd([out2.x, out2.y, out2.z], 50)],
        [1, q([last.d * 0.2, top * 0.95, last.d * 1.05], look, fov, last.sx, last.sy)],
      ]),
      end: rail([
        [0, q([-last.d * 0.34, top * 1.1, last.d * 1.1], look, fov, last.sx, last.sy)],
        [1, q([last.d * 0.1, top * 0.55, last.d * 0.98], look, fov, last.sx, last.sy)],
      ]),
    }
  }

  // Scroll position -> which stretch of the rail we are on.
  function locate(y) {
    const seg = (k, a, b) => [k, clamp((y - a) / (b - a), 0, 1)]
    if (y < Y.pond) return seg('hero', Y.top, Y.pond)
    if (y < Y.b1) return seg('pond', Y.pond, Y.b1)
    if (y < Y.sky) return seg('back', Y.b1, Y.sky)
    if (y < Y.b2) return seg('sky', Y.sky, Y.b2)
    if (y < Y.work) return seg('out', Y.b2, Y.work)
    return seg('end', Y.end - vh, Y.max)
  }
  const worldOf = { hero: 'name', back: 'name', out: 'name', end: 'name', pond: 'pond', sky: 'sky' }

  let pw = 0, ph = 0
  function resize() {
    const p = innerWidth / innerHeight < 0.85
    if (p !== portrait) { portrait = p; W = build() }
    // on phones the address bar changes innerHeight while scrolling; only width or big jumps count
    renderer.setPixelRatio(dpr)
    measure()
    const V = H0()
    renderer.setSize(vw, V, false)
    camera.aspect = vw / V
    pw = Math.floor(vw * dpr); ph = Math.floor(V * dpr)
    lay()
    still = 0
  }

  const ptr = { x: 0, y: 0, sx: 0, sy: 0, on: false }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3(), surface = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  let lastRip = 0
  addEventListener('pointermove', (e) => {
    ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / H0()) * 2 - 1; ptr.on = true; still = 0
  }, { passive: true })

  const pick = (e) => {
    ndc.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / H0()) * 2)
    ray.setFromCamera(ndc, camera)
  }
  addEventListener('click', (e) => {
    if (e.target.closest('a,button,input,textarea,label') || cur !== 'name' || !lettersInView) return
    pick(e)
    const h = ray.intersectObjects([...W.name.letters, W.a.mesh, W.c.mesh], false)[0]
    if (!h) return
    if (h.object === W.a.mesh) return jump('#mantraaq')
    if (h.object === W.c.mesh) return jump('#ar-group')
    h.object.userData.spring.v = -4.2   // give the letter a shove
    still = 0
  })

  const sunAt = { a: -0.55, h: 24 }

  let cur = 'name', lettersInView = true, still = 0, t = 0, last = performance.now(), slow = 0, frames = 0
  const pose = { q: new THREE.Quaternion(), look: new THREE.Vector3(), m: new THREE.Matrix4() }
  const born = performance.now()
  W = null
  resize()
  const fall = (l, i) => { l.userData.spring.a = l.userData.spring.t = -Math.PI / 2; setTimeout(() => { l.userData.spring.t = 0; still = 0 }, 250 + i * 85) }
  if (!calm && scrollY < vh) W.name.letters.forEach(fall)

  let rt
  addEventListener('resize', () => {
    if (touch && Math.abs(innerWidth - canvas.clientWidth) < 2 && Math.abs(innerHeight - vh) < 130 && portrait !== null && W) {
      if (W.w === innerWidth) return
    }
    clearTimeout(rt); rt = setTimeout(() => { resize(); W.w = innerWidth }, 80)
  })
  W.w = innerWidth
  document.fonts?.ready.then(resize)
  new ResizeObserver(measure).observe($('main'))

  function frame(now) {
    requestAnimationFrame(frame)
    lenis?.raf(now)
    let dt = Math.min(0.05, (now - last) / 1000); const raw = now - last; last = now
    t += dt
    widenRows()

    const y = clamp(scrollY, 0, Y.max)
    if (T === null) T = y
    T += (y - T) * (lenis || calm ? 1 : 1 - Math.exp(-dt * 13))
    if (Math.abs(y - T) > vh * 2.5) T = y

    let [seg, u] = locate(T)
    if (calm) {  // no travelling: show each scene at rest
      const rest = { hero: [0], pond: [0.4, 0.8], back: [0.34], sky: [0.38, 0.72], out: [1], end: [1] }[seg]
      u = rest.reduce((a, b) => (Math.abs(b - u) < Math.abs(a - u) ? b : a))
    }
    cur = worldOf[seg]
    if (document.body.dataset.world !== cur) document.body.dataset.world = cur
    for (const b of beats) {
      const id = seg === 'pond' ? 'mantraaq' : seg === 'sky' ? 'ar-group' : ''
      const on = id === b.world && u >= b.a && u <= b.b
      if (on !== b.on) { b.on = on; b.el.classList.toggle('on', on) }
    }
    // the bar steps aside while the camera is inside a letter
    $('header').classList.toggle('gone', (seg === 'hero' && u > 0.66 && u < 1) || (seg === 'back' && u > 0.55 && u < 1))
    intro.classList.toggle('gone', seg !== 'hero' || u > 0.34)

    // While the plain yellow page is being read there is nothing to draw.
    const reading = T >= Y.work && T <= Y.end - vh
    lettersInView = !reading
    document.body.toggleAttribute('data-reading', T >= Y.work - 8 && T < Y.end - 56)
    if (reading) { if (still++ > 3) return } else still = 0

    ptr.sx += ((ptr.on ? ptr.x : 0) - ptr.sx) * Math.min(1, dt * 4)
    ptr.sy += ((ptr.on ? ptr.y : 0) - ptr.sy) * Math.min(1, dt * 4)

    const k = rails[seg](u)
    camera.position.set(k[0], k[1], k[2])
    pose.look.set(k[3], k[4], k[5])
    camera.up.set(0, 1, 0)
    camera.lookAt(pose.look)
    // a little parallax from the pointer, none while passing a doorway
    const edge = Math.min(seg === 'hero' ? 1 : smooth(u, 0, 0.08), seg === 'end' || seg === 'out' ? 1 : 1 - smooth(u, 0.8, 0.97))
    if (!calm) {
      const g = cur === 'name' ? 0.9 : 0.45
      camera.translateX(ptr.sx * g * edge); camera.translateY(-ptr.sy * g * 0.5 * edge)
      if (cur === 'name' && !reading) camera.lookAt(pose.look)
    }
    camera.fov = k[6]
    camera.updateProjectionMatrix()
    // off-centre projection: slide the image, keep the perspective
    camera.projectionMatrix.elements[8] = -k[7] * 2
    camera.projectionMatrix.elements[9] = -k[8] * 2
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()

    // the key light follows the pointer; on phones it sweeps slowly by itself
    const drift = Math.sin((now - born) / 3800) * 0.5
    const az = touch || !ptr.on ? -0.55 + drift : -0.3 + ptr.sx * 0.95, hi = 24 - (touch ? 0 : ptr.sy * 9)
    const sp = Math.min(1, dt * 3.2)
    sunAt.a += (az - sunAt.a) * sp; sunAt.h += (hi - sunAt.h) * sp
    W.name.setSun(sunAt.a, sunAt.h)

    if (cur === 'pond' && ptr.on && !calm && now - lastRip > 260) {
      lastRip = now
      ray.setFromCamera(ndc.set(ptr.x, -ptr.y), camera)
      if (ray.ray.intersectPlane(surface, hit) && hit.distanceTo(camera.position) < 40) W.pond.ripple(hit.x, hit.z, t)
    }

    const world = W[cur]
    world.update(t, calm ? 0.05 : dt, u)
    for (const p of world.portals) {
      const r = p.rect(camera)
      if (r && p.to !== W.name) p.to.update(t, dt, 0)
      p.render(renderer, camera, pw, ph)
      p.material.uniforms.res.value.set(pw, ph)
    }
    renderer.render(world.scene, camera)

    // give up resolution before giving up frames
    if (raw < 200 && document.visibilityState === 'visible') {
      slow += raw > 24 ? 1 : 0
      if (++frames === 90) {
        if (slow > 45 && dpr > 1) { dpr = Math.max(1, dpr - 0.35); resize() }
        frames = slow = 0
      }
    }
  }
  if (location.hash && $(location.hash)) requestAnimationFrame(() => jump(location.hash))
  requestAnimationFrame(frame)
}

if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
measure()
try { start() } catch (e) {
  console.warn('3D is unavailable, showing the plain page.', e)
  document.documentElement.classList.add('flat')
  measure()
  const loop = (n) => { lenis?.raf(n); widenRows(); requestAnimationFrame(loop) }
  requestAnimationFrame(loop)
}
