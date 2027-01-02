import * as THREE from 'three'

// A doorway shows another scene, rendered with this camera moved by a fixed offset.
// Walking through it is then only a matter of swapping scenes: the picture is already there.
export class Portal {
  constructor({ geometry, to, offset, fallback }) {
    this.to = to
    this.offset = offset
    this.camera = new THREE.PerspectiveCamera()
    this.camera.matrixAutoUpdate = true
    this.target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 })
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tex: { value: this.target.texture },
        res: { value: new THREE.Vector2() },
        flat_: { value: new THREE.Color(fallback) },
        live: { value: 1 },
      },
      vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D tex;uniform vec2 res;uniform vec3 flat_;uniform float live;
        void main(){gl_FragColor=vec4(mix(flat_,texture2D(tex,gl_FragCoord.xy/res).rgb,live),1.);
        #include <colorspace_fragment>
        }`,
      side: THREE.DoubleSide,
    })
    this.mesh = new THREE.Mesh(geometry, this.material)
    this.mesh.position.z = 0.02
    this.box = new THREE.Box3()
    this.v = new THREE.Vector3()
  }

  // Screen rectangle of the doorway in 0..1, or null when it cannot be seen.
  rect(camera) {
    this.mesh.updateWorldMatrix(true, false)
    if (!this.mesh.geometry.boundingBox) this.mesh.geometry.computeBoundingBox()
    const b = this.mesh.geometry.boundingBox
    let x0 = 1, y0 = 1, x1 = 0, y1 = 0, behind = 0
    for (let i = 0; i < 4; i++) {
      this.v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, 0)
        .applyMatrix4(this.mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
      if (this.v.z > -0.06) { behind++; this.v.z = -0.06 }
      this.v.applyMatrix4(camera.projectionMatrix)
      const x = this.v.x / 2 + 0.5, y = this.v.y / 2 + 0.5
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
    }
    if (behind === 4) return null
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(1, x1); y1 = Math.min(1, y1)
    return x1 - x0 > 0.002 && y1 - y0 > 0.002 ? [x0, y0, x1, y1] : null
  }

  render(renderer, camera, w, h) {
    const r = this.rect(camera)
    this.mesh.visible = !!r
    if (!r) return
    const t = this.target
    if (t.width !== w || t.height !== h) t.setSize(w, h)
    const c = this.camera
    c.position.copy(camera.position).add(this.offset)
    c.quaternion.copy(camera.quaternion)
    c.projectionMatrix.copy(camera.projectionMatrix)
    c.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    c.updateMatrixWorld()
    t.scissorTest = true
    const x = Math.floor(r[0] * w), y = Math.floor(r[1] * h)
    t.scissor.set(x, y, Math.ceil(r[2] * w) - x + 1, Math.ceil(r[3] * h) - y + 1)
    for (const p of this.to.portals) p.material.uniforms.live.value = 0
    renderer.setRenderTarget(t)
    renderer.render(this.to.scene, c)
    renderer.setRenderTarget(null)
    for (const p of this.to.portals) p.material.uniforms.live.value = 1
  }
}
