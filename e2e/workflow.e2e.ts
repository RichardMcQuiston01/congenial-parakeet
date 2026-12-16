import {
  cardPreview,
  expect,
  openApp,
  openStep,
  stepHeader,
  test,
} from './fixtures';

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
    // Clicking a template moves on to the details step.
    await page.getByText(name, { exact: true }).click();
    await expect(stepHeader(page, 'Enter your details')).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    const fullName = page.getByLabel(/full name/i);
    await fullName.fill('Ada Lovelace');
    await expect(cardPreview(page)).toBeVisible();
    await page.getByRole('button', { name: 'Next: Download' }).click();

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
  await page.getByText('QR Contact', { exact: true }).click();
  await page.getByLabel(/full name/i).fill('Grace Hopper');
  await page.getByRole('radio', { name: /website only/i }).check();
  await page.reload();
  await expect(cardPreview(page)).toBeVisible();
  await expect(page.getByRole('radio', { name: 'QR Contact' })).toBeChecked();
  await openStep(page, 'Enter your details');
  await expect(page.getByLabel(/full name/i)).toHaveValue('Grace Hopper');
  await expect(
    page.getByRole('radio', { name: /website only/i })
  ).toBeChecked();

  await page.getByRole('button', { name: /start over/i }).click();
  await openStep(page, 'Enter your details');
  await expect(page.getByLabel(/full name/i)).toHaveValue('Jane Doe');
  await page.reload();
  await openStep(page, 'Enter your details');
  await expect(page.getByLabel(/full name/i)).toHaveValue('Jane Doe');
  expect(errors).toEqual([]);
});

test('uploads an SVG logo', async ({ page, errors }) => {
  await openApp(page);
  await page.getByText('Logo Badge', { exact: true }).click();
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

test('arrow keys change the template without leaving the step', async ({
  page,
}) => {
  await openApp(page);
  await page.getByRole('radio', { name: 'Classic Centered' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Modern Split' })).toBeChecked();
  await expect(stepHeader(page, 'Choose a template')).toHaveAttribute(
    'aria-expanded',
    'true'
  );
});

for (const name of [
  'Classic Centered',
  'Modern Split',
  'Logo Badge',
  'Monogram Minimal',
  'QR Contact',
]) {
  test(`${name}: every open step fits a 1280×900 window`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await openApp(page);
    await page.getByText(name, { exact: true }).click();
    for (const step of [
      'Choose a template',
      'Enter your details',
      'Download',
    ]) {
      await openStep(page, step);
      const bottom = await page
        .locator('main > div')
        .first()
        .evaluate((el) => el.getBoundingClientRect().bottom + window.scrollY);
      expect(bottom, `${step} bottom edge`).toBeLessThanOrEqual(900);
    }
  });
}
