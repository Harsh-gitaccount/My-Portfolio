import * as THREE from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import glyphs from './glyphs.js'

const CAP = 1278

// One letter, standing on y = 0, front face at z = depth, pivoting on its back edge.
function letterGeometry(path, sx, sy, depth) {
  const svg = new SVGLoader().parse(`<svg><path d="${path}"/></svg>`)
  const shapes = svg.paths.flatMap((p) => p.toShapes())
  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth, curveSegments: 10, bevelEnabled: true,
    bevelThickness: 0.07, bevelSize: 0.07 / sx, bevelOffset: -0.07 / sx, bevelSegments: 4,
  })
  geo.scale(sx, sy, 1)
  // SVGLoader assumes y-down winding, our outlines are y-up; flip if the faces came out inverted
  return geo
}

function doorGeometry(d, sx, sy) {
  const s = new THREE.Shape()
  s.moveTo(d[0] * sx, -0.01)
  s.lineTo(d[1] * sx, d[4] * sy)
  s.lineTo(d[2] * sx, d[4] * sy)
  s.lineTo(d[3] * sx, -0.01)
  return new THREE.ShapeGeometry(s)
}

export function metrics(portrait) {
  const set = portrait ? glyphs.tall : glyphs.wide
  const sx = portrait ? 0.00315 : 0.00313
  const capH = portrait ? 6.1 : 4
  return { set, sx, sy: capH / CAP, capH, depth: 2.2 }
}

export function buildWord(word, portrait, material) {
  const m = metrics(portrait)
  const group = new THREE.Group()
  const total = [...word].reduce((a, c) => a + m.set[c][0], 0) * m.sx
  let x = -total / 2
  let door = null
  const letters = []
  for (const c of word) {
    const [adv, path] = m.set[c]
    const mesh = new THREE.Mesh(letterGeometry(path, m.sx, m.sy, m.depth), material)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.position.x = x
    mesh.userData.spring = { a: 0, v: 0, t: 0 }
    group.add(mesh)
    letters.push(mesh)
    if (c === 'A') {
      const d = m.set.door
      door = {
        geometry: doorGeometry(d, m.sx, m.sy),
        index: letters.length - 1,
        letter: mesh,
        x: x + ((d[0] + d[3]) / 2) * m.sx,
        h: d[4] * m.sy,
        w: (d[2] - d[1]) * m.sx,
      }
    }
    x += adv * m.sx
  }
  return { group, letters, door, total, ...m }
}
