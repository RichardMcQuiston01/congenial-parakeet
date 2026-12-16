import { cardPreview, expect, openApp, test } from './fixtures';

const TEMPLATES = [
  'Classic Centered',
  'Modern Split',
  'Logo Badge',
  'Monogram Minimal',
  'QR Contact',
];

const FORMATS: ReadonlyArray<{ button: RegExp; extension: string }> = [
  { button: /\.xs/i, extension: '.xs' },
  { button: /\.lbrn2/i, extension: '.lbrn2' },
  { button: /^svg$/i, extension: '.svg' },
  { button: /^dxf$/i, extension: '.dxf' },
  { button: /download all/i, extension: '.zip' },
];

for (const name of TEMPLATES) {
  test(`${name}: fill the form and download every format`, async ({
    page,
    errors,
  }) => {
    await openApp(page);
    await page.getByRole('radio', { name }).check();
    const fullName = page.getByLabel(/full name/i);
    await fullName.fill('Ada Lovelace');
    await expect(cardPreview(page)).toBeVisible();

    for (const { button, extension } of FORMATS) {
      const downloadPromise = page.waitForEvent('download');
      await page.getByRole('button', { name: button }).click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(
        new RegExp(`ada-lovelace\\${extension}$`)
      );
      const path = await download.path();
      const { size } = await import('node:fs/promises').then((fs) =>
        fs.stat(path)
      );
      expect(size, `${name} ${extension}`).toBeGreaterThan(100);
    }
    expect(errors).toEqual([]);
  });
}

test('keeps the details after a reload, and starts over', async ({
  page,
  errors,
}) => {
  await openApp(page);
  await page.getByRole('radio', { name: 'QR Contact' }).check();
  await page.getByLabel(/full name/i).fill('Grace Hopper');
  await page.getByRole('radio', { name: /website only/i }).check();
  await page.reload();
  await expect(cardPreview(page)).toBeVisible();
  await expect(page.getByRole('radio', { name: 'QR Contact' })).toBeChecked();
  await expect(page.getByLabel(/full name/i)).toHaveValue('Grace Hopper');
  await expect(
    page.getByRole('radio', { name: /website only/i })
  ).toBeChecked();

  await page.getByRole('button', { name: /start over/i }).click();
  await expect(page.getByLabel(/full name/i)).toHaveValue('Jane Doe');
  await page.reload();
  await expect(page.getByLabel(/full name/i)).toHaveValue('Jane Doe');
  expect(errors).toEqual([]);
});

test('uploads an SVG logo', async ({ page, errors }) => {
  await openApp(page);
  await page.getByRole('radio', { name: 'Logo Badge' }).check();
  await page.getByLabel(/logo \(svg/i).setInputFiles({
    name: 'mark.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5"/></svg>'
    ),
  });
  await expect(page.getByText('Using mark.svg.')).toBeVisible();
  await page.getByRole('button', { name: /remove logo/i }).click();
  await expect(page.getByText('Using mark.svg.')).toBeHidden();
  expect(errors).toEqual([]);
});
