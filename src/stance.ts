export const CROUCH_EYE_DROP = 0.65
export const CROUCH_SPEED = 0.46

/** Hold Ctrl or toggle C/touch. Jump height remains independent of stance. */
export class PlayerStance {
  toggled = false
  active = false
  amount = 0

  toggle(allowed: boolean) {
    if (allowed) this.toggled = !this.toggled
  }

  update(dt: number, held: boolean, allowed: boolean) {
    if (!allowed) this.toggled = false
    this.active = allowed && (held || this.toggled)
    const target = this.active ? 1 : 0
    this.amount += (target - this.amount) * (1 - Math.exp(-18 * Math.max(0, dt)))
    if (Math.abs(this.amount - target) < 0.001) this.amount = target
  }

  get eyeOffset() { return this.amount * CROUCH_EYE_DROP }
  get speedMultiplier() { return this.active ? CROUCH_SPEED : 1 }

  reset() {
    this.toggled = false
    this.active = false
    this.amount = 0
  }
}
