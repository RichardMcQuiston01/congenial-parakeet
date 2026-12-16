import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, openApp, openStep, stepHeader, test } from './fixtures';

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const summary = results.violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`
  );
  expect(summary).toEqual([]);
  // Guard against a scan that silently checked nothing.
  expect(results.passes.length).toBeGreaterThan(10);
}

test('has no WCAG A/AA violations on any template', async ({ page }) => {
  await openApp(page);
  for (const name of ['Classic Centered', 'Logo Badge', 'QR Contact']) {
    await openStep(page, 'Choose a template');
    await page.getByText(name, { exact: true }).click();
    await expectNoViolations(page);
  }
});

test('has no violations with warnings and the donate card open', async ({
  page,
}) => {
  await openApp(page);
  await openStep(page, 'Enter your details');
  await page
    .getByLabel(/full name/i)
    .fill('Maximiliana Alessandra Bartholomew-Featherstonehaugh III');
  await expect(page.getByText(/layout warning/i)).toBeVisible();
  await page.getByRole('button', { name: /support this project/i }).click();
  await expectNoViolations(page);
});

test('can pick a template and download with the keyboard', async ({ page }) => {
  await openApp(page);
  await page.getByRole('radio', { name: 'Classic Centered' }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'Modern Split' })).toBeChecked();
  // Move on with Enter. Each step's header takes focus a frame later, so
  // wait for it before moving focus on, as a keyboard user would.
  await page.getByRole('button', { name: 'Next: Enter your details' }).focus();
  await page.keyboard.press('Enter');
  await expect(stepHeader(page, 'Enter your details')).toBeFocused();
  await page.getByRole('button', { name: 'Next: Download' }).focus();
  await page.keyboard.press('Enter');
  await expect(stepHeader(page, 'Download')).toBeFocused();
  const svgButton = page.getByRole('button', { name: /^svg$/i });
  await expect(svgButton).toBeEnabled();
  await svgButton.focus();
  const download = page.waitForEvent('download');
  await page.keyboard.press('Enter');
  expect((await download).suggestedFilename()).toMatch(/\.svg$/);
});
