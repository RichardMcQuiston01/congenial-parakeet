import { test as base, expect, type Page } from '@playwright/test';

/**
 * A page with analytics blocked (it only works on Vercel) and a list of
 * console and page errors that tests assert is empty.
 */
export const test = base.extend<{ errors: string[] }>({
  errors: async ({ page }, provide) => {
    const errors: string[] = [];
    await page.route(/_vercel\/insights|va\.vercel-scripts\.com/, (route) =>
      route.fulfill({ status: 204, body: '' })
    );
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await provide(errors);
  },
});

export { expect };

/** Opens the app and waits for the first card preview. */
export async function openApp(page: Page): Promise<void> {
  await page.goto('/');
  await expect(cardPreview(page)).toBeVisible();
}

export function cardPreview(page: Page) {
  return page.getByRole('img', { name: /business card preview/i });
}

/** The header button of an accordion step. */
export function stepHeader(page: Page, title: string) {
  return page.locator('button[aria-controls^="step-"]', { hasText: title });
}

/** Opens an accordion step by its title, if it is closed. */
export async function openStep(page: Page, title: string): Promise<void> {
  const header = stepHeader(page, title);
  if ((await header.getAttribute('aria-expanded')) !== 'true') {
    await header.click();
  }
  await expect(header).toHaveAttribute('aria-expanded', 'true');
}
