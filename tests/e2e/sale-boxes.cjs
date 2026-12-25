// New sale: picking 50 g and 100 g boxes by their picture fills in the grams and the price, for each crop.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const out = process.env.E2E_OUT || fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(), 'microgreen-boxes-'));
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch(process.env.E2E_CHANNEL ? { channel: process.env.E2E_CHANNEL } : {});
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
  const errors = [];
  page.setDefaultTimeout(8000);
  page.on('pageerror', e => errors.push(e.message));
  // Keep what "Share bill" sends.
  await page.addInitScript(() => { navigator.share = async d => { window.shared = d.text; }; });
  await page.goto(process.env.E2E_URL || 'http://localhost:4173/');
  const nav = name => page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name, exact: true });
  const top = page.locator('.swipe-page').last();
  await page.getByRole('group', { name: 'Farm or shop' }).getByRole('button', { name: /Shop/ }).click();

  // A price for Sunflower, then stock of it.
  await nav('Settings').click();
  await page.getByRole('button', { name: /^Price list/ }).click();
  await page.getByLabel('Sunflower price per 100 g').fill('80');
  await top.getByRole('button', { name: 'Back', exact: true }).click();
  await nav('Stock').click();
  await page.getByRole('button', { name: 'Add stock' }).first().click();
  await top.getByLabel('Crop').selectOption('Sunflower');
  await top.getByPlaceholder('500').fill('1000');
  await top.getByRole('button', { name: /add/i }).last().click();
  await page.getByText('1,000 g').first().waitFor();
  if (await top.count()) await top.getByRole('button', { name: 'Back', exact: true }).click();

  await nav('Today').click();
  await page.getByRole('button', { name: 'New sale' }).click();
  const grams = page.getByLabel('Grams', { exact: true });
  const price = page.getByLabel('Price', { exact: true });
  const add = size => page.getByRole('button', { name: `Add a ${size} g box` });
  assert(await page.evaluate(async () => {
    const pictures = [...document.querySelectorAll('.box-add img')];
    await Promise.all(pictures.map(p => p.decode()));
    return pictures.length === 2 && pictures.every(p => p.naturalWidth > 0);
  }), 'box pictures load');
  await page.screenshot({ path: `${out}/01-empty.png` });

  // The crop can be chosen after the boxes; the price comes from the price list either way.
  await add(100).first().click();
  assert.equal(await grams.first().inputValue(), '100');
  assert.equal(await price.first().inputValue(), '');
  await page.getByLabel('Crop', { exact: true }).selectOption('Sunflower');
  assert.equal(await price.first().inputValue(), '80');
  assert.match(await add(50).innerText(), /50 g box\s+₹40/);
  assert.match(await add(100).innerText(), /100 g box\s+₹80/);

  // Two of 100 g and one of 50 g.
  await add(100).click();
  await add(50).click();
  assert.equal(await grams.inputValue(), '250');
  assert.equal(await price.inputValue(), '200');
  await page.screenshot({ path: `${out}/02-picked.png` });

  // Typing the grams puts the boxes back to none; the next box starts a new count. Taking the last box out empties both.
  await grams.fill('75');
  assert.equal(await price.inputValue(), '60');
  assert(await page.getByRole('button', { name: 'Remove a 100 g box' }).isDisabled());
  await add(50).click();
  assert.equal(await grams.inputValue(), '50');
  await page.getByRole('button', { name: 'Remove a 50 g box' }).click();
  assert.equal(await grams.inputValue(), '');
  assert.equal(await price.inputValue(), '');

  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    assert(await page.evaluate(() => [...document.querySelectorAll('.box-choice')].every(e => e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().right <= innerWidth)), `boxes overflow at ${width}`);
  }

  // A second crop has its own boxes. The sale saves and the stock goes down by what was in the boxes.
  await add(100).click();
  await add(50).click();
  await page.getByRole('button', { name: 'Add another crop' }).click();
  assert.equal(await grams.nth(1).inputValue(), '');
  await page.getByRole('button', { name: 'Remove line' }).click();
  await page.getByRole('button', { name: 'Save sale' }).click();
  await page.getByText('Sale S001').waitFor();
  // The boxes are on the bill, on the sale page and in the shared text, and still there after the app is reopened.
  const checkBill = async () => {
    assert.match(await top.innerText(), /Sunflower · 150 g\s+1 × 100 g, 1 × 50 g\s+₹120/);
    await page.getByRole('button', { name: 'Share bill' }).click();
    assert.match(await page.evaluate(() => window.shared), /^Sunflower 150 g \(1 × 100 g, 1 × 50 g\): ₹120$/m);
  };
  await checkBill();
  await page.screenshot({ path: `${out}/03-bill.png` });
  console.log(await page.evaluate(() => window.shared));
  await page.waitForTimeout(700); // let the sale be saved
  await page.reload();
  await nav('Orders').click();
  await page.getByRole('tab', { name: 'Sales' }).click();
  await page.getByText(/S001/).first().click();
  await checkBill();
  await top.getByRole('button', { name: 'Back', exact: true }).click();
  await nav('Today').click();
  await page.getByText('850 g').first().waitFor();

  // Typed grams show no boxes.
  await page.getByRole('button', { name: 'New sale' }).click();
  await page.getByLabel('Crop', { exact: true }).selectOption('Sunflower');
  await add(100).click();
  await grams.fill('75');
  await page.getByRole('button', { name: 'Save sale' }).click();
  await page.getByText('Sale S002').waitFor();
  assert(!(await top.innerText()).includes('×'));
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('PASS: boxes with pictures, prices per box, mixed sizes, typed grams, second crop, narrow phones, boxes on the bill, saved sale and stock.');
})().catch(e => {
  console.error(e);
  process.exit(1);
});
