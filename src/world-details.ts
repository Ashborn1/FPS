import {
  Color3, DynamicTexture, Mesh, MeshBuilder, Scene, StandardMaterial, Texture, VertexBuffer,
} from '@babylonjs/core'

type ThemeId = 'foundry' | 'dustline' | 'relay'

/** Local procedural art: no remote assets, shadow maps, or per-prop lights. */
export function createWorldDetails(scene: Scene, theme: ThemeId, obstacles: readonly Mesh[]) {
  const desert = theme === 'dustline'
  const relay = theme === 'relay'
  const meshes: Mesh[] = []
  const materials: StandardMaterial[] = []
  const textures: DynamicTexture[] = []
  const batches = new Map<StandardMaterial, Mesh[]>()
  const animated: { mesh: Mesh; speed: number; axis: 'y' | 'z' }[] = []
  const mat = (name: string, hex: string, glow = false) => {
    const value = new StandardMaterial(`detail-${name}`, scene)
    value.diffuseColor = Color3.FromHexString(hex)
    value.specularColor.set(.08, .08, .08)
    if (glow) value.emissiveColor = value.diffuseColor.scale(.75)
    materials.push(value)
    return value
  }
  // A locally painted sky gradient adds atmosphere without a post-process pass.
  const skyTexture = new DynamicTexture('detail-sky-gradient', { width: 16, height: 256 }, scene, false)
  textures.push(skyTexture)
  const skyCtx = skyTexture.getContext()
  const skyGradient = skyCtx.createLinearGradient(0, 0, 0, 256)
  skyGradient.addColorStop(0, desert ? '#53402f' : '#1e3e59')
  skyGradient.addColorStop(.55, desert ? '#c79c6a' : relay ? '#6a96aa' : '#87aeb9')
  skyGradient.addColorStop(1, desert ? '#e0c499' : '#c3d0c4')
  skyCtx.fillStyle = skyGradient; skyCtx.fillRect(0, 0, 16, 256); skyTexture.update(false)
  const skyMat = mat('sky', '#ffffff')
  skyMat.emissiveTexture = skyTexture
  skyMat.disableLighting = true
  skyMat.fogEnabled = false
  skyMat.backFaceCulling = false
  const sky = MeshBuilder.CreateSphere('detail-sky-dome', { diameter: 360, segments: 12 }, scene)
  sky.material = skyMat; sky.isPickable = false; sky.infiniteDistance = true
  meshes.push(sky)

  const steel = mat('steel', desert ? '#5c4d3e' : '#354956')
  const dark = mat('dark', '#1d2c34')
  const edge = mat('edge', desert ? '#9e7950' : '#637b83')
  const paint = mat('paint', desert ? '#c39c62' : '#9cb7ad')
  const warning = mat('warning', '#e5b55e')
  const glow = mat('powered', relay ? '#6dcde5' : desert ? '#ffc77c' : '#6ee7c2', true)
  const foliage = mat('foliage', desert ? '#7c7950' : '#477766')

  function box(name: string, x: number, y: number, z: number, w: number, h: number, d: number, material: StandardMaterial, rotation = 0) {
    const mesh = MeshBuilder.CreateBox(`detail-${name}`, { width: w, height: h, depth: d }, scene)
    mesh.position.set(x, y, z)
    mesh.rotation.y = rotation
    mesh.material = material
    mesh.isPickable = false
    const group = batches.get(material) ?? []
    group.push(mesh)
    batches.set(material, group)
    return mesh
  }

  function cylinder(name: string, x: number, y: number, z: number, diameter: number, height: number, material: StandardMaterial) {
    const mesh = MeshBuilder.CreateCylinder(`detail-${name}`, { diameter, height, tessellation: 8 }, scene)
    mesh.position.set(x, y, z)
    mesh.material = material
    mesh.isPickable = false
    const group = batches.get(material) ?? []
    group.push(mesh)
    batches.set(material, group)
    return mesh
  }

  // Hand-painted, repeating ground surface. Deterministic speckle avoids a large image download.
  const groundTexture = new DynamicTexture('detail-ground-texture', 256, scene, true)
  textures.push(groundTexture)
  const ctx = groundTexture.getContext()
  ctx.fillStyle = desert ? '#806344' : relay ? '#344956' : '#4c5857'
  ctx.fillRect(0, 0, 256, 256)
  let seed = 73
  const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = noise() > .5 ? '#ffffff0c' : '#00000014'
    ctx.fillRect(noise() * 256, noise() * 256, noise() * 3 + 1, noise() * 2 + 1)
  }
  ctx.strokeStyle = desert ? '#a38b6333' : '#182c3655'
  ctx.lineWidth = 2
  for (let i = 0; i < 256; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke()
  }
  // Tire scuffs and hairline cracks remain subtle but break up the flat ground.
  ctx.strokeStyle = desert ? '#463e3222' : '#14232b30'
  ctx.lineWidth = 4
  for (const x of [36, 46, 180, 190]) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 8, 96); ctx.lineTo(x - 4, 190); ctx.lineTo(x + 5, 256); ctx.stroke()
  }
  ctx.lineWidth = .8
  ctx.beginPath(); ctx.moveTo(88, 12); ctx.lineTo(105, 40); ctx.lineTo(98, 68); ctx.lineTo(120, 86); ctx.stroke()
  groundTexture.update(false)
  groundTexture.wrapU = Texture.WRAP_ADDRESSMODE
  groundTexture.wrapV = Texture.WRAP_ADDRESSMODE
  groundTexture.uScale = 10
  groundTexture.vScale = 8
  const groundMat = mat('ground', '#ffffff')
  groundMat.diffuseTexture = groundTexture
  const ground = MeshBuilder.CreateGround('detail-surface', { width: 50, height: 40 }, scene)
  ground.position.y = .008
  ground.material = groundMat
  ground.isPickable = false
  meshes.push(ground)

  // Floor navigation, drainage grilles, and inset utility tracks.
  for (const x of [-11, 11]) {
    for (let z = -17; z < 18; z += 3) box('lane-paint', x, .022, z, .1, .012, 1.5, paint)
    for (const z of [-14, 0, 14]) {
      box('drain', x + 1.3, .025, z, .65, .025, 1.2, dark)
      for (let k = 0; k < 6; k++) box('drain-rib', x + 1.3, .045, z - .5 + k * .2, .6, .02, .035, edge)
    }
  }
  for (const z of [-10, 10]) {
    box('site-line', 0, .03, z, 7, .015, .08, warning)
    for (const x of [-3.5, 3.5]) box('site-corner', x, .03, z + (z > 0 ? -1 : 1), .08, .015, 2, warning)
  }

  // Perimeter ribs, inset wall panels, luminous strips and industrial piping.
  for (const z of [-19.35, 19.35]) {
    for (let x = -22; x <= 22; x += 4) {
      box('wall-rib', x, 2, z, .17, 4, .2, edge)
      box('wall-inset', x + 1.8, 1.7, z, 2.8, 1.6, .09, steel)
      box('wall-strip', x + 1.8, 2.65, z - Math.sign(z) * .07, 1.6, .055, .035, glow)
    }
    box('utility-pipe', 0, 3.4, z, 47, .13, .16, dark)
  }
  for (const x of [-24.3, 24.3]) {
    for (let z = -16; z < 18; z += 5) {
      box('side-wall-rib', x, 2, z, .16, 4, .2, edge)
      box('side-light', x - Math.sign(x) * .1, 2.8, z, .05, .65, .16, glow)
    }
  }

  // Existing buildings get roof trims, louvers and rooftop silhouettes; lanes stay unchanged.
  for (const [x, z] of [[-18, 5], [18, -4]]) {
    const roofY = desert ? 3.27 : relay ? 4.27 : 3.87
    const halfDepth = desert ? (x! < 0 ? 6 : 5.5) : x! < 0 ? 6.5 : 6
    box('roof-cap', x!, roofY, z!, 10.25, .14, halfDepth * 2 + .2, edge)
    for (let k = 0; k < 5; k++) box('roof-vent', x! - 3 + k * 1.5, roofY + .22, z!, .9, .3, 1.8, steel)
    for (const side of [-1, 1]) {
      for (let k = 0; k < 5; k++) box('wall-louver', x! + side * 5.03, 1.6 + k * .15, z!, .05, .06, 2.3, dark)
    }
    const facadeZ = z! - halfDepth - .025
    box('loading-door', x!, 1.2, facadeZ, 3.3, 2.4, .05, dark)
    for (let k = 0; k < 8; k++) box('door-slat', x!, .2 + k * .28, facadeZ - .03, 3.1, .08, .035, steel)
    box('door-lintel', x!, 2.5, facadeZ - .05, 3.6, .14, .14, edge)
    box('door-lamp', x!, 2.7, facadeZ - .1, 1, .06, .09, glow)
    box('roof-beam', x!, roofY + .18, z! - 5.8, 9.8, .15, .18, dark)
    if (!desert) {
      cylinder('exhaust', x! + 2, roofY + .6, z! + 2, .8, 1.2, steel)
      cylinder('exhaust-cap', x! + 2, roofY + 1.25, z! + 2, 1.05, .12, dark)
    }
  }

  // Dress the actual collision cover, especially the near-spawn crates in the player's view.
  for (const obstacle of obstacles) {
    if (obstacle.metadata?.mapBlock !== true || obstacle.name.includes('perimeter')) continue
    const bounds = obstacle.getBoundingInfo().boundingBox.extendSize
    const { x, y, z } = obstacle.position
    const width = bounds.x * 2
    const height = bounds.y * 2
    const depth = bounds.z * 2
    if (height > 2.6) continue
    for (const side of [-1, 1]) {
      const faceZ = z + side * (depth / 2 + .016)
      for (const sx of [-1, 1]) {
        box('cover-frame', x + sx * (width / 2 - .1), y, faceZ, .1, height, .035, dark)
        for (const sy of [-1, 1]) box('cover-bolt', x + sx * (width / 2 - .1), y + sy * (height / 2 - .12), faceZ + side * .025, .065, .065, .035, edge)
      }
      for (const sy of [-1, 1]) box('cover-rim', x, y + sy * (height / 2 - .07), faceZ, width, .08, .035, edge)
      box('cover-seam', x, y, faceZ, width - .2, .025, .025, dark)
      box('cover-serial-plate', x + width * .23, y + height * .18, faceZ + side * .02, Math.min(.6, width * .23), .18, .025, paint)
      for (let k = 0; k < 3; k++) box('cover-hazard', x - width * .32 + k * .12, y - height * .25, faceZ + side * .025, .06, .18, .025, warning)
    }
    box('cover-top-strap', x - width * .25, height + .02, z, .09, .025, depth, dark)
    box('cover-top-strap', x + width * .25, height + .02, z, .09, .025, depth, dark)
  }

  // Small set dressing is tucked against walls, never across a playable lane.
  for (const [x, z] of [[-22, -16], [22, 16], [-22, 16], [22, -16]]) {
    cylinder('barrel', x!, .48, z!, .7, .95, steel)
    for (const y of [.12, .78]) cylinder('barrel-ring', x!, y, z!, .74, .07, edge)
    box('barrel-label', x!, .5, z! - .36, .34, .25, .025, warning)
    box('supply-case', x! + (x! > 0 ? -1 : 1), .28, z!, .85, .55, .7, dark)
    box('case-lid', x! + (x! > 0 ? -1 : 1), .58, z!, .9, .06, .74, edge)
    for (let k = 0; k < 3; k++) {
      const plant = box('weeds', x! + noise(), .18, z! + .8 + noise(), .06, .36 + noise() * .2, .16, foliage)
      plant.rotation.z = noise() - .5
    }
  }

  // Theme-specific skyline and animated machinery, outside collision space.
  if (desert) {
    const rock = mat('sandstone', '#947049')
    for (let k = 0; k < 12; k++) {
      const x = (k - 5.5) * 7
      const mesh = cylinder('mesa', x, 2, 27 + noise() * 6, 5 + noise() * 5, 7 + noise() * 7, rock)
      mesh.scaling.z = .6 + noise() * .5
      mesh.rotation.z = (noise() - .5) * .15
    }
    for (const x of [-21, 21]) {
      box('awning-post', x, 3.8, 17, .12, 2, .12, steel)
      const awning = box('awning', x, 4.5, 17, 3.2, .06, 2.2, warning)
      awning.rotation.z = .06
    }
  } else if (relay) {
    for (const x of [-20, 20]) {
      cylinder('mast', x, 7, 23, .22, 14, steel)
      for (const y of [7, 10, 12]) box('antenna-rung', x, y, 23, 2, .12, .12, edge)
      const radar = MeshBuilder.CreateBox('detail-rotating-radar', { width: 2.5, height: .8, depth: .13 }, scene)
      radar.position.set(x, 13.2, 23)
      radar.material = glow
      radar.isPickable = false
      meshes.push(radar)
      animated.push({ mesh: radar, speed: x > 0 ? .55 : -.4, axis: 'y' })
    }
  } else {
    for (const x of [-9, 9]) {
      cylinder('smokestack', x, 5, 25, 1.8, 10, steel)
      for (const y of [4, 7, 9]) cylinder('stack-band', x, y, 25, 1.9, .2, edge)
      box('fan-housing', x, 2.2, 19.1, 1.5, 1.5, .25, dark)
      const fan = MeshBuilder.CreateBox('detail-spinning-fan', { width: 1.15, height: .16, depth: .06 }, scene)
      fan.position.set(x, 2.2, 18.91)
      fan.material = edge
      fan.isPickable = false
      const blade = fan.clone('detail-fan-blade')!
      blade.parent = fan
      blade.position.set(0, 0, 0)
      blade.rotation.z = Math.PI / 2
      meshes.push(fan)
      animated.push({ mesh: fan, speed: 2.2, axis: 'z' })
    }
  }

  // Real readable signage rendered once into a tiny local canvas texture.
  const signTexture = new DynamicTexture('detail-wayfinding', { width: 512, height: 128 }, scene, false)
  textures.push(signTexture)
  const signCtx = signTexture.getContext()
  signCtx.fillStyle = '#152831'; signCtx.fillRect(0, 0, 512, 128)
  signCtx.fillStyle = desert ? '#f5cc83' : '#a9eee0'; signCtx.fillRect(0, 0, 9, 128)
  signCtx.font = 'bold 44px sans-serif'; signCtx.fillText(theme.toUpperCase(), 28, 58)
  signCtx.font = '18px sans-serif'; signCtx.fillText(relay ? 'COMMS ARRAY  /  SECTOR 03' : desert ? 'CANYON OUTPOST  /  SECTOR 02' : 'INDUSTRIAL YARD  /  SECTOR 01', 30, 100)
  signTexture.update(true)
  const signMat = mat('signage', '#ffffff')
  signMat.diffuseTexture = signTexture
  signMat.emissiveColor.set(.25, .25, .25)
  const sign = MeshBuilder.CreatePlane('detail-sector-sign', { width: 5.5, height: 1.375 }, scene)
  sign.position.set(0, 2.6, 19.3)
  sign.material = signMat
  sign.isPickable = false
  meshes.push(sign)

  // Batch static props by material instead of paying a draw call per bolt/slat.
  for (const [material, parts] of batches) {
    for (const part of parts) part.computeWorldMatrix(true)
    const merged = Mesh.MergeMeshes(parts, true, true)
    if (merged) {
      merged.name = `detail-batch-${material.name}`
      merged.isPickable = false
      merged.freezeWorldMatrix()
      meshes.push(merged)
    }
  }

  const motes = new Mesh('detail-airborne-motes', scene)
  const positions = new Float32Array(36 * 3)
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = noise() * 46 - 23
    positions[i + 1] = noise() * 5 + .5
    positions[i + 2] = noise() * 36 - 18
  }
  motes.setVerticesData(VertexBuffer.PositionKind, positions, true)
  motes.setIndices(Array.from({ length: 36 }, (_, index) => index))
  const moteMat = mat('motes', desert ? '#dfc699' : '#9db7ba', true)
  moteMat.pointsCloud = true
  moteMat.pointSize = 2
  moteMat.alpha = .35
  moteMat.disableLighting = true
  motes.material = moteMat
  motes.isPickable = false
  motes.alwaysSelectAsActiveMesh = true
  meshes.push(motes)
  scene.fogMode = Scene.FOGMODE_EXP2
  scene.fogDensity = .009
  scene.fogColor = new Color3(scene.clearColor.r, scene.clearColor.g, scene.clearColor.b)
  let time = 0
  return {
    update(dt: number) {
      time += dt
      for (const item of animated) item.mesh.rotation[item.axis] += dt * item.speed
      glow.emissiveColor = glow.diffuseColor.scale(.68 + Math.sin(time * 1.4) * .12)
      for (let i = 0; i < positions.length; i += 3) {
        positions[i] = positions[i]! + dt * (desert ? .32 : .12)
        positions[i + 1] = positions[i + 1]! + Math.sin(time + i) * dt * .045
        if (positions[i]! > 23) positions[i] = -23
      }
      motes.updateVerticesData(VertexBuffer.PositionKind, positions)
    },
    dispose() {
      for (const mesh of meshes) mesh.dispose()
      for (const material of materials) material.dispose()
      for (const texture of textures) texture.dispose()
    },
  }
}
