import type { Page } from '@playwright/test'

export async function sceneState(page: Page, frames = 0, freezeRendering = false) {
  return page.evaluate(async ({ frames, freezeRendering }) => {
    const source = await (await fetch('/src/main.ts')).text()
    const modulePath = source.match(/from\s*["']([^"']*babylonjs_core[^"']*)["']/)?.[1]
    if (!modulePath) throw new Error('Babylon module not found')
    const { EngineStore } = await import(/* @vite-ignore */ modulePath)
    const scene = EngineStore.LastCreatedScene
    if (freezeRendering) scene.getEngine().stopRenderLoop()
    if (frames) {
      // Advance gameplay deterministically without issuing hundreds of GPU draws.
      const engine = scene.getEngine()
      const getDeltaTime = engine.getDeltaTime
      try {
        engine.getDeltaTime = () => 1000 / 60
        for (let i = 0; i < frames; i++) scene.onBeforeRenderObservable.notifyObservers(scene)
      } finally {
        engine.getDeltaTime = getDeltaTime
      }
    }
    const camera = scene.activeCamera
    const details = scene.meshes.filter((mesh: any) => mesh.name.startsWith('detail-'))
    return {
      camera: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
      detailCount: details.length,
      pickableDetails: details.filter((mesh: any) => mesh.isPickable).length,
      batches: details.filter((mesh: any) => mesh.name.startsWith('detail-batch-')).length,
      materialCount: scene.materials.length,
      textureCount: scene.textures.length,
      machinery: details.filter((mesh: any) => /spinning-fan|rotating-radar/.test(mesh.name)).map((mesh: any) => ({ name: mesh.name, angle: mesh.rotation.x + mesh.rotation.y + mesh.rotation.z })),
      guns: scene.meshes.filter((mesh: any) => mesh.name.startsWith('weapon-') && mesh.name.endsWith('-receiver')).map((mesh: any) => ({ name: mesh.name, feature: mesh.metadata.look, finish: mesh.material.diffuseColor.toHexString(), scale: mesh.scaling.asArray() })),
      sparks: scene.meshes.filter((mesh: any) => /^impact-spark-/.test(mesh.name) && mesh.isEnabled()).length,
      muzzleFlashes: scene.meshes.filter((mesh: any) => mesh.name.includes('muzzle-flash') && mesh.isEnabled()).length,
      sparkPool: scene.meshes.filter((mesh: any) => /^impact-spark-/.test(mesh.name)).length,
      marks: scene.meshes.filter((mesh: any) => /^impact-mark-/.test(mesh.name) && mesh.isEnabled()).length,
      enemies: scene.meshes.filter((mesh: any) => /^enemy-\d+$/.test(mesh.name)).map((mesh: any) => ({ name: mesh.name, angle: mesh.rotation.y, phase: mesh.metadata.walkPhase, legCount: mesh.metadata.legs.length, headshotParts: scene.meshes.filter((part: any) => part.metadata?.enemyId === mesh.metadata.enemyId && part.metadata?.headshot === true).length })),
    }
  }, { frames, freezeRendering })
}
