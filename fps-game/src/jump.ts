export const PLAYER_EYE_HEIGHT = 1.7
const JUMP_SPEED = 5.2
const GRAVITY = 15

/** Shared vertical motion for keyboard and touch; independent of rendering. */
export class PlayerJump {
  height = PLAYER_EYE_HEIGHT
  grounded = true
  private velocity = 0

  request(canJump: boolean): boolean {
    if (!canJump || !this.grounded) return false
    this.velocity = JUMP_SPEED
    this.grounded = false
    return true
  }

  update(dt: number) {
    if (this.grounded || dt <= 0) return
    const step = Math.min(dt, 0.05)
    this.height += this.velocity * step - 0.5 * GRAVITY * step * step
    this.velocity -= GRAVITY * step
    if (this.height <= PLAYER_EYE_HEIGHT) this.reset()
  }

  reset() {
    this.height = PLAYER_EYE_HEIGHT
    this.velocity = 0
    this.grounded = true
  }
}
