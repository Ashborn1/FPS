export const settings = { sens: 1, invertY: false, fov: 75, lockKey: 'AltLeft' }

const MOBILE_LAYOUT_KEY = 'fps-mobile-control-layout'
type MobileControlId = 'fire-button' | 'jump-button' | 'reload-button' | 'crouch-button'
type MobileControlPlacement = { x: number; y: number; scale: number }
type MobileControlLayout = Record<MobileControlId, MobileControlPlacement>

const MOBILE_CONTROL_IDS: MobileControlId[] = ['fire-button', 'jump-button', 'reload-button', 'crouch-button']
const MOBILE_CONTROL_LABELS: Record<MobileControlId, string> = {
  'fire-button': 'FIRE',
  'jump-button': 'JUMP',
  'reload-button': 'RELOAD',
  'crouch-button': 'CROUCH',
}
const MOBILE_CONTROL_SIZES: Record<MobileControlId, number> = {
  'fire-button': 94,
  'jump-button': 76,
  'reload-button': 58,
  'crouch-button': 64,
}

function defaultMobileLayout(): MobileControlLayout {
  return {
    'fire-button': { x: 0.84, y: 0.88, scale: 1 },
    'jump-button': { x: 0.62, y: 0.89, scale: 1 },
    'reload-button': { x: 0.86, y: 0.75, scale: 1 },
    'crouch-button': { x: 0.62, y: 0.69, scale: 1 },
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

function loadMobileLayout(): MobileControlLayout {
  const defaults = defaultMobileLayout()
  try {
    const raw = localStorage.getItem(MOBILE_LAYOUT_KEY)
    if (!raw) return defaults
    const saved: unknown = JSON.parse(raw)
    if (typeof saved !== 'object' || saved === null) return defaults
    const entries = saved as Record<string, unknown>
    for (const id of MOBILE_CONTROL_IDS) {
      const placement = entries[id]
      if (typeof placement !== 'object' || placement === null) continue
      const values = placement as Record<string, unknown>
      const current = defaults[id]
      defaults[id] = {
        x: typeof values.x === 'number' && Number.isFinite(values.x) ? clamp(values.x, 0, 1) : current.x,
        y: typeof values.y === 'number' && Number.isFinite(values.y) ? clamp(values.y, 0, 1) : current.y,
        scale: typeof values.scale === 'number' && Number.isFinite(values.scale)
          ? clamp(values.scale, 0.7, 1.5)
          : current.scale,
      }
    }
  } catch {
    return defaults
  }
  return defaults
}

let mobileLayout = loadMobileLayout()

export function applyMobileControlLayout() {
  for (const id of MOBILE_CONTROL_IDS) {
    const button = document.getElementById(id)
    if (!(button instanceof HTMLElement)) continue
    const placement = mobileLayout[id]
    button.style.setProperty('--mobile-control-x', `${placement.x * 100}%`)
    button.style.setProperty('--mobile-control-y', `${placement.y * 100}%`)
    button.style.setProperty('--mobile-control-scale', String(placement.scale))
  }
}

const KEY = 'fps-settings'
try {
  const saved = localStorage.getItem(KEY)
  if (saved) Object.assign(settings, JSON.parse(saved))
} catch { /* ignore */ }
if (typeof settings.lockKey !== 'string' || !settings.lockKey) settings.lockKey = 'AltLeft'

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(settings)) } catch { /* ignore */ }
}

function toast(msg: string) {
  const t = document.createElement('div')
  t.textContent = msg
  t.style.cssText =
    'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:rgba(0,0,0,.85);color:#fff;font:15px sans-serif;padding:10px 14px;border-radius:8px;z-index:30;max-width:80vw;text-align:center'
  document.body.appendChild(t)
  setTimeout(() => t.remove(), 3500)
}

function makeBtn(label: string, right: number) {
  const b = document.createElement('button')
  b.textContent = label
  b.style.cssText = `position:fixed;top:10px;right:${right}px;width:44px;height:44px;border-radius:10px;border:2px solid rgba(255,255,255,.5);background:rgba(0,0,0,.4);color:#fff;font-size:22px;z-index:10;touch-action:manipulation`
  document.body.appendChild(b)
  return b
}

async function toggleFullscreen() {
  if (document.fullscreenElement) {
    await document.exitFullscreen()
    return
  }
  const root: any = document.documentElement
  const req = root.requestFullscreen || root.webkitRequestFullscreen
  if (!req) {
    toast('Fullscreen is not supported here. On iPhone: tap Share, then Add to Home Screen.')
    return
  }
  try {
    await req.call(root)
    try { await (screen.orientation as any).lock?.('landscape') } catch { /* ignore */ }
  } catch {
    toast('Fullscreen was blocked by the browser.')
  }
}

export function initMenu(onChange: () => void) {
  const gear = makeBtn('⚙', 12)
  const full = makeBtn('⛶', 64)

  const panel = document.createElement('div')
  panel.id = 'settings-panel'
  panel.style.cssText =
    'position:fixed;inset:0;background:rgba(0,0,0,.7);display:none;align-items:center;justify-content:center;z-index:20;font:16px sans-serif;color:#fff'
  panel.innerHTML = `
    <div style="background:#1b1f27;padding:20px;border-radius:12px;width:min(340px,86vw);max-height:90vh;overflow:auto">
      <h3 style="margin:0 0 14px">Settings</h3>
      <label style="display:block;margin-bottom:14px">Look sensitivity: <b id="sensV"></b>
        <input id="sens" type="range" min="0.3" max="3" step="0.1" style="width:100%"></label>
      <label style="display:block;margin-bottom:14px">Field of view: <b id="fovV"></b>
        <input id="fov" type="range" min="60" max="110" step="1" style="width:100%"></label>
      <label style="display:block;margin-bottom:18px"><input id="inv" type="checkbox"> Invert Y (look up/down)</label>
      <label style="display:block;margin-bottom:18px">Toggle mouse lock
        <button id="lockKey" type="button" style="display:block;width:100%;margin-top:6px;padding:10px;border-radius:8px;border:1px solid #667;color:#fff;background:#252d38">Alt Left</button>
      </label>
      <button id="editMobileLayout" type="button">CUSTOMIZE TOUCH CONTROLS</button>
      <p class="settings-note">Drag Fire, Jump, Crouch, and Reload into place. Layout is saved on this device.</p>
      <button id="close" style="width:100%;padding:12px;font-size:16px;border-radius:8px;border:0;background:#3b82f6;color:#fff">Close</button>
    </div>`
  document.body.appendChild(panel)

  const sens = panel.querySelector('#sens') as HTMLInputElement
  const fov = panel.querySelector('#fov') as HTMLInputElement
  const inv = panel.querySelector('#inv') as HTMLInputElement
  const sensV = panel.querySelector('#sensV') as HTMLElement
  const fovV = panel.querySelector('#fovV') as HTMLElement
  const lockKey = panel.querySelector('#lockKey') as HTMLButtonElement
  const editMobileLayoutButton = panel.querySelector('#editMobileLayout') as HTMLButtonElement
  let listeningForLockKey = false
  let activeEditor: HTMLDivElement | null = null
  let handleEditorResize: () => void = () => {}

  function keyLabel(code: string) {
    if (code === 'AltLeft') return 'Alt Left'
    if (code === 'AltRight') return 'Alt Right'
    if (code.startsWith('Key')) return code.slice(3)
    if (code.startsWith('Digit')) return code.slice(5)
    return code
  }

  function refresh() {
    sens.value = String(settings.sens)
    fov.value = String(settings.fov)
    inv.checked = settings.invertY
    sensV.textContent = settings.sens.toFixed(1)
    fovV.textContent = String(settings.fov)
    lockKey.textContent = keyLabel(settings.lockKey)
  }
  refresh()

  function closeLayoutEditor() {
    if (!activeEditor) return
    activeEditor.remove()
    activeEditor = null
    window.removeEventListener('keydown', handleEditorKeydown, true)
    window.removeEventListener('resize', handleEditorResize)
    panel.style.display = 'flex'
  }

  function handleEditorKeydown(event: KeyboardEvent) {
    if (!activeEditor) return
    if (event.code === 'Escape') {
      event.preventDefault()
      event.stopImmediatePropagation()
      closeLayoutEditor()
      return
    }
    if (event.code === 'Tab') return
    if (event.target instanceof HTMLInputElement && event.target.type === 'range' && event.code.startsWith('Arrow')) {
      event.stopImmediatePropagation()
      return
    }
    event.preventDefault()
    event.stopImmediatePropagation()
  }

  function openLayoutEditor() {
    if (activeEditor) return
    const draft: MobileControlLayout = {
      'fire-button': { ...mobileLayout['fire-button'] },
      'jump-button': { ...mobileLayout['jump-button'] },
      'reload-button': { ...mobileLayout['reload-button'] },
      'crouch-button': { ...mobileLayout['crouch-button'] },
    }
    const editor = document.createElement('div')
    editor.id = 'mobile-layout-editor'
    editor.setAttribute('role', 'dialog')
    editor.setAttribute('aria-modal', 'true')
    editor.setAttribute('aria-labelledby', 'mobile-layout-title')
    editor.innerHTML = `
      <section class="mobile-layout-toolbar">
        <div class="mobile-layout-heading">
          <span class="mobile-layout-eyebrow">TOUCH HUD</span>
          <h2 id="mobile-layout-title">Arrange your controls</h2>
          <p>Drag buttons to move them. Select one to change its size.</p>
        </div>
        <label class="mobile-layout-size">
          <span><span id="mobile-layout-selected">Fire</span> size</span>
          <input id="mobile-layout-size" type="range" min="0.7" max="1.5" step="0.05" value="1">
        </label>
        <div class="mobile-layout-actions">
          <button type="button" id="mobile-layout-reset">RESET</button>
          <button type="button" id="mobile-layout-cancel">CANCEL</button>
          <button type="button" id="mobile-layout-save">SAVE LAYOUT</button>
        </div>
      </section>`
    document.body.appendChild(editor)
    activeEditor = editor

    const sizeInput = editor.querySelector<HTMLInputElement>('#mobile-layout-size')!
    const selectedLabel = editor.querySelector<HTMLElement>('#mobile-layout-selected')!
    const controlButtons = new Map<MobileControlId, HTMLButtonElement>()
    let selectedControl: MobileControlId = 'fire-button'

    const constrainPosition = (id: MobileControlId, x: number, y: number) => {
      const diameter = MOBILE_CONTROL_SIZES[id] * draft[id].scale
      const minX = Math.min(0.48, (diameter / 2 + 8) / Math.max(window.innerWidth, 1))
      const minY = Math.min(0.48, (diameter / 2 + 8) / Math.max(window.innerHeight, 1))
      return {
        x: clamp(x, minX, 1 - minX),
        y: clamp(y, minY, 1 - minY),
      }
    }

    function renderControls() {
      for (const id of MOBILE_CONTROL_IDS) {
        const button = controlButtons.get(id)
        if (!button) continue
        const placement = draft[id]
        button.style.left = `${placement.x * 100}%`
        button.style.top = `${placement.y * 100}%`
        button.style.width = `${MOBILE_CONTROL_SIZES[id]}px`
        button.style.height = `${MOBILE_CONTROL_SIZES[id]}px`
        button.style.transform = `translate(-50%, -50%) scale(${placement.scale})`
        button.classList.toggle('selected', id === selectedControl)
      }
      selectedLabel.textContent = MOBILE_CONTROL_LABELS[selectedControl][0] +
        MOBILE_CONTROL_LABELS[selectedControl].slice(1).toLowerCase()
      sizeInput.value = String(draft[selectedControl].scale)
    }

    handleEditorResize = () => {
      for (const id of MOBILE_CONTROL_IDS) {
        const point = constrainPosition(id, draft[id].x, draft[id].y)
        draft[id].x = point.x
        draft[id].y = point.y
      }
      renderControls()
    }

    for (const id of MOBILE_CONTROL_IDS) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'mobile-layout-control'
      button.dataset.control = id
      button.textContent = MOBILE_CONTROL_LABELS[id]
      button.setAttribute('aria-label', `Drag ${MOBILE_CONTROL_LABELS[id].toLowerCase()} button`)
      controlButtons.set(id, button)
      editor.appendChild(button)

      let grabOffsetX = 0
      let grabOffsetY = 0
      button.addEventListener('pointerdown', (event) => {
        event.preventDefault()
        selectedControl = id
        const rect = button.getBoundingClientRect()
        grabOffsetX = event.clientX - (rect.left + rect.width / 2)
        grabOffsetY = event.clientY - (rect.top + rect.height / 2)
        button.setPointerCapture(event.pointerId)
        renderControls()
      })
      button.addEventListener('pointermove', (event) => {
        if (!button.hasPointerCapture(event.pointerId)) return
        const point = constrainPosition(
          id,
          (event.clientX - grabOffsetX) / Math.max(window.innerWidth, 1),
          (event.clientY - grabOffsetY) / Math.max(window.innerHeight, 1),
        )
        draft[id].x = point.x
        draft[id].y = point.y
        renderControls()
      })
    }

    sizeInput.addEventListener('input', () => {
      draft[selectedControl].scale = clamp(Number(sizeInput.value), 0.7, 1.5)
      const point = constrainPosition(selectedControl, draft[selectedControl].x, draft[selectedControl].y)
      draft[selectedControl].x = point.x
      draft[selectedControl].y = point.y
      renderControls()
    })
    editor.querySelector('#mobile-layout-reset')!.addEventListener('click', () => {
      const defaults = defaultMobileLayout()
      for (const id of MOBILE_CONTROL_IDS) draft[id] = defaults[id]
      renderControls()
    })
    editor.querySelector('#mobile-layout-cancel')!.addEventListener('click', closeLayoutEditor)
    editor.querySelector('#mobile-layout-save')!.addEventListener('click', () => {
      mobileLayout = {
        'fire-button': { ...draft['fire-button'] },
        'jump-button': { ...draft['jump-button'] },
        'reload-button': { ...draft['reload-button'] },
        'crouch-button': { ...draft['crouch-button'] },
      }
      try {
        localStorage.setItem(MOBILE_LAYOUT_KEY, JSON.stringify(mobileLayout))
      } catch {
        toast('Touch layout could not be saved on this device.')
      }
      applyMobileControlLayout()
      closeLayoutEditor()
    })
    window.addEventListener('keydown', handleEditorKeydown, true)
    window.addEventListener('resize', handleEditorResize)
    renderControls()
  }

  function apply() {
    settings.sens = parseFloat(sens.value)
    settings.fov = parseInt(fov.value, 10)
    settings.invertY = inv.checked
    refresh()
    save()
    onChange()
  }
  sens.addEventListener('input', apply)
  fov.addEventListener('input', apply)
  inv.addEventListener('change', apply)
  lockKey.addEventListener('click', () => {
    listeningForLockKey = true
    lockKey.textContent = 'Press a key...'
  })
  editMobileLayoutButton.addEventListener('click', () => {
    panel.style.display = 'none'
    openLayoutEditor()
  })

  window.addEventListener('keydown', (event) => {
    if (!listeningForLockKey) return
    event.preventDefault()
    event.stopImmediatePropagation()
    if (event.code === 'Escape') {
      listeningForLockKey = false
      refresh()
      return
    }
    const reserved = new Set([
      'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyB', 'KeyR', 'KeyF',
      'Space', 'Escape', 'ShiftLeft', 'ShiftRight', 'Digit1', 'Digit2', 'Digit3',
    ])
    if (reserved.has(event.code)) {
      toast('That key is already used by the game.')
      return
    }
    settings.lockKey = event.code
    listeningForLockKey = false
    save()
    refresh()
  }, true)

  function closeSettings() {
    listeningForLockKey = false
    panel.style.display = 'none'
    refresh()
  }
  gear.addEventListener('click', () => { refresh(); panel.style.display = 'flex' })
  panel.querySelector('#close')!.addEventListener('click', closeSettings)
  full.addEventListener('click', toggleFullscreen)
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && panel.style.display === 'flex') {
      closeSettings()
      e.stopImmediatePropagation()
      return
    }
    if (e.code === 'KeyF') toggleFullscreen()
  })
}