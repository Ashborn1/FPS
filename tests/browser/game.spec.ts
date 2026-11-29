import { test, expect, type Page } from '@playwright/test'

async function deploy(page: Page) {
  await page.goto('/')
  await page.locator('#play-button').click()
  await expect(page.locator('#phase')).toContainText('BUY')
}

async function cameraPosition(page: Page) {
  return page.evaluate(async () => {
    // Reuse the game's Babylon module; no production debug globals needed.
    const source = await (await fetch('/src/main.ts')).text()
    const modulePath = source.match(/from\s*["']([^"']*babylonjs_core[^"']*)["']/)?.[1]
    if (!modulePath) throw new Error('Babylon module not found')
    const { EngineStore } = await import(/* @vite-ignore */ modulePath)
    const camera = EngineStore.LastCreatedScene.activeCamera
    return { x: camera.position.x, y: camera.position.y, z: camera.position.z }
  })
}

test('buy board groups inventory, purchases and gates gameplay behind dialog', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await deploy(page)
  await page.keyboard.press('KeyB')
  await expect(page.locator('#shop')).toBeVisible()
  await expect(page.locator('.buy-column')).toHaveCount(6)
  await expect(page.locator('.buy-card')).toHaveCount(20)
  const headings = await page.locator('.buy-column h3').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top))
  expect(new Set(headings).size).toBe(1)
  await page.locator('.buy-board-scroll').focus()
  const before = await cameraPosition(page)
  await page.keyboard.down('KeyW')
  await page.keyboard.press('Space')
  await page.waitForTimeout(200)
  await page.keyboard.up('KeyW')
  expect(await cameraPosition(page)).toEqual(before)
  await page.locator('[data-item="smg"]').click()
  await expect(page.locator('#shop-credits')).toHaveText('$ 300')
  await expect(page.locator('[data-item="smg"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#slot-1')).toContainText('SMG')
  await page.locator('[data-item="smg"]').click()
  await expect(page.locator('#shop-credits')).toHaveText('$ 300')
  // aria-disabled cards stay focusable to explain why a purchase is unavailable.
  await page.locator('[data-item="carbine"]').dispatchEvent('click')
  await expect(page.locator('#shop-feedback')).toContainText('Need $ 950 more')
  await expect(page.locator('#shop-credits')).toHaveText('$ 300')
  await page.locator('[data-item="patch"]').dispatchEvent('click')
  await expect(page.locator('#shop-feedback')).toContainText('already full')
  await page.locator('#shop-ready').focus()
  await page.keyboard.press('Tab')
  await expect(page.locator('#close-shop')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.locator('#shop')).toBeHidden()
  expect(errors).toEqual([])
})

test('Space jumps in buy phase, lands, and does not auto-repeat when held', async ({ page }) => {
  await deploy(page)
  await page.keyboard.down('Space')
  await expect.poll(async () => (await cameraPosition(page)).y, { intervals: [50] }).toBeGreaterThan(1.9)
  await expect.poll(async () => (await cameraPosition(page)).y, { intervals: [50] }).toBeCloseTo(1.7)
  await page.waitForTimeout(300)
  expect((await cameraPosition(page)).y).toBeCloseTo(1.7)
  await page.keyboard.up('Space')
  await page.keyboard.press('Space')
  await expect.poll(async () => (await cameraPosition(page)).y, { intervals: [50] }).toBeGreaterThan(1.9)
})

for (const viewport of [{ width: 844, height: 390 }, { width: 390, height: 844 }, { width: 667, height: 375 }]) {
  test(`touch jump and responsive shop at ${viewport.width}×${viewport.height}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true })
    const page = await context.newPage()
    await deploy(page)
    await page.locator('#jump-button').tap()
    await expect.poll(async () => (await cameraPosition(page)).y, { intervals: [50] }).toBeGreaterThan(1.85)
    await expect.poll(async () => (await cameraPosition(page)).y, { intervals: [50] }).toBeCloseTo(1.7)
    await page.locator('#jump-button').tap()
    await expect.poll(async () => (await cameraPosition(page)).y, { intervals: [50] }).toBeGreaterThan(1.85)
    await page.locator('#shop-button').tap()
    const bounds = await page.locator('.buy-menu').boundingBox()
    expect(bounds!.x).toBeGreaterThanOrEqual(0)
    expect(bounds!.y).toBeGreaterThanOrEqual(0)
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(viewport.width + 1)
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(viewport.height + 1)
    const close = page.locator('#close-shop')
    await expect(close).toBeInViewport()
    // The shop, not a touch action underneath, owns the hit target.
    const covered = await page.locator('#jump-button').evaluate((button) => {
      const r = button.getBoundingClientRect()
      return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('#shop') !== null
    })
    expect(covered).toBe(true)
    await page.locator('[data-item="smg"]').tap()
    await expect(page.locator('#shop-credits')).toHaveText('$ 300')
    await page.locator('#shop-ready').tap()
    await expect(page.locator('#phase')).toHaveText('LIVE')
    await expect(page.locator('#shop')).toBeHidden()
    await expect.poll(async () => (await cameraPosition(page)).y, { intervals: [50] }).toBeCloseTo(1.7)
    await page.locator('#jump-button').tap()
    await expect.poll(async () => (await cameraPosition(page)).y, { intervals: [50] }).toBeGreaterThan(1.85)
    await context.close()
  })
}

test('touch jump works while a second finger holds the movement joystick', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })
  const page = await context.newPage()
  await deploy(page)
  const initial = await cameraPosition(page)
  const jump = await page.locator('#jump-button').boundingBox()
  const cdp = await context.newCDPSession(page)
  const moveFinger = { x: 100, y: 210, id: 1 }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [moveFinger] })
  moveFinger.y = 155
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [moveFinger] })
  const jumpFinger = { x: jump!.x + jump!.width / 2, y: jump!.y + jump!.height / 2, id: 2 }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [moveFinger, jumpFinger] })
  await expect.poll(async () => (await cameraPosition(page)).y, { intervals: [50] }).toBeGreaterThan(1.85)
  await expect.poll(async () => (await cameraPosition(page)).z, { intervals: [50] }).toBeGreaterThan(initial.z)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await context.close()
})
