import type { Locator } from '@playwright/test';
import { expect, openApp, test } from './fixtures';

async function overlaps(a: Locator, b: Locator): Promise<boolean> {
  const boxA = await a.boundingBox();
  const boxB = await b.boundingBox();
  if (!boxA || !boxB) throw new Error('Element is not visible.');
  return (
    boxA.x < boxB.x + boxB.width &&
    boxB.x < boxA.x + boxA.width &&
    boxA.y < boxB.y + boxB.height &&
    boxB.y < boxA.y + boxA.height
  );
}

for (const viewport of [
  { width: 1280, height: 900 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
]) {
  test(`donate card leaves the preview clear at ${viewport.width}×${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await openApp(page);
    const donate = page.getByRole('complementary', {
      name: /support this project/i,
    });
    await expect(donate).toBeVisible();
    // The full card only opens where it fits beside the app.
    const expanded = viewport.width >= 1792;
    await expect(
      page.getByRole('link', { name: /support on ko-fi/i })
    ).toHaveCount(expanded ? 1 : 0);
    const preview = page.getByRole('region', { name: /preview/i });
    expect(await overlaps(donate, preview)).toBe(false);
  });
}

test('stacks into one column on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openApp(page);
  const scrollWidth = await page.evaluate(
    () => document.documentElement.scrollWidth
  );
  expect(scrollWidth).toBeLessThanOrEqual(390);
});
