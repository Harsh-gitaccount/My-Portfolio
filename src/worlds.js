import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { buildWord, metrics } from './name.js'

export const NIGHT = '#0d0f11'
const base = import.meta.env.BASE_URL
const rand = ((s) => () => ((s = (s * 16807) % 2147483647) / 2147483647))(2027)

function texture(loader, file, renderer) {
  const t = loader.load(base + file)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  return t
}

const skyVertex = 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}'
function dome(fragment, uniforms = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({
    uniforms, vertexShader: skyVertex, fragmentShader: fragment, side: THREE.BackSide, depthWrite: false,
  }))
  m.frustumCulled = false
  m.renderOrder = -10
  return m
}

/* ------------------------------------------------------------------ the name */

export function nameWorld({ portrait, lite, env, nameMat }) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(NIGHT)
  scene.environment = env
  scene.environmentIntensity = 0.22
  const mat = nameMat()
  const dark = new THREE.MeshStandardMaterial({ color: '#1b1f23', roughness: 0.55, metalness: 0 })
  const m = metrics(portrait)
  const step = m.capH + 0.45
  const harsh = buildWord('HARSH', portrait, mat)
  const kumar = buildWord('KUMAR', portrait, mat)
  harsh.group.position.set(0, step, -3.4)
  const width = Math.max(harsh.total, kumar.total) + 1.2
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(width, step, 4.6, 3, 0.07), dark)
  plinth.position.set(0, step / 2, -2.9)
  plinth.castShadow = plinth.receiveShadow = true
  scene.add(harsh.group, kumar.group, plinth)

  // polished floor: a mirrored copy of the set under a dark, nearly opaque sheet
  const under = new THREE.Group()
  under.scale.y = -1
  const mk = kumar.group.clone(), mh = harsh.group.clone()
  const glow = (door, parent, color) => {
    const g = new THREE.Mesh(door.geometry, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }))
    g.position.set(parent.children[door.index].position.x, 0, 0.02)
    parent.add(g)
  }
  glow(kumar.door, mk, '#9cc6ea')
  under.add(mk, mh, plinth.clone())
  under.traverse((o) => { o.castShadow = o.receiveShadow = false })
  scene.add(under)
  const disc = new THREE.RingGeometry(0, 62, 64, 24)
  const pos = disc.attributes.position, col = new Float32Array(pos.count * 4)
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i)) / 62
    col.set([1, 1, 1, 0.93 * (1 - THREE.MathUtils.smoothstep(r, 0.35, 1))], i * 4)
  }
  disc.setAttribute('color', new THREE.BufferAttribute(col, 4))
  const floor = new THREE.Mesh(disc, new THREE.MeshStandardMaterial({ color: '#121518', roughness: 0.95, vertexColors: true, transparent: true, envMapIntensity: 0 }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)

  const key = new THREE.DirectionalLight('#fff4e6', 1.75)
  key.castShadow = true
  const s = lite ? 1024 : 2048
  key.shadow.mapSize.set(s, s)
  Object.assign(key.shadow.camera, { left: -24, right: 24, top: 22, bottom: -22, near: 1, far: 120 })
  key.shadow.bias = -0.0008
  key.shadow.normalBias = 0.05
  key.shadow.radius = 3
  const rim = new THREE.DirectionalLight('#9fc0ff', 1.3)
  rim.position.set(-14, 16, -24)
  // light falling out of the two doorways
  const warm = new THREE.PointLight('#ff8f35', 30, 13, 1.9)
  warm.position.set(harsh.door.x, step + harsh.door.h * 0.5, 0.6)
  const cool = new THREE.PointLight('#4f9fff', 34, 14, 1.9)
  cool.position.set(kumar.door.x, kumar.door.h * 0.5, 2.9)
  scene.add(key, key.target, rim, warm, cool)

  return {
    scene, portals: [], harsh, kumar, step, width, letters: [...harsh.letters, ...kumar.letters],
    setSun(a, h) {
      key.position.set(Math.sin(a) * 46, h, Math.cos(a) * 40)
      key.target.position.set(0, 3, 0)
    },
    update(t, dt) {
      this.letters.forEach((l, i) => {
        const k = l.userData.spring
        k.v += ((k.t - k.a) * 90 - k.v * 9) * dt
        k.a += k.v * dt
        l.rotation.x = k.a
        ;(i < 5 ? mh : mk).children[i % 5].rotation.x = k.a
      })
    },
  }
}

/* ------------------------------------------------------------------ the pond */

function rosette() {
  // Singhara grows as a floating rosette of toothed, diamond-shaped leaves.
  const parts = []
  let n = 0
  for (const [ring, count, size] of [[1, 17, 0.36], [0.68, 12, 0.3], [0.38, 8, 0.24], [0.14, 4, 0.16]]) {
    for (let i = 0; i < count; i++) {
      const s = new THREE.Shape()
      s.moveTo(0, -0.62)
      s.lineTo(0.5, -0.05); s.lineTo(0.42, 0.1); s.lineTo(0.34, 0.1); s.lineTo(0.24, 0.3)
      s.lineTo(0.15, 0.3); s.lineTo(0, 0.55)
      s.lineTo(-0.15, 0.3); s.lineTo(-0.24, 0.3); s.lineTo(-0.34, 0.1); s.lineTo(-0.42, 0.1); s.lineTo(-0.5, -0.05)
      const g = new THREE.ShapeGeometry(s)
      g.scale(size, size, 1)
      g.rotateX(-Math.PI / 2 + 0.1 + (1 - ring) * 0.35)
      g.translate(0, 0.02 + n * 0.0015 + (1 - ring) * 0.07, -ring)
      g.rotateY((i / count) * Math.PI * 2 + ring * 2)
      const c = new THREE.Color().setHSL(0.27 + rand() * 0.05, 0.36, 0.11 + rand() * 0.08 + (1 - ring) * 0.07)
      if (rand() > 0.8) c.setHSL(0.02, 0.5, 0.17)
      const col = new Float32Array(g.attributes.position.count * 3)
      for (let k = 0; k < col.length; k += 3) c.toArray(col, k)
      g.setAttribute('color', new THREE.BufferAttribute(col, 3))
      parts.push(g)
      n++
    }
  }
  return mergeGeometries(parts)
}

function nut() {
  const g = new THREE.SphereGeometry(1, 26, 18)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const h = Math.pow(Math.abs(x), 7)
    const ridge = 1 + 0.06 * Math.sin(Math.atan2(y, z) * 5)
    p.setXYZ(i, x * (1 + 0.75 * h), (y * 0.82 * ridge) * (1 - 0.5 * h) + 0.75 * h, z * 0.62 * ridge * (1 - 0.55 * h))
  }
  g.computeVertexNormals()
  return g
}

function pouch() {
  const W = 1, H = 1.364
  const side = (sign) => {
    const g = new THREE.PlaneGeometry(W, H, 22, 30)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) / W) * 2, v = (p.getY(i) / H) * 2
      const wrinkle = 0.005 * Math.sin(u * 17 + v * 3) * Math.pow(Math.abs(v), 4)
      const b = (1 - Math.pow(Math.abs(u), 3.2)) * (1 - Math.pow(Math.abs(v), 5)) * (0.15 - v * 0.05)
      p.setZ(i, sign * (b + 0.006) + wrinkle)
      p.setX(i, p.getX(i) * (1 - 0.035 * (1 - Math.pow(Math.abs(v), 4))))
    }
    if (sign < 0) {
      const idx = g.index.array
      for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]
    }
    g.computeVertexNormals()
    return g
  }
  return [side(1), side(-1)]
}

const POND_SKY = `
  vec3 pondSky(vec3 d){
    float y=max(d.y,0.);
    vec3 hor=vec3(.90,.42,.09),mid=vec3(.045,.105,.062),top=vec3(.0035,.026,.022);
    float sun=pow(max(dot(normalize(d),normalize(vec3(.1,.05,-1.))),0.),22.);
    vec3 c=mix(mid,top,smoothstep(.05,.55,y));
    c=mix(mix(mid,hor,.16+.84*sun),c,smoothstep(0.,.2,y));
    return c;
  }`

export function pondWorld({ loader, renderer, portrait, lite, nameMat }) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#0c2c24')
  scene.add(dome(`varying vec3 d;${POND_SKY}void main(){gl_FragColor=vec4(pondSky(normalize(d)),1.);
    #include <colorspace_fragment>
  }`))
  scene.fog = new THREE.Fog('#3a4a2a', 38, 110)

  const key = new THREE.DirectionalLight('#ffe2b4', 2.6)
  key.position.set(-6, 9, 12)
  const rim = new THREE.DirectionalLight('#ffae4a', 2.2)
  rim.position.set(3, 4, -12)
  scene.add(key, rim, new THREE.HemisphereLight('#cfe3cf', '#14352a', 1.1))

  // Everything that stands in the water is added twice, once upside down, as its own reflection.
  const above = new THREE.Group(), below = new THREE.Group()
  below.scale.y = -1
  scene.add(above, below)
  const twins = []
  const float = (make) => {
    const a = make(), b = make()
    above.add(a); below.add(b)
    twins.push([a, b])
    return a
  }

  // the website, standing in the pond
  const site = texture(loader, 'mantraaq.webp', renderer)
  const ratio = 2430 / 1374
  const sw = 10, sh = portrait ? 7.2 : 6.2
  site.repeat.set(1, sh / sw / ratio)
  const maxScroll = 1 - site.repeat.y
  const frameGeo = new RoundedBoxGeometry(sw + 0.24, sh + 0.24, 0.3, 4, 0.12)
  const frameMat = new THREE.MeshStandardMaterial({ color: '#3a0a13', roughness: 0.45 })
  const pageGeo = new THREE.PlaneGeometry(sw, sh)
  const pageMat = new THREE.MeshBasicMaterial({ map: site, fog: false })
  const slab = float(() => {
    const g = new THREE.Group()
    const page = new THREE.Mesh(pageGeo, pageMat)
    page.position.z = 0.16
    g.add(new THREE.Mesh(frameGeo, frameMat), page)
    return g
  })
  slab.userData.slab = true

  // the packs, as sealed pouches
  const [front, back] = pouch()
  const backMat = new THREE.MeshStandardMaterial({ color: '#6c1121', roughness: 0.5 })
  const packs = []
  const spots = portrait
    ? [['atta', -1.75, -48, 3.3], ['macaroni', 1.9, -51, 3.4], ['vermicelli', -2.6, -55.5, 3.5], ['fusli', 3.0, -59, 3.6]]
    : [['atta', -2.35, -47, 3.4], ['macaroni', 2.5, -48.5, 3.4], ['vermicelli', -4.1, -60, 3.9], ['fusli', 6.4, -54.5, 3.9]]
  for (const [name, x, z, size] of spots) {
    const fm = new THREE.MeshStandardMaterial({ map: texture(loader, `pack-${name}.webp`, renderer), roughness: 0.48 })
    const p = float(() => {
      const g = new THREE.Group()
      g.add(new THREE.Mesh(front, fm), new THREE.Mesh(back, backMat))
      g.scale.setScalar(size)
      return g
    })
    packs.push({ p, x, z, size, ph: rand() * 6, ry: x < 0 ? 0.34 : -0.34 })
  }

  // leaves and nuts
  const avoid = (x, z) => Math.abs(x) < (z > -44 ? 2.1 : 1.6) || (Math.abs(z + 30) < 2.2 && Math.abs(x) < 6)
  const scatter = (count, geo, mat, place) => {
    const mesh = new THREE.InstancedMesh(geo, mat, count)
    const o = new THREE.Object3D()
    for (let i = 0; i < count; i++) {
      let x, z, n = 0
      do { x = (rand() - 0.5) * (rand() > 0.55 ? 64 : 22); z = 4 - rand() * 86 } while (avoid(x, z) && n++ < 30)
      place(o, x, z)
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
    }
    mesh.computeBoundingSphere()
    scene.add(mesh)
    return mesh
  }
  scatter(lite ? 130 : 240, rosette(), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55 }), (o, x, z) => {
    o.position.set(x, 0.02, z); o.rotation.set(0, rand() * 6.3, 0); o.scale.setScalar(0.6 + rand() * 0.95)
  })
  scatter(lite ? 46 : 90, nut(), new THREE.MeshStandardMaterial({ color: '#8c1f2c', roughness: 0.34 }), (o, x, z) => {
    o.position.set(x, 0.1, z); o.rotation.set((rand() - 0.5) * 0.5, rand() * 6.3, (rand() - 0.5) * 0.6); o.scale.setScalar(0.17 + rand() * 0.14)
  })

  const rip = Array.from({ length: 6 }, () => new THREE.Vector3(0, 0, -99))
  const water = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, rip: { value: rip } },
    transparent: true,
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;uniform float t;uniform vec3 rip[6];${POND_SKY}
      vec2 wave(vec2 p,vec2 d,float f,float s){return d*cos(dot(p,d)*f+t*s)*f;}
      void main(){
        vec3 v=w-cameraPosition;float dist=length(v);v/=dist;
        vec2 n=wave(w.xz,vec2(.8,.6),.7,.5)*.012+wave(w.xz,vec2(-.5,.86),1.7,.9)*.010+wave(w.xz,vec2(.2,-.98),3.9,1.5)*.006+wave(w.xz,vec2(.97,.25),6.3,2.)*.0035;
        float ring=0.;
        for(int i=0;i<6;i++){float age=t-rip[i].z;if(age>0.&&age<3.5){vec2 q=w.xz-rip[i].xy;float r=length(q);
          float e=exp(-pow((r-age*1.7)*2.6,2.))*(1.-age/3.5);n+=normalize(q+1e-4)*e*.17*cos((r-age*1.7)*9.);ring+=e;}}
        n*=1./(1.+dist*.018);
        vec3 N=normalize(vec3(-n.x,1.,-n.y));
        vec3 r=reflect(v,N);r.y=abs(r.y);
        float fr=.05+.95*pow(1.-max(dot(-v,N),0.),4.);
        vec3 deep=vec3(.003,.024,.018);
        vec3 c=mix(deep,pondSky(r),clamp(fr*1.1,0.,1.));
        c+=vec3(1.,.62,.24)*pow(max(dot(r,normalize(vec3(.1,.075,-1.))),0.),420.)*1.5;
        c+=ring*.05;
        float a=mix(.60,.93,smoothstep(10.,70.,dist));a=min(1.,a+abs(n.x)*1.1+ring*.1);
        gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }`,
  }))
  water.rotation.x = -Math.PI / 2
  water.renderOrder = 5
  scene.add(water)

  const door = buildWord('A', portrait, nameMat())
  door.group.position.set(-door.door.x, -0.02, -72)
  scene.add(door.group)

  let ri = 0
  return {
    scene, portals: [], door, rip, slab: { w: sw, h: sh },
    ripple(x, z, t) { rip[ri].set(x, z, t); ri = (ri + 1) % 6 },
    update(t, dt, T) {
      water.material.uniforms.t.value = t
      const k = THREE.MathUtils.smoothstep(T, 0.24, 0.52)
      site.offset.y = (1 - site.repeat.y) - k * maxScroll
      const sink = THREE.MathUtils.smoothstep(T, 0.56, 0.68)
      slab.position.set(0, sh / 2 + 0.35 - sink * (sh + 1.4) + Math.sin(t * 0.7) * 0.05, -30)
      slab.rotation.set(-sink * 0.5, Math.sin(t * 0.3) * 0.02, Math.sin(t * 0.5) * 0.006)
      for (const q of packs) {
        q.p.position.set(q.x, q.size * 0.54 + Math.sin(t * 0.9 + q.ph) * 0.09, q.z)
        q.p.rotation.set(Math.sin(t * 0.6 + q.ph) * 0.03 - 0.04, q.ry + Math.sin(t * 0.4 + q.ph) * 0.07, Math.sin(t * 0.7 + q.ph) * 0.035)
      }
      for (const [a, b] of twins) { b.position.copy(a.position); b.quaternion.copy(a.quaternion) }
    },
  }
}

/* ------------------------------------------------------------------- the sky */

function plane() {
  // folded paper plane, nose towards -z
  const v = [
    [0, 0, -1], [-0.62, 0.1, 0.75], [-0.09, 0.07, 0.75], [0, 0, -1], [0.09, 0.07, 0.75], [0.62, 0.1, 0.75],
    [0, 0, -1], [-0.09, 0.07, 0.75], [0, -0.26, 0.75], [0, 0, -1], [0, -0.26, 0.75], [0.09, 0.07, 0.75],
  ]
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v.flat()), 3))
  g.computeVertexNormals()
  return g
}

export function skyWorld({ loader, renderer, portrait, lite, nameMat }) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#8fbce2')
  const uni = { t: { value: 0 } }
  scene.add(dome(`varying vec3 d;uniform float t;
    float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
    void main(){vec3 q=normalize(d);float y=q.y;
      vec3 c=mix(vec3(.62,.80,.93),vec3(.13,.36,.68),smoothstep(-.1,.75,y));
      c=mix(c,vec3(.80,.89,.95),smoothstep(.16,-.25,y));
      vec2 p=q.xz/(abs(y)+.22);
      float cl=smoothstep(.5,.86,fb(p*1.15+vec2(t*.008,0.)));
      c=mix(c,vec3(.97,.98,1.),cl*.8);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`, uni))
  scene.fog = new THREE.Fog('#b9d5ea', 30, 100)
  const sun = new THREE.DirectionalLight('#fff6e4', 2.7)
  sun.position.set(-8, 14, 10)
  scene.add(sun, new THREE.HemisphereLight('#ffffff', '#9fc2df', 1.7))

  // two pages of the site, hung like doors
  const sw = 10, sh = (sw * 866) / 1374
  const frameGeo = new RoundedBoxGeometry(sw + 0.24, sh + 0.24, 0.24, 4, 0.1)
  const frameMat = new THREE.MeshStandardMaterial({ color: '#14213d', roughness: 0.4 })
  const slabs = [['ar-home.webp', -34, -1], ['ar-colleges.webp', -60, 1]].map(([f, z, side]) => {
    const hinge = new THREE.Group()
    hinge.position.set((side * (sw + 0.24)) / 2, 0, z)
    const g = new THREE.Group()
    g.position.x = (-side * (sw + 0.24)) / 2
    const page = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: texture(loader, f, renderer), fog: false }))
    page.position.z = 0.13
    g.add(new THREE.Mesh(frameGeo, frameMat), page)
    hinge.add(g)
    scene.add(hinge)
    return { hinge, side }
  })

  // the twenty partner colleges, as postcards
  const atlas = texture(loader, 'colleges.webp', renderer)
  const cardMat = new THREE.MeshBasicMaterial({ map: atlas })
  const white = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide })
  const cards = []
  const cw = portrait ? 2.5 : 3.3, ch = cw * 0.6
  const back = new THREE.BoxGeometry(cw + 0.22, ch + 0.22, 0.03)
  for (let i = 0; i < 20; i++) {
    const g = new THREE.PlaneGeometry(cw, ch)
    const uv = g.attributes.uv
    for (let k = 0; k < 4; k++) uv.setXY(k, ((i % 4) + uv.getX(k)) / 4, 1 - (Math.floor(i / 4) + 1 - uv.getY(k)) / 5)
    const c = new THREE.Group()
    const face = new THREE.Mesh(g, cardMat)
    face.position.z = 0.03
    c.add(new THREE.Mesh(back, white), face)
    scene.add(c)
    cards.push({ c, i })
  }

  // a flock of paper planes
  const N = lite ? 90 : 190
  const flock = new THREE.InstancedMesh(plane(), new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }), N)
  flock.frustumCulled = false
  const seeds = Array.from({ length: N }, (_, i) => ({
    a: rand() * 6.28, r: (portrait ? 3.2 : 5.5) + Math.pow(rand(), 0.7) * 15, z: rand(), s: 0.16 + rand() * 0.3, v: 0.7 + rand() * 0.6, p: rand() * 6.28,
  }))
  const rust = new THREE.Color('#d9541c'), navy = new THREE.Color('#2b4170'), wht = new THREE.Color('#ffffff')
  seeds.forEach((_, i) => flock.setColorAt(i, rand() > 0.9 ? rust : rand() > 0.93 ? navy : wht))
  scene.add(flock)
  const o = new THREE.Object3D(), ahead = new THREE.Vector3()
  const at = (s, t, v) => {
    const u = (s.z + t * 0.011 * s.v) % 1
    const a = s.a + u * 3.4
    const r = s.r + Math.sin(u * 9 + s.p) * 1.6
    return v.set(Math.cos(a) * r, Math.sin(a) * r * 0.72 + Math.sin(t * 0.8 + s.p) * 0.25, 10 - u * 112)
  }

  const door = buildWord('A', portrait, nameMat())
  const eye = metrics(portrait).capH * 0.27
  door.group.position.set(-door.door.x, -eye, -86)
  scene.add(door.group)

  return {
    scene, portals: [], door, slab: { w: sw, h: sh },
    update(t, dt, T) {
      uni.t.value = t
      const open = [THREE.MathUtils.smoothstep(T, 0.42, 0.56), THREE.MathUtils.smoothstep(T, 0.76, 0.88)]
      slabs.forEach(({ hinge, side }, i) => { hinge.rotation.y = side * open[i] * 1.75 + Math.sin(t * 0.5 + i) * 0.012 })
      for (const { c, i } of cards) {
        const a = i * 0.82 + t * 0.05 + T * 1.2
        const r = (portrait ? 5.9 : 7.4) + (i % 3) * 0.7
        c.position.set(Math.cos(a) * r, Math.sin(a) * r * (portrait ? 0.95 : 0.68), -9 - i * 3.5)
        c.rotation.set(Math.sin(t * 0.5 + i) * 0.07, -Math.cos(a) * 0.34, Math.sin(t * 0.4 + i * 2) * 0.06)
      }
      for (let i = 0; i < N; i++) {
        at(seeds[i], t, o.position)
        at(seeds[i], t + 0.6, ahead)
        o.up.set(Math.sin(t + seeds[i].p) * 0.35, 1, 0)
        o.lookAt(ahead)
        o.rotateY(Math.PI)
        o.scale.setScalar(seeds[i].s * 2)
        o.updateMatrix()
        flock.setMatrixAt(i, o.matrix)
      }
      flock.instanceMatrix.needsUpdate = true
    },
  }
}
