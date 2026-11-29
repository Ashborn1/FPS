import {
  AbstractMesh, Engine, Scene, UniversalCamera, Vector3, HemisphericLight, DirectionalLight,
  MeshBuilder, StandardMaterial, Color3, Color4, Mesh, Ray,
} from '@babylonjs/core'
import { settings, initMenu, applyMobileControlLayout } from './settings'
import { PlayerJump } from './jump'
import { PlayerStance } from './stance'
import { createWorldDetails } from './world-details'
import { weaponLook, weaponIcon } from './weapon-looks'
import { createCombatEffects } from './combat-effects'

document.body.style.cssText =
  'margin:0;overflow:hidden;background:#080d14;touch-action:none;user-select:none;-webkit-user-select:none'

const canvas = document.createElement('canvas')
canvas.style.cssText = 'width:100vw;height:100vh;display:block;touch-action:none;outline:none'
document.body.replaceChildren(canvas)
const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0

const style = document.createElement('style')
style.textContent = `
  #game-hud{position:fixed;inset:0;color:#f5f7fb;font:14px/1.35 system-ui,"Segoe UI",sans-serif;pointer-events:none}
  #game-hud button{font:inherit;color:inherit;pointer-events:auto;touch-action:manipulation;cursor:pointer}
  #topbar{position:absolute;top:14px;left:50%;transform:translateX(-50%);display:flex;gap:8px;align-items:center}
  .pill{background:rgba(7,12,19,.78);border:1px solid rgba(255,255,255,.19);border-radius:8px;padding:8px 12px;font-weight:700;white-space:nowrap}
  #phase{color:#8ee4d2}
  #bottom-left{position:absolute;left:18px;bottom:18px;display:flex;gap:8px;align-items:end}
  #health{font-size:25px;color:#8ee4d2}
  #weapon-info{position:absolute;right:20px;bottom:20px;text-align:right}
  #weapon-name{font-weight:800;font-size:18px}
  #ammo{font-size:25px;font-weight:700}
  #slot-bar{position:absolute;right:18px;bottom:104px;display:flex;gap:5px;pointer-events:auto}
  .slot-button{background:rgba(7,12,19,.82);border:1px solid rgba(255,255,255,.25);border-radius:6px;padding:6px 8px;font-size:11px}
  .slot-button.active-slot{border-color:#42d7bb;color:#8ee4d2}
  #crosshair{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:bold 26px/1 Arial;text-shadow:0 1px 5px #000}
  #banner{position:absolute;left:50%;top:19%;transform:translateX(-50%);padding:10px 18px;background:rgba(7,12,19,.78);border:1px solid rgba(255,255,255,.16);border-radius:8px;text-align:center;font-weight:700;white-space:nowrap}
  #actions{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);display:flex;gap:8px;pointer-events:auto}
  .action{border:1px solid rgba(255,255,255,.3);background:rgba(7,12,19,.82);padding:9px 14px;border-radius:8px}
  .action.primary{background:#087f72;border-color:#42d7bb}
  #overlay,#shop,#pause-overlay{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(4,8,13,.78);pointer-events:auto}
  .panel{width:min(440px,88vw);max-height:88vh;overflow:auto;background:#111a24;border:1px solid #344655;border-radius:14px;padding:24px;box-shadow:0 16px 70px #0009}
  .panel h1{font-size:30px;letter-spacing:2px;margin:0 0 8px;color:#d9fff6}
  .panel p{color:#b4c3ce;margin:0 0 18px}
  .panel .action{width:100%;margin-top:9px;text-align:left}
  .panel .action.primary{text-align:center}
  #shop{display:none;background:rgba(4,8,13,.62)}
  #pause-overlay{display:none}
  #shop .panel{width:min(390px,88vw)}
  #shop-title{display:flex;justify-content:space-between;align-items:center}
  #shop-title h2{margin:0;color:#d9fff6}
  .price{float:right;color:#8ee4d2}
  #minimap{position:fixed;right:18px;top:66px;width:180px;height:144px;border:1px solid #ffffff66;border-radius:8px;background:#071019d9;pointer-events:none}
  #damage-flash{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 36%,rgba(226,35,48,.48) 100%);transition:opacity .15s}
  #damage-arrow{position:absolute;left:50%;top:50%;width:36px;height:28px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 0 5px #000);opacity:0;pointer-events:none;transform:translate(-50%,-50%) rotate(var(--angle,0deg)) translateY(-82px);transition:opacity .12s}
  #damage-arrow:before{content:"";position:absolute;top:-12px;border-left:10px solid transparent;border-right:10px solid transparent;border-bottom:22px solid #ff4655}
  #damage-value{position:absolute;top:17px;color:#fff;font:bold 12px Arial;text-shadow:0 1px 3px #000}
  #mobile-controls{display:none}
  #joystick-base,#joystick-knob{position:fixed;display:none;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none}
  #joystick-base{width:124px;height:124px;background:#ffffff20;border:2px solid #ffffff66}
  #joystick-knob{width:56px;height:56px;background:#ffffff77}
  .touch-button{position:fixed;width:76px;height:76px;border-radius:50%;background:#10202bd9;border:2px solid #ffffff99}
  #fire-button{right:22px;bottom:34px;width:94px;height:94px;background:#bd3c45d9;font-weight:800}
  #jump-button{right:126px;bottom:44px}
  #reload-button{right:34px;bottom:144px;width:56px;height:56px;font-size:12px}
  @media(max-width:700px){
    #topbar{top:8px;gap:4px;left:10px;transform:none}
    .pill{padding:6px 8px;font-size:12px}
    #bottom-left{left:10px;bottom:12px}
    #weapon-info{right:10px;bottom:12px}
    #slot-bar{right:10px;bottom:103px;gap:3px}
    .slot-button{padding:5px;font-size:10px}
    #actions{bottom:auto;top:62px}
    #actions .action{padding:7px 10px;font-size:12px}
    #banner{top:17%;font-size:13px}
    #minimap{top:56px;right:10px;width:124px;height:99px}
    #damage-arrow{transform:translate(-50%,-50%) rotate(var(--angle,0deg)) translateY(-64px)}
  }
`
document.head.appendChild(style)

const engine = new Engine(canvas, true, { preserveDrawingBuffer: false, stencil: true })
const scene = new Scene(engine)
scene.clearColor = new Color4(0.38, 0.53, 0.62, 1)
scene.collisionsEnabled = false
const combatEffects = createCombatEffects(scene)
// Cap the drawing buffer on high-DPI phones; CSS still fills the screen.
engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, isTouch ? 1.25 : 1.5))

const hemi = new HemisphericLight('ambient', new Vector3(0, 1, 0), scene)
hemi.intensity = 0.82
const sun = new DirectionalLight('sun', new Vector3(-0.4, -1, 0.35), scene)
sun.intensity = 0.72

const camera = new UniversalCamera('player-camera', new Vector3(0, 1.7, -16), scene)
camera.minZ = 0.1
camera.fov = (settings.fov * Math.PI) / 180
camera.inputs.clear()
initMenu(() => { camera.fov = (settings.fov * Math.PI) / 180 })

type Collider = { minX: number; maxX: number; minZ: number; maxZ: number }
const colliders: Collider[] = []
const mapMeshes: Mesh[] = []
const material = (name: string, color: Color3, roughness = 0.9) => {
  const mat = new StandardMaterial(name, scene)
  mat.diffuseColor = color
  mat.specularColor = new Color3(0.12, 0.12, 0.12)
  mat.roughness = roughness
  return mat
}

const floorMat = material('arena floor', new Color3(0.22, 0.27, 0.28))
const wallMat = material('blue-grey walls', new Color3(0.18, 0.25, 0.31))
const coverMat = material('weathered cover', new Color3(0.42, 0.34, 0.24))
const crateMat = material('crate green', new Color3(0.24, 0.35, 0.31))
const accentMat = material('mint accents', new Color3(0.08, 0.58, 0.48))
const trimMat = material('sand trim', new Color3(0.66, 0.49, 0.28))

type MapId = 'foundry' | 'dustline' | 'relay'
type MapTheme = {
  floor: Color3
  wall: Color3
  cover: Color3
  crate: Color3
  accent: Color3
  trim: Color3
  sky: Color4
}
const maps: Record<MapId, { name: string; region: string; description: string; theme: MapTheme }> = {
  foundry: {
    name: 'FOUNDRY',
    region: 'INDUSTRIAL YARD',
    description: 'A tight three-lane factory yard. Hold the center or cut through the warehouse flanks.',
    theme: {
      floor: new Color3(0.22, 0.27, 0.28), wall: new Color3(0.18, 0.25, 0.31),
      cover: new Color3(0.42, 0.34, 0.24), crate: new Color3(0.24, 0.35, 0.31),
      accent: new Color3(0.08, 0.58, 0.48), trim: new Color3(0.66, 0.49, 0.28),
      sky: new Color4(0.38, 0.53, 0.62, 1),
    },
  },
  dustline: {
    name: 'DUSTLINE',
    region: 'CANYON OUTPOST',
    description: 'Sun-baked ruins and staggered rock cover make every crossing of the open ground a risk.',
    theme: {
      floor: new Color3(0.43, 0.31, 0.2), wall: new Color3(0.39, 0.26, 0.17),
      cover: new Color3(0.61, 0.43, 0.25), crate: new Color3(0.35, 0.3, 0.2),
      accent: new Color3(0.83, 0.52, 0.2), trim: new Color3(0.76, 0.66, 0.42),
      sky: new Color4(0.68, 0.51, 0.35, 1),
    },
  },
  relay: {
    name: 'RELAY',
    region: 'COMMS STATION',
    description: 'A cold communications site with hard angles, narrow sightlines, and a contested center.',
    theme: {
      floor: new Color3(0.13, 0.19, 0.24), wall: new Color3(0.13, 0.22, 0.29),
      cover: new Color3(0.23, 0.34, 0.39), crate: new Color3(0.2, 0.28, 0.34),
      accent: new Color3(0.16, 0.68, 0.75), trim: new Color3(0.4, 0.58, 0.64),
      sky: new Color4(0.2, 0.34, 0.43, 1),
    },
  },
}

function makeBox(
  name: string, x: number, z: number, width: number, depth: number, height: number,
  mat: StandardMaterial, blocksMovement = true,
) {
  const box = MeshBuilder.CreateBox(name, { width, depth, height }, scene)
  box.position.set(x, height / 2, z)
  box.material = mat
  mapMeshes.push(box)
  box.metadata = { mapBlock: blocksMovement }
  if (blocksMovement) {
    colliders.push({
      minX: x - width / 2, maxX: x + width / 2,
      minZ: z - depth / 2, maxZ: z + depth / 2,
    })
  } else {
    box.isPickable = false
  }
  return box
}

function addPerimeter() {
  makeBox('north perimeter', 0, 20, 52, 1, 4, wallMat)
  makeBox('south perimeter', 0, -20, 52, 1, 4, wallMat)
  makeBox('west perimeter', -25, 0, 1, 40, 4, wallMat)
  makeBox('east perimeter', 25, 0, 1, 40, 4, wallMat)
}

let worldDetails: ReturnType<typeof createWorldDetails> | undefined

function buildMap(mapId: MapId) {
  worldDetails?.dispose()
  combatEffects.clear()
  for (const mesh of mapMeshes) mesh.dispose()
  mapMeshes.length = 0
  colliders.length = 0

  const { theme } = maps[mapId]
  floorMat.diffuseColor = theme.floor
  wallMat.diffuseColor = theme.wall
  coverMat.diffuseColor = theme.cover
  crateMat.diffuseColor = theme.crate
  accentMat.diffuseColor = theme.accent
  trimMat.diffuseColor = theme.trim
  scene.clearColor = theme.sky

  const floor = MeshBuilder.CreateGround('arena-floor', { width: 50, height: 40 }, scene)
  floor.material = floorMat
  floor.isPickable = false
  mapMeshes.push(floor)
  addPerimeter()

  if (mapId === 'foundry') {
    makeBox('west warehouse', -18, 5, 10, 13, 3.8, wallMat)
    makeBox('east warehouse', 18, -4, 10, 12, 3.8, wallMat)
    makeBox('west upper cover', -8, 8, 4.2, 2.2, 1.45, coverMat)
    makeBox('east upper cover', 8, 8, 4.2, 2.2, 1.45, coverMat)
    makeBox('west lower cover', -8, -8, 4.2, 2.2, 1.45, coverMat)
    makeBox('east lower cover', 8, -8, 4.2, 2.2, 1.45, coverMat)
    makeBox('mid west crate', -3.4, 1.4, 2, 2.2, 1.2, crateMat)
    makeBox('mid east crate', 3.4, -1.4, 2, 2.2, 1.2, crateMat)
    makeBox('west lane crate', -13, -12, 2.6, 2.6, 1.55, crateMat)
    makeBox('east lane crate', 13, 12, 2.6, 2.6, 1.55, crateMat)
    makeBox('north mid cover', 0, 12, 4, 1.8, 1.1, coverMat)
    makeBox('south mid cover', 0, -12, 4, 1.8, 1.1, coverMat)
    makeBox('north mint stripe', 0, 19.42, 8, 0.08, 0.12, accentMat, false)
    makeBox('south mint stripe', 0, -19.42, 8, 0.08, 0.12, accentMat, false)
    makeBox('west warehouse trim', -18, -1.55, 10, 0.12, 0.16, trimMat, false)
    makeBox('east warehouse trim', 18, 2.1, 10, 0.12, 0.16, trimMat, false)
  } else if (mapId === 'dustline') {
    makeBox('west canyon ruin', -18, 5, 10, 12, 3.2, wallMat)
    makeBox('east canyon ruin', 18, -4, 10, 11, 3.2, wallMat)
    makeBox('west broken wall', -8, 8, 5, 2, 1.6, coverMat)
    makeBox('west broken wall flank', -13, 1, 2, 5, 1.3, coverMat)
    makeBox('east broken wall', 8, -8, 5, 2, 1.6, coverMat)
    makeBox('east broken wall flank', 13, -1, 2, 5, 1.3, coverMat)
    makeBox('central rock north', -3.8, 5, 3, 2.8, 1.45, coverMat)
    makeBox('central rock south', 3.8, -5, 3, 2.8, 1.45, coverMat)
    makeBox('west supply crate', -13, -12, 2.8, 2.6, 1.4, crateMat)
    makeBox('east supply crate', 13, 12, 2.8, 2.6, 1.4, crateMat)
    makeBox('north low barricade', 0, 12, 6, 1.5, 0.9, coverMat)
    makeBox('south low barricade', 0, -12, 6, 1.5, 0.9, coverMat)
    makeBox('north ochre stripe', 0, 19.42, 8, 0.08, 0.12, accentMat, false)
    makeBox('south ochre stripe', 0, -19.42, 8, 0.08, 0.12, accentMat, false)
    makeBox('west ruin trim', -18, -1.25, 10, 0.12, 0.16, trimMat, false)
    makeBox('east ruin trim', 18, 1.6, 10, 0.12, 0.16, trimMat, false)
  } else {
    makeBox('west relay building', -18, 5, 10, 13, 4.2, wallMat)
    makeBox('east relay building', 18, -4, 10, 12, 4.2, wallMat)
    makeBox('west server block', -8, 7, 3.4, 5.2, 2.4, coverMat)
    makeBox('east server block', 8, -7, 3.4, 5.2, 2.4, coverMat)
    makeBox('north relay console', -3.5, 5, 2.2, 3.2, 1.5, crateMat)
    makeBox('south relay console', 3.5, -5, 2.2, 3.2, 1.5, crateMat)
    makeBox('west lane container', -14, -11, 4, 2.4, 1.8, crateMat)
    makeBox('east lane container', 14, 11, 4, 2.4, 1.8, crateMat)
    makeBox('north mid cover', 0, 12, 4.5, 1.8, 1.2, coverMat)
    makeBox('south mid cover', 0, -12, 4.5, 1.8, 1.2, coverMat)
    makeBox('north cyan stripe', 0, 19.42, 8, 0.08, 0.12, accentMat, false)
    makeBox('south cyan stripe', 0, -19.42, 8, 0.08, 0.12, accentMat, false)
    makeBox('west relay trim', -18, -1.55, 10, 0.12, 0.16, trimMat, false)
    makeBox('east relay trim', 18, 2.1, 10, 0.12, 0.16, trimMat, false)
  }

  worldDetails = createWorldDetails(scene, mapId, mapMeshes)
  for (const x of [-2, 0, 2]) {
    makeBox(`spawn mark ${x}`, x, -17.5, 0.12, 3, 0.025, accentMat, false)
  }
}

let selectedMap: MapId = 'foundry'
buildMap(selectedMap)

function blockedAt(x: number, z: number, radius: number) {
  return colliders.some((c) => {
    const closestX = Math.max(c.minX, Math.min(c.maxX, x))
    const closestZ = Math.max(c.minZ, Math.min(c.maxZ, z))
    const dx = x - closestX
    const dz = z - closestZ
    return dx * dx + dz * dz < radius * radius
  })
}

function moveOnMap(x: number, z: number, dx: number, dz: number, radius: number) {
  const nextX = x + dx
  if (!blockedAt(nextX, z, radius)) x = nextX
  const nextZ = z + dz
  if (!blockedAt(x, nextZ, radius)) z = nextZ
  return { x, z }
}

const ui = document.createElement('div')
ui.id = 'game-hud'
ui.innerHTML = `
  <div id="topbar">
    <div class="pill" id="round-label">ROUND 1</div>
    <div class="pill" id="phase">READY</div>
    <div class="pill" id="credits">$ 1200</div>
  </div>
  <div id="crosshair">+</div>
  <div id="hit-marker" aria-hidden="true">×</div>
  <div id="damage-flash"></div><div id="damage-arrow"><b id="damage-value"></b></div>
  <canvas id="minimap" width="200" height="160" aria-label="Arena minimap"></canvas>
  <div id="banner">WASD move · Mouse look · Click to fire</div>
  <div id="bottom-left">
    <div class="pill" id="health">100 HP</div>
    <div class="pill" id="enemy-count">Enemies 0</div>
    <div class="pill" id="stance" aria-live="polite">STANDING</div>
  </div>
  <div id="weapon-info">
    <div id="weapon-name">SIDEARM</div>
    <div id="ammo">12 / 48</div>
    <div>R reload · Ctrl / C crouch · 1-3 / wheel</div>
  </div>
  <div id="slot-bar" role="group" aria-label="Weapon slots">
    <button class="slot-button" id="slot-1" type="button" aria-pressed="false">1 · EMPTY</button>
    <button class="slot-button" id="slot-2" type="button" aria-pressed="true">2 · SIDEARM</button>
    <button class="slot-button" id="slot-3" type="button" aria-pressed="false">3 · MELEE</button>
  </div>
  <div id="actions">
    <button class="action" id="lock-button">LOCK MOUSE · ALT</button>
    <button class="action" id="shop-button">SHOP · B</button>
    <button class="action primary" id="round-button">START ROUND</button>
  </div>
  <div id="overlay">
    <div class="home-shell">
      <aside class="home-rail">
        <div class="brand-mark" aria-hidden="true">B</div>
        <span class="rail-label">BREAKPOINT</span>
        <div class="rail-divider"></div>
        <div class="rail-item active"><span>01</span> OPERATIONS</div>
        <div class="rail-item disabled"><span>02</span> MULTIPLAYER <small>COMING SOON</small></div>
        <div class="rail-spacer"></div>
        <div class="rail-status"><i></i> SIMULATION READY</div>
      </aside>
      <main class="home-content">
        <header class="home-header">
          <div class="home-kicker">TACTICAL SIMULATION <span> / </span> DEPLOYMENT HUB</div>
          <button class="profile-button" id="profile-button" type="button" aria-label="Open local pilot profile">
            <span class="profile-avatar" id="profile-avatar">OP</span>
            <span class="profile-copy"><small>LOCAL PILOT</small><b id="profile-callsign">OPERATOR</b></span>
            <span class="profile-chevron" aria-hidden="true">↗</span>
          </button>
        </header>
        <section class="home-hero">
          <div class="hero-copy">
            <div class="section-kicker"><span class="status-dot"></span> SOLO OPERATIONS <span class="kicker-line"></span> SECTOR 07</div>
            <h1>Choose your next<br><em>deployment.</em></h1>
            <p id="map-description">A tight three-lane factory yard. Hold the center or cut through the warehouse flanks.</p>
            <div class="selected-map-line"><span>SELECTED OPERATION</span><b id="selected-map-name">FOUNDRY</b></div>
          </div>
          <div class="map-preview" id="map-preview" data-map="foundry" aria-hidden="true">
            <div class="preview-grid"></div><div class="preview-ring"></div>
            <span class="preview-coordinate">FIELD SCAN // 07.14</span>
            <span class="preview-label" id="preview-region">INDUSTRIAL YARD</span>
          </div>
          <div class="hero-index"><span>01</span><i></i><span>03</span></div>
        </section>
        <section class="map-select-section" aria-labelledby="map-select-title">
          <div class="section-heading">
            <div><span class="section-kicker">AVAILABLE DEPLOYMENTS</span><h2 id="map-select-title">Select an operation</h2></div>
            <span class="map-count">03 <i> LOCATIONS</i></span>
          </div>
          <div class="map-cards">
            <button class="map-card selected" type="button" data-map="foundry" aria-pressed="true">
              <span class="map-card-art" aria-hidden="true"><i></i><b></b><em></em><small>01 / INDUSTRIAL</small></span>
              <span class="map-card-info"><b>FOUNDRY</b><small>Industrial yard <i>·</i> Close quarters</small><span class="map-card-arrow">↗</span></span>
            </button>
            <button class="map-card" type="button" data-map="dustline" aria-pressed="false">
              <span class="map-card-art dustline-art" aria-hidden="true"><i></i><b></b><em></em><small>02 / BADLANDS</small></span>
              <span class="map-card-info"><b>DUSTLINE</b><small>Canyon outpost <i>·</i> Open sightlines</small><span class="map-card-arrow">↗</span></span>
            </button>
            <button class="map-card" type="button" data-map="relay" aria-pressed="false">
              <span class="map-card-art relay-art" aria-hidden="true"><i></i><b></b><em></em><small>03 / FRONTIER</small></span>
              <span class="map-card-info"><b>RELAY</b><small>Comms station <i>·</i> Tactical lanes</small><span class="map-card-arrow">↗</span></span>
            </button>
          </div>
        </section>
        <footer class="home-footer">
          <button class="deploy-button" id="play-button" type="button"><span>DEPLOY TO</span><b id="deploy-map-name">FOUNDRY</b><i aria-hidden="true">→</i></button>
          <p>WASD MOVE <i>·</i> CTRL / C CROUCH <i>·</i> <span>ESC</span> PAUSE</p>
        </footer>
      </main>
    </div>
  </div>
  <div id="account-panel">
    <form class="account-card" id="account-form">
      <button class="account-close" id="close-account" type="button" aria-label="Close profile">×</button>
      <span class="section-kicker">PILOT RECORD // LOCAL</span>
      <h2>Identity</h2>
      <p>Your callsign is saved on this device. Online identity can be linked when multiplayer is added.</p>
      <label for="callsign-input">CALLSIGN</label>
      <input id="callsign-input" name="callsign" type="text" maxlength="16" minlength="2" pattern="[A-Za-z0-9_\\-]{2,16}" autocomplete="nickname" required>
      <div id="account-status" role="status">2–16 letters, numbers, dashes, or underscores.</div>
      <button class="deploy-button" type="submit"><span>SAVE</span><b>PROFILE</b><i aria-hidden="true">→</i></button>
    </form>
  </div>
  <div id="shop" role="dialog" aria-modal="true" aria-labelledby="shop-heading">
    <section class="buy-menu">
      <header class="buy-header">
        <div class="buy-brand"><span class="buy-eyebrow">BREAKPOINT / FIELD OPERATIONS</span><h2 id="shop-heading">BUY PHASE<span id="shop-countdown">15s</span></h2></div>
        <div class="buy-wallet"><span>AVAILABLE CREDITS</span><strong id="shop-credits">$ 1200</strong></div>
        <button id="close-shop" type="button" aria-label="Close buy menu">CLOSE <kbd>B / ESC</kbd><span aria-hidden="true">×</span></button>
      </header>
      <div class="buy-subheader"><span>ARMORY <b>/</b> SELECT YOUR LOADOUT</span><span>01 PRIMARY <b>·</b> 02 SIDEARM <b>·</b> 03 MELEE</span></div>
      <p class="buy-rotate-hint">Best in landscape. Swipe sideways to browse all weapon classes.</p>
      <div class="buy-board-scroll" tabindex="0" aria-label="Weapon categories. Scroll sideways on narrow screens."><div id="shop-items"></div></div>
      <footer class="buy-footer">
        <div><span class="buy-eyebrow">LOADOUT INTEL</span><div id="shop-intel">Select a weapon to purchase and equip it.</div><div id="shop-feedback" role="status" aria-live="polite">Purchases replace the weapon in that slot.</div></div>
        <button id="shop-ready" type="button">READY UP <span aria-hidden="true">→</span></button>
      </footer>
    </section>
  </div>
  <div id="pause-overlay">
    <div class="panel">
      <h1>PAUSED</h1>
      <p>Press Escape to resume. Mouse lock can be toggled with its configured key.</p>
      <button class="action primary" id="resume-button">RESUME</button>
      <button class="action" id="pause-shop-button">OPEN SHOP</button>
      <button class="action" id="home-button">RETURN TO HOME</button>
    </div>
  </div>
  <div id="mobile-controls">
    <button id="fire-button" class="touch-button">FIRE</button>
    <button id="jump-button" class="touch-button">JUMP</button>
    <button id="crouch-button" class="touch-button" aria-label="Toggle crouch" aria-pressed="false">CROUCH</button>
    <button id="reload-button" class="touch-button">R</button>
  </div>
  <div id="joystick-base"></div><div id="joystick-knob"></div>
`
document.body.appendChild(ui)
applyMobileControlLayout()

const get = <T extends HTMLElement>(id: string) => {
  const node = document.getElementById(id)
  if (!node) throw new Error(`Missing game UI element: ${id}`)
  return node as T
}
const roundLabel = get('round-label')
const phaseLabel = get('phase')
const creditsLabel = get('credits')
const healthLabel = get('health')
const enemyCountLabel = get('enemy-count')
const weaponLabel = get('weapon-name')
const ammoLabel = get('ammo')
const banner = get('banner')
const roundButton = get<HTMLButtonElement>('round-button')
const shopPanel = get('shop')
const shopItems = get('shop-items')
const overlay = get('overlay')
const pausePanel = get('pause-overlay')
const accountPanel = get('account-panel')
const accountForm = get<HTMLFormElement>('account-form')
const callsignInput = get<HTMLInputElement>('callsign-input')
const accountStatus = get('account-status')
const profileButton = get<HTMLButtonElement>('profile-button')
const lockButton = get<HTMLButtonElement>('lock-button')
const damageFlash = get('damage-flash')
const damageArrow = get('damage-arrow')
const minimap = get<HTMLCanvasElement>('minimap')
const minimapContext = (() => {
  const context = minimap.getContext('2d')
  if (!context) throw new Error('Could not create the minimap drawing context')
  return context
})()

const CALLSIGN_KEY = 'breakpoint-callsign'
let callsign = 'OPERATOR'
try {
  const savedCallsign = localStorage.getItem(CALLSIGN_KEY)
  if (savedCallsign && /^[A-Za-z0-9_-]{2,16}$/.test(savedCallsign)) callsign = savedCallsign
} catch (error) {
  console.warn('Could not load the local pilot profile', error)
  accountStatus.textContent = 'Browser storage is unavailable; profile changes may not persist.'
}
function refreshProfile() {
  get('profile-callsign').textContent = callsign.toUpperCase()
  get('profile-avatar').textContent = callsign.slice(0, 2).toUpperCase()
}
refreshProfile()

const firearmIds = [
  'sidearm', 'rapid-pistol', 'heavy-pistol', 'burst-pistol', 'long-pistol', 'quiet-pistol',
  'carbine', 'marksman-rifle', 'battle-rifle', 'bullpup-rifle', 'scout-rifle', 'northstar-rifle',
  'smg', 'compact-smg', 'skipjack-smg', 'shotgun', 'riot-shotgun', 'lmg', 'drum-lmg',
] as const
type FirearmId = typeof firearmIds[number]
type WeaponId = FirearmId | 'melee'
type WeaponSlot = 1 | 2 | 3
type WeaponCategory = 'PISTOL' | 'RIFLE' | 'SMG' | 'SHOTGUN' | 'LMG' | 'MELEE'
type Weapon = {
  id: WeaponId
  name: string
  category: WeaponCategory
  cost: number
  headDamage: number
  bodyDamage: number
  fireDelay: number
  magazine: number
  reserve: number
  automatic: boolean
  falloffStart: number
  falloffEnd: number
  minDamageScale: number
  baseSpread: number
  moveSpread: number
  airSpread: number
  spreadPerShot: number
  maxSpread: number
  spreadRecovery: number
  tracerColor: Color3
  pellets?: number
  meleeRange?: number
}
function makeFirearm(
  id: FirearmId, name: string, category: Exclude<WeaponCategory, 'MELEE'>,
  cost: number, headDamage: number, bodyDamage: number, fireDelay: number,
  magazine: number, reserve: number, automatic: boolean, falloffStart: number,
  falloffEnd: number, minDamageScale: number, baseSpread: number,
  tracerColor: Color3,
): Weapon {
  const isPistol = category === 'PISTOL'
  const isShotgun = category === 'SHOTGUN'
  const isHeavy = category === 'LMG'
  return {
    id, name, category, cost, headDamage, bodyDamage, fireDelay, magazine, reserve, automatic,
    falloffStart, falloffEnd, minDamageScale, baseSpread,
    moveSpread: isPistol ? 0.01 : isShotgun ? 0.025 : isHeavy ? 0.019 : 0.016,
    airSpread: isPistol ? 0.028 : isShotgun ? 0.045 : isHeavy ? 0.04 : 0.032,
    spreadPerShot: automatic ? (isHeavy ? 0.0028 : 0.0022) : 0.0012,
    maxSpread: automatic ? (isHeavy ? 0.045 : 0.038) : 0.022,
    spreadRecovery: automatic ? 0.014 : 0.018,
    tracerColor,
    pellets: isShotgun ? (id === 'shotgun' ? 8 : 10) : 1,
  }
}
const weapons: Record<WeaponId, Weapon> = {
  carbine: {
    id: 'carbine', name: 'CARBINE', category: 'RIFLE', cost: 1250, headDamage: 120, bodyDamage: 40,
    fireDelay: 0.13, magazine: 25, reserve: 100, automatic: true,
    falloffStart: 30, falloffEnd: 60, minDamageScale: 1,
    baseSpread: 0.0015, moveSpread: 0.011, airSpread: 0.025,
    spreadPerShot: 0.0012, maxSpread: 0.018, spreadRecovery: 0.009,
    tracerColor: new Color3(1, 0.78, 0.34),
  },
  smg: {
    id: 'smg', name: 'SMG', category: 'SMG', cost: 900, headDamage: 50, bodyDamage: 25,
    fireDelay: 0.075, magazine: 30, reserve: 120, automatic: true,
    falloffStart: 14, falloffEnd: 34, minDamageScale: 0.7,
    baseSpread: 0.0055, moveSpread: 0.017, airSpread: 0.032,
    spreadPerShot: 0.0025, maxSpread: 0.04, spreadRecovery: 0.015,
    tracerColor: new Color3(1, 0.49, 0.22),
  },
  sidearm: {
    id: 'sidearm', name: 'SIDEARM', category: 'PISTOL', cost: 0, headDamage: 68, bodyDamage: 34,
    fireDelay: 0.27, magazine: 12, reserve: 48, automatic: false,
    falloffStart: 16, falloffEnd: 38, minDamageScale: 0.68,
    baseSpread: 0.0028, moveSpread: 0.01, airSpread: 0.028,
    spreadPerShot: 0.0012, maxSpread: 0.022, spreadRecovery: 0.018,
    tracerColor: new Color3(1, 0.86, 0.48),
  },
  'rapid-pistol': makeFirearm('rapid-pistol', 'QUICKDRAW', 'PISTOL', 450, 44, 22, 0.16, 15, 60, false, 14, 34, 0.72, 0.004, new Color3(1, 0.67, 0.3)),
  'heavy-pistol': makeFirearm('heavy-pistol', 'HANDCANNON', 'PISTOL', 800, 150, 55, 0.42, 6, 30, false, 22, 48, 0.78, 0.003, new Color3(1, 0.83, 0.43)),
  'burst-pistol': makeFirearm('burst-pistol', 'TRIPWIRE', 'PISTOL', 650, 54, 27, 0.24, 18, 72, false, 15, 36, 0.7, 0.005, new Color3(0.65, 0.9, 1)),
  'long-pistol': makeFirearm('long-pistol', 'SENTINEL', 'PISTOL', 700, 92, 38, 0.32, 8, 40, false, 24, 52, 0.82, 0.002, new Color3(0.72, 1, 0.82)),
  'quiet-pistol': makeFirearm('quiet-pistol', 'HUSH', 'PISTOL', 600, 60, 28, 0.23, 12, 48, false, 20, 45, 0.8, 0.0025, new Color3(0.62, 0.9, 0.84)),
  'marksman-rifle': makeFirearm('marksman-rifle', 'LONGVIEW', 'RIFLE', 1800, 160, 55, 0.48, 10, 40, false, 36, 75, 0.92, 0.001, new Color3(0.7, 0.85, 1)),
  'battle-rifle': makeFirearm('battle-rifle', 'BREACHER', 'RIFLE', 1650, 105, 42, 0.19, 20, 80, false, 27, 58, 0.86, 0.002, new Color3(1, 0.72, 0.39)),
  'bullpup-rifle': makeFirearm('bullpup-rifle', 'SWITCHBACK', 'RIFLE', 1450, 92, 34, 0.105, 28, 112, true, 24, 52, 0.78, 0.0035, new Color3(0.54, 1, 0.82)),
  'scout-rifle': makeFirearm('scout-rifle', 'PATHFINDER', 'RIFLE', 1550, 135, 45, 0.31, 12, 48, false, 34, 70, 0.9, 0.0015, new Color3(0.85, 0.82, 1)),
  'northstar-rifle': makeFirearm('northstar-rifle', 'NORTHSTAR', 'RIFLE', 1950, 150, 48, 0.38, 10, 40, false, 38, 78, 0.94, 0.001, new Color3(0.68, 0.86, 1)),
  'compact-smg': makeFirearm('compact-smg', 'RIPTIDE', 'SMG', 1100, 42, 21, 0.065, 32, 128, true, 12, 31, 0.62, 0.0065, new Color3(1, 0.48, 0.3)),
  'skipjack-smg': makeFirearm('skipjack-smg', 'SKIPJACK', 'SMG', 1000, 46, 23, 0.085, 24, 96, true, 15, 36, 0.68, 0.0055, new Color3(0.77, 0.9, 1)),
  shotgun: makeFirearm('shotgun', 'BREACH-8', 'SHOTGUN', 1400, 18, 12, 0.72, 8, 32, false, 7, 22, 0.45, 0.035, new Color3(1, 0.55, 0.32)),
  'riot-shotgun': makeFirearm('riot-shotgun', 'THUNDERCLAP', 'SHOTGUN', 1750, 23, 15, 0.92, 6, 24, false, 9, 27, 0.5, 0.026, new Color3(1, 0.72, 0.38)),
  lmg: makeFirearm('lmg', 'BULWARK', 'LMG', 2100, 72, 32, 0.105, 60, 180, true, 24, 54, 0.72, 0.007, new Color3(1, 0.57, 0.26)),
  'drum-lmg': makeFirearm('drum-lmg', 'IRONWALL', 'LMG', 2400, 82, 36, 0.125, 75, 225, true, 27, 60, 0.76, 0.006, new Color3(1, 0.78, 0.35)),
  melee: {
    id: 'melee', name: 'MELEE', category: 'MELEE', cost: 0, headDamage: 100, bodyDamage: 100,
    fireDelay: 0.55, magazine: 0, reserve: 0, automatic: false,
    falloffStart: 0, falloffEnd: 2.4, minDamageScale: 1,
    baseSpread: 0, moveSpread: 0, airSpread: 0,
    spreadPerShot: 0, maxSpread: 0, spreadRecovery: 0,
    tracerColor: new Color3(0.9, 0.95, 1), meleeRange: 2.4,
  },
}
const inventory: Record<WeaponSlot, WeaponId | null> = { 1: null, 2: 'sidearm', 3: 'melee' }
const ammo = firearmIds.reduce((clips, id) => {
  clips[id] = {
    magazine: id === 'sidearm' ? weapons[id].magazine : 0,
    reserve: id === 'sidearm' ? weapons[id].reserve : 0,
  }
  return clips
}, {} as Record<FirearmId, { magazine: number; reserve: number }>)
const spreadHeat = firearmIds.reduce((heat, id) => {
  heat[id] = 0
  return heat
}, {} as Record<FirearmId, number>)
let selectedSlot: WeaponSlot = 2
let credits = 1200
let health = 100
let roundNumber = 1
type Phase = 'ready' | 'buy' | 'active' | 'result'
let phase: Phase = 'ready'
let playing = false
let paused = false
let buyTime = 0
let resultTime = 0
let lastRoundWon = false
let lastShotAt = 0
let reloadUntil = 0
const playerJump = new PlayerJump()
const playerStance = new PlayerStance()
let recoil = 0
let muzzleFlashRemaining = 0
let hitMarkerRemaining = 0
let visualTime = 0
let movementIntensity = 0
let meleeSwingRemaining = 0
let isMouseLocked = false
let restoreLockAfterShop = false
let restoreLockAfterPause = false
let damageFlashTimeout = 0
let damageArrowTimeout = 0

const playerStart = { x: 0, z: -16 }
const setBanner = (text: string) => { banner.textContent = text }

function keyLabel(code: string) {
  if (code === 'AltLeft') return 'ALT'
  if (code === 'AltRight') return 'RIGHT ALT'
  if (code.startsWith('Key')) return code.slice(3)
  if (code.startsWith('Digit')) return code.slice(5)
  return code.replace(/(Left|Right)$/, '')
}

function refreshLockButton() {
  lockButton.textContent = isMouseLocked ? 'UNLOCK MOUSE' : `LOCK MOUSE · ${keyLabel(settings.lockKey)}`
  lockButton.style.display = isTouch ? 'none' : ''
}

function requestMouseLock() {
  if (
    isTouch || !playing || phase === 'ready' || paused ||
    shopPanel.style.display === 'flex' || pausePanel.style.display === 'flex'
  ) return
  try {
    const request = canvas.requestPointerLock()
    request?.catch(() => setBanner('Mouse lock was blocked; try the lock button again'))
  } catch {
    setBanner('Mouse lock is not available in this browser')
  }
}

function toggleMouseLock() {
  if (document.pointerLockElement === canvas) document.exitPointerLock()
  else requestMouseLock()
}

document.addEventListener('pointerlockchange', () => {
  isMouseLocked = document.pointerLockElement === canvas
  refreshLockButton()
})
refreshLockButton()

const gunMat = material('gun finish', new Color3(0.075, 0.09, 0.105), 0.4)
const gunMetalMat = material('gun metal', new Color3(0.2, 0.24, 0.26), 0.32)
const gloveMat = material('player gloves', new Color3(.09, .13, .15))
const sleeveMat = material('player sleeves', new Color3(.22, .32, .31))
const muzzleMat = material('muzzle flame', new Color3(1, .7, .25))
muzzleMat.emissiveColor.set(1, .65, .2)
muzzleMat.disableLighting = true
function createGunModel(weapon: Weapon): Mesh {
  const category = weapon.category
  const look = weaponLook(weapon.id)
  const finish = material(`weapon-${weapon.id}-finish`, Color3.FromHexString(look.finish), .45)
  const accent = material(`weapon-${weapon.id}-inlay`, Color3.FromHexString(look.accent), .35)
  accent.emissiveColor = accent.diffuseColor.scale(.18)
  const rootSize =
    category === 'PISTOL' ? { width: 0.13, height: 0.11, depth: 0.31 } :
    category === 'SHOTGUN' ? { width: 0.17, height: 0.15, depth: 0.48 } :
    category === 'LMG' ? { width: 0.19, height: 0.16, depth: 0.52 } :
    category === 'SMG' ? { width: 0.15, height: 0.13, depth: 0.38 } :
    { width: 0.16, height: 0.14, depth: 0.43 }
  const root = MeshBuilder.CreateBox(`weapon-${weapon.id}-receiver`, rootSize, scene)
  root.parent = camera
  root.position.set(category === 'PISTOL' ? .28 : .32, category === 'PISTOL' ? -.24 : -.27, .8)
  root.material = finish
  root.scaling.set(look.width, 1, look.length)
  root.isPickable = false

  let muzzleZ = .4
  const part = (
    label: string, width: number, height: number, depth: number,
    x: number, y: number, z: number, mat: StandardMaterial,
  ) => {
    const rounded = /barrel|suppressor|muzzle|scope/.test(label) && !label.includes('glass')
    const mesh = rounded
      ? MeshBuilder.CreateCylinder(`weapon-${weapon.id}-${label}`, { diameter: width, height: depth, tessellation: 12 }, scene)
      : MeshBuilder.CreateBox(`weapon-${weapon.id}-${label}`, { width, height, depth }, scene)
    if (rounded) mesh.rotation.x = Math.PI / 2
    if (/barrel|suppressor|muzzle/.test(label)) muzzleZ = Math.max(muzzleZ, z + depth / 2)
    mesh.parent = root
    mesh.position.set(x, y, z)
    mesh.material = mat
    mesh.isPickable = false
    return mesh
  }
  const variant = firearmIds.indexOf(weapon.id as FirearmId)
  if (category === 'PISTOL') {
    const heavy = weapon.id === 'heavy-pistol'
    const compact = weapon.id === 'rapid-pistol'
    part('slide', heavy ? 0.15 : 0.135, 0.045, heavy ? 0.34 : compact ? 0.25 : 0.3, 0, 0.075, 0.015, gunMetalMat)
    part('barrel', heavy ? 0.075 : 0.06, 0.06, heavy ? 0.29 : 0.21, 0, 0.025, 0.25, gunMetalMat)
    part('grip', 0.095, 0.2, 0.12, 0, -0.13, -0.045, finish)
    part('magazine', 0.072, heavy ? 0.13 : 0.16, 0.085, 0, -0.25, -0.045, gunMetalMat)
    part('sight', 0.055, 0.045, 0.07, 0, 0.115, -0.055, accent)
    if (weapon.id === 'burst-pistol') {
      part('upper-barrel', 0.045, 0.045, 0.17, 0.055, 0.025, 0.24, gunMetalMat)
      part('selector', 0.04, 0.06, 0.06, 0.082, -0.015, -0.04, accent)
    } else if (weapon.id === 'long-pistol') {
      part('extended-barrel', 0.045, 0.045, 0.2, 0, 0.025, 0.44, gunMetalMat)
      part('optic', 0.07, 0.065, 0.11, 0, 0.145, 0.015, finish)
    } else if (weapon.id === 'quiet-pistol') {
      part('suppressor', 0.085, 0.085, 0.19, 0, 0.025, 0.45, gunMat)
    } else if (!compact && variant % 2 === 0) {
      part('muzzle', 0.085, 0.075, 0.1, 0, 0.025, 0.405, gunMat)
    }
  } else if (category === 'SHOTGUN') {
    const doubleBarrel = weapon.id === 'riot-shotgun'
    const barrelLength = doubleBarrel ? 0.78 : 0.68
    part('barrel', 0.075, 0.075, barrelLength, 0, 0.015, 0.53, gunMetalMat)
    if (doubleBarrel) part('second-barrel', 0.065, 0.065, 0.7, 0.085, 0.015, 0.51, gunMetalMat)
    part('pump', 0.19, 0.12, 0.3, 0, -0.025, 0.36, finish)
    part('stock', 0.14, 0.14, 0.36, 0, -0.015, -0.41, finish)
    part('shell-tube', 0.055, 0.055, 0.56, -0.075, -0.08, 0.48, gunMetalMat)
    part('front-sight', 0.04, 0.06, 0.045, 0, 0.08, 0.86, accent)
    part('shell-detail', 0.06, 0.06, 0.08, 0.105, -0.09, 0.07, accent)
  } else if (category === 'LMG') {
    const drum = weapon.id === 'drum-lmg'
    part('barrel', 0.075, 0.075, drum ? 0.82 : 0.72, 0, 0.015, 0.62, gunMetalMat)
    part('handguard', 0.21, 0.14, 0.47, 0, -0.005, 0.32, finish)
    part('stock', 0.16, 0.16, drum ? 0.33 : 0.42, 0, -0.015, -0.47, finish)
    part('box-magazine', drum ? 0.25 : 0.18, drum ? 0.24 : 0.31, drum ? 0.23 : 0.2, 0, -0.22, 0.055, gunMetalMat)
    part('belt-cover', 0.17, 0.09, 0.3, 0, 0.105, -0.02, gunMetalMat)
    part('optic', 0.1, 0.1, 0.17, 0, 0.15, -0.13, finish)
    part('bipod-left', 0.035, 0.25, 0.045, -0.11, -0.19, 0.47, gunMetalMat)
    part('bipod-right', 0.035, 0.25, 0.045, 0.11, -0.19, 0.47, gunMetalMat)
  } else {
    const isSmg = category === 'SMG'
    const longRifle = weapon.id === 'marksman-rifle' || weapon.id === 'scout-rifle' || weapon.id === 'northstar-rifle'
    const shortBarrel = isSmg || weapon.id === 'bullpup-rifle'
    const barrelLength = isSmg ? 0.36 : longRifle ? 0.83 : shortBarrel ? 0.56 : 0.67
    part('barrel', 0.065, 0.065, barrelLength, 0, 0.015, 0.48, gunMetalMat)
    part('handguard', isSmg ? 0.17 : 0.19, 0.12, isSmg ? 0.33 : 0.44, 0, -0.005, 0.28, finish)
    part('stock', 0.13, 0.14, isSmg ? 0.22 : 0.37, 0, -0.005, isSmg ? -0.34 : -0.4, finish)
    if (weapon.id !== 'bullpup-rifle') part('magazine', 0.105, isSmg ? 0.23 : 0.27, 0.14, 0, -0.2, 0.03, gunMetalMat)
    if (weapon.id === 'marksman-rifle' || weapon.id === 'scout-rifle' || weapon.id === 'northstar-rifle') {
      part('scope', 0.09, 0.12, 0.25, 0, 0.17, -0.08, finish)
      part('scope-glass', 0.07, 0.075, 0.025, 0, 0.17, 0.057, accent)
    } else if (weapon.id === 'bullpup-rifle') {
      part('rear-magazine', 0.11, 0.25, 0.14, 0, -0.19, -0.18, gunMetalMat)
      part('optic', 0.08, 0.09, 0.13, 0, 0.145, -0.06, finish)
    } else {
      part('optic', variant % 2 === 0 ? 0.09 : 0.07, 0.08, 0.13, 0, 0.14, -0.08, finish)
      part('sight-glass', 0.045, 0.05, 0.025, 0, 0.14, -0.005, accent)
    }
    if (isSmg && weapon.id === 'compact-smg') {
      part('suppressor', 0.085, 0.085, 0.19, 0, 0.015, 0.82, gunMat)
    } else if (weapon.id === 'skipjack-smg') {
      part('muzzle-brake', 0.11, 0.09, 0.12, 0, 0.015, 0.72, gunMetalMat)
    }
  }
  // Shared mechanical detail, with an identifying feature on every model.
  part('ejection-port', .012, .045, .1, rootSize.width / 2 + .006, .015, .02, gunMat)
  part('bolt', .025, .02, .045, rootSize.width / 2 + .015, .02, -.04, gunMetalMat)
  part('serial-inlay', .012, .016, .075, -rootSize.width / 2 - .006, 0, -.04, accent)
  for (let k = 0; k < 4; k++) {
    part('receiver-groove', .012, .036, .01, rootSize.width / 2 + .007, .045, -.1 + k * .026, gunMat)
  }
  if (look.feature === 'carry-handle') {
    part('carry-left', .025, .1, .025, -.055, .16, -.12, gunMetalMat)
    part('carry-right', .025, .1, .025, -.055, .16, .12, gunMetalMat)
    part('carry-top', .03, .025, .27, -.055, .21, 0, finish)
  } else if (look.feature === 'compensator') {
    part('ported-compensator', .115, .09, .12, 0, .025, muzzleZ + .03, finish)
  } else if (look.feature === 'drum') {
    const drum = MeshBuilder.CreateCylinder(`weapon-${weapon.id}-round-drum`, { diameter: .3, height: .22, tessellation: 16 }, scene)
    drum.parent = root; drum.position.set(0, -.2, .04); drum.rotation.z = Math.PI / 2
    drum.material = finish; drum.isPickable = false
    part('drum-hub', .24, .06, .06, 0, -.2, .04, accent)
  } else if (look.feature === 'shells') {
    for (let k = 0; k < 4; k++) part('shell-carrier', .035, .11, .035, .1, 0, -.13 + k * .055, accent)
  } else if (look.feature === 'skeleton') {
    part('stock-strut', .025, .025, .35, -.07, .07, -.37, gunMetalMat)
    part('stock-pad', .1, .2, .04, 0, -.03, -.54, finish)
  }
  // Fingerless gloves and sleeves make the view model feel held rather than floating.
  part('trigger-glove', .12, .12, .15, .055, -.15, -.08, gloveMat)
  const sleeve = part('trigger-sleeve', .105, .11, .32, .1, -.22, -.27, sleeveMat)
  sleeve.rotation.x = -.28
  if (category !== 'PISTOL') {
    part('support-glove', .13, .1, .15, -.075, -.09, .3, gloveMat)
    const support = part('support-sleeve', .11, .11, .36, -.1, -.2, .17, sleeveMat)
    support.rotation.x = -.5
  }
  const flash = MeshBuilder.CreateSphere(`weapon-${weapon.id}-muzzle-flash`, { diameter: .12, segments: 6 }, scene)
  flash.parent = root; flash.position.set(0, .025, muzzleZ + .06); flash.scaling.set(1, 1, 2.5)
  flash.material = muzzleMat; flash.isPickable = false; flash.setEnabled(false)
  // Merge fixed accessories by finish; only the equipped view model is drawn.
  const groups = new Map<StandardMaterial, Mesh[]>()
  for (const child of root.getChildMeshes(true)) {
    if (!(child instanceof Mesh) || child === flash) continue
    const material = child.material as StandardMaterial
    const list = groups.get(material) ?? []
    list.push(child)
    groups.set(material, list)
  }
  for (const [material, parts] of groups) {
    for (const child of parts) child.computeWorldMatrix(true)
    const merged = Mesh.MergeMeshes(parts, true, true)
    if (merged) {
      merged.name = `weapon-${weapon.id}-detail-${material.name}`
      merged.setParent(root)
      merged.isPickable = false
    }
  }
  root.metadata = { flash, look: look.feature, muzzleZ, restY: root.position.y }
  return root
}
const gunModels = firearmIds.reduce((models, id) => {
  models[id] = createGunModel(weapons[id])
  models[id].setEnabled(false)
  return models
}, {} as Record<FirearmId, Mesh>)

const knifeBlade = MeshBuilder.CreateBox('knife blade', { width: 0.055, height: 0.045, depth: 0.62 }, scene)
knifeBlade.parent = camera
knifeBlade.position.set(0.33, -0.25, 0.58)
knifeBlade.material = material('knife steel', new Color3(0.62, 0.76, 0.8), 0.25)
knifeBlade.isPickable = false
const knifeGrip = MeshBuilder.CreateBox('knife grip', { width: 0.09, height: 0.085, depth: 0.2 }, scene)
knifeGrip.parent = camera
knifeGrip.position.set(0.33, -0.25, 0.2)
knifeGrip.material = gunMat
knifeGrip.isPickable = false

function updateGun() {
  const weaponId = inventory[selectedSlot]
  const isMelee = weaponId === 'melee'
  for (const id of firearmIds) {
    gunModels[id].setEnabled(id === weaponId)
    gunModels[id].position.z = .8
    gunModels[id].metadata.flash.setEnabled(false)
  }
  knifeBlade.setEnabled(isMelee)
  knifeGrip.setEnabled(isMelee)
}
updateGun()

function selectSlot(slot: WeaponSlot) {
  selectedSlot = slot
  reloadUntil = 0
  lastShotAt = 0
  updateGun()
  refreshHud()
  if (!inventory[slot]) setBanner('PRIMARY SLOT EMPTY · BUY A WEAPON IN THE SHOP')
}

function cycleSlot(direction: number) {
  const slots: WeaponSlot[] = [1, 2, 3]
  const index = slots.indexOf(selectedSlot)
  const next = (index + direction + slots.length) % slots.length
  selectSlot(slots[next])
}

function refreshHud() {
  ui.classList.toggle('gameplay-active', playing)
  roundLabel.textContent = `ROUND ${roundNumber}`
  phaseLabel.textContent =
    phase === 'buy' ? `BUY · ${Math.ceil(buyTime)}s` :
    phase === 'active' ? 'LIVE' :
    phase === 'result' ? `${lastRoundWon ? 'WON' : 'LOST'} · ${Math.ceil(resultTime)}s` : 'READY'
  creditsLabel.textContent = `$ ${credits}`
  get('stance').textContent = playerStance.active ? 'CROUCHED' : 'STANDING'
  get('stance').classList.toggle('is-crouched', playerStance.active)
  get('crouch-button').setAttribute('aria-pressed', String(playerStance.active))
  healthLabel.textContent = `${Math.max(0, Math.ceil(health))} HP`
  healthLabel.style.color = health <= 30 ? '#ff7777' : '#8ee4d2'
  enemyCountLabel.textContent = `Enemies ${enemies.filter((enemy) => enemy.alive).length}`
  const weaponId = inventory[selectedSlot]
  const weapon = weaponId ? weapons[weaponId] : null
  weaponLabel.textContent = weapon ? weapon.name : 'EMPTY PRIMARY'
  ammoLabel.textContent = !weapon
    ? '—'
    : weapon.id === 'melee'
      ? 'READY'
      : `${ammo[weapon.id].magazine} / ${ammo[weapon.id].reserve}${reloadUntil > performance.now() ? ' · RELOAD' : ''}`
  for (const slot of [1, 2, 3] as const) {
    const id = inventory[slot]
    const button = get<HTMLButtonElement>(`slot-${slot}`)
    button.textContent = `${slot} · ${id ? weapons[id].name : 'EMPTY'}`
    const active = selectedSlot === slot
    button.classList.toggle('active-slot', active)
    button.setAttribute('aria-pressed', String(active))
    button.setAttribute('aria-label', `Select slot ${slot}: ${id ? weapons[id].name : 'empty'}`)
  }
  roundButton.style.display = phase === 'buy' ? 'block' : 'none'
  roundButton.textContent = phase === 'buy' ? `START ROUND · ${Math.ceil(buyTime)}s` : 'START ROUND'
  get('pause-shop-button').style.display = phase === 'buy' || phase === 'result' ? 'block' : 'none'
  get('shop-credits').textContent = `$ ${credits.toLocaleString()}`
  get('shop-countdown').textContent = `${Math.ceil(phase === 'result' ? resultTime : buyTime)}s`
  get('shop-ready').textContent = phase === 'buy' ? 'READY UP →' : 'RETURN TO FIELD →'
  refreshLockButton()
  drawMinimap()
  if (phase === 'result') {
    setBanner(`ROUND ${lastRoundWon ? 'WON' : 'LOST'} · NEXT ROUND IN ${Math.ceil(resultTime)}s`)
  }
}

function openShop() {
  if (phase !== 'buy' && phase !== 'result') {
    setBanner('The field shop opens between rounds')
    return
  }
  restoreLockAfterShop = restoreLockAfterPause || document.pointerLockElement === canvas || isMouseLocked
  restoreLockAfterPause = false
  document.exitPointerLock()
  paused = false
  pausePanel.style.display = 'none'
  resetGameplayInput()
  shopPanel.style.display = 'flex'
  ui.classList.add('shop-open')
  get('shop-feedback').textContent = 'Purchases replace the weapon in that slot.'
  refreshShop()
  get('close-shop').focus()
}

function closeShop(restoreMouseLock = true) {
  shopPanel.style.display = 'none'
  ui.classList.remove('shop-open')
  const shouldRestore = restoreLockAfterShop && restoreMouseLock
  restoreLockAfterShop = false
  if (shouldRestore) requestMouseLock()
  if (playing) get('shop-button').focus({ preventScroll: true })
}

function pauseGame() {
  if (!playing || phase === 'ready') return
  restoreLockAfterPause = document.pointerLockElement === canvas || isMouseLocked
  paused = true
  resetGameplayInput()
  document.exitPointerLock()
  pausePanel.style.display = 'flex'
}

function resumeGame() {
  pausePanel.style.display = 'none'
  paused = false
  if (restoreLockAfterPause) requestMouseLock()
  restoreLockAfterPause = false
}

function refreshShop(focusItem?: string) {
  shopItems.replaceChildren()
  const categories: { id: Exclude<WeaponCategory, 'MELEE'>; label: string; slot: string }[] = [
    { id: 'PISTOL', label: 'SIDEARMS', slot: '02' },
    { id: 'SMG', label: 'SMGS', slot: '01' },
    { id: 'RIFLE', label: 'RIFLES', slot: '01' },
    { id: 'SHOTGUN', label: 'SHOTGUNS', slot: '01' },
    { id: 'LMG', label: 'HEAVY', slot: '01' },
  ]
  for (const category of categories) {
    const column = document.createElement('section')
    column.className = 'buy-column'
    column.innerHTML = `<h3><span>${category.label}</span><small>${category.slot}</small></h3><div class="buy-column-items"></div>`
    const items = column.querySelector('.buy-column-items')!
    for (const id of firearmIds.filter((id) => weapons[id].category === category.id)) {
      const weapon = weapons[id]
      const slot: WeaponSlot = weapon.category === 'PISTOL' ? 2 : 1
      const equipped = inventory[slot] === id
      const affordable = credits >= weapon.cost
      const button = document.createElement('button')
      button.type = 'button'
      button.className = `buy-card${equipped ? ' is-equipped' : ''}${!equipped && !affordable ? ' is-unaffordable' : ''}`
      button.dataset.item = id
      button.setAttribute('aria-label', `${weapon.name}, ${equipped ? 'equipped' : weapon.cost === 0 ? 'free' : `${weapon.cost} credits`}${!equipped && !affordable ? ', insufficient credits' : ''}`)
      button.setAttribute('aria-disabled', String(!equipped && !affordable))
      button.setAttribute('aria-pressed', String(equipped))
      button.innerHTML = `<span class="buy-card-top"><span>${weapon.cost === 0 ? 'FREE' : `$ ${weapon.cost.toLocaleString()}`}</span><span class="buy-card-state">${equipped ? '✓ OWNED' : !affordable ? 'LOCKED' : 'BUY +'}</span></span>${weaponIcon(weapon.id)}<strong>${weapon.name}</strong>`
      const inspect = () => {
        get('shop-intel').textContent = `${weapon.name} / ${weapon.headDamage} HEAD · ${weapon.bodyDamage} BODY${weapon.pellets && weapon.pellets > 1 ? ` × ${weapon.pellets} PELLETS` : ''} · ${weapon.magazine} ROUNDS · ${weapon.automatic ? 'AUTO' : 'SEMI'}`
      }
      button.addEventListener('pointerenter', inspect)
      button.addEventListener('focus', inspect)
      button.addEventListener('click', () => {
        if (phase !== 'buy' && phase !== 'result') return
        inspect()
        if (equipped) {
          selectSlot(slot)
          get('shop-feedback').textContent = `${weapon.name} is already equipped. No credits spent.`
          return
        }
        if (credits < weapon.cost) {
          get('shop-feedback').textContent = `Need $ ${(weapon.cost - credits).toLocaleString()} more for ${weapon.name}.`
          return
        }
        credits -= weapon.cost
        inventory[slot] = id
        ammo[id] = { magazine: weapon.magazine, reserve: weapon.reserve }
        selectSlot(slot)
        updateGun()
        get('shop-feedback').textContent = `${weapon.name} purchased and equipped in ${slot === 1 ? 'primary' : 'sidearm'} slot.`
        refreshHud()
        refreshShop(id)
      })
      items.appendChild(button)
    }
    shopItems.appendChild(column)
  }
  const gear = document.createElement('section')
  gear.className = 'buy-column buy-gear'
  gear.innerHTML = `<h3><span>SUPPORT</span><small>+</small></h3><div class="buy-column-items"><button type="button" class="buy-card" data-item="patch"><span class="buy-card-top"><span>$ 350</span><span>${health >= 100 ? 'FULL HP' : 'BUY +'}</span></span><span class="patch-icon" aria-hidden="true">✚</span><strong>FIELD PATCH</strong><small>RESTORE 40 HP</small></button><div class="buy-health"><span>VITAL STATUS</span><strong>${Math.ceil(health)}<small> / 100 HP</small></strong><meter min="0" max="100" value="${health}" aria-label="Current health"></meter><p>One primary. One sidearm.<br>Make every credit count.</p></div></div>`
  const heal = gear.querySelector<HTMLButtonElement>('button')!
  heal.classList.toggle('is-unaffordable', health >= 100 || credits < 350)
  heal.setAttribute('aria-disabled', String(health >= 100 || credits < 350))
  heal.addEventListener('click', () => {
    if (phase !== 'buy' && phase !== 'result') return
    if (health >= 100) {
      get('shop-feedback').textContent = 'Health is already full. No patch needed.'
      return
    }
    if (credits < 350) {
      get('shop-feedback').textContent = `Need $ ${350 - credits} more for a field patch.`
      return
    }
    credits -= 350
    health = Math.min(100, health + 40)
    get('shop-feedback').textContent = 'Field patch applied. Restored up to 40 HP.'
    refreshHud()
    refreshShop('patch')
  })
  shopItems.appendChild(gear)
  if (focusItem) shopItems.querySelector<HTMLButtonElement>(`[data-item="${focusItem}"]`)?.focus({ preventScroll: true })
}

type Enemy = { id: number; root: Mesh; head: Mesh; health: number; cooldown: number; alive: boolean }
const enemies: Enemy[] = []
const enemyPalette = [
  { uniform: new Color3(0.2, 0.31, 0.34), armor: new Color3(0.37, 0.48, 0.49), accent: new Color3(0.22, 0.78, 0.65) },
  { uniform: new Color3(0.34, 0.25, 0.19), armor: new Color3(0.56, 0.4, 0.27), accent: new Color3(0.92, 0.68, 0.34) },
  { uniform: new Color3(0.23, 0.25, 0.32), armor: new Color3(0.4, 0.43, 0.52), accent: new Color3(0.59, 0.73, 1) },
  { uniform: new Color3(0.29, 0.21, 0.25), armor: new Color3(0.48, 0.32, 0.39), accent: new Color3(0.96, 0.48, 0.56) },
  { uniform: new Color3(0.2, 0.29, 0.22), armor: new Color3(0.35, 0.48, 0.32), accent: new Color3(0.73, 0.87, 0.39) },
  { uniform: new Color3(0.31, 0.28, 0.22), armor: new Color3(0.51, 0.46, 0.34), accent: new Color3(0.98, 0.77, 0.39) },
  { uniform: new Color3(0.19, 0.27, 0.31), armor: new Color3(0.32, 0.43, 0.48), accent: new Color3(0.33, 0.81, 0.91) },
  { uniform: new Color3(0.29, 0.2, 0.18), armor: new Color3(0.48, 0.31, 0.26), accent: new Color3(0.95, 0.57, 0.33) },
  { uniform: new Color3(0.24, 0.22, 0.3), armor: new Color3(0.4, 0.36, 0.51), accent: new Color3(0.8, 0.61, 0.98) },
  { uniform: new Color3(0.22, 0.28, 0.26), armor: new Color3(0.38, 0.45, 0.4), accent: new Color3(0.73, 0.84, 0.73) },
].map((colors, index) => ({
  uniform: material(`raider uniform ${index}`, colors.uniform),
  armor: material(`raider armor ${index}`, colors.armor),
  accent: material(`raider accent ${index}`, colors.accent),
}))
const headMaterials = enemyPalette.map((_, index) =>
  material(`raider helmet ${index}`, new Color3(0.62 + (index % 3) * 0.04, 0.38 + (index % 4) * 0.035, 0.3 + (index % 2) * 0.06)),
)
const darkGearMat = material('raider dark gear', new Color3(0.075, 0.09, 0.1))
let nextEnemyId = 0
let nextTracerId = 0
const random = (min: number, max: number) => min + Math.random() * (max - min)

function createEnemyModel(id: number, variant: number) {
  const palette = enemyPalette[variant]
  const root = MeshBuilder.CreateBox(`enemy-${id}`, { width: 0.56, height: 0.76, depth: 0.34 }, scene)
  root.position.set(0, 0, 0)
  root.material = palette.uniform
  root.metadata = { enemyId: id, walkPhase: id * 1.7 }

  const part = (
    name: string, shape: 'box' | 'sphere' | 'cylinder',
    dimensions: { width: number; height: number; depth: number },
    position: Vector3, mat: StandardMaterial, scaling?: Vector3,
  ) => {
    const mesh = shape === 'sphere'
      ? MeshBuilder.CreateSphere(`enemy-${id}-${name}`, { diameter: 1, segments: 8 }, scene)
      : shape === 'cylinder'
        ? MeshBuilder.CreateCylinder(`enemy-${id}-${name}`, {
          height: dimensions.height, diameter: Math.max(dimensions.width, dimensions.depth), tessellation: 6,
        }, scene)
        : MeshBuilder.CreateBox(`enemy-${id}-${name}`, dimensions, scene)
    mesh.parent = root
    mesh.position.copyFrom(position)
    if (scaling) mesh.scaling.copyFrom(scaling)
    mesh.material = mat
    mesh.metadata = { enemyId: id, headshot: position.y > .6 }
    return mesh
  }

  const shoulderSize = variant === 1 || variant === 6 ? 0.22 : 0.16
  part('left shoulder', 'box', { width: shoulderSize, height: 0.22, depth: 0.38 }, new Vector3(-0.33, 0.39, 0), palette.armor)
  part('right shoulder', 'box', { width: shoulderSize, height: 0.22, depth: 0.38 }, new Vector3(0.33, 0.39, 0), palette.armor)
  part('left arm', 'box', { width: 0.15, height: 0.43, depth: 0.25 }, new Vector3(-0.4, 0.1, 0), palette.uniform)
  part('right arm', 'box', { width: 0.15, height: 0.43, depth: 0.25 }, new Vector3(0.4, 0.1, 0), palette.uniform)
  part('chest plate', 'box', { width: 0.39, height: 0.27, depth: 0.08 }, new Vector3(0, 0.27, -0.19), palette.armor)
  part('chest mark', 'box', { width: 0.19, height: 0.055, depth: 0.025 }, new Vector3(0, 0.28, -0.245), palette.accent)
  part('belt', 'box', { width: 0.49, height: 0.1, depth: 0.38 }, new Vector3(0, -0.2, 0), darkGearMat)
  const legs: Mesh[] = []
  for (const side of [-1, 1]) {
    const hip = new Mesh(`enemy-${id}-hip-${side}`, scene)
    hip.parent = root; hip.position.set(side * .15, -.25, 0)
    const leg = part(`leg-${side}`, 'box', { width: .2, height: .43, depth: .27 }, Vector3.Zero(), palette.uniform)
    leg.parent = hip; leg.position.y = -.23
    const boot = part(`boot-${side}`, 'box', { width: .23, height: .12, depth: .34 }, Vector3.Zero(), darkGearMat)
    boot.parent = hip; boot.position.set(0, -.5, -.035)
    const knee = part(`knee-pad-${side}`, 'box', { width: .15, height: .15, depth: .05 }, Vector3.Zero(), palette.armor)
    knee.parent = hip; knee.position.set(0, -.27, -.15)
    legs.push(hip)
    part(`vest-strap-${side}`, 'box', { width: .055, height: .47, depth: .045 }, new Vector3(side * .17, .15, -.218), darkGearMat)
    part(`ammo-pouch-${side}`, 'box', { width: .12, height: .16, depth: .095 }, new Vector3(side * .16, -.08, -.23), palette.armor)
    part(`glove-${side}`, 'box', { width: .16, height: .13, depth: .15 }, new Vector3(side * .34, -.05, -.22), darkGearMat)
  }
  part('neck-gaiter', 'cylinder', { width: .22, height: .15, depth: .22 }, new Vector3(0, .52, 0), darkGearMat)
  part('radio', 'box', { width: .1, height: .16, depth: .07 }, new Vector3(.22, .34, -.24), darkGearMat)
  part('radio-led', 'box', { width: .035, height: .02, depth: .015 }, new Vector3(.22, .38, -.282), palette.accent)
  part('holster', 'box', { width: .12, height: .2, depth: .2 }, new Vector3(.33, -.3, .025), darkGearMat)
  const rifle = part('held-rifle', 'box', { width: .12, height: .12, depth: .6 }, new Vector3(.12, .06, -.4), darkGearMat)
  rifle.rotation.z = -.12
  part('rifle-magazine', 'box', { width: .085, height: .18, depth: .12 }, new Vector3(.12, -.08, -.4), palette.armor)
  part('rifle-barrel', 'box', { width: .045, height: .045, depth: .25 }, new Vector3(.12, .085, -.8), darkGearMat)
  part('rifle-optic', 'box', { width: .07, height: .065, depth: .12 }, new Vector3(.12, .15, -.38), palette.accent)
  const flash = MeshBuilder.CreateSphere(`enemy-${id}-muzzle-flash`, { diameter: .12, segments: 6 }, scene)
  flash.parent = root; flash.position.set(.12, .085, -.96); flash.scaling.z = 2.5
  flash.material = muzzleMat; flash.isPickable = false; flash.setEnabled(false)
  root.metadata.legs = legs
  root.metadata.flash = flash
  root.metadata.flashTime = 0

  if ([0, 3, 6, 8].includes(variant)) {
    part('backpack', 'box', { width: variant === 6 ? 0.46 : 0.34, height: variant === 3 ? 0.48 : 0.38, depth: 0.19 }, new Vector3(0, 0.15, 0.23), darkGearMat)
  }
  if ([1, 4, 7, 9].includes(variant)) {
    part('front rig', 'box', { width: 0.46, height: 0.13, depth: 0.1 }, new Vector3(0, 0.02, -0.2), palette.accent)
  }
  if ([2, 5, 6].includes(variant)) {
    part('arm guard', 'box', { width: 0.11, height: 0.33, depth: 0.31 }, new Vector3(variant === 5 ? -0.38 : 0.38, 0.03, 0), palette.armor)
  }
  if ([0, 3, 8].includes(variant)) {
    part('radio antenna', 'cylinder', { width: 0.035, height: 0.38, depth: 0.035 }, new Vector3(0.18, 0.69, 0.15), palette.accent)
  }
  if (variant === 1 || variant === 7) {
    part('helmet crest', 'box', { width: 0.1, height: 0.17, depth: 0.3 }, new Vector3(0, 0.9, 0), palette.accent)
  } else if (variant === 4 || variant === 9) {
    part('helmet brim', 'box', { width: 0.54, height: 0.07, depth: 0.37 }, new Vector3(0, 0.73, -0.025), palette.armor)
  }
  part('helmet shell', 'sphere', { width: 0.42, height: 0.34, depth: 0.38 }, new Vector3(0, 0.76, 0), palette.armor, new Vector3(0.42, 0.32, 0.38))
  part('visor', 'box', { width: variant === 5 ? 0.46 : 0.35, height: 0.09, depth: 0.045 }, new Vector3(0, 0.73, -0.19), palette.accent)

  // Keep animated hips separate; batch rigid equipment without losing headshot metadata.
  const batches = new Map<string, Mesh[]>()
  for (const child of root.getChildMeshes(true)) {
    if (!(child instanceof Mesh) || child === flash || !child.getTotalVertices()) continue
    const key = `${child.material!.uniqueId}-${child.metadata?.headshot === true}`
    const group = batches.get(key) ?? []
    group.push(child)
    batches.set(key, group)
  }
  for (const parts of batches.values()) {
    const headshot = parts[0]!.metadata?.headshot === true
    for (const child of parts) child.computeWorldMatrix(true)
    const merged = Mesh.MergeMeshes(parts, true, true)
    if (merged) {
      merged.name = `enemy-${id}-${headshot ? 'helmet' : 'equipment'}-batch`
      merged.parent = root
      merged.metadata = { enemyId: id, headshot }
    }
  }
  return root
}

function createTracer(start: Vector3, end: Vector3, color: Color3, lifetime = 180) {
  const colorAtStart = new Color4(color.r, color.g, color.b, 0.95)
  const colorAtEnd = new Color4(color.r, color.g, color.b, 0.35)
  const tracer = MeshBuilder.CreateLines(`tracer-${nextTracerId++}`, {
    points: [start.clone(), end.clone()],
    colors: [colorAtStart, colorAtEnd],
    useVertexAlpha: true,
  }, scene)
  tracer.isPickable = false
  window.setTimeout(() => tracer.dispose(), lifetime)
}

function showDamage(source: Vector3, amount: number) {
  const dx = source.x - camera.position.x
  const dz = source.z - camera.position.z
  const yaw = camera.rotation.y
  const forward = dx * Math.sin(yaw) + dz * Math.cos(yaw)
  const right = dx * Math.cos(yaw) - dz * Math.sin(yaw)
  damageArrow.style.setProperty('--angle', `${Math.atan2(right, forward) * 180 / Math.PI}deg`)
  get('damage-value').textContent = `-${Math.round(amount)}`
  damageFlash.style.opacity = '1'
  damageArrow.style.opacity = '1'
  window.clearTimeout(damageFlashTimeout)
  window.clearTimeout(damageArrowTimeout)
  damageFlashTimeout = window.setTimeout(() => { damageFlash.style.opacity = '0' }, 180)
  damageArrowTimeout = window.setTimeout(() => { damageArrow.style.opacity = '0' }, 650)
}

function drawMinimap() {
  const ctx = minimapContext
  const width = minimap.width
  const height = minimap.height
  const toX = (x: number) => (x + 25) / 50 * width
  const toY = (z: number) => (20 - z) / 40 * height
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = '#111d25'
  ctx.fillRect(0, 0, width, height)
  ctx.strokeStyle = '#62727b'
  ctx.lineWidth = 1
  ctx.strokeRect(1, 1, width - 2, height - 2)
  for (const block of colliders) {
    ctx.fillStyle = '#53616a'
    ctx.fillRect(
      toX(block.minX), toY(block.maxZ),
      (block.maxX - block.minX) / 50 * width,
      (block.maxZ - block.minZ) / 40 * height,
    )
  }
  for (const enemy of enemies) {
    if (!enemy.alive) continue
    ctx.beginPath()
    ctx.fillStyle = '#f15353'
    ctx.arc(toX(enemy.root.position.x), toY(enemy.root.position.z), 4, 0, Math.PI * 2)
    ctx.fill()
  }
  const px = toX(camera.position.x)
  const py = toY(camera.position.z)
  ctx.save()
  ctx.translate(px, py)
  ctx.rotate(camera.rotation.y)
  ctx.beginPath()
  ctx.moveTo(0, -7)
  ctx.lineTo(-5, 5)
  ctx.lineTo(5, 5)
  ctx.closePath()
  ctx.fillStyle = '#54e1c4'
  ctx.fill()
  ctx.restore()
}

function clearEnemies() {
  for (const enemy of enemies) enemy.root.dispose(false, false)
  enemies.length = 0
}

function spawnEnemies() {
  clearEnemies()
  const count = Math.min(roundNumber + 1, 10)
  const positions = [-10, -5, 0, 5, 10]
  for (let i = 0; i < count; i++) {
    const id = nextEnemyId++
    const variant = (roundNumber + i - 1) % enemyPalette.length
    const root = createEnemyModel(id, variant)
    root.position.set(positions[i % positions.length], 0.8, 13 + Math.floor(i / positions.length) * 3)
    const head = MeshBuilder.CreateSphere(`enemy-head-${id}`, { diameter: 0.34, segments: 12 }, scene)
    head.parent = root
    head.position.y = 0.69
    head.material = headMaterials[variant]
    head.metadata = { enemyId: id, headshot: true }
    enemies.push({ id, root, head, health: 100, cooldown: random(0.7, 1.7), alive: true })
  }
}

function beginBuyPhase() {
  phase = 'buy'
  playing = true
  paused = false
  buyTime = 15
  muzzleFlashRemaining = 0
  hitMarkerRemaining = 0
  combatEffects.clear()
  health = 100
  playerJump.reset()
  playerStance.reset()
  resetGameplayInput()
  camera.position.set(playerStart.x, playerJump.height, playerStart.z)
  camera.rotation.x = 0
  clearEnemies()
  for (const id of [inventory[1], inventory[2]]) {
    if (id && id !== 'melee') {
      ammo[id] = { magazine: weapons[id].magazine, reserve: weapons[id].reserve }
      spreadHeat[id] = 0
    }
  }
  closeShop(false)
  pausePanel.style.display = 'none'
  setBanner('Buy gear, then start the round')
  refreshHud()
}

function startRound() {
  if (phase !== 'buy') return
  closeShop(false)
  paused = false
  phase = 'active'
  spawnEnemies()
  setBanner(`ROUND ${roundNumber} · eliminate all hostiles`)
  refreshHud()
}

function finishRound(won: boolean) {
  if (phase !== 'active') return
  phase = 'result'
  resultTime = 7
  lastRoundWon = won
  credits += won ? 500 : 300
  clearEnemies()
  setBanner(won ? `ROUND ${roundNumber} WON · +$500` : `ROUND ${roundNumber} LOST · +$300`)
  refreshHud()
}

function reload() {
  if (!playing || phase !== 'active' || reloadUntil > performance.now()) return
  const weaponId = inventory[selectedSlot]
  if (!weaponId || weaponId === 'melee') return
  const clip = ammo[weaponId]
  const weapon = weapons[weaponId]
  if (clip.magazine === weapon.magazine || clip.reserve <= 0) return
  reloadUntil = performance.now() + 1050
  setBanner('Reloading')
}

function damageAtDistance(weapon: Weapon, headshot: boolean, distance: number) {
  const baseDamage = headshot ? weapon.headDamage : weapon.bodyDamage
  const range = weapon.falloffEnd - weapon.falloffStart
  const falloff = range > 0
    ? Math.max(0, Math.min(1, (distance - weapon.falloffStart) / range))
    : 0
  const multiplier = 1 - falloff * (1 - weapon.minDamageScale)
  return Math.max(1, Math.round(baseDamage * multiplier))
}

function applyWeaponHit(mesh: AbstractMesh, point: Vector3 | null, weapon: Weapon, origin: Vector3) {
  const enemyId = mesh.metadata?.enemyId
  if (typeof enemyId !== 'number') return
  const enemy = enemies.find((candidate) => candidate.id === enemyId && candidate.alive)
  if (!enemy) return

  const headshot = mesh.metadata?.headshot === true
  const distance = point ? Vector3.Distance(origin, point) : Vector3.Distance(origin, enemy.root.position)
  const damage = damageAtDistance(weapon, headshot, distance)
  enemy.health -= damage
  hitMarkerRemaining = .16
  get('hit-marker').classList.toggle('is-headshot', headshot)
  if (enemy.health <= 0) {
    enemy.alive = false
    enemy.root.setEnabled(false)
    credits += 150
    setBanner(`${headshot ? 'HEADSHOT' : 'ELIMINATED'} · ${weapon.name} · ${Math.round(distance)}M · ${damage} DMG · +$150`)
    if (enemies.every((candidate) => !candidate.alive)) finishRound(true)
  } else {
    setBanner(`${headshot ? 'HEADSHOT' : 'HIT'} · ${weapon.name} · ${Math.round(distance)}M · ${damage} DMG`)
  }
}

function makeBulletRay(weapon: Weapon, pelletIndex = 0) {
  if (weapon.id === 'melee') throw new Error('Melee attacks do not use bullet spread')
  const forward = camera.getForwardRay(100).direction.normalize()
  const right = Vector3.Cross(Vector3.Up(), forward).normalize()
  const up = Vector3.Cross(forward, right).normalize()
  const moving =
    Math.hypot(move.x, move.z) > 0.1 ||
    keys.has('KeyW') || keys.has('KeyA') || keys.has('KeyS') || keys.has('KeyD')
  const heat = spreadHeat[weapon.id]
  const spread =
    (weapon.baseSpread + (moving ? weapon.moveSpread : 0)) * (playerStance.active && playerJump.grounded ? 0.72 : 1) +
    (playerJump.grounded ? 0 : weapon.airSpread) +
    heat
  const angle = random(0, Math.PI * 2)
  const radius = Math.sqrt(random(0, 1)) * spread * (weapon.category === 'SHOTGUN' ? 3.5 : 1)
  const direction = forward
    .add(right.scale(Math.cos(angle) * radius))
    .add(up.scale(Math.sin(angle) * radius))
    .normalize()
  if (pelletIndex === 0) {
    spreadHeat[weapon.id] = Math.min(weapon.maxSpread, heat + weapon.spreadPerShot)
  }
  return new Ray(camera.position.clone(), direction, 100)
}

function shoot() {
  if (!gameplayInputAllowed() || phase !== 'active') return
  const weaponId = inventory[selectedSlot]
  if (!weaponId) {
    setBanner('PRIMARY SLOT EMPTY · BUY A WEAPON IN THE SHOP')
    return
  }
  const weapon = weapons[weaponId]
  if (weaponId !== 'melee' && reloadUntil > performance.now()) return
  const now = performance.now()
  if (now - lastShotAt < weapon.fireDelay * 1000) return
  lastShotAt = now
  recoil = 1

  if (weaponId === 'melee') {
    meleeSwingRemaining = 0.22
    const ray = camera.getForwardRay(weapon.meleeRange)
    const hit = scene.pickWithRay(ray, (mesh) => mesh.isPickable)
    const mesh = hit?.pickedMesh
    if (hit?.hit && mesh) applyWeaponHit(mesh, hit.pickedPoint, weapon, ray.origin)
    else setBanner('MELEE SWING · OUT OF RANGE')
    return
  }

  const clip = ammo[weaponId]
  if (clip.magazine <= 0) {
    reload()
    return
  }
  clip.magazine--
  muzzleFlashRemaining = .055
  gunModels[weaponId].position.z = .69
  for (let pellet = 0; pellet < (weapon.pellets ?? 1); pellet++) {
    const ray = makeBulletRay(weapon, pellet)
    const hit = scene.pickWithRay(ray, (mesh) => mesh.isPickable)
    const tracerEnd = hit?.pickedPoint ?? ray.origin.add(ray.direction.scale(35))
    const tracerDistance = Vector3.Distance(ray.origin, tracerEnd)
    if (pellet === 0) {
      createTracer(
        ray.origin.add(ray.direction.scale(0.65)),
        tracerEnd,
        weapon.tracerColor,
        Math.min(220, 90 + tracerDistance * 2.2),
      )
    }
    const mesh = hit?.pickedMesh
    if (hit?.hit && mesh) {
      if (hit.pickedPoint && pellet === 0) combatEffects.impact(hit.pickedPoint, hit.getNormal(true), mesh.metadata?.mapBlock === true)
      applyWeaponHit(mesh, hit.pickedPoint, weapon, ray.origin)
    }
  }
}

function canEnemySeePlayer(enemy: Enemy, distance: number) {
  const origin = enemy.root.position.add(new Vector3(0, 0.45, 0))
  const target = camera.position.add(new Vector3(0, -0.25, 0))
  const direction = target.subtract(origin).normalize()
  const ray = new Ray(origin, direction, distance)
  const hit = scene.pickWithRay(ray, (mesh) => mesh.metadata?.mapBlock === true)
  return !hit?.hit
}

function updateEnemies(dt: number) {
  for (const enemy of enemies) {
    if (!enemy.alive) continue
    const dx = camera.position.x - enemy.root.position.x
    const dz = camera.position.z - enemy.root.position.z
    const distance = Math.hypot(dx, dz)
    const oldX = enemy.root.position.x
    const oldZ = enemy.root.position.z
    if (distance > 8.5) {
      const speed = 1.75 + Math.min(roundNumber * 0.06, 0.5)
      const moved = moveOnMap(
        enemy.root.position.x, enemy.root.position.z,
        (dx / distance) * speed * dt, (dz / distance) * speed * dt, 0.38,
      )
      enemy.root.position.x = moved.x
      enemy.root.position.z = moved.z
    }
    // Characters are modeled facing -Z, so turn the front of the rig toward the player.
    enemy.root.rotation.y = Math.atan2(-dx, -dz)
    const rig = enemy.root.metadata
    const walking = Math.hypot(enemy.root.position.x - oldX, enemy.root.position.z - oldZ) > .001
    rig.walkPhase += dt * (walking ? 8 : 2)
    const stride = walking ? Math.sin(rig.walkPhase) * .42 : 0
    rig.legs[0].rotation.x = stride
    rig.legs[1].rotation.x = -stride
    enemy.root.position.y = .8 + Math.sin(rig.walkPhase * 2) * (walking ? .018 : .006)
    rig.flashTime = Math.max(0, rig.flashTime - dt)
    rig.flash.setEnabled(rig.flashTime > 0)
    enemy.cooldown -= dt
    if (distance < 22 && enemy.cooldown <= 0 && canEnemySeePlayer(enemy, distance)) {
      rig.flashTime = .08
      rig.flash.setEnabled(true)
      const damage = random(7, 12)
      const shotOrigin = enemy.root.position.add(new Vector3(0, 0.45, 0))
      const shotTarget = camera.position.add(new Vector3(0, -0.25, 0))
      createTracer(shotOrigin, shotTarget, new Color3(1, 0.19, 0.24))
      health -= damage
      showDamage(enemy.root.position, damage)
      enemy.cooldown = random(1.05, 1.55)
      if (health <= 0) {
        health = 0
        finishRound(false)
        return
      }
    }
  }
}

if (isTouch) get('mobile-controls').style.display = 'block'

const keys = new Set<string>()
const move = { x: 0, z: 0 }
const joystickBase = get('joystick-base')
const joystickKnob = get('joystick-knob')
let moveId: number | null = null
let lookId: number | null = null
let moveOriginX = 0
let moveOriginY = 0
let lastLookX = 0
let lastLookY = 0
let fireInterval: number | undefined
let firePointerId: number | null = null

function gameplayInputAllowed() {
  return playing && !paused && (phase === 'buy' || phase === 'active') &&
    shopPanel.style.display !== 'flex' && pausePanel.style.display !== 'flex' &&
    get('settings-panel').style.display !== 'flex' && !document.getElementById('mobile-layout-editor')
}

function requestJump() {
  playerJump.request(gameplayInputAllowed())
}

function resetGameplayInput() {
  keys.clear()
  playerStance.toggled = false
  move.x = 0
  move.z = 0
  moveId = null
  lookId = null
  joystickBase.style.display = 'none'
  joystickKnob.style.display = 'none'
  stopFiring()
}

function look(dx: number, dy: number) {
  const sensitivity = 0.0032 * settings.sens
  camera.rotation.y += dx * sensitivity
  camera.rotation.x = Math.max(
    -1.38,
    Math.min(1.38, camera.rotation.x + dy * sensitivity * (settings.invertY ? -1 : 1)),
  )
}

function releasePointer(e: PointerEvent) {
  if (e.pointerId === moveId) {
    moveId = null
    move.x = 0
    move.z = 0
    joystickBase.style.display = 'none'
    joystickKnob.style.display = 'none'
  }
  if (e.pointerId === lookId) lookId = null
}

canvas.addEventListener('pointerdown', (event) => {
  if (!gameplayInputAllowed()) return
  if (event.pointerType === 'touch') {
    canvas.setPointerCapture(event.pointerId)
    if (event.clientX < window.innerWidth * 0.48 && moveId === null) {
      moveId = event.pointerId
      moveOriginX = event.clientX
      moveOriginY = event.clientY
      joystickBase.style.cssText += `;display:block;left:${moveOriginX}px;top:${moveOriginY}px`
      joystickKnob.style.cssText += `;display:block;left:${moveOriginX}px;top:${moveOriginY}px`
    } else if (lookId === null) {
      lookId = event.pointerId
      lastLookX = event.clientX
      lastLookY = event.clientY
    }
  } else if (document.pointerLockElement === canvas) {
    if (event.button === 0) startFiring(event.pointerId)
  } else if (playing) {
    requestMouseLock()
  }
})

canvas.addEventListener('pointermove', (event) => {
  if (!gameplayInputAllowed()) return
  if (event.pointerType === 'touch') {
    if (event.pointerId === moveId) {
      let dx = event.clientX - moveOriginX
      let dy = event.clientY - moveOriginY
      const length = Math.hypot(dx, dy)
      const limit = 58
      if (length > limit) { dx = (dx / length) * limit; dy = (dy / length) * limit }
      move.x = dx / limit
      move.z = -dy / limit
      joystickKnob.style.left = `${moveOriginX + dx}px`
      joystickKnob.style.top = `${moveOriginY + dy}px`
    } else if (event.pointerId === lookId) {
      look(event.clientX - lastLookX, event.clientY - lastLookY)
      lastLookX = event.clientX
      lastLookY = event.clientY
    }
  } else if (document.pointerLockElement === canvas) {
    look(event.movementX, event.movementY)
  }
})
canvas.addEventListener('pointerup', releasePointer)
canvas.addEventListener('pointercancel', releasePointer)
canvas.addEventListener('contextmenu', (event) => event.preventDefault())

window.addEventListener('keydown', (event) => {
  if (document.getElementById('mobile-layout-editor')) return
  if (
    event.code !== 'Escape' && (
      event.target instanceof HTMLInputElement ||
      event.target instanceof HTMLTextAreaElement ||
      event.target instanceof HTMLSelectElement
    )
  ) return
  if (event.code === 'Escape') {
    if (get('settings-panel').style.display === 'flex') return
    event.preventDefault()
    if (accountPanel.style.display === 'flex') accountPanel.style.display = 'none'
    else if (shopPanel.style.display === 'flex') closeShop()
    else if (pausePanel.style.display === 'flex') resumeGame()
    else pauseGame()
    event.stopImmediatePropagation()
    return
  }
  if (get('settings-panel').style.display === 'flex') return
  if (shopPanel.style.display === 'flex') {
    if (event.code === 'KeyB') {
      event.preventDefault()
      if (!event.repeat) closeShop()
    }
    if (event.code === 'Tab') {
      const controls = [...shopPanel.querySelectorAll<HTMLElement>('button, [tabindex="0"]')]
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    return
  }
  if (event.code === settings.lockKey) {
    event.preventDefault()
    toggleMouseLock()
    return
  }
  if (event.code === 'KeyC' && gameplayInputAllowed()) {
    event.preventDefault()
    if (!event.repeat) playerStance.toggle(true)
    return
  }
  if ((event.code === 'ControlLeft' || event.code === 'ControlRight') && gameplayInputAllowed()) event.preventDefault()
  if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault()
  if (event.code === 'Space') {
    if (!event.repeat) requestJump()
    return
  }
  if (event.repeat) return
  if (gameplayInputAllowed()) keys.add(event.code)
  if (event.code === 'KeyB') shopPanel.style.display === 'flex' ? closeShop() : openShop()
  if (event.code === 'KeyR') reload()
  if (/^Digit[1-3]$/.test(event.code)) {
    const slot = Number(event.code.slice(-1))
    if (slot === 1 || slot === 2 || slot === 3) selectSlot(slot)
  }
}, true)
window.addEventListener('keyup', (event) => keys.delete(event.code))
window.addEventListener('blur', resetGameplayInput)
document.addEventListener('visibilitychange', () => { if (document.hidden) resetGameplayInput() })
window.addEventListener('wheel', (event) => {
  if (
    !playing || paused || shopPanel.style.display === 'flex' ||
    pausePanel.style.display === 'flex' || accountPanel.style.display === 'flex' ||
    get('settings-panel').style.display === 'flex'
  ) return
  event.preventDefault()
  cycleSlot(event.deltaY > 0 ? 1 : -1)
}, { passive: false })

function selectMap(mapId: MapId) {
  selectedMap = mapId
  buildMap(mapId)
  for (const card of document.querySelectorAll<HTMLButtonElement>('.map-card')) {
    const selected = card.dataset.map === mapId
    card.classList.toggle('selected', selected)
    card.setAttribute('aria-pressed', String(selected))
  }
  const map = maps[mapId]
  get('selected-map-name').textContent = map.name
  get('deploy-map-name').textContent = map.name
  get('map-description').textContent = map.description
  get('preview-region').textContent = map.region
  get('map-preview').setAttribute('data-map', mapId)
  refreshHud()
}

for (const card of document.querySelectorAll<HTMLButtonElement>('.map-card')) {
  card.addEventListener('click', () => {
    const mapId = card.dataset.map
    if (mapId === 'foundry' || mapId === 'dustline' || mapId === 'relay') selectMap(mapId)
  })
}

profileButton.addEventListener('click', () => {
  callsignInput.value = callsign
  accountPanel.style.display = 'flex'
  callsignInput.focus()
})
get('close-account').addEventListener('click', () => { accountPanel.style.display = 'none' })
accountPanel.addEventListener('pointerdown', (event) => {
  if (event.target === accountPanel) accountPanel.style.display = 'none'
})
accountForm.addEventListener('submit', (event) => {
  event.preventDefault()
  const nextCallsign = callsignInput.value.trim()
  if (!/^[A-Za-z0-9_-]{2,16}$/.test(nextCallsign)) {
    accountStatus.textContent = 'Use 2–16 letters, numbers, dashes, or underscores.'
    callsignInput.focus()
    return
  }
  try {
    localStorage.setItem(CALLSIGN_KEY, nextCallsign)
  } catch (error) {
    console.error('Could not save the local pilot profile', error)
    accountStatus.textContent = 'Could not save your profile in this browser.'
    return
  }
  callsign = nextCallsign
  refreshProfile()
  accountStatus.textContent = 'Profile saved on this device.'
  accountPanel.style.display = 'none'
})

get('play-button').addEventListener('click', () => {
  accountPanel.style.display = 'none'
  overlay.style.display = 'none'
  beginBuyPhase()
})
get('home-button').addEventListener('click', () => {
  document.exitPointerLock()
  clearEnemies()
  closeShop(false)
  accountPanel.style.display = 'none'
  pausePanel.style.display = 'none'
  playing = false
  paused = false
  restoreLockAfterPause = false
  phase = 'ready'
  playerJump.reset()
  playerStance.reset()
  resetGameplayInput()
  camera.position.set(playerStart.x, playerJump.height, playerStart.z)
  camera.rotation.set(0, 0, 0)
  overlay.style.display = 'flex'
  refreshHud()
})
for (const slot of [1, 2, 3] as const) {
  get<HTMLButtonElement>(`slot-${slot}`).addEventListener('click', () => selectSlot(slot))
}
roundButton.addEventListener('click', startRound)
lockButton.addEventListener('click', toggleMouseLock)
get('shop-button').addEventListener('click', openShop)
get('close-shop').addEventListener('click', () => closeShop())
get('shop-ready').addEventListener('click', () => {
  if (phase === 'buy') startRound()
  else closeShop()
})
get('resume-button').addEventListener('click', resumeGame)
get('pause-shop-button').addEventListener('click', openShop)
get('pause-shop-button').style.display = 'none'
shopPanel.addEventListener('pointerdown', (event) => {
  if (event.target === shopPanel) closeShop()
})

const fireButton = get<HTMLButtonElement>('fire-button')
const stopFiring = () => {
  firePointerId = null
  if (fireInterval !== undefined) {
    clearInterval(fireInterval)
    fireInterval = undefined
  }
}
function startFiring(pointerId: number) {
  if (!gameplayInputAllowed()) return
  stopFiring()
  firePointerId = pointerId
  shoot()
  const weaponId = inventory[selectedSlot]
  if (!weaponId || !weapons[weaponId].automatic) return
  fireInterval = window.setInterval(shoot, 25)
}
fireButton.addEventListener('pointerdown', (event) => {
  event.preventDefault()
  startFiring(event.pointerId)
  if (event.isTrusted) fireButton.setPointerCapture(event.pointerId)
})
const releaseFirePointer = (event: PointerEvent) => {
  if (event.pointerId === firePointerId) stopFiring()
}
fireButton.addEventListener('lostpointercapture', releaseFirePointer)
window.addEventListener('pointerup', releaseFirePointer)
window.addEventListener('pointercancel', releaseFirePointer)
window.addEventListener('blur', stopFiring)
const jumpButton = get<HTMLButtonElement>('jump-button')
jumpButton.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return
  event.preventDefault()
  requestJump()
})
// Keyboard activation and assistive technology synthesize clicks without a pointer.
jumpButton.addEventListener('click', (event) => { if (event.detail === 0) requestJump() })
jumpButton.addEventListener('contextmenu', (event) => event.preventDefault())
const crouchButton = get<HTMLButtonElement>('crouch-button')
crouchButton.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return
  event.preventDefault()
  playerStance.toggle(gameplayInputAllowed())
})
crouchButton.addEventListener('click', (event) => {
  if (event.detail === 0) playerStance.toggle(gameplayInputAllowed())
})
crouchButton.addEventListener('contextmenu', (event) => event.preventDefault())
get('reload-button').addEventListener('pointerdown', (event) => { event.preventDefault(); reload() })

let hudTime = 0
scene.onBeforeRenderObservable.add(() => {
  const dt = Math.min(engine.getDeltaTime() / 1000, 0.05)
  if (!paused) visualTime += dt
  movementIntensity = 0
  if (!paused && !document.hidden) worldDetails?.update(dt)
  if (playing && !paused && phase !== 'result' && phase !== 'ready') {
    if (!gameplayInputAllowed()) resetGameplayInput()
    let mx = move.x
    let mz = move.z
    if (keys.has('KeyW') || keys.has('ArrowUp')) mz += 1
    if (keys.has('KeyS') || keys.has('ArrowDown')) mz -= 1
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1
    const length = Math.hypot(mx, mz)
    if (length > 1) { mx /= length; mz /= length }
    playerStance.update(dt, keys.has('ControlLeft') || keys.has('ControlRight'), gameplayInputAllowed())
    const sprinting = !playerStance.active && (keys.has('ShiftLeft') || keys.has('ShiftRight'))
    const speed = (sprinting ? 8.2 : 5.7) * playerStance.speedMultiplier
    const sin = Math.sin(camera.rotation.y)
    const cos = Math.cos(camera.rotation.y)
    const dx = (sin * mz + cos * mx) * speed * dt
    const dz = (cos * mz - sin * mx) * speed * dt
    movementIntensity = Math.min(1, length) * (playerStance.active ? .5 : 1)
    const moved = moveOnMap(camera.position.x, camera.position.z, dx, dz, 0.38)
    camera.position.x = Math.max(-23.8, Math.min(23.8, moved.x))
    camera.position.z = Math.max(-18.8, Math.min(18.8, moved.z))

    playerJump.update(dt)
    camera.position.y = playerJump.height - playerStance.eyeOffset
    if (phase === 'active') updateEnemies(dt)
    if (phase === 'buy') {
      buyTime -= dt
      if (buyTime <= 0) startRound()
    }
    if (reloadUntil > 0 && performance.now() >= reloadUntil) {
      const weaponId = inventory[selectedSlot]
      if (weaponId && weaponId !== 'melee') {
        const clip = ammo[weaponId]
        const needed = weapons[weaponId].magazine - clip.magazine
        const loaded = Math.min(needed, clip.reserve)
        clip.magazine += loaded
        clip.reserve -= loaded
      }
      reloadUntil = 0
    }
    for (const id of firearmIds) {
      spreadHeat[id] = Math.max(0, spreadHeat[id] - weapons[id].spreadRecovery * dt)
    }
  }
  if (phase === 'result' && !paused) {
    resultTime -= dt
    if (resultTime <= 0) {
      roundNumber++
      beginBuyPhase()
    }
  }
  recoil = Math.max(0, recoil - dt * 12)
  muzzleFlashRemaining = Math.max(0, muzzleFlashRemaining - dt)
  if (!paused) combatEffects.update(dt)
  hitMarkerRemaining = Math.max(0, hitMarkerRemaining - dt)
  get('hit-marker').style.opacity = hitMarkerRemaining > 0 && phase === 'active' ? '1' : '0'
  const equippedWeapon = inventory[selectedSlot]
  if (equippedWeapon && equippedWeapon !== 'melee') {
    const model = gunModels[equippedWeapon]
    const reloading = reloadUntil > performance.now()
    model.position.z = .8 - recoil * .11
    model.position.y = model.metadata.restY + Math.sin(visualTime * 9) * .008 * movementIntensity - (reloading ? .08 : 0)
    model.rotation.x = -recoil * .075 + (reloading ? -.3 : 0)
    model.rotation.z = Math.sin(visualTime * 4.5) * .013 * movementIntensity + (reloading ? -.23 : 0)
    model.metadata.flash.setEnabled(muzzleFlashRemaining > 0 && !reloading && playing && phase === 'active')
  }
  if (meleeSwingRemaining > 0) {
    meleeSwingRemaining = Math.max(0, meleeSwingRemaining - dt)
    knifeBlade.rotation.y = Math.sin((0.22 - meleeSwingRemaining) / 0.22 * Math.PI) * 0.7
  } else {
    knifeBlade.rotation.y = 0
  }
  hudTime += dt
  if (hudTime >= 0.12) {
    hudTime = 0
    refreshHud()
  }
})

engine.runRenderLoop(() => scene.render())
window.addEventListener('resize', () => engine.resize())
