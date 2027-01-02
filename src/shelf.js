import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

// A sealed pouch: two sheets that bulge in the middle and pinch flat at the seams.
function pouch() {
  const H = 1.364
  return [1, -1].map((sign) => {
    const g = new THREE.PlaneGeometry(1, H, 36, 48)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2, v = (p.getY(i) / H) * 2
      const body = (1 - Math.pow(Math.abs(u), 3)) * (1 - Math.pow(Math.abs(v), 4.5))
      const crease = 0.0045 * Math.sin(u * 15 + v * 4) * Math.pow(Math.abs(v), 5) * (1 - u * u)
      p.setZ(i, sign * (body * (0.15 - v * 0.045) + 0.004) + crease)
      p.setX(i, p.getX(i) * (1 - 0.03 * (1 - Math.pow(Math.abs(v), 4))))
    }
    if (sign < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]] }
    g.computeVertexNormals()
    return g
  })
}

export function createShelf({ canvas, slot, base }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60)
  const pm = new THREE.PMREMGenerator(renderer)
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.45
  const key = new THREE.DirectionalLight('#fff3e0', 2.1), rim = new THREE.DirectionalLight('#ffb27a', 1.6)
  key.position.set(-3, 4, 6); rim.position.set(5, 2, -4)
  scene.add(key, rim)
  const loader = new THREE.TextureLoader(), [front, back] = pouch()
  const backMat = new THREE.MeshStandardMaterial({ color: '#7a1526', roughness: 0.45 })
  const c = document.createElement('canvas'); c.width = c.height = 128
  const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 64)
  gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(0.5, 'rgba(0,0,0,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128)
  const shade = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })
  const items = ['atta', 'macaroni', 'vermicelli', 'fusli'].map((n, i) => {
    const t = loader.load(`${base}pack-${n}.webp`)
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    const g = new THREE.Group()
    g.add(new THREE.Mesh(front, new THREE.MeshStandardMaterial({ map: t, roughness: 0.42 })), new THREE.Mesh(back, backMat))
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), shade)
    s.rotation.x = -Math.PI / 2; s.position.y = -0.74
    scene.add(g, s)
    return { g, s, i }
  })
  let wide = 1
  return {
    resize(dpr) {
      const w = slot.clientWidth, h = slot.clientHeight
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false)
      camera.aspect = w / h
      wide = w / h
      const d = Math.max(1.75, 1.6 / wide) / (2 * Math.tan((camera.fov * Math.PI) / 360))
      camera.position.set(0, 0.16, d + 0.2); camera.lookAt(0, -0.02, 0)
      camera.updateProjectionMatrix()
    },
    frame(t, u, px, calm) {
      const f = Math.min(3, Math.max(0, (u - 0.08) / 0.84) * 3)
      const near = Math.round(f), q = near + Math.sign(f - near) * Math.pow(Math.abs(f - near) * 2, 2.4) / 2   // rest on each pack
      for (const { g, s, i } of items) {
        const o = i - q, a = Math.abs(o)
        g.position.set(o * (wide > 1.25 ? 0.98 : 0.8), calm ? 0 : Math.sin(t * 0.9 + i * 1.7) * 0.018, -a * 0.62)
        g.rotation.set(0, -o * 0.55 + (calm ? 0 : Math.sin(t * 0.6 + i) * 0.05 + px * 0.28), 0)
        s.position.x = g.position.x; s.position.z = g.position.z
        g.visible = s.visible = a < 2.6
      }
      renderer.render(scene, camera)
    },
  }
}
