/**
 * The phone's open menu covers the chat launcher (the owner, 2026-12-09): the drawer stacks over
 * the floating chat button, so a tap where the button was lands in the menu. On a production build
 * at 390 px. Reads nothing but the page.
 */
import { expect, test } from '@playwright/test'

const PORT = process.env.E2E_PORT ?? '4200'
const ORIGIN = `http://shop.localhost:${PORT}`

test('the open menu stands over the chat launcher', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`${ORIGIN}/`)
  const launcher = page.locator('[class*="_launcher"]').first()
  await expect(launcher).toBeVisible()
  const box = (await launcher.boundingBox())!
  await page.getByRole('banner').getByRole('button').last().click()
  const drawer = page.getByRole('dialog')
  await expect(drawer).toBeVisible()
  await expect(drawer).not.toHaveAttribute('data-state', 'closing')
  // It slides in from the right: wait for it to come to rest over the launcher's spot.
  await expect
    .poll(
      () =>
        page.evaluate(
          ({ x, y }) => Boolean(document.elementFromPoint(x, y)?.closest('[role="dialog"]')),
          { x: box.x + box.width / 2, y: box.y + box.height / 2 },
        ),
      { message: 'the menu, not the chat button, is under the launcher’s spot' },
    )
    .toBe(true)
})
