export type WeaponLook = {
  finish: string
  accent: string
  width: number
  length: number
  feature: 'rail' | 'compensator' | 'suppressor' | 'scope' | 'carry-handle' | 'drum' | 'shells' | 'skeleton'
  icon: string
}

// Each firearm has its own proportions, finish and identifying attachment.
export const weaponLooks: Record<string, WeaponLook> = {
  sidearm: { finish: '#344751', accent: '#75dcca', width: 1, length: 1, feature: 'rail', icon: 'M33 22h81v12H82l-6 25H58l7-25H39z' },
  'rapid-pistol': { finish: '#526b63', accent: '#c6f389', width: .88, length: .8, feature: 'compensator', icon: 'M44 23h62v13H78l-4 21H59l4-21H44z M108 23h10v13h-10z' },
  'heavy-pistol': { finish: '#787b85', accent: '#f9bd6f', width: 1.17, length: 1.12, feature: 'compensator', icon: 'M24 19h104v18H83l-6 26H54l8-26H31z M111 14h16v5h-16z' },
  'burst-pistol': { finish: '#3e4564', accent: '#93b9ff', width: 1.06, length: 1.03, feature: 'carry-handle', icon: 'M31 23h94v8H87v7h36v7H81l-5 18H57l7-25H38z' },
  'long-pistol': { finish: '#b1a78b', accent: '#a8ecd2', width: .93, length: 1.2, feature: 'scope', icon: 'M19 24h103v4h29v7H80l-5 25H57l6-25H25z M56 13h34v8H56z' },
  'quiet-pistol': { finish: '#343d41', accent: '#c2e2e4', width: .94, length: 1, feature: 'suppressor', icon: 'M22 24h76v12H72l-6 23H50l6-23H27z M98 20h59v18H98z' },
  carbine: { finish: '#53615b', accent: '#7be3c0', width: 1, length: 1, feature: 'rail', icon: 'M7 27l28 4 8-11h66v6h54v7h-57v8H82l-7 21H60l7-21H52l-6 14H34l5-20L7 45z' },
  'marksman-rifle': { finish: '#807559', accent: '#f2d19c', width: .95, length: 1.14, feature: 'scope', icon: 'M5 31l32-3h61v-5h69v7h-65v9H75l-5 20H56l4-20H36L5 47z M57 10h45v12H57z' },
  'battle-rifle': { finish: '#6c4f42', accent: '#edb477', width: 1.12, length: 1.06, feature: 'carry-handle', icon: 'M6 25l32 5 9-9h57v5h59v8h-58v9H85l-4 19H64l4-19H49L6 45z M51 11h42v10h-8v-4H59v4h-8z' },
  'bullpup-rifle': { finish: '#597c78', accent: '#9df0f4', width: 1.08, length: .82, feature: 'carry-handle', icon: 'M16 23h93v5h47v8h-49v9H90l-6 14H73l3-22H60l-4 26H36l5-23-25 4z M42 11h52v10H42z' },
  'scout-rifle': { finish: '#7b8b70', accent: '#c5ee9e', width: .87, length: 1.09, feature: 'skeleton', icon: 'M5 29h31v-6h63v5h69v6h-66v6H78l-5 19H60l5-19H36L5 45v-5l24-7H5z M57 12h35v10H57z' },
  'northstar-rifle': { finish: '#a1afb9', accent: '#88cbff', width: 1.04, length: 1.22, feature: 'scope', icon: 'M4 29h31l10-8h65v5h58v7h-59v9H85l-5 20H62l6-20H43L4 47z M56 8h55v14H56z M124 36l12 25h-5l-14-25z' },
  smg: { finish: '#4e5967', accent: '#8ebff9', width: 1, length: 1, feature: 'rail', icon: 'M17 26l26 4V20h67v6h41v8h-37v9H89l-2 20H72V43H58l-6 13H40l5-20-28 9z' },
  'compact-smg': { finish: '#414951', accent: '#c99df1', width: .91, length: .83, feature: 'suppressor', icon: 'M27 23h70v7h13v-9h50v19h-50v-5H90v8H77l-2 21H59l2-21H46l-5 12H30z' },
  'skipjack-smg': { finish: '#9b754a', accent: '#ffe29e', width: 1.08, length: .92, feature: 'skeleton', icon: 'M13 25h27v-6h72v7h42v11h-42v7H89l-4 17H71l3-19H57l-6 14H39l3-21-29 9v-5l21-9H13z' },
  shotgun: { finish: '#775841', accent: '#f6c28c', width: 1, length: 1.07, feature: 'shells', icon: 'M7 31l28-5h47v-6h83v6H96v8h57v10H84l-8 15H63l6-19H41L7 49z' },
  'riot-shotgun': { finish: '#6e555a', accent: '#ff8f81', width: 1.2, length: .93, feature: 'shells', icon: 'M8 27h35v-5h116v7H93v7h66v7H86l-8 17H62l7-21H41L8 48z M44 16h19v6H44z' },
  lmg: { finish: '#6d795b', accent: '#dec889', width: 1.08, length: 1.04, feature: 'carry-handle', icon: 'M5 29l31 2 9-10h67v5h54v8h-56v9H93v18H61V43H48l-5 14H32l5-22L5 46z M61 12h37v8H61z' },
  'drum-lmg': { finish: '#596276', accent: '#b6baff', width: 1.19, length: 1.1, feature: 'drum', icon: 'M5 28l31 3 9-11h65v6h57v8h-58v8H94a17 17 0 1 1-31 0H49l-6 14H31l6-21L5 46z M61 12h36v8H61z' },
}

export function weaponLook(id: string): WeaponLook {
  return weaponLooks[id] ?? weaponLooks.carbine!
}

export function weaponIcon(id: string) {
  const look = weaponLook(id)
  return `<svg class="weapon-silhouette" viewBox="0 0 180 72" aria-hidden="true"><path fill="currentColor" d="${look.icon}"/><path fill="${look.accent}" d="M51 26h11v3H51z"/></svg>`
}
