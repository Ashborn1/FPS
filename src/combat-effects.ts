import { Color3, MeshBuilder, Scene, StandardMaterial, Vector3 } from '@babylonjs/core'

/** Fixed-size pools keep automatic fire from growing mesh/material counts. */
export function createCombatEffects(scene: Scene) {
  const sparkMat = new StandardMaterial('impact-spark-material', scene)
  sparkMat.emissiveColor = new Color3(1, .7, .25)
  sparkMat.disableLighting = true
  const markMat = new StandardMaterial('impact-mark-material', scene)
  markMat.diffuseColor = new Color3(.06, .07, .08)
  markMat.alpha = .7
  markMat.backFaceCulling = false
  const sparks = Array.from({ length: 18 }, (_, i) => {
    const mesh = MeshBuilder.CreateSphere(`impact-spark-${i}`, { diameter: .045, segments: 4 }, scene)
    mesh.material = sparkMat
    mesh.isPickable = false
    mesh.setEnabled(false)
    return { mesh, velocity: Vector3.Zero(), life: 0 }
  })
  const marks = Array.from({ length: 12 }, (_, i) => {
    const mesh = MeshBuilder.CreateDisc(`impact-mark-${i}`, { radius: .045, tessellation: 7 }, scene)
    mesh.material = markMat
    mesh.isPickable = false
    mesh.setEnabled(false)
    return mesh
  })
  let nextSpark = 0
  let nextMark = 0
  return {
    impact(point: Vector3, normal: Vector3 | null, wall: boolean) {
      const surfaceNormal = normal ?? Vector3.Up()
      for (let i = 0; i < 3; i++) {
        const spark = sparks[nextSpark++ % sparks.length]!
        spark.mesh.position.copyFrom(point).addInPlace(surfaceNormal.scale(.03))
        spark.velocity.set((Math.random() - .5) * 1.7, Math.random() * 1.4, (Math.random() - .5) * 1.7)
        spark.velocity.addInPlace(surfaceNormal.scale(.7))
        spark.life = .2 + Math.random() * .13
        spark.mesh.setEnabled(true)
      }
      if (wall) {
        const mark = marks[nextMark++ % marks.length]!
        mark.position.copyFrom(point).addInPlace(surfaceNormal.scale(.012))
        mark.lookAt(mark.position.add(surfaceNormal))
        mark.setEnabled(true)
      }
    },
    update(dt: number) {
      for (const spark of sparks) {
        if (spark.life <= 0) continue
        spark.life -= dt
        spark.mesh.position.addInPlace(spark.velocity.scale(dt))
        spark.velocity.y -= dt * 3
        spark.mesh.scaling.setAll(Math.min(1, Math.max(0, spark.life) * 6))
        if (spark.life <= 0) spark.mesh.setEnabled(false)
      }
    },
    clear() {
      for (const spark of sparks) { spark.life = 0; spark.mesh.setEnabled(false) }
      for (const mark of marks) mark.setEnabled(false)
    },
  }
}
