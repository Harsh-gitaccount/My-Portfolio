import * as THREE from 'three'

const clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp
const TAU = Math.PI * 2

// One screen of the ring. Each vertex blends between its place on a tilted cylinder
// and its place in a flat rectangle on the page, both in CSS pixels.
const vertex = `
uniform float uA,uR,uTilt,uTwist,uE,uOut,uOpen;uniform vec2 uC,uS;uniform vec4 uRect;
varying vec2 vUv;varying float vFace;varying vec2 vSize;
void main(){
  vUv=uv;
  float a=uA+position.x*uS.x/uR+uTwist*position.y;
  float r=uR*mix(.55,1.,uOpen)*(1.+uOut*.9);
  vec3 c=vec3(sin(a)*r,position.y*uS.y,cos(a)*r);
  float s=sin(uTilt),k=cos(uTilt);
  c=vec3(c.x,c.y*k-c.z*s,c.y*s+c.z*k);
  c.z-=uR;c.xy+=uC;c.y-=uOut*uS.y*.5;
  vec3 f=vec3(uRect.xy+position.xy*uRect.zw,0.);
  vFace=mix(cos(a),1.,uE);
  vSize=mix(uS,uRect.zw,uE);
  gl_Position=projectionMatrix*viewMatrix*vec4(mix(c,f,uE),1.);
}`
const fragment = `
uniform sampler2D map;uniform float uAlpha,uRad;varying vec2 vUv;varying float vFace;varying vec2 vSize;
void main(){
  vec2 uv=vUv;if(!gl_FrontFacing)uv.x=1.-uv.x;
  vec2 p=abs(vUv-.5)*vSize-(vSize*.5-uRad);
  float d=length(max(p,0.))+min(max(p.x,p.y),0.)-uRad;
  float a=1.-smoothstep(-.7,.7,d);
  if(a<.01)discard;
  vec3 c=texture2D(map,uv).rgb;
  c*=mix(.10,1.,smoothstep(-.9,.97,vFace));
  gl_FragColor=vec4(c,a*uAlpha);
  #include <colorspace_fragment>
}`

export function createRing({ canvas, stage, landing, screens, phone, base, touch, onPick }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(26, 1, 10, 20000)
  const loader = new THREE.TextureLoader()
  const geo = new THREE.PlaneGeometry(1, 1, 40, 16)
  const shared = { uR: { value: 1 }, uTilt: { value: 0.13 }, uTwist: { value: 0 }, uC: { value: new THREE.Vector2() }, uS: { value: new THREE.Vector2() }, uRect: { value: new THREE.Vector4() }, uOpen: { value: 0 }, uRad: { value: 10 } }
  let W = 1, H = 1, N = screens.length, panels = [], ratio = 1.6, isPhone = null, left = N

  function build() {
    for (const p of panels) { scene.remove(p.mesh); p.mesh.material.uniforms.map.value?.dispose(); p.mesh.material.dispose() }
    left = N
    panels = screens.map((s, i) => {
      const map = loader.load(`${base}w/${s.file}${isPhone ? '-m' : ''}.webp`, () => { left-- })
      map.colorSpace = THREE.SRGBColorSpace
      map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      const m = new THREE.ShaderMaterial({
        vertexShader: vertex, fragmentShader: fragment, transparent: true, side: THREE.DoubleSide, depthWrite: false, depthTest: false,
        uniforms: { ...shared, map: { value: map }, uA: { value: 0 }, uE: { value: 0 }, uOut: { value: 0 }, uAlpha: { value: 0 } },
      })
      const mesh = new THREE.Mesh(geo, m)
      mesh.frustumCulled = false
      scene.add(mesh)
      return { mesh, u: m.uniforms, s, i, a: 0 }
    })
  }

  function resize(dpr) {
    W = stage.clientWidth; H = stage.clientHeight
    const p = phone()
    if (p !== isPhone) { isPhone = p; ratio = p ? 390 / 700 : 1.6; build() }
    renderer.setPixelRatio(dpr)
    renderer.setSize(W, H, false)
    camera.aspect = W / H
    camera.position.z = H / 2 / Math.tan((camera.fov * Math.PI) / 360)   // one unit is one CSS pixel at z = 0
    camera.updateProjectionMatrix()
    // the ring fills the room between the header and the name, and just touches the letters
    const h1 = stage.querySelector('h1'), top = 64, nameTop = h1.offsetTop + parseFloat(h1.style.fontSize) * (isPhone ? 0.13 : 0.15)
    const gap = isPhone ? 1.16 : 1.09, k = (N * ratio * gap) / TAU, drop = Math.sin(shared.uTilt.value) * k
    const h = Math.min((nameTop - top) / (1.02 + drop * 1.55), ((isPhone ? 0.52 : 0.44) * W) / ratio)
    shared.uS.value.set(h * ratio, h)
    shared.uR.value = k * h
    const low = Math.min(nameTop, top + (nameTop - top + h * (1.02 + drop * 1.55)) / 2 + (isPhone ? 30 : 60))
    shared.uC.value.set(0, H / 2 - (low - h / 2 - drop * h))
    const b = { x: landing.offsetLeft, y: landing.offsetTop,   // offsets name its centre, CSS translates it back
      w: landing.offsetWidth, h: landing.offsetHeight }
    shared.uRect.value.set(b.x - W / 2, H / 2 - b.y, b.w, b.h)
  }

  // drag to spin, with inertia
  let spin = 0, vel = 0, drag = null, moved = 0, hold = 0
  canvas.addEventListener('pointerdown', (e) => { drag = e.clientX; moved = 0; if (!touch) canvas.setPointerCapture(e.pointerId) })
  addEventListener('pointermove', (e) => {
    if (drag === null) return
    const dx = e.clientX - drag
    drag = e.clientX; moved += Math.abs(dx)
    vel = dx / shared.uR.value
    spin += vel
  }, { passive: true })
  const end = () => { drag = null }
  addEventListener('pointerup', end); addEventListener('pointercancel', end)
  canvas.addEventListener('click', (e) => {
    if (moved > 6 || hold > 0.05) return
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left - W / 2
    let best = null, bd = 1e9
    for (const p of panels) {
      const c = Math.cos(p.a)
      if (c < 0.3) continue
      const z = (c - 1) * shared.uR.value, sx = (Math.sin(p.a) * shared.uR.value * camera.position.z) / (camera.position.z - z)
      const d = Math.abs(x - sx)
      if (d < bd && d < (shared.uS.value.x / 2) * c * 1.15) { bd = d; best = p }
    }
    if (best) onPick(best.s)
  })

  let open = 0, idle = 0, twist = 0, lastU = 0
  return {
    resize,
    get ready() { return left <= 0 },
    get opened() { return open > 0.98 },
    frame(dt, u, calm) {
      hold = u
      if (left <= 0) open = calm ? 1 : Math.min(1, open + dt / 1.7)
      const o = 1 - Math.pow(1 - open, 4)
      if (drag === null) { spin += vel * dt * 60; vel *= Math.exp(-dt * 2.6) }
      if (!calm) idle -= dt * 0.1 * (1 - smooth(u, 0, 0.12))
      const du = (u - lastU) / Math.max(dt, 0.001); lastU = u
      twist += (clamp(vel * 9 + du * 0.25, -0.5, 0.5) - twist) * Math.min(1, dt * 7)

      const free = spin + idle - (1 - o) * 2.4 - u * 1.6
      const home = Math.round(free / TAU) * TAU                     // turn that brings the first screen to the front
      const rot = lerp(free, home, smooth(u, 0.04, 0.46))
      const e = smooth(u, 0.42, 0.9), out = smooth(u, 0.4, 0.8)
      shared.uOpen.value = o
      shared.uTwist.value = twist * (1 - e)
      shared.uRad.value = lerp(isPhone ? 12 : 9, isPhone ? 18 : 12, e)
      for (const p of panels) {
        p.a = (p.i / N) * TAU * lerp(0.15, 1, o) + rot
        p.u.uA.value = p.a
        const first = p.i === 0
        p.u.uE.value = first ? e : 0
        p.u.uOut.value = first ? 0 : out
        p.u.uAlpha.value = smooth(o, 0, 0.35) * (first ? 1 : 1 - smooth(out, 0.1, 0.9))
        p.mesh.visible = p.u.uAlpha.value > 0.003
        p.mesh.renderOrder = first && e > 0.01 ? 10 : Math.cos(p.a)
      }
      renderer.render(scene, camera)
      return { o, e }
    },
  }
}
