import assert from 'node:assert/strict'
import test from 'node:test'
import { PLAYER_EYE_HEIGHT, PlayerJump } from '../src/jump.ts'

test('only allowed, grounded input starts a jump', () => {
  const jump = new PlayerJump()
  assert.equal(jump.request(false), false)
  assert.equal(jump.grounded, true)
  assert.equal(jump.request(true), true)
  assert.equal(jump.request(true), false, 'no double jumping')
  jump.update(0.1)
  assert.ok(jump.height > PLAYER_EYE_HEIGHT)
})

for (const fps of [20, 30, 60, 120]) {
  test(`jump rises, lands and can jump again at ${fps} FPS`, () => {
    const jump = new PlayerJump()
    jump.request(true)
    let peak = jump.height
    for (let frame = 0; frame < fps; frame++) {
      jump.update(1 / fps)
      peak = Math.max(peak, jump.height)
    }
    assert.ok(peak > 2.5 && peak < 2.7, `unexpected apex: ${peak}`)
    assert.equal(jump.height, PLAYER_EYE_HEIGHT)
    assert.equal(jump.grounded, true)
    assert.equal(jump.request(true), true)
  })
}

test('round reset clears airborne velocity and grounded state', () => {
  const jump = new PlayerJump()
  jump.request(true)
  jump.update(0.05)
  jump.reset()
  jump.update(0.05)
  assert.equal(jump.height, PLAYER_EYE_HEIGHT)
  assert.equal(jump.grounded, true)
  assert.equal(jump.request(true), true)
})

test('zero and negative deltas do not advance motion', () => {
  const jump = new PlayerJump()
  jump.request(true)
  jump.update(0)
  jump.update(-1)
  assert.equal(jump.height, PLAYER_EYE_HEIGHT)
  assert.equal(jump.grounded, false)
})
