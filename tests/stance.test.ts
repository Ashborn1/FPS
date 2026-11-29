import assert from 'node:assert/strict'
import test from 'node:test'
import { CROUCH_EYE_DROP, CROUCH_SPEED, PlayerStance } from '../src/stance.ts'
import { PLAYER_EYE_HEIGHT, PlayerJump } from '../src/jump.ts'
import { weaponIcon, weaponLooks } from '../src/weapon-looks.ts'

function settle(stance: PlayerStance, held: boolean, allowed = true) {
  for (let i = 0; i < 90; i++) stance.update(1 / 60, held, allowed)
}

test('Ctrl hold smoothly lowers viewpoint and overrides sprint speed', () => {
  const stance = new PlayerStance()
  stance.update(1 / 60, true, true)
  assert.ok(stance.eyeOffset > 0 && stance.eyeOffset < CROUCH_EYE_DROP)
  assert.equal(stance.active, true)
  assert.equal(stance.speedMultiplier, CROUCH_SPEED)
  settle(stance, true)
  assert.equal(stance.eyeOffset, .65)
  settle(stance, false)
  assert.equal(stance.eyeOffset, 0)
  assert.equal(stance.speedMultiplier, 1)
})

test('C and touch toggle crouch until toggled off', () => {
  const stance = new PlayerStance()
  stance.toggle(true)
  settle(stance, false)
  assert.equal(stance.active, true)
  stance.toggle(true)
  settle(stance, false)
  assert.equal(stance.active, false)
})

test('menus ignore toggles and clear a previously toggled crouch', () => {
  const stance = new PlayerStance()
  stance.toggle(false)
  assert.equal(stance.toggled, false)
  stance.toggle(true)
  settle(stance, true, false)
  assert.equal(stance.active, false)
  assert.equal(stance.toggled, false)
  assert.equal(stance.eyeOffset, 0)
})

test('jump while crouching lands at the crouched height without changing jump physics', () => {
  const stance = new PlayerStance()
  const jump = new PlayerJump()
  settle(stance, true)
  jump.request(true)
  jump.update(.05)
  assert.ok(jump.height - stance.eyeOffset > PLAYER_EYE_HEIGHT - CROUCH_EYE_DROP)
  for (let i = 0; i < 90; i++) jump.update(1 / 60)
  assert.ok(Math.abs(jump.height - stance.eyeOffset - 1.05) < 1e-10)
  stance.reset()
  assert.equal(stance.eyeOffset, 0)
  assert.equal(stance.toggled, false)
})

test('all 19 firearms have different icons and valid visual profiles', () => {
  const ids = Object.keys(weaponLooks)
  assert.equal(ids.length, 19)
  assert.equal(new Set(ids.map(weaponIcon)).size, 19)
  for (const look of Object.values(weaponLooks)) {
    assert.match(look.finish, /^#[0-9a-f]{6}$/i)
    assert.match(look.accent, /^#[0-9a-f]{6}$/i)
    assert.ok(look.width > .7 && look.width < 1.3)
    assert.ok(look.length > .7 && look.length < 1.3)
  }
})
